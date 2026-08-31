import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../lib/useReducedMotion";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

interface CountRollProps {
  value: number;
  pad?: number;
  className?: string;
  /** Flash amber when the value moves up. */
  flash?: boolean;
}

/**
 * Mechanical counter — each digit is a column that slides to its target.
 * Tabular by construction: every column is the same width, so the number
 * never dances when it updates. Falls back to plain text under
 * prefers-reduced-motion.
 */
export function CountRoll({
  value,
  pad = 3,
  className = "",
  flash = true,
}: CountRollProps) {
  const reduced = useReducedMotion();
  const prev = useRef(value);
  const [rising, setRising] = useState(false);

  useEffect(() => {
    if (!flash || reduced) return;
    if (value > prev.current) {
      setRising(true);
      const id = window.setTimeout(() => setRising(false), 600);
      prev.current = value;
      return () => window.clearTimeout(id);
    }
    prev.current = value;
  }, [value, flash, reduced]);

  const text = String(Math.max(0, value)).padStart(pad, "0");
  const tone = rising ? "text-amber bloom-amber" : "";

  if (reduced) {
    return <span className={`${className} ${tone}`}>{text}</span>;
  }

  return (
    <span
      className={`inline-flex ${className} ${tone}`}
      role="text"
      aria-label={String(value)}
    >
      {text.split("").map((d, i) => (
        <span
          key={i}
          aria-hidden
          className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-baseline"
        >
          <span
            className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-500 ease-out"
            style={{ transform: `translateY(${-Number(d) * 100}%)` }}
          >
            {DIGITS.map((n) => (
              <span key={n} className="block h-[1em] leading-[1em]">
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
