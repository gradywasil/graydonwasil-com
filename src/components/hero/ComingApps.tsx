import { useCallback, useEffect, useRef, useState } from 'react';
import { PLACES } from '../../data/wristfob';
import { PIC, type Night } from '../../vendor/sleepmaster/dozer';
import { FOLDERS, ROLL } from '../sortswiper/folders';
import { Folder } from '../sortswiper/Folder';
import { Dozer, type Doing } from '../sleepmaster/Dozer';
import { NIGHTS, useGame } from '../sleepmaster/game';
import { NightChart } from '../sleepmaster/NightChart';
import { Road, type World } from '../psycho-split/road';
import { CodePage, FobGlyph, FobWatch } from '../wristfob/FobWatch';
import type { LiveProps } from './LiveApps';

/* The apps that are not out yet, running in the hero's phone: Wristfob showing one code after another
 * (its watch, beside the handset, shows the same one), SortSwiper filing photos, Sleepmaster's own game
 * sleeping and fighting, and Psycho Split's stairs, where a tap blinks. What they do goes outward
 * (`onShow`) so the sky and the things around the handset can follow. */

/** What an open app is doing, for the sky and whatever hangs around the handset. */
export type Show =
  | { app: 'wristfob'; at: number; shown: number | null }
  | { app: 'sleepmaster'; out: boolean }
  | { app: 'psycho-split'; world: World };

/** They start once the launch screen has cleared. */
const LAUNCH_MS = 1000;

/* --------------------------------------------------------------- Wristfob */

const CODE_UP_MS = 2300;
const CODE_GAP_MS = 850;

export function WristfobLive({ still, onShow, onBeat }: LiveProps) {
  const [step, setStep] = useState(-1);
  const [shown, setShown] = useState<number | null>(null);
  const at = Math.max(0, Math.floor(step / 4)) % PLACES.length;
  const place = PLACES[at];

  // A key goes down, its code comes up, it hides itself, and the next one goes.
  useEffect(() => {
    if (still) return;
    if (shown !== null) {
      const t = window.setTimeout(() => setShown(null), CODE_UP_MS);
      return () => clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setStep((n) => n + 1);
      setShown((step + 1) % 4);
      onBeat();
    }, step < 0 ? LAUNCH_MS + 300 : CODE_GAP_MS);
    return () => clearTimeout(t);
  }, [still, shown, step, onBeat]);
  useEffect(() => { onShow?.({ app: 'wristfob', at, shown }); }, [at, shown, onShow]);

  const press = (i: number) => { setStep(at * 4 + i); setShown(i); onBeat(); };
  const open = shown === null ? null : place.keys[shown];
  return (
    <div className="hs-app-shot hs-wf">
      <p className="hs-wf-place"><FobGlyph name={place.icon} />{place.name}</p>
      <div className="hs-wf-tiles">
        <div className="wf-keys" key={place.name}>
          {place.keys.map((k, i) => (
            <button key={k.label} type="button" className="wf-key" data-lit={k.lit || undefined} aria-label={k.label} inert={!!open} onClick={() => press(i)}>
              <span className="wf-cap"><FobGlyph name={k.icon} /><small>{k.label}</small></span>
            </button>
          ))}
        </div>
        {open && shown !== null && <CodePage key={`${at}-${shown}`} label={open.label} icon={open.icon} code={open.code} lit={open.lit} at={shown} ms={CODE_UP_MS} onHide={() => setShown(null)} />}
      </div>
    </div>
  );
}

/** Beside the handset: the watch, showing the same code. */
export function WristfobWatch({ at, shown }: { at: number; shown: number | null }) {
  return <FobWatch place={PLACES[at]} shown={shown} />;
}

/* ------------------------------------------------------------- SortSwiper */

const FILE_MS = 1500;

export function SortSwiperLive({ still, onBeat }: LiveProps) {
  const [n, setN] = useState(0);
  const card = useRef<HTMLButtonElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const [over, setOver] = useState<string | null>(null);
  const shot = ROLL[ROLL.length - 1 - (n % ROLL.length)];
  const next = ROLL[ROLL.length - 1 - ((n + 1) % ROLL.length)];
  const filed = Array.from({ length: n % ROLL.length }, (_, i) => ROLL[ROLL.length - 1 - i]);

  // The photo shrinks under a thumb and drops into its folder.
  const file = useCallback(async () => {
    const el = card.current;
    const to = dock.current?.querySelector<HTMLElement>(`[data-folder="${shot.fit}"]`);
    if (busy.current) return;
    if (!el || !to || still) { setN((x) => x + 1); return; }
    busy.current = true;
    const x = to.offsetLeft + to.offsetWidth / 2 + dock.current!.offsetLeft - (el.offsetLeft + el.offsetWidth / 2);
    const y = to.offsetTop + dock.current!.offsetTop + to.offsetHeight * 0.4 - (el.offsetTop + el.offsetHeight / 2);
    setOver(shot.fit);
    await el.animate([
      { translate: '0 0', scale: 1, rotate: '0deg' },
      { translate: `${x * 0.5}px ${y * 0.4}px`, scale: 0.5, rotate: '-5deg', offset: 0.5, easing: 'ease-in' },
      { translate: `${x}px ${y}px`, scale: 0.12, rotate: '0deg' },
    ], { duration: 560, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' }).finished.catch(() => {});
    to.animate([{ scale: '1.14 0.8' }, { scale: '0.95 1.08' }, { scale: 1 }], { duration: 360, easing: 'ease-out' });
    busy.current = false;
    setOver(null);
    setN((v) => v + 1);
    onBeat();
  }, [shot, still, onBeat]);
  useEffect(() => {
    if (still) return;
    const t = window.setTimeout(() => void file(), n === 0 ? LAUNCH_MS + 500 : FILE_MS - 560);
    return () => clearTimeout(t);
  }, [still, n, file]);

  return (
    <div className="hs-app-shot hs-ss">
      <p className="hs-ss-count"><b>{ROLL.length - (n % ROLL.length)}</b> to go</p>
      <span className="hs-ss-card" data-under=""><img src={next.src} alt="" /></span>
      <button type="button" className="hs-ss-card" key={n} ref={card} onClick={() => void file()} aria-label={`File ${shot.label} in ${shot.fit}`}><img src={shot.src} alt="" /></button>
      <div className="hs-ss-dock" ref={dock} aria-hidden="true">
        {FOLDERS.map((f) => <Folder key={f.name} spec={f} holding={filed.filter((s) => s.fit === f.name)} open={over === f.name} />)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Sleepmaster */

const ASLEEP_MS = 3400;
const OUT_MS = 9000;

export function SleepmasterLive({ still, onShow, onBeat }: LiveProps) {
  const game = useGame(true);
  const [at, setAt] = useState(0);
  const [awake, setAwake] = useState(still);
  const [day, setDay] = useState(0);
  const [night, setNight] = useState<Night | null>(null);

  useEffect(() => {
    if (!game) return;
    let id = 0;
    const t = window.setTimeout(() => {
      setNight(game.score(NIGHTS[at].cells));
      id = game.plan(0, 11);
      setDay(id);
    }, 60);
    return () => { clearTimeout(t); if (id) game.drop(id); };
  }, [game, at]);
  useEffect(() => {
    if (!game || still) return;
    const t = window.setTimeout(() => {
      if (awake) setAt((n) => (n + 1) % NIGHTS.length);
      setAwake(!awake);
    }, awake ? OUT_MS : ASLEEP_MS);
    return () => clearTimeout(t);
  }, [game, still, awake]);
  const onDoing = useCallback((d: Doing) => {
    const out = d === 'fight' || d === 'dusk';
    onShow?.({ app: 'sleepmaster', out });
    if (d === 'fight') onBeat();
  }, [onShow, onBeat]);

  return (
    <div className="hs-app-shot hs-sm">
      <Dozer game={game} day={day} awake={awake} still={still} onDoing={onDoing} className="hs-sm-scene" />
      <div className="hs-sm-night">
        <p><b>{night?.total ?? '--'}</b><span>{night ? night.band : 'Last night'}<small>{NIGHTS[at].name}</small></span></p>
        <NightChart cells={NIGHTS[at].cells} take={at + 1} still={still} />
      </div>
      <button type="button" className="hs-sm-wake" onClick={() => setAwake((a) => !a)} aria-label={awake ? 'Tuck him in' : 'Wake him up'} />
    </div>
  );
}

/** Around the handset: who he is up against, drawn by the game. */
export function Foe({ kind }: { kind: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const game = useGame(true);
  useEffect(() => {
    const el = ref.current;
    if (!game || !el) return;
    const img = game.picture(PIC.creature, kind, 0);
    el.width = img.width;
    el.height = img.height;
    el.getContext('2d')?.putImageData(img, 0, 0);
  }, [game, kind]);
  return <canvas ref={ref} />;
}

/* ----------------------------------------------------------- Psycho Split */

export function PsychoSplitLive({ still, onShow, onBeat }: LiveProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const road = useRef<Road | null>(null);
  useEffect(() => {
    if (!canvas.current) return;
    const r = new Road(canvas.current, { still, onWorld: (world) => { onShow?.({ app: 'psycho-split', world }); onBeat(); } });
    road.current = r;
    onShow?.({ app: 'psycho-split', world: 0 });
    r.start();
    const seen = () => { if (document.hidden) r.stop(); else r.start(); };
    document.addEventListener('visibilitychange', seen);
    return () => { document.removeEventListener('visibilitychange', seen); r.dispose(); road.current = null; };
  }, [still, onShow, onBeat]);
  return (
    <div className="hs-app-shot hs-ps">
      <canvas ref={canvas} role="img" aria-label="Psycho Split: a runner on endless stairs, in two worlds" />
      <button type="button" className="hs-ps-blink" onClick={() => road.current?.blink()} aria-label="Blink to the other world" />
      <p className="hs-ps-hint" aria-hidden="true">Tap to blink</p>
    </div>
  );
}
