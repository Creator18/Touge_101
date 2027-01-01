import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// Greece's white rim (design/zones/greek-rim.md). The road climbs through pumice fields with low vines behind black walls, rounds a horn with a
// lighthouse, and follows the lip of a drowned crater round a bay: across the water a white town comes down the brow of a banded cliff, shelf under
// shelf; then it runs through that town, past its church and its mills, and down again past a plug of rock.
//
//   const rim = createRim({ …, coves: path.coves, red: () => red });
//   rim.own(i), ground(i, side, o), edge(i), top(i), back(i, d), at(X, side, o), plan(i), flats(i, side)   as perche.js
//   rim.things(P)       what stands on it: { houses, lanes, church, chapels, mills, light, plug, harbour, path }
//   yield* rim.build(i0, i1, T), rim.trees(i0, i1), rim.dress(i0, i1, T, kit), rim.marks(i0, i1);   rim.afar(i0, i1)
//
// The shelves keep to heights of their own (DATUM less a whole number of STEPs), so walls, floors and roofs are level whatever the road does; the
// cliff's beds too (BED). m: metres along the road going out; o: m from its edge; Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, DATUM = 92.6, STEP = 3.2, RISE = 2, LIP = 0.12, BED = 6.2, UP = 60, yV = (n) => DATUM - n * STEP, yM = (n) => DATUM - n * RISE;
export const RIM_END = 37, SHELF = STEP;
export const WHITE = [0xf8f6f0, 0xf1eee6, 0xfbfaf6], PUMICE = [0xe2d5bf, 0xd8c9b0, 0xeadfcc, 0xcfbfa6], LAVA = [0x5d5664, 0x524c5a, 0x686070, 0x494453], BROWN = [0xa08d80, 0x8f7c74, 0xb09c8c, 0x857368], CINDER = [0xad5549, 0x9d4a43, 0xba6254, 0x8f403b];
const GREY = [0x85808c, 0x777280, 0x938d98], PINK = [0xcf9a86, 0xc48c7a, 0xd8a892], WET = [0x3b3743, 0x443f4b, 0x332f3b], CLEFT = [0x4a3d48, 0x564450], ASH = [0xcbbda8, 0xbfb09b, 0xd6cab6, 0xb3a48f], SOIL = [0x9c8878, 0x917d6e, 0xa89484];
const DRY = [0xcbb684, 0xbfa876, 0xd6c394], SCRUB = [0x8f8a5e, 0x9c966a, 0x827c54, 0xa39a72], HEATH = [0x968ca6, 0x8a8299], BLACKWALL = [0x5f5b66, 0x6b6671, 0x534f5a, 0x77707a], SLAB = [0xd9d3c8, 0xcfc8bc, 0xe2ddd2];

// The road, laid out in one go: [what, m long or [degrees (+: to the water), radius], the road's height at its end]
export function rimLegs(flip, r) {
  const s = (m) => m * (0.96 + 0.08 * r());
  return layLegs([['mouth', 60, 38.5], ['turn0', [24, 90], 41], ['vines1', s(150), 54], ['sweep1', [-50, 92], 60.5], ['vines2', s(140), 72.5], ['bend2', [62, 74], 78.5], ['rise1', s(90), 86.5], ['horn1', [-84, 52], 91], ['lip1', 44, 92.5], ['bay1', [50, 172], 94],
    ['bay2', [50, 172], 94.5], ['town', 84, 94.5], ['horn2', [-86, 64], 94.5], ['after', s(64), 93], ['turn3', [60, 90], 86.5], ['vines3', s(160), 73], ['sweep3', [-50, 96], 66], ['vines4', s(160), 52.5], ['last', [24, 90], 49.5], ['out', s(140), 37]], flip, RIM_END);
}
// How far out from the road's edge the brow is, where the cliff breaks off; how far down that is from the road.
const BROW = [['mouth', 0, 9], ['turn0', 0.5, 8], ['vines1', 0.2, 20], ['vines1', 0.8, 24], ['sweep1', 0.5, 24], ['vines2', 0.3, 18], ['vines2', 0.9, 14], ['bend2', 0.5, 7.5], ['rise1', 0.5, 15], ['horn1', 0.25, 33], ['horn1', 0.75, 34], ['lip1', 0.4, 12], ['bay1', 0.2, 7], ['bay1', 0.5, 9], ['bay1', 0.9, 40], ['bay2', 0.3, 59], ['town', 0.1, 75], ['town', 0.5, 79], ['horn2', 0.3, 66], ['horn2', 0.55, 60], ['horn2', 1, 34], ['after', 0.5, 26], ['turn3', 0.4, 9], ['vines3', 0.3, 17], ['vines3', 0.8, 20], ['sweep3', 0.25, 36], ['sweep3', 0.75, 36], ['vines4', 0.2, 17], ['vines4', 0.8, 20], ['last', 0.6, 9], ['out', 1, 9]];
const FALL = [['mouth', 0, 3], ['turn0', 0.5, 2.5], ['vines1', 0.2, 5], ['vines1', 0.8, 6], ['sweep1', 0.5, 5], ['vines2', 0.3, 4.6], ['bend2', 0.5, 2.2], ['rise1', 0.5, 3.6], ['horn1', 0.25, 3.2], ['horn1', 0.75, 3.2], ['lip1', 0.4, 3.4], ['bay1', 0.2, 2.4], ['bay1', 0.5, 3.4], ['bay1', 0.9, 18], ['bay2', 0.3, 29], ['town', 0.5, 30.5], ['horn2', 0.55, 29], ['horn2', 1, 10], ['after', 0.5, 4.4], ['turn3', 0.4, 2.6], ['vines3', 0.3, 4.4], ['sweep3', 0.25, 5], ['sweep3', 0.75, 5], ['vines4', 0.2, 4.4], ['vines4', 0.8, 5.6], ['last', 0.6, 2.6], ['out', 1, 3]];
// How much of a town the sea side is (shelves, white walls); the land side too. Fields of vines. The level ground beside the road. A cutting.
const TOWNV = [['bay1', 0.42, 0], ['bay1', 0.56, 1], ['horn2', 0.84, 1], ['horn2', 0.98, 0]], TOWNM = [['bay2', 0.02, 0], ['bay2', 0.1, 1], ['horn2', 0.8, 1], ['horn2', 0.96, 0]];
const VINE = [['turn0', 0.4, 0], ['turn0', 0.9, 1], ['vines1', 1, 1], ['sweep1', 0.2, 0], ['sweep1', 0.8, 0], ['vines2', 0.04, 1], ['vines2', 0.96, 1], ['bend2', 0.1, 0], ['bend2', 0.9, 0], ['rise1', 0.1, 1], ['rise1', 0.9, 1], ['horn1', 0.1, 0], ['turn3', 0.95, 0], ['vines3', 0.05, 1], ['vines3', 0.95, 1], ['sweep3', 0.1, 0], ['sweep3', 0.9, 0], ['vines4', 0.05, 1], ['vines4', 1, 1], ['last', 0.6, 0]];
const PLAZA = [['bay1', 0.5, 0], ['bay1', 0.62, 2.6], ['town', 0.02, 2.6], ['town', 0.1, 22], ['town', 0.52, 22], ['town', 0.6, 2.6], ['horn2', 0.8, 2.6], ['horn2', 0.96, 0]], STREET = [['bay2', 0.02, 0], ['bay2', 0.1, 13], ['horn2', 0.8, 13], ['horn2', 0.97, 0]];
const CUT = [['mouth', 0, 1], ['mouth', 0.7, 0.9], ['turn0', 0.3, 0], ['vines1', 0.98, 0], ['sweep1', 0.25, 1], ['sweep1', 0.75, 1], ['vines2', 0.02, 0], ['vines2', 0.98, 0], ['bend2', 0.25, 0.9], ['bend2', 0.75, 0.8], ['rise1', 0.05, 0], ['rise1', 0.95, 0], ['horn1', 0.2, 1], ['lip1', 0.9, 0.9], ['bay1', 0.5, 0.75], ['bay1', 0.9, 0.3], ['bay2', 0, 0], ['after', 0.3, 0], ['turn3', 0.2, 1], ['turn3', 0.8, 1], ['vines3', 0.02, 0], ['vines3', 0.98, 0], ['sweep3', 0.25, 1], ['sweep3', 0.75, 1], ['vines4', 0.02, 0], ['last', 0.2, 0], ['last', 0.8, 0.9], ['out', 1, 1]];
const FACE = [[O0, 0], [1.6, 0.1], [2.1, 0.7], [2.7, 2.5], [3.3, 3.9], [4.2, 4.9], [6.7, 5.7], [9.5, 6.3], [14, 7.2], [42, 12.5], [72, 17], [140, 27]], BANK = [[O0, 0], [1.6, 0.1], [2.7, 0.4], [4, 0.7], [9.5, 1.5], [24.5, 4], [42, 7.5], [72, 13], [140, 26]];
// The crater wall's beds from the sea up (m at their top): black lava, brown rubble, the red bed, grey ledges, a pink line, brown again. The cap is pale.
const WALL = [[1.2, WET], [11, LAVA], [20, BROWN], [33, CINDER], [37.5, LAVA], [52, BROWN], [56, GREY], [60, PINK], [69, GREY], [78, BROWN], [999, PUMICE]];

export function createRim({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, red, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'rim') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    for (const [k, L] of Object.entries({ brow: BROW, fall: FALL, townV: TOWNV, townM: TOWNM, vine: VINE, sqV: PLAZA, sqM: STREET, cut: CUT })) P[k] = L.map(([w, t, v]) => [P.at(w, t), v]);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const top = (i) => 27 + 6 * n1('rimTop', i, 120);
  const back = (i, d) => (26 * ease(120, 430, d) + 30 * ease(420, 860, d)) * (1 + 0.5 * n1('rimBack', i, 210));
  const wig = (i, n, side) => 0.8 * n2('rimWig', i, n * 3 + (side > 0 ? 500 : 0), 9, 1);
  const cleft = (i, v = 0) => clamp(1 - Math.abs(n1('rimCleft', i + 0.05 * v, 5.2)) / 0.22);
  const butt = (i) => 4.4 * n1('rimButt', i, 15) + 2.2 * n1('rimButt2', i, 5.5), scree = (i) => ease(0.15, 0.6, n1('rimScree', i, 13));
  // The brow at sample i: m from the road's edge, real m above the sea; the cliff's foot.
  const browO = (P, i) => { const m = P.m(i), t = on(P.townV, m); return on(P.brow, m) + (1 - 0.8 * t) * (1.6 * n1('rimBrow', i, 8) + 0.8 * n1('rimBrow2', i, 3)); }, browY = (P, i) => roadY(i) - on(P.fall, P.m(i)) - 0.5 * n1('rimBrowY', i, 9);
  const shoreD = (P, i) => { const Y = browY(P, i); return browO(P, i) + 7 + 0.56 * Y + Math.min(1, Y / 50) * (5 * n1('rimShore', i, 19) + 2.5 * n1('rimShore2', i, 6)); };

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
    const g = roadY(i), m = P.m(i), out = [];
    if (side === VAL) { const sq = on(P.sqV, m); if (on(P.townV, m) < 0.02) return out; const b = browO(P, i) - 2.5, Yb = browY(P, i), g1 = g - 0.5, k = (b - 2.15 - sq) / Math.max(4, g1 - Yb); for (let n = Math.ceil((DATUM - g + 1.1) / STEP); n < 40; n++) { const d = g1 - yV(n), o = 2.15 + sq + d * k * (1 + 0.1 * n1('rimSlopeV', i, 30)) + wig(i, n, side) * clamp(d / 2 - 0.5); if (yV(n + 1) < Yb - 1.2 || o > b) break; out.push([n, o]); } }
    else { const sq = on(P.sqM, m), v = on(P.vine, m), t = on(P.townM, m), T = sq + Math.max(v * 74, t * 44) * (1 + 0.2 * n1('rimEndM', i, 9)), s = mix(0.17, 0.27, t) * (1 + 0.2 * n1('rimSlopeM', i, 34)); if (T < sq + 4) return out; for (let n = Math.floor((DATUM - g - 0.7) / RISE); n > -40; n--) { const d = yM(n) - g, o = 2.6 + sq + Math.max(0, d - 1.1) / s + wig(i, n, side) * clamp(d - 1.1); if (o > T) break; out.push([n, o]); } }
    return out;
  }
  function col0(i, side) {
    const h = hold(i), Q = h < 1 ? plain(i * 2 + (side > 0 ? 1 : 0)) : null; if (h <= 0) return Q;
    const P = planAt(i), g = roadY(i), m = P.m(i), C = [], put = (key, o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p, key]); }, L = levels(P, i, side);
    C.push([O0, sec(i, side, O0), 0]);
    if (side === VAL) {
      const sq = on(P.sqV, m), b = browO(P, i), Yb = browY(P, i), D = shoreD(P, i), t0 = on(P.townV, m); put(1, 1.6, g + 0.03); put(2, 1.95 + sq, g + 0.04); put(3, 2.15 + sq, L.length ? yV(L[0][0]) + LIP : g - 0.25);
      for (const [n, o] of L) { put(100 + 2 * n, o, yV(n)); put(101 + 2 * n, o + 0.25, yV(n + 1) + LIP); }
      const oL = C.at(-1)[0], yL = real(C.at(-1)[1]), b1 = Math.max(b, oL + 1.5);
      for (let q = 1; q <= 4; q++) { const t = q / 4; put(1000 + q, mix(oL, b1, t), mix(yL, Yb, t ** 1.25) + (1 - t0) * Math.sin(Math.PI * t) * 0.5 * n2('rimLump', i * DS, t * 40, 11, 9)); }
      // the cliff: level beds, each a face and a ledge; pushed out and in by buttresses and clefts; rubble lying against it here and there
      const run = Math.max(8, D - 2.5 - b1), bu = butt(i), s = scree(i), c = cleft(i), yF = 2 + 0.8 * n1('rimFoot', i, 3);
      const lin = (Y) => { const t = clamp((Yb - Y) / (Yb - yF)), w = Math.sin(Math.PI * clamp(t, 0, 1)) ** 0.7; return b1 + 0.6 + run * mix(t ** 1.12, t, s) + w * (bu * (1 - 0.5 * s) - 3.4 * c * (1 - s)); };
      for (let k = Math.floor((Yb - 1.4) / BED); k >= 1; k--) { const Yk = k * BED + 1.8 * (hash(ch('rimBedAt'), k) - 0.5); if (Yk > Yb - 1 || Yk < yF + 1.5) continue; const half = (run * BED) / Math.max(20, Yb) / 2, low = Yk < 0.42 * Yb ? s : s * 0.55, a = (0.45 + 0.5 * hash(ch('rimHard'), k)) * (1 - 0.85 * low) * ease(0, 5, Yb - Yk), e = half * a, j = 0.7 * n2('rimJag', i, k * 3, 2.2, 1) * (1 - low), oc = lin(Yk); put(1100 + 2 * (40 - k), oc - e + j, Yk + 0.4 * n2('rimLv', i, k, 3, 1)); put(1101 + 2 * (40 - k), oc + e + j, Yk - 0.5 - 0.5 * a + 0.4 * n2('rimLv', i, k + 50, 3, 1)); }
      const kn = (q) => 0.9 * n2('rimKnob', i, q, 1.6, 0.8); put(1300, Math.max(D - 2.4 - 0.9 * c, C.at(-1)[0] + 0.3), yF + 0.3 * kn(1)); put(1301, D - 0.8, 1.2 + 0.4 * kn(2)); put(1302, D, 0.45); put(1303, D + 0.9, -0.6); put(1304, D + 6, -4); put(1305, D + 30, -10); put(1306, D + 90, -12);
    } else {
      const sq = on(P.sqM, m), rock = on(P.cut, m), tall = 1 + 0.35 * n1('rimTall', i, 11), w = cleft(i, 40); put(1, 1.6, g + 0.05); put(2, 2 + sq, g + 0.1);
      let was = g + 0.1; for (const [n, o] of L) { put(100 + 2 * (UP - n), o, was); put(101 + 2 * (UP - n), o + 0.3, yM(n)); was = yM(n) + LIP; }
      const oL = C.at(-1)[0], yL = real(C.at(-1)[1]), walls = L.length > 0, nat = (o) => { const u = o - sq, y = g + mix(on(BANK, u), on(FACE, u) * (u < 10 ? tall : mix(tall, 1, ease(10, 30, u))), rock); return mix(yL + 0.16 * (o - oL), y, ease(0, walls ? 60 : 2, o - oL)) + ease(5, 26, o - oL) * 1.5 * n2('rimHill', i * DS, o, 34, 24); };
      if (!walls) for (let q = 1; q <= 9; q++) { const o = oL + 11 * (q / 9) ** 1.5, u = o - sq, r = rock * ease(1.7, 3, u) * (1 - ease(9, 12, u)); put(400 + q, o + r * (0.8 * n2('rimJut', i, q + i * 0.12, 3.4, 1.6) + 1.2 * w + 0.3) * clamp((u - 1.9) * 0.8), nat(o) + r * 0.4 * n2('rimJagM', i, q, 1.5, 1.2)); }
      const o0 = C.at(-1)[0]; for (let q = 1; q <= 11; q++) { const o = mix(o0 + 0.4, 141, (q / 11) ** 1.35); put(2000 + q, o, nat(o)); }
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
  // The shelves across sample i: [{ n, a, b, Y }] (m from the road's edge, real m above the sea), from the road outward.
  const flats = memo(6000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; if (!own(i) || hold(i) < 1) return []; const P = plan(i), L = levels(P, i, side), sq = on(side === VAL ? P.sqV : P.sqM, P.m(i)); return side === VAL ? [...L.map(([n, o], k) => ({ n, a: k ? L[k - 1][1] + 0.25 : 2.15 + sq, b: o, Y: yV(n) + LIP / 2 })), ...(L.length ? [{ n: L.at(-1)[0] + 1, a: L.at(-1)[1] + 0.25, b: browO(P, i) - 0.5, Y: yV(L.at(-1)[0] + 1) + LIP, last: true }] : [])] : L.map(([n, o], k) => ({ n, a: o + 0.3, b: k + 1 < L.length ? L[k + 1][1] : o + 7, Y: yM(n) + LIP / 2 })); }), flatsOf = (i, side) => flats(i * 2 + (side > 0 ? 1 : 0));

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('rimHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('rimTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  // The crater's wall: level beds of one colour each, their line a little broken; pale at the top; dark where it is split.
  const stone = (x, Y, z, id, c = 0, cap = 1e3) => { const y = Y + 1.5 * n2('rimBand', x + z, Y, 15, 12); if (Y > cap - 5.5 + 2 * n2('rimCap', x + z, 0, 17, 1)) return field(PUMICE, 'rimPale', x + z, Y * 2, 7, id); let k = 0; while (WALL[k][0] < (k ? y : Y)) k++; const bed = Math.floor(y / 2.1), f = field(WALL[k][1], 'rimRock', x * 0.7 + z, Y * 2.4, 9, id).multiplyScalar(0.93 + 0.13 * hash(ch('rimBeds'), bed)); return c > 0.45 && k > 1 ? f.lerp(tint(CLEFT, id, 4), 0.7) : f; };
  const dust = (x, z, id, big = 1) => { const v = n2('rimDust', x, z, 12 * big, 12 * big) + 0.45 * n2('rimDust2', x, z, 4.5, 4.5); return v > 0.55 ? field(SCRUB, 'rimScrub', x, z, 7, id) : v > 0.42 && big < 2 ? tint(HEATH, id, 3) : v > 0 ? straw(field(DRY, 'rimStraw', x, z, 8, id)) : field(ASH, 'rimAsh', x, z, 9, id); };
  function hue(P, i, side, key, o, p, fl, id) {
    const Y = real(p), m = P.m(i), sq = on(side === VAL ? P.sqV : P.sqM, m), town = on(side === VAL ? P.townV : P.townM, m), wall = key >= 100 && key < 400 && key % 2 === 0;
    if (key < 2) return sq > 0.6 && o > 1.5 ? tint(SLAB, id, 3, 0.04) : field(ASH, 'rimAsh', p[0], p[2], 6, id);
    if (side === VAL) {
      if (key === 2 || wall) return town > 0.3 ? tint(WHITE, id >> 2, 2, 0.02) : tint(BLACKWALL, id, 2, 0.1); if (key < 1000) return town > 0.3 ? tint(SLAB, (i >> 1) * 64 + (key & 63), 4, 0.04) : dust(p[0], p[2], id);
      const Yb = browY(P, i); if (key < 1004) return town > 0.6 && key < 1002 ? tint(SLAB, (i >> 1) * 64 + 9, 4, 0.04) : fl < 0.6 ? field(PUMICE, 'rimPale', p[0], p[2], 7, id) : dust(p[0], p[2], id);
      const s = scree(i), c = cleft(i + 0.5); if (key < 1300 && key > 1101 && s > 0.5 && Y < Yb * 0.6 && fl > 0.5) return field(Y > 30 ? BROWN : GREY, 'rimFan', p[0] + p[2], Y, 11, id).multiplyScalar(1.05); return stone(p[0], Y, p[2], id, c, town > 0.5 ? Yb + 2 : Yb); }
    if (wall) return town > 0.3 ? tint(hash(ch('rimWallKind'), i >> 4, key) < 0.6 ? WHITE : BLACKWALL, id, 2, 0.06) : tint(BLACKWALL, id, 2, 0.14); if (key < 400) return town > 0.3 ? (o < 2 + sq ? tint(SLAB, id, 3, 0.04) : field(ASH, 'rimAsh', p[0], p[2], 6, id)) : on(P.vine, m) > 0.5 && hash(ch('rimField'), key, P.st) < 0.66 ? field(SOIL, 'rimSoil', p[0], p[2], 9, id) : dust(p[0], p[2], id);
    if (o < 26 && fl < mix(0.6, 0.9, on(P.cut, m))) return Y - roadY(i) < 1.6 + 1.4 * n1('rimSill', i, 6) && hash(ch('rimSills'), i >> 4) < 0.5 ? tint(BROWN, id, 8, 0.08) : field(PUMICE, 'rimPale', p[0] + p[2], Y * 2, 5, id).multiplyScalar(0.94 + 0.1 * hash(ch('rimBeds'), Math.floor(Y / 1.1))); return dust(p[0], p[2], id);
  }
  const paint = (p, fl, id) => (fl < 0.6 ? stone(p[0], 75, p[2], id) : dust(p[0], p[2], id, 2.6)); // (the hill behind: moor.js's net)
  const verge = (i, side, k, c) => { if (!own(i)) return c; const P = plan(i), v = hash(ch('rimVerge'), i >> 1, k + side * 8); return on(side === VAL ? P.sqV : P.sqM, P.m(i)) > 0.6 ? tint(SLAB, i >> 1, k + 20 + side, 0.04) : v < 0.75 ? tint(ASH, i >> 1, k + 20 + side, 0.06) : straw(tint(DRY, i >> 1, k + 40 + side, 0.06)); };

  // ---- what stands on it ----
  // A plot on shelf n between X0 and X1, from oa(X) at its back out to ob(X) (or the other way about on the land side): its four corners and its frame.
  const shelf = (X, side, n) => { const a = Math.floor(X + 1e-9), t = X - a, f = (i) => flatsOf(i, side).find((e) => e.n === n), A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? { a: mix(A.a, B.a, t), b: mix(A.b, B.b, t), last: A.last || B.last } : null; };
  function plot(X0, X1, side, o) { // o: [back at X0, back at X1, front at X1, front at X0]
    const q = [[X0, o[0]], [X1, o[1]], [X1, o[2]], [X0, o[3]]].map(([X, v]) => at(X, side, v)); if (q.some((p) => !p)) return null; const [k0, k1, f1, f0] = q.map((p) => [p[0], p[2]]), e = [f1[0] - f0[0], f1[1] - f0[1]], l = Math.hypot(...e), M = [(f0[0] + f1[0]) / 2, (f0[1] + f1[1]) / 2]; let n = [e[1] / l, -e[0] / l]; if (n[0] * (M[0] - (k0[0] + k1[0]) / 2) + n[1] * (M[1] - (k0[1] + k1[1]) / 2) < 0) n = [-n[0], -n[1]];
    const t = [n[1], -n[0]], loc = (p) => [(p[0] - M[0]) * t[0] + (p[1] - M[1]) * t[1], (p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]], F = [loc(f0), loc(f1)].sort((a, b) => a[0] - b[0]), K = [loc(k0), loc(k1)].sort((a, b) => a[0] - b[0]); return { X: (X0 + X1) / 2, x: M[0], z: M[1], n, t, front: F, back: K, W: F[1][0] - F[0][0] }; }
  function things(P) {
    if (P.T) return P.T; const h = (n, k = 0) => hash(ch('rimThing'), P.st * 64 + n, k), houses = [], lanes = [], chapels = [], [a, b] = [P.X(P.at('bay1', 0.5)), P.X(P.at('horn2', 0.95))].sort((p, q) => p - q), [c, d] = [P.X(P.at('bay2', 0.12)), P.X(P.at('horn2', 0.78))].sort((p, q) => p - q);
    const len = (X0, X1, side, o) => { const p = at(X0, side, o), q = at(X1, side, o); return p && q ? Math.hypot(p[0] - q[0], p[2] - q[2]) : 0; };
    for (let X = a + 6, k = 0; X < b - 4; X += 10 + 5 * h(1, k), k++) lanes.push({ X, k, w: 0.85 }); // (stairs straight down between the houses)
    const cut = [a, ...lanes.map((l) => l.X), b], mid = (a + b) / 2, half = (b - a) / 2;
    const row = (side, n, no, x0, x1) => { for (let g = 0; g + 1 < cut.length; g++) { const X0 = Math.max(x0, cut[g] + 0.55), X1 = Math.min(x1, cut[g + 1] - 0.55), M = (X0 + X1) / 2; if (X1 - X0 < 1.6) continue; const E = shelf(M, side, n); if (!E) continue; const L = len(X0, X1, side, side === VAL ? E.a + 4 : E.b - 3), N = Math.max(1, Math.round(L / (5.2 + 1.6 * h(3, g)))), w = Array.from({ length: N }, (_, q) => 0.75 + 0.5 * h(4 + no, g * 16 + q)), sum = w.reduce((p, q) => p + q, 0); let X = X0;
      for (let q = 0; q < N; q++) { const Xa = X, Xb = (X += ((X1 - X0) * w[q]) / sum), r = (v) => hash(ch('rimHouse'), (P.st * 4096 + g * 16 + q) * 2 + (side > 0 ? 1 : 0), no * 64 + v), A = shelf(Xa, side, n), B = shelf(Xb, side, n); if (!A || !B) continue; const far = Math.abs(M - mid) / half, deep = Math.min(A.b - A.a, B.b - B.a); if (deep < (side === VAL ? 3.7 : 5.4)) continue;
        const full = side === VAL ? 0.97 - 0.5 * ease(0.62, 1, far) - 0.04 * no : 0.92 - 0.14 * no - 0.3 * ease(0.5, 1, far); if (r(0) > full) continue; const dep = Math.min(deep - (A.last || B.last ? 0.6 : side === VAL ? mix(0.55, 1.5, ease(4, 6, deep)) : 1.5), 4.3 + 1.3 * r(1)), jut = Math.min(0.35, deep - dep - 0.4) * r(2), s = side === VAL ? plot(Xa, Xb, side, [A.a + 0.02, B.a + 0.02, B.a + dep + jut * r(3), A.a + dep + jut * r(4)]) : plot(Xa, Xb, side, [A.b - 0.05, B.b - 0.05, B.b - dep - 0.3, A.b - dep - 0.3]); if (!s || s.W < 2.6 || s.W > 11.5) continue;
        const v = r(5), big = no > 0 && side === VAL ? v > 0.84 : side === MTN ? v > 0.72 : v > 0.965, kind = big ? 'tall' : v < 0.36 ? 'vault' : v < 0.56 ? 'squared' : 'cube', col = r(6); houses.push({ ...s, kind, side, shelf: n, no, k: houses.length, Y: (side === VAL ? yV(n) : yM(n)) + LIP / 2, deep: dep, hue: col < 0.83 ? 0 : col < 0.88 ? 1 : col < 0.92 ? 2 : col < 0.94 ? 3 : col < 0.985 ? 4 : 5, q: r(7), foot: side === VAL && (A.last || B.last) }); } } };
    const nV = new Set(), nM = new Set(); for (let i = Math.ceil(a); i < b; i++) { for (const e of flatsOf(i, VAL)) nV.add(e.n); } for (let i = Math.ceil(c); i < d; i++) for (const e of flatsOf(i, MTN)) nM.add(e.n);
    for (const [no, n] of [...nV].sort((p, q) => p - q).entries()) row(VAL, n, no, a, b); for (const [no, n] of [...nM].sort((p, q) => q - p).entries()) if (no < 5) row(MTN, n, no, c, d);
    // the street's own row, along the land side of the road
    for (let g = 0; g + 1 < cut.length; g++) { const X0 = Math.max(c, cut[g] + 0.6), X1 = Math.min(d, cut[g + 1] - 0.6); if (X1 - X0 < 3) continue; const L = len(X0, X1, MTN, 5), N = Math.max(1, Math.round(L / 8.2)), w = Array.from({ length: N }, (_, q) => 0.8 + 0.4 * h(30, g * 8 + q)), sum = w.reduce((p, q) => p + q, 0); let X = X0;
      for (let q = 0; q < N; q++) { const Xa = X, Xb = (X += ((X1 - X0) * w[q]) / sum), r = (v) => h(32 + v, g * 8 + q), f = 4.6 + 0.5 * r(0), s = plot(Xa, Xb, MTN, [f + 7.6, f + 7.6, f, f]); if (s) { const i = Math.floor(s.X), v = r(1); houses.push({ ...s, kind: v < 0.5 ? 'shop' : 'tall', side: MTN, no: -1, k: houses.length, Y: Math.min(roadY(Math.floor(Xa)), roadY(Math.ceil(Xb))) + 0.1, deep: 7.6, hue: [0, 0, 2, 0, 4, 1, 0, 3, 0][Math.floor(r(2) * 9)], q: r(3), i, street: true }); } } }
    // churches: the great one on its court by the road; small ones in place of a house
    const spot = (leg, f, side, o) => { const X = P.X(P.at(leg, f)), i = Math.round(X), p = at(X, side, o), e = S(i); if (!p) return null; const n = [Math.cos(e.h) * VAL, -Math.sin(e.h) * VAL]; return { X, x: p[0], z: p[2], Y: real(p), n, t: [n[1], -n[0]] }; };
    const church = spot('town', 0.31, VAL, 14.2); { const V = houses.filter((e) => e.side === VAL && e.no > 0 && e.no < 5 && e.W > 4.4 && Math.abs(e.X - church.X) > 12); for (let q = 0; q < 3; q++) { const e = V[Math.floor(V.length * (q + 0.2 + 0.6 * h(60, q)) / 3)]; if (e) { e.kind = 'chapel'; e.hue = 0; e.dome = q !== 1; } } }
    for (const [q, [leg, f, side, o]] of [['sweep1', 0.5, VAL, 13], ['sweep3', 0.24, VAL, 15]].entries()) { const e = spot(leg, f, side, o); if (e) chapels.push({ ...e, k: q, dome: q === 1 }); }
    const mills = [['after', 0.06, VAL, 15.5], ['after', 0.46, VAL, 14.5], ['after', 0.86, VAL, 12.5], ['rise1', 0.5, MTN, 15]].map(([leg, f, side, o], k) => ({ ...spot(leg, f, side, o), k, ruin: k === 3 }));
    const light = spot('horn1', 0.5, VAL, 20), plug = spot('sweep3', 0.52, VAL, 37), quay = (() => { const X = P.X(P.at('bay1', 0.72)), i = Math.round(X), D = shoreD(P, i), p = flat(i, VAL, D), q = flat(i, VAL, D + 4), l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; return { X, i, x: p[0], z: p[2], Y: 0, D, n, t: [n[1], -n[0]] }; })();
    // what stands on the court: tables under canvas and straw, low white benches, jars
    const court = [['brolly', 0.125, 18.5], ['shade', 0.155, 15.2], ['brolly', 0.185, 19], ['bench', 0.16, 7.5], ['jars', 0.205, 20], ['shade', 0.445, 18.8], ['brolly', 0.462, 14.6], ['bench', 0.44, 7.5], ['jars', 0.42, 20.2], ['shade', 0.49, 14.2]].map(([kind, f, o], k) => ({ ...spot('town', f, VAL, o), kind, k }));
    const isle = (() => { const i = Math.round(P.X(P.at('bay2', 0.1))), p = flat(i, VAL, 560); return { X: i, x: p[0], z: p[2] }; })();
    return (P.T = { houses, lanes, church, chapels, mills, light, plug, quay, isle, court });
  }
  const inside = (s, x, z, r) => { const u = (x - s.x) * s.t[0] + (z - s.z) * s.t[1], w = (x - s.x) * s.n[0] + (z - s.z) * s.n[1]; return u > Math.min(s.front[0][0], s.back[0][0]) - r && u < Math.max(s.front[1][0], s.back[1][0]) + r && w < r + 0.3 && w > Math.min(s.back[0][1], s.back[1][1]) - r; }, off = (s, x, z) => Math.hypot(x - s.x, z - s.z);
  const clear = (P, x, z, r) => { const T = things(P); return off(T.church, x, z) > 11 + r && T.chapels.every((s) => off(s, x, z) > 6 + r) && T.mills.every((s) => off(s, x, z) > 5.5 + r) && off(T.light, x, z) > 12 + r && !T.houses.some((s) => Math.abs(s.x - x) < 14 && Math.abs(s.z - z) < 14 && inside(s, x, z, r)); };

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
    for (const P of near(i0, i1)) { const V = things(P); yield; if (V.plug.X >= i0 && V.plug.X < i1) { const b = V.plug, rock = (x, Y, z, id, c) => stone(x, Y, z, id, c, 1e3), sc = (x, z, id) => dust(x, z, id), G = b.Y; red().mass(T, b.x, b.z, G - 2, 17, 13, P.st * 64 + 1, { rock, scrub: sc, sink: 60 }); red().mass(T, b.x + b.n[0] * 3, b.z + b.n[1] * 3, G + 6, 10.5, 19, P.st * 64 + 2, { rock, scrub: sc, sink: 12 }); red().mass(T, b.x + b.t[0] * 13, b.z + b.t[1] * 13, G - 4, 9, 9, P.st * 64 + 3, { rock, scrub: sc, sink: 50 }); yield; } }
  }

  // ---- what grows ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 1)), b = at(X, side, o + 1); return a && b ? Math.abs(real(b) - real(a)) / 2 : 9; };
  const LEAF = [0x7ea043, 0x709438, 0x8cae4c, 0x688a34], PINES = [0x557f5c, 0x4a7453, 0x628a62];
  function* trees(i0, i1) {
    for (const P of near(i0, i1)) { const h = (n, k) => hash(ch('rimTree'), P.st * 512 + k, n);
      // pines with whitewashed trunks along the land side where the town begins and ends; a few lone ones by the fields
      const [c, d] = [P.X(P.at('bay2', 0.12)), P.X(P.at('horn2', 0.8))].sort((p, q) => p - q);
      for (let k = 0; k < 26; k++) { const X = k < 7 ? c - 3 - k * 4.2 : k < 14 ? d + 4 + (k - 7) * 4.2 : P.a + (P.b - P.a) * h(1, k), o = k < 14 ? 4.4 + h(2, k) : 7 + 20 * h(2, k); if (X < i0 || X >= i1 || !own(Math.floor(X)) || hold(X) < 1) continue; const p = at(X, MTN, o); if (!p || slopeAt(X, MTN, o) > 0.5 || !clear(P, p[0], p[2], 1.5)) continue; const z = 0.6 + 0.25 * h(3, k); yield { kind: 'aleppo', q: h(4, k), p, yaw: h(5, k) * 6.283, z, zy: z, hex: PINES[k % 3], mh: -1, white: k < 14 }; }
      for (const [k, [leg, f, o]] of [['town', 0.13, 5], ['town', 0.5, 5], ['town', 0.5, 18], ['bay2', 0.5, 3.4], ['horn2', 0.3, 3.4]].entries()) { const X = P.X(P.at(leg, f)); if (X < i0 || X >= i1) continue; const p = at(X, VAL, o); if (p && clear(P, p[0], p[2], 0.6)) yield { kind: k & 1 ? 'fanpalm' : 'datepalm', q: h(6, k), p, yaw: h(7, k) * 6.28, z: 0.78, zy: 0.7 }; } }
  }
  // Low things in rows and drifts, drawn as heads of a few facets: basket vines in the fields, cushions of scrub on the slopes.
  function growth(i0, i1) {
    const pos = [], rgb = [], C = new THREE.Color();
    const head = (p, r, H, hex, h, N, bowl) => { C.set(hex); const [x, y, z] = p, t = h(20) * 6.28, ring = (f, v, e) => Array.from({ length: N }, (_, q) => { const a = t + (q / N) * 6.283, k = r * f * (0.84 + 0.32 * h(21 + ((q + e) % N))); return [x + Math.cos(a) * k, y + v * (0.86 + 0.28 * h(30 + q + e)), z + Math.sin(a) * k]; }), A = ring(0.8, -0.3, 0), B = ring(1, H * 0.62, 1), D = bowl ? [x, y + H * 0.5, z] : [x, y + H, z]; A.forEach((v) => (v[1] = y - 0.3));
      const E = bowl ? ring(0.55, H, 2) : null, put = (m, ...T) => { for (const v of T) pos.push(...v); for (let e = 0; e < 3; e++) rgb.push(C.r * m, C.g * m, C.b * m); };
      for (let q = 0; q < N; q++) { const j = (q + 1) % N, m = 1.08 - 0.12 * (q % 3); put(m * 0.74, A[q], B[q], B[j]); put(m * 0.74, A[q], B[j], A[j]); if (E) { put(m, B[q], E[q], B[j]); put(m * 0.96, E[q], E[j], B[j]); put(m * 0.8, E[q], D, E[j]); } else put(m * 1.06, B[q], D, B[j]); } };
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i), v = on(P.vine, m);
      if (v > 0.5) for (const e of flatsOf(i, MTN)) { if (hash(ch('rimField'), 101 + 2 * (UP - e.n), P.st) >= 0.66) continue; for (let o = Math.ceil((e.a + 1.1) / 2.4) * 2.4; o < Math.min(e.b - 0.9, 66); o += 2.4) { const k = Math.round(o / 2.4), h = (n) => hash(ch('rimVine'), i * 64 + k, n); if (((i + k) % 1) || h(0) < 0.1) continue; const p = at(i + 0.25 * h(1), MTN, o + 0.3 * h(2)); if (p && clear(P, p[0], p[2], 0.6)) head(p, 0.55 + 0.16 * h(3), 0.5 + 0.16 * h(4), LEAF[Math.floor(h(5) * 4)], h, 5, o < 30); } }
      for (const side of [MTN, VAL]) for (let q = 0; q < 5; q++) { const h = (n) => hash(ch(side > 0 ? 'rimCushV' : 'rimCushM'), i * 8 + q, n), far = side > 0 ? browO(P, i) + 1 : 90, o = 2.8 + (far - 2.8) * h(0) ** 1.2, X = i + h(1), p = at(X, side, o); if (!p || on(side > 0 ? P.townV : P.townM, m) > 0.02 || (side === MTN && v > 0.3 && o < 74 && h(2) < 0.72) || slopeAt(X, side, o) > 0.7) continue; const w = n2('rimDust', p[0], p[2], 12, 12); if (h(3) > 0.5 + 0.6 * w || !clear(P, p[0], p[2], 0.8)) continue; const r = 0.3 + 0.75 * h(4) ** 1.6; if (o < 2.6 + r) continue; head(p, r, r * 0.8, h(5) < 0.16 ? HEATH[q & 1] : SCRUB[Math.floor(h(6) * 4)], h, 5, false); } }
    return pos.length ? { pos, rgb } : null;
  }
  // The black island out in the crater: new lava, all lumps, a rust-red hollow at its top; seen from afar.
  function afar(i0, i1) {
    const pos = [], rgb = []; for (const P of near(i0, i1)) { const I = things(P).isle; if (!(I.X >= i0 && I.X < i1)) continue; const N = 40, M = 9, pt = (r, k) => { const t = r / M, a = (k / N) * 6.2832, R = (150 + 46 * n2('rimIsle', Math.cos(a) * 3 + P.st * 9, Math.sin(a) * 3, 1, 1)) * t ** 0.85, x = I.x + Math.cos(a) * R * 0.62, z = I.z + Math.sin(a) * R, Y = r === M ? -2 : 3 + 29 * (1 - t) ** 1.3 * (1 - 0.55 * (1 - ease(0, 0.25, t))) + 5.5 * n2('rimIsle2', x, z, 13, 13) * (1 - 0.5 * t); return [x, drop(Y, z), z]; };
      for (let r = 0; r < M; r++) for (let k = 0; k < N; k++) for (const T of r ? [[pt(r, k), pt(r, (k + 1) % N), pt(r + 1, k)], [pt(r, (k + 1) % N), pt(r + 1, (k + 1) % N), pt(r + 1, k)]] : [[pt(0, 0), pt(1, (k + 1) % N), pt(1, k)]]) { const u = [0, 1, 2].map((q) => T[1][q] - T[0][q]), v = [0, 1, 2].map((q) => T[2][q] - T[0][q]), up = u[2] * v[0] - u[0] * v[2], c = r < 3 && hash(ch('rimIsle3'), k, r) < 0.5 ? tint(CINDER, k * 9 + r, 3, 0.1).lerp(new THREE.Color(LAVA[0]), 0.5) : tint(r === M - 1 ? WET : LAVA, k * 9 + r, 1, 0.14); pos.push(...(up < 0 ? [T[0], T[2], T[1]] : T).flat()); for (let q = 0; q < 3; q++) rgb.push(c.r, c.g, c.b); } }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, h = (n) => hash(ch('rimDress'), i, n), town = on(P.townV, P.m(i)) + on(P.townM, P.m(i));
      for (let k = 0; k < 7; k++) { const side = k & 1 ? VAL : MTN; if (town > 0.02) continue; const o = 2.4 + 10 * h(k) ** 1.5, p = at(i + h(k + 7), side, o); if (!p || slopeAt(i, side, o) > 0.6 || !clear(P, p[0], p[2], 0.4)) continue; if (h(k + 14) < 0.6) kit.bents(T, p, 0.2 + 0.26 * h(k + 21), kit.tint(DRY, id + k, 5, 0.1), id + k, false); else if (h(k + 14) > 0.8) { const l = 0.18 + 0.5 * h(k + 28) ** 2; kit.block(T, p, l, l * 0.8, l * 0.7, h(k + 35) * 6.28, kit.tint(h(k + 42) < 0.6 ? LAVA : BROWN, id + k, 7, 0.1), id + k, { sides: 5, sink: 0.25 }); } }
      for (let k = 0; k < 2; k++) if (h(k + 50) < 0.55) { const D = shoreD(P, i), p = at(i + h(k + 52), VAL, D - 2.6 * h(k + 54)), l = 0.8 + 2.4 * h(k + 56) ** 3; if (p) kit.block(T, p, l * 1.2, l, l * 0.7, h(k + 58) * 6.28, kit.tint(real(p) < 1 ? WET : LAVA, id + k + 8, 7, 0.1), id + k + 8, { sides: 5, sink: 0.4 }); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => { const T = things(P), M = (e) => Math.round(e.X * DS); return { m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), houses: T.houses.length, church: M(T.church), mills: T.mills.map(M), light: M(T.light), plug: M(T.plug), quay: M(T.quay), chapels: T.chapels.map(M) }; });
  const weight = (i, what) => { const P = own(i) ? plan(i) : null; return P ? on(P[what], P.m(i)) * (hold(i) >= 1 ? 1 : 0) : 0; }; // ('townV', 'townM', 'vine', 'sqV', 'sqM', 'cut')
  return { footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, growth, afar, dress, verge, paint, things, flats: flatsOf, shelf, clear, marks, real, roadY, drop, flat, landY, stone, weight, browO, browY, shoreD,
    shelfStep: STEP, wallAt: () => 2, sandAt: () => 0, bare: (i) => weight(i, 'townV') > 0.02 && weight(i, 'sqV') > 0.5, tan: BLACKWALL, cope: 0xf4f1e8 }; // (what redworks.js's parapet asks of a coast)
}
