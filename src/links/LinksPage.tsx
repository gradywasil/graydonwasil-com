import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { GurpyFace } from '../components/GurpyFace';
import { HeroSky, type SkyLook } from '../components/HeroSky';
import { Split } from '../components/Split';
import { AppleLogo, PlayLogo } from '../components/StoreButtons';
import type { StoreLink } from '../data/site';
import { CODE } from '../lib/morse';
import {
  COUNTS, ENTRIES, HOME, ORBITERS, PINNED, QUICK, SHELVES, ticker,
  type AppLink, type CartLink, type CouchLink, type Entry, type GameLink, type RowLink, type Shelf,
} from './data';

/* graydonwasil.com/links: the link-in-bio page. A fast directory of everything, in one column,
 * with the main site's night sky behind it. Shelves (All, Apps, Games, More) and type-to-find
 * narrow it at once; every card wears its own product's world; whatever is in the middle of the
 * screen (or under the pointer) lights up and dresses the sky the way the hero phone does. */

const HOME_LOOK: SkyLook = { id: 'home', accent: '#ffa552', second: '#8f9cff' };
type Filter = 'all' | Shelf;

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
const accentOf = (e: Entry) => e.look.accent;

export function LinksPage() {
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query);
  const [lit, setLit] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const [launch, setLaunch] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLSpanElement>(null);

  const words = norm(q).split(/\s+/).filter(Boolean);
  const narrowed = filter !== 'all' || words.length > 0;
  const shown = ENTRIES.filter((e) =>
    (filter === 'all' || e.shelf === filter) && words.every((w) => haystack.get(e.id)!.includes(w)));
  const pinned = narrowed ? null : ENTRIES.find((e) => e.id === PINNED.id) ?? null;
  const keys = shown.map((e) => e.id).join(',');
  const findOpen = finding || query !== '';

  const active = hover ?? lit;
  const look = ENTRIES.find((e) => e.id === active)?.look ?? HOME_LOOK;

  // Whatever crosses the middle of the screen is lit: on a phone, scrolling walks the sky through every world.
  useEffect(() => {
    const el = list.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setLit((e.target as HTMLElement).dataset.key ?? null);
    }, { rootMargin: '-44% 0px -50% 0px' });
    el.querySelectorAll('[data-key]').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [keys, filter]);

  // Cards make their entrance, each in its own world's way, whenever they come on screen (and again
  // on every later visit). They are only ever hidden while off screen.
  useEffect(() => {
    const el = list.current;
    const page = root.current;
    if (still || !el || !page || !('IntersectionObserver' in window)) return;
    page.setAttribute('data-reveal', '');
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      for (const e of entries) {
        const t = e.target as HTMLElement;
        if (e.isIntersecting) {
          if (t.hasAttribute('data-in')) continue;
          t.style.setProperty('--d', `${Math.min(n++, 6) * 70}ms`);
          t.setAttribute('data-in', '');
        } else t.removeAttribute('data-in');
      }
    }, { rootMargin: '0px 0px -4% 0px' });
    el.querySelectorAll('.ln-card, .ln-shelf-head, .ln-group-head').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [keys, filter, still]);

  // The highlight slides to the chosen chip.
  useLayoutEffect(() => {
    const place = () => {
      const on = chips.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!on || !glow.current) return;
      glow.current.style.setProperty('--x', `${on.offsetLeft}px`);
      glow.current.style.setProperty('--w', `${on.offsetWidth}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    if (chips.current) ro.observe(chips.current);
    void document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [filter]);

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
  }, []);

  // Opening something launches it, the way the hero phone opens an app: the card swells, the
  // screen flashes in its colour, then the page goes.
  useEffect(() => {
    if (still) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('.ln-list a[href], .ln-quick a[href], .ln-home');
      if (!a || a.protocol === 'mailto:') return;
      e.preventDefault();
      const card = a.closest<HTMLElement>('.ln-card');
      card?.setAttribute('data-launch', '');
      setLaunch((card && getComputedStyle(card).getPropertyValue('--spark').trim()) || '#ffa552');
      window.setTimeout(() => window.location.assign(a.href), 320);
    };
    // Coming back with the Back button finds the page as it was left: put it back.
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setLaunch(null);
      document.querySelectorAll('[data-launch]').forEach((n) => n.removeAttribute('data-launch'));
    };
    document.addEventListener('click', onClick);
    window.addEventListener('pageshow', onShow);
    return () => { document.removeEventListener('click', onClick); window.removeEventListener('pageshow', onShow); };
  }, [still]);

  const openFind = () => {
    // Synchronously, so the phone's keyboard comes up with the tap.
    flushSync(() => setFinding(true));
    search.current?.focus();
  };
  const closeFind = () => { setFinding(false); setQuery(''); search.current?.blur(); };

  // "/" finds, the way it does on most directories.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || t.closest('input, textarea')) return;
      e.preventDefault();
      flushSync(() => setFinding(true));
      search.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Cards lean toward a mouse.
  useEffect(() => {
    if (still) return;
    let leaning: HTMLElement | null = null;
    const settle = () => { leaning?.style.removeProperty('--rx'); leaning?.style.removeProperty('--ry'); leaning = null; };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-tilt]') ?? null;
      if (el !== leaning) settle();
      if (!el) return;
      leaning = el;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -6).toFixed(2));
      el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2));
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => { settle(); document.removeEventListener('pointermove', onMove); };
  }, [still]);

  const pick = (f: Filter) => {
    setFilter(f);
    // Bring the top of the list up under the bar, so the change is seen.
    const top = list.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight * 0.6) list.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  };

  /** From the orbit: show everything, then bring that card to the middle of the screen. */
  const jump = (id: string) => {
    flushSync(() => { setFilter('all'); setQuery(''); setFinding(false); });
    document.querySelector(`[data-key="${id}"]`)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  };

  /** Enter in the find box opens the first match, through its own card, so it launches like a tap. */
  const openFirst = () => {
    const card = shown[0] && document.querySelector<HTMLElement>(`[data-key="${shown[0].id}"]`);
    const a = card?.matches('a') ? card : card?.querySelector<HTMLAnchorElement>('a.ln-app-main');
    (a as HTMLElement | null | undefined)?.click();
  };

  const counts: Record<Filter, number> = {
    all: ENTRIES.length,
    apps: ENTRIES.filter((e) => e.shelf === 'apps').length,
    games: ENTRIES.filter((e) => e.shelf === 'games').length,
    more: ENTRIES.filter((e) => e.shelf === 'more').length,
  };

  const hoverProps = (e: Entry) => ({
    onPointerEnter: (ev: ReactPointerEvent) => { if (ev.pointerType === 'mouse') setHover(e.id); },
    onPointerLeave: () => setHover((h) => (h === e.id ? null : h)),
    onFocus: () => setHover(e.id),
    onBlur: () => setHover((h) => (h === e.id ? null : h)),
  });
  const card = (e: Entry) => <Card key={e.id} entry={e} lit={active === e.id} hover={hoverProps(e)} />;

  return (
    <div className="ln" ref={root} style={css({ '--sky': look.accent })}>
      <div className="ln-sky" aria-hidden="true">
        <span className="hero-focus" />
        <HeroSky look={look} still={still} />
      </div>
      <div className="ln-flash" aria-hidden="true" data-on={launch ? '' : undefined} style={css({ '--flash': launch ?? 'transparent' })} />

      <header className="ln-head">
        <div className="ln-hero">
          <ul className="ln-orbit" aria-label="Jump to">
            {ORBITERS.map((o, i) => (
              <li key={o.id} style={css({ '--a': `${(i * 360) / ORBITERS.length}deg`, '--i': i })}>
                <button
                  type="button" className="ln-orbiter" onClick={() => jump(o.id)} aria-label={`Jump to ${o.name}`}
                  data-spark="" data-round={o.round || undefined} data-on={active === o.id || undefined}
                >
                  <img src={o.src} alt="" width="40" height="40" data-px={o.pixel || undefined} />
                </button>
              </li>
            ))}
          </ul>
          <a className="ln-avatar" href={HOME} aria-label="Graydon Wasil, the full site" data-spark="">
            <span className="ln-ring" />
            <GurpyFace still={still} className="ln-gurpy" />
          </a>
        </div>
        <h1 className="ln-name">
          <span className="sr-only">Graydon Wasil</span>
          <span aria-hidden="true"><Split text="Graydon Wasil" /></span>
        </h1>
        <p className="ln-tagline">I build software you’ll want to <em>play with.</em></p>
        <p className="ln-counts">
          <span><b>{COUNTS.apps}</b> apps</span>
          <span><b>{COUNTS.games}</b> games</span>
          <span>iPhone · Android · Web</span>
        </p>
        <nav className="ln-quick" aria-label="Quick links">
          {QUICK.map((l, i) => (
            <a key={l.id} href={l.href} className="ln-quick-btn" data-spark="" style={css({ '--i': i })}>
              <Glyph name={l.id} />
              <span>{l.label}</span>
            </a>
          ))}
        </nav>
      </header>

      <div className="ln-ticker" aria-hidden="true">
        <div className="ln-ticker-run">
          {[0, 1].map((n) => (
            <span key={n}>{ticker().map((t, i) => <span key={i}><i />{t}</span>)}</span>
          ))}
        </div>
      </div>

      <div className="ln-bar" role="search" data-finding={findOpen || undefined}>
        <div className="ln-bar-row">
          <div className="ln-chips" role="group" aria-label="Show" ref={chips}>
            <span className="ln-chip-glow" ref={glow} aria-hidden="true" />
            {(['all', ...SHELVES.map((s) => s.id)] as Filter[]).map((f) => (
              <button
                key={f} type="button" className="ln-chip" aria-pressed={filter === f} data-spark=""
                onClick={() => pick(f)}
              >
                {f === 'all' ? 'All' : SHELVES.find((s) => s.id === f)!.title}
                <span className="ln-chip-n">{counts[f]}</span>
              </button>
            ))}
          </div>
          <button
            type="button" className="ln-find-btn" aria-expanded={findOpen} aria-controls="ln-find-row"
            aria-label={findOpen ? 'Close search' : 'Search'} data-spark=""
            onClick={() => (findOpen ? closeFind() : openFind())}
          >
            <Glyph name={findOpen ? 'close' : 'find'} />
          </button>
        </div>
        <div className="ln-find-row" id="ln-find-row" inert={!findOpen}>
          <label className="ln-find">
            <Glyph name="find" />
            <span className="sr-only">Find a project</span>
            <input
              ref={search} type="search" placeholder="Find an app, a game, anything…" value={query} autoComplete="off" spellCheck={false}
              enterKeyHint="go" onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') closeFind();
                // Enter goes straight to the first match: type "morse", press Enter, you're there.
                if (e.key === 'Enter') openFirst();
              }}
            />
          </label>
        </div>
        <span className="ln-progress" ref={progress} aria-hidden="true" />
      </div>
      <p className="sr-only" aria-live="polite">{narrowed ? `${shown.length} shown` : ''}</p>

      <main className="ln-list" ref={list}>
        {pinned && (
          <section className="ln-shelf ln-pinned" aria-label={PINNED.label}>
            <span className="ln-pin">{PINNED.label}</span>
            {card(pinned)}
          </section>
        )}
        {SHELVES.map((s) => {
          const items = shown.filter((e) => e.shelf === s.id && e !== pinned);
          if (!items.length) return null;
          return (
            <section key={`${s.id}-${filter}`} className="ln-shelf" data-shelf={s.id} aria-labelledby={`ln-${s.id}`}>
              <h2 className="ln-shelf-head" id={`ln-${s.id}`}>
                <span>{s.title}<b className="ln-shelf-n">{items.length}</b></span>
                <small>{s.blurb}</small>
              </h2>
              <div className={`ln-grid ln-grid-${s.id}`}>
                {groups(items).map((g) => (
                  <div key={g.kind} className="ln-group" data-kind={g.kind}>
                    {g.label && <h3 className="ln-group-head">{g.label}</h3>}
                    <div className="ln-group-items">{g.items.map((e) => card(e))}</div>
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
        <a className="ln-home" href={HOME} data-spark="">
          <span>Play with all of it on the full site</span>
          <Glyph name="arrow" />
        </a>
        <p>Graydon Wasil · <a href={HOME}>graydonwasil.com</a></p>
      </footer>
    </div>
  );
}

/** A shelf's items, gathered by kind so games sit in a grid and carts on their own row. */
function groups(items: Entry[]) {
  const order: Array<[Entry['kind'], string]> = [
    ['app', ''], ['couch', ''], ['game', 'Browser games'], ['cart', 'Game Boy Color · plays on my site'], ['row', ''],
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
    case 'couch': return <CouchCard e={entry} lit={lit} hover={hover} />;
    case 'game': return <GameTile e={entry} lit={lit} hover={hover} />;
    case 'cart': return <CartTile e={entry} lit={lit} hover={hover} />;
    default: return <Row e={entry} lit={lit} hover={hover} />;
  }
}

function AppCard({ e, lit, hover }: { e: AppLink; lit: boolean; hover: Record<string, unknown> }) {
  const s = e.stores;
  const order: Array<'ios' | 'android'> = MINE === 'android' ? ['android', 'ios'] : ['ios', 'android'];
  return (
    <article
      className="ln-card ln-app" data-world={e.id} data-key={e.id} data-lit={lit || undefined} data-tilt=""
      style={css({ '--accent': accentOf(e), '--spark': accentOf(e) })} {...hover}
    >
      <a className="ln-app-main" href={e.href} data-spark="">
        <img className="ln-app-icon" src={e.icon} alt="" width="64" height="64" />
        <span className="ln-app-text">
          <span className="ln-app-name">{e.name}</span>
          <span className="ln-app-status">{e.status}</span>
        </span>
        <span className="ln-app-line">{e.line}</span>
      </a>
      <div className="ln-app-acts">
        {s && order.map((p) => s[p] && <Store key={p} platform={p} link={s[p]!} app={e.name} />)}
        <a className="ln-act" href={e.demo} data-spark="">
          Try it here
        </a>
      </div>
      <Motif id={e.id} name={e.name} />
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
  const mine = MINE === p || undefined;
  if (soon) return <span className="ln-store" data-soon="" data-mine={mine} aria-label={`${app} on ${name}: coming soon`}>{body}</span>;
  return (
    <a className="ln-store" href={link.url} data-mine={mine} data-spark=""
      aria-label={`${link.state === 'beta' ? 'Join the beta of' : 'Get'} ${app} on ${name}`}>
      {body}
    </a>
  );
}

/** Each app's world, in one strip along the card's foot, doing the app's one thing while lit. */
function Motif({ id, name }: { id: string; name: string }) {
  let body: ReactNode = null;
  if (id === 'morse') {
    // The app's name, sent in Morse, lit symbol by symbol.
    let n = 0;
    body = [...name.toUpperCase()].map((ch, i) => (
      <span key={i} className="ln-mo-letter">
        {[...(CODE[ch] ?? '')].map((sym, j) => <i key={j} data-sym={sym === '-' ? 'dah' : 'dit'} style={css({ '--n': n++ })} />)}
      </span>
    ));
  } else if (id === 'kilopixel') {
    body = Array.from({ length: 24 }, (_, i) => <i key={i} style={css({ '--n': i })} />);
  } else if (id === 'bitbounce') {
    const lanes = [[0, 4, 8, 11, 12], [2, 6, 10, 14], [0, 7, 8], [3, 5, 13, 15]];
    body = lanes.map((on, l) => (
      <span key={l} className="ln-bb-lane">
        {Array.from({ length: 16 }, (_, i) => <i key={i} data-on={on.includes(i) || undefined} style={css({ '--n': i })} />)}
      </span>
    ));
  } else if (id === 'rhymepage') {
    body = ['write', 'the', 'words,', 'sync', 'the', 'track,', 'hit', 'the', 'line'].map((w, i) => (
      <b key={i} style={css({ '--n': i })}>{w}</b>
    ));
  } else if (id === 'watch-match') {
    body = ['#9fc9e8', '#e9e2d0', '#2c3e66', '#c75a3a', '#f1efe9'].map((c, i) => <i key={i} style={css({ '--c': c })} />);
  }
  return <div className="ln-motif" data-motif={id} aria-hidden="true">{body}</div>;
}

function CouchCard({ e, lit, hover }: { e: CouchLink; lit: boolean; hover: Record<string, unknown> }) {
  return (
    <a
      className="ln-card ln-couch" href={e.href} data-key={e.id} data-lit={lit || undefined} data-tilt="" data-spark=""
      style={css({ '--accent': accentOf(e), '--spark': accentOf(e) })} {...hover}
    >
      <span className="ln-couch-bars" aria-hidden="true"><i /><i /><i /><i /></span>
      <span className="ln-couch-top">
        <img src={e.icon} alt="" width="44" height="44" />
        <span className="ln-couch-title">
          <span className="ln-couch-name">COUCH<b>·</b>OS</span>
          <span className="ln-couch-kind">Living-room party console</span>
        </span>
      </span>
      <span className="ln-couch-line">{e.line}</span>
      <span className="ln-couch-reel" aria-hidden="true">
        <span className="ln-couch-run">
          {[0, 1].map((n) => e.covers.map((c) => (
            <img key={`${n}-${c.id}`} src={c.src} alt="" width="140" height="81" loading="lazy" decoding="async" style={css({ '--c': c.colour })} />
          )))}
        </span>
      </span>
    </a>
  );
}

function GameTile({ e, lit, hover }: { e: GameLink; lit: boolean; hover: Record<string, unknown> }) {
  return (
    <a
      className="ln-card ln-game" href={e.href} data-key={e.id} data-lit={lit || undefined} data-tilt="" data-spark=""
      style={css({ '--bg': e.theme.bg, '--a': e.theme.a, '--b': e.theme.b, '--spark': e.theme.a })} {...hover}
    >
      <span className="ln-game-art">
        <img src={e.thumb} alt="" width="240" height="150" loading="lazy" decoding="async" />
      </span>
      {e.sprite && <img className="ln-game-sprite" src={e.sprite} alt="" width="56" height="56" loading="lazy" data-px={e.pixel || undefined} />}
      <span className="ln-game-name">{e.name}</span>
      <span className="ln-game-tag">{e.tag}</span>
    </a>
  );
}

function CartTile({ e, lit, hover }: { e: CartLink; lit: boolean; hover: Record<string, unknown> }) {
  return (
    <a
      className="ln-card ln-cart" href={e.href} data-key={e.id} data-lit={lit || undefined} data-spark=""
      style={css({ '--c': e.colour, '--ink': e.ink, '--spark': e.colour })} aria-label={`${e.name}, a Game Boy Color ${e.genre.toLowerCase()}: play it on graydonwasil.com`}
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
      className="ln-card ln-row" href={e.href} data-key={e.id} data-lit={lit || undefined} data-tilt="" data-spark=""
      data-row={e.id} style={css({ '--accent': accentOf(e), '--spark': accentOf(e) })} {...hover}
    >
      <span className="ln-row-mark">
        {typeof e.mark === 'string' ? <img src={e.mark} alt="" loading="lazy" /> : <Glyph name={e.mark.glyph} />}
      </span>
      <span className="ln-row-text">
        <span className="ln-row-name">{e.name}</span>
        <span className="ln-row-line">{e.line}</span>
      </span>
      <span className="ln-row-label">{e.label}</span>
      <Glyph name="arrow" />
    </a>
  );
}

/** The page's own small line icons. */
function Glyph({ name }: { name: string }) {
  const p = { className: `ln-glyph ln-glyph-${name}`, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false } as const;
  switch (name) {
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
    case 'play':
      return <svg {...p}><rect x="2.5" y="5" width="19" height="14" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M10 9v6l5-3Z" fill="currentColor" /></svg>;
    case 'mail':
      return <svg {...p}><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
    case 'site':
      return <svg {...p}><rect x="6" y="2" width="12" height="20" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M10.5 18.5h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
    case 'lab':
      return <svg {...p}><path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M7.5 15h9" stroke="currentColor" strokeWidth="2" /></svg>;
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
