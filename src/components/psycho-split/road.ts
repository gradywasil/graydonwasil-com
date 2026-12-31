import roadUrl from '../../assets/psycho-split/road.json?url';
import filmSrc from '../../assets/psycho-split/stairs.mp4';
import posterSrc from '../../assets/psycho-split/stairs.webp';
import youSrc from '../../assets/psycho-split/you.webp';
import { filmUrl } from '../../lib/film';

/* A stretch of Psycho Split. The stairs are real footage of the game, the same run in both of its worlds
 * side by side in one film, so the page can show either, or one through a hole in the other. What stands
 * on them is drawn on top, at places the game itself wrote down while it was filmed (road.json). Ported
 * from the game's own site, psychosplit.arrangedgodly.com, to a plain canvas.
 *
 * Left alone it runs itself and never trips. `run()` hands it over: posts to dodge, bars to jump, doors
 * that are full in one world and empty in the other. One hit splits you; catch both gold halves to be
 * whole again. A second is the end. */

export type World = 0 | 1;
export type Way = 'left' | 'right' | 'up' | 'down';
export type Trap = 'post' | 'bar' | 'door';
export interface RoadEvents {
  /** The lids have started to close. */
  onBlink?: () => void;
  onWorld?: (w: World) => void;
  onScore?: (points: number, times: number) => void;
  /** A word about what is coming, or '' when there is nothing to say. */
  onTell?: (text: string) => void;
  onOver?: (why: Trap, points: number) => void;
}

const INK = '#140e28';
const CREAM = '#fff5de';
const GOLD = '#ffc23d';
/** How many seconds up the road each column of road.json is, as the game wrote them down. */
const AHEAD = [-0.18, -0.1, 0, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1.0, 1.3, 1.6, 2.0, 2.5, 3.0];
/** The film begins this many seconds into what was filmed. */
const HEAD = 0.8;
export const LID_MS = 130;
const AIR = 0.62;
const HIGH = 1.9;
const SAFE = 1.7;
/** Never more than two changes of light a second. */
const BLINK_GAP = 0.52;
/** Left alone, it keeps its doors (and so its blinks) this far apart. */
const DEMO_DOORS = 4.4;
/** The runner's sheet: 13 columns, three rows for each world. Frames 0 to 14 run, 15 to 38 jump. */
const YOU = { w: 147, h: 203, foot: 168, metre: 70.5, cols: 13 };

const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (n: number) => Math.floor(Math.random() * n);

interface Thing { kind: Trap | 'eye' | 'gold'; t: number; lane: number; up?: number; full?: World[]; gone?: boolean }
interface Spark { x: number; y: number; vx: number; vy: number; r: number; spin: number; t: number; colour: string; shape: number }
interface Spot { x: number; y: number; side: number; metre: number }

export class Road {
  world: World;
  private c: CanvasRenderingContext2D;
  private video = document.createElement('video');
  private poster = new Image();
  private you = new Image();
  private rows: number[][] | null = null;
  private W = 1;
  private H = 1;
  private map = [0, 0, 1, 1];
  private raf = 0;
  private last = 0;
  private time = 0;
  private ro: ResizeObserver;
  private alive = true;
  private playing = false;
  private dead = false;
  private clock = 0;
  private rate = 1;
  private slow = 1;
  private next = 1.4;
  private count = 0;
  private things: Thing[] = [];
  private sparks: Spark[] = [];
  private lane = 0;
  private from = 0;
  private x = 0;
  private laneAt = -9;
  private jumpAt = -9;
  private lid = -1;
  private blinkAt = -9;
  private doorAt = -9;
  private whole = true;
  private halves = 0;
  private hitAt = -9;
  private goldAt = 0;
  private joined = -9;
  private points = 0;
  private eyes = 0;
  private stride = 0;
  private pan = 0;
  private taught = new Set<Trap>();
  private told = '';
  private timers: number[] = [];

  private canvas: HTMLCanvasElement;
  private on: RoadEvents;
  /** Motion is reduced: it holds still until it is asked to run, and blinks without the lids. */
  private still: boolean;

  constructor(canvas: HTMLCanvasElement, { world = 0, still = false, ...on }: { world?: World; still?: boolean } & RoadEvents) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d')!;
    this.world = world;
    this.still = still;
    this.on = on;
    const again = () => this.refresh();
    this.poster.onload = again;
    this.you.onload = again;
    this.poster.src = posterSrc;
    this.you.src = youSrc;
    void fetch(roadUrl).then((r) => r.json()).then((rows: number[][]) => { this.rows = rows; again(); }, () => {});
    Object.assign(this.video, { muted: true, loop: true, playsInline: true });
    this.video.setAttribute('playsinline', '');
    // (Without the film the poster stays, and the run still works.)
    void filmUrl(filmSrc).then((url) => {
      if (!this.alive) return;
      this.video.src = url;
      if (this.raf) this.play();
    }, () => {});
    this.ro = new ResizeObserver(() => { this.fit(); this.refresh(); });
    this.ro.observe(canvas);
    this.fit();
  }

  /* ------------------------------------------------------------- outside */

  start() {
    if (this.raf || !this.alive) return;
    if (this.still && !this.playing) { this.refresh(); return; }
    this.last = performance.now();
    this.play();
    const loop = (now: number) => {
      const dt = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      this.tick(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.video.pause();
  }

  dispose() {
    this.alive = false;
    this.stop();
    this.ro.disconnect();
    this.timers.forEach(clearTimeout);
    this.video.removeAttribute('src');
    this.video.load();
  }

  run() {
    this.reset();
    this.playing = true;
    this.next = 1.6;
    this.taught.clear();
    this.on.onScore?.(0, 1);
    this.start();
  }

  /** Back to running by itself (or, with motion reduced, to holding still). */
  leave() {
    if (!this.playing) return;
    this.reset();
    this.playing = false;
    this.video.playbackRate = 1;
    if (this.still) { this.stop(); this.refresh(); }
  }

  press(way: Way) {
    if (this.dead) return;
    if (way === 'down') { this.blink(); return; }
    if (this.playing) this.move(way);
  }

  blink() {
    if (this.lid >= 0 || this.dead || performance.now() / 1000 - this.blinkAt < BLINK_GAP) return;
    this.blinkAt = performance.now() / 1000;
    if (this.still || !this.raf) { this.turn(); this.refresh(); return; }
    this.lid = 0;
    this.on.onBlink?.();
  }

  /* --------------------------------------------------------------- inside */

  private reset() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.dead = false;
    this.whole = true;
    this.clock = 0;
    this.rate = 1;
    this.slow = 1;
    this.next = 1.4;
    this.count = 0;
    this.things = [];
    this.sparks = [];
    this.lane = this.from = this.x = 0;
    this.laneAt = this.jumpAt = this.hitAt = this.joined = this.doorAt = -9;
    this.halves = this.points = this.eyes = this.goldAt = 0;
    this.tell('');
  }

  private play() { if (this.video.src) this.video.play().catch(() => {}); }
  private turn() { this.world = this.world ? 0 : 1; this.on.onWorld?.(this.world); }
  private refresh() { if (this.alive && !this.raf) this.draw(0); }
  private tell(text: string) { if (text !== this.told) { this.told = text; this.on.onTell?.(text); } }
  private later(fn: () => void, ms: number) { this.timers.push(window.setTimeout(fn, ms)); }
  private get times() { return Math.min(1 + Math.floor(this.eyes / 12), 9); }
  private get height() { const t = (this.clock - this.jumpAt) / AIR; return t >= 0 && t < 1 ? 4 * HIGH * t * (1 - t) : 0; }

  private fit() {
    const { canvas } = this;
    this.W = canvas.clientWidth || 1;
    this.H = canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(this.W * dpr);
    canvas.height = Math.round(this.H * dpr);
    const aspect = this.W / this.H;
    const own = 640 / 1386;
    let w = 1 / 1.07;
    let h = 1 / 1.07;
    if (aspect > own) h *= own / aspect; else w *= aspect / own;
    this.map = [(1 - w) / 2, (1 - h) * 0.62, w, h];
  }

  private move(way: Way) {
    if (way === 'up') {
      if (this.clock - this.jumpAt >= AIR * 0.8) this.jumpAt = this.clock;
      return;
    }
    const to = clamp(this.lane + (way === 'left' ? -1 : 1), -1, 1);
    if (to === this.lane) return;
    this.from = this.x;
    this.lane = to;
    this.laneAt = this.clock;
  }

  /** Where in the picture something is that is so many seconds up the road, in one of its three lanes. */
  private where(ahead: number, lane: number): Spot | null {
    const { rows, map, W, H } = this;
    if (!rows) return null;
    const up = ahead + 0.24;
    const f = (this.video.currentTime + HEAD) * 5;
    const i = clamp(Math.floor(f), 0, rows.length - 2);
    const t = clamp(f - i);
    let j = 0;
    while (j < AHEAD.length - 2 && AHEAD[j + 1] < up) j++;
    const s = (up - AHEAD[j]) / (AHEAD[j + 1] - AHEAD[j]);
    const read = (k: number) => lerp(lerp(rows[i][j * 4 + k], rows[i][j * 4 + 4 + k], s), lerp(rows[i + 1][j * 4 + k], rows[i + 1][j * 4 + 4 + k], s), t) / 10000;
    const side = read(1);
    return {
      x: ((read(2) + side * lane - map[0] - this.pan) / map[2]) * W,
      y: ((read(0) - map[1]) / map[3]) * H,
      side: (side / map[2]) * W,
      metre: (read(3) / map[3]) * H,
    };
  }

  /** What comes up the road: first one of each by itself, then anything, closer and closer together. */
  private build() {
    while (this.next < this.clock + 3) {
      const t = this.next;
      const n = this.count++;
      const put = (kind: Thing['kind'], lane: number, more?: Partial<Thing>) => this.things.push({ kind, t, lane, ...more });
      if (!this.whole && t > this.goldAt) { put('gold', rnd(3) - 1); this.goldAt = t + 1.9; this.next += 0.9; continue; }
      let kind = (['coins', 'post', 'bar', 'door'] as const)[n] ?? (['post', 'post', 'bar', 'door', 'door', 'coins'] as const)[rnd(6)];
      if (kind === 'door' && !this.playing && t - this.doorAt < DEMO_DOORS) kind = 'post';
      if (kind === 'coins') {
        const lane = n ? rnd(3) - 1 : 0;
        for (let i = 0; i < 5; i++) put('eye', lane, { t: t + i * 0.17 });
      } else if (kind === 'post') {
        const free = n === 1 ? rnd(2) * 2 - 1 : rnd(3) - 1;
        for (const lane of [-1, 0, 1]) if (lane !== free && (n > 7 || lane === 0 || rnd(2))) put('post', lane);
        for (let i = -1; i < 2; i++) put('eye', free, { t: t + i * 0.17 });
      } else if (kind === 'bar') {
        put('bar', 0);
        put('eye', rnd(3) - 1, { up: 1.7 });
      } else {
        // Every arch is empty in one world and full in the other. One row never asks for more than a blink.
        const now = (n === 3 || !this.playing ? this.world : rnd(2)) as World;
        const other = (now ? 0 : 1) as World;
        put('door', 0, { full: n === 3 || !this.playing || rnd(3) ? [now, now, now] : [now, other, now] });
        for (let i = 1; i < 4; i++) put('eye', 0, { t: t + i * 0.17 });
        this.doorAt = t;
      }
      this.next += kind === 'coins' ? 1.5 : n < 4 ? 2.6 : this.playing ? lerp(1.75, 1.05, smooth(6, 40, n)) : 1.7;
    }
  }

  /** Nobody is playing: it finds its own way. */
  private drive() {
    const next = this.things.find((x) => x.kind !== 'gold' && !(x.kind === 'eye' && x.up) && x.t > this.clock);
    if (!next) return;
    const left = next.t - this.clock;
    const row = this.things.filter((x) => x.kind === next.kind && x.t === next.t);
    if (next.kind === 'bar') { if (left < 0.3) this.move('up'); return; }
    if (next.kind === 'door') { if (left < 0.7 && next.full![this.lane + 1] === this.world) this.blink(); return; }
    const to = next.kind === 'eye' ? next.lane : [this.lane, 0, -1, 1].find((l) => !row.some((x) => x.lane === l)) ?? 0;
    if (left < 0.75 && to !== this.lane && this.clock - this.laneAt > 0.18) this.move(to < this.lane ? 'left' : 'right');
  }

  private burst(x: number, y: number, n: number, colours: string[], speed: number) {
    if (this.still && !this.playing) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      const v = speed * (0.35 + Math.random() * 0.8);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, r: 2 + Math.random() * 4, spin: Math.random() * 9, t: 0, colour: colours[i % colours.length], shape: i % 3 });
    }
  }

  private hit(kind: Trap) {
    if (!this.playing || this.clock - this.hitAt < SAFE) return;
    this.hitAt = this.clock;
    const at = this.where(0, this.x);
    if (at) this.burst(at.x, at.y - at.metre, 24, ['#ff685b', '#41edd0', CREAM, '#5122a8'], 380);
    navigator.vibrate?.(40);
    this.eyes = 0;
    if (this.whole) {
      this.whole = false;
      this.halves = 0;
      this.goldAt = this.clock + 1.6;
      this.tell('Catch both gold halves!');
      this.later(() => { if (!this.whole) this.tell(''); }, 2600);
    } else {
      this.dead = true;
      this.tell('');
      this.later(() => this.on.onOver?.(kind, Math.floor(this.points)), 850);
    }
  }

  private take(x: Thing) {
    const at = this.where(0, this.x);
    if (!at) return;
    if (x.kind === 'eye') {
      this.eyes++;
      this.points += 10 * this.times;
      this.burst(at.x, at.y - at.metre * (1 + this.height), 5, ['#2f7bea', CREAM, '#41edd0'], 170);
      return;
    }
    this.halves++;
    this.burst(at.x, at.y - at.metre, 12, [GOLD, CREAM], 240);
    if (this.halves < 2) return;
    this.whole = true;
    this.joined = this.clock;
    this.points += 250;
    this.things = this.things.filter((y) => y.kind !== 'gold');
    this.tell('Whole again');
    this.burst(at.x, at.y - at.metre, 34, [GOLD, CREAM, '#ff685b', '#41edd0'], 420);
    this.later(() => { if (this.told === 'Whole again') this.tell(''); }, 1400);
  }

  private tick(dt: number) {
    if (this.lid >= 0) {
      this.lid += dt;
      if (this.lid >= LID_MS / 1000) { this.lid = -1; this.turn(); }
    }
    this.build();
    if (this.playing) {
      // The first of each waits for you, very nearly.
      const first = this.things.find((x) => x.kind in TEACH && !this.taught.has(x.kind as Trap) && x.t > this.clock);
      let slow = 1;
      if (first && !this.dead) {
        const left = first.t - this.clock;
        const kind = first.kind as Trap;
        const safe = kind === 'post' ? !this.things.some((x) => x.kind === 'post' && x.t === first.t && x.lane === this.lane)
          : kind === 'bar' ? this.clock - this.jumpAt < AIR && this.jumpAt + AIR * 0.12 < first.t && this.jumpAt + AIR * 0.88 > first.t
            : this.lid >= 0 || first.full![this.lane + 1] !== this.world;
        if (left < 1.3 && !safe) { this.tell(TEACH[kind]); if (left < (kind === 'bar' ? 0.34 : 0.62)) slow = 0.06; }
        if (safe && left < 1.3) { this.taught.add(kind); this.tell(''); }
      }
      this.slow = lerp(this.slow, slow, 1 - Math.exp(-dt * 16));
      const torn = clamp((this.clock - this.hitAt) / 0.85);
      this.rate = this.dead ? Math.max(this.rate - dt * 2.4, 0) : (1 + 0.62 * smooth(8, 55, this.clock)) * lerp(0.55, 1, torn) * this.slow;
      const speed = clamp(Math.round(this.rate * 20) / 20, 0.0625, 2);
      if (Math.abs(this.video.playbackRate - speed) > 0.04) this.video.playbackRate = speed;
      if (this.dead && this.rate <= 0.02) this.video.pause(); else if (this.video.paused) this.play();
    } else {
      this.drive();
      if (this.video.paused) this.play();
    }
    const step = dt * this.rate;
    const before = this.clock;
    this.clock += step;
    if (!this.dead) this.points += step * 12 * this.times;
    this.x = lerp(this.from, this.lane, smooth(0, 0.15, this.clock - this.laneAt));
    if (!this.dead) {
      for (const x of this.things) {
        if (x.gone) continue;
        const near = Math.abs(this.x - x.lane) < 0.5;
        const passes = x.t > before && x.t <= this.clock;
        if (x.kind === 'eye' || x.kind === 'gold') {
          if (Math.abs(x.t - this.clock) < 0.07 && near && (x.up ? this.height > 0.7 : this.height < 1.5)) { x.gone = true; this.take(x); }
        } else if (x.kind === 'post') { if (Math.abs(x.t - this.clock) < 0.035 && Math.abs(this.x - x.lane) < 0.42) this.hit('post'); }
        else if (x.kind === 'bar') { if (passes && this.height < 0.7) this.hit('bar'); }
        else if (passes && this.lid < 0 && x.full![Math.round(this.x) + 1] === this.world) this.hit('door');
      }
    }
    this.things = this.things.filter((x) => !x.gone && x.t > this.clock - 0.44);
    if (this.playing) this.on.onScore?.(Math.floor(this.points), this.times);
    this.pan = lerp(this.pan, clamp(this.x * 0.03, -0.031, 0.031), 1 - Math.exp(-dt * 8));
    this.draw(dt);
  }

  /* -------------------------------------------------------------- drawing */

  /** The stairs, in one of the worlds. */
  private stairs(w: World) {
    const v = this.video;
    const film = v.readyState >= 2;
    const pic = film ? v : this.poster.complete && this.poster.naturalWidth ? this.poster : null;
    if (!pic) return;
    const pw = (film ? v.videoWidth : this.poster.naturalWidth) / 2;
    const ph = film ? v.videoHeight : this.poster.naturalHeight;
    const [u, y, w0, h0] = this.map;
    // (Kept inside its own half: the other world is right beside it.)
    this.c.drawImage(pic, clamp(u + this.pan, 0.003, 0.997 - w0) * pw + w * pw, y * ph, w0 * pw, h0 * ph, 0, 0, this.W, this.H);
  }

  private through(path: () => void) {
    const { c } = this;
    c.save();
    path();
    c.clip();
    this.stairs(this.world ? 0 : 1);
    c.restore();
  }

  private stripes(x: number, y: number, w: number, h: number, size: number, shift: number) {
    const { c } = this;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = CREAM;
    c.fillRect(x, y, w, h);
    c.fillStyle = INK;
    c.beginPath();
    for (let a = -h - size * 2 + (shift % (size * 2)); a < w + size * 2; a += size * 2) {
      c.moveTo(x + a, y + h);
      c.lineTo(x + a + h, y);
      c.lineTo(x + a + h + size, y);
      c.lineTo(x + a + size, y + h);
    }
    c.fill();
    c.restore();
  }

  private thing(x: Thing) {
    const { c, time } = this;
    const ahead = x.t - this.clock;
    const at = this.where(ahead, x.lane);
    if (!at) return;
    const m = at.metre;
    const seen = smooth(3, 2.75, ahead) * smooth(-0.18, -0.1, ahead + 0.07);
    const line = Math.max(m * 0.055, 1);
    c.globalAlpha = seen;
    if (x.kind === 'eye') {
      const y = at.y - m * ((x.up ?? 0) + 0.85 + 0.08 * Math.sin(time * 4 + x.t * 9));
      drawEye(c, at.x, y, m * 0.42, { turn: 0.75 + 0.25 * Math.cos(time * 2.4 + x.t * 5), lookX: Math.sin(time * 1.7 + x.t), open: Math.sin(time * 1.3 + x.t * 7) > 0.97 ? 0.1 : 1 });
    } else if (x.kind === 'gold') {
      const right = this.halves > 0;
      c.save();
      c.translate(at.x, at.y - m * (0.85 + 0.08 * Math.sin(time * 4 + x.t * 9)));
      for (const [r, colour] of [[0.72, INK], [0.64, CREAM], [0.54, GOLD], [0.2, INK]] as const) {
        c.beginPath();
        c.arc(0, 0, m * r, right ? -Math.PI / 2 : Math.PI / 2, right ? Math.PI / 2 : Math.PI * 1.5);
        c.closePath();
        c.fillStyle = colour;
        c.fill();
      }
      c.restore();
    } else if (x.kind === 'post') {
      const w = m * 1.25;
      const h = m * 2.7;
      const d = m * 0.24;
      c.fillStyle = 'rgba(20,14,40,.35)';
      c.beginPath();
      c.ellipse(at.x, at.y, w * 0.72, m * 0.14, 0, 0, 7);
      c.fill();
      c.fillStyle = INK;
      c.fillRect(at.x - w / 2 - line * 2, at.y - h - line * 2 - d, w + line * 4, h + line * 3 + d);
      c.fillStyle = CREAM;
      c.fillRect(at.x - w / 2 - line, at.y - h - line - d, w + line * 2, d + line);
      this.stripes(at.x - w / 2, at.y - h, w, h, m * 0.3, time * m * 0.35);
      c.lineWidth = line;
      c.strokeStyle = INK;
      c.strokeRect(at.x - w / 2, at.y - h, w, h);
    } else if (x.kind === 'bar') {
      const w = at.side * 3.05;
      const h = m * 0.46;
      const y = at.y - m * 0.78;
      for (const s of [-1, 1]) {
        c.fillStyle = INK;
        c.fillRect(at.x + s * w * 0.46 - m * 0.13, y, m * 0.26, m * 0.8);
        c.fillStyle = CREAM;
        c.fillRect(at.x + s * w * 0.46 - m * 0.07, y, m * 0.14, m * 0.75);
      }
      c.fillStyle = INK;
      c.fillRect(at.x - w / 2 - line * 2, y - line * 2, w + line * 4, h + line * 4);
      this.stripes(at.x - w / 2, y, w, h, m * 0.3, time * m * 0.35);
    } else {
      for (let i = 0; i < 3; i++) {
        const cx = at.x + (i - 1) * at.side;
        const w = at.side * 0.88;
        const h = m * 3.1;
        const r = w / 2;
        const full = x.full![i] === this.world;
        const path = () => { c.beginPath(); c.moveTo(cx - r, at.y); c.lineTo(cx - r, at.y - h + r); c.arc(cx, at.y - h + r, r, Math.PI, 0); c.lineTo(cx + r, at.y); c.closePath(); };
        if (full) {
          this.through(path);
          c.save();
          path();
          c.clip();
          c.globalAlpha = seen * 0.3;
          c.strokeStyle = CREAM;
          c.lineWidth = w * 0.09;
          for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(cx - r + w * (0.18 + k * 0.17), at.y - h * 0.38); c.lineTo(cx - r + w * (0.52 + k * 0.17), at.y - h * 0.9); c.stroke(); }
          c.restore();
          c.globalAlpha = seen;
        }
        path();
        c.lineWidth = line * (full ? 5 : 3.4);
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = line * (full ? 2.6 : 1.5);
        c.strokeStyle = full ? CREAM : this.world ? '#58e0d0' : '#ff7a5c';
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  /** The runner in one of the worlds, or a ragged half of them. x and y are where their feet are. */
  private runner(frame: number, world: World, x: number, y: number, metre: number, side = 0) {
    const { c, you } = this;
    if (!you.complete || !you.naturalWidth) return;
    const k = metre / YOU.metre;
    const f = Math.floor(frame);
    const top = y - YOU.foot * k;
    c.save();
    if (side) {
      c.beginPath();
      c.moveTo(x + side * YOU.w * k, top);
      for (let i = 0; i <= 9; i++) c.lineTo(x + k + (i % 2 ? 3.5 : -3.5) * k, top + (YOU.h * k * i) / 9);
      c.lineTo(x + side * YOU.w * k, top + YOU.h * k);
      c.clip();
    }
    c.drawImage(you, (f % YOU.cols) * YOU.w, (Math.floor(f / YOU.cols) + world * 3) * YOU.h, YOU.w, YOU.h, x - (YOU.w / 2) * k, top, YOU.w * k, YOU.h * k);
    c.restore();
  }

  private drawYou(dt: number) {
    const { c, time } = this;
    const at = this.where(0, this.x);
    if (!at) return;
    const m = at.metre;
    const y = at.y - this.height * m;
    const air = (this.clock - this.jumpAt) / AIR;
    this.stride = (this.stride + dt * 30 * Math.max(this.rate, 0.12)) % 15;
    const frame = air >= 0 && air < 1.18 ? 15 + clamp(air / 1.18) * 23 : this.stride;
    const since = this.clock - this.hitAt;
    const lean = (this.lane - this.x) * 0.3;
    c.fillStyle = this.world ? 'rgba(255,245,222,.16)' : 'rgba(20,14,40,.2)';
    c.beginPath();
    c.ellipse(at.x, at.y + m * 0.05, m * 0.62, m * 0.12, 0, 0, 7);
    c.fill();
    c.save();
    if (this.whole) {
      const glad = clamp(1 - (this.clock - this.joined) / 0.6);
      const pop = 1 + 0.25 * glad * Math.sin(glad * 14);
      c.translate(at.x, y);
      c.rotate(lean);
      c.scale(2 - pop, pop);
      this.runner(frame, this.world, 0, 0, m);
    } else {
      const apart = this.dead ? 0.35 + since * 2.6 : 0.24 + 0.5 * Math.exp(-since * 4) + 0.05 * Math.sin(time * 6);
      const sag = this.dead ? since * since * 5 : 0;
      for (const s of [-1, 1]) {
        c.save();
        c.translate(at.x + s * apart * m, y + sag * m * (s > 0 ? 1 : 0.8));
        c.rotate(lean + s * (this.dead ? since * 2.4 : 0.1 + 0.05 * Math.sin(time * 7 + s)));
        this.runner((frame + (s > 0 ? 7 : 0)) % 15, s > 0 ? (this.world ? 0 : 1) : this.world, 0, 0, m, s);
        c.restore();
      }
      if (!this.dead) {
        // Threads that still hold.
        c.strokeStyle = GOLD;
        c.lineWidth = Math.max(m * 0.03, 1.2);
        c.beginPath();
        for (let i = 0; i < 4; i++) { const h = y - m * (0.7 + i * 0.42); c.moveTo(at.x - apart * m, h); c.quadraticCurveTo(at.x, h + m * 0.14 * Math.sin(time * 9 + i * 2), at.x + apart * m, h); }
        c.stroke();
      }
    }
    c.restore();
  }

  private drawSparks(dt: number) {
    const { c } = this;
    for (const s of this.sparks) {
      s.t += dt;
      s.vy += 700 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const r = s.r * (1 + s.t * 0.4);
      c.save();
      c.globalAlpha = clamp(1.4 - s.t * 1.8);
      c.translate(s.x, s.y);
      c.rotate(s.spin * s.t + s.spin);
      c.beginPath();
      if (s.shape === 0) c.arc(0, 0, r, 0, 7);
      else if (s.shape === 1) c.rect(-r, -r, r * 2, r * 2);
      else for (let i = 0; i < 10; i++) c.lineTo(Math.cos(i * 0.628) * r * (i % 2 ? 0.55 : 1.4), Math.sin(i * 0.628) * r * (i % 2 ? 0.55 : 1.4));
      c.closePath();
      c.fillStyle = s.colour;
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = INK;
      c.stroke();
      c.restore();
    }
    this.sparks = this.sparks.filter((s) => s.t < 0.8);
  }

  /** The lids, made of the world you are going to. When they meet, you are there. */
  private lids() {
    if (this.lid < 0) return;
    const { c, W, H } = this;
    const gap = lerp(0.95, -0.02, clamp((this.lid * 1000) / LID_MS)) * H;
    const edge = (s: number) => { c.moveTo(-6, H / 2 + s * H); c.lineTo(-6, H / 2 + s * gap * 0.44); c.quadraticCurveTo(W / 2, H / 2 + s * gap * 1.56, W + 6, H / 2 + s * gap * 0.44); c.lineTo(W + 6, H / 2 + s * H); c.closePath(); };
    this.through(() => { c.beginPath(); edge(-1); edge(1); });
    for (const [wide, colour] of [[8, INK], [3, CREAM]] as const) {
      c.beginPath();
      edge(-1);
      edge(1);
      c.lineWidth = wide;
      c.strokeStyle = colour;
      c.stroke();
    }
  }

  private draw(dt: number) {
    const { c } = this;
    this.time += dt;
    c.setTransform(this.canvas.width / this.W, 0, 0, this.canvas.height / this.H, 0, 0);
    this.stairs(this.world);
    const far = [...this.things].sort((a, b) => b.t - a.t);
    for (const x of far) if (x.t >= this.clock) this.thing(x);
    this.drawYou(dt);
    for (const x of far) if (x.t < this.clock) this.thing(x);
    this.drawSparks(dt);
    this.lids();
  }
}

const touchy = window.matchMedia('(hover: none)').matches;
const TEACH: Record<Trap, string> = {
  post: touchy ? 'Swipe to the side' : 'Left or right',
  bar: touchy ? 'Swipe up to jump' : 'Up to jump',
  door: touchy ? 'Swipe down to blink' : 'Down to blink',
};

/** A coin of the game: a disc with an eye. `lookX` and `lookY` go from -1 to 1, `open` from 0 to 1. */
function drawEye(c: CanvasRenderingContext2D, x: number, y: number, r: number, { lookX = 0, open = 1, turn = 1 }) {
  c.save();
  c.translate(x, y);
  c.scale(turn, 1);
  for (const [k, colour] of [[1, INK], [0.95, CREAM], [0.86, '#2f7bea']] as const) {
    c.beginPath();
    c.arc(0, 0, r * k, 0, 7);
    c.fillStyle = colour;
    c.fill();
  }
  const W = r * 0.72;
  const H = r * 0.56 * open;
  const almond = () => {
    c.beginPath();
    c.moveTo(-W, 0);
    c.bezierCurveTo(-W * 0.45, -H * 1.35, W * 0.45, -H * 1.35, W, 0);
    c.bezierCurveTo(W * 0.45, H * 1.2, -W * 0.45, H * 1.2, -W, 0);
  };
  if (open > 0.1) {
    almond();
    c.fillStyle = CREAM;
    c.fill();
    c.save();
    almond();
    c.clip();
    for (const [k, colour] of [[0.33, '#2aa5dd'], [0.17, INK]] as const) { c.beginPath(); c.arc(lookX * W * 0.42, 0, r * k, 0, 7); c.fillStyle = colour; c.fill(); }
    c.restore();
  }
  almond();
  c.lineWidth = r * 0.09;
  c.strokeStyle = INK;
  c.stroke();
  c.restore();
}
