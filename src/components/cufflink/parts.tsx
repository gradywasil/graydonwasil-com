import type { CSSProperties } from 'react';
import { clock, type Stage } from '../../data/cufflink';

/* Cufflink's pieces, shared by its section and the hero's phone: the mark (a watch whose face is a
 * speech bubble, the same paths as the app's logo), the Apple Watch running its record screen, and
 * the Dynamic Island going red, blue, then mint, the way the app's Live Activity does. */

export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="250 150 560 724" aria-hidden="true" focusable="false">
      <path d="M357 257l8-44c8-40 30-56 66-56h162c36 0 58 16 66 56l8 44z" />
      <path d="M359 767h244l49 33c-10 45-30 67-67 67H433c-45 0-65-26-74-100z" />
      <path d="M765 421c0-7 5-12 12-12h1c14 0 24 12 24 26v50c0 14-10 26-24 26h-1c-7 0-12-5-12-12z" />
      <path
        fillRule="evenodd"
        d="M388 276h232c73 0 132 59 132 132v195c0 45-23 85-60 109l13 63c4 13-9 23-21 15l-82-55H388c-73 0-132-59-132-132V408c0-73 59-132 132-132zM353 396h303a24 24 0 0 1 0 48H353a24 24 0 0 1 0-48zM353 486h303a24 24 0 0 1 0 48H353a24 24 0 0 1 0-48zM353 576h198a24 24 0 0 1 0 48H353a24 24 0 0 1 0-48z"
      />
    </svg>
  );
}

export function CopyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
        <rect x="8" y="8" width="12" height="13" rx="2.5" />
        <path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-7A2.5 2.5 0 0 0 4 5.5v9A2.5 2.5 0 0 0 6.5 17H8" />
      </g>
    </svg>
  );
}

export function MicIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="8.5" y="2" width="7" height="13" rx="3.5" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const WATCH_SAYS: Record<Stage, string> = { idle: 'Tap to talk', rec: 'Listening', write: 'Sent to iPhone', ready: 'Tap to talk' };

/** An Apple Watch running Cufflink's record screen: what it is doing, the record button (the mark,
 *  or a waveform while it listens), and the last words heard. Tapping the button records. */
export function CuffWatch({ stage, words, secs, className, onTap, label }: {
  stage: Stage;
  /** What has been heard so far: the last few words show under the button. */
  words?: string;
  secs?: number;
  className?: string;
  /** Without it the button is a picture, not a control (the hero's watch). */
  onTap?: () => void;
  label?: string;
}) {
  const said = (words ?? '').split(' ').slice(-4).join(' ');
  const face = (
    <>
      <Mark className="cl-orb-mark" />
      <span className="cl-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
    </>
  );
  return (
    <div className={`cl-watch ${className ?? ''}`} data-stage={stage}>
      <i className="cl-band cl-band-top" aria-hidden="true" />
      <i className="cl-band cl-band-bottom" aria-hidden="true" />
      <div className="cl-case">
        <i className="cl-crown" aria-hidden="true" />
        <div className="cl-screen">
          <span className="cl-w-status" aria-hidden="true">
            {stage === 'rec' && secs !== undefined ? clock(secs) : WATCH_SAYS[stage]}
          </span>
          {onTap
            ? <button type="button" className="cl-orb" onClick={onTap} aria-label={label}>{face}</button>
            : <span className="cl-orb" aria-hidden="true">{face}</span>}
          <span className="cl-w-said" aria-hidden="true" key={stage === 'rec' ? 'rec' : 'rest'}>{stage === 'rec' ? said : ''}</span>
        </div>
      </div>
    </div>
  );
}

/** The Dynamic Island, as Cufflink's Live Activity drives it: compact with the mark and a red timer
 *  while you talk, a blue ring while the iPhone writes, mint Copy when it is ready; and opened out
 *  for a moment with the text when it lands. */
export function Island({ stage, secs, progress, text, open, className, onCopy }: {
  stage: Stage;
  secs: number;
  /** How far the writing has got, 0 to 1. */
  progress: number;
  text?: string;
  open?: boolean;
  className?: string;
  onCopy?: () => void;
}) {
  return (
    <div className={`cl-island ${className ?? ''}`} data-stage={stage} data-open={open ? '' : undefined}>
      <div className="cl-i-compact">
        <Mark className="cl-i-mark" />
        <span className="cl-i-trail">
          {stage === 'rec' && <b className="cl-i-timer">{clock(secs)}</b>}
          {stage === 'write' && (
            <svg className="cl-i-ring" viewBox="0 0 24 24" style={{ '--p': progress } as CSSProperties} aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" /><circle className="cl-i-fill" cx="12" cy="12" r="9.5" pathLength={1} />
            </svg>
          )}
          {stage === 'ready' && <span className="cl-i-copy"><CopyIcon /></span>}
        </span>
      </div>
      <div className="cl-i-open" inert={!open}>
        <p className="cl-i-head"><Mark className="cl-i-mark" /><span>Ready</span></p>
        <p className="cl-i-text">{text}</p>
        {onCopy
          ? <button type="button" className="cl-i-btn" onClick={onCopy}><CopyIcon />Copy</button>
          : <span className="cl-i-btn"><CopyIcon />Copy</span>}
      </div>
    </div>
  );
}
