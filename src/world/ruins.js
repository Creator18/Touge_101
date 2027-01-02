import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// Greece's ruins above the olive sea (design/zones/greek-ruins.md). The road climbs to a town whose street is held out over the slope by a wall of arches, a clock
// tower on a bare crag beyond; slants down under grey and orange cliffs past a round temple on a ledge below it and six columns on a terrace above it; then through a
// round gate in an old city wall, and out among olives. Below, all the way, one silver floor of olive trees running flat to the gulf.
//
//   const delphi = createRuins({ …, coves: path.coves });      (the same calls as pillars.js)
//   things(P)    what stands on it: { homes, low, tholos, temple, treasury, floors, rows, gate, wall, towers, crag, hamlet, shrine, board }
//   cliff(i)     the great cliff over the road at sample i: { o, Y, H } or null
//
// Every column has the same rows. Sea side: the road's own, a wall, down to a ledge, over it, a slope, the plain, the beach. Land side: the road's own, three terraces
// (wall, floor), a slope to the cliff. m: metres along the road going out; o: m from its edge; Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, LR = 3, NS = 6, NB = 9, NF = 9, TB = 3, KN = 11;
export const RUIN_END = 37;
const ROCK = [0xb3aca3, 0xa39f9c, 0xbfb8ac, 0x97969a], SCAR = [0xd99a6c, 0xcc8d63, 0xe0ab80], PALE = [0xc9c1b2, 0xd3ccbd], DARK = [0x6d6a70, 0x605e66], REDWALL = [0xbd917f, 0xb08675, 0xc79d8a], GREYWALL = [0xaaa59c, 0xb7b1a5, 0x9c9890];
const EARTH = [0xc4a888, 0xb89c7e, 0xcdb394], DRY = [0xcfbf8c, 0xc4b27f, 0xdacb9b], GRASS = [0xadb27a, 0xa0a76f, 0xb9bd89], SCRUB = [0x8b9a66, 0x7d8d5b, 0x99a672], GRAVEL = [0xd8c2a8, 0xccb69d, 0xe1cdb5], PAVE = [0xc2b8a8, 0xb5ab9c, 0xcdc4b5], GROVE = [0xb5a67e, 0xa89c74, 0xc0b18a], BEACH = [0xe6dcc4, 0xdacfb6];
export const OLIVES = [0x8b9f8c, 0x7f9488, 0x98aa96], CYPRESS = [0x3d5a47, 0x36513f, 0x456550], PINE = [0x5f8a50, 0x557d49, 0x6c9858], BUSHES = [0x6f8560, 0x7d9168, 0x61785a];

// The road, laid out in one go: [what, m long or [degrees (+: to the plain), radius], the road's height at its end]
export function ruinLegs(flip, r) {
  const s = (m) => m * (0.97 + 0.06 * r());
  return layLegs([['mouth', 60, 40], ['turn0', [24, 110], 42.5], ['climb', s(215), 53], ['nose', [-58, 112], 58.5], ['turn1', [20, 130], 60.5], ['town1', s(95), 64], ['town', [58, 165], 66.5], ['town2', s(66), 66.5], ['crag', [-74, 104], 62], ['fall1', [44, 116], 58.5], ['cut1', s(88), 54.5],
    ['appr', [-40, 150], 52], ['ruins', s(176), 51], ['ruin2', [40, 190], 49.5], ['fall2', [-48, 124], 46], ['wallrun', s(112), 41.5], ['gate', s(84), 40.5], ['turn3', [54, 112], 39], ['olives', s(118), 37.5], ['last', [-20, 110], 37], ['out', s(70), 37]], flip, RUIN_END);
}
// Sea side. A flat strip beside the road (the town's walk; gravel at the ruins and the gate). The wall that holds the road up. The ledge: how far from that wall it begins, how wide it is, how far below the road, how level (1) it is. Is there a plain; how wide.
const LAY = [['town1', 0.1, 0.3], ['town1', 0.4, 2.3], ['town2', 0.7, 2.3], ['crag', 0.05, 0.3], ['appr', 0.5, 0.3], ['ruins', 0, 1.8], ['ruin2', 0.9, 1.8], ['fall2', 0.3, 0.3], ['wallrun', 0.9, 0.3], ['gate', 0.25, 10], ['gate', 0.75, 10], ['turn3', 0.1, 0.3]];
const HELD = [['mouth', 0.2, 0.5], ['climb', 0.5, 1.6], ['nose', 0.5, 2.6], ['town1', 0.2, 2.5], ['town1', 0.55, 7.4], ['town2', 0.6, 7.4], ['crag', 0.1, 2.4], ['fall1', 0.5, 1.6], ['cut1', 0.5, 2.2], ['appr', 0.5, 1.4], ['ruins', 0, 0.6], ['ruin2', 1, 0.6], ['fall2', 0.5, 2.2], ['wallrun', 0.5, 1.2], ['gate', 0.3, 0.5], ['gate', 0.7, 0.5], ['olives', 0.5, 0.6]];
const GAP = [['climb', 0.5, 9], ['town1', 0.3, 7], ['town1', 0.6, 0.4], ['town2', 0.6, 0.4], ['crag', 0.2, 8], ['appr', 0.6, 9], ['ruins', 0.05, 11], ['ruins', 0.95, 11], ['ruin2', 0.3, 9]], WIDTH = [['climb', 0.5, 12], ['town1', 0.55, 9], ['town2', 0.6, 9], ['crag', 0.2, 10], ['appr', 0.5, 12], ['ruins', 0.08, 40], ['ruins', 0.8, 40], ['ruin2', 0.2, 24], ['ruin2', 0.8, 24], ['fall2', 0.2, 10], ['wallrun', 1, 14]];
const BELOW = [['mouth', 0, 3], ['climb', 0.5, 6], ['nose', 0.5, 8], ['town1', 0.55, 7.5], ['town2', 0.6, 7.5], ['crag', 0.3, 8], ['cut1', 0.5, 6.5], ['ruins', 0.05, 8.6], ['ruins', 0.95, 8.6], ['ruin2', 0.3, 7], ['ruin2', 0.8, 6.5], ['fall2', 0.5, 6], ['gate', 0.5, 3], ['out', 0.5, 2.6]], LEVEL = [['climb', 0.3, 0.2], ['town1', 0.3, 0.2], ['town1', 0.55, 1], ['town2', 0.6, 1], ['crag', 0.15, 0.1], ['appr', 0.5, 0.1], ['ruins', 0.05, 1], ['ruin2', 0.85, 1], ['fall2', 0.3, 0.1]];
const VALLEY = [['mouth', 0.3, 0], ['turn0', 0.6, 1], ['last', 0.3, 1], ['out', 0.5, 0]], WIDE = [['mouth', 1, 60], ['climb', 0.6, 280], ['town', 0.5, 380], ['ruins', 0.5, 400], ['wallrun', 0.5, 340], ['turn3', 0.8, 230], ['last', 0.8, 60]];
// Land side: three terraces, each a wall and a floor: their heights, widths and how much the floors tip up.
const H1 = [['mouth', 0.3, 1.8], ['climb', 0.1, 1], ['climb', 0.8, 1.2], ['nose', 0.3, 5], ['nose', 0.8, 4], ['town1', 0.1, 0.8], ['town1', 0.3, 0.12], ['town2', 0.8, 0.12], ['crag', 0.25, 3], ['fall1', 0.4, 1.4], ['cut1', 0.2, 5.5], ['cut1', 0.9, 4.5], ['appr', 0.5, 2], ['ruins', 0.02, 2.1], ['ruin2', 0.6, 2.1], ['fall2', 0.3, 1.2], ['wallrun', 0.8, 1], ['gate', 0.2, 0.15], ['gate', 0.8, 0.15], ['turn3', 0.3, 1], ['out', 0.5, 1.8]];
const W1 = [['climb', 0.5, 6], ['town1', 0.1, 6], ['town1', 0.35, 15], ['town2', 0.75, 15], ['crag', 0.2, 5], ['appr', 0.6, 5], ['ruins', 0.02, 4.5], ['ruin2', 0.6, 4.5], ['fall2', 0.3, 5], ['wallrun', 0.9, 5], ['gate', 0.25, 11], ['gate', 0.75, 11], ['turn3', 0.2, 6]];
const H2 = [['climb', 0.1, 0.9], ['climb', 0.9, 0.9], ['nose', 0.3, 2.5], ['town1', 0.1, 1], ['town1', 0.35, 5.6], ['town2', 0.75, 5.6], ['crag', 0.25, 1.2], ['cut1', 0.5, 2.4], ['appr', 0.5, 1], ['ruins', 0.02, 2], ['ruin2', 0.45, 2], ['ruin2', 0.8, 0.8], ['olives', 0.5, 0.8]];
const W2 = [['climb', 0.5, 8], ['town1', 0.1, 8], ['town1', 0.35, 14], ['town2', 0.75, 14], ['crag', 0.2, 8], ['appr', 0.6, 8], ['ruins', 0.05, 30], ['ruins', 0.95, 30], ['ruin2', 0.4, 9]];
const H3 = [['climb', 0.5, 0.9], ['town1', 0.1, 0.8], ['town1', 0.35, 5.6], ['town2', 0.75, 5.6], ['crag', 0.25, 0.6], ['appr', 0.6, 0.6], ['ruins', 0.05, 3], ['ruins', 0.95, 3], ['ruin2', 0.4, 0.6], ['out', 0.5, 0.6]], W3 = [['climb', 0.5, 9], ['town1', 0.35, 14], ['town2', 0.75, 14], ['crag', 0.2, 8], ['ruins', 0.05, 16], ['ruins', 0.95, 16], ['ruin2', 0.4, 9]];
const TIP = [['climb', 0.1, 0.3], ['climb', 0.5, 0.2], ['nose', 0.5, 0.42], ['town1', 0.1, 0.3], ['town1', 0.35, 0], ['town2', 0.75, 0], ['crag', 0.25, 0.36], ['appr', 0.6, 0.34], ['ruins', 0.03, 0.01], ['ruins', 0.96, 0.01], ['ruin2', 0.5, 0.3], ['wallrun', 0.9, 0.32], ['gate', 0.25, 0.02], ['gate', 0.75, 0.02], ['turn3', 0.2, 0.26]];
const BAND = [['climb', 0.1, 0], ['nose', 0.5, 0.35], ['town', 0.3, 0.3], ['crag', 0.5, 0.5], ['cut1', 0.5, 0.9], ['ruins', 0.1, 1], ['ruins', 0.95, 1.08], ['fall2', 0.4, 0.8], ['wallrun', 0.6, 0.4], ['turn3', 0.4, 0.18], ['olives', 0.7, 0]]; // (the cliff, of its full height)
const TOWN = [['town1', 0.2, 0], ['town1', 0.38, 1], ['town2', 0.75, 1], ['crag', 0.02, 0]], OLD = [['appr', 0.8, 0], ['ruins', 0.02, 1], ['ruin2', 0.9, 1], ['fall2', 0.05, 0]], COURT = [['gate', 0.16, 0], ['gate', 0.26, 1], ['gate', 0.74, 1], ['gate', 0.84, 0]];
const TABLES = { lay: LAY, held: HELD, gap: GAP, width: WIDTH, below: BELOW, level: LEVEL, valley: VALLEY, wide: WIDE, h1: H1, w1: W1, h2: H2, w2: W2, h3: H3, w3: W3, tip: TIP, band: BAND, town: TOWN, old: OLD, court: COURT };

export function createRuins({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'ruins') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    for (const [k, L] of Object.entries(TABLES)) P[k] = L.map(([w, t, v]) => [P.at(w, t), v]);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const band = (i) => { const P = planAt(i); return P ? on(P.band, P.m(i)) * hold(i) : 0; };
  const top = (i) => 27 + 7 * n1('ruiTop', i, 110) + 16 * band(i), back = (i, d) => (30 * ease(150, 430, d) + 60 * ease(430, 860, d)) * (1 + 0.4 * n1('ruiBack', i, 210)) + 150 * band(i) * ease(150, 290, d) * (1 - 0.5 * ease(420, 800, d));

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; return side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const RISES = [7, 12, 18, 25, 33, 42, 52, 63, 75, 88, 101, 114, 127, 141], NV = 4 + LR + NS + NB + NF + 3, NM = 3 + LR + TB * 4 + RISES.length + 1, A_LEDGE = 3 + LR, A_SLOPE = A_LEDGE + NS, A_PLAIN = A_SLOPE + NB, A_SHORE = A_PLAIN + NF, FLOOR = (k) => LR + 4 + 4 * k; // (the rows where each part begins; the front of floor k)
  const lump = (i, o) => 2.2 * n2('ruiHill', i * DS, o, 38, 27) + 0.9 * n2('ruiHill2', i * DS, o, 13, 10);
  function col0(i, side) {
    const h = hold(i), Q = plain(i * 2 + (side > 0 ? 1 : 0)), P = planAt(i), g = roadY(i), m = P ? P.m(i) : 0, C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (!P) { const e = Q.at(-1)[0], n = side === VAL ? NV : NM; for (let q = 1; q < n; q++) { const o = mix(O0, e, q / (n - 1)); C.push([o, along(Q, o)]); } return C; }
    if (side === VAL) {
      const s = on(P.valley, m), ap = on(P.lay, m), w0 = on(P.held, m), L0 = on(P.gap, m), LW = on(P.width, m), LD = Math.max(w0 + 0.1, on(P.below, m)), lv = on(P.level, m), W = on(P.wide, m);
      put(1.6, g + 0.02); for (let q = 1; q <= LR; q++) put(mix(1.6, 2 + ap, q / (LR + 1)), g + 0.02); put(2 + ap, g); put(2.15 + ap + 0.08 * w0, g - w0);
      const a = C.at(-1)[0], y0 = g - w0, sea = (o) => Math.max(-5, y0 - (y0 + 1) * clamp((o - a) / (118 - a)) - Math.max(0, o - 118) * 0.06), Z = (o, Y) => put(o, mix(sea(o), Y, s)), fl = 4.9 + 0.5 * n1('ruiFloor', i, 34), y1 = g - LD, tip = (1 - lv) * 0.36;
      Z(a + L0 * 0.5, mix(y0, y1, 0.55) + 0.5 * (1 - lv) * n1('ruiBank', i, 9)); Z(a + L0, y1); for (let q = 1; q <= 3; q++) Z(a + L0 + (LW * q) / 3, y1 - (tip * LW * q) / 3); const yE = y1 - tip * LW - 1.7 * lv; Z(C.at(-1)[0] + 0.35, yE);
      const o2 = C.at(-1)[0], run = Math.max(14, (yE - fl) / (0.43 + 0.05 * n1('ruiSteep', i, 26)));
      for (let q = 1; q <= NB; q++) { const t = q / NB, o = o2 + run * t ** 1.12, u = Math.sin(Math.PI * t); Z(o, Math.min(yE - 0.1 * (o - o2), mix(yE, fl, mix(t, ease(-0.15, 1, t), 0.55)) + u * (2.4 * n2('ruiSpur', i * DS, o, 52, 44) + 0.9 * n2('ruiLump', i * DS, o, 15, 13)))); }
      const b = C.at(-1)[0]; for (let q = 1; q <= NF; q++) Z(b + (W * q) / NF, mix(fl, 1.7, q / NF) + 0.3 * n2('ruiBed', i * DS, q, 40, 1)); const z = C.at(-1)[0]; Z(z + 9, 0.8); Z(z + 15 + 2 * n1('ruiShore', i, 12), -0.9); Z(z + 60, -5);
    } else {
      const H = [P.h1, P.h2, P.h3].map((t) => on(t, m)), W = [P.w1, P.w2, P.w3].map((t) => on(t, m)), tip = on(P.tip, m), wild = clamp(tip * 4); put(1.6, g + 0.03); for (let q = 1; q <= LR; q++) put(mix(1.6, 2.1, q / (LR + 1)), g + 0.03); put(2.1, g + 0.05);
      let o = 2.1, y = g + 0.05; for (let k = 0; k < TB; k++) { const j = wild * 0.3 * n2('ruiJut', i, k * 3, 2.4, 1), hh = H[k] * (1 + 0.22 * wild * n2('ruiWallH', i, k, 7, 1)); o += 0.1 + Math.max(0, j); put(o, y); o += 0.1 + hh * mix(0.06, 0.34, wild); y += hh; put(o, y); put(o + W[k] / 2, y + (tip * W[k]) / 2); o += W[k]; y += tip * W[k]; put(o, y); o = C.at(-1)[0]; }
      const e = C.at(-1)[0], y0 = y, Y140 = real(moor.at(i, 140)); for (const [q, x] of RISES.entries()) { const oo = Math.max(e + 1.5 * (q + 1), x), t = (oo - e) / (160 - e); put(oo, mix(y0, Y140, mix(t, ease(-0.3, 1.1, t), 0.5)) + ease(0, 12, oo - e) * ease(160, 136, oo) * lump(i, oo)); }
      C.push([160, moor.at(i, 140)]);
    }
    if (C.length !== (side === VAL ? NV : NM)) throw new Error(`ruin rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (k) => { const C = col(k, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = C.length - 1; k > 3; k--) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; }; // (the water's edge, beyond the ridge)
  const floorO = (i, k) => col(Math.round(i), MTN)[FLOOR(k)][0], ledgeO = (i) => { const C = col(Math.round(i), VAL); return [C[A_LEDGE + 2][0], C[A_LEDGE + 5][0]]; }, plainO = (i) => { const C = col(Math.round(i), VAL); return [C[A_PLAIN][0], C[A_SHORE][0]]; };

  // ---- the great cliff: a curtain of rock that stands on the slope over the road, its top running back into the mountain. One dark cleft splits it. ----
  const cliff = memo(8000, (i) => { const P = planAt(i); if (!P) return null; const b = on(P.band, P.m(i)) * hold(i); if (b < 0.02) return null; const c = Math.exp(-(((P.m(i) - P.at('ruins', 0.58)) / 11) ** 2)), o = 116 + 11 * n1('ruiFoot', i, 31) + 5 * n1('ruiFoot2', i, 9) + 34 * c; const p = at(i, MTN, Math.min(o, 158)); return p && { o, Y: real(p) - 7, H: 158 * b * (1 + 0.2 * n1('ruiCrest', i, 46) + 0.09 * n1('ruiCrest2', i, 11)) * (1 - 0.3 * c), c }; });
  const cliffAt = memo(40000, (key) => { const i = Math.floor(key / 32), k = key - i * 32, c = cliff(i); if (!c) return null; const u = Math.min(1, k / KN), y = c.H * u, big = clamp(c.H / 60), rib = big * (7 * Math.abs(n2('ruiRib', i * DS, y, 26, 190)) + 3.2 * n2('ruiRib2', i * DS, y, 11, 34)), step = big * 2.6 * n2('ruiBedK', i * DS * 0.2, k * 3, 17, 1); let o = c.o + 0.15 * y - rib + step, Y = c.Y + y; if (k > KN) { const q = k - KN; o += [0, 26, 62, 130][q]; Y += [0, 5, 3, -34][q] + 4 * n2('ruiTopY', i, q, 9, 1) * (q < 3 ? 1 : 0); } const p = o > 158 ? moor.at(i, o - 20) : flat(i, MTN, o); return p && [p[0], drop(Y, p[2]), p[2]]; });

  // ---- colour ----
  const pick = (L, v) => L[Math.min(L.length - 1, Math.floor(v * L.length))];
  const tint = (L, a, b, by = 0.06) => new THREE.Color(pick(L, hash(ch('pilHue'), a, b))).multiplyScalar(1 - by / 2 + by * hash(ch('pilTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  const open = (x, z, id, light = 0) => { const v = n2('ruiOpenA', x, z, 15, 15) + 0.45 * n2('ruiOpenB', x, z, 5, 5) + light; return v > 0.35 ? field(DRY, 'ruiDry', x, z, 9, id) : v > -0.2 ? field(GRASS, 'ruiGrass', x, z, 9, id) : v > -0.62 ? field(SCRUB, 'ruiScrub', x, z, 7, id) : field(EARTH, 'ruiEarth', x, z, 7, id); };
  const bare = (x, y, id) => field(n2('ruiSkin', x, y, 9, 7) > 0.28 ? SCAR : ROCK, 'ruiRock', x, y, 7, id);
  function hue(P, i, side, r, o, p, fl, id) {
    const m = P.m(i), town = on(P.town, m) > 0.5, old = on(P.old, m) > 0.5, court = on(P.court, m) > 0.5; if (r < 1) return field(town ? PAVE : GRAVEL, 'ruiGrit', p[0], p[2], 6, id);
    if (side === VAL) {
      if (r < LR + 2) return town ? tint(PAVE, id, 1, 0.07) : old || court ? field(GRAVEL, 'ruiGrit', p[0], p[2], 8, id) : open(p[0], p[2], id, 0.3); if (r === LR + 2) return tint(GREYWALL, id, 2, 0.08);
      if (r < A_LEDGE + 2) return town ? field(GRAVEL, 'ruiGrit', p[0], p[2], 6, id) : open(p[0], p[2], id, 0.1); if (r < A_LEDGE + 5) return town ? field(PAVE, 'ruiLane', p[0], p[2], 7, id) : old ? (n2('ruiPath', p[0], p[2], 12, 12) > -0.25 ? field(GRAVEL, 'ruiGrit', p[0], p[2], 7, id) : open(p[0], p[2], id, 0.4)) : open(p[0], p[2], id, 0.15);
      if (r === A_LEDGE + 5) return town || old ? tint(GREYWALL, id, 2, 0.1) : open(p[0], p[2], id); if (r < A_PLAIN) return fl < 0.74 ? bare(p[0], real(p), id) : open(p[0], p[2], id, -0.1);
      return r < A_SHORE ? field(GROVE, 'ruiGrove', p[0], p[2], 24, id) : field(BEACH, 'ruiBeach', p[0], p[2], 9, id);
    }
    if (r < LR + 2) return town ? tint(PAVE, id, 1, 0.07) : field(GRAVEL, 'ruiGrit', p[0], p[2], 6, id); const k = Math.floor((r - LR - 2) / 4), q = (r - LR - 2) % 4;
    if (k < TB) { if (q === 1) return old ? tint(k === 1 ? GREYWALL : REDWALL, id, 2, 0.08) : town || court ? tint(GREYWALL, id, 2, 0.08) : on([P.h1, P.h2, P.h3][k], m) > 2 ? bare(p[0] + p[2], real(p) * 2, id) : field(EARTH, 'ruiEarth', p[0], p[2], 5, id); if (town) return k ? field(GRAVEL, 'ruiGrit', p[0], p[2], 8, id) : tint(PAVE, id, 1, 0.07); if (old || court) return n2('ruiPath', p[0], p[2], 11, 11) > (k === 1 ? -0.4 : 0) ? field(GRAVEL, 'ruiGrit', p[0], p[2], 7, id) : open(p[0], p[2], id, 0.5); return open(p[0], p[2], id, 0.15); }
    return fl < 0.66 ? bare(p[0], real(p), id) : open(p[0], p[2], id, o > 95 ? -0.5 : -0.05);
  }
  const paint = (p, fl, id) => (fl < 0.62 ? field(ROCK, 'ruiRock', p[0], p[2], 9, id) : field(SCRUB, 'ruiScrub', p[0], p[2], 22, id));
  const verge = (i, side, k, c) => { const P = planAt(i); if (!P || !own(i)) return c; const v = hash(ch('ruiVerge'), i >> 1, k + side * 8); return on(P.town, P.m(i)) > 0.5 ? tint(PAVE, i >> 1, k + 20 + side, 0.06) : v < 0.55 ? tint(GRAVEL, i >> 1, k + 20 + side, 0.06) : v < 0.85 ? tint(EARTH, i >> 1, k + 40 + side, 0.06) : tint(GRASS, i >> 1, k + 60 + side, 0.06); };

  const groundY = (X, side, o) => { if (side === MTN && o > 158) { const p = moor.at(Math.round(X), o - 20); return p ? real(p) : null; } const p = at(X, side, Math.max(O0, o)); return p && real(p); };
  const spot = (X, side, o) => { if (side === MTN && o > 158) return moor.at(Math.round(X), o - 20); return at(X, side, o); };
  // A place at o from the road's edge, facing the road: n the way its front looks, t to the right as seen from the front.
  const stand = (X, side, o) => { const a = spot(X, side, o), b = spot(X, side, Math.max(O0, o - 3)); if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; return { X, side, o, x: a[0], z: a[2], Y: real(a), n, t: [n[1], -n[0]] }; };
  // ---- what stands on the land ----
  const hits = (a, b, gap = 0.6) => { for (const u of [a.t, a.n, b.t, b.n]) { const span = (e) => { const q = e.x * u[0] + e.z * u[1], r = (Math.abs(e.t[0] * u[0] + e.t[1] * u[1]) * (e.W + gap)) / 2 + (Math.abs(e.n[0] * u[0] + e.n[1] * u[1]) * (e.D + gap)) / 2; return [q - r, q + r]; }, [p, q] = span(a), [r, s] = span(b); if (q < r || s < p) return false; } return true; };
  const turnTo = (s, a) => { const c = Math.cos(a), d = Math.sin(a), n = [s.n[0] * c - s.n[1] * d, s.n[0] * d + s.n[1] * c]; return { ...s, n, t: [n[1], -n[0]] }; };
  // Sets a long thing square to its terrace and not to one point of it: turned along the floor's own line under it, then moved back until no part of its front
  // (half as wide as hw, hd before its middle) comes over the line given, metres from the road's edge. Beyond NEAR the land runs straight across, the road does not.
  const seat = (s, hw, hd, line) => { if (!s) return s; const a = spot(s.X - hw / DS, s.side, s.o), b = spot(s.X + hw / DS, s.side, s.o); if (!a || !b) return s; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, d = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], f = -d[1] * s.n[0] + d[0] * s.n[1] < 0 ? -1 : 1, n = [-d[1] * f, d[0] * f], t = [n[1], -n[0]], R = Math.ceil(hw / DS) + 3; let need = 0;
    for (let j = -R; j <= R; j++) { const p = spot(s.X + j, s.side, line(s.X + j)); if (!p) continue; const u = (p[0] - s.x) * t[0] + (p[2] - s.z) * t[1], w = (p[0] - s.x) * n[0] + (p[2] - s.z) * n[1]; if (Math.abs(u) < hw + 0.5) need = Math.max(need, hd - w); } return { ...s, n, t, x: s.x - n[0] * need, z: s.z - n[1] * need, back: need }; };
  function things(P) {
    if (P.T) return P.T; const T = (P.T = { homes: [], cars: [], planes: [], low: [], hamlet: [], floors: [], rows: [], towers: [], keep: [] }), X = (leg, t) => P.X(P.at(leg, t)), h = (n) => hash(ch('ruiThing'), P.st, n), keep = (s, r) => { if (s) T.keep.push([s.x, s.z, r]); return s; };
    const mid = (x, k, d) => stand(x, MTN, floorO(x, k) + d);
    // the town: three rows up the hill on their terraces, the street's own row first
    for (let k = 0; k < 3; k++) { const m0 = P.at('town1', 0.42), m1 = P.at('town2', 0.72); for (let m = m0 + 5 * h(10 + k), q = 0; m < m1; q++) { const v = (n) => h(100 + k * 400 + q * 8 + n), W = 9 + 4 * v(0), D = 8.6 + 1.6 * v(1), x = P.X(m + W / 2); m += W + (v(2) < 0.16 ? 5.5 : 1.9 + 1.2 * v(3)); const s = seat(mid(x, k, (k ? 1.6 : 2.6) + D / 2), W / 2, D / 2, (i) => floorO(i, k) + (k ? 1.4 : 2.4)); if (!s) continue; const e = { ...s, W, D, k: k * 100 + q, row: k, floors: k === 0 ? (v(4) < 0.55 ? 3 : 2) : 2 + (v(4) < 0.4 ? 1 : 0), q: v(5), foot: 1.2 }; if (!T.homes.some((b) => hits(e, b, 1.7))) T.homes.push(e); } }
    // at the kerb: round planes and parked cars
    for (let m = P.at('town1', 0.44), q = 0; m < P.at('town2', 0.7); m += 6.4, q++) { const x = P.X(m), plane = q % 4 === 1, s = stand(x, MTN, plane ? 3.0 : 3.1); if (!s) continue; if (plane) T.planes.push({ ...s, k: q }); else if (h(1800 + q) < 0.5) T.cars.push({ ...s, k: q, turn: (h(1900 + q) < 0.5 ? 1 : -1) * Math.PI / 2 }); }
    // below the arches: a lane, houses beyond it, their roofs under the street
    { const m0 = P.at('town1', 0.5), m1 = P.at('crag', 0.1); let q = 0; for (let r = 0; r < 4; r++) for (let m = m0; m < m1; m += 14.5) { q++; const v = (n) => h(2000 + q * 8 + n); if (v(0) > 0.78) continue; const x = P.X(m + 4 * v(1)), o = ledgeO(x)[1] + 5 + 17 * r + 4 * v(2), s = stand(x, VAL, o); if (!s) continue; const e = { ...turnTo(s, Math.PI + 0.3 * (v(3) - 0.5)), W: 9 + 3 * v(4), D: 8 + 1.5 * v(5), k: 500 + q, row: 4, floors: 2, q: v(6) }; if (!pad(e, x) || e.foot > 8 || T.low.some((b) => hits(e, b, 2))) continue; T.low.push(e); } }
    // the crag with the clock tower, out from the end of the town's bend
    { const x = X('crag', 0.42), s = stand(x, VAL, 46); if (s) T.crag = keep({ ...s, top: roadY(Math.round(x)) + 5, R: 15 }, 17); }
    // the ruins: a round temple on the ledge below, a great floor with six columns on the middle terrace, a treasury on the highest
    { const x = X('ruins', 0.44), L = ledgeO(x), s = stand(x, VAL, L[0] + 15); if (s) T.tholos = keep(s, 12); for (const [t, d, a] of [[0.16, 20, 0.2], [0.72, 22, -0.1]]) { const y = X('ruins', t), f = stand(y, VAL, ledgeO(y)[0] + d); if (f) T.floors.push(keep({ ...turnTo(f, a), W: 21, D: 12, k: T.floors.length }, 13)); }
      for (let q = 0; q < 9; q++) { const y = X('ruins', 0.29 + 0.035 * q), f = stand(y, VAL, ledgeO(y)[0] + (q % 3 === 1 ? 32 : 2.5)); if (f && Math.hypot(f.x - s?.x, f.z - s?.z) > 12) T.rows.push({ ...f, k: q }); } }
    { const x = X('ruins', 0.42); T.temple = keep(seat(mid(x, 1, 13.2), 29, 11.6, (i) => floorO(i, 1) + 1.2), 24); if (T.temple) { const S2 = T.temple; for (const g of [-20, 20]) T.keep.push([S2.x + S2.t[0] * g, S2.z + S2.t[1] * g, 17]); } T.treasury = keep(seat(mid(X('ruins', 0.86), 2, 8), 4.2, 5.7, (i) => floorO(i, 2) + 1), 9); }
    { const x = X('ruin2', 0.5), f = stand(x, VAL, ledgeO(x)[0] + 11); if (f) T.floors.push(keep({ ...f, W: 24, D: 11, k: 7 }, 14)); }
    // the city wall down the hill to the round gate the road goes through
    { const x = X('gate', 0.5), a = spot(x, MTN, 2), b = spot(x, VAL, 2); if (a && b) { const l = Math.hypot(a[0] - b[0], a[2] - b[2]), n = [(a[0] - b[0]) / l, (a[2] - b[2]) / l]; T.gate = { X: x, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, Y: roadY(Math.round(x)), n, t: [n[1], -n[0]], R: 14.5, k: P.st }; }
      const away = P.u, line = (side, L) => L.map(([m, o]) => [x - (away * m) / DS, side, o]); T.wall = [line(MTN, [[0, 10], [22, 34], [52, 62], [84, 92], [112, 122], [134, 150]]), line(VAL, [[0, 10], [-12, 30], [-16, 52], [-10, 76]])];
      for (const [m, o] of [[40, 51], [92, 100]]) { const s = stand(x - (away * m) / DS, MTN, o); if (s) T.towers.push(keep({ ...s, k: T.towers.length }, 7)); } }
    // a small red town where the slope meets the olives
    { let q = 0; for (let r = 0; r < 4; r++) for (let m = P.at('ruin2', 0.6); m < P.at('wallrun', 0.3); m += 15) { q++; const v = (n) => h(5000 + q * 8 + n); if (v(0) > 0.72) continue; const x = P.X(m + 7 * v(1)), o = plainO(x)[0] - 34 + 16 * r + 6 * v(2), s = stand(x, VAL, o); if (!s) continue; const e = { ...turnTo(s, Math.PI + 0.9 * (v(3) - 0.5)), W: 9 + 3 * v(4), D: 7.6 + 1.5 * v(5), k: 900 + q, row: 5, floors: v(6) < 0.4 ? 1 : 2, q: v(7) }; if (!pad(e, x) || e.foot > 6 || T.hamlet.some((b) => hits(e, b, 1.5))) continue; T.hamlet.push(e); } }
    T.shrine = stand(X('cut1', 0.5), VAL, 1.75); T.board = stand(X('appr', 0.7), MTN, 1.9); return T;
  }
  // A level pad under a house on a slope: its floor three parts up the fall of the ground under it; foot: how far its walls go down.
  function pad(e, X) { const G = []; for (const u of [-e.W / 2 - 1, e.W / 2 + 1]) for (const w of [-e.D / 2 - 1, e.D / 2 + 1.5]) { const y = landY(X, e.x + e.t[0] * u + e.n[0] * w, e.z + e.t[1] * u + e.n[1] * w); if (y === null) return false; G.push(y); } e.Y = Math.max(...G) - 0.2 * (Math.max(...G) - Math.min(...G)) + 0.1; e.foot = e.Y - Math.min(...G) + 0.6; return true; }
  // The land (real m) under a point of the plan on the bowl's side, near X (past the road's own few metres it runs straight across the coast).
  function landY(X, x, z) { let i = Math.round(X); const f = (j) => landPt(j, VAL, base(j, VAL) + 40, 0); for (let q = 0; q < 60; q++) { if (!own(i) || !own(i + 1)) return null; const p = f(i), e = f(i + 1); if (z < p[2]) i--; else if (z >= e[2]) i++; else { const t = (z - p[2]) / (e[2] - p[2]), p0 = at(i + t, VAL, 40 + (x - mix(p[0], e[0], t)) * VAL); return p0 && real(p0); } } return null; }
  const farFrom = (X, x, z, r) => { const i = Math.round(X); for (let q = -90; q <= 90; q++) { const s = S(i + q); if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return false; } return true; };
  const clear = (P, x, z, r) => { const T = things(P); for (const [a, b, q] of T.keep) if (Math.abs(b - z) < q + r && Math.hypot(a - x, b - z) < q + r) return false; for (const L of [T.homes, T.low, T.hamlet]) for (const e of L) if (Math.abs(e.z - z) < 9 + r && Math.hypot(e.x - x, e.z - z) < 7.4 + r) return false; if (T.gate && Math.hypot(T.gate.x - x, T.gate.z - z) < 19 + r) return false; for (const s of wallPath(P)) if (Math.hypot(s[0] - x, s[2] - z) < 2.6 + r) return false; return true; };
  // The city wall's line as points on the land, 6 m apart: [x, real y, z, which arm, m along it]
  function wallPath(P) { const T = things(P); if (T.path) return T.path; const L = (T.path = []); if (!T.gate) return L; for (const [a, arm] of T.wall.entries()) { let run = 0, last = null; for (let k = 0; k + 1 < arm.length; k++) { const [X0, side, o0] = arm[k], [X1, , o1] = arm[k + 1], n = Math.max(1, Math.round(Math.hypot((X1 - X0) * DS, o1 - o0) / 5)); for (let q = k ? 1 : 0; q <= n; q++) { const p = spot(mix(X0, X1, q / n), side, mix(o0, o1, q / n)); if (!p) continue; if (last) run += Math.hypot(p[0] - last[0], p[2] - last[2]); last = p; L.push([p[0], real(p), p[2], a, run]); } } } return L; }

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
      // the cliff: upright slabs of grey, orange where pieces fell, dark in its cracks, bushes on the ledges
      if (cliff(i) && cliff(i + CELL)) { const A = Array.from({ length: KN + 4 }, (_, k) => cliffAt(i * 32 + k)), Z = Array.from({ length: KN + 4 }, (_, k) => cliffAt((i + CELL) * 32 + k)), c0 = cliff(i), q0 = i / CELL;
        for (let k = 0; k + 1 < A.length; k++) { const a = A[k], b = Z[k], d = A[k + 1], e = Z[k + 1]; if (!a || !b || !d || !e) continue; const x = i * DS, y = (k / KN) * c0.H, slab = Math.floor((x + 9 * n2('ruiSlabW', x, y, 40, 60)) / 13), dark = c0.c > 0.45 || n2('ruiCrack', x, y * 0.3, 8, 60) > 0.6, scar = n2('ruiScar', x, y, 46, 38) + 0.25 * n2('ruiScar2', x, y, 17, 22) > 0.5, col1 = (n) => (k >= KN ? open(a[0], a[2], q0 * 64 + k + n, -0.2) : dark ? tint(DARK, slab, k >> 2, 0.05) : scar ? tint(SCAR, slab, k >> 2, 0.05) : tint(n2('ruiPaleC', x, y, 30, 60) > 0.35 ? PALE : ROCK, slab, k >> 3, 0.05).multiplyScalar(n ? 0.985 : 1)), low = [flat(i, MTN, 20)[0], a[1] + (k >= KN ? 400 : 0), a[2]];
          if (k > 0 && k < KN && hash(ch('ruiClump'), q0, k) < 0.2) { const h = (n) => hash(ch('ruiClump'), q0 * 16 + k, n + 2), t = h(0), v = h(1), c = [0, 1, 2].map((n) => mix(mix(a[n], b[n], t), mix(d[n], e[n], t), v)), r = 1.2 + 2 * h(2), up = (Y) => drop(real(c) + Y, c[2]), R0 = Array.from({ length: 5 }, (_, n) => { const g = (n / 5) * TAU, f = r * (0.8 + 0.4 * h(3 + n)); return [c[0] + Math.cos(g) * f, up(-0.6 * r), c[2] + Math.sin(g) * f]; }), R1 = R0.map((q) => [mix(q[0], c[0], 0.3), up(0.4 * r), mix(q[2], c[2], 0.3)]), tip = [c[0], up(r), c[2]], g = pick(BUSHES, h(9)), sh = (f) => new THREE.Color(g).multiplyScalar(f), mid = [c[0], up(-0.2 * r), c[2]]; for (let n = 0; n < 5; n++) { const m = (n + 1) % 5; T.tri(R0[n], R0[m], R1[m], sh(0.84), mid, -1); T.tri(R0[n], R1[m], R1[n], sh(0.92), mid, -1); T.tri(R1[n], R1[m], tip, sh(1.1), mid, -1); } }
          if ((q0 + k) & 1) { T.tri(a, b, e, col1(0), low); T.tri(a, e, d, col1(1), low); } else { T.tri(a, b, d, col1(0), low); T.tri(b, e, d, col1(1), low); } } yield; }
      if ((i / CELL) % 2 === 1) yield;
    }
  }
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null || hold(i) < 0.3) return null; const W = 26 + 8 * n1('pilJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }


  // ---- plants: olives everywhere, cypresses in files, pines between the ruins and the cliff, scrub ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 0.8)), b = at(X, side, o + 0.8); return a && b ? Math.abs(real(b) - real(a)) / 1.6 : 9; };
  const wallLow = (P, i) => 2.4 + on(P.lay, P.m(i));
  function* trees(i0, i1) {
    for (const P of near(i0, i1)) for (const s of things(P).planes) if (s.X >= i0 && s.X < i1) { const h = (n) => hash(ch('ruiPlane'), P.st, s.k * 8 + n); yield { kind: 'plain', q: h(0), p: [s.x, drop(s.Y, s.z), s.z], yaw: h(1) * TAU, z: 0.32 + 0.04 * h(2), zy: 0.34 + 0.04 * h(3), hex: pick([0x7fa653, 0x74994c, 0x8bb05d], h(4)), mh: h(5) }; }
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.35) continue; const P = plan(i), g = roadY(i), m = P.m(i), town = on(P.town, m), old = on(P.old, m), court = on(P.court, m);
      for (const side of [MTN, VAL]) { const o0 = side === VAL ? wallLow(P, i) + 3 : 5.2, N = side === VAL ? 11 : 15;
        for (let r = 0; r < N; r++) { if ((((i + r * 2) % 4) + 4) % 4) continue; const h = (n) => hash(ch('ruiTree'), i * 2 + (side > 0 ? 1 : 0), r * 16 + n), o = o0 + 6.4 * (r + 0.7 * (h(0) - 0.5) + (r ? 0 : 0.3)), X = i + 1.8 * (h(1) - 0.5), p = at(X, side, o); if (!p || !own(Math.floor(X))) continue; if (slopeAt(X, side, o) > 1 || !clear(P, p[0], p[2], 2.4) || !farFrom(i, p[0], p[2], 8.2)) continue;
          const wood = n2('ruiWood', p[0], p[2], 34, 34), v = h(2), deep = ease(38, 90, o); let kind, z = 0.8 + 0.35 * h(4);
          if (town > 0.3) { if (side === MTN ? o < 47 && v > 0.1 : v > 0.3) continue; kind = h(3) < 0.55 ? 'cypress' : 'olive'; } else if (old > 0.5 && side === MTN) { if (v > (o < 48 ? 0.16 : 0.62)) continue; kind = h(3) < 0.34 ? 'cypress' : o > 45 ? (h(3) < 0.75 ? 'aleppo' : 'olive') : 'olive'; } else if (old > 0.5) { const L = ledgeO(i); if (v > (o < L[0] - 2 ? 0.12 : o < L[1] ? 0.3 : 0.7)) continue; kind = h(3) < 0.14 && o > L[0] ? 'cypress' : 'olive'; }
          else { if (v > 0.56 + 0.5 * wood - (side === MTN ? 0.2 * deep : 0)) continue; kind = h(3) < 0.1 ? 'cypress' : h(3) < (side === MTN ? 0.14 + 0.5 * deep : 0.16) ? 'aleppo' : h(3) < 0.72 ? 'olive' : 'dome'; }
          const H = { olive: 5.6, cypress: 11, aleppo: 12, dome: 2 }[kind] * z, Y = real(p); if (side === VAL && o < 60 && Y + H > g + (kind === 'cypress' && h(6) < 0.25 ? 7 : 1)) { if (Y + 1.6 > g + 0.4) continue; kind = 'dome'; z = 0.7 + 0.6 * h(7); } if (kind === 'aleppo') z *= 0.72;
          yield { kind, q: h(8), p: [p[0], p[1] - (kind === 'dome' ? 0.15 : 0), p[2]], yaw: h(9) * TAU, z, zy: z * (0.94 + 0.2 * h(10)), hex: pick({ olive: OLIVES, cypress: CYPRESS, aleppo: PINE, dome: BUSHES }[kind], h(11)), mh: -1 }; } }
      for (let q = 0; q < 2; q++) { const h = (n) => hash(ch('ruiBush1'), i, q * 12 + n), side = q & 1 ? VAL : MTN, o = (side === VAL ? wallLow(P, i) + 1 : 3.4) + 3.5 * h(0), p = at(i + h(1), side, o), z = 0.45 + 0.8 * h(2); if (town > 0.1 || court > 0.1 || h(3) > (old > 0.5 ? 0.15 : 0.4) || !p || o < 2.6 + z || slopeAt(i, side, o) > 1.3 || !clear(P, p[0], p[2], z * 0.6)) continue; yield { kind: 'dome', q: h(4), p: [p[0], p[1] - 0.15 * z, p[2]], yaw: h(5) * TAU, z, zy: z * (0.8 + 0.4 * h(6)), hex: pick(BUSHES, h(7)), mh: -1 }; } }
  }
  // From afar: the plain's olives, one even silver pattern of round heads down to the shore; scrub and olives on the slopes.
  function woods(i0, i1) {
    const pos = [], rgb = [], C3 = new THREE.Color(), SILVER = [0x7f9a98, 0x8aa39e, 0x748f90, 0x93aaa2], LOW = [0x71886f, 0x7f947a, 0x667d68], N = 5;
    const put = (a, b, c, k) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); rgb.push(C3.r * k, C3.g * k, C3.b * k); } };
    const head = (p, r, H, hex, h) => { C3.set(hex); const [x, , z] = p, Y = real(p) - 0.3, t = h(20) * TAU, ring = (f, v, e) => Array.from({ length: N }, (_, q) => { const a = t + e + (q / N) * TAU, k = r * f * (0.84 + 0.32 * h(21 + q + Math.round(v * 9))); return [x + Math.cos(a) * k, drop(Y + H * v, z), z + Math.sin(a) * k]; }), B = ring(1, 0.1, 0), D = ring(0.7, 0.74, 0.4), tip = [x, drop(Y + H, z), z]; for (let q = 0; q < N; q++) { const g = (q + 1) % N, k = 1.04 - 0.1 * (q % 3); put(B[q], D[q], B[g], k * 0.84); put(B[g], D[q], D[g], k * 0.94); put(D[q], tip, D[g], k * 1.14); } };
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 1) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i), town = on(P.town, m), [b, z] = plainO(i), slope0 = wallLow(P, i) + 3 + 6.4 * 11;
      // the slope between: scrub, thinner on the rock
      if (i % 3 === 0) for (let o = slope0, r = 0; o < b; r++) { const h = (n) => hash(ch('ruiFarS'), i, r * 48 + n); o += 5.6 + 3 * h(0); const p = at(i + 2 * h(1), VAL, o); if (!p || h(2) > 0.5 + 0.5 * n2('ruiWood', p[0], p[2], 34, 34) || !clear(P, p[0], p[2], 2)) continue; const ol = h(3) < 0.5; head(p, ol ? 2.4 + 0.7 * h(4) : 1.3 + 1.3 * h(4), ol ? 4.4 + h(5) : 1.3 + h(5), pick(ol ? SILVER : LOW, h(6)), h); }
      // the plain: rows 8 m apart
      if (i % 4 === 0) for (let r = 0, o = b + 2; o < z - 7; r++, o += 8.2) { const h = (n) => hash(ch('ruiFarP'), i, r * 48 + n), q = o + 2.4 * (h(0) - 0.5), p = at(i + (r & 1 ? 2 : 0) + 1.2 * (h(1) - 0.5), VAL, q); if (!p || h(2) > 0.95 || real(p) < 1.2 || !clear(P, p[0], p[2], 2)) continue; if (Math.abs(q - b - 0.46 * (z - b)) < 5) continue; const cyp = h(3) < 0.012; head(p, cyp ? 1.5 : 3.5 + 0.8 * h(4), cyp ? 11 : 4.6 + 1.1 * h(5), cyp ? 0x45605a : pick(SILVER, clamp(0.5 + 0.45 * n2('ruiGroveT', p[0], p[2], 60, 60) + 0.3 * (h(6) - 0.5), 0, 0.99)), h); }
      // the hill over the road, to the cliff's foot and past its ends
      if (i % 3 === 0) { const c = cliff(i), end = c && c.H > 12 ? c.o - 2 : 158; for (let o = 100, r = 0; o < end; r++) { const h = (n) => hash(ch('ruiFarM'), i, r * 48 + n); o += 5.5 + 3 * h(0); const p = at(i + 2 * h(1), MTN, Math.min(157, o)); if (!p || h(2) > 0.72 || !clear(P, p[0], p[2], 2) || !farFrom(i, p[0], p[2], 10)) continue; head(p, 1.6 + 1.9 * h(4), 2 + 2.6 * h(5), pick(LOW, h(6)), h); } } void town; }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, m = P.m(i), h = (n) => hash(ch('ruiDress'), i, n); if (on(P.town, m) > 0.1) continue;
      for (let k = 0; k < 4; k++) { const side = k & 1 ? VAL : MTN, o = (side === MTN ? 2.3 : 2.5 + on(P.lay, m)) + 2.5 * h(k) ** 2, p = at(i + h(k + 4), side, o); if (!p || slopeAt(i, side, o) > 0.8 || h(k + 8) > 0.5) continue; kit.bents(T, p, 0.24 + 0.3 * h(k + 12), h(k + 13) < 0.3 ? kit.tint(GRASS, id + k, 5, 0.1) : straw(kit.tint(DRY, id + k, 5, 0.1)), id + k, false); }
      for (let k = 0; k < 4; k++) { const side = k & 1 ? VAL : MTN, o = 6 + 60 * h(k + 20), p = at(i + h(k + 24), side, o), l = 0.3 + 1.9 * h(k + 28) ** 4; if (h(k + 32) < (on(P.old, m) > 0.5 && o < 50 ? 0.1 : 0.42) && p && slopeAt(i, side, o) < 1.2 && clear(P, p[0], p[2], l) && farFrom(i, p[0], p[2], 7 + l * 1.5)) kit.block(T, p, l * 1.3, l, l * 0.8, h(k + 36) * 6.28, kit.tint(h(k + 40) < 0.8 ? ROCK : SCAR, id + k, 6, 0.08), id + k + 8); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => { const T = things(P); return { m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), homes: T.homes.length, low: T.low.length, hamlet: T.hamlet.length, things: Object.fromEntries(['crag', 'tholos', 'temple', 'treasury', 'gate', 'shrine', 'board'].map((k) => [k, T[k] && Math.round(T[k].X * DS)])) }; });
  const val = (k) => (i) => { const P = planAt(i); return P ? on(P[k], P.m(i)) : 0; };
  return { footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, woods, dress, jade, verge, paint, things, clear, marks, real, roadY, drop, wallPath, floorO, ledgeO, cliff, lay: val('lay'), held: val('held'), town: val('town'), old: val('old'), court: val('court'), heights: (i, k) => val(['h1', 'h2', 'h3'][k])(i), FLOOR, col };
}
