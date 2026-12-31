import * as THREE from 'three';
import { straw } from './coast.js';
import { Cache } from './memory.js';

// England's lakeside (design/zones/lakeside.md). The road keeps by a lake held up behind a fell shore of its own, LAKE m above
// the sea: out of a wooded spur, through oaks, along a straight wall with the water at its foot, round a crag, past a boathouse
// bay, a pine point and a hotel, over a wooded shelf and into the next spur. The land beyond the water shuts the sea out.
//
//   const lake = createLake({ …, coves: path.coves });
//   lake.own(i), ground(i, side, o), edge(i), top(i), at(X, side, o)   as cove.js; the land here begins 1.15 m from the road's edge
//   lake.plan(i)      one lake: { a, b, st, m(X), X(m), M: { crag: [m, m], … }, zA, zB: where its water ends }
//   lake.high(P, x, z)   the land's height anywhere round it, real m above the sea (also the water's bed)
//   lake.far(P)       the shore across the water, one mesh for the whole lake { land: Tris }   lake.sheet(P)  the water's own
//   yield* lake.build(i0, i1, T), lake.trees(i0, i1), lake.dress(i0, i1, T, kit), lake.marks(i0, i1)
//
// Laid out in plan (x: out from the coast, z: along it), not by distance from the road, or every bend would bend the far shore.
// m: metres along the road going out (from the reed head to the shelf), whichever way round it lies. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, OUT = 150, RAD = Math.PI / 180;
export const LAKE = 30, LAKE_END = 37; // m above the sea: the water; the road where it comes in and goes out
const CRAG = [0x7d7f7a, 0x6b6e6c, 0x868880, 0x74766f], LICHEN = [0xa3a88a, 0x98a07c], SLATE = [0x6f7c7d, 0x7d8a88, 0x626f73, 0x84918e], MOSS = [0x5c7038, 0x688040], WET = [0x4c5250, 0x565c58];
const TURF = [0x688a3e, 0x769648, 0x5c7c38, 0x84a052], BRACKEN = [0x6f7c3a, 0x7c8440, 0x647036], FLOOR = [0x5f6b3a, 0x6b6e42, 0x576334, 0x74704a], SHINGLE = [0x9a978d, 0x86857e, 0xa8a498], WETSHINGLE = [0x65655f, 0x5c5d57], FELL = [0x6f7a4c, 0x7b7f55, 0x66704a, 0x868253], ROCK = [0x8b8579, 0x7c786e, 0x969084];

// The road, sample by sample: { K: bend, knots: [[sample, m above the sea] …], h0, h1: heading at its ends, at: { name: [from, to] }, n }.
export function lakeLegs(flip, r) {
  const s = (m) => m * (0.95 + 0.1 * r()), L = [ // [what, m long or [degrees (to the water: +), radius], the road's height at its end]
    ['mouth', 70, 37], ['reed', [24, 100], 37], ['field', s(26), 37], ['oaks', [-34, 74], 36], ['wood', s(44), 35], ['woodout', [38, 60], 34], ['gap', s(36), 33.5], ['sweep', [-34, 212], 33], ['wall', s(190), 32.4],
    ['turn', [56, 45], 34], ['under', s(30), 35], ['crag', [-101, 28], 35.5], ['after', s(44), 35], ['bay', [62, 116], 32.6], ['bayend', s(60), 32.6], ['point', [-32, 75], 32.6], ['point2', [36, 48], 32.6], ['front', s(112), 33],
    ['climb', [20, 70], 35], ['rise', s(50), 38], ['shelf', [-60, 62], 42], ['shelf2', s(70), 42.6], ['last', [20, 97], 41.4], ['out', 74, 37]];
  return layLegs(L, flip, LAKE_END);
}
// Legs into samples (the red coast's too: redcoast.js); end: the road's height where they begin.
export function layLegs(L, flip, end) {
  const K = [], at = {}, knots = [[0, end]]; let h = 0;
  for (const [name, m, Y] of L) {
    const a = K.length;
    if (Array.isArray(m)) { const dh = Math.abs(m[0]) * RAD, g = Math.sign(m[0]), nr = Math.max(3, Math.min(12, Math.round((m[1] * 0.35) / 2))); let k = 1 / m[1]; if (dh < k * 2 * nr) k = dh / (2 * nr); const nc = Math.max(0, Math.round((dh - k * 2 * nr) / (k * 2))), k1 = dh / (2 * (nr + nc)); for (let j = 0; j < nr; j++) K.push((g * k1 * (j + 0.5)) / nr); for (let j = 0; j < nc; j++) K.push(g * k1); for (let j = nr - 1; j >= 0; j--) K.push((g * k1 * (j + 0.5)) / nr); h += g * dh; }
    else for (let j = Math.round(m / 2); j > 0; j--) K.push(0);
    at[name] = [a, K.length]; knots.push([K.length, Y]);
  }
  const n = K.length; if (!flip) return { K, knots, h0: 0, h1: h, at, n, flip };
  return { K: K.reverse(), knots: knots.map(([q, y]) => [n - q, y]).reverse(), h0: -h, h1: 0, at: Object.fromEntries(Object.entries(at).map(([k, [a, b]]) => [k, [n - b, n - a]])), n, flip };
}
// How far from the road's edge the water is: [what, how far along it, m] (the lake's ends draw back farther still).
const SHORE = [['mouth', 0, 70], ['mouth', 1, 62], ['reed', 1, 46], ['oaks', 0.5, 36], ['wood', 0.5, 27], ['gap', 0, 19], ['sweep', 0.15, 12], ['sweep', 0.55, 17], ['sweep', 0.85, 9], ['wall', 0.02, 1.7], ['wall', 0.97, 1.7], ['turn', 0.5, 4.5], ['turn', 0.95, 1.7], ['crag', 1, 1.7], ['after', 0.8, 7],
  ['bay', 0.35, 21], ['bay', 0.85, 25], ['bayend', 0.4, 21], ['bayend', 0.95, 14], ['point', 0.8, 26], ['point2', 0.35, 23], ['point2', 0.95, 9], ['front', 0.2, 8], ['front', 0.7, 11], ['front', 1, 15], ['climb', 1, 18], ['rise', 1, 25], ['shelf', 0.5, 30], ['shelf2', 1, 42], ['last', 0.5, 60], ['out', 1, 75]];
// The hill's side [m from the road's edge, m up]: as it lies; a lawn; under the crag (each m out: a face, a ledge, a face).
const OM = [O0, 1.6, 2.2, 3, 3.3, 3.8, 4.2, 4.6, 5, 5.4, 5.8, 6.3, 6.8, 7.4, 8.6, 10, 11.6, 13.5, 15.6, 18, 21, 25, 30, 37, 46, 57, 70, 85, 102, 120, 140, 160], NM = OM.length;
const HILL = [[O0, 0], [1.6, 0.12], [2.2, 0.3], [3.8, 1], [6.3, 2.1], [10, 3.4], [15.6, 5.4], [21, 7.6], [30, 12], [46, 20.5], [70, 33.5], [102, 49], [120, 57]];
const LAWN = [[O0, 0], [2.2, 0.15], [6.3, 0.35], [21, 1.3], [37, 2.3], [46, 6], [70, 23], [102, 44], [120, 55]];
const FACE = [[O0, 0.02], [1.6, 0.12], [2.2, 0.6], [3, 0.75], [3.2, 2.2], [3.9, 6.2], [4.7, 9.8], [5.5, 12.2], [6.6, 12.9], [7.2, 16.4], [8.3, 20.2], [9.6, 22.6], [11.4, 23.6], [12.2, 26.6], [14, 28.4], [18, 30], [25, 33], [37, 39], [57, 46], [85, 53], [120, 60]];
const RISE = [[0, 0], [2.5, 0.35], [8, 1.7], [20, 6.5], [50, 23], [100, 47], [200, 95], [300, 138], [430, 186]], FALL = [[-30, -9], [0, 0.2], [5, 9], [15, 23], [45, 46], [100, 82], [180, 128], [300, 200]];

export function createLake({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, tunnels }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'lake') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  // ---- one lake ----
  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, len: (x1 - x0) * DS, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    P.shore = SHORE.map(([k, t, d]) => [P.at(k, t), d]); lay(P); if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  function lay(P) {
    const h = (n, k = 0) => hash(ch('lake'), P.st * 64 + n, k), zOf = (m) => S(Math.round(P.X(m))).z;
    const e = [zOf(P.at('reed', 0.1)), zOf(P.at('last', 0.3))].sort((a, b) => a - b); P.zA = e[0]; P.zB = e[1]; P.zm = (e[0] + e[1]) / 2;
    // the tunnels at its ends, and how far along they go: the spurs run out over them
    let i = P.a; while (S(i - 1).tun < 0 && i > P.a - 40) i--; let j = i - 1; while (S(j).tun >= 0) j--; P.t0 = [j, i]; i = P.b; while (S(i).tun < 0 && i < P.b + 40) i++; j = i; while (S(j).tun >= 0) j++; P.t1 = [i, j];
    P.z0 = S(P.t0[0]).z - 6; P.z1 = S(P.t1[1]).z + 6;
    let s = 0, n = 0; for (let q = P.a; q <= P.b; q += 8) { s += S(q).x; n++; } P.xm = s / n;
    P.dips = [0.27 + 0.1 * h(1), 0.66 + 0.12 * h(2)].map((t, k) => ({ z: mix(P.zA, P.zB, t), w: 70 + 50 * h(3, k), d: 55 + 35 * h(4, k) }));
    P.isles = []; const isle = (m, off, L, W, H, kind, turn) => { const X = P.X(m), k = Math.floor(X), x = S(k).x + HALF + off, z = S(k).z; P.isles.push({ x, z, L: L / 2, W: W / 2, H, kind, turn, k: P.isles.length }); };
    isle(P.at('wall', 0.5 + 0.12 * (h(5) - 0.5)), 128 + 30 * h(6), 78 + 10 * h(7), 40 + 6 * h(8), 3.8, 'wood', 0.25 * (h(9) - 0.5)); isle(P.at('sweep', 0.35), 66 + 14 * h(10), 19, 10, 1.5, 'pines', 0.4 * h(11)); isle(P.at('front', 0.7), 210 + 50 * h(12), 44, 26, 2.6, 'wood', 0.5 * (h(13) - 0.5));
  }
  const sampleZ = (P, z) => { let lo = P.t0[0] - 60, hi = P.t1[1] + 60; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S(m).z <= z) lo = m; else hi = m; } return lo + clamp((z - S(lo).z) / Math.max(0.01, S(hi).z - S(lo).z)); };
  // The water's edges at z: near (by the road), far; f: 0 at the lake's ends … 1.
  function rimAt(P, z) {
    const X = sampleZ(P, z), u = Math.min(z - P.zA, P.zB - z), s = clamp(u / 210), f = Math.sqrt(1 - (1 - s) ** 2.3), k = Math.floor(X), m = P.m(X), D = on(P.shore, m), g = lerp(roadY, X), hard = 1 - ease(2.4, 6.5, D), wob = (1 - hard) * clamp(D / 14) * (2.2 * n2('lakeRim', z, P.st, 17, 1) + 1.1 * n2('lakeRim2', z, P.st, 6, 1));
    const d = Math.max(1.72 + 0.1 * Math.max(0, g - LAKE), D + wob + 52 * (1 - f) * (1 - hard)), p = landPt(k, VAL, HALF + 20, 0), q = landPt(k + 1, VAL, HALF + 20, 0), xn = mix(p[0], q[0], X - k) - 20 + d, w0 = P.xm + 452 + 34 * n2('lakeFar', z, P.st, 150, 1) + 13 * n2('lakeFar2', z, P.st, 47, 1) + 4 * n2('lakeFar3', z, P.st, 15, 1), xf = xn + Math.max(0, w0 - xn) * f;
    return { X, d, xn, xf, full: w0, f, hard, u, g, m };
  }
  const rims = memo(60, (st) => { void st; return new Map(); }), rim = (P, z) => { const M = rims(P.st), k = Math.round(z * 4); let v = M.get(k); if (!v) { if (M.size > 30000) M.clear(); M.set(k, v = rimAt(P, k / 4)); } return v; };
  // The land's height at a point, real m above the sea; under water the bed. d: m from the water (inside it < 0).
  const isleAt = (P, x, z) => { let v = -9, at = null; for (const q of P.isles) { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.turn), s = Math.sin(q.turn), a = (dz * c + dx * s) / q.L, b = (dx * c - dz * s) / q.W, r = Math.hypot(a, b) + 0.13 * n2('lakeIsle', x, z, 11, 11); const y = r < 1 ? q.H * (1 - r ** 2.6) + 0.35 : 0.35 - 6 * (r - 1); if (y > v) { v = y; at = q; } } return { y: v, q: at }; };
  function high(P, x, z, bare = false) { // (bare: without its islands, which are drawn by themselves)
    const R = rim(P, clamp(z, P.zA, P.zB)), out = Math.max(P.zA - z, z - P.zB, 0), side = Math.max(R.xn - x, x - R.xf), d = out > 0 ? Math.hypot(out, Math.max(0, side)) : side;
    if (d < 0) return LAKE + Math.max(-3.2, 0.42 * d, bare ? -9 : isleAt(P, x, z).y);
    const inn = Math.min(z - P.zA, P.zB - z), near = x - S(Math.floor(R.X)).x, spur = 1 - ease(-60, 190, inn), flat = 15 * (1 - ease(20, 120, inn)) * (0.8 + 0.4 * n1('lakeReed', z, 40)), dd = d < flat ? 0.12 * d : d - 0.88 * flat, k = (0.86 + 0.26 * n2('lakeSteep', z, P.st, 120, 1));
    let cap = 128 + 46 * n2('lakeCrest', z, P.st, 230, 1) + 17 * n2('lakeCrest2', z, P.st, 74, 1); for (const q of P.dips) cap -= q.d * Math.exp(-(((z - q.z) / q.w) ** 2)); cap = mix(Math.max(60, cap), Math.min(96, 24 + 0.105 * Math.max(0, near)) + 5 * n2('lakeSpur', x, z, 60, 60), spur);
    const e = Math.min(R.full + 540 + 46 * n2('lakeOuter', z, P.st, 130, 1) + 18 * n2('lakeOuter2', z, P.st, 31, 1) - x, z - P.z0 + 0.42 * Math.max(0, near - 140) + 16 * n1('lakeEnd0', x, 40), P.z1 - z + 0.42 * Math.max(0, near - 140) + 16 * n1('lakeEnd1', x, 40)), up = on(RISE, dd) * k, a = ease(8, 90, d);
    let y = -10 * Math.log(Math.exp(-up / 10) + Math.exp(-cap / 10)) + (up > 40 ? 0 : 0); y = Math.max(y, Math.min(up, 6)); // (the brow of the fell rounds off)
    y += a * ((11 * n2('lakeGill', z + 0.35 * x, P.st + x / 900, 62, 1) + 5 * n2('lakeGill2', z - 0.2 * x, x, 27, 150)) * ease(20, 150, d) * (1 - 0.6 * spur) + 3.4 * n2('lakeLump', x, z, 24, 24) * ease(10, 60, d));
    return Math.min(LAKE + Math.max(y, Math.min(0.3 + 0.1 * d, 3)), on(FALL, e));
  }

  // ---- the columns beside the road ----
  const NV = 23, NB = 9; // (rows: join, verge, brow, NB down to the water, then out to OUT)
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], HILLD = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 24, 28, 34, 40, 50, 60, 75, 90, 105, 120, 135, OUT];
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; if (side === VAL) return SEAS.map((o) => [o, sec(i, VAL, o)]); const L = [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...HILLD.map((d) => [20 + d, moor.at(i, d)])]; while (L.length < NM) { let g = 1; for (let q = 1; q < L.length; q++) if (L[q][0] - L[q - 1][0] > L[g][0] - L[g - 1][0]) g = q; const [a, b] = [L[g - 1], L[g]]; L.splice(g, 0, [(a[0] + b[0]) / 2, a[1].map((v, n) => (v + b[1][n]) / 2)]); } return L; });
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const MASS = 6, joint = (k) => (k + 0.5 + 0.6 * (hash(ch('lakeJoint'), k) - 0.5)) * MASS, massAt = (X) => { let k = Math.floor(X / MASS); while (joint(k + 1) <= X) k++; while (joint(k) > X) k--; return k; };
  const cragH = (X) => { const a = Math.floor(X), f = (i) => 0.86 + 0.3 * n1('lakeTall', i, 13) + 0.12 * n1('lakeTall2', i, 4); return mix(f(a), f(a + 1), X - a); }; // (how high the crag stands here, 1 = 24 m)
  const cragW = (P, m) => ease(P.at('turn', 0.45), P.at('turn', 0.98), m) * (1 - ease(P.at('after', 0), P.at('bay', 0.12), m));
  const spurW = (P, m) => ease(P.at('wall', 0.35), P.at('turn', 0.98), m) * (1 - ease(P.at('after', 0), P.at('bayend', 0.6), m)); // (the hill behind it runs out much further, or its flank is a wall)
  const lawnW = (P, m) => Math.max(ease(P.at('point2', 0.7), P.at('front', 0.12), m) * (1 - ease(P.at('front', 0.94), P.at('climb', 0.7), m)), 0.94 * ease(P.at('gap', 0), P.at('sweep', 0.12), m) * (1 - ease(P.at('sweep', 0.36), P.at('sweep', 0.55), m)));
  function col0(i, side) {
    const rows = side === VAL ? NV : NM, h = hold(i), Q = h < 1 ? plain(i * 2 + (side > 0 ? 1 : 0)) : null; if (h <= 0) return Q;
    const P = planAt(i), g = roadY(i), m = P.m(i), C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.03) o = C.at(-1)[0] + 0.03; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (side === VAL) {
      const z = S(i).z, R = rim(P, z), wet = z > P.zA && z < P.zB, k = R.hard, b0 = mix(2.5, 1.7, k), D = R.d; put(1.66, g + 0.02); put(b0, g - 0.1 * (1 - k));
      const x0 = landPt(i, VAL, HALF + 20, 0)[0] - 20, end = wet ? LAKE : high(P, x0 + D, z, true), f = (q) => (q / NB) ** 1.25;
      for (let q = 1; q <= NB; q++) { const o = mix(b0, D, k > 0.5 ? q / NB : f(q)), t = (o - b0) / (D - b0), back = D - o, beach = end + 0.075 * back + 0.3 * ease(2, 5, back) + 0.05 * Math.max(0, back - 6), bank = g - 0.5 * (o - 2.5), lay2 = end > g - 1 ? mix(g, end, t) + 1.6 * Math.sin(Math.PI * t) * 0 : Math.max(Math.min(beach, g), bank), soft = mix(lay2, mix(g, end, t), 0.25) + (1 - k) * ease(0, 3, o - b0) * ease(0, 4, back) * 0.4 * n2('lakeBank', i * DS, o, 8, 6); put(o, q === NB ? end : mix(soft, mix(g, end, t), k)); }
      const n = NV - C.length; for (let q = 1; q <= n; q++) { const o = q === n ? OUT : D + [1.4, 4, 7, 12, 19, 29, 43, 60, 80, 105][q - 1] * clamp((OUT - D - 4) / 112, 0.2, 1); put(o, high(P, x0 + o, z, true)); }
    } else {
      const c = cragW(P, m), far = spurW(P, m), l = lawnW(P, m), k = 0.86 + 0.2 * n1('lakeHill', i, 60), M = massAt(i), jut = (o) => c * 0.9 * (hash(ch('lakeMass'), M, o > 12 ? 2 : o > 6.5 ? 1 : 0) - 0.42), tall = cragH(i);
      for (let q = 1; q < NM - 2; q++) { const o0 = OM[q], y0 = mix(on(HILL, o0) * k, on(LAWN, o0), l), rock = o0 > 3.05, face = on(FACE, o0 - (rock ? jut(o0) : 0)) * (rock ? mix(tall, 0.95, ease(10, 34, o0)) : 1), rough = rock ? (1 - c) * (1 - 0.8 * l) * (0.3 + 0.013 * o0) * n2('lakeLand', i * DS, o0, 10, 8) + c * (o0 < 21 ? 0.3 : 1.2) * (hash(ch('lakeRough'), i, q) - 0.5) : 0; put(o0 + (rock && o0 < 50 ? (0.2 + 0.05 * c) * (hash(ch('lakeO'), i, q) - 0.5) * (1 - 0.7 * l) : 0), g + mix(y0, face, mix(c, far, ease(8, 26, o0))) + rough); }
      const e = moor.at(i, 140), Y = real(e), Y0 = real(C.at(-1)[1]), o1 = C.at(-1)[0]; put(mix(o1, 160, 0.5), mix(Y0, Y, 0.5) + 1.2 * n1('lakeBack', i, 13)); C.push([160, e]);
    }
    if (C.length !== rows) throw new Error(`lake rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map((p, q) => [mix(Q[q][0], p[0], h), p[1].map((v, n) => mix(Q[q][1][n], v, h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (c) => { const C = col(c, side); if (o < C[0][0] || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => (own(i) && own(i - 1) ? 1e4 : null); // (no sea here)
  const top = (i) => 62 + 9 * n1('lakeTop', i, 90);
  const isWet = (P, z) => z > P.zA && z < P.zB;

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('lakeHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('lakeTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const grass = (L, x, z, id) => straw(tint(L, id, 10, 0.06).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.6 * n2('lakeTurf', x, z, 14, 14), 0, 0.99) * L.length)]), 0.6));
  function hue(P, i, side, r, o, p, fl, id) {
    const h = (n) => hash(ch('lakeBit'), id, n), Y = real(p), m = P.m(i), q = id % 5e5;
    if (side === VAL) {
      const R = rim(P, clamp(S(i).z, P.zA, P.zB)), wet = isWet(P, S(i).z), back = R.d - o; if (wet && back < 0) return Y < LAKE - 0.3 ? tint(WET, id, 3) : tint(SHINGLE, id, 3);
      if (R.hard > 0.5) return r < 2 ? grass(TURF, p[0], p[2], id) : Y < LAKE + 0.4 ? tint(WET, id, 4, 0.1) : tint(SLATE, id, 4, 0.12);
      if (fl < 0.7 && Y - LAKE < 9 && o < 6) return h(1) < 0.35 ? tint(MOSS, q, 5) : tint(SLATE, q, 5, 0.1);
      if (wet && back < 2 + 3 * (0.5 + 0.5 * n2('lakeShing', i, 0, 9, 1))) return Y < LAKE + 0.12 ? tint(WETSHINGLE, id, 6) : tint(SHINGLE, id, 6, 0.08);
      return grass(shade(P, m, o) > 0.45 ? FLOOR : TURF, p[0], p[2], q);
    }
    const c = cragW(P, m); if (c > 0.35 && r > 2 && o < 24 && fl < (o > 9 ? 0.42 : 0.72)) { const bed = Math.floor((Y * 0.9 + p[2] * 0.75 + 1.5 * n2('lakeBed', p[2], Y, 8, 6)) / 2.1), b = hash(ch('lakeBeds'), bed); return h(2) < 0.06 ? tint(LICHEN, id, 7) : b < 0.13 ? tint(WET, bed, 8, 0.08).multiplyScalar(1.15) : tint(CRAG, bed, 9, 0.05).multiplyScalar(0.94 + 0.12 * h(3)); }
    if (fl < 0.62 && o < 9) return h(4) < 0.4 ? tint(MOSS, q, 11) : tint(CRAG, id, 9, 0.1);
    const l = lawnW(P, m); if (l > 0.5 && o < 42) return grass(TURF, p[0], p[2], q); if (c > 0.35 && o < 26) return grass(h(5) < 0.5 ? MOSS : BRACKEN, p[0], p[2], q);
    return grass(o > 60 + 26 * n2('lakeHead', i * DS, o, 60, 40) ? FELL : shade(P, m, -o) > 0.5 ? FLOOR : n2('lakeFern', p[0], p[2], 17, 17) > 0.1 ? BRACKEN : TURF, p[0], p[2], q);
  }
  // How wooded it is beside the road (o < 0: up the hill): the oaks, the boathouse's bay, the shelf; open by the wall and the lawn.
  const WOODV = [['mouth', 0, 1], ['reed', 0.9, 0.35], ['oaks', 0.4, 0.7], ['wood', 0.2, 1], ['woodout', 0.6, 0.9], ['gap', 0.6, 0.3], ['sweep', 0.5, 0.34], ['sweep', 0.95, 0], ['after', 1, 0], ['bay', 0.4, 0.5], ['bayend', 0.6, 0.45], ['point', 0.5, 0.7], ['point2', 0.6, 0.3], ['front', 0.1, 0.06], ['front', 1, 0.15], ['climb', 1, 0.7], ['shelf', 0.35, 0.5], ['shelf', 0.75, 0.42], ['shelf2', 0.8, 0.9], ['out', 1, 1]];
  const WOODM = [['mouth', 0, 1], ['reed', 0.9, 0.5], ['oaks', 0.4, 0.8], ['wood', 0.2, 1], ['woodout', 0.6, 0.9], ['gap', 0.6, 0.35], ['sweep', 0.5, 0.35], ['wall', 0.3, 0.5], ['turn', 0.5, 0.6], ['crag', 0.5, 0.55], ['bay', 0.1, 0.6], ['bayend', 0.6, 0.75], ['point', 0.5, 0.7], ['front', 0.1, 0.4], ['front', 1, 0.5], ['climb', 1, 0.75], ['shelf', 0.5, 0.75], ['shelf2', 0.8, 1], ['out', 1, 1]];
  const shade = (P, m, o) => { const T = (P.woods ??= [WOODV, WOODM].map((W) => W.map(([k, t, v]) => [P.at(k, t), v])))[o < 0 ? 1 : 0], w = on(T, m); return clamp(w + 0.45 * n2('lakeGrove', m, o, 26, 17) * (w > 0.05 && w < 0.97 ? 1 : 0)); };

  // ---- the build ----
  function zip(T, P, Q, f) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], f(...t)); if (go) a++; else b++; } }
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i);
      for (const side of [MTN, VAL]) {
        const rows = side === VAL ? NV : NM, end = side === MTN ? rows - 2 : rows - 1;
        for (let j = i; j < i + CELL; j++) { const A = col(j, side), B = col(j + 1, side); for (let r = 0; r < end; r++) {
          const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], id = j * 64 + r + (side > 0 ? 9e6 : 0), o = (A[r][0] + A[r + 1][0]) / 2;
          const put = (x, y, z, n) => { const m = [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3); T.tri(x, y, z, hue(P, j, side, r, o, m, flatOf(x, y, z), id + n)); };
          if ((j + r) & 1) { put(a, d, e, 0); put(a, e, b, 5e5); } else { put(a, d, b, 0); put(d, e, b, 5e5); } } }
        if (side === MTN) zip(T, Array.from({ length: CELL + 1 }, (_, n) => [i + n, col(i + n, side)[rows - 2][1]]), [i, i + CELL].map((j) => [j, col(j, side)[rows - 1][1]]), (a, b, c) => hue(P, i + 2, side, rows - 2, 150, [0, 1, 2].map((q) => (a[1][q] + b[1][q] + c[1][q]) / 3), flatOf(a[1], b[1], c[1]), i * 64 + 63));
      }
      if ((i / CELL) % 2 === 1) yield;
    }
  }
  // Across the water: rows of points from the columns' last out over the fell and down to the sea, in final heights (world y).
  function farRows(P) {
    const at0 = (i) => { const p = own(i) || own(i - 1) ? col(i, VAL).at(-1)[1] : sec(i, VAL, OUT); return [p[0], SEA + real(p), p[2]]; }, i0 = P.t0[0] - 44, i1 = P.t1[1] + 44, L = [], T = [0, 0.012, 0.028, 0.05, 0.078, 0.11, 0.15, 0.2, 0.26, 0.32, 0.39, 0.46, 0.53, 0.6, 0.67, 0.74, 0.8, 0.86, 0.91, 0.95, 0.98, 1];
    for (let i = i0; i <= i1; i += 8) { const p = at0(i), z = p[2], R = rim(P, clamp(z, P.zA, P.zB)), xo = Math.max(R.full + 575, p[0] + 300), a = Math.max(R.xf - 1, p[0] + 34), row = [p]; for (const t of [0.5, 0.93]) row.push([mix(p[0], a, t), 0, z]); for (const t of T) row.push([mix(a, xo, t), 0, z + 5 * (hash(ch('lakeJz'), i, Math.round(t * 1000)) - 0.5) * (t > 0 && t < 1 ? 1 : 0)]);
      for (let q = 1; q < row.length; q++) { const v = row[q], w = ease(0, 70, v[0] - p[0]); v[1] = SEA + mix(p[1] - SEA, high(P, v[0], v[2], true), w); } L.push({ i, row }); }
    return { L, at0, i0, i1 };
  }
  // How wooded the far shore is at a point; how high its trees stand.
  const farWood = (P, x, z, Y, d) => { const inn = Math.min(z - P.zA, P.zB - z), sp = 1 - ease(-40, 120, inn), lim = mix(34 + 34 * n2('lakeTimber', z, P.st, 95, 1) + 16 * n2('lakeTimber2', z, P.st, 31, 1), 90, sp); return d > 1.5 && Y - LAKE > 0.5 && Y - LAKE < Math.max(9, lim) + 7 * n2('lakeWoodEdge', x, z, 22, 22) ? 1 : n2('lakeCopse', x, z, 44, 30) > 0.5 && Y - LAKE < 78 ? 0.7 : 0; };
  const rimD = (P, x, z) => { const R = rim(P, clamp(z, P.zA, P.zB)), out = Math.max(P.zA - z, z - P.zB, 0), s = Math.max(R.xn - x, x - R.xf); return out > 0 ? Math.hypot(out, Math.max(0, s)) : s; };
  function farHue(P, a, b, c, id) {
    const m = [0, 1, 2].map((q) => (a[q] + b[q] + c[q]) / 3), Y = m[1] - SEA, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, fl = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1), d = rimD(P, m[0], m[2]);
    if (Y < LAKE - 0.2 && d < 0) return tint(WET, id, 3); if (Y < 3) return tint(WET, id, 4); if (fl < 0.7 || (Y - LAKE > 70 && n2('lakeScar', m[0], m[2], 30, 24) > 0.52)) return tint(ROCK, id, 5, 0.1);
    if (farWood(P, m[0], m[2], Y, d)) return grass(FLOOR, m[0], m[2], id); return grass(Y - LAKE < 32 ? TURF : n2('lakeFern', m[0], m[2], 40, 40) > 0.05 ? FELL : BRACKEN, m[0], m[2], id);
  }
  function* far(P, T) {
    const { L, at0 } = farRows(P); let n = 0;
    for (let q = 0; q + 1 < L.length; q++) {
      const A = L[q].row, B = L[q + 1].row, i = L[q].i; zip(T, Array.from({ length: 9 }, (_, k) => [i + k, at0(i + k)]), [[i, A[1]], [i + 8, B[1]]], (a, b, c) => farHue(P, a[1], b[1], c[1], i * 64));
      for (let r = 1; r + 1 < A.length; r++) { const a = A[r], b = B[r], d = A[r + 1], e = B[r + 1], id = i * 64 + r; if (hash(ch('lakeCut'), i, r) < 0.5) { T.tri(a, d, e, farHue(P, a, d, e, id)); T.tri(a, e, b, farHue(P, a, e, b, id + 32)); } else { T.tri(a, d, b, farHue(P, a, d, b, id)); T.tri(d, e, b, farHue(P, d, e, b, id + 32)); } }
      if (++n % 6 === 0) yield;
    }
    for (const s of P.isles) { yield; isle(P, s, T); }
  }
  // An island: rings from under the water to its top.
  function isle(P, s, T) {
    const N = 18, RI = [1.22, 1.03, 0.94, 0.78, 0.52, 0.24], c = Math.cos(s.turn), sn = Math.sin(s.turn), pt = (r, k) => { const t = (k / N) * 6.2832, j = 1 + 0.1 * (hash(ch('lakeIsleR'), s.k * 32 + k, P.st) - 0.5), a = Math.cos(t) * r * j * s.L, b = Math.sin(t) * r * j * s.W, x = s.x + a * sn + b * c, z = s.z + a * c - b * sn; return [x, SEA + high(P, x, z), z]; };
    const R = RI.map((r) => Array.from({ length: N }, (_, k) => pt(r, k))), o = pt(0, 0), hueI = (a, b, d, id) => { const y = (a[1] + b[1] + d[1]) / 3 - SEA - LAKE; return y < 0.15 ? tint(WET, id, 1) : y < 0.8 ? tint(CRAG, id, 2, 0.12) : grass(FLOOR, a[0], a[2], id); };
    for (let r = 0; r + 1 < R.length; r++) for (let k = 0; k < N; k++) { const g = (k + 1) % N, id = P.st * 512 + s.k * 128 + r * 18 + k, [a, b, d, e] = [R[r][k], R[r][g], R[r + 1][g], R[r + 1][k]]; const w = [0, 1, 2].map((n) => (a[n] + b[n] + d[n] + e[n]) / 4), hu = hueI(w, w, w, id); T.tri(a, d, b, hu); T.tri(a, e, d, hu); } for (let k = 0; k < N; k++) T.tri(R.at(-1)[(k + 1) % N], R.at(-1)[k], o, hueI(o, o, o, k));
  }
  // The water: strips from shore to shore, a little under the land at either side: [x0, x1, z, and the water's own edges] …
  const sheet = (P) => { const L = []; const n = Math.ceil((P.zB - P.zA) / 5); for (let q = 0; q <= n; q++) { const z = mix(P.zA, P.zB, q / n), R = rim(P, z); L.push([R.xn - (R.hard > 0.5 ? 0.6 : 3), R.xf + 4, z, R.xn, R.xf]); } return L; };
  // ---- what stands there (lakeworks.js builds it) ----
  // { boathouse, hotel: { X, x, z, Y, n: the way it faces, t, W, D, lo }, jetty: { X, x, z, L }, boats: [{ X, x, z, yaw, kind }], gaps: samples where the lake wall is open }
  function things(P) {
    if (P.T) return P.T; const h = (n) => hash(ch('lakeThing'), P.st, n), R = (m) => { const X = P.X(m), z = S(Math.round(X)).z; return { X, z, x: rim(P, clamp(z, P.zA, P.zB)).xn }; };
    const b = R(P.at('bayend', 0.45)), boathouse = { X: b.X, x: b.x + 2.2, z: b.z, Y: LAKE, n: [1, 0], t: [0, -1], W: 7, D: 13, lo: LAKE - 2.6 };
    const X = P.X(P.at('front', 0.5)), A = at(X, MTN, 16), Z = at(X, MTN, 24), l = Math.hypot(A[0] - Z[0], A[2] - Z[2]), n = [(A[0] - Z[0]) / l, (A[2] - Z[2]) / l], t = [n[1], -n[0]], c = [Z[0] - n[0] * 4, Z[2] - n[1] * 4]; let lo = 1e9, hi = -1e9;
    for (const u of [-11, 0, 11]) for (const w of [-6, 6]) { const p = [c[0] + t[0] * u + n[0] * w, c[1] + t[1] * u + n[1] * w], y = landY(P, X, p); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const hotel = { X, x: c[0], z: c[1], Y: Math.min(hi, lo + 1.5) + 0.12, n, t, W: 22, D: 12, lo }, j = R(P.at('front', 0.62)), jetty = { X: j.X, x: j.x, z: j.z, L: 17 }, p2 = R(P.at('point2', 0.7)), boats = [{ X: j.X, x: j.x + 19.4, z: j.z + 1.5, yaw: 0, kind: 'yacht' }, { X: j.X, x: j.x + 6.6, z: j.z - 3, yaw: 1.62, kind: 'skiff' }, { X: j.X, x: j.x + 12.3, z: j.z - 3.1, yaw: 1.5, kind: 'skiff' }];
    for (let q = 0; q < 3; q++) boats.push({ X: p2.X, x: p2.x - 4.6 + 0.5 * h(q), z: p2.z + (q - 1) * 2.5, yaw: 1.4 + 0.4 * h(q + 4), kind: 'ashore' }); for (let q = 0; q < 2; q++) boats.push({ X: b.X, x: b.x + 16 + 14 * q, z: b.z - 14 - 9 * q, yaw: 0.5 + h(8 + q), kind: 'sail' });
    return (P.T = { boathouse, hotel, jetty, boats, gaps: [P.X(P.at('sweep', 0.32)), p2.X, j.X, b.X] }); }
  // The ground's real height at a plan point on the hill side near X (the columns bend with the road: walk out along the nearest one).
  function landY(P, X, p) { let best = 1e9, y = 0; for (let q = -9; q <= 9; q++) { const i = Math.round(X) + q; if (!own(i)) continue; for (let o = 2; o <= 44; o += 2) { const v = at(i, MTN, o), d = (v[0] - p[0]) ** 2 + (v[2] - p[1]) ** 2; if (d < best) { best = d; y = real(v); } } } return y; }
  const clear = (P, x, z, r) => { const T = things(P); for (const s of [T.boathouse, T.hotel]) { const dx = x - s.x, dz = z - s.z, u = Math.abs(dx * s.t[0] + dz * s.t[1]), w = Math.abs(dx * s.n[0] + dz * s.n[1]); if (u < s.W / 2 + 1 + r && w < s.D / 2 + 1.5 + r) return false; } const j = T.jetty; if (Math.abs(z - j.z) < 7 + r && x > j.x - 14 && x < j.x + 24) return false; return !T.boats.some((b) => Math.hypot(b.x - x, b.z - z) < 3 + r); };
  // How much of a mossed wall holds the hill back beside the road (in the old oakwood); the field wall behind the verge.
  const moss = (P, m) => ease(P.at('oaks', 0.15), P.at('oaks', 0.35), m) * (1 - ease(P.at('woodout', 0.6), P.at('woodout', 0.85), m)) + ease(P.at('climb', 0.7), P.at('rise', 0.2), m) * (1 - ease(P.at('shelf', 0.6), P.at('shelf', 0.8), m));
  const field = (P, m) => (m > P.at('reed', 0.3) && m < P.at('oaks', 0.12)) || (m > P.at('gap', 0) && m < P.at('turn', 0.2)) || (m > P.at('bay', 0.3) && m < P.at('point2', 0.6));

  // ---- the woods beside the road: { kind, q, p, yaw, z, zy, hex, mh } …, one to a slot, so no two stand in each other ----
  const HUES = { oak: [0x4f7f3a, 0x5a8a3e, 0x466f36], birch: [0x86ab4c, 0x93b552, 0x7a9f48], larch: [0x6fa04e, 0x7aa957], scots: [0x2f5f4c, 0x386a54], plain: [0x3f7040, 0x4a7c42], beechFar: [0x4a7a3c, 0x568642, 0x3f6e3a, 0x6a9648], thorn: [0x5d8040, 0x688a44] };
  const BANDS = { [MTN]: [[4.6, 9], [11.5, 18], [23, 35], [42, 60], [70, 94]], [VAL]: [[3.9, 8], [10.5, 16], [19, 27], [31, 44], [50, 66]] };
  function* trees(i0, i1) {
    for (let i = Math.ceil(i0 / 3) * 3; i < i1; i += 3) { if (!own(i) || !own(i + 3) || hold(i) < 0.4) continue; const P = plan(i), m = P.m(i), T = things(P);
      for (const side of [MTN, VAL]) for (const [b, [o0, o1]] of BANDS[side].entries()) { const h = (n) => hash(ch('lakeTree'), i * 16 + b, (side > 0 ? 32 : 0) + n), X = i + 2.6 * h(0), o = mix(o0, o1, h(1)), w = shade(P, m, side === MTN ? -o : o), pine = m > P.at('point', 0.35) && m < P.at('point2', 0.5) && side === VAL;
        if (h(2) > (pine ? 0.75 : clamp(w * 1.25 - 0.12)) * (b > 2 ? 0.85 : 0.95)) continue; const p = at(X, side, o); if (!p) continue;
        if (side === VAL) { const d = rimD(P, p[0], p[2]); if (d < 1.6 || rim(P, clamp(p[2], P.zA, P.zB)).hard > 0.4) continue; } else if ((cragW(P, m) > 0.2 && o < 20 && !(o > 11.5 && h(9) < 0.6)) || (moss(P, m) > 0.05 && o < 6.8) || (lawnW(P, m) > 0.3 && o < 44 && !(b === 2 && h(9) < 0.25))) continue;
        if (!clear(P, p[0], p[2], 2.6)) continue; void T; const wet = side === VAL && real(p) - LAKE < 2, u = h(3); let kind = pine ? 'scots' : b > 2 ? (h(4) < 0.12 ? 'larch' : 'beechFar') : wet ? (u < 0.55 ? 'plain' : 'birch') : u < 0.42 ? 'oak' : u < 0.72 ? 'birch' : u < 0.84 ? 'larch' : u < 0.92 ? 'scots' : 'thorn';
        if (kind === 'oak' && o < 6) kind = 'birch'; const z = kind === 'oak' ? 0.72 + 0.3 * h(5) : kind === 'thorn' ? 1 + 0.3 * h(5) : kind === 'plain' ? 0.75 + 0.3 * h(5) : 0.82 + 0.3 * h(5), H = HUES[kind];
        yield { kind, q: h(6), p, yaw: h(7) * 6.283, z, zy: z * (0.92 + 0.2 * h(8)), hex: H[Math.floor(h(10) * H.length)], mh: kind === 'birch' || kind === 'larch' ? 0.86 : kind === 'scots' ? -1 : 0.62 + 0.36 * h(11) }; } }
  }
  // ---- close to: bracken and grass by the verge, stones and rushes along the water, reeds, sheep ----
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i), z0 = S(i).z, id = i * 8, h = (n) => hash(ch('lakeDress'), i, n), wood = (o) => shade(P, m, o);
      for (let k = 0; k < 4; k++) { const side = k & 1 ? VAL : MTN, o = side === MTN ? 2.4 + 8 * h(k) ** 1.6 : 2.2 + 7 * h(k) ** 1.6, p = at(i + h(k + 4), side, o); if (!p || (side === VAL && rimD(P, p[0], p[2]) < 0.8) || (side === MTN && ((moss(P, m) > 0.05 && o < 6.6) || lawnW(P, m) > 0.4)) || !clear(P, p[0], p[2], 0.6)) continue;
        if (field(P, m) && side === MTN && Math.abs(o - 3.4) < 0.6) continue; if (h(k + 8) < 0.35 + 0.4 * wood(side === MTN ? -o : o)) kit.hummock(T, p, 0.42 + 0.4 * h(k + 12), 0.4 + 0.35 * h(k + 13), kit.tint([0x4f7a3a, 0x5a8640], id + k, 6), kit.tint([0x7faa48, 0x93b04c, 0x6f9c40], id + k, 5, 0.12), id + k, true); else if (h(k + 8) > 0.6) kit.bents(T, p, 0.26 + 0.28 * h(k + 12), kit.tint([0x9db85c, 0x88ab50, 0xb3b06a], id + k, 5, 0.1), id + k, o > 6); }
      if (z0 > P.zA + 6 && z0 < P.zB - 6) { const R = rim(P, z0), reed = R.hard < 0.3 ? Math.max(ease(150, 60, Math.min(z0 - P.zA, P.zB - z0)), 0.9 * ease(0.1, 0.5, n1('lakeReeds', i, 21))) : 0;
        if (R.hard < 0.5) for (let k = 0; k < 3; k++) { const x = R.xn - 2.2 + 3.2 * h(k + 20), z = z0 + (h(k + 24) - 0.5) * 2, y = high(P, x, z, true), l = 0.22 + 0.9 * h(k + 28) ** 4; if (clear(P, x, z, l)) kit.block(T, [x, drop(y, z), z], l, l * 0.8, l * 0.55, h(k + 32) * 6.28, kit.tint([0x9a9a92, 0x85878a, 0xaaa99e], id + k + 40, 5, 0.12), id + k + 40, { sides: 5, sink: 0.3 }); }
        for (let k = 0; k < 6 * reed; k++) { const x = R.xn + 0.4 + 7 * h(k + 40) ** 1.3, z = z0 + (h(k + 48) - 0.5) * 2.4; if (clear(P, x, z, 1)) kit.bents(T, [x, drop(LAKE - 0.15, z), z], 1.35 + 0.6 * h(k + 56), kit.tint([0xa3b562, 0x93aa58, 0xb7ba70], id + k + 60, 5, 0.1), id + k + 60, k % 2 === 0); } }
      if (i % 26 === 7 && (m > P.at('sweep', 0) && m < P.at('wall', 0.9) || m < P.at('oaks', 0) && m > P.at('reed', 0.6))) for (let k = 0; k < 4; k++) if (h(k + 70) < 0.7) { const p = at(i + 5 * h(k + 74), MTN, 7 + 22 * h(k + 78)); if (p) kit.sheep(T, p, h(k + 82) * 6.28, id + k + 80, h(90) < 0.4); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), isles: P.isles.map((s) => [Math.round(s.x), Math.round(s.z), s.kind]) }));
  return { things, moss, field, trees, dress, own, ground, edge, top, at, plan, near, hold, high, rim, rimD, farWood, build, far, sheet, marks, real, roadY, drop, cragW, cragH, lawnW, shade, row: (i, q, side = MTN) => col(i, side)[q] };
}
