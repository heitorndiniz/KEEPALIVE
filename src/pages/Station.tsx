import { useEffect, useRef, useState } from "react";
import { ActivityLog } from "../components/ActivityLog";
import { ArraySection } from "../components/ArraySection";
import { CountRoll } from "../components/CountRoll";
import { DecodeText } from "../components/DecodeText";
import { Oscilloscope } from "../components/Oscilloscope";
import { RallyPanel } from "../components/RallyPanel";
import { Readout } from "../components/Readout";
import { SegmentMeter } from "../components/SegmentMeter";
import { TierLadder } from "../components/TierLadder";
import { Waterfall } from "../components/Waterfall";
import { useAudio } from "../lib/AudioProvider";
import { CarrierAudio, listenerBlip } from "../lib/audio";
import { strengthOf, tierFor, TIER_LABEL } from "../lib/signal";
import { useStation } from "../lib/useStation";

const DECODED_FLASH_MS = 30_000;

function elapsedClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

function agoLabel(ms: number, now: number): string {
  const d = Math.max(0, now - ms);
  const mins = Math.floor(d / 60_000);
  if (mins < 1) return "MOMENTS AGO";
  if (mins < 60) return `${mins} MIN AGO`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} H AGO`;
  return `${Math.floor(hours / 24)} D AGO`;
}

export function Station() {
  const {
    status,
    listeners,
    threshold,
    message,
    lastDecoded,
    peaks,
    archiveCount,
    lastLock,
    log,
    youId,
    roster,
    aim,
  } = useStation();
  const [now, setNow] = useState(() => Date.now());
  const { enabled: audioOn, state: audioState, toggle: toggleAudio } = useAudio();
  const carrierRef = useRef<CarrierAudio | null>(null);
  const since = useRef(Date.now());
  const prevListeners = useRef(0);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const s = strengthOf(listeners, threshold);
  const tier = tierFor(listeners, threshold);
  const locked = tier === "lock";

  // the carrier bed follows the master switch; strength tracks the room
  useEffect(() => {
    if (!audioOn) {
      carrierRef.current?.stop();
      carrierRef.current = null;
      return;
    }
    if (!carrierRef.current) carrierRef.current = new CarrierAudio();
    carrierRef.current.start(s);
    // s is deliberately out of the dep list: the effect starts the bed, the
    // effect below rides its level without tearing it down and rebuilding it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioOn]);

  useEffect(() => {
    if (audioOn) carrierRef.current?.setStrength(s);
  }, [s, audioOn]);

  useEffect(() => {
    return () => {
      carrierRef.current?.stop();
      carrierRef.current = null;
    };
  }, []);

  // someone else arrived on the array
  useEffect(() => {
    if (listeners > prevListeners.current && prevListeners.current > 0) {
      listenerBlip();
    }
    prevListeners.current = listeners;
  }, [listeners]);

  const receiving = message !== null && now < message.receivableAt;
  const recvPct = message
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((now - message.startedAt) /
              Math.max(1, message.receivableAt - message.startedAt)) *
              100,
          ),
        ),
      )
    : 0;

  const showDecoded =
    lastDecoded !== null && now - lastDecoded.decodedAt < DECODED_FLASH_MS;

  return (
    <div className="flex flex-1 flex-col">
      <Oscilloscope strength={s} className="h-24 w-full sm:h-32" />

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] tracking-[0.3em] text-signal-dim">
              LISTENERS
            </span>
            <CountRoll
              value={listeners}
              className="bloom text-sm tracking-widest text-signal"
            />
          </div>
          <Readout
            label="SIGNAL"
            value={TIER_LABEL[tier]}
            alert={locked}
            live
          />
          <Readout
            label="LINK"
            value={status.toUpperCase()}
            alert={status !== "online"}
          />
          <Readout
            label="FULL DECODE"
            value={`${String(listeners).padStart(3, "0")}/${threshold}`}
          />
        </div>

        <div aria-hidden className="h-1 w-full bg-console">
          <div
            className={`h-full transition-[width] duration-700 ease-out ${
              locked ? "bg-amber" : "bg-signal-dim"
            }`}
            style={{
              width: `${Math.min(100, (listeners / threshold) * 100)}%`,
            }}
          />
        </div>

        <RallyPanel listeners={listeners} threshold={threshold} />

        {showDecoded && lastDecoded !== null && (
          <div className="border border-amber/60 bg-console p-4">
            <p className="text-[10px] tracking-[0.3em] text-amber">
              TRANSMISSION {String(lastDecoded.seq).padStart(5, "0")} DECODED ·
              ARCHIVED · {lastDecoded.listeners} LISTENERS AT LOCK
            </p>
            <pre className="bloom-amber mt-3 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words text-amber">
              {lastDecoded.body}
            </pre>
          </div>
        )}

        {message !== null ? (
          <div className="border border-signal-dim bg-console p-4">
            <div className="flex flex-wrap justify-between gap-2 text-[10px] tracking-[0.3em] text-signal-dim">
              <span>
                INCOMING TRANSMISSION {String(message.seq).padStart(5, "0")}
              </span>
              <span>
                {receiving
                  ? `RECEIVING ${String(recvPct).padStart(3, "0")}%`
                  : locked
                    ? "LOCK IMMINENT"
                    : "RECEIVED · HOLDING FOR LOCK"}
              </span>
            </div>
            <div className="mt-3">
              <DecodeText
                body={message.body}
                seq={message.seq}
                listeners={listeners}
                threshold={threshold}
              />
            </div>
          </div>
        ) : (
          <div className="border border-signal-dim bg-console p-4 text-sm tracking-widest text-signal-dim">
            ACQUIRING CARRIER…
          </div>
        )}

        <section className="border border-signal-dim bg-console">
          <h2 className="border-b border-signal-dim/50 px-4 py-2 text-[10px] tracking-[0.3em] text-signal-dim">
            SPECTRUM · {Math.round(s * 100)}% CARRIER
          </h2>
          <div className="flex flex-col gap-3 p-4">
            <Waterfall
              strength={s}
              locked={locked}
              className="h-28 w-full sm:h-32"
            />
            <SegmentMeter value={s} locked={locked} />
          </div>
        </section>

        <ArraySection roster={roster} youId={youId} aim={aim} />

        <TierLadder listeners={listeners} threshold={threshold} />

        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          <Readout
            label="PEAK TODAY"
            value={String(peaks.peakToday).padStart(3, "0")}
          />
          <Readout
            label="ALL-TIME PEAK"
            value={String(peaks.peak).padStart(3, "0")}
          />
          <Readout
            label="ON RECORD"
            value={`${String(archiveCount).padStart(3, "0")} DECODED`}
          />
          <Readout
            label="YOU HAVE LISTENED"
            value={elapsedClock(now - since.current)}
          />
        </div>

        <p className="text-[11px] leading-relaxed tracking-widest text-signal-dim">
          {lastLock === null
            ? "NO TRANSMISSION HAS EVER FULLY DECODED. THE FIRST ONE IS STILL WAITING FOR ENOUGH PEOPLE."
            : `LAST FULL DECODE · TRANSMISSION ${String(lastLock.seq).padStart(5, "0")} · ${agoLabel(lastLock.decodedAt, now)} · ${lastLock.listeners} LISTENERS HELD IT.`}
        </p>

        <ActivityLog log={log} />

        <p className="max-w-xl text-[11px] leading-relaxed tracking-widest text-signal-dim">
          THE SIGNAL IS TOO WEAK FOR ONE PERSON TO DECODE. RESOLUTION IMPROVES
          WITH EVERY LISTENER CONNECTED AT THE SAME TIME. AT {threshold}{" "}
          SIMULTANEOUS LISTENERS THE TRANSMISSION DECODES COMPLETELY AND IS
          ARCHIVED, PERMANENTLY.
        </p>

        <button
          type="button"
          onClick={() => void toggleAudio()}
          aria-pressed={audioOn}
          className={`self-start border px-4 py-2 text-[11px] tracking-[0.25em] ${
            audioOn
              ? "border-signal text-signal"
              : "border-signal-dim text-signal-dim hover:border-signal hover:text-signal"
          }`}
        >
          STATION AUDIO: {audioState.toUpperCase()}
        </button>
      </section>
    </div>
  );
}
