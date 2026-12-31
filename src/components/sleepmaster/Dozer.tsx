import { useEffect, useRef, type ReactNode } from 'react';
import { useInView } from '../../lib/useInView';
import type { Game, Now } from '../../vendor/sleepmaster/dozer';

/* Dozer, living: asleep in his bed, getting up, or out in the day the last night bought him, drawn by
 * the game itself at a whole number of screen pixels to each of its own. */

export type Doing = 'sleep' | 'stir' | 'fight' | 'dusk';
const STIR_S = 2.05;
const DUSK_S = 0.55;
/** How far into a fight that is. A boss is announced in big letters until then, right where the headline is. */
const BLOWS_S = 1.75;

/** The picture closing to a hole and opening again, in the game's own pixels. 1 is open. */
function iris(ctx: CanvasRenderingContext2D, w: number, h: number, open: number) {
  if (open >= 1) return;
  const cx = w >> 1;
  const cy = h * 0.66;
  const r = Math.round((open * Math.hypot(cx, cy)) / 4) * 4;
  ctx.fillStyle = '#1a1126';
  for (let y = 0; y < h; y++) {
    const d = r * r - (y - cy) ** 2;
    if (d <= 0) { ctx.fillRect(0, y, w, 1); continue; }
    const x = Math.floor(Math.sqrt(d));
    ctx.fillRect(0, y, cx - x, 1);
    ctx.fillRect(cx + x, y, w, 1);
  }
}

export function Dozer({ game, day, awake, still, least = 2, onDoing, onNow, className, children }: {
  game: Game | null;
  /** The day he is having (from game.plan), once there is one. */
  day: number;
  awake: boolean;
  still: boolean;
  /** The fewest screen pixels to one of his. */
  least?: number;
  onDoing?: (d: Doing) => void;
  /** Where he is and how he is doing, a few times a second, with the latest line of his log. */
  onNow?: (now: Now, line: string) => void;
  className?: string;
  children?: ReactNode;
}) {
  const [boxRef, visible] = useInView<HTMLDivElement>('60px');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wants = useRef({ day, awake });
  const tell = useRef({ onDoing, onNow });
  const redraw = useRef(() => {});
  useEffect(() => { wants.current = { day, awake }; redraw.current(); }, [day, awake]);
  useEffect(() => { tell.current = { onDoing, onNow }; }, [onDoing, onNow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!game || !canvas || !box || !visible) return;
    const s = game.scene(canvas, 64, 64);
    let doing: Doing = still && wants.current.awake ? 'fight' : 'sleep';
    let at = 0;
    let clock = 0;
    let look = 1;
    let today = 0;
    let t = 0;
    const dress = () => s.dress({ world: 0, hour: doing === 'fight' ? 2 : doing === 'stir' ? 1 : 0, tucked: doing === 'sleep' });
    const change = (to: Doing) => { doing = to; at = 0; dress(); tell.current.onDoing?.(to); };
    const fit = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const k = Math.max(least, Math.ceil(w / 400), Math.ceil(h / 208));
      s.resize(Math.ceil(w / k), Math.ceil(h / k));
      canvas.style.width = `${s.w * k}px`;
      canvas.style.height = `${s.h * k}px`;
      dress();
    };
    const draw = (dt: number) => {
      const { day: next, awake: up } = wants.current;
      at += dt;
      clock += dt;
      // A new day opens on the first blows of a good fight.
      if (next && next !== today) { today = next; t = game.moment(today, 0, 900) + BLOWS_S; if (doing === 'fight') at = 0; }
      if (still) { const now: Doing = up && today ? 'fight' : 'sleep'; if (now !== doing) change(now); }
      else if (up && today && doing === 'sleep' && at > 0.7) change('stir');
      else if (!up && doing === 'fight') change('dusk');
      const open = still ? 1 : at / 0.7;
      if (doing === 'sleep') { s.home(0, 0, at + 3, clock); iris(s.ctx, s.w, s.h, open); }
      else if (doing === 'stir') {
        s.home(1, 0, at, clock);
        iris(s.ctx, s.w, s.h, 1 - (at - 1.5) / 0.5);
        if (at > STIR_S) change('fight');
      } else if (today) {
        if (doing === 'fight') t += dt;
        s.day(today, t, clock);
        if (doing === 'dusk') { iris(s.ctx, s.w, s.h, 1 - at / 0.5); if (at > DUSK_S) change('sleep'); } else iris(s.ctx, s.w, s.h, open);
        look += dt;
        if (doing === 'fight' && (look > 0.14 || still)) {
          look = 0;
          tell.current.onNow?.(game.now(today, t, 0), game.feed(today, t, 0, 1)[0]?.text ?? '');
        }
      }
    };
    fit();
    tell.current.onDoing?.(doing);
    const ro = new ResizeObserver(() => { fit(); draw(0); });
    ro.observe(box);
    if (still) {
      redraw.current = () => draw(0);
      draw(0);
      return () => { ro.disconnect(); redraw.current = () => {}; };
    }
    let raf = 0;
    let then = performance.now();
    const tick = (now: number) => {
      draw(Math.min(0.05, (now - then) / 1000));
      then = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [game, visible, still, least, boxRef]);

  return (
    <div className={`sm-view${className ? ` ${className}` : ''}`} ref={boxRef}>
      <canvas ref={canvasRef} hidden={!game} role="img" aria-label={awake ? 'Dozer, a small pixel hero, out fighting' : 'Dozer, a small pixel hero, asleep in his bed'} />
      {children}
    </div>
  );
}
