import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { COUNTS, FACE_LOOPS, FIT_SHORT, FITS, LIVING_COUNT, wornFit } from '../data/watch-match';
import { WATCH_MATCH } from '../data/site';
import { useReveal } from '../lib/useReveal';
import { FitLab, type Fit } from '../vendor/watch-match/fitlab';
import { AppleLogo, StoreButtons } from './StoreButtons';
import { FlatLay } from './watch-match/FlatLay';
import { GARMENT_Y } from './watch-match/shared';
import { Watch, type FaceId } from './watch-match/Watch';

/* Watch Match, shown with the app's own engine (FitLab, synced from watch.arrangedgodly.com by
 * scripts/sync-watch-match.py). The scanner reads an outfit the way the app does: a line of light
 * goes down it, its colours come off as tags, and they are matched by name to the Apple Watch's
 * own face colours. The watch beside it is then dressed in them, live (the Dress or the Dot Matrix,
 * drawn by FitLab), under the same line of light, and the whole section takes on the match. The
 * outfits are the four the app's site uses, or the visitor's own: their camera or a photo, read
 * on this page and never uploaded. Under it, the app's faces, running, to try on the watch. */

/** The laser takes this long to read the outfit... */
const SCAN_MS = 1150;
/** ...and the watch is dressed this long after it starts. */
const MATCH_MS = 1450;
/** Passive visitors get the next outfit this often. */
const TOUR_MS = 5600;
const NO_CAMERA = 'No camera here. Try a photo of your fit instead; it stays in your browser.';
const NO_COLORS = "Couldn't find clothing colors in that. Try more light, or step back so more of the fit shows.";
/** A scanned picture is read at this size (the app's own crop is 3:4 too). */
const SHOT_W = 480;
const SHOT_H = 640;

interface Scan { fit: Fit; n: number; photo?: string }

function useInView<T extends Element>(margin: string) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => setInView(es[es.length - 1].isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, inView] as const;
}

/** Draws a picture into a 3:4 frame the way a phone camera crops it (cover), mirrored for a selfie camera. */
function frame(source: CanvasImageSource, sw: number, sh: number, mirror: boolean) {
  const cv = document.createElement('canvas');
  cv.width = SHOT_W;
  cv.height = SHOT_H;
  const g = cv.getContext('2d')!;
  const k = Math.max(SHOT_W / sw, SHOT_H / sh);
  if (mirror) { g.translate(SHOT_W, 0); g.scale(-1, 1); }
  g.drawImage(source, (SHOT_W - sw * k) / 2, (SHOT_H - sh * k) / 2, sw * k, sh * k);
  return cv;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const roleOf = (i: number) => (i ? 'Seconds' : 'Hands');

export function WatchMatchLaunch({ still }: { still: boolean }) {
  const titleRef = useReveal<HTMLHeadingElement>();
  const [stageRef, visible] = useInView<HTMLDivElement>('0px');
  const scanRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const wearRef = useRef<HTMLDivElement>(null);
  const watchRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const asking = useRef(false);
  const dress = useRef(0);

  const [scan, setScan] = useState<Scan>({ fit: FITS[0], n: 0 });
  /** What the watch, and the section, wear: the scan's match, once the laser has read it. */
  const [worn, setWorn] = useState<Fit>(FITS[0]);
  const [face, setFace] = useState<FaceId>('dress');
  /** The last of the two faces drawn from the outfit, to go back to after trying a loop. */
  const [drawn, setDrawn] = useState<'dress' | 'matrix'>('dress');
  const [camera, setCamera] = useState<'user' | 'environment' | null>(null);
  const [auto, setAuto] = useState(!still);
  const [note, setNote] = useState<string | null>(null);
  const [arcs, setArcs] = useState<string[]>([]);

  const sample = FITS.findIndex((f) => f.id === scan.fit.id);
  const loop = FACE_LOOPS.find((f) => f.id === face);

  /** Read a fit: the laser goes down it, then the watch is dressed in its match. */
  const read = useCallback((fit: Fit, photo?: string) => {
    setScan((s) => ({ fit, n: s.n + 1, photo }));
    setFace((f) => (FACE_LOOPS.some((l) => l.id === f) ? drawn : f));
    window.clearTimeout(dress.current);
    if (still) setWorn(fit);
    else dress.current = window.setTimeout(() => setWorn(fit), MATCH_MS);
  }, [still, drawn]);
  useEffect(() => () => clearTimeout(dress.current), []);

  // The top bar's chip wears the outfit on the watch.
  useEffect(() => { wornFit.set(worn); }, [worn]);

  const pick = (i: number) => { setAuto(false); closeCamera(); read(FITS[(i + FITS.length) % FITS.length]); };

  // Passive visitors get a slow walk through the outfits.
  useEffect(() => {
    if (!auto || still || !visible || camera) return;
    const t = window.setInterval(() => {
      setScan((s) => {
        const next = FITS[(Math.max(0, FITS.findIndex((f) => f.id === s.fit.id)) + 1) % FITS.length];
        window.clearTimeout(dress.current);
        dress.current = window.setTimeout(() => setWorn(next), MATCH_MS);
        return { fit: next, n: s.n + 1 };
      });
    }, TOUR_MS);
    return () => clearInterval(t);
  }, [auto, still, visible, camera]);

  /* The arcs from each colour the laser read to the watch it dresses. Measured, so they land on
   * the watch at any width. */
  useLayoutEffect(() => {
    const box = scanRef.current;
    const card = cardRef.current;
    const watch = watchRef.current;
    if (!box || !card || !watch) return;
    const measure = () => {
      const b = box.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      const w = watch.getBoundingClientRect();
      const n = Math.min(3, scan.fit.outfit.length);
      const ys = scan.photo ? [0.24, 0.5, 0.76] : GARMENT_Y;
      const narrow = w.top > c.bottom - 4;
      setArcs(Array.from({ length: n }, (_, i) => {
        const x0 = c.right - b.left - 6;
        const y0 = c.top - b.top + c.height * ys[i];
        if (narrow) {
          // Stacked: from the tag down into the top of the watch.
          const x1 = w.left - b.left + w.width * (0.35 + i * 0.15);
          const y1 = w.top - b.top + w.height * 0.12;
          return `M${x0} ${y0} C${x0 + 40} ${y0} ${x1} ${y1 - 60} ${x1} ${y1}`;
        }
        const x1 = w.left - b.left + w.width * 0.14;
        const y1 = w.top - b.top + w.height * (0.32 + i * 0.18);
        const mx = (x0 + x1) / 2;
        return `M${x0} ${y0} C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [scan]);

  /* The visitor's own camera, only when they ask. The picture goes from the camera to the engine
   * on this page and nowhere else, and the camera goes off as soon as it has been read. */
  const closeCamera = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamera(null);
  }, []);

  const openCamera = async (facing: 'user' | 'environment' = 'user') => {
    setAuto(false);
    if (asking.current) return;
    asking.current = true;
    stream.current?.getTracks().forEach((t) => t.stop());
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
      const feed = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 960 }, height: { ideal: 1280 } } });
      const video = videoRef.current;
      if (!video) { feed.getTracks().forEach((t) => t.stop()); return; }
      stream.current = feed;
      video.srcObject = feed;
      await video.play();
      setNote(null);
      setCamera(facing);
    } catch {
      closeCamera();
      setNote(NO_CAMERA);
    } finally {
      asking.current = false;
    }
  };

  const match = (shot: HTMLCanvasElement) => {
    try {
      read(FitLab.analyze(shot), shot.toDataURL('image/jpeg', 0.86));
    } catch {
      setNote(NO_COLORS);
    }
  };

  const capture = () => {
    const v = videoRef.current;
    if (!v || v.readyState < 2) return;
    const shot = frame(v, v.videoWidth, v.videoHeight, camera === 'user');
    closeCamera();
    match(shot);
  };

  const fromPhoto = async (file: File | undefined) => {
    if (!file) return;
    setAuto(false);
    closeCamera();
    try {
      const img = await createImageBitmap(file);
      match(frame(img, img.width, img.height, false));
      img.close();
    } catch {
      setNote(NO_COLORS);
    }
  };

  // The camera goes off when the scanner scrolls away, the tab closes, or the page does.
  useEffect(() => {
    if (!camera) return;
    const el = scanRef.current;
    const io = new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) closeCamera(); });
    if (el) io.observe(el);
    window.addEventListener('pagehide', closeCamera);
    return () => { io.disconnect(); window.removeEventListener('pagehide', closeCamera); };
  }, [camera, closeCamera]);
  useEffect(() => closeCamera, [closeCamera]);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 5600);
    return () => clearTimeout(t);
  }, [note]);

  const wear = (id: FaceId) => {
    setAuto(false);
    if (id === 'dress' || id === 'matrix') setDrawn(id);
    setFace(id);
    // On a narrow page the watch may be a screen away from the faces: bring it back.
    const w = watchRef.current?.getBoundingClientRect();
    if (w && (w.bottom < 60 || w.top > window.innerHeight - 60)) watchRef.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  };

  const [main, second] = worn.faces;
  const look = {
    '--wm-a': main?.hex, '--wm-b': second?.hex ?? main?.hex, '--wm-d': worn.outfit[0]?.hex,
  } as CSSProperties;
  const tags = scan.fit.outfit.slice(0, 3);
  const ys = scan.photo ? [0.24, 0.5, 0.76] : GARMENT_Y;
  const ios = WATCH_MATCH.stores.ios;
  const faceName = loop ? loop.name : face === 'matrix' ? 'Dot Matrix' : 'Dress';

  return (
    <section className="world world-wm" id="watch-match" aria-labelledby="wm-title" style={look} data-scanning={camera ? '' : undefined}>
      {/* The world's top edge: the outfit on the watch, as a ribbon, with the laser running along it. */}
      <div className="wm-edge" aria-hidden="true">
        {worn.outfit.map((c, i) => <i key={`${worn.id}-${i}`} style={{ background: c.hex, flexGrow: Math.max(1, Math.round(c.weight * 100)) }} />)}
      </div>

      <div className="wm-grid">
        <div className="wm-copy">
          <p className="kicker wm-kicker">
            <AppleLogo className="kicker-logo" />
            App #3 &middot; {WATCH_MATCH.needs}
          </p>
          <p className="wm-brand">
            <img src={WATCH_MATCH.icon} alt="" width="48" height="48" />
            Watch Match
          </p>
          <h2 className="wm-title" id="wm-title" ref={titleRef}>Wear the <em>match.</em></h2>
          <p className="wm-lede">
            Scan your outfit. Get the Apple Watch colors that match it, by name, on a live face.
            <span className="only-wide">
              {' '}The scanner here is the app&rsquo;s own color engine, reading the same four fits its site does, or yours.
            </span>
          </p>
          <ul className="wm-stats">
            <li><b>{COUNTS.faces}</b> live faces</li>
            <li><b>{COUNTS.faceColors}</b> watch colors</li>
            <li><b>$4.99</b> once</li>
          </ul>
          <div className="wm-get">
            <StoreButtons stores={WATCH_MATCH.stores} app="Watch Match" className="wm-stores" />
            <p className="wm-needs"><AppleLogo className="wm-needs-logo" />{WATCH_MATCH.needs} only</p>
          </div>
          <p className="wm-note">
            {ios.state === 'review' && 'In App Store review now. '}
            Free: unlimited matches, the Dress and Dot Matrix faces, and every showpiece.
            <span className="only-wide"> Pro unlocks all {COUNTS.faces} faces and the Studio, once, with no subscription.</span>{' '}
            <a href={WATCH_MATCH.site} target="_blank" rel="noopener noreferrer">See every face</a>.
          </p>
        </div>

        <div className="wm-stage" ref={stageRef}>
          <div className="wm-bar">
            <span className="wm-live"><i />{camera ? 'Your camera, never uploaded' : scan.photo ? 'Your fit, read on this page' : 'Live color engine'}</span>
            <span className="wm-fit-name" key={scan.n}>{scan.fit.title}</span>
          </div>

          <div className="wm-scan" ref={scanRef}>
            <div className="wm-card" ref={cardRef} data-camera={camera ?? undefined}>
              {scan.photo
                ? <img className="wm-photo" src={scan.photo} alt="Your outfit, as the scanner read it" />
                : <FlatLay fit={scan.fit} key={scan.fit.id} className="wm-lay-in" />}
              <video ref={videoRef} className="wm-cam" muted playsInline aria-hidden="true" />
              {camera && <span className="wm-frame" aria-hidden="true"><i /><i /><i /><i /></span>}
              {/* The read: a line of light down the fit, and its colours coming off as tags. */}
              {!camera && (
                <div className="wm-read" key={scan.n} aria-hidden="true" style={{ '--scan': `${SCAN_MS}ms` } as CSSProperties}>
                  <i className="wm-laser" />
                  {tags.map((c, i) => (
                    <span key={i} className="wm-tag" style={{ '--c': c.hex, '--y': pct(ys[i]), '--d': `${Math.round(ys[i] * SCAN_MS)}ms` } as CSSProperties}>
                      <i />{c.name}<b>{pct(c.weight)}</b>
                    </span>
                  ))}
                </div>
              )}
              {camera && (
                <div className="wm-cam-keys">
                  <button type="button" className="wm-btn wm-ghost" onClick={closeCamera}>Cancel</button>
                  <button type="button" className="wm-shutter" onClick={capture} aria-label="Read my outfit"><i /></button>
                  <button type="button" className="wm-btn wm-ghost" onClick={() => void openCamera(camera === 'user' ? 'environment' : 'user')}>Flip</button>
                </div>
              )}
              {note && <p className="wm-toast" role="status">{note}</p>}
            </div>

            <div className="wm-wear" ref={wearRef}>
              <div ref={watchRef} className="wm-hold">
                <i className="wm-halo" aria-hidden="true" />
                <Watch
                  face={face}
                  fit={worn}
                  still={still}
                  className="wm-main"
                  label={loop
                    ? `An Apple Watch wearing the ${loop.name} face`
                    : `An Apple Watch wearing the ${faceName} face in ${main?.name} and ${second?.name}`}
                />
              </div>
              <div className="wm-faces" role="radiogroup" aria-label="Face">
                {(['dress', 'matrix'] as const).map((id) => (
                  <button key={id} type="button" role="radio" className="wm-pill" aria-checked={face === id} onClick={() => wear(id)}>
                    {id === 'dress' ? 'Dress' : 'Dot Matrix'}
                  </button>
                ))}
                {loop && <span className="wm-pill wm-trying" aria-live="polite">{loop.name}</span>}
              </div>
            </div>

            <svg className="wm-arcs" aria-hidden="true" key={scan.n}>
              {arcs.map((d, i) => (
                <path key={i} d={d} pathLength={1} style={{ '--c': tags[i]?.hex, '--i': i, '--at': `${MATCH_MS - 320}ms` } as CSSProperties} />
              ))}
            </svg>
          </div>

          {/* What it matched: the two face colours by name, where they go, and how close. */}
          <div className="wm-result" aria-live="polite" key={`${worn.id}-${worn.faces[0]?.name}`}>
            {worn.faces.slice(0, 2).map((f, i) => (
              <p key={i} className="wm-match" style={{ '--c': f.hex, '--i': i } as CSSProperties}>
                <i aria-hidden="true" />
                <span className="wm-match-name">{f.name}</span>
                <span className="wm-match-meta">{roleOf(i)} &middot; {f.fit} &middot; <b>{f.match}%</b></span>
              </p>
            ))}
            <p className="wm-verdict">
              <b className="wm-score" style={{ '--s': worn.score } as CSSProperties}><span>{worn.score}</span></b>
              <span><strong>{worn.mode}</strong><span className="only-wide"> {worn.note}</span></span>
            </p>
          </div>

          <div className="wm-keys">
            <div className="wm-fits" role="radiogroup" aria-label="Outfit">
              {FITS.map((f, i) => (
                <button key={f.id} type="button" role="radio" className="wm-pill" aria-checked={!scan.photo && i === sample} onClick={() => pick(i)}>
                  <i style={{ background: f.outfit[0].hex }} aria-hidden="true" />{FIT_SHORT[f.id] ?? f.title}
                </button>
              ))}
            </div>
            <div className="wm-yours">
              <button type="button" className="wm-btn wm-primary" onClick={() => void openCamera()} aria-pressed={!!camera}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M2 12h20" /></svg>
                Scan my fit
              </button>
              <button type="button" className="wm-btn" onClick={() => fileRef.current?.click()}>Photo</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void fromPhoto(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
          </div>
        </div>
      </div>

      {/* The app's faces, running. Each one can go on the watch above. */}
      <div className="wm-collection">
        <div className="wm-collection-head">
          <h3><span>{COUNTS.faces} faces,</span> <em>all live.</em></h3>
          <p>
            Tap one to wear it.<span className="only-wide"> The showpieces are free; the {LIVING_COUNT} living faces, which move with the seconds, come with Pro.</span>
          </p>
        </div>
        <ul className="wm-rail" aria-label="Watch Match faces">
          {FACE_LOOPS.map((f, i) => (
            <li key={f.id} style={{ '--i': i } as CSSProperties}>
              <button type="button" className="wm-tile" aria-pressed={face === f.id} onClick={() => wear(face === f.id ? drawn : f.id)}>
                <Watch face={f.id} fit={worn} still={still} label={`${f.name}, ${f.free ? 'free' : 'with Pro'}`} className="wm-mini" />
                <span className="wm-tile-name">{f.name}</span>
                <span className="wm-tile-tag" data-free={f.free || undefined}>{f.free ? 'Free' : 'Pro'}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
