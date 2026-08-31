import { useEffect, useRef } from "react";
import { PALETTE } from "../lib/palette";
import { useReducedMotion } from "../lib/useReducedMotion";

interface WaterfallProps {
  /** 0..1 — carrier prominence */
  strength: number;
  locked?: boolean;
  className?: string;
}

const ROW_MS = 55;

/**
 * Spectral waterfall. Each row is one spectrum snapshot; the image scrolls
 * down so the display reads as history flowing away. As strength rises, a
 * carrier spike sharpens out of the noise floor at the center frequency —
 * which is exactly what more listeners buy you.
 */
export function Waterfall({
  strength,
  locked = false,
  className,
}: WaterfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strengthRef = useRef(strength);
  strengthRef.current = strength;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // fixed internal resolution — cheap, and the chunky pixels are the look
      canvas.width = 240;
      canvas.height = Math.max(24, Math.round((rect.height / rect.width) * 240));
      ctx.fillStyle = PALETTE.void;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawRow = () => {
      const w = canvas.width;
      const s = strengthRef.current;

      // scroll everything down one pixel
      ctx.drawImage(canvas, 0, 1);

      // new spectrum row along the top
      const center = w / 2;
      const width = 26 - 20 * s; // carrier narrows as the signal firms up
      for (let x = 0; x < w; x++) {
        const d = Math.abs(x - center);
        const carrier = Math.exp(-(d * d) / (2 * width * width)) * s;
        const floor = Math.random() * (0.34 - 0.2 * s);
        const v = Math.min(1, carrier + floor);
        if (v < 0.12) {
          ctx.fillStyle = PALETTE.void;
        } else if (v < 0.42) {
          ctx.fillStyle = PALETTE.signalDim;
        } else if (v < 0.86 || !lockedRef.current) {
          ctx.fillStyle = PALETTE.signal;
        } else {
          ctx.fillStyle = PALETTE.amber;
        }
        ctx.globalAlpha = v < 0.12 ? 1 : 0.35 + 0.65 * v;
        ctx.fillRect(x, 0, 1, 1);
      }
      ctx.globalAlpha = 1;
    };

    if (reduced) {
      // one settled screenful, no motion
      for (let i = 0; i < canvas.height; i++) drawRow();
    } else {
      const loop = (t: number) => {
        if (t - last > ROW_MS) {
          drawRow();
          last = t;
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className}
      style={{ imageRendering: "pixelated" }}
    />
  );
}
