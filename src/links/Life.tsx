import type { CSSProperties, ReactNode } from 'react';
import type { Shelf } from './data';
import { dots, sparkle, sprite, starfield, type Ink } from './pixel';

/* The small lives around the links page, on the same one-unit grid as the postcards. They are
 * scenery: nothing here can be pressed, and all of it holds still under reduced motion. */

const css = (v: Record<string, string | number>) => v as CSSProperties;
const Inks = ({ inks, className }: { inks: Ink[]; className?: string }) => (
  <>{inks.map((p, i) => <path key={i} className={className} fill={p.fill} d={p.d} />)}</>
);
const shape = (rows: readonly string[], x: number, y: number) => sprite(rows, { X: '#000' }, x, y)[0].d;

/* ------------------------------------------------------------- the ridge */

// Laid over the middle tile of the header's ridgeline.svg (224 × 64 units).
const TWINKLE = dots(starfield(61, 224, 2, 26, 15));
const TWINKLE_2 = dots(starfield(67, 224, 3, 22, 19));
const SPARKS = [sparkle(38, 9), sparkle(176, 6), sparkle(150, 19)].join('');
const WINGS_UP = ['X...X', '.X.X.', '..X..'];
const WINGS_DOWN = ['.....', '.XXX.', 'X.X.X'];
const FLOCK: ReadonlyArray<readonly [number, number]> = [[0, 0], [8, 3], [15, 1]];
/** Fireflies over the pines: where, how long a glow takes, and when it starts. */
const FLIES: ReadonlyArray<readonly [number, number, number, number]> = [
  [52, 52, 3.4, 0], [61, 57, 4.1, -1.3], [70, 50, 3.7, -2.6], [44, 59, 4.6, -0.7],
  [156, 54, 3.9, -1.9], [167, 49, 4.3, -3.1], [174, 58, 3.6, -0.4], [148, 60, 4.8, -2.2],
];

export function RidgeLife() {
  return (
    <svg className="ln-life" viewBox="0 0 224 64" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <path className="ln-tw" fill="#fff4d6" d={TWINKLE} />
      <path className="ln-tw ln-tw-b" fill="#ffdb99" d={TWINKLE_2} />
      <path className="ln-tw ln-tw-s" fill="#fff4d6" d={SPARKS} />
      <g className="ln-shoot">
        {[1, 0.7, 0.45, 0.25, 0.12].map((a, i) => (
          <rect key={i} x={172 + i} y={3 - i} width="1" height="1" fill="#fff8e6" opacity={a} />
        ))}
      </g>
      <g className="ln-flock">
        {FLOCK.map(([x, y], i) => (
          <g key={i} className={i % 2 ? 'ln-flap-b' : undefined}>
            <path className="ln-wing-up" fill="#171130" d={shape(WINGS_UP, 214 + x, 14 + y)} />
            <path className="ln-wing-down" fill="#171130" d={shape(WINGS_DOWN, 214 + x, 14 + y)} />
          </g>
        ))}
      </g>
      {FLIES.map(([x, y, t, d], i) => (
        <rect key={i} className="ln-fly" x={x} y={y} width="1" height="1" fill="#f3ff9a" style={css({ '--t': `${t}s`, '--d': `${d}s` })} />
      ))}
    </svg>
  );
}

/* ---------------------------------------------------------- shelf marks */

// A small sprite beside each shelf's name, doing one thing of its own.
const PHONE = [
  '.ooooooo.',
  'o.......o',
  'o.11.22.o',
  'o.11.22.o',
  'o.......o',
  'o.33.44.o',
  'o.33.44.o',
  'o.......o',
  'o.......o',
  'o..ooo..o',
  '.ooooooo.',
];
const PAD = [
  '.ooooooooooo.',
  'o...........o',
  'o..w......a.o',
  'o.www....b..o',
  'o..w........o',
  'o...ooooo...o',
  '.ooo.....ooo.',
];
const MAIL = [
  'ooooooooooooo',
  'oo.........oo',
  'o.o.......o.o',
  'o..o.....o..o',
  'o...o...o...o',
  'o....o.o....o',
  'o.....o.....o',
  'o...........o',
  'ooooooooooooo',
];
const HEART = ['hh.hh', 'hhhhh', '.hhh.', '..h..'];
const HEART_BIG = ['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'];
const INK = '#f6efe3';
// The four apps' own colours, in the order the shelf lists them.
const TILES = ['#f7b24c', '#ff6a1f', '#ffc400', '#4be38f'];

function Mark({ rows, children, label }: { rows: readonly string[]; children: ReactNode; label: string }) {
  const w = rows[0].length;
  const h = rows.length;
  return (
    <svg
      className="ln-mark" data-mark={label} viewBox={`0 0 ${w} ${h}`} width={w * 2} height={h * 2}
      shapeRendering="crispEdges" aria-hidden="true" focusable="false"
    >
      {children}
    </svg>
  );
}

export function ShelfMark({ shelf }: { shelf: Shelf }) {
  if (shelf === 'apps') {
    const outline = PHONE.map((r) => r.replace(/[1-4]/g, '.'));
    return (
      <Mark rows={PHONE} label="apps">
        <path fill={INK} d={shape(outline.map((r) => r.replace(/o/g, 'X')), 0, 0)} />
        {TILES.map((c, i) => (
          <path
            key={c} className="ln-mark-tile" fill={c} style={css({ animationDelay: `${i * -0.7}s` })}
            d={shape(PHONE.map((r) => r.replace(new RegExp(`[^${i + 1}]`, 'g'), '.').replace(/\d/g, 'X')), 0, 0)}
          />
        ))}
      </Mark>
    );
  }
  if (shelf === 'games') {
    return (
      <Mark rows={PAD} label="games">
        <Inks inks={sprite(PAD.map((r) => r.replace(/[ab]/g, '.')), { o: INK, w: INK })} />
        <path className="ln-mark-a" fill="#ff3b5c" d={shape(PAD.map((r) => r.replace(/[^a]/g, '.').replace(/a/g, 'X')), 0, 0)} />
        <path className="ln-mark-b" fill="#ffb800" d={shape(PAD.map((r) => r.replace(/[^b]/g, '.').replace(/b/g, 'X')), 0, 0)} />
      </Mark>
    );
  }
  return (
    <Mark rows={MAIL} label="more">
      <path fill={INK} d={shape(MAIL.map((r) => r.replace(/o/g, 'X')), 0, 0)} />
      <path fill="#ff7aa8" d={shape(HEART.map((r) => r.replace(/h/g, 'X')), 4, 4)} />
      <path className="ln-mark-beat" fill="#ff7aa8" d={shape(HEART_BIG.map((r) => r.replace(/h/g, 'X')), 3, 3)} />
    </Mark>
  );
}
