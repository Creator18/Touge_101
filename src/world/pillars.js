import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// Greece's rock pillars (design/zones/greek-pillars.md). A forest road between round-shouldered towers of grey pebble rock, as high as skyscrapers, streaked black,
// white and ochre from top to bottom, with red-roofed monasteries on a few of their heads. On one side a wooded bowl, a village in it, a wall of pillars beyond.
//
//   const teeth = createPillars({ …, coves: path.coves });
//   own(i), ground(i, side, o), edge(i), top(i), back(i, d), at(X, side, o), plan(i)   as firpass.js
//   things(P)    what stands on it: { rocks, houses, shrine, board, net }
//   a rock: { X, side, o, x, z, t, n, a, b, Y0, H, top, flat, mon, at(angle, Y, out) → [u, w], skin(u, w) → the rock's height there, or null }
//   yield* build(i0, i1, T), trees(i0, i1), woods(i0, i1), dress(i0, i1, T, kit), jade(i0, i1, out), marks(i0, i1)
//
// Every column has the same rows (as firpass.js). m: metres along the road going out; o: m from its edge; Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, LR = 3, NB = 9, NF = 4, FB = 9, BEDS = 3;
export const PILLAR_END = 37;
const GREY = [0xa5a59c, 0x969892, 0xb1b0a4, 0x898c90], PALE = [0xbfb7a2, 0xc9c1ad, 0xb4ac98], TAN = [0xd3ae79, 0xc99a63, 0xdcba88], BLACK = [0x55545b, 0x4b4a52, 0x605f64], WHITE = [0xe0dcd1, 0xd6d1c4], OCHRE = [0xc98f58, 0xbd8450], RUBBLE = [0xb9b6aa, 0xaaa79c, 0xc7c3b6];
const MOSS = [0x7d9a4c, 0x6f8c44, 0x8ba755], GRASS = [0xa3b35c, 0x93a851, 0xb3bd6a], DRY = [0xcdbb78, 0xc0ad6b, 0xd8c88a], LEAF = [0xa58a58, 0x957c4e, 0xb39865], GRIT = [0xb8b09e, 0xaaa290, 0xc4bdab], WOOD = [0x5d8745, 0x527b3e, 0x6a934c, 0x49703b], FIELD = [0xa8775c, 0x9a6b52, 0xb38468], CEDE = [0x8fa858, 0x9bb262];
export const OAK = [0x6b9348, 0x7ea34c, 0x5b8644, 0x4f7a41, 0x90ad58], PINEY = 0x3d6b41;

// The road, laid out in one go: [what, m long or [degrees (+: to the bowl), radius], the road's height at its end]
export function pillarLegs(flip, r) {
  const s = (m) => m * (0.97 + 0.06 * r());
  return layLegs([['mouth', 70, 39.5], ['turn0', [30, 110], 42.5], ['open', s(190), 50], ['giant', [-62, 130], 58], ['ess1', [48, 112], 64], ['ess2', [-50, 112], 70], ['swing', [79, 95], 77.5], ['round', [-90, 66], 82], ['under', [60, 140], 86], ['crest', s(128), 86.5],
    ['fall', [-55, 140], 79], ['slot', s(60), 75.5], ['ess3', [58, 120], 68.5], ['ess4', [-46, 120], 62.5], ['shade', s(118), 55], ['last', [28, 100], 52], ['out', s(216), 37]], flip, PILLAR_END);
}
const CUT = [['mouth', 0.2, 1.6], ['turn0', 0.6, 0.5], ['open', 0.1, 0], ['open', 0.9, 0], ['giant', 0.3, 2.4], ['giant', 0.9, 1], ['ess1', 0.3, 1.2], ['ess1', 0.8, 2.6], ['ess2', 0.5, 0.8], ['swing', 0.5, 2.4], ['round', 0.1, 0.3], ['round', 0.9, 0.3], ['under', 0.3, 1.8], ['under', 0.9, 1.2], ['crest', 0.2, 0], ['crest', 0.9, 0], ['fall', 0.4, 2.2], ['slot', 0.5, 1], ['ess3', 0.5, 2.2], ['ess4', 0.5, 0.8], ['shade', 0.5, 2], ['last', 0.5, 0.6], ['out', 0.5, 1.4]]; // (the hill cut back, m)
const HELD = [['mouth', 0.2, 0.5], ['open', 0.2, 1.2], ['giant', 0.5, 1.6], ['ess1', 0.5, 2.8], ['swing', 0.5, 2.2], ['round', 0.5, 2.6], ['under', 0.5, 1.8], ['crest', 0.5, 1], ['fall', 0.5, 2.4], ['ess3', 0.5, 2.6], ['shade', 0.5, 1.4], ['out', 0.5, 0.5]]; // (the wall holding the road up, m)
const LAY = [['round', 0.12, 0], ['round', 0.3, 6], ['round', 0.72, 6], ['round', 0.9, 0], ['crest', 0.22, 0], ['crest', 0.36, 7.5], ['crest', 0.76, 7.5], ['crest', 0.9, 0]], REST = [['crest', 0.1, 0], ['crest', 0.4, 9], ['crest', 0.7, 9], ['crest', 0.95, 0]]; // (a paved lay-by over the bowl; a grass strip on the hill's side)
const VALLEY = [['mouth', 0.35, 0], ['turn0', 0.3, 1], ['last', 0.6, 1], ['out', 0.5, 0]], DEEP = [['mouth', 1, 18], ['open', 0.4, 21], ['giant', 0.5, 26], ['ess2', 0.5, 33], ['round', 0.5, 40], ['crest', 0.5, 44], ['slot', 0.5, 38], ['ess4', 0.5, 31], ['last', 0.5, 22], ['out', 0.4, 18]], WIDE = [['mouth', 1, 20], ['open', 0.2, 70], ['giant', 0.5, 100], ['ess1', 0.9, 70], ['swing', 0.5, 80], ['crest', 0.4, 105], ['fall', 0.8, 76], ['ess4', 0.5, 60], ['last', 0.9, 20]], RIDGE = [['turn0', 0.2, 2], ['open', 0.2, 7], ['giant', 0.5, 9], ['round', 0.5, 6], ['crest', 0.5, 5], ['fall', 0.5, 9], ['last', 0.5, 8], ['out', 0.3, 2]]; // (is there a bowl; how deep below the road; how wide its floor; how far its far rim is above the road)
const TOWN = [['turn0', 0.45, 0], ['turn0', 0.8, 1], ['open', 0.96, 1], ['giant', 0.16, 0]], PLOUGH = [['giant', 0.24, 0], ['giant', 0.34, 1], ['ess1', 0.3, 1], ['ess1', 0.45, 0]];
// The rocks: [leg, part of it, side (1: the bowl), m from the road's edge, half its length and depth, its height (or ['+', m over the road]), what it is]
//   kinds: giant, finger (slim, a knob on top), dome (low, round); with a building: m1 … m4
const ROCKS = [
  ['turn0', 0.3, -1, 104, 30, 26, 66, 'giant'], ['open', 0.2, -1, 66, 8.5, 7.5, 44, 'finger'], ['open', 0.3, -1, 82, 7, 8, 33, 'finger'], ['open', 0.62, -1, 120, 36, 28, 84, 'giant'], ['giant', 0.22, -1, 48, 13, 11, 15, 'dome'], ['giant', 0.56, -1, 66, 23, 22, 88, 'giant'], ['giant', 0.86, -1, 98, 27, 25, 104, 'giant'], ['giant', 0.72, -1, 47, 7, 6.5, 38, 'finger'],
  ['ess1', 0.3, -1, 58, 22, 27, 108, 'giant'], ['ess1', 0.95, -1, 62, 23, 26, 117, 'giant'], ['ess1', 0.62, -1, 88, 9, 9, 66, 'finger'], ['ess2', 0.55, -1, 112, 38, 30, 92, 'giant'], ['ess2', 0.3, -1, 36, 11, 9, 11, 'dome'],
  ['round', 0.5, -1, 27.5, 19, 20.5, 42, 'm1'], ['swing', 0.4, -1, 78, 22, 24, 84, 'giant'], ['round', 0.96, -1, 54, 8, 8, 52, 'finger'],
  ['under', 0.34, -1, 74, 33, 32, 128, 'giant'], ['under', 0.66, -1, 84, 36, 34, 120, 'giant'], ['under', 0.97, -1, 92, 27, 30, 98, 'giant'],
  ['fall', 0.3, -1, 50, 31, 21, 58, 'm4'], ['fall', 0.74, -1, 84, 30, 28, 110, 'giant'], ['slot', 0.45, -1, 54, 10, 9, 60, 'finger'], ['ess3', 0.1, -1, 66, 24, 25, 100, 'giant'], ['ess3', 0.62, -1, 62, 26, 26, 118, 'giant'], ['ess4', 0.15, -1, 56, 9, 8, 50, 'finger'], ['ess4', 0.55, -1, 72, 30, 27, 112, 'giant'], ['shade', 0.25, -1, 54, 23, 24, 98, 'giant'], ['shade', 0.72, -1, 62, 25, 24, 86, 'giant'], ['last', 0.9, -1, 86, 28, 24, 72, 'giant'], ['out', 0.3, -1, 62, 12, 11, 34, 'dome'],
  ['ess1', 0.2, 1, 168, 31, 28, ['+', 52], 'giant'], ['swing', 0.2, 1, 92, 7, 7, ['+', -4], 'finger'], ['swing', 0.32, 1, 112, 8.5, 8, ['+', 9], 'finger'], ['under', 0.3, 1, 128, 27, 23, ['+', 7], 'm2'], ['crest', 0.32, 1, 196, 28, 26, ['+', 34], 'giant'], ['crest', 0.66, 1, 118, 23, 21, ['+', 11], 'm3'], ['fall', 0.16, 1, 210, 25, 25, ['+', 24], 'giant'], ['slot', 0.35, 1, 62, 9.5, 9, ['+', 9], 'net'], ['ess3', 0.5, 1, 104, 8, 7, ['+', 12], 'finger'], ['ess3', 0.66, 1, 120, 9, 9, ['+', 24], 'finger'], ['ess4', 0.5, 1, 140, 24, 23, ['+', 38], 'giant'],
];

export function createPillars({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'pillars') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    for (const [k, L] of Object.entries({ cut: CUT, held: HELD, lay: LAY, rest: REST, valley: VALLEY, deep: DEEP, wide: WIDE, ridge: RIDGE, town: TOWN, plough: PLOUGH })) P[k] = L.map(([w, t, v]) => [P.at(w, t), v]);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const top = (i) => 27 + 8 * n1('pilTop', i, 110), back = (i, d) => (34 * ease(150, 430, d) + 60 * ease(430, 860, d)) * (1 + 0.4 * n1('pilBack', i, 210));

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; return side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const RISES = [6.5, 11, 17, 24, 32, 42, 53, 66, 80, 95, 111, 126, 141], OVER = [[10, 0.99], [24, 0.84], [42, 0.6], [62, 0.34], [84, 0.1]];
  const NV = 4 + LR + NB + NF + FB + OVER.length + 2, NM = 3 + LR + BEDS * 2 + RISES.length + 1;
  const lump = (i, o) => 2.6 * n2('pilHill', i * DS, o, 38, 27) + 1 * n2('pilHill2', i * DS, o, 13, 10);
  function col0(i, side) {
    const h = hold(i), Q = plain(i * 2 + (side > 0 ? 1 : 0)), P = planAt(i), g = roadY(i), m = P ? P.m(i) : 0, C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (!P) { const e = Q.at(-1)[0], n = side === VAL ? NV : NM; for (let q = 1; q < n; q++) { const o = mix(O0, e, q / (n - 1)); C.push([o, along(Q, o)]); } return C; }
    if (side === VAL) {
      const s = on(P.valley, m), ap = on(P.lay, m), w0 = on(P.held, m), depth = on(P.deep, m), W = on(P.wide, m);
      put(1.6, g + 0.02); for (let q = 1; q <= LR; q++) put(mix(1.6, 2.3 + ap, q / (LR + 1)), g + 0.02); put(2.3 + ap, g); put(2.45 + ap + 0.12 * w0, g - w0);
      const a = C.at(-1)[0], y0 = g - w0, sea = (o) => Math.max(-5, y0 - (y0 + 1) * clamp((o - a) / (118 - a)) - Math.max(0, o - 118) * 0.06), fl = Math.max(5, g - depth + 2 * n1('pilFloor', i, 34)), run = Math.max(12, (y0 - fl) / (0.46 + 0.06 * n1('pilSteep', i, 26)));
      for (let q = 1; q <= NB; q++) { const t = q / NB, o = a + run * t ** 1.15, u = Math.sin(Math.PI * t), Y = mix(y0, fl, ease(-0.12, 1.02, t) * 0.5 + t * 0.5) + u * (2.4 * n2('pilSpur', i * DS, o, 52, 44) + 0.9 * n2('pilLump', i * DS, o, 15, 13)); put(o, mix(sea(o), Math.min(y0 - 0.14 * (o - a), Y), s)); }
      const b = C.at(-1)[0]; for (let q = 1; q <= NF; q++) { const o = b + (W * q) / NF; put(o, mix(sea(o), fl + 0.03 * (o - b) + 0.8 * n2('pilBed', i * DS, o, 40, 24), s)); }
      const f = C.at(-1)[0], yf = fl + 0.03 * W, H = mix(-1.4, g + on(P.ridge, m) + 3.5 * n1('pilRidge', i, 40) + 1.5 * n1('pilRidge2', i, 12), s), D = Math.max(10, (H - yf) / (0.36 + 0.04 * n1('pilFar', i, 23)));
      for (let q = 1; q <= FB; q++) { const t = q / FB, o = f + D * t ** 0.95, u = Math.sin(Math.PI * t); put(o, mix(sea(o), mix(yf, H, mix(t, t * t * (3 - 2 * t), 0.5)) + u * (3 * n2('pilSpurF', i * DS, o * 0.5, 50, 46) + 1.2 * n2('pilLumpF', i * DS, o, 19, 17)), s)); }
      const e = C.at(-1)[0], k = clamp(H / 46, 0.4, 1.5); for (const [d, v] of OVER) { const o = e + d * k; put(o, mix(sea(o), H > 0 ? H * v + 2 * n2('pilOver', i * DS, d, 26, 1) : H, s)); } const z = C.at(-1)[0]; put(z + 20 * k, -1.6); put(z + 20 * k + 46, -5);
    } else {
      const sq = on(P.rest, m), cut = on(P.cut, m) * clamp(1 - sq), lean = 0.3 + 0.12 * n1('pilLean', i, 9); put(1.6, g + 0.03); for (let q = 1; q <= LR; q++) put(mix(1.6, 2.1 + sq, q / (LR + 1)), g + 0.03 + 0.06 * sq * (q / (LR + 1))); put(2.1 + sq, g + 0.05 + 0.06 * sq);
      let o = 2.1 + sq, y = g + 0.05 + 0.06 * sq; for (let k = 0; k < BEDS; k++) { const th = (cut / BEDS) * (1 + 0.3 * n2('pilBedH', i, k, 7, 1)), j = cut > 0.3 ? 0.35 * n2('pilJut', i, k * 3, 2.4, 1) : 0; put(o + 0.1 + clamp(cut) * (0.18 + 0.5 * Math.max(0, n2('pilStep', i, k * 5, 6, 1))) + j * 0.5, y + 0.05 * k); o = C.at(-1)[0]; put(o + 0.12 + th * lean, y + th); o = C.at(-1)[0]; y += th; }
      const e = C.at(-1)[0], y0 = real(C.at(-1)[1]), Y140 = real(moor.at(i, 140)); for (const [q, x] of RISES.entries()) { const oo = Math.max(e + 1.5 * (q + 1), x), t = (oo - e) / (160 - e); put(oo, mix(y0, Y140, mix(t, ease(-0.3, 1.1, t), 0.5)) + ease(0, 12, oo - e) * ease(160, 136, oo) * lump(i, oo) + 1.1 * ease(0.35, 0.8, n2('pilDome', i * DS, oo, 17, 12)) * ease(1, 6, oo - e)); }
      C.push([160, moor.at(i, 140)]);
    }
    if (C.length !== (side === VAL ? NV : NM)) throw new Error(`pillar rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (k) => { const C = col(k, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = C.length - 1; k > 3; k--) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; }; // (the water's edge, beyond the ridge)
  const floorO = (i) => { const C = col(Math.round(i), VAL), a = 3 + LR + NB; return [C[a][0], C[a + NF][0], C[a + NF + FB][0]]; }; // (where the bowl's floor begins and ends, and its rim: m from the edge)

  // ---- colour ----
  const pick = (L, v) => L[Math.min(L.length - 1, Math.floor(v * L.length))];
  const tint = (L, a, b, by = 0.06) => new THREE.Color(pick(L, hash(ch('pilHue'), a, b))).multiplyScalar(1 - by / 2 + by * hash(ch('pilTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  const floor = (x, z, id, light = 0) => { const v = n2('pilFloorA', x, z, 13, 13) + 0.45 * n2('pilFloorB', x, z, 5, 5); return v + light > 0.9 ? straw(field(DRY, 'pilDry', x, z, 9, id)) : v + light > 0.2 ? field(GRASS, 'pilGrass', x, z, 9, id) : v < -0.6 ? field(LEAF, 'pilLeaf', x, z, 7, id) : field(MOSS, 'pilMoss', x, z, 8, id); };
  const bare = (x, z, id) => field(n2('pilSkin', x, z, 9, 9) > 0.25 ? PALE : GREY, 'pilRock', x, z, 7, id);
  function hue(P, i, side, r, o, p, fl, id) {
    const m = P.m(i); if (r < 1) return field(GRIT, 'pilGrit', p[0], p[2], 6, id);
    if (side === VAL) {
      if (r <= LR + 1) return on(P.lay, m) > 2 ? field(GRIT, 'pilGrit', p[0], p[2], 8, id) : floor(p[0], p[2], id, 0.5); if (r === LR + 2) return tint(RUBBLE, id, 2, 0.1);
      const a = 3 + LR + NB; if (r < a) return floor(p[0], p[2], id, r < LR + 6 ? 0.4 : 0.1); if (r < a + NF) return on(P.plough, m) > 0.5 && r > a && r < a + NF - 1 ? field(FIELD, 'pilField', p[0] * 0.4 + p[2], p[0], 11, id) : on(P.town, m) > 0.5 ? floor(p[0], p[2], id, 0.35) : field(WOOD, 'pilWoodA', p[0], p[2], 14, id).lerp(new THREE.Color(GRASS[1]), 0.35); return field(WOOD, 'pilWoodA', p[0], p[2], 18, id);
    }
    if (r <= LR + 1) return on(P.rest, m) > 2 ? floor(p[0], p[2], id, 0.6) : field(GRIT, 'pilGrit', p[0], p[2], 6, id); const e = LR + 2 + BEDS * 2;
    if (r < e) return fl < 0.72 && on(P.cut, m) > 0.3 ? bare(p[0] + p[2], real(p) * 2, id) : floor(p[0], p[2], id, 0.5); if (r < e + 9 && n2('pilDome', i * DS, o, 17, 12) > 0.42) return bare(p[0], p[2], id);
    return r < e + 5 ? floor(p[0], p[2], id, 0.1) : field(WOOD, 'pilWoodA', p[0], p[2], 18, id);
  }
  const paint = (p, fl, id) => (fl < 0.5 ? tint(GREY, id, 3) : field(WOOD, 'pilWoodA', p[0], p[2], 22, id));
  const verge = (i, side, k, c) => { if (!own(i)) return c; const v = hash(ch('pilVerge'), i >> 1, k + side * 8); return v < 0.45 ? tint(GRIT, i >> 1, k + 20 + side, 0.06) : v < 0.92 ? tint(GRASS, i >> 1, k + 40 + side, 0.06) : straw(tint(DRY, i >> 1, k + 60 + side, 0.06)); };

  // ---- the rocks ----
  const groundY = (X, side, o) => { if (side === MTN && o > 158) { const p = moor.at(Math.round(X), o - 20); return p ? real(p) : null; } const p = at(X, side, Math.max(O0, o)); return p && real(p); };
  const spot = (X, side, o) => { if (side === MTN && o > 158) return moor.at(Math.round(X), o - 20); return at(X, side, o); };
  // A place at o from the road's edge, facing the road: n the way its front looks, t to the right as seen from the front.
  const stand = (X, side, o) => { const a = spot(X, side, o), b = spot(X, side, Math.max(O0, o - 3)); if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; return { X, side, o, x: a[0], z: a[2], Y: real(a), n, t: [n[1], -n[0]] }; };
  // The ground (real m) and the distance from the road's edge at a point of the plan near a stand s: walks there along the land's own lines, so bends don't matter.
  const under = (s, x, z) => { let X = s.X, o = s.o; for (let q = 0; q < 5; q++) { const e = stand(X, s.side, o), f = e && spot(X + 1, s.side, o); if (!f) return null; const dx = x - e.x, dz = z - e.z, ax = f[0] - e.x, az = f[2] - e.z, det = ax * -e.n[1] - -e.n[0] * az; if (Math.abs(det) < 1e-6) return null; const u = (dx * -e.n[1] - -e.n[0] * dz) / det, v = (ax * dz - az * dx) / det; X += clamp(u, -9, 9); o = Math.max(O0, o + clamp(v, -15, 15)); } const y = groundY(X, s.side, o); return y === null ? null : { y, o }; };
  function rock(X, side, o, a, b, H, kind, seed) {
    const s = stand(X, side, o); if (!s) return null; const h = (n) => hash(ch('pilRock'), seed, n), G = [s.Y]; for (const [u, w] of [[a, 0], [-a, 0], [0, b], [0, -b]]) { const e = under(s, s.x + s.t[0] * u + s.n[0] * w, s.z + s.t[1] * u + s.n[1] * w); if (e) G.push(e.y); } const Y0 = Math.min(...G), road = roadY(Math.round(X)), mon = kind[0] === 'm' && kind.length === 2 ? kind : null, tall = Array.isArray(H) ? road + H[1] - Y0 : H + (s.Y - Y0), cap = mon || kind === 'net', topY = Y0 + tall, e = cap ? 3.4 : 2.5;
    const slim = kind === 'finger', low = kind === 'dome', far = o > 190 && side === VAL, by = side === MTN && o - b < 26 && kind !== 'dome', taper = cap ? 0.05 : slim ? 0.2 : low ? 0.3 : 0.1 + 0.14 * h(1), ph = [2, 3, 4, 5, 6].map((n) => h(n) * TAU), calm = cap ? 0.45 : 1, pinch = slim ? 0.22 + 0.1 * h(8) : 0;
    const slots = Array.from({ length: slim || low ? 0 : 2 + Math.floor(2.6 * h(9)) }, (_, k) => [h(10 + k) * TAU, (0.16 + 0.2 * h(14 + k)) * calm, 0.08 + 0.09 * h(18 + k)]), turn = 0.16 * (h(7) - 0.5);
    const prof = (t) => { const f = 1 + 0.13 * (1 - ease(0, 0.16, t)) - taper * t + 0.04 * Math.sin(Math.PI * clamp(t * 1.1)) - pinch * Math.exp(-(((t - 0.66) / 0.11) ** 2)), c = low ? 0.45 : slim ? 0.9 : 0.84; return cap || t < c ? f : f * Math.sqrt(Math.max(0.03, 1 - ((t - c) / (1 - c)) ** 2 * (low ? 0.93 : 0.86))); };
    const ang = (g, t) => { const c = Math.abs(Math.cos(g)), q = Math.abs(Math.sin(g)); let v = (c ** e + q ** e) ** (-1 / e) * (1 + calm * (0.1 * Math.cos(2 * g + ph[0]) + 0.08 * Math.cos(3 * g + ph[1] + 0.7 * t) + 0.05 * Math.cos(5 * g + ph[4] - 0.5 * t) + 0.045 * Math.cos(8 * g + ph[2] + 0.9 * t) + 0.02 * Math.cos(13 * g + ph[3]))); for (const [x, d, w] of slots) { const y = Math.abs(((g - x + Math.PI * 3) % TAU) - Math.PI); v *= 1 - d * (0.4 + 0.75 * t) * Math.exp(-((y / w) ** 2)); } return v; };
    // level beds: a lip, then a step back under the next
    const L = [], step = far ? 17 : slim ? 7 : by ? 8 : 11; for (let y = Y0 + 2 + 4 * h(30), k = 0; y < topY - (cap ? 3 : 2.5); y += step * (0.55 + 0.9 * h(31 + k)), k++) L.push([y, 0.012 + 0.03 * h(60 + k), (h(90 + k) - 0.5) * 0.05]);
    const size = Math.min(a, b), rings = [[Y0 - 5, 0, 0, 0]]; for (const [y, d, v] of L) { const t = (y - Y0) / tall, lip = d * (slim ? 1.5 : 1) * (0.5 + 11 / (size + 8)); rings.push([y, lip * 1.5, 0, rings.length], [y + Math.min(1.1, 0.35 + lip * size * 0.4), (v - lip) * 1.3, 1, rings.length]); void t; } rings.push(...(cap ? [[topY - 0.5, 0.01, 0, 0], [topY, -0.02, 1, 0]] : [0.9, 0.955, 0.985, 1].filter((t) => Y0 + t * tall > rings.at(-1)[0] + 0.5).map((t) => [Y0 + t * tall, 0, 1, 0])));
    const R = { X, side, o, x: s.x, z: s.z, n: s.n, t: s.t, a, b, Y0, H: tall, top: topY, Y: topY, kind, mon, cap, seed, h, far, slim, by, rings, R: Math.max(a, b) * 1.16 };
    const gate = (g, b) => (b ? clamp(0.3 + 1.6 * n2('pilGate', g * 2.1 + seed * 11, Math.floor((b + 1) / 2) * 7, 1, 1)) : 1); R.gate = gate;
    R.up = cap ? (g, Y) => Y : (g, Y) => { const t = clamp((Y - Y0) / tall), q = (low ? 0.12 : 0.055) * (1 + Math.cos(g + ph[1])) + 0.045 * (1 + Math.cos(3 * g + ph[4])) * (slim ? 0.4 : 1); return Y - tall * q * t ** 3 + (Y > Y0 && t < 0.97 ? 1.1 * n2('pilWave', g * 1.3 + seed * 5, Y, 1, 20) : 0); };
    const mult = (g, Y) => { let k = 1; while (k < rings.length - 1 && rings[k][0] < Y) k++; const p = rings[k - 1], q = rings[k], t = clamp((Y - p[0]) / Math.max(1e-6, q[0] - p[0])), T = clamp((Y - Y0) / tall); return ang(g, T) * (prof(T) + mix(p[1] * gate(g, p[3]), q[1] * gate(g, q[3]), t)); };
    R.at = (g, Y, out = 0) => { const k = mult(g, Y), u = Math.cos(g) * a * k, w = Math.sin(g) * b * k, l = Math.hypot(u, w) || 1, c = Math.cos(turn), q = Math.sin(turn), U = u * (1 + out / l), W = w * (1 + out / l); return [U * c - W * q, U * q + W * c]; };
    R.skin = (u, w) => { const c = Math.cos(-turn), q = Math.sin(-turn), U = u * c - w * q, W = u * q + w * c, g = Math.atan2(W / b, U / a), d = Math.hypot(U / a, W / b); for (let Y = topY; Y > Y0 - 4; Y -= 0.5) if (mult(g, Y) >= d) return Y; return null; };
    R.world = ([u, w], Y) => { const x = R.x + R.t[0] * u + R.n[0] * w, z = R.z + R.t[1] * u + R.n[1] * w; return [x, drop(Y, z), z]; };
    // its upright strips: broad ones of plain rock, thin ones that carry the streaks
    const A = [], C = Math.PI * 2 * Math.sqrt((a * a + b * b) / 2), wide = far ? 13 : slim ? 3.6 : by ? 3.9 : low ? 4.5 : 6.2, thin = far ? 3 : slim ? 1 : by ? 1.2 : 1.7; for (let u = 0, k = 0; u < C - 1; k++) { A.push([(u / C) * TAU, k & 1]); u += k & 1 ? thin * (0.6 + 0.9 * hash(ch('pilStrip'), seed, k)) : wide * (0.6 + 0.8 * hash(ch('pilStrip'), seed, k)); } R.A = A;
    R.tans = Array.from({ length: low ? 0 : 1 + Math.floor(2 * h(40)) }, (_, k) => { const y = Y0 + tall * (0.28 + 0.5 * h(41 + k)); return [h(44 + k) * TAU, 0.2 + 0.3 * h(47 + k), y - tall * (0.1 + 0.16 * h(50 + k)), y]; }); return R;
  }
  function* rockMesh(R, T) {
    const { A, rings, seed } = R, N = A.length, h = (a, b) => hash(ch('pilSkinH'), seed * 512 + a, b), P = rings.map(([Y]) => A.map(([g]) => R.world(R.at(g, Y), R.up(g, Y)))), axis = [R.x, 0, R.z], size = (R.a + R.b) / 2;
    const near = (g, x, w) => Math.abs(((g - x + Math.PI * 3) % TAU) - Math.PI) < w, streak = A.map((_, j) => { const v = h(j, 1), y = R.top - R.H * (v < 0.55 ? 0.04 * h(j, 2) : 0.15 + 0.5 * h(j, 3)); return h(j, 4) < 0.78 ? [pick([BLACK, BLACK, WHITE, OCHRE], h(j, 5)), y, y - (18 + 44 * h(j, 6)) * clamp(R.H / 80, 0.35, 1)] : null; });
    for (let k = 0; k < rings.length - 1; k++) { const ya = rings[k][0], yb = rings[k + 1][0], y = (ya + yb) / 2, ledge = rings[k + 1][2] === 1 && yb - ya < 1.4;
      for (let j = 0; j < N; j++) { const j1 = (j + 1) % N, g = (A[j][0] + (j1 ? A[j1][0] : TAU)) / 2, id = (seed * 1024 + k * 64 + j) | 0, thin = A[j][1], s = streak[j], ref = [axis[0], P[k][j][1], axis[2]], n = n2('pilRockN', g * size + seed * 40, y, 15, 34); let c;
        if (y - R.Y0 < 9 + 8 * n2('pilIvy', g * size, seed, 9, 1) && n2('pilIvy2', g * size + seed * 9, 0, 11, 1) > 0.15) c = tint(WOOD, id, 1, 0.1); else if (ledge && R.gate(g, rings[k + 1][3]) > 0.4) c = n2('pilLedgeG', g * size, k * 7 + seed, 12, 1) > (y > R.top - R.H * 0.3 ? -0.1 : 0.35) ? tint(h(k, 900) < 0.75 ? MOSS : GRASS, seed * 64 + k, 2, 0.06) : tint(PALE, id, 3, 0.06).multiplyScalar(0.94);
        else if (thin && s && y < s[1] && y > s[2]) c = tint(s[0], j + seed * 64, 4, 0.05); else if (!thin && R.tans.some(([x, w, lo, hi]) => y > lo && y < hi && near(g, x, w))) c = tint(TAN, seed * 64 + j, 5, 0.06); else c = tint(n > 0.3 ? PALE : GREY, seed * 64 + (j >> 1) * 8 + (k >> 2), 6, 0.05).lerp(new THREE.Color(pick(GREY, clamp(0.5 + 0.6 * n2('pilRockM', g * size + seed * 17, y, 24, 50), 0, 0.99))), n > 0.3 ? 0.25 : 0.6);
        const a = P[k][j], b = P[k][j1], d = P[k + 1][j], e = P[k + 1][j1]; if ((j + k) & 1) { T.tri(a, b, e, c, ref, -1); T.tri(a, e, d, c, ref, -1); } else { T.tri(a, b, d, c, ref, -1); T.tri(b, e, d, c, ref, -1); } }
      if (k % 12 === 11) yield; }
    // the head
    const K = rings.length - 1, mid = (f, up) => A.map(([g], j) => { const q = R.at(g, R.top); return R.world([q[0] * f, q[1] * f], mix(R.up(A[j][0], R.top), R.top - (R.cap ? 0 : R.H * 0.085), 1 - f) + up); }), M = mid(0.5, R.cap ? 0.05 : R.slim ? 0.4 : 0.9), c0 = R.world([0, 0], R.top - (R.cap ? 0 : R.H * 0.085) + (R.cap ? 0.06 : R.slim ? 0.4 : 0.9)), lid = (id, n) => (R.cap ? tint(n & 1 ? GRIT : PALE, id, 7, 0.05) : n2('pilLid', id, seed, 5, 1) > -0.35 ? tint(hash(ch('pilLidG'), seed, n >> 2) < 0.35 ? GRASS : MOSS, id, 8, 0.08) : tint(GREY, id, 9, 0.06));
    for (let j = 0; j < N; j++) { const j1 = (j + 1) % N, id = seed * 1024 + j; T.tri(P[K][j], P[K][j1], M[j1], lid(id, j)); T.tri(P[K][j], M[j1], M[j], lid(id, j)); T.tri(M[j], M[j1], c0, lid(id + 5e5, j)); }
    // beside the road you see what it is made of: cobbles standing out of grey sand, in loose bands, and round blocks at the foot
    if (R.by) {
      const face = (g, Y) => { g = ((g % TAU) + TAU) % TAU; let j = N - 1; while (j && A[j][0] > g) j--; const j1 = (j + 1) % N, f = (g - A[j][0]) / ((j1 ? A[j1][0] : TAU) - A[j][0]); let k = 0; while (k < rings.length - 2 && rings[k + 1][0] < Y) k++; const v = clamp((Y - rings[k][0]) / (rings[k + 1][0] - rings[k][0])), flip = (j + k) & 1, a = P[k][j], b = P[k][j1], d = P[k + 1][j], e = P[k + 1][j1]; return [0, 1, 2].map((q) => (flip ? (f > v ? a[q] + (b[q] - a[q]) * f + (e[q] - b[q]) * v : a[q] + (d[q] - a[q]) * v + (e[q] - d[q]) * f) : f + v < 1 ? a[q] + (b[q] - a[q]) * f + (d[q] - a[q]) * v : e[q] + (d[q] - e[q]) * (1 - f) + (b[q] - e[q]) * (1 - v))); };
      const push = (p, d) => { const x = p[0] - R.x, z = p[2] - R.z, l = Math.hypot(x, z) || 1; return [p[0] + (x / l) * d, p[1], p[2] + (z / l) * d]; }, lows = Array.from({ length: 13 }, (_, q) => { const p = R.world(R.at(Math.PI / 2 + 2.9 * (q / 12 - 0.5), R.Y0 + 2), 0); return under(R, p[0], p[2])?.y ?? R.Y0; }), lowY = (g) => lows[Math.round(clamp((g - Math.PI / 2) / 2.9 + 0.5) * 12)];
      for (let q = 0; q < 460; q++) { const v = (i) => hash(ch('pilCob'), seed * 512 + q, i), g = Math.PI / 2 + 2.9 * (v(0) - 0.5), Y = lowY(g) + 0.4 + 17 * v(1) ** 1.5; if (Y > R.top - 2 || n2('pilCobN', g * size, Y * 3 + seed * 30, 9, 5) < 0.02) continue; const r = 0.1 + 0.2 * v(2) ** 2, w = r * (1.1 + 0.6 * v(3)), E = Array.from({ length: 6 }, (_, e) => { const t = (e / 6) * TAU + v(4); return push(face(g + (Math.cos(t) * w) / size, Y + Math.sin(t) * r), 0.015); }), m = push(face(g, Y), 0.03 + r * 0.3), c = tint(v(5) < 0.35 ? PALE : v(5) < 0.6 ? RUBBLE : GREY, seed * 512 + q, 11, 0.09).multiplyScalar(v(5) < 0.6 ? 1.04 : 0.8); for (let e = 0; e < 6; e++) T.tri(m, E[e], E[(e + 1) % 6], c, axis.map((x, n) => (n === 1 ? m[1] : x)), -1); }
      yield;
      for (let q = 0; q < 7; q++) { const v = (i) => hash(ch('pilFoot'), seed * 16 + q, i), g = Math.PI / 2 + 2.5 * ((q + v(0)) / 7 - 0.5), r = 0.5 + 1.2 * v(1) ** 2, [u, w] = R.at(g, R.Y0 + 3, r * (0.3 + 0.9 * v(2))), c = R.world([u, w], 0), f = under(R, c[0], c[2]); if (!f || f.o < 3.2 + r) continue; const y = f.y, mid = [c[0], drop(y + r * 0.3, c[2]), c[2]], ring = (f, up, z) => Array.from({ length: 7 }, (_, e) => { const t = (e / 7) * TAU + v(3) + z, k = r * f * (0.82 + 0.36 * v(4 + e)); return [c[0] + Math.cos(t) * k * 1.15, drop(y + r * up, c[2]), c[2] + Math.sin(t) * k]; }), B0 = ring(1, -0.5, 0), B1 = ring(1.04, 0.35, 0.2), B2 = ring(0.6, 0.85, 0.5), hat = [c[0], drop(y + r * 0.98, c[2]), c[2]], put = (x, y, z, n) => T.tri(x, y, z, tint(n % 5 === 0 ? PALE : GREY, seed * 64 + q * 8 + (n % 7), 12, 0.07), mid, -1); for (let e = 0; e < 7; e++) { const f = (e + 1) % 7; put(B0[e], B0[f], B1[e], e); put(B0[f], B1[f], B1[e], e); put(B1[e], B1[f], B2[e], e + 1); put(B1[f], B2[f], B2[e], e + 2); put(B2[e], B2[f], hat, e + 3); } }
    }
    // caves: a row of flat dark pockets along one bed
    if (!R.slim && !R.cap && R.kind !== 'dome' && R.h(70) < 0.55) { const Y = R.Y0 + R.H * (0.18 + 0.4 * R.h(71)), g0 = R.h(72) * TAU, n = 5 + Math.floor(9 * R.h(73)), dark = new THREE.Color(0x3c3a42); for (let q = 0; q < n; q++) { const g = g0 + (q * (3.2 + 2.4 * R.h(74 + q))) / size, w = (0.6 + 1.5 * R.h(90 + q)) / size, v = 0.45 + 0.7 * R.h(110 + q), y = Y + 1.2 * (R.h(130 + q) - 0.5) + (q % 3 === 1 ? 2.6 : 0), E = Array.from({ length: 7 }, (_, e) => { const r = (e / 7) * TAU; return R.world(R.at(g + Math.cos(r) * w, y + Math.sin(r) * v, 0.35), R.up(g, y) + Math.sin(r) * v); }), m = R.world(R.at(g, y, 0.35), R.up(g, y)); for (let e = 0; e < 7; e++) T.tri(m, E[e], E[(e + 1) % 7], dark, [R.x, m[1], R.z], -1); } }
  }

  // ---- what stands on the land ----
  function things(P) {
    if (P.T) return P.T; const T = (P.T = { rocks: [], houses: [] }), legX = (leg, t) => P.X(P.at(leg, t)), h = (n) => hash(ch('pilThing'), P.st, n);
    let k = 0; for (const [leg, t, v, o, a, b, H, kind] of ROCKS) { const z = 0.93 + 0.14 * h(k), R = rock(legX(leg, t), v > 0 ? VAL : MTN, o, kind[0] === 'm' ? a : a * z, kind[0] === 'm' ? b : b * z, H, kind, P.st * 64 + k); k++; if (R) T.rocks.push(R); }
    // the wall of pillars round the bowl's far side: giants shoulder to shoulder, fingers in the gaps, now and then open sky
    { const m0 = P.at('turn0', 0.7), m1 = P.at('ess4', 0.9); for (let m = m0, q = 0; m < m1; q++) { const X = P.X(m), [, f, e] = floorO(X), v = h(200 + q), slim = v > 0.78, a = slim ? 7 + 5 * h(240 + q) : 15 + 21 * h(280 + q), o = mix(f, e, 0.45 + 0.5 * h(320 + q)), road = roadY(Math.round(X)); if (!(q % 6 === 5)) { const R = rock(X, VAL, o, a, slim ? a : a * (0.8 + 0.3 * h(360 + q)), ['+', slim ? 12 + 36 * h(400 + q) : 16 + (22 + 60 * h(400 + q)) * (0.5 + a / 50)], slim ? 'finger' : 'giant', P.st * 64 + 1000 + q); if (R && !T.rocks.some((r) => Math.hypot(r.x - R.x, r.z - R.z) < (r.R + R.R) * (r.mon ? 1.1 : 0.55))) T.rocks.push(R); } void road; m += slim ? a * 1.6 + 8 : a * 1.5 + 10 * h(440 + q); } }
    for (const [q, e] of [...T.rocks].entries()) { if (e.kind !== 'giant') continue; for (let j = 0; j < (h(2000 + q) < 0.45 ? 2 : 1); j++) { const g = h(2100 + q * 3 + j) * TAU, d = (e.a + e.b) * 0.5 * (0.86 + 0.34 * h(2400 + q * 3 + j)), f = 0.34 + 0.26 * h(2700 + q * 3 + j), R = rock(e.X + (Math.cos(g) * d) / DS, e.side, Math.max(30, e.o + Math.sin(g) * d), e.a * f, e.b * f * (0.85 + 0.3 * h(3000 + q)), e.H * (0.38 + 0.42 * h(3300 + q * 3 + j)), 'giant', e.seed + 20000 + j * 5000); if (R && !T.rocks.some((r) => r.cap && Math.hypot(r.x - R.x, r.z - R.z) < r.R + R.R)) T.rocks.push(R); } }
    T.rocks = T.rocks.filter((R) => farFrom(R.X, R.x, R.z, (R.kind === 'm1' ? 21 : R.R) + HALF + 2));
    // the village on the bowl's floor and the slope under the road, each house on its own level pad
    { const m0 = P.at('turn0', 0.75), m1 = P.at('giant', 0.1); let q = 0; for (let m = m0; m < m1; m += 15) for (let r = 0; r < 7; r++) { q++; if (h(500 + q) > 0.62) continue; const X = P.X(m + 7 * (h(700 + q) - 0.5)), [a, b] = floorO(X), o = r === 0 ? 20 + 5 * h(900 + q) : a - 8 + 20 * (r - 0.5) + 6 * (h(900 + q) - 0.5); if (o > b + 24) continue; const s = stand(X, VAL, o); if (!s) continue; const W = 9.5 + 3 * h(1100 + q), D = 8 + 1.6 * h(1300 + q); if (T.houses.some((e) => Math.hypot(e.x - s.x, e.z - s.z) < 17) || T.rocks.some((e) => Math.hypot(e.x - s.x, e.z - s.z) < e.R + 11)) continue;
      const jog = 0.5 * (h(1500 + q) - 0.5), c = Math.cos(jog), d = Math.sin(jog), n = [-(s.n[0] * c - s.n[1] * d), -(s.n[0] * d + s.n[1] * c)], e = { ...s, n, t: [n[1], -n[0]], W, D, k: q, q: h(1700 + q) }, G = []; for (const u of [-W / 2 - 1, W / 2 + 1]) for (const w of [-D / 2 - 1, D / 2 + 3]) { const x = e.x + e.t[0] * u + n[0] * w, z = e.z + e.t[1] * u + n[1] * w, y = landY(X, x, z); if (y === null) { G.length = 0; break; } G.push(y); } if (G.length < 4) continue; e.Y = Math.max(...G) - 0.25 * (Math.max(...G) - Math.min(...G)) + 0.1; e.foot = e.Y - Math.min(...G) + 0.6; if (e.foot < 7) T.houses.push(e); } }
    T.shrine = stand(legX('crest', 0.3), VAL, 3.1); T.board = stand(legX('round', 0.1), VAL, 3.2); return T;
  }
  // The land (real m) under a point of the plan on the bowl's side, near X (past the road's own few metres it runs straight across the coast).
  function landY(X, x, z) { let i = Math.round(X); const f = (j) => landPt(j, VAL, base(j, VAL) + 40, 0); for (let q = 0; q < 60; q++) { if (!own(i) || !own(i + 1)) return null; const p = f(i), e = f(i + 1); if (z < p[2]) i--; else if (z >= e[2]) i++; else { const t = (z - p[2]) / (e[2] - p[2]), p0 = at(i + t, VAL, 40 + (x - mix(p[0], e[0], t)) * VAL); return p0 && real(p0); } } return null; }
  const farFrom = (X, x, z, r) => { const i = Math.round(X); for (let q = -90; q <= 90; q++) { const s = S(i + q); if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return false; } return true; };
  const clear = (P, x, z, r) => { const T = things(P); for (const e of T.rocks) if (Math.abs(e.z - z) < e.R + r && Math.hypot(e.x - x, e.z - z) < e.R * 0.93 + r) return false; for (const e of T.houses) if (Math.abs(e.z - z) < 9 + r && Math.hypot(e.x - x, e.z - z) < 7.5 + r) return false; return true; };

  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i);
      for (const side of [MTN, VAL]) {
        const rows = side === VAL ? NV : NM, end = side === MTN ? rows - 2 : rows - 1;
        for (let j = i; j < i + CELL; j++) { const A = col(j, side), B = col(j + 1, side); for (let r = 0; r < end; r++) {
          const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], id = j * 128 + r + (side > 0 ? 9e6 : 0), o = (A[r][0] + A[r + 1][0]) / 2, put = (x, y, z, n) => { const m = [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3); T.tri(x, y, z, hue(P, j, side, r, o, m, flatOf(x, y, z), id + n)); };
          if ((j + r) & 1) { put(a, d, e, 0); put(a, e, b, 5e5); } else { put(a, d, b, 0); put(d, e, b, 5e5); } } }
        if (side === MTN) { const L = Array.from({ length: CELL + 1 }, (_, n) => col(i + n, side)[rows - 2][1]), R = [col(i, side)[rows - 1][1], col(i + CELL, side)[rows - 1][1]], put = (x, y, z, n) => T.tri(x, y, z, hue(P, i + 2, side, rows - 2, 150, [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3), flatOf(x, y, z), i * 128 + 120 + n)); for (let n = 0; n < CELL; n++) put(L[n], L[n + 1], n < CELL / 2 ? R[0] : R[1], n); put(L[CELL / 2], R[1], R[0], 5); }
      }
      for (const j of [i, i + CELL]) if (!own(j === i ? j - 1 : j)) for (const side of [MTN, VAL]) { const Q = plain(j * 2 + (side > 0 ? 1 : 0)); for (let k = 3; k + 1 < Q.length; k++) { const a = Q[k][1], b = Q[k + 1][1], o = (Q[k][0] + Q[k + 1][0]) / 2, a0 = [a[0], a[1] - 3.5, a[2]], b0 = [b[0], b[1] - 3.5, b[2]], jj = j === i ? j : j - 1, c = hue(P, jj, side, side === MTN ? NM - 3 : NV - 4, o, [0, 1, 2].map((q) => (a[q] + b[q]) / 2), 0.8, jj * 128 + k); T.tri(a, b, a0, c); T.tri(b, b0, a0, c); } }
      for (const R of things(P).rocks) if (R.X >= i && R.X < i + CELL) { yield* rockMesh(R, T); yield; }
      if ((i / CELL) % 2 === 1) yield;
    }
  }
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null || hold(i) < 0.3) return null; const W = 26 + 8 * n1('pilJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }

  // ---- what grows ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 0.8)), b = at(X, side, o + 0.8); return a && b ? Math.abs(real(b) - real(a)) / 1.6 : 9; };
  const start = (P, i, side) => { const C = col(i, side); return side === VAL ? C[LR + 3][0] + 2.6 : Math.max(5.4 + on(P.rest, P.m(i)), C[LR + 2 + BEDS * 2][0] + 1.8); };
  const ROWS = 5, GAP = 5.6, crown = (Y, P, m) => (on(P.town, m) > 0.5 ? 0.45 : 1);
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.35) continue; const P = plan(i), g = roadY(i), m = P.m(i);
      for (const side of [MTN, VAL]) { const o0 = start(P, i, side);
        for (let r = 0; r < ROWS; r++) { if ((((i + r * 2) % 3) + 3) % 3) continue; const h = (n) => hash(ch('pilTree'), i * 2 + (side > 0 ? 1 : 0), r * 16 + n), o = o0 + GAP * (r + 0.75 * (h(0) - 0.5) + (r ? 0 : 0.35)), X = i + 1.6 * (h(1) - 0.5), p = at(X, side, o); if (!p || !own(Math.floor(X)) || h(2) > crown(0, P, m)) continue;
          if (slopeAt(X, side, o) > 1.2 || !clear(P, p[0], p[2], 2.2) || !farFrom(i, p[0], p[2], r ? 8 : 8.6)) continue; if (side === MTN && n2('pilDome', i * DS, o, 17, 12) > 0.4) continue; const Y = real(p), z = 0.66 + 0.34 * h(4), H = 14.5 * z, cyp = on(P.town, m) > 0.5 && h(5) < 0.2;
          if (side === VAL && Y + H > g + 0.8 - 2.2 * clamp(on(P.lay, m)) + (h(6) < 0.07 ? 5 : 0)) { if (Y + 3 > g + 0.6) continue; yield { kind: 'dome', q: h(8), p: [p[0], p[1] - 0.2, p[2]], yaw: h(9) * TAU, z: 1.5 + h(7), zy: 1.5 + h(10), hex: pick(OAK, h(11)), mh: h(14) }; continue; }
          yield cyp ? { kind: 'cypress', q: h(8), p, yaw: h(9) * TAU, z: 0.8, zy: 0.8, mh: -1 } : { kind: h(12) < 0.5 ? 'wall' : h(12) < 0.8 ? 'plain' : 'layered', q: h(8), p, yaw: h(9) * TAU, z, zy: z * (0.95 + 0.25 * h(13)), hex: pick(OAK, h(11)), mh: h(14) }; } }
      for (let q = 0; q < 2; q++) { const h = (n) => hash(ch('pilBush'), i, q * 12 + n), side = q & 1 ? VAL : MTN, o0 = start(P, i, side) - 1.2 + 2.6 * h(0), p = at(i + h(1), side, o0), z = 0.6 + 0.9 * h(2); if (h(3) > 0.35 || !p || o0 < 3 + z || slopeAt(i, side, o0) > 1.3 || !clear(P, p[0], p[2], z * 0.6)) continue; yield { kind: 'dome', q: h(4), p: [p[0], p[1] - 0.15 * z, p[2]], yaw: h(5) * TAU, z, zy: z * (0.9 + 0.5 * h(6)), hex: h(7) < 0.5 ? 0x587f42 : pick(OAK, h(9)), mh: h(8) }; } }
  }
  // The oak wood seen from afar: close round crowns of a few facets, over the bowl, its far side and the hill.
  function woods(i0, i1) {
    const pos = [], rgb = [], C3 = new THREE.Color(), HUE = [0x5d8b40, 0x6b9a47, 0x50803b, 0x7ba64c, 0x457337];
    const put = (a, b, c, k) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); rgb.push(C3.r * k, C3.g * k, C3.b * k); } };
    const crownAt = (p, r, H, h, low = false) => { C3.set(h(1) < 0.05 ? PINEY : pick(HUE, h(3))); const [x, , z] = p, Y = real(p), t = h(20) * TAU, N = 5, ring = (f, v, e) => Array.from({ length: N }, (_, q) => { const a = t + e + (q / N) * TAU, k = r * f * (0.84 + 0.32 * h(21 + q + Math.round(v * 9))); return [x + Math.cos(a) * k, drop(Y + H * v, z), z + Math.sin(a) * k]; }), A = ring(0.55, 0.06, 0), B = ring(1, low ? 0.12 : 0.45, 0.3), D = ring(low ? 0.72 : 0.62, low ? 0.74 : 0.86, 0.6), tip = [x, drop(Y + H, z), z]; for (let q = 0; q < N; q++) { const g = (q + 1) % N, k = 1.05 - 0.1 * (q % 3); if (!low) { put(A[q], B[q], A[g], 0.6); put(A[g], B[q], B[g], 0.66); } put(B[q], D[q], B[g], k * 0.9); put(B[g], D[q], D[g], k); put(D[q], tip, D[g], k * 1.14); } };
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 1) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i), g = roadY(i), C = col(i, VAL), oV = start(P, i, VAL) + GAP * (ROWS - 0.6), oM = start(P, i, MTN) + GAP * (ROWS - 0.6), town = on(P.town, m), plough = on(P.plough, m), a = C[3 + LR + NB][0], b = C[3 + LR + NB + NF][0];
      const crest = C[3 + LR + NB + NF + FB][0] + 12; for (let r = 0, o1 = oV; r < 64 && o1 < crest; r++) { const far = o1 > b, wide = far ? 8.6 : 6.6, every = far ? 4 : 3; o1 += wide; if ((((i + r * 2) % every) + every) % every) continue; const h = (n) => hash(ch('pilFarV'), i, r * 48 + n), o = o1 - wide * (0.5 + 0.8 * (h(0) - 0.5)), X = i + 1.8 * (h(5) - 0.5), p = at(X, VAL, o); if (!p || real(p) < 3.5 || h(6) > (town > 0.5 && !far ? 0.4 : 0.95) || (plough > 0.4 && o > a + (b - a) * 0.2 && o < a + (b - a) * 0.84) || !farFrom(i, p[0], p[2], 10)) continue; const Y = real(p), H = (7 + 4.5 * h(4)) * (far ? 1.2 : 1); if (o < a && Y + H > g + 0.8 - 2.5 * clamp(on(P.lay, m))) continue; if (!clear(P, p[0], p[2], 1.5)) continue; p[1] = drop(Y - 0.5, p[2]); crownAt(p, (3.3 + 1.6 * h(2)) * (far ? 1.35 : 1.05), H, h, far); }
      if (i % 3 === 0) for (let r = 0; r < 24; r++) { const h = (n) => hash(ch('pilFarM'), i, r * 48 + n), o = oM + 6.6 * (r + 0.8 * (h(0) - 0.5)); if (o > 158) break; const X = i + 1.9 * (h(5) - 0.5), p = at(X, MTN, o); if (!p || h(6) > 0.94 || !clear(P, p[0], p[2], 1.5) || n2('pilDome', i * DS, o, 17, 12) > 0.45 || !farFrom(i, p[0], p[2], 10)) continue; p[1] = drop(real(p) - 0.5, p[2]); crownAt(p, 3.8 + 1.6 * h(2), 7.5 + 4.5 * h(4), h); }
      if (i % 4 === 0) for (let r = 0; r < 32; r++) { const h = (n) => hash(ch('pilFarT'), i, r * 48 + n), d = 143 + 12 * (r + 0.8 * (h(0) - 0.5)), p = moor.at(Math.floor(i / 4) * 4, d); if (!p || h(6) > 0.9) continue; const q = moor.at(Math.floor(i / 4) * 4 + 4, d), t = h(5), v = p.map((e, n) => mix(e, q[n], t)); if (!clear(P, v[0], v[2], 1)) continue; v[1] = drop(real(v) - 1, v[2]); crownAt(v, 5.6 + 2 * h(2), 9 + 4 * h(4), h, true); } }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, m = P.m(i), h = (n) => hash(ch('pilDress'), i, n);
      for (let k = 0; k < 4; k++) { const side = k & 1 ? VAL : MTN, o = (side === MTN ? 1.8 : 2.6 + on(P.lay, m)) + 2 * h(k) ** 2, p = at(i + h(k + 4), side, o); if (!p || slopeAt(i, side, o) > 0.8) continue; if (h(k + 8) < 0.5) kit.bents(T, p, 0.22 + 0.3 * h(k + 12), h(k + 13) < 0.5 ? kit.tint(GRASS, id + k, 5, 0.1) : straw(kit.tint(DRY, id + k, 5, 0.1)), id + k, false); }
      for (let k = 0; k < 3; k++) { const side = k & 1 ? VAL : MTN, o = start(P, i, side) + 16 * h(k + 20), p = at(i + h(k + 24), side, o), big = h(k + 28) > 0.965, l = big ? 2 + 2 * h(k + 29) : 0.3 + 1.2 * h(k + 28) ** 4; if (h(k + 32) < 0.35 && p && slopeAt(i, side, o) < 1.2 && clear(P, p[0], p[2], l) && farFrom(i, p[0], p[2], 7 + l * 1.5)) kit.block(T, p, l * 1.3, l, l * 0.8, h(k + 36) * 6.28, kit.tint(h(k + 40) < 0.3 ? MOSS : GREY, id + k + 4, 7, 0.1), id + k + 4, { sides: big ? 7 : 5, sink: 0.35 }); } // (round boulders under the trees)
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => { const T = things(P); return { m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), rocks: T.rocks.length, mon: T.rocks.filter((r) => r.cap).map((r) => [r.kind, Math.round(r.X * DS), r.side, r.o, Math.round(r.top - roadY(Math.round(r.X))), Math.round(r.H)]), houses: T.houses.length }; });
  const lay = (i) => { const P = planAt(i); return P ? on(P.lay, P.m(i)) : 0; };
  // On a third of its visits the bowl is full of mist on a still morning: the height (real m) of the lower sheet, or null. It rises with the road, always well under it.
  const mist = (X) => { const P = planAt(X); if (!P || hash(ch('pilMist'), P.st, 1) > 0.34) return null; const m = P.m(X); let s = 0; for (let q = -4; q <= 4; q++) s += roadY(Math.round(X) + q * 20); return s / 9 - Math.max(19, 0.5 * on(P.deep, m)); };
  return { mist, footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, woods, dress, jade, verge, paint, things, clear, marks, real, roadY, drop, lay, held: (i) => { const P = planAt(i); return P ? on(P.held, P.m(i)) : 0; } };
}
