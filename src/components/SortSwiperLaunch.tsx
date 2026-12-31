import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { SORTSWIPER } from '../data/site';
import { burst } from '../lib/juice';
import { useInView } from '../lib/useInView';
import { useReveal } from '../lib/useReveal';
import type { Shot } from '../vendor/sortswiper/art';
import { SoonCopy } from './SoonCopy';
import { Folder } from './sortswiper/Folder';
import { FOLDERS, ROLL } from './sortswiper/folders';

/* SortSwiper, played as what it is: a mess of photos and five folders to put it in. Drag one onto a
 * folder and it tips open and swallows it. (On a phone, hold a photo for a moment or pull it sideways
 * and it lifts, so a thumb on its way down the page still scrolls.) Or tap a photo, then a folder.
 * Until the visitor touches it, a ghost of a thumb tidies up by itself. */

/** Where the photos lie: across, down (percent of the table), turn. The pile is dealt over these. */
const SPOTS: Array<[number, number, number]> = [
  [15, 25, -9], [38, 19, 6], [63, 24, -5], [85, 22, 10],
  [24, 50, 12], [49, 46, -7], [74, 51, 8], [90, 62, -12],
  [11, 73, 7], [35, 76, -11], [60, 75, 9], [79, 79, -4],
];
/** A finger on a photo this long lifts it. */
const HOLD_MS = 170;
const DEMO_NEXT_MS = 620;
const POP = 'cubic-bezier(0.2, 1.4, 0.4, 1)';

/** What a drop is called: where it belongs, or not. */
function remark(shot: Shot, folder: string) {
  const what = shot.label.charAt(0).toUpperCase() + shot.label.slice(1);
  if (shot.fit === folder) return `${what}. ${folder}.`;
  if (folder === 'Trash') return `${what}. Gone.`;
  return `${what}, in ${folder}. Sure.`;
}

export function SortSwiperLaunch({ still }: { still: boolean }) {
  const titleRef = useReveal<HTMLHeadingElement>();
  const [tableRef, visible] = useInView<HTMLDivElement>('-20% 0px');
  /** Which folder each photo went into, in the order they went. */
  const [filed, setFiled] = useState<Array<{ id: string; folder: string }>>([]);
  /** Which mess this is: each one is dealt differently. */
  const [mess, setMess] = useState(0);
  /** The pile's order, the photo on top last. */
  const [order, setOrder] = useState(() => ROLL.map((s) => s.id));
  const [picked, setPicked] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [auto, setAuto] = useState(!still);
  const thumbRef = useRef<HTMLElement>(null);
  const drag = useRef<{ id: string; el: HTMLElement; x: number; y: number; lifted: boolean; timer: number; mouse: boolean; moved: boolean } | null>(null);

  const pile = order.filter((id) => !filed.some((f) => f.id === id));
  const done = pile.length === 0;
  const last = filed[filed.length - 1];
  const holding = (name: string) => filed.filter((f) => f.folder === name).map((f) => ROLL.find((s) => s.id === f.id)!);

  const photo = useCallback((id: string) => tableRef.current?.querySelector<HTMLElement>(`[data-photo="${id}"]`) ?? null, [tableRef]);
  const folderEl = useCallback((name: string) => tableRef.current?.querySelector<HTMLElement>(`[data-folder="${name}"]`) ?? null, [tableRef]);

  /** Into the folder: it shrinks down behind the front, and the folder gulps. */
  const file = useCallback(async (id: string, name: string) => {
    const el = photo(id);
    const to = folderEl(name);
    setPicked(null);
    setHeld(null);
    if (el && to && !still) {
      const a = el.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      const [tx = 0, ty = 0] = (el.style.translate || '0px 0px').split(' ').map(parseFloat);
      const x = tx + b.left + b.width / 2 - (a.left + a.width / 2);
      const y = ty + b.top + b.height * 0.42 - (a.top + a.height / 2);
      setOver(name);
      await el.animate([{ translate: `${x}px ${y}px`, scale: 0.16, rotate: '0deg' }], { duration: 260, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)', fill: 'forwards' }).finished.catch(() => {});
      to.animate([{ scale: '1.12 0.82' }, { scale: '0.95 1.08' }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
      const spec = FOLDERS.find((f) => f.name === name)!;
      burst(b.left + b.width / 2, b.top + b.height * 0.3, [spec.colour, '#ffffff'], 9, 0.7);
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12);
    }
    setOver(null);
    setFiled((f) => (f.some((x) => x.id === id) ? f : [...f, { id, folder: name }]));
  }, [photo, folderEl, still]);

  const deal = useCallback(() => {
    setFiled([]);
    setPicked(null);
    setMess((m) => m + 1);
    // Each mess lands in a new order.
    setOrder((o) => { const next = [...o]; for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; } return next; });
  }, []);
  const undo = () => { setAuto(false); setFiled((f) => f.slice(0, -1)); };

  // Until someone touches it, a thumb tidies up: it lifts the photo on top, carries it to where it belongs, lets go.
  const demo = auto && visible;
  const topId = pile[pile.length - 1];
  useEffect(() => {
    if (!demo) return;
    let alive = true;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { timers.push(window.setTimeout(r, ms)); });
    const thumb = thumbRef.current;
    let moving: Animation[] = [];
    void (async () => {
      if (!topId) {
        await wait(2600);
        if (alive) deal();
        return;
      }
      await wait(DEMO_NEXT_MS);
      const el = photo(topId);
      const shot = ROLL.find((s) => s.id === topId)!;
      const to = folderEl(shot.fit);
      const table = tableRef.current;
      if (!alive || !el || !to || !table || !thumb) return;
      const t = table.getBoundingClientRect();
      const a = el.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      const from = { x: a.left + a.width / 2 - t.left, y: a.top + a.height * 0.62 - t.top };
      thumb.dataset.show = '';
      thumb.style.translate = `${from.x}px ${from.y}px`;
      await wait(380);
      if (!alive) return;
      thumb.dataset.press = '';
      setHeld(topId);
      await wait(180);
      if (!alive) return;
      const dx = b.left + b.width / 2 - (a.left + a.width / 2);
      const dy = b.top - b.height * 0.1 - (a.top + a.height / 2);
      const easing = 'cubic-bezier(0.5, 0, 0.2, 1)';
      const arc = (x: number, y: number) => [`${x}px ${y}px`, `${x + dx * 0.4}px ${y + dy * 0.25 - 14}px`, `${x + dx}px ${y + dy}px`];
      moving = [
        el.animate({ translate: arc(0, 0) }, { duration: 620, easing, fill: 'forwards' }),
        thumb.animate({ translate: arc(from.x, from.y) }, { duration: 620, easing, fill: 'forwards' }),
      ];
      await wait(440);
      if (!alive) return;
      setOver(shot.fit);
      await wait(200);
      if (!alive) return;
      el.style.translate = `${dx}px ${dy}px`;
      moving[0].cancel();
      delete thumb.dataset.press;
      delete thumb.dataset.show;
      await file(topId, shot.fit);
      moving[1].cancel();
    })();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      moving.forEach((m) => m.cancel());
      if (thumb) { delete thumb.dataset.show; delete thumb.dataset.press; }
      const el = topId ? photo(topId) : null;
      if (el && !el.getAnimations().length) el.style.translate = '';
      setHeld(null);
      setOver(null);
    };
  }, [demo, topId, mess, deal, file, photo, folderEl, tableRef]);

  /* A photo in hand. */
  const lift = () => {
    const d = drag.current;
    if (!d || d.lifted) return;
    d.lifted = true;
    setHeld(d.id);
    setPicked(null);
    setOrder((o) => [...o.filter((x) => x !== d.id), d.id]);
    if (!d.mouse) navigator.vibrate?.(8);
  };
  const under = (x: number, y: number) => FOLDERS.find((f) => {
    const r = folderEl(f.name)?.getBoundingClientRect();
    return r && x > r.left - 4 && x < r.right + 4 && y > r.top - 26 && y < r.bottom + 20;
  })?.name ?? null;
  const onDown = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0 || drag.current) return;
    setAuto(false);
    const mouse = e.pointerType === 'mouse';
    const el = e.currentTarget;
    try { el.setPointerCapture(e.pointerId); } catch { /* it still drags while the pointer stays on it */ }
    drag.current = { id, el, x: e.clientX, y: e.clientY, lifted: false, moved: false, mouse, timer: mouse ? 0 : window.setTimeout(lift, HOLD_MS) };
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.lifted && (d.mouse ? Math.hypot(dx, dy) > 4 : Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy))) { clearTimeout(d.timer); lift(); }
    if (!d.lifted) return;
    if (Math.hypot(dx, dy) > 4) d.moved = true;
    d.el.style.translate = `${dx}px ${dy}px`;
    setOver(under(e.clientX, e.clientY));
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    clearTimeout(d.timer);
    const at = d.lifted && e.type === 'pointerup' ? under(e.clientX, e.clientY) : null;
    if (at) void file(d.id, at);
    else {
      // Let go anywhere else and it drops back where it lay.
      if (d.moved && !still) d.el.animate([{ translate: d.el.style.translate }, { translate: '0px 0px' }], { duration: 380, easing: POP });
      d.el.style.translate = '';
      setHeld(null);
      setOver(null);
    }
    // (The click that follows a drag is not a pick.)
    window.setTimeout(() => { drag.current = null; }, 0);
  };
  const pickPhoto = (id: string) => {
    setAuto(false);
    if (drag.current?.moved) return;
    setPicked((p) => (p === id ? null : id));
  };
  const pickFolder = (name: string) => {
    setAuto(false);
    const id = picked ?? topId;
    if (id) void file(id, name);
  };
  // While a photo is in a finger, the page holds still.
  useEffect(() => {
    const el = tableRef.current;
    const hold = (e: TouchEvent) => { if (drag.current?.lifted) e.preventDefault(); };
    el?.addEventListener('touchmove', hold, { passive: false });
    return () => el?.removeEventListener('touchmove', hold);
  }, [tableRef]);

  return (
    <section className="world world-ss" id="sortswiper" aria-labelledby="ss-title" data-soon="">
      {/* The top edge: folder tabs, sticking up out of the drawer. */}
      <div className="ss-edge" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => {
          const f = FOLDERS[i % 5];
          return <i key={i} style={{ '--c': f.colour, '--i': i } as CSSProperties}>{f.name}</i>;
        })}
      </div>

      <div className="ss-grid">
        <div className="ss-table" ref={tableRef} data-held={held ? '' : undefined}>
          <div className="ss-pile" role="group" aria-label="A messy camera roll. Pick a photo, then a folder.">
            {ROLL.map((s, home) => {
              const z = order.indexOf(s.id);
              if (!pile.includes(s.id)) return null;
              // (A photo keeps its spot when it is brought to the top.)
              const [x, y, turn] = SPOTS[(home * 5 + mess * 7) % SPOTS.length];
              return (
                <button
                  key={`${s.id}-${mess}`}
                  type="button"
                  className="ss-photo"
                  data-photo={s.id}
                  data-held={held === s.id || undefined}
                  aria-pressed={picked === s.id}
                  aria-label={s.label}
                  style={{ left: `${x}%`, top: `${y}%`, zIndex: held === s.id ? 40 : z + 1, '--turn': `${turn}deg`, '--w': Math.sqrt(s.w / s.h), '--r': s.w / s.h, '--i': home } as CSSProperties}
                  onPointerDown={(e) => onDown(e, s.id)}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  onClick={() => pickPhoto(s.id)}
                >
                  <img src={s.src} alt="" draggable={false} />
                </button>
              );
            })}
            {done && (
              <div className="ss-done">
                <strong>Sorted.</strong>
                <button type="button" className="ss-btn" onClick={() => { setAuto(false); deal(); }}>Make another mess</button>
              </div>
            )}
          </div>
          <div className="ss-dock" role="group" aria-label="Folders">
            {FOLDERS.map((f) => <Folder key={f.name} spec={f} holding={holding(f.name)} open={over === f.name} onPress={() => pickFolder(f.name)} />)}
          </div>
          <div className="ss-foot">
            <p className="ss-say" key={last?.id ?? 'none'} aria-live={auto ? 'off' : 'polite'}>
              {last ? remark(ROLL.find((s) => s.id === last.id)!, last.folder) : 'Drag one into a folder.'}
            </p>
            <button type="button" className="ss-undo" onClick={undo} disabled={!last}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 4 9l5 5M4.500 9H14a6 6 0 0 1 0 12H8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Undo
            </button>
          </div>
          <i className="ss-thumb" ref={thumbRef} aria-hidden="true" />
        </div>

        <SoonCopy
          id="sortswiper"
          needs={SORTSWIPER.needs}
          title={(
            <h2 className="ss-title" id="ss-title" ref={titleRef}>
              <span>Sort your </span><span>camera roll </span><em>with one thumb.</em>
            </h2>
          )}
          lede={<>Swipe through photos and files. Drag each one down into a folder. <b>Go on, clean this up.</b></>}
          facts={[<><b>Photos</b> and any file</>, <><b>Grab a bunch</b> at once</>, <><b>Undo</b> anything</>]}
          note={<span className="only-wide">Name your folders, color them, and stretch your favorites.</span>}
          siteWords="See all of it"
        />
      </div>
    </section>
  );
}
