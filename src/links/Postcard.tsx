import type { CSSProperties, ReactNode } from 'react';
import { SHOW_SORTSWIPER } from '../data/site';
import { SHOW_WRISTFOB } from '../data/site';
import { SHOW_PSYCHO_SPLIT } from '../data/site';
import { SHOW_SLEEPMASTER } from '../data/site';
import { schedule } from '../lib/morse';
import {
  blocks, corners, disc, dots, glyph, glyphWidth, pct, ridge, seeded, sparkle, sprite, starfield, wedge, type Ink,
} from './pixel';

/* Each app's ticket opens on a pixel postcard of its own world, and the postcard acts out what
 * the app does: Morse's lighthouse sends its name in real Morse, Kilopixel's viewfinder re-shoots
 * the sunset in the app's own palettes, BitBounce's city plays the app's first beat on a step
 * grid, RhymePage's sky lights a verse word by word, Watch Match reads an outfit with its
 * laser and dresses the watch to match, and Cufflink's watch hears a sentence, the words fly
 * into an iPhone that types them onto a card, and Copy pastes them as a message.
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

/* --------------------------------------------------------------- Cufflink */

// The whole idea, left to right in one 8-second loop, big enough to read on a phone. Something
// is said (a speech bubble fills a word at a time) to an Apple Watch, whose button goes red with
// a waveform under it; the iPhone's island opens into its Live Activity and a red card starts
// on its History screen. The words fly from the watch into the island (blue, writing), the card
// types them out and turns green, Copy is tapped, and the text lands beside the phone as a sent
// message. The same five word shapes are in the bubble, the card and the message, so the eye
// can follow them. The loop starts, and holds still, on that last frame: the message pasted.
const CL_LOOP_MS = 8000;
type Span = readonly [from: number, to: number];
type Rect = readonly [x: number, y: number, w: number, h: number];
/** The loop, in percent: pasted (also the still frame), rest, talk, send, write, ready, pasted. */
const PASTED: Span[] = [[0, 8], [82, 100]];
const TALK: Span = [12, 40];
const SEND: Span = [40, 56];
const WRITE: Span = [56, 68];
const READY: Span = [68, 82];
/** Spans, typed as such. */
const sp = (...spans: Span[]) => spans;

const shownAt = (spans: readonly Span[], t: number) => spans.some(([a, b]) => t >= a && t < b);
/** Keyframes that show a part only in its spans, stepping, and end as they began. */
const clKeys = (name: string, spans: readonly Span[]) => {
  const ts = [...new Set([0, ...spans.flat(), 100])].sort((a, b) => a - b);
  return `@keyframes ${name}{${ts.map((t) => `${t}%{opacity:${shownAt(spans, t === 100 ? 0 : t) ? 1 : 0}}`).join('')}}`;
};
const clStyle = (name: string, spans: readonly Span[]) => css({ '--kf': name, opacity: shownAt(spans, 0) ? 1 : 0 });

/** What is said: five words on two lines, their widths the same wherever they are written. */
const CL_WORDS: ReadonlyArray<readonly [dx: number, line: number, w: number]> = [[0, 0, 4], [5, 0, 3], [9, 0, 5], [0, 1, 4], [5, 1, 6]];
const words = (x: number, y: number, gap = 2): Rect[] => CL_WORDS.map(([dx, line, w]) => [x + dx, y + line * gap, w, 1]);

/** The Apple Watch, face on, on an emerald sport band that runs out of the scene. */
const CL_WATCH_X = 203;
const CL_WATCH = sprite([
  ...Array(4).fill('...jjjjjjjjjjJj...'),
  '..kkkkkkkkkkkkkk..',
  '.kMMMMMMMMMMMMMMk.',
  ...Array(3).fill('kMbbbbbbbbbbbbbbmk'),
  ...Array(3).fill('kMbbbbbbbbbbbbbbmkcc'),
  ...Array(9).fill('kMbbbbbbbbbbbbbbmk'),
  '.kmmmmmmmmmmmmmmk.',
  '..kkkkkkkkkkkkkk..',
  ...Array(12).fill('...jjjjjjjjjjJj...').map((r, i) => (i % 3 === 1 ? '...jjjjjjojjjJj...' : r)),
], { j: '#0a8f63', J: '#077050', o: '#043d2a', k: '#020805', M: '#8a9690', m: '#4a5550', b: '#000', c: '#b9c4bf' }, CL_WATCH_X, 13);
/** The app's one big button on the watch: mint with a mic, red with stop, blue sending it up. */
const BUTTON_RING = ['...oooo...', '.oooooooo.', '.oooooooo.', 'oooooooooo', 'oooooooooo', 'oooooooooo', 'oooooooooo', '.oooooooo.', '.oooooooo.', '...oooo...'];
const button = (fill: string, glyph: readonly string[]) => sprite(
  BUTTON_RING.map((r, y) => [...r].map((ch, x) => (glyph[y]?.[x] === 'i' ? 'i' : ch)).join('')),
  { o: fill, i: fill === '#3cf2a8' ? '#03140d' : '#fff' }, CL_WATCH_X + 4, 20,
);
const MIC = ['', '....ii', '...iiii', '...iiii', '.i.iiii.i', '.i..ii..i', '..iiiiii', '....ii', '...iiii'].map((r) => r.padEnd(10, '.'));
const STOP = ['', '', '', '...iiii', '...iiii', '...iiii', '...iiii'].map((r) => r.padEnd(10, '.'));
const UP = ['', '', '....ii', '...iiii', '..iiiiii', '....ii', '....ii', '....ii'].map((r) => r.padEnd(10, '.'));
/** Its waveform under the button while it listens, in two frames. */
const bars = (x: number, base: number, hs: readonly number[]): Rect[] => hs.map((h, i) => [x + i * 2, base - h + 1, 1, h]);

/** What was said, in a bubble over the watch, a word at a time. */
const SAY_BUBBLE = blocks([[202, 2, 16, 1], [201, 3, 18, 7], [202, 10, 16, 1], [210, 11, 3, 1], [211, 12, 1, 1]]);
const SAID = words(203, 5);

/** The iPhone: a titanium rim, black bezel and screen, running off the bottom of the scene. */
const PHONE_RIM = blocks([[238, 3, 20, 1], [237, 4, 22, 1], [236, 5, 24, 43]]);
const PHONE_BEZEL = blocks([[238, 4, 20, 1], [237, 5, 22, 43]]);
const SCREEN = blocks([[239, 6, 18, 1], [238, 7, 20, 41]]);
const ISLAND_REST = blocks([[244, 7, 8, 3]]);
const ISLAND_OPEN = blocks([[241, 7, 14, 1], [240, 8, 16, 3], [241, 11, 14, 1]]);
/** The History screen: its name, the new transcript's card, and earlier transcripts. */
const TITLE = blocks([[239, 14, 9, 1]]);
const CARD = blocks([[239, 16, 18, 15]]);
const KICK = blocks([[240, 17, 5, 1]]);
const TYPED = words(240, 20);
const COPY: Rect = [240, 25, 9, 3];
const COPY_INK = blocks([[241, 26, 1, 1], [243, 26, 5, 1]]);
const COPY_RING = blocks([[239, 24, 11, 1], [239, 28, 11, 1], [239, 25, 1, 3], [249, 25, 1, 3]]);
const ROWS = blocks([[239, 33, 18, 4], [239, 38, 18, 4], [239, 43, 18, 4]]);
const ROW_TEXT = blocks([[240, 34, 10, 1], [240, 39, 7, 1], [240, 44, 12, 1]]);

/** The words on their way, from beside the watch's crown into the island, a unit at a time. */
const HOPS: ReadonlyArray<readonly [number, number]> = [[0, 0], [3, -4], [6, -8], [9, -10], [12, -12], [15, -13], [18, -13], [20, -12]];
const FLY_FROM = { x: 223, y: 21 };
const FLYERS = CL_WORDS.map(([, , w], i) => ({ w, at: SEND[0] + 1 + i * 2 }));
const flyKeys = (name: string, at: number, dur = 6) => {
  const f = (n: number) => +n.toFixed(2);
  const step = dur / (HOPS.length - 1);
  const last = HOPS[HOPS.length - 1];
  return `@keyframes ${name}{0%{opacity:0;transform:none}${f(at)}%{opacity:1;transform:none}` +
    HOPS.slice(1).map(([x, y], i) => `${f(at + (i + 1) * step)}%{opacity:1;transform:translate(${x}px,${y}px)}`).join('') +
    `${f(at + dur + 0.5)}%{opacity:0;transform:translate(${last[0]}px,${last[1]}px)}100%{opacity:0}}`;
};

/** The pasted message beside the phone, popping in small, then whole. */
const SENT_SMALL = blocks([[265, 24, 10, 5]]);
const SENT = blocks([[263, 21, 16, 1], [262, 22, 18, 9], [263, 31, 16, 1], [276, 32, 3, 1], [278, 33, 1, 1]]);
const SENT_TEXT = words(264, 24, 3);

const LIVE: Span = [TALK[0], READY[1]];
const LANDED: Span[] = [...PASTED, [WRITE[0], 100]];

/** Every part that comes and goes: when it shows, its ink and its shape. */
const CL_PARTS: Array<{ id: string; spans: readonly Span[]; fill: string; d: string; alt?: 'a' | 'b' }> = [
  // Said: the bubble fills a word at a time, and each word leaves it as it flies.
  { id: 'bubble', spans: sp([TALK[0], SEND[1] - 4]), fill: '#f2fbf6', d: SAY_BUBBLE },
  ...SAID.map((r, i) => ({ id: `said${i}`, spans: sp([TALK[0] + 2 + i * 4.5, FLYERS[i].at]), fill: '#0d3b2b', d: blocks([r]) })),
  // The watch's button.
  { id: 'rec', spans: sp(TALK), fill: '#ff453a', d: '' },
  { id: 'up', spans: sp(SEND), fill: '#3d9bff', d: '' },
  { id: 'wave-a', spans: sp(TALK), fill: '#ff453a', d: blocks(bars(CL_WATCH_X + 4, 32, [1, 3, 2, 3, 1])), alt: 'a' },
  { id: 'wave-b', spans: sp(TALK), fill: '#ff453a', d: blocks(bars(CL_WATCH_X + 4, 32, [2, 1, 3, 1, 2])), alt: 'b' },
  // The island: closed at rest, open as a Live Activity from the first word until it is copied.
  { id: 'island', spans: sp(LIVE), fill: '#000', d: ISLAND_OPEN },
  { id: 'i-rec', spans: sp(TALK), fill: '#ff453a', d: blocks([[241, 8, 3, 3]]) },
  { id: 'i-wave-a', spans: sp(TALK), fill: '#ff453a', d: blocks(bars(247, 10, [1, 3, 2, 3, 1])), alt: 'a' },
  { id: 'i-wave-b', spans: sp(TALK), fill: '#ff453a', d: blocks(bars(247, 10, [2, 1, 3, 1, 2])), alt: 'b' },
  { id: 'i-ring', spans: sp([SEND[0], WRITE[1]]), fill: '#3d9bff', d: blocks([[241, 8, 3, 1], [241, 10, 3, 1], [241, 9, 1, 1], [243, 9, 1, 1], [247, 9, 7, 1]]) },
  { id: 'i-copy', spans: sp(READY), fill: '#3cf2a8', d: blocks([[241, 8, 2, 2], [242, 9, 2, 2], [247, 8, 7, 3]]) },
  { id: 'i-copy-ink', spans: sp(READY), fill: '#03140d', d: blocks([[248, 9, 5, 1]]) },
  // The card: red while it listens, blue while it writes, then green with the words typed in.
  { id: 'c-rec', spans: sp(TALK), fill: '#3a1210', d: CARD },
  { id: 'c-rec-ink', spans: sp(TALK), fill: '#ff453a', d: KICK },
  { id: 'c-wave-a', spans: sp(TALK), fill: '#ff453a', d: blocks(bars(241, 26, [2, 4, 3, 5, 2, 4, 3, 1])), alt: 'a' },
  { id: 'c-wave-b', spans: sp(TALK), fill: '#ff453a', d: blocks(bars(241, 26, [4, 2, 5, 2, 4, 1, 3, 2])), alt: 'b' },
  { id: 'c-write', spans: sp([SEND[0], WRITE[0]]), fill: '#0e2440', d: CARD },
  { id: 'c-write-ink', spans: sp([SEND[0], WRITE[0]]), fill: '#3d9bff', d: KICK },
  { id: 'c-write-lines', spans: sp([SEND[0], WRITE[0]]), fill: '#24476e', d: blocks(TYPED) },
  { id: 'card', spans: LANDED, fill: '#155c43', d: CARD },
  { id: 'kick', spans: LANDED, fill: '#3cf2a8', d: KICK },
  ...TYPED.map((r, i) => ({ id: `typed${i}`, spans: sp(...PASTED, [WRITE[0] + 1 + i * 2, 100]), fill: '#f2fbf6', d: blocks([r]) })),
  { id: 'copy', spans: sp(...PASTED, [READY[0], 100]), fill: '#3cf2a8', d: blocks([COPY]) },
  { id: 'copy-ink', spans: sp(...PASTED, [READY[0], 100]), fill: '#03140d', d: COPY_INK },
  { id: 'tap', spans: sp([READY[0] + 6, READY[0] + 9]), fill: '#f2fbf6', d: blocks([COPY]) },
  { id: 'tap-ring', spans: sp([READY[0] + 7, READY[0] + 11]), fill: '#b8ffe0', d: COPY_RING },
  // Pasted.
  { id: 'sent-small', spans: sp([PASTED[1][0], PASTED[1][0] + 2]), fill: '#0a8f63', d: SENT_SMALL },
  { id: 'sent', spans: sp(PASTED[0], [PASTED[1][0] + 2, 100]), fill: '#0a8f63', d: SENT },
  { id: 'sent-text', spans: sp(PASTED[0], [PASTED[1][0] + 2, 100]), fill: '#f2fbf6', d: blocks(SENT_TEXT) },
];

const CL_CSS =
  CL_PARTS.map((p) => clKeys(`ln-cl-${p.id}`, p.spans)).join('') +
  FLYERS.map((f, i) => flyKeys(`ln-cl-fly${i}`, f.at)).join('');

function ClPart({ id, spans, fill, d, alt }: (typeof CL_PARTS)[number]) {
  const ink = <path fill={fill} d={d} />;
  return (
    <g className="ln-cl ln-play" style={clStyle(`ln-cl-${id}`, spans)}>
      {alt ? <g className={`ln-cl-alt ln-play${alt === 'b' ? ' ln-cl-b' : ''}`}>{ink}</g> : ink}
    </g>
  );
}

function Cufflink() {
  const part = (id: string) => CL_PARTS.find((p) => p.id === id)!;
  return (
    <Scene style={css({ '--loop': `${CL_LOOP_MS}ms` })}>
      <style>{CL_CSS}</style>
      <Sky id="cufflink" bands={['#020a07', '#04140d', '#072318', '#0b3424', '#104a33', '#1a6a4a']} />
      <Stars seed={59} glow="#c8ffe6" warm="#7dffcb" />
      <path fill="#13704f" d={disc(176, 10, 5)} />
      <path fill="#0d3b2b" d={ridge(33, [[18, 32], [42, 33], [66, 31], [92, 32], [118, 30], [144, 31], [170, 30], [196, 31], [220, 32], [240, 33], [262, 34], [272, 33]], W)} />
      <path fill="#05150e" d={ridge(41, [[22, 40], [50, 41], [78, 39], [106, 40], [136, 39], [166, 40], [196, 41], [212, 42], [262, 43], [272, 42]], W) + sprite(PINE, { k: '#000' }, 186, 32)[0].d} />

      {/* The watch, its button at rest (mint, a mic), and what it does while it listens and sends. */}
      <Inks inks={CL_WATCH} />
      <Inks inks={button('#3cf2a8', MIC)} />
      <g className="ln-cl ln-play" style={clStyle('ln-cl-rec', part('rec').spans)}><Inks inks={button('#ff453a', STOP)} /></g>
      <g className="ln-cl ln-play" style={clStyle('ln-cl-up', part('up').spans)}><Inks inks={button('#3d9bff', UP)} /></g>

      {/* The iPhone, on the app's History screen. */}
      <path fill="#7d8a84" d={PHONE_RIM} />
      <path fill="#000" d={PHONE_BEZEL} />
      <path fill="#0b2219" d={SCREEN} />
      <path fill="#000" d={ISLAND_REST} />
      <path fill="#f2fbf6" d={TITLE} />
      <path fill="#123528" d={ROWS} />
      <path fill="#5d8a76" d={ROW_TEXT} />

      {CL_PARTS.filter((p) => p.d).map((p) => <ClPart key={p.id} {...p} />)}
      {FLYERS.map((f, i) => (
        <rect
          key={i} className="ln-cl ln-play" x={FLY_FROM.x} y={FLY_FROM.y} width={f.w} height="2" fill="#f2fbf6"
          style={css({ '--kf': `ln-cl-fly${i}`, opacity: 0 })}
        />
      ))}
    </Scene>
  );
}

/* ------------------------------------------------------------ SortSwiper */

// The sky is the camera roll, and four tabbed folders stand under it. In one 9-second loop:
// photos flick by (a sunset, a cat, a receipt); a hand drags the receipt down into the pink folder,
// which swallows it and hops; then three photos are ticked, snap into one stack with a count on it,
// and go into the mint folder together. The loop starts, and holds still, on the frame that says it
// all: the hand holding the stack over the open folder.
//
// It is worked out when the card is first drawn, not when this file loads, so that while the app is
// hidden (SHOW_SORTSWIPER) none of it ships.
const SS_LOOP_MS = 9000;
/** Its ticket's own rules, here and not in links.css for the same reason. Pink stock (BitBounce beside it
 *  has the violet); a smaller name on the narrowest phones, to clear the photos; and more of the camera
 *  roll across the sky wherever the name is not in the way. */
const SS_TICKET =
  ".ln-app[data-world='sortswiper']{--paper:#ffe6f1;--button:#ff8fc4}" +
  "@media (max-width:359px){.ln-app[data-world='sortswiper'] .ln-app-name{font-size:21px}}" +
  '.ln-ss-roll{display:none}@media (min-width:560px){.ln-ss-roll{display:inline}}';

// Photos, 20 × 22 with a paper border (p), and small ones, 12 × 14, for ticking.
const SS_SUNSET = [
  'pppppppppppppppppppp', 'paaaaaaaaaaaaaaaaaap', 'paaaaaaaaaaaaaaaaaap', 'paaaaaaaaaaaaaaaaaap', 'paaaaaaaaaaaaaaaaaap',
  'pbbbbbbbbbbbbbbbbbbp', 'pbbbbbbbyyyybbbbbbbp', 'pbbbbbyyyyyyyybbbbbp', 'pbbbbyyyyyyyyyybbbbp', 'pmmmyyyyyyyyyyyymmmp',
  'pmmmyyyyyyyyyyyymmmp', 'pmmyyyyyyyyyyyyyymmp', 'pmmyyyyyyyyyyyyyymmp', 'pvvvvvvvvvvvvvvvvvvp', 'pvvvvyyyyyyyyyyvvvvp',
  'pvvvvvvvvvvvvvvvvvvp', 'pvvvvvyyyyyyyyvvvvvp', 'pvvvvvvvvvvvvvvvvvvp', 'pvvvvvvvyyyyvvvvvvvp', 'pvvvvvvvvvvvvvvvvvvp',
  'pvvvvvvvvvvvvvvvvvvp', 'pppppppppppppppppppp',
];
const SS_CAT = [
  'pppppppppppppppppppp', 'pggggggggggggggggggp', 'pggooggggggggggooggp', 'pggoooggggggggoooggp', 'pggonooggggggoonoggp',
  'pggooooooooooooooggp', 'pggooooosoosoooooggp', 'pgoooooooooooooooogp', 'pgoooooooooooooooogp', 'pgoooddooooooddooogp',
  'pgoooddooooooddooogp', 'pgoooddooooooddooogp', 'pgoooooooooooooooogp', 'pgooooowwwwwwooooogp', 'pgoooowwwnnwwwoooogp',
  'pgoooowwwddwwwoooogp', 'pgooooowwwwwwooooogp', 'pggooooooooooooooggp', 'pgggoooooooooooogggp', 'pgggoooooooooooogggp',
  'pggooooooooooooooggp', 'pppppppppppppppppppp',
];
const SS_RECEIPT = [
  'pppppppppppppp', 'pppppppppppppp', 'ppppddddddpppp', 'pppppppppppppp', 'pppppllllppppp', 'pppppppppppppp', 'pplllllpppllpp',
  'pppppppppppppp', 'ppllllppppllpp', 'pppppppppppppp', 'ppllllllppllpp', 'pppppppppppppp', 'pplplplplplppp', 'pppppppppppppp',
  'ppddddpppdddpp', 'ppddddpppdddpp', 'pppppppppppppp', 'ppdpddpdpdddpp', 'ppdpddpdpdddpp', 'pppppppppppppp', 'pppppppppppppp',
  'pp.pp.pp.pp.pp',
];
const SS_SMALL_SUNSET = [
  'pppppppppppp', 'paaaaaaaaaap', 'paaaaaaaaaap', 'pbbbbbbbbbbp', 'pbbbyyyybbbp', 'pbbyyyyyybbp', 'pmyyyyyyyymp',
  'pmyyyyyyyymp', 'pvvvvvvvvvvp', 'pvvyyyyyyvvp', 'pvvvvvvvvvvp', 'pvvvyyyyvvvp', 'pvvvvvvvvvvp', 'pppppppppppp',
];
const SS_SMALL_CAT = [
  'pppppppppppp', 'pggggggggggp', 'pgoggggggogp', 'pgooggggoogp', 'pgoooooooogp', 'pgoooooooogp', 'pgodoooodogp',
  'pgodoooodogp', 'pgoowwwwoogp', 'pgoownnwoogp', 'pgoowwwwoogp', 'pggooooooggp', 'pggggggggggp', 'pppppppppppp',
];
const SS_SMALL_PEAK = [
  'pppppppppppp', 'pssssssssssp', 'psyyssswsssp', 'psyysswwwssp', 'psssswwwwwsp', 'pssshhwwhhsp', 'psshhhhhhhhp',
  'pshhhhhhhhhp', 'phhhhhhhhhhp', 'pttttttttttp', 'pttTTtttTTtp', 'pttttttttttp', 'pttttttttttp', 'pppppppppppp',
];
/** A pointing hand, the tip of its finger 3 in from its left edge. */
const SS_HAND = [
  '..kkk.......', '.kwwwk......', '.kwwwk......', '.kwwwk......', '.kwwwkkkk...', '.kwwwkwwkkk.', '.kwwwkwwkwwk',
  'kkwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', '.kwwwwwwwwwk', '..kwwwwwwwk.', '..kwwwwwwwk.', '..kkkkkkkkk.',
];
const SS_BADGE = ['..ppppp..', '.pooooop.', 'poowwwoop', 'pooooowop', 'pooowwoop', 'pooooowop', 'poowwwoop', '.pooooop.', '..ppppp..'];
const SS_TICK = ['.ppppp.', 'pooooop', 'poooowp', 'powowop', 'poowoop', 'pooooop', '.ppppp.'];
/** What each folder is for: favourites, bills, the ones you love, work. */
const SS_MARKS = {
  star: ['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.'],
  bill: ['..x..', '.xxxx', 'x.x..', '.xxx.', '..x.x', 'xxxx.', '..x..'],
  heart: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  work: ['..xxx..', 'xxxxxxx', 'xxx.xxx', 'xxxxxxx', 'xxxxxxx'],
};
const SS_INKS = {
  p: '#fffaff', k: '#14101f', w: '#ffffff', o: '#6632ef', a: '#e8559c', b: '#ff8fc4', m: '#ffb643', y: '#fff3c4', v: '#321593',
  g: '#46e9ca', n: '#ff8fc4', d: '#321593', l: '#a39cc0', s: '#8fd6ff', h: '#5566dd', t: '#2fb67c', T: '#208a5c',
};
/** The cat's own coat, over the shared inks. */
const SS_COAT = { ...SS_INKS, o: '#ff9d3c', s: '#d9712a', d: '#14101f', w: '#fff3e0' };

/** A picture resized on the grid, taking the nearest pixel, so it stays pixel art. */
const fit = (rows: readonly string[], w: number, h: number) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) =>
  rows[Math.floor(((y + 0.5) * rows.length) / h)][Math.floor(((x + 0.5) * rows[0].length) / w)]).join(''));

/** A picture leant over by `deg`, redrawn on the grid the same way. */
function lean(rows: readonly string[], deg: number) {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [w, h] = [rows[0].length, rows.length];
  const W2 = Math.ceil(w * c + h * Math.abs(s));
  const H2 = Math.ceil(h * c + w * Math.abs(s));
  return Array.from({ length: H2 }, (_, y) => Array.from({ length: W2 }, (_, x) => {
    const [dx, dy] = [x + 0.5 - W2 / 2, y + 0.5 - H2 / 2];
    return rows[Math.floor(dy * c - dx * s + h / 2)]?.[Math.floor(dx * c + dy * s + w / 2)] ?? '.';
  }).join(''));
}

interface Folder { x: number; back: string; deep: string; front: string; light: string; ink: string; mark: readonly string[]; peek: string }
/** A fat tabbed folder, 19 wide. Shut, papers show over its front; open, the front leans out and the inside shows. */
function folder(f: Folder, open = false) {
  const x = f.x;
  const back: Ink[] = [
    { fill: f.back, d: blocks([[x + 1, 30, 7, 1], [x, 31, 9, 2], [x, 33, 19, 11]]) },
    ...(open
      ? [{ fill: f.deep, d: blocks([[x + 1, 34, 17, 6]]) }]
      : [{ fill: f.peek, d: blocks([[x + 11, 31, 6, 5]]) }, { fill: '#fffaff', d: blocks([[x + 4, 32, 9, 4]]) }, { fill: '#c9bfe6', d: blocks([[x + 4, 34, 9, 1]]) }]),
  ];
  const top = open ? 39 : 35;
  const markX = x + Math.round((19 - f.mark[0].length) / 2);
  const front: Ink[] = [
    { fill: f.front, d: open ? blocks([[x - 1, 39, 21, 3], [x, 42, 19, 4]]) : blocks([[x, 36, 19, 9], [x + 1, 45, 17, 1]]) },
    { fill: f.light, d: open ? blocks([[x - 1, 38, 21, 1]]) : blocks([[x + 1, top, 17, 1]]) },
    ...sprite(open ? f.mark.slice(0, 6) : f.mark, { x: f.ink }, markX, open ? 40 : 37 + Math.floor((8 - f.mark.length) / 2)),
  ];
  return { back, front };
}

function sortSwiperScene() {
  const art = {
    sunset: { big: SS_SUNSET, small: SS_SMALL_SUNSET, inks: SS_INKS as Record<string, string> },
    cat: { big: SS_CAT, small: SS_SMALL_CAT, inks: SS_COAT as Record<string, string> },
    receipt: { big: SS_RECEIPT, small: SS_RECEIPT, inks: SS_INKS as Record<string, string> },
    peak: { big: fit(SS_SMALL_PEAK, 20, 22), small: SS_SMALL_PEAK, inks: SS_INKS as Record<string, string> },
  };
  type Pic = keyof typeof art;
  /** Rows centred on cx, cy. */
  const at = (rows: readonly string[], inks: Record<string, string>, cx: number, cy: number) =>
    sprite(rows, inks, Math.round(cx - rows[0].length / 2), Math.round(cy - rows.length / 2));
  /** The same shape in ink, a unit out all round: an edge between a photo and what is behind it. */
  const edge = (rows: readonly string[], cx: number, cy: number): Ink[] => [[-1, 0], [1, 0], [0, -1], [0, 1]]
    .flatMap(([dx, dy]) => at(rows.map((r) => r.replace(/[^.]/g, 'k')), { k: '#14101f' }, cx + dx, cy + dy));
  const photo = (rows: readonly string[], pic: Pic, cx: number, cy: number) => [...edge(rows, cx, cy), ...at(rows, art[pic].inks, cx, cy)];

  // Where things are: the photo up in the sky, between a phone's app name (to 216 at 390 wide) and the corner arrow
  // (from 262, down to 18), and the middles of the two folders that get used.
  const [CX, CY] = [241, 14];
  const [PINK, MINT] = [229, 249];
  const folders = {
    lilac: { x: 200, back: '#7f6be0', deep: '#2b1b72', front: '#a99bff', light: '#d3cbff', ink: '#321593', mark: SS_MARKS.star, peek: '#46e9ca' },
    pink: { x: 220, back: '#d95c98', deep: '#5c1c49', front: '#ff8fc4', light: '#ffc6e1', ink: '#7a1f55', mark: SS_MARKS.bill, peek: '#ffb643' },
    mint: { x: 240, back: '#22b39c', deep: '#0d4a4a', front: '#46e9ca', light: '#bcffe2', ink: '#0b4f4b', mark: SS_MARKS.heart, peek: '#ff8fc4' },
    amber: { x: 260, back: '#d9871f', deep: '#5f3410', front: '#ffb643', light: '#ffdf9e', ink: '#7a430c', mark: SS_MARKS.work, peek: '#8fd6ff' },
  } satisfies Record<string, Folder>;

  const parts: Array<{ id: string; spans: readonly Span[]; inks: Ink[] }> = [];
  const show = (id: string, spans: readonly Span[], inks: Ink[]) => parts.push({ id, spans, inks });
  const lift = (inks: Ink[], dy: number) => inks.map((i) => ({ fill: i.fill, d: i.d.replace(/M(\d+) (\d+)/g, (_, x, y) => `M${x} ${+y + dy}`) }));
  const shut = (f: Folder) => { const { back, front } = folder(f); return [...back, ...front]; };

  // The two folders that get used: shut, open behind what goes in, and hopping once it has swallowed it.
  const pink = { open: sp([50, 59]), up: 2, at: 59 };
  const mint = { open: sp([0, 14], [87, 100]), up: 3, at: 14 };
  for (const [id, f, use] of [['pink', folders.pink, pink], ['mint', folders.mint, mint]] as const) {
    const t = use.at;
    show(`${id}-shut`, id === 'pink' ? sp([0, 50], [61, 63], [64.5, 100]) : sp([16, 18], [19.5, 87]), shut(f));
    show(`${id}-hop`, sp([t, t + 2]), lift(shut(f), -use.up));
    show(`${id}-hop-b`, sp([t + 4, t + 5.5]), lift(shut(f), -1));
    show(`${id}-open`, use.open, folder(f, true).back);
  }

  // Browse: each photo comes in from the right, its neighbours turned away on either side.
  const side = (pic: Pic, cx: number) => at(fit(art[pic].big, 6, 16), art[pic].inks, cx, CY);
  const mid = (pic: Pic, cx: number) => at(fit(art[pic].big, 12, 19), art[pic].inks, cx, CY);
  const [L, R] = [226, 256];
  show('in', sp([22, 23.5]), mid('sunset', 250));
  show('sunset', sp([23.5, 31]), at(art.sunset.big, art.sunset.inks, CX, CY));
  show('sunset-sides', sp([23.5, 31]), [...side('peak', L), ...side('cat', R)]);
  show('flick-a', sp([31, 32.5]), [...mid('sunset', 231), ...mid('cat', 250)]);
  show('cat', sp([32.5, 40]), at(art.cat.big, art.cat.inks, CX, CY));
  show('cat-sides', sp([32.5, 40]), [...side('sunset', L), ...side('receipt', R)]);
  show('flick-b', sp([40, 41.5]), [...mid('cat', 231), ...mid('receipt', 250)]);
  show('receipt', sp([41.5, 50]), at(SS_RECEIPT, SS_INKS, CX, CY));
  show('receipt-sides', sp([41.5, 50]), [...side('cat', L), ...side('peak', R)]);

  // File: the receipt leans, comes down and shrinks into the pink folder.
  show('file-a', sp([50, 52.5]), at(lean(SS_RECEIPT, 10), SS_INKS, 237, 16));
  show('file-b', sp([52.5, 55]), at(lean(fit(SS_RECEIPT, 13, 20), 14), SS_INKS, 232, 21));
  show('file-c', sp([55, 57]), at(lean(fit(SS_RECEIPT, 12, 17), 8), SS_INKS, PINK + 1, 29));
  show('file-d', sp([57, 59]), at(fit(SS_RECEIPT, 11, 12), SS_INKS, PINK + 1, 36));

  // Group: three photos, a tick on each (it lifts), then one stack.
  const row: Array<readonly [Pic, number, number]> = [['sunset', 229, 69], ['cat', 242, 72], ['peak', 255, 75]];
  for (const [pic, x, t] of row) {
    show(`pick-${pic}`, sp([64.5, t]), at(art[pic].small, art[pic].inks, x, 15));
    show(`picked-${pic}`, sp([t, 79]), [...at(art[pic].small, art[pic].inks, x, 13), ...at(SS_TICK, SS_INKS, x + 4, 20)]);
  }
  show('snap', sp([79, 81]), [...photo(art.sunset.small, 'sunset', 235, 13), ...photo(art.peak.small, 'peak', 247, 13), ...photo(art.cat.small, 'cat', 241, 14)]);
  const stack = (cx: number, cy: number, k = 1): Ink[] => {
    const size = (pic: Pic) => fit(art[pic].big, Math.round(16 * k), Math.round(18 * k));
    return [
      ...at(lean(size('sunset'), -14), art.sunset.inks, cx - 8 * k, cy + 2), ...at(lean(size('peak'), 14), art.peak.inks, cx + 6 * k, cy + 2),
      ...photo(size('cat'), 'cat', cx, cy + 1),
    ];
  };
  const hold: Span[] = sp([0, 8], [90.5, 100]);
  show('stack-a', sp([81, 87]), stack(240, 14));
  show('stack-b', sp([87, 90.5]), stack(244, 15));
  show('stack', hold, stack(MINT - 3, 18));
  show('drop-a', sp([8, 10]), stack(MINT - 1, 24));
  show('drop-b', sp([10, 12]), stack(MINT, 31, 0.8));
  show('drop-c', sp([12, 14]), stack(MINT, 37, 0.6));

  // In front of what goes in: the open folders' fronts, then the count, then the hand.
  show('pink-front', pink.open, folder(folders.pink, true).front);
  show('mint-front', mint.open, folder(folders.mint, true).front);
  for (const [id, spans, x, y] of [
    ['a', sp([81, 87]), 249, 5], ['b', sp([87, 90.5]), 253, 6], ['c', hold, 255, 8], ['d', sp([8, 10]), 257, 14],
  ] as const) show(`count-${id}`, spans, at(SS_BADGE, SS_INKS, x + 0.5, y + 0.5));
  for (const [i, [spans, x, y]] of ([
    [sp([45, 47]), 251, 25], [sp([47, 50]), 246, 19], [sp([50, 52.5]), 242, 21], [sp([52.5, 55]), 237, 26], [sp([55, 57]), 236, 32],
    [sp([83, 85]), 251, 25], [sp([85, 87]), 246, 19], [sp([87, 90.5]), 250, 20], [hold, 252, 23], [sp([8, 10]), 254, 29],
  ] as const).entries()) show(`hand-${i}`, spans, sprite(SS_HAND, SS_INKS, x - 3, y));

  // A folder that has just been fed throws a few sparkles.
  for (const [id, x, t] of [['pink', PINK, 59], ['mint', MINT, 14]] as const) {
    const big = id === 'mint';
    show(`${id}-spark`, sp([t, t + 2.5]), [{ fill: '#fff3c4', d: sparkle(x - 6, 25) + sparkle(x + 7, 24) + (big ? sparkle(x, 20) : '') }]);
    show(`${id}-spark-b`, sp([t + 2.5, t + 5]), [{ fill: big ? '#bcffe2' : '#ffc6e1', d: dots([[x - 9, 21], [x + 10, 20], [x - 3, 19], [x + 4, 22], ...(big ? [[x, 14], [x - 7, 15], [x + 8, 14]] as const : [])]) }]);
  }

  return {
    parts,
    still: [...shut(folders.lilac), ...shut(folders.amber)],
    css: parts.map((p) => clKeys(`ln-ss-${p.id}`, p.spans)).join(''),
    // Wider than a phone, the roll goes on across the sky.
    roll: ([['peak', 208], ['sunset', 192], ['cat', 176], ['peak', 161], ['sunset', 146]] as const).map(([pic, x], i) =>
      at(fit(art[pic].big, 8 - Math.floor(i / 2), 13 - i), art[pic].inks, x, CY)),
  };
}

let ssScene: ReturnType<typeof sortSwiperScene> | undefined;

function SortSwiper() {
  const s = (ssScene ??= sortSwiperScene());
  return (
    <Scene style={css({ '--loop': `${SS_LOOP_MS}ms` })}>
      <style>{SS_TICKET + s.css}</style>
      <Sky id="sortswiper" bands={['#14101f', '#1c1338', '#28195a', '#372180', '#4a2ba8', '#6238cf']} />
      <Stars seed={83} glow="#e4dcff" warm="#ffc6e1" />
      <path fill="#2c1a6b" d={ridge(34, [[18, 33], [40, 32], [64, 33], [90, 31], [116, 32], [142, 30], [168, 31], [194, 33], [216, 34], [244, 33], [264, 34]], W)} />
      <path fill="#170f33" d={ridge(42, [[22, 41], [50, 42], [80, 40], [108, 41], [138, 40], [166, 41], [190, 43], [276, 43]], W) + sprite(PINE, { k: '#000' }, 184, 33)[0].d} />
      {s.roll.map((inks, i) => <g key={i} className="ln-ss-roll" opacity={0.5 - i * 0.08}><Inks inks={inks} /></g>)}
      <Inks inks={s.still} />
      {s.parts.map((p) => (
        <g key={p.id} className="ln-cl ln-play" style={clStyle(`ln-ss-${p.id}`, p.spans)}><Inks inks={p.inks} /></g>
      ))}
    </Scene>
  );
}

/* -------------------------------------------------------------- Wristfob */

// The back door, at night, in one 8-second loop. An Apple Watch as big as the scene allows shows the
// app's four keys, three ivory and one coral, which is also its icon. The coral key goes in and the
// code comes up big with a line under it that drains; the lamps on the door's keypad light one per
// digit, and the door opens and spills light over the pavement and the watch. The line runs out, the
// digits turn to dots, the keys come back and the door shuts. The loop starts, and holds still, on the
// code with the door open.
//
// It is worked out when the card is first drawn, not when this file loads, so that while the app is
// hidden (SHOW_WRISTFOB) none of it ships.
const WF_LOOP_MS = 8000;
/** Its ticket's own rules, here and not in links.css for the same reason: steel stock, a coral button,
 *  and the shade behind the name ending sooner, so it does not fall on the watch. On narrow phones the line
 *  under the name wraps to clear the watch, and on the narrowest the scene moves over, losing some door. */
const WF_TICKET =
  ".ln-app[data-world='wristfob']{--paper:#e8eef8;--button:#ff8c73}" +
  ".ln-app[data-world='wristfob'] .ln-banner::after{background:linear-gradient(100deg,#11122dec,#171530ad 34%,transparent 58%)}" +
  "@media (max-width:379px){.ln-app[data-world='wristfob'] .ln-app-status{max-width:12ch}}" +
  "@media (max-width:349px){.ln-app[data-world='wristfob'] .ln-app-name{font-size:20px}" +
  ".ln-app[data-world='wristfob'] .ln-banner{background:#0b1323}.ln-app[data-world='wristfob'] .ln-scene{translate:20px 0}}";

/** The code, in the largest digits four of which fit across the watch: 12 tall, strokes 2 wide. */
const WF_DIGITS = [
  ['xx..xx', 'xx..xx', 'xx..xx', 'xx..xx', 'xx..xx', 'xxxxxx', 'xxxxxx', '....xx', '....xx', '....xx', '....xx', '....xx'],
  ['.xxxx.', 'xxxxxx', 'xx..xx', 'xx..xx', 'xx..xx', '.xxxx.', 'xxxxxx', 'xx..xx', 'xx..xx', 'xx..xx', 'xxxxxx', '.xxxx.'],
  ['.xxxx.', 'xxxxxx', 'xx..xx', '....xx', '....xx', '...xxx', '..xxx.', '.xxx..', 'xxx...', 'xx....', 'xxxxxx', 'xxxxxx'],
  ['..xx', '.xxx', 'xxxx', '..xx', '..xx', '..xx', '..xx', '..xx', '..xx', '..xx', '..xx', '..xx'],
];

function wristfobScene() {
  // The loop, in percent. The code is up from SHOWN, through the end and the start, to GONE.
  const [GONE, KEYS, PRESS, SHOWN, AJAR, OPEN] = [44, 49, 67, 73, 88, 91];
  const LAMPS = [76, 79, 82, 85];
  const code = sp([0, GONE], [SHOWN, 100]);

  const parts: Array<{ id: string; spans: readonly Span[]; inks: Ink[] }> = [];
  const show = (id: string, spans: readonly Span[], inks: Ink[]) => parts.push({ id, spans, inks });
  const ink = (fill: string, ...r: Rect[]): Ink => ({ fill, d: blocks(r) });

  // The watch: 36 × 40, steel, its screen 30 × 34, on a coral band that runs out of the scene.
  const [X, Y] = [206, 4];
  const watch = [
    ink('#ff745e', [X + 6, 0, 24, 5], [X + 6, 43, 24, 5]),
    ink('#e84e40', [X + 6, 3, 24, 1], [X + 6, 44, 24, 1], [X + 28, 0, 2, 4], [X + 28, 44, 2, 4]),
    ink('#e8eef8', [X + 3, Y, 30, 1], [X + 1, Y + 1, 34, 38], [X, Y + 3, 36, 34], [X + 3, Y + 39, 30, 1]),
    ink('#7b8ca6', [X + 3, Y + 39, 30, 1], [X + 34, Y + 3, 2, 34], [X + 2, Y + 38, 32, 1], [X + 36, 13, 2, 7]),
    ink('#04070f', [X + 3, Y + 2, 30, 36], [X + 2, Y + 3, 32, 34]),
  ];

  // The four keys, as on the icon: the top right one is coral.
  const key = (cx: number, cy: number, coral: boolean, inset = 0): Ink[] => {
    const [x, y, n] = [X + 4 + cx * 15 + inset, Y + 6 + cy * 15 + inset, 13 - inset * 2];
    const [face, light, dark] = coral ? ['#ff745e', '#ff8c73', '#e84e40'] : ['#fff3de', '#fff8eb', '#e9dac1'];
    return [
      ink(face, [x + 1, y, n - 2, n], [x, y + 1, n, n - 2]),
      ink(light, [x + 1, y, n - 2, 2]),
      ink(dark, [x, y + n - 3, n, 2], [x + 1, y + n - 1, n - 2, 1]),
    ];
  };
  const ivory = [...key(0, 0, false), ...key(0, 1, false), ...key(1, 1, false)];
  show('keys', sp([KEYS, SHOWN]), ivory);
  show('coral', sp([KEYS, PRESS]), key(1, 0, true));
  // Pressed: it goes in, and a ring stands where its edge was.
  const [px, py] = [X + 19, Y + 6];
  show('press', sp([PRESS, SHOWN]), [
    ink('#fff3de', [px + 1, py - 1, 11, 1], [px + 1, py + 13, 11, 1], [px - 1, py + 1, 1, 11], [px + 13, py + 1, 1, 11]),
    ...key(1, 0, true, 2),
  ]);

  // The code, under a scrap of its key; then the line, draining; then dots.
  show('tag', sp([0, KEYS], [SHOWN, 100]), [ink('#ff745e', [X + 4, 11, 4, 4]), ink('#7b8ca6', [X + 10, 12, 13, 2])]);
  const at = [X + 4, X + 12, X + 20, X + 28];
  show('code', code, WF_DIGITS.flatMap((d, i) => sprite(d, { x: '#fff3de' }, at[i], 19)));
  show('dots', sp([GONE, KEYS]), [ink('#fff3de', ...at.map((x, i): Rect => [x + (i === 3 ? 0 : 1), 23, 4, 4]))]);
  const STEPS = 14;
  const up = 100 - SHOWN + GONE;
  show('track', sp([0, KEYS], [SHOWN, 100]), [ink('#213047', [X + 4, 35, 28, 2])]);
  for (let i = 0; i < STEPS; i++) {
    // Each two units of the line stay until it has drained past them.
    const until = SHOWN + ((STEPS - i) / STEPS) * up;
    const spans = until > 100 ? sp([0, +(until - 100).toFixed(2)], [SHOWN, 100]) : sp([SHOWN, +until.toFixed(2)]);
    show(`line${i}`, spans, [ink('#ff745e', [X + 4 + i * 2, 35, 2, 2])]);
  }

  // The door, in its frame, below the corner arrow, and the keypad beside it.
  const [DX, DY] = [258, 21];
  const shut = [
    ink('#3d5378', [DX, DY, 18, 24]),
    ink('#51698f', [DX, DY, 18, 1], [DX, DY, 1, 24]),
    ink('#2b3c5a', [DX + 3, DY + 3, 12, 7], [DX + 3, DY + 13, 12, 8]),
    ink('#ffd890', [DX + 2, DY + 11, 3, 1]),
  ];
  const wall = [
    ink('#18253d', [244, 0, 36, 45]),
    // A few bricks.
    ink('#213252', [246, 3, 5, 1], [253, 6, 5, 1], [246, 11, 5, 1], [250, 9, 5, 1], [247, 38, 5, 1], [250, 41, 5, 1], [253, 17, 4, 1], [245, 18, 4, 1]),
    ink('#0b1323', [244, 0, 1, 45]),
    ink('#7b8ca6', [DX - 2, DY - 2, 22, 2], [DX - 2, DY, 2, 24], [DX + 18, DY, 2, 24]),
    // The keypad: a tall dark plate with four dark lamps, one over the other (two by two, it is a window).
    ink('#7b8ca6', [246, 20, 8, 19]),
    ink('#0b1323', [247, 21, 6, 17]),
    ink('#33456a', ...LAMPS.map((_, i): Rect => [248, 22 + i * 4, 4, 3])),
  ];
  show('door-shut', sp([KEYS, AJAR]), shut);
  show('door-ajar', sp([GONE + 2, KEYS], [AJAR, OPEN]), [
    ink('#ffd890', [DX, DY, 18, 24]), ink('#3d5378', [DX + 7, DY, 11, 24]), ink('#51698f', [DX + 7, DY, 1, 24]),
    ink('#2b3c5a', [DX + 10, DY + 3, 6, 7], [DX + 10, DY + 13, 6, 8]), ink('#c99f62', [DX - 6, 45, 14, 1]),
  ]);
  show('door-open', sp([0, GONE + 2], [OPEN, 100]), [
    // The hall, the leaf standing open against its hinge, and the light over the pavement and up the watch.
    ink('#ffd890', [DX, DY, 18, 24]), ink('#fff3de', [DX + 3, DY + 4, 8, 20]), ink('#f0b96a', [DX, DY + 22, 14, 2]),
    ink('#3d5378', [DX + 14, DY - 1, 5, 26]), ink('#51698f', [DX + 14, DY - 1, 1, 26]), ink('#ffd890', [DX + 15, DY + 12, 1, 2]),
    ink('#ffd890', [DX - 4, 45, 19, 1], [DX - 11, 46, 25, 1], [DX - 18, 47, 31, 1]),
    ink('#ffd890', [X + 35, 22, 1, 17], [X + 34, 30, 1, 10], [X + 36, 16, 2, 4]),
  ]);
  LAMPS.forEach((t, i) => show(`lamp${i}`, sp([0, KEYS], [t, 100]), [
    ink('#ffd890', [248, 22 + i * 4, 4, 3]), ink('#ffffff', [249, 23 + i * 4, 2, 1]),
  ]));

  return { parts, still: [...wall, ...watch], css: parts.map((p) => clKeys(`ln-wf-${p.id}`, p.spans)).join('') };
}

let wfScene: ReturnType<typeof wristfobScene> | undefined;

function Wristfob() {
  const s = (wfScene ??= wristfobScene());
  return (
    <Scene style={css({ '--loop': `${WF_LOOP_MS}ms` })}>
      <style>{WF_TICKET + s.css}</style>
      <Sky id="wristfob" bands={['#0b1323', '#111c31', '#18253d', '#213047', '#6b3f4e', '#c95f55']} />
      <Stars seed={97} glow="#fff3de" warm="#ff8c73" />
      {/* The street: gables, chimneys and a few lit windows, then the pavement. */}
      <path fill="#1b2840" d={ridge(35, [[14, 33], [30, 36], [48, 32], [52, 30], [56, 32], [72, 35], [90, 33], [110, 36], [126, 31], [142, 34], [150, 29], [154, 34], [168, 32], [186, 35], [200, 33], [222, 35]], W)} />
      <path fill="#0b1323" d={ridge(40, [[20, 38], [38, 41], [60, 37], [66, 35], [70, 37], [88, 40], [106, 38], [130, 41], [146, 37], [164, 40], [178, 36], [182, 34], [186, 36], [200, 40]], W)} />
      <path className="ln-tw ln-tw-b" fill="#ffd890" d={dots([[64, 40], [65, 40], [150, 40], [151, 40], [181, 39], [182, 39], [190, 41]])} />
      <path fill="#2a3a57" d={blocks([[0, 45, W, 3]])} />
      <path fill="#3a4c6d" d={blocks([[0, 45, W, 1]])} />
      <Inks inks={s.still} />
      {s.parts.map((p) => (
        <g key={p.id} className="ln-cl ln-play" style={clStyle(`ln-wf-${p.id}`, p.spans)}><Inks inks={p.inks} /></g>
      ))}
    </Scene>
  );
}

/* ---------------------------------------------------------- Psycho Split */

// The sun is an eye, and the road is a staircase coming out of it (the game's icon, awake). In one
// 9-second loop: the one-eyed runner is in two halves, one coral and one mint, each on its own leg,
// while the eye stares; two gold halves come down the stairs, they catch them and snap together; the
// lid comes down, and behind it the world turns over, rings of sky changing from the eye outwards and
// the hills hanging from the top; there the runner dodges a striped post; the lid turns the world back,
// and the next post splits the runner again. The loop starts, and holds still, on the split.
//
// Nothing strobes: the two worlds only change places behind the closed lid, a ring at a time, and each
// stays over three seconds.
//
// It is worked out when the card is first drawn, not when this file loads, so that while the game is
// hidden (SHOW_PSYCHO_SPLIT) none of it ships.
const PS_LOOP_MS = 9000;
/** The stairs and the legs keep their own time, a whole number of rounds to the loop. */
const PS_STEP_MS = 600;
/** Its ticket's own rules, here and not in links.css for the same reason: sand stock and a coral button;
 *  on a phone its long name goes on two lines, to leave the scene its room; and the shade behind the name
 *  is the game's ink, ending before the eye. The corner arrow gets an ink edge, as the sky behind it is sand too. */
const PS_TICKET =
  ".ln-app[data-world='psycho-split']{--paper:#ffdfa9;--button:#ff8269}" +
  ".ln-app[data-world='psycho-split'] .ln-banner{background:#140e29}" +
  ".ln-app[data-world='psycho-split'] .ln-banner::after{background:linear-gradient(100deg,#140e29f0,#140e29d0 38%,transparent 56%)}" +
  ".ln-app[data-world='psycho-split'] .ln-banner>.ln-glyph{box-shadow:0 0 0 2px #140e29}" +
  "@media (max-width:559px){.ln-app[data-world='psycho-split'] .ln-app-name{width:min-content;line-height:.94}}" +
  "@media (max-width:349px){.ln-app[data-world='psycho-split'] .ln-app-name{font-size:21px}}";

/** The runner from the front: L is its left half, R its right; its head is one big eye. */
const PS_BODY = [
  '....LLLLRRRR....', '..LLLLLLRRRRRR..', '.LLLLLLLRRRRRRR.', '.LLLwwwwwwwwRRR.', 'LLLwwwiiiiwwwRRR', 'LLwwwiiiiiiwwwRR',
  'LwwwwiiddiiwwwwR', 'LwwwwiiddiiwwwwR', 'LLwwwiiiiiiwwwRR', 'LLLwwwiiiiwwwRRR', '.LLLwwwwwwwwRRR.', '..LLLLLLRRRRRR..',
  '....LLLLRRRR....', '......LLRR......', '..LLLLLLRRRRRR..', '.LLLLLLLRRRRRRR.', '.LL.LLLLRRRR.RR.', '.LL.LLLLRRRR.RR.',
  '.....LLLRRR.....',
];
/** Its legs, a stride each. */
const PS_LEGS = [
  ['...LLLL..RRR....', '...LLL...RRR....', '.........RRR....', '.........RRR....', '.........RRRR...'],
  ['....LLL..RRRR...', '....LLL...RRR...', '....LLL.........', '....LLL.........', '...LLLL.........'],
];

function psychoSplitScene() {
  const [CX, CY] = [232, 19];
  const INK = '#140e29';
  const worlds = {
    // The icon's: a coral sky, violet hills, a blue and mint eye.
    a: {
      rings: ['#ff685b', '#ffb485', '#ffdfa9', '#fac0da', '#8a45c9', '#5122a8', '#29124f'],
      white: '#fff5de', shade: '#fac0da', top: '#255cff', low: '#41edd0', lid: '#fac0da', crease: '#e58fb8', tread: '#fff5de', riser: '#ff8269',
      left: '#ff685b', right: '#41edd0',
    },
    // The other side: everything's opposite.
    b: {
      rings: ['#5122a8', '#255cff', '#41edd0', '#c8fff0', '#1f9f9a', '#17606e', '#123047'],
      white: '#eafff8', shade: '#8df3df', top: '#ff685b', low: '#ffdfa9', lid: '#41edd0', crease: '#1fae9c', tread: '#c8fff0', riser: '#255cff',
      left: '#41edd0', right: '#ff685b',
    },
  };
  type World = keyof typeof worlds;

  // The loop, in percent. Each world's own time: the first, the other side, the first again.
  const [B, A] = [38, 75];
  const inA = sp([0, B], [A, 100]);
  const inB = sp([B, A]);
  const HIT = 88;
  const WHOLE = 22.5;

  const parts: Array<{ id: string; spans: readonly Span[]; frames: Ink[][] }> = [];
  const show = (id: string, spans: readonly Span[], ...frames: Ink[][]) => parts.push({ id, spans, frames });

  /** Paint a patch of the grid pixel by pixel: `ink` names each one's colour, '' for clear. */
  const paint = (x0: number, y0: number, w: number, h: number, ink: (x: number, y: number) => string): Ink[] => {
    const inks: Record<string, string> = {};
    const keys = new Map<string, string>();
    const rows = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
      const c = ink(x0 + x, y0 + y);
      if (!c) return '.';
      if (!keys.has(c)) { const k = String.fromCharCode(97 + keys.size); keys.set(c, k); inks[k] = c; }
      return keys.get(c)!;
    }).join(''));
    return sprite(rows, inks, x0, y0);
  };

  /* The eye. An almond: how far its lids stand from its middle line at x, from 1 in the middle to 0 at its corners. */
  const lids = (x: number, half: number) => Math.max(0, 1 - Math.abs((x + 0.5 - CX) / half) ** 1.9);
  const eyeAt = (wide: boolean) => ({ half: 29, up: wide ? 14 : 12, down: wide ? 11.5 : 10 });
  const inEye = (x: number, y: number, wide = false) => {
    const e = eyeAt(wide);
    const f = lids(x, e.half);
    return y + 0.5 > CY - e.up * f && y + 0.5 < CY + e.down * f;
  };
  const inRim = (x: number, y: number, wide: boolean) => {
    const f = lids(x, 34);
    return y + 0.5 > CY - (wide ? 18.5 : 17) * f && y + 0.5 < CY + (wide ? 15.5 : 14) * f;
  };
  const eye = (w: World, gaze: number, wide = false) => {
    const c = worlds[w];
    const [ring, iris, pupil] = wide ? [9.4, 7.6, 3.6] : [11.6, 9.8, 5.4];
    const [ex, ey] = [CX + gaze, CY - 1];
    return paint(CX - 35, 0, 70, 36, (x, y) => {
      if (!inRim(x, y, wide)) return '';
      if (!inEye(x, y, wide)) return INK;
      const r = Math.hypot(x + 0.5 - ex, y + 0.5 - ey);
      if (x >= ex - 6 && x < ex - 3 && y >= ey - 6 && y < ey - 3) return c.white;
      if (r < pupil) return INK;
      if (r < iris) return y + 0.5 - ey > -1 + ((x + 0.5 - ex) ** 2) / 40 ? c.low : c.top;
      if (r < ring) return INK;
      const f = lids(x, 29);
      return y + 0.5 < CY - (wide ? 14 : 12) * f + 3 * f + 0.5 ? c.shade : c.white;
    });
  };
  /** The lid, down by `q` (1 is shut, with its lashes out). */
  const lid = (w: World, q: number) => paint(CX - 30, 2, 60, 36, (x, y) => {
    const f = lids(x, 29);
    const [top, bottom] = [CY - 12 * f, CY + 10 * f];
    const edge = top + (bottom - top) * q;
    if (q === 1 && y > CY + 12 * f && y < CY + 18 * f && Math.abs(x + 0.5 - CX) < 25 && Math.floor(x + 0.5 - CX + 100) % 8 < 2) return INK;
    if (!inEye(x, y)) return '';
    if (y + 0.5 > edge) return '';
    if (y + 0.5 > edge - (q === 1 ? 3 : 2)) return INK;
    if (q === 1 && Math.abs(y + 0.5 - (top + (bottom - top) * 0.45)) < 0.6) return worlds[w].crease;
    return worlds[w].lid;
  });

  show('eye-wide', sp([0, WHOLE], [HIT, 100]), eye('a', 0, true));
  show('eye-a', sp([WHOLE, B], [A, HIT]), eye('a', 0));
  show('eye-b', sp([B, 54]), eye('b', -4));
  show('eye-b-right', sp([54, 67]), eye('b', 4));
  show('eye-b-mid', sp([67, A]), eye('b', 0));

  /* The stairs: ink, from the pupil to the bottom edge, their treads coming down towards us in four steps. */
  const [TOP, FOOT] = [CY + 1, 48];
  const wide = (y: number) => 2.5 + ((y - TOP) / (FOOT - TOP)) * 18;
  const stairs = (w: World, phase: number) => paint(CX - 22, TOP, 44, FOOT - TOP, (x, y) => {
    const off = Math.abs(x + 0.5 - CX);
    if (off > wide(y)) return '';
    for (let k = -1; k < 6; k++) {
      const from = TOP + 28 * (Math.max(0, k + phase) / 5) ** 1.7;
      const to = TOP + 28 * (Math.max(0, k + phase + 0.55) / 5) ** 1.7;
      if (y >= Math.round(from) && y < Math.max(Math.round(to), Math.round(from) + (k + phase > 0 ? 1 : 0))) {
        if (off > wide(y) - 1) return INK;
        return off > wide(y) - 2.4 || y === Math.round(to) - 1 && to - from > 3 ? worlds[w].riser : worlds[w].tread;
      }
    }
    return INK;
  });
  const flight = (w: World) => [0, 0.25, 0.5, 0.75].map((p) => stairs(w, p));
  show('stairs-a', inA, ...flight('a'));
  show('stairs-b', inB, ...flight('b'));

  // The lid: down, the world turns over behind it, and up again. Twice.
  for (const [n, from, before, after] of [[1, 32, 'a', 'b'], [2, 69, 'b', 'a']] as const) {
    show(`lid${n}-a`, sp([from, from + 1.5]), lid(before, 0.35));
    show(`lid${n}-b`, sp([from + 1.5, from + 3]), lid(before, 0.7));
    show(`lid${n}-c`, sp([from + 3, from + 6]), lid(before, 1));
    show(`lid${n}-d`, sp([from + 6, from + 9]), lid(after, 1));
    show(`lid${n}-e`, sp([from + 9, from + 10.5]), lid(after, 0.7));
    show(`lid${n}-f`, sp([from + 10.5, from + 12]), lid(after, 0.35));
  }

  /* The runner. Cream round it and ink round that, so it stands off the stairs in either world. */
  const outline = (rows: readonly string[], ch: string) => {
    const at = (x: number, y: number) => rows[y]?.[x] ?? '.';
    return Array.from({ length: rows.length + 2 }, (_, y) => Array.from({ length: rows[0].length + 2 }, (_, x) => {
      const here = at(x - 1, y - 1);
      if (here !== '.') return here;
      return [[0, 0], [2, 0], [0, 2], [2, 2], [1, 0], [0, 1], [2, 1], [1, 2]].some(([dx, dy]) => at(x - 2 + dx, y - 2 + dy) !== '.') ? ch : '.';
    }).join(''));
  };
  /** Leant over by `deg`, redrawn on the grid. */
  const tilt = (rows: readonly string[], deg: number) => {
    const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const [w, h] = [rows[0].length, rows.length];
    const [W2, H2] = [Math.ceil(w * c + h * Math.abs(s)), Math.ceil(h * c + w * Math.abs(s))];
    return Array.from({ length: H2 }, (_, y) => Array.from({ length: W2 }, (_, x) => {
      const [dx, dy] = [x + 0.5 - W2 / 2, y + 0.5 - H2 / 2];
      return rows[Math.floor(dy * c - dx * s + h / 2)]?.[Math.floor(dx * c + dy * s + w / 2)] ?? '.';
    }).join(''));
  };
  const GOLD = '#ffc629';
  const runnerInks = (w: World, edge: string) => ({ L: worlds[w].left, R: worlds[w].right, w: '#ffffff', i: '#255cff', d: INK, e: edge, k: INK });
  /** Rows standing with their feet on `foot`, centred on cx. */
  const stand = (rows: readonly string[], w: World, cx: number, foot: number, edge = '#fff5de') => {
    const r = outline(outline(rows, 'e'), 'k');
    return sprite(r, runnerInks(w, edge), Math.round(cx - r[0].length / 2), foot - r.length + 2);
  };
  const FEET = 46;
  const run = (w: World, cx: number, up = 0, edge?: string) => PS_LEGS.map((l) => stand([...PS_BODY, ...l], w, cx, FEET - up, edge));
  /** Its two halves, `gap` either side of where it was, each leaning away on its one leg. */
  const halves = (gap: number, deg: number, edge?: string) => PS_LEGS.map((l, i) => {
    const rows = [...PS_BODY, ...l];
    return [
      ...stand(tilt(rows.map((r) => r.slice(0, 8)), -deg), 'a', CX - gap, FEET - (i ? 0 : 1), edge),
      ...stand(tilt(rows.map((r) => r.slice(8)), deg), 'a', CX + gap, FEET - (i ? 1 : 0), edge),
    ];
  });

  /* Posts, striped cream and ink, bigger as they come. */
  const post = (cx: number, foot: number, w: number, h: number) => paint(Math.round(cx - w / 2) - 1, foot - h - 1, w + 2, h + 2, (x, y) => {
    const [dx, dy] = [x - Math.round(cx - w / 2), y - (foot - h)];
    if (dx < 0 || dy < 0 || dx >= w || dy >= h) return INK;
    return Math.floor((dx + dy) / Math.max(2, Math.round(w / 2.4))) % 2 ? INK : dx > w - 2 && w > 4 ? '#ffb485' : '#fff5de';
  });
  // On the other side one comes down the left, and the runner steps right of it.
  show('post-1', sp([47, 50]), post(230, 25, 2, 6));
  show('post-2', sp([50, 53]), post(228, 31, 4, 11));
  show('post-3', sp([53, 56]), post(225, 38, 6, 17));
  // Back in the first world the next one comes straight at it, from behind.
  show('bump-1', sp([81, 83]), post(CX, 24, 3, 7));
  show('bump-2', sp([83, 85.5]), post(CX, 31, 6, 17));
  show('bump-3', sp([85.5, HIT]), post(CX, 42, 9, 29));

  // Whole, in the first world, then on the other side, then in the first again.
  show('run-a', sp([27, B], [A, HIT]), ...run('a', CX));
  show('run-b', sp([B, 53], [66, A]), ...run('b', CX));
  show('dodge-1', sp([53, 55], [64, 66]), ...run('b', CX + 7));
  show('dodge-2', sp([55, 64]), ...run('b', CX + 13));
  // These pass in front of it.
  show('post-4', sp([56, 59]), post(219, 45, 9, 25));
  show('post-5', sp([59, 62]), post(212, 56, 12, 34));

  // Split: hit, and drifting apart.
  show('split-1', sp([HIT, 90]), ...halves(7, 4));
  show('split-2', sp([90, 93]), ...halves(11, 8));
  show('split-3', sp([0, 8], [93, 100]), ...halves(14, 10));
  show('split-4', sp([8, 17]), ...halves(16, 12));
  const star = (cx: number, cy: number, r: number, fill: string): Ink => ({
    fill, d: blocks([[cx - r, cy, r * 2 + 1, 1], [cx, cy - r, 1, r * 2 + 1], [cx - 1, cy - 1, 3, 3], ...(r > 3 ? [[cx - 2, cy - 1, 5, 3], [cx - 1, cy - 2, 3, 5]] as const : [])]),
  });
  show('hit', sp([HIT, 90]), [star(CX, 32, 10, '#ffc629')]);

  // The two gold halves come down the stairs, one to each side.
  const gold = (cx: number, cy: number, r: number, side: -1 | 1) => paint(cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4, (x, y) => {
    const [dx, dy] = [(x + 0.5 - cx) * side, y + 0.5 - cy];
    const d = Math.hypot(dx, dy);
    if (dx > 0 && d < r) return d < r * 0.45 ? INK : dy < -r * 0.35 ? '#ffe98a' : GOLD;
    return dx > -1 && d < r + 1 ? INK : '';
  });
  for (const [i, from, gap, y, r] of [[1, 5, 1, 21, 2], [2, 8, 3, 25, 3], [3, 11, 6, 30, 4], [4, 14, 10, 36, 6]] as const) {
    show(`gold-${i}`, sp([from, from + 3]), [...gold(CX - gap, y, r, -1), ...gold(CX + gap, y, r, 1)]);
  }
  // Caught: they light up gold, come together, and hop.
  show('caught-1', sp([17, 19]), ...halves(15, 10, GOLD));
  show('caught-2', sp([19, 21]), ...halves(10, 5, GOLD));
  show('caught-3', sp([21, WHOLE]), ...halves(6, 0, GOLD));
  show('whole-1', sp([WHOLE, 25]), ...run('a', CX, 5, GOLD));
  show('whole-2', sp([25, 27]), ...run('a', CX, 2, GOLD));
  const round = (r: number, ry: number, n: number, from: number) => Array.from({ length: n }, (_, i) => {
    const a = ((i + from) / n) * Math.PI * 2;
    return [Math.round(CX + Math.cos(a) * r), Math.round(31 + Math.sin(a) * ry)] as const;
  });
  show('sparks-1', sp([WHOLE, 25]), [{ fill: '#fff5de', d: round(14, 11, 8, 0.5).map(([x, y]) => sparkle(x, y)).join('') }]);
  show('sparks-2', sp([25, 28]), [{ fill: GOLD, d: dots(round(19, 14, 12, 0)) }]);

  // The sky: rings round the eye, each with a row of dither, changing places from the eye outwards.
  const R = [40, 48, 55, 63, 84, 112, 400];
  const inFrame = (y: number) => y >= 0 && y < H;
  const rings = R.map((r, i) => ({
    r,
    d: r > 300 ? blocks([[0, 0, W, H]]) : disc(CX, 44, r, inFrame),
    dither: r > 300 ? '' : disc(CX, 44, r + 2, inFrame),
    a: worlds.a.rings[i],
    b: worlds.b.rings[i],
    spans: sp([B - 2 + i * 0.6, A - 2 + i * 0.6]),
  })).reverse();

  return {
    parts, rings, inA, inB,
    css:
      parts.map((p) => clKeys(`ln-ps-${p.id}`, p.spans)).join('') +
      rings.map((r) => clKeys(`ln-ps-ring${r.r}`, r.spans)).join('') +
      clKeys('ln-ps-in-a', inA) + clKeys('ln-ps-in-b', inB) +
      [2, 4].flatMap((n) => Array.from({ length: n }, (_, i) => clKeys(`ln-ps-${n}-${i}`, sp([(i / n) * 100, ((i + 1) / n) * 100])))).join(''),
  };
}

let psScene: ReturnType<typeof psychoSplitScene> | undefined;

function PsychoSplit() {
  const s = (psScene ??= psychoSplitScene());
  const hills = (far: string, near: string, ink: string) => (
    <>
      <path fill={far} d={ridge(36, [[16, 35], [38, 33], [62, 35], [88, 32], [112, 34], [138, 33], [162, 35], [184, 33], [204, 35], [256, 34], [270, 33]], W)} />
      <path fill={near} d={ridge(41, [[22, 40], [48, 41], [76, 39], [104, 40], [132, 39], [160, 41], [188, 40], [208, 42], [254, 41], [268, 40]], W) + [30, 120, 170, 194, 270].map((x) => sprite(PINE, { k: '#000' }, x, 31)[0].d).join('')} />
      <path fill={ink} d={ridge(45, [[40, 44], [90, 45], [140, 44], [190, 45], [260, 44]], W)} />
    </>
  );
  return (
    <Scene style={css({ '--loop': `${PS_LOOP_MS}ms` })}>
      <style>{PS_TICKET + s.css}</style>
      <defs>
        {s.rings.flatMap((r) => [r.a, r.b].map((c, i) => (
          <pattern key={`${r.r}${i}`} id={`ln-ps-d${r.r}${i}`} width="2" height="2" patternUnits="userSpaceOnUse">
            <path fill={c} d="M0 0h1v1h-1zM1 1h1v1h-1z" />
          </pattern>
        )))}
      </defs>
      {s.rings.map((r) => (
        <g key={r.r}>
          <path fill={`url(#ln-ps-d${r.r}0)`} d={r.dither} /><path fill={r.a} d={r.d} />
          <g className="ln-cl ln-play" style={clStyle(`ln-ps-ring${r.r}`, r.spans)}><path fill={`url(#ln-ps-d${r.r}1)`} d={r.dither} /><path fill={r.b} d={r.d} /></g>
        </g>
      ))}
      <Stars seed={131} glow="#fff5de" warm="#ffdfa9" />
      <g className="ln-cl ln-play" style={clStyle('ln-ps-in-a', s.inA)}>{hills('#5122a8', '#29124f', '#140e29')}</g>
      {/* The other side's hills hang from the top. */}
      <g className="ln-cl ln-play" style={clStyle('ln-ps-in-b', s.inB)}><g transform={`matrix(1 0 0 -1 0 ${H})`}>{hills('#ff685b', '#29124f', '#140e29')}</g></g>
      {s.parts.map((p) => (
        <g key={p.id} className="ln-cl ln-play" style={clStyle(`ln-ps-${p.id}`, p.spans)}>
          {p.frames.length === 1 ? <Inks inks={p.frames[0]} /> : p.frames.map((f, i) => (
            <g key={i} className="ln-cl ln-play" style={css({ '--kf': `ln-ps-${p.frames.length}-${i}`, '--loop': `${PS_STEP_MS}ms`, opacity: i ? 0 : 1 })}><Inks inks={f} /></g>
          ))}
        </g>
      ))}
    </Scene>
  );
}

/* ---------------------------------------------------------- Sleepmaster */

// Good night, good fight, in one 10-second loop. Dozer sleeps in a bed on the hill, his hat on the
// bedpost and his sword in the grass; each Z that floats up becomes a star, and stays lit. At dawn the
// three stars drop onto him, one, two, three, and he springs out of bed, hat on, covers flying. A slime
// hops in, he brings the big sword down once, and it bursts into coins and a dream shard. Night comes
// down, and he's back in bed. The loop starts, and holds still, on the hit.
//
// The sky changes a band at a time, up from the hill at dawn and down from the top at dusk.
//
// It is worked out when the card is first drawn, not when this file loads, so that while the game is
// hidden (SHOW_SLEEPMASTER) none of it ships.
const SLM_LOOP_MS = 10000;
/** Its ticket's own rules, here and not in links.css for the same reason: periwinkle stock and a button in his
 *  hat's blue; and on a phone its name, one long word, is set smaller, to leave the scene its room. */
const SLM_TICKET =
  ".ln-app[data-world='sleepmaster']{--paper:#dbe4ff;--button:#8fb2ff}" +
  ".ln-app[data-world='sleepmaster'] .ln-banner{background:#0e1038}" +
  ".ln-app[data-world='sleepmaster'] .ln-banner::after{background:linear-gradient(100deg,#0e1038f0,#0e1038c8 40%,transparent 60%)}" +
  "@media (max-width:559px){.ln-app[data-world='sleepmaster'] .ln-app-name{font-size:21px}}" +
  // Narrower, the words sit above the bed; narrower still, they get a strip of night of their own.
  "@media (max-width:379px){.ln-app[data-world='sleepmaster'] .ln-app-text{align-self:start;margin-top:11px;gap:4px}.ln-app[data-world='sleepmaster'] .ln-app-name{font-size:20px}}" +
  "@media (max-width:349px){.ln-app[data-world='sleepmaster'] .ln-banner{min-height:128px}.ln-app[data-world='sleepmaster'] .ln-scene{top:auto;bottom:0;height:96px}.ln-app[data-world='sleepmaster'] .ln-app-text{margin-top:6px;gap:2px}}";

const SLM_INKS: Record<string, string> = {
  k: '#1a1028', h: '#4a78ea', H: '#2d55b8', l: '#86a6f4', f: '#f6f1e0', F: '#cbc4ac', g: '#f7c548', G: '#c98f2c', b: '#8f5330', B: '#5b3329',
  p: '#f8cfa6', P: '#d9a481', c: '#f4967f', r: '#dc424e', R: '#93283f', w: '#ffffff', n: '#7d4e2e', N: '#51301f', t: '#5e3a20', s: '#dfe6ee', S: '#a9b8e0',
};
/** Dozer, facing right: the hat with its feather, his head, and what's under it. */
const SLM_HAT = [
  'kk................',
  'kfk....kkkkk......',
  'kffk.kkllhhhkk....',
  '.kfFkhhhhhhhhhk...',
  '.kffFgghhhhhhhhk..',
  '..kkFggHHHHHHHHkk.',
  '...kHHHHHHHHHHHHHk',
  '....kkkkkkkkkkkkk.',
];
const SLM_HEAD = [
  '....kbbbbbbbbbk...',
  '....kbbbbBpppppk..',
  '....kbbbBppkpkpk..',
  '....kbbBBppkpkpk..',
  '....kBBBppcppppk..',
  '.....kkPPPPPPPk...',
];
/** The same head with no hat on: his hair stands up. */
const SLM_HAIR = ['......k.kk.k......', '.....kbkbbkbkk....', '....kbbbbbbbbbk...'];
const SLM_BODY = ['.....kkrrffrkk....', '....krrrrffrrrk...', '...kHrrrrrrrrrk...', '..kHHrrrrrrrrrk...', '..kHHkttttggttk...', '.kHHkRrrrrrrrRk...'];
const SLM_LEGS = {
  stand: ['.kHkkkNNNkkNNNk...', '..k..knnnkknnnkk..', '....kknnnnknnnnnk.', '....kkkkkkkkkkkkk.'],
  lunge: ['.kHkNNNkk.kkNNkk..', '..kknnnk....knnnk.', '.kknnnnk....knnnnk', '.kkkkkkk....kkkkkk'],
  air: ['.kkNNkkNNkk.......', 'knnnkknnnk........', 'knnkkknnk.........', '.kk..kkk..........'],
};
const SLM_ASLEEP = ['...k.kk......', '..kbkbbkkk...', '.kbbbbbbbbk..', 'kbbbbbbbppk..', 'kbbbbBbppppk.', 'kbbbBppkkpkk.', 'kbbBBpppppppk', '.kBBBpcppPPk.', '..kkkkkkkkk..'];
const SLM_Z = [['zzzz', '..z.', '.z..', 'zzzz'], ['zzzzz', '...z.', '..z..', '.z...', 'zzzzz'], ['zzzzzz', 'zzzzzz', '...zz.', '..zz..', '.zz...', 'zzzzzz', 'zzzzzz']];

function sleepmasterScene() {
  const INK = SLM_INKS.k;
  /** A patch of pixels, painted in order and turned into paths at the end. */
  const canvas = () => {
    const px = new Map<string, string>();
    const me = {
      put(rows: readonly string[], x: number, y: number, inks: Record<string, string> = SLM_INKS) {
        rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') px.set(`${x + i},${y + j}`, inks[ch]); }));
        return me;
      },
      box(x: number, y: number, w: number, h: number, fill: string) {
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px.set(`${i},${j}`, fill);
        return me;
      },
      /** Pixel by pixel in a square round (cx, cy): '' leaves a pixel alone. */
      paint(cx: number, cy: number, r: number, ink: (dx: number, dy: number) => string) {
        for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) {
          const c = ink(i + 0.5 - cx, j + 0.5 - cy);
          if (c) px.set(`${i},${j}`, c);
        }
        return me;
      },
      /** An outline round everything so far. */
      edge(fill: string) {
        for (const k of [...px.keys()]) {
          const [x, y] = k.split(',').map(Number);
          for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${x + i},${y + j}`; if (!px.has(n)) px.set(n, fill); }
        }
        return me;
      },
      add(other: Map<string, string>) { other.forEach((c, k) => px.set(k, c)); return me; },
      /** Mirrored about x. */
      flip(about: number) {
        const old = [...px]; px.clear();
        old.forEach(([k, c]) => { const [x, y] = k.split(','); px.set(`${2 * about - +x},${y}`, c); });
        return me;
      },
      px,
      inks(): Ink[] {
        const at = [...px].map(([k, c]) => { const [x, y] = k.split(',').map(Number); return { x, y, c }; }).sort((a, b) => a.y - b.y || a.x - b.x);
        const out = new Map<string, string>();
        for (let i = 0; i < at.length;) {
          let n = 1;
          while (at[i + n]?.y === at[i].y && at[i + n].x === at[i].x + n && at[i + n].c === at[i].c) n++;
          out.set(at[i].c, (out.get(at[i].c) ?? '') + `M${at[i].x} ${at[i].y}h${n}v1h${-n}z`);
          i += n;
        }
        return [...out].map(([fill, d]) => ({ fill, d }));
      },
    };
    return me;
  };
  type Canvas = ReturnType<typeof canvas>;

  /** His sword, held at (hx, hy) and pointing along `deg` (0 is right, 90 is down). */
  const sword = (hx: number, hy: number, deg: number, long = 16) => {
    const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    return canvas().paint(hx, hy, long + 4, (dx, dy) => {
      const a = dx * c + dy * s;
      const b = dy * c - dx * s;
      if (a > -3.4 && a < -1.2 && Math.abs(b) < 1.2) return SLM_INKS.g;
      if (a >= -1.2 && a < 1.6 && Math.abs(b) < 0.8) return SLM_INKS.t;
      if (a >= 1.6 && a < 3.6 && Math.abs(b) < 3.6) return b > 1.5 ? SLM_INKS.G : SLM_INKS.g;
      if (a >= 3.6 && a < long && Math.abs(b) < Math.min(2, (long - a) * 0.8)) return b > 0.6 ? SLM_INKS.S : b > -0.5 ? SLM_INKS.w : SLM_INKS.s;
      return '';
    }).edge(INK).px;
  };
  const fist = (c: Canvas, x: number, y: number) => c.put(['.kk.', 'knnk', 'kNnk', '.kk.'], x - 2, y - 2);
  /** An arm: red, inked, from (x0, y0) to (x1, y1). */
  const arm = (c: Canvas, x0: number, y0: number, x1: number, y1: number) => {
    const a = canvas();
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) a.box(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 3, 3, SLM_INKS.r);
    return c.add(a.edge(INK).px);
  };

  type Pose = { legs: keyof typeof SLM_LEGS; hat?: boolean; lean?: number; hand?: readonly [number, number]; deg?: number; sink?: number };
  /** Hands up in front of him, not across his face. */
  const shoulder = (y: number) => (y < 9 ? 14 : 8);
  /** Dozer with his left at x and his feet on `foot`; `hand` is where his fist is, from there. */
  const dozer = (x: number, foot: number, { legs, hat = true, lean = 0, hand, deg = 0, sink = 0 }: Pose) => {
    const top = foot - 24 + sink;
    const c = canvas();
    // A sword raised behind him goes behind him.
    if (hand && Math.abs(deg) > 90) c.add(sword(x + hand[0], top + hand[1], deg));
    c.put(SLM_LEGS[legs], x, foot - 4).put(SLM_BODY, x + (lean ? 1 : 0), top + 14).put(SLM_HEAD, x + lean, top + 8);
    if (hat) c.put(SLM_HAT, x + lean, top); else c.put(SLM_HAIR, x + lean, top + 6);
    if (hand) {
      if (Math.abs(deg) <= 90) c.add(sword(x + hand[0], top + hand[1], deg));
      arm(c, x + shoulder(hand[1]) + (lean ? 1 : 0), top + 16, x + hand[0] - 2, top + hand[1] - 1);
      fist(c, x + hand[0], top + hand[1]);
    }
    return c;
  };

  const FOOT = 46;
  const parts: Array<{ id: string; spans: readonly Span[]; inks: Ink[] }> = [];
  const show = (id: string, spans: readonly Span[], ...cs: Canvas[]) => parts.push({ id, spans, inks: cs.flatMap((c) => c.inks()) });

  /* The bed. */
  const [BX, BY] = [203, 36];
  const WOOD = '#a5673a';
  const bed = canvas()
    .box(BX + 1, BY + 5, 27, 3, WOOD).box(BX + 1, BY + 2, 27, 3, '#f3ecd9').box(BX, BY - 4, 3, 14, WOOD).box(BX + 27, BY - 1, 3, 11, WOOD)
    .box(BX, BY - 4, 1, 14, '#c98a54').box(BX + 27, BY - 1, 1, 11, '#c98a54')
    .put(['.wwwwwwww', 'wwwwwwwww', 'wwwwwwwSS'], BX + 3, BY).edge(INK);
  show('bed', sp([0, 100]), bed);
  const blanket = canvas().box(BX + 12, BY, 15, 7, SLM_INKS.r).box(BX + 14, BY - 1, 10, 1, SLM_INKS.r).box(BX + 12, BY + 5, 15, 2, SLM_INKS.R).box(BX + 11, BY - 1, 3, 8, SLM_INKS.f).box(BX + 17, BY + 1, 1, 4, '#ee6a70').edge(INK);
  const breath = canvas().box(BX + 12, BY - 1, 15, 8, SLM_INKS.r).box(BX + 14, BY - 2, 10, 1, SLM_INKS.r).box(BX + 12, BY + 5, 15, 2, SLM_INKS.R).box(BX + 11, BY - 2, 3, 9, SLM_INKS.f).box(BX + 17, BY, 1, 5, '#ee6a70').edge(INK);
  const flung = canvas().put(['....rrrr......', '..rrrrrrrf....', '.rrrRRrrrff...', 'rrrR..Rrrrff..', 'rrR....RrrrffF', 'rR......RrrrfF', '.........RRrF.'], BX + 13, BY - 6).edge(INK);
  const AWAKE = sp([0, 31], [76, 100]);
  show('covers-back', sp([0, 31], [82, 100]), canvas().box(BX + 19, BY - 1, 9, 5, SLM_INKS.r).box(BX + 18, BY + 2, 5, 6, SLM_INKS.r).box(BX + 18, BY + 7, 5, 1, SLM_INKS.f).box(BX + 20, BY + 1, 1, 5, SLM_INKS.R).box(BX + 24, BY, 1, 3, SLM_INKS.R).edge(INK));
  const NIGHT_BED = sp([33, 76]);
  show('asleep', NIGHT_BED, canvas().put(SLM_ASLEEP, BX + 2, BY - 6));
  show('cover-in', sp([33, 38], [43, 48], [53, 58], [63, 68], [72, 76]), blanket);
  show('cover-out', sp([38, 43], [48, 53], [58, 63], [68, 72]), breath);
  show('hat-off', NIGHT_BED, canvas().put(SLM_HAT, BX + 21, BY - 10));
  show('sword-off', NIGHT_BED, canvas().add(sword(247, 33, 90, 15)));

  /* The Zs: up from his head, a size bigger each step, and each one a star. */
  const STARS3 = [[211, 6], [218, 13], [226, 5]] as const;
  const star = (x: number, y: number, r: number, fill = '#ffedb0') => canvas().box(x - r, y, r * 2 + 1, 1, fill).box(x, y - r, 1, r * 2 + 1, fill).box(x - 1, y - 1, 3, 3, '#ffffff');
  STARS3.forEach(([x, y], i) => {
    const from = 35 + i * 8;
    SLM_Z.forEach((z, k) => {
      const f = (k + 1) / 3.6;
      show(`z${i}${k}`, sp([from + k * 3, from + (k + 1) * 3]), canvas().put(z, Math.round(214 + (x - 214) * f + (k % 2 ? 2 : -1)), Math.round(27 + (y - 27) * f - z.length / 2), { z: '#ffffff' }));
    });
    const drop = 71 + i * 2;
    show(`star${i}-new`, sp([from + 9, from + 11]), star(x, y, 4));
    show(`star${i}`, sp([from + 11, drop]), star(x, y, 2));
    show(`star${i}-fall`, sp([drop, drop + 1]), star(Math.round((x + 211) / 2), Math.round((y + 33) / 2), 2, '#ffd860'));
    show(`star${i}-land`, sp([drop + 1, drop + 2]), star(211, 31, 3 + i, '#ffd860'));
  });

  /* The slime. */
  const slime = (cx: number, foot: number, rx: number, h: number, all = '') => canvas().paint(cx, foot - h / 2, 16, (dx, dy) => {
    const y = foot - (dy + foot - h / 2); // up from the ground
    if (y < 0 || y > h) return '';
    const half = rx * (y < 2.5 ? 0.9 + y * 0.04 : Math.sqrt(Math.max(0, 1 - ((y - 2.5) / (h - 2.5)) ** 2)));
    if (Math.abs(dx) > half) return '';
    if (all) return all;
    if (y < 2.2) return '#2f9c58';
    return dx < -rx * 0.3 && dx > -rx * 0.65 && y > h * 0.68 ? '#c9ffd2' : dx > half - 3 ? '#3fb768' : '#62dd84';
  });
  const face = (c: Canvas, cx: number, foot: number, h: number, ouch = false) => {
    const y = foot - Math.round(h * 0.62);
    if (ouch) return c.edge(INK).put(['k.k..k.k', '.k....k.', 'k.k..k.k'], cx - 1, y);
    return c.box(cx - 6, y, 3, 3, '#ffffff').box(cx - 1, y, 3, 3, '#ffffff').box(cx - 6, y + 1, 1, 2, INK).box(cx - 1, y + 1, 1, 2, INK).box(cx - 4, y + 5, 3, 1, INK).edge(INK);
  };
  const SX = 266;
  const hop = (cx: number, up: number, rx: number, h: number) => face(slime(cx, FOOT - up, rx, h), cx, FOOT - up, h);
  // Something is awake in the grass.
  show('eyes', sp([52, 57], [58, 66]), slime(269, FOOT, 8, 10, '#1c4a52').box(265, 38, 3, 3, '#ffffff').box(270, 38, 3, 3, '#ffffff').box(265, 39, 1, 2, INK).box(270, 39, 1, 2, INK));
  show('hop1', sp([80, 82]), hop(286, 6, 8, 14));
  show('hop2', sp([82, 84]), hop(281, 0, 10, 10));
  show('hop3', sp([84, 86]), hop(276, 7, 8, 14));
  show('hop4', sp([86, 88]), hop(272, 0, 10, 10));
  show('hop5', sp([88, 90]), hop(269, 4, 8, 14));
  show('hop6', sp([90, 92], [94, 96]), hop(SX, 0, 10, 11));
  show('hop7', sp([92, 94], [96, 100]), hop(SX, 0, 9, 13));
  show('slime-hit', sp([0, 3]), face(slime(SX, FOOT, 10, 11, '#ffffff'), SX, FOOT, 11, true));
  show('slime-flat', sp([3, 6]), face(slime(SX, FOOT, 12, 6), SX, FOOT, 6, true));

  const puff = (r: number, n: number, size: number, fill: string) => {
    const c = canvas();
    for (let i = 0; i < n; i++) { const a = Math.PI * (1 + (i + 0.5) / n); c.box(Math.round(SX + Math.cos(a) * r - size / 2), Math.round(42 + Math.sin(a) * r * 0.9 - size / 2), size, size, fill); }
    return c;
  };
  show('pop1', sp([6, 8]), puff(11, 5, 4, '#62dd84'));
  show('pop2', sp([8, 10]), puff(15, 7, 2, '#8bf0a4'));
  const coin = (x: number, y: number) => canvas().put(['.gg.', 'gwgG', 'gggG', '.GG.'], x, y).edge(INK);
  const shard = (x: number, y: number) => canvas().put(['..v..', '.wvv.', '.wvV.', 'wvvVV', 'wvvVV', '.vvV.', '.vVV.', '..V..'], x, y, { v: '#a98bff', V: '#6d4bd8', w: '#e9deff' }).edge(INK);
  show('loot1', sp([6, 8]), coin(258, 32), coin(269, 31), shard(263, 26));
  show('loot2', sp([8, 11]), coin(254, 28), coin(273, 28), shard(263, 20));
  show('loot3', sp([11, 13]), coin(254, 36), coin(274, 36), shard(263, 26));
  show('loot4', sp([13, 27]), coin(255, 42), coin(273, 42), coin(268, 42), shard(261, 36));
  show('glint1', sp([14, 16], [20, 22]), star(266, 35, 2));
  show('glint2', sp([17, 19], [23, 25]), star(275, 41, 2));

  /* Dozer awake. */
  const DX = 233;
  show('arc1', sp([97, 98.5]), canvas().paint(DX + 12, 30, 22, (dx, dy) => arc(dx, dy, -150, -60)));
  show('arc2', sp([98.5, 100], [0, 3]), canvas().paint(DX + 12, 31, 22, (dx, dy) => arc(dx, dy, -110, 12)));
  show('swing', sp([98.5, 100], [0, 6]), dozer(DX, FOOT, { legs: 'lunge', lean: 3, hand: [17, 19], deg: 14, sink: 1 }));
  show('low', sp([6, 10]), dozer(DX, FOOT, { legs: 'lunge', lean: 2, hand: [16, 19], deg: 14, sink: 1 }));
  show('cheer', sp([10, 12], [14, 16], [18, 22]), dozer(DX, FOOT, { legs: 'stand', hand: [17, 12], deg: -72 }));
  show('cheer-up', sp([12, 14], [16, 18]), dozer(DX, FOOT - 3, { legs: 'air', hand: [17, 11], deg: -78 }));
  show('rest', sp([22, 28], [84, 91]), dozer(DX, FOOT, { legs: 'stand', hand: [15, 18], deg: -66 }));
  show('to-bed', sp([28, 31]), dozer(DX - 13, FOOT - 11, { legs: 'air', hat: false }).flip(DX - 4));
  show('in-air', sp([28, 33]), canvas().put(SLM_HAT, BX + 26, BY - 19));
  show('flop', sp([31, 33]), canvas().put(SLM_ASLEEP, BX + 2, BY - 5), flung);
  show('up1', sp([76, 79]), dozer(BX + 8, FOOT - 11, { legs: 'air', hand: [16, 12], deg: -60 }));
  show('up2', sp([79, 82]), dozer(BX + 21, FOOT - 9, { legs: 'air', hand: [17, 11], deg: -80 }));
  show('flung', sp([76, 79]), canvas().add(flung.px));
  show('flung2', sp([79, 82]), canvas().put(['..rrrrr....', '.rrrRRrrf..', 'rrR...Rrff.', 'rR.....RrfF'], BX + 3, BY - 12).edge(INK));
  show('land', sp([82, 84]), dozer(DX, FOOT, { legs: 'lunge', hand: [15, 20], deg: -40, sink: 2 }));
  show('wind', sp([91, 97]), dozer(DX, FOOT, { legs: 'stand', lean: -1, hand: [19, 6], deg: -164 }));
  show('over', sp([97, 98.5]), dozer(DX, FOOT, { legs: 'stand', lean: 1, hand: [19, 7], deg: -70 }));
  show('hit', sp([0, 3]), canvas().paint(SX - 9, 36, 8, (dx, dy) => {
    const [x, y] = [Math.abs(dx), Math.abs(dy)];
    const d = Math.min(x + y * 3.2, y + x * 3.2, (Math.abs(x - y) * 3 + x + y) * 0.8);
    return d < 4 ? '#ffffff' : d < 7.4 ? '#ffd23e' : '';
  }));

  /** The sword's path: a white blade of air, thick at the front end. */
  function arc(dx: number, dy: number, from: number, to: number) {
    const r = Math.hypot(dx, dy);
    const a = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (a < from || a > to) return '';
    const f = (a - from) / (to - from);
    return r < 20 && r > 20 - 6.5 * f ? (r > 20 - 3.5 * f ? '#ffffff' : '#bfe0ff') : '';
  }

  /* The sky, a band at a time: night under it all, then violet, then dawn. */
  const NIGHT = ['#0e1038', '#151849', '#1e215f', '#2b2e7a', '#3f3f96', '#5450b0'];
  const VIOLET = ['#241f6b', '#3a2c85', '#573a9b', '#7b4bad', '#a45fb6', '#cf7bb4'];
  const DAWN = ['#4b46a8', '#7a56b8', '#b966b0', '#ee7f8e', '#ffa86b', '#ffd379'];
  const bands = BANDS.map((y, i) => {
    const [dusk, night, violet, dawn] = [24 + i * 0.7, 28 + i * 0.7, 66 + (5 - i) * 0.6, 69 + (5 - i) * 0.6];
    return {
      y, i, h: (BANDS[i + 1] ?? H) - y,
      skies: [{ id: 'n', fill: NIGHT[i], spans: sp([0, 100]) }, { id: 'v', fill: VIOLET[i], spans: sp([dusk, night], [violet, dawn]) }, { id: 'd', fill: DAWN[i], spans: sp([0, dusk], [dawn, 100]) }],
    };
  }).reverse();
  const day = sp([0, 27], [70, 100]);
  const lights = [
    { id: 'sun', spans: sp([0, 24], [73, 100]), y: 0 }, { id: 'sun-low', spans: sp([24, 27], [70, 73]), y: 8 },
    { id: 'moon', spans: sp([33, 66]), y: 0 }, { id: 'moon-low', spans: sp([30, 33], [66, 69]), y: 9 },
  ];
  const all = [...parts, ...lights, { id: 'day', spans: day }, { id: 'awake', spans: AWAKE }, ...bands.flatMap((b) => b.skies.map((s) => ({ id: `${s.id}${b.i}`, spans: s.spans })))];
  return { parts, bands, lights, day, css: all.map((p) => clKeys(`ln-sm-${p.id}`, p.spans)).join('') };
}

let slmScene: ReturnType<typeof sleepmasterScene> | undefined;

function Sleepmaster() {
  const s = (slmScene ??= sleepmasterScene());
  const land = (far: string, mid: string, near: string, edge: string, soil: string) => (
    <>
      <path fill={far} d={ridge(33, [[18, 31], [40, 29], [60, 31], [84, 33], [110, 30], [136, 28], [156, 30], [178, 32], [204, 33], [232, 32], [256, 30], [270, 31]], W) + blocks([[162, 21, 4, 12], [168, 17, 5, 16], [175, 22, 4, 12], [162, 25, 17, 9], [163, 20, 2, 1], [169, 15, 3, 2], [170, 13, 1, 2], [176, 21, 2, 1]])} />
      <path fill={mid} d={ridge(38, [[24, 37], [52, 36], [80, 37], [108, 38], [132, 37], [160, 36], [190, 38], [216, 39], [244, 38], [266, 37]], W) + [64, 118, 146, 187, 277].map((x) => sprite(PINE, { k: '#000' }, x, 28)[0].d).join('')} />
      <path fill={near} d={ridge(45, [[30, 44], [70, 43], [110, 44], [150, 43], [176, 44], [196, 45]], W)} />
      <path fill={edge} d={blocks([[196, 45, 84, 1], [150, 43, 26, 1], [70, 43, 40, 1]])} />
      <path fill={soil} d={blocks([[0, 47, W, 1]])} />
    </>
  );
  return (
    <Scene style={css({ '--loop': `${SLM_LOOP_MS}ms` })}>
      <style>{SLM_TICKET + s.css}</style>
      <defs>
        {s.bands.flatMap((b) => b.skies.map((k) => (
          <pattern key={k.id + b.i} id={`ln-sm-p${k.id}${b.i}`} width="2" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill={k.fill} /></pattern>
        )))}
      </defs>
      {/* Bottom band first, so each lays its row of dither on the one below it. */}
      {s.bands.flatMap((b) => b.skies.map((k) => (
        <g key={k.id + b.i} className="ln-cl ln-play" style={clStyle(`ln-sm-${k.id}${b.i}`, k.spans)}>
          <rect y={b.y} width={W} height={b.h} fill={k.fill} />
          {b.i < 5 && <rect y={b.y + b.h} width={W} height="1" fill={`url(#ln-sm-p${k.id}${b.i})`} />}
        </g>
      )))}
      <Stars seed={167} glow="#ffffff" warm="#ffedb0" />
      {s.lights.map((l) => (
        <g key={l.id} className="ln-cl ln-play" style={clStyle(`ln-sm-${l.id}`, l.spans)}>
          <g transform={`translate(0 ${l.y})`}>
            {l.id.startsWith('sun')
              ? <><path fill="#ffc46e" d={disc(240, 33, 19)} /><path fill="#fff0b8" d={disc(240, 33, 15)} /></>
              : <><path fill="#3a3b84" opacity=".6" d={disc(245, 13, 13)} /><path fill="#f2c860" d={disc(246, 13, 9)} /><path fill="#ffedb0" d={disc(245, 13, 9)} /><path fill="#f2d78c" d={blocks([[240, 9, 3, 3], [247, 13, 4, 4], [242, 17, 2, 2]])} /></>}
          </g>
        </g>
      ))}
      {land('#24266e', '#1b1d58', '#1f5a52', '#2f7a62', '#123c3c')}
      <g className="ln-cl ln-play" style={clStyle('ln-sm-day', s.day)}>{land('#a65fae', '#6d4a9c', '#4faf62', '#a5e08a', '#2f7f52')}</g>
      {s.parts.map((p) => <g key={p.id} className="ln-cl ln-play" style={clStyle(`ln-sm-${p.id}`, p.spans)}><Inks inks={p.inks} /></g>)}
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
  cufflink: Cufflink,
  ...(SHOW_SORTSWIPER ? { sortswiper: SortSwiper } : {}),
  ...(SHOW_WRISTFOB ? { wristfob: Wristfob } : {}),
  ...(SHOW_PSYCHO_SPLIT ? { 'psycho-split': PsychoSplit } : {}),
  ...(SHOW_SLEEPMASTER ? { sleepmaster: Sleepmaster } : {}),
};

/** The postcard across the top of an app's ticket. */
export function Postcard({ id }: { id: string }) {
  const Card = SCENES[id] ?? Valley;
  return <Card />;
}
