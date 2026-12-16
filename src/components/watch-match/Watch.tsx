import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FACE_LOOPS } from '../../data/watch-match';
import { WMClocks } from '../../vendor/watch-match/clocks';
import { FitLab, type Fit } from '../../vendor/watch-match/fitlab';
import { useLiveCanvas, type Paint } from './live';
import { colorsOf } from './shared';

/* An Apple Watch wearing a Watch Match face, live. The case, crown and button are drawn in CSS as
 * on watch.arrangedgodly.com; the face is the app's own: the Dress or the Dot Matrix drawn by
 * FitLab in an outfit's matched colors, or one of the app's face loops with its time drawn over it
 * by WMClocks. A new face (or new colors) arrives the way the app's site does it: under a line of
 * light, the same laser that reads the outfit. */

/** 'dress' and 'matrix' are drawn from a fit; anything else is the id of a face loop. */
export type FaceId = string;


/* The faces the time layers use their own type for. */
let fontsAsked = false;
function askFonts() {
  if (fontsAsked || !document.fonts) return;
  fontsAsked = true;
  for (const name of ['BebasNeue', 'Orbitron', 'VT323']) document.fonts.load(`40px ${name}`, '0123456789').catch(() => {});
}

function Layer({ face, fit, still, front, onIn }: { face: FaceId; fit: Fit; still: boolean; front: boolean; onIn: () => void }) {
  const loop = FACE_LOOPS.find((f) => f.id === face);
  const c = colorsOf(fit);
  const paint: Paint = loop
    ? (g, w, h, now) => WMClocks.draw(g, w, h, face, WMClocks.time(now))
    : face === 'matrix'
      ? (g, w, h, now) => FitLab.drawMatrix(g, w, h, { ...c, date: now })
      : (g, w, h, now) => FitLab.drawDress(g, w, { ...c, height: h, date: now });
  const smooth = !still && (!loop || WMClocks.analog.has(face));
  const canvas = useLiveCanvas(paint, smooth);
  const video = useRef<HTMLVideoElement>(null);

  // A loop plays only while it is on screen, and not at all held still.
  useEffect(() => {
    const v = video.current;
    if (!v || still) return;
    askFonts();
    const io = new IntersectionObserver((es) => {
      if (es[es.length - 1].isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { rootMargin: '120px' });
    io.observe(v);
    return () => io.disconnect();
  }, [still]);
  useEffect(() => { if (loop) askFonts(); }, [loop]);

  return (
    <div className="wm-layer" data-front={front || undefined} onAnimationEnd={(e) => { if (e.target === e.currentTarget) onIn(); }}>
      {loop && <img src={loop.poster} alt="" draggable={false} />}
      {loop && !still && <video ref={video} src={loop.video} muted loop playsInline preload="none" poster={loop.poster} aria-hidden="true" />}
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

export function Watch({ face, fit, still, label, className, style }: {
  face: FaceId;
  fit: Fit;
  still: boolean;
  /** What it shows, for a screen reader. */
  label: string;
  className?: string;
  style?: CSSProperties;
}) {
  const key = `${face}|${colorsOf(fit).main}|${colorsOf(fit).second}|${colorsOf(fit).dial}`;
  const [layers, setLayers] = useState([{ n: 0, key, face, fit }]);
  const [last, setLast] = useState(key);
  // A new face or new colours goes on top and wipes in; the one under it goes once it has.
  if (key !== last) {
    setLast(key);
    const n = layers[layers.length - 1].n + 1;
    setLayers(still ? [{ n, key, face, fit }] : [...layers.slice(-1), { n, key, face, fit }]);
  }
  const top = layers[layers.length - 1];

  return (
    <div className={`wm-watch ${className ?? ''}`} style={style} role="img" aria-label={label}>
      <div className="wm-case">
        <div className="wm-screen">
          {layers.map((l) => (
            <Layer
              key={l.n}
              face={l.face}
              fit={l.fit}
              still={still}
              front={l === top && layers.length > 1}
              onIn={() => setLayers((ls) => ls.filter((x) => x.n >= l.n))}
            />
          ))}
          {layers.length > 1 && <i className="wm-wipe" key={top.n} aria-hidden="true" />}
        </div>
      </div>
      <i className="wm-crown" aria-hidden="true" />
      <i className="wm-button" aria-hidden="true" />
    </div>
  );
}
