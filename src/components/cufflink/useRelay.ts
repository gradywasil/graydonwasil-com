import { useEffect, useMemo, useRef, useState } from 'react';
import { PHRASES, tidyUp, type CleanupStyle, type Phrase, type Stage } from '../../data/cufflink';

/* Cufflink's relay, as a timeline: the watch listens (red, the words coming in and the timer
 * running), the clip goes to the iPhone and is written down there (blue, a ring filling), and the
 * text lands with Copy (mint), the island opening out with it for a moment. A take is one of the
 * sample phrases, said a word at a time, or the visitor's own words (`begin`, `hear`, `end`).
 * Held still, a take lands at once. */

/** A sample phrase is said this fast... */
const WORD_MS = 230;
/** ...and the watch is tapped to stop this long after the last word. */
const TAIL_MS = 650;
/** The iPhone takes this long to write it down... */
const WRITE_MS = 1400;
/** ...and the island stays open with the text this long. */
const OPEN_MS = 2600;

export interface Take {
  /** A sample phrase, or null for the visitor's own words. */
  phrase: Phrase | null;
  own: string;
  /** Counts takes, so what shows a take can start over for each. */
  n: number;
}

export interface Relay {
  stage: Stage;
  take: Take;
  /** The words heard so far, while listening (all of them once it has landed). */
  heard: string;
  secs: number;
  /** How far the iPhone has got writing it down, 0 to 1. */
  progress: number;
  /** The island is opened out with the text. */
  open: boolean;
  /** Say a sample phrase into the watch. */
  say: (p: Phrase) => void;
  /** Tap the watch again: stop listening and send it. */
  stop: () => void;
  /** The visitor's own words: start listening, update what was heard, and send it. */
  begin: () => void;
  hear: (words: string) => void;
  end: (words: string) => void;
}

/** What a take reads as in a cleanup style. The visitor's own words get only a rough Tidy here;
 *  the real styles are Apple Intelligence on the iPhone. */
export function textOf(relay: Relay, style: CleanupStyle) {
  const { phrase, own } = relay.take;
  if (phrase) return phrase.text[style];
  return style === 'off' ? own : tidyUp(own);
}

export function useRelay(still: boolean): Relay {
  const [stage, setStage] = useState<Stage>('ready');
  const [take, setTake] = useState<Take>({ phrase: PHRASES[0], own: '', n: 0 });
  const [heard, setHeard] = useState(PHRASES[0].text.off);
  const [secs, setSecs] = useState(PHRASES[0].secs);
  const [progress, setProgress] = useState(1);
  const [open, setOpen] = useState(false);
  const stillRef = useRef(still);
  useEffect(() => { stillRef.current = still; }, [still]);
  const timers = useRef<number[]>([]);
  const stageRef = useRef<Stage>('ready');

  const api = useMemo(() => {
    // (clearTimeout clears intervals too: they share one pool of ids.)
    const clear = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = []; };
    const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
    const to = (s: Stage) => { stageRef.current = s; setStage(s); };

    const land = () => {
      setProgress(1);
      to('ready');
      if (stillRef.current) return;
      setOpen(true);
      later(() => setOpen(false), OPEN_MS);
    };
    const write = () => {
      clear();
      setOpen(false);
      to('write');
      setProgress(0);
      if (stillRef.current) { land(); return; }
      const t0 = performance.now();
      const iv = window.setInterval(() => {
        const p = Math.min(1, (performance.now() - t0) / WRITE_MS);
        setProgress(p);
        if (p >= 1) { clearInterval(iv); land(); }
      }, 50);
      timers.current.push(iv);
    };

    const say = (phrase: Phrase) => {
      clear();
      setOpen(false);
      setTake((t) => ({ phrase, own: '', n: t.n + 1 }));
      if (stillRef.current) {
        setHeard(phrase.text.off);
        setSecs(phrase.secs);
        land();
        return;
      }
      const words = phrase.text.off.split(' ');
      to('rec');
      setHeard('');
      setSecs(0);
      let i = 0;
      const iv = window.setInterval(() => {
        i += 1;
        setHeard(words.slice(0, i).join(' '));
        setSecs(Math.round((phrase.secs * i) / words.length));
        if (i >= words.length) { clearInterval(iv); later(write, TAIL_MS); }
      }, WORD_MS);
      timers.current.push(iv);
    };

    const stop = () => { if (stageRef.current === 'rec') write(); };

    const begin = () => {
      clear();
      setOpen(false);
      to('rec');
      setHeard('');
      setSecs(0);
      const t0 = performance.now();
      timers.current.push(window.setInterval(() => setSecs(Math.floor((performance.now() - t0) / 1000)), 250));
    };
    const hear = (words: string) => setHeard(words);
    const end = (words: string) => {
      const said = words.trim();
      if (!said) { clear(); to('idle'); return; }
      setHeard(said);
      setTake((t) => ({ phrase: null, own: said, n: t.n + 1 }));
      write();
    };

    return { say, stop, begin, hear, end, clear };
  }, []);

  useEffect(() => api.clear, [api]);

  return { stage, take, heard, secs, progress, open, say: api.say, stop: api.stop, begin: api.begin, hear: api.hear, end: api.end };
}
