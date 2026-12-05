import { useEffect, useRef } from 'react';

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

const FPS = 30; // a slightly steppy frame rate reads more like ASCII

/**
 * Sizes a canvas to its box (DPR aware) and calls `draw` at ~30fps while
 * `running`. The clock only advances while running, so pause freezes the
 * frame and play resumes where it left off. Reduced motion: one still frame.
 */
export function useAsciiCanvas(draw: Draw, running: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let acc = 0;
    let clock = reduced ? 6 : 0;

    const paint = () => {
      if (w > 0 && h > 0) drawRef.current(ctx, w, h, clock);
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (reduced || !runningRef.current) return;
      clock += dt;
      acc += dt;
      if (acc < 1 / FPS) return;
      acc = 0;
      paint();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return ref;
}

/** Soft bloom: re-draws the canvas onto itself blurred and additive. */
export function glow(ctx: CanvasRenderingContext2D, px: number, alpha: number) {
  const c = ctx.canvas;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.filter = `blur(${px}px)`;
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}
