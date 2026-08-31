import { useEffect, useRef } from "react";
import { PALETTE } from "../lib/palette";
import { useReducedMotion } from "../lib/useReducedMotion";

interface OscilloscopeProps {
  strength: number; // 0..1
  className?: string;
}

/**
 * Live phosphor trace. Canvas + requestAnimationFrame; amplitude and noise
 * mix react to signal strength. Afterglow comes from fading the previous
 * frame instead of clearing it. Renders a single static frame under
 * prefers-reduced-motion.
 */
export function Oscilloscope({ strength, className }: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strengthRef = useRef(strength);
  strengthRef.current = strength;
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;
    let phase = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.fillStyle = PALETTE.void;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      const mid = h / 2;
      const s = strengthRef.current;

      // afterglow fade
      ctx.fillStyle = PALETTE.void + "59";
      ctx.fillRect(0, 0, w, h);

      // faint reference grid
      ctx.strokeStyle = PALETTE.signalDim;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < 8; i++) {
        const x = (w / 8) * i;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      ctx.moveTo(0, mid);
      ctx.lineTo(w, mid);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // trace
      const amp = (h / 3) * (0.2 + 0.8 * s);
      const noiseAmp = (h / 3) * (1 - s) * 0.9;
      ctx.beginPath();
      ctx.strokeStyle = PALETTE.signal;
      ctx.lineWidth = Math.max(1.5, 1.2 * dpr);
      ctx.shadowColor = PALETTE.signal;
      ctx.shadowBlur = 2 + 8 * s;
      const step = Math.max(1, Math.floor(dpr));
      for (let x = 0; x <= w; x += step) {
        const t = x / w;
        const clean =
          Math.sin(t * Math.PI * 6 + phase) * 0.7 +
          Math.sin(t * Math.PI * 14 + phase * 1.7) * 0.3;
        const noise = Math.random() * 2 - 1;
        const y = mid + clean * amp + noise * noiseAmp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      phase += 0.045;
    };

    if (reduced) {
      drawFrame();
    } else {
      const loop = () => {
        drawFrame();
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
