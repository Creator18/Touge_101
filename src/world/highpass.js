import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// The Riviera's high pass (design/zones/high-pass.md). Out of the last larches the road climbs one long bare slope of shale in a few great sweeps, guard
// stones along its edge, crosses a pass of turf and stone, and comes down the same way. Far below, a valley with a stream; across it a jagged ridge with
// old snow, and another road in zigzags.
//
//   const high = createHighpass({ …, coves: path.coves });
//   own(i), ground(i, side, o), edge(i), top(i), back(i, d), at(X, side, o), plan(i)   as firpass.js
//   things(P)       what stands on it: { camp, refuge, chapel, stone, board, posts, drains, cars }
//   steps(i, side)  the dry wall under the road's edge: [[row of its foot, row of its top, m high]]
//   guard(i)        what edges the drop from i to i + 1: 0 nothing, 1 guard stones, 2 a low wall
//   yield* build(i0, i1, T), trees(i0, i1), dress(i0, i1, T, kit), water(i0, i1), jade(i0, i1, out), marks(i0, i1)
//
// Every column has the same rows (as firpass.js); beyond the valley floor a column stands every CELL samples only. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, LR = 4, NB = 12, FB = 10, K = 4; // (the rows across level ground; down to the valley; up its far side; the broken face beside the road)
export const HIGH_END = 37;
const SHALE = [0x9f9b98, 0x918e8f, 0xaba69f, 0x87858a], DARK = [0x7a797d, 0x707077, 0x838184], TURF = [0x99a76b, 0x8b9d62, 0xa6b076, 0x82955d], STRAW = [0xbcb081, 0xafa477, 0xc6bb8c], LUSH = [0x80a05a, 0x8aa863, 0x759554], GRIT = [0xb8b0a2, 0xaaa294, 0xc4bcae], ROCK = [0xb9b2a6, 0xaaa398, 0xc6bfb2, 0x9c968d], SEAM = [0x716d6b, 0x67646a], SNOW = [0xf1f5fa, 0xe6edf6, 0xf7f9fb], GRAVEL = [0xc3bfb6, 0xb5b1a9, 0xcfcbc3];
export const LARCH = [0xa3bd62, 0xafc76c, 0x97b35a, 0xb9cf78];

// The road, laid out in one go: [what, m long or [degrees (+: to the drop), radius], the road's height at its end]
export function highLegs(flip, r) {
  const s = (m) => m * (0.97 + 0.06 * r());
  return layLegs([['mouth', 60, 38.5], ['turn0', [22, 120], 42], ['larch1', s(138), 53.5], ['sweep1', [-50, 92], 60.5], ['trav1', s(158), 74.5], ['bowl1', [60, 86], 82.5], ['trav2', s(116), 92.5], ['sweep2', [-46, 104], 100], ['near', s(84), 107], ['col0', [-24, 150], 110],
    ['camp', 104, 111.5], ['col', 88, 112], ['turn3', [46, 100], 107.5], ['trav3', s(164), 93], ['sweep3', [-56, 92], 85], ['trav4', s(140), 73], ['bowl2', [58, 84], 65.5], ['larch2', s(168), 51.5], ['last', [-10, 260], 48], ['out', s(150), 37]], flip, HIGH_END);
}
const BANK = [['mouth', 0.3, 0.6], ['turn0', 0.5, 2.4], ['larch1', 0.4, 1.4], ['larch1', 0.9, 3], ['sweep1', 0.2, 6.5], ['sweep1', 0.8, 7], ['trav1', 0.15, 3], ['trav1', 0.6, 2], ['bowl1', 0.1, 1.6], ['bowl1', 0.9, 1.8], ['trav2', 0.4, 3.4], ['sweep2', 0.15, 7.5], ['sweep2', 0.8, 6], ['near', 0.4, 2], ['near', 0.8, 0.1], ['turn3', 0.7, 0.1], ['trav3', 0.12, 2.6], ['trav3', 0.8, 3.2], ['sweep3', 0.15, 7.2], ['sweep3', 0.85, 6.6], ['trav4', 0.3, 2.6], ['bowl2', 0.1, 1.6], ['bowl2', 0.9, 1.6], ['larch2', 0.2, 2.6], ['larch2', 0.8, 1.4], ['last', 0.5, 2], ['out', 0.7, 0.6]]; // (the face cut for the road, m high)
const DOWN = [['mouth', 0.3, 0.35], ['trav1', 0.05, 0.4], ['trav1', 0.3, 1.6], ['bowl1', 0.12, 2.6], ['bowl1', 0.88, 2.6], ['trav2', 0.3, 1.2], ['trav2', 0.9, 0.4], ['near', 0.6, 0.35], ['trav3', 0.1, 0.4], ['trav3', 0.4, 1.8], ['trav3', 0.9, 0.5], ['trav4', 0.7, 0.5], ['bowl2', 0.12, 2.6], ['bowl2', 0.88, 2.6], ['larch2', 0.2, 0.5], ['out', 0.5, 0.35]]; // (dry walls holding the road up, m)
const LAWN_M = [['near', 0.5, 0], ['near', 1, 11], ['col0', 0.8, 24], ['camp', 0.9, 26], ['col', 0.25, 34], ['col', 0.9, 34], ['turn3', 0.4, 12], ['turn3', 0.75, 0]], LAWN_V = [['near', 0.75, 0], ['col0', 0.3, 11], ['camp', 0.02, 26], ['col', 0.05, 27], ['col', 0.95, 26], ['turn3', 0.35, 9], ['turn3', 0.65, 0]]; // (level ground at the pass)
const VALLEY = [['mouth', 0.5, 0], ['larch1', 0.15, 1], ['larch2', 0.75, 1], ['out', 0.4, 0]], RIDGE = [['turn0', 0.6, 0], ['larch1', 0.8, 84], ['sweep1', 0.5, 112], ['trav1', 0.6, 146], ['bowl1', 0.6, 138], ['trav2', 0.7, 160], ['col0', 0.5, 142], ['col', 0.6, 158], ['trav3', 0.5, 150], ['sweep3', 0.6, 128], ['bowl2', 0.4, 118], ['larch2', 0.5, 88], ['last', 0.9, 0]]; // (is there a valley; how high its far ridge stands over the sea, m)
const GUARD = [['turn0', 0.4, 1], ['sweep1', 0.1, 0], ['sweep1', 0.9, 1], ['trav1', 0.35, 2], ['trav1', 0.7, 1], ['bowl1', 0.1, 2], ['bowl1', 0.9, 1], ['sweep2', 0.15, 0], ['sweep2', 0.7, 1], ['near', 0.75, 0], ['turn3', 0.65, 1], ['trav3', 0.4, 2], ['trav3', 0.7, 1], ['sweep3', 0.2, 0], ['sweep3', 0.8, 1], ['bowl2', 0.1, 2], ['bowl2', 0.9, 1], ['last', 0.9, 0]]; // (from here on)

export function createHighpass({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'alpe') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    const T = (L) => L.map(([k, t, v]) => [P.at(k, t), v]); Object.assign(P, { bank: T(BANK), down: T(DOWN), lawnM: T(LAWN_M), lawnV: T(LAWN_V), valley: T(VALLEY), ridge: T(RIDGE), guard: T(GUARD) });
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const top = (i) => 116 + 20 * n1('hiTop', i, 90) + 9 * n1('hiTop2', i, 26);
  const back = (i, d) => (150 * ease(110, 420, d) + 120 * ease(400, 860, d)) * (1 + 0.4 * n1('hiBack', i, 130) + 0.12 * n1('hiBack2', i, 31));
  const apron = (P, m) => on(P.lawnV, m), wallV = (P, m) => clamp(on(P.down, m), 0.35, 3);
  // Straight ribs run down the shale from top to bottom: turf on their backs, bare stones between.
  const rib = (i, o) => 0.62 * n2('hiRib', i * DS, o, 15, 150) + 0.38 * n2('hiRib2', i * DS, o, 6.5, 70);

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; return side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const RISES = [24, 31, 40, 51, 64, 79, 96, 114, 134], OVER = [[7, 0.94], [22, 0.8], [44, 0.58], [70, 0.34], [96, 0.14]];
  const FLOOR = 1 + 1 + LR + 3 + NB, FAR = FLOOR + 3, NV = FAR + FB + OVER.length + 2, NM = 2 + LR + K * 2 + RISES.length + 1; // (rows: the first of the valley's floor; the first of its far side)
  function col0(i, side) {
    const h = hold(i), Q = plain(i * 2 + (side > 0 ? 1 : 0)), P = planAt(i), g = roadY(i), m = P ? P.m(i) : 0, C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (!P) { const e = Q.at(-1)[0], n = side === VAL ? NV : NM; for (let q = 1; q < n; q++) { const o = mix(O0, e, q / (n - 1)); C.push([o, along(Q, o)]); } return C; }
    const knoll = (o, w, k) => clamp(w / 12) * (0.35 * n2('hiLawn', i * DS, k + o, 11, 9) + 0.8 * ease(9, 26, o) * n2('hiKnoll', i * DS, k + o, 24, 17)); // (the pass is never quite level)
    if (side === VAL) {
      const s = on(P.valley, m), ap = apron(P, m), w = wallV(P, m), o0 = 2 + ap;
      put(1.6, g + 0.02); for (let q = 1; q <= LR; q++) { const o = mix(1.6, 1.9 + ap, q / (LR + 1)); put(o, g + 0.02 - 0.006 * o + knoll(o, ap, 0)); } put(1.9 + ap, g - 0.04 - 0.01 * ap); put(o0 + 0.1 + 0.12 * w, g - w - 0.01 * ap); put(o0 + 0.75 + 0.12 * w, g - w - 0.3 - 0.01 * ap);
      const a = C.at(-1)[0], y0 = g - w - 0.3 - 0.01 * ap, sea = (o) => Math.max(-5, y0 - (y0 + 1) * clamp((o - a) / (118 - a)) - Math.max(0, o - 118) * 0.06), fl = 8 + 0.1 * g + 2 * n1('hiFloor', i, 34), run = Math.max(14, (y0 - fl) / (0.68 + 0.05 * n1('hiSteep', i, 40)));
      for (let q = 1; q <= NB; q++) { const t = (q / NB) ** 1.15, o = a + run * 1.1 * t, u = Math.sin(Math.PI * t ** 0.8), Y = fl + (y0 - fl) * (1 - t) ** 1.12 + u * (3.2 * rib(i, o) + 1.8 * n2('hiLump', i * DS, o, 40, 34)) * clamp(run / 60); put(o, mix(sea(o), Math.min(y0 - 0.32 * (o - a), Y), s)); }
      const b = C.at(-1)[0]; put(b + 3.5, mix(sea(b + 3.5), fl - 0.5, s)); put(b + 9.5, mix(sea(b + 9.5), fl - 0.5, s)); put(b + 14, mix(sea(b + 14), fl + 0.3, s));
    } else {
      const sq = on(P.lawnM, m), c = on(P.bank, m) * (1 + 0.22 * n1('hiCut', i, 7)); put(1.6, g + 0.03); for (let q = 1; q <= LR; q++) { const o = mix(1.6, 2.2 + sq, q / (LR + 1)); put(o, g + 0.03 + 0.012 * o + knoll(o, sq, 60)); }
      let o = 2.2 + sq, y = g + 0.05 + 0.012 * o; for (let k = 0; k < K; k++) { const th = Math.max(0.03, (c / K) * (1 + 0.45 * n2('hiBed', i, k * 3, 9, 1))), j = 0.35 * n2('hiJut', i, k * 3, 2.3, 1) * clamp(c / 3); put(o + 0.05 + Math.max(0, j), y); y += th; o = C.at(-1)[0] + 0.12 + 0.42 * th; put(o, y); y += 0.1 + 0.12 * th; o += 0.25 + 0.4 * clamp(c / 4) * (1 + n2('hiStep', i, k * 3, 5, 1)); }
      const e = C.at(-1)[0], y0 = real(C.at(-1)[1]), Y140 = real(moor.at(i, 140)); for (const [q, x] of RISES.entries()) { const oo = Math.max(e + 1.6 * (q + 1), x + sq * 0.4 * Math.max(0, 1 - q / 6)), t = (oo - e) / (160 - e), f = ease(0, 12, oo - e) * ease(160, 134, oo); put(oo, mix(y0, Y140, t) + f * (4.2 * rib(i, oo + 300) + 3.4 * n2('hiHill', i * DS, oo, 46, 30) + 3 * Math.max(0, n2('hiCrag', i * DS, oo, 30, 15) - 0.15))); }
      C.push([160, moor.at(i, 140)]);
    }
    return C;
  }
  // From the valley's floor on: a column every CELL samples, straight lines between.
  const farCol = memo(3000, (i) => {
    const C = [col0(i, VAL).at(-1)], P = planAt(i), m = P.m(i), s = on(P.valley, m), b = C[0][0], y0 = real(C[0][1]), put = (o, Y) => { const p = flat(i, VAL, o); p[1] = drop(Y, p[2]); C.push([o, p]); }, sea = (o) => Math.max(-5, 8 - o * 0.08);
    const R = on(P.ridge, m), k0 = clamp(R / 90), H = Math.max(-1.4, R + k0 * (19 * n1('hiPeak', i, 27) + 15 * n1('hiPeak2', i, 9))), D = Math.max(12, (H - y0) / (0.7 + 0.06 * n1('hiFar', i, 30)));
    for (let q = 1; q <= FB; q++) { const t = q / FB, o = b + D * t ** 0.92, u = Math.sin(Math.PI * t ** 0.9); put(o, mix(sea(o), mix(y0, H, t ** 1.12) + u * k0 * (7 * n2('hiSpur', i * DS, o * 0.35, 44, 70) + 3 * n2('hiSpur2', i * DS, o, 19, 22)), s)); }
    const e = C.at(-1)[0], k = clamp(H / 60, 0.4, 1.7); for (const [d, f] of OVER) { const o = e + d * k; put(o, mix(sea(o), H > 0 ? H * f + 3 * n2('hiOver', i * DS, d, 30, 1) * k0 : H, s)); } const z = C.at(-1)[0]; put(z + 24 * k, -1.6); put(z + 24 * k + 46, -5); return C; });
  function colV(i) {
    const P = planAt(i), Q = plain(i * 2 + 1), h = hold(i), C = col0(i, VAL); if (!P) return C; const a = Math.floor(i / CELL) * CELL, t = (i - a) / CELL, A = farCol(a), B = t ? farCol(a + CELL) : A;
    for (let q = 1; q < A.length; q++) C.push([mix(A[q][0], B[q][0], t), A[q][1].map((v, n) => mix(v, B[q][1][n], t))]);
    if (t) { const e = C.length - A.length, p = [mix(A[0][0], B[0][0], t), A[0][1].map((v, n) => mix(v, B[0][1][n], t))]; C[e] = p; if (C[e - 1][0] > p[0] - 0.5) C[e - 1] = [p[0] - 0.5, C[e - 1][1]]; } // (the last row of the floor is the first of the far side)
    return h >= 1 ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]);
  }
  const colM = (i) => { const h = hold(i), C = col0(i, MTN), Q = plain(i * 2); return h >= 1 || !planAt(i) ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]); };
  const cols = { [MTN]: memo(4000, colM), [VAL]: memo(4000, colV) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (k) => { const C = col(k, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = C.length - 1; k > 3; k--) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; }; // (the water's edge, beyond the ridge)

  // ---- colour ----
  const tint = (L, a, b, by = 0.05) => new THREE.Color(L[Math.floor(hash(ch('hiHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('hiTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.04).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.72);
  const turf = (x, z, id, dry = 0) => { const v = n2('hiDry', x, z, 26, 26) + dry; return straw(v > 0.62 ? field(STRAW, 'hiStraw', x, z, 14, id) : v < -0.55 ? field(LUSH, 'hiLush', x, z, 14, id) : field(TURF, 'hiTurf', x, z, 14, id)); };
  // The open slope: turf on the ribs and low down, shale between them and high up.
  const slope = (i, o, p, Y, id, fl = 1) => { if (Y > 88 && o > 306 && fl > 0.6) { const f = 1.1 * n2('hiFirn', i * DS, o, 13, 64) + 0.35 * n2('hiFirn2', p[0], p[2], 10, 10) - 0.55 * rib(i, o) - mix(1.16, 0.66, ease(88, 190, Y)); if (f > 0) return tint(SNOW, id, 8, 0.03); } const v = rib(i, o) + 0.35 * n2('hiMix', p[0], p[2], 30, 30) - mix(-0.75, 0.42, ease(24, 170, Y)); return v > 0 ? turf(p[0], p[2], id, 0.25) : field(v < -0.5 ? DARK : SHALE, 'hiShale', i * 0.6, o * 0.12, 3, id); };
  function hue(P, i, side, r, o, p, fl, id) {
    const Y = real(p), m = P.m(i), wide = side === VAL ? apron(P, m) : on(P.lawnM, m), road = field(GRIT, 'hiGrit', p[0], p[2], 6, id); if (r < 1) return road;
    if (r <= LR + 1) { if (wide < 3) return road; const lot = o < 9 + 2.6 * n2('hiYard', p[0], p[2], 9, 9); return lot ? road : n2('hiStony', p[0], p[2], 12, 12) > 0.4 ? field(SHALE, 'hiShale', p[0], p[2], 8, id) : turf(p[0], p[2], id, 0.1); }
    if (side === VAL) {
      if (r <= LR + 3) return fl < 0.6 ? tint(ROCK, id, 2) : road; if (Y < 1) return field(GRIT, 'hiGrit', p[0], p[2], 6, id);
      if (r < FLOOR - 1) return slope(i, o, p, Y, id); if (r < FAR - 1) return r === FLOOR ? field(GRAVEL, 'hiGrav', p[0], p[2], 5, id) : straw(field(LUSH, 'hiLush', p[0], p[2], 12, id));
      return far(i, o, p, Y, fl, id);
    }
    if (r < 2 + LR + K * 2) { const face = (r - 2 - LR) % 2 === 0, b = on(P.bank, m); return b < 0.5 ? turf(p[0], p[2], id, 0.1) : face || fl < 0.62 ? tint(((r - LR) >> 1) & 1 ? SHALE : DARK, i * 0 + Math.floor((i + r * 3) / 3), r, 0.06).lerp(tint(SHALE, id, 5), 0.45) : hash(ch('hiLedge'), i >> 2, r) < 0.4 ? turf(p[0], p[2], id, 0.2) : tint(SHALE, id, 6); }
    return fl < 0.66 ? field(ROCK, 'hiRock', p[0], p[2], 9, id) : slope(i, o + 300, p, Y - 30, id, fl);
  }
  // The far side: turf, then scree in streaks, then bare rock, old snow lying in its gullies.
  const far = (i, o, p, Y, fl, id) => { const v = Y + 22 * n2('hiBelt', p[0], p[2], 40, 40) + 14 * n2('hiBelt2', i * DS, o, 13, 60), snow = n2('hiSnow', i * DS, o, 17, 42) + 0.3 * n2('hiSnow2', p[0], p[2], 9, 9) - mix(1.1, 0.12, ease(84, 160, Y)); if (snow > 0 && fl > 0.6) return tint(SNOW, id, 8, 0.03); return v > 104 || fl < 0.62 ? field(ROCK, 'hiRock', p[0], p[2], 24, id).multiplyScalar(0.93) : v > 66 ? field(SHALE, 'hiShale', p[0], p[2], 22, id) : turf(p[0], p[2], id, -0.1); };
  const paint = (p, fl, id) => { const Y = real(p), v = Y + 30 * n2('hiBelt', p[0], p[2], 60, 60); if (v > 262 && fl > 0.55 && n2('hiSnow3', p[0], p[2], 46, 46) > 0.62 - ease(250, 420, v)) return tint(SNOW, id, 8, 0.03); return v > 215 || fl < 0.6 ? field(ROCK, 'hiRock', p[0], p[2], 40, id).multiplyScalar(0.95) : v > 120 ? field(SHALE, 'hiShale', p[0], p[2], 34, id) : turf(p[0], p[2], id, 0.1); };
  const verge = (i, side, k, c) => { if (!own(i)) return c; const v = hash(ch('hiVerge'), i >> 1, k + side * 8); return v < 0.72 ? tint(GRIT, i >> 1, k + 20 + side, 0.06) : v < 0.92 ? straw(tint(TURF, i >> 1, k + 40 + side, 0.06)) : tint(SHALE, i >> 1, k + 60 + side, 0.06); };

  // ---- what stands on it ----
  const stand = (X, side, o, long = 3) => { const a = at(X, side, o), e = at(X + long, side, O0), b = at(X - long, side, O0), l = Math.hypot(e[0] - b[0], e[2] - b[2]) || 1; let n = [(e[2] - b[2]) / l, (b[0] - e[0]) / l]; const c = at(X, side, O0); if (n[0] * (c[0] - a[0]) + n[1] * (c[2] - a[2]) < 0) n = [-n[0], -n[1]]; return { X, side, o, x: a[0], z: a[2], Y: real(a), n, t: [n[1], -n[0]] }; }; // (square to the road: far out the land's own columns are not)
  function things(P) {
    if (P.T) return P.T; const X = (leg, t) => P.X(P.at(leg, t)), h = (n) => hash(ch('hiThing'), P.st, n);
    // the camp: long low barracks down both sides of the road, some with their roofs, some without; a tower; a few more behind
    const camp = [[0.1, MTN, 0, 'ruin'], [0.36, MTN, 0, 'roofed'], [0.62, MTN, 0, 'ruin'], [0.88, MTN, 0, 'roofed'], [0.12, VAL, 0, 'roofed'], [0.39, VAL, 0, 'ruin'], [0.66, VAL, 0, 'ruin'], [0.26, VAL, 1, 'ruin'], [0.86, VAL, 0.12, 'tower'], [0.5, VAL, 1, 'roofed']].map(([t, side, row, kind], k) => ({ ...stand(X('camp', t), side, 7.4 + row * 11.5), k, kind, W: kind === 'tower' ? 4.6 : 21, D: kind === 'tower' ? 4.6 : 7.2 }));
    const refuge = { ...stand(X('col', 0.56), MTN, 20), W: 15, D: 9.5 }, chapel = { ...stand(X('col', 0.84), VAL, 17), W: 5.4, D: 9 };
    const stone = stand(X('col', 0.5), VAL, 6.8), board = stand(X('col', 0.2), VAL, 3.2), posts = [['larch1', 0.4], ['trav1', 0.55], ['near', 0.2], ['trav3', 0.6], ['trav4', 0.8], ['larch2', 0.6]].map(([leg, t], k) => ({ ...stand(X(leg, t), MTN, 1.75), k }));
    const drains = ['bowl1', 'bowl2'].map((leg, k) => ({ X: X(leg, 0.5), k })), cars = [[0.5, MTN, 7.6, 0.1], [0.56, MTN, 7.7, -0.1], [0.66, MTN, 7.5, 0.15], [0.2, VAL, 7.6, 0.1], [0.55, VAL, 7.8, -0.2], [0.61, VAL, 7.7, 0.1]].filter((_, k) => h(k) < 0.8).map(([t, s, o, turn], k) => ({ ...stand(X('col', t), s, o), turn: turn + (h(k + 9) < 0.5 ? Math.PI : 0), k }));
    return (P.T = { camp, refuge, chapel, stone, board, posts, drains, cars });
  }
  const guard = (i) => { const P = planAt(i); if (!P || i < P.a + 6 || i > P.b - 7) return 0; const m = P.m(i + 0.5); if (apron(P, m) > 1) return 0; let v = 0; for (const [a, k] of P.guard) if (m >= a) v = k; return v; };

  const build = function* (i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i);
      const strip = (A, B, j, side, r0, r1) => { for (let r = r0; r < r1; r++) {
        const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], id = j * 128 + r + (side > 0 ? 9e6 : 0), o = (A[r][0] + A[r + 1][0]) / 2, put = (x, y, z, n) => { const m = [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3); T.tri(x, y, z, hue(P, j, side, r, o, m, flatOf(x, y, z), id + n)); };
        if (((j / (r1 > FAR && side > 0 ? CELL : 1)) + r) & 1) { put(a, d, e, 0); put(a, e, b, 5e5); } else { put(a, d, b, 0); put(d, e, b, 5e5); } } };
      for (let j = i; j < i + CELL; j++) { strip(col(j, VAL), col(j + 1, VAL), j, VAL, 0, FAR - 1); strip(col(j, MTN), col(j + 1, MTN), j, MTN, 0, NM - 2); }
      strip(col(i, VAL), col(i + CELL, VAL), i, VAL, FAR - 1, NV - 1);
      { const L = Array.from({ length: CELL + 1 }, (_, n) => col(i + n, MTN)[NM - 2][1]), R = [col(i, MTN)[NM - 1][1], col(i + CELL, MTN)[NM - 1][1]], put = (x, y, z, n) => T.tri(x, y, z, hue(P, i + 2, MTN, NM - 2, 150, [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3), flatOf(x, y, z), i * 128 + 120 + n)); for (let n = 0; n < CELL; n++) put(L[n], L[n + 1], n < CELL / 2 ? R[0] : R[1], n); put(L[CELL / 2], R[1], R[0], 5); }
      // where the neighbour's land begins, ground hangs down behind the join: the two outlines are cut at different points
      for (const j of [i, i + CELL]) if (!own(j === i ? j - 1 : j)) for (const side of [MTN, VAL]) { const Q = plain(j * 2 + (side > 0 ? 1 : 0)); for (let k = 3; k + 1 < Q.length; k++) { const a = Q[k][1], b = Q[k + 1][1], a0 = [a[0], a[1] - 3.5, a[2]], b0 = [b[0], b[1] - 3.5, b[2]], c = turf(a[0], a[2], j * 128 + k, 0.1); T.tri(a, b, a0, c); T.tri(b, b0, a0, c); } }
      if ((i / CELL) % 2 === 1) yield;
    }
  };
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null || hold(i) < 0.3) return null; const W = 26 + 8 * n1('hiJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }
  // The stream on the valley's floor: quads for surf.js's river, bank to bank.
  function water(i0, i1) {
    const p = [], w = [], row = (i) => { const P = own(i) && own(i - 1) ? planAt(i) : null; if (!P || hold(i) < 0.9 || on(P.valley, P.m(i)) < 0.97) return null; const C = col(i, VAL), a = C[FLOOR][0] + 0.4, b = C[FLOOR + 1][0] - 0.4, Y = real(C[FLOOR][1]) + 0.22; return Array.from({ length: 4 }, (_, q) => { const o = mix(a, b, q / 3), e = flat(i, VAL, o); return { p: [e[0], drop(Y, e[2]), e[2]], w: [o, i * DS, Math.min(o - a, b - o), 0.12] }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let q = 0; q < 3; q++) for (const v of [A[q], B[q], B[q + 1], A[q], B[q + 1], A[q + 1]]) { p.push(...v.p); w.push(...v.w); } A = B; }
    return p.length ? { p, w } : null;
  }

  // ---- what grows: larches at either end, thinning out as the road climbs ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 0.8)), b = at(X, side, o + 0.8); return a && b ? Math.abs(real(b) - real(a)) / 1.6 : 9; };
  const farFrom = (i, x, z, r) => { for (let q = -80; q <= 80; q += 2) { const s = S(i + q), dz = Math.abs(s.z - z); if (dz > r + 4) { q += 2 * Math.floor((dz - r) / 4) - 2 + (dz - r >= 4 ? 0 : 2); continue; } if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return false; } return true; };
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.35) continue; const P = plan(i), g = roadY(i), m = P.m(i);
      for (const side of [MTN, VAL]) { const o0 = side === VAL ? 6.5 + wallV(P, m) * 0.2 + apron(P, m) : 6.5 + 0.75 * on(P.bank, m) + on(P.lawnM, m);
        for (let r = 0; r < (side === VAL ? 26 : 22); r++) { if ((((i + r * 2) % 3) + 3) % 3) continue; const h = (n) => hash(ch('hiTree'), i * 2 + (side > 0 ? 1 : 0), r * 16 + n), o = o0 + 5.2 * (r + 0.8 * (h(0) - 0.5)), X = i + 1.6 * (h(1) - 0.5), p = at(X, side, o); if (!p || !own(Math.floor(X))) continue; const Y = real(p); if (Y < 7) continue;
          const many = 1 - ease(34, 74, Y + 10 * n2('hiWood', p[0], p[2], 34, 34) + (side === VAL ? 0 : -6)); if (h(2) > many * 0.8 || slopeAt(X, side, o) > 1.2 || !farFrom(i, p[0], p[2], 9.5)) continue; const small = many < 0.5 || h(3) < 0.18, z = (small ? 0.42 : 0.74) + 0.3 * h(4);
          if (side === VAL && Y + 15 * z > g + 1 && h(5) > 0.25) continue;
          yield { kind: 'larch', q: h(6), p, yaw: h(7) * 6.283, z, zy: z * (0.95 + 0.25 * h(8)), hex: LARCH[Math.floor(h(9) * 4)], mh: 0.86 }; } }
      for (let q = 0; q < 4; q++) { const h = (n) => hash(ch('hiBush'), i, q * 12 + n), side = q & 1 ? VAL : MTN, o0 = 5.5 + 46 * h(0) + (side === MTN ? on(P.bank, m) : 0), p = at(i + h(1), side, o0), z = 0.5 + 0.9 * h(2); if (!p) continue; const Y = real(p); if (h(3) > 0.42 * (1 - ease(70, 118, Y)) || Y < 8 || rib(i, side === MTN ? o0 + 300 : o0) < -0.1 || o0 < apron(P, m) + 5 || o0 < on(P.lawnM, m) + 5 || slopeAt(i, side, o0) > 1.3) continue; yield { kind: 'dome', q: h(4), p: [p[0], p[1] - 0.2 * z, p[2]], yaw: h(5) * 6.283, z: z * 1.5, zy: z * 0.7, hex: [0x5f8a52, 0x557d4b, 0x6d9558][Math.floor(h(7) * 3)], mh: -1 }; } } // (juniper, flat on the ground)
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, m = P.m(i), g = roadY(i), h = (n) => hash(ch('hiDress'), i, n), ap = apron(P, m), sq = on(P.lawnM, m), bank = on(P.bank, m);
      for (let k = 0; k < 4; k++) { const side = k & 1 ? VAL : MTN, o = 1.7 + (side === MTN ? sq > 5 ? sq * h(k + 50) : 0.6 * h(k) : ap > 5 ? ap * h(k + 50) : 1.2 + 4 * h(k) ** 2), p = at(i + h(k + 4), side, o); if (!p || slopeAt(i, side, o) > 0.9) continue; if (h(k + 8) < 0.5) kit.bents(T, p, 0.18 + 0.26 * h(k + 12), h(k + 13) < 0.45 ? straw(kit.tint(TURF, id + k, 5, 0.1)) : straw(kit.tint(STRAW, id + k, 5, 0.1)), id + k, false); }
      // stones: small ones by the foot of the cut, blocks lying about the slopes
      for (let k = 0; k < 7; k++) { const side = k % 3 === 2 ? VAL : MTN, foot = k < 2 && bank > 1.5, o = foot ? 1.75 + 0.5 * h(k + 20) : (side === MTN ? 3 + bank + sq * h(k + 60) : 5 + ap * h(k + 60)) + 60 * h(k + 20) ** 2, p = at(i + h(k + 24), side, o), l = foot ? 0.12 + 0.22 * h(k + 28) : 0.25 + 1.5 * h(k + 28) ** 4; if (p && h(k + 32) < (foot ? 0.7 : 0.5) && slopeAt(i, side, o) < 1.3 && (foot || farFrom(i, p[0], p[2], 7 + l))) kit.block(T, p, l * 1.35, l, l * 0.75, h(k + 36) * 6.28, kit.tint(h(k + 40) < 0.6 ? ROCK : SHALE, id + k + 4, 7, 0.1), id + k + 4, { sides: 5, sink: 0.3 }); }
      // slabs standing out of the cut
      for (let k = 0; k < 4 && bank > 1.6; k++) { const r = 2 + LR + 2 * Math.floor(h(k + 64) * K), A = col(i, MTN), D = col(i + 1, MTN), p = A[r + 1][1].map((v, n) => mix(v, D[r + 1][1][n], 0.5)), q = D[r + 1][1]; if (h(k + 68) > 0.7) continue; kit.block(T, [p[0], p[1] - 0.02, p[2]], 0.7 + 1.1 * h(k + 76), 0.5 + 0.4 * h(k + 80), 0.12 + 0.3 * h(k + 84), Math.atan2(q[0] - p[0], q[2] - p[2]), kit.tint(h(k + 88) < 0.5 ? SHALE : ROCK, id + k, 9, 0.12), id + k + 60, { sink: 0.1, rough: 0.22, top: 0.86 }); }
      if (i % 5 === 0 && h(94) < 0.4 && kit.sheep) { const near = Math.abs(m - P.at('trav2', 0.4)) < 46 || Math.abs(m - P.at('trav4', 0.6)) < 40, o = 9 + bank + 30 * h(95), p = at(i, MTN, o); if (near && p && slopeAt(i, MTN, o) < 1) for (let e = 0; e < 3; e++) { const q = at(i + 3 * h(96 + e) - 1, MTN, o + 5 * h(99 + e)); if (q) kit.sheep(T, q, h(103 + e) * 6.28, id + e, h(106 + e) < 0.12); } }
      if (++c % 12 === 0) yield; }
    // the other road, in zigzags up the far side: a pale line on its own dark wall
    for (const P of near(i0, i1)) for (const [a, b] of zig(P)) { const X = (a.X + b.X) / 2; if (X < i0 || X >= i1) continue; const q = (v, d, dy) => { const p = at(v.X, VAL, v.o + d); if (!p) return null; const y = at(v.X, VAL, v.o); return [p[0], y[1] + dy, p[2]]; }, A = [q(a, 2.6, 0.5), q(a, -2.6, 0.5), q(a, -3.4, -1.7)], B2 = [q(b, 2.6, 0.5), q(b, -2.6, 0.5), q(b, -3.4, -1.7)]; if ([...A, ...B2].some((v) => !v)) continue; T.quad(A[0], A[1], B2[1], B2[0], new THREE.Color(0xe2ddd1)); T.quad(A[1], A[2], B2[2], B2[1], new THREE.Color(0xb9b3a8)); }
  }
  // Where that road goes: up the far side in legs, each a little steeper than level, turning back on itself.
  function zig(P) {
    if (P.Z) return P.Z; const L = [], pts = [], m0 = P.at('trav1', 0.3), m1 = P.at('trav2', 0.6), find = (X, Y) => { const C = col(Math.round(X), VAL); for (let r = FAR - 1; r < FAR + FB - 1; r++) { const a = real(C[r][1]), b = real(C[r + 1][1]); if (a <= Y && b >= Y) return mix(C[r][0], C[r + 1][0], (Y - a) / Math.max(0.01, b - a)); } return null; };
    let Y = 22, d = 1, m = m0; for (let leg = 0; leg < 6; leg++) { const end = d > 0 ? m1 - 9 * leg : m0 + 11 * leg, n = Math.max(3, Math.round(Math.abs(end - m) / 7)), s = (end - m) / n; for (let k = 0; k <= n; k++) { const X = P.X(m + s * k), o = find(X, Y); if (o !== null) pts.push({ X, o }); else pts.push(null); if (k < n) Y += Math.abs(s) * 0.085; } m = end; Y += 3.2; d = -d; }
    for (let k = 0; k + 1 < pts.length; k++) if (pts[k] && pts[k + 1] && Math.abs(pts[k].o - pts[k + 1].o) < 22) L.push([pts[k], pts[k + 1]]); return (P.Z = L);
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])) }));
  return { footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, dress, jade, water, verge, paint, things, guard, marks, real, roadY, drop, apron: (i) => { const P = planAt(i); return P ? apron(P, P.m(i)) : 0; }, wallAt: (i) => { const P = planAt(i); return P ? wallV(P, P.m(i)) : 0; }, bankAt: (i) => { const P = planAt(i); return P ? on(P.bank, P.m(i)) : 0; }, row: (i, q, side = MTN) => col(i, side)[q], steps: (i, side) => { const P = planAt(i); return P && side === VAL ? [[LR + 3, LR + 2, wallV(P, P.m(i))]] : []; } };
}
