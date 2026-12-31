import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { GurpyFace } from '../components/GurpyFace';
import { RidgeLife, ShelfMark } from './Life';
import { Postcard } from './Postcard';
import { Split } from '../components/Split';
import { AppleLogo, PlayLogo } from '../components/StoreButtons';
import type { StoreLink } from '../data/site';
import {
  ENTRIES, HOME, isComing, ORBITERS, SHELVES, ticker,
  type AppLink, type CartLink, type ContactLink, type Entry, type GameLink, type RowLink, type Shelf,
} from './data';

type Filter = 'all' | Shelf;
const FILTERS = [{ id: 'all', title: 'All' }, ...SHELVES] as const;
const updates = ticker();

/** Which phone this is, so its own store leads and glows. */
function platform(): 'ios' | 'android' | null {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return null;
}
const MINE = platform();

const css = (vars: Record<string, string | number>) => vars as CSSProperties;
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const haystack = new Map(ENTRIES.map((e) => [e.id, norm(`${e.name} ${e.line} ${e.tags}`)]));

// A fresh first card on every deal, even when a search only leaves two choices.
function shuffled(items: Entry[]) {
  const ids = items.map((e) => e.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  if (ids[0] === items[0].id) ids.push(ids.shift()!);
  return ids;
}

// Punch a star out of the ticket at the contact point. Native links never wait for it.
function punch(event: ReactPointerEvent) {
  const hit = (event.target as Element).closest('a, button');
  if (!hit || event.button !== 0) return;
  const star = document.createElement('i');
  star.className = 'ln-punch';
  star.style.left = event.clientX + 'px';
  star.style.top = event.clientY + 'px';
  star.style.color = getComputedStyle(hit).getPropertyValue('--accent') || '#ffa552';
  document.body.append(star);
  star.onanimationend = () => star.remove();
}

export function LinksPage() {
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [band, setBand] = useState<ReadonlySet<string>>(() => new Set());
  const [hover, setHover] = useState<string | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [deal, setDeal] = useState<string[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);

  const words = norm(query).split(/\s+/).filter(Boolean);
  const narrowed = filter !== 'all' || words.length > 0;
  const shown = ENTRIES.filter((e) =>
    (filter === 'all' || e.shelf === filter) && words.every((w) => haystack.get(e.id)!.includes(w)));
  const keys = shown.map((e) => e.id).join(',');
  // A pointer or keyboard focus lights one card; otherwise every card crossing the middle is lit.
  const isLit = (id: string) => (hover ? hover === id : band.has(id));
  const active = hover ?? shown.find((e) => band.has(e.id))?.id;
  const accent = shown.find((e) => e.id === active)?.accent ?? '#ffa552';

  // Light every card on a thin band across the middle of the screen (above the dock), so a row of
  // tiles lights up together, left and right alike, one row at a time. Between cards, the last
  // ones lit stay lit.
  useEffect(() => {
    const el = list.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const mid = new Set<string>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const key = (e.target as HTMLElement).dataset.key;
        if (key && e.isIntersecting) mid.add(key);
        else if (key) mid.delete(key);
      }
      if (mid.size) setBand(new Set(mid));
    }, { rootMargin: '-46% 0px -52% 0px' });
    el.querySelectorAll('[data-key]').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [keys, filter, deal]);

  // Deal a card just before it comes into view. Its text stays visible throughout.
  useEffect(() => {
    const el = list.current;
    if (still || !el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute('data-in', e.isIntersecting);
    }, { rootMargin: '36px' });
    el.querySelectorAll('.ln-card').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [keys, filter, still, deal]);

  // A line under the bar fills as the page is read, in the colour of what is lit.
  useEffect(() => {
    let raf = 0;
    const set = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.current?.style.setProperty('--p', String(h > 0 ? Math.min(1, window.scrollY / h) : 0));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(set); };
    set();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [keys, findOpen]);

  const openFind = () => {
    // Focus within the tap so iOS opens the keyboard.
    flushSync(() => setFindOpen(true));
    search.current?.focus({ preventScroll: true });
    list.current?.scrollIntoView();
  };
  const closeFind = () => {
    setFindOpen(false);
    setQuery('');
    setDeal([]);
    trigger.current?.focus({ preventScroll: true });
  };

  // "/" finds, the way it does on most directories.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || t.closest('input, textarea')) return;
      e.preventDefault();
      openFind();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // While search has focus, the dock rides on top of the on-screen keyboard. Only then: Safari
  // can leave the visual viewport's offset stale after the keyboard closes.
  useEffect(() => {
    const vv = window.visualViewport;
    const field = search.current;
    const el = dock.current;
    if (!vv || !field || !el) return;
    let raf = 0;
    const place = () => {
      raf = 0;
      const lift = document.activeElement === field ? window.innerHeight - vv.height - vv.offsetTop : 0;
      el.style.setProperty('--lift', `${Math.max(0, Math.round(lift))}px`);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(place); };
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    field.addEventListener('focus', on);
    field.addEventListener('blur', on);
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener('resize', on);
      vv.removeEventListener('scroll', on);
      field.removeEventListener('focus', on);
      field.removeEventListener('blur', on);
    };
  }, []);

  /** From the orbit: show everything, then bring that card to the middle of the screen. */
  const jump = (id: string) => {
    flushSync(() => { setFilter('all'); setQuery(''); setFindOpen(false); setDeal([]); });
    const target = list.current?.querySelector<HTMLElement>(`[data-key="${id}"]`);
    (target?.querySelector('a') ?? target)?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  };

  // Follow the rendered order, including a shuffled deck.
  const openFirst = () => list.current?.querySelector<HTMLAnchorElement>('a[href]')?.click();

  const hoverProps = (e: Entry) => ({
    onPointerEnter: (ev: ReactPointerEvent) => { if (ev.pointerType === 'mouse') setHover(e.id); },
    onPointerLeave: () => setHover((h) => (h === e.id ? null : h)),
    onFocus: () => setHover(e.id),
    onBlur: () => setHover((h) => (h === e.id ? null : h)),
  });
  const card = (e: Entry) => <Card key={e.id} entry={e} lit={isLit(e.id)} hover={hoverProps(e)} />;

  return (
    <div className="ln" style={css({ '--sky': accent })} onPointerDown={still ? undefined : punch}>
      <div className="ln-sky" aria-hidden="true" />
      <header className="ln-head">
        <div className="ln-landscape" aria-hidden="true"><RidgeLife /></div>
        <div className="ln-hero">
          <ul className="ln-orbit" aria-label="Jump to">
            {ORBITERS.map((o, i) => (
              <li key={o.id} style={css({ '--a': `${(i * 360) / ORBITERS.length}deg`, '--i': i })}>
                <button
                  type="button" className="ln-orbiter" onClick={() => jump(o.id)} aria-label={`Jump to ${o.name}`}
                  data-round={o.round || undefined} data-on={isLit(o.id) || undefined}
                >
                  <img src={o.src} alt="" width="40" height="40" data-px={o.pixel || undefined} />
                </button>
              </li>
            ))}
          </ul>
          {/* Only a face: the page's first links are the apps around it, not the full site. */}
          <span className="ln-avatar" aria-hidden="true">
            <span className="ln-ring" />
            <GurpyFace still={still} className="ln-gurpy" />
          </span>
        </div>
        <h1 className="ln-name">
          <span className="sr-only">Graydon Wasil</span>
          <span aria-hidden="true"><Split text="Graydon Wasil" /></span>
        </h1>
        <p className="ln-tagline">I build software you’ll want to <em>play with.</em></p>
      </header>

      <div className="ln-ticker" aria-hidden="true">
        <div className="ln-ticker-run">
          {[0, 1].map((n) => (
            <span key={n}>{updates.map((t) => <span key={t}><i />{t}</span>)}</span>
          ))}
        </div>
      </div>

      {/* Browsing sits at the foot of the screen, under the thumb, where phones now keep their tabs. */}
      <div className="ln-dock" ref={dock} role="search" data-finding={findOpen || undefined}>
        <div id="ln-find-row" hidden={!findOpen}>
          <label className="ln-find">
            <Glyph name="find" />
            <span className="sr-only">Find a project</span>
            <input
              ref={search} type="search" placeholder="Find an app, a game, anything…" value={query} autoComplete="off" spellCheck={false}
              enterKeyHint="go" onChange={(e) => {
                setQuery(e.target.value);
                setDeal([]);
                list.current?.scrollIntoView();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') closeFind();
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) openFirst();
              }}
            />
          </label>
        </div>
        <div className="ln-dock-row">
          <div className="ln-chips" role="group" aria-label="Show" style={css({ '--tab': FILTERS.findIndex((f) => f.id === filter) })}>
            <span className="ln-progress" ref={progress} aria-hidden="true" />
            <span className="ln-chip-glow" aria-hidden="true" />
            {FILTERS.map(({ id, title }) => (
              <button
                key={id} type="button" className="ln-chip" aria-pressed={filter === id}
                onClick={() => {
                  // A shorter shelf can cancel an in-flight scroll in Safari.
                  flushSync(() => setFilter(id));
                  list.current?.scrollIntoView();
                }}
              >
                {title}
              </button>
            ))}
          </div>
          <button
            ref={trigger} type="button" className="ln-find-btn" aria-expanded={findOpen} aria-controls="ln-find-row"
            aria-label={findOpen ? 'Close search' : 'Search'}
            onClick={() => (findOpen ? closeFind() : openFind())}
          >
            <Glyph name={findOpen ? 'close' : 'find'} />
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{narrowed ? `${shown.length} shown` : ''}</p>

      <main className="ln-list" ref={list}>
        {SHELVES.map((s) => {
          const items = shown.filter((e) => e.shelf === s.id);
          if (!items.length) return null;
          const sections = groups(items);
          const games = sections.find((g) => g.kind === 'game')?.items;
          if (games && deal.length) games.sort((a, b) => deal.indexOf(a.id) - deal.indexOf(b.id));
          return (
            <section key={`${s.id}-${filter}`} className="ln-shelf" data-shelf={s.id} aria-labelledby={`ln-${s.id}`}>
              <div className="ln-shelf-head">
                <h2 id={`ln-${s.id}`}><ShelfMark shelf={s.id} />{s.title}<b className="ln-shelf-n">{items.length}</b></h2>
                {games && games.length > 1 ? (
                  <button type="button" className="ln-shuffle" onClick={() => setDeal(shuffled(games))} aria-label="Shuffle arcade games">
                    <Glyph name="dice" /> Shuffle
                  </button>
                ) : <small>{s.blurb}</small>}
              </div>
              <div className="ln-grid">
                {sections.map((g) => (
                  <div key={g.kind} className="ln-group" data-kind={g.kind}>
                    {g.label && <h3 className="ln-group-head">{g.label}</h3>}
                    {g.kind === 'game' && <span className="sr-only" role="status">{deal.length ? `First game: ${g.items[0].name}` : ''}</span>}
                    <div className="ln-group-items" key={g.kind === 'game' ? deal[0] : g.kind}>
                      {g.items.map(card)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
        {!shown.length && (
          <div className="ln-empty">
            <p>Nothing called “{query.trim()}” yet.</p>
            <button type="button" className="ln-chip" onClick={() => { setQuery(''); setFilter('all'); search.current?.focus(); }}>
              Show everything
            </button>
          </div>
        )}
      </main>

      <footer className="ln-foot">
        <a className="ln-home" href={HOME}>
          <span>Explore the full site</span>
          <Glyph name="arrow" />
        </a>
        <p>Graydon Wasil · <a href={HOME}>graydonwasil.com</a></p>
      </footer>
    </div>
  );
}

/** A shelf's items, gathered by kind so games sit in a grid, carts on their own row and the
 * contact keys side by side at the very end. */
function groups(items: Entry[]) {
  const order: Array<[Entry['kind'], string]> = [
    ['app', ''], ['game', ''], ['cart', 'Game Boy Color · tap to play'], ['row', ''], ['contact', 'Say hi'],
  ];
  return order
    .map(([kind, label]) => ({ kind, label, items: items.filter((e) => e.kind === kind) }))
    .filter((g) => g.items.length);
}

interface CardProps {
  entry: Entry;
  lit: boolean;
  hover: Record<string, unknown>;
}

function Card({ entry, lit, hover }: CardProps) {
  switch (entry.kind) {
    case 'app': return <AppCard e={entry} lit={lit} hover={hover} />;
    case 'game': return <GameTile e={entry} lit={lit} hover={hover} />;
    case 'cart': return <CartTile e={entry} lit={lit} hover={hover} />;
    case 'contact': return <ContactKey e={entry} lit={lit} hover={hover} />;
    default: return <Row e={entry} lit={lit} hover={hover} />;
  }
}

function ContactKey({ e, lit, hover }: { e: ContactLink; lit: boolean; hover: Record<string, unknown> }) {
  return (
    <a
      className="ln-card ln-key" href={e.href} data-key={e.id} data-lit={lit || undefined}
      style={css({ '--accent': e.accent })} aria-label={`${e.name}: ${e.line}`} {...hover}
    >
      <Glyph name={e.glyph} />
      <span className="ln-key-name">{e.name}</span>
      <span className="ln-key-line">{e.handle}</span>
    </a>
  );
}

function AppCard({ e, lit, hover }: { e: AppLink; lit: boolean; hover: Record<string, unknown> }) {
  const s = e.stores;
  // A Google Play tester beta is left to the main page: here it is one button too many. A public listing shows by itself.
  const order = (MINE === 'android' ? ['android', 'ios'] as const : ['ios', 'android'] as const)
    .filter((p) => p === 'ios' || s?.android?.state !== 'beta');
  return (
    <article
      className="ln-card ln-app" data-world={e.id} data-key={e.id} data-lit={lit || undefined}
      style={css({ '--accent': e.accent })} {...hover}
    >
      <a className="ln-app-main" href={e.href}>
        <span className="ln-banner">
          <Postcard id={e.id} />
          <img className="ln-app-icon" src={e.icon} alt="" width="50" height="50" />
          <span className="ln-app-text">
            <span className="ln-app-name">{e.name}</span>
            <span className="ln-app-status">{e.status}</span>
          </span>
          <Glyph name="arrow" />
        </span>
        <span className="ln-app-line">{e.line}</span>
      </a>
      <div className="ln-app-acts">
        {isComing(e) ? (
          <a className="ln-act" href={e.href} aria-label={`Coming soon: see the site for ${e.name}`}>
            <AppleLogo className="ln-store-logo" /> Coming soon <Glyph name="arrow" />
          </a>
        ) : (
          <>
            {s && order.map((p) => s[p] && <Store key={p} platform={p} link={s[p]!} app={e.name} />)}
            <a className="ln-act" href={e.demo}>
              Try the demo <Glyph name="arrow" />
            </a>
          </>
        )}
      </div>
    </article>
  );
}

const STATE: Record<StoreLink['state'], string> = { soon: 'Soon', review: 'Soon', beta: 'Beta', live: 'Get' };

function Store({ platform: p, link, app }: { platform: 'ios' | 'android'; link: StoreLink; app: string }) {
  const name = p === 'android' ? 'Google Play' : link.state === 'beta' ? 'TestFlight' : 'App Store';
  const Logo = p === 'ios' ? AppleLogo : PlayLogo;
  const soon = link.state === 'soon' || link.state === 'review' || !link.url;
  const body = (
    <>
      <Logo className="ln-store-logo" />
      <span>{name}</span>
      <span className="ln-store-state">{soon ? 'Soon' : STATE[link.state]}</span>
    </>
  );
  if (soon) return <span className="ln-store" data-soon="" aria-label={`${app} on ${name}: coming soon`}>{body}</span>;
  return (
    <a className="ln-store" href={link.url} data-mine={MINE === p || undefined}
      aria-label={`${link.state === 'beta' ? 'Join the beta of' : 'Get'} ${app} on ${name}`}>
      {body}
    </a>
  );
}

function GameTile({ e, lit, hover }: { e: GameLink; lit: boolean; hover: Record<string, unknown> }) {
  return (
    <a
      className="ln-card ln-game" href={e.href} data-key={e.id} data-lit={lit || undefined}
      style={css({ '--bg': e.bg, '--accent': e.accent })} {...hover}
    >
      <span className="ln-game-art">
        <img src={e.thumb} alt="" width="240" height="150" loading="lazy" decoding="async" />
      </span>
      {e.sprite && <img className="ln-game-sprite" src={e.sprite} alt="" width="56" height="56" loading="lazy" data-px={e.pixel || undefined} />}
      <span className="ln-game-name">{e.name}</span>
      <span className="ln-game-tag">{e.tag}<Glyph name="arrow" /></span>
    </a>
  );
}

function CartTile({ e, lit, hover }: { e: CartLink; lit: boolean; hover: Record<string, unknown> }) {
  return (
    <a
      className="ln-card ln-cart" href={e.href} data-key={e.id} data-lit={lit || undefined}
      style={css({ '--c': e.colour, '--accent': e.colour })} aria-label={`${e.name}, a Game Boy Color ${e.genre.toLowerCase()}: play it on graydonwasil.com`}
      {...hover}
    >
      <span className="ln-cart-shell">
        <span className="ln-cart-label">
          <img src={e.art} alt="" width="160" height="144" loading="lazy" />
        </span>
      </span>
      <span className="ln-cart-name">{e.name}</span>
      <span className="ln-cart-genre">{e.genre}</span>
    </a>
  );
}

function Row({ e, lit, hover }: { e: RowLink; lit: boolean; hover: Record<string, unknown> }) {
  return (
    <a
      className="ln-card ln-row" href={e.href} data-key={e.id} data-lit={lit || undefined}
      style={css({ '--accent': e.accent })} {...hover}
    >
      <span className="ln-row-mark">
        {typeof e.mark === 'string' ? <img src={e.mark} alt="" loading="lazy" /> : <Glyph name={e.mark.glyph} />}
      </span>
      <span className="ln-row-text">
        <span className="ln-row-name">{e.name}</span>
        <span className="ln-row-line">{e.line}</span>
      </span>
      <span className="ln-row-stub"><Glyph name="arrow" />{e.label}</span>
    </a>
  );
}

/** The page's own small line icons. */
function Glyph({ name }: { name: string }) {
  const p = { className: `ln-glyph ln-glyph-${name}`, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false } as const;
  switch (name) {
    case 'dice':
      return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8 8h.01M12 12h.01M16 16h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>;
    case 'github':
      return (
        <svg {...p}>
          <path fill="currentColor" d="M12 1.5a10.5 10.5 0 0 0-3.3 20.47c.52.1.72-.23.72-.5v-1.86c-2.92.64-3.54-1.24-3.54-1.24-.48-1.22-1.17-1.54-1.17-1.54-.95-.65.07-.64.07-.64 1.06.08 1.61 1.09 1.61 1.09.94 1.6 2.46 1.14 3.06.87.1-.68.37-1.14.66-1.4-2.33-.27-4.78-1.17-4.78-5.18 0-1.15.41-2.08 1.08-2.82-.1-.26-.47-1.33.1-2.78 0 0 .89-.28 2.9 1.08a10 10 0 0 1 5.28 0c2.01-1.36 2.9-1.08 2.9-1.08.57 1.45.21 2.52.1 2.78.68.74 1.08 1.67 1.08 2.82 0 4.02-2.45 4.9-4.79 5.16.38.33.71.97.71 1.96v2.9c0 .28.19.61.73.5A10.5 10.5 0 0 0 12 1.5Z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg {...p}>
          <path fill="currentColor" d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07Z" />
        </svg>
      );
    case 'music':
      return <svg {...p} fill="currentColor"><path d="M7 5 21 2v14h-2V7L9 9v9H7Z" /><ellipse cx="5.5" cy="18" rx="3.5" ry="3" /><ellipse cx="17.5" cy="16" rx="3.5" ry="3" /></svg>;
    case 'mail':
      return <svg {...p}><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
    case 'hub':
      return <svg {...p}><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" /><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".6" /><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" opacity=".6" /><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" /></svg>;
    case 'find':
      return <svg {...p}><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
    case 'close':
      return <svg {...p}><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
    case 'arrow':
      return <svg {...p}><path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    default:
      return null;
  }
}
