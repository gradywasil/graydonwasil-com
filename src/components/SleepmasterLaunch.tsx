import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { SLEEPMASTER } from '../data/site';
import { useInView } from '../lib/useInView';
import { useReveal } from '../lib/useReveal';
import { PIC, type Game, type Night, type Now, type Totals } from '../vendor/sleepmaster/dozer';
import { Dozer, type Doing } from './sleepmaster/Dozer';
import { useGame, NIGHTS } from './sleepmaster/game';
import { NightChart } from './sleepmaster/NightChart';
import { SoonCopy } from './SoonCopy';

/* Sleepmaster, running: the app's own game, compiled for the browser. Dozer sleeps across the top of
 * the section while a night is drawn on the chart below; the app scores it, he gets up, and he goes
 * out and fights as well as that night lets him. Draw a worse one and he misses more. Until the
 * visitor touches it, it tries one night after another. */

/** He sleeps this long while the night is drawn, and has this long out in the day before the next one. */
const ASLEEP_MS = 2600;
const OUT_MS = 9800;
const BANDS: Record<Night['band'], string> = { Restored: '#6ee7a0', Rested: '#4fd1c5', Groggy: '#ffc857', Drained: '#ff7a94' };

/** The top edge: a night's sleep, as the app charts it. */
const EDGE = [...NIGHTS[0].cells.slice(2, 37), ...NIGHTS[2].cells.slice(4, 36)];

function Hop({ words, from = 0 }: { words: string; from?: number }) {
  return [...words].map((c, i) => <i key={i} style={{ '--i': from + i } as CSSProperties}>{c}</i>);
}

/** The score, counted up on the app's own dial. */
function Dial({ game, night }: { game: Game; night: Night }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLElement>(null);
  const at = useRef(0);
  useEffect(() => {
    let raf = 0;
    let drawn = -1;
    const step = () => {
      const gap = night.total - at.current;
      at.current = Math.abs(gap) < 0.6 ? night.total : at.current + gap * 0.12;
      const n = Math.round(at.current);
      const el = canvas.current;
      if (n !== drawn && el) {
        drawn = n;
        const img = game.picture(PIC.dial, n, 0);
        el.width = img.width;
        el.height = img.height;
        el.getContext('2d')?.putImageData(img, 0, 0);
        if (text.current) text.current.textContent = String(n);
      }
      if (at.current !== night.total) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [game, night]);
  return (
    <div className="sm-dial" style={{ '--band': BANDS[night.band] } as CSSProperties}>
      <canvas ref={canvas} aria-hidden="true" />
      <p><b ref={text}>0</b><span>{night.band}</span></p>
    </div>
  );
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function SleepmasterLaunch({ still }: { still: boolean }) {
  const titleRef = useReveal<HTMLHeadingElement>();
  const [sectionRef, near] = useInView<HTMLElement>('900px 0px');
  // (Both are the whole section: he gets up while the scene is on screen, or only the chart under it.)
  const [playRef, visible] = useInView<HTMLElement>('-15% 0px');
  const game = useGame(near);
  const [auto, setAuto] = useState(!still);
  const [at, setAt] = useState(0);
  const [cells, setCells] = useState(NIGHTS[0].cells);
  const [own, setOwn] = useState(false);
  const [take, setTake] = useState(0);
  const [night, setNight] = useState<Night | null>(null);
  const [day, setDay] = useState<{ id: number; totals: Totals } | null>(null);
  const [awake, setAwake] = useState(still);
  const [doing, setDoing] = useState<Doing>('sleep');
  const [now, setNow] = useState<{ now: Now; line: string } | null>(null);

  // The app scores the night, and works out the day it buys him.
  useEffect(() => {
    if (!game) return;
    const t = window.setTimeout(() => {
      const scored = game.score(cells);
      setNight(scored);
      const id = game.plan(0, 7);
      setDay((old) => { if (old) game.drop(old.id); return { id, totals: game.totals(id) }; });
    }, 160);
    return () => clearTimeout(t);
  }, [game, cells]);

  const tryNight = useCallback((i: number) => {
    setAt(i);
    setOwn(false);
    setCells(NIGHTS[i].cells);
    setTake((n) => n + 1);
    setAwake(false);
  }, []);

  // Tucked in, he sleeps until the night is drawn, then gets up.
  const [drawing, setDrawing] = useState(false);
  const playing = !!game && visible && !still;
  useEffect(() => {
    if (!playing || awake || drawing) return;
    const t = window.setTimeout(() => setAwake(true), ASLEEP_MS);
    return () => clearTimeout(t);
  }, [playing, awake, drawing, take]);
  // Until someone touches it, one night follows another.
  useEffect(() => {
    if (!playing || !auto || !awake) return;
    const t = window.setTimeout(() => tryNight((at + 1) % NIGHTS.length), OUT_MS);
    return () => clearTimeout(t);
  }, [playing, auto, awake, at, tryNight]);
  const started = useRef(false);
  useEffect(() => {
    if (!playing || started.current) return;
    started.current = true;
    const t = window.setTimeout(() => setTake((n) => n + 1), 0);
    return () => clearTimeout(t);
  }, [playing]);

  const onDraw = (next: number[], done: boolean) => {
    setAuto(false);
    setOwn(true);
    setCells(next);
    setDrawing(!done);
    if (!still) setAwake(false);
  };
  const onNow = useCallback((n: Now, line: string) => setNow({ now: n, line }), []);
  const out = doing === 'fight' || doing === 'dusk';

  return (
    <section className="world world-sm" id="sleepmaster" aria-labelledby="sm-title" data-soon="" data-doing={doing} ref={(el) => { sectionRef.current = el; playRef.current = el; }}>
      <div className="sm-edge" aria-hidden="true">
        {EDGE.map((c, i) => <i key={i} data-lane={Math.max(1, c)} style={{ '--i': i } as CSSProperties} />)}
      </div>

      <Dozer game={game} day={day?.id ?? 0} awake={awake} still={still} onDoing={setDoing} onNow={onNow} className="sm-sky">
        <h2 className="sm-title" id="sm-title" ref={titleRef} aria-label="Good night. Good fight.">
          <span data-lit={!out || undefined} aria-hidden="true"><Hop words="Good night." /></span>{' '}
          <span data-lit={out || undefined} aria-hidden="true"><Hop words="Good fight." from={11} /></span>
        </h2>
        <div className="sm-hud" aria-hidden="true" data-on={(out && now) ? '' : undefined}>
          {now && (
            <>
              <p className="sm-plate">Stage {now.now.stage} &middot; {now.now.zone}<i className="sm-hp"><i style={{ width: pct(now.now.hp / now.now.maxHP) }} /></i></p>
              <p className="sm-plate sm-log" key={now.line}>{now.line}</p>
            </>
          )}
        </div>
      </Dozer>

      <div className="sm-grid">
        <SoonCopy
          id="sleepmaster"
          needs={`${SLEEPMASTER.needs}`}
          title={null}
          lede={<>Your sleep powers a tiny hero named Dozer. The better you rest, the better he fights.</>}
          facts={[<><b>Reads</b> Apple Health</>, <><b>5</b> worlds</>, <><b>260</b> monsters</>]}
          note={<span className="only-wide">A rough night never cuts his day short. He just misses more.</span>}
          siteWords="Meet all of them"
        />

        <div className="sm-panel">
          <h3 className="sm-plate">Draw your night</h3>
          <div className="sm-lanes">
            <ul aria-hidden="true"><li>Awake</li><li>REM</li><li>Core</li><li>Deep</li></ul>
            <NightChart cells={cells} take={take} still={still} onDraw={onDraw} />
          </div>
          <div className="sm-hours" aria-hidden="true"><span>10 pm</span><span>1 am</span><span>4 am</span><span>8 am</span></div>
          <div className="sm-nights" role="radiogroup" aria-label="Try a night">
            {NIGHTS.map((n, i) => (
              <button key={n.name} type="button" role="radio" className="sm-chip" aria-checked={!own && i === at} onClick={() => { setAuto(false); tryNight(i); if (still) setAwake(true); }}>{n.name}</button>
            ))}
          </div>
          <div className="sm-result" data-ready={night && game ? '' : undefined}>
            {night && game && <Dial game={game} night={night} />}
            <ul className="sm-perks">
              <li><b>{night ? pct(night.aim) : '0%'}</b> of his swings land</li>
              <li><b>{night ? pct(night.shield) : '0%'}</b> extra armor, from deep sleep</li>
              <li><b>{day ? day.totals.kills.toLocaleString('en') : '0'}</b> monsters beaten by bedtime</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
