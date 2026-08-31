import { memo, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { isOnBearing, targetBearing, TAU } from "../lib/array";
import { arrayAgreement, bearingLock, bearingLost } from "../lib/audio";
import { CountRoll } from "./CountRoll";
import { DishArray } from "./DishArray";

interface ArraySectionProps {
  roster: RefObject<Map<string, number>>;
  youId: string | null;
  aim: (bearing: number) => void;
}

const deg = (rad: number) => Math.round((rad / TAU) * 360) % 360;

/**
 * The array, its controls and its honest tallies. The dish count is the live
 * listener count by construction — one dish exists because one person is on
 * the page. Alignment is a shared act with a visible result; it does not
 * speed up or gate the decode, and the copy never implies that it does.
 */
function ArraySectionImpl({ roster, youId, aim }: ArraySectionProps) {
  const [bearing, setBearing] = useState(0);
  const [stats, setStats] = useState({ aligned: 0, total: 0, target: 0 });

  // audio edge detection: sounds fire on transitions, never on every frame
  const wasOn = useRef<boolean | null>(null);
  const wasAgreeing = useRef(false);

  const announce = useCallback((on: boolean) => {
    if (wasOn.current === on) return;
    // stay silent for the very first reading — that is a state, not an event
    if (wasOn.current !== null) {
      if (on) bearingLock();
      else bearingLost();
    }
    wasOn.current = on;
  }, []);

  // sample the ref on a slow tick: the canvas animates from the ref itself,
  // these numbers only need to be readable
  useEffect(() => {
    const sample = () => {
      const target = targetBearing(Date.now());
      let aligned = 0;
      for (const b of roster.current.values()) {
        if (isOnBearing(b, target)) aligned += 1;
      }
      const total = roster.current.size;
      setStats({ aligned, total, target });

      const mine = youId ? roster.current.get(youId) : undefined;
      if (mine !== undefined) {
        setBearing(mine);
        // catches drifting off bearing without touching anything
        announce(isOnBearing(mine, target));
      }

      const agreeing = total > 0 && aligned / total >= 0.5 && aligned >= 2;
      if (agreeing && !wasAgreeing.current) arrayAgreement();
      wasAgreeing.current = agreeing;
    };
    sample();
    const id = window.setInterval(sample, 1000);
    return () => window.clearInterval(id);
  }, [roster, youId, announce]);

  const handleAim = useCallback(
    (b: number) => {
      setBearing(b);
      if (youId) roster.current.set(youId, b);
      announce(isOnBearing(b, targetBearing(Date.now())));
      aim(b);
    },
    [aim, roster, youId, announce],
  );

  const onBearing = isOnBearing(bearing, stats.target);
  const consensus = stats.total > 0 ? stats.aligned / stats.total : 0;

  return (
    <section className="border border-signal-dim bg-console">
      <h2 className="border-b border-signal-dim/50 px-4 py-2 text-[10px] tracking-[0.3em] text-signal-dim">
        RECEIVING ARRAY · ONE DISH PER LISTENER
      </h2>

      <div className="flex flex-col gap-4 p-4">
        <DishArray
          roster={roster}
          youId={youId}
          onAim={handleAim}
          className="aspect-square w-full max-w-sm self-center"
        />

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] tracking-[0.3em] text-signal-dim">
              DISHES ON SKY
            </span>
            <CountRoll
              value={stats.total}
              className="bloom text-sm tracking-widest text-signal"
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] tracking-[0.3em] text-signal-dim">
              ON BEARING
            </span>
            <span
              className={`text-sm tracking-widest ${
                consensus >= 0.5 && stats.aligned >= 2
                  ? "bloom-amber text-amber"
                  : "text-signal"
              }`}
            >
              {String(stats.aligned).padStart(3, "0")} /{" "}
              {String(stats.total).padStart(3, "0")}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] tracking-[0.3em] text-signal-dim">
              PROBE BEARING
            </span>
            <span className="text-sm tracking-widest text-signal">
              {String(deg(stats.target)).padStart(3, "0")}°
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="bearing"
            className="flex justify-between text-[10px] tracking-[0.3em] text-signal-dim"
          >
            <span>YOUR DISH</span>
            <span className={onBearing ? "text-amber" : "text-signal"}>
              {String(deg(bearing)).padStart(3, "0")}°{" "}
              {onBearing ? "· ON BEARING" : "· OFF BEARING"}
            </span>
          </label>
          <input
            id="bearing"
            type="range"
            min={0}
            max={359}
            value={deg(bearing)}
            onChange={(e) => handleAim((Number(e.target.value) / 360) * TAU)}
            className="w-full"
          />
          <p className="text-[10px] leading-relaxed tracking-[0.2em] text-signal-dim">
            DRAG ON THE ARRAY OR USE THE SLIDER. THE PROBE DRIFTS, SO THE
            BEARING MOVES. WHEN MOST OF THE ARRAY AGREES, THE BEAMS CONVERGE.
          </p>
        </div>
      </div>
    </section>
  );
}

// memoised: the station re-renders every second for its clocks
export const ArraySection = memo(ArraySectionImpl);
