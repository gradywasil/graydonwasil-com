/* Pixel art for the links page, drawn as SVG paths on a one-unit grid. Render it with
 * shapeRendering="crispEdges" so a unit stays a hard square at any size. */

export interface Ink { fill: string; d: string }
type Point = readonly [x: number, y: number];

/** Rows of characters, one per pixel: each character takes its colour from `inks`, and '.' is
 *  clear. A run of one colour along a row becomes one rectangle, and each colour one path. */
export function sprite(rows: readonly string[], inks: Readonly<Record<string, string>>, x = 0, y = 0): Ink[] {
  const paths = new Map<string, string>();
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length;) {
      const ch = row[c];
      let n = 1;
      while (row[c + n] === ch) n++;
      if (ch !== '.') {
        if (!inks[ch]) throw new Error(`No ink for "${ch}"`);
        paths.set(ch, (paths.get(ch) ?? '') + `M${x + c} ${y + r}h${n}v1h${-n}z`);
      }
      c += n;
    }
  });
  return [...paths].map(([ch, d]) => ({ fill: inks[ch], d }));
}

/** Ground seen side on, from x = 0 to `w`: it starts `y0` high and each [x, y] step sets the
 *  height from that x on. Everything below it, down to `floor`, is filled. */
export function ridge(y0: number, steps: readonly Point[], w: number, floor = 48): string {
  return `M0 ${floor}V${y0}${steps.map(([x, y]) => `H${x}V${y}`).join('')}H${w}V${floor}z`;
}

/** Single pixels. */
export const dots = (points: readonly Point[]) => points.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('');

/** Pixel rectangles: [x, y, w, h]. */
export const blocks = (rects: ReadonlyArray<readonly [number, number, number, number]>) =>
  rects.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('');

/** A filled pixel circle (a sun or a moon), row by row. `keep` can leave rows out. */
export function disc(cx: number, cy: number, r: number, keep: (y: number) => boolean = () => true): string {
  let d = '';
  for (let y = -r; y < r; y++) {
    const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2));
    if (half > 0 && keep(cy + y)) d += `M${cx - half} ${cy + y}h${half * 2}v1h${-half * 2}z`;
  }
  return d;
}

/** A light beam as a pixel wedge: it leaves a point at x = `apex` and opens to `spread` units
 *  above and below y by x = `far`, a whole unit at a time. `from` and `to` draw a slice of it. */
export function wedge(apex: number, far: number, y: number, spread: number, from = far, to = apex): string {
  const half = (x: number) => Math.max(1, Math.round(((apex - x) / (apex - far)) * spread));
  let d = '';
  for (let x = from; x < to;) {
    const h = half(x);
    let n = 1;
    while (x + n < to && half(x + n) === h) n++;
    d += `M${x} ${y - h}h${n}v${h * 2}h${-n}z`;
    x += n;
  }
  return d;
}

/** The four corners of a camera frame, `len` units along each side. */
export function corners(x: number, y: number, w: number, h: number, len: number): string[] {
  const r = x + w;
  const b = y + h;
  const l = len - 1;
  return [
    `M${x} ${y}h${len}v1h${-l}v${l}h-1z`,
    `M${r - len} ${y}h${len}v${len}h-1v${-l}h${-l}z`,
    `M${x} ${b - len}h1v${l}h${l}v1h${-len}z`,
    `M${r - 1} ${b - len}h1v${len}h${-len}v-1h${l}z`,
  ];
}

/** A small 3–5 by 5 pixel face, for the few words the scenes spell. */
const FONT: Record<string, readonly string[]> = {
  M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'],
  O: ['.XX.', 'X..X', 'X..X', 'X..X', '.XX.'],
  R: ['XXX.', 'X..X', 'XXX.', 'X.X.', 'X..X'],
  S: ['.XXX', 'X...', '.XX.', '...X', 'XXX.'],
  E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'],
  C: ['.XX', 'X..', 'X..', 'X..', '.XX'],
};

/** The width of one letter, in units. */
export const glyphWidth = (ch: string) => FONT[ch]?.[0].length ?? 3;

/** One letter as a path with its top left corner at x, y. */
export function glyph(ch: string, x: number, y: number): string {
  const rows = FONT[ch];
  if (!rows) throw new Error(`No glyph for "${ch}"`);
  return sprite(rows, { X: '#000' }, x, y)[0]?.d ?? '';
}

/** A small seeded random source, so every card draws the same sky on every visit. */
export function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stars spread evenly across `w`: one in every `every` units, at a random spot inside it. */
export function starfield(seed: number, w: number, top: number, bottom: number, every: number): Point[] {
  const rnd = seeded(seed);
  const out: Point[] = [];
  for (let x = 0; x < w; x += every) out.push([x + Math.floor(rnd() * (every - 2)), top + Math.floor(rnd() * (bottom - top))]);
  return out;
}

/** A small plus-shaped sparkle, centred on x, y. */
export const sparkle = (x: number, y: number) => `M${x - 1} ${y}h3v1h-3zM${x} ${y - 1}h1v3h-1z`;

/** A percentage of a loop, short enough for a keyframe selector. */
export const pct = (at: number, of: number) => `${+((at / of) * 100).toFixed(3)}%`;
