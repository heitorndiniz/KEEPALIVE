import { memo } from "react";
import type { LogLine } from "../lib/useStation";

function hhmmss(ms: number): string {
  return new Date(ms).toISOString().slice(11, 19);
}

const TONE: Record<LogLine["kind"], string> = {
  join: "text-signal",
  leave: "text-signal-dim",
  tier: "text-signal",
  lock: "text-amber bloom-amber",
  link: "text-signal-dim",
};

/**
 * Rolling event log. Every line is a real socket event on this station —
 * nothing is replayed, padded or invented. Empty until the first event, and
 * the component is not rendered at all in that case.
 */
function ActivityLogImpl({ log }: { log: LogLine[] }) {
  if (log.length === 0) return null;

  return (
    <section className="border border-signal-dim bg-console">
      <h2 className="border-b border-signal-dim/50 px-4 py-2 text-[10px] tracking-[0.3em] text-signal-dim">
        STATION LOG · LIVE
      </h2>
      <ul
        className="log-fade flex max-h-44 flex-col overflow-y-auto px-4 py-3 text-[11px] leading-6 tracking-wide"
        aria-live="polite"
        aria-relevant="additions"
      >
        {log.map((line) => (
          <li key={line.id} className="log-line flex gap-3 whitespace-nowrap">
            <span className="text-signal-dim">{hhmmss(line.at)}</span>
            <span className={TONE[line.kind]}>{line.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// memoised: the station re-renders every second for its clocks
export const ActivityLog = memo(ActivityLogImpl);
