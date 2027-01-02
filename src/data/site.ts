import morseIcon from '../assets/current-work/morse-icon.png';
import kilopixelIcon from '../assets/current-work/kilopixel-icon.png';
import rhymepageIcon from '../assets/current-work/rhymepage-icon.png';
import bitbounceIcon from '../assets/current-work/bitbounce-icon.png';
import watchMatchIcon from '../assets/watch-match/icon.svg';
import watchMatchFace from '../assets/watch-match/loops/sp-copper-track.webp';
import cufflinkIcon from '../assets/cufflink/icon.svg';
import cufflinkScreen from '../assets/cufflink/screen.svg';
import sortswiperIcon from '../assets/sortswiper/icon.svg';
import wristfobIcon from '../assets/wristfob/icon.svg';
import psychoSplitIcon from '../assets/psycho-split/icon.svg';
import sleepmasterIcon from '../assets/sleepmaster/icon.png';
import kilopixelScreen from '../assets/kilopixel/app-classic.webp';
import bitbounceScreen from '../assets/bitbounce/phone-edit.webp';
import voxchainMark from '../assets/fun/side/voxchain-mark.svg';
import carsdbMark from '../assets/fun/side/carsdb-mark.svg';
import arrangedGodlyDevice from '../assets/fun/side/arranged-godly.webp';
import introThumb from '../assets/video/who-is-grady-thumb.webp';
import introPoster from '../assets/video/who-is-grady.webp';
import { GAMES } from './games';

/* Store status for each app, in one place. Each platform is one of:
 *   'soon'    not submitted yet: "Coming soon", not a link.
 *   'review'  submitted, not yet approved: the button shows "Coming soon"
 *             and is not a link.
 *   'beta'    a public tester opt-in (Google Play closed testing, TestFlight).
 *             A beta with no url yet shows as "In review", not a link.
 *   'live'    a public listing: the button uses "Get it on" / "Download on".
 * When Apple approves an app, set ios to { state: 'live', url: <App Store URL> }.
 * The URL is https://apps.apple.com/app/id<Apple ID>, where the Apple ID is
 * the number under App Information in App Store Connect.
 * An app with no Android version at all (Watch Match and Cufflink need an
 * Apple Watch) leaves `android` out: it shows the App Store alone and says why.
 * An app that is not out yet has a "Coming soon" button that goes to its own
 * site, here and on /links. Putting its App Store link in is all a release takes. */
export type StoreState = 'soon' | 'review' | 'beta' | 'live';
export interface StoreLink { state: StoreState; url?: string }
export interface AppStores { ios: StoreLink; android?: StoreLink }
const stores = (s: AppStores) => s;

export const MORSE = {
  site: 'https://morse.arrangedgodly.com/',
  webApp: 'https://morse.graydonwasil.com/',
  group: 'https://groups.google.com/g/morse-android-testers',
  icon: morseIcon,
  stores: stores({
    ios: { state: 'live', url: 'https://apps.apple.com/us/app/morse/id6831800624' },
    android: { state: 'beta', url: 'https://play.google.com/apps/testing/com.arrangedgodly.morsecode' },
    // Public listing, once out of testing:
    // https://play.google.com/store/apps/details?id=com.arrangedgodly.morsecode
  }),
};

export const KILOPIXEL = {
  site: 'https://kilopixel.arrangedgodly.com/',
  group: 'https://groups.google.com/g/kilopixel-testers',
  icon: kilopixelIcon,
  stores: stores({
    ios: { state: 'live', url: 'https://apps.apple.com/us/app/kilopixel/id6831792534' },
    android: { state: 'beta', url: 'https://play.google.com/apps/testing/com.arrangedgodly.kilopixel' },
    // https://play.google.com/store/apps/details?id=com.arrangedgodly.kilopixel
  }),
};

/** Watch Match: scan your outfit, get the Apple Watch colors that match it, and a live face to wear them on.
 *  iPhone and Apple Watch only, so there is no Android listing. */
export const WATCH_MATCH = {
  site: 'https://watch.arrangedgodly.com/',
  icon: watchMatchIcon,
  /** What it needs, said wherever its store button is, since there is no Google Play button beside it. */
  needs: 'iPhone + Apple Watch',
  stores: stores({
    // Out since 2026-12-31, as "Watch Match: Outfit Colors".
    ios: { state: 'live', url: 'https://apps.apple.com/us/app/watch-match-outfit-colors/id6847950371' },
  }),
};

/** Cufflink: talk into your Apple Watch and the words show up on your iPhone as text, ready to paste.
 *  iPhone and Apple Watch only, so there is no Android listing. */
export const CUFFLINK = {
  site: 'https://cufflink.arrangedgodly.com/',
  icon: cufflinkIcon,
  /** What it needs, said wherever its store button is, since there is no Google Play button beside it. */
  needs: 'iPhone + Apple Watch',
  stores: stores({
    // Out since 2026-12-22, as "Cufflink: Watch to Clipboard".
    ios: { state: 'live', url: 'https://apps.apple.com/us/app/cufflink-watch-to-clipboard/id6850020846' },
  }),
};

/** SortSwiper: swipe through photos and files, and drag each one, or a stack of them, into a folder. */
export const SORTSWIPER = {
  site: 'https://sortswiper.arrangedgodly.com/',
  icon: sortswiperIcon,
  needs: 'iPhone & iPad',
  stores: stores({
    // Once Apple approves it: { state: 'live', url: 'https://apps.apple.com/us/app/<name>/id<Apple ID>' }
    ios: { state: 'soon' },
  }),
};

/** Wristfob: the codes you need for a second, on your wrist: tap a button, see the code, and it hides again. */
export const WRISTFOB = {
  site: 'https://wristfob.arrangedgodly.com/',
  icon: wristfobIcon,
  needs: 'iPhone + Apple Watch',
  stores: stores({
    // Once Apple approves it: { state: 'live', url: 'https://apps.apple.com/us/app/<name>/id<Apple ID>' }
    ios: { state: 'soon' },
  }),
};

/** Psycho Split: an endless runner on impossible stairs, with two worlds you blink between. */
export const PSYCHO_SPLIT = {
  site: 'https://psychosplit.arrangedgodly.com/',
  icon: psychoSplitIcon,
  needs: 'iPhone',
  stores: stores({
    // Once Apple approves it: { state: 'live', url: 'https://apps.apple.com/us/app/<name>/id<Apple ID>' }
    ios: { state: 'soon' },
  }),
};

/** Sleepmaster: a sleep game, whose hero fights on the sleep you get. */
export const SLEEPMASTER = {
  site: 'https://sleepmaster.arrangedgodly.com/',
  icon: sleepmasterIcon,
  needs: 'iPhone + Apple Watch',
  stores: stores({
    // Once Apple approves it: { state: 'live', url: 'https://apps.apple.com/us/app/<name>/id<Apple ID>' }
    ios: { state: 'soon' },
  }),
};

export const BITBOUNCE = {
  site: 'https://bitbounce.app/',
  icon: bitbounceIcon,
  stores: stores({
    // TestFlight public beta for iPhone and iPad.
    ios: { state: 'beta', url: 'https://testflight.apple.com/join/y4xDruZr' },
    android: { state: 'soon' },
  }),
};

/** The "Who is Grady?" promo reel on YouTube (see IntroVideo). */
export const INTRO = {
  id: 'fXoC3dlrDVc',
  title: 'Who is Grady?',
  length: '1:38',
  url: 'https://youtu.be/fXoC3dlrDVc',
  thumb: introThumb,
  poster: introPoster,
};

export const RHYMEPAGE = { site: 'https://rhymepage.com/', icon: rhymepageIcon };

/** Everything in orbit in the hero. Apps ride the inner ring, games the
 *  outer one. Picking one puts its screen in the middle and shows its card;
 *  `section` is where "more" scrolls to, and games also open in the splash
 *  below. */
/** What stands in the middle of the orbit for the picked item: a real screen of the thing.
 *  'morse' runs the app's own interface and 'lyrics' is RhymePage's rehearsal
 *  sheet, as in their sections; the others are screenshots. */
export type StageScreen =
  | { kind: 'phone'; src: string; w: number; h: number }
  | { kind: 'browser'; src: string; w: number; h: number; host: string }
  | { kind: 'morse' }
  | { kind: 'lyrics' }
  /** An app that only runs live, with no screenshot to stand in for it. */
  | { kind: 'live' };

export interface OrbitItem {
  id: string;
  ring: 'apps' | 'games';
  name: string;
  icon: string;
  pixel?: boolean;
  status: string;
  line: string;
  /** Apps with store listings show a button per store instead of href/cta. */
  stores?: AppStores;
  /** The app's own site. While the app is not out yet, its "Coming soon" button goes there. */
  site?: string;
  href?: string;
  cta?: string;
  section: string;
  accent: string;
  screen: StageScreen;
}

/** The apps in their running order, for the whole site: the sections down the page, the hero's phone, the top bar's
 *  folder, "App #3", and the cards on /links. What is out on the App Store, then what is coming, then the rest. */
const APP_ITEMS: OrbitItem[] = [
  {
    id: 'watch-match', ring: 'apps', name: 'Watch Match', icon: watchMatchIcon, status: 'iPhone & Apple Watch',
    line: 'Scan your outfit. Get the Apple Watch colors that match it, by name, on a live face.',
    stores: WATCH_MATCH.stores, site: WATCH_MATCH.site, section: 'watch-match',
    // The laser that reads the outfit: the oranges are Kilopixel's and BitBounce's.
    accent: '#b3e5ff',
    screen: { kind: 'phone', src: watchMatchFace, w: 410, h: 502 },
  },
  {
    id: 'cufflink', ring: 'apps', name: 'Cufflink', icon: cufflinkIcon, status: 'iPhone & Apple Watch',
    line: 'Talk into your Apple Watch. The words land on your iPhone as text, ready to paste.',
    stores: CUFFLINK.stores, site: CUFFLINK.site, section: 'cufflink',
    // The app's mint: what glows when the text is ready to copy.
    accent: '#3cf2a8',
    screen: { kind: 'phone', src: cufflinkScreen, w: 540, h: 1169 },
  },
  {
    id: 'kilopixel', ring: 'apps', name: 'Kilopixel', icon: kilopixelIcon, status: 'iPhone & Android',
    line: 'A live pixel camera for photos, video and GIFs. One camera, 49 looks.',
    stores: KILOPIXEL.stores, site: KILOPIXEL.site, section: 'kilopixel',
    accent: '#ff6a1f',
    screen: { kind: 'phone', src: kilopixelScreen, w: 540, h: 1169 },
  },
  {
    id: 'morse', ring: 'apps', name: 'Morse', icon: morseIcon, status: 'iPhone & Android',
    line: 'Send a message with light and sound. Another phone reads it back.',
    stores: MORSE.stores, site: MORSE.site, section: 'morse',
    accent: '#f7b24c', screen: { kind: 'morse' },
  },
  {
    id: 'wristfob', ring: 'apps', name: 'Wristfob', icon: wristfobIcon, status: 'iPhone & Apple Watch',
    line: 'Tap a button, see the code, watch it hide again.',
    stores: WRISTFOB.stores, site: WRISTFOB.site, section: 'wristfob',
    accent: '#ff745e', screen: { kind: 'live' },
  },
  {
    id: 'sortswiper', ring: 'apps', name: 'SortSwiper', icon: sortswiperIcon, status: 'iPhone & iPad',
    line: 'Swipe through the mess. Drag it where it belongs.',
    stores: SORTSWIPER.stores, site: SORTSWIPER.site, section: 'sortswiper',
    accent: '#9162ff', screen: { kind: 'live' },
  },
  {
    id: 'sleepmaster', ring: 'apps', name: 'Sleepmaster', icon: sleepmasterIcon, status: 'iPhone & Apple Watch',
    line: 'Your sleep powers a tiny hero. Rest up, then watch him fight.',
    stores: SLEEPMASTER.stores, site: SLEEPMASTER.site, section: 'sleepmaster',
    accent: '#8fb2ff', screen: { kind: 'live' },
  },
  {
    id: 'psycho-split', ring: 'apps', name: 'Psycho Split', icon: psychoSplitIcon, status: 'iPhone',
    line: 'Run the stairs. Blink to the other side. Try to stay in one piece.',
    stores: PSYCHO_SPLIT.stores, site: PSYCHO_SPLIT.site, section: 'psycho-split',
    accent: '#ff685b', screen: { kind: 'live' },
  },
  {
    id: 'bitbounce', ring: 'apps', name: 'BitBounce', icon: bitbounceIcon, status: 'iPhone & iPad beta',
    line: 'Make the beat, then make it a song. A music studio built like a toy groovebox.',
    stores: BITBOUNCE.stores, site: BITBOUNCE.site, section: 'bitbounce',
    accent: '#ff5a1f',
    screen: { kind: 'phone', src: bitbounceScreen, w: 720, h: 1565 },
  },
  {
    id: 'rhymepage', ring: 'apps', name: 'RhymePage', icon: rhymepageIcon, status: 'Web app',
    line: 'Write lyrics, sync them to a track, rehearse in time.',
    href: RHYMEPAGE.site, cta: 'Open RhymePage', site: RHYMEPAGE.site, section: 'rhymepage',
    accent: '#4be38f', screen: { kind: 'lyrics' },
  },
];

/** Not in any store yet, not even in beta: all its button can do is send you to its site. */
export const isComing = (a: Pick<OrbitItem, 'stores'>) => !!a.stores && !a.stores.ios.url && !a.stores.android?.url;

// Every game, ordered so neighbouring sprites look different from each other.
const ORBIT_GAMES = ['brain-splitter', 'imu', 'numdrop', 'magic-gunden', 'imi', 'dungeon-groove', 'imw', 'imt', 'im-merger', 'im-shred', 'ims', 'imv'];

const GAME_ITEMS: OrbitItem[] = ORBIT_GAMES.map((id) => {
  const g = GAMES.find((x) => x.id === id)!;
  return {
    id: g.id, ring: 'games', name: g.title, icon: g.orbit?.src ?? g.thumb.src, pixel: g.orbit?.pixel,
    status: g.tag, line: g.hook.join(' '), href: g.url, cta: 'Play now', section: 'games',
    accent: g.theme.a,
    screen: g.frame === 'phone'
      ? { kind: 'phone', src: g.shot.src, w: g.shot.w, h: g.shot.h }
      : { kind: 'browser', src: g.shot.src, w: g.shot.w, h: g.shot.h, host: g.host },
  };
});

export const ORBIT_ITEMS = [...APP_ITEMS, ...GAME_ITEMS];

/** "App #3": where an app comes in the running order. */
export const appNumber = (id: string) => APP_ITEMS.findIndex((a) => a.id === id) + 1;

export const GAME_HUBS = [
  { id: 'gurpy', title: 'Gurpy Games', url: 'https://gg.arrangedgodly.com/', line: 'Every game in one arcade.' },
  { id: 'monkey', title: 'Infinite Monkey Industries', url: 'https://monkey.arrangedgodly.com/', line: 'A tower of monkey office games.' },
];

export const SIDE_PROJECTS = [
  {
    id: 'voxchain',
    title: 'VOXCHAIN',
    url: 'https://voxchain.arrangedgodly.com/',
    line: 'A vocal effects chain for karaoke that a browser agent can edit.',
    mark: voxchainMark,
  },
  {
    id: 'carsdb',
    title: 'CarsDB',
    url: 'https://cars.arrangedgodly.com/',
    line: 'Every Mattel Pixar Cars casting, plus the ones I still want.',
    mark: carsdbMark,
  },
  {
    id: 'arranged-godly',
    title: 'Arranged Godly',
    url: 'https://arrangedgodly.com/',
    line: 'My music and Max for Live devices, inside a dream device.',
    image: arrangedGodlyDevice,
  },
] as const;

export const EMAIL = 'hello@graydonwasil.com';
export const GITHUB = 'https://github.com/gradywasil';
