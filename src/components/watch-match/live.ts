import { useEffect, useLayoutEffect, useRef } from 'react';

/* One clock for every live watch face on the page. A face draws from the real time on a shared
 * animation frame while it is on screen, and not at all once it has scrolled away. Faces with a
 * sweeping hand draw every frame; the rest only when the second changes (or their size does). */

type Tick = (now: Date) => void;
const ticks = new Set<Tick>();
let raf = 0;
const loop = () => {
  const now = new Date();
  ticks.forEach((t) => t(now));
  raf = ticks.size ? requestAnimationFrame(loop) : 0;
};
function onFrame(t: Tick) {
  ticks.add(t);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => { ticks.delete(t); };
}

export type Paint = (g: CanvasRenderingContext2D, w: number, h: number, now: Date) => void;

/**
 * Keeps a canvas painted by `paint` at its displayed size (to 2× pixels) while it is on screen.
 * `smooth`: draw every frame (a sweeping hand, a moving light); otherwise once a second.
 * `paint` may change every render; the newest one is used.
 */
export function useLiveCanvas(paint: Paint, smooth: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  const dirty = useRef(true);
  // A new painter (new colours, a new face) draws at once, even on a once-a-second face.
  useLayoutEffect(() => {
    latest.current = paint;
    dirty.current = true;
  });

  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext('2d');
    if (!cv || !g) return;
    let stop = () => {};
    let second = -1;
    const draw = (now: Date) => {
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(cv.clientWidth * pr);
      const h = Math.round(cv.clientHeight * pr);
      if (!w || !h) return;
      const resized = cv.width !== w || cv.height !== h;
      if (resized) { cv.width = w; cv.height = h; }
      const s = Math.floor(now.getTime() / 1000);
      if (!smooth && !resized && !dirty.current && s === second) return;
      second = s;
      dirty.current = false;
      g.save();
      latest.current(g, w, h, now);
      g.restore();
    };
    const io = new IntersectionObserver((es) => {
      stop();
      stop = () => {};
      if (es[es.length - 1].isIntersecting) { draw(new Date()); stop = onFrame(draw); }
    }, { rootMargin: '80px' });
    io.observe(cv);
    return () => { io.disconnect(); stop(); };
  }, [smooth]);

  return ref;
}
