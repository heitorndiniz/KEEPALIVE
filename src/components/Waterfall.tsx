import { memo, useEffect, useRef } from "react";
import { PALETTE } from "../lib/palette";
import { useInViewRef } from "../lib/useInView";
import { useReducedMotion } from "../lib/useReducedMotion";

/** The same five colours, as channels, for direct pixel writes. */
const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const VOID_RGB = rgb(PALETTE.void);
const DIM_RGB = rgb(PALETTE.signalDim);
const SIGNAL_RGB = rgb(PALETTE.signal);
const AMBER_RGB = rgb(PALETTE.amber);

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
function WaterfallImpl({ strength, locked = false, className }: WaterfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strengthRef = useRef(strength);
  strengthRef.current = strength;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const reduced = useReducedMotion();
  const visible = useInViewRef(canvasRef);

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

      // New spectrum row along the top, written as one ImageData rather than
      // a fillRect per pixel — same picture, one call instead of hundreds.
      // Intensity is a blend toward the void colour, which is exactly what
      // globalAlpha was doing, so nothing off-palette is ever produced.
      const row = ctx.createImageData(w, 1);
      const px = row.data;
      const center = w / 2;
      const width = 26 - 20 * s; // carrier narrows as the signal firms up

      for (let x = 0; x < w; x++) {
        const d = x - center;
        const carrier = Math.exp(-(d * d) / (2 * width * width)) * s;
        const floor = Math.random() * (0.34 - 0.2 * s);
        const v = Math.min(1, carrier + floor);

        let c = VOID_RGB;
        let a = 1;
        if (v >= 0.12) {
          c =
            v < 0.42
              ? DIM_RGB
              : v < 0.86 || !lockedRef.current
                ? SIGNAL_RGB
                : AMBER_RGB;
          a = 0.35 + 0.65 * v;
        }

        const i = x * 4;
        px[i] = VOID_RGB[0] + (c[0] - VOID_RGB[0]) * a;
        px[i + 1] = VOID_RGB[1] + (c[1] - VOID_RGB[1]) * a;
        px[i + 2] = VOID_RGB[2] + (c[2] - VOID_RGB[2]) * a;
        px[i + 3] = 255;
      }
      ctx.putImageData(row, 0, 0);
    };

    if (reduced) {
      // one settled screenful, no motion
      for (let i = 0; i < canvas.height; i++) drawRow();
    } else {
      const loop = (t: number) => {
        if (visible.current && t - last > ROW_MS) {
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

export const Waterfall = memo(WaterfallImpl);
