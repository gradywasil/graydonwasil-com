import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { PHRASES, STAGE_COLOR, STYLES, type CleanupStyle } from '../data/cufflink';
import { appNumber, CUFFLINK } from '../data/site';
import { useReveal } from '../lib/useReveal';
import { History } from './cufflink/History';
import { CuffWatch, Island, MicIcon } from './cufflink/parts';
import { textOf, useRelay } from './cufflink/useRelay';
import { AppleLogo, StoreButtons } from './StoreButtons';

/* Cufflink, played out: tap the Apple Watch and say it, and the words land on the iPhone as text.
 * The watch listens (red), the clip flies to the iPhone, which writes it down (blue), and the
 * text lands with Copy (mint): the same stages, in the same colours, as the app's Dynamic Island,
 * and the whole section takes them on. The phone runs the app's History screen, with the cleanup
 * styles to switch between, and Copy really copies. Passive visitors hear the four samples in
 * turn; "Say your own" runs it on the visitor's words, through the browser's own speech
 * recognition (the app transcribes on the iPhone instead, and the note says so). */

/** Passive visitors get the next sample this long after one lands. */
const GAP_MS = 3400;
const NO_VOICE = "Couldn't hear that here. Try again, or tap a sample.";

/* The browser's speech recognition, as much of it as this needs (Chrome and Safari prefix it). */
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionCtor = new () => Recognition;
const Speech: RecognitionCtor | undefined = typeof window === 'undefined'
  ? undefined
  : (window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }).SpeechRecognition
    ?? (window as unknown as { webkitSpeechRecognition?: RecognitionCtor }).webkitSpeechRecognition;

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => setInView(es[es.length - 1].isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView] as const;
}

/** The waveform along the section's top edge: one bar each, its own height and pace. */
const EDGE = Array.from({ length: 72 }, (_, i) => ({ h: 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43)), d: (i * 37) % 23 }));

export function CufflinkLaunch({ still }: { still: boolean }) {
  const titleRef = useReveal<HTMLHeadingElement>();
  const [stageRef, visible] = useInView<HTMLDivElement>();
  const pairRef = useRef<HTMLDivElement>(null);
  const watchRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const rec = useRef<Recognition | null>(null);
  const said = useRef('');

  const relay = useRelay(still);
  const { stage, take } = relay;
  const [style, setStyle] = useState<CleanupStyle>('tidy');
  const [auto, setAuto] = useState(!still);
  const [listening, setListening] = useState(false);
  /** What was last copied: Copy says so while the transcript is still that. */
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [flight, setFlight] = useState('');

  const at = take.phrase ? PHRASES.indexOf(take.phrase) : -1;
  const { say } = relay;
  const next = useCallback(() => say(PHRASES[(at + 1) % PHRASES.length]), [say, at]);

  // Passive visitors hear the samples in turn, while the section is on screen.
  useEffect(() => {
    if (!auto || still || !visible || listening || (stage !== 'ready' && stage !== 'idle')) return;
    const t = window.setTimeout(next, take.n === 0 ? 900 : GAP_MS);
    return () => clearTimeout(t);
  }, [auto, still, visible, listening, stage, take.n, next]);

  const pick = (i: number) => { setAuto(false); stopListening(); relay.say(PHRASES[i]); };

  /** The watch's button: tap to talk, tap again to send, as on the real watch. */
  const tapWatch = () => {
    setAuto(false);
    if (listening) { rec.current?.stop(); return; }
    if (stage === 'rec') relay.stop();
    else next();
  };

  /* The visitor's own words, only when they ask, through the browser's recognition. */
  /** Drops what was being heard, for a sample picked over it. */
  const stopListening = () => {
    const r = rec.current;
    if (!r) return;
    r.onend = null;
    r.abort();
    rec.current = null;
    setListening(false);
  };
  const listen = () => {
    setAuto(false);
    if (listening) { rec.current?.stop(); return; }
    if (!Speech) { setNote(NO_VOICE); return; }
    const r = new Speech();
    r.lang = navigator.language || 'en-US';
    r.interimResults = true;
    r.continuous = false;
    said.current = '';
    r.onresult = (e) => {
      said.current = Array.from(e.results, (x) => x[0]?.transcript ?? '').join(' ');
      relay.hear(said.current);
    };
    r.onerror = (e) => { if (e.error !== 'aborted' && e.error !== 'no-speech') setNote(NO_VOICE); };
    r.onend = () => {
      rec.current = null;
      setListening(false);
      relay.end(said.current);
      if (said.current.trim()) setStyle((s) => (s === 'off' ? 'off' : 'tidy'));
    };
    try {
      r.start();
      rec.current = r;
      setListening(true);
      relay.begin();
    } catch {
      setNote(NO_VOICE);
    }
  };
  useEffect(() => () => { if (rec.current) { rec.current.onend = null; rec.current.abort(); } }, []);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 4800);
    return () => clearTimeout(t);
  }, [note]);

  const text = textOf(relay, style);
  const copied = copiedText === text;
  const copy = () => {
    void navigator.clipboard?.writeText(text).then(() => setCopiedText(text), () => {});
  };
  useEffect(() => {
    if (copiedText === null) return;
    const t = window.setTimeout(() => setCopiedText(null), 1800);
    return () => clearTimeout(t);
  }, [copiedText]);

  /* The clip's flight from the watch's button to the island, measured so it lands at any width. */
  useLayoutEffect(() => {
    const box = pairRef.current;
    const orb = watchRef.current?.querySelector('.cl-orb');
    const island = phoneRef.current?.querySelector('.cl-island');
    if (!box || !orb || !island) return;
    const measure = () => {
      const b = box.getBoundingClientRect();
      const o = orb.getBoundingClientRect();
      const s = island.getBoundingClientRect();
      const x0 = o.left + o.width / 2 - b.left;
      const y0 = o.top + o.height / 2 - b.top;
      const x1 = s.left + s.width / 2 - b.left;
      const y1 = s.top + s.height / 2 - b.top;
      const lift = Math.max(60, Math.abs(x1 - x0) * 0.45);
      setFlight(`M${x0.toFixed(1)} ${y0.toFixed(1)} Q${((x0 + x1) / 2).toFixed(1)} ${(Math.min(y0, y1) - lift).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const look = { '--cl-c': STAGE_COLOR[stage] } as CSSProperties;
  const ownStyles: CleanupStyle[] = ['off', 'tidy'];
  const live = listening ? 'Listening to you' : stage === 'rec' ? 'Recording on the watch' : stage === 'write' ? 'Writing it down on the iPhone' : 'Ready to paste';

  return (
    <section className="world world-cl" id="cufflink" aria-labelledby="cl-title" style={look} data-stage={stage}>
      {/* The world's top edge: a waveform in the island's colour, which talks while the watch listens. */}
      <div className="cl-edge" aria-hidden="true">
        {EDGE.map((b, i) => <i key={i} style={{ '--h': b.h.toFixed(2), '--d': `${-b.d * 47}ms` } as CSSProperties} />)}
      </div>

      <div className="cl-grid">
        <div className="cl-words">
          <p className="kicker cl-kicker">
            <AppleLogo className="kicker-logo" />
            App #{appNumber('cufflink')} &middot; {CUFFLINK.needs}
          </p>
          <p className="cl-brand">
            <img src={CUFFLINK.icon} alt="" width="48" height="48" />
            Cufflink
          </p>
          <h2 className="cl-title" id="cl-title" ref={titleRef}>Talk on your watch. <em>Paste</em> on your iPhone.</h2>
          <p className="cl-lede">
            Tap your Apple Watch and say it. Your iPhone writes it down on the device and hands it back with a Copy button.
            <span className="only-wide"> Only the text is kept: the audio is deleted as soon as it is words.</span>
          </p>
          <ul className="cl-badges">
            <li><b>On-device</b> transcription</li>
            <li><b>Text</b> only</li>
            <li><b>Free</b> with no account</li>
          </ul>
          <div className="cl-get">
            <StoreButtons stores={CUFFLINK.stores} app="Cufflink" className="cl-stores" />
            <p className="cl-needs"><AppleLogo className="cl-needs-logo" />{CUFFLINK.needs} only</p>
          </div>
          <p className="cl-note">
            Record from the app, a complication on any face, or Control Center.
            <span className="only-wide"> Cleanup styles need an iPhone with Apple Intelligence.</span>{' '}
            <a href={CUFFLINK.site} target="_blank" rel="noopener noreferrer">See how it works</a>.
          </p>
        </div>

        <div className="cl-stage" ref={stageRef}>
          <div className="cl-bar">
            <span className="cl-live"><i />{live}</span>
            <span className="cl-take" key={take.n}>{take.phrase ? take.phrase.short : 'Your words'}</span>
          </div>

          <div className="cl-pair" ref={pairRef}>
            <div className="cl-hold" ref={watchRef}>
              <i className="cl-halo" aria-hidden="true" />
              <CuffWatch
                stage={stage}
                words={relay.heard}
                secs={relay.secs}
                className="cl-main"
                onTap={tapWatch}
                label={stage === 'rec' ? 'Tap to stop and send it to the iPhone' : 'Tap to talk: record the next sample'}
              />
              <p className="cl-hint" aria-hidden="true">{stage === 'rec' ? 'Tap to send' : 'Tap to talk'}</p>
            </div>

            <div className="cl-phone" ref={phoneRef}>
              <div className="cl-p-status" aria-hidden="true"><span>9:41</span><i /></div>
              <Island stage={stage} secs={relay.secs} progress={relay.progress} text={text} open={relay.open} onCopy={copy} />
              <History relay={relay} style={style} onStyle={(s) => { setAuto(false); setStyle(s); }} onCopy={copy} copied={copied} ownStyles={ownStyles} />
              {copied && <p className="cl-toast" role="status">Copied to your clipboard</p>}
            </div>

            {/* The clip on its way from the watch to the iPhone. */}
            {stage === 'write' && flight && !still && (
              <span className="cl-flight" key={take.n} style={{ offsetPath: `path('${flight}')` } as CSSProperties} aria-hidden="true">
                <i /><i /><i /><i /><i />
              </span>
            )}
          </div>

          <div className="cl-keys">
            <div className="cl-styles" role="radiogroup" aria-label="Cleanup style">
              {STYLES.map((s) => {
                const can = !!take.phrase || ownStyles.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    className="cl-pill"
                    aria-checked={style === s.id}
                    disabled={!can}
                    title={can ? undefined : 'Runs on your iPhone with Apple Intelligence'}
                    onClick={() => { setAuto(false); setStyle(s.id); }}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
            <div className="cl-says">
              <div className="cl-phrases" role="radiogroup" aria-label="Sample">
                {PHRASES.map((p, i) => (
                  <button key={p.id} type="button" role="radio" className="cl-pill" aria-checked={i === at} onClick={() => pick(i)}>
                    {p.short}
                  </button>
                ))}
              </div>
              {Speech && (
                <button type="button" className="cl-btn cl-primary" onClick={listen} aria-pressed={listening}>
                  <MicIcon />{listening ? 'Done' : 'Say your own'}
                </button>
              )}
            </div>
            {Speech && <p className="cl-fine">The demo uses your browser&rsquo;s speech recognition. Cufflink transcribes on your iPhone.</p>}
            {note && <p className="cl-note-toast" role="status">{note}</p>}
          </div>
          <p className="sr-only" aria-live="polite">{stage === 'ready' ? `Transcript: ${text}` : ''}</p>
        </div>
      </div>
    </section>
  );
}
