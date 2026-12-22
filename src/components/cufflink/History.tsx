import type { CSSProperties } from 'react';
import { clock, PHRASES, STYLES, type CleanupStyle } from '../../data/cufflink';
import { CopyIcon } from './parts';
import { textOf, type Relay } from './useRelay';

/* Cufflink's History screen, after the app's own (HistoryView and HeroCard): its name, the latest
 * transcript on a green card with Copy and the cleanup styles, and earlier transcripts under it.
 * While a take is on its way the card shows the relay instead, as the app's does: the words coming
 * in on the watch, then the iPhone writing them down. Everything is sized in cqw of its box, so the
 * same screen works in the section's phone and the hero's. */

const AGO = ['2 min ago', '1 hr ago', 'Yesterday'];

export function History({ relay, style, onStyle, onCopy, copied, ownStyles }: {
  relay: Relay;
  style: CleanupStyle;
  /** Lets the chips change the style; without it they are pictures. */
  onStyle?: (s: CleanupStyle) => void;
  onCopy?: () => void;
  copied?: boolean;
  /** The styles that can be shown for the visitor's own words. */
  ownStyles?: CleanupStyle[];
}) {
  const { stage, take, heard, secs, progress } = relay;
  const landed = stage === 'ready' || stage === 'idle';
  const at = take.phrase ? PHRASES.indexOf(take.phrase) : 0;
  // The ones said before it, newest first.
  const earlier = [1, 2, 3].map((k) => PHRASES[(at - k + PHRASES.length * 2) % PHRASES.length]).filter((p) => p !== take.phrase).slice(0, 3);
  const length = take.phrase ? take.phrase.secs : secs;

  return (
    <div className="cl-history">
      <p className="cl-h-name">Cufflink</p>
      <p className="cl-h-sub">Watch connected &middot; {4 + take.n} today</p>

      <div className="cl-card" data-stage={stage} key={landed ? `t${take.n}` : stage}>
        {stage === 'rec' && (
          <>
            <p className="cl-kick"><i className="cl-rec-dot" />On your watch &middot; {clock(secs)}</p>
            <p className="cl-card-said">{heard || '…'}</p>
            <span className="cl-wave" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</span>
          </>
        )}
        {stage === 'write' && (
          <>
            <p className="cl-kick">Writing it down</p>
            <p className="cl-card-said">{heard}</p>
            <span className="cl-progress" style={{ '--p': progress } as CSSProperties}><i /></span>
          </>
        )}
        {landed && (
          <>
            <p className="cl-kick">Latest &middot; now</p>
            <p className="cl-card-text">{textOf(relay, style)}</p>
            <p className="cl-card-meta">{clock(length)} &middot; Apple Watch{style !== 'off' && <> &middot; {STYLES.find((s) => s.id === style)?.name}</>}</p>
            <div className="cl-chips">
              {onCopy
                ? <button type="button" className="cl-copy" onClick={onCopy}><CopyIcon />{copied ? 'Copied' : 'Copy'}</button>
                : <span className="cl-copy"><CopyIcon />Copy</span>}
              {STYLES.filter((s) => s.id === 'message' || s.id === 'email' || s.id === 'list').map((s) => {
                const can = take.phrase || ownStyles?.includes(s.id);
                return onStyle ? (
                  <button
                    key={s.id}
                    type="button"
                    className="cl-chip"
                    aria-pressed={style === s.id}
                    disabled={!can}
                    onClick={() => onStyle(style === s.id ? 'tidy' : s.id)}
                  >
                    {s.name}
                  </button>
                ) : (
                  <span key={s.id} className="cl-chip" data-on={style === s.id || undefined}>{s.name}</span>
                );
              })}
            </div>
          </>
        )}
      </div>

      <p className="cl-h-earlier">Earlier</p>
      <ul className="cl-rows">
        {earlier.map((p, i) => (
          <li key={p.id} style={{ '--i': i } as CSSProperties}>
            <span>{p.text.tidy}</span>
            <small>{clock(p.secs)} &middot; {AGO[i]}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
