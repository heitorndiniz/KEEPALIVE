import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { tierFor, TIER_LABEL } from "./signal";

export interface StationMessage {
  seq: number;
  body: string;
  startedAt: number;
  receivableAt: number;
}

export interface DecodedEntry {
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

export interface LastLock {
  seq: number;
  listeners: number;
  decodedAt: number;
}

export interface Node {
  id: string;
  bearing: number;
}

export type LinkStatus = "connecting" | "online" | "reconnecting";

export type LogKind = "join" | "leave" | "tier" | "lock" | "link";

export interface LogLine {
  id: number;
  at: number;
  kind: LogKind;
  text: string;
}

export interface StationState {
  status: LinkStatus;
  listeners: number;
  threshold: number;
  message: StationMessage | null;
  lastDecoded: DecodedEntry | null;
  peaks: Peaks;
  archiveCount: number;
  lastLock: LastLock | null;
  log: LogLine[];
  /** this tab's own dish id, once the server has assigned one */
  youId: string | null;
}

export interface Station extends StationState {
  /**
   * Live map of dish id -> bearing, held in a ref on purpose: with a room
   * full of people aiming, routing every movement through React state would
   * re-render the page dozens of times a second. The canvas reads this
   * directly each frame instead.
   */
  roster: RefObject<Map<string, number>>;
  /** Point this tab's dish. Throttled; safe to call on every pointer move. */
  aim: (bearing: number) => void;
}

const HEARTBEAT_MS = 15_000;
const MAX_BACKOFF_MS = 30_000;
const LOG_LIMIT = 60;

/**
 * Live link to the station DO. One WebSocket per tab, "ping" heartbeat every
 * 15s, automatic reconnection with exponential backoff + jitter.
 *
 * Also keeps a rolling activity log built from real server events — every
 * line corresponds to something that actually happened on the socket.
 */
export function useStation(): Station {
  const [state, setState] = useState<StationState>({
    status: "connecting",
    listeners: 0,
    threshold: 200,
    message: null,
    lastDecoded: null,
    peaks: { peak: 0, peakAt: 0, peakToday: 0 },
    archiveCount: 0,
    lastLock: null,
    log: [],
    youId: null,
  });

  const logId = useRef(0);
  const roster = useRef<Map<string, number>>(new Map());
  const socket = useRef<WebSocket | null>(null);
  const lastSentAim = useRef(0);

  const aim = useCallback((bearing: number) => {
    const now = Date.now();
    if (now - lastSentAim.current < 200) return;
    const ws = socket.current;
    if (ws?.readyState !== WebSocket.OPEN) return;
    lastSentAim.current = now;
    ws.send(JSON.stringify({ t: "aim", b: bearing }));
  }, []);

  useEffect(() => {
    let disposed = false;
    let ws: WebSocket | null = null;
    let heartbeat: number | undefined;
    let reconnectTimer: number | undefined;
    let attempts = 0;

    const push = (
      s: StationState,
      kind: LogKind,
      text: string,
      at = Date.now(),
    ): LogLine[] => {
      logId.current += 1;
      const line: LogLine = { id: logId.current, at, kind, text };
      return [line, ...s.log].slice(0, LOG_LIMIT);
    };

    const connect = () => {
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      ws = new WebSocket(`${proto}://${window.location.host}/ws`);
      socket.current = ws;

      ws.onopen = () => {
        attempts = 0;
        setState((s) => ({
          ...s,
          status: "online",
          log: push(s, "link", "CARRIER ACQUIRED · YOU ARE LISTENING"),
        }));
        heartbeat = window.setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) ws.send("ping");
        }, HEARTBEAT_MS);
      };

      ws.onmessage = (ev) => {
        if (typeof ev.data !== "string" || ev.data === "pong") return;
        let data: Record<string, never>;
        try {
          data = JSON.parse(ev.data);
        } catch {
          return;
        }

        if (data.type === "hello") {
          const you = data.you as unknown as { id: string; bearing: number };
          const list = (data.roster as unknown as Node[]) ?? [];
          roster.current = new Map(list.map((n) => [n.id, n.bearing]));
          roster.current.set(you.id, you.bearing);
          setState((s) => ({
            ...s,
            listeners: Number(data.listeners),
            threshold: Number(data.threshold),
            message: data.message as unknown as StationMessage,
            peaks: data.peaks as unknown as Peaks,
            archiveCount: Number(data.archiveCount),
            lastLock: (data.lastLock as unknown as LastLock | null) ?? null,
            youId: you.id,
          }));
          return;
        }

        // dish movements never touch React state — the canvas reads the ref
        if (data.type === "aim") {
          roster.current.set(String(data.id), Number(data.bearing));
          return;
        }

        if (data.type === "roster") {
          const list = (data.roster as unknown as Node[]) ?? [];
          roster.current = new Map(list.map((n) => [n.id, n.bearing]));
          return;
        }

        if (data.type === "count") {
          const next = Number(data.listeners);
          const at = Number(data.at);
          const node = data.node as unknown as Node | undefined;
          if (node) {
            if (data.event === "join") roster.current.set(node.id, node.bearing);
            else roster.current.delete(node.id);
          }
          setState((s) => {
            const prevTier = tierFor(s.listeners, s.threshold);
            const nextTier = tierFor(next, s.threshold);
            let log = push(
              s,
              data.event === "join" ? "join" : "leave",
              data.event === "join"
                ? `LISTENER JOINED · ${String(next).padStart(3, "0")} ON SIGNAL`
                : `LISTENER DROPPED · ${String(next).padStart(3, "0")} ON SIGNAL`,
              at,
            );
            if (nextTier !== prevTier && s.listeners > 0) {
              logId.current += 1;
              const tierLine: LogLine = {
                id: logId.current,
                at,
                kind: "tier",
                text: `SIGNAL ${next > s.listeners ? "GAINED" : "LOST"} · ${TIER_LABEL[nextTier]}`,
              };
              log = [tierLine, ...log].slice(0, LOG_LIMIT);
            }
            return {
              ...s,
              listeners: next,
              peaks: (data.peaks as unknown as Peaks) ?? s.peaks,
              log,
            };
          });
          return;
        }

        if (data.type === "decoded") {
          const entry = data.entry as unknown as DecodedEntry;
          setState((s) => ({
            ...s,
            lastDecoded: entry,
            message: data.message as unknown as StationMessage,
            archiveCount: Number(data.archiveCount ?? s.archiveCount + 1),
            lastLock: {
              seq: entry.seq,
              listeners: entry.listeners,
              decodedAt: entry.decodedAt,
            },
            log: push(
              s,
              "lock",
              `FULL LOCK · TRANSMISSION ${String(entry.seq).padStart(5, "0")} ARCHIVED · ${entry.listeners} LISTENERS`,
              entry.decodedAt,
            ),
          }));
        }
      };

      ws.onclose = () => {
        window.clearInterval(heartbeat);
        if (disposed) return;
        setState((s) => ({
          ...s,
          status: "reconnecting",
          log: push(s, "link", "CARRIER LOST · REACQUIRING"),
        }));
        const delay =
          Math.min(MAX_BACKOFF_MS, 1000 * 2 ** attempts) + Math.random() * 500;
        attempts += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();
    return () => {
      disposed = true;
      window.clearInterval(heartbeat);
      window.clearTimeout(reconnectTimer);
      socket.current = null;
      ws?.close();
    };
  }, []);

  return { ...state, roster, aim };
}
