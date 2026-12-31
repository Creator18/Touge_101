import * as THREE from 'three';

// England's beaches (design/zones/shingle.md): under the shore road's promenade its sea wall and the shingle in front
// of it, and the shingle at the foot of the boulevard's bank, the village's cliff and the moor.
//
//   the wall     flint between dressed ribs, a concrete wall that curls over at the top, or broad steps, in turn along
//                the front; a coping on it, a pier where one gives way to the next
//   the shingle  a level terrace by the wall (the huts stand on it), a storm ridge, then ledge below ledge, each left
//                by a tide, to the water; pale and warm above, dark where it is wet
//   groynes      timber or concrete, from the ridge out into the water; the shingle lies heaped on one side of each and
//                scoured away on the other, so the water's edge is a row of teeth; some end in a beacon
//   on it        boats drawn up, lobster pots, weed, sea kale, stones
//
//   const shingle = createShingle({ … });
//   shingle.own(i), shingle.from(i)       is the land over i … i + 1 drawn here, and from how far out (a row of OFFS)?
//   shingle.ground(i, o)                  its height there (null: not here)
//   yield* shingle.build(i0, i1, land)    ground, wall, groynes, boats into `land`; returns the water: { sheet, wave }
//   yield* shingle.dress(i0, i1, T)       near the road: stones, plants, weed, pots into `T`
//   shingle.marks(i0, i1)                 dev: what is where
//
// i: samples along the road; o: m from its edge (HALF + lay-by). Y: real metres above the sea, once lift() is done with
// it (the shore road runs 2.6 m above the sea, and what lies between is squashed 17 to 1). All from hash(), no rand().

import { surfGeometry } from './surf.js';
import { Cache } from './memory.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const HOLD = 10, WALL = 5.6, TOE = 7.4, GRO = 24, OUT = 17.7; // (OUT: a groyne's landward end, clear of the huts' steps)
// For each kind of road: where this begins, the foot of what is above, the water's edge; how much of the beach is level;
// the height of its top and of the ridge.
const KIND = {
  shore: { from: WALL, foot: TOE, water: 41, flat: 0.3, base: 1.35, ridge: 0.62 },
  boulevard: { from: 50, foot: 79, water: 101, flat: 0.06, base: 1.9, ridge: 0.5 },
  moor: { from: 95, foot: 101, water: 114, flat: 0.04, base: 1.3, ridge: 0.3 },
  cotswold: { from: 95, foot: 141, water: 163, flat: 0.06, base: 1.8, ridge: 0.45 },
};
const NAMES = Object.keys(KIND);
const FALL = [[0, 1], [0.06, 0.985], [0.12, 0.93], [0.2, 0.7], [0.29, 0.66], [0.37, 0.6], [0.45, 0.41], [0.54, 0.37], [0.62, 0.32], [0.71, 0.18], [0.81, 0.11], [0.91, 0.045], [1, 0]]; // (down from the ridge: how far, how high)
const DRY = [0xbfa98a, 0xb5a288, 0xc7b192, 0xada08c], COARSE = [0xd0bfa1, 0xc7b699, 0xd8c9ad], DAMP = [0xa58a67, 0x9b8262, 0xae9370], WET = [0x7c664c, 0x725e47, 0x846d51];
const STONE = [0xe9e1cf, 0xd6c6a6, 0x9b958c, 0x7d7973, 0xa87f55, 0xbd9565, 0x8c6a49, 0x68605a], WETSTONE = [0x5b4d40, 0x6a5946, 0x4f4a45, 0x7b6b56];
const CHIP = [0xe3d6bb, 0xd6c5a4, 0x9d8a70, 0x8f7d66, 0xa8a196, 0x8c8882, 0xb48a5e, 0xc9b592, 0x9a7a58, 0xefe8d8];
const FLINT = [0x8f8c84, 0xa7a297, 0x78766f, 0xb9b2a3, 0x99958a], DRESSED = [0xc3b79d, 0xb9ad93, 0xccc1a8], CONC = [0xb3ab9b, 0xaaa292, 0xbbb3a3];
const TIMBER = [0x8d7c66, 0x7f705c, 0x988872, 0x75664f], SOAKED = [0x4c4a35, 0x43412f, 0x565637], POST = [0x7a6a55, 0x8a7a64, 0x6c5e4b];
const EARTH = [0xb48d5c, 0xa98254, 0xbf9966], LIME = [0xc9b68c, 0xbda97e, 0xd3c29b, 0xb3a077], GRIT = [0x756e62, 0x675f54, 0x827a6d], TURF = [0x6f9a45, 0x76a04b, 0x67913f];

export function createShingle({ S, DS, HALF, VAL, SEA, OFFS, landPt, section, regionW, eng, taken, liftY, elevation, turf, noise, hash, ch }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); }; // (what lift() will make Y of)
  const base = (i) => HALF + S(i).lay, share = memo(40000, (i) => { let s = null; for (const q of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { s = NAMES.map((k) => regionW(i + q, k) + (k === 'cotswold' ? regionW(i + q, 'cross') : 0)); /* (England's crossroads: the same coast as the stone villages') */ if (s.some((v) => v > 0)) break; } return s; }); // (just past England's border: its last sample's)
  const cell = memo(20000, (q) => { let some = false; for (let n = 0; n <= 4; n++) { const i = q * 4 + n; if (taken(i)) return false; if (eng(i) > 0) some = true; } return some; });
  const own = (i) => cell(Math.floor(i / 4));
  const from = memo(40000, (i) => { const a = share(i), b = share(i + 1); return Math.min(...NAMES.map((k, n) => (a[n] > 0 || b[n] > 0 ? KIND[k].from : 999))); });
  // How far sample i is from where the land o m out is somebody else's: 0 there (it lies on world.js's section), 1 from HOLD on.
  const FROMS = NAMES.map((k) => KIND[k].from).sort((a, b) => a - b);
  const holds = memo(40000, (i) => FROMS.map((f) => { let n = 0; const ok = (q) => own(q) && from(q) <= f; while (n < HOLD && ok(i + n) && ok(i - 1 - n)) n++; return ease(0, HOLD, n); }));
  const hold = (i, o) => { let k = 0; while (k < FROMS.length - 1 && FROMS[k + 1] <= o + 1e-6) k++; return holds(i)[k]; };

  const col = memo(40000, (i) => { // the plain land at sample i, in real metres
    const b = base(i), z = landPt(i, VAL, b + 30, 0)[2], sec = section(i, VAL).map((q) => [q[0] - b, liftY(q[1], z) - SEA]);
    let k = sec.findIndex((q) => q[1] < 0.03); if (k < 1) k = sec.length - 1;
    const p = sec[k - 1], q = sec[k]; return { z, sec, water: mix(p[0], q[0], clamp((p[1] - 0.02) / Math.max(1e-6, p[1] - q[1]))) };
  });
  const plain = (i, o) => { const s = col(i).sec; let k = 1; while (k < s.length - 1 && s[k][0] < o) k++; return Math.max(0, mix(s[k - 1][1], s[k][1], clamp((o - s[k - 1][0]) / Math.max(1e-6, s[k][0] - s[k - 1][0])))); };
  const front = (i) => share(i)[0]; // how much of it is the shore road's
  const walled = (i) => own(i) && front(i) > 0.999 && front(i + 1) > 0.999 && holds(i)[0] > 0.999 && holds(i + 1)[0] > 0.999;

  // ---- groynes ----
  const groyne = memo(4000, (k) => {
    const h = (q) => hash(ch('groyne'), k, q), g = k * GRO + 4 + Math.floor(h(0) * 13); if (h(1) > 0.9) return null;
    for (let q = -5; q <= 5; q++) if (!walled(g + q)) return null;
    return { k, g, stone: noise('groyneKind', k, 3) > 0.32, beacon: h(3) < 0.55 ? (h(4) < 0.5 ? 'can' : 'cone') : null, a: 0.75 + 0.4 * h(5) }; // (it stands half-way between samples g and g + 1)
  });
  const near = memo(40000, (i) => { // [height, metres of beach] the groynes add at sample i
    let y = 0, w = 0; const q = Math.floor(i / GRO);
    for (let k = q - 1; k <= q + 1; k++) { const G = groyne(k); if (!G) continue; const d = (i - G.g - 0.5) * DS, e = Math.exp(-Math.abs(d) / 15) * (d < 0 ? 1 : -1) * G.a; y += e * (d < 0 ? 0.42 : 0.5); w += e * 4; }
    return [y, w];
  });

  // ---- the land's shape ----
  const shape = memo(40000, (i) => {
    const s = share(i), t = s.reduce((a, b) => a + b, 0) || 1, v = (key) => NAMES.reduce((a, k, n) => a + KIND[k][key] * s[n], 0) / t, f = s[0] / t, feet = 1 - f;
    const start = feet > 1e-6 ? NAMES.slice(1).reduce((a, k, n) => a + KIND[k].from * s[n + 1], 0) / (t * feet) : 50, foot = v('foot') + feet * 3 * noise('shFoot', i, 21), at = Math.min(start, foot - 5);
    const y0 = plain(i, at), top = f > 0.999 ? v('base') : Math.min(v('base'), Math.max(0.8, mix(y0, 2, f) * 0.62)), h = hold(i, 999);
    const wild = v('water') + (feet > 0.5 ? 6 : 2.6) * noise('shBay', i, 48) + 1.1 * noise('shCusp', i, 5.5) + near(i)[1];
    return { f, foot, at, y0, base: top, flat: v('flat'), ridge: v('ridge') * (1 + 0.35 * noise('shRidge', i, 17)), lip: feet * clamp(0.6 + 1.6 * noise('shLip', i, 26)) * Math.min(3.2, (y0 - top) * 0.4), water: Math.max(foot + 8, mix(col(i).water, wild, h)) };
  });
  const rows = memo(20000, (i) => { // the beach's points at sample i: [o, Y], from the foot to the water
    const s = shape(i), L = s.water - s.foot, crest = s.flat + 0.1, out = [], sl = 0.022 * noise('shSlip', i, 13);
    const heap = f01(s.f) * 0.34 * clamp(0.4 + 0.9 * noise('shHeap', i, 7)); // (thrown up against the wall)
    for (const [t, y] of [[0, heap], [0.34, heap * 0.25], [0.72, 0], [1, 0.02]]) out.push([s.foot + L * s.flat * t, s.base + y]);
    out.push([s.foot + L * (s.flat + 0.055), s.base + s.ridge * 0.6]);
    const top = s.base + s.ridge;
    FALL.forEach(([r, y], n) => { const q = r + (n && n < 12 ? sl + 0.012 * (hash(ch('shRow'), i, n) - 0.5) : 0); out.push([s.foot + L * mix(crest, 1, q), Math.max(n === 12 ? 0.02 : 0.03, top * y * (1 + (n > 1 && n < 11 ? 0.05 * noise(`shLump${n}`, i, 6) : 0)) + near(i)[0] * ease(-0.05, 0.12, r) * Math.pow(1 - r, 0.6))]); });
    return out;
  });
  function f01(x) { return ease(0.9, 1, x); }
  const INNER = [0, 0.14, 0.28, 0.42, 0.55, 0.67, 0.78, 0.87, 0.95, 1];
  const inner = (i, o) => { // between where this begins and the foot
    const s = shape(i), u = clamp((o - s.at) / (s.foot - s.at)), key = NAMES.reduce((a, k, n) => (n && share(i)[n] > share(i)[a] ? n : a), 1), name = NAMES[key];
    let y = s.y0;
    if (o > s.at) {
      if (name === 'boulevard') y = u > 0.95 ? mix(s.base + s.lip, s.base, (u - 0.95) / 0.05) : mix(s.y0, s.base + s.lip, Math.pow(u / 0.95, 0.88)) + 0.5 * noise(`shBank${Math.round(u * 9)}`, i, 8) * u * (1 - u) * 3;
      else { const N = 4.2, v = u * N + 0.55 * noise('shLedge', i, 11), c = Math.floor(v), step = (c + ease(0.42, 0.95, v - c) - 0.55 * noise('shLedge', i, 11)) / N; y = mix(s.y0, s.base, clamp(mix(u, step, 0.75 * ease(0, 0.12, u) * (1 - ease(0.88, 1, u))))); } // (rock, in ledges)
    } else y = plain(i, o);
    return s.f > 0 ? mix(y, mix(plain(i, WALL), s.base, clamp((o - WALL) / (s.foot - WALL))), s.f) : y;
  };
  const beachY = (i, o) => { const r = rows(i); let k = 1; while (k < r.length - 1 && r[k][0] < o) k++; return mix(r[k - 1][1], r[k][1], clamp((o - r[k - 1][0]) / Math.max(1e-6, r[k][0] - r[k - 1][0]))); };
  const yAt = (i, o) => { const s = shape(i), h = hold(i, o), y = o >= s.foot ? beachY(i, o) : inner(i, o); return h >= 1 ? y : mix(plain(i, o), y, h); };

  // The wall's section, from the promenade's edge (top Y) to the shingle: [o, Y, what].
  const typeOf = memo(2000, (k) => ['flint', 'curl', 'flint', 'steps', 'curl', 'flint'][Math.floor(hash(ch('seaWall'), k) * 6)]), RUN = 56;
  const type = (i) => typeOf(Math.floor(i / RUN));
  const wall = (kind, T, F) => {
    if (kind === 'curl') return [[WALL, T, 'top'], [6.06, T, 'top'], [6.08, T - 0.24, 'lip'], [5.8, T - 0.46, 'under'], [5.72, T - 0.74, 'face'], [5.84, T - 1.04, 'face'], [6.2, Math.min(T - 1.2, F + 0.12), 'low'], [TOE, F, 'sh']];
    if (kind === 'steps') { const out = [[WALL, T, 'top'], [5.72, T, 'top']], n = 5; for (let q = 1; q < n; q++) { const y = mix(T, F, q / n), a = 5.72 + (q - 1) * 0.38; out.push([a + 0.02, y, 'riser'], [a + 0.38, y, 'tread']); } out.push([TOE, F, 'sh']); return out; }
    return [[WALL, T, 'top'], [5.82, T, 'top'], [5.83, T - 0.3, 'band'], [5.74, T - 0.31, 'under'], ...[0.27, 0.52, 0.77, 1].map((t) => [5.74 + 0.26 * t, mix(T - 0.31, F + 0.04, t), 'flint']), [TOE, F, 'sh']];
  };
  // The land's points at sample i for the strip over `gap` … gap + 1: [u, [o, Y], what], u rising from 0.
  function points(i, gap) {
    const s = shape(i), f = from(gap), g = gap === i ? i - 1 : i, out = [], put = (o, y, what) => out.push([o < s.foot - 1e-6 ? (o - f) / Math.max(0.01, s.foot - f) : 1, [o, y], what]);
    if (!own(g)) { for (const q of col(i).sec) if (q[0] > f - 1e-6 && q[0] < s.water) put(q[0], Math.max(q[1], 0.02)); out.push([1, [s.water, 0.02]]); const n = rows(i).length - 1; for (const p of out) if (p[1][0] >= s.foot) p[0] = 1 + (n * (p[1][0] - s.foot)) / (s.water - s.foot); return out; }
    if (walled(gap)) for (const [o, y, what] of wall(type(gap), plain(i, WALL), yAt(i, TOE)).slice(0, -1)) out.push([out.length * 0.05, [o, y], what]);
    else {
      const f2 = Math.max(f, from(g)); for (const q of col(i).sec) if (q[0] > f - 1e-6 && q[0] < f2 - 1e-6) put(q[0], q[1]);
      if (front(i) > 0.999) { put(f2, plain(i, f2)); if (f2 < 6) put(mix(f2, s.foot, 0.5), yAt(i, mix(f2, s.foot, 0.5))); } else for (const u of INNER.slice(0, -1)) put(mix(f2, s.foot, u), yAt(i, mix(f2, s.foot, u)));
    }
    rows(i).forEach(([o], n) => out.push([1 + n, [o, yAt(i, o)], n ? undefined : 'sh']));
    return out;
  }
  const line = memo(20000, (i) => (own(i) ? points(i, i) : own(i - 1) ? points(i, i - 1) : null));
  const realAt = (i, o) => { const p = line(i); if (!p) return null; if (o >= p.at(-1)[1][0]) return 0; let k = 1; while (k < p.length - 1 && p[k][1][0] < o) k++; const a = p[k - 1][1], b = p[k][1]; return mix(a[1], b[1], clamp((o - a[0]) / Math.max(1e-6, b[0] - a[0]))); };
  const ground = (i, o) => { const f = own(i) ? from(i) : own(i - 1) ? from(i - 1) : null; return f === null || o < f ? null : drop(realAt(i, o), col(i).z); };
  // A point X samples along (a fraction, too), o m out, Y above the sea; and the ground there.
  const P = (X, o, Y) => { const i = Math.floor(X + 1e-9), t = X - i, a = landPt(i, VAL, base(i) + o, 0), b = t > 1e-6 ? landPt(i + 1, VAL, base(i + 1) + o, 0) : a, z = mix(a[2], b[2], t); return [mix(a[0], b[0], t), drop(Math.max(-0.02, Y), z), z]; };
  const real = (X, o) => { const i = Math.floor(X + 1e-9), t = X - i, G = t > 0 ? groyne(Math.floor(i / GRO)) : null; if (G && G.g === i) return realAt(t < 0.5 ? i : i + 1, o) ?? 0; const a = realAt(i, o) ?? 0; return t > 1e-6 ? mix(a, realAt(i + 1, o) ?? a, t) : a; };
  const edge = (i) => shape(i).water;

  // ---- colour ----
  const dye = (list, a, b, by = 0.06) => new THREE.Color(list[Math.floor(hash(ch('shHue'), a, b) * list.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('shTone'), a, b));
  const patch = (list, X, o, key, a = 9, b = 5) => { const v = clamp(0.5 + 0.62 * noise(`shPatch${Math.round(o / b)}`, X, a) + 0.16 * (hash(ch('shFleck'), Math.round(X * 2), key) - 0.5)); return new THREE.Color(list[Math.min(list.length - 1, Math.floor(v * list.length))]).multiplyScalar(0.97 + 0.06 * hash(ch('shTone'), Math.round(X * 4), key)); };
  const shingleHue = (X, o, Y, key) => {
    const i = Math.round(X), s = shape(i), r = (o - s.foot) / (s.water - s.foot), wet = 0.52 + 0.1 * noise('shTide', X, 7);
    if (Y < wet) return patch(WET, X, o, key); if (Y < wet + 0.38) return patch(DAMP, X, o, key);
    return patch(r > s.flat + 0.04 && r < s.flat + 0.28 ? COARSE : DRY, X, o, key);
  };
  const landHue = (X, o, Y, steep, key) => {
    const i = Math.round(X), s = share(i), k = s[1] >= Math.max(s[2], s[3]) ? 1 : s[2] >= s[3] ? 2 : 3;
    if (k === 1 || s[0] > 0 || s[k] < 0.6) return steep > 1.15 ? patch(EARTH, X, Y * 3, key, 5, 2) : steep > 0.8 && Y < 5 ? patch(EARTH, X, o, key).lerp(turf(X, o), 0.5) : turf(X, o);
    return steep < 0.55 && Y > 3.5 && s[k] > 0.97 && noise('shLedgeGrass', X + o * 0.6, 14) > 0.1 ? turf(X, o) : patch(k === 2 ? GRIT : LIME, X, Y * 2, key, 6, 3).multiplyScalar(Y < 1.5 ? 0.78 : steep < 0.55 ? 1.08 : 1);
  };

  function* build(i0, i1, T) {
    let any = false; for (let i = i0; i <= i1 && !any; i++) any = own(i);
    if (!any) return null;
    // Two lines of points, not alike in number: the strip of facets between them.
    const strip = (Xa, A, Xb, B, key) => {
      const pa = A.map((q) => P(Xa, ...q[1])), pb = B.map((q) => P(Xb, ...q[1])); let a = 0, b = 0;
      while (a < A.length - 1 || b < B.length - 1) {
        const go = b >= B.length - 1 || (a < A.length - 1 && A[a + 1][0] + A[a][0] < B[b + 1][0] + B[b][0] + (hash(ch('shCut'), key, a) < 0.5 ? 1e-4 : -1e-4));
        const t = go ? [[A[a], pa[a], Xa], [A[a + 1], pa[a + 1], Xa], [B[b], pb[b], Xb]] : [[A[a], pa[a], Xa], [B[b + 1], pb[b + 1], Xb], [B[b], pb[b], Xb]];
        const X = (t[0][2] + t[1][2] + t[2][2]) / 3, o = (t[0][0][1][0] + t[1][0][1][0] + t[2][0][1][0]) / 3; let Y = (t[0][0][1][1] + t[1][0][1][1] + t[2][0][1][1]) / 3; const u = (t[0][0][0] + t[1][0][0] + t[2][0][0]) / 3, lo = go ? A[a] : B[b], hi = go ? A[a + 1] : B[b + 1];
        const steep = Math.abs(hi[1][1] - lo[1][1]) / Math.max(0.02, hi[1][0] - lo[1][0]);
        const foot = shape(Math.round(X)).foot, n = Math.floor(u), even = u > 1 && A.length === B.length; if (even) { const c = A.findIndex((q) => q[0] === n), d = c + 1; if (c >= 0 && d < A.length) Y = (A[c][1][1] + A[d][1][1] + B[c][1][1] + B[d][1][1]) / 4; }
        T.tri(t[0][1], t[1][1], t[2][1], u >= 1 || (front(Math.round(X)) > 0.6 && o > foot - 2.5) ? shingleHue(X, o, Y, a * 2 + b + 64) : landHue(X, o, Y, steep, a * 2 + b)); if (go) a++; else b++;
      }
    };
    for (let i = i0; i < i1; i++) {
      if (!own(i)) continue;
      let A = points(i, i), B = points(i + 1, i); const key = i;
      if (walled(i)) { wallFace(i, A, B); const cut = (L) => L.slice(L.findIndex((q) => q[0] >= 1) - 1).map((q, n) => (n ? q : [0.9, q[1]])); A = cut(A); B = cut(B); }
      const G = groyne(Math.floor(i / GRO));
      if (G && G.g === i) { const half = (L) => L.map((q, n) => (A.length === B.length && q[1][0] < OUT - 1.5 ? [q[0], [0, 1].map((d) => (A[n][1][d] + B[n][1][d]) / 2), q[2]] : q)); // (level across, landward of it)
        strip(i, A, i + 0.5, half(A), key); strip(i + 0.5, half(B), i + 1, B, key + 0.5); // (and the step between, under and behind the planks)
        const os = [...A, ...B].map((q) => q[1][0]).filter((o) => o > OUT - 4).sort((a, b) => a - b);
        for (let n = 0; n + 1 < os.length; n++) { const [a, b] = [os[n], os[n + 1]]; if (b - a < 1e-3) continue; const ya = [realAt(i, a), realAt(i, b)], yb = [realAt(i + 1, a), realAt(i + 1, b)], c = shingleHue(i, a, Math.max(ya[0], yb[0]), n), V = [P(i + 0.5, a, ya[0]), P(i + 0.5, b, ya[1]), P(i + 0.5, b, yb[1]), P(i + 0.5, a, yb[0])]; for (const f of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) { T.p.push(...V[f[0]], ...V[f[1]], ...V[f[2]]); for (let v = 0; v < 3; v++) T.c.push(c.r, c.g, c.b); } }
      } else strip(i, A, i + 1, B, key);
      if ((i & 3) === 3) yield;
    }
    yield;
    // The wall over i … i + 1: its faces, and on them flint, joints, stains; a coping; a rib or a pier.
    function wallFace(i, A, B) {
      const kind = type(i), n = A.findIndex((q) => q[0] >= 1) - 1;
      const face = (k, X0, X1, c) => { const at = (L, M, X) => { const t = X - i, a = L[k][1], b = M[k][1]; return P(X, mix(a[0], b[0], t), mix(a[1], b[1], t)); }, at2 = (X) => { const t = X - i, a = A[k + 1][1], b = B[k + 1][1]; return P(X, mix(a[0], b[0], t), mix(a[1], b[1], t)); }, p = at(A, B, X0), q = at(A, B, X1), r = at2(X1), s = at2(X0), what = A[k + 1][2]; if (what === 'top' || what === 'tread') T.quad(p, q, r, s, c); else T.quad(p, q, r, s, c, P(X0, 3, A[0][1][1] - 0.35), -1); };
      for (let k = 0; k < n; k++) {
        const what = A[k + 1][2];
        if (what === 'flint') { const m = 4, sh = k & 1 ? 0.5 / m : 0, X = [0, ...Array.from({ length: m }, (_, q) => (q + 0.5) / m + sh - 0.25 / m), 1]; for (let q = 0; q < X.length - 1; q++) { const wet = k >= n - 1; face(k, i + X[q], i + X[q + 1], dye(FLINT, i * 8 + q, k, 0.12).multiplyScalar(wet ? 0.82 : 1)); } continue; }
        const c = what === 'top' ? dye(DRESSED, i, 1, 0.05) : what === 'band' ? dye(DRESSED, i, 2, 0.08) : what === 'under' ? dye(CONC, i >> 1, 3, 0.05).multiplyScalar(0.62) : what === 'tread' ? dye(CONC, i >> 1, k, 0.06).multiplyScalar(k > 6 ? 0.92 : 1.05) : what === 'riser' ? dye(CONC, i >> 1, k, 0.06).multiplyScalar(k > 5 ? 0.6 : 0.72) : what === 'low' ? dye(CONC, i >> 1, 4, 0.06).multiplyScalar(0.72) : dye(CONC, i >> 1, 4, 0.06).multiplyScalar(what === 'lip' ? 1.08 : 1);
        face(k, i, i + 1, c);
        if (kind === 'curl' && what === 'face' && hash(ch('wallStain'), i, k) < 0.35) { const x = i + 0.15 + 0.6 * hash(ch('wallStain'), i, k + 8), w = 0.05 + 0.1 * hash(ch('wallStain'), i, k + 16); const sv = [A, B].map((L) => L.map((q) => [q[0], [q[1][0] + 0.012, q[1][1]], q[2]])); [A, B] = [B, A]; const keepA = A, keepB = B; A = sv[0]; B = sv[1]; face(k, x, x + w, c.clone().multiplyScalar(0.84)); A = keepB; B = keepA; }
      }
      const Ta = A[0][1][1], Tb = B[0][1][1];
      const slab = (X0, X1, o0, o1, y0, y1, c) => { // a block on the wall: o0 … o1, from y0 up to y1 (over the top)
        const t = (X) => mix(Ta, Tb, X - i), V = [[X0, o0], [X1, o0], [X1, o1], [X0, o1]], lo = V.map(([X, o]) => P(X, o, y0 === null ? 0.9 : t(X) + y0)), hi = V.map(([X, o]) => P(X, o, t(X) + y1)), M = [0, 1, 2].map((q) => (lo[0][q] + hi[2][q]) / 2);
        T.quad(...hi, c.clone().multiplyScalar(1.07), M, -1); for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; T.quad(lo[q], lo[r], hi[r], hi[q], c, M, -1); }
      };
      // the coping, in slabs a sample long, a dark joint between
      const e = kind === 'curl' ? 6.12 : kind === 'flint' ? 5.92 : 5.8; slab(i + 0.012, i + 0.988, 5.5, e, -0.06, 0.13, dye([0xd3c9b2, 0xc9bfa8, 0xdad1bb], i, 7, 0.06));
      const last = !walled(i - 1) || type(i - 1) !== kind;
      if (last) slab(i - (walled(i - 1) ? 0.3 : 0), i + 0.3, 5.48, 6.75, null, 0.34, dye(DRESSED, i, 8));
      if (!walled(i + 1)) slab(i + 0.7, i + 1, 5.48, 6.75, null, 0.34, dye(DRESSED, i, 9));
      if (!last && kind === 'flint' && i % 4 === 0) slab(i - 0.14, i + 0.14, 5.6, 6.12, null, -0.02, dye(DRESSED, i, 10)); // (a rib of dressed stone)
      if (!last && kind === 'curl' && i % 3 === 0) { const c = new THREE.Color(0x6d675c), q = [A, B]; A = A.map((p) => [p[0], [p[1][0] + 0.015, p[1][1]], p[2]]); B = B.map((p) => [p[0], [p[1][0] + 0.015, p[1][1]], p[2]]); for (let k = 2; k < n; k++) face(k, i, i + 0.03, c); [A, B] = q; } // (a joint between bays)
    }

    // ---- groynes, boats ----
    const box = (V, M, c) => { for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; T.quad(V[0][q], V[0][r], V[1][r], V[1][q], c(q), M, -1); } T.quad(...V[1], c(4), M, -1); }; // V: four points below, four above
    const bar = (X, w, o0, o1, y0, y1, c) => { // an upright board or post at X: w wide along the coast, o0 … o1; y0, y1: [at o0, at o1]
      const h = w / 2 / DS, V = [y0, y1].map((y) => [[X - h, o0, y[0]], [X + h, o0, y[0]], [X + h, o1, y[1]], [X - h, o1, y[1]]].map((q) => P(...q))), M = [0, 1, 2].map((q) => (V[0][0][q] + V[1][2][q]) / 2); box(V, M, c);
    };
    for (let k = Math.floor(i0 / GRO); k * GRO < i1; k++) {
      const G = groyne(k); if (!G || G.g < i0 || G.g >= i1) continue;
      const X = G.g + 0.5, s = shape(G.g), crest = mix(s.foot, s.water, s.flat + 0.1), W = Math.max(s.water, shape(G.g + 1).water), end = W + (G.stone ? 3.5 : 7.5) + 3 * hash(ch('groyneEnd'), k);
      const top = (o) => (o < crest + 1.5 ? 2.52 : mix(2.52, 0.62, Math.pow((o - crest - 1.5) / (end - crest - 1.5), 0.8)));
      if (G.stone) { // concrete: broad, round-backed, tapering to the water
        const N = 9, R = Array.from({ length: N + 1 }, (_, n) => { const o = mix(OUT, end, n / N), y = top(o) + 0.02, w = mix(0.95, 0.55, n / N) / DS; return [[-w, -0.05], [-w * 0.92, y - 0.32], [-w * 0.45, y], [w * 0.45, y], [w * 0.92, y - 0.32], [w, -0.05]].map(([d, h], q) => P(X + d, o, q === 0 || q === 5 ? Math.min(h, y - 0.4) : Math.max(0, h))); });
        for (let n = 0; n < N; n++) { const M = P(X, mix(OUT, end, (n + 0.5) / N), 0.1), low = top(mix(OUT, end, (n + 0.5) / N)) < 1.15; for (let q = 0; q < 5; q++) T.quad(R[n][q], R[n][q + 1], R[n + 1][q + 1], R[n + 1][q], dye(low || q === 0 || q === 4 ? [0x8b8a72, 0x7f8067, 0x97937b] : CONC, k * 16 + n, q, 0.06), M, -1); }
        for (const [r, o] of [[R[0], OUT + 1], [R[N], end - 1]]) { const M = P(X, o, 0.6); for (let q = 1; q < 5; q++) T.tri(r[0], r[q], r[q + 1], dye(CONC, k, 90), M, -1); }
      } else { // timber: planks one on another between posts
        const N = Math.round((end - OUT) / 2.1), step = (end - OUT) / N;
        for (let n = 0; n < N; n++) {
          const a = OUT + n * step, b = a + step, lowG = Math.min(real(G.g, a), real(G.g + 1, b)) - 0.3;
          for (let q = 0; q < 8; q++) { const ya = top(a) - q * 0.3, yb = top(b) - q * 0.3; if (Math.max(ya, yb) < Math.max(0, lowG)) break; const wet = (ya + yb) / 2 < 0.95 + 0.25 * noise('groyneWet', k * 9 + a, 4); const c = dye(wet ? SOAKED : TIMBER, (k * 64 + n) >> (q & 1), q + 100, 0.12); bar(X, q & 1 ? 0.15 : 0.18, a, b, [Math.max(-0.02, ya - 0.285), Math.max(-0.02, yb - 0.285)], [Math.max(0, ya), Math.max(0, yb)], (f) => (f === 4 ? c.clone().multiplyScalar(1.12) : c)); }
        }
        for (let n = 0; n <= N; n++) {
          const o = OUT + n * step, g = top(o), up = 0.34 + 0.2 * hash(ch('groynePost'), k, n), wet = g < 1.2, c = dye(wet && n % 2 ? SOAKED : POST, k * 64 + n, 50, 0.14), d = (n & 1 ? 1 : -1) * 0.17;
          bar(X + d / DS, 0.28, o - 0.15, o + 0.15, [-0.02, -0.02], [g + up, g + up - 0.05], (f) => (f === 4 ? c.clone().multiplyScalar(1.2) : c));
          if (wet && n < N) bar(X + d / DS, 0.3, o - 0.16, o + 0.16, [-0.02, -0.02], [0.75, 0.7], () => dye(SOAKED, k * 64 + n, 51)); // (weed on it, up to the tide)
        }
      }
      if (G.beacon) { // a pole at its end, with a mark on it
        const o = end - 0.4, y = top(o), c = new THREE.Color(G.beacon === 'can' ? 0xb5372e : 0x2f7a55), ring = (r, h, t, dy = 0) => Array.from({ length: 6 }, (_, q) => { const a = (q / 6) * 6.283; return P(X + (Math.cos(a) * r) / DS, o + Math.sin(a) * r, h + dy + t); });
        const tube = (r0, h0, r1, h1, col2) => { const A = ring(r0, h0, 0), B = ring(r1, h1, 0), M = P(X, o, (h0 + h1) / 2); for (let q = 0; q < 6; q++) { const f = (q + 1) % 6; T.quad(A[q], A[f], B[f], B[q], col2, M, -1); } const D = P(X, o, h1); for (let q = 0; q < 6; q++) T.tri(B[q], B[(q + 1) % 6], D, col2, M, -1); };
        tube(0.1, 0, 0.09, y + 3.3, new THREE.Color(0x5f584c)); if (G.beacon === 'can') tube(0.34, y + 2.8, 0.34, y + 3.5, c); else tube(0.42, y + 2.8, 0.04, y + 3.6, c);
      }
      yield;
    }
    for (let k = Math.floor(i0 / FIND); k * FIND < i1; k++) for (const b of boats(k)) if (b.i >= i0 && b.i < i1) boat(b, T);
    yield;
    const Yw = 0.1, flat = [], rgb = [];
    // The water, its breakers and the wash up the stones (surf.js).
    return surfGeometry({
      i0, i1, DS, on: own, extra: { pos: flat, rgb }, rnd: (i, q) => hash(ch('spray'), i, q), up: [4.6, 3.6, 2.6, 1.6, 0.8, 0, -1.2],
      at: (i, d) => { const o = edge(i) + d, p = landPt(i, VAL, base(i) + o, 0); return [p[0], d >= -0.01 ? SEA + 0.1 : drop(Math.max(Yw, (realAt(i, o) ?? 0) + 0.1), p[2]), p[2]]; },
      strength: (i, w) => hold(i, 999) * ease(-0.35, 0.3, noise(`shSwell${w}`, i, 17)) * (0.62 + 0.2 * noise('shSwellH', i + w * 31, 6)),
      phase: (i) => 0.14 * noise('shSwellAt', i, 55) + 5,
      far: (i) => 4 + hold(i, 999) * (15 + 5 * noise('shBar', i, 18)),
    });
  }

  // ---- boats: one, two or three together, above the tide ----
  const FIND = 130;
  const boats = memo(400, (k) => {
    const h = (q) => hash(ch('beachBoats'), k, q); if (h(0) > 0.8) return [];
    for (let t = 0; t < 6; t++) {
      const i = k * FIND + 8 + Math.floor(h(t + 1) * (FIND - 16)); let ok = true; for (let q = -9; q <= 9 && ok; q++) { ok = walled(i + q); const G = groyne(Math.floor((i + q) / GRO)); if (G && Math.abs(G.g - i) < 6) ok = false; }
      if (ok) return Array.from({ length: 1 + Math.floor(h(8) * 3) }, (_, n) => ({ i: i + (n - 1) * 3 + Math.floor(h(n + 20) * 1.5), key: k * 8 + n, turn: (h(n + 30) - 0.5) * 0.7, L: 4.4 + 2 * h(n + 40), first: n === 0 }));
    }
    return [];
  });
  function boat({ i, key, turn, L }, T) { // clinker-built: strakes in three bands, bow to the sea
    const s = shape(i), o0 = mix(s.foot, s.water, s.flat + 0.13), y0 = realAt(i, o0), slope = (realAt(i, o0 + 1.6) - realAt(i, o0 - 1.6)) / 3.2, c = Math.cos(turn), sn = Math.sin(turn), h = (q) => hash(ch('boatHue'), key, q);
    const at = (a, b, y) => { const o = o0 + a * c - b * sn, d = a * sn + b * c; return P(i + d / DS, o, y0 + slope * a * 0.8 + y); };
    const hull = [0xf1efe6, 0x2f5f8f, 0xe9e3cf, 0x3d7f6d, 0xb8433a, 0xf1efe6][Math.floor(h(0) * 6)], trim = [0x2f5f8f, 0x22303f, 0x8d3b32, 0xd8b04a][Math.floor(h(1) * 4)], low = [0x8d3b32, 0x2b3b45, 0x4b5b4a][Math.floor(h(2) * 3)];
    const ST = [[-0.5, 0.72, 0, 0.05], [-0.3, 0.92, 0, 0], [0, 1, 0, 0], [0.24, 0.86, 0.05, 0.03], [0.4, 0.5, 0.14, 0.12], [0.5, 0.04, 0.26, 0.3]], B = 0.19 * L; // (along, breadth, sheer, keel)
    const RING = [[0.1, 0], [0.62, 0.2], [0.92, 0.5], [1, 0.82], [0.86, 0.82], [0.6, 0.36]], hue = [low, hull, hull, trim, 0x9a815d];
    for (const sd of [-1, 1]) for (let n = 0; n < ST.length - 1; n++) for (let q = 0; q < RING.length - 1; q++) {
      const V = (st, r) => at(st[0] * L, sd * st[1] * B * r[0], 0.12 + st[3] * 0.8 * (1 - r[1]) + r[1] * (0.95 + st[2])), M = at((ST[n][0] + ST[n + 1][0]) * L * 0.5, sd * (q < 3 ? 0 : 3), q === 3 ? -2 : 0.55), cc = new THREE.Color(hue[q]).multiplyScalar(q === 2 ? 0.94 : 1);
      T.quad(V(ST[n], RING[q]), V(ST[n + 1], RING[q]), V(ST[n + 1], RING[q + 1]), V(ST[n], RING[q + 1]), cc, q === 4 ? at(ST[n][0] * L, 0, 3) : M, q === 4 ? 1 : -1);
    }
    const V = (b, y) => at(-0.5 * L, b * B, y), M = at(0, 0, 0.5), tc = new THREE.Color(hull).multiplyScalar(0.9); T.quad(V(-0.45, 0.32), V(0.45, 0.32), V(0.72, 0.9), V(-0.72, 0.9), tc, M, -1); // (the transom)
    for (const a of [-0.24, 0.02, 0.22]) { const w = B * (a > 0.2 ? 0.72 : 0.86), e = 0.13; T.quad(at(a * L - e, -w, 0.74), at(a * L + e, -w, 0.74), at(a * L + e, w, 0.74), at(a * L - e, w, 0.74), new THREE.Color(0xb39a72)); } // thwarts
    T.quad(at(-0.44 * L, -0.5 * B, 0.44), at(-0.44 * L, 0.5 * B, 0.44), at(0.36 * L, 0.42 * B, 0.44), at(0.36 * L, -0.42 * B, 0.44), new THREE.Color(0x7a6548)); // the boards inside
    for (const a of [-0.34, 0.2]) { const V2 = (y) => [[a * L - 0.13, -1.15], [a * L + 0.13, -1.15], [a * L + 0.13, 1.15], [a * L - 0.13, 1.15]].map(([p, q]) => at(p, q, y)), lo = V2(-0.25), hi = V2(0.14), m = at(a * L, 0, 0); for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; T.quad(lo[q], lo[r], hi[r], hi[q], new THREE.Color(0x6d5f4a), m, -1); } T.quad(...hi, new THREE.Color(0x84745b), m, -1); } // the baulks under it
  }

  // ---- near the road ----
  function* dress(i0, i1, T) {
    const hv = (name, i, q) => hash(ch(name), i, q);
    const pebble = (X, o, r, c, key) => { // a stone, half sunk: four facets to an off-centre top
      const y = real(X, o), a0 = hv('pebble', key, 1) * 6.28, N = r > 0.26 ? 5 : 4, V = Array.from({ length: N }, (_, e) => { const a = a0 + (e / N) * 6.283, w = r * (0.8 + 0.4 * hv('pebble', key, e + 2)), o2 = o + Math.sin(a) * w * 1.25, X2 = X + (Math.cos(a) * w) / DS; return P(X2, o2, real(X2, o2) - 0.02); }), top = P(X + (hv('pebble', key, 8) - 0.5) * r * 0.5, o + (hv('pebble', key, 9) - 0.5) * r * 0.5, y + r * (0.42 + 0.3 * hv('pebble', key, 10)));
      for (let e = 0; e < N; e++) T.tri(V[e], V[(e + 1) % N], top, c.clone().multiplyScalar(0.93 + 0.12 * hv('pebble', key, e + 11)));
    };
    for (let i = i0; i < i1; i++) {
      if (!own(i)) continue;
      const s = shape(i), L = s.water - s.foot, sea = front(i) > 0.5, G = groyne(Math.floor(i / GRO));
      // the shingle itself: flat chips of every colour, scattered over the ground, coarser up on the ridge
      for (let q = 0, n = sea ? 92 : 30; q < n; q++) {
        const h = (c) => hv('chips', i, q * 8 + c), X = i + h(0), o = s.foot + 0.2 + (L - 0.5) * h(1), y = real(X, o), t = (o - s.foot) / L; if (G && Math.abs(X - G.g - 0.5) < 0.2) continue;
        const R = (0.07 + 0.13 * h(2) ** 2) * (sea ? 1.15 : 1.9) * (t > s.flat + 0.03 && t < s.flat + 0.24 ? 1.35 : 1), a = h(3) * 3.14, k = 0.45 + 0.4 * h(4), c = dye(y < 0.55 ? WETSTONE : CHIP, i * 128 + q, 9, 0.1), V = [[1, 0], [0.1, k], [-0.9, 0.12], [-0.1, -k]].map(([d, e]) => { const X2 = X + ((Math.cos(a) * d - Math.sin(a) * e) * R) / DS, o2 = o + (Math.sin(a) * d + Math.cos(a) * e) * R; return P(X2, o2, real(X2, o2) + 0.028); });
        T.tri(V[0], V[1], V[2], c); T.tri(V[0], V[2], V[3], c.clone().multiplyScalar(0.94));
      }
      // stones: thick along the ridge and the ledges' lips, thin on the level
      for (let q = 0, n = sea ? 32 : 10; q < n; q++) {
        const h = (c) => hv('stones', i, q * 8 + c), r = Math.pow(h(0), 0.85), X = i + h(1), o = s.foot + 0.3 + (L - 0.6) * r, y = real(X, o); if (G && Math.abs(X - G.g - 0.5) < 0.3) continue;
        const thick = 0.5 + 0.5 * noise('stonesAt', X * 2 + o * 1.7, 9) + (r > s.flat + 0.06 && r < s.flat + 0.2 ? 0.35 : 0); if (h(2) > thick) continue;
        const big = h(3) ** 3, size = (sea ? 0.09 : 0.14) + (sea ? 0.2 : 0.5) * big; pebble(X, o, size, dye(y < 0.6 ? WETSTONE : STONE, i * 64 + q, 5, 0.1), i * 64 + q);
      }
      // the last tides' weed, along two ledges
      for (const [r, lim, w] of [[0.33, -0.2, 0.32], [0.585, -0.45, 0.42]]) if (noise(`shWeed${r}`, i, 8) > lim) for (let q = 0; q < (sea ? 4 : 2); q++) {
        const h = (c) => hv('shWeed', i, q * 8 + c + (r > 0.5 ? 64 : 0)), X = i + (q + h(0)) / (sea ? 4 : 2), o = s.foot + L * mix(s.flat + 0.1, 1, r) + 0.7 * noise('shWeedLine', X, 4) + (h(1) - 0.5) * 0.7, a = (sea ? 0.3 : 0.6) + 0.4 * h(2), b = w * (0.4 + 0.6 * h(3)), V = [[-a, 0.1 * h(4)], [0, -b], [a, 0], [0.1, b]].map(([d, e]) => { const X2 = X + d / DS, o2 = o + e; return P(X2, o2, real(X2, o2) + 0.035); }), c = dye([0x4d3f2c, 0x5c4b33, 0x3f3a2a, 0x56502f], i * 8 + q, r > 0.5 ? 1 : 2, 0.14); T.tri(V[0], V[1], V[2], c); T.tri(V[0], V[2], V[3], c);
      }
      // sea kale and tufts, on the terrace and just behind the ridge
      if (hv('kale', i, 0) < (noise('kaleAt', i, 15) > 0.05 ? 0.5 : 0.06)) for (let m = 0; m < 1 + 2 * hv('kale', i, 1); m++) {
        const h = (c) => hv('kale', i, m * 16 + c + 2), X = i + h(0), o = sea ? (h(1) < 0.55 ? TOE + 0.7 + 3 * h(2) : OUT - 0.9 + 1.6 * h(2)) : s.foot + 0.6 + L * 0.12 * h(2), R = 0.35 + 0.5 * h(3), gy = real(X, o), grass = h(4) < 0.35; if (G && Math.abs(X - G.g - 0.5) < 0.6) continue;
        const at = (r2, a, y2) => P(X + (Math.cos(a) * r2 * R) / DS, o + Math.sin(a) * r2 * R, gy + y2 * R), hk = (e) => hv('kaleL', i * 16 + m, e);
        if (grass) for (let e = 0; e < 11; e++) { const a = e * 0.571 + hk(e), c = dye([0xb9ae72, 0xa8a266, 0xc6bb82], i * 4 + m, e, 0.12), V = [at(0.12, a - 1.3, 0), at(0.12, a + 1.3, 0), at(0.3 + 0.45 * hk(e + 20), a, 0.8 + 0.7 * hk(e + 40))]; T.p.push(...V[0], ...V[1], ...V[2], ...V[0], ...V[2], ...V[1]); for (let v = 0; v < 6; v++) T.c.push(c.r, c.g, c.b); }
        else { // (a low heap of thick, crimped leaves)
          const N = 14, ring = [[1, 0.68, 0.02, 0.1], [0.74, 0.5, 0.36, 0.2], [0.36, 0.2, 0.42, 0.56]].map(([r0, r1, y0, y1], l) => Array.from({ length: N }, (_, e) => { const o2 = (e + l) & 1; return at((o2 ? r1 : r0) * (0.85 + 0.3 * hk(e + l * 20)), (e / N) * 6.283, o2 ? y1 : y0); })), top = at(0, 0, 0.5), mid = at(0, 0, -0.2);
          for (let l = 0; l < 3; l++) for (let e = 0; e < N; e++) { const f = (e + 1) % N, c = dye([0x86a090, 0x78937f, 0x96ad9c, 0x6f8c7c], i * 4 + m, e + l * 20, 0.12).multiplyScalar((e & 1 ? 0.86 : 1.04) * (0.9 + 0.08 * l)); if (l < 2) { T.tri(ring[l][e], ring[l][f], ring[l + 1][f], c, mid, -1); T.tri(ring[l][e], ring[l + 1][f], ring[l + 1][e], c, mid, -1); } else T.tri(ring[2][e], ring[2][f], top, c, mid, -1); }
          if (h(5) < 0.45) for (let e = 0; e < 6; e++) { const a = e * 1.05 + hk(e), r2 = 0.2 + 0.35 * hk(e + 9), c = dye([0xf2efe0, 0xe6e4cf, 0xf6f4ea], i, e), M = at(r2, a, 0.3), V = [0, 1, 2, 3].map((q) => { const b = q * 1.57 + e, x = r2 * Math.cos(a) + 0.13 * Math.cos(b), z = r2 * Math.sin(a) + 0.13 * Math.sin(b); return P(X + (x * R) / DS, o + z * R, gy + 0.56 * R); }), t = at(r2, a, 0.74); for (let q = 0; q < 4; q++) T.tri(V[q], V[(q + 1) % 4], t, c, M, -1); }
        }
      }
      if ((i & 3) === 3) yield;
    }
    // lobster pots, floats and a coil of rope by the boats
    for (let k = Math.floor(i0 / FIND); k * FIND < i1; k++) for (const b of boats(k)) {
      if (!b.first || b.i < i0 || b.i >= i1) continue;
      const s = shape(b.i), o0 = mix(s.foot, s.water, s.flat + 0.08), n = 4 + Math.floor(5 * hash(ch('pots'), k, 0));
      for (let q = 0; q < n; q++) {
        const h = (c) => hash(ch('pots'), k, q * 8 + c + 1), top = q >= Math.ceil(n * 0.65), X = b.i - 4.4 + (top ? 0.3 + 0.55 * (q - Math.ceil(n * 0.65)) : 0.55 * (q % 3)) + 0.1 * h(0), o = o0 + (top ? 0.1 : 0.85 * Math.floor(q / 3) - 0.3) + 0.1 * h(1), y = real(X, o) + (top ? 0.42 : 0), a = h(2) * 0.6 - 0.3, w = 0.27, l = 0.4, A = [[-w, 0], [-w, 0.24], [-w * 0.55, 0.42], [w * 0.55, 0.42], [w, 0.24], [w, 0]];
        const Q = (e, z) => { const [p, y2] = A[e], d = p * Math.cos(a) - z * Math.sin(a), f = p * Math.sin(a) + z * Math.cos(a); return P(X + d / DS, o + f, y + y2); }, M = P(X, o, y + 0.2), net = dye([0x38433c, 0x2f3a45, 0x4a4436], k, q, 0.1), hoop = dye([0xb0713a, 0x3f7fa0, 0x9c8a63], k, q + 20);
        for (let e = 0; e < 5; e++) for (const [z0, z1, c] of [[-l, -l + 0.09, hoop], [-l + 0.09, -0.045, net], [-0.045, 0.045, hoop], [0.045, l - 0.09, net], [l - 0.09, l, hoop]]) T.quad(Q(e, z0), Q(e + 1, z0), Q(e + 1, z1), Q(e, z1), c, M, -1);
        for (const z of [-l, l]) for (let e = 1; e < 5; e++) T.tri(Q(0, z), Q(e, z), Q(e + 1, z), net, M, -1);
      }
    }
  }
  const marks = (i0, i1) => { const out = []; let was = ''; for (let i = i0; i < i1; i++) { const w = !own(i) ? 'none' : walled(i) ? `wall ${type(i)}` : `beach ${from(i)}`; if (w !== was) out.push({ i, m: i * DS, what: was = w }); const G = groyne(Math.floor(i / GRO)); if (G && G.g === i) out.push({ i, m: i * DS, what: `groyne ${G.stone ? 'concrete' : 'timber'}${G.beacon ? ' beacon' : ''}` }); } for (let k = Math.floor(i0 / FIND); k * FIND < i1; k++) for (const b of boats(k)) out.push({ i: b.i, m: b.i * DS, what: 'boat' }); return out; };
  return { own, from, ground, build, dress, marks, edge: (i) => (own(i) || own(i - 1) ? edge(i) : null), walled };
}
