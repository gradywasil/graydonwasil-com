import type { CSSProperties } from 'react';
import type { FobPlace } from '../../data/wristfob';
import { FOB_ICONS, type FobIcon } from '../../vendor/wristfob/icons';

/* Wristfob on an Apple Watch, at the measures the app's own site draws it: a 128 by 150 grid (the
 * stylesheet's --u is one square of it). Four keys; press one and it opens over the screen as its
 * code, with a bar that runs down until it hides again. */

/** How long a code stays up. */
export const CODE_MS = 8000;

export function FobGlyph({ name, className }: { name: FobIcon; className?: string }) {
  return <svg className={className} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d={FOB_ICONS[name]} /></svg>;
}

export function FobWatch({ place, shown, call, onKey, onHide, className }: {
  place: FobPlace;
  /** Which key's code is up, if any. */
  shown: number | null;
  /** A key that asks to be pressed. */
  call?: number | null;
  /** Without it the watch is a picture: nothing on it can be pressed. */
  onKey?: (i: number) => void;
  onHide?: () => void;
  className?: string;
}) {
  const open = shown === null ? null : place.keys[shown];
  const Key = onKey ? 'button' : 'span';
  return (
    <div className={`wf-watch${className ? ` ${className}` : ''}`}>
      <div className="wf-dev">
        <i className="wf-strap" data-end="top" /><i className="wf-strap" data-end="bottom"><b /><b /><b /></i>
        <i className="wf-crown" />
        <i className="wf-case" />
        <div className="wf-screen">
          <p className="wf-head"><span>{place.name}</span><span>9:41</span></p>
          <div className="wf-keys" key={place.name}>
            {place.keys.map((k, i) => (
              <Key
                key={k.label}
                className="wf-key"
                data-lit={k.lit || undefined}
                data-call={call === i || undefined}
                data-key={i}
                {...(onKey && { type: 'button' as const, 'aria-label': k.label, inert: !!open, onClick: () => onKey(i) })}
              >
                <span className="wf-cap"><FobGlyph name={k.icon} /><small>{k.label}</small></span>
              </Key>
            ))}
          </div>
          {open && shown !== null && (
            <CodePage
              key={open.label}
              label={open.label} icon={open.icon} code={open.code} lit={open.lit} at={shown}
              onHide={onHide}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/** A key's code, opened over whatever it was pressed on. */
export function CodePage({ label, icon, code, lit, at, ms = CODE_MS, onHide }: { label: string; icon: FobIcon; code: string; lit?: boolean; at: number; ms?: number; onHide?: () => void }) {
  const Page = onHide ? 'button' : 'span';
  return (
    <Page
      className="wf-page"
      data-lit={lit || undefined}
      // It opens out of the key that was pressed.
      style={{ '--fx': at % 2 ? '74%' : '26%', '--fy': at > 1 ? '80%' : '40%', '--n': code.length, '--ms': `${ms}ms` } as CSSProperties}
      {...(onHide && { type: 'button' as const, 'aria-label': `${label}: ${[...code].join(' ')}. Tap to hide.`, onClick: onHide })}
    >
      <span className="wf-who"><FobGlyph name={icon} />{label}</span>
      <span className="wf-digits">{[...code].map((c, i) => <b key={i} style={{ '--i': i } as CSSProperties}>{c}</b>)}</span>
      <span className="wf-drain"><i /></span>
    </Page>
  );
}
