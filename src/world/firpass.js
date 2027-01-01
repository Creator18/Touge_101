import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// The Riviera's forest pass (design/zones/forest-pass.md). The road climbs through old silver firs, in and out of combes on walls of grey stone,
// crosses a pass where chalet hotels stand in a clearing, and goes down again the same way. Beyond the drop, a deep wooded valley and its far ridge.
//
//   const firs = createFirpass({ …, coves: path.coves });
//   own(i), ground(i, side, o), edge(i), top(i), back(i, d), at(X, side, o), plan(i)   as redcoast.js
//   things(P)       what stands on it: { shelters, hotels, stone, board, lift, piles, drains, cars }
//   steps(i, side)  the stone walls at sample i, from the road out: [[row of its foot, row of its top, m high] …]
//   yield* build(i0, i1, T), trees(i0, i1), woods(i0, i1), dress(i0, i1, T, kit), jade(i0, i1, out), marks(i0, i1)
//
// Every column has the same rows (as redgorge.js). m, Y as in redcoast.js. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, STEP = 3.4, K = 12, NB = 10, FB = 9, LR = 4; // (a wall's step, m; the hill's rows beside the road; the valley's near and far sides; the rows across a lawn)
export const FIR_END = 37;
export const WALL = [0xb4b7ac, 0xa6a99e, 0xc2c4ba, 0x9a9d92], BEDS = [0xcfc9b8, 0xc2bba8, 0xdad4c4, 0xb8b19e]; const SEAM = [0x7a7568, 0x6c675b];
const NEEDLE = [0x9a7453, 0x8b684a, 0xa98060, 0x7f6248], MOSS = [0x6f8a4a, 0x7c964f, 0x647e45], GRASS = [0x86a455, 0x93b05c, 0x7a984e, 0xa0b765], LEAF = [0xb98a4e, 0xa87a45, 0xc79b5c], GRIT = [0xb3ab99, 0xa59d8b, 0xc0b8a6], FARWOOD = [0x35594f, 0x2f5046, 0x3b6258, 0x2a483f];
export const FIR = [0x467253, 0x3d684c, 0x517f5b, 0x375e46], YOUNG = [0x679a5f, 0x75a868, 0x5b8d57], BROAD = [0x7da548, 0x6d983f, 0x8fb356, 0x5f8a3b];

// The road, laid out in one go: [what, m long or [degrees (+: to the drop), radius], the road's height at its end]
export function firLegs(flip, r) {
  const s = (m) => m * (0.97 + 0.06 * r());
  return layLegs([['mouth', 64, 38.5], ['turn0', [26, 90], 41.5], ['wood1', s(112), 49.5], ['round1', [-58, 48], 53], ['lead1', s(46), 56.5], ['combe1', [80, 42], 61], ['wood2', s(62), 66], ['round2', [-66, 44], 70], ['lead2', s(30), 72.5], ['combe2', [60, 42], 75.5], ['near', s(76), 81], ['round3', [-44, 60], 83.4],
    ['col', 96, 84], ['turn3', [36, 66], 82.5], ['wood3', s(84), 76.5], ['round4', [-64, 44], 72.5], ['lead4', s(34), 70], ['combe3', [54, 42], 67], ['wood4', s(60), 62.5], ['round5', [-54, 50], 59], ['wood5', s(116), 50.5], ['last', [42, 66], 47], ['out', s(150), 37]], flip, FIR_END);
}
const UPHILL = [['mouth', 0.3, 0], ['turn0', 0.5, 1.1], ['wood1', 0.12, 1.3], ['wood1', 0.4, 0], ['wood1', 0.75, 1.2], ['round1', 0.1, 0], ['round1', 0.7, 0], ['lead1', 0.3, 3], ['combe1', 0.08, 7], ['combe1', 0.3, 10], ['combe1', 0.75, 10], ['wood2', 0.05, 6.4], ['wood2', 0.45, 2.4], ['wood2', 0.95, 1.2], ['round2', 0.15, 0], ['round2', 0.85, 0], ['lead2', 0.3, 3.2], ['combe2', 0.2, 6.7], ['combe2', 0.8, 6.7], ['near', 0.2, 2], ['near', 0.45, 0],
  ['turn3', 0.95, 0], ['wood3', 0.3, 1.3], ['wood3', 0.8, 1.3], ['round4', 0.1, 0], ['round4', 0.85, 0], ['lead4', 0.4, 3.4], ['combe3', 0.15, 9], ['combe3', 0.85, 9], ['wood4', 0.3, 3.2], ['wood4', 0.8, 1.2], ['round5', 0.15, 0], ['round5', 0.85, 0], ['wood5', 0.15, 1.3], ['wood5', 0.5, 0], ['wood5', 0.8, 1.2], ['last', 0.4, 1.3], ['last', 0.9, 0]]; // (walls holding the hill, m in all)
const DOWNHILL = [['mouth', 0.2, 0.5], ['turn0', 0.5, 1.4], ['wood1', 0.5, 1.8], ['round1', 0.3, 1], ['lead1', 0.2, 2.6], ['combe1', 0.05, 6.4], ['combe1', 0.95, 6.4], ['wood2', 0.3, 3], ['round2', 0.4, 1], ['lead2', 0.4, 3], ['combe2', 0.15, 6], ['combe2', 0.85, 6], ['near', 0.2, 2.4], ['near', 0.55, 0.7], ['turn3', 0.8, 0.7], ['wood3', 0.4, 2], ['round4', 0.4, 1], ['lead4', 0.4, 3], ['combe3', 0.1, 6.4], ['combe3', 0.9, 6.4], ['wood4', 0.4, 2.6], ['round5', 0.4, 1], ['wood5', 0.5, 1.8], ['last', 0.5, 1.4], ['out', 0.5, 0.5]]; // (walls holding the road up, m)
const CUT = [['wood1', 0.93, 0], ['round1', 0.15, 1], ['round1', 0.85, 1], ['lead1', 0.12, 0], ['wood2', 0.94, 0], ['round2', 0.12, 1], ['round2', 0.88, 1], ['lead2', 0.1, 0], ['wood3', 0.93, 0], ['round4', 0.12, 1], ['round4', 0.88, 1], ['lead4', 0.1, 0], ['wood4', 0.92, 0], ['round5', 0.15, 1], ['round5', 0.85, 1], ['wood5', 0.05, 0]]; // (limestone cut through)
const LAWN_M = [['near', 0.55, 0], ['near', 0.98, 26], ['round3', 0.5, 34], ['col', 0.5, 36], ['col', 0.95, 34], ['turn3', 0.5, 20], ['turn3', 0.95, 0]], LAWN_V = [['near', 0.72, 0], ['round3', 0.2, 16], ['col', 0.02, 27], ['col', 0.5, 29], ['col', 0.98, 27], ['turn3', 0.35, 10], ['turn3', 0.7, 0]]; // (level ground at the pass)
const VALLEY = [['mouth', 0.4, 0], ['wood1', 0.1, 1], ['wood5', 0.75, 1], ['out', 0.35, 0]], RIDGE = [['turn0', 0.8, 0], ['wood1', 0.9, 0.8], ['combe1', 0.5, 1.02], ['round2', 0.5, 0.8], ['near', 0.5, 0.92], ['col', 0.5, 0.72], ['wood3', 0.5, 0.95], ['combe3', 0.5, 1.05], ['round5', 0.5, 0.86], ['wood5', 0.6, 0.75], ['last', 0.9, 0]]; // (is there a valley; its far ridge, against the road's height)
const OPEN = [['wood1', 0.96, 0], ['round1', 0.2, 1], ['round1', 0.85, 1], ['lead1', 0.5, 0.2], ['combe1', 0.1, 1], ['combe1', 0.9, 1], ['wood2', 0.3, 0], ['round2', 0.1, 0.4], ['round2', 0.3, 1], ['round2', 0.8, 1], ['lead2', 0.5, 0.2], ['combe2', 0.1, 1], ['combe2', 0.9, 1], ['near', 0.3, 0], ['near', 0.6, 1], ['turn3', 0.8, 1], ['wood3', 0.3, 0], ['round4', 0.1, 0.4], ['round4', 0.3, 1], ['round4', 0.8, 1], ['combe3', 0.05, 1], ['combe3', 0.95, 1], ['wood4', 0.4, 0], ['round5', 0.2, 1], ['round5', 0.8, 1], ['wood5', 0.12, 0]]; // (1: no tree between the road and the view)
const SHELTERS = [['round1', 0.5], ['near', 0.34], ['round4', 0.55], ['round5', 0.5]], DRAINS = ['combe1', 'combe2', 'combe3'];
const THICK = [1.3, 0.7, 1.1, 0.5, 1.5, 0.6, 1.2, 0.8, 1.7, 0.6, 1.3, 1.6], DIP = 0.085; // (and how they tilt along the road) (the limestone's beds, going up)

export function createFirpass({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'firs') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    const T = (L) => L.map(([k, t, v]) => [P.at(k, t), v]); Object.assign(P, { up: T(UPHILL), down: T(DOWNHILL), cut: T(CUT), lawnM: T(LAWN_M), lawnV: T(LAWN_V), valley: T(VALLEY), ridge: T(RIDGE), open: T(OPEN) });
    P.huts = SHELTERS.map(([leg, t]) => P.at(leg, t)); P.lift = P.at('col', 0.8);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const top = (i) => Math.max(34, 158 + 16 * n1('firTop', i, 120) - roadY(i));
  const back = (i, d) => (84 * ease(120, 430, d) + 90 * ease(420, 860, d)) * (1 + 0.35 * n1('firBack', i, 210));
  // The ground beside the road on the drop's side: how far out it is level (a shelter stands on it).
  const apron = (P, m) => { let w = on(P.lawnV, m); for (const h of P.huts) w = Math.max(w, 5.6 * (1 - ease(4, 10, Math.abs(m - h)))); return w; };
  const wallM = (P, m, k) => clamp(on(P.up, m) - STEP * k, 0, STEP), wallV = (P, m, k) => (k ? Math.max(0, on(P.down, m) - 3.8) : clamp(on(P.down, m), 0.4, 3.8));

  // How far the beds of a cut have sunk below the road here: they come up out of it at one end.
  const cutDip = (P, m) => { let v = 0, w = 1e9; for (const [k, leg] of ['round1', 'round2', 'round4', 'round5'].entries()) { const [a, b] = P.M[leg], c = (a + b) / 2, d = Math.abs(m - c); if (d < w) { w = d; v = 2.7 + (k & 1 ? 1 : -1) * DIP * (m - c); } } return clamp(v, 0, 5.4); };

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; return side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const RISES = [24, 32, 42, 54, 68, 84, 101, 119, 138], OVER = [[6, 0.98], [20, 0.9], [40, 0.7], [62, 0.44], [84, 0.18]];
  const NV = 6 + LR + NB + 1 + FB + OVER.length + 2, NM = 2 + LR + K * 2 + RISES.length + 1;
  function col0(i, side) {
    const h = hold(i), Q = plain(i * 2 + (side > 0 ? 1 : 0)), P = planAt(i), g = roadY(i), m = P ? P.m(i) : 0, C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (!P) { const e = Q.at(-1)[0], n = side === VAL ? NV : NM; for (let q = 1; q < n; q++) { const o = mix(O0, e, q / (n - 1)); C.push([o, along(Q, o)]); } return C; }
    if (side === VAL) {
      const s = on(P.valley, m), F = on(P.ridge, m), ap = apron(P, m), w0 = wallV(P, m, 0), w1 = wallV(P, m, 1), o0 = 2 + ap;
      put(1.6, g + 0.02); for (let q = 1; q <= LR; q++) put(mix(1.6, 1.9 + ap, q / (LR + 1)), g + 0.02 - 0.004 * ap * (q / (LR + 1)) + clamp(ap - 6) * 0.12 * n2('firLawn', i * DS, ap * q, 8, 5)); put(1.9 + ap, g - 0.04 - 0.004 * ap); put(o0 + 0.12 + 0.1 * w0, g - w0); put(o0 + 0.5 + 0.1 * w0 + 1.3 * clamp(w1), g - w0 - 0.15); const e0 = C.at(-1)[0]; put(e0 + 0.1 + 0.1 * w1, g - w0 - 0.2 - w1);
      const a = C.at(-1)[0], y0 = g - w0 - 0.2 - w1, sea = (o) => Math.max(-5, y0 - (y0 + 1) * clamp((o - a) / (118 - a)) - Math.max(0, o - 118) * 0.06), fl = 5 + 0.27 * g + 3 * n1('firFloor', i, 30), run = Math.max(12, (y0 - fl) / (0.68 + 0.07 * n1('firSteep', i, 24)));
      for (let q = 1; q <= NB; q++) { const t = q / NB, o = a + run * t ** 1.12, u = Math.sin(Math.PI * t), Y = mix(y0, fl, t) + u * (4.2 * n2('firSpur', i * DS, o, 58, 60) + 1.5 * n2('firLump', i * DS, o, 17, 15)); put(o, mix(sea(o), Math.min(y0 - 0.2 * (o - a) * 0.5, Y), s)); }
      const b = C.at(-1)[0] + 7; put(b, mix(sea(b), fl - 0.6, s));
      const H = mix(-1.4, Math.max(12, g * F + 7 * n1('firRidge', i, 44) + 3 * n1('firRidge2', i, 13)), clamp(F * 1.6)), D = Math.max(10, (H - fl) / (0.6 + 0.06 * n1('firFar', i, 21)));
      for (let q = 1; q <= FB; q++) { const t = q / FB, o = b + D * t ** 0.94, u = Math.sin(Math.PI * t); put(o, mix(sea(o), mix(fl - 0.6, H, t) + u * clamp(F * 2) * (6 * n2('firSpurF', i * DS, o * 0.4, 52, 60) + 2 * n2('firLumpF', i * DS, o, 19, 17)), s)); }
      const e = C.at(-1)[0], k = clamp(H / 40, 0.4, 1.5); for (const [d, f] of OVER) { const o = e + d * k; put(o, mix(sea(o), H > 0 ? H * f + 2 * n2('firOver', i * DS, d, 26, 1) * clamp(F * 2) : H, s)); } const z = C.at(-1)[0]; put(z + 20 * k, -1.6); put(z + 20 * k + 46, -5);
    } else {
      const sq = on(P.lawnM, m), rock = on(P.cut, m) * (sq > 0 ? 0 : 1), tall = 1 + 0.25 * n1('firTall', i, 13), W = [0, 1, 2].map((k) => wallM(P, m, k)), dip = rock > 0 ? cutDip(P, m) : 0; put(1.6, g + 0.03); for (let q = 1; q <= LR; q++) put(mix(1.6, 2.05 + sq, q / (LR + 1)), g + 0.03 + 0.01 * sq * (q / (LR + 1)) + clamp(sq - 6) * 0.12 * n2('firLawn', i * DS, 99 + sq * q, 8, 5));
      let o = 2.05 + sq, y = g + 0.05 + 0.01 * sq, r = 2.05, b = -dip; const over = (v, k) => Math.max(v, 0.02 + 0.015 * k); for (let k = 0; k < K; k++) {
        // a wall, a strip behind it; then the bare hill
        const w = k < 3 ? W[k] : 0, a0 = k < 3 ? o : o + 0.7, a1 = k < 3 ? o + 0.1 + 0.1 * w : o + 1.4, y0 = k < 3 ? y : y + 0.45, y1 = k < 3 ? y + w : y + 0.95; o = k < 3 ? a1 + 0.25 + (k < 2 ? 1.25 * clamp(W[k + 1]) : 0.4) : a1 + 0.35; y = y1 + (k < 3 ? 0.12 : 0.22);
        // limestone in beds, each its own reach
        const th = THICK[k] * tall, jut = (0.55 * n2('firJut', i, k * 3, 4, 1) + 0.4 * n2('firJut2', i, k * 3, 1.5, 1)) * (k ? 1 : 0.3), ra = Math.max(1.85, r - jut), rb = g + over(b + 0.1 * n2('firLip', i, k, 2.1, 1), k), seen = clamp((b + th) / th); r += seen * (th * (0.2 + 0.14 * n1('firLean', i, 19)) + 0.5 * clamp(0.25 + 1.3 * n2('firStep', i, k * 3, 6, 1), 0, 1.4)); b += th;
        put(mix(a0, ra, rock), mix(y0, rb, rock)); put(mix(a1, ra + 0.12, rock), mix(y1, g + over(b - 0.08, k + 0.5), rock)); }
      const e = C.at(-1)[0], y0 = real(C.at(-1)[1]), Y140 = real(moor.at(i, 140)); for (const [q, x] of RISES.entries()) { const oo = Math.max(e + 1.6 * (q + 1), x), t = (oo - e) / (160 - e); put(oo, mix(y0, Y140, t) + ease(0, 14, oo - e) * ease(160, 136, oo) * (3 * n2('firHill', i * DS, oo, 34, 24) + 1.3 * n2('firHill2', i * DS, oo, 12, 10))); }
      C.push([160, moor.at(i, 140)]);
    }
    if (C.length !== (side === VAL ? NV : NM)) throw new Error(`forest rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (k) => { const C = col(k, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = C.length - 1; k > 3; k--) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; }; // (the water's edge, beyond the ridge)
  const steps = (i, side) => { const P = planAt(i); if (!P) return []; const m = P.m(i); return side === MTN ? (on(P.cut, m) > 0.02 ? [] : [0, 1, 2].map((k) => [LR + 2 + 2 * k, LR + 3 + 2 * k, wallM(P, m, k)])) : [[LR + 3, LR + 2, wallV(P, m, 0)], [LR + 5, LR + 4, wallV(P, m, 1)]]; };

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('firHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('firTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  // The wood's floor: needles, moss in patches, last year's leaves; grass where there is light.
  const floor = (x, z, id, light = 0) => { const v = n2('firFloorA', x, z, 11, 11) + 0.5 * n2('firFloorB', x, z, 4, 4); return v + light * 1.6 > 0.75 ? field(GRASS, 'firGrass', x, z, 9, id) : v > 0.15 ? field(MOSS, 'firMoss', x, z, 7, id) : v < -0.75 ? field(LEAF, 'firLeaf', x, z, 6, id) : field(NEEDLE, 'firNeedle', x, z, 8, id); };
  const bedOf = (k, i, id) => { const q = Math.floor((i + 5 * hash(ch('firRun'), k)) / 5); return tint(BEDS, k * 512 + (q & 511), 3, 0.05).lerp(tint(BEDS, id, 4, 0.06), 0.35).multiplyScalar([1, 0.8, 0.94, 0.74, 1.02, 0.84][k % 6]); };
  // The level ground at the pass: gravel by the road and before the hotels, mown grass behind.
  const yard = (P, m, o, p, id) => (o < 10.5 + 2.4 * n2('firYard', p[0], p[2], 8, 8) && m > P.at('round3', 0.3) && m < P.at('turn3', 0.12) ? field(GRIT, 'firGrit', p[0], p[2], 7, id) : field(GRASS, 'firGrass', p[0], p[2], 9, id));
  function hue(P, i, side, r, o, p, fl, id) {
    const Y = real(p), m = P.m(i), wide = side === VAL ? apron(P, m) : on(P.lawnM, m); if (r < 1) return field(GRIT, 'firGrit', p[0], p[2], 6, id);
    if (r <= LR + (side === VAL ? 1 : 0)) return wide > 3 ? yard(P, m, o, p, id) : field(GRIT, 'firGrit', p[0], p[2], 6, id); r -= LR;
    if (side === VAL) {
      if (r === 2 || r === 4) return fl < 0.6 ? tint(WALL, id, 2) : floor(p[0], p[2], id, 0.6); if (r === 3) return field(GRASS, 'firGrass', p[0], p[2], 5, id);
      if (Y < 1) return field(GRIT, 'firGrit', p[0], p[2], 6, id); const valley = on(P.valley, m); if (r < 6 + NB) return floor(p[0], p[2], id, r < 8 ? 0.35 : 0.1 + 0.4 * (1 - valley)); return field(FARWOOD, 'firFarA', p[0], p[2], 16, id);
    }
    if (r < 2) return wide > 3 ? yard(P, m, o, p, id) : field(GRIT, 'firGrit', p[0], p[2], 6, id);
    if (r < 2 + K * 2) { const k = (r - 2) >> 1, face = r % 2 === 0, rock = on(P.cut, m); if (rock > 0.4) return face && fl < 0.75 ? bedOf(k, i, id) : n2('firLedge', i, k * 3, 5, 1) + 0.04 * k < 0.3 ? (fl < 0.6 ? tint(SEAM, id, 5) : bedOf(k + 1, i, id)) : field(k < 4 ? MOSS : GRASS, 'firMoss', p[0], p[2], 6, id); if (face && k < 3 && fl < 0.6) return tint(WALL, id, 2); return floor(p[0], p[2], id, k < 3 ? 0.7 : 0.35); }
    return r < 2 + K * 2 + 4 ? floor(p[0], p[2], id, 0) : field(FARWOOD, 'firFarA', p[0], p[2], 16, id);
  }
  const paint = (p, fl, id) => (fl < 0.42 ? tint(BEDS, id, 3) : field(FARWOOD, 'firFarA', p[0], p[2], 22, id));
  const verge = (i, side, k, c) => { if (!own(i)) return c; const v = hash(ch('firVerge'), i >> 1, k + side * 8); return v < 0.5 ? tint(GRIT, i >> 1, k + 20 + side, 0.06) : v < 0.93 ? tint(GRASS, i >> 1, k + 40 + side, 0.06) : tint(NEEDLE, i >> 1, k + 60 + side, 0.06); };

  // ---- what stands on it ----
  // A place m along at o from the road's edge, facing the road: n the way its front looks, t to the right as seen from the front.
  const stand = (X, side, o, w = 0) => { const a = at(X, side, o), b = at(X, side, Math.max(O0, o - 2)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; void w; return { X, side, o, x: a[0], z: a[2], Y: real(a), n, t: [n[1], -n[0]] }; };
  function things(P) {
    if (P.T) return P.T; const X = (leg, t) => P.X(P.at(leg, t)), h = (n) => hash(ch('firThing'), P.st, n);
    const shelters = P.huts.map((m, k) => ({ ...stand(P.X(m), VAL, 4.9), k }));
    const hotels = [[X('col', 0.24), MTN, 21, 19, 11.5, 0], [X('col', 0.72), VAL, 18.5, 16.5, 11, 1], [X('round3', 0.55), VAL, 14, 9, 7.5, 2]].filter(([x, s, o, , d]) => o + d / 2 < (s === VAL ? on(P.lawnV, P.m(x)) + 3 : on(P.lawnM, P.m(x)) + 2)).map(([x, s, o, w, d, k]) => ({ ...stand(x, s, o), W: w, D: d, k }));
    const lift = { ...stand(P.X(P.lift), MTN, 31), tops: [42, 62, 84, 108, 134].map((o) => { const p = at(P.X(P.lift), MTN, o); return [p[0], real(p), p[2]]; }) };
    const stone = stand(X('col', 0.46), VAL, 6.2), board = stand(X('col', 0.36), VAL, 3), piles = [['wood1', 0.3], ['wood3', 0.55], ['wood5', 0.62]].map(([leg, t], k) => ({ ...stand(X(leg, t), MTN, 3.6), k })).filter((q) => on(P.up, P.m(q.X)) < 0.6);
    const drains = DRAINS.map((leg, k) => ({ X: X(leg, 0.5), k })), cars = [[0.12, MTN, 8.5, 0.2], [0.17, MTN, 8.7, 0.1], [0.33, MTN, 8.3, -0.15], [0.6, VAL, 8.6, 0.1], [0.66, VAL, 8.4, -0.1], [0.84, VAL, 8.8, 0.25]].filter((_, k) => h(k) < 0.8).map(([t, s, o, turn], k) => ({ ...stand(X('col', t), s, o), turn: turn + (h(k + 9) < 0.5 ? Math.PI : 0), k }));
    return (P.T = { shelters, hotels, stone, board, lift, piles, drains, cars });
  }
  const clear = (P, X, side, o, r) => { const m = P.m(X); if (side === VAL) { if (o < apron(P, m) + 2.4 + r) return false; return true; } if (Math.abs(m - P.lift) < 6 + r && o < 142) return false; return o > on(P.lawnM, m) + 2.2 + r; };
  const farFrom = (i, x, z, r) => { for (let q = -80; q <= 80; q += 2) { const s = S(i + q), dz = Math.abs(s.z - z); if (dz > r + 4) { q += 2 * Math.floor((dz - r) / 4) - 2 + (dz - r >= 4 ? 0 : 2); continue; } if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return false; } return true; }; // (from any part of the road, this bend's or the next)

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
      // where the neighbour's land begins, ground hangs down behind the join: the two outlines are cut at different points
      for (const j of [i, i + CELL]) if (!own(j === i ? j - 1 : j)) for (const side of [MTN, VAL]) { const Q = plain(j * 2 + (side > 0 ? 1 : 0)); for (let k = 3; k + 1 < Q.length; k++) { const a = Q[k][1], b = Q[k + 1][1], o = (Q[k][0] + Q[k + 1][0]) / 2, a0 = [a[0], a[1] - 3.5, a[2]], b0 = [b[0], b[1] - 3.5, b[2]], jj = j === i ? j : j - 1, c = hue(P, jj, side, side === MTN ? NM - 3 : NV - 4, o, [0, 1, 2].map((q) => (a[q] + b[q]) / 2), 0.8, jj * 128 + k); T.tri(a, b, a0, c); T.tri(b, b0, a0, c); } }
      if ((i / CELL) % 2 === 1) yield;
    }
  }
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null || hold(i) < 0.3) return null; const W = 26 + 8 * n1('firJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }

  // ---- what grows ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 0.8)), b = at(X, side, o + 0.8); return a && b ? Math.abs(real(b) - real(a)) / 1.6 : 9; };
  // The first tree's place on this side: clear of the walls and the cut.
  const start = (P, i, side) => { const C = col(i, side), m = P.m(i); if (side === VAL) return C[LR + 5][0] + 2.7; if (on(P.cut, m) > 0.3) return C[LR + 1 + K * 2][0] + 1; const w = on(P.up, m); return Math.max(5.7 + on(P.lawnM, m), w > 0.3 ? C[LR + 3 + 2 * Math.min(2, Math.floor(Math.max(0, w - 0.01) / STEP))][0] + 2 : 0); };
  const ROWS = 9, GAP = 4.7; // (rows of real trees up the hill, m apart; woods() goes on from there)
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.35) continue; const P = plan(i), g = roadY(i), m = P.m(i);
      for (const side of [MTN, VAL]) { const o0 = start(P, i, side), open = side === VAL ? on(P.open, m) : 0;
        for (let r = 0; r < ROWS; r++) { if ((((i + r * 2) % 3) + 3) % 3) continue; const h = (n) => hash(ch('firTree'), i * 2 + (side > 0 ? 1 : 0), r * 16 + n), o = o0 + GAP * (r + 0.75 * (h(0) - 0.5) + (r ? 0 : 0.35)), X = i + 1.6 * (h(1) - 0.5), p = at(X, side, o); if (!p || !own(Math.floor(X))) continue;
          if (slopeAt(X, side, o) > 1.25 || !clear(P, X, side, o, r ? 2.4 : 1.6) || !farFrom(i, p[0], p[2], r ? 8.4 : 10)) continue; const Y = real(p);
          const edgeRow = r === 0 || (side === MTN && on(P.lawnM, m) > 4 && r < 2), leafy = edgeRow ? h(2) < 0.2 + 0.3 * n2('firBroad', i, side, 16, 1) : r < 3 && h(2) < 0.07, young = !leafy && h(3) < (edgeRow ? 0.2 : 0.1);
          const z = 0.84 + 0.3 * h(4), zy = z * (0.94 + 0.16 * h(5)), H = leafy ? 13 : young ? 7.5 * zy : 26 * zy; if (open > 0.5 && Y + H > g + (h(6) < 0.12 ? 7 : 0.6)) { if (!(Y + 4.5 < g + 0.4) || h(7) > 0.6) continue; yield { kind: 'youngFir', q: h(8), p, yaw: h(9) * 6.283, z: 0.6, zy: 0.55 + 0.15 * h(10), hex: YOUNG[Math.floor(h(11) * 3)], mh: -1 }; continue; }
          if (leafy) { const birch = h(12) < 0.22; yield { kind: birch ? 'birch' : h(12) < 0.6 ? 'wall' : 'plain', q: h(8), p, yaw: h(9) * 6.283, z: 0.95 + 0.25 * h(10), zy: 1 + 0.3 * h(13), hex: birch ? 0xa8bf5c : BROAD[Math.floor(h(11) * 4)], mh: h(14) }; continue; }
          yield young ? { kind: 'youngFir', q: h(8), p, yaw: h(9) * 6.283, z: 0.8 + 0.5 * h(10), zy: (0.8 + 0.5 * h(10)) * zy, hex: YOUNG[Math.floor(h(11) * 3)], mh: -1 } : { kind: edgeRow ? 'edgeFir' : r < 3 ? 'fir' : 'firIn', q: h(8), p, yaw: h(9) * 6.283, z, zy, hex: FIR[Math.floor(h(11) * 4)], mh: -1 }; } }
      // hazel and elder by the walls, young firs on the lawns' edge
      for (let q = 0; q < 3; q++) { const h = (n) => hash(ch('firBush'), i, q * 12 + n), side = q & 1 ? VAL : MTN, o0 = start(P, i, side) - 0.9 + 2.6 * h(0), p = at(i + h(1), side, o0), z = 0.7 + 1.1 * h(2); if (h(3) > 0.4 + 0.4 * n2('firHazel', i, side * 3, 9, 1) || !p || o0 < 3 + z || slopeAt(i, side, o0) > 1.3 || !clear(P, i, side, o0, z * 0.6)) continue; yield { kind: 'dome', q: h(4), p: [p[0], p[1] - 0.15 * z, p[2]], yaw: h(5) * 6.283, z, zy: z * (0.9 + 0.6 * h(6)), hex: BROAD[Math.floor(h(7) * 4)], mh: h(8) }; } }
  }
  // The woods seen from afar: dark spires of a few facets, on the valley's sides, its ridge, and up the hill.
  function woods(i0, i1) {
    const pos = [], rgb = [], C3 = new THREE.Color(), HUE = [0x376056, 0x31564b, 0x3d695f, 0x2b4d43];
    const put = (a, b, c, k) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); rgb.push(C3.r * k, C3.g * k, C3.b * k); } };
    const spire = (p, r, H, hex, h, fine) => { C3.set(hex); const [x, y, z] = p, t = h(20) * 6.28, N = fine ? 5 : 4, ring = (R, v, a) => Array.from({ length: N }, (_, q) => { const e = t + a + (q / N) * 6.283, f = R * (0.82 + 0.34 * h(21 + q + Math.round(v * 7))); return [x + Math.cos(e) * f, y + H * v, z + Math.sin(e) * f]; }), foot = [x, y - H * 0.06, z], B = ring(r, 0.16, 0.3), tip = [x, y + H, z], D = fine ? ring(r * 0.62, 0.6, 0.8) : null;
      for (let q = 0; q < N; q++) { const g = (q + 1) % N, k = 1.06 - 0.12 * (q % 3); put(foot, B[q], B[g], 0.62); if (fine) { put(B[q], D[q], B[g], k * 0.92); put(B[g], D[q], D[g], k * 0.98); put(D[q], tip, D[g], k * 1.12); } else put(B[q], tip, B[g], k); } };
    const round = (p, r, hex, h) => { C3.set(hex); const [x, y, z] = p, t = h(20) * 6.28, N = 5, R = Array.from({ length: N }, (_, q) => { const e = t + (q / N) * 6.283, f = r * (0.84 + 0.3 * h(21 + q)); return [x + Math.cos(e) * f, y + r * 0.5, z + Math.sin(e) * f]; }), tip = [x, y + r * 1.9, z]; for (let q = 0; q < N; q++) { const g = (q + 1) % N, d = (v) => [mix(v[0], x, 0.3), y - 1.5, mix(v[2], z, 0.3)], M = (v) => [mix(v[0], x, 0.3), y + r * 1.35, mix(v[2], z, 0.3)]; put(d(R[q]), R[q], d(R[g]), 0.6); put(d(R[g]), R[q], R[g], 0.65); put(R[q], M(R[q]), R[g], 0.95); put(R[g], M(R[q]), M(R[g]), 1); put(M(R[q]), tip, M(R[g]), 1.12); } };
    const tree = (p, h, k = 1, fine = false) => (h(1) < 0.1 ? round(p, (3.2 + 1.6 * h(2)) * k, [0x7a9a48, 0x6b8d42, 0x87a551][Math.floor(h(3) * 3)], h) : spire(p, (2.7 + 1.3 * h(2)) * k, (15 + 9 * h(4)) * k, HUE[Math.floor(h(3) * 4)], h, fine));
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 1) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i), g = roadY(i), C = col(i, VAL), oV = start(P, i, VAL) + GAP * (ROWS - 0.6), oM = start(P, i, MTN) + GAP * (ROWS - 0.6);
      const bed = C[LR + 5 + NB][0], crest = C[LR + 6 + NB + FB][0] + 14; for (let r = 0, o1 = oV; r < 56 && o1 < crest; r++) { const wide = o1 > bed ? 8.4 : 5.8, every = o1 > bed ? 4 : 3; o1 += wide; if ((((i + r * 2) % every) + every) % every) continue; const h = (n) => hash(ch('firFarV'), i, r * 48 + n), o = o1 - wide * (0.5 + 0.8 * (h(0) - 0.5)); const X = i + 1.8 * (h(5) - 0.5), p = at(X, VAL, o); if (!p || real(p) < 3.5 || h(6) > 0.94 || !farFrom(i, p[0], p[2], 9)) continue; const Y = real(p); if (on(P.open, m) > 0.5 && o < C[LR + 5 + NB][0] && Y + 22 > g + 1) continue; p[1] = drop(Y - 0.6, p[2]); tree(p, h, o > bed ? 1.3 : 1, o < bed && r < 5); }
      if (i % 3 === 0) for (let r = 0; r < 30; r++) { const h = (n) => hash(ch('firFarM'), i, r * 48 + n), o = oM + 6 * (r + 0.8 * (h(0) - 0.5)); if (o > 158) break; const X = i + 1.9 * (h(5) - 0.5), p = at(X, MTN, o); if (!p || h(6) > 0.92 || !clear(P, X, MTN, o, 3)) continue; p[1] = drop(real(p) - 0.6, p[2]); tree(p, h, 1.12, r < 5); }
      if (i % 4 === 0) for (let r = 0; r < 36; r++) { const h = (n) => hash(ch('firFarT'), i, r * 48 + n), d = 143 + 11 * (r + 0.8 * (h(0) - 0.5)), p = moor.at(Math.floor(i / 4) * 4, d); if (!p || h(6) > 0.9) continue; const q = moor.at(Math.floor(i / 4) * 4 + 4, d), t = h(5), v = p.map((e, n) => mix(e, q[n], t)); v[1] = drop(real(v) - 1.5, v[2]); tree(v, h, 1.55); } }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, m = P.m(i), h = (n) => hash(ch('firDress'), i, n), rock = on(P.cut, m);
      for (let k = 0; k < 4; k++) { const side = k & 1 ? VAL : MTN, o = (side === MTN ? 1.7 : 2.3 + apron(P, m)) + 1.8 * h(k) ** 2, p = at(i + h(k + 4), side, o); if (!p || slopeAt(i, side, o) > 0.8) continue; if (h(k + 8) < 0.6) kit.bents(T, p, 0.22 + 0.3 * h(k + 12), h(k + 13) < 0.75 ? kit.tint(GRASS, id + k, 5, 0.1) : straw(kit.tint([0xc9b56c, 0xbba75f], id + k, 5, 0.1)), id + k, false); }
      for (let k = 0; k < 3; k++) { const side = k & 1 ? VAL : MTN, o = start(P, i, side) + 14 * h(k + 20), p = at(i + h(k + 24), side, o), l = 0.3 + 1 * h(k + 28) ** 3; if (h(k + 32) < 0.4 && p && slopeAt(i, side, o) < 1.2 && clear(P, i, side, o, 1)) kit.block(T, p, l * 1.3, l, l * 0.7, h(k + 36) * 6.28, kit.tint(h(k + 40) < 0.5 ? MOSS : BEDS, id + k + 4, 7, 0.1), id + k + 4, { sides: 5, sink: 0.35 }); } // (mossy stones among the trunks)
      for (let k = 0; k < 6 && rock > 0.7; k++) { const r = LR + 2 + 2 * Math.floor(h(k + 60) * K), A = col(i, MTN), D = col(i + 1, MTN), p = A[r][1].map((v, n) => mix(v, D[r][1][n], 0.5)), q = D[r][1], up = Math.max(0.15, (A[r + 1][1][1] - A[r][1][1]) * (0.1 + 0.8 * h(k + 72))), wd = 0.6 + 0.5 * h(k + 80), f = flat(i, MTN, 0), b = flat(i, MTN, 12), L = Math.hypot(b[0] - f[0], b[2] - f[2]); if (h(k + 68) > 0.75 || real(A[r + 1][1]) - roadY(i) < 0.5) continue; p[0] += ((b[0] - f[0]) / L) * wd * 0.22; p[2] += ((b[2] - f[2]) / L) * wd * 0.22; kit.block(T, [p[0], p[1] + up, p[2]], 1.2 + 1.3 * h(k + 76), wd, 0.16 + 0.26 * h(k + 84), Math.atan2(q[0] - p[0], q[2] - p[2]), bedOf((r - LR - 2) >> 1, i, id + k + 70), id + k + 60, { sink: 0.02, rough: 0.2, top: 0.9 }); } // (thin beds standing out)
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), hotels: things(P).hotels.map((q) => [Math.round(q.X * DS), q.side, q.o]) }));
  return { footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, woods, dress, jade, verge, paint, things, clear, marks, real, roadY, drop, steps, apron: (i) => { const P = planAt(i); return P ? apron(P, P.m(i)) : 0; }, bedOf, row: (i, q, side = MTN) => col(i, side)[q], start: (i, side) => start(planAt(i), i, side),
    bare: (i) => { const P = planAt(i); return !P || on(P.lawnV, P.m(i)) > 6; }, hut: (i) => { const P = planAt(i); return !!P && P.huts.some((h) => Math.abs(P.m(i) - h) < 2.6); }, wallAt: (i) => { const P = planAt(i); return P ? on(P.down, P.m(i)) : 0; }, open: (i) => { const P = planAt(i); return P ? on(P.open, P.m(i)) : 0; } };
}
