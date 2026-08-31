export const TAU = Math.PI * 2;

/** Within this much of the probe's bearing, a dish counts as on target. */
export const ON_BEARING_TOLERANCE = 0.21; // ~12°

/**
 * Where the probe currently sits, as seen from the array. Drifts one full
 * turn every two hours, so the array has to be re-aimed now and then — the
 * probe is moving, it always was. Purely derived from the clock, so every
 * listener computes the identical bearing without the server sending it.
 */
export function targetBearing(t: number): number {
  return ((t / 7_200_000) * TAU) % TAU;
}

/** Smallest absolute angle between two bearings. */
export function angleDelta(a: number, b: number): number {
  const d = Math.abs(((a - b) % TAU) + TAU) % TAU;
  return d > Math.PI ? TAU - d : d;
}

export function isOnBearing(bearing: number, target: number): boolean {
  return angleDelta(bearing, target) <= ON_BEARING_TOLERANCE;
}

const PHI = Math.PI * (3 - Math.sqrt(5));
const FILL = 0.86; // leave a margin between the outermost dish and the rim

/** Stable 32-bit hash — a listener's id alone decides where they land. */
export function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Roster order by hash, so each listener's slot is random but deterministic. */
export function rankRoster(ids: string[]): string[] {
  return [...ids].sort((a, b) => hashId(a) - hashId(b));
}

/**
 * Where one dish sits, in unit-disc coordinates.
 *
 * The slot comes from the listener's own id (via its hash rank), so everyone
 * lands somewhere different and nobody can choose their spot. Rank feeds a
 * phyllotaxis spiral so the field stays evenly packed at three listeners or
 * three hundred, and a per-id jitter breaks up the spiral so the result
 * reads as a scattered ground array rather than a sunflower.
 *
 * Rank shifts by one when someone above you in hash order joins or drops;
 * the renderer eases dishes between slots instead of teleporting them.
 */
export function dishPosition(
  rank: number,
  count: number,
  id: string,
): { x: number; y: number } {
  if (count <= 1) return { x: 0, y: 0 };

  const r = Math.sqrt((rank + 0.5) / count) * FILL;
  const a = rank * PHI;

  // jitter shrinks as the array grows, so crowded fields stay legible
  const h = hashId(id);
  const spread = 0.75 / Math.sqrt(count);
  const dr = ((h & 0xff) / 255 - 0.5) * 0.14 * spread;
  const da = (((h >>> 8) & 0xff) / 255 - 0.5) * 1.6 * spread;

  const rr = Math.max(0, Math.min(FILL, r + dr));
  return { x: Math.cos(a + da) * rr, y: Math.sin(a + da) * rr };
}
