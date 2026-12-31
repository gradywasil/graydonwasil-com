// Runs the game. assets/dozer.wasm is the app's own rules and drawing code; this file only talks to it.

/** Starts the game from a Response, a promise of one, or raw bytes. */
export async function wake(source) {
  let memory;
  const view = () => new DataView(memory.buffer);
  // The few things Swift's runtime expects of an operating system. It never opens a file or a connection.
  const system = {
    args_get: () => 0, environ_get: () => 0,
    args_sizes_get: (a, b) => { view().setUint32(a, 0, true); view().setUint32(b, 0, true); return 0; },
    environ_sizes_get: (a, b) => { view().setUint32(a, 0, true); view().setUint32(b, 0, true); return 0; },
    fd_close: () => 0, fd_read: () => 8, fd_seek: () => 8, path_open: () => 8,
    fd_fdstat_get: () => 8, fd_prestat_get: () => 8, fd_prestat_dir_name: () => 8,
    fd_write: (fd, iovs, count, written) => {
      let n = 0, said = '';
      for (let i = 0; i < count; i++) {
        const at = view().getUint32(iovs + i * 8, true), size = view().getUint32(iovs + i * 8 + 4, true);
        said += new TextDecoder().decode(new Uint8Array(memory.buffer, at, size)); n += size;
      }
      view().setUint32(written, n, true);
      if (said.trim()) console.warn('dozer:', said.trim());
      return 0;
    },
    random_get: (at, size) => { crypto.getRandomValues(new Uint8Array(memory.buffer, at, size)); return 0; },
    proc_exit: code => { throw new Error('dozer stopped: ' + code); },
    clock_time_get: (id, precision, at) => { view().setBigUint64(at, BigInt(Date.now()) * 1000000n, true); return 0; },
  };
  const imports = { wasi_snapshot_preview1: system };
  source = await source;
  let instance;
  if (typeof Response !== 'undefined' && source instanceof Response) {
    if (!source.ok) throw new Error('no game file');
    const right = (source.headers.get('content-type') || '').startsWith('application/wasm');
    ({ instance } = right ? await WebAssembly.instantiateStreaming(source, imports) : await WebAssembly.instantiate(await source.arrayBuffer(), imports));
  } else ({ instance } = await WebAssembly.instantiate(source, imports));
  const x = instance.exports;
  memory = x.memory;
  x._initialize();

  const words = n => JSON.parse(new TextDecoder().decode(new Uint8Array(memory.buffer, x.words_at(), n)));
  const pixels = (at, w, h) => new ImageData(new Uint8ClampedArray(memory.buffer, at, w * h * 4), w, h);
  const rules = words(x.tell_rules());
  const worlds = [];

  return {
    rules,
    world: i => worlds[i] ??= words(x.tell_world(i)),
    /** `cells`: quarter hours from 10 pm. 0 up, 1 awake, 2 REM, 3 core, 4 deep. */
    score(cells) { new Uint8Array(memory.buffer, x.input_at(), cells.length).set(cells); return words(x.score_night(cells.length)); },
    plan: (zone, seed, hours = 15) => x.plan_day(zone, seed, hours),
    drop: day => x.drop_day(day),
    totals: day => words(x.day_totals(day)),
    fight: (day, kind, nth = 0) => words(x.find_fight(day, kind, nth)),
    moment: (day, what, from = 0) => x.find_moment(day, what, from),
    now: (day, t, world) => words(x.day_now(day, t, world)),
    feed: (day, t, world, count = 4) => words(x.day_feed(day, t, world, count)),

    /** A living view of him, up to 400 by 208 art pixels, drawn onto `canvas`. */
    scene(canvas, w, h) {
      const id = x.new_scene(w, h), ctx = canvas.getContext('2d', { alpha: false });
      const s = { w: Math.min(400, w), h: Math.min(208, h), id, canvas, ctx };
      canvas.width = s.w; canvas.height = s.h;
      s.resize = (w, h) => {
        w = Math.min(400, w); h = Math.min(208, h);
        if (w === s.w && h === s.h) return;
        x.resize_scene(id, w, h); canvas.width = s.w = w; canvas.height = s.h = h;
      };
      s.dress = ({ world = 0, hour = -1, pet = -1, home = 0, tucked = false }) => x.dress_scene(id, world, hour, pet, home, +tucked);
      const show = at => ctx.putImageData(pixels(at, s.w, s.h), 0, 0);
      s.day = (day, t, clock) => show(x.draw_day(id, day, t, clock));
      s.home = (doing, before, t, clock) => show(x.draw_home(id, doing, before, t, clock));
      return s;
    },
    /** One creature mid-move, on the game's 200 by 160 stage. */
    foe: (kind, world, t, walk = -1, attack = 0, hurt = 0) => pixels(x.draw_foe(kind, world, t, walk, attack, hurt), 200, 160),
    picture(what, index, world) {
      const at = x.draw_picture(what, index, world), w = x.picture_width(), h = x.picture_height();
      return pixels(at, w, h);
    },
  };
}
export const PIC = { creature: 0, shadow: 1, find: 2, pet: 3, furniture: 4, icon: 5, gear: 6, relic: 7, hero: 8, asleep: 9, scenery: 10, backdrop: 11, panel: 12, plate: 13, well: 14, wellLit: 15, window: 16, bar: 17, lid: 18, button: 19, buttonDown: 20, dial: 21 };
