export type Tier = "noise" | "fragments" | "partial" | "lock";

export const TIER_LABEL: Record<Tier, string> = {
  noise: "NOISE",
  fragments: "FRAGMENTS",
  partial: "PARTIAL LOCK",
  lock: "FULL LOCK",
};

export function tierFor(listeners: number, threshold = 200): Tier {
  if (listeners >= threshold) return "lock";
  if (listeners >= 50) return "partial";
  if (listeners >= 10) return "fragments";
  return "noise";
}

/** 0..1 — drives oscilloscope amplitude and the audio carrier filter. */
export function strengthOf(listeners: number, threshold = 200): number {
  return Math.min(
    1,
    Math.log(1 + Math.max(0, listeners)) / Math.log(1 + threshold),
  );
}

/** Fraction of words that resolve at a given listener count. */
export function revealFraction(listeners: number, threshold = 200): number {
  switch (tierFor(listeners, threshold)) {
    case "noise":
      return 0.045 * (listeners / 10);
    case "fragments":
      return 0.15 + 0.25 * ((listeners - 10) / 40);
    case "partial":
      return 0.5 + 0.45 * ((listeners - 50) / Math.max(1, threshold - 50));
    case "lock":
      return 1;
  }
}
