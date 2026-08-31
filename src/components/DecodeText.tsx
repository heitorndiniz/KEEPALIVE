import { memo, useEffect, useMemo, useState, type ReactNode } from "react";
import { revealFraction } from "../lib/signal";
import { useReducedMotion } from "../lib/useReducedMotion";

const NOISE_CHARS = "▓▒░#%&@*+=<>/\\|~^";

/** Deterministic hash — every listener sees the same words resolved. */
function hash01(seed: number, i: number): number {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function maskWord(
  word: string,
  seed: number,
  wordIdx: number,
  tick: number,
  reduced: boolean,
): string {
  if (reduced) return "▒".repeat(word.length);
  let out = "";
  for (let c = 0; c < word.length; c++) {
    const h = hash01(seed + tick * 7.13, wordIdx * 31 + c);
    out += NOISE_CHARS[Math.floor(h * NOISE_CHARS.length)];
  }
  return out;
}

interface DecodeTextProps {
  body: string;
  seq: number;
  listeners: number;
  threshold: number;
  locked?: boolean;
}

/**
 * Progressive decode. Words resolve deterministically (hash of seq + word
 * index vs. reveal fraction), so the whole room watches the same fragments
 * appear. Hidden words churn as phosphor noise via one rAF loop throttled to
 * ~8fps — never one timer per character. Under prefers-reduced-motion the
 * noise freezes but words still resolve.
 */
function DecodeTextImpl({
  body,
  seq,
  listeners,
  threshold,
  locked = false,
}: DecodeTextProps) {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced || locked) return;
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      if (t - last > 125) {
        setTick((n) => (n + 1) % 1024);
        last = t;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced, locked]);

  const frac = locked ? 1 : revealFraction(listeners, threshold);
  const lines = useMemo(() => body.split("\n"), [body]);

  let wordIdx = 0;
  const nodes: ReactNode[] = lines.map((line, li) => {
    const parts: ReactNode[] = [];
    for (const [wi, word] of line.split(" ").entries()) {
      const idx = wordIdx;
      wordIdx += 1;
      if (wi > 0) parts.push(" ");
      if (locked || hash01(seq, idx) < frac) {
        parts.push(word);
      } else {
        parts.push(
          <span key={idx} className="text-signal-dim" aria-hidden>
            {maskWord(word, seq, idx, tick, reduced)}
          </span>,
        );
      }
    }
    return (
      <span key={li}>
        {parts}
        {"\n"}
      </span>
    );
  });

  return (
    <pre
      className={`font-mono text-sm leading-relaxed whitespace-pre-wrap break-words ${
        locked ? "text-amber bloom-amber" : "text-signal bloom"
      }`}
    >
      {nodes}
    </pre>
  );
}

// memoised: the station re-renders every second for its clocks
export const DecodeText = memo(DecodeTextImpl);
