import {
  memo,
  useCallback,
  useEffect,
  useRef,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  angleDelta,
  dishPosition,
  isOnBearing,
  rankRoster,
  targetBearing,
  TAU,
} from "../lib/array";
import { detentTick } from "../lib/audio";
import { PALETTE } from "../lib/palette";
import { useInViewRef } from "../lib/useInView";
import { useReducedMotion } from "../lib/useReducedMotion";

interface DishArrayProps {
  roster: RefObject<Map<string, number>>;
  youId: string | null;
  onAim: (bearing: number) => void;
  className?: string;
}

/** How far dishes sit from the rim ring. */
const RIM = 1.06;
const EASE = 0.14;

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * The receiving array. One dish per listener currently connected — the room
 * as a picture rather than a number. You drag to aim your own dish; everyone
 * sees it move. Dishes pointed at the probe's true bearing light up and reach
 * out, so a room that agrees looks visibly different from a room that does not.
 *
 * A real array pointed at a distant source aims parallel, not convergent, so
 * that is what agreement looks like here: a field of beams all lying the same
 * way.
 *
 * Bearings live in a ref, not in React state: a full room moving at once
 * would otherwise re-render the page continuously. The canvas samples the
 * ref on each frame instead.
 */
function DishArrayImpl({ roster, youId, onAim, className }: DishArrayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visible = useInViewRef(canvasRef);
  const youRef = useRef(youId);
  youRef.current = youId;
  // rendered positions, eased toward their slot so rank shifts do not teleport
  const drawn = useRef<Map<string, { x: number; y: number }>>(new Map());
  const reduced = useReducedMotion();

  // last angle that produced a click, so the detent ticks per step of travel
  const lastTick = useRef<number | null>(null);

  const aimAt = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      if (dx === 0 && dy === 0) return;

      const bearing = (Math.atan2(dy, dx) + TAU) % TAU;
      if (
        lastTick.current === null ||
        angleDelta(bearing, lastTick.current) > 0.13
      ) {
        lastTick.current = bearing;
        detentTick();
      }
      onAim(bearing);
    },
    [onAim],
  );

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    aimAt(e);
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    aimAt(e);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // the layout box is square; guard anyway so the disc is never an ellipse
      const side = Math.max(1, Math.round(Math.min(rect.width, rect.height) * dpr));
      canvas.width = side;
      canvas.height = side;
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(true);
    });
    ro.observe(canvas);

    const draw = (snap: boolean) => {
      const size = canvas.width;
      const c = size / 2;
      const R = size * 0.42;
      const target = targetBearing(Date.now());

      const ids = rankRoster([...roster.current.keys()]);
      const count = ids.length;

      ctx.fillStyle = PALETTE.void;
      ctx.fillRect(0, 0, size, size);

      // rim ring, and the probe's bearing marked on it
      const rim = R * RIM;
      ctx.strokeStyle = PALETTE.signalDim;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c, c, rim, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;

      const px = c + Math.cos(target) * rim;
      const py = c + Math.sin(target) * rim;

      // marks shrink as the field fills, so three dishes are not three specks
      const dot = clamp((R * 0.5) / Math.sqrt(Math.max(1, count)), 2 * dpr, 6 * dpr);

      let aligned = 0;
      const live = new Set(ids);
      for (const id of drawn.current.keys()) {
        if (!live.has(id)) drawn.current.delete(id);
      }

      // pass 1: settle positions and count agreement
      const placed: Array<{
        id: string;
        x: number;
        y: number;
        bearing: number;
        on: boolean;
        mine: boolean;
      }> = [];

      for (const [rank, id] of ids.entries()) {
        const slot = dishPosition(rank, count, id);
        const tx = c + slot.x * R;
        const ty = c + slot.y * R;

        let pos = drawn.current.get(id);
        if (!pos) {
          // a dish that just appeared eases in from beyond the rim
          const a = Math.atan2(slot.y, slot.x);
          pos = { x: c + Math.cos(a) * rim * 1.35, y: c + Math.sin(a) * rim * 1.35 };
          drawn.current.set(id, pos);
        }
        if (snap) {
          pos.x = tx;
          pos.y = ty;
        } else {
          pos.x += (tx - pos.x) * EASE;
          pos.y += (ty - pos.y) * EASE;
        }

        const bearing = roster.current.get(id) ?? 0;
        const on = isOnBearing(bearing, target);
        if (on) aligned += 1;
        placed.push({ id, x: pos.x, y: pos.y, bearing, on, mine: id === youRef.current });
      }

      const consensus = count > 0 ? aligned / count : 0;
      const agreeing = consensus >= 0.5 && aligned >= 2;

      // Passes 2 and 3 batch every dish of the same kind into ONE path each.
      // A room of two hundred listeners is three strokes and three fills, not
      // six hundred draw calls, and shadowBlur never appears in a loop — it
      // is the most expensive thing a canvas can do per item.
      const beam = (p: (typeof placed)[number]) => {
        const len = p.on
          ? dot * (4.5 + (agreeing ? 9 * consensus : 0))
          : dot * 2.4;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(
          p.x + Math.cos(p.bearing) * len,
          p.y + Math.sin(p.bearing) * len,
        );
      };

      const strokeGroup = (
        pick: (p: (typeof placed)[number]) => boolean,
        color: string,
        alpha: number,
        width: number,
      ) => {
        let any = false;
        ctx.beginPath();
        for (const p of placed) {
          if (!pick(p)) continue;
          beam(p);
          any = true;
        }
        if (!any) return;
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        ctx.stroke();
      };

      strokeGroup((p) => !p.mine && !p.on, PALETTE.signalDim, 0.45, 1.2 * dpr);
      strokeGroup((p) => !p.mine && p.on, PALETTE.signal, 0.8, 1.2 * dpr);
      strokeGroup((p) => p.mine, PALETTE.amber, 0.95, 1.8 * dpr);

      const fillGroup = (
        pick: (p: (typeof placed)[number]) => boolean,
        color: string,
        alpha: number,
        radius: number,
      ) => {
        let any = false;
        ctx.beginPath();
        for (const p of placed) {
          if (!pick(p)) continue;
          ctx.moveTo(p.x + radius, p.y);
          ctx.arc(p.x, p.y, radius, 0, TAU);
          any = true;
        }
        if (!any) return;
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.fill();
      };

      fillGroup((p) => !p.mine && !p.on, PALETTE.signalDim, 0.6, dot);
      fillGroup((p) => !p.mine && p.on, PALETTE.signal, 0.95, dot);

      const mine = placed.find((p) => p.mine);
      if (mine) {
        fillGroup((p) => p.mine, PALETTE.amber, 1, dot * 1.25);
        ctx.beginPath();
        ctx.strokeStyle = PALETTE.amber;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1.3 * dpr;
        ctx.arc(mine.x, mine.y, dot * 2.6, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // probe marker — brightens with how much of the array is on bearing
      ctx.beginPath();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.4 * dpr;
      ctx.shadowColor = PALETTE.amber;
      ctx.shadowBlur = 3 + 12 * consensus;
      ctx.arc(px, py, 5 * dpr, 0, TAU);
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    if (reduced) {
      draw(true);
      // still reflect other people's movements, just without animation
      const id = window.setInterval(() => draw(true), 1000);
      return () => {
        window.clearInterval(id);
        ro.disconnect();
      };
    }

    const loop = () => {
      if (visible.current) draw(false);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [reduced, roster, visible]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`touch-none ${className ?? ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
    />
  );
}

export const DishArray = memo(DishArrayImpl);
