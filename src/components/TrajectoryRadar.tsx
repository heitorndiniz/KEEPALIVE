import { memo, useEffect, useRef } from "react";
import { useAudio } from "../lib/AudioProvider";
import { radarPing, radarSweep } from "../lib/audio";
import { PALETTE } from "../lib/palette";
import { useInViewRef } from "../lib/useInView";
import { useReducedMotion } from "../lib/useReducedMotion";

/**
 * Animated trajectory display, drawn like a ground-station radar scope:
 * a sweep line rotates around the center; the probe's departure path is a
 * trail of dots that light up as the sweep passes and decay behind it —
 * math-based phosphor persistence, one canvas, one rAF loop.
 * Renders a single static frame under prefers-reduced-motion.
 */

const SIZE = 800;
const CENTER = SIZE / 2;
const SWEEP_PERIOD_MS = 8000;
const TRAIL_RAD = 1.4; // angular width of the phosphor decay behind the sweep

interface Dot {
  x: number;
  y: number;
  angle: number;
}

function quadPoint(
  p0: [number, number],
  c: [number, number],
  p1: [number, number],
  t: number,
): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
    u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1],
  ];
}

// Same geometry as the old trajectory.svg: M660 660 Q400 560 260 380 T40 60
function buildDots(): Dot[] {
  const dots: Dot[] = [];
  const segments: Array<[[number, number], [number, number], [number, number]]> = [
    [[660, 660], [400, 560], [260, 380]],
    [[260, 380], [120, 200], [40, 60]],
  ];
  for (const [p0, c, p1] of segments) {
    for (let i = 0; i < 26; i++) {
      const [x, y] = quadPoint(p0, c, p1, i / 25);
      dots.push({ x, y, angle: Math.atan2(y - CENTER, x - CENTER) });
    }
  }
  return dots;
}

const DOTS = buildDots();

const PLANETS: Array<{ x: number; y: number; r: number }> = [
  { x: 470, y: 500, r: 22 },
  { x: 330, y: 360, r: 30 },
  { x: 210, y: 240, r: 18 },
];

const DEPARTURE = { x: 660, y: 660, r: 10 };

/** 0..1 — how lit something at `angle` is, given the sweep at `theta`. */
function sweepGlow(theta: number, angle: number): number {
  const d = (theta - angle + Math.PI * 4) % (Math.PI * 2);
  return d < TRAIL_RAD ? 1 - d / TRAIL_RAD : 0;
}

/** Angle of each thing the sweep can hit, with the pitch it returns. */
const RETURNS: Array<{ angle: number; freq: number }> = [
  ...PLANETS.map((p, i) => ({
    angle: Math.atan2(p.y - CENTER, p.x - CENTER),
    freq: [523, 622, 698][i] ?? 600,
  })),
  {
    angle: Math.atan2(DEPARTURE.y - CENTER, DEPARTURE.x - CENTER),
    freq: 880, // the probe answers higher than the bodies it passed
  },
];

function TrajectoryRadarImpl({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visible = useInViewRef(canvasRef);
  const reduced = useReducedMotion();
  const { enabled } = useAudio();
  const audioRef = useRef(enabled);
  audioRef.current = enabled;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;
    let theta = -Math.PI / 2;
    let lastT = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) drawFrame(true);
    });
    ro.observe(canvas);

    const drawFrame = (staticFrame: boolean) => {
      const w = canvas.width;
      const h = canvas.height;
      const k = Math.min(w, h) / SIZE;
      const px = (v: number) => v * k;

      ctx.fillStyle = PALETTE.void;
      ctx.fillRect(0, 0, w, h);

      // polar grid
      ctx.strokeStyle = PALETTE.signalDim;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      for (const r of [110, 220, 330]) {
        ctx.moveTo(px(CENTER + r), px(CENTER));
        ctx.arc(px(CENTER), px(CENTER), px(r), 0, Math.PI * 2);
      }
      ctx.moveTo(px(CENTER), px(30));
      ctx.lineTo(px(CENTER), px(SIZE - 30));
      ctx.moveTo(px(30), px(CENTER));
      ctx.lineTo(px(SIZE - 30), px(CENTER));
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Everything below batches by brightness instead of setting shadowBlur
      // per item. Two buckets — lit and unlit — is one stroke each, and the
      // halo comes from a wide faint pass rather than a per-shape blur.

      // planets — flare when the sweep crosses them
      const planetLit: typeof PLANETS = [];
      const planetDim: typeof PLANETS = [];
      for (const p of PLANETS) {
        const glow = staticFrame
          ? 0.5
          : sweepGlow(theta, Math.atan2(p.y - CENTER, p.x - CENTER));
        (glow > 0.55 ? planetLit : planetDim).push(p);
      }
      ctx.lineWidth = Math.max(1.5, 1.2 * dpr);
      for (const [group, color, alpha] of [
        [planetDim, PALETTE.signalDim, 0.6],
        [planetLit, PALETTE.signal, 1],
      ] as const) {
        if (group.length === 0) continue;
        ctx.beginPath();
        for (const p of group) {
          ctx.moveTo(px(p.x) + px(p.r), px(p.y));
          ctx.arc(px(p.x), px(p.y), px(p.r), 0, Math.PI * 2);
        }
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // departure point — the only amber on the scope
      ctx.beginPath();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = Math.max(1.5, 1.2 * dpr);
      ctx.arc(px(DEPARTURE.x), px(DEPARTURE.y), px(DEPARTURE.r), 0, Math.PI * 2);
      ctx.stroke();

      // trajectory dots — phosphor trail behind the sweep
      const dotLit: Array<{ x: number; y: number; g: number }> = [];
      const dotDim: Array<{ x: number; y: number; g: number }> = [];
      for (const d of DOTS) {
        const g = staticFrame ? 0.7 : sweepGlow(theta, d.angle);
        (g > 0.05 ? dotLit : dotDim).push({ x: d.x, y: d.y, g });
      }
      for (const [group, color, alpha] of [
        [dotDim, PALETTE.signalDim, 0.35],
        [dotLit, PALETTE.signal, 0.95],
      ] as const) {
        if (group.length === 0) continue;
        ctx.beginPath();
        for (const d of group) {
          const r = px(2 + 2.5 * d.g);
          ctx.moveTo(px(d.x) + r, px(d.y));
          ctx.arc(px(d.x), px(d.y), r, 0, Math.PI * 2);
        }
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // the sweep itself: leading line + a few decaying trailing lines
      if (!staticFrame) {
        const reach = px(392);
        const rayTo = (a: number) => {
          ctx.moveTo(px(CENTER), px(CENTER));
          ctx.lineTo(
            px(CENTER) + Math.cos(a) * reach,
            px(CENTER) + Math.sin(a) * reach,
          );
        };

        // trailing decay, all in one stroke
        ctx.beginPath();
        for (let i = 1; i < 6; i++) rayTo(theta - i * 0.035);
        ctx.strokeStyle = PALETTE.signal;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = Math.max(1.5, 1 * dpr);
        ctx.stroke();

        // leading edge, wide faint pass then tight bright pass
        ctx.beginPath();
        rayTo(theta);
        ctx.globalAlpha = 0.18;
        ctx.lineWidth = 5 * dpr;
        ctx.stroke();
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = Math.max(1.5, 1.4 * dpr);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // center hub
        ctx.beginPath();
        ctx.fillStyle = PALETTE.signal;
        ctx.arc(px(CENTER), px(CENTER), Math.max(2, px(3)), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reduced) {
      drawFrame(true);
    } else {
      const TAU = Math.PI * 2;
      const norm = (x: number) => ((x % TAU) + TAU) % TAU;
      /** Did the sweep pass `a` while moving from `prev` to `prev + swept`? */
      const crossed = (prev: number, swept: number, a: number) => {
        const rel = norm(a - prev);
        return rel > 0 && rel <= swept;
      };

      theta = norm(theta);

      const loop = (t: number) => {
        // scrolled away: stop advancing and stop drawing, and drop the clock
        // so the sweep does not jump (or fire a burst of pings) on return
        if (!visible.current) {
          lastT = 0;
          raf = requestAnimationFrame(loop);
          return;
        }
        if (lastT !== 0) {
          const swept = ((t - lastT) / SWEEP_PERIOD_MS) * TAU;
          const prev = theta;
          theta = norm(theta + swept);

          if (audioRef.current && swept < Math.PI) {
            for (const r of RETURNS) {
              if (crossed(prev, swept, norm(r.angle))) radarPing(r.freq);
            }
            // once per revolution, the sweep itself passing the top
            if (crossed(prev, swept, 0)) radarSweep();
          }
        }
        lastT = t;
        drawFrame(false);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className={className} aria-hidden />;
}

export const TrajectoryRadar = memo(TrajectoryRadarImpl);
