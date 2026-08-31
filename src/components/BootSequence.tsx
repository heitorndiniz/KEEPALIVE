import { useEffect, useState } from "react";
import { useReducedMotion } from "../lib/useReducedMotion";

const LINES: Array<[string, string]> = [
  ["GROUND TERMINAL", "ONLINE"],
  ["ANTENNA SERVO", "TRACKING"],
  ["CRYO STAGE", "NOMINAL"],
  ["LNA BIAS", "NOMINAL"],
  ["DOWNCONVERTER", "LOCKED"],
  ["CARRIER SEARCH", "ACQUIRING"],
];

const STEP_MS = 130;
// outlasts the CSS fade (starts 900ms, runs 320ms) so the veil never pops
const HOLD_MS = 500;

// One boot per page load — navigating back to the station does not replay it.
let alreadyBooted = false;

/**
 * Receiver warm-up, played once on first paint. Purely an entrance: it never
 * gates content for assistive tech (aria-hidden, and skipped entirely under
 * prefers-reduced-motion), and it disappears on its own.
 */
export function BootSequence() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(() => reduced || alreadyBooted);

  useEffect(() => {
    if (done) return;
    alreadyBooted = true;
    const timers: number[] = [];
    for (let i = 1; i <= LINES.length; i++) {
      timers.push(window.setTimeout(() => setStep(i), i * STEP_MS));
    }
    timers.push(
      window.setTimeout(
        () => setDone(true),
        LINES.length * STEP_MS + HOLD_MS,
      ),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [done]);

  if (done) return null;

  return (
    <div
      aria-hidden
      className="boot-veil fixed inset-0 z-40 flex items-center justify-center bg-void px-6"
    >
      <ul className="flex w-full max-w-xs flex-col gap-1.5 text-[11px] tracking-[0.2em]">
        {LINES.slice(0, step).map(([label, status]) => (
          <li key={label} className="boot-line flex justify-between gap-4">
            <span className="text-signal-dim">{label}</span>
            <span className="text-signal">{status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
