import data from '../vendor/watch-match/data.json';
import type { Fit } from '../vendor/watch-match/fitlab';

/* Watch Match's own data, generated from the app (by its SiteAssets test) and synced from its site
 * by scripts/sync-watch-match.py: four sample outfits with the face colors the app matched to them,
 * the app's counts, and its faces. The face loops are the app's dials, exported without their time;
 * the time is drawn live over them (WMClocks), as on watch.arrangedgodly.com. */

export const FITS: Fit[] = data.fits;
/** What version 1.0 shipped with, from its App Store page. The synced data is from before the release, when it had
 *  31 faces and gave away two, so these stand in for its counts until the next sync. */
export const COUNTS = { ...data.app.counts, faces: 62, freeFaces: 10 };
/** Faces the release renamed or made free. */
const SHIPPED: Record<string, { title?: string; free?: boolean }> = { skeleton: { title: 'Skeleton' }, gradient: { free: true } };

/** Short names for the four outfits, as the app's site has them. */
export const FIT_SHORT: Record<string, string> = { coastal: 'Coastal', street: 'Street', evening: 'Evening', mono: 'Minimal' };

const art = import.meta.glob<string>('../assets/watch-match/loops/*.{webp,mp4}', { eager: true, query: '?url', import: 'default' });
const loop = (id: string, ext: 'webp' | 'mp4') => art[`../assets/watch-match/loops/${id}.${ext}`];

export interface FaceLoop {
  id: string;
  name: string;
  /** What it is made of (a showpiece's recipe, a living face's blurb). */
  line: string;
  /** Free with the app, or with Pro. */
  free: boolean;
  kind: 'Showpiece' | 'Living';
  poster: string;
  video: string;
}

/** The faces in the section's rail: the free showpieces first, then living faces, most of them from Pro. */
const LIVING = ['prism', 'tide', 'skeleton', 'gradient', 'solstice', 'kinetic'];
export const FACE_LOOPS: FaceLoop[] = [
  ...data.app.showpieces.map((s) => ({ id: s.id, name: s.name, line: s.recipe, free: s.free, kind: 'Showpiece' as const })),
  ...LIVING.map((id) => {
    const s = { ...data.app.styles.find((x) => x.id === id)!, ...SHIPPED[id] };
    return { id, name: s.title, line: s.blurb, free: s.free, kind: 'Living' as const };
  }),
].filter((f) => loop(f.id, 'webp') && loop(f.id, 'mp4')).map((f) => ({ ...f, poster: loop(f.id, 'webp'), video: loop(f.id, 'mp4') }));

/** The two faces the app gives away and the site draws live from the outfit's colors. */
export const FREE_FACES = data.app.styles.filter((s) => s.free && (s.id === 'sunray' || s.id === 'matrix'));

/* The fit on show in the section, shared with the top bar's chip (its ribbon wears the outfit). */
let worn: Fit = FITS[0];
const listeners = new Set<() => void>();
export const wornFit = {
  get: () => worn,
  set(fit: Fit) { worn = fit; listeners.forEach((l) => l()); },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
