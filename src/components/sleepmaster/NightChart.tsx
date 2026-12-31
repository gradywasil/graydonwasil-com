import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { CELLS } from './game';

/* The night as the app charts it, a cell for each quarter hour, in blocks of its own pixels. Drag
 * across it to draw another one. */

const COLOURS = ['#ff8a65', '#4fd1c5', '#7c9bff', '#a27bff'];
const SKY = ['#141033', '#171340', '#1a164a', '#1e1a56', '#241f60', '#33276a', '#4a3170', '#6b3f72'];
const lane = (c: number) => (c <= 1 ? 0 : c - 1);

function paint(canvas: HTMLCanvasElement, cells: number[], shown: number) {
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = canvas.clientWidth);
  const h = (canvas.height = canvas.clientHeight);
  if (!ctx || !w || !h) return;
  const d = w > 460 ? 3 : 2;
  const x = (i: number) => Math.round((i * w) / CELLS / d) * d;
  const lh = Math.round(h / 4 / d) * d;
  SKY.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x(i * 5), 0, w, h); });
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 34; i++) ctx.fillRect(Math.floor(((((i * 97 + 13) % 251) / 251) * w * 0.8) / d) * d, Math.floor(((((i * 61 + 7) % 127) / 127) * h) / d) * d, d, d);
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  for (let i = 1; i < 4; i++) ctx.fillRect(0, i * lh, w, d);
  const from = cells.findIndex((c) => c > 1);
  const to = cells.findLastIndex((c) => c > 1);
  let before: number | null = null;
  for (let i = Math.max(0, from); i <= to && i < shown; i++) {
    const l = lane(cells[i]);
    const y = l * lh + d * 2;
    const tall = lh - d * 4;
    const x0 = x(i);
    const wide = x(i + 1) - x0;
    if (before !== null && before !== l) {
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(x0 - d, Math.round((Math.min(before, l) * lh + lh / 2) / d) * d, d, Math.abs(before - l) * lh);
    }
    ctx.fillStyle = COLOURS[l];
    ctx.fillRect(x0, y, wide, tall);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.fillRect(x0, y, wide, d);
    ctx.fillStyle = 'rgba(20,10,40,.35)';
    ctx.fillRect(x0, y + tall - d * 2, wide, d * 2);
    before = l;
  }
}

export function NightChart({ cells, take, still, onDraw }: {
  cells: number[];
  /** A new number plays the night in from the left. */
  take: number;
  still: boolean;
  /** A drag across the chart: the night as it now is, and whether the finger has let go. */
  onDraw?: (cells: number[], done: boolean) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef(cells);
  const shown = useRef(still ? CELLS : 0);
  const last = useRef<number | null>(null);
  const draw = useCallback(() => { if (ref.current) paint(ref.current, now.current, shown.current); }, []);

  useEffect(() => { now.current = cells; draw(); }, [cells, draw]);
  useEffect(() => {
    if (still || !take) { shown.current = CELLS; draw(); return; }
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      shown.current = Math.min(CELLS, Math.floor(((t - start) / 1000) * 46));
      draw();
      if (shown.current < CELLS) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [take, still, draw]);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(draw);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [draw]);

  const brush = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.max(0, Math.min(CELLS - 1, Math.floor(((e.clientX - r.left) / r.width) * CELLS)));
    const l = Math.max(0, Math.min(3, Math.floor(((e.clientY - r.top) / r.height) * 4)));
    const next = [...now.current];
    const from = last.current ?? i;
    for (let k = Math.min(from, i); k <= Math.max(from, i); k++) next[k] = l + 1;
    last.current = i;
    // Time before he nods off, or after he is up, is just time out of bed.
    const a = next.findIndex((c) => c > 1);
    const z = next.findLastIndex((c) => c > 1);
    now.current = next.map((c, k) => (a < 0 || k < a || k > z ? 0 : c || 1));
    shown.current = CELLS;
    draw();
    onDraw?.(now.current, false);
  };
  const end = () => {
    if (last.current === null) return;
    last.current = null;
    onDraw?.(now.current, true);
  };
  return (
    <canvas
      ref={ref}
      className="sm-chart"
      role="img"
      aria-label="A chart of the night's sleep stages. Drag to redraw it, or pick a night below."
      {...(onDraw && {
        onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => {
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* it still draws while the pointer stays on it */ }
          last.current = null;
          brush(e);
        },
        onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => { if (last.current !== null) brush(e); },
        onPointerUp: end,
        onPointerCancel: end,
      })}
    />
  );
}
