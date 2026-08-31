import { memo } from "react";
interface SegmentMeterProps {
  /** 0..1 */
  value: number;
  segments?: number;
  locked?: boolean;
  className?: string;
}

/**
 * Segmented LED bargraph, like the strength meter on a rack receiver.
 * The leading segment pulses so the meter reads as live even when the count
 * is holding steady.
 */
function SegmentMeterImpl({
  value,
  segments = 28,
  locked = false,
  className = "",
}: SegmentMeterProps) {
  const lit = Math.max(0, Math.min(segments, Math.round(value * segments)));

  return (
    <div aria-hidden className={`flex gap-[3px] ${className}`}>
      {Array.from({ length: segments }, (_, i) => {
        const on = i < lit;
        const leading = i === lit - 1;
        return (
          <span
            key={i}
            className={`h-4 flex-1 ${
              on
                ? locked
                  ? "bg-amber"
                  : "bg-signal"
                : "bg-signal-dim opacity-40"
            } ${leading && !locked ? "seg-pulse" : ""}`}
          />
        );
      })}
    </div>
  );
}

// memoised: the station re-renders every second for its clocks
export const SegmentMeter = memo(SegmentMeterImpl);
