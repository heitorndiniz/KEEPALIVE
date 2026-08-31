import { useCallback, useEffect, useState } from "react";
import type { DecodedEntry } from "../lib/useStation";

function formatUTC(ms: number): string {
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export function Archive() {
  const [entries, setEntries] = useState<DecodedEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    setEntries(null);
    fetch("/api/archive")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: DecodedEntry[]) => setEntries(data))
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="bloom text-lg font-semibold tracking-[0.35em]">
        THE ARCHIVE
      </h1>
      <p className="mt-4 max-w-xl text-[11px] leading-relaxed tracking-widest text-signal-dim">
        EVERY TRANSMISSION THAT REACHED FULL DECODE, ON PERMANENT RECORD —
        WITH THE EXACT NUMBER OF LISTENERS HOLDING THE SIGNAL AT THE MOMENT OF
        LOCK.
      </p>

      <img
        src="/img/antenna-night.webp"
        alt="Radio telescope dish alone in the desert at night, aimed at a dense starfield"
        width={1536}
        height={864}
        loading="lazy"
        className="mt-8 w-full border border-signal-dim"
      />

      {failed && (
        <div className="mt-10 border border-signal-dim bg-console p-4 text-sm tracking-widest text-signal-dim">
          <p>ARCHIVE UNREACHABLE. THE STATION KEEPS LISTENING.</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 border border-signal-dim px-4 py-2 text-[11px] tracking-[0.25em] hover:border-signal hover:text-signal"
          >
            RETRY
          </button>
        </div>
      )}

      {!failed && entries === null && (
        <p className="mt-10 text-sm tracking-widest text-signal-dim">
          READING ARCHIVE…
        </p>
      )}

      {!failed && entries !== null && entries.length === 0 && (
        <div className="mt-10 border border-signal-dim bg-console p-4 text-sm leading-relaxed tracking-widest text-signal-dim">
          NO COMPLETED DECODES ON RECORD.
          <br />
          A TRANSMISSION IS ARCHIVED THE FIRST TIME 200 LISTENERS HOLD THE
          SIGNAL AT ONCE.
        </div>
      )}

      {!failed && entries !== null && entries.length > 0 && (
        <ol className="mt-10 flex flex-col gap-6">
          {entries.map((e) => (
            <li key={e.seq} className="border border-signal-dim bg-console p-4">
              <div className="flex flex-wrap justify-between gap-2 text-[10px] tracking-[0.3em] text-signal-dim">
                <span>TRANSMISSION {String(e.seq).padStart(5, "0")}</span>
                <span>
                  {formatUTC(e.decodedAt)} · {e.listeners} LISTENERS AT LOCK
                </span>
              </div>
              <pre className="bloom mt-3 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words text-signal">
                {e.body}
              </pre>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
