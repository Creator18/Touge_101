// The old capital (upgrade items 79 to 82; design/zones/machiya.md, palace-hall.md, pagoda.md, castle-keep.md): townhouses in rows, halls behind
// earth walls, the pagoda, the castle. World.js says where; every choice comes from the r(n) it hands in (0 to 1, the same each time).
//
//   const O = createOldTown().kit(HK)       HK: the chunk's house kit (house.js); everything goes into its solids, in the frame HK.place set
//   O.machiya({ w, d, r, far, ends: [left, right] })     its front wall just behind +d/2; far: 0 the whole front, 1 seen over roofs, 2 a silhouette
//   O.court({ lo, hi, front, back, r })     wall, gate, gravel and hall; → { lanterns: [[u, w] …], trees: [[u, w, kind, size] …] }
//   O.hall({ w, d, r, far })   O.wall(a, b, w, { h, lined, tint })   O.pagoda({ r, foot })   O.castle({ S, r, foot })   each → { trees }
//   O.great({ … })             a big hollow roof with lifted corners

const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
const dim = (hex, k) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return (f(16) << 16) | (f(8) << 8) | f(0); };
const DARK = 0x1c1714, UNDER = 0x2a211b, FOOT = 0x9d978c, STONES = [0x8d877c, 0x79756d, 0x6a6862, 0x97886f, 0x858079], TILE = [0x6d7278, 0x5b6067, 0x646a72], GOLD = 0xc79a3c, COPPER = 0x568a94;
const LIT = 0xffffff, SOFT = 0xff5555; // (paper: red = lit at night, green = how bright by day)

export function createOldTown() {
  function kit(HK) {
    const { B, G } = HK, within = HK.within;

    // ---- a big roof: hollow, its corners lifted, ribs down it, a thick edge. tg: how far up the hips reach (0: plain gables, 1: to a point); t1: where it stops (a storey stands there). ----
    function great({ U, W, y, rise, tg = 0.45, ug = tg ? U - W * tg : U, t1 = 1, lift = 0.5, sag = 0.3, hex = 0x5f656b, pitch = 1.1, thick = 0.2, over = 1.6, tips = 0, face = 0xe6e0d2, wood = 0x3b2d24, cap = 1, inset = 0.6, edge = 0x4b4f52, under = UNDER, gold = false }) {
      const Y = (t) => y + rise * (t - sag * 0.5 * Math.sin(Math.PI * t)), L = (t) => (tg ? mix(U, ug, Math.min(1, t / tg)) : U), hip = Math.min(tg, t1), ref = [0, y - 9, 0];
      const c = (e, t) => lift * Math.abs(e) ** 5 * (tg ? Math.max(0, 1 - t / tg) ** 2 : 1 - 0.7 * t);
      const lg = (g) => (e, t, l) => [L(t) * e * g, Y(t) + c(e, t) + l, g * W * (1 - t)], sh = (g) => (e, t, l) => [g * mix(U, ug, t / (tg || 1)), Y(t) + c(e, t) + l, -g * e * W * (1 - t)];
      const T = (a, b, n) => Array.from({ length: n + 1 }, (_, q) => mix(a, b, q / n)), tl = !tg ? T(0, t1, 3) : t1 > tg + 0.01 ? [...T(0, tg, 2), ...T(tg, t1, 2).slice(1)] : T(0, hip, 2);
      const slope = (F, ts, half) => {
        const n = Math.max(3, Math.round(2 * half / pitch)) * 2, E = (j) => -1 + 2 * j / n, h = (j) => (j % 2 ? 0.09 : 0);
        for (let j = 0; j < n; j++) {
          for (let q = 0; q + 1 < ts.length; q++) { const k = (j % 2 ? 0.84 : 1.02) * (0.96 + 0.05 * q); B.quad(F(E(j), ts[q], h(j)), F(E(j + 1), ts[q], h(j + 1)), F(E(j + 1), ts[q + 1], h(j + 1)), F(E(j), ts[q + 1], h(j)), hex, ref, k); }
          B.quad(F(E(j), 0, -thick), F(E(j + 1), 0, -thick), F(E(j + 1), 0, h(j + 1)), F(E(j), 0, h(j)), edge, ref);
        }
        const m = Math.max(4, Math.round(half / 1.1) * 2), I = (e) => { const p = F(e, 0, 0), kx = (U - over) / U, kw = (W - over) / W; return [p[0] * kx, y - thick + over * 0.22, p[2] * kw]; };
        for (let j = 0; j < m; j++) { const a = -1 + 2 * j / m, b = -1 + 2 * (j + 1) / m; B.quad(F(a, 0, -thick), F(b, 0, -thick), I(b), I(a), under, [0, y + 30, 0]); }
        if (tips) { const k = Math.round(2 * half / tips); for (let j = 0; j < k; j++) { const e = -1 + 2 * (j + 0.5) / k, a = F(e - 0.055 / half, 0, -thick - 0.02), b = F(e + 0.055 / half, 0, -thick - 0.02), s = (p) => [p[0] * 0.985, p[1], p[2] * 0.985], [p, q] = [s(a), s(b)]; B.quad([p[0], p[1] - 0.12, p[2]], [q[0], q[1] - 0.12, q[2]], q, p, 0xe4dccb, ref); } }
      };
      for (const g of [1, -1]) { slope(lg(g), tl, U); if (tg) slope(sh(g), T(0, hip, 2), W); }
      if (tg) for (const g of [1, -1]) for (const e of [1, -1]) { const F = lg(g); for (let q = 0; q < 2; q++) B.bar(F(e, hip * q / 2, 0.12), F(e, hip * (q + 1) / 2, 0.12), 0.26, 0.34, dim(hex, 0.74)); }
      if (t1 < 1) return Y(t1);
      if (tg < 1) for (const g of [1, -1]) { // the gables
        const x = g * (ug - inset), ts = T(tg, 1, 3), at = (t, e, d = 0, X = g * ug) => [X, Y(t) + (tg ? 0 : c(1, t)) - d, e * W * (1 - t)];
        B.poly([...ts.map((t) => at(t, 1, 0.05, x)), ...ts.slice(0, -1).reverse().map((t) => at(t, -1, 0.05, x))], face, [0, y + rise * 0.6, 0]);
        for (const e of [1, -1]) for (let q = 0; q < 3; q++) { B.bar(at(ts[q], e, 0.26), at(ts[q + 1], e, 0.26), 0.42, 0.14, wood); B.bar(at(ts[q], e, -0.06, g * (ug - 0.14)), at(ts[q + 1], e, -0.06, g * (ug - 0.14)), 0.2, 0.36, dim(hex, 0.74)); B.quad(at(ts[q], e, 0.12), at(ts[q + 1], e, 0.12), at(ts[q + 1], e, 0.12, x), at(ts[q], e, 0.12, x), under, [0, y + 30, 0]); }
        const h = Y(1) - Y(tg), wb = W * (1 - tg); if (h > 1) { B.bar([x + g * 0.06, Y(tg) + h * 0.2, -wb * 0.72], [x + g * 0.06, Y(tg) + h * 0.2, wb * 0.72], 0.24, 0.14, wood); B.box(x - 0.09 + g * 0.05, x + 0.09 + g * 0.05, Y(tg), Y(1) - 0.3, -0.13, 0.13, wood); }
        B.box(g * ug - 0.09, g * ug + 0.09, Y(1) - 0.85, Y(1) - 0.2, -0.17, 0.17, gold ? GOLD : wood, { open: '', inset: 0.03 });
      }
      if (tg < 1) { const s = cap; HK.ridge(ug + 0.08, Y(1) + 0.05, hex, { s: 1.35 * s }); if (gold) for (const g of [1, -1]) within(g * (ug - 0.1), Y(1) + 0.55 * s, 0, g > 0 ? 0 : Math.PI, () => B.prism([[-0.3, 0], [0.32, 0], [0.38, 0.3], [0.12, 0.55], [0.3, 1.0], [0.05, 1.25], [-0.12, 0.7], [-0.34, 0.4]].map(([a, b]) => [a * s, b * s]), -0.12, 0.12, GOLD)); }
      return Y(1) + 0.5;
    }
    // A pointed or rounded gable riding on a roof: its face at w, half wide, h high over v, running back dep.
    function gablet(u, v, w, half, h, dep, { round = false, hex, face = 0xeeeae0, wood = 0x3b3733 }) {
      const Q = round ? [[-1, 0], [-0.72, 0.1], [-0.45, 0.5], [-0.2, 0.92], [0, 1], [0.2, 0.92], [0.45, 0.5], [0.72, 0.1], [1, 0]] : [[-1, 0], [-0.5, 0.4], [0, 1], [0.5, 0.4], [1, 0]], P = Q.map(([a, b]) => [u + a * half, v + b * h]), ref = [u, v - 5, w - dep / 2];
      for (let q = 0; q + 1 < P.length; q++) { const [a, b] = [P[q], P[q + 1]], f = w + 0.4; B.quad([a[0], a[1] + 0.14, f], [b[0], b[1] + 0.14, f], [b[0], b[1] + 0.14, w - dep], [a[0], a[1] + 0.14, w - dep], hex, ref, q % 2 ? 0.9 : 1.04); B.quad([a[0], a[1] - 0.18, f], [b[0], b[1] - 0.18, f], [b[0], b[1] + 0.14, f], [a[0], a[1] + 0.14, f], q % 2 ? wood : dim(wood, 1.12), [u, v + 0.3, w - 1]); B.quad([a[0], a[1] - 0.18, f], [b[0], b[1] - 0.18, f], [b[0], b[1] - 0.1, w], [a[0], a[1] - 0.1, w], 0xd9d4c8, [u, v + 9, w]); }
      B.poly(P.map(([a, b]) => [u + (a - u) * 0.96, b - 0.08, w]), face, [u, v + h / 3, w - 2]); B.box(u - 0.13, u + 0.13, v + h * 0.55, v + h * 0.86, w, w + 0.45, wood, { open: 'r' }); B.box(u - 0.14, u + 0.14, v + h + 0.1, v + h + 0.36, w - dep, w + 0.46, dim(hex, 0.75), { inset: 0.04 }); B.box(u - 0.2, u + 0.2, v + h + 0.1, v + h + 0.62, w + 0.3, w + 0.5, dim(hex, 0.8), { inset: 0.05 });
    }
    // A tiled cap along u at w, from a to b, its eaves at y.
    function capRow(a, b, y, w, { half = 0.72, h = 0.36, hex = 0x666b6f } = {}) {
      const n = Math.max(2, Math.round((b - a) / 0.55)) * 2; for (const g of [1, -1]) for (let j = 0; j < n; j++) { const x0 = mix(a, b, j / n), x1 = mix(a, b, (j + 1) / n), l = (q) => (q % 2 ? 0.05 : 0), ref = [(a + b) / 2, y - 3, w]; B.quad([x0, y + l(j), w + g * half], [x1, y + l(j + 1), w + g * half], [x1, y + h + l(j + 1), w], [x0, y + h + l(j), w], hex, ref, j % 2 ? 0.84 : 1.02); if (!(j % 2)) { const x2 = mix(a, b, (j + 2) / n); B.quad([x0, y - 0.1, w + g * half], [x2, y - 0.1, w + g * half], [x2, y + 0.02, w + g * half], [x0, y + 0.02, w + g * half], dim(hex, 0.6), ref); } }
      for (const g of [1, -1]) B.quad([a, y - 0.1, w + g * half], [b, y - 0.1, w + g * half], [b, y - 0.02, w], [a, y - 0.02, w], UNDER, [(a + b) / 2, y + 9, w]);
      for (const x of [a, b]) B.tri([x, y - 0.1, w - half], [x, y - 0.1, w + half], [x, y + h, w], dim(hex, 0.7), [(a + b) / 2, y, w]);
      B.box(a - 0.05, b + 0.05, y + h - 0.06, y + h + 0.2, w - 0.13, w + 0.13, dim(hex, 0.72), { inset: 0.04, open: 'b' });
    }
    // An earth wall: stone foot, a leaning body with posts let in, thin pale lines on the grand ones, the tiled cap.
    function wall(a, b, w, { h = 2.3, lined = false, tint = 0xcdb48a, hex = 0x666b6f, posts = true, low = 0, wood = 0x4a392c } = {}) {
      if (b - a < 0.4) return; const n = Math.max(1, Math.round((b - a) / 2.4)), f0 = 0.36, t0 = 0.42, t1 = 0.3, at = (v) => mix(t0, t1, (v - f0) / (h - f0)), ref = [(a + b) / 2, h / 2, w];
      B.box(a, b, -0.2 - low, f0, w - 0.5, w + 0.5, FOOT, { inset: 0.05 }); for (let q = 0; q < n * 2; q++) { const x = mix(a, b, q / (n * 2)), y = mix(a, b, (q + 1) / (n * 2)); B.quad([x + 0.02, 0.02, w + 0.5], [y - 0.02, 0.02, w + 0.5], [y - 0.02, f0 - 0.03, w + 0.47], [x + 0.02, f0 - 0.03, w + 0.47], STONES[(q * 3 + n) % 5], ref, 1.12); }
      for (const g of [1, -1]) for (let q = 0; q < n; q++) { const x = mix(a, b, q / n), y = mix(a, b, (q + 1) / n), z = (v, d = 0) => w + g * (at(v) + d), k = 0.97 + 0.05 * ((q * 2) % 3) / 2; B.quad([x, f0, z(f0)], [y, f0, z(f0)], [y, 0.95, z(0.95)], [x, 0.95, z(0.95)], tint, ref, k * 0.88); B.quad([x, 0.95, z(0.95)], [y, 0.95, z(0.95)], [y, h, z(h)], [x, h, z(h)], tint, ref, k); if (lined && g > 0) for (let l = 0; l < 5; l++) { const v = 0.8 + (h - 1.15) * l / 4; B.quad([x, v, z(v, 0.012)], [y, v, z(v, 0.012)], [y, v + 0.055, z(v, 0.012)], [x, v + 0.055, z(v, 0.012)], 0xeee6d3, ref); } }
      if (posts) for (let q = 0; q <= n; q++) { const x = clamp(mix(a, b, q / n), a + 0.09, b - 0.09); B.quad([x - 0.08, f0, w + t0 + 0.03], [x + 0.08, f0, w + t0 + 0.03], [x + 0.08, h, w + t1 + 0.03], [x - 0.08, h, w + t1 + 0.03], wood, ref); }
      for (const x of [a, b]) B.quad([x, f0, w - t0], [x, f0, w + t0], [x, h, w + t1], [x, h, w - t1], tint, ref, 0.95);
      B.box(a - 0.02, b + 0.02, h - 0.02, h + 0.14, w - 0.42, w + 0.42, wood, { open: 't' }); capRow(a - 0.1, b + 0.1, h + 0.2, w, { hex });
    }

    // ---- a townhouse in a row ----
    function machiya({ w, d, r, far = 0, ends = [false, false], low = 0.3 }) {
      const L = HK.level(-w / 2, w / 2, d / 2, { w0: -d / 2 }); low += L.fall; if (!far) HK.stepsDown(L, L.slope > 0.02 ? L.up * w * 0.28 : 0, d / 2 - 0.15, 1.6, { v: 0.05 });
      const U = w / 2, f = d / 2 - 0.3, wb = -d / 2, mid = (f + wb) / 2, q = r(1), kind = q < 0.3 ? 'slits' : q < 0.68 ? 'full' : q < 0.78 ? 'single' : q < 0.9 ? 'plain' : 'glass';
      const wood = [0x3a2c22, 0x4a3527, 0x5a2f24, 0x6b6156, 0x33292a][Math.floor(r(2) * 5)], bar = r(2) > 0.4 && r(2) < 0.6 ? 0x4c281f : 0x2b2119, plaster = [0xd3bd84, 0xe4d9bf, 0xece7db, 0xc9ae7c][Math.floor(r(3) * 4)], tile = TILE[Math.floor(r(4) * 3)], skirtTile = r(5) < 0.12 ? COPPER : tile;
      const s0 = kind === 'single', eave = 2.5 + 0.12 * r(6), y1 = eave + 0.5, y = s0 ? 3.25 + 0.3 * r(7) : y1 + (kind === 'slits' ? 1.2 : 1.95) + 0.35 * r(7), W = (f - wb) / 2 + (s0 ? 1.15 : 0.9), rise = W * 0.45;
      B.box(-U, U, -low, 0.2, wb, f + 0.12, FOOT, { top: 0xa8a297 }); B.box(-U, U, 0.2, s0 ? y + 0.3 : y1, wb, f, wood, { open: 'bt' }); if (!s0) B.box(-U, U, y1 - 0.05, y + 0.3, wb, f, plaster, { open: 'bt' });
      if (far > 1) {
        const o = [0, y - 6, mid]; for (const g of [1, -1]) for (let k = 0; k < 3; k++) { const a = mix(-U, U, k / 3), b = mix(-U, U, (k + 1) / 3); B.quad([a, y, mid + g * W], [b, y, mid + g * W], [b, y + rise, mid], [a, y + rise, mid], tile, o, 0.94 + 0.06 * k); }
        for (const g of [1, -1]) { B.tri([g * U, y, mid - W + 0.8], [g * U, y, mid + W - 0.8], [g * U, y + rise - 0.3, mid], plaster, [0, y, mid]); B.quad([-U, y, mid + g * W], [U, y, mid + g * W], [U, y + 0.05, mid + g * (W - 1)], [-U, y + 0.05, mid + g * (W - 1)], UNDER, [0, y + 9, mid]); } B.box(-U, U, y + rise - 0.1, y + rise + 0.3, mid - 0.2, mid + 0.2, dim(tile, 0.72));
        if (!s0) { B.quad([-U, eave, f + 1], [U, eave, f + 1], [U, y1, f], [-U, y1, f], skirtTile, [0, 0, f]); B.quad([-U, eave - 0.12, f + 1], [U, eave - 0.12, f + 1], [U, eave, f + 1], [-U, eave, f + 1], dim(skirtTile, 1.15), [0, 1, f]); B.quad([-U * 0.8, y1 + 0.35, f + 0.03], [U * 0.8, y1 + 0.35, f + 0.03], [U * 0.8, y - 0.35, f + 0.03], [-U * 0.8, y - 0.35, f + 0.03], bar, [0, y, 0]); } return y + rise;
      }
      within(0, 0, mid, 0, () => HK.roof({ U: U + (ends[0] || ends[1] ? 0.02 : 0), W, y, rise, hex: tile, wall: plaster, inset: 0.12, beams: ends[0] || ends[1], seed: r(8) * 9, cap: 0.95, pitch: far ? 0.9 : 0.62, verge: 0x3a2f26, soffit: UNDER, sag: 0.03 }));
      if (!s0) HK.skirt({ u0: -U + 0.02, u1: U - 0.02, w0: wb, w1: f, y: eave, rise: 0.44, run: 1.0, hex: skirtTile, seed: r(9) * 9, thick: 0.13, pitch: far ? 0.9 : 0.62, soffit: UNDER, end: wood });
      for (const [e, s] of [[ends[0], -1], [ends[1], 1]]) if (e) within(0, 0, mid, s * Math.PI / 2, () => { const h = (f - wb) / 2, n = Math.max(3, Math.round(h / 1.1)); HK.boards(-h, h, 0.2, 2.4, U + 0.03, dim(wood, 1.15)); for (let k = 0; k <= n; k++) { const x = mix(-h, h, k / n); B.box(x - 0.07, x + 0.07, 2.4, y, U, U + 0.05, wood, { open: 'btr' }); } B.box(-h, h, 2.36, 2.5, U, U + 0.08, wood, { open: 'r' }); if (y > 4) B.box(-h, h, y1 + 0.1, y1 + 0.22, U, U + 0.06, wood, { open: 'r' }); });
      if (far) { if (!s0) HK.lattice(0, w * 0.6, y1 + 0.35, y - y1 - 0.75, f + 0.02, r(30) < 0.4, { gap: 0.3, hex: bar, day: 0.3 }); return y + rise; }

      // the front: posts, and every bay filled with something else
      const n = Math.max(2, Math.round(w / 1.75)), bw = w / n, X = (t) => -U + bw * t, door = Math.floor(r(10) * n) % n, top = eave - 0.34, base = 0.2; let last = -1;
      B.quad([-U, base, f + 0.01], [U, base, f + 0.01], [U, top + 0.4, f + 0.01], [-U, top + 0.4, f + 0.01], DARK);
      for (let t = 0; t < n; t++) {
        const x = X(t + 0.5), ww = bw - 0.13, a = x - ww / 2, b = x + ww / 2, lit = r(40 + t) < 0.6;
        if (t === door) {
          HK.lattice(x, ww, base + 0.45, 1.45, f + 0.03, true, { gap: 0.22, hex: dim(wood, 1.25), day: 0.35 }); HK.boards(a, b, base, base + 0.45, f + 0.09, dim(wood, 1.2)); B.box(a, b, -0.05, 0.12, f + 0.1, f + 0.62, 0xa8a297, { inset: 0.03 });
          if (kind !== 'plain') { const c = [0x26365a, 0x6a2a24, 0xd9d0bd, 0x3a5a60, 0x4c3a52][Math.floor(r(11) * 5)], v1 = 2.12, L = 0.72 + 0.35 * r(12), m = Math.max(3, Math.round(ww / 0.42)), z = f + 0.36; B.bar([a, v1 + 0.02, z], [b, v1 + 0.02, z], 0.04, 0.04, 0x8a6a3e); for (let k = 0; k < m; k++) { const p = mix(a, b, k / m) + 0.02, s = mix(a, b, (k + 1) / m) - 0.02, z2 = z + 0.05 * Math.sin(k * 2.1 + r(13) * 6) + 0.03; for (const [sg] of [[1], [-1]]) B.quad([p, v1 - L, z2 + sg * 0.004], [s, v1 - L, z2 + 0.03 + sg * 0.004], [s, v1, z + sg * 0.004], [p, v1, z + sg * 0.004], c, [x, 1.6, z - sg], k % 2 ? 0.92 : 1.05); } }
          if (r(14) < 0.5) { const u = clamp(x + (r(15) < 0.5 ? -1 : 1) * (ww / 2 + 0.2), -U + 0.3, U - 0.3); G.lathe(u, f + 0.55, [[0.12, 1.62], [0.2, 1.74], [0.21, 1.98], [0.13, 2.12]], 8, LIT); for (const v of [1.58, 2.12]) B.lathe(u, f + 0.55, [[0.12, v], [0.12, v + 0.05]], 8, DARK); B.box(u - 0.01, u + 0.01, 2.17, 2.5, f + 0.54, f + 0.56, DARK); }
          continue;
        }
        let k = Math.floor(r(20 + t) * 6); if (k === last) k = (k + 1) % 6; last = k; if (kind === 'glass') k = r(20 + t) < 0.7 ? 6 : 5; else if (kind === 'plain' && k < 2) k = 3;
        const box = (v0, v1, gap, z = 0.2) => { B.box(a, b, v0 - 0.1, v0, f, f + z + 0.09, wood, { open: 'r' }); B.box(a, b, v1, v1 + 0.09, f, f + z + 0.09, wood, { open: 'r' }); for (const e of [a, b - 0.05]) B.box(e, e + 0.05, v0, v1, f, f + z + 0.05, wood, { open: 'rbt' }); HK.lattice(x, ww - 0.1, v0, v1 - v0, f + z - 0.03, lit, { gap, hex: bar, day: 0.3 }); };
        if (k === 0 || k === 1) { B.box(a, b, base - 0.1, base + (k ? 0.16 : 0.32), f, f + 0.3, FOOT, { open: 'br' }); box(base + (k ? 0.26 : 0.42), top - 0.05, k ? 0.15 : 0.13); }
        else if (k === 2) { HK.boards(a, b, base, 1.0, f + 0.05, dim(wood, 1.3)); box(1.1, top - 0.08, 0.17, 0.12); }
        else if (k === 3) { HK.boards(a, b, base, 0.95, f + 0.04, dim(wood, 1.2)); B.quad([a, 0.95, f + 0.03], [b, 0.95, f + 0.03], [b, top, f + 0.03], [a, top, f + 0.03], plaster); B.box(a, b, 0.92, 1.02, f, f + 0.08, wood, { open: 'r' }); if (r(50 + t) < 0.6) HK.lattice(x, ww * 0.55, 1.25, 0.6, f + 0.04, lit, { gap: 0.15, hex: bar, day: 0.3 }); }
        else if (k === 4) { B.box(a, b, base, 0.45, f, f + 0.05, wood, { open: 'br' }); HK.shoji(x, ww, 0.45, top - 0.5, f + 0.05, lit, { nx: 3, ny: 3, skirtH: 0.5 }); B.box(a + 0.05, b - 0.05, 0.5, 0.56, f + 0.05, f + 0.5, 0x7a5f45, { open: '' }); for (const e of [a + 0.15, b - 0.21]) B.box(e, e + 0.06, 0.05, 0.5, f + 0.4, f + 0.46, 0x5f4936, { open: 'bt' }); } // (its folding bench down)
        else if (k === 5) { for (let v = 0; v < 6; v++) { const v0 = mix(base, top, v / 6), v1 = mix(base, top, (v + 1) / 6); B.quad([a, v0, f + 0.05], [b, v0, f + 0.05], [b, v1, f + 0.03], [a, v1, f + 0.03], 0x8f9290, null, v % 2 ? 0.9 : 1); } } // (a shutter)
        else { HK.pane(a, b, 0.45, top, f + 0.03, true); B.box(a, b, base, 0.45, f, f + 0.06, wood, { open: 'br' }); for (let v = 0; v <= 3; v++) { const e = mix(a, b - 0.05, v / 3); B.box(e, e + 0.05, 0.45, top, f + 0.03, f + 0.08, wood, { open: 'btr' }); } }
      }
      for (let t = 0; t <= n; t++) { const x = clamp(X(t), -U + 0.07, U - 0.07); B.box(x - 0.07, x + 0.07, base, eave + 0.1, f, f + 0.14, dim(wood, 1.12), { open: 'btr' }); }
      B.box(-U, U, top, top + 0.12, f, f + 0.17, dim(wood, 1.1), { open: 'r' });
      if (!s0) { for (let t = 0; t < n * 3; t++) { const x = X(t / 3); B.quad([x + 0.015, eave - 0.38, f + 0.86], [x + bw / 3 - 0.015, eave - 0.38, f + 0.86], [x + bw / 3 - 0.015, eave - 0.1, f + 0.86], [x + 0.015, eave - 0.1, f + 0.86], bar, null, t % 2 ? 1.25 : 1.05); } B.box(-U + 0.03, U - 0.03, eave - 0.14, eave - 0.05, f + 0.8, f + 0.9, wood); } // the boards hung under the lean-to
      // upstairs
      if (!s0) {
        const v0 = y1 + 0.12, v1 = y - 0.16, H = v1 - v0; for (let t = 0; t <= n; t++) { const x = clamp(X(t), -U + 0.07, U - 0.07); B.box(x - 0.06, x + 0.06, y1 - 0.05, y + 0.1, f, f + 0.06, wood, { open: 'btr' }); } B.box(-U, U, y - 0.14, y + 0.02, f, f + 0.09, wood, { open: 'r' }); B.box(-U, U, y1 + 0.02, y1 + 0.14, f, f + 0.08, wood, { open: 'r' });
        if (kind === 'slits') for (let t = 0; t < n; t++) { const x = X(t + 0.5), ww = bw * 0.68, m = 6, a = x - ww / 2; B.quad([a, v0 + H * 0.22, f + 0.012], [a + ww, v0 + H * 0.22, f + 0.012], [a + ww, v0 + H * 0.8, f + 0.012], [a, v0 + H * 0.8, f + 0.012], 0x14110f); for (let k = 0; k <= m; k++) { const e = mix(a, a + ww, k / m); B.box(e - 0.045, e + 0.045, v0 + H * 0.2, v0 + H * 0.82, f, f + 0.05, plaster, { open: 'btr' }); } }
        else { const a = X(r(16) < 0.5 || n < 3 ? 0 : 1) + 0.1, b = X(r(17) < 0.6 ? n : n - 1) - 0.1, m = Math.max(1, Math.round((b - a) / 1.7)); for (let k = 0; k < m; k++) { const x = mix(a, b, (k + 0.5) / m), ww = (b - a) / m - 0.06; if (r(18) < 0.5) HK.lattice(x, ww, v0 + 0.25, H - 0.4, f + 0.04, r(60 + k) < 0.45, { gap: 0.19, hex: bar, day: 0.3 }); else HK.shoji(x, ww, v0 + 0.25, H - 0.4, f + 0.04, r(60 + k) < 0.5, { skirtH: 0, nx: 1, ny: 1 }); } if (r(19) < 0.5) { B.box(a, b, v0 + 0.62, v0 + 0.68, f + 0.24, f + 0.3, wood, { open: '' }); B.box(a, b, v0 + 0.16, v0 + 0.24, f, f + 0.3, wood); for (let k = 0; k <= m * 4; k++) { const e = mix(a + 0.03, b - 0.03, k / (m * 4)); B.box(e - 0.02, e + 0.02, v0 + 0.24, v0 + 0.62, f + 0.25, f + 0.29, wood, { open: 'bt' }); } } }
        if (r(21) < 0.42) for (const s of [-1, 1]) { const x = s * (U - 0.11); B.box(x - 0.1, x + 0.1, y1 + 0.02, y - 0.05, f, f + 0.68, r(22) < 0.5 ? plaster : 0xece7db, { open: '' }); B.box(x - 0.17, x + 0.17, y1 - 0.02, y1 + 0.1, f, f + 0.74, skirtTile, { open: '' }); } // the wings that hold the eave
      }
      // at its foot
      const far1 = (t) => t !== door, z = f + 0.12; if (r(23) < 0.3) for (let t = 0; t < n; t++) if (far1(t)) { const a = X(t) + 0.1, b = X(t + 1) - 0.1, m = Math.round((b - a) / 0.2), C = [[0.55, 0], [0.5, 0.35], [0.34, 0.62], [0.06, 0.78]]; for (let k = 0; k < m; k++) for (let c = 0; c < 3; c++) { const e0 = mix(a, b, k / m), e1 = mix(a, b, (k + 0.9) / m); B.quad([e0, C[c][1], z + C[c][0]], [e1, C[c][1], z + C[c][0]], [e1, C[c + 1][1], z + C[c + 1][0]], [e0, C[c + 1][1], z + C[c + 1][0]], 0xa08a58, null, k % 2 ? 0.86 : 1.04); } B.bar([a, 0.4, z + 0.52], [b, 0.4, z + 0.52], 0.04, 0.04, 0x6f5c36); } // the curved bamboo screen
      else if (r(24) < 0.4) { const a = door ? -U + 0.2 : X(1) + 0.1, b = door ? X(door) - 0.1 : U - 0.2, m = Math.max(2, Math.round((b - a) / 0.6)); for (let k = 0; k <= m; k++) { const e = mix(a, b, k / m); B.box(e - 0.035, e + 0.035, 0, 0.82, z + 0.52, z + 0.59, wood, { open: 'b' }); } for (const v of [0.4, 0.68]) B.bar([a - 0.08, v, z + 0.555], [b + 0.08, v, z + 0.555], 0.07, 0.05, dim(wood, 1.15)); }
      if (r(25) < 0.6) for (let k = 0, c = 1 + Math.floor(r(26) * 4); k < c; k++) { const s = r(27) < 0.5 ? -1 : 1, u = clamp(X(door + 0.5) + s * (bw / 2 + 0.28 + k * 0.42), -U + 0.25, U - 0.25), g = 0.8 + 0.5 * r(70 + k); B.lathe(u, z + 0.8, [[0.11, 0], [0.16, 0.28 * g]], 6, k % 2 ? 0x8a5238 : 0x6c7478, { cap: false }); B.lathe(u, z + 0.8, [[0.12, 0.26 * g], [0.24, 0.42 * g], [0.17, 0.62 * g], [0, 0.78 * g]], 6, (c1, j) => [0x3f5a34, 0x4a6638, 0x36502f][(c1 + j + k) % 3], { turn: k }); }
      if (r(28) < 0.35) { const u = door < n / 2 ? U - 0.55 : -U + 0.55; B.box(u - 0.42, u + 0.42, 0, 0.72, z, z + 0.36, wood, { open: 'b' }); for (let k = 0; k < 7; k++) B.box(u - 0.38 + k * 0.12, u - 0.34 + k * 0.12, 0.06, 0.66, z + 0.36, z + 0.39, dim(wood, 1.3), { open: 'btr' }); } // the air conditioner behind its grille
      return y + rise;
    }

    // ---- a hall on its stone platform, w x d inside the posts ----
    const HALLS = (r) => { const q = r(1); return q < 0.65 ? { roof: TILE[Math.floor(r(2) * 3)], wood: 0x3b2d24, wall: 0xe9e2d2, door: 0x5a4433 } : q < 0.8 ? { roof: 0x6b5f52, wood: 0x44352a, wall: 0xe0d6c2, door: 0x5a4433 } : q < 0.9 ? { roof: TILE[1], wood: 0x4a3e34, wall: 0xf0ece2, door: 0x4a3a2e } : { roof: COPPER, wood: 0xa8432e, wall: 0xf0ebdf, door: 0x8f3a28 }; };
    function hall({ w, d, r, far = 0, low = 0.3 }) {
      const L = HK.level(-w / 2 - 1.2, w / 2 + 1.2, d / 2 + 1.2, { w0: -d / 2 - 1.2 }); low += L.fall; if (!far) HK.stepsDown(L, 0, d / 2 + 2.58, 3.8);
      const U = w / 2, W = d / 2, P = 1.0, H = clamp(w * 0.3, 3.4, 4.6), o = HALLS(r), y = P + H + 0.7, over = clamp(w * 0.16, 1.7, 2.6), n = Math.max(3, 2 * Math.floor(w / 5) + 1), m = Math.max(2, Math.round(d / 2.6)), X = (t) => mix(-U, U, t / n);
      B.box(-U - 1.2, U + 1.2, -low, P - 0.16, -W - 1.2, W + 1.2, 0x8f897e); B.box(-U - 1.3, U + 1.3, P - 0.16, P, -W - 1.3, W + 1.3, 0xb1aba0);
      B.box(-U, U, P, y, -W, W, o.wall, { open: 'bt' }); if (!far) { for (let k = 0; k < 4; k++) B.box(-1.9, 1.9, 0, P * (4 - k) / 5, W + 1.3 + k * 0.32, W + 1.62 + k * 0.32, 0xa39d91, { open: 'br' }); for (const s of [-1, 1]) B.prism([[0, 0], [1.6, 0], [1.6, 0.12], [0.2, P + 0.06], [0, P + 0.06]].map(([a, b]) => [a, b]), 0, 0.01, 0x9d978c, { front: false, back: false }); }
      // the shade under the eaves: a dark band stepping out
      B.box(-U - 0.25, U + 0.25, P + H - 0.1, P + H + 0.25, -W - 0.25, W + 0.25, dim(o.wood, 0.8), { open: 't' }); B.box(-U - 0.75, U + 0.75, P + H + 0.25, y + 0.1, -W - 0.75, W + 0.75, UNDER, { open: 't' });
      if (!far) for (const [turn, a, b, c] of [[0, U, W, n], [Math.PI, U, W, n], [Math.PI / 2, W, U, m], [-Math.PI / 2, W, U, m]]) within(0, 0, 0, turn, () => {
        for (let k = 0; k <= c; k++) { const x = mix(-a, a, k / c); B.lathe(x, b + 0.08, [[0.24, P], [0.22, P + H]], 7, o.wood, { cap: false }); B.box(x - 0.3, x + 0.3, P + H - 0.1, P + H + 0.12, b, b + 0.55, o.wood, { open: 'r' }); B.box(x - 0.62, x + 0.62, P + H + 0.12, P + H + 0.34, b + 0.1, b + 0.95, dim(o.wood, 1.15), { open: 'r' }); }
        for (const v of [P + 0.02, P + H * 0.72, P + H - 0.32]) B.box(-a, a, v, v + 0.24, b, b + 0.16, o.wood, { open: 'r' });
        for (let k = 0; k < c; k++) { const x = mix(-a, a, (k + 0.5) / c), ww = 2 * a / c - 0.5, mid = Math.abs(k - (c - 1) / 2) < (c > 4 ? 1.6 : 0.6); if (turn === Math.PI) continue; if (mid && !turn) HK.shoji(x, ww, P + 0.26, H * 0.72 - 0.3, b + 0.05, r(20 + k) < 0.75, { nx: 2, ny: 3, skirtH: 0.7 }); else if (!turn || k === c - 1) HK.lattice(x, ww * 0.85, P + H * 0.3, H * 0.4, b + 0.03, r(20 + k) < 0.3, { gap: 0.24, hex: o.door, day: 0.3 }); }
      });
      const RU = U + over, RW = W + over; return great({ U: RU, W: RW, y, rise: RW * 0.82, tg: 0.46, ug: RU - RW * 0.42, lift: 0.55, sag: 0.34, hex: o.roof, pitch: far ? 2.6 : 1.15, tips: far ? 0 : 0.5, over: over - 0.7, wood: o.wood, face: o.wall, gold: r(3) < 0.3, thick: 0.26, inset: 0.7, cap: 1.1 });
    }
    // ---- the block seen from the road: wall, gate, gravel, hall ----
    function court({ lo, hi, front, back, r }) {
      const q = r(101), lined = q < 0.35, tint = q < 0.65 ? [0xcdb48a, 0xc5a673][Math.floor(r(102) * 2)] : 0xece8de, set = r(103) < 0.6 ? 1.15 : 0.55, w = front - set, c = mix(lo, hi, 0.5 + (r(104) - 0.5) * 0.12), gw = 2.7, wood = 0x3b2d24, hex = TILE[Math.floor(r(105) * 3)];
      for (const [a, b] of [[lo + 0.1, c - gw], [c + gw, hi - 0.1]]) { const an = B.anchor; HK.anchor(null); wall(a, b, w, { lined, tint, hex, h: 2.35 }); if (set > 1) { if (r(106) < 0.45) { const n = Math.max(2, Math.round((b - a) / 0.7)); for (let k = 0; k < n; k++) { const x = mix(a, b, k / n), y = mix(a, b, (k + 1) / n), h = 0.78 + 0.1 * r(120 + k); B.box(x, y, 0, h, w + 0.54, w + 1.05, [0x3e5a36, 0x48663a, 0x385231][k % 3], { inset: 0.07, top: [0x587842, 0x628248][k % 2] }); } } else B.box(a, b, -0.1, 0.07, w + 0.5, w + 1.1, 0x8d7a5c, { top: [0x8f7d5e, 0x6d7a48][r(107) < 0.5 ? 0 : 1] }); }  HK.anchor(an); }
      // the gate: four great posts, doors standing open, white panels, its own roof
      const plain = B.anchor, L = HK.level(c - gw, c + gw, w + 1.4, { w0: w - 1.4 }); HK.base(L, c - gw - 0.3, c + gw + 0.3, w - 1.5, w + 1.5);
      const P = 1.75, H = 4.0; for (const s of [-1, 1]) { for (const z of [-1.1, 0.15, 1.1]) { B.box(c + s * P - 0.21, c + s * P + 0.21, 0.12, H, w + z - 0.21, w + z + 0.21, wood, { open: 'b' }); B.box(c + s * P - 0.34, c + s * P + 0.34, -0.1, 0.14, w + z - 0.34, w + z + 0.34, FOOT, { inset: 0.05 }); } const a = c + s * P, b = c + s * gw, x0 = Math.min(a, b), x1 = Math.max(a, b); B.box(x0, x1, 0.4, H, w - 0.1, w + 0.1, 0xece6d8, { open: 'b' }); B.box(x0, x1, -0.1, 0.4, w - 0.2, w + 0.2, FOOT); for (const v of [1.1, 2.4, 3.4]) B.box(x0, x1, v, v + 0.18, w - 0.15, w + 0.15, wood, { open: '' }); B.box(c + s * gw - 0.12, c + s * gw + 0.12, 0, H, w - 0.17, w + 0.17, wood, { open: 'b' });
        within(c + s * (P - 0.24), 0, w - 0.1, s * 1.35 , () => { const e = -s * 0.75; B.box(e - 0.75, e + 0.75, 0.2, 3.0, -0.06, 0.06, 0x4a392c, { open: '' }); for (const v of [0.6, 1.5, 2.5]) B.box(e - 0.75, e + 0.75, v, v + 0.12, -0.1, 0.1, 0x2b211a, { open: '' }); }); }
      for (const z of [-1.1, 0.15, 1.1]) B.box(c - P - 0.4, c + P + 0.4, H - 0.45, H - 0.02, w + z - 0.17, w + z + 0.17, wood, { open: '' }); B.box(c - P, c + P, 3.05, 3.55, w + 0.02, w + 0.2, dim(wood, 1.2), { open: '' }); B.box(c - 3.05, c + 3.05, H, H + 0.35, w - 1.4, w + 1.4, UNDER, { open: 't' });
      within(c, 0, w, 0, () => great({ U: 3.75, W: 2.6, y: H + 0.55, rise: 2.0, tg: 0, lift: 0.42, sag: 0.3, hex, pitch: 0.8, tips: 0.42, over: 1.15, wood, face: 0xece6d8, inset: 0.55, thick: 0.2, cap: 0.85 }));
      if (r(108) < 0.7) { G.lathe(c, w + 1.3, [[0.16, 2.75], [0.29, 2.92], [0.3, 3.25], [0.17, 3.42]], 8, LIT); for (const v of [2.7, 3.42]) B.lathe(c, w + 1.3, [[0.16, v], [0.16, v + 0.06]], 8, DARK); }
      // the court: raked gravel, a stone path
      HK.anchor(null);
      const hw = Math.min(hi - lo - 4.6, 17), hd = Math.min(8, hw / 1.7, (w - back) * 0.42), hz = back + hd / 2 + 2.3, z1 = hz + hd / 2 + 2.6; B.box(lo + 0.2, hi - 0.2, -0.05, 0.03, back + 0.4, w - 0.5, 0xd2cab8); for (let k = 0, n = Math.floor((w - 0.8 - z1) / 0.5); k < n; k++) B.quad([lo + 0.5, 0.036, z1 + k * 0.5 + 0.25], [hi - 0.5, 0.036, z1 + k * 0.5 + 0.25], [hi - 0.5, 0.036, z1 + k * 0.5], [lo + 0.5, 0.036, z1 + k * 0.5], 0xe2dbcb);
      for (let k = 0, n = Math.ceil((front - z1 + 0.4) / 0.9); k < n; k++) for (const s of [-1, 0, 1]) { const x = c + s * 0.95, z = front - k * 0.9; B.box(x - 0.45, x + 0.45, 0, 0.07, z - 0.86, z, STONES[(k * 2 + s + 6) % 5], { top: dim(STONES[(k * 3 + s + 6) % 5], 1.25) }); }
      HK.anchor(plain);
      within(c, 0, hz, 0, () => hall({ w: hw, d: hd, r }));
      const trees = []; for (const s of [-1, 1]) if (r(110 + s) < 0.85) trees.push([s > 0 ? hi - 1.7 : lo + 1.7, w - 1.9 - 1.2 * r(112 + s), r(114 + s) < 0.6 ? 'pine' : r(114 + s) < 0.8 ? 'maple' : 'cherry', 0.9 + 0.3 * r(116 + s)]);
      return { lanterns: [[c - 2.5, w - 2.6], [c + 2.5, w - 2.6]], trees };
    }

    // ---- the pagoda ----
    function pagoda({ r, foot = 0.4 }) {
      const q = r(1), red = q > 0.8, wood = red ? 0xa8432e : 0x4a3a2e, wall = q > 0.6 ? 0xd8cfba : 0x54443a, hex = 0x5d6266, k = r(2) < 0.75 ? 1.25 : 1.3, five = r(2) < 0.75, N = five ? 5 : 3, hs = five ? [4.6, 4.2, 4.0, 3.8, 3.6] : [4.6, 4.1, 3.8], bw = (t) => k * mix(6.4, five ? 4.2 : 4.9, t / (N - 1)) / 2, rw = (t) => k * mix(12, five ? 8.8 : 9.8, t / (N - 1)) / 2, P = 1.2;
      B.box(-7.6, 7.6, -foot, 0.12, -7.6, 7.6, 0xb9b09c); B.box(-5.4, 5.4, 0, P - 0.18, -5.4, 5.4, 0x8f897e); B.box(-5.6, 5.6, P - 0.18, P, -5.6, 5.6, 0xb1aba0);
      for (let s = 0; s < 4; s++) within(0, 0, 0, s * Math.PI / 2, () => { for (let c = 0; c < 4; c++) B.box(-1.5, 1.5, 0, P * (4 - c) / 5, 5.6 + c * 0.34, 5.94 + c * 0.34, 0xa39d91, { open: 'br' }); });
      let y = P; for (let t = 0; t < N; t++) {
        const b = bw(t), R = rw(t), h = hs[t] * k, last = t === N - 1, body = h * (t ? 0.52 : 0.62), ye = y + body + 0.75 * k; // (the eave: brackets fill what is between)
        B.box(-b, b, y - 0.4, ye, -b, b, wall, { open: 'bt' }); B.box(-b - 0.35, b + 0.35, y + body, y + body + 0.4 * k, -b - 0.35, b + 0.35, wood, { open: 't' }); B.box(-b - 0.95 * k, b + 0.95 * k, y + body + 0.4 * k, ye + 0.1, -b - 0.95 * k, b + 0.95 * k, UNDER, { open: 't' });
        for (let s = 0; s < 4; s++) within(0, 0, 0, s * Math.PI / 2, () => {
          for (const e of [-1, -0.36, 0.36, 1]) B.box(e * b - 0.2, e * b + 0.2, y - 0.3, y + body, b, b + 0.16, wood, { open: 'btr' }); B.box(-b, b, y + body - 0.4, y + body - 0.1, b, b + 0.18, wood, { open: 'r' });
          B.quad([-b * 0.3, y, b + 0.05], [b * 0.3, y, b + 0.05], [b * 0.3, y + body - 0.45, b + 0.05], [-b * 0.3, y + body - 0.45, b + 0.05], red ? 0x7d2d20 : 0x2e241d); for (const e of [-1, 1]) { const x = e * b * 0.68, a = b * 0.21, v0 = y + body * 0.3, v1 = y + body * 0.76; G.quad([x - a, v0, b + 0.05], [x + a, v0, b + 0.05], [x + a, v1, b + 0.05], [x - a, v1, b + 0.05], SOFT); for (let c = 0; c <= 4; c++) { const u = x + a * (c / 2 - 1); B.box(u - 0.05, u + 0.05, v0, v1, b + 0.05, b + 0.1, wood, { open: 'btr' }); } }
          if (t) { const z = b + 0.62; B.box(-z, z, y - 0.05, y + 0.12, b, z + 0.1, dim(wood, 0.9), { open: 'r' }); for (const v of [0.5, 0.92]) B.box(-z - 0.3, z + 0.3, y + v, y + v + 0.13, z - 0.06, z + 0.07, wood, { open: '' }); for (let c = 0; c <= 6; c++) { const u = mix(-z, z, c / 6); B.box(u - 0.06, u + 0.06, y + 0.1, y + 0.95, z - 0.05, z + 0.05, wood, { open: 'bt' }); } }
          const g = R - 0.12, ly = ye + 0.75 * 0.8; B.lathe(-g, g, [[0.05, ly - 0.75], [0.16, ly - 0.7], [0.1, ly - 0.35]], 5, 0x5f6f6c); // the bell under its corner
        });
        const rise = R * (last ? 0.62 : 0.5), t1 = last ? 1 : clamp(1 - (bw(t + 1) + 0.5) / R, 0.2, 0.8); const top = great({ U: R, W: R, y: ye, rise, tg: 1, ug: 0.01, t1, lift: 0.95, sag: 0.3, hex, pitch: 1.35, over: R - b - 0.8, thick: 0.26, edge: 0x767a7b }); y = last ? ye + rise : top + 0.12;
      }
      // the spire: box, bowl, nine rings, a flame, two balls
      const S = 0x5f6f6c, L = (five ? 10.4 : 8) * k; B.box(-0.75, 0.75, y - 0.7, y + 0.35, -0.75, 0.75, S, { inset: 0.06 }); B.lathe(0, 0, [[0.72, y + 0.35], [0.66, y + 0.7], [0.3, y + 1.0], [0.62, y + 1.2]], 8, S); B.lathe(0, 0, [[0.16, y + 1], [0.1, y + L]], 6, S);
      for (let c = 0; c < 9; c++) { const v = y + 1.7 + c * L * 0.066, a = 0.86 - c * 0.045; B.lathe(0, 0, [[0.12, v - 0.12], [a, v - 0.07], [a, v + 0.09], [0.12, v + 0.14]], 8, c % 2 ? S : 0x6d7e7a); }
      const v = y + 1.7 + 9 * L * 0.066; for (const turn of [0, Math.PI / 2]) within(0, 0, 0, turn, () => B.prism([[-0.12, 0], [0.12, 0], [0.62, 0.7], [0.4, 1.3], [0.12, 1.9], [-0.12, 1.9], [-0.4, 1.3], [-0.62, 0.7]].map(([a, b]) => [a, v + b * L / 13]), -0.05, 0.05, S)); B.lathe(0, 0, [[0, y + L - 0.9], [0.24, y + L - 0.65], [0, y + L - 0.4]], 7, S); B.lathe(0, 0, [[0, y + L - 0.35], [0.3, y + L], [0, y + L + 0.45]], 7, GOLD);
      const trees = []; for (let c = 0; c < 8; c++) { const a = c / 8 * TAU + 0.4 * r(20 + c), R = 10.2 + 1.6 * r(30 + c); trees.push([Math.cos(a) * R, Math.sin(a) * R, ['pine', 'wall', 'pine', 'cherry', 'maple'][Math.floor(r(40 + c) * 5)], 0.95 + 0.4 * r(50 + c)]); } return { trees };
    }

    // ---- stone base: curving out to the ground, big stones, squared blocks up the corners ----
    function stones({ U, W, h, out = 2, y = 0, r, rows = 4, size = 1.3, sides = 4, top = null }) {
      for (let s = 0; s < 4; s++) { if (sides < 4 && s === 2) continue; const a = s % 2 ? W : U, b = s % 2 ? U : W, n = Math.max(4, Math.round(2 * a / size));
        within(0, 0, 0, s * Math.PI / 2, () => {
          const P = (j, q) => { const t = q / rows, o = out * (1 - t) ** 2, inr = j > 0 && j < n && q > 0 && q < rows, jx = inr ? (r(300 + s * 97 + j * 7 + q) - 0.5) * 0.55 : 0, jy = inr ? (r(700 + s * 89 + j * 5 + q) - 0.5) * 0.4 * h / rows : 0, jz = inr ? (r(900 + s * 83 + j * 3 + q) - 0.5) * 0.14 : 0; return [(a + o) * (-1 + 2 * j / n) + jx, y + h * t + jy, b + o + jz]; };
          for (let q = 0; q < rows; q++) for (let j = 0; j < n; j++) { const e = j === 0 || j === n - 1, c = r(1100 + s * 71 + j * 11 + q * 3), hex = e ? ((q + s) % 2 ? 0x9c968a : 0x8b867c) : STONES[Math.floor(c * 5)], k = 0.86 + 0.24 * ((c * 37) % 1); B.quad(P(j, q), P(j + 1, q), P(j + 1, q + 1), P(j, q + 1), hex, [0, y + h * 0.4, 0], k); }
        }); }
      if (top !== null) B.quad([-U, y + h, W], [U, y + h, W], [U, y + h, -W], [-U, y + h, -W], top, [0, y - 9, 0]);
    }
    // ---- a castle: its yard on a low stone base S across, white walls and a turret along the front, the keep behind them ----
    function castle({ S = 28, r, foot = 0.4 }) {
      const q = r(1), black = q > 0.5 && q < 0.8, tiles = q >= 0.8, WALL = 0xeeeae0, DK = tiles ? 0x5a5f63 : 0x2e2a28, hex = r(2) < 0.2 ? COPPER : 0x6b7075, H = S / 2 - 1.4, Y0 = 2.8;
      stones({ U: H, W: H, h: Y0 + foot, y: -foot, out: 1.3, r, rows: 3, size: 1.5, top: 0x9a917c });
      const windows = (a, b, v, n, hh = 0.95) => { for (let k = 0; k < n; k++) { const x = mix(-a, a, (k + 0.5) / n); for (const e of [-0.42, 0.42]) { (r(200 + k + v) < 0.3 ? G : B).quad([x + e - 0.3, v, b + 0.03], [x + e + 0.3, v, b + 0.03], [x + e + 0.3, v + hh, b + 0.03], [x + e - 0.3, v + hh, b + 0.03], r(200 + k + v) < 0.3 ? 0xff3333 : 0x24211f); B.box(x + e - 0.05, x + e + 0.05, v, v + hh, b + 0.03, b + 0.07, WALL, { open: 'btr' }); } B.box(x - 0.8, x + 0.8, v - 0.14, v, b, b + 0.1, DK, { open: 'r' }); } };
      const storey = (a, c, y, h, n) => { B.box(-a, a, y - 0.6, y + h, -c, c, WALL, { open: 'bt' }); if (black || tiles) B.box(-a - 0.06, a + 0.06, y - 0.3, y + h * (tiles ? 0.34 : 0.52), -c - 0.06, c + 0.06, DK, { open: 'b' }); B.box(-a - 0.3, a + 0.3, y + h - 0.12, y + h + 0.12, -c - 0.3, c + 0.3, 0xddd8cc, { open: 't' }); for (const [turn, A, C, m] of [[0, a, c, n], [Math.PI, a, c, n], [Math.PI / 2, c, a, Math.max(1, n - 1)], [-Math.PI / 2, c, a, Math.max(1, n - 1)]]) within(0, 0, 0, turn, () => windows(A, C + (black || tiles ? 0.06 : 0), y + h * 0.42, m, Math.min(1, h * 0.32))); };
      const white = { edge: 0x84888a, under: 0xd6d1c5, wood: 0x3b3733, face: WALL };
      const keep = (ku, kw, four) => within(ku, Y0, kw, 0, () => {
        const bh = 5.4, T = four ? [[7.5, 6, 3.4], [7.3, 5.8, 3.7], [5.7, 4.5, 3.7], [4.2, 3.2, 3.3]] : [[7.5, 6, 3.6], [6.3, 5, 3.8], [4.5, 3.5, 3.4]]; stones({ U: 7.5, W: 6, h: bh, out: 2.3, r: (n) => r(n + 2000), rows: 5, size: 1.25 }); B.box(-7.65, 7.65, bh - 0.05, bh + 0.22, -6.15, 6.15, 0x3b3733);
        let y = bh + 0.2; T.forEach(([a, c, h], t) => {
          storey(a, c, y, h, Math.max(2, Math.round(a / 1.7))); const ov = 1.55, ye = y + h + 0.1, last = t === T.length - 1;
          if (last) { for (let s = 0; s < 4; s++) within(0, 0, 0, s * Math.PI / 2, () => { const A = s % 2 ? c : a, C = s % 2 ? a : c; B.box(-A - 0.6, A + 0.6, y + 0.1, y + 0.24, C, C + 0.7, 0x3b3733, { open: 'r' }); B.box(-A - 0.7, A + 0.7, y + 0.85, y + 0.97, C + 0.55, C + 0.67, 0x3b3733, { open: '' }); for (let k = 0; k <= 7; k++) { const x = mix(-A - 0.6, A + 0.6, k / 7); B.box(x - 0.05, x + 0.05, y + 0.2, y + 0.9, C + 0.56, C + 0.66, 0x3b3733, { open: 'bt' }); } }); great({ U: a + ov, W: c + ov, y: ye, rise: 4.0, tg: 0.42, ug: a - 0.2, lift: 0.55, sag: 0.24, hex, pitch: 1.0, over: ov - 0.25, gold: true, inset: 0.5, cap: 1.1, ...white }); return; }
          const [a2, c2] = T[t + 1], U = a + ov, W = c + ov, rise = W * 0.72, t1 = clamp(1 - c2 / W, 0.1, 0.6), top = great({ U, W, y: ye, rise, tg: Math.max(t1, 0.12), ug: a2, t1, lift: 0.5, sag: 0.2, hex, pitch: 1.15, over: ov - 0.25, ...white });
          // gables: two, one, two, one up the front; one or two on the sides
          const two = t % 2 === (four ? 0 : 1), g = (A, C, A2, C2) => { const w = C + ov * 0.35, dep = w - C2 + 0.3; if (two) for (const s of [-1, 1]) gablet(s * A * 0.52, ye + 0.12, w, 1.75, 1.75, dep, { hex }); else gablet(0, ye + 0.12, w, A * 0.5, t ? 2.3 : 1.9, dep, { hex, round: t === 0 && four }); };
          g(a, c, a2, c2); within(0, 0, 0, Math.PI, () => g(a, c, a2, c2)); for (const s of [1, -1]) within(0, 0, 0, s * Math.PI / 2, () => { const w = a + ov * 0.35; gablet(0, ye + 0.12, w, two ? 2.6 : 1.8, two ? 2.4 : 1.7, w - a2 + 0.3, { hex }); });
          y = top + 0.15;
        });
      });
      const side = r(3) < 0.5 ? -1 : 1; keep(-side * 2.2, -2.6, r(4) < 0.6);
      // the turret at the front corner, white walls from it along three sides
      const tu = side * (H - 3.0), tw = H - 2.7; within(tu, Y0, tw, 0, () => { storey(2.9, 2.5, 0.1, 2.9, 2); const top = great({ U: 4.1, W: 3.7, y: 3.1, rise: 3.7 * 0.7, tg: 0.45, ug: 2.2, t1: 0.42, lift: 0.4, hex, over: 1.0, pitch: 1.1, ...white }); storey(2.2, 1.8, top + 0.1, 2.5, 2); great({ U: 3.4, W: 3.0, y: top + 2.7, rise: 2.4, tg: 0.42, ug: 2.1, lift: 0.4, hex, over: 1.0, pitch: 1.0, cap: 0.8, inset: 0.4, ...white }); });
      const run = (L0, L1, turn, z) => within(0, Y0, 0, turn, () => { B.box(L0, L1, -0.1, 2.0, z - 0.22, z + 0.22, WALL); B.box(L0, L1, 0, 0.75, z + 0.2, z + 0.27, DK, { open: 'r' }); const n = Math.round((L1 - L0) / 2.3); for (let k = 0; k < n; k++) { const x = mix(L0, L1, (k + 0.5) / n); B.quad([x - 0.13, 1.05, z + 0.235], [x + 0.13, 1.05, z + 0.235], [x + 0.13, 1.45, z + 0.235], [x - 0.13, 1.45, z + 0.235], 0x24211f); } capRow(L0, L1, 2.05, z, { half: 0.6, h: 0.34, hex }); });
      if (side > 0) run(-H + 0.3, tu - 2.9, 0, H - 0.4); else run(tu + 2.9, H - 0.3, 0, H - 0.4); run(-H + 0.3, H - 0.3, Math.PI / 2, H - 0.4); run(-H + 0.3, H - 0.3, -Math.PI / 2, H - 0.4);
      const trees = []; for (let k = 0; k < 6; k++) trees.push([(-side * 0.55 + (k - 2.5) * 0.26 * -side) * H * 0.8, H - 2.6 - 1.4 * r(60 + k), k % 3 === 1 ? 'cherry' : 'pine', 0.8 + 0.35 * r(70 + k), Y0]); for (let k = 0; k < 5; k++) trees.push([mix(-H, H, (k + r(80 + k)) / 5), S / 2 + 1.6 + r(85 + k) * 1.4, k % 2 ? 'pine' : 'cherry', 1 + 0.3 * r(90 + k), 0]); return { trees };
    }
    return { machiya, hall, court, wall, pagoda, castle, great, gablet, stones };
  }
  return { kit };
}
