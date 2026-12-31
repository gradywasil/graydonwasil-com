import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { PSYCHO_SPLIT } from '../data/site';
import { useInView } from '../lib/useInView';
import { useReveal } from '../lib/useReveal';
import { LID_MS, Road, type Trap, type Way, type World } from './psycho-split/road';
import { SoonCopy } from './SoonCopy';

/* Psycho Split, playable: a stretch of its own stairs in a phone, in both of its worlds. Left alone it
 * runs itself; press Run and it is yours, with the arrow keys, swipes, or the buttons. Blinking swaps
 * the two worlds, and the whole section goes with it: lids close over the page and it opens on the
 * other side. The lids never move more than twice a second. */

const WHY: Record<Trap, [string, string]> = {
  post: ['A striped post.', 'Left or right, and you are past it.'],
  bar: ['A striped bar.', 'Jump over it.'],
  door: ['A door that was full.', 'Blink, and it is empty.'],
};
const KEYS: Record<string, Way> = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ' ': 'up', ArrowDown: 'down', s: 'down' };
const SWIPE_PX = 22;

/** An eye, which is what you collect, and how you get to the other side. */
export function Eye({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg className={`ps-eye${className ? ` ${className}` : ''}`} viewBox="-50 -50 100 100" style={style} aria-hidden="true">
      <circle r="48" fill="#fff5de" stroke="#140e28" strokeWidth="4" />
      <circle r="42" fill="var(--ps-disc, #2f7bea)" stroke="#140e28" strokeWidth="2.5" />
      <g className="ps-eye-open">
        <path d="M-35 0C-16-37 16-37 35 0C16 33-16 33-35 0Z" fill="#fff5de" stroke="#140e28" strokeWidth="4.5" />
        <g className="ps-iris"><circle r="16" fill="#2aa5dd" stroke="#140e28" strokeWidth="2.5" /><circle r="8" fill="#140e28" /><circle cx="-5" cy="-6" r="3.6" fill="#fff5de" /></g>
      </g>
    </svg>
  );
}

const ARROW: Record<'left' | 'up' | 'right', number> = { left: -90, up: 0, right: 90 };

export function PsychoSplitLaunch({ still }: { still: boolean }) {
  const titleRef = useReveal<HTMLHeadingElement>();
  const [sectionRef, near] = useInView<HTMLElement>('700px 0px');
  const [phoneRef, visible] = useInView<HTMLDivElement>('40px');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const road = useRef<Road | null>(null);
  const scoreRef = useRef<HTMLElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const [world, setWorld] = useState<World>(0);
  const [lids, setLids] = useState(false);
  const [mode, setMode] = useState<'idle' | 'run' | 'over'>('idle');
  const [tell, setTell] = useState('');
  const [end, setEnd] = useState<{ why: Trap; points: number } | null>(null);
  const [best, setBest] = useState(0);
  const running = mode === 'run';

  // The film is two megabytes, so the road is only laid when someone comes near it.
  const [wanted, setWanted] = useState(false);
  if (near && !wanted) setWanted(true);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!wanted || !canvas) return;
    const r = new Road(canvas, {
      still,
      onBlink: () => setLids(true),
      onWorld: (w) => { setWorld(w); setLids(false); },
      onTell: setTell,
      onScore: (points, times) => { if (scoreRef.current) scoreRef.current.textContent = `${points.toLocaleString('en')}${times > 1 ? ` ×${times}` : ''}`; },
      onOver: (why, points) => { setEnd({ why, points }); setBest((b) => Math.max(b, points)); setMode('over'); },
    });
    road.current = r;
    return () => { r.dispose(); road.current = null; setWorld(0); setLids(false); };
  }, [wanted, still]);

  // It runs while it is on screen. Scroll away from a run and it is over; coming back finds it running itself.
  useEffect(() => {
    const r = road.current;
    if (!r) return;
    const go = () => { if (visible && !document.hidden) r.start(); else { r.stop(); r.leave(); setMode('idle'); setTell(''); } };
    go();
    document.addEventListener('visibilitychange', go);
    return () => document.removeEventListener('visibilitychange', go);
  }, [visible, wanted, still]);

  const run = useCallback(() => {
    setEnd(null);
    setMode('run');
    road.current?.run();
    phoneRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [phoneRef]);
  const leave = useCallback(() => { road.current?.leave(); setMode('idle'); setEnd(null); setTell(''); }, []);
  const press = (way: Way) => {
    if (way !== 'down' && mode === 'idle') { run(); return; }
    road.current?.press(way);
  };

  // The arrow keys belong to the run while there is one.
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { leave(); return; }
      const way = KEYS[e.key];
      // (Space on one of the buttons still presses it.)
      if (!way || e.metaKey || e.ctrlKey || e.altKey || (e.key === ' ' && (e.target as Element | null)?.closest('button'))) return;
      e.preventDefault();
      if (!e.repeat) road.current?.press(way);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, leave]);
  useEffect(() => { if (mode === 'over') againRef.current?.focus({ preventScroll: true }); }, [mode]);

  // A swipe counts as soon as it is long enough, not when the finger leaves.
  const from = useRef<[number, number] | null>(null);
  const swipe = {
    onPointerDown: (e: ReactPointerEvent) => { if (running) from.current = [e.clientX, e.clientY]; },
    onPointerMove: (e: ReactPointerEvent) => {
      if (!from.current) return;
      const dx = e.clientX - from.current[0];
      const dy = e.clientY - from.current[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
      road.current?.press(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
      from.current = null;
    },
    onPointerUp: () => { from.current = null; },
    onPointerCancel: () => { from.current = null; },
  };

  return (
    <section
      className="world world-ps"
      id="psycho-split"
      aria-labelledby="ps-title"
      data-soon=""
      data-side={world ? 'dark' : 'light'}
      data-lids={lids ? '' : undefined}
      style={{ '--lid': `${LID_MS}ms` } as CSSProperties}
      ref={sectionRef}
    >
      <i className="ps-lid" data-lid="top" aria-hidden="true" /><i className="ps-lid" data-lid="bottom" aria-hidden="true" />
      {/* The top edge: a row of the game's eyes, looking about, blinking in turn. */}
      <div className="ps-edge" aria-hidden="true">
        {Array.from({ length: 62 }, (_, i) => <Eye key={i} style={{ '--i': i, '--ps-disc': ['#2f7bea', '#ff685b', '#41edd0', '#ffc23d', '#ff7ab8'][i % 5] } as CSSProperties} />)}
      </div>

      <div className="ps-grid">
        <SoonCopy
          id="psycho-split"
          needs={PSYCHO_SPLIT.needs}
          title={(
            <h2 className="ps-title" id="ps-title" ref={titleRef} aria-label="Try to stay in one piece.">
              <span aria-hidden="true">Try to stay in one <em data-word="piece."><i>piece.</i></em></span>
            </h2>
          )}
          lede={<>Run the stairs. A door that is full on this side is empty on the other, so blink.</>}
          facts={[<><b>Two worlds,</b> one run</>, <><b>One thumb</b></>, <><b>Get hit</b> and you split</>]}
          note={<span className="only-wide">Split in two? Catch both gold halves and you are whole again.</span>}
          siteWords="Fall in further"
        />

        <div className="ps-stage">
          <i className="ps-rays" aria-hidden="true" />
          <div className="ps-phone" ref={phoneRef} data-mode={mode}>
            <div className="ps-screen" {...swipe}>
              <canvas ref={canvasRef} role="img" aria-label="Psycho Split: a runner on endless stairs, dodging posts and collecting eyes" />
              {mode !== 'idle' && <p className="ps-score" aria-hidden="true"><b ref={scoreRef}>0</b></p>}
              {tell && <p className="ps-tell" key={tell} aria-live="polite">{tell}</p>}
              {mode === 'idle' && <button type="button" className="ps-run" onClick={run}>Run</button>}
              {running && <button type="button" className="ps-leave" onClick={leave} aria-label="Stop running">&times;</button>}
              {mode === 'over' && end && (
                <div className="ps-over" role="status">
                  <p><b>{WHY[end.why][0]}</b> {WHY[end.why][1]}</p>
                  <strong>{end.points.toLocaleString('en')}</strong>
                  <small>{end.points >= best ? 'Your best yet' : `Best ${best.toLocaleString('en')}`}</small>
                  <button type="button" className="ps-run" ref={againRef} onClick={run}>Run again</button>
                </div>
              )}
            </div>
          </div>

          <div className="ps-pad" role="group" aria-label="Controls">
            <button type="button" className="ps-blink" onClick={() => press('down')}>
              <Eye />
              <span>Blink</span>
            </button>
            <div className="ps-arrows">
              {(['left', 'up', 'right'] as const).map((w) => (
                <button key={w} type="button" className="ps-key" data-way={w} onClick={() => press(w)} aria-label={w === 'up' ? 'Jump' : `Go ${w}`}>
                  <svg viewBox="0 0 24 24" style={{ rotate: `${ARROW[w]}deg` }} aria-hidden="true"><path d="M12 20V5M5.500 11.500 12 5l6.500 6.500" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              ))}
            </div>
            <p className="ps-how only-wide">Arrow keys work too. Down is blink.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
