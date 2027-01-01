import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// Greece's tower coast (design/zones/greek-towers.md). A bare grey mountain falls to a dark sea. The road climbs along it between dry stone walls, past a lone broken
// tower on a knoll and through a small village on a neck; it goes round the head of a bay with a little harbour far below, the great village whole in view on its spur
// across the water; then round that spur, its towers standing straight over the road; and out along the bare headland past a lighthouse.
//
//   const mani = createMani({ …, coves: path.coves, red: () => red });      as rim.js (from which its net of columns comes)
//   mani.own(i), ground(i, side, o), edge(i), top(i), back(i, d), at(X, side, o), plan(i)
//   mani.things(P)       what stands on it: { homes, church, chapel, shrines, light, quay, poles }
//   yield* mani.build(i0, i1, T), mani.trees(i0, i1), mani.dress(i0, i1, T, kit), mani.marks(i0, i1);   mani.growth(i0, i1)
//
// On the sea side the land falls from the road, or at the spur rises to a crown first (FALL below 0), then goes down to the sea; on the land side terraces with broken
// walls, a slope, and here and there a long grey cliff over it all (BAND). m: metres along the road going out; o: m from its edge; Y: real m above the sea.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, DATUM = 92.6, RISE = 1.7, LIP = 0.1, BED = 6.2, UP = 60, yM = (n) => DATUM - n * RISE;
export const MANI_END = 37;
const ROCK = [0xb3b2b6, 0xa4a5ae, 0xc2bfbb, 0x999ba6], RUST = [0xc68f62, 0xb97f55, 0xcf9f74], PALE = [0xd9d4c9, 0xcdc8bf, 0xe3ded3], WET = [0x4a4650, 0x555059, 0x403d47], CLEFT = [0x6d6b78, 0x787685];
const DRY = [0xcbb36e, 0xbfa866, 0xd6c181], EARTH = [0xb89f7c, 0xab9270, 0xc4ad8b], SCRUB = [0x8b8d62, 0x7f8459, 0x979668, 0x74794f], STONES = [0xc9c6c0, 0xb9b8ba, 0xd6d2c9];
export const RUBBLE = [0xbdbab6, 0xcbc6be, 0xaeadb0, 0xd6d0c5], WARM_STONE = [0xdcbf9f, 0xd2ab94, 0xd9b795], COLD_STONE = [0xbdbcb8, 0xa9acb4, 0xc6c2ba];

// The road, laid out in one go: [what, m long or [degrees (+: to the water), radius], the road's height at its end]
export function maniLegs(flip, r) {
  const s = (m) => m * (0.96 + 0.08 * r());
  return layLegs([['mouth', 60, 38.5], ['turn0', [24, 90], 41], ['walls1', s(165), 51], ['knoll', [-54, 84], 55.5], ['turn1', [50, 92], 60], ['neck', s(125), 64.5], ['turn2', [-66, 78], 64.5], ['bay1', [50, 118], 58], ['bay2', [48, 124], 55.5],
    ['spur', [-88, 84], 62], ['turn3', [60, 88], 59], ['walls2', s(165), 51], ['cape', [-50, 104], 47.5], ['walls3', s(150), 41.5], ['last', [26, 90], 40], ['out', s(120), 37]], flip, MANI_END);
}
// How far out from the road's edge the brow is, where the cliff breaks off; how far down that is from the road.
const BROW = [['mouth', 0, 10], ['turn0', 0.5, 9], ['walls1', 0.25, 30], ['walls1', 0.8, 36], ['knoll', 0.25, 44], ['knoll', 0.55, 46], ['knoll', 0.95, 32], ['turn1', 0.5, 14], ['neck', 0.15, 34], ['neck', 0.85, 38], ['turn2', 0.5, 44], ['bay1', 0.15, 18], ['bay1', 0.5, 11], ['bay2', 0.4, 12], ['bay2', 0.9, 34],
  ['spur', 0.15, 54], ['spur', 0.5, 62], ['spur', 0.85, 54], ['turn3', 0.12, 30], ['turn3', 0.5, 11], ['walls2', 0.4, 32], ['cape', 0.25, 44], ['cape', 0.75, 46], ['walls3', 0.3, 32], ['last', 0.5, 11], ['out', 1, 10]];
const FALL = [['mouth', 0, 3.4], ['turn0', 0.5, 3], ['walls1', 0.25, 10], ['walls1', 0.8, 10], ['knoll', 0.3, -3.5], ['knoll', 0.6, -4.5], ['knoll', 0.95, 7], ['turn1', 0.5, 4.6], ['neck', 0.15, 8.5], ['neck', 0.85, 9], ['turn2', 0.5, 9], ['bay1', 0.15, 6], ['bay1', 0.5, 4], ['bay2', 0.4, 3.6], ['bay2', 0.9, -5],
  ['spur', 0.15, -13], ['spur', 0.5, -17.5], ['spur', 0.85, -13], ['turn3', 0.12, -2], ['turn3', 0.45, 3.6], ['walls2', 0.4, 10], ['cape', 0.25, 4], ['cape', 0.75, 4.5], ['walls3', 0.3, 9], ['last', 0.5, 3.4], ['out', 1, 3.2]];
// How sheer the fall to the sea is. Where the sea side is held by a wall as the road's edge (the spur). Terraces above. A cutting. The long cliff over the slope. Where the villages are.
const SHEER = [['mouth', 0, 0.5], ['walls1', 0.5, 0.1], ['knoll', 0.5, 0.75], ['turn1', 0.5, 0.35], ['neck', 0.5, 0.15], ['turn2', 0.5, 0.8], ['bay1', 0.5, 0.45], ['bay2', 0.4, 0.45], ['spur', 0.3, 0.85], ['spur', 0.9, 0.7], ['walls2', 0.4, 0.15], ['cape', 0.5, 0.9], ['walls3', 0.6, 0.2], ['out', 1, 0.5]];
const HELD = [['bay2', 0.84, 0], ['spur', 0.03, 1], ['spur', 0.95, 1], ['turn3', 0.12, 0]], TERR = [['turn0', 0.4, 0], ['turn0', 0.9, 1], ['walls1', 1, 1], ['knoll', 0.2, 0], ['turn1', 0.9, 0], ['neck', 0.02, 0.35], ['neck', 0.9, 0.3], ['turn2', 0.2, 0], ['turn3', 0.9, 0], ['walls2', 0.06, 1], ['walls2', 0.95, 1], ['cape', 0.1, 0], ['cape', 0.9, 0], ['walls3', 0.05, 1], ['walls3', 1, 1], ['last', 0.6, 0]];
const CUT = [['mouth', 0, 1], ['turn0', 0.3, 0.2], ['walls1', 0.98, 0], ['knoll', 0.25, 1], ['turn1', 0.5, 0.9], ['neck', 0.05, 0], ['neck', 0.95, 0], ['turn2', 0.2, 0.9], ['bay1', 0.3, 1], ['bay2', 0.8, 1], ['spur', 0.2, 0.6], ['spur', 0.8, 0.5], ['turn3', 0.5, 0.9], ['walls2', 0.02, 0], ['walls2', 0.98, 0], ['cape', 0.3, 1], ['cape', 0.7, 1], ['walls3', 0.02, 0], ['last', 0.4, 0.6], ['out', 1, 1]];
const BAND = [['walls1', 0.3, 0], ['knoll', 0.2, 1], ['turn1', 0.6, 0.8], ['neck', 0.2, 0], ['turn2', 0.4, 0.2], ['bay1', 0.2, 1], ['spur', 0.1, 1], ['spur', 0.7, 0.4], ['turn3', 0.5, 0.9], ['walls2', 0.3, 0.2], ['cape', 0.2, 0.9], ['walls3', 0.3, 0]], TOWN = [['turn1', 0.9, 0], ['neck', 0.04, 1], ['neck', 0.98, 1], ['turn2', 0.25, 0], ['bay2', 0.84, 0], ['spur', 0.03, 1], ['spur', 0.95, 1], ['turn3', 0.1, 0]];
const FACE = [[O0, 0], [1.6, 0.1], [2.1, 0.7], [2.7, 2.5], [3.3, 3.9], [4.2, 4.9], [6.7, 5.7], [9.5, 6.3], [14, 7.2], [42, 12.5], [72, 17], [140, 27]], BANK = [[O0, 0], [1.6, 0.1], [2.7, 0.4], [4, 0.7], [9.5, 1.5], [24.5, 4], [42, 7.5], [72, 13], [140, 26]];
export function createMani({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, red, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'mani') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    for (const [k, L] of Object.entries({ brow: BROW, fall: FALL, sheer: SHEER, held: HELD, terr: TERR, cut: CUT, band: BAND, town: TOWN })) P[k] = L.map(([w, t, v]) => [P.at(w, t), v]);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const band = (i) => { const P = planAt(i); return P ? on(P.band, P.m(i)) * hold(i) : 0; }, TALL = 34;
  const top = (i) => 30 + 6 * n1('maniTop', i, 120) + TALL * band(i);
  const back = (i, d) => (64 * ease(120, 430, d) + 70 * ease(420, 860, d)) * (1 + 0.5 * n1('maniBack', i, 210));
  const wig = (i, n, side) => 0.8 * n2('maniWig', i, n * 3 + (side > 0 ? 500 : 0), 9, 1);
  const cleft = (i, v = 0) => clamp(1 - Math.abs(n1('maniCleft', i + 0.05 * v, 5.2)) / 0.22);
  const butt = (i) => 4.4 * n1('maniButt', i, 15) + 2.2 * n1('maniButt2', i, 5.5), scree = (i) => ease(0.15, 0.6, n1('maniScree', i, 13));
  // The brow at sample i: m from the road's edge, real m above the sea; the cliff's foot.
  const browO = (P, i) => { const m = P.m(i), t = on(P.town, m); return on(P.brow, m) + (1 - 0.6 * t) * (1.6 * n1('maniBrow', i, 8) + 0.8 * n1('maniBrow2', i, 3)); }, browY = (P, i) => roadY(i) - on(P.fall, P.m(i)) - 0.5 * n1('maniBrowY', i, 9);
  const shoreD = (P, i) => { const Y = browY(P, i); return browO(P, i) + 7 + mix(1, 0.5, on(P.sheer, P.m(i))) * Y + Math.min(1, Y / 50) * (5 * n1('maniShore', i, 19) + 2.5 * n1('maniShore2', i, 6)); };

  // ---- the land's columns: [m from the road's edge, [x, y, z], which line of the land this is] … ----
  // Lines: 0 … 3 beside the road; 100 + 2k a wall's one edge, 101 + 2k its other (k counts outward); 1000 … the slope to the brow; 1100 … the cliff's beds; 1300 … its foot.
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; const C = side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); C.plain = true; return C; });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  // Which shelves cross sample i, going out: [n, where its wall is].
  function levels(P, i, side) {
    const g = roadY(i), m = P.m(i), out = [], v = on(P.terr, m), T = v * 60 * (1 + 0.15 * n1('maniEndM', i, 9)), s = 0.24 * (1 + 0.2 * n1('maniSlopeM', i, 34)); if (side === VAL || T < 5) return out;
    for (let n = Math.floor((DATUM - g - 0.7) / RISE); n > -40; n--) { const d = yM(n) - g, o = 2.8 + Math.max(0, d - 1.0) / s + wig(i, n, side) * clamp(d - 1.1); if (o > T) break; out.push([n, o]); }
    return out;
  }
  const down = (i, n) => ease(0.05, 0.3, n2('maniGap', i, n * 7, 6.5, 1)); // (where a terrace's wall has come down)
  function col0(i, side) {
    const h = hold(i), Q = h < 1 ? plain(i * 2 + (side > 0 ? 1 : 0)) : null; if (h <= 0) return Q;
    const P = planAt(i), g = roadY(i), m = P.m(i), C = [], put = (key, o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p, key]); }, L = levels(P, i, side);
    C.push([O0, sec(i, side, O0), 0]);
    if (side === VAL) {
      const b = browO(P, i), Yb = browY(P, i), D = shoreD(P, i), held = on(P.held, m), sheer = on(P.sheer, m), t0 = on(P.town, m); put(1, 1.6, g + 0.03); put(2, 1.95, g + 0.04); put(3, 2.3, g + mix(-0.25, 2.3 + 0.3 * n1('maniHeld', i, 14), held));
      const oL = C.at(-1)[0], yL = real(C.at(-1)[1]), b1 = Math.max(b, oL + 1.5), up = Yb > yL;
      for (let q = 1; q <= 11; q++) { const t = q / 11; put(1000 + q, mix(oL, b1, t), mix(yL, Yb, up ? mix(t, ease(-0.15, 1.05, t), 0.5) : t ** 1.15) + (1 - 0.75 * t0) * Math.sin(Math.PI * t) * 0.9 * n2('maniLump', i * DS, t * 40, 13, 11)); }
      // the cliff: level beds, each a face and a ledge; pushed out and in by buttresses and clefts; rubble lying against it here and there
      const run = Math.max(8, D - 2.5 - b1), bu = butt(i), s = scree(i), c = cleft(i) * sheer, yF = 2.6 + 0.8 * n1('maniFoot', i, 3);
      const lin = (Y) => { const t = clamp((Yb - Y) / (Yb - yF)), w = Math.sin(Math.PI * clamp(t, 0, 1)) ** 0.7; return b1 + 0.6 + run * mix(t ** 1.12, t, s) + w * (bu * (1 - 0.5 * s) * (0.35 + 0.65 * sheer) - 3.4 * c * (1 - s)); };
      for (let k = Math.floor((Yb - 1.4) / BED); k >= 1; k--) { const Yk = k * BED + 1.8 * (hash(ch('maniBedAt'), k) - 0.5); if (Yk > Yb - 1 || Yk < yF + 1.5) continue; const half = (run * BED) / Math.max(20, Yb) / 2, low = Yk < 0.42 * Yb ? s : s * 0.55, a = (0.45 + 0.5 * hash(ch('maniHard'), k)) * (1 - 0.85 * low) * (0.3 + 0.7 * sheer) * ease(0, 5, Yb - Yk) * ease(-0.3, 0.3, n2('maniLedge', i, k * 5, 17, 1)), e = half * a, j = 0.7 * n2('maniJag', i, k * 3, 2.2, 1) * (1 - low), oc = lin(Yk); put(1100 + 2 * (40 - k), oc - e + j, Yk + 0.4 * n2('maniLv', i, k, 3, 1)); put(1101 + 2 * (40 - k), oc + e + j, Yk - 0.5 - 0.5 * a + 0.4 * n2('maniLv', i, k + 50, 3, 1)); }
      const kn = (q) => 0.9 * n2('maniKnob', i, q, 1.6, 0.8); put(1300, Math.max(D - 6.5 - 0.9 * c, C.at(-1)[0] + 0.3), yF + 0.3 * kn(1)); put(1301, Math.max(D - 1.5, C.at(-1)[0] + 0.3), 1.5 + 0.5 * kn(2)); put(1302, D, 0.45); put(1303, D + 0.9, -0.6); put(1304, D + 6, -4); put(1305, D + 30, -10); put(1306, D + 90, -12);
    } else {
      const sq = 0, rock = on(P.cut, m), bd = on(P.band, m), tall = 1 + 0.35 * n1('maniTall', i, 11), w = cleft(i, 40); put(1, 1.6, g + 0.05); put(2, 2 + sq, g + 0.1);
      let was = g + 0.1; for (const [n, o] of L) { const dn = down(i, n); put(100 + 2 * (UP - n), o - 0.9 * dn, mix(was, was - 0.15, dn)); put(101 + 2 * (UP - n), o + 0.3 + 0.9 * dn, yM(n) - 0.35 * dn); was = yM(n) + 0.5 * RISE; }
      const oL = C.at(-1)[0], yL = real(C.at(-1)[1]), walls = L.length > 0, nat = (o) => { const u = o - sq, y = g + mix(on(BANK, u), on(FACE, u) * (u < 10 ? tall : mix(tall, 1, ease(10, 30, u))), rock); return mix(yL + 0.16 * (o - oL), y, ease(0, walls ? 60 : 2, o - oL)) + ease(5, 26, o - oL) * 1.5 * n2('maniHill', i * DS, o, 34, 24) + TALL * bd * (1 + 0.12 * n1('maniBandUp', i, 17)) * ease(0, 1, (o - 71 - 3 * n1('maniBandAt', i, 12)) / 12); };
      if (!walls) for (let q = 1; q <= 9; q++) { const o = oL + 11 * (q / 9) ** 1.5, u = o - sq, r = rock * ease(1.7, 3, u) * (1 - ease(9, 12, u)); put(400 + q, o + r * (0.8 * n2('maniJut', i, q + i * 0.12, 3.4, 1.6) + 1.2 * w + 0.3) * clamp((u - 1.9) * 0.8), nat(o) + r * 0.4 * n2('maniJagM', i, q, 1.5, 1.2)); }
      const o0 = C.at(-1)[0]; for (const [q, v] of [18, 24, 31, 39, 48, 58, 66, 71, 73.5, 76, 78.5, 81, 84, 90, 101, 120, 141].entries()) { if (v < o0 + 1.2) continue; const k = bd * ease(68, 74, v) * (1 - ease(81, 86, v)), o = v + k * (2.2 * n2('maniJut', i, q * 2, 3.1, 1) + 2.6 * n1('maniJutB', i, 9)); put(2000 + q, o, nat(o) + k * n2('maniJagM', i, q + 30, 2, 1)); }
      const e = moor.at(i, 140), Y = real(e), Y0 = real(C.at(-1)[1]), o1 = C.at(-1)[0]; put(3100, mix(Math.min(o1, 158), 160, 0.5), mix(Y0, Y, 0.5)); C.push([160, e, 3101]);
    }
    return h >= 1 ? C : C.map(([o, p, key]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h)), key]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (c) => { const C = col(c, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const hill = (X, o) => (o <= 160 ? at(X, MTN, o) : moor.at(X, o - 20));
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = 4; k < C.length; k++) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; };
  // The land under a point of the plan, toward the water (past the road's own few metres it runs straight across the coast, so z says which sample): [X, m from the road's edge], or null.
  function spotAt(X, x, z) { const f = (i) => landPt(i, VAL, base(i, VAL) + 30, 0), i0 = Math.round(X); let i = i0; for (let q = 0; q < 160; q++) { const p = f(i), d = z - p[2], s = f(i + 1)[2] - p[2]; if (d < 0) i--; else if (d >= s) i++; else { const t = d / s, X1 = i + t, o = x - mix(p[0], f(i + 1)[0], t); return [X1, 30 + o * VAL]; } if (!own(i)) return null; } return null; }
  const landY = (X, x, z) => { const s = spotAt(X, x, z), p = s && s[1] > O0 ? at(s[0], VAL, s[1]) : null; return p ? real(p) : null; };
  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('maniHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('maniTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  // Limestone: grey in broad weathered blocks, rust where water has run, dark where it is split, pale and broken at the water.
  const stone = (x, Y, z, id, c = 0) => { if (Y < 0.9) return tint(WET, id, 1); if (Y < 3.4 + 1.2 * n2('maniPale', x + z, 0, 9, 1)) return field(PALE, 'maniPale2', x + z, Y * 2, 5, id); const v = n2('maniRust', (x + z) * 1.0, Y, 13, 26) + 0.4 * n2('maniRust2', x + z, Y, 4, 9), f = v > 0.62 ? field(RUST, 'maniRock', x + z, Y * 2, 8, id).lerp(new THREE.Color(ROCK[2]), 0.42) : field(ROCK, 'maniRock', x * 0.7 + z, Y * 1.6, 9, id); return c > 0.5 ? f.lerp(tint(CLEFT, id, 4), 0.7) : f; };
  const dust = (x, z, id, big = 1) => { const v = n2('maniDust', x, z, 12 * big, 12 * big) + (big > 2 ? 0 : 0.45) * n2('maniDust2', x, z, 4.5, 4.5), w = n2('maniBare', x, z, 7 * big, 5 * big); return w > 0.5 ? field(STONES, 'maniStones', x, z, 4, id).lerp(new THREE.Color(DRY[1]), 0.5) : v > 0.5 ? field(SCRUB, 'maniScrub', x, z, 7, id) : v > -0.3 ? straw(field(DRY, 'maniStraw', x, z, 8, id)) : field(EARTH, 'maniAsh', x, z, 9, id); };
  function hue(P, i, side, key, o, p, fl, id) {
    const Y = real(p), m = P.m(i), wall = key >= 100 && key < 400 && key % 2 === 0; if (key < 2) return field(EARTH, 'maniAsh', p[0], p[2], 6, id);
    if (side === VAL) { if (key === 2) return on(P.held, m) > 0.15 ? tint(RUBBLE, id, 2, 0.12) : dust(p[0], p[2], id); if (key < 1012) return fl < 0.55 ? stone(p[0], Y + 9, p[2], id) : dust(p[0], p[2], id); return Y > 5 && n2('maniSoil', p[0] + p[2], Y, 17, 9) + 2.4 * (fl - 0.74) > 0 && fl > 0.5 ? dust(p[0], p[2], id, 2.6).lerp(new THREE.Color(ROCK[2]), 0.3) : stone(p[0], Y, p[2], id, cleft(i + 0.5) * on(P.sheer, m)); }
    if (wall) return fl < 0.5 ? tint(RUBBLE, id, 2, 0.14) : hash(ch('maniFallen'), id) < 0.5 ? tint(STONES, id, 2, 0.1) : dust(p[0], p[2], id); if (key < 400) return dust(p[0], p[2], id);
    return fl < (o < 26 ? mix(0.6, 0.85, on(P.cut, m)) : 0.62) ? stone(p[0], Y, p[2], id, cleft(i + 0.5, 40)) : dust(p[0], p[2], id);
  }
  const paint = (p, fl, id) => (fl < 0.62 ? stone(p[0], 75, p[2], id) : dust(p[0], p[2], id, 2.6)); // (the mountain behind: moor.js's net)
  const verge = (i, side, k, c) => { if (!own(i)) return c; const v = hash(ch('maniVerge'), i >> 1, k + side * 8); return v < 0.5 ? tint(EARTH, i >> 1, k + 20 + side, 0.06) : straw(tint(DRY, i >> 1, k + 40 + side, 0.06)); };

  // ---- what stands on it ----
  // A frame at a place: n the way the ground falls there (the road's own way where it is level), turned by jog; t along the level line.
  const spot = (X, side, o) => { const p = at(X, side, o); return p && { X, side, o, x: p[0], z: p[2], Y: real(p) }; }, legX = (P, leg, f) => P.X(P.at(leg, f));
  function stood(X, side, o, jog = 0, road = false) {
    const s = spot(X, side, o), a = spot(X, side, o + 3), b = spot(X + 2, side, o); if (!s || !a || !b) return null; const e = S(Math.round(X)), u = [a.x - s.x, a.z - s.z, a.Y - s.Y], v = [b.x - s.x, b.z - s.z, b.Y - s.Y], d = u[0] * v[1] - u[1] * v[0];
    let n = [-(u[2] * v[1] - u[1] * v[2]) / d, -(u[0] * v[2] - u[2] * v[0]) / d], l = Math.hypot(...n); if (road || l < 0.07) { const g = road && side === VAL ? -1 : road ? 1 : VAL; n = [Math.cos(e.h) * VAL * g * (side === VAL || !road ? 1 : 1), -Math.sin(e.h) * VAL * g]; l = 1; if (road && side === MTN) n = [Math.cos(e.h) * VAL, -Math.sin(e.h) * VAL]; }
    n = [n[0] / l, n[1] / l]; const c = Math.cos(jog), q = Math.sin(jog); n = [n[0] * c - n[1] * q, n[0] * q + n[1] * c]; return { ...s, n, t: [n[1], -n[0]] }; }
  // The ground (real m) under a point of a thing's plan: u along, w out (the land's own sample found by search).
  function under(s, u, w) { const x = s.x + s.t[0] * u + s.n[0] * w, z = s.z + s.t[1] * u + s.n[1] * w; let X = s.X, o = s.o; for (let q = 0; q < 6; q++) { const p = at(X, s.side, Math.max(O0, o)), a = at(X + 0.5, s.side, Math.max(O0, o)), b = at(X, s.side, Math.max(O0, o) + 0.5); if (!p || !a || !b) return null; const dx = x - p[0], dz = z - p[2]; if (Math.hypot(dx, dz) < 0.05) return [real(p), o]; const e = [(a[0] - p[0]) * 2, (a[2] - p[2]) * 2], f = [(b[0] - p[0]) * 2, (b[2] - p[2]) * 2], d = e[0] * f[1] - e[1] * f[0]; X += clamp((dx * f[1] - dz * f[0]) / d, -6, 6); o += clamp((e[0] * dz - e[1] * dx) / d, -12, 12); } const p = at(X, s.side, Math.max(O0, o)); return p && [real(p), o]; }
  const box4 = (s, g = 0) => [[-s.W / 2 - g, s.w1 + g], [s.W / 2 + g, s.w1 + g], [s.W / 2 + g, s.w0 - g], [-s.W / 2 - g, s.w0 - g]].map(([u, w]) => [s.x + s.t[0] * u + s.n[0] * w, s.z + s.t[1] * u + s.n[1] * w]);
  const hits = (A, B) => { for (const h of [A, B]) for (let k = 0; k < 4; k++) { const e = h[k], f = h[(k + 1) % 4], n = [f[1] - e[1], e[0] - f[0]], r = (g) => { let lo = 1e9, hi = -1e9; for (const v of g) { const d = v[0] * n[0] + v[1] * n[1]; lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; }, a = r(A), b = r(B); if (a[1] < b[0] || b[1] < a[0]) return false; } return true; };
  const SIZE = { pair: [13.4, 6, 3.4], broad: [7, 7, 2.6], mended: [16.6, 6.4, 3], low: [10.5, 5.4, 2.6], ruin: [11, 5.8, 0], lone: [5.8, 5.8, 0] }; // [along, deep, yard in front]
  function things(P) {
    if (P.T) return P.T; const homes = [], taken = [], h = (n, k = 0) => hash(ch('maniThing'), P.st * 64 + n, k);
    const sit = (s, kind, k, more = {}) => { // takes its place if there is room: its floor at the uphill edge, its walls down to the lowest ground under it
      const r = (n) => hash(ch('maniHome'), P.st * 4096 + k, n), [W0, D, Y0] = SIZE[kind], W = W0 * (0.92 + 0.16 * r(1)), yard = Y0 && r(2) < 0.7 ? Y0 : 0, e = { ...s, kind, k, W, w0: -D / 2, w1: D / 2 + yard, D, yard, q: r(3), ...more }, Q = box4(e, 0.9); if (taken.some((t) => Math.abs(t[0][0] - Q[0][0]) < 50 && hits(t, Q))) return null;
      const G = []; for (const u of [-W / 2, 0, W / 2]) for (const w of [-D / 2, D / 2, D / 2 + yard]) { const g = under(e, u, w); if (!g || g[1] < 3.1) return null; G.push([g[0], w]); } const house = G.filter((g) => g[1] <= D / 2).map((g) => g[0]), hi = Math.max(...house), lo = Math.min(...house), front = G.filter((g) => g[1] >= D / 2).map((g) => g[0]); if (hi - lo > 5.5) return null;
      e.Y = hi - 0.1; e.foot = hi - lo + 0.9; e.yardY = Math.min(e.Y - 0.05, Math.max(...front) + 0.35); e.yardFoot = e.yardY - Math.min(...front) + 0.7; taken.push(Q); homes.push(e); return e; };
    // the shore's harbour, the churches and what stands alone come first
    const quay = (() => { const X = legX(P, 'bay1', 0.96), i = Math.round(X), D = shoreD(P, i), p = flat(i, VAL, D), q = flat(i, VAL, D + 4), l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; return { X, i, x: p[0], z: p[2], Y: 0, D, n, t: [n[1], -n[0]] }; })();
    const put = (s, W, D) => { if (!s) return s; taken.push(box4({ ...s, W, w0: -D / 2, w1: D / 2 }, 1)); return s; };
    if (quay) taken.push(box4({ ...quay, W: 55, w0: -9, w1: 7 }, 0)); const church = put(stood(legX(P, 'neck', 0.52), MTN, 27, 0, true), 12, 13), chapel = put(stood(legX(P, 'spur', 0.48), VAL, 52, 0, true), 9, 12), light = put(stood(legX(P, 'cape', 0.5), VAL, 31, 0, true), 20, 13); for (const s of [church, chapel, light]) if (s) { const G = [[-4, -5], [4, -5], [4, 5], [-4, 5]].map(([u, w]) => (under(s, u, w) ?? [s.Y])[0]); s.Y = Math.max(...G); s.foot = s.Y - Math.min(...G) + 0.8; }
    { const s = stood(legX(P, 'knoll', 0.45), VAL, 34, 0.2); if (s) sit(s, 'lone', 900, { broken: true, H: 14 }); const q = stood(legX(P, 'walls2', 0.45), MTN, 64, -0.1); if (q) sit(q, 'lone', 901, { broken: true, H: 12 }); }
    let k = 0; const row = (x0, x1, side, o, step, kinds, f) => { const a = Math.min(x0, x1), b = Math.max(x0, x1); for (let X = a + (step / DS) * 0.4 * h(3, k); X < b; X += step / DS) { k++; const v = h(4, k), s = stood(X + 1.5 * (h(5, k) - 0.5), side, o / (side === VAL && o > 14 ? Math.max(0.62, Math.cos(S(Math.round(X)).h)) : 1) + 3 * (h(6, k) - 0.5), 0.36 * (h(7, k) - 0.5)); if (!s || h(8, k) > f) continue; for (const kind of [kinds[Math.floor(v * kinds.length)], 'broad', 'low']) if (sit(s, kind, k)) break; } };
    // the great village on its spur: over the road, up the slope and along the crown; then the small one on the neck, both sides of the road
    { const a = legX(P, 'bay2', 0.9), b = legX(P, 'turn3', 0.06); row(a, b, VAL, 10.5, 8, ['pair', 'broad', 'mended', 'pair', 'low'], 0.95); row(a, b, VAL, 22, 7.5, ['pair', 'pair', 'broad', 'ruin', 'low'], 0.92); row(a, b, VAL, 33.5, 7, ['pair', 'broad', 'pair', 'mended'], 0.94); row(a, b, VAL, 45, 7, ['pair', 'pair', 'broad', 'ruin'], 0.95); row(a, b, VAL, 55, 7, ['pair', 'broad', 'low'], 0.85); }
    { const a = legX(P, 'neck', 0.04), b = legX(P, 'turn2', 0.16); row(a, b, MTN, 9.5, 12, ['pair', 'low', 'broad', 'mended'], 0.85); row(a, b, VAL, 10.5, 13, ['low', 'pair', 'mended'], 0.8); row(a, b, MTN, 23, 12, ['pair', 'broad', 'ruin'], 0.8); row(a, b, VAL, 24, 13, ['pair', 'ruin', 'broad'], 0.7); row(a, b, MTN, 37, 14, ['pair', 'low', 'ruin'], 0.6); }
    // Rubble walls from house to house: from one's side to the next one's, where nothing stands between.
    const lanes = []; for (const A of homes) { if (A.kind === 'lone') continue; for (const g of [-1, 1]) { const p = [A.x + A.t[0] * g * (A.W / 2 - 0.25) + A.n[0] * A.w1 * 0.6, A.z + A.t[1] * g * (A.W / 2 - 0.25) + A.n[1] * A.w1 * 0.6]; let best = null, d = 15; for (const B of homes) { if (B === A || B.kind === 'lone' || B.side !== A.side) continue; for (const f of [-1, 1]) { const q = [B.x + B.t[0] * f * (B.W / 2 - 0.25) + B.n[0] * B.w1 * 0.6, B.z + B.t[1] * f * (B.W / 2 - 0.25) + B.n[1] * B.w1 * 0.6], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 1.6 && l < d) { d = l; best = [q, B]; } } }
      if (!best) continue; const [q, B] = best, l = d, t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-t[1], t[0]], thin = [[0.1, 0.3], [l - 0.1, 0.3], [l - 0.1, -0.3], [0.1, -0.3]].map(([u, w]) => [p[0] + t[0] * u + n[0] * w, p[1] + t[1] * u + n[1] * w]), own4 = (e) => box4({ ...e, W: e.W }, -0.3); if (hits(thin, own4(A)) && l < 2) continue; if (homes.some((e) => e !== A && e !== B && hits(thin, own4(e))) || lanes.some((L) => hits(L.q, thin))) continue; lanes.push({ X: A.X, side: A.side, o: A.o, x: p[0], z: p[1], Y: A.Y, t, n, l, q: thin, k: A.k * 2 + (g > 0 ? 1 : 0) }); } }
    for (const L of lanes) taken.push(L.q);
    const towers = homes.filter((e) => e.kind === 'pair' || e.kind === 'broad'); for (const [q, e] of towers.entries()) if (q % 9 === 4) e.pegs = true;
    const shrines = [['neck', 0.3, MTN, 3.4], ['spur', 0.5, MTN, 3.2], ['walls3', 0.3, VAL, 3.6]].map(([leg, f, side, o]) => stood(legX(P, leg, f), side, o, 0, true)).filter((s) => s && !taken.some((t) => hits(t, box4({ ...s, W: 1.4, w0: -0.6, w1: 0.6 }))));
    const poles = []; for (const [leg, a, b] of [['neck', -0.35, 1.2], ['spur', 0, 1]]) { const x0 = legX(P, leg, a), x1 = legX(P, leg, b), n = Math.max(2, Math.round((Math.abs(x1 - x0) * DS) / 33)), L = []; for (let q = 0; q <= n; q++) { const X = mix(x0, x1, q / n), s = stood(X, MTN, mix(2.9, 1.7, ease(0.15, 0.4, on(P.cut, P.m(Math.round(X))))), 0, true); if (s) L.push(s); } L.sort((p, q) => p.X - q.X); poles.push(L); }
    return (P.T = { homes, taken, church, chapel, light, quay, shrines, poles, lanes });
  }
  const clear = (P, x, z, r) => { const T = things(P), Q = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]; return !T.taken.some((t) => Math.abs(t[0][0] - x) < 30 && Math.abs(t[0][1] - z) < 30 && hits(t, Q)); };

  // ---- the build ----
  function zip(T, P, Q, f) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], f(...t)); if (go) a++; else b++; } }
  function* pairs(A, B, end) { let a = 0, b = 0; while (a < A.length - 1 - end || b < B.length - 1 - end) { const ka = a < A.length - 1 ? A[a + 1][2] : 1e9, kb = b < B.length - 1 ? B[b + 1][2] : 1e9, k = Math.min(ka, kb), a1 = ka === k ? a + 1 : a, b1 = kb === k ? b + 1 : b; yield [A[a], A[a1], B[b], B[b1], Math.max(a1 > a ? A[a][2] : 0, b1 > b ? B[b][2] : 0)]; a = a1; b = b1; } }
  const same = (p, q) => p === q || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6;
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i);
      for (const side of [MTN, VAL]) { const cut = side === MTN ? 1 : 0;
        for (let j = i; j < i + CELL; j++) { const A = col(j, side), B = col(j + 1, side); let r = 0; const tri = (x, y, z, key, o = 20, mid = null, n = r++) => { if (same(x, y) || same(y, z) || same(x, z)) return; const m = mid ?? [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3); T.tri(x, y, z, hue(P, j, side, key, o, m, mid ? mid.fl : flatOf(x, y, z), j * 128 + n + (side > 0 ? 9e6 : 0))); };
          if (A.plain || B.plain) { const lim = (C) => (cut ? C.slice(0, -1) : C); zip({ tri }, lim(A), lim(B), (a, b, c) => 1000 * (a[0] > 2.5)); continue; }
          for (const [a, d, b, e, key] of pairs(A, B, cut)) { const o = (a[0] + d[0]) / 2, M = side === VAL && key >= 1000 && key < 1300 ? [0, 1, 2].map((q) => (a[1][q] + d[1][q] + b[1][q] + e[1][q]) / 4) : null, n = r++; r++; if (M) M.fl = (flatOf(a[1], d[1], e[1]) + flatOf(a[1], e[1], b[1]) + flatOf(a[1], d[1], b[1]) + flatOf(d[1], e[1], b[1])) / 4; /* (both halves of a rock face in one colour: the fold between them is drawn by the light) */ if ((j + (n >> 1)) & 1) { tri(a[1], d[1], e[1], key, o, M, n); tri(a[1], e[1], b[1], key, o, M, M ? n : n + 1); } else { tri(a[1], d[1], b[1], key, o, M, n); tri(d[1], e[1], b[1], key, o, M, M ? n : n + 1); } } }
        if (side === MTN) zip(T, Array.from({ length: CELL + 1 }, (_, n) => [i + n, col(i + n, side).at(-2)[1]]), [i, i + CELL].map((j) => [j, col(j, side).at(-1)[1]]), (a, b, c) => hue(P, i + 2, side, 3100, 150, [0, 1, 2].map((q) => (a[1][q] + b[1][q] + c[1][q]) / 3), flatOf(a[1], b[1], c[1]), i * 128 + 127)); }
      if ((i / CELL) % 2 === 1) yield;
    }
  }

  // ---- what grows ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 1)), b = at(X, side, o + 1); return a && b ? Math.abs(real(b) - real(a)) / 2 : 9; };
  const OLIVE = [0x8f9f7e, 0x84957a, 0x9aa886], PEAR = [0x7f9a5c, 0x74904f, 0x8ba568, 0x6a8650];
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 1) continue; const P = plan(i), m = P.m(i), h = (n) => hash(ch('maniTree'), i, n);
      for (const side of [VAL, MTN]) for (let q = 0; q < 2; q++) { const g = side * 40 + q * 10 + 50, lane = side === VAL ? 6 + 8.5 * ((i >> 2) % 3) : 7 + 9 * ((i >> 2) % 3), t = on(P.town, m), grove = side === VAL ? n1('maniGroveV', i, 24) > -0.15 && on(P.fall, m) > 6.5 : on(P.terr, m) > 0.6 && n1('maniGroveM', i, 20) > 0.1; // (olives below the road, a few on the terraces; single ones in the villages)
        let o = lane + 2.5 * h(g); if (t > 0.5) { if (h(g + 1) > 0.16 || q) continue; o = 4 + 40 * h(g + 2); } else if (!grove || q || i % 4) continue; if (side === VAL && o > browO(P, i) - 1.5) continue; const X = i + h(g + 3), p = at(X, side, o); if (!p || slopeAt(X, side, o) > 0.6 || !clear(P, p[0], p[2], 1.7)) continue; const z = 0.62 + 0.3 * h(g + 4), tall = t > 0.5 && h(g + 6) < 0.3; yield { kind: tall ? 'cypress' : 'olive', q: h(g + 5), p, yaw: h(g + 7) * 6.283, z: tall ? 0.7 : z, zy: z, hex: tall ? undefined : OLIVE[i % 3], mh: -1 }; } }
  }
  // Low things, drawn as heads of a few facets: cushions of scrub everywhere; prickly pear, a heap of flat pads, below the villages.
  function growth(i0, i1) {
    const pos = [], rgb = [], C = new THREE.Color(), put = (m, ...T) => { for (const v of T) pos.push(...v); for (let e = 0; e < 3; e++) rgb.push(C.r * m, C.g * m, C.b * m); };
    const head = (p, r, H, hex, h, N) => { C.set(hex); const [x, y, z] = p, t = h(20) * 6.28, ring = (f, v, e) => Array.from({ length: N }, (_, q) => { const a = t + (q / N) * 6.283, k = r * f * (0.84 + 0.32 * h(21 + ((q + e) % N))); return [x + Math.cos(a) * k, y + v * (0.86 + 0.28 * h(30 + q + e)), z + Math.sin(a) * k]; }), A = ring(0.8, -0.3, 0), B = ring(1, H * 0.62, 1), D = [x, y + H, z]; A.forEach((v) => (v[1] = y - 0.35)); for (let q = 0; q < N; q++) { const j = (q + 1) % N, m = 1.08 - 0.12 * (q % 3); put(m * 0.74, A[q], B[q], B[j]); put(m * 0.74, A[q], B[j], A[j]); put(m * 1.06, B[q], D, B[j]); } };
    const pad = (c, a, tilt, r, H, hex, k) => { C.set(hex); const u = [Math.cos(a), 0, Math.sin(a)], v = [-Math.sin(a) * tilt, 1, Math.cos(a) * tilt], n = [-Math.sin(a) * 0.07, 0, Math.cos(a) * 0.07], R = [[0, 0], [0.62, 0.22], [0.96, 0.58], [0.66, 0.92], [0, 1.05], [-0.66, 0.92], [-0.96, 0.58], [-0.62, 0.22]].map(([s, t]) => [0, 1, 2].map((q) => c[q] + u[q] * s * r + v[q] * t * H)), f = R.map((p) => p.map((w, q) => w + n[q])), b = R.map((p) => p.map((w, q) => w - n[q])); for (let q = 1; q < 7; q++) { put(k, f[0], f[q], f[q + 1]); put(k * 0.86, b[0], b[q + 1], b[q]); } for (let q = 0; q < 8; q++) { const j = (q + 1) % 8; put(k * 1.14, f[q], b[j], f[j]); put(k * 1.14, f[q], b[q], b[j]); } return [0, 1, 2].map((q) => c[q] + v[q] * H * 0.94); };
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i), town = on(P.town, m);
      for (const side of [MTN, VAL]) for (let q = 0; q < 6; q++) { const h = (n) => hash(ch(side > 0 ? 'maniCushV' : 'maniCushM'), i * 8 + q, n), far = side > 0 ? browO(P, i) + 14 : 66, o = 2.8 + (far - 2.8) * h(0) ** 1.2, X = i + h(1), p = at(X, side, o); if (!p || slopeAt(X, side, o) > 0.8 || (town > 0.3 && h(2) < 0.55)) continue; const w = n2('maniDust', p[0], p[2], 12, 12); if (h(3) > 0.55 + 0.6 * w) continue; const r = 0.28 + 0.7 * h(4) ** 1.6; if (o < 2.6 + r || !clear(P, p[0], p[2], r)) continue; head(p, r, r * 0.85, h(5) < 0.14 ? 0xa39a72 : SCRUB[Math.floor(h(6) * 4)], h, 5); }
      if (town > 0.3) for (let q = 0; q < 3; q++) { const h = (n) => hash(ch('maniMaquis'), i * 4 + q, n), b = browO(P, i), o = b - 8 + 12 * h(0), p = at(i + h(1), VAL, o), r = 0.9 + 1.1 * h(2); if (!p || h(3) > 0.7 || slopeAt(i, VAL, o) > 1.3 || !clear(P, p[0], p[2], r + 0.3)) continue; const hx = [0x5d7350, 0x6b8057, 0x566b4e][Math.floor(h(5) * 3)], a = h(6) * 6.28; head([p[0], p[1] - 0.1, p[2]], r * 0.8, r * (0.85 + 0.4 * h(4)), hx, h, 7); for (const [g, k] of [[0, 0.62], [2.2, 0.5], [4.1, 0.56]]) { const x = p[0] + Math.cos(a + g) * r * 0.75, z = p[2] + Math.sin(a + g) * r * 0.75; head([x, p[1] - 0.25, z], r * k, r * (0.5 + 0.3 * h(7 + g)), hx, (n) => h(n + 40 + g * 10), 6); } }
      for (const [side, L] of [[MTN, [27, 35, 44, 53, 62, 94, 106, 119]], [VAL, [13, 20, 27, 34]]]) for (const [q, o0] of L.entries()) { const f = (X) => o0 + 5 * n2('maniLineO', X, q * 3 + side, 26, 1), h = (n) => hash(ch('maniLine'), i * 16 + q + (side > 0 ? 8 : 0), n); if (n2('maniLineAt', i, q * 5 + side, 15, 1) < 0.02 || h(0) < 0.14 || (side > 0 && (town > 0.05 || o0 > browO(P, i) - 5)) || (side < 0 && (town > 0.05 && o0 < 50 || o0 < 60 * on(P.terr, m) + 4))) continue;
        const a = at(i, side, f(i)), b = at(i + 1, side, f(i + 1)), a1 = at(i, side, f(i) + 0.8), b1 = at(i + 1, side, f(i + 1) + 0.8); if (!a || !b || !a1 || !b1 || Math.abs(a1[1] - a[1]) > 0.8 || Math.abs(a[1] - b[1]) > 1.4 || !clear(P, a[0], a[2], 1)) continue; const H = 0.45 + 0.6 * h(1), K = H * (0.6 + 0.5 * h(2)), up = (v, y) => [v[0], v[1] + y, v[2]], A = [up(a, -0.2), up(a, H), up(a1, H * 0.9), up(a1, -0.2)], Bq = [up(b, -0.2), up(b, K), up(b1, K * 0.9), up(b1, -0.2)], face = (k, x, y, z, w) => { const T1 = [x, y, z], T2 = [x, z, w]; if (side * (P.flip, 1) > 0) { put(k, ...T1); put(k, ...T2); } else { put(k, x, z, y); put(k, x, w, z); } };
        C.set(RUBBLE[Math.floor(h(3) * 4)]).lerp(new THREE.Color(0xe6e1d6), 0.35); face(0.84, A[0], Bq[0], Bq[1], A[1]); face(1.06, A[1], Bq[1], Bq[2], A[2]); face(0.84, A[2], Bq[2], Bq[3], A[3]); face(0.92, A[3], A[0], A[1], A[2]); face(0.92, Bq[0], Bq[3], Bq[2], Bq[1]); }
      if (town > 0.3 && i % 3 === 0) for (const side of [VAL, MTN]) { const h = (n) => hash(ch('maniPear'), i * 2 + (side > 0 ? 1 : 0), n); if (h(0) > 0.5) continue; const o = 3.6 + (side > 0 ? browO(P, i) : 30) * h(1), p = at(i, side, o); if (!p || slopeAt(i, side, o) > 0.9 || !clear(P, p[0], p[2], 1.2)) continue; for (let g = 0; g < 5; g++) { const a = h(10 + g) * 6.28, d = 0.9 * h(20 + g), c = [p[0] + Math.cos(a) * d, p[1] - 0.25, p[2] + Math.sin(a) * d]; let e = c; for (let l = 0; l < 3; l++) { const s = 1 - 0.18 * l; e = pad(e, h(30 + g * 4 + l) * 3.14, 0.5 * (h(50 + g * 4 + l) - 0.5), 0.27 * s, 0.62 * s, PEAR[(g + l) % 4], 0.9 + 0.1 * l); if (h(70 + g * 4 + l) < 0.3) break; } } } }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, h = (n) => hash(ch('maniDress'), i, n), town = on(P.town, P.m(i));
      for (let k = 0; k < 10; k++) { const side = k & 1 ? VAL : MTN, o = 2.4 + (k < 6 ? 10 : 42) * h(k) ** 1.5, p = at(i + h(k + 10), side, o); if (!p || slopeAt(i, side, o) > 0.7 || (town > 0.3 && h(k + 60) < 0.4) || !clear(P, p[0], p[2], 0.4)) continue; if (h(k + 20) < 0.5 && k < 6) kit.bents(T, p, 0.22 + 0.3 * h(k + 30), kit.tint(DRY, id + k, 5, 0.1), id + k, false); else if (h(k + 20) > 0.55) { const l = 0.2 + 0.7 * h(k + 40) ** 2; kit.block(T, p, l * 1.2, l * 0.9, l * 0.7, h(k + 50) * 6.28, kit.tint(ROCK, id + k, 7, 0.1), id + k, { sides: 5, sink: 0.25 }); } }
      for (let k = 0; k < 3; k++) if (h(k + 70) < 0.6) { const D = shoreD(P, i), p = at(i + h(k + 73), VAL, D - 5 * h(k + 76)), l = 0.8 + 2.2 * h(k + 79) ** 3; if (p && clear(P, p[0], p[2], l)) kit.block(T, p, l * 1.2, l, l * 0.6, h(k + 82) * 6.28, kit.tint(real(p) < 0.9 ? WET : PALE, id + k + 10, 7, 0.1), id + k + 10, { sides: 5, sink: 0.4 }); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => { const T = things(P), M = (e) => e && Math.round(e.X * DS), kinds = {}; for (const e of T.homes) kinds[e.kind] = (kinds[e.kind] ?? 0) + 1; return { m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), homes: T.homes.length, kinds, lanes: T.lanes.length, church: M(T.church), chapel: M(T.chapel), light: M(T.light), quay: M(T.quay), shrines: T.shrines.map(M) }; });
  const weight = (i, what) => { const P = own(i) ? plan(i) : null; return P ? on(P[what], P.m(i)) * (hold(i) >= 1 ? 1 : 0) : 0; }; // ('held', 'town', 'terr', 'cut', 'band', 'sheer')
  return { footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, growth, dress, verge, paint, things, clear, marks, real, roadY, drop, flat, landY, stone, weight, browO, browY, shoreD, under,
    wallAt: () => 2, sandAt: () => 0, bare: (i) => weight(i, 'held') > 0.02, tan: RUBBLE, cope: 0xe4ded0 }; // (what redworks.js's parapet asks of a coast)
}
