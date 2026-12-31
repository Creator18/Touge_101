import * as THREE from 'three';
import { straw } from './coast.js';
import { planter } from './pine.js';
import { surfGeometry } from './surf.js';
import { Cache } from './memory.js';

// The shore below the slope (design/zones/beach.md): from the foot of the sea-side slope to the water, and the
// shallows. It curves in bays. One kind runs into the next along the coast:
//
//   sand      a broad pale beach, darker where it is wet, a line of weed and driftwood; pines behind, now and
//             then a plain wooden torii or a skiff drawn up
//   shingle   grey stones: a pale storm ridge, dark below it
//   ledge     flat slabs of tan rock, half in the water, and little sand
//   blocks    (over sand or shingle) a low concrete wall with tetrapods piled along it
//
// The water itself, its breakers and the wash up the sand: surf.js.
//
//   const shore = createShore({ … });
//   shore.own(i)                       does this module draw the land over i … i+1, from FROM m out to the sea?
//   shore.ground(i, o)                 its height there (null: not drawn here)
//   shore.sand(i, o)                   the beach's colour there (for coast.js, which draws its upper strip)
//   yield* shore.build(i0, i1, land)   ground, rocks and things into `land`; → { wood: {pos, rgb}, water: { sheet, wave } }
//   shore.marks(i0, i1), shore.edge(i)  dev: what is where, and how far out the water's edge is
//
// i: samples along the road (may fall between two); o: m from the road's edge (HALF + lay-by). All from hash().

export const FROM = 75; // m out: a row of world.js's OFFS (and coast.js's FOOT)
const CELL = 4, SHORE = -42.7, HOLD = 26;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SAND = [0xe2d3ab, 0xdccca2, 0xe7dab6], DAMP = [0xc3b084, 0xbba87d], WETSAND = [0x9d8c69, 0x958462];
const SHINGLE = [0xada99f, 0xa19d93, 0xb8b4aa], GREY = [0x8b8881, 0x827f79], WETGREY = [0x605f5d, 0x575654];
const TAN = [0xab987a, 0x9f8d70, 0xb6a485], WETROCK = [0x625648, 0x574c40, 0x6c6051], WEED = [0x5c4a33, 0x6a5538], WOOD = [0xa99d8c, 0x978b7b, 0xb8ad9d];
const CAST = [0xb4b1a8, 0xa7a49b, 0xbfbcb3], WETCAST = [0x77756e, 0x6d6b65];
const REEF = [0x4a8b9c, 0x43818f], FOAM = [0xf3f8f6, 0xe9f1f1];
// Down the beach: how far to the water (0 … 1), and metres above the sea, for each kind.
const ROWS = [[0, 0, 0, 0], [0.2, 3.1, 3.4, 2.8], [0.42, 2.3, 3.3, 2], [0.62, 1.75, 2, 1.5], [0.8, 0.95, 1.1, 0.8], [0.92, 0.32, 0.4, 0.3], [1, 0.02, 0.02, 0.02]];

export function createShore({ S, DS, HALF, VAL, SEA, OFFS, landPt, section, open, taken, stream, blocky, elevation, footY, bank, noise, hash, ch }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const cell = memo(20000, (k) => { if (taken(k * CELL)) return false; for (let q = 0; q <= CELL; q++) if (!open(k * CELL + q)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const K0 = OFFS.indexOf(FROM);
  // How much of its own shape it may have: none where the next land begins.
  const hold = memo(40000, (i) => { const k = Math.floor(i / CELL), n = Math.ceil(HOLD / CELL) + 1; let d = HOLD; for (let q = k - n; q <= k + n; q++) if (!cell(q)) d = Math.min(d, i < q * CELL ? q * CELL - i : i > (q + 1) * CELL ? i - (q + 1) * CELL : 0); return ease(0, HOLD, d); });
  // How much shingle and how much ledge (the rest sand).
  const kinds = memo(40000, (i) => { const n = noise('shoreKind', i, 95) + 0.12 * noise('shoreKindS', i, 9); return [ease(-0.12, -0.3, n) || (n < -0.3 ? 1 : 0), ease(0.24, 0.4, n)]; });
  const kindAt = (i, r = 0.5) => { const [g, l] = kinds(Math.round(i)); return g > r ? 'shingle' : l > r ? 'ledge' : 'sand'; };
  const guard = memo(40000, (i) => (blocky(i) ? 1 : ease(0.3, 0.42, noise('tetra', i, 52))) * (1 - kinds(i)[1]) * (hold(i) > 0.9 ? 1 : 0)); // (the wall and its tetrapods)

  const plainRow = (i) => section(i, VAL).slice(K0).map((q) => [q[0] - HALF - S(i).lay, q[1]]);
  const ends = memo(4000, (i) => { // the plain section, cut off where it would go on as painted sea
    const pts = plainRow(i), n = pts.findIndex((q) => q[1] < SHORE), a = pts[n - 1], t = n > 0 ? (SHORE - a[1]) / (pts[n][1] - a[1]) : 0;
    return n > 0 ? [...pts.slice(0, n), [mix(a[0], pts[n][0], t), SHORE], [mix(a[0], pts[n][0], t) + 2.5, SEA + 0.02]] : [pts[0], [pts[0][0] + 2.5, SEA + 0.02]];
  });
  // How far out the water's edge is.
  const water = memo(40000, (i) => {
    const [g, l] = kinds(i), free = clamp(102 + 13 * noise('bay', i, 40) + 2.2 * noise('cusp', i, 5) - 4 * g - 8 * l, 85, 120);
    return mix(ends(i).at(-1)[0], free, hold(i));
  });
  const lerped = (X, f) => { const a = Math.floor(X), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const column = memo(6000, (i) => {
    const h = hold(i);
    if (h <= 0) return { i, end: true, pts: ends(i) };
    const E = ends(i), W = water(i), [g, l] = kinds(i), y0 = E[0][1], J = (n) => (hash(ch('shoreJ'), i, n) - 0.5) * h;
    const plain = (o) => { let k = 1; while (k < E.length - 1 && E[k][0] < o) k++; return mix(E[k - 1][1], E[k][1], clamp((o - E[k - 1][0]) / (E[k][0] - E[k - 1][0]))); };
    return { i, pts: ROWS.map(([t, a, b, c], n) => {
      if (n === 0) return [FROM, y0];
      const o = n === 6 ? W : mix(FROM, W, t + J(n) * 0.09), own = Math.min(SEA + mix(mix(a, b, g), c, l) * (1 + 0.5 * J(n + 10)), mix(y0, SEA, t * 0.7)); // (never above the slope's foot)
      return [o, n === 6 ? SEA + 0.02 : Math.max(SEA + 0.05, mix(plain(o), own, h))];
    }) };
  });
  const cut = (i, n) => hash(ch('shoreCut'), i, n) < 0.5; // which way a facet pair is split
  const inside = (t, o, a, b, c) => { // height on the facet a b c (each [t, o, y]), if (t, o) lies on it
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) return null;
    const u = ((b[1] - c[1]) * (t - c[0]) + (c[0] - b[0]) * (o - c[1])) / d, v = ((c[1] - a[1]) * (t - c[0]) + (a[0] - c[0]) * (o - c[1])) / d, w = 1 - u - v;
    return u > -1e-6 && v > -1e-6 && w > -1e-6 ? u * a[2] + v * b[2] + w * c[2] : null;
  };
  const edge = (X) => { const k = Math.floor(X / CELL) * CELL; return own(X) ? mix(column(k).pts.at(-1)[0], column(k + CELL).pts.at(-1)[0], (X - k) / CELL) : null; }; // (as drawn)
  const base = (X, o) => { // the drawn height: on the very facets build() draws
    const k = Math.floor(X / CELL) * CELL, ca = column(k), cb = column(k + CELL), A = ca.pts, B = cb.pts, t = (X - k) / CELL;
    if (!ca.end && !cb.end) {
      const a = (n) => [0, ...A[n]], b = (n) => [1, ...B[n]]; let y = null;
      if (o < Math.max(A[1][0], B[1][0])) {
        const L = (q) => { const s = section(k + q, VAL)[K0]; return [q / CELL, FROM, s[1]]; };
        for (let q = 0; q < CELL && y === null; q++) y = inside(t, o, L(q), L(q + 1), q < CELL / 2 ? a(1) : b(1));
        y ??= inside(t, o, L(CELL / 2), b(1), a(1));
      }
      for (let n = 1; n < ROWS.length - 1 && y === null; n++) {
        if (o > Math.max(A[n + 1][0], B[n + 1][0])) continue;
        y = cut(k, n) ? inside(t, o, a(n), b(n), a(n + 1)) ?? inside(t, o, b(n), b(n + 1), a(n + 1)) : inside(t, o, a(n), b(n), b(n + 1)) ?? inside(t, o, a(n), b(n + 1), a(n + 1));
      }
      if (y !== null) return y;
    }
    const at = (P) => { let n = 1; while (n < P.length - 1 && P[n][0] < o) n++; return o >= P.at(-1)[0] ? SEA : mix(P[n - 1][1], P[n][1], clamp((o - P[n - 1][0]) / Math.max(0.01, P[n][0] - P[n - 1][0]))); };
    return mix(at(A), at(B), t);
  };
  const ground = (i, o) => (o < FROM || !own(i) ? null : base(i, o));
  function P(X, o, y) {
    const i = Math.floor(X), f = X - i, p = landPt(i, VAL, HALF + S(i).lay + o, y);
    if (f < 1e-6) return p;
    const q = landPt(i + 1, VAL, HALF + S(i + 1).lay + o, y);
    return [mix(p[0], q[0], f), y, mix(p[2], q[2], f)];
  }
  // lift() squeezes what lies between the sea and a low road: the height to give so a thing comes out its real size.
  const rise = (z) => { const e = elevation(z), g = 1 + e / -SEA, up = (y) => (y < SEA ? y : y < 0 ? SEA + (y - SEA) * g : y + e), down = (y) => (y < SEA ? y : y < e ? SEA + (y - SEA) / g : y - e); return (y0, dy) => down(up(y0) + dy); };

  const tint = (list, a, b, by = 0.06) => new THREE.Color(list[Math.floor(hash(ch('shoreHue'), a, b) * list.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('shoreTone'), a, b));
  // One thing to find to every 300 m or so of coast: { i, what }.
  const find = (k) => {
    const h = (q) => hash(ch('shoreFind'), k, q); if (h(1) > 0.8) return null;
    for (let t = 0; t < 5; t++) { // (the first of a few places that will do)
      const i = k * 150 + Math.floor(h(8 + t) * 149); if (!own(i) || hold(i) < 0.95 || kinds(i)[1] > 0.3 || guard(i) > 0 || stream(i, 14)) continue;
      return { i, what: h(2) < 0.45 && kinds(i)[0] < 0.3 ? 'torii' : 'skiff' };
    }
    return null;
  };
  const pick = (i, key, band) => { const k = kindAt(i, 0.25 + 0.5 * hash(ch('shoreMix'), Math.floor(i), key)); return (k === 'shingle' ? [SHINGLE, GREY, WETGREY] : k === 'ledge' ? [SAND, DAMP, WETROCK] : [SAND, DAMP, WETSAND])[band]; };
  const sand = (i, o) => tint(own(i) ? pick(i, Math.floor(o / 7), 0) : SAND, Math.floor(i / 3), Math.floor(o / 6), 0.05);

  function* build(i0, i1, land) {
    let any = false; for (let i = i0 - CELL; i <= i1 && !any; i += CELL) any = own(i);
    if (!any) return { wood: null, water: null };
    const face = (a, b, c, col) => { land.p.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) land.c.push(col.r, col.g, col.b); }; // (i up the coast, o out: the known winding)
    const wood = planter({ hash, ch, rise, name: 'shorePine' });
    // ---- the ground ----
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue;
      const A = column(i), B = column(i + CELL), a = A.pts.map(([o, y]) => P(i, o, y)), b = B.pts.map(([o, y]) => P(i + CELL, o, y));
      const line = Array.from({ length: CELL + 1 }, (_, q) => { const s = section(i + q, VAL)[K0]; return landPt(i + q, VAL, s[0], s[1]); }); // (a point to each sample, as the slope's foot has)
      const band = (n, t) => { const r = n + (t ? 0.3 : 0) + 0.5 * hash(ch('shoreBand'), i, n * 2 + t); return r < 3.7 ? 0 : r < 4.9 ? 1 : 2; };
      for (let q = 0; q < CELL; q++) face(line[q], line[q + 1], q < CELL / 2 ? a[1] : b[1], tint(pick(i + q, q, 0), i + q, 40));
      face(line[CELL / 2], b[1], a[1], tint(pick(i + 1, 5, 0), i, 41));
      if (A.end || B.end) {
        let s = 1, t = 1; const pa = A.pts, pb = B.pts;
        while (s < a.length - 1 || t < b.length - 1) {
          const low = Math.min(pa[s][1], pb[t][1]) < SEA + 1.2, col = tint(pick(i + 1, s * 8 + t, low ? 1 : 0), i, s * 8 + t);
          if (t >= b.length - 1 || (s < a.length - 1 && pa[s + 1][0] + pa[s][0] <= pb[t + 1][0] + pb[t][0])) { face(a[s], b[t], a[s + 1], col); s++; } else { face(a[s], b[t], b[t + 1], col); t++; }
        }
      } else for (let n = 1; n < ROWS.length - 1; n++) {
        const col = (t) => tint(pick(i + 1 + 2 * t, n * 2 + t, band(n, t)), i + t, n, band(n, t) ? 0.05 : 0.07);
        if (cut(i, n)) { face(a[n], b[n], a[n + 1], col(0)); face(b[n], b[n + 1], a[n + 1], col(1)); } else { face(a[n], b[n], b[n + 1], col(0)); face(a[n], b[n + 1], a[n + 1], col(1)); }
      }
    }
    yield;

    // ---- things on it ----
    const lift = (z) => rise(z);
    // A closed shape of rings, bottom to top: [[x, dy, z] …], dy in real metres over y.
    const loft = (y, z0, rings, col, cap = true) => {
      const at = lift(z0), R = rings.map((r) => r.map((p) => [p[0], Math.max(SEA, at(y, p[1])), p[2]])), N = R[0].length;
      for (let l = 0; l + 1 < R.length; l++) for (let e = 0; e < N; e++) { const f = (e + 1) % N; face(R[l][e], R[l + 1][e], R[l][f], col(l, e, 0)); face(R[l][f], R[l + 1][e], R[l + 1][f], col(l, e, 1)); }
      if (cap) { const T = R.at(-1), m = [0, 1, 2].map((c) => T.reduce((s, p) => s + p[c] / N, 0)); for (let e = 0; e < N; e++) face(T[e], m, T[(e + 1) % N], col(R.length, e, 0)); }
    };
    const foams = []; // [x, z, r, key]: the white round a rock in the water
    const free = (X, o, r) => !stream(X, r) && o > FROM - 2;
    const rock = (X, o, rx, rz, H, key, dry, wet) => { // a slab or a boulder: tilted, flat-topped
      const g = base(X, o), [x, , z] = P(X, o, 0), h = (q) => hash(ch('shoreRock'), key, q), N = 7, turn = h(0) * 6.28, tilt = (h(1) - 0.5) * 0.5, ta = h(2) * 6.28;
      const ring = (k, r, y) => Array.from({ length: N }, (_, e) => { const a = turn + ((e + (h(4 + e) - 0.5) * 0.6) / N) * 6.283, w = r * (0.8 + 0.35 * hash(ch('shoreRockV'), key, k * 8 + e)), c = Math.cos(a) * w * rx, s = Math.sin(a) * w * rz; return [x + c, y + (k ? H * tilt * Math.cos(a - ta) + H * 0.2 * (hash(ch('shoreRockV'), key, 64 + k * 8 + e) - 0.5) : 0), z + s]; });
      const damp = g < SEA + 0.6;
      loft(g, z, [ring(0, 1.06, -0.3), ring(1, 1, H * 0.45), ring(2, 0.76, H)], (l, e, t) => tint(l === 0 && damp ? wet : dry, key, l * 16 + e * 2 + t, 0.1));
      if (damp) foams.push([x, z, rx, rz, key]);
    };
    for (let i = i0; i < i1; i++) {
      if (!own(i)) continue;
      const [g, l] = kinds(i), W = water(i), H = hold(i), h = (q) => hash(ch('shoreAt'), i, q), k = kindAt(i);
      if (H < 0.35) continue;
      // Ledges: long slabs lying along the shore, in groups; a few loose rocks off any beach.
      for (let q = 0; q < 3; q++) {
        const o = W - 11 + 27 * h(q * 8 + 1), cl = noise('reef', i + o * 0.4, 7); if (h(q * 8) > l * 0.85 * (cl > -0.1 ? 1 : 0.15) || !free(i, o, 7)) continue;
        const rz = 2 + 4.5 * h(q * 8 + 2) ** 1.5, rx = rz * (0.45 + 0.35 * h(q * 8 + 3)); rock(i, o, rx, rz, 0.5 + 1.3 * h(q * 8 + 4), i * 32 + q, TAN, WETROCK);
      }
      if (h(30) < 0.05 + 0.05 * g && l < 0.5 && noise('reef', i, 9) > 0) { const n = 1 + Math.floor(h(31) * 4); for (let q = 0; q < n; q++) { const r = 0.5 + 1.8 * hash(ch('shoreLone'), i, q * 3), X = i + (hash(ch('shoreLone'), i, q * 3 + 1) - 0.5) * 4, o = W - 3 + 12 * hash(ch('shoreLone'), i, q * 3 + 2); if (own(X) && free(X, o, r)) rock(X, o, r, r * 1.2, r * 0.8, i * 32 + 8 + q, k === 'shingle' ? GREY : TAN, WETROCK); } }
      // Stones gathered at the foot of the bank.
      if (h(33) < 0.12 + 0.4 * g + 0.3 * l) { const r = 0.35 + 0.9 * h(34) ** 2, o = FROM + 0.5 + 5 * h(35) ** 2; if (free(i, o, r)) rock(i + h(36) * 0.9, o, r, r * 1.15, r * 1.1, i * 32 + 16, k === 'shingle' ? SHINGLE : TAN, WETROCK); }
      // The last high tide: weed in a broken line, driftwood thrown up on it.
      const tide = (X) => mix(FROM, lerped(X, water), 0.6) + 1.3 * noise('tide', X, 6);
      if (l < 0.5 && guard(i) < 0.5 && noise('weed', i, 9) > -0.4) for (let q = 0; q < 4; q++) {
        const u = (c) => hash(ch('shoreWeed'), i, q * 8 + c), X = i + (q + u(0)) / 4; if (!own(X) || u(6) < 0.2) continue;
        const o = tide(X) + (u(1) - 0.5) * 0.9, L = 0.2 + 0.55 * u(2), w = 0.12 + 0.3 * u(3) ** 2, a = (u(4) - 0.5) * 1.1, V = (s, t) => { const o2 = o + t * w + s * L * Math.sin(a), X2 = X + s * L * Math.cos(a) / DS, p = P(X2, o2, 0); p[1] = base(X2, o2) + (s ? 0.05 : 0.16); return p; }, A = V(-1, 0), B = V(1, 0.2), T = V(0, 1), U = V(0.1, -1), c = tint(WEED, i, q, 0.2);
        face(A, B, T, c); face(U, B, A, c);
      }
      if (l < 0.6 && guard(i) < 0.5 && h(44) < 0.05 + 0.08 * g && noise('drift', i, 12) > -0.15) for (let q = 0, n = 1 + Math.floor(h(45) * 3.4); q < n; q++) {
        const u = (c) => hash(ch('shoreLog'), i, q * 8 + c), X = i + (u(0) - 0.5) * 2, o = tide(i) - 1.5 - 4 * u(1); if (!own(X) || o < FROM + 1 || !free(X, o, 4)) continue;
        const L = 1.5 + 3.8 * u(2) ** 1.3, r = 0.14 + 0.16 * u(3), a = 1.57 + (u(4) - 0.5) * 1.7, [x, , z] = P(X, o, 0), y = base(X, o), dx = Math.cos(a), dz = Math.sin(a), round = (s, r2, up) => Array.from({ length: 5 }, (_, e) => { const v = (e / 5) * 6.283; return [x + dx * s - dz * Math.cos(v) * r2, up + r + Math.sin(v) * r2, z + dz * s + dx * Math.cos(v) * r2]; });
        loft(y, z, [round(L / 2, r * 0.55, 0.15 * u(5)), round(0, r * 0.9, 0), round(-L / 2, r, 0.1)], (l2, e, t) => tint(WOOD, i * 8 + q, e, 0.12)); }
    }
    yield;
    // The wall, and tetrapods heaped along its foot.
    const wallO = (i) => Math.max(FROM + 2.5, water(i) - 9.5), wallH = 1.9;
    for (let i = i0; i < i1; i++) {
      if (!own(i) || guard(i) < 0.5 || stream(i, 6)) continue;
      if (own(i + 1)) {
        const near = (q) => guard(q) >= 0.5 && !stream(q, 6), at = (q) => { const o = wallO(q), y = base(q, o), up = lift(P(q, o, 0)[2]); return [[o, y - 0.8], [o, up(y, wallH)], [o + 0.7, up(y, wallH)], [o + 1.5, base(q, o + 1.5) - 0.8]].map(([a, b]) => P(q, a, b)); }, A = at(i), B = at(i + 1), c = (n) => tint(CAST, i >> 2, n, 0.08);
        if (near(i + 1)) for (let q = 0; q < 3; q++) { face(A[q], B[q], B[q + 1], c(q)); face(A[q], B[q + 1], A[q + 1], c(q)); }
        const cap = (Q, s) => { const t = s ? [0, 1, 2, 3] : [3, 2, 1, 0]; face(Q[t[0]], Q[t[1]], Q[t[2]], c(5)); face(Q[t[0]], Q[t[2]], Q[t[3]], c(5)); };
        if (!near(i - 1) || !own(i - 1)) cap(A, 0); if (!near(i + 1)) cap(A, 1);
      }
      for (let q = 0; q < 3; q++) {
        const h = (c) => hash(ch('tetrapod'), i, q * 8 + c); if (h(0) > [0.85, 0.8, 0.6][q]) continue;
        const X = i + (h(1) - 0.5) * 0.7 + 0.5, o = wallO(i) + 2.9 + q * 2.1 + (h(2) - 0.5) * 0.8, y = base(X, o), [x, , z] = P(X, o, 0), s = 1.25 + 0.2 * h(3), up = lift(z), key = i * 8 + q;
        const a = h(4) * 6.28, b = h(5) * 6.28, e = new THREE.Euler(a, b, h(6) * 6.28), cy = (q === 1 ? 0.95 : 0.55) * s;
        for (let n = 0; n < 4; n++) {
          const d = new THREE.Vector3(...[[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]][n]).normalize().applyEuler(e), u = new THREE.Vector3(d.z, 0, -d.x); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); const v = d.clone().cross(u);
          const R = [[0, 0.62], [1.45, 0.36]].map(([t, r]) => Array.from({ length: 6 }, (_, m) => { const g = -(m / 6) * 6.283; return [x + s * (d.x * t + (u.x * Math.cos(g) + v.x * Math.sin(g)) * r), Math.max(SEA, up(y, cy + s * (d.y * t + (u.y * Math.cos(g) + v.y * Math.sin(g)) * r))), z + s * (d.z * t + (u.z * Math.cos(g) + v.z * Math.sin(g)) * r)]; }));
          const c = (m) => tint(q > 0 && d.y < 0 ? WETCAST : CAST, key, n * 8 + m, 0.07);
          for (let m = 0; m < 6; m++) { const f = (m + 1) % 6; face(R[0][m], R[0][f], R[1][m], c(m)); face(R[0][f], R[1][f], R[1][m], c(m)); }
          for (let m = 1; m < 5; m++) face(R[1][0], R[1][m], R[1][m + 1], c(7));
        }
      }
      if ((i & 3) === 3) yield;
    }
    yield;
    // One thing to find on some of the sand: a torii facing the sea, or a skiff drawn up.
    const box = (x, y, z, w, H, d, yaw, col, tilt = 0) => { // (middle of its foot; w across the coast's line)
      const c = Math.cos(yaw), s = Math.sin(yaw), q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c, b]);
      loft(y[0], z, [q.map(([a, b]) => [a, y[1], b]), q.map(([a, b, t]) => [a, y[1] + H + tilt * Math.abs(t), b])], () => col);
    };
    for (let k = Math.floor(i0 / 150); k * 150 < i1; k++) {
      const f = find(k); if (!f || f.i < i0 || f.i >= i1) continue;
      const { i, what } = f, h = (q) => hash(ch('shoreFind'), k, q);
      const W = water(i), o = mix(FROM, W, 0.52), y = base(i, o), [x, , z] = P(i, o, 0);
      if (what === 'torii') { // plain weathered wood, as at Ubara
        const c = new THREE.Color(0xcfc6b4), d = new THREE.Color(0xb7ad9a);
        for (const s of [-1, 1]) { box(x, [y, -0.4], z + s * 1.75, 0.34, 4.6, 0.34, 0, c); box(x, [y, -0.3], z + s * 1.75, 0.75, 0.75, 0.75, 0, new THREE.Color(0x9d998f)); }
        box(x, [y, 3.05], z, 0.2, 0.3, 4.3, 0, d); box(x, [y, 4.05], z, 0.42, 0.36, 5.6, 0, c, 0.06);
      } else { // a fibreglass skiff on two logs
        const yaw = 0.3 * (h(3) - 0.5) + (h(4) < 0.5 ? 0 : 3.14), c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
        const hull = [[-2.6, 0.62, 0], [-0.4, 0.78, 0], [1.6, 0.62, 0.12], [3, 0.06, 0.5]], ring = (f, up) => [...hull.map(([a, b, r]) => [...at(a * (f < 1 ? 0.9 : 1), b * f), up(r)]), ...hull.map(([a, b, r]) => [...at(a * (f < 1 ? 0.9 : 1), -b * f), up(r)]).reverse()].map(([a, b, r]) => [a, r, b]).reverse();
        const white = new THREE.Color(0xeef0ec), blue = new THREE.Color([0x3f78a8, 0x3c8a7c, 0xb5463a][Math.floor(h(5) * 3)]), inside = new THREE.Color(0xb9c4c4);
        loft(y, z, [ring(0.55, (r) => 0.25 + r * 0.7), ring(0.98, (r) => 0.72 + r), ring(1, (r) => 0.92 + r), ring(0.86, (r) => 0.9 + r), ring(0.7, (r) => 0.5 + r * 0.8)], (l) => (l === 0 ? white : l === 1 ? blue : l === 2 ? white : inside));
        for (const a of [-1.4, 1]) { const [lx, lz] = at(a, 0); box(lx, [y, 0], lz, 0.24, 0.24, 2, yaw, tint(WOOD, k, a > 0 ? 1 : 0)); }
      }
    }
    // Pines behind the sand, in groves.
    for (let i = i0; i < i1; i++) for (let q = 0; q < 2; q++) {
      const h = (c) => hash(ch('shorePineAt'), i, q * 8 + c), X = i + h(0) * 0.99; if (!own(i) || stream(X, 6) || kindAt(i) === 'ledge') continue;
      const thick = noise('matsu', i, 24); if (thick < 0.12 || h(1) > 0.16 + 0.35 * clamp(thick)) continue;
      const o = bank(i) - 1 - 9 * h(2), [x, , z] = P(X, o, 0), H = 5.5 + 4.5 * h(3); wood.pine(x, footY(i, o), z, H, i * 4 + q);
    }
    yield;

    // ---- the water (surf.js), and what lies in the shallows ----
    const pos = [], rgb = [], Y = SEA + 0.1, at = (X, o) => P(X, o, Y);
    const flat = (a, b, c, col) => { pos.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) rgb.push(col.r, col.g, col.b); };
    for (let i = i0; i < i1; i++) if (own(i) && hold(i) > 0.9) for (let q = 0; q < 2; q++) { // weed and rock seen through it
      const h = (c) => hash(ch('shallowReef'), i, q * 24 + c), o = water(i) + 4 + 14 * h(1); if (h(0) > 0.1 + 0.4 * kinds(i)[1] || noise('reef', i + o * 0.4, 7) < 0) continue;
      const [x, , z] = at(i, o), r = 1.4 + 3.2 * h(2), N = 6, c = tint(REEF, i, q, 0.05), V = (e) => { const a = (e / N) * 6.283, w = r * (0.6 + 0.6 * h(4 + e % N)); return [x + Math.cos(a) * w * 0.6, Y, z + Math.sin(a) * w * 1.3]; }; for (let e = 0; e < N; e++) flat([x, Y, z], V(e + 1), V(e), c); }
    for (const [x, z, rx, rz, key] of foams) { const N = 12, c = tint(FOAM, key, 0, 0.03), V = (e) => { const a = (e / N) * 6.283, w = 1.02 + (e & 1 ? 0.08 : 0.42) * hash(ch('shoreFoam'), key, e % N) + 0.5 / Math.max(rx, rz); return [x + Math.cos(a) * rx * w, Y, z + Math.sin(a) * rz * w]; }; for (let e = 0; e < N; e++) flat([x, Y, z], V(e + 1), V(e), c); }
    yield;
    const line = (i) => edge(i) ?? edge(i - 0.001) ?? water(i);
    const water3 = surfGeometry({
      i0, i1, DS, on: own, extra: { pos, rgb }, rnd: (i, q) => hash(ch('spray'), i, q),
      at: (i, d) => { const o = line(i) + d; return P(i, o, d >= -0.01 ? Y : Math.max(Y, (own(i) ? base(i, o) : base(i - 0.001, o)) + 0.12)); },
      strength: (i, w) => hold(i) * ease(-0.3, 0.3, noise(`swell${w}`, i, 17)) * (0.8 + 0.2 * noise('swellH', i + w * 31, 6)),
      phase: (i) => 0.16 * noise('swellAt', i, 60) + 8,
      far: (i) => 4 + hold(i) * (22 + 7 * noise('barO', i, 18)) * (1 - 0.25 * kinds(i)[1]),
    });
    return { wood: wood.pos.length ? wood : null, water: water3 };
  }
  const marks = (i0, i1) => { const out = []; let was = null; for (let i = Math.floor(i0 / CELL) * CELL; i < i1; i += CELL) { const kind = own(i) ? kindAt(i) + (guard(i) > 0.5 ? ' blocks' : '') : ''; if (!was || was.kind !== kind) out.push(was = { kind, from: i * DS }); was.to = (i + CELL) * DS; } for (let k = Math.floor(i0 / 150); k * 150 < i1; k++) { const f = find(k); if (f) out.push({ kind: f.what, from: f.i * DS, to: f.i * DS }); } return out.filter((r) => r.kind); };
  return { own, ground, sand, build, marks, edge, ends };
}
