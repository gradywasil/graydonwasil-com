import { CARTRIDGES } from '../data/cartridges';
import { COUCH, COUCH_TITLES } from '../data/couch-os';
import { GAMES, gameById } from '../data/games';
import {
  BITBOUNCE, CUFFLINK, EMAIL, GAME_HUBS, GITHUB, KILOPIXEL, MORSE, ORBIT_ITEMS, PSYCHO_SPLIT, RHYMEPAGE,
  SHOW_WATCH_MATCH, SIDE_PROJECTS, SLEEPMASTER, SORTSWIPER, WATCH_MATCH, WRISTFOB, type AppStores,
} from '../data/site';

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
  accent: string;
}

export interface AppLink extends Base {
  kind: 'app';
  icon: string;
  status: string;
  stores?: AppStores;
  /** Its playable demo on the main site, if it has a section there. */
  demo?: string;
}
export interface GameLink extends Base {
  kind: 'game';
  thumb: string;
  sprite: string | null;
  pixel: boolean;
  tag: string;
  bg: string;
}
export interface CartLink extends Base {
  kind: 'cart';
  art: string;
  colour: string;
  genre: string;
}
export interface RowLink extends Base {
  kind: 'row';
  /** An image, or one of the page's own glyphs. */
  mark: string | { glyph: 'music' | 'hub' };
  label: string;
}
/** A way to reach Graydon: one of the coloured keys at the foot of the page. */
export interface ContactLink extends Base {
  kind: 'contact';
  glyph: 'github' | 'tiktok' | 'mail';
  /** What the key says under its name. */
  handle: string;
}
export type Entry = AppLink | GameLink | CartLink | RowLink | ContactLink;

/** Each app's own site. An app that is not listed here links to its section on the main site. */
const SITES: Record<string, string> = {
  morse: MORSE.site,
  kilopixel: KILOPIXEL.site,
  'watch-match': WATCH_MATCH.site,
  cufflink: CUFFLINK.site,
  bitbounce: BITBOUNCE.site,
  rhymepage: RHYMEPAGE.site,
};

const ON_MAIN_SITE: AppLink[] = ORBIT_ITEMS.filter((i) => i.ring === 'apps').map((i) => ({
  kind: 'app', shelf: 'apps', id: i.id, name: i.name, line: i.line, icon: i.icon, status: i.status, stores: i.stores,
  href: SITES[i.id] ?? `${HOME}#${i.section}`,
  demo: `${HOME}#${i.section}`,
  tags: `app ${i.status} ${i.stores ? 'app store iphone ios download' : 'web'} ${i.stores?.android ? 'android google play' : ''}`,
  accent: i.accent,
}));

// Apps with no section on the main site yet: their cards are written here, and go to their own sites.
const ON_THEIR_OWN: AppLink[] = [
  ...(SHOW_WATCH_MATCH ? [] : [{
    kind: 'app', shelf: 'apps', id: 'watch-match', name: 'Watch Match', status: 'iPhone & Apple Watch',
    line: 'Scan your outfit. Get the Apple Watch colors that match it, by name, on a live face.',
    icon: WATCH_MATCH.icon, stores: WATCH_MATCH.stores, href: WATCH_MATCH.site,
    tags: 'app iphone apple watch ios app store download outfit colors face scan match',
    accent: '#b3e5ff',
  } satisfies AppLink]),
  ...(SORTSWIPER ? [{
    kind: 'app', shelf: 'apps', id: 'sortswiper', name: 'SortSwiper', status: 'iPhone & iPad',
    line: 'Swipe through the mess. Drag it where it belongs.',
    icon: SORTSWIPER.icon, stores: SORTSWIPER.stores, href: SORTSWIPER.site,
    tags: 'app iphone ipad ios app store download photos files folders sort organize swipe drag',
    accent: '#9162ff',
  } satisfies AppLink] : []),
  ...(WRISTFOB ? [{
    kind: 'app', shelf: 'apps', id: 'wristfob', name: 'Wristfob', status: 'iPhone & Apple Watch',
    line: 'Tap a button, see the code, watch it hide again.',
    icon: WRISTFOB.icon, stores: WRISTFOB.stores, href: WRISTFOB.site,
    tags: 'app iphone apple watch ios app store download door codes pin gate wifi keypad',
    accent: '#ff745e',
  } satisfies AppLink] : []),
  ...(PSYCHO_SPLIT ? [{
    kind: 'app', shelf: 'apps', id: 'psycho-split', name: 'Psycho Split', status: 'iPhone',
    line: 'Run the stairs. Blink to the other side. Try to stay in one piece.',
    icon: PSYCHO_SPLIT.icon, stores: PSYCHO_SPLIT.stores, href: PSYCHO_SPLIT.site,
    tags: 'app game iphone ios app store download endless runner stairs eye psychedelic',
    accent: '#ff685b',
  } satisfies AppLink] : []),
  ...(SLEEPMASTER ? [{
    kind: 'app', shelf: 'apps', id: 'sleepmaster', name: 'Sleepmaster', status: 'iPhone & Apple Watch',
    line: 'Your sleep powers a tiny hero. Rest up, then watch him fight.',
    icon: SLEEPMASTER.icon, stores: SLEEPMASTER.stores, href: SLEEPMASTER.site,
    tags: 'app game iphone apple watch ios app store download sleep tracker rpg hero pixel',
    accent: '#8fb2ff',
  } satisfies AppLink] : []),
];

/** The apps' running order on this page: the three to try first, then what's coming (neighbours on
 *  different stock), then the rest. An app that is not listed goes last. */
const ORDER = [
  'cufflink', 'kilopixel', 'morse', 'wristfob', 'watch-match', 'sortswiper', 'sleepmaster', 'psycho-split', 'bitbounce', 'rhymepage',
];
const place = (a: AppLink) => (ORDER.includes(a.id) ? ORDER.indexOf(a.id) : ORDER.length);
const APPS = [...ON_MAIN_SITE, ...ON_THEIR_OWN].sort((a, b) => place(a) - place(b));

/** Not in any store yet, and no demo to play: all its card can do is send you to its site. */
export const isComing = (a: AppLink) => !a.demo && !!a.stores && !a.stores.ios.url && !a.stores.android?.url;

const COUCH_ENTRY: RowLink = {
  kind: 'row', shelf: 'games', id: 'couch-os', name: COUCH.name,
  line: 'Play on your TV with phones as controllers.',
  href: COUCH.url, mark: COUCH.icon, label: 'TV',
  tags: `couchos couch os console tv party co-op versus phones controllers ${COUCH_TITLES.map((t) => t.name).join(' ')}`,
  accent: COUCH.accent,
};

// Brain Splitter leads, as it does in the arcade; the rest keep the catalog's order.
const GAME_ENTRIES: GameLink[] = GAMES.map((g) => ({
  kind: 'game', shelf: 'games', id: g.id, name: g.title, line: g.hook.join(' '), href: g.url,
  thumb: g.id === 'brain-splitter' && g.logo ? g.logo.src : g.thumb.src,
  sprite: g.orbit?.src ?? null, pixel: !!g.orbit?.pixel, tag: g.tag, bg: g.theme.bg,
  tags: `game play browser ${g.tag} ${g.kicker}`,
  accent: g.theme.a,
}));

const CARTS: CartLink[] = CARTRIDGES.map((c) => ({
  kind: 'cart', shelf: 'games', id: `cart-${c.id}`, name: c.title, line: c.line, href: `${HOME}#carts/${c.id}`,
  art: c.art, colour: c.colour, genre: c.genre,
  tags: `game boy color gbc cartridge chromatic modretro rom ${c.genre}`,
  accent: c.colour,
}));

const HUBS: RowLink[] = GAME_HUBS.map((h) => ({
  kind: 'row', shelf: 'games', id: `hub-${h.id}`, name: h.title, line: h.line, href: h.url,
  mark: h.id === 'gurpy' ? gameById('brain-splitter').orbit?.src ?? { glyph: 'hub' } : gameById('imi').orbit?.src ?? { glyph: 'hub' },
  label: 'Hub', tags: 'arcade hub all games',
  accent: h.id === 'gurpy' ? '#ffa552' : '#ffd23a',
}));

const SIDE: RowLink[] = SIDE_PROJECTS.map((p) => ({
  kind: 'row', shelf: 'more', id: p.id, name: p.title, line: p.line, href: p.url,
  mark: p.id === 'arranged-godly' ? { glyph: 'music' } : p.mark, label: p.id === 'arranged-godly' ? 'Music' : 'Web',
  tags: p.id === 'arranged-godly' ? 'music max for live ableton songs' : 'web project',
  accent: p.id === 'voxchain' ? '#ff7a1a' : p.id === 'carsdb' ? '#e8383d' : '#c38bff',
}));

// Contact comes last, after the work: the keys close the More shelf at the foot of the page.
const CONTACT: ContactLink[] = [
  {
    kind: 'contact', shelf: 'more', id: 'github', name: 'GitHub', handle: '@gradywasil', line: '@gradywasil',
    href: GITHUB, glyph: 'github', tags: 'code source github open contact', accent: '#bbb0ff',
  },
  {
    kind: 'contact', shelf: 'more', id: 'tiktok', name: 'TikTok', handle: '@gurpydev', line: '@gurpydev',
    href: TIKTOK, glyph: 'tiktok', tags: 'tiktok social video follow gurpydev contact', accent: '#68e6d7',
  },
  {
    kind: 'contact', shelf: 'more', id: 'hello', name: 'Email', handle: 'Say hi', line: EMAIL,
    href: `mailto:${EMAIL}`, glyph: 'mail', tags: 'email contact hire work message say hi', accent: '#ff93b3',
  },
];

export const SHELVES: Array<{ id: Shelf; title: string; blurb: string }> = [
  { id: 'apps', title: 'Apps', blurb: 'On my phone, and yours' },
  { id: 'games', title: 'Games', blurb: 'Play one right now' },
  { id: 'more', title: 'More', blurb: 'Projects & contact' },
];

export const ENTRIES: Entry[] = [...APPS, ...GAME_ENTRIES, ...CARTS, COUCH_ENTRY, ...HUBS, ...SIDE, ...CONTACT];

/** The status ticker, from the store states, so it never claims more than the buttons do. */
export function ticker(): string[] {
  const out: string[] = [];
  for (const a of APPS) {
    const s = a.stores;
    if (isComing(a)) { out.push(`${a.name} · coming soon`); continue; }
    if (!s) { out.push(`${a.name} · on the web`); continue; }
    if (s.ios.state === 'live') out.push(`${a.name} · on the App Store`);
    else if (s.ios.state === 'beta') out.push(`${a.name} · TestFlight beta`);
    if (s.android?.state === 'live') out.push(`${a.name} · on Google Play`);
    else if (s.android?.state === 'beta') out.push(`${a.name} · Android beta`);
  }
  out.push(`${GAMES.length} browser games`, `${CARTRIDGES.length} Game Boy Color carts`);
  return out;
}

/** What circles Gurpy in the header: the apps, then a few game sprites, eleven in all so none touch. Tapping one jumps to its card. */
export const ORBITERS = [
  ...APPS.map((a) => ({ id: a.id, name: a.name, src: a.icon, pixel: false, round: true })),
  ...GAME_ENTRIES.filter((g) => g.sprite).slice(0, Math.max(1, 11 - APPS.length)).map((g) => ({ id: g.id, name: g.name, src: g.sprite!, pixel: g.pixel, round: false })),
];
