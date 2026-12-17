import type { SkyLook } from '../components/HeroSky';
import { CARTRIDGES } from '../data/cartridges';
import { COUCH, COUCH_TITLES } from '../data/couch-os';
import { GAMES, gameById } from '../data/games';
import {
  BITBOUNCE, EMAIL, GAME_HUBS, GITHUB, INTRO, KILOPIXEL, MORSE, ORBIT_ITEMS, RHYMEPAGE, SIDE_PROJECTS,
  type AppStores,
} from '../data/site';
import { EXPERIMENTS } from '../data/experiments';

/* Everything the links page lists, built from the same data as the main site, so a new app,
 * game or store state shows up here without touching this page. */

/** The main site: the page's own links into it are absolute, so they work wherever /links is opened. */
export const HOME = 'https://graydonwasil.com/';
export const TIKTOK = 'https://www.tiktok.com/@gurpydev';

export type Shelf = 'apps' | 'games' | 'more';

interface Base {
  id: string;
  shelf: Shelf;
  name: string;
  line: string;
  href: string;
  /** Extra words to find it by. */
  tags: string;
  /** How the sky dresses while it is lit. */
  look: SkyLook;
}

export interface AppLink extends Base {
  kind: 'app';
  icon: string;
  status: string;
  stores?: AppStores;
  /** Its playable demo on the main site. */
  demo: string;
}
export interface GameLink extends Base {
  kind: 'game';
  thumb: string;
  sprite: string | null;
  pixel: boolean;
  tag: string;
  theme: { bg: string; a: string; b: string };
}
export interface CouchLink extends Base {
  kind: 'couch';
  icon: string;
  covers: Array<{ id: string; name: string; src: string; colour: string }>;
}
export interface CartLink extends Base {
  kind: 'cart';
  art: string;
  colour: string;
  ink: string;
  genre: string;
}
export interface RowLink extends Base {
  kind: 'row';
  /** An image, or one of the page's own glyphs. */
  mark: string | { glyph: 'github' | 'tiktok' | 'play' | 'mail' | 'lab' | 'hub' };
  label: string;
}
export type Entry = AppLink | GameLink | CouchLink | CartLink | RowLink;

/** Each app's own site. An app that is not listed here links to its section on the main site. */
const SITES: Record<string, string> = {
  morse: MORSE.site,
  kilopixel: KILOPIXEL.site,
  'watch-match': 'https://watch.arrangedgodly.com/',
  bitbounce: BITBOUNCE.site,
  rhymepage: RHYMEPAGE.site,
};

/** The same dress the hero phone gives the sky when each app is open. */
function appLook(id: string, accent: string): SkyLook {
  if (id === 'morse') return { id, accent, second: '#8a4a1c' };
  if (id === 'kilopixel') return { id, accent, pixel: 1 };
  if (id === 'bitbounce') return { id, accent, second: '#ffc400', grid: true };
  if (id === 'rhymepage') return { id, accent, second: '#1c8f7a', lines: true };
  return { id, accent, second: '#7c93d1' };
}

const APPS: AppLink[] = ORBIT_ITEMS.filter((i) => i.ring === 'apps').map((i) => ({
  kind: 'app', shelf: 'apps', id: i.id, name: i.name, line: i.line, icon: i.icon, status: i.status, stores: i.stores,
  href: SITES[i.id] ?? `${HOME}#${i.section}`,
  demo: `${HOME}#${i.section}`,
  tags: `app ${i.status} ${i.stores ? 'app store iphone ios download' : 'web'} ${i.stores?.android ? 'android google play' : ''}`,
  look: appLook(i.id, i.accent),
}));

const COUCH_ENTRY: CouchLink = {
  kind: 'couch', shelf: 'games', id: 'couch-os', name: COUCH.name,
  line: 'Your TV is the console. Every phone is a controller. Twelve party, co-op and versus games.',
  href: COUCH.url, icon: COUCH.icon,
  covers: COUCH_TITLES.map((t) => ({ id: t.id, name: t.name, src: t.cover, colour: t.colour })),
  tags: `couch os console tv party co-op versus ${COUCH_TITLES.map((t) => t.name).join(' ')}`,
  look: { id: 'couch-os', accent: COUCH.accent, second: '#22d3ee' },
};

// Brain Splitter leads, as it does in the arcade; the rest keep the catalog's order.
const GAME_ENTRIES: GameLink[] = GAMES.map((g) => ({
  kind: 'game', shelf: 'games', id: g.id, name: g.title, line: g.hook.join(' '), href: g.url,
  thumb: g.thumb.src, sprite: g.orbit?.src ?? null, pixel: !!g.orbit?.pixel, tag: g.tag, theme: g.theme,
  tags: `game play browser ${g.tag} ${g.kicker}`,
  look: { id: g.id, accent: g.theme.a, second: g.theme.b, pixel: g.orbit?.pixel ? 0.5 : 0 },
}));

const CARTS: CartLink[] = CARTRIDGES.map((c) => ({
  kind: 'cart', shelf: 'games', id: `cart-${c.id}`, name: c.title, line: c.line, href: `${HOME}#carts/${c.id}`,
  art: c.art, colour: c.colour, ink: c.ink, genre: c.genre,
  tags: `game boy color gbc cartridge chromatic modretro rom ${c.genre}`,
  look: { id: `cart-${c.id}`, accent: c.colour, second: c.alt ?? '#ff5b8a', pixel: 0.6 },
}));

const HUBS: RowLink[] = GAME_HUBS.map((h) => ({
  kind: 'row', shelf: 'games', id: `hub-${h.id}`, name: h.title, line: h.line, href: h.url,
  mark: h.id === 'gurpy' ? gameById('brain-splitter').orbit?.src ?? { glyph: 'hub' } : gameById('imi').orbit?.src ?? { glyph: 'hub' },
  label: 'Hub', tags: 'arcade hub all games',
  look: { id: `hub-${h.id}`, accent: h.id === 'gurpy' ? '#ffa552' : '#ffd23a', second: '#8f9cff' },
}));

const SIDE: RowLink[] = SIDE_PROJECTS.map((p) => ({
  kind: 'row', shelf: 'more', id: p.id, name: p.title, line: p.line, href: p.url,
  mark: 'mark' in p ? p.mark : p.image, label: p.id === 'arranged-godly' ? 'Music' : 'Web',
  tags: p.id === 'arranged-godly' ? 'music max for live ableton songs' : 'web project',
  look: { id: p.id, accent: p.id === 'voxchain' ? '#ff7a1a' : p.id === 'carsdb' ? '#e8383d' : '#c38bff', second: '#8f9cff' },
}));

const ME: RowLink[] = [
  {
    kind: 'row', shelf: 'more', id: 'experiments', name: `${EXPERIMENTS.length} browser experiments`,
    line: 'Small toys and tools: a harmonograph, a terrarium, a typography matcher and more.',
    href: `${HOME}#more`, mark: { glyph: 'lab' }, label: 'Lab', tags: 'experiments toys tools',
    look: { id: 'experiments', accent: '#8f9cff', second: '#ffa552' },
  },
  {
    kind: 'row', shelf: 'more', id: 'reel', name: INTRO.title, line: `The ${INTRO.length} reel: who I am and what I make.`,
    href: INTRO.url, mark: INTRO.thumb, label: 'Video', tags: 'youtube video reel about intro',
    look: { id: 'reel', accent: '#ff4f4f', second: '#ffa552' },
  },
  {
    kind: 'row', shelf: 'more', id: 'tiktok', name: 'TikTok', line: '@gurpydev',
    href: TIKTOK, mark: { glyph: 'tiktok' }, label: 'Follow', tags: 'tiktok social video follow gurpydev',
    look: { id: 'tiktok', accent: '#25f4ee', second: '#fe2c55' },
  },
  {
    kind: 'row', shelf: 'more', id: 'github', name: 'GitHub', line: 'Where my code lives.',
    href: GITHUB, mark: { glyph: 'github' }, label: 'Code', tags: 'code source github open',
    look: { id: 'github', accent: '#cfd6ff', second: '#8f9cff' },
  },
  {
    kind: 'row', shelf: 'more', id: 'hello', name: 'Say hi', line: 'Work, feedback, or a bug you found.',
    href: `mailto:${EMAIL}`, mark: { glyph: 'mail' }, label: 'Email', tags: 'email contact hire work message',
    look: { id: 'hello', accent: '#ffa552', second: '#ffd23a' },
  },
];

export const SHELVES: Array<{ id: Shelf; title: string; blurb: string }> = [
  { id: 'apps', title: 'Apps', blurb: 'On my phone, and yours' },
  { id: 'games', title: 'Games', blurb: 'Play one right now' },
  { id: 'more', title: 'More', blurb: 'Music, side projects, me' },
];

export const ENTRIES: Entry[] = [...APPS, COUCH_ENTRY, ...GAME_ENTRIES, ...CARTS, ...HUBS, ...SIDE, ...ME];

/** The one thing pinned above the shelves, and what its ribbon says. Point it at the newest
 *  thing worth sending people to (when Watch Match lands: 'watch-match', 'New on the App Store'). */
export const PINNED = { id: 'couch-os', label: 'Next up' };

/** The header's quick links. */
export const QUICK = [
  { id: 'site', label: 'Full site', href: HOME },
  { id: 'github', label: 'GitHub', href: GITHUB },
  { id: 'tiktok', label: 'TikTok', href: TIKTOK },
  { id: 'mail', label: 'Email', href: `mailto:${EMAIL}` },
] as const;

/** The status ticker, from the store states, so it never claims more than the buttons do. */
export function ticker(): string[] {
  const out: string[] = [];
  for (const a of APPS) {
    const s = a.stores;
    if (!s) { out.push(`${a.name} · on the web`); continue; }
    if (s.ios.state === 'live') out.push(`${a.name} · on the App Store`);
    else if (s.ios.state === 'beta') out.push(`${a.name} · TestFlight beta`);
    if (s.android?.state === 'live') out.push(`${a.name} · on Google Play`);
    else if (s.android?.state === 'beta') out.push(`${a.name} · Android beta`);
  }
  out.push(`${GAMES.length} browser games`, `${CARTRIDGES.length} Game Boy Color carts`, `${COUCH.name} · next up`);
  return out;
}

/** What circles Gurpy in the header: the apps, then a few game sprites. Tapping one jumps to its card. */
export const ORBITERS = [
  ...APPS.map((a) => ({ id: a.id, name: a.name, src: a.icon, pixel: false, round: true })),
  ...GAME_ENTRIES.filter((g) => g.sprite).slice(0, 4).map((g) => ({ id: g.id, name: g.name, src: g.sprite!, pixel: g.pixel, round: false })),
];

export const COUNTS = { apps: APPS.length, games: GAMES.length + CARTS.length + 1 };
