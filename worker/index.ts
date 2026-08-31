import { DurableObject } from "cloudflare:workers";

/**
 * StationDO — single global presence room ("the station").
 *
 * Listener count = number of live WebSockets, nothing else. No seed number,
 * no multiplier. Every number this DO reports (current, peak, archive) is
 * measured, never invented. Uses the WebSocket Hibernation API so idle
 * connections cost nothing while the DO sleeps.
 *
 * Mechanics:
 *  - every client sends the literal text "ping" every 15s; the runtime
 *    answers "pong" via auto-response without waking the DO
 *  - an alarm reaps sockets whose last pong is older than 45s
 *  - a transmission becomes lockable TRANSMISSION_SECONDS after it starts
 *    (the message has to finish arriving before it can be decoded)
 *  - when listeners >= DECODE_THRESHOLD and the transmission is fully
 *    received, it is archived permanently with the exact listener count and
 *    a new transmission begins
 */
const HEARTBEAT_MS = 15_000;
const REAP_AFTER_MS = 45_000;
const MAX_SOCKETS_PER_IP = 4;

// Diegetic mission clock. Only used to derive MET and sequence numbers —
// the year itself is never displayed anywhere.
const MISSION_EPOCH_UTC = Date.UTC(1977, 8, 5, 12, 56, 0);
const DIEGETIC_DOWNLINK_MS = 86_400_000; // one downlink per day since epoch

const MODES = ["CRUISE", "DATA PLAYBACK", "SAFE HOLD", "IDLE ROUTINE"] as const;

interface Telemetry {
  bus: number; // power bus, volts
  rtg: number; // RTG output, watts (decays slowly, forever)
  twta: number; // TWTA temperature, °C
  prt: number; // particle count per second
  tape: number; // tape position, percent
  mode: number; // index into MODES
}

const INITIAL_TELEMETRY: Telemetry = {
  bus: 26.4,
  rtg: 214.2,
  twta: -62.8,
  prt: 1181,
  tape: 61.2,
  mode: 0,
};

export interface CurrentMessage {
  seq: number;
  body: string;
  startedAt: number;
  receivableAt: number;
}

export interface ArchiveEntry {
  seq: number;
  body: string;
  listeners: number;
  decodedAt: number;
}

export interface Peaks {
  peak: number;
  peakAt: number;
  peakToday: number;
}

interface Attachment {
  connectedAt: number;
  ip: string;
  /** short public handle for this socket, shown as one dish in the array */
  id: string;
  /** where this listener has their dish pointed, radians */
  bearing: number;
  /** last accepted aim, for per-socket rate limiting */
  lastAim: number;
}

export interface Node {
  id: string;
  bearing: number;
}

const AIM_MIN_INTERVAL_MS = 180;

/** Deterministic PRNG so telemetry drift is reproducible per sequence. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function driftTelemetry(tlm: Telemetry, seq: number): Telemetry {
  const rng = mulberry32(seq * 2654435761);
  const tapeNext = tlm.tape + (rng() < 0.2 ? 0.1 : 0);
  return {
    bus: clamp(tlm.bus + (rng() - 0.5) * 0.06, 24.0, 27.0),
    rtg: clamp(tlm.rtg - rng() * 0.02, 180.0, 220.0),
    twta: clamp(tlm.twta + (rng() - 0.5) * 0.8, -70.0, -55.0),
    prt: Math.round(clamp(tlm.prt + (rng() - 0.5) * 40, 900, 1500)),
    tape: tapeNext > 100 ? 0 : Math.round(tapeNext * 10) / 10,
    mode: rng() < 0.15 ? Math.floor(rng() * MODES.length) : tlm.mode,
  };
}

function formatMET(now: number): string {
  const elapsed = Math.max(0, now - MISSION_EPOCH_UTC);
  const days = Math.floor(elapsed / 86_400_000);
  const rem = elapsed % 86_400_000;
  const hh = String(Math.floor(rem / 3_600_000)).padStart(2, "0");
  const mm = String(Math.floor((rem % 3_600_000) / 60_000)).padStart(2, "0");
  const ss = String(Math.floor((rem % 60_000) / 1000)).padStart(2, "0");
  return `+${days} D ${hh}:${mm}:${ss}`;
}

function composeBody(seq: number, tlm: Telemetry, now: number): string {
  return [
    `TLM SEQ ${String(seq).padStart(5, "0")}`,
    `MET ${formatMET(now)}`,
    `PWR BUS ${tlm.bus.toFixed(2)} V`,
    `RTG OUT ${tlm.rtg.toFixed(1)} W`,
    `TWTA A TEMP ${tlm.twta.toFixed(1)} C`,
    `PRT CNT ${tlm.prt} /S`,
    `TAPE POS ${tlm.tape.toFixed(1)} PCT`,
    `MODE ${MODES[tlm.mode]}`,
    `EOM`,
  ].join("\n");
}

function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export class StationDO extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS archive (
          seq INTEGER PRIMARY KEY,
          body TEXT NOT NULL,
          listeners INTEGER NOT NULL,
          decoded_at INTEGER NOT NULL
        )
      `);
    });
  }

  private get decodeThreshold(): number {
    return Number(this.env.DECODE_THRESHOLD ?? "200") || 200;
  }

  private get transmissionMs(): number {
    return (Number(this.env.TRANSMISSION_SECONDS ?? "120") || 120) * 1000;
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }

    // one person, a handful of tabs — never a bot farm from one address
    const ip = request.headers.get("CF-Connecting-IP") ?? "";
    if (ip !== "") {
      const fromSameIp = this.ctx
        .getWebSockets()
        .filter((ws) => (ws.deserializeAttachment() as Attachment).ip === ip);
      if (fromSameIp.length >= MAX_SOCKETS_PER_IP) {
        return new Response("too many connections", { status: 429 });
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // roster is read before accepting, so the joiner is not in their own list
    const roster = this.roster();

    const self: Attachment = {
      connectedAt: Date.now(),
      ip,
      id: crypto.randomUUID().slice(0, 8),
      bearing: Math.random() * Math.PI * 2,
      lastAim: 0,
    };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(self);

    const message = await this.ensureCurrent();
    const listeners = this.openSockets().length;
    const peaks = await this.updatePeaks(listeners);

    server.send(
      JSON.stringify({
        type: "hello",
        listeners,
        threshold: this.decodeThreshold,
        message,
        peaks,
        archiveCount: this.archiveCount(),
        lastLock: this.lastLock(),
        serverNow: Date.now(),
        you: { id: self.id, bearing: self.bearing },
        roster,
      }),
    );
    await this.announce("join", server, {
      id: self.id,
      bearing: self.bearing,
    });
    await this.decodeIfLocked();

    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(Date.now() + HEARTBEAT_MS);
    }

    return new Response(null, { status: 101, webSocket: client });
  }

  /**
   * The only thing a client may send besides "ping": where they have aimed
   * their dish. Rate limited per socket, stored in the socket attachment
   * (never in storage — a bearing is worth nothing once you disconnect).
   */
  override async webSocketMessage(
    ws: WebSocket,
    raw: ArrayBuffer | string,
  ): Promise<void> {
    if (typeof raw !== "string" || raw.length > 120) return;

    let msg: { t?: unknown; b?: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.t !== "aim" || typeof msg.b !== "number" || !isFinite(msg.b)) return;

    const att = ws.deserializeAttachment() as Attachment;
    const now = Date.now();
    if (now - att.lastAim < AIM_MIN_INTERVAL_MS) return;

    const TAU = Math.PI * 2;
    const bearing = ((msg.b % TAU) + TAU) % TAU;
    ws.serializeAttachment({ ...att, bearing, lastAim: now } satisfies Attachment);

    this.broadcast(
      JSON.stringify({ type: "aim", id: att.id, bearing }),
      ws,
    );
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    const { id } = ws.deserializeAttachment() as Attachment;
    try {
      ws.close();
    } catch {
      // already closed
    }
    await this.announce("leave", ws, { id, bearing: 0 });
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    const { id } = ws.deserializeAttachment() as Attachment;
    try {
      ws.close();
    } catch {
      // already closed
    }
    await this.announce("leave", ws, { id, bearing: 0 });
  }

  override async alarm(): Promise<void> {
    const now = Date.now();
    let reaped = false;

    for (const ws of this.ctx.getWebSockets()) {
      const lastPong = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime();
      const { connectedAt } = ws.deserializeAttachment() as Attachment;
      if (now - (lastPong ?? connectedAt) > REAP_AFTER_MS) {
        try {
          ws.close(1011, "heartbeat lost");
        } catch {
          // already closed
        }
        reaped = true;
      }
    }

    if (reaped) {
      await this.announce("leave");
      // server-initiated closes do not fire webSocketClose, so resync the
      // whole roster rather than leaving stale dishes on everyone's array
      this.broadcast(JSON.stringify({ type: "roster", roster: this.roster() }));
    }
    await this.decodeIfLocked();

    if (this.ctx.getWebSockets().length > 0) {
      await this.ctx.storage.setAlarm(Date.now() + HEARTBEAT_MS);
    }
  }

  /** RPC — newest first. */
  async listArchive(limit = 200): Promise<ArchiveEntry[]> {
    const rows = this.ctx.storage.sql
      .exec(
        "SELECT seq, body, listeners, decoded_at AS decodedAt FROM archive ORDER BY decoded_at DESC LIMIT ?",
        limit,
      )
      .toArray();
    return rows as unknown as ArchiveEntry[];
  }

  private archiveCount(): number {
    const row = this.ctx.storage.sql
      .exec("SELECT COUNT(*) AS n FROM archive")
      .one();
    return Number(row.n);
  }

  private lastLock(): { seq: number; listeners: number; decodedAt: number } | null {
    const rows = this.ctx.storage.sql
      .exec(
        "SELECT seq, listeners, decoded_at AS decodedAt FROM archive ORDER BY decoded_at DESC LIMIT 1",
      )
      .toArray();
    if (rows.length === 0) return null;
    return rows[0] as unknown as {
      seq: number;
      listeners: number;
      decodedAt: number;
    };
  }

  /**
   * Records high-water marks. Written only when a mark actually moves, so a
   * busy room does not thrash storage. Never decays, never inflated.
   */
  private async updatePeaks(listeners: number): Promise<Peaks> {
    const now = Date.now();
    const today = utcDay(now);

    let peak = (await this.ctx.storage.get<number>("peak")) ?? 0;
    let peakAt = (await this.ctx.storage.get<number>("peakAt")) ?? 0;
    const storedDay = await this.ctx.storage.get<string>("peakDay");
    let peakToday =
      storedDay === today
        ? ((await this.ctx.storage.get<number>("peakToday")) ?? 0)
        : 0;

    const writes: Record<string, unknown> = {};
    if (listeners > peak) {
      peak = listeners;
      peakAt = now;
      writes.peak = peak;
      writes.peakAt = peakAt;
    }
    if (listeners > peakToday || storedDay !== today) {
      peakToday = Math.max(peakToday, listeners);
      writes.peakToday = peakToday;
      writes.peakDay = today;
    }
    if (Object.keys(writes).length > 0) await this.ctx.storage.put(writes);

    return { peak, peakAt, peakToday };
  }

  private async ensureCurrent(): Promise<CurrentMessage> {
    const existing = await this.ctx.storage.get<CurrentMessage>("current");
    if (existing) return existing;
    return this.rotate();
  }

  private async rotate(): Promise<CurrentMessage> {
    const now = Date.now();
    const storedSeq = await this.ctx.storage.get<number>("seq");
    // first boot: sequence starts where decades of daily downlinks left it
    const seq =
      storedSeq !== undefined
        ? storedSeq + 1
        : Math.floor((now - MISSION_EPOCH_UTC) / DIEGETIC_DOWNLINK_MS);

    const prevTlm =
      (await this.ctx.storage.get<Telemetry>("tlm")) ?? INITIAL_TELEMETRY;
    const tlm = driftTelemetry(prevTlm, seq);

    const message: CurrentMessage = {
      seq,
      body: composeBody(seq, tlm, now),
      startedAt: now,
      receivableAt: now + this.transmissionMs,
    };

    await this.ctx.storage.put({ current: message, seq, tlm });
    return message;
  }

  private async decodeIfLocked(): Promise<void> {
    const listeners = this.openSockets().length;
    if (listeners < this.decodeThreshold) return;

    const current = await this.ensureCurrent();
    const now = Date.now();
    if (now < current.receivableAt) return;

    const entry: ArchiveEntry = {
      seq: current.seq,
      body: current.body,
      listeners,
      decodedAt: now,
    };
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO archive (seq, body, listeners, decoded_at) VALUES (?, ?, ?, ?)",
      entry.seq,
      entry.body,
      entry.listeners,
      entry.decodedAt,
    );
    const next = await this.rotate();

    this.broadcast(
      JSON.stringify({
        type: "decoded",
        entry,
        message: next,
        archiveCount: this.archiveCount(),
      }),
    );
  }

  private openSockets(): WebSocket[] {
    return this.ctx
      .getWebSockets()
      .filter((ws) => ws.readyState === WebSocket.READY_STATE_OPEN);
  }

  /** One entry per live listener — the array as everyone else sees it. */
  private roster(): Node[] {
    return this.openSockets().map((ws) => {
      const { id, bearing } = ws.deserializeAttachment() as Attachment;
      return { id, bearing };
    });
  }

  /** Tells the room the count moved, why, and which dish appeared or went dark. */
  private async announce(
    event: "join" | "leave",
    except?: WebSocket,
    node?: Node,
  ): Promise<void> {
    const sockets = this.openSockets();
    const peaks = await this.updatePeaks(sockets.length);
    const message = JSON.stringify({
      type: "count",
      listeners: sockets.length,
      event,
      peaks,
      node,
      at: Date.now(),
    });
    this.broadcast(message, except);
  }

  private broadcast(message: string, except?: WebSocket): void {
    for (const ws of this.openSockets()) {
      if (ws === except) continue;
      try {
        ws.send(message);
      } catch {
        // socket died mid-broadcast; reaper will settle the count
      }
    }
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const station = env.STATION.getByName("global");

    if (url.pathname === "/ws") {
      return station.fetch(request);
    }

    if (url.pathname === "/api/archive") {
      const entries = await station.listArchive();
      return Response.json(entries, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    // Everything else is the site itself. Handing the request to the assets
    // binding lets `not_found_handling: single-page-application` return the
    // shell for client-side routes, so a direct load or refresh of /probe
    // works instead of 404ing.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
