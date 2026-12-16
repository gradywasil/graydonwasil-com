// Synced from https://watch.arrangedgodly.com/fitlab.js by scripts/sync-watch-match.py. Do not edit here: change the app's site and sync.
/* eslint-disable */
const root = {};
/*
 * FitLab: Watch Match's outfit-to-watch-face pipeline, ported to the browser.
 *
 * Runs entirely on the visitor's device. Nothing is uploaded.
 *
 *   FitLab.analyze(source, opts?)      -> fit  (same shape as window.WM.fits entries)
 *   FitLab.analyzePixels(rgba, w, h, opts?) -> fit  (pure; usable in Node)
 *   FitLab.recommend(outfit, mode?)    -> { mode, faces, note, score }
 *   FitLab.drawDress(ctx, size, { main, second, dial?, height?, date? })
 *   FitLab.drawMatrix(ctx, w, h, { main, second, dial?, outfit?, date? })
 *   FitLab.catalog / FitLab.catalogAll / FitLab.version
 *
 * Ports of WatchMatchKit: ColorSpace.swift (sRGB <-> OKLab/OKLCH, descriptiveName),
 * ColorClusterer.swift (deterministic OKLab k-means), OutfitAnalyzer.swift (its non-Vision
 * fallbacks: centered crop, border-color removal, white balance, skin ellipsoid, glare),
 * FaceColorCatalog.swift, PaletteEngine.swift, and the two faces the site draws live, from
 * LiveFace*.swift: the Dress, with its sunray finish, baton indices, Dauphine or leaf hands and light
 * play, and the Dot Matrix, with its LED time, seconds rail and equalizer.
 */
(function (root) {
  'use strict';

  // ───────────────────────────── Color space (ColorSpace.swift) ─────────────────────────────

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const linearToSRGB = (c) => { c = clamp(c, 0, 1); return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
  const LIN = new Float64Array(256).map((_, i) => srgbToLinear(i / 255)); // byte -> linear LUT
  const normHue = (h) => { const r = h % 360; return r < 0 ? r + 360 : r; };
  const hueDiff = (a, b) => { const d = Math.abs(normHue(a) - normHue(b)); return Math.min(d, 360 - d); };

  /** Linear-light RGB -> OKLab {L,a,b}. */
  function linToLab(r, g, b) {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return {
      L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    };
  }
  /** sRGB {r,g,b} in 0...1 -> OKLab. */
  const rgbToLab = (c) => linToLab(srgbToLinear(c.r), srgbToLinear(c.g), srgbToLinear(c.b));
  function labToLin(p) {
    const l = Math.pow(p.L + 0.3963377774 * p.a + 0.2158037573 * p.b, 3);
    const m = Math.pow(p.L - 0.1055613458 * p.a - 0.0638541728 * p.b, 3);
    const s = Math.pow(p.L - 0.0894841775 * p.a - 1.2914855480 * p.b, 3);
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ];
  }
  const inGamut = (p) => labToLin(p).every((v) => v >= -1e-4 && v <= 1 + 1e-4);
  const labToRgb = (p) => { const c = labToLin(p); return { r: linearToSRGB(c[0]), g: linearToSRGB(c[1]), b: linearToSRGB(c[2]) }; };
  const labDist = (x, y) => Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b);
  const lch = (c) => { const p = c.L !== undefined ? c : rgbToLab(c); return { L: p.L, C: Math.hypot(p.a, p.b), h: normHue(Math.atan2(p.b, p.a) * 180 / Math.PI) }; };
  const lchToLab = (q) => { const r = q.h * Math.PI / 180; return { L: q.L, a: q.C * Math.cos(r), b: q.C * Math.sin(r) }; };
  /** OKLCH -> sRGB, reducing chroma until it fits (OKLCH.rgbGamutMapped). */
  function lchToRgb(L, C, h) {
    C = Math.max(0, C); h = normHue(h);
    if (inGamut(lchToLab({ L, C, h }))) return labToRgb(lchToLab({ L, C, h }));
    let lo = 0, hi = C;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(lchToLab({ L, C: mid, h }))) lo = mid; else hi = mid; }
    return labToRgb(lchToLab({ L, C: lo, h }));
  }
  function hexToRgb(hex) {
    const v = parseInt(String(hex).replace('#', '').trim(), 16);
    return { r: ((v >> 16) & 255) / 255, g: ((v >> 8) & 255) / 255, b: (v & 255) / 255 };
  }
  const toHex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const rgbCss = (c, a = 1) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
  const luminance = (c) => 0.2126 * srgbToLinear(c.r) + 0.7152 * srgbToLinear(c.g) + 0.0722 * srgbToLinear(c.b);
  const contrastOnBlack = (c) => (luminance(c) + 0.05) / 0.05;
  function temperature(c) {
    const q = lch(c);
    if (q.C < 0.032) return 'neutral';
    return q.h < 120 || q.h >= 330 ? 'warm' : 'cool';
  }

  /** RGB.descriptiveName: the fashion-friendly name the app shows for outfit colors. */
  function colorName(c) {
    const { L: l, C: ch, h } = lch(c);
    if (ch < 0.022) return l < 0.22 ? 'Black' : l < 0.38 ? 'Charcoal' : l < 0.58 ? 'Slate Gray' : l < 0.78 ? 'Silver Gray' : l < 0.9 ? 'Off-White' : 'White';
    if (ch < 0.036) {
      if (h >= 45 && h < 110) return l < 0.35 ? 'Espresso' : l < 0.6 ? 'Taupe' : l < 0.8 ? 'Sand' : 'Cream';
      if (h >= 210 && h < 290) return l < 0.35 ? 'Midnight' : l < 0.62 ? 'Steel' : 'Mist';
      return l < 0.32 ? 'Charcoal' : l > 0.8 ? 'Pearl' : 'Stone';
    }
    const prefix = l < 0.42 ? 'Deep ' : l > 0.8 && ch < 0.14 ? 'Soft ' : ch > 0.19 && l > 0.52 ? 'Vibrant ' : '';
    let f;
    if (h < 18) f = l < 0.48 ? 'Burgundy' : ch < 0.12 ? 'Rose' : 'Crimson';
    else if (h < 38) f = l < 0.44 ? 'Oxblood' : l > 0.74 ? 'Coral' : 'Red';
    else if (h < 64) f = l < 0.48 ? 'Rust' : l < 0.62 && ch < 0.12 ? 'Terracotta' : 'Orange';
    else if (h < 88) f = l < 0.48 ? 'Brown' : ch < 0.11 ? 'Camel' : 'Amber';
    else if (h < 114) f = l < 0.55 ? 'Olive Gold' : ch < 0.1 ? 'Khaki' : 'Yellow';
    else if (h < 138) f = l < 0.5 ? 'Olive' : ch < 0.12 ? 'Sage' : 'Lime';
    else if (h < 168) f = l < 0.44 ? 'Forest Green' : ch < 0.11 ? 'Sage Green' : 'Green';
    else if (h < 198) f = l < 0.5 ? 'Pine' : l > 0.76 ? 'Mint' : 'Teal';
    else if (h < 232) f = l < 0.48 ? 'Deep Teal' : l > 0.74 ? 'Sky Blue' : 'Cyan';
    else if (h < 278) f = l < 0.44 ? 'Navy' : ch < 0.11 ? 'Denim' : 'Blue';
    else if (h < 300) f = l < 0.44 ? 'Indigo' : l > 0.74 ? 'Periwinkle' : 'Cobalt';
    else if (h < 330) f = l < 0.46 ? 'Plum' : l > 0.74 ? 'Lavender' : 'Purple';
    else f = l < 0.48 ? 'Berry' : l > 0.75 ? 'Blush Pink' : 'Pink';
    if (f.startsWith('Deep ') || ['Navy', 'Burgundy', 'Oxblood', 'Espresso', 'Plum'].includes(f)) return prefix === 'Deep ' ? f : prefix + f;
    return prefix + f;
  }

  // ───────────────────────────── Clustering (ColorClusterer.swift) ─────────────────────────────

  /**
   * Deterministic OKLab k-means. `pts` is a flat Float64Array [L,a,b, L,a,b, ...].
   * Returns [{lab, weight}] heaviest first, weights renormalized to 1 (max 5).
   */
  function dominantColors(pts, opt) {
    const { k = 6, minimumWeight = 0.04, mergeDistance = 0.07, maxIterations = 20 } = opt || {};
    const n = pts.length / 3;
    if (!n) return [];
    // Farthest-point init seeded with the point nearest the mean.
    let mL = 0, mA = 0, mB = 0;
    for (let i = 0; i < n; i++) { mL += pts[3 * i]; mA += pts[3 * i + 1]; mB += pts[3 * i + 2]; }
    mL /= n; mA /= n; mB /= n;
    const d2 = (i, L, a, b) => { const x = pts[3 * i] - L, y = pts[3 * i + 1] - a, z = pts[3 * i + 2] - b; return x * x + y * y + z * z; };
    let first = 0, best = Infinity;
    for (let i = 0; i < n; i++) { const d = d2(i, mL, mA, mB); if (d < best) { best = d; first = i; } }
    const C = [[pts[3 * first], pts[3 * first + 1], pts[3 * first + 2]]];
    const minD = new Float64Array(n);
    for (let i = 0; i < n; i++) minD[i] = d2(i, C[0][0], C[0][1], C[0][2]);
    while (C.length < Math.min(k, n)) {
      let far = 0, fd = -1;
      for (let i = 0; i < n; i++) if (minD[i] > fd) { fd = minD[i]; far = i; }
      if (Math.sqrt(fd) <= 1e-6) break;
      const c = [pts[3 * far], pts[3 * far + 1], pts[3 * far + 2]];
      C.push(c);
      for (let i = 0; i < n; i++) minD[i] = Math.min(minD[i], d2(i, c[0], c[1], c[2]));
    }
    const K = C.length, asg = new Int32Array(n);
    for (let it = 0; it < maxIterations; it++) {
      let changed = false;
      const s = new Float64Array(K * 4);
      for (let i = 0; i < n; i++) {
        let bi = 0, bd = Infinity;
        for (let c = 0; c < K; c++) { const d = d2(i, C[c][0], C[c][1], C[c][2]); if (d < bd) { bd = d; bi = c; } }
        if (bi !== asg[i]) { asg[i] = bi; changed = true; }
        s[bi * 4] += pts[3 * i]; s[bi * 4 + 1] += pts[3 * i + 1]; s[bi * 4 + 2] += pts[3 * i + 2]; s[bi * 4 + 3]++;
      }
      for (let c = 0; c < K; c++) if (s[c * 4 + 3]) C[c] = [s[c * 4] / s[c * 4 + 3], s[c * 4 + 1] / s[c * 4 + 3], s[c * 4 + 2] / s[c * 4 + 3]];
      if (!changed) break;
    }
    // Representative color leans toward vivid in-cluster pixels so folds don't go muddy.
    const cw = new Float64Array(K * 5);
    for (let i = 0; i < n; i++) {
      const c = asg[i], a = pts[3 * i + 1], b = pts[3 * i + 2], w = 1 + Math.hypot(a, b) * 2.5;
      cw[c * 5] += pts[3 * i] * w; cw[c * 5 + 1] += a * w; cw[c * 5 + 2] += b * w; cw[c * 5 + 3] += w; cw[c * 5 + 4]++;
    }
    let cl = [];
    for (let c = 0; c < K; c++) if (cw[c * 5 + 4] > 0) {
      const w = cw[c * 5 + 3];
      cl.push({ lab: { L: cw[c * 5] / w, a: cw[c * 5 + 1] / w, b: cw[c * 5 + 2] / w }, weight: cw[c * 5 + 4] / n });
    }
    // Merge near-duplicates, heaviest first.
    cl.sort((x, y) => y.weight - x.weight);
    for (let merged = true; merged;) {
      merged = false;
      outer: for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) {
        if (labDist(cl[i].lab, cl[j].lab) < mergeDistance) {
          const wi = cl[i].weight, wj = cl[j].weight, w = wi + wj, A = cl[i].lab, B = cl[j].lab;
          cl[i] = { lab: { L: (A.L * wi + B.L * wj) / w, a: (A.a * wi + B.a * wj) / w, b: (A.b * wi + B.b * wj) / w }, weight: w };
          cl.splice(j, 1); merged = true; break outer;
        }
      }
    }
    cl = cl.filter((c) => c.weight >= minimumWeight);
    const kept = cl.reduce((s, c) => s + c.weight, 0);
    if (!kept) return [];
    return cl.sort((x, y) => y.weight - x.weight).slice(0, 5).map((c) => ({ lab: c.lab, weight: c.weight / kept }));
  }

  // ───────────────────────────── Outfit analysis (OutfitAnalyzer.swift) ─────────────────────────────

  const WORKING = 512, MAX_SAMPLES = 42000;

  /** Conservative white-balance gains from bright near-neutral pixels (estimateWhiteBalance). */
  function whiteBalance(px, w, h) {
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 128) continue;
      const r = LIN[px[i]], g = LIN[px[i + 1]], b = LIN[px[i + 2]], q = lch(linToLab(r, g, b));
      if (q.L >= 0.62 && q.L <= 0.94 && q.C <= 0.085) { sr += r; sg += g; sb += b; n++; }
    }
    if (n < 40) return { gain: [1, 1, 1], strength: 0 };
    const ar = sr / n, ag = sg / n, ab = sb / n, mean = (ar + ag + ab) / 3;
    if (mean <= 0.05) return { gain: [1, 1, 1], strength: 0 };
    const raw = [mean / Math.max(ar, 0.01), mean / Math.max(ag, 0.01), mean / Math.max(ab, 0.01)];
    return {
      gain: [clamp(1 + (raw[0] - 1) * 0.55, 0.85, 1.18), clamp(1 + (raw[1] - 1) * 0.55, 0.88, 1.14), clamp(1 + (raw[2] - 1) * 0.55, 0.85, 1.18)],
      strength: Math.max(...raw.map((v) => Math.abs(v - 1))),
    };
  }

  /** The same ellipsoid the app uses around a sampled skin tone (lightness is forgiving). */
  const matchesSkin = (p, s) => Math.hypot((p.L - s.L) * 0.45, p.a - s.a, p.b - s.b) < 0.068;
  /** Plausible human skin in OKLab: warm hue, moderate chroma. Used without face detection. */
  const skinLike = (q) => q.L > 0.38 && q.L < 0.9 && q.C > 0.035 && q.C < 0.13 && q.h > 30 && q.h < 80;

  /**
   * Pure pipeline over an RGBA byte array (already downsampled to <= 512 px).
   * No Vision here, so we use the app's own no-person fallbacks plus two browser heuristics:
   * a skin probe where a selfie's face sits, and removal of every big border color (not just one).
   */
  function analyzePixels(px, w, h, opts) {
    opts = opts || {};
    const wb = whiteBalance(px, w, h);
    const applyWB = opts.correctLighting !== false && wb.strength >= 0.035;
    const G = wb.gain;
    const labAt = (x, y) => {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 128) return null;
      let r = LIN[px[i]], g = LIN[px[i + 1]], b = LIN[px[i + 2]];
      if (applyWB) { r = Math.min(1, r * G[0]); g = Math.min(1, g * G[1]); b = Math.min(1, b * G[2]); }
      return linToLab(r, g, b);
    };
    const pack = (arr) => { const f = new Float64Array(arr.length * 3); arr.forEach((p, i) => { f[3 * i] = p.L; f[3 * i + 1] = p.a; f[3 * i + 2] = p.b; }); return f; };

    // 1. Sample the centered region (the app's flat-lay crop: 14% sides, 8% top/bottom).
    const stride = Math.max(1, Math.ceil(Math.sqrt(w * h / MAX_SAMPLES)));
    let cand = [];
    for (let y = 0; y < h; y += stride) for (let x = 0; x < w; x += stride) {
      const fx = x / w, fy = y / h;
      if (fx < 0.14 || fx > 0.86 || fy < 0.08 || fy > 0.92) continue;
      const p = labAt(x, y);
      if (p) cand.push(p);
    }
    if (!cand.length) return null;

    // 2. Skin: probe where a selfie's face usually is; drop matching pixels if enough remain.
    const probe = [];
    for (let y = Math.floor(h * 0.06); y < h * 0.32; y += 2) for (let x = Math.floor(w * 0.36); x < w * 0.64; x += 2) {
      const p = labAt(x, y); if (p && skinLike(lch(p))) probe.push(p);
    }
    let skin = null;
    if (probe.length > 40) {
      const med = (k) => probe.map((p) => p[k]).sort((a, b) => a - b)[probe.length >> 1];
      skin = { L: med('L'), a: med('a'), b: med('b') };
      const kept = cand.filter((p) => !matchesSkin(p, skin));
      if (kept.length >= 0.3 * cand.length) cand = kept;
    }

    // 3. Background: dominant colors of the outer 6% of the frame (borderColor), each removed
    //    while at least 15% of the candidates remain.
    const mx = Math.max(1, Math.floor(w * 0.06)), my = Math.max(1, Math.floor(h * 0.06)), edge = [];
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      if (x < mx || x >= w - mx || y < my || y >= h - my) { const p = labAt(x, y); if (p) edge.push(p); }
    }
    const bg = dominantColors(pack(edge), { k: 4 });
    for (const c of bg) {
      if (c.weight < (c === bg[0] ? 0.45 : 0.18)) continue;
      const kept = cand.filter((p) => labDist(p, c.lab) > 0.085);
      if (kept.length >= 0.15 * cand.length) cand = kept;
    }

    // 4. Specular glare.
    const nonGlare = cand.filter((p) => p.L < 0.985);
    if (nonGlare.length >= 0.6 * cand.length) cand = nonGlare;

    const all = pack(cand);
    const outfit = dominantColors(all, { k: 6, minimumWeight: 0.04, mergeDistance: 0.068 });
    if (!outfit.length) return null;
    const colors = outfit.map((c) => ({ rgb: labToRgb(c.lab), weight: c.weight }));

    // Accent pop: small (>=1.2%) vivid detail far from every main color (detectAccentPop).
    let accent = null;
    if (cand.length >= 120) {
      const vivid = cand.filter((p) => { const q = lch(p); return q.C >= 0.1 && q.L >= 0.25 && q.L <= 0.9 && outfit.every((o) => labDist(p, o.lab) >= 0.12); });
      const share = vivid.length / cand.length;
      if (share >= 0.012 && vivid.length >= 15) {
        const top = dominantColors(pack(vivid), { k: 3, minimumWeight: 0.25, mergeDistance: 0.08 })[0];
        if (top) accent = { rgb: labToRgb(top.lab), weight: Math.min(0.08, share * top.weight) };
      }
    }
    return buildFit(colors, Object.assign({}, opts, { accent, skin: !!skin, samples: cand.length }));
  }

  /** Draws any image/video/canvas into a <=512px working bitmap and runs the pipeline. */
  function analyze(source, opts) {
    const sw = source.videoWidth || source.naturalWidth || source.width;
    const sh = source.videoHeight || source.naturalHeight || source.height;
    if (!sw || !sh) throw new Error('FitLab: source has no pixels yet');
    const s = Math.min(1, WORKING / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'medium';
    if (opts && opts.mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(source, 0, 0, w, h);
    const fit = analyzePixels(ctx.getImageData(0, 0, w, h).data, w, h, opts);
    if (!fit) throw new Error("FitLab: couldn't find any clothing colors");
    return fit;
  }

  // ───────────────────────────── Face color catalog (FaceColorCatalog.swift) ─────────────────────────────

  const CORE = [
    ['White', '#F5F5F7'], ['Starlight', '#E5DDD0'], ['Stone', '#B8B2A7'], ['Gray', '#8E8E93'],
    ['Red', '#FF3B30'], ['Orange', '#FF9500'], ['Yellow', '#FFD60A'], ['Green', '#34C759'],
    ['Mint', '#68E2BC'], ['Turquoise', '#30D5C8'], ['Light Blue', '#74C6F7'], ['Blue', '#0A84FF'],
    ['Purple', '#AF52DE'], ['Pink', '#FF5E8A'],
  ];
  // Seasonal colors behind the "+". Fits use scope 'site' by default (confirmed face colors only); 'extended' adds band-only colors, 'default' is the standard list.
  const SEASONAL = 'Navy Blue#2B3A5C,Olive#6B6B3A,Burgundy#6E2A35,Sand#D9C7A7,Camel#C29E75,Sage#9CAF88,Light Umber#9C7A5B,' +
    'Limestone#D8D3C4,Magenta#C2307A,Mulberry#8E385D,Pale Succulent#A9C4A0,Wildflower Blue#7C93D1,Chambray Blue#7C9AB8,' +
    'Soft Pink#F4C2CF,Clementine#F48A2C,Bright Guava#F2645F,Aquamarine#63C5B8,Tangerine#FF7B33,Periwinkle#898CE0,Peony#E996B2,' +
    'Lake Green#3E7B6D,Denim#4B6F99,Plum#7A3E62,Light Blush#EAC6BE,Ocean Blue#3F7EA6,Raspberry#CC2F5D,Soft Mint#B8E6CF,' +
    'Sunshine#FFE24A,Clover#388E5C,Abyss Blue#2A4366,Dark Cherry#6E2334,English Lavender#9E8DC9,Marigold#F4B93B,Pollen#E9C46A,' +
    'Camellia#D95F6E,Flamingo#F28CA4,Pebble#CFCBC4,Azure#4FA3E0,Mist Blue#A7C7DD';
  // The season each color shipped with. Band-only seasons are real band colors with no report of a matching face color.
  const SEASONS = [
    ['Fall 2026', 'Navy Blue,Olive,Burgundy,Sand,Camel,Sage,Light Umber,Limestone,Magenta,Mulberry,Pale Succulent,Wildflower Blue,Chambray Blue'],
    ['Spring 2026', 'Soft Pink,Clementine,Bright Guava', true],
    ['Spring 2025', 'Aquamarine,Tangerine,Periwinkle,Peony', true],
    ['Fall 2024', 'Lake Green,Denim,Plum,Light Blush', true],
    ['Spring 2024', 'Ocean Blue,Raspberry,Soft Mint,Sunshine'],
    ['Fall 2021', 'Clover,Abyss Blue,Dark Cherry,English Lavender,Marigold'],
    ['Spring 2017', 'Pollen,Camellia,Flamingo,Pebble,Azure,Mist Blue'],
  ];
  const seasonOf = {}, bandOnly = new Set();
  for (const [season, names, band] of SEASONS) for (const n of names.split(',')) { seasonOf[n] = season; if (band) bandOnly.add(n); }
  const sourceLabel = (c) => c.std ? 'Standard color' : c.season === 'Fall 2026' ? 'watchOS 27 color' : `${c.season} color`;
  const entry = (name, hex, std) => ({ name, hex, std, rgb: hexToRgb(hex), season: std ? 'Standard' : seasonOf[name] || 'Classic Archive' });
  const catalogCore = CORE.map(([n, x]) => entry(n, x, true));
  const catalogAll = catalogCore.concat(SEASONAL.split(',').map((s) => { const i = s.indexOf('#'); return entry(s.slice(0, i), s.slice(i), false); }));
  // What the site suggests: every color confirmed as a face color, standard and seasonal.
  const catalogSite = catalogAll.filter((c) => !bandOnly.has(c.name));

  const matchDistance = (x, y) => Math.hypot((x.L - y.L) * 0.45, x.a - y.a, x.b - y.b);
  function matchPercentage(target, cand) {
    const d = matchDistance(rgbToLab(target), rgbToLab(cand));
    return clamp(Math.round((1 - Math.min(d / 0.36, 0.4)) * 100), 60, 99);
  }
  function scoreDistance(target, cand, targetChromatic) {
    let d = matchDistance(rgbToLab(target), rgbToLab(cand.rgb));
    const c = lch(cand.rgb), candNeutral = c.C < 0.035;
    if (targetChromatic && candNeutral) d += 0.14;
    else if (!targetChromatic && !candNeutral) d += 0.1;
    else if (targetChromatic) d = d * 0.55 + hueDiff(lch(target).h, c.h) / 180 * 0.28;
    return d;
  }
  function nearest(target, count, pool) {
    const chromatic = lch(target).C >= 0.048;
    const sorted = pool.map((c) => [c, scoreDistance(target, c, chromatic)]).sort((a, b) => a[1] - b[1]);
    const picked = sorted.slice(0, count).map((x) => x[0]);
    if (count >= 3 && !picked.some((c) => c.std)) {
      const u = sorted.find((x) => x[0].std);
      if (u && u[1] < 0.28) picked[picked.length - 1] = u[0];
    }
    return picked;
  }

  // ───────────────────────────── Palette engine (PaletteEngine.swift) ─────────────────────────────

  const NEUTRAL_C = 0.045;
  const MODES = { complementary: 'Complementary', analogous: 'Analogous', splitComplementary: 'Split', triadic: 'Triadic', tonal: 'Tonal', neutralPop: 'Neutral & Pop' };
  const modeKey = (m) => Object.keys(MODES).find((k) => k === m || MODES[k].toLowerCase() === String(m).toLowerCase());
  const STARLIGHT = hexToRgb('#E5DDD0'), SILVER = hexToRgb('#C8CCD0');

  /** Faces sit on black, so keep colors bright and saturated enough to read. */
  const faceFriendly = (q) => lchToRgb(clamp(q.L, 0.68, 0.88), clamp(q.C, 0.1, 0.2), q.h);

  /** The hue harmonies are built from: the heaviest colorful piece, else a lean of the neutrals. */
  function anchor(outfit) {
    const colorful = outfit.filter((o) => lch(o.rgb).C >= NEUTRAL_C).sort((a, b) => b.weight - a.weight)[0];
    if (colorful) return { q: lch(colorful.rgb), neutral: false };
    const dom = lch(outfit.slice().sort((a, b) => b.weight - a.weight)[0].rgb);
    return { q: { L: dom.L, C: 0.12, h: dom.C > 0.012 ? dom.h : 255 }, neutral: true };
  }

  function targetColors(outfit, mode) {
    const { q: base, neutral } = anchor(outfit);
    const rot = (d) => faceFriendly({ L: base.L, C: base.C, h: base.h + d });
    switch (mode) {
      case 'complementary': return [rot(180), faceFriendly(base)];
      case 'analogous': return [rot(30), rot(-30)];
      case 'splitComplementary': return [rot(150), rot(-150)];
      case 'triadic': return [rot(120), rot(-120)];
      case 'tonal': return [
        lchToRgb(Math.max(0.78, Math.min(0.9, base.L + 0.16)), clamp(base.C * 0.85, 0.08, 0.16), base.h),
        lchToRgb(clamp(base.L, 0.54, 0.68), clamp(Math.max(base.C, 0.11), 0.1, 0.2), base.h + 4),
      ];
      default: // neutralPop
        if (neutral) return [lchToRgb(0.72, 0.19, temperature(outfit[0].rgb) === 'warm' ? 250 : 38), STARLIGHT];
        return [temperature(labToRgb(lchToLab(base))) === 'warm' ? STARLIGHT : SILVER, faceFriendly(base)];
    }
  }

  function styleNote(outfit, mode, faces) {
    const p = faces[0].name, s = faces[1] && faces[1].name, hero = colorName(outfit[0].rgb);
    switch (mode) {
      case 'complementary': return `${p} sits opposite your ${hero} on the color wheel, so each makes the other stand out.`;
      case 'analogous': return `${p} and ${s} sit on either side of your ${hero} on the color wheel.`;
      case 'splitComplementary': return `${p} and ${s} flank the opposite of your ${hero}. Contrast without a clash.`;
      case 'triadic': return `${p}, ${s} and your ${hero} are evenly spaced around the color wheel.`;
      case 'tonal': return `${p} is a brighter shade of your ${hero}, light enough to read on a black face.`;
      default: return outfit.every((o) => lch(o.rgb).C < NEUTRAL_C)
        ? `Your outfit is mostly neutral, so ${p} adds the color.`
        : `${p} keeps the watch calm next to your ${hero}.`;
    }
  }

  /** PaletteEngine.recommend for one mode. outfit: [{rgb|hex, weight}] heaviest first. */
  function recommendMode(outfit, mode, pool) {
    const used = new Set(), roles = ['Main color', 'Second color'];
    const faces = targetColors(outfit, mode).map((t, i) => {
      const free = pool.filter((c) => !used.has(c.name));
      const opts = nearest(t, 3, free.length >= 3 ? free : pool), best = opts[0];
      used.add(best.name);
      const d = matchDistance(rgbToLab(t), rgbToLab(best.rgb));
      const face = { hex: best.hex, name: best.name, match: matchPercentage(t, best.rgb), role: roles[i], target: toHex(t),
        fit: d < 0.06 ? 'Spot on' : d < 0.12 ? 'Close match' : 'Nearest available',
        season: best.season, source: sourceLabel(best), standard: best.std, alts: opts.slice(1, 3).map((c) => c.name) };
      if (!best.std) face.fallback = nearest(t, 1, catalogCore)[0].name;
      return face;
    });
    const avg = faces.reduce((s, f) => s + f.match, 0) / faces.length;
    const con = contrastOnBlack(hexToRgb(faces[0].hex)), bonus = con >= 5.5 ? 4 : con >= 3.5 ? 2 : 0;
    return { mode: MODES[mode], key: mode, faces, note: styleNote(outfit, mode, faces), score: clamp(Math.round(avg * 0.96 + bonus), 72, 99) };
  }

  /**
   * The app lets you pick a mode (default Complementary). For the site we pick one: an all-neutral
   * outfit gets Neutral & Pop; otherwise the best-scoring color-wheel harmony, with Complementary
   * (the app's default) given a 3-point head start. Ties keep the order below. Tonal and
   * Neutral & Pop score high on any outfit (exact catalog hits), so auto never picks them for
   * colorful outfits; pass opts.mode to force any mode.
   */
  function recommend(outfit, mode, scope) {
    outfit = outfit.map((o) => ({ rgb: o.rgb || hexToRgb(o.hex), weight: o.weight }));
    const pool = scope === 'extended' ? catalogAll : scope === 'site' ? catalogSite : catalogCore;
    const all = {};
    for (const k of Object.keys(MODES)) all[k] = recommendMode(outfit, k, pool);
    let key = mode && modeKey(mode);
    if (!key) {
      if (outfit.every((o) => lch(o.rgb).C < NEUTRAL_C)) key = 'neutralPop';
      else {
        const rank = (k) => all[k].score + (k === 'complementary' ? 3 : 0);
        key = ['analogous', 'splitComplementary', 'complementary', 'triadic'].reduce((b, k) => (rank(k) > rank(b) ? k : b));
      }
    }
    return Object.assign({}, all[key], { all });
  }

  // ───────────────────────────── Fit object ─────────────────────────────

  // Editorial title words, keyed by the hero color's family and the harmony.
  const MOODS = [
    [/Navy|Denim|Blue|Cobalt|Indigo|Midnight|Steel|Cyan|Periwinkle|Deep Teal/, 'Coastal'],
    [/Green|Olive$|Sage|Pine|Lime|Teal|Mint/, 'Earth'],
    [/Burgundy|Oxblood|Berry|Plum|Crimson|Red|Rose|Coral/, 'Evening'],
    [/Black|Charcoal/, 'All-Black'],
    [/Rust|Brown|Camel|Terracotta|Orange|Amber|Espresso|Taupe|Khaki|Olive Gold/, 'Desert'],
    [/Yellow/, 'Golden Hour'],
    [/Purple|Lavender|Pink|Blush/, 'Bloom'],
    [/White|Cream|Pearl|Mist|Sand|Stone|Gray/, 'Gallery'],
  ];
  const NOUNS = { complementary: 'Classic', analogous: 'Streetwear', splitComplementary: 'Edit', triadic: 'Remix', tonal: 'Study', neutralPop: 'Minimal' };

  function buildFit(colors, opts) {
    colors = colors.slice().sort((a, b) => b.weight - a.weight);
    const outfit = colors.map((c) => ({ hex: toHex(c.rgb), name: colorName(c.rgb), weight: Math.round(c.weight * 100) / 100 }));
    const rec = recommend(colors, opts.mode, opts.scope || 'site');
    const mood = (MOODS.find(([re]) => re.test(outfit[0].name)) || [0, 'Signature'])[1];
    const names = [...new Set(outfit.map((o) => o.name))].slice(0, 3);
    const fit = {
      id: opts.id || 'you',
      title: opts.title || `${mood} ${NOUNS[rec.key]}`,
      line: names.join(' · '),
      mode: rec.mode,
      note: rec.note,
      score: rec.score,
      outfit,
      faces: rec.faces.map(({ hex, match, name, role, fit, season, source, standard, alts, fallback }) =>
        Object.assign({ hex, match, name, role, fit, season, source, standard, alts }, fallback ? { fallback } : {})),
    };
    // Extras (non-enumerable so the fit serializes exactly like data.js).
    Object.defineProperty(fit, 'detail', { value: {
      modes: Object.fromEntries(Object.values(rec.all).map((r) => [r.mode, { faces: r.faces, note: r.note, score: r.score }])),
      accent: opts.accent ? { hex: toHex(opts.accent.rgb), name: colorName(opts.accent.rgb) } : null,
      skinRemoved: !!opts.skin, samples: opts.samples,
    } });
    return fit;
  }

  /** Builds a fit straight from known outfit colors ([{hex, weight}]), skipping the photo step. */
  const fromOutfit = (outfit, opts) => buildFit(outfit.map((o) => ({ rgb: hexToRgb(o.hex), weight: o.weight })), opts || {});

  // ───────────────────────────── Dress face (LiveFaceStyle.sunray) ─────────────────────────────
  //
  // Geometry follows AnalogFace as the site sets it up: sunray finish, baton indices doubled at 12,
  // leaf hands, needle seconds, classic cap, light play and vignette. No complications, bezel or
  // minute track, so the dial stays clean.

  const asRgb = (c) => (typeof c === 'string' ? hexToRgb(c) : c);
  /** FaceMaterials.legible: push lighter/darker until it stands apart from the dial. */
  function legible(c, bg, min) {
    const q = lch(c), L = rgbToLab(bg).L;
    if (Math.abs(q.L - L) >= min) return c;
    return lchToRgb(L > 0.55 ? Math.max(0.08, L - min) : Math.min(0.97, L + min), q.C, q.h);
  }

  /**
   * Resolves every color the face needs, worn the way the site's hero face wears them: the outfit's
   * main color, deepened, on the dial, as DialTone.deep does; the first face color on the hands and
   * markers; the second on the seconds hand.
   */
  function dressMaterials(o) {
    const main = asRgb(o.main || '#FF9500'), second = asRgb(o.second || o.main || '#E5DDD0');
    const q = lch(asRgb(o.dial || o.main || '#1E3056'));
    const dial = lchToRgb(clamp(q.L, 0.22, 0.34), Math.min(q.C, 0.14), q.h);
    const trim = legible(main, dial, 0.28), t = lch(trim);
    return { dial, trim, trimDark: lchToRgb(Math.max(0.08, t.L - 0.14), t.C, t.h), accent: legible(second, dial, 0.15) };
  }

  /** The static dial, its finish and batons, on a w×h screen, cached per size and colors. */
  const dialCache = new Map();
  function dressDial(w, h, m) {
    const key = [w, h, toHex(m.dial), toHex(m.trim)].join('|');
    if (dialCache.has(key)) return dialCache.get(key);
    if (dialCache.size > 8) dialCache.clear();
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = cv.getContext('2d'), c = w / 2, cy = h / 2, r = w / 2 * 0.96, reach = Math.hypot(c, cy), pt = r / 98.4;
    const q = lch(m.dial);

    // SunrayTexture: radial gradient + 180 alternating light/dark rays, across the whole screen.
    const grad = g.createRadialGradient(c, cy, 0, c, cy, reach);
    grad.addColorStop(0, rgbCss(lchToRgb(Math.min(q.L + 0.12, 0.94), q.C, q.h)));
    grad.addColorStop(0.5, rgbCss(m.dial));
    grad.addColorStop(1, rgbCss(lchToRgb(Math.max(q.L - 0.14, 0.08), q.C, q.h)));
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const a = i / 180 * 2 * Math.PI, b = a + Math.PI / 180;
      g.beginPath(); g.moveTo(c, cy);
      g.lineTo(c + Math.cos(a) * reach, cy + Math.sin(a) * reach); g.lineTo(c + Math.cos(b) * reach, cy + Math.sin(b) * reach);
      g.closePath(); g.fillStyle = i % 2 ? 'rgba(0,0,0,0.075)' : 'rgba(255,255,255,0.04)'; g.fill();
    }
    // Vignette.
    const v = g.createRadialGradient(c, cy, r * 0.6, c, cy, r * 1.5);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.42)');
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    // BatonIndices: bars in the first face color, lit on the left, doubled at 12.
    const len = r * 0.17, bwid = r * 0.05, rad = r * 0.86;
    for (let i = 0; i < 12; i++) {
      g.save(); g.translate(c, cy); g.rotate(i * Math.PI / 6);
      const rects = i === 0 ? [[-bwid * 1.15, bwid * 0.85], [bwid * 0.3, bwid * 0.85]] : [[-bwid / 2, bwid]];
      for (const [x, wd] of rects) {
        const lg = g.createLinearGradient(x, 0, x + wd, 0);
        lg.addColorStop(0, rgbCss(m.trim)); lg.addColorStop(0.55, rgbCss(m.trim)); lg.addColorStop(1, rgbCss(m.trimDark));
        g.beginPath(); roundRect(g, x, -rad, wd, len, wd * 0.2);
        g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 2 * pt; g.shadowOffsetY = 0.8 * pt;
        g.fillStyle = lg; g.fill();
        g.shadowColor = 'transparent'; g.lineWidth = 0.5 * pt; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke();
      }
      g.restore();
    }
    dialCache.set(key, cv);
    return cv;
  }

  function roundRect(g, x, y, w, h, rr) {
    g.moveTo(x + rr, y); g.arcTo(x + w, y, x + w, y + h, rr); g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr); g.arcTo(x, y, x + w, y, rr); g.closePath();
  }

  /** One Dauphine, or leaf, hand: lit left half, shaded right half, pointing up from the center. */
  function leafHand(g, angle, length, tail, width, m, pt) {
    const H = length + tail, top = -length, mid = top + H * 0.78;
    g.save(); g.rotate(angle);
    g.shadowColor = 'rgba(0,0,0,0.38)'; g.shadowBlur = 2.2 * pt * 2; g.shadowOffsetX = 0.55 * pt; g.shadowOffsetY = 1.6 * pt;
    g.fillStyle = rgbCss(m.trim);
    g.beginPath(); g.moveTo(0, top); g.lineTo(-width / 2, mid); g.lineTo(0, tail); g.closePath(); g.fill();
    g.fillStyle = rgbCss(m.trimDark);
    g.beginPath(); g.moveTo(0, top); g.lineTo(width / 2, mid); g.lineTo(0, tail); g.closePath(); g.fill();
    g.restore();
  }

  /**
   * Draws the Dress face as the site shows it, batons and hands on a sunray dial, on a `size` px wide
   * screen at 0,0 of ctx. Translate first to place it.
   * opts.main, opts.second: the face colors, hex or {r,g,b}.
   * opts.dial: the outfit's main color. Defaults to `main`.
   * opts.height: a taller screen. The dial stays centered and its finish fills the rest.
   * opts.date: a Date to freeze time at. Defaults to now.
   * Call it every animation frame for the smooth sweep and the moving light play.
   */
  function drawDress(ctx, size, o) {
    o = o || {};
    const m = dressMaterials(o), now = o.date || new Date();
    const c = size / 2, r = size / 2 * 0.96, pt = r / 98.4;
    const height = Math.max(size, o.height || size), oy = (height - size) / 2;

    ctx.save();
    ctx.drawImage(dressDial(Math.round(size), Math.round(height), m), 0, 0, size, height);
    ctx.translate(0, oy);

    // Light play: two soft beams of light circling the dial, as AmbientMotion.lightPlay does at 3°/s.
    const t = now.getTime() / 1000 + (o.timeOffset || 0);
    if (ctx.createConicGradient) {
      const lp = ctx.createConicGradient(((t * 3) % 360) * Math.PI / 180, c, c);
      // a touch under the app's, since canvas adds in sRGB
      [[0, 0], [0.07, 0.1], [0.18, 0], [0.5, 0], [0.57, 0.07], [0.68, 0], [1, 0]].forEach(([s, a]) => lp.addColorStop(s, `rgba(255,255,255,${a})`));
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = lp; ctx.fillRect(0, -oy, size, height);
      ctx.globalCompositeOperation = 'source-over';
    }

    // Hands from real time, with a smooth seconds sweep.
    const s = now.getSeconds() + now.getMilliseconds() / 1000, mi = now.getMinutes() + s / 60, h = (now.getHours() % 12) + mi / 60;
    const rad = (deg) => deg * Math.PI / 180;
    ctx.save(); ctx.translate(c, c);
    leafHand(ctx, rad(h * 30), r * 0.52, r * 0.1, r * 0.085, m, pt);
    leafHand(ctx, rad(mi * 6), r * 0.78, r * 0.1, r * 0.065, m, pt);
    // SecondsNeedle: capsule + counterweight, in the second face color.
    ctx.save(); ctx.rotate(rad(s * 6));
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; const sw = Math.max(1, r * 0.013); ctx.shadowBlur = sw * 2; ctx.shadowOffsetY = sw;
    ctx.fillStyle = rgbCss(m.accent);
    ctx.beginPath(); roundRect(ctx, -sw / 2, -r * 0.86, sw, r * 0.86 + r * 0.18, sw / 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, r * 0.18 * 0.7, r * 0.036, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Classic center cap.
    ctx.fillStyle = rgbCss(m.trim); ctx.beginPath(); ctx.arc(0, 0, r * 0.0375, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgbCss(m.accent); ctx.beginPath(); ctx.arc(0, 0, r * 0.016, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // ───────────────────────────── Dot Matrix face (LiveFaceStyle.matrix) ─────────────────────────────
  //
  // DotMatrixFace as the site sets it up: round LEDs at standard density, the time stacked in the
  // classic 3×5 type, the seconds rail between the hours and minutes and the wave equalizer along the
  // bottom, on a panel tinted with the outfit's main color.

  // PixelFont's classic digits, 3×5, row by row.
  const GLYPHS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
    '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  const BLACK = { r: 0.02, g: 0.02, b: 0.02 }, WHITE = { r: 1, g: 1, b: 1 };
  // HourFormat.system: the visitor's own 12 or 24 hour clock.
  const H24 = (() => {
    try { return /^h2[34]$/.test(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle); } catch (e) { return false; }
  })();
  /** Color.mix: SwiftUI blends in a perceptual space, OKLab here. */
  function mixLab(x, y, t) {
    const p = rgbToLab(x), q = rgbToLab(y);
    return labToRgb({ L: p.L + (q.L - p.L) * t, a: p.a + (q.a - p.a) * t, b: p.b + (q.b - p.b) * t });
  }

  /**
   * The face's colors, as the hero wears them: the first face color on the hours, the second on the
   * minutes and seconds, and the outfit's own colors in the equalizer. LEDs glow on black, so the time
   * stays bright enough to read there.
   */
  function matrixMaterials(o) {
    const outfit = (o.outfit && o.outfit.length ? o.outfit : [o.dial || o.main || '#1E3056']).slice(0, 3).map(asRgb);
    const main = asRgb(o.dial || outfit[0]), q = lch(main);
    const dial = lchToRgb(clamp(q.L, 0.22, 0.34), Math.min(q.C, 0.14), q.h);
    const accent = legible(asRgb(o.second || o.main || '#E5DDD0'), dial, 0.15);
    return {
      panel: lchToRgb(0.14, Math.min(0.06, q.C * 0.8), q.h),
      backdrop: mixLab(main, WHITE, 0.45),
      hours: legible(asRgb(o.main || '#FF9500'), BLACK, 0.5),
      minutes: legible(accent, BLACK, 0.5),
      seconds: accent,
      bands: outfit.concat([accent]),
    };
  }

  /** Where the LEDs sit: the digit block is 14 × 23 LEDs in the middle of the screen. */
  function matrixGrid(w, h) {
    const pitch = Math.min(w * 0.52 / 14, h * 0.86 / 23);
    const ox = w / 2 - 6.5 * pitch, oy = h / 2 - 11 * pitch;
    return {
      pitch, ox, oy, r: pitch * 0.38,
      minCol: Math.ceil((pitch * 0.4 - ox) / pitch), maxCol: Math.floor((w - pitch * 0.4 - ox) / pitch),
      minRow: Math.ceil((pitch * 0.4 - oy) / pitch), maxRow: Math.floor((h - pitch * 0.4 - oy) / pitch),
    };
  }

  /** Adds the LED at col, row to the current path. */
  function led(g, q, col, row) {
    const x = q.ox + col * q.pitch, y = q.oy + row * q.pitch;
    g.moveTo(x + q.r, y); g.arc(x, y, q.r, 0, Math.PI * 2);
  }

  /** The LEDs that change once a minute, the panel, its unlit LEDs and the time, cached per minute. */
  const panelCache = new Map();
  function matrixPanel(w, h, q, m, hours, minutes) {
    const key = [w, h, toHex(m.panel), toHex(m.hours), toHex(m.minutes), hours, minutes].join('|');
    if (panelCache.has(key)) return panelCache.get(key);
    if (panelCache.size > 8) panelCache.clear();
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = cv.getContext('2d');
    g.fillStyle = rgbCss(m.panel); g.fillRect(0, 0, w, h);
    // the time, two LEDs to each pixel of the type, hours over minutes with three rows between
    const lit = new Map();
    [[hours, 0, 'h'], [minutes, 13, 'm']].forEach(([text, top, part]) => {
      [...text].forEach((ch, i) => {
        const bits = GLYPHS[+ch];
        for (let p = 0; p < 15; p++) {
          if (bits[p] !== '1') continue;
          const col = (i * 4 + (p % 3)) * 2, row = top + Math.floor(p / 3) * 2;
          for (let d = 0; d < 4; d++) lit.set((row + (d >> 1)) * 1000 + col + (d & 1), part);
        }
      });
    });
    g.beginPath();
    for (let row = q.minRow; row <= q.maxRow; row++) {
      for (let col = q.minCol; col <= q.maxCol; col++) if (!lit.has(row * 1000 + col)) led(g, q, col, row);
    }
    g.fillStyle = rgbCss(m.backdrop, 0.0945); g.fill();
    for (const [part, color] of [['h', m.hours], ['m', m.minutes]]) {
      g.beginPath();
      for (const [k, p] of lit) if (p === part) led(g, q, k % 1000, Math.floor(k / 1000));
      g.fillStyle = rgbCss(color); g.fill();
    }
    panelCache.set(key, cv);
    return cv;
  }

  /**
   * Draws the Dot Matrix face on a w×h px screen at 0,0 of ctx.
   * opts.main, opts.second: the face colors, hex or {r,g,b}. The hours wear the first, the minutes and
   * seconds the second.
   * opts.dial: the outfit's main color, which tints the panel. Defaults to the first outfit color.
   * opts.outfit: up to three outfit colors for the equalizer.
   * opts.date: a Date to freeze time at. Defaults to now.
   * Call it every animation frame for the seconds and the equalizer.
   */
  function drawMatrix(ctx, w, h, o) {
    o = o || {};
    const m = matrixMaterials(o), now = o.date || new Date(), q = matrixGrid(w, h);
    const hour = H24 ? now.getHours() : now.getHours() % 12 || 12;
    const pad = (n) => String(n).padStart(2, '0');
    ctx.drawImage(matrixPanel(w, h, q, m, pad(hour), pad(now.getMinutes())), 0, 0, w, h);

    // the seconds rail: one LED of the 14 for each 60/14 seconds, the rest a faint track
    const lit = Math.floor(14 * (now.getSeconds() + now.getMilliseconds() / 1000) / 60);
    for (const on of [false, true]) {
      ctx.beginPath();
      for (let col = 0; col < 14; col++) if ((col < lit) === on) led(ctx, q, col, 11);
      ctx.fillStyle = rgbCss(m.seconds, on ? 1 : 0.22); ctx.fill();
    }

    // the equalizer: a wave one to three LEDs tall along the bottom row, in bands of the outfit's colors
    if (q.maxRow - 3 > 22) {
      const t = now.getTime() / 1000 - 978307200, span = q.maxCol - q.minCol + 1, n = m.bands.length;
      for (let b = 0; b < n; b++) {
        ctx.beginPath();
        for (let col = q.minCol; col <= q.maxCol; col++) {
          if (Math.min(n - 1, Math.floor((col - q.minCol) * n / span)) !== b) continue;
          const tall = 1 + Math.round((0.5 + 0.5 * Math.sin(col * 0.55 + t * 2.8)) * 2);
          for (let d = 0; d < tall; d++) led(ctx, q, col, q.maxRow - d);
        }
        ctx.fillStyle = rgbCss(m.bands[b], 0.85); ctx.fill();
      }
    }
  }

  root.FitLab = {
    version: '1.0.0',
    analyze, analyzePixels, fromOutfit, recommend, drawDress, drawMatrix,
    catalog: catalogCore.map(({ name, hex }) => ({ name, hex })),
    catalogAll: catalogAll.map(({ name, hex, std, season }) => ({ name, hex, standard: std, season, bandOnly: bandOnly.has(name) })),
    colorName: (hex) => colorName(hexToRgb(hex)),
    modes: Object.values(MODES),
  };
})(root);
export const FitLab = root.FitLab;
