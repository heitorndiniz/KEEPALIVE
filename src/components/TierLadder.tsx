import { memo } from "react";
import { tierFor, type Tier } from "../lib/signal";

interface TierLadderProps {
  listeners: number;
  threshold: number;
}

const RUNGS: Array<{ tier: Tier; from: number; label: string; detail: string }> = [
  { tier: "noise", from: 1, label: "NOISE", detail: "NOTHING LEGIBLE" },
  { tier: "fragments", from: 10, label: "FRAGMENTS", detail: "WORDS SURFACE" },
  { tier: "partial", from: 50, label: "PARTIAL LOCK", detail: "SENTENCES FORM" },
  { tier: "lock", from: 200, label: "FULL LOCK", detail: "DECODED · ARCHIVED" },
];

/**
 * The four signal states with their real thresholds, current rung lit and
 * the exact gap to the next one. No countdown, no scarcity — just the
 * published mechanic, made legible.
 */
function TierLadderImpl({ listeners, threshold }: TierLadderProps) {
  const current = tierFor(listeners, threshold);

  return (
    <ol className="flex flex-col border border-signal-dim bg-console">
      {RUNGS.map((rung) => {
        const from = rung.tier === "lock" ? threshold : rung.from;
        const active = rung.tier === current;
        const reached = listeners >= from;
        const gap = from - listeners;

        return (
          <li
            key={rung.tier}
            aria-current={active ? "step" : undefined}
            className={`flex items-center gap-3 border-b border-signal-dim/40 px-4 py-2.5 last:border-b-0 ${
              active ? "bg-signal-dim/25" : ""
            }`}
          >
            <span
              className={`h-2 w-2 shrink-0 ${
                active
                  ? rung.tier === "lock"
                    ? "bg-amber seg-pulse"
                    : "bg-signal seg-pulse"
                  : reached
                    ? "bg-signal-dim"
                    : "bg-signal-dim opacity-40"
              }`}
            />
            <span
              className={`w-16 shrink-0 text-[11px] tracking-widest ${
                reached ? "text-signal" : "text-signal-dim"
              }`}
            >
              {String(from).padStart(3, "0")}+
            </span>
            <span
              className={`flex-1 text-[10px] tracking-[0.25em] ${
                active
                  ? rung.tier === "lock"
                    ? "text-amber"
                    : "text-signal"
                  : "text-signal-dim"
              }`}
            >
              {rung.label}
            </span>
            <span className="hidden text-[10px] tracking-[0.2em] text-signal-dim sm:block">
              {gap > 0 ? `+${gap} NEEDED` : rung.detail}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// memoised: the station re-renders every second for its clocks
export const TierLadder = memo(TierLadderImpl);
