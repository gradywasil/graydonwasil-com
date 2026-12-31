import type { CSSProperties, ReactNode } from 'react';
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
  ...(SHOW_SLEEPMASTER ? { sleepmaster: Sleepmaster } : {}),
};

/** The postcard across the top of an app's ticket. */
export function Postcard({ id }: { id: string }) {
  const Card = SCENES[id] ?? Valley;
  return <Card />;
}
