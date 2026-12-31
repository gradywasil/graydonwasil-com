import type { ReactNode } from 'react';
import { appNumber, ORBIT_ITEMS } from '../data/site';
import { AppleLogo, StoreButtons } from './StoreButtons';

/* What the sections of the apps that are not out yet say, in the same order each time: which app it
 * is, its name, its headline, a line, a few facts, "Coming soon" (which goes to its own site) and a
 * last note. Each world sets its own type and colours through the variables in soon.css. */

export function SoonCopy({ id, needs, title, lede, facts, note, siteWords, className }: {
  id: string;
  needs: string;
  /** The headline, already an <h2>: each world sets and moves its own. */
  title: ReactNode;
  lede: ReactNode;
  facts: ReactNode[];
  note: ReactNode;
  /** The words of the link to its site. */
  siteWords: string;
  className?: string;
}) {
  const app = ORBIT_ITEMS.find((a) => a.id === id)!;
  return (
    <div className={`so-copy${className ? ` ${className}` : ''}`}>
      <p className="kicker so-kicker">
        <AppleLogo className="kicker-logo" />
        App #{appNumber(id)} &middot; Coming soon
      </p>
      <p className="so-brand">
        <img src={app.icon} alt="" width="48" height="48" data-px={app.pixel || undefined} />
        {app.name}
      </p>
      {title}
      <p className="so-lede">{lede}</p>
      <ul className="so-facts">{facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
      <div className="so-get">
        <StoreButtons stores={app.stores!} app={app.name} site={app.site} />
        <p className="so-needs"><AppleLogo className="so-needs-logo" />{needs}</p>
      </div>
      <p className="so-note">
        {note}{' '}
        <a href={app.site} target="_blank" rel="noopener noreferrer">{siteWords}</a>.
      </p>
    </div>
  );
}
