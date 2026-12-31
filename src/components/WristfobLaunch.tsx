import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { WRISTFOB } from '../data/site';
import { PLACES } from '../data/wristfob';
import { useInView } from '../lib/useInView';
import { useReveal } from '../lib/useReveal';
import { FOB_ICONS, type FobIcon } from '../vendor/wristfob/icons';
import { SoonCopy } from './SoonCopy';
import { CODE_MS, FobGlyph, FobWatch } from './wristfob/FobWatch';

/* Wristfob, played as what it is for: you are standing at a locked door. Press its key on the
 * watch, the code comes up, type it on the keypad, and the door swings open on warm light while the
 * code hides itself again. Everything here is a key and goes down when it is pressed, the headline's
 * letters included. Until the visitor touches it, a ghost of a finger shows how it goes, one place
 * after another. */

const PAD = [...'123456789*0#'];
const WAIT_IN_MS = 3800;

type Door = 'shut' | 'no' | 'in';

/** The top edge: a row of keycaps, going down in a wave. */
const EDGE = Object.keys(FOB_ICONS) as FobIcon[];
const EDGE_KEYS = Array.from({ length: 61 }, (_, i) => EDGE[(i * 4 + 1) % EDGE.length]);

/** A headline made of keys. */
function Keys({ text, from = 0 }: { text: string; from?: number }) {
  let n = from;
  return text.split(' ').map((word, w) => (
    <span key={w}>
      {w > 0 && ' '}
      <span className="wf-word">{[...word].map((c, i) => <span key={i} className="wf-k" style={{ '--i': n++ } as CSSProperties}>{c}</span>)}</span>
    </span>
  ));
}

export function WristfobLaunch({ still }: { still: boolean }) {
  const titleRef = useReveal<HTMLHeadingElement>();
  const [sceneRef, visible] = useInView<HTMLDivElement>('-25% 0px');
  const ghostRef = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [door, setDoor] = useState<Door>('shut');
  /** The key on the pad the ghost is pressing. */
  const [down, setDown] = useState<string | null>(null);
  const [auto, setAuto] = useState(!still);
  const [took, setTook] = useState(0);
  const started = useRef(0);

  const place = PLACES[at];
  const target = place.keys.findIndex((k) => k.label === place.door);
  const code = place.keys[target].code;

  const begin = () => { started.current ||= performance.now(); };
  const goTo = (i: number) => {
    setAt(i);
    setShown(null);
    setTyped('');
    setDoor('shut');
    started.current = 0;
  };
  /** Whoever takes over from the ghost starts with a clean keypad. */
  const takeOver = () => {
    if (!auto) return;
    setAuto(false);
    setDown(null);
    if (door !== 'in') setTyped('');
  };
  const openKey = (i: number) => { takeOver(); begin(); setShown(i); };
  const type = (c: string) => {
    takeOver();
    begin();
    if (door !== 'shut') return;
    setTyped((t) => (auto ? c : t.length < code.length ? t + c : t));
  };

  // A code hides itself.
  useEffect(() => {
    if (shown === null) return;
    const t = window.setTimeout(() => setShown(null), CODE_MS);
    return () => clearTimeout(t);
  }, [shown, at]);

  // The last digit in, the keypad answers.
  useEffect(() => {
    if (door !== 'shut' || typed.length < code.length) return;
    const t = window.setTimeout(() => {
      if (typed === code) {
        setTook((performance.now() - started.current) / 1000);
        setDoor('in');
        setShown(null);
      } else setDoor('no');
    }, 220);
    return () => clearTimeout(t);
  }, [typed, code, door]);
  useEffect(() => {
    if (door !== 'no') return;
    const t = window.setTimeout(() => { setTyped(''); setDoor('shut'); }, 620);
    return () => clearTimeout(t);
  }, [door]);

  // Until someone touches it, it shows how it goes: the key, the code, the keypad, the door, the next place.
  useEffect(() => {
    if (!auto || !visible) return;
    let alive = true;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { timers.push(window.setTimeout(r, ms)); });
    const point = async (selector: string) => {
      const scene = sceneRef.current;
      const to = scene?.querySelector(selector);
      const ghost = ghostRef.current;
      if (!scene || !to || !ghost) return;
      const a = scene.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      ghost.style.translate = `${b.left - a.left + b.width / 2}px ${b.top - a.top + b.height / 2}px`;
      ghost.dataset.show = '';
      await wait(430);
    };
    const ghost = ghostRef.current;
    void (async () => {
      goTo(at);
      await wait(900);
      if (!alive) return;
      await point(`[data-key="${target}"]`);
      if (!alive) return;
      setShown(target);
      await wait(1100);
      for (const c of code) {
        if (!alive) return;
        await point(`[data-pad="${c}"]`);
        if (!alive) return;
        setDown(c);
        setTyped((t) => t + c);
        await wait(130);
        setDown(null);
      }
      if (ghost) delete ghost.dataset.show;
      await wait(WAIT_IN_MS);
      if (alive) goTo((at + 1) % PLACES.length);
    })();
    return () => { alive = false; timers.forEach(clearTimeout); if (ghost) delete ghost.dataset.show; };
  }, [auto, visible, at, target, code, sceneRef]);

  const line = door === 'in' ? (auto ? 'You’re in. The code already hid itself.' : <>You&rsquo;re in. That took <b>{took.toFixed(1)} seconds</b>.</>)
    : door === 'no' ? 'Nope. Look at the watch.'
      : shown === target ? 'Now type it on the keypad.'
        : shown !== null ? <>That&rsquo;s the {place.keys[shown].label.toLowerCase()}. You want <b>{place.door}</b>.</>
          : <>Press <b>{place.door}</b> on the watch.</>;
  /** The digit to press next, lit once the code is up. */
  const next = door === 'shut' && shown === target && code.startsWith(typed) ? code[typed.length] : undefined;

  return (
    <section className="world world-wf" id="wristfob" aria-labelledby="wf-title" data-soon="" data-door={door}>
      <div className="wf-edge" aria-hidden="true">
        {EDGE_KEYS.map((k, i) => <i key={i} data-lit={i % 7 === 3 || undefined} style={{ '--i': i } as CSSProperties}><FobGlyph name={k} /></i>)}
      </div>

      <div className="wf-grid">
        <SoonCopy
          id="wristfob"
          needs={`${WRISTFOB.needs} only`}
          title={(
            <h2 className="wf-title" id="wf-title" ref={titleRef} aria-label="Your codes, a tap away.">
              <span aria-hidden="true"><Keys text="Your codes," /> <em><Keys text="a tap away." from={10} /></em></span>
            </h2>
          )}
          lede={<>The door codes, the alarm, the guest Wi-Fi. Press a key on your wrist, see the code, and it hides itself again.</>}
          facts={[<><b>Encrypted</b> on your watch</>, <><b>No</b> account</>, <><b>Free</b> at launch</>]}
          note={<span className="only-wide">Codes can sit right on your watch face, if you turn that on.</span>}
          siteWords="Try the whole thing"
        />

        <div className="wf-stage">
          <div className="wf-scene" ref={sceneRef}>
            {/* (A first tap while the ghost has a code up keeps it up: it was meant for the key.) */}
            <FobWatch place={place} shown={shown} call={door === 'shut' && shown === null && !typed ? target : null} onKey={openKey} onHide={() => { takeOver(); if (!auto) setShown(null); }} className="wf-worn" />

            <div className="wf-way" aria-hidden="true">
              <i className="wf-lamp" />
              <p className="wf-plate">{place.door}</p>
              <div className="wf-frame">
                <div className="wf-inside" key={place.name}><FobGlyph name={place.sign.icon} /><b>{place.sign.words}</b></div>
                <div className="wf-leaf"><i /><i /><b /></div>
              </div>
              <i className="wf-spill" />
            </div>

            <div className="wf-pad" role="group" aria-label={`Keypad for the ${place.door.toLowerCase()}`}>
              <div className="wf-leds" aria-hidden="true">{[...code].map((_, i) => <i key={i} data-on={i < typed.length || undefined} />)}</div>
              <div className="wf-pad-keys">
                {PAD.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="wf-pk"
                    data-pad={c}
                    data-down={down === c || undefined}
                    data-next={next === c || undefined}
                    aria-label={c === '*' ? 'star' : c === '#' ? 'pound' : c}
                    onClick={() => type(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <i className="wf-ghost" ref={ghostRef} aria-hidden="true" />
          </div>

          <p className="wf-line" aria-live={auto ? 'off' : 'polite'} key={`${door}-${shown}-${at}`}>{line}</p>
          <div className="wf-places" role="radiogroup" aria-label="Place">
            {PLACES.map((p, i) => (
              <button key={p.name} type="button" role="radio" className="wf-place" aria-checked={i === at} onClick={() => { takeOver(); goTo(i); }}>
                <FobGlyph name={p.icon} />{p.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
