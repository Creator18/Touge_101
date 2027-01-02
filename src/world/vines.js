import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// The Riviera's open country (design/zones/riviera-vines.md): vineyards between the pine hills and the sea. The road runs through combed blocks of vines, each one
// colour, into the green tunnel of an old plane avenue, past a bastide on its terrace and a bowl of stone steps, round a nose over the sea, by a tasting hut, and
// out level through vines: to a tunnel, a fork (fork.js) or a crossroads. The crossroads' own stretch ('croisee', crossroad.js) lies on this land too.
//
//   const vine = createVines({ …, coves: path.coves, crossOf });      (the same calls as olives.js, whose columns of land these are)
//   things(P)      what stands on it: { bastide, mas, huts, tasting, shed, oratory, gates, trees, cars, keep }
//   rows(i0, i1)   the vines' rows whose road end lies there: { plot, L: [{ x, z, Y, o, w }] }
//
// A plot is a block of one thing and one colour, square to the road's edge: [side, from, to, m from the edge, m deep, what, autumn colour, earth]. Its rows are straight
// in plan whatever the road does; where two plots would overlap on a bend the first has the ground. From 2.6 m out the land's columns run straight across the coast.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return b ? mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))) : a[1]; };
const CELL = 4, HOLD = 12, O0 = 1.15, LR = 3, TS = 3, NB = 10, TB = 7, BEDS = 3;
export const VINE_END = 37;
const STRAW = [0xdcc184, 0xd2b677, 0xe5cd95], GRASS = [0x9db36a, 0xa9bb76, 0x93a95f], GREEN = [0xbfb583, 0xc8be8f, 0xb4ab7a], FLOOR = [0xc9a877, 0xbd9b6c, 0xd3b485], MAQUIS = [0x93945f, 0x878a57, 0x9fa06b];
export const EARTHS = { red: [0xc98a5e, 0xc28459, 0xd09164], brown: [0xae8763, 0xa9825f, 0xb58f6b], pale: [0xd9bf98, 0xd3b890, 0xdfc7a2] };
export const STONES = [0xcbc5b6, 0xbfb8a8, 0xd8d2c3, 0xb4ada0, 0xcdbfa6], CAPSTONE = [0xddd7c9, 0xd2cbbb];
const WHITE = [0xe2d8c4, 0xd6cbb5, 0xeae2d1], ORANGE = [0xd29a6c, 0xc88c60, 0xdba679], GREY = [0xb2afae, 0xa6a3a4, 0xbebbb8], PEBBLE = [0xe6e0d4, 0xdad3c6, 0xeee9de], GRAVEL = [0xdcc8a8, 0xd1bc9b, 0xe5d3b6];
// One colour to a plot, its greens chosen so that the season shader turns them all one way (the sheet's table); mh holds every facet there (trees.js).
export const LEAVES = { crimson: { hex: [0x83b04c, 0x7da444, 0x6c9845], mh: 0.21 }, orange: { hex: [0x86b04b, 0x78a445, 0x709842], mh: 0.6 }, gold: { hex: [0x88b04a, 0x7aa446, 0x93b857], mh: 0.86 } };
const PINE = [0x4c8260, 0x41775a, 0x3a6b52, 0x568b62], ALEPPO = [0x6b8a4e, 0x5f7e47, 0x789757], CYP = [0x3f5f44, 0x38563f, 0x48694d], BUSHES = [0x6f8a58, 0x7c9665, 0x63804f], SILVER = [0xb1bfa0, 0xa4b293, 0xbccaae], PLANES = [0x8fae5c, 0x86a654, 0x98b666];

// The road, laid out in one go: [what, m long or [degrees (+: to the sea), radius], the road's height at its end]. Never flipped: a fork lies past its far end.
export function vineLegs(r) {
  const s = (m) => m * (0.97 + 0.06 * r());
  return layLegs([['mouth', 60, 37], ['turn0', [26, 150], 37], ['rows', s(130), 38], ['turn1', [-30, 160], 40], ['avenue', 280, 44], ['turn2', [-34, 150], 46], ['bastide', s(90), 47], ['bowl', [62, 120], 43], ['nose', [-70, 115], 37], ['view', s(70), 33],
    ['low', [40, 140], 29], ['pines', s(95), 29], ['tasting', [-36, 150], 32], ['climb', [52, 130], 36], ['oratory', s(60), 37], ['level', [-10, 300], 37], ['run', s(191), 37]], false, VINE_END);
}
// [leg, how far along it, value], and after them what the crossroads' stretch has, all along.
// Sea side. A flat strip beside the road (the lay-by of the tasting hut). The wall that holds the road up. How steep the vines' ground falls; how far off the shore is, how wide its beach, how high a bluff over it.
const LAY = [['mouth', 0, 0.3], ['tasting', 0.16, 0.4], ['tasting', 0.27, 8], ['tasting', 0.78, 8], ['tasting', 0.9, 0.4], ['run', 1, 0.3]];
const HELD = [['mouth', 0.3, 0.6], ['turn0', 0.5, 0.2], ['avenue', 0.5, 0.15], ['turn2', 0.5, 0.5], ['bastide', 0.5, 0.6], ['bowl', 0.5, 0.4], ['nose', 0.4, 1.7], ['nose', 0.8, 1.2], ['view', 0.5, 0.3], ['low', 0.5, 0.9], ['pines', 0.5, 0.4], ['tasting', 0.5, 0.3], ['climb', 0.5, 0.4], ['run', 0.1, 0.2]];
const FALL = [['mouth', 0.3, 0.3], ['turn0', 0.5, 0.12], ['rows', 0.5, 0.08], ['avenue', 0.5, 0.06], ['turn2', 0.5, 0.11], ['bastide', 0.5, 0.13], ['bowl', 0.5, 0.12], ['nose', 0.4, 0.36], ['view', 0.2, 0.17], ['low', 0.2, 0.16], ['low', 0.6, 0.24], ['pines', 0.5, 0.13], ['tasting', 0.5, 0.09], ['climb', 0.5, 0.11], ['run', 0.2, 0.08]];
const SHORE = [['mouth', 0, 120], ['turn0', 0.6, 176], ['rows', 0.5, 200], ['avenue', 0.3, 212], ['avenue', 0.8, 204], ['bastide', 0.5, 200], ['bowl', 0.4, 184], ['bowl', 0.9, 150], ['nose', 0.3, 104], ['nose', 0.6, 88], ['view', 0.3, 112], ['view', 0.8, 112], ['low', 0.35, 84], ['low', 0.7, 80], ['pines', 0.4, 104], ['tasting', 0.5, 142], ['climb', 0.5, 178], ['level', 0.5, 190], ['run', 0.4, 184], ['run', 0.95, 132]];
const BEACH = [['mouth', 0, 6], ['bowl', 0.8, 6], ['nose', 0.5, 4], ['view', 0.5, 9], ['low', 0.3, 16], ['low', 0.8, 16], ['pines', 0.6, 7], ['run', 0.5, 7]], BLUFF = [['mouth', 0.5, 2], ['rows', 0.5, 4], ['bowl', 0.7, 5], ['nose', 0.4, 7], ['view', 0.4, 2], ['low', 0.3, 0.3], ['low', 0.8, 0.2], ['pines', 0.5, 3], ['climb', 0.5, 4], ['run', 0.5, 2]];
// Land side: a flat strip; the cut or wall behind it, whether that is masonry; a level yard on top of that; how steep the land climbs, whether its steps have walls.
const FLAT = [['mouth', 0, 0.3], ['turn0', 0.5, 0.7], ['bowl', 0.5, 0.7], ['nose', 0.4, 1.2], ['view', 0.5, 0.7], ['pines', 0.5, 0.5], ['climb', 0.5, 0.6], ['run', 0.3, 0.7]];
const CUT = [['mouth', 0.35, 5], ['turn0', 0.35, 0.5], ['rows', 0.5, 0.32], ['turn1', 0.075, 0.4], ['turn1', 0.095, 0.02], ['turn1', 0.145, 0.02], ['turn1', 0.165, 0.42], ['turn1', 0.5, 0.5], ['avenue', 0.1, 0.25], ['avenue', 0.95, 0.3], ['turn2', 0.25, 0.5], ['turn2', 0.272, 0.02], ['turn2', 0.328, 0.02], ['turn2', 0.35, 0.55], ['turn2', 0.6, 0.8], ['bastide', 0.06, 2.4], ['bastide', 0.94, 2.4], ['bowl', 0.2, 1.2], ['bowl', 0.85, 1.2], ['nose', 0.2, 3.6], ['nose', 0.75, 3.8], ['view', 0.3, 0.8], ['low', 0.4, 0.35], ['pines', 0.5, 1.1], ['tasting', 0.3, 0.35], ['climb', 0.4, 1.1], ['oratory', 0.4, 0.5], ['run', 0.3, 0.35]];
const BUILT = [['turn2', 0.5, 0], ['turn2', 0.75, 1], ['bowl', 0.95, 1], ['nose', 0.08, 0], ['pines', 0.9, 0], ['climb', 0.1, 1], ['climb', 0.9, 1], ['oratory', 0.2, 0]];
const YARD = [['turn2', 0.86, 0.6], ['bastide', 0.05, 24], ['bastide', 0.95, 24], ['bowl', 0.1, 0.6]];
const TIP = [['mouth', 0.5, 0.3], ['turn0', 0.4, 0.08], ['rows', 0.5, 0.07], ['avenue', 0.5, 0.06], ['turn2', 0.5, 0.12], ['bastide', 0.5, 0.2], ['bowl', 0.14, 0.33], ['bowl', 0.86, 0.33], ['nose', 0.3, 0.2], ['view', 0.3, 0.1], ['low', 0.4, 0.05], ['pines', 0.5, 0.14], ['tasting', 0.3, 0.06], ['climb', 0.25, 0.24], ['climb', 0.8, 0.22], ['oratory', 0.5, 0.09], ['run', 0.3, 0.07]];
const WALLS = [['turn2', 0.6, 0], ['bastide', 0.1, 1], ['bowl', 0.94, 1], ['nose', 0.1, 0], ['tasting', 0.9, 0], ['climb', 0.15, 1], ['climb', 0.9, 1], ['oratory', 0.15, 0]];
// Where the pines begin: m from the road's edge, by the hill and by the sea. How thick the sea's pines are.
const WOOD = [['mouth', 0.9, 8], ['turn0', 0.3, 58], ['rows', 0.5, 66], ['avenue', 0.5, 66], ['turn2', 0.6, 56], ['bastide', 0.5, 50], ['bowl', 0.5, 56], ['bowl', 0.95, 50], ['nose', 0.3, 16], ['nose', 0.8, 16], ['view', 0.2, 46], ['low', 0.5, 58], ['low', 0.95, 50], ['pines', 0.15, 5], ['pines', 0.85, 5], ['tasting', 0.1, 54], ['climb', 0.5, 56], ['run', 0.3, 66]];
const FRINGE = [['mouth', 0.9, 8], ['turn0', 0.3, 84], ['avenue', 0.5, 90], ['bowl', 0.8, 84], ['nose', 0.3, 24], ['nose', 0.8, 24], ['view', 0.15, 84], ['view', 0.95, 82], ['low', 0.25, 26], ['low', 0.85, 24], ['pines', 0.12, 4.5], ['pines', 0.9, 4.5], ['tasting', 0.1, 76], ['climb', 0.5, 84], ['run', 0.5, 84]];
const THICK = [['mouth', 0.9, 0.8], ['turn0', 0.5, 0.75], ['bowl', 0.9, 0.6], ['nose', 0.3, 0.2], ['nose', 0.8, 0.2], ['view', 0.3, 0.8], ['low', 0.3, 0.25], ['pines', 0.2, 0.62], ['pines', 0.9, 0.62], ['tasting', 0.3, 0.75], ['run', 1, 0.75]];
// (a round hill behind the steps, with a dip behind it: how much of one)
const KNOLL = [['turn0', 0.9, 0], ['rows', 0.5, 0.8], ['avenue', 0.05, 0], ['low', 0.9, 0], ['tasting', 0.5, 0.9], ['climb', 0.05, 0]];
const TABLES = { lay: LAY, held: HELD, fall: FALL, shore: SHORE, beach: BEACH, bluff: BLUFF, flat: FLAT, cut: CUT, built: BUILT, yard: YARD, tip: TIP, walls: WALLS, wood: WOOD, fringe: FRINGE, thick: THICK, knoll: KNOLL };
const CROSS = { lay: 1.2, held: 0.3, fall: 0.1, shore: 150, beach: 8, bluff: 2, flat: 2.6, cut: 1.1, built: 1, yard: 24, tip: 0.12, walls: 0, wood: 60, fringe: 84, thick: 0.7, knoll: 0 };

const sea = 1, hill = -1;
const PLOTS = [
  [sea, 'turn0', 0.42, 'rows', 0.28, 4.4, 76, 'trellis', 'orange', 'red'], [sea, 'rows', 0.31, 'rows', 0.64, 4.4, 80, 'bush', 'crimson', 'brown'], [sea, 'rows', 0.67, 'turn1', 0.14, 4.4, 78, 'trellis', 'gold', 'red'], [sea, 'turn1', 0.2, 'avenue', 0.03, 4.4, 76, 'bush', 'orange', 'red'],
  [sea, 'avenue', 0.05, 'avenue', 0.35, 7.5, 80, 'trellis', 'crimson', 'brown'], [sea, 'avenue', 0.37, 'avenue', 0.66, 7.5, 82, 'trellis', 'gold', 'red'], [sea, 'avenue', 0.68, 'avenue', 0.97, 7.5, 80, 'bush', 'orange', 'pale'],
  [sea, 'turn2', 0.08, 'turn2', 0.96, 4.6, 78, 'trellis', 'crimson', 'red'], [sea, 'bastide', 0.04, 'bastide', 0.96, 4.6, 80, 'trellis', 'gold', 'brown'], [sea, 'bowl', 0.04, 'bowl', 0.48, 4.6, 76, 'bush', 'crimson', 'red'], [sea, 'bowl', 0.52, 'bowl', 0.96, 4.6, 70, 'trellis', 'orange', 'pale'],
  [sea, 'view', 0.02, 'view', 0.48, 4.4, 78, 'trellis', 'crimson', 'pale'], [sea, 'view', 0.52, 'view', 0.98, 4.4, 76, 'trellis', 'gold', 'pale'],
  [sea, 'tasting', 0.04, 'tasting', 0.5, 15.5, 58, 'trellis', 'orange', 'red'], [sea, 'tasting', 0.54, 'tasting', 0.97, 15.5, 60, 'bush', 'crimson', 'red'], [sea, 'climb', 0.03, 'climb', 0.48, 4.4, 76, 'trellis', 'gold', 'brown'], [sea, 'climb', 0.52, 'climb', 0.97, 4.4, 76, 'trellis', 'crimson', 'red'],
  [sea, 'oratory', 0.14, 'level', 0.9, 4.4, 76, 'bush', 'orange', 'red'], [sea, 'run', 0.02, 'run', 0.33, 4.4, 76, 'trellis', 'gold', 'pale'], [sea, 'run', 0.35, 'run', 0.64, 4.4, 76, 'bush', 'crimson', 'brown'], [sea, 'run', 0.66, 'run', 0.93, 4.4, 70, 'trellis', 'orange', 'red'],
  [hill, 'turn0', 0.3, 'rows', 0.16, 4.8, 50, 'trellis', 'crimson', 'red'], [hill, 'rows', 0.19, 'rows', 0.48, 4.8, 56, 'bush', 'gold', 'red'], [hill, 'rows', 0.6, 'rows', 0.95, 4.8, 56, 'trellis', 'orange', 'brown'], [hill, 'turn1', 0.28, 'turn1', 0.96, 4.8, 54, 'bush', 'crimson', 'red'],
  [hill, 'avenue', 0.03, 'avenue', 0.3, 7.5, 54, 'trellis', 'gold', 'red'], [hill, 'avenue', 0.315, 'avenue', 0.35, 7.5, 44, 'lavender', 'gold', 'pale'], [hill, 'avenue', 0.37, 'avenue', 0.66, 7.5, 54, 'bush', 'crimson', 'brown'], [hill, 'avenue', 0.68, 'avenue', 0.97, 7.5, 54, 'trellis', 'orange', 'red'],
  [hill, 'bowl', 0.08, 'bowl', 0.9, 0, 0, 'steps', 'crimson', 'red'],
  [hill, 'view', 0.12, 'view', 0.92, 5.2, 36, 'trellis', 'gold', 'red'], [hill, 'low', 0.1, 'low', 0.52, 4.8, 46, 'bush', 'crimson', 'brown'], [hill, 'low', 0.55, 'low', 0.93, 4.8, 44, 'trellis', 'orange', 'brown'],
  [hill, 'tasting', 0.02, 'tasting', 0.45, 4.8, 44, 'fallow', 'gold', 'brown'], [hill, 'tasting', 0.64, 'tasting', 0.98, 4.8, 46, 'trellis', 'gold', 'red'], [hill, 'climb', 0.1, 'climb', 0.92, 0, 0, 'steps', 'orange', 'pale'],
  [hill, 'oratory', 0.1, 'oratory', 0.62, 4.8, 52, 'trellis', 'crimson', 'red'], [hill, 'oratory', 0.78, 'run', 0.18, 4.8, 54, 'trellis', 'gold', 'red'], [hill, 'run', 0.21, 'run', 0.56, 4.8, 56, 'bush', 'orange', 'brown'], [hill, 'run', 0.59, 'run', 0.92, 4.8, 54, 'trellis', 'crimson', 'red'],
];
// (the crossroads' by m from its middle: the rows on the sea's side first, as they fall straight to the water)
const CROSSPLOTS = [[sea, -26, 26, 7, 76, 'trellis', 'gold', 'red'], [sea, 29, 80, 4.6, 70, 'bush', 'crimson', 'brown'], [sea, -80, -29, 4.6, 70, 'trellis', 'orange', 'pale'], [sea, 83, 150, 4.6, 66, 'trellis', 'orange', 'red'], [sea, -150, -83, 4.6, 66, 'bush', 'gold', 'red'],
  [hill, 44, 92, 5.4, 46, 'trellis', 'crimson', 'red'], [hill, -92, -44, 5.4, 46, 'bush', 'gold', 'red'], [hill, 95, 150, 5.4, 46, 'trellis', 'gold', 'brown'], [hill, -150, -95, 5.4, 46, 'trellis', 'crimson', 'brown']];

export function createVines({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, crossOf, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : S(i).lm ?? 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => { const s = S(i); return s.tun < 0 && !(ravine(i) > 0) && ((regionW(i, 'vignes') >= 0.999 && coves.has(s.st)) || (regionW(i, 'croisee') >= 0.999 && !!crossOf(s.st))); };
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, f = regionW(i, 'croisee') >= 0.999 ? crossOf(st) : null;
    P = { a: a * CELL, b: (b + 1) * CELL, st, cross: !!f, flip: false, u: 1 };
    if (f) { P.m = (X) => (X - f.X) * DS; P.X = (m) => f.X + m / DS; P.M = { cross: [-60, 60] }; for (const [k, v] of Object.entries(CROSS)) P[k] = [[0, v]]; }
    else { const V = coves.get(st), [x0] = V.span; P.m = (X) => (X - x0) * DS; P.X = (m) => x0 + m / DS; P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, [p * DS, e * DS]])); }
    P.at = (name, t = 0) => mix(...P.M[name], t); if (!f) for (const [k, L] of Object.entries(TABLES)) P[k] = L.map(([w, t, v]) => [P.at(w, t), v]);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const vale = (X) => { const P = planAt(X); return P ? ease(3, P.cross ? 26 : 44, Math.min(X - P.a, P.b - X)) : 0; }; // (the coast opens out from the tunnels' spurs)
  const top = (i) => 24 + 7 * n1('vinTop', i, 120), back = (i, d) => (30 * ease(150, 400, d) + 62 * ease(420, 860, d)) * (1 + 0.5 * n1('vinBack', i, 190));

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; return side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const RISES = [48, 55, 63, 72, 82, 93, 105, 117, 129, 142], A_STEP = 4 + LR, A_SLOPE = A_STEP + TS * 3, A_SHORE = A_SLOPE + NB, NV = A_SHORE + 5, A_CUT = 3 + LR, A_YARD = A_CUT + BEDS * 2 + 1, A_TERR = A_YARD + 2, A_HILL = A_TERR + TB * 3, NM = A_HILL + RISES.length + 1; // (the rows where each part begins)
  const lump = (i, o) => ease(52, 78, o) * (2.4 * n2('vinHill', i * DS, o, 44, 30) + 0.7 * n2('vinHill2', i * DS, o, 14, 11));
  // How much of a step's rise is its wall (the rest is in its floor): whole walls here, and every third step a bank of grass.
  const share = (P, i, side, k) => (side === VAL || k % 3 === 2 ? 0 : 0.86 * on(P.walls, P.m(i)));
  function col0(i, side) {
    const h = hold(i), Q = plain(i * 2 + (side > 0 ? 1 : 0)), P = planAt(i), g = roadY(i), m = P ? P.m(i) : 0, C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (!P) { const e = Q.at(-1)[0], n = side === VAL ? NV : NM; for (let q = 1; q < n; q++) { const o = mix(O0, e, q / (n - 1)); C.push([o, along(Q, o)]); } return C; }
    if (side === VAL) {
      const s = vale(i), ap = on(P.lay, m), w0 = on(P.held, m), tilt = on(P.fall, m), sh = on(P.shore, m) + 7 * n1('vinShore', i, 23) + 2.5 * n1('vinShore2', i, 7), bw = on(P.beach, m), bl = on(P.bluff, m) * (1 + 0.6 * n1('vinBluff', i, 13));
      put(1.6, g + 0.02); for (let q = 1; q <= LR; q++) put(mix(1.6, 2 + ap, q / (LR + 1)), g + 0.02); put(2 + ap, g); put(2.15 + ap + 0.08 * w0, g - w0);
      const a = C.at(-1)[0], y0 = g - w0, sea = (o) => Math.max(-5, y0 - (y0 + 1) * clamp((o - a) / (118 - a)) - Math.max(0, o - 118) * 0.06), Z = (o, Y) => put(o, mix(sea(o), Y, s)), w = mix(7, 5, ease(0.1, 0.42, tilt)); let o = a, y = y0;
      for (let k = 0; k < TS; k++) { const wk = w * (1 + 0.16 * n2('vinStepW', i, k * 3, 17, 1)), d = tilt * wk, sW = d * share(P, i, VAL, k); Z(o + wk * 0.5, y - (d - sW) * 0.5); Z(o + wk, y - (d - sW)); o += wk + 0.12 + 0.1 * sW; y -= d; Z(o, y); }
      const o2 = C.at(-1)[0], yB = 1.7 + bl, run = Math.max(18, sh - o2);
      for (let q = 1; q <= NB; q++) { const t = q / NB, oo = o2 + run * t, u = ease(0.3, 0.7, t) * ease(1, 0.8, t), big = clamp(run / 60), D = y - yB, kk = clamp((tilt * run) / Math.max(1, D), 0, 1); Z(oo, y - D * (kk * t + (1 - kk) * t ** 2.8) + u * big * (1.9 * n2('vinSpur', i * DS, oo, 50, 40) + 0.7 * n2('vinLump', i * DS, oo, 15, 13))); }
      const z = C.at(-1)[0]; Z(z + 0.5 + 0.3 * bl, 1.7); Z(z + 1 + 0.3 * bl + bw * 0.55, 1.05); Z(z + 1.5 + 0.3 * bl + bw + 1.5 * n1('vinWet', i, 9), -0.5); Z(z + bw + 16, -2.2); Z(z + bw + 62, -5);
    } else {
      const ap = on(P.flat, m), H0 = on(P.cut, m), tip = on(P.tip, m), yd = on(P.yard, m), rough = ease(1.5, 3, H0) * (1 - on(P.built, m)); put(1.6, g + 0.03); for (let q = 1; q <= LR; q++) put(mix(1.6, 2.1 + ap, q / (LR + 1)), g + 0.03 + 0.02 * ap * (q / (LR + 1))); put(2.1 + ap, g + 0.05 + 0.02 * ap);
      let o = 2.1 + ap, y = g + 0.05 + 0.02 * ap; for (let k = 0; k < BEDS; k++) { const th = (H0 / BEDS) * (1 + rough * 0.4 * n2('vinBedH', i, k * 3, 9, 1)), ledge = rough * (0.15 + 0.6 * Math.max(0, n2('vinLedge', i, k * 3, 6, 1))) * clamp(H0 / 3), jut = rough * 0.4 * n2('vinJutM', i, k * 3, 2.3, 1); put(Math.max(C.at(-1)[0] + 0.05, o + ledge - jut), y); y += th; o += ledge + 0.05 + th * mix(0.08, 0.24, rough); put(Math.max(C.at(-1)[0] + 0.05, o - jut), y); }
      put(C.at(-1)[0] + 0.4, y + 0.04); o = C.at(-1)[0]; y += 0.04; put(o + yd / 2, y + 0.01 * yd); put(o + yd, y + 0.02 * yd); o += yd; y += 0.02 * yd; // (the yard)
      const w = mix(7.2, 4.9, ease(0.1, 0.42, tip)); for (let k = 0; k < TB; k++) { const wk = w * (1 + 0.18 * n2('vinTerrW', i, k * 3, 19, 1)), d = tip * wk * (1 - 0.35 * on(P.knoll, m) * ease(4, 6, k)), sW = d * share(P, i, MTN, k), j = 0.16 * n2('vinTerrJ', i, k * 3, 2.6, 1); put(o + 0.12 + 0.12 * sW + Math.max(0, j), y + sW); put(o + wk * 0.55, y + sW + (d - sW) * 0.5); o += wk; y += d; put(o, y); }
      const e = C.at(-1)[0], y0 = y, Y140 = real(moor.at(i, 140)), kn = on(P.knoll, m); for (const [q, x] of RISES.entries()) { const oo = Math.max(e + 2.5 * (q + 1), x), d = oo - e, t = d / (160 - e), lin = y0 + tip * d, far = mix(y0, Y140, t); put(oo, mix(lin, far, ease(0, 0.6, t)) + kn * (4.5 * ease(0, 14, d) * (1 - ease(16, 46, d)) - 9 * ease(18, 52, d) * ease(160, 128, oo)) + ease(0, 16, d) * ease(160, 136, oo) * lump(i, oo)); }
      C.push([160, moor.at(i, 140)]);
    }
    if (C.length !== (side === VAL ? NV : NM)) throw new Error(`vine rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (k) => { const C = col(k, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = C.length - 1; k > 3; k--) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; }; // (the water's edge, beyond the ridge)
  const spot = (X, side, o) => { if (side === MTN && o > 158) return moor.at(Math.round(X), o - 20); return at(X, side, o); };
  const yardO = (i) => { const C = col(Math.round(i), MTN); return [C[A_YARD - 1][0], C[A_YARD + 1][0]]; }, floorO = (i, k) => { const C = col(Math.round(i), MTN); return [C[A_TERR + k * 3][0], C[A_TERR + k * 3 + 2][0]]; }, stepO = (i, k) => { const C = col(Math.round(i), VAL); return [C[A_STEP - 1 + k * 3][0], C[A_STEP + 1 + k * 3][0]]; }, slopeO = (i) => { const C = col(Math.round(i), VAL); return [C[A_SLOPE - 1][0], C[A_SHORE - 1][0]]; };
  // ---- where a point of the plan lies: X along the road, o from its edge (the columns run straight across the coast from NEAR out) ----
  const NEAR = 2.6, rib = memo(20000, (k) => { const i = k >> 1, side = k & 1 ? VAL : MTN; return landPt(i, side, base(i, side) + NEAR, 0); }), ribOf = (i, side) => rib(i * 2 + (side === VAL ? 1 : 0));
  function inv(X0, side, x, z) { let i = Math.round(X0); for (let q = 0; q < 160; q++) { const a = ribOf(i, side), b = ribOf(i + 1, side); if (z < a[2]) { i--; continue; } if (z >= b[2]) { i++; continue; } const t = (z - a[2]) / (b[2] - a[2] || 1), o = NEAR + (x - mix(a[0], b[0], t)) * side; if (o >= NEAR) return [i + t, o]; break; }
    for (let q = 0; q < 12; q++) { const s = S(i), u = (x - s.x) * Math.sin(s.h) + (z - s.z) * Math.cos(s.h); if (Math.abs(u) <= DS * 0.75) return [i + u / DS, ((x - s.x) * Math.cos(s.h) - (z - s.z) * Math.sin(s.h)) * side - base(i, side)]; i += Math.round(u / DS) || Math.sign(u); } return null; }

  // ---- the plots ----
  function plotsOf(P) {
    if (P.L) return P.L; const out = { [VAL]: [], [MTN]: [] }, rowsIn = P.cross ? CROSSPLOTS.map(([s, a, b, ...r]) => [s, P.X(a), P.X(b), ...r]) : PLOTS.map(([s, l0, t0, l1, t1, ...r]) => [s, P.X(P.at(l0, t0)), P.X(P.at(l1, t1)), ...r]);
    if (!P.cross) { const a = P.X(P.at('run', 1)) + 2, b = P.b - 13, c = (a + b) / 2; if (b - a > 24) rowsIn.push([VAL, a, c - 1, 4.6, 74, 'bush', 'gold', 'red'], [VAL, c + 1, b, 4.6, 46, 'trellis', 'crimson', 'brown'], [MTN, a, c - 1, 4.8, 54, 'trellis', 'gold', 'brown'], [MTN, c + 1, b, 4.8, 44, 'bush', 'orange', 'red']); } // (where the road forks it goes on past its last bend)
    for (const [n, [s, X0, X1, near, deep, kind, band, earth]] of rowsIn.entries()) { const side = s > 0 ? VAL : MTN, p = { k: n, side, X0, X1, near, deep, kind, band, earth, key: P.st * 64 + n }; out[side].push(p); if (kind === 'steps') continue; const f = (X) => { const i = Math.floor(X), a = flat(i, side, near), b = flat(i + 1, side, near), t = X - i; return [mix(a[0], b[0], t), mix(a[2], b[2], t)]; }, A = f(X0), B = f(X1), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; p.a = A; p.e = [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; p.len = l; p.d = [p.e[1] * side, -p.e[0] * side]; }
    return (P.L = out);
  }
  // Which plot a point is in: the first that holds it.
  const plotAt = (P, side, X, o, x, z) => { for (const p of plotsOf(P)[side]) { if (X < p.X0 - 45 || X > p.X1 + 45) continue; if (p.kind === 'steps') { if (X >= p.X0 && X <= p.X1 && o > 3) { const C = col(Math.round(X), side); if (o > C[A_TERR - 1][0] && o < C[A_HILL - 1][0]) return p; } continue; } if (o < p.near - 1.3) continue; const u = (x - p.a[0]) * p.e[0] + (z - p.a[1]) * p.e[1], w = (x - p.a[0]) * p.d[0] + (z - p.a[1]) * p.d[1]; if (u > -0.7 && u < p.len + 0.7 && w < p.deep + 1 && w > -22) return p; } return null; };

  // ---- colour ----
  const pick = (L, v) => L[Math.min(L.length - 1, Math.floor(v * L.length))];
  const tint = (L, a, b, by = 0.06) => new THREE.Color(pick(L, hash(ch('vinHue'), a, b))).multiplyScalar(1 - by / 2 + by * hash(ch('vinTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  // Ground no one ploughs: grass gone to straw, green in the hollows; under the pines a floor of needles.
  const open = (x, z, id) => { const v = n2('vinOpenA', x, z, 19, 19) + 0.5 * n2('vinOpenB', x, z, 5, 5); return v > 0.34 ? field(GREEN, 'vinGreen', x, z, 7, id) : v > -0.25 ? straw(field(STRAW, 'vinStraw', x, z, 9, id)) : field(GRASS, 'vinGrass', x, z, 8, id); };
  const needles = (x, z, id) => (n2('vinOpenA', x, z, 13, 13) > 0.3 ? field(MAQUIS, 'vinMaq', x, z, 7, id) : field(FLOOR, 'vinFloor', x, z, 8, id));
  const earthOf = (p, x, z, id) => field(EARTHS[p.earth], `vinSoil${p.k % 4}`, x, z, 11, id);
  const bare = (x, y, id, warm = 0) => { const v = n2('vinSkin', x, y * 0.5, 10, 9) + warm; return field(v > 0.3 ? ORANGE : v > -0.5 ? WHITE : GREY, 'vinRock', x, y, 6, id); };
  const ground2 = (P, i, side, o, x, z, id) => { const p = o > 3 ? plotAt(P, side, i + 0.5, o, x, z) : null; if (p) return earthOf(p, x, z, id); return o > on(side === VAL ? P.fringe : P.wood, P.m(i)) - 2 ? needles(x, z, id) : open(x, z, id); };
  function hue(P, i, side, r, o, p, fl, id) {
    const m = P.m(i), x = p[0], z = p[2]; if (r < 1) return field(GRAVEL, 'vinGrit', x, z, 6, id);
    if (side === VAL) {
      if (r < A_STEP - 2) return on(P.lay, m) > 2 ? field(GRAVEL, 'vinGrit', x, z, 8, id) : open(x, z, id); if (r === A_STEP - 2) return on(P.held, m) > 0.35 ? tint(STONES, id, 2, 0.08) : open(x, z, id);
      if (r < A_SHORE - 1) return fl < 0.66 ? bare(x + z, real(p), id, -0.1) : ground2(P, i, side, o, x, z, id);
      if (r === A_SHORE - 1) return fl < 0.8 ? bare(x + z, real(p) * 2, id, 0.25) : field(PEBBLE, 'vinPeb', x, z, 6, id); return field(PEBBLE, 'vinPeb', x, z, 6, id);
    }
    if (r < A_CUT - 1) return on(P.flat, m) > 2 ? field(GRAVEL, 'vinGrit', x, z, 6, id) : open(x, z, id); const H0 = on(P.cut, m), mas = on(P.built, m) > 0.5;
    if (r < A_YARD - 1) return mas || H0 < 1.4 ? (H0 < 0.75 && !mas ? open(x, z, id) : tint(STONES, id, 2, 0.1)) : (r - A_CUT) % 2 === 0 ? bare(x + z, real(p) * 2.2, id, 0.1) : n2('vinTuft', z, r * 5, 6, 3) > 0.15 ? straw(tint(STRAW, id, 3, 0.1)) : tint(WHITE, id, 3, 0.08);
    if (r < A_TERR - 1) return on(P.yard, m) > 3 ? field(GRAVEL, 'vinGrit', x, z, 8, id) : ground2(P, i, side, o, x, z, id); if (r < A_HILL - 1) return (r - A_TERR + 1) % 3 === 0 && fl < 0.8 ? tint(STONES, id, 2, 0.1) : fl < 0.6 ? bare(x + z, real(p), id) : ((r - A_TERR + 1) / 3 | 0) % 3 === 2 && fl < 0.93 && on(P.walls, m) > 0.5 ? field(GRASS, 'vinGrass', x, z, 8, id) : ground2(P, i, side, o, x, z, id);
    return fl < 0.6 ? bare(x + z, real(p), id) : ground2(P, i, side, o, x, z, id);
  }
  const paint = (p, fl, id) => (fl < 0.6 ? field(GREY, 'vinRock', p[0], p[2], 9, id) : n2('vinBackG', p[0], p[2], 70, 70) > 0.35 ? straw(field(STRAW, 'vinStraw', p[0], p[2], 24, id)) : field(MAQUIS, 'vinMaq', p[0], p[2], 22, id));
  const verge = (i, side, k, c) => { const P = planAt(i); if (!P || !own(i)) return c; const v = hash(ch('vinVerge'), i >> 1, k + side * 8); return v < 0.24 ? tint(GRAVEL, i >> 1, k + 20 + side, 0.06) : v < 0.62 ? tint(GRASS, i >> 1, k + 40 + side, 0.06) : straw(tint(STRAW, i >> 1, k + 60 + side, 0.06)); };

  // ---- the vines ----
  // A plot's rows: straight lines across it, cut where the ground is another's, too steep, or something stands. w: m along the row from its road end.
  function rowsOf(P, p) {
    if (p.R) return p.R; const out = (p.R = []); if (p.kind === 'fallow') return out; const gap = p.kind === 'trellis' ? 2.55 : p.kind === 'bush' ? 2.45 : 1.5;
    if (p.kind === 'steps') { for (let k = 0; k < TB - 1; k++) for (const f of [0.3, 0.74]) { let L = []; const end = () => { if (L.length > 2) out.push({ k: out.length, along: true, step: k, o: L[0].o, L, X: L[0].X }); L = []; }; for (let i = Math.ceil(p.X0) + 1; i <= p.X1 - 1; i++) { const [a, b] = floorO(i, k), o = mix(a, b, f), q = own(i) && own(i + 1) ? at(i, MTN, o) : null; if (!q || b - a < 2.6 || !clear(P, q[0], q[2], 1.2)) { end(); continue; } L.push({ x: q[0], z: q[2], Y: real(q), o, X: i, w: o }); if (L.length > 16) { const last = L.at(-1); end(); L.push(last); } } end(); } return out; }
    const N = Math.floor((p.len - 0.8) / gap), u0 = (p.len - N * gap) / 2;
    for (let n = 0; n <= N; n++) { const u = u0 + n * gap, pt = (w) => [p.a[0] + p.e[0] * u + p.d[0] * w, p.a[1] + p.e[1] * u + p.d[1] * w]; let X = mix(p.X0, p.X1, u / p.len), w0 = null; for (let w = -21; w < 24; w += 0.5) { const [x, z] = pt(w), v = inv(X, p.side, x, z); if (v && v[1] >= p.near) { w0 = w; X = v[0]; break; } } if (w0 === null) continue;
      let L = [], XR = X; const end = () => { if (L.length > 1) out.push({ k: n, seg: out.length, L, X: XR, head: L[0].w === 0 }); L = []; }; for (let w = 0; w0 + w <= p.deep;) { const [x, z] = pt(w0 + w), v = inv(X, p.side, x, z), step = w < 7.5 ? 1.25 : w < 20 ? 2.5 : w < 44 ? 4 : 6; let ok = !!v && v[1] > p.near - 0.6; if (ok) { X = v[0]; const i = Math.floor(X); ok = own(i) && own(i + 1) && own(i - 1); } const q = ok ? at(X, p.side, v[1]) : null; if (q && plotAt(P, p.side, X, v[1], x, z) === p && real(q) > 4 && clear(P, x, z, 0.9) && slopeAt(X, p.side, v[1]) < 0.62) L.push({ x, z, Y: real(q), o: v[1], X, w }); else end(); w += step; } end(); }
    return out;
  }
  function* rows(i0, i1) { for (const P of near(i0, i1)) for (const side of [MTN, VAL]) for (const p of plotsOf(P)[side]) { if (p.X1 < i0 - 50 || p.X0 > i1 + 50) continue; for (const r of rowsOf(P, p)) if (r.X >= i0 && r.X < i1) yield { plot: p, ...r }; } }

  // A place at o from the road's edge, facing the road: n the way its front looks, t to the right as seen from the front.
  const stand = (X, side, o) => { const a = spot(X, side, o), b = spot(X, side, Math.max(O0, o - 3)); if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; return { X, side, o, x: a[0], z: a[2], Y: real(a), n, t: [n[1], -n[0]] }; };
  // The same, square to the road itself.
  const faceRoad = (X, side, o) => { const s = stand(X, side, o); if (!s) return s; const h = S(Math.round(X)).h, n = [-Math.cos(h) * side, Math.sin(h) * side]; return { ...s, n, t: [n[1], -n[0]] }; };
  const turnTo = (s, a) => { const c = Math.cos(a), d = Math.sin(a), n = [s.n[0] * c - s.n[1] * d, s.n[0] * d + s.n[1] * c]; return { ...s, n, t: [n[1], -n[0]] }; };
  const seat = (s, hw, hd, line) => { if (!s) return s; const a = spot(s.X - hw / DS, s.side, s.o), b = spot(s.X + hw / DS, s.side, s.o); if (!a || !b) return s; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, d = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], f = -d[1] * s.n[0] + d[0] * s.n[1] < 0 ? -1 : 1, n = [-d[1] * f, d[0] * f], t = [n[1], -n[0]], R = Math.ceil(hw / DS) + 3; let need = 0;
    if (line) for (let j = -R; j <= R; j++) { const p = spot(s.X + j, s.side, line(s.X + j)); if (!p) continue; const u = (p[0] - s.x) * t[0] + (p[2] - s.z) * t[1], w = (p[0] - s.x) * n[0] + (p[2] - s.z) * n[1]; if (Math.abs(u) < hw + 0.5) need = Math.max(need, hd - w); } return { ...s, n, t, x: s.x - n[0] * need, z: s.z - n[1] * need, back: need }; };
  const landY = (X, side, x, z) => { const v = inv(X, side, x, z); if (!v) return null; const i = Math.floor(v[0]); if (!own(i) || !own(i + 1)) return null; const q = at(v[0], side, Math.max(O0, v[1])); return q && real(q); };
  // A level pad for a house on a slope: cut in behind, held up by its own plinth in front. Y: the floor; foot: how far its walls go down.
  function pad(e, up = 0.35) { const G = []; for (const u of [-e.W / 2 - 1, 0, e.W / 2 + 1]) for (const w of [-e.D / 2 - 1, e.D / 2 + 1.5]) { const y = landY(e.X, e.side, e.x + e.t[0] * u + e.n[0] * w, e.z + e.t[1] * u + e.n[1] * w); if (y === null) return false; G.push(y); } const lo = Math.min(...G), hi = Math.max(...G); e.Y = hi - up * (hi - lo) + 0.1; e.foot = e.Y - lo + 0.6; e.cut = hi - e.Y; return true; }

  // ---- what stands on the land ----
  function things(P) {
    if (P.T) return P.T; const T = (P.T = { huts: [], cars: [], kms: [], gates: [], trees: [], keep: [], mas: null, bastide: null }), h = (n) => hash(ch('vinThing'), P.st, n), keep = (s, r, d = 0) => { if (s) T.keep.push([s.x + s.n[0] * d, s.z + s.n[1] * d, r]); return s; };
    const tree = (s, kind, o = {}) => { if (!s) return; const n = T.trees.length; T.trees.push({ kind, X: s.X, x: s.x, z: s.z, Y: s.Y, q: h(900 + n * 3), yaw: h(901 + n * 3) * TAU, k: 0.9 + 0.2 * h(902 + n * 3), hex: 0x8fae5c, mh: -1, r: 1.6, ...o }); }, off = (s, u, w) => { const q = { ...s, x: s.x + s.t[0] * u + s.n[0] * w, z: s.z + s.t[1] * u + s.n[1] * w }, v = inv(s.X, s.side, q.x, q.z); if (v) { q.X = v[0]; q.o = v[1]; } q.Y = landY(s.X, s.side, q.x, q.z) ?? s.Y; return q; };
    const cyp = (s, k = 1) => tree(s, 'cypress', { k: k * (0.94 + 0.16 * h(700 + T.trees.length)), hex: pick(CYP, h(800 + T.trees.length)), r: 1.1 });
    // a farm of three joined parts on a yard of its own
    const yardAt = (x) => yardO(x), masOn = (x) => { const s = seat(stand(x, MTN, yardAt(x)[0] + 14), 11, 3.7, (i) => yardO(i)[0] + 10); if (!s) return; T.mas = { ...s, W: 22, D: 7.4, k: 5, Y: real(spot(x, MTN, yardO(x)[0] + 9)) + 0.05, foot: 0.8, yard: true }; for (const g of [-8, 0, 8]) T.keep.push([s.x + s.t[0] * g + s.n[0] * 3, s.z + s.t[1] * g + s.n[1] * 3, 9]); tree({ ...off(T.mas, -5.5, 9.2), Y: T.mas.Y - 0.05 }, 'plain', { k: 0.84, hex: PLANES[0], mh: 0.9, r: 3 }); cyp({ ...off(T.mas, 14, 1), Y: T.mas.Y - 0.1 }); cyp({ ...off(T.mas, 15.6, -1.4), Y: T.mas.Y - 0.1 }, 0.9); };
    if (P.cross) { masOn(P.X(0)); const k = faceRoad(P.X(-31), VAL, 1.9); if (k) T.kms.push({ ...k, no: 7 }); return T; }
    const X = (leg, t) => P.X(P.at(leg, t));
    { const x = X('bastide', 0.5), s = seat(stand(x, MTN, yardO(x)[0] + 15), 7, 5.5, (i) => yardO(i)[0] + 9); if (s) { T.bastide = { ...s, W: 14, D: 11, k: 1, Y: real(spot(x, MTN, yardO(x)[0] + 8)) + 0.05, foot: 0.8 }; for (const g of [-14, -5, 5, 14]) T.keep.push([s.x + s.t[0] * g + s.n[0] * 2, s.z + s.t[1] * g + s.n[1] * 2, 11]); tree({ ...off(T.bastide, 10.5, 9), Y: T.bastide.Y - 0.05 }, 'plain', { k: 0.92, hex: PLANES[1], mh: 0.9, r: 3 }); for (const [u, w] of [[-12, 2], [-13.8, -0.5], [-15.6, 2.4]]) cyp({ ...off(T.bastide, u, w), Y: T.bastide.Y - 0.1 }); } }
    for (const [leg, t] of [['turn2', 0.3], ['turn1', 0.12]]) { const s = faceRoad(X(leg, t), MTN, 3.3); if (s) { T.gates.push({ ...s, k: T.gates.length }); for (const d of [2, 7, 12, 17, 22]) keep(s, 2.6, -d); if (leg === 'turn2') for (const g of [-1, 1]) cyp(off(s, g * 3.6, -1.6), 1.05); } }
    { const s = stand(X('climb', 0.52), MTN, 24); if (s) { const e = { ...seat(s, 11, 3.7, null), W: 22, D: 7.4, k: 5 }; if (pad(e, 0.25) && e.foot < 6) { T.mas = e; for (const g of [-7.5, 0, 7.5]) keep({ ...e, x: e.x + e.t[0] * g, z: e.z + e.t[1] * g }, 7.5, 1); cyp(off(e, 13.5, 0)); cyp(off(e, 15, -2), 0.9); tree(off(e, -14.5, 2), 'plain', { k: 0.78, hex: PLANES[2], mh: 0.9, r: 3 }); } } }
    const hut = (x, o, k, turn = 0) => { let s = stand(x, MTN, o); if (!s) return; s = turnTo(seat(s, 2.2, 1.7, null), turn); const e = { ...s, W: 4.4, D: 3.5, k }; if (!pad(e, 0.2)) return; T.huts.push(e); keep(e, 3.6); return e; };
    { const e = hut(X('rows', 0.54), 13, 1); if (e) cyp(off(e, 3.6, -1)); const f = hut(X('bowl', 0.56), (() => { const [a, b] = floorO(X('bowl', 0.56), 2); return mix(a, b, 0.62); })(), 2); if (f) tree(off(f, -5.6, 0.3), 'wildCherry', { k: 0.62, hex: 0xf2c7d6 }); const g = hut(X('turn1', 0.1), 24, 3); if (g) tree(off(g, -4.2, 0), 'umbrella', { k: 0.72, hex: PINE[0], r: 1.5 }); }
    { const s = faceRoad(X('tasting', 0.5), VAL, 8.7); if (s) { T.tasting = { ...s, k: 1 }; T.keep.push([s.x, s.z, 4]); for (const [d, k] of [[-8.6, 1], [7.4, 2]]) { const c = faceRoad(s.X + d / DS, VAL, 5.4); if (c) T.cars.push({ ...c, k, turn: (h(60 + k) < 0.5 ? 1 : -1) * 0.34 }); } } }
    { const s = stand(X('tasting', 0.54), MTN, 15); if (s) { const e = { ...seat(s, 7.5, 3.5, null), W: 15, D: 7, k: 1 }; if (pad(e, 0.2)) { T.shed = e; for (const g of [-5, 0, 5]) keep({ ...e, x: e.x + e.t[0] * g, z: e.z + e.t[1] * g }, 5.5, 2); } } }
    T.oratory = keep(faceRoad(X('oratory', 0.05), VAL, 2.7), 1.8); for (const [leg, t, side, n] of [['rows', 0.3, MTN, 4], ['bastide', 0.99, VAL, 5], ['pines', 0.94, VAL, 6]]) { const s = faceRoad(X(leg, t), side, 1.7); if (s) T.kms.push({ ...s, no: n }); }
    // the avenue: a plane every ten metres on both sides, one gone here and there, a young one in its place
    for (let q = 0, m = P.at('avenue', 0) + 4; m < P.at('avenue', 1) - 2; q++, m += 10) for (const side of [MTN, VAL]) { const g = side > 0 ? 1 : 0, v = h(1200 + q * 2 + g), s = stand(P.X(m + 0.8 * (h(1300 + q * 2 + g) - 0.5)), side, 2.55); if (!s || (v < 0.09 && v > 0.05)) continue; if (v <= 0.05) tree(s, 'plain', { k: 0.42, hex: PLANES[2], mh: 0.9, r: 0.8 }); else tree(s, 'avenue', { k: 0.95 + 0.1 * h(1400 + q * 2 + g), yaw: Math.atan2(-Math.sin(S(Math.round(s.X)).h) * side, -Math.cos(S(Math.round(s.X)).h) * side), /* (its great limbs over the road) */ hex: pick(PLANES, h(1500 + q * 2 + g)), mh: 0.88, r: 1.2 }); }
    // a windbreak of cypresses square to the road; olives in a row between two blocks; cork oaks by the lowest bend; almonds at the ends of the steps
    { const x = X('oratory', 0.7), a = faceRoad(x, MTN, 6); if (a) for (let w = 0; w < 44; w += 1.9) cyp(off(a, 0.3 * (h(1600 + w) - 0.5), -w), 0.78); } { const a = faceRoad(X('turn1', 0.17), VAL, 7); if (a) for (let w = 0; w < 62; w += 6.6) { const s = off(a, 0, -w); tree(s, 'olivePruned', { hex: pick(SILVER, h(1700 + w)), k: 0.92, r: 2.1 }); } }
    for (let q = 0; q < 7; q++) { const s = stand(X('low', 0.1 + 0.13 * q), MTN, 50 + 7 * h(1800 + q)); tree(s, 'oliveTall', { hex: pick(BUSHES, h(1810 + q)), k: 0.95, r: 2.4 }); } for (const [leg, t, k] of [['bowl', 0.05, 1], ['bowl', 0.94, 4], ['climb', 0.06, 2]]) { const [a, b] = floorO(X(leg, t), k); tree(stand(X(leg, t), MTN, mix(a, b, 0.5)), 'wildCherry', { k: 0.66, hex: 0xf2c7d6 }); }
    return T;
  }
  const clear = (P, x, z, r) => { const T = things(P); for (const [a, b, q] of T.keep) if (Math.abs(b - z) < q + r && Math.hypot(a - x, b - z) < q + r) return false; for (const e of T.trees) if (Math.abs(e.z - z) < e.r + r && Math.hypot(e.x - x, e.z - z) < e.r + r) return false; return true; };
  const farFrom = (X, x, z, r) => { const i = Math.round(X); for (let q = -40; q <= 40; q++) { const s = S(i + q); if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return false; } return true; };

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
      for (const j of [i, i + CELL]) if (!own(j === i ? j - 1 : j)) for (const side of [MTN, VAL]) { const Q = plain(j * 2 + (side > 0 ? 1 : 0)); for (let k = 3; k + 1 < Q.length; k++) { const a = Q[k][1], b = Q[k + 1][1], o = (Q[k][0] + Q[k + 1][0]) / 2, a0 = [a[0], a[1] - 3.5, a[2]], b0 = [b[0], b[1] - 3.5, b[2]], jj = j === i ? j : j - 1, c = hue(P, jj, side, side === MTN ? NM - 3 : A_SLOPE + 2, o, [0, 1, 2].map((q) => (a[q] + b[q]) / 2), 0.8, jj * 128 + k); T.tri(a, b, a0, c); T.tri(b, b0, a0, c); } }
      if ((i / CELL) % 2 === 1) yield;
    }
  }
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i), P = planAt(i); if (e === null || !P || hold(i) < 0.3) return null; const W = 24 + 1.5 * on(P.beach, P.m(i)) + 8 * n1('vinJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }

  // ---- what grows wild: a wall of pines where the vines stop, umbrella pines by the low road, scrub to the shore ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 0.8)), b = at(X, side, o + 0.8); return a && b ? Math.abs(real(b) - real(a)) / 1.6 : 9; };
  function* trees(i0, i1) {
    for (const P of near(i0, i1)) for (const e of things(P).trees) if (e.X >= i0 && e.X < i1) yield { kind: e.kind, q: e.q, p: [e.x, drop(e.Y, e.z) - 0.1, e.z], yaw: e.yaw, z: e.k, zy: e.k * (0.95 + 0.1 * e.q), hex: e.hex, mh: e.mh };
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.35) continue; const P = plan(i), g = roadY(i), m = P.m(i), low = !P.cross && m > P.at('low', 0.8) && m < P.at('tasting', 0.12);
      for (const side of [MTN, VAL]) { const sf = side > 0 ? 1 : 0, W0 = on(sf ? P.fringe : P.wood, m), rate = sf ? on(P.thick, m) : 0.86, deep = low ? 4 : 3;
        for (let r = 0; r < deep; r++) { if ((((i + r * 2) % 3) + 3) % 3) continue; const h = (n) => hash(ch('vinTree'), i * 2 + sf, r * 16 + n), o = W0 + r * 6.2 + 2.6 * h(0), X = i + 1.6 * (h(1) - 0.5); if (!own(Math.floor(X)) || o > 128) continue; const p = at(X, side, o); if (!p || real(p) < 3 || slopeAt(X, side, o) > 1 || plotAt(P, side, X, o, p[0], p[2]) || !clear(P, p[0], p[2], 2) || !farFrom(i, p[0], p[2], 8.4)) continue;
          const v = h(2), Y = real(p); let kind = low || h(3) < 0.3 ? 'umbrella' : 'aleppo', z = low ? 0.82 + 0.24 * h(4) : 0.72 + 0.34 * h(4); if (v > rate) { if (v > rate + 0.5 * (1 - rate)) continue; kind = 'dome'; z = 0.7 + 0.9 * h(4); } if (sf && !low && kind !== 'dome' && Y + 10.5 * z > g + 3) { kind = h(5) < 0.5 ? 'dome' : 'aleppo'; z = kind === 'dome' ? 0.8 + 0.8 * h(4) : 0.42 + 0.14 * h(4); if (Y + 11 * z > g + 3.5) continue; }
          yield { kind, q: h(8), p: [p[0], p[1] - 0.15, p[2]], yaw: h(9) * TAU, z, zy: z * (0.94 + 0.14 * h(10)), hex: pick(kind === 'dome' ? BUSHES : kind === 'umbrella' ? PINE : ALEPPO, h(11)), mh: -1 }; } }
      for (let q = 0; q < 2; q++) { const h = (n) => hash(ch('vinBush'), i, q * 12 + n), side = q & 1 ? VAL : MTN, o = (side === VAL ? 2.9 + on(P.lay, m) : 2.9 + on(P.flat, m)) + 9 * h(0), X = i + h(1), p = at(X, side, o), z = 0.35 + 0.6 * h(2); if (h(3) > 0.22 || on(P.yard, m) > 2 || !p || o < 2.6 + z || slopeAt(i, side, o) > 1.3 || plotAt(P, side, X, o, p[0], p[2]) || !clear(P, p[0], p[2], z * 0.6)) continue; yield { kind: 'dome', q: h(4), p: [p[0], p[1] - 0.15 * z, p[2]], yaw: h(5) * TAU, z, zy: z * (0.8 + 0.4 * h(6)), hex: pick(BUSHES, h(7)), mh: -1 }; } }
  }
  // From afar: each row of vines one low band (inside the leaves of the near ones, so nothing changes as they come), and the pine woods as round heads, up the hill and down to the shore.
  function woods(i0, i1) {
    const pos = [], rgb = [], gone = [], C3 = new THREE.Color(), N = 5, put = (a, b, c, k) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); rgb.push(C3.r * k, C3.g * k, C3.b * k); } };
    for (const { plot, L, along } of rows(i0, i1)) { if (plot.kind === 'fallow') continue; const B = LEAVES[plot.band]; C3.set(plot.kind === 'lavender' ? 0x9a90c8 : B.hex[0]); const hold1 = (k) => { let r = C3.r * k; const b = C3.b * k; if (plot.kind !== 'lavender') { let e = r * 37 + b * 11 - B.mh; e -= Math.round(e); r -= e / 37; } return [r, C3.g * k, b]; }, lit = hold1(0.92), dim = hold1(0.74), W = plot.kind === 'trellis' ? 0.2 : 0.34, H = plot.kind === 'trellis' ? 0.95 : plot.kind === 'bush' ? 0.7 : 0.3, Q = L.filter((p, n) => n === L.length - 1 || (along ? n % 4 === 0 : p.w >= 9 && (p.w < 44 ? Math.round(p.w * 4) % 3 === 0 : n % 2 === 0))).filter((p) => p.w >= 9);
      for (let n = 0; n + 1 < Q.length; n++) { const a = Q[n], b = Q[n + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, s = [(-(b.z - a.z) / l) * W, ((b.x - a.x) / l) * W], P3 = (p, g, v) => [p.x + s[0] * g, drop(p.Y + v, p.z), p.z + s[1] * g], ta = P3(a, 0, H), tb = P3(b, 0, H); for (const g of [1, -1]) { const u = P3(a, g, -0.1), v = P3(b, g, -0.1), c = g > 0 ? lit : dim, F = g > 0 ? [[u, v, tb], [u, tb, ta]] : [[v, u, ta], [v, ta, tb]]; const go = 0.2 + 0.72 * hash(ch('vinGone'), Math.round(a.x * 8), Math.round(a.z * 8)); for (const f of F) for (const e of f) { pos.push(...e); rgb.push(...c); gone.push(plot.kind === 'lavender' ? 0 : go); } } } }
    const head = (p, r, H, hex, h) => { C3.set(hex); const [x, , z] = p, Y = real(p) - 0.4, t = h(20) * TAU, ring = (f, v, e) => Array.from({ length: N }, (_, q) => { const a = t + e + (q / N) * TAU, k = r * f * (0.84 + 0.32 * h(21 + q + Math.round(v * 9))); return [x + Math.cos(a) * k, drop(Y + H * v, z), z + Math.sin(a) * k]; }), B = ring(1, 0.12, 0), D = ring(0.78, 0.72, 0.4), tip = [x, drop(Y + H, z), z]; for (let q = 0; q < N; q++) { const g = (q + 1) % N, k = 1.04 - 0.1 * (q % 3); put(B[q], D[q], B[g], k * 0.8); put(B[g], D[q], D[g], k * 0.92); put(D[q], tip, D[g], k * 1.14); } };
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 1) || hold(i) < 0.6 || i % 3) continue; const P = plan(i), m = P.m(i), g = roadY(i), [, z] = slopeO(i);
      for (const side of [MTN, VAL]) { const sf = side > 0 ? 1 : 0, W0 = on(sf ? P.fringe : P.wood, m), low = !P.cross && m > P.at('low', 0.8) && m < P.at('tasting', 0.12), from = W0 + (low ? 24.8 : 18.4), to = sf ? z - 4 : 157; for (let r = 0, o = from; o < to; r++, o += 6.6) { const h = (n) => hash(ch('vinFar'), i * 2 + sf, r * 48 + n), X = i + (r & 1 ? 1.5 : 0) + 1.2 * (h(1) - 0.5), p = at(X, side, Math.min(to, o + 2 * (h(0) - 0.5))); if (!p || real(p) < 2.2 || plotAt(P, side, X, o, p[0], p[2]) || !clear(P, p[0], p[2], 2.2) || !farFrom(i, p[0], p[2], 11)) continue; const full = sf ? on(P.thick, m) : 0.94, v = h(2); if (v < full) { const H = Math.min(6.5 + 4.5 * h(5), sf && !low ? Math.max(2.5, g + 2 - real(p)) : 99); head(p, 2.7 + 1.1 * h(4), H, pick(h(6) < 0.5 ? PINE : ALEPPO, h(7)), h); } else if (v < full + 0.3) head(p, 1.1 + h(4), 1 + h(5), pick(BUSHES, h(6)), h); } } }
    return pos.length ? { pos, rgb, gone } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, m = P.m(i), h = (n) => hash(ch('vinDress'), i, n), yard = on(P.yard, m) > 2, pull = on(P.lay, m) > 2;
      for (let k = 0; k < 6; k++) { const side = k & 1 ? VAL : MTN; if (side === MTN ? yard : pull) continue; const o = (side === MTN ? 2.1 + on(P.flat, m) : 2.2 + on(P.lay, m)) + 3 * h(k) ** 2 - 0.5, p = at(i + h(k + 5), side, Math.max(1.7, o)); if (!p || slopeAt(i, side, o) > 0.8 || h(k + 10) > 0.66) continue; kit.bents(T, p, 0.22 + 0.3 * h(k + 15), h(k + 20) < 0.4 ? kit.tint(GRASS, id + k, 5, 0.1) : straw(kit.tint(STRAW, id + k, 5, 0.1)), id + k, false); }
      for (let k = 0; k < 2; k++) { const side = k & 1 ? VAL : MTN, o = 6 + 90 * h(k + 24), p = at(i + h(k + 28), side, o), l = 0.22 + 0.9 * h(k + 32) ** 4; if (h(k + 36) < 0.3 && p && !yard && slopeAt(i, side, o) < 1.2 && !plotAt(P, side, i, o, p[0], p[2]) && clear(P, p[0], p[2], l) && farFrom(i, p[0], p[2], 7 + l * 1.5)) kit.block(T, p, l * 1.3, l, l * 0.8, h(k + 40) * 6.28, kit.tint(h(k + 44) < 0.6 ? WHITE : GREY, id + k, 6, 0.08), id + k + 8); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => { const T = things(P), m = (e) => e && Math.round(e.X * DS); return { m: [P.a * DS, P.b * DS], cross: P.cross, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS))])), huts: T.huts.map(m), trees: T.trees.length, things: Object.fromEntries(['mas', 'bastide', 'tasting', 'shed', 'oratory'].map((k) => [k, T[k] && m(T[k])])) }; });
  const val = (k) => (i) => { const P = planAt(i); return P ? on(P[k], P.m(i)) : 0; };
  return { footAt: standFoot, bend: (i) => S(i).k, own, ground, edge, top, back, at, plan, near, hold, build, trees, rows, plotsOf, plotAt, inv, woods, dress, jade, verge, paint, things, clear, marks, real, roadY, drop, landY, yardO, floorO, stepO, share, stand, faceRoad, turnTo, lay: val('lay'), held: val('held'), cut: val('cut'), built: val('built'), flatW: val('flat'), yard: val('yard'), walls: val('walls'), fall: val('fall'), tip: val('tip'), col, rowsAt: { A_STEP, A_TERR, A_CUT, A_YARD, TB, TS } };
}
