import type { CSSProperties, ReactNode } from 'react';
import { schedule } from '../lib/morse';
import {
  blocks, corners, disc, dots, glyph, glyphWidth, pct, ridge, seeded, sparkle, sprite, starfield, wedge, type Ink,
} from './pixel';

/* Each app's ticket opens on a pixel postcard of its own world, and the postcard acts out what
 * the app does: Morse's lighthouse sends its name in real Morse, Kilopixel's viewfinder re-shoots
 * the sunset in the app's own palettes, BitBounce's city plays the app's first beat on a step
 * grid, RhymePage's sky lights a verse word by word, and Watch Match reads an outfit with its
 * laser and dresses the watch to match.
 *
 * They share one grid (280 × 48 units, two CSS pixels each on a phone), one banded sky with a
 * row of dither between bands, and one field of stars. The postcard fills the banner and keeps
 * its right edge, so a phone sees its right-hand end: that is where each app's act happens.
 * The stars, sea and clouds move whenever a card is on screen; the act itself plays on the card
 * in focus (see links.css), and its first frame is the still one. */

const W = 280;
const H = 48;
const css = (v: Record<string, string | number>) => v as CSSProperties;

function Scene({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <svg
      className="ln-scene" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMax slice"
      shapeRendering="crispEdges" aria-hidden="true" focusable="false" style={style}
    >
      {children}
    </svg>
  );
}

const Inks = ({ inks, className }: { inks: Ink[]; className?: string }) => (
  <>{inks.map((p, i) => <path key={i} className={className} fill={p.fill} d={p.d} />)}</>
);

/** Where each of a sky's six bands starts. */
const BANDS = [0, 9, 16, 22, 27, 31];

function Sky({ id, bands }: { id: string; bands: readonly string[] }) {
  return (
    <>
      <defs>
        {bands.slice(0, -1).map((c, i) => (
          <pattern key={i} id={`ln-${id}-d${i}`} width="2" height="1" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill={c} />
          </pattern>
        ))}
      </defs>
      {bands.map((c, i) => <rect key={i} y={BANDS[i]} width={W} height={H - BANDS[i]} fill={c} />)}
      {bands.slice(1).map((_, i) => (
        <rect key={`d${i}`} y={BANDS[i + 1]} width={W} height="1" fill={`url(#ln-${id}-d${i})`} />
      ))}
    </>
  );
}

/** The same kind of sky on every card, each world with its own stars. */
function stars(seed: number) {
  const rnd = seeded(seed);
  return {
    a: dots(starfield(seed, W, 1, 15, 12)),
    b: dots(starfield(seed + 1, W, 2, 12, 17)),
    s: [0, 1, 2].map((i) => sparkle(40 + i * 70 + Math.floor(rnd() * 40), 3 + Math.floor(rnd() * 7))).join(''),
  };
}

function Stars({ seed, glow = '#fff6ca', warm = '#ffd9a8' }: { seed: number; glow?: string; warm?: string }) {
  const s = stars(seed);
  return (
    <>
      <path className="ln-tw" fill={glow} d={s.a} />
      <path className="ln-tw ln-tw-b" fill={warm} d={s.b} />
      <path className="ln-tw ln-tw-s" fill={glow} d={s.s} />
    </>
  );
}

const PINE = ['...k...', '..kkk..', '...k...', '..kkk..', '.kkkkk.', '..kkk..', '.kkkkk.', 'kkkkkkk', '...k...', '...k...'];

/* ------------------------------------------------------------------ Morse */

// The lighthouse sends MORSE at a steady 10 words a minute, from the app's own code table. Each
// mark leaves the lantern along the beam as a dot or a dash, with its letter under it.
const WORD = 'MORSE';
const DIT_MS = 120;
const DIT = 2; // units of tape per dit
const LAMP = 252; // the lantern's left edge: where the light and the tape leave
const TAPE_Y = 12;

const MARKS: Array<{ at: number; len: number; letter: number }> = [];
let sent = 0;
for (const s of schedule(WORD)) {
  if (s.on) MARKS.push({ at: sent, len: s.units, letter: s.letter });
  sent += s.units;
}
const MORSE_DITS = sent + 7; // the word, then the gap between words
const TAPE = MORSE_DITS * DIT;

// Two copies of the word, the one being sent and the one before it, so the tape never runs dry.
const COPIES = [0, -TAPE];
const MORSE_MARKS = COPIES.map((o) => blocks(MARKS.map((m) => [LAMP + o + m.at * DIT, TAPE_Y, m.len * DIT, 2] as const))).join('');
const MORSE_LETTERS = COPIES.map((o) => [...WORD].map((ch, li) => {
  const own = MARKS.filter((m) => m.letter === li);
  const mid = LAMP + o + (own[0].at + own[own.length - 1].at + own[own.length - 1].len) * DIT / 2;
  return glyph(ch, Math.round(mid - glyphWidth(ch) / 2), TAPE_Y + 4);
}).join('')).join('');

const MORSE_CSS =
  `@keyframes ln-m-light{${MARKS.map((m) => `${pct(m.at, MORSE_DITS)}{opacity:1}${pct(m.at + m.len, MORSE_DITS)}{opacity:0}`).join('')}100%{opacity:0}}` +
  `@keyframes ln-m-tape{to{transform:translateX(${-TAPE}px)}}`;

const LIGHTHOUSE = sprite([
  '......k......',
  '.....krk.....',
  '....krrRk....',
  '...krrrrRk...',
  '..kkkkkkkkk..',
  '...kgggggk...',
  '...kgggggk...',
  '...kgggggk...',
  '...kgggggk...',
  '.kkkkkkkkkkk.',
  '.k.k.k.k.k.k.',
  '.kkkkkkkkkkk.',
  '...kwwwwWk...',
  '...kwwwwWk...',
  '...kwwwwWk...',
  '...kwwwwWk...',
  '...krrrrRk...',
  '...krrrrRk...',
  '...krrrrRk...',
  '...krrrrRk...',
  '..kwwwwwwWk..',
  '..kwwwwwwWk..',
  '..kwwwkwwWk..',
  '..kwwwwwwWk..',
  '..krrrrrrRk..',
  '..krrrrrrRk..',
  '..krrrrrrRk..',
  '..krrrrrrRk..',
  '.kwwwwwwwwWk.',
  '.kwwwwkkwwWk.',
  '.kwwwkddkwWk.',
  '.kwwwkddkwWk.',
  'kkkkkkkkkkkkk',
  'kSSSSSSSSSSsk',
], {
  k: '#171b39', r: '#d8484b', R: '#a3354b', g: '#7a5a34', w: '#fff0cf', W: '#d3bb96', d: '#4b2a3d', s: '#3d3654', S: '#57506f',
}, 249, 6);

const BEAM = [[228, 0.5], [204, 0.34], [178, 0.21], [148, 0.11]] as const;

function Morse() {
  return (
    <Scene style={css({ '--loop': `${MORSE_DITS * DIT_MS}ms` })}>
      <style>{MORSE_CSS}</style>
      <defs>
        <clipPath id="ln-m-air"><rect x="146" width={LAMP - 146} height="34" /></clipPath>
      </defs>
      <Sky id="morse" bands={['#211b4d', '#31265e', '#56316f', '#8a4572', '#c7626b', '#fb995d']} />
      <Stars seed={3} />
      <path fill="#ffe6b0" d={disc(226, 7, 4)} />
      <path fill="#ecc98c" d={dots([[224, 5], [227, 8], [225, 9], [228, 5]])} />
      <path fill="#4b3866" d={ridge(32, [[14, 31], [30, 32], [44, 30], [60, 29], [72, 30], [88, 31], [104, 29], [116, 28], [128, 29], [140, 31], [156, 30], [170, 28], [178, 27], [186, 28], [198, 30], [212, 31], [226, 32], [240, 33]], W, 34)} />
      <rect y="34" width={W} height="14" fill="#1d2d58" />
      <rect y="34" width={W} height="1" fill="#2c4070" />
      <path fill="#16244c" d={blocks([[20, 37, 6, 1], [48, 41, 9, 1], [80, 38, 5, 1], [108, 43, 8, 1], [140, 39, 6, 1], [170, 44, 7, 1], [196, 37, 5, 1], [204, 46, 9, 1]])} />
      <path fill="#2b3f70" d={blocks([[34, 40, 4, 1], [96, 45, 5, 1], [156, 41, 4, 1], [186, 42, 5, 1]])} />
      {/* The moon on the water. */}
      <path className="ln-m-tide" fill="#ffd9a0" opacity=".55" d={blocks([[225, 36, 3, 1], [222, 41, 3, 1], [228, 41, 2, 1], [226, 46, 5, 1]])} />
      <path className="ln-m-tide" fill="#ffd9a0" opacity=".55" d={blocks([[223, 38, 2, 1], [227, 38, 3, 1], [221, 44, 3, 1], [227, 44, 3, 1]])} />
      {/* The light: off between marks, on for each dot and dash. */}
      <g className="ln-m-light ln-play">
        {BEAM.map(([from, a], i) => (
          <path key={from} fill="#ffe9a0" opacity={a} d={wedge(LAMP, 148, 13, 12, from, i ? BEAM[i - 1][0] : LAMP)} />
        ))}
      </g>
      <g clipPath="url(#ln-m-air)">
        <g className="ln-m-tape ln-play">
          <path fill="#ffc861" d={MORSE_MARKS} />
          <path fill="#fff0cf" d={MORSE_LETTERS} />
        </g>
      </g>
      <path fill="#171b39" d="M236 48V44h4v-3h4v-2h21v1h6v2h5v2h4v4z" />
      <path fill="#2e2a4a" d={blocks([[240, 41, 4, 1], [244, 39, 5, 1], [265, 40, 3, 1], [271, 42, 2, 1]])} />
      <path fill="#2c4070" d={blocks([[231, 45, 5, 1], [277, 45, 3, 1]])} />
      <Inks inks={LIGHTHOUSE} />
      <g className="ln-m-light ln-play">
        <path fill="#ffe9a0" opacity=".5" d={blocks([[250, 12, 2, 2], [259, 12, 2, 2], [255, 9, 1, 1]])} />
        <path fill="#ffd982" d={blocks([[253, 11, 5, 4]])} />
        <path fill="#fffbe0" d={blocks([[254, 12, 3, 2]])} />
      </g>
    </Scene>
  );
}

/* -------------------------------------------------------------- Kilopixel */

// A sunset over the peaks, and a viewfinder on it that draws it live in Kilopixel's own looks:
// four of the app's palettes, mapped by brightness, with a checker dither between two tones.
const KP_LOOKS = [
  ['#182b21', '#496b3c', '#91a75b', '#d9e5a0'], // Pocket green
  ['#140e24', '#a52a99', '#46cbd6', '#fff4ff'], // CGA cyan & pink
  ['#261c17', '#70503c', '#b79c70', '#efe0bc'], // Old photograph
  ['#241e49', '#9e50d4', '#fa91bd', '#d7ffe0'], // Candy shop
];
const LOOK_MS = 1500;
// Under the arrow, clear of the app's name on a phone.
const FRAME = { x: 238, y: 18, w: 38, h: 24 };

/** The sunset's shapes, drawn once and filled once per look. */
const KP: Record<string, string> = {
  sun: disc(263, 27, 6),
  'cloud-a': blocks([[190, 12, 6, 1], [187, 13, 13, 1], [184, 14, 19, 1]]),
  'cloud-b': blocks([[251, 21, 4, 1], [248, 22, 10, 1]]),
  back: ridge(28, [[12, 27], [26, 26], [40, 27], [54, 25], [68, 26], [82, 24], [96, 25], [110, 23], [124, 24], [138, 22], [150, 23], [162, 24], [174, 22], [186, 23], [198, 24], [208, 23], [216, 22], [224, 21], [230, 22], [234, 23], [238, 22], [242, 21], [245, 20], [248, 19], [251, 20], [254, 22], [256, 24], [258, 26], [260, 28], [262, 30], [270, 29], [272, 28], [274, 27], [277, 26]], W),
  snow: blocks([[248, 19, 3, 1], [246, 20, 2, 1], [251, 20, 2, 1], [245, 21, 1, 1], [252, 21, 1, 1], [224, 21, 6, 1], [222, 22, 3, 1]]),
  mid: ridge(36, [[14, 35], [30, 34], [46, 35], [62, 33], [78, 34], [94, 32], [110, 33], [126, 34], [142, 32], [158, 31], [174, 32], [190, 33], [206, 32], [220, 33], [232, 34], [244, 33], [256, 35], [266, 34], [276, 33]], W),
  front: ridge(42, [[18, 41], [38, 42], [58, 40], [78, 41], [100, 40], [122, 41], [144, 39], [166, 40], [188, 41], [206, 40], [222, 39], [234, 40], [246, 41], [258, 40], [270, 41]], W)
    + sprite(PINE, { k: '#000' }, 223, 29)[0].d,
};

/** One look of the viewfinder: the same sunset in the look's four tones. */
function Look({ n, tones }: { n: number; tones: readonly string[] }) {
  const { x, y, w, h } = FRAME;
  return (
    <>
      <g clipPath="url(#ln-kp-frame)">
        <rect x={x} y={y} width={w} height={h} fill={tones[1]} />
        <rect x={x} y="25" width={w} height="6" fill={`url(#ln-kp-${n})`} />
        <rect x={x} y="31" width={w} height={y + h - 31} fill={tones[2]} />
        <use href="#ln-kp-sun" fill={tones[3]} />
        <use className="ln-kp-cloud" href="#ln-kp-cloud-a" fill={tones[3]} />
        <use href="#ln-kp-cloud-b" fill={tones[3]} />
        <use href="#ln-kp-back" fill={tones[2]} />
        <use href="#ln-kp-snow" fill={tones[3]} />
        <use href="#ln-kp-mid" fill={tones[1]} />
        <use href="#ln-kp-front" fill={tones[0]} />
      </g>
      {tones.map((c, i) => <rect key={c} x={248 + i * 5} y="43" width="4" height="2" fill={c} />)}
    </>
  );
}

function Kilopixel() {
  const { x, y, w, h } = FRAME;
  return (
    <Scene>
      <defs>
        <clipPath id="ln-kp-frame"><rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} /></clipPath>
        {Object.entries(KP).map(([k, d]) => <path key={k} id={`ln-kp-${k}`} d={d} />)}
        {KP_LOOKS.map((tones, n) => (
          <pattern key={n} id={`ln-kp-${n}`} width="2" height="2" patternUnits="userSpaceOnUse">
            <rect width="2" height="2" fill={tones[1]} />
            <path fill={tones[2]} d="M1 0h1v1h-1zM0 1h1v1h-1z" />
          </pattern>
        ))}
      </defs>
      <Sky id="kilopixel" bands={['#392c83', '#523a99', '#7e4a9f', '#b85d93', '#ec7f8b', '#ffb779']} />
      <Stars seed={11} />
      <use href="#ln-kp-sun" fill="#ffe393" />
      <use className="ln-kp-cloud" href="#ln-kp-cloud-a" fill="#fff4d7" />
      <use href="#ln-kp-cloud-b" fill="#fff4d7" />
      <use href="#ln-kp-back" fill="#985283" />
      <use href="#ln-kp-snow" fill="#ffc9b4" />
      <use href="#ln-kp-mid" fill="#5b3474" />
      <use href="#ln-kp-front" fill="#161b39" />
      {/* The viewfinder: a new look every 1.5 seconds, focus, then the shutter. */}
      {KP_LOOKS.map((tones, n) => (
        <g
          key={n} className={n ? 'ln-kp-look ln-play' : undefined}
          style={n ? css({ animationDelay: `${-(KP_LOOKS.length - n) * LOOK_MS}ms` }) : undefined}
        >
          <Look n={n} tones={tones} />
        </g>
      ))}
      <rect className="ln-kp-flash ln-play" x={x + 1} y={y + 1} width={w - 2} height={h - 2} fill="#fff" />
      {corners(x, y, w, h, 5).map((d, i) => (
        <path
          key={i} className="ln-kp-corner ln-play" fill="#fff8ea" d={d}
          style={css({ '--fx': `${i % 2 ? -1 : 1}px`, '--fy': `${i < 2 ? 1 : -1}px` })}
        />
      ))}
      <rect className="ln-kp-rec" x={x + 3} y={y + 3} width="2" height="2" fill="#ff4a3d" />
    </Scene>
  );
}

/* -------------------------------------------------------------- BitBounce */

// A city that is a groovebox: eight towers are the eight steps, their four rows of windows are
// the four lanes, lit where the app's first pattern has a note. A yellow playhead walks the
// street in eighth notes at 118 BPM and each tower jumps as it plays.
const LANES = ['#ff5a1f', '#ffc400', '#1f6bff', '#ff3d8b']; // drums, bass, chords, lead
const BEAT = [
  [1, 0, 1, 1, 1, 0, 1, 0],
  [1, 0, 0, 1, 1, 0, 0, 1],
  [1, 0, 0, 0, 1, 0, 1, 0],
  [0, 1, 1, 0, 0, 1, 1, 1],
];
const TOPS = [24, 21, 26, 22, 20, 25, 23, 21];
const STEP_X = (i: number) => 238 + i * 5;
const ROW_Y = (lane: number) => 27 + lane * 4;

/** The rest of the city: darker blocks with a few windows awake. */
function city(seed: number, to: number) {
  const rnd = seeded(seed);
  let body = '';
  let off = '';
  const lit = ['', ''];
  for (let x = 0; x < to;) {
    const w = Math.min(4 + Math.floor(rnd() * 5), to - x);
    const top = 22 + Math.floor(rnd() * 12);
    body += `M${x} ${top}h${w}v${H - top}h${-w}z`;
    for (let y = top + 2; y < 42; y += 3) {
      for (let c = x + 1; c < x + w - 1; c += 2) {
        const r = rnd();
        const px = `M${c} ${y}h1v1h-1z`;
        if (r < 0.09) lit[0] += px;
        else if (r < 0.17) lit[1] += px;
        else if (r < 0.42) off += px;
      }
    }
    x += w;
  }
  return { body, off, lit };
}
const CITY = city(4, STEP_X(0) - 1);

function BitBounce() {
  return (
    <Scene>
      <Sky id="bitbounce" bands={['#1b1145', '#2a1858', '#47206f', '#76298a', '#b23d98', '#ff5a91']} />
      <Stars seed={23} />
      <path fill="#ffd166" d={disc(251, 14, 8, (y) => y < 15)} />
      <path fill="#ff8f5a" d={disc(251, 14, 8, (y) => y >= 15 && ![16, 18, 20, 21].includes(y))} />
      <path fill="#5c1f6e" d={ridge(33, [[18, 32], [40, 33], [62, 31], [84, 32], [106, 30], [128, 31], [150, 29], [172, 30], [194, 31], [214, 30], [236, 31], [258, 30], [270, 31]], W)} />
      <path fill="#1d1342" d={CITY.body} />
      <path fill="#35296a" d={CITY.off} />
      <path className="ln-bb-win" fill="#ffd166" d={CITY.lit[0]} />
      <path className="ln-bb-win" fill="#72fafa" d={CITY.lit[1]} />
      {TOPS.map((top, i) => {
        const x = STEP_X(i);
        const on = BEAT.map((lane) => lane[i]);
        const windows = (lit: boolean) => blocks(on.flatMap((n, lane) => (!!n === lit ? [[x + 1, ROW_Y(lane), 3, 2] as const] : [])));
        return (
          <g key={i} className="ln-bb-step ln-play" style={css({ '--i': i })}>
            {i === 4 && (
              <>
                <rect x={x + 2} y={top - 4} width="1" height="4" fill="#3c2d6e" />
                <rect className="ln-bb-beacon" x={x + 2} y={top - 5} width="1" height="1" fill="#ff4d6d" />
              </>
            )}
            <rect x={x} y={top} width="5" height={50 - top} fill="#160e38" />
            <rect x={x} y={top + 1} width="1" height={49 - top} fill="#2a1c55" />
            <rect x={x} y={top} width="5" height="1" fill={i % 2 ? '#ff8ac0' : '#72fafa'} />
            <path fill="#2b2258" d={windows(false)} />
            {on.map((n, lane) => n ? <rect key={lane} x={x + 1} y={ROW_Y(lane)} width="3" height="2" fill={LANES[lane]} /> : null)}
            <path className="ln-bb-hot" fill="#fff6dc" d={windows(true)} />
          </g>
        );
      })}
      <rect y="43" width={W} height="5" fill="#0d0824" />
      <path fill="#2e2360" d={blocks(TOPS.map((_, i) => [STEP_X(i) + 1, 44, 3, 2] as const))} />
      <rect className="ln-bb-head ln-play" x={STEP_X(0) + 1} y="44" width="3" height="2" fill="#ffe14d" />
    </Scene>
  );
}

/* -------------------------------------------------------------- RhymePage */

// The sky is ruled like a lyric sheet, and the app's two bars light up a word at a time with a
// ball hopping along them, the rhymes marked in green as the app marks them.
const VERSE = [
  [['writing', 9], ['a', 2], ['couple', 7], ['bars', 5]],
  [['empty', 6], ["brain's", 8], ['reservoirs', 12]],
] as const;
const RHYMES = new Set(['bars', 'reservoirs']);
const BEAT_MS = 380;
const LINE_Y = [21, 27];
const WORDS = VERSE.flatMap((line, l) => {
  let x = 246;
  return line.map(([word, w]) => {
    const at = { word, x, y: LINE_Y[l], w, rhyme: RHYMES.has(word) };
    x += w + 2;
    return at;
  });
});
const VERSE_BEATS = WORDS.length + 2;
const ball = (i: number) => ({ x: WORDS[i].x + Math.floor(WORDS[i].w / 2) - 1, y: WORDS[i].y - 3 });
const at = (i: number, hop = 0) => {
  const a = ball(i);
  const b = ball(Math.min(i + 1, WORDS.length - 1));
  const p = hop ? { x: Math.round((a.x + b.x) / 2), y: Math.min(a.y, b.y) - 2 } : a;
  return `{transform:translate(${p.x - ball(0).x}px,${p.y - ball(0).y}px)}`;
};
const RHYME_CSS =
  WORDS.map((_, i) => `@keyframes ln-rp-w${i}{0%{opacity:${i ? 0 : 1}}${pct(i, VERSE_BEATS)}{opacity:1}100%{opacity:1}}`).join('') +
  `@keyframes ln-rp-ball{${WORDS.map((_, i) => `${pct(i, VERSE_BEATS)}${at(i)}${i < WORDS.length - 1 ? `${pct(i + 0.5, VERSE_BEATS)}${at(i, 1)}` : ''}`).join('')}100%${at(WORDS.length - 1)}}`;

const NOTE = ['.XX.', '.X.X', '.X..', '.X..', 'XX..', 'XX..'];

function RhymePage() {
  return (
    <Scene style={css({ '--loop': `${VERSE_BEATS * BEAT_MS}ms` })}>
      <style>{RHYME_CSS}</style>
      <Sky id="rhymepage" bands={['#0d1745', '#11245a', '#143d6b', '#16597a', '#1f7f88', '#5fd1ad']} />
      <Stars seed={37} />
      <path fill="#9ff5d0" opacity=".16" d={blocks([[0, 17, W, 1], [0, 23, W, 1], [0, 29, W, 1]])} />
      <rect x="243" width="1" height="33" fill="#ff8fa3" opacity=".35" />
      <path fill="#ffefb9" d={disc(234, 10, 6)} />
      <path fill="#ecd79a" d={dots([[231, 7], [235, 9], [232, 12], [237, 13]])} />
      <path fill="#2f6f85" d={ridge(30, [[12, 29], [26, 28], [40, 29], [56, 27], [70, 28], [86, 29], [100, 27], [114, 26], [126, 27], [140, 28], [154, 27], [168, 25], [180, 26], [194, 27], [206, 26], [218, 27], [230, 28], [240, 30], [248, 32], [262, 33], [272, 32]], W)} />
      <path fill="#133e4e" d={ridge(37, [[16, 36], [30, 35], [46, 36], [62, 34], [78, 35], [94, 36], [110, 34], [126, 33], [142, 34], [158, 35], [174, 33], [190, 34], [206, 35], [220, 34], [234, 35], [248, 37], [262, 38], [272, 37]], W)} />
      <path fill="#0e1b31" d={ridge(42, [[20, 41], [40, 42], [60, 40], [84, 41], [108, 40], [132, 41], [156, 39], [180, 40], [204, 41], [224, 40], [240, 41], [252, 42], [262, 41], [272, 40]], W) + sprite(PINE, { k: '#000' }, 226, 31)[0].d} />
      {/* The verse: dim until sung, then lit, the rhymes in green. */}
      <path fill="#4d8e98" d={blocks(WORDS.map((w) => [w.x, w.y, w.w, 2] as const))} />
      {WORDS.map((w, i) => (
        <path
          key={i} className="ln-rp-word ln-play" fill={w.rhyme ? '#4be38f' : '#e9fff5'}
          style={css({ '--kf': `ln-rp-w${i}`, opacity: i ? 0 : 1 })}
          d={w.rhyme ? blocks([[w.x - 1, w.y - 1, w.w + 2, 4]]) : blocks([[w.x, w.y, w.w, 2]])}
        />
      ))}
      <rect className="ln-rp-ball ln-play" x={ball(0).x} y={ball(0).y} width="2" height="2" fill="#b8ffb6" />
      <path className="ln-rp-note" fill="#b8ffb6" d={sprite(NOTE, { X: '#000' }, 208, 24)[0].d} />
      <path className="ln-rp-note" fill="#b8ffb6" d={sprite(NOTE, { X: '#000' }, 255, 9)[0].d} />
    </Scene>
  );
}

/* ------------------------------------------------------------ Watch Match */

// An outfit on a hanger, read by the app's laser, and a watch beside it that takes the outfit's
// colours once the read is done. Two outfits take turns.
const SHIRT = [
  '..kkk...kkk..',
  '.kaaakkkaaak.',
  'kaaaaaaaaaaak',
  'kaaaaaaaaaaak',
  'kkkaaaaaaakkk',
  '..kbbbbbbbk..',
  '..kaaaaaaak..',
  '..kbbbbbbbk..',
  '..kaaaaaaak..',
  '..kkkkkkkkk..',
];
const WATCH = [
  '...sssssss...',
  '...sssssss...',
  '..kkkkkkkkk..',
  '.kmmmmmmmmmk.',
  '.km1111111mkc',
  '.km1111111mkc',
  '.km2222222mk.',
  '.km2222222mk.',
  '.km2222222mk.',
  '.km3333333mk.',
  '.km3333333mk.',
  '.kmmmmmmmmmk.',
  '..kkkkkkkkk..',
  '...sssssss...',
  '...sssssss...',
  '...sssssss...',
];
const FITS = [
  { a: '#c29e75', b: '#1e3056', face: ['#c29e75', '#1e3056', '#efe3cf'], strap: '#8a6a48' },
  { a: '#7c93d1', b: '#ff682b', face: ['#7c93d1', '#ff682b', '#dfe6f7'], strap: '#33406a' },
];
const SHIRT_Y = 23;
const shirt = (f: typeof FITS[number]) => sprite(SHIRT, { k: '#0b1124', a: f.a, b: f.b }, 246, SHIRT_Y);
const face = (f: typeof FITS[number], only = false) => sprite(
  only ? WATCH.map((r) => r.replace(/[kmc]/g, '.')) : WATCH,
  { k: '#0b1124', m: '#9aa1b3', c: '#c9ceda', s: f.strap, 1: f.face[0], 2: f.face[1], 3: f.face[2] }, 263, 21,
);

function WatchMatch() {
  return (
    <Scene>
      <Sky id="watch-match" bands={['#0c1430', '#121f45', '#1a2c57', '#26406f', '#3a5b8d', '#6b8cc2']} />
      <Stars seed={41} />
      <path fill="#22345c" d={ridge(33, [[20, 32], [44, 33], [70, 31], [96, 32], [122, 30], [148, 31], [174, 30], [198, 31], [222, 32], [246, 31], [266, 32]], W)} />
      <path fill="#0c142d" d={ridge(41, [[24, 40], [52, 41], [80, 39], [110, 40], [140, 39], [170, 40], [200, 41], [226, 40], [252, 41], [270, 40]], W)} />
      <path fill="#c9d3e6" d={sprite(['......hh.....', '........h....', '.......h.....', '......h.h....', '....hh...hh..'], { h: '#000' }, 246, SHIRT_Y - 5)[0].d} />
      <Inks inks={shirt(FITS[0])} />
      <g className="ln-wm-fit ln-play"><Inks inks={shirt(FITS[1])} /></g>
      <g className="ln-wm-scan ln-play">
        <rect x="243" y={SHIRT_Y - 1} width="19" height="1" fill="#b3e5ff" opacity=".35" />
        <rect x="243" y={SHIRT_Y} width="19" height="1" fill="#b3e5ff" />
      </g>
      <Inks inks={face(FITS[0])} />
      <g className="ln-wm-face ln-play"><Inks inks={face(FITS[1], true)} /></g>
    </Scene>
  );
}

/* ------------------------------------------------------------- the rest */

/** Any app without a postcard of its own yet: the header's valley. */
function Valley() {
  return (
    <Scene>
      <Sky id="valley" bands={['#10132c', '#1b1a44', '#32265d', '#633572', '#a4528a', '#ff9263']} />
      <Stars seed={53} />
      <path fill="#824788" d={ridge(30, [[16, 29], [36, 27], [58, 28], [80, 26], [104, 27], [128, 25], [150, 26], [172, 24], [196, 26], [220, 25], [244, 27], [264, 26]], W)} />
      <path fill="#472e6a" d={ridge(36, [[20, 35], [46, 34], [72, 35], [98, 33], [124, 34], [150, 32], [176, 33], [202, 34], [228, 33], [254, 35]], W)} />
      <path fill="#0e1124" d={ridge(42, [[24, 41], [56, 40], [88, 41], [120, 39], [152, 40], [184, 41], [216, 40], [248, 41]], W)} />
    </Scene>
  );
}

const SCENES: Record<string, () => ReactNode> = {
  morse: Morse,
  kilopixel: Kilopixel,
  bitbounce: BitBounce,
  rhymepage: RhymePage,
  'watch-match': WatchMatch,
};

/** The postcard across the top of an app's ticket. */
export function Postcard({ id }: { id: string }) {
  const Card = SCENES[id] ?? Valley;
  return <Card />;
}
