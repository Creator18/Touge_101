import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// Greece's olive hills by the sea (design/zones/greek-olives.md): the ordinary country between the famous places. The road winds through round silver olives on
// straw and red earth, round a knoll ringed with broken stone terraces, falls past a white cove, goes through the edge of a hamlet with its café, climbs under a
// chapel, and runs out level through groves: to a tunnel, a fork (fork.js) or a crossroads. The crossroads' own stretch ('stavri', crossroad.js) lies on this land too.
//
//   const elia = createOlives({ …, coves: path.coves, crossOf });      (the same calls as ruins.js) crossOf(st): the crossroads on stretch st
//   things(P)    what stands on it: { homes, hamlet, cafe, chapel, shrine, hives, board, planes, cars, keep }
//
// Every column has the same rows. Sea side: the road's own, a wall, three steps of a terraced slope, the slope, the shore. Land side: the road's own, a cut or wall, a
// level yard, seven terraces, the hill. A terrace's rise is shared out between its wall and its floor by a noise along the road, so walls run 15 to 60 m and fade into
// the slope, and the heights add up the same. m: metres along the road; o: m from its edge; Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return b ? mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))) : a[1]; };
const CELL = 4, HOLD = 12, O0 = 1.15, LR = 3, TS = 3, NB = 10, TB = 7, BEDS = 3;
export const OLIVE_END = 37;
const STRAW = [0xdcc184, 0xd2b677, 0xe5cd95], STUBBLE = [0xe6bd6c, 0xdcb263, 0xecc87d], RED = [0xc98a62, 0xbf805a, 0xd3976f], PALE = [0xd9bf98, 0xcfb48c, 0xe2caa7], GREEN = [0xbfb583, 0xc8be8f, 0xb4ab7a], MAQUIS = [0xa39d74, 0x969068, 0xb0aa82];
const DRYWALL = [0xcfc8b2, 0xc2baa4, 0xd9d2be], WHITE = [0xe6e0d0, 0xdad3c2, 0xeee9dc], ORANGE = [0xcf9a72, 0xc58d64, 0xd9a780], GREY = [0xa9adb5, 0x9da1ab, 0xb5b8bd], PEBBLE = [0xe6e6e4, 0xdadbda, 0xeeeeea], GRAVEL = [0xdcc8a8, 0xd1bc9b, 0xe5d3b6];
export const SILVER = [0xc6d3b6, 0xbac9ab, 0xd0dbc1, 0xb2c3a6], DARKOLIVE = [0xa6b99c, 0x9ab093, 0xb1c2a6], CYPRESS = [0x3f5f44, 0x38563f, 0x48694d], PINE = [0x6b8a4e, 0x5f7e47, 0x789757], BUSHES = [0x73895c, 0x80956a, 0x667d53];

// The road, laid out in one go: [what, m long or [degrees (+: to the sea), radius], the road's height at its end]. Never flipped: a fork lies past its far end.
export function oliveLegs(r) {
  const s = (m) => m * (0.97 + 0.06 * r());
  return layLegs([['mouth', 60, 37], ['turn0', [24, 120], 37], ['grove', s(90), 37], ['turn1', [22, 130], 37], ['knoll', [-96, 125], 35], ['cut', [58, 105], 31], ['cove1', [-38, 130], 26], ['coveB', s(70), 22], ['low', [62, 95], 20], ['wood', s(112), 22.5],
    ['ham1', [-44, 120], 26], ['ham2', s(60), 28], ['climb1', [-30, 140], 30.5], ['climb', [70, 125], 36], ['chapel', s(60), 37], ['level', [-28, 160], 37], ['isth', 132, 37], ['run', s(230), 37]], false, OLIVE_END);
}
// [leg, how far along it, value], and after them what the crossroads' stretch has, all along.
// Sea side. A flat strip beside the road (a pull-off at the lowest place). The wall that holds the road up. How steep the steps are; how far off the shore is, how wide its beach, how high a bluff over it. A rise out there: how high, how far off.
const LAY = [['mouth', 0, 0.3], ['knoll', 0.5, 0.3], ['low', 0.14, 0.4], ['low', 0.3, 6], ['low', 0.74, 6], ['low', 0.9, 0.4], ['ham1', 0.2, 0.9], ['ham2', 0.9, 0.9], ['climb1', 0.3, 0.3], ['isth', 0.2, 0.4], ['run', 1, 0.4]];
const HELD = [['mouth', 0.2, 0.5], ['turn0', 0.5, 0.2], ['grove', 0.8, 0.2], ['knoll', 0.3, 1.1], ['cut', 0.5, 1.8], ['cove1', 0.5, 2.2], ['coveB', 0.8, 2.2], ['low', 0.3, 1.1], ['low', 0.8, 1.1], ['wood', 0.3, 0.4], ['ham1', 0.3, 1.3], ['ham2', 0.8, 1.3], ['climb', 0.5, 0.9], ['chapel', 0.5, 0.5], ['isth', 0.1, 0.1], ['isth', 0.9, 0.1], ['run', 0.1, 0.2]];
const FALL = [['mouth', 0.5, 0.2], ['grove', 0.5, 0.12], ['knoll', 0.3, 0.27], ['cut', 0.5, 0.34], ['cove1', 0.5, 0.42], ['coveB', 0.6, 0.44], ['low', 0.4, 0.36], ['wood', 0.3, 0.1], ['wood', 0.9, 0.12], ['ham1', 0.5, 0.2], ['ham2', 0.6, 0.2], ['climb1', 0.5, 0.28], ['climb', 0.6, 0.26], ['level', 0.3, 0.16], ['isth', 0.1, 0.045], ['isth', 0.9, 0.045], ['run', 0.2, 0.12]];
const SHORE = [['mouth', 0, 120], ['turn0', 0.6, 170], ['grove', 0.5, 190], ['knoll', 0.4, 172], ['cut', 0.4, 128], ['cove1', 0.4, 92], ['coveB', 0.3, 62], ['coveB', 0.9, 50], ['low', 0.4, 50], ['low', 0.85, 74], ['wood', 0.35, 142], ['wood', 0.8, 160], ['ham1', 0.5, 128], ['ham2', 0.5, 118], ['climb1', 0.5, 140], ['climb', 0.35, 188], ['climb', 0.75, 190], ['chapel', 0.5, 150], ['level', 0.5, 158], ['isth', 0.1, 176], ['isth', 0.9, 176], ['run', 0.3, 172], ['run', 0.95, 130]];
const BEACH = [['mouth', 0, 6], ['cut', 0.7, 6], ['cove1', 0.5, 12], ['coveB', 0.4, 17], ['low', 0.6, 17], ['low', 1, 9], ['wood', 0.5, 5], ['ham2', 0.5, 9], ['climb', 0.3, 5], ['isth', 0.5, 3], ['run', 0.5, 8]], BLUFF = [['mouth', 0.5, 2], ['grove', 0.5, 3], ['knoll', 0.5, 4], ['cut', 0.8, 3.5], ['cove1', 0.5, 0.8], ['coveB', 0.3, 0], ['low', 0.7, 0], ['wood', 0.4, 5.5], ['ham1', 0.2, 4], ['ham2', 0.5, 0.5], ['climb', 0.3, 5], ['chapel', 0.5, 2], ['isth', 0.1, 9], ['isth', 0.9, 9], ['run', 0.5, 2]];
const HUMP = [['low', 0.7, 0], ['wood', 0.5, 5], ['ham1', 0.3, 0], ['climb1', 0.5, 0], ['climb', 0.3, 13], ['climb', 0.72, 14], ['chapel', 0.7, 0]], FAR = [['wood', 0.5, 108], ['ham1', 0.5, 112], ['climb', 0.3, 122]];
// Land side: a flat strip; the cut or wall behind it; a level yard on top of that; how steep the terraces climb, whether they have walls; a round hilltop over them.
const FLAT = [['mouth', 0, 0.3], ['turn0', 0.5, 0.9], ['knoll', 0.1, 0.9], ['cut', 0.3, 1.3], ['cove1', 0.4, 0.8], ['low', 0.5, 0.7], ['wood', 0.5, 0.9], ['ham1', 0.9, 0.9], ['ham2', 0.12, 4.6], ['ham2', 0.9, 4.6], ['climb1', 0.15, 0.7], ['isth', 0.1, 0.5], ['isth', 0.9, 0.5], ['run', 0.3, 0.9]];
const CUT = [['mouth', 0.35, 6], ['turn0', 0.4, 0.8], ['grove', 0.5, 0.45], ['turn1', 0.8, 0.9], ['knoll', 0.1, 1.15], ['knoll', 0.86, 1.15], ['cut', 0.22, 8], ['cut', 0.68, 9], ['cove1', 0.2, 3.2], ['coveB', 0.6, 2.8], ['low', 0.5, 1.5], ['wood', 0.2, 0.5], ['ham1', 0.5, 0.85], ['ham2', 0.1, 1.05], ['ham2', 0.9, 1.05], ['climb1', 0.6, 2.3], ['climb', 0.5, 1.3], ['chapel', 0.5, 0.9], ['level', 0.5, 0.75], ['isth', 0.1, 0.2], ['isth', 0.9, 0.2], ['run', 0.3, 0.7]];
const YARD = [['ham1', 0.84, 0.6], ['ham2', 0.06, 15], ['ham2', 0.94, 15], ['climb1', 0.16, 0.6]];
const TIP = [['mouth', 0.5, 0.26], ['grove', 0.3, 0.1], ['turn1', 0.4, 0.2], ['knoll', 0.14, 0.42], ['knoll', 0.84, 0.42], ['cut', 0.3, 0.5], ['cove1', 0.5, 0.44], ['low', 0.4, 0.3], ['wood', 0.3, 0.13], ['ham1', 0.5, 0.2], ['ham2', 0.6, 0.2], ['climb', 0.4, 0.35], ['chapel', 0.5, 0.36], ['level', 0.5, 0.16], ['isth', 0.1, 0.03], ['isth', 0.9, 0.03], ['run', 0.3, 0.1]];
const WALLS = [['mouth', 0.6, 0.3], ['turn0', 0.5, 1], ['knoll', 0.9, 1], ['cut', 0.15, 0], ['cove1', 0.7, 0.15], ['low', 0.8, 0.5], ['wood', 0.5, 0.9], ['isth', 0.1, 0], ['isth', 0.9, 0], ['run', 0.5, 1]], KNOLL = [['knoll', 0.1, 0], ['knoll', 0.34, 1], ['knoll', 0.66, 1], ['knoll', 0.92, 0]];
// What grows: is it a grove (1) or scrub (0); the tall dark wood; pines.
const GROVE = [['mouth', 0.3, 0.3], ['turn0', 0.4, 1], ['knoll', 0.9, 0.95], ['cut', 0.15, 0.1], ['coveB', 0.5, 0.06], ['low', 0.7, 0.15], ['wood', 0.15, 1], ['ham1', 0.3, 0.75], ['ham2', 0.5, 0.5], ['climb1', 0.5, 0.8], ['isth', 0.05, 0.04], ['isth', 0.95, 0.04], ['run', 0.2, 1]], WOOD = [['low', 0.9, 0], ['wood', 0.12, 1], ['wood', 0.88, 1], ['ham1', 0.12, 0]], PINES = [['cut', 0.3, 0], ['cove1', 0.3, 0.7], ['coveB', 0.3, 0.5], ['low', 0.3, 0.35], ['low', 0.9, 0.8], ['wood', 0.5, 1], ['ham1', 0.3, 0.3], ['climb', 0.2, 0.25], ['chapel', 0.5, 0]];
const TABLES = { lay: LAY, held: HELD, fall: FALL, shore: SHORE, beach: BEACH, bluff: BLUFF, hump: HUMP, far: FAR, flat: FLAT, cut: CUT, yard: YARD, tip: TIP, walls: WALLS, knoll: KNOLL, grove: GROVE, wood: WOOD, pines: PINES };
const CROSS = { lay: 12, held: 0.7, fall: 0.3, shore: 128, beach: 9, bluff: 1.5, hump: 0, far: 110, flat: 3.4, cut: 1.05, yard: 15, tip: 0.2, walls: 1, knoll: 0, grove: 0.9, wood: 0, pines: 0 };

export function createOlives({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, crossOf, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : S(i).lm ?? 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => { const s = S(i); return s.tun < 0 && !(ravine(i) > 0) && ((regionW(i, 'olives') >= 0.999 && coves.has(s.st)) || (regionW(i, 'stavri') >= 0.999 && !!crossOf(s.st))); };
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, f = regionW(i, 'stavri') >= 0.999 ? crossOf(st) : null;
    P = { a: a * CELL, b: (b + 1) * CELL, st, cross: !!f, flip: false, u: 1 };
    if (f) { P.m = (X) => (X - f.X) * DS; P.X = (m) => f.X + m / DS; P.M = { cross: [-60, 60] }; for (const [k, v] of Object.entries(CROSS)) P[k] = [[0, v]]; }
    else { const V = coves.get(st), [x0] = V.span; P.m = (X) => (X - x0) * DS; P.X = (m) => x0 + m / DS; P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, [p * DS, e * DS]])); }
    P.at = (name, t = 0) => mix(...P.M[name], t); if (P.M.isth) { const q = Math.round(P.X(P.at('isth', 0.5)) / CELL - 2.5) * CELL; P.slot = [q, q + 20]; } /* (the canal's cut, canalcut.js: 20 samples of land left out) */ if (!f) for (const [k, L] of Object.entries(TABLES)) P[k] = L.map(([w, t, v]) => [P.at(w, t), v]);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const vale = (X) => { const P = planAt(X); return P ? ease(3, P.cross ? 26 : 44, Math.min(X - P.a, P.b - X)) : 0; }; // (the coast opens out from the tunnels' spurs)
  const inCut = (i, by = 0) => { const P = planAt(i); return !!P?.slot && i >= P.slot[0] - by && i < P.slot[1] + by; };
  const plateau = memo(20000, (i) => { const P = planAt(i); return P?.slot ? 1 - ease(34, 96, Math.abs(i - (P.slot[0] + P.slot[1]) / 2)) : 0; }); // (level land for the canal to be cut through)
  const top = (i) => mix(21 + 6 * n1('oliTop', i, 120), 1.5, plateau(Math.round(i))), back = (i, d) => (22 * ease(150, 420, d) + 46 * ease(430, 860, d)) * (1 + 0.5 * n1('oliBack', i, 190)) * (1 - 0.94 * plateau(Math.round(i)));

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; return side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const RISES = [48, 55, 63, 72, 82, 93, 105, 117, 129, 142], A_STEP = 4 + LR, A_SLOPE = A_STEP + TS * 3, A_SHORE = A_SLOPE + NB, NV = A_SHORE + 5, A_CUT = 3 + LR, A_YARD = A_CUT + BEDS * 2 + 1, A_TERR = A_YARD + 2, A_HILL = A_TERR + TB * 3, NM = A_HILL + RISES.length + 1; // (the rows where each part begins)
  const lump = (i, o) => 2 * n2('oliHill', i * DS, o, 44, 30) + 0.7 * n2('oliHill2', i * DS, o, 14, 11);
  // How much of a step's rise is its wall (the rest is in its floor): broken runs, each level its own.
  const share = (P, i, side, k) => 0.84 * on(P.walls, P.m(i)) * ease(-0.3, 0.02, n2('oliWall', i * DS, (k + (side > 0 ? 40 : 0)) * 7, 27, 1) + 0.25 * n2('oliWall2', i * DS, (k + (side > 0 ? 40 : 0)) * 7, 7, 1) + 0.12);
  function col0(i, side) {
    const h = hold(i), Q = plain(i * 2 + (side > 0 ? 1 : 0)), P = planAt(i), g = roadY(i), m = P ? P.m(i) : 0, C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (!P) { const e = Q.at(-1)[0], n = side === VAL ? NV : NM; for (let q = 1; q < n; q++) { const o = mix(O0, e, q / (n - 1)); C.push([o, along(Q, o)]); } return C; }
    if (side === VAL) {
      const s = vale(i), ap = on(P.lay, m), w0 = on(P.held, m), tilt = on(P.fall, m), sh = on(P.shore, m) + 7 * n1('oliShore', i, 23) + 2.5 * n1('oliShore2', i, 7), bw = on(P.beach, m), bl = on(P.bluff, m) * (1 + 0.6 * n1('oliBluff', i, 13));
      put(1.6, g + 0.02); for (let q = 1; q <= LR; q++) put(mix(1.6, 2 + ap, q / (LR + 1)), g + 0.02); put(2 + ap, g); put(2.15 + ap + 0.08 * w0, g - w0);
      const a = C.at(-1)[0], y0 = g - w0, sea = (o) => Math.max(-5, y0 - (y0 + 1) * clamp((o - a) / (118 - a)) - Math.max(0, o - 118) * 0.06), Z = (o, Y) => put(o, mix(sea(o), Y, s)), w = mix(7, 5, ease(0.1, 0.42, tilt)); let o = a, y = y0;
      for (let k = 0; k < TS; k++) { const wk = w * (1 + 0.16 * n2('oliStepW', i, k * 3, 17, 1)), d = tilt * wk, sW = d * share(P, i, VAL, k); Z(o + wk * 0.5, y - (d - sW) * 0.5); Z(o + wk, y - (d - sW)); o += wk + 0.12 + 0.1 * sW; y -= d; Z(o, y); }
      const o2 = C.at(-1)[0], yB = 1.7 + bl, hum = on(P.hump, m), hf = on(P.far, m), run = Math.max(18, sh - o2);
      for (let q = 1; q <= NB; q++) { const t = q / NB, oo = o2 + run * t, u = Math.sin(Math.PI * t), big = clamp(run / 60); Z(oo, mix(y, yB, mix(t, ease(-0.25, 1.15, t), 0.5)) + hum * Math.exp(-(((oo - hf) / 30) ** 2)) * ease(1, 0.86, t) + u * big * (1.9 * n2('oliSpur', i * DS, oo, 50, 40) + 0.7 * n2('oliLump', i * DS, oo, 15, 13))); }
      const z = C.at(-1)[0]; Z(z + 0.5 + 0.3 * bl, 1.7); Z(z + 1 + 0.3 * bl + bw * 0.55, 1.05); Z(z + 1.5 + 0.3 * bl + bw + 1.5 * n1('oliWet', i, 9), -0.5); Z(z + bw + 16, -2.2); Z(z + bw + 62, -5);
    } else {
      const ap = on(P.flat, m), H0 = on(P.cut, m), tip = on(P.tip, m), yd = on(P.yard, m), rough = ease(1.5, 3, H0); put(1.6, g + 0.03); for (let q = 1; q <= LR; q++) put(mix(1.6, 2.1 + ap, q / (LR + 1)), g + 0.03 + 0.02 * ap * (q / (LR + 1))); put(2.1 + ap, g + 0.05 + 0.02 * ap);
      let o = 2.1 + ap, y = g + 0.05 + 0.02 * ap; for (let k = 0; k < BEDS; k++) { const th = (H0 / BEDS) * (1 + rough * 0.4 * n2('oliBedH', i, k * 3, 9, 1)), ledge = rough * (0.15 + 0.6 * Math.max(0, n2('oliLedge', i, k * 3, 6, 1))) * clamp(H0 / 3), jut = rough * 0.4 * n2('oliJutM', i, k * 3, 2.3, 1); put(Math.max(C.at(-1)[0] + 0.05, o + ledge - jut), y); y += th; o += ledge + 0.05 + th * mix(0.08, 0.24, rough); put(Math.max(C.at(-1)[0] + 0.05, o - jut), y); }
      put(C.at(-1)[0] + 0.4, y + 0.04); o = C.at(-1)[0]; y += 0.04; put(o + yd / 2, y + 0.01 * yd); put(o + yd, y + 0.02 * yd); o += yd; y += 0.02 * yd; // (the yard)
      const w = mix(7.2, 4.9, ease(0.1, 0.42, tip)); for (let k = 0; k < TB; k++) { const wk = w * (1 + 0.18 * n2('oliTerrW', i, k * 3, 19, 1)), d = tip * wk * (1 - 0.35 * on(P.knoll, m) * ease(4, 6, k)), sW = d * share(P, i, MTN, k), j = 0.16 * n2('oliTerrJ', i, k * 3, 2.6, 1); put(o + 0.12 + 0.12 * sW + Math.max(0, j), y + sW); put(o + wk * 0.55, y + sW + (d - sW) * 0.5); o += wk; y += d; put(o, y); }
      const e = C.at(-1)[0], y0 = y, Y140 = real(moor.at(i, 140)), kn = on(P.knoll, m); for (const [q, x] of RISES.entries()) { const oo = Math.max(e + 2.5 * (q + 1), x), d = oo - e, t = d / (160 - e), lin = y0 + tip * d, far = mix(y0, Y140, t); put(oo, mix(lin, far, ease(0, 0.6, t)) + kn * (4.5 * ease(0, 14, d) * (1 - ease(16, 46, d)) - 9 * ease(18, 52, d) * ease(160, 128, oo)) + ease(0, 16, d) * ease(160, 136, oo) * lump(i, oo)); }
      C.push([160, moor.at(i, 140)]);
    }
    if (C.length !== (side === VAL ? NV : NM)) throw new Error(`olive rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (k) => { const C = col(k, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : o > 3.6 && inCut(i, -1) ? SEA - 1 : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = C.length - 1; k > 3; k--) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; }; // (the water's edge, beyond the ridge)
  const spot = (X, side, o) => { if (side === MTN && o > 158) return moor.at(Math.round(X), o - 20); return at(X, side, o); };
  const yardO = (i) => { const C = col(Math.round(i), MTN); return [C[A_YARD - 1][0], C[A_YARD + 1][0]]; }, floorO = (i, k) => { const C = col(Math.round(i), MTN); return [C[A_TERR + k * 3][0], C[A_TERR + k * 3 + 2][0]]; }, stepO = (i, k) => { const C = col(Math.round(i), VAL); return [C[A_STEP - 1 + k * 3][0], C[A_STEP + 1 + k * 3][0]]; }, slopeO = (i) => { const C = col(Math.round(i), VAL); return [C[A_SLOPE - 1][0], C[A_SHORE - 1][0]]; };

  // ---- colour ----
  const pick = (L, v) => L[Math.min(L.length - 1, Math.floor(v * L.length))];
  const tint = (L, a, b, by = 0.06) => new THREE.Color(pick(L, hash(ch('pilHue'), a, b))).multiplyScalar(1 - by / 2 + by * hash(ch('pilTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  const dry = (c) => straw(c);
  // Open ground: straw, with bare red or pale earth showing under the groves; stubble in some plots; scrub where nothing is tended.
  const open = (x, z, id, tend = 1) => { const v = n2('oliOpenA', x, z, 17, 17) + 0.5 * n2('oliOpenB', x, z, 5, 5), e = n2('oliEarth', x, z, 90, 90) > 0 ? RED : PALE; if (tend < 0.5 && v < -0.05) return field(MAQUIS, 'oliMaq', x, z, 8, id); return v > 0.2 ? dry(field(STRAW, 'oliStraw', x, z, 9, id)) : v > -0.42 ? (n2('oliPlot', x, z, 60, 60) > 0.35 ? dry(field(STUBBLE, 'oliStub', x, z, 7, id)) : field(e, 'oliRed', x, z, 7, id)) : v > -0.6 ? field(GREEN, 'oliGreen', x, z, 7, id) : dry(field(STRAW, 'oliStraw', x, z, 9, id)); };
  const bare = (x, y, id, warm = 0) => { const v = n2('oliSkin', x, y * 0.5, 10, 9) + warm; return field(v > 0.25 ? ORANGE : v > -0.5 ? WHITE : GREY, 'oliRock', x, y, 6, id); };
  function hue(P, i, side, r, o, p, fl, id) {
    const m = P.m(i), tend = on(P.grove, m), x = p[0], z = p[2]; if (r < 1) return field(GRAVEL, 'oliGrit', x, z, 6, id);
    if (side === VAL) {
      if (r < A_STEP - 2) return on(P.lay, m) > 2 ? field(GRAVEL, 'oliGrit', x, z, 8, id) : open(x, z, id); if (r === A_STEP - 2) return on(P.held, m) > 0.35 ? tint(DRYWALL, id, 2, 0.08) : open(x, z, id);
      if (r < A_SLOPE - 1) return (r - A_STEP + 1) % 3 === 2 && fl < 0.8 ? tint(DRYWALL, id, 2, 0.1) : open(x, z, id, tend); if (r < A_SHORE - 1) return fl < 0.62 ? bare(x + z, real(p), id, -0.1) : open(x, z, id, tend);
      if (r === A_SHORE - 1) return fl < 0.8 ? bare(x + z, real(p) * 2, id, -0.2) : field(PEBBLE, 'oliPeb', x, z, 6, id); return field(PEBBLE, 'oliPeb', x, z, 6, id);
    }
    if (r < A_CUT - 1) return on(P.flat, m) > 2 ? field(GRAVEL, 'oliGrit', x, z, 6, id) : open(x, z, id); const H0 = on(P.cut, m);
    if (r < A_YARD - 1) return H0 < 1.7 ? (H0 < 0.5 ? open(x, z, id) : tint(DRYWALL, id, 2, 0.1)) : (r - A_CUT) % 2 === 0 ? bare(x + z, real(p) * 2.2, id) : n2('oliTuft', z, r * 5, 6, 3) > 0.15 ? dry(tint(STRAW, id, 3, 0.1)) : tint(WHITE, id, 3, 0.08);
    if (r < A_TERR - 1) return on(P.yard, m) > 3 ? field(GRAVEL, 'oliGrit', x, z, 8, id) : open(x, z, id, tend); if (r < A_HILL - 1) return (r - A_TERR + 1) % 3 === 0 && fl < 0.8 ? tint(DRYWALL, id, 2, 0.1) : fl < 0.6 ? bare(x + z, real(p), id) : open(x, z, id, tend);
    return fl < 0.6 ? bare(x + z, real(p), id) : open(x, z, id, o > 92 ? 0.3 : tend);
  }
  const paint = (p, fl, id) => (fl < 0.58 ? field(GREY, 'oliRock', p[0], p[2], 9, id) : n2('oliBackG', p[0], p[2], 70, 70) > -0.1 ? dry(field(STRAW, 'oliStraw', p[0], p[2], 24, id)) : field(MAQUIS, 'oliMaq', p[0], p[2], 22, id));
  const verge = (i, side, k, c) => { const P = planAt(i); if (!P || !own(i)) return c; const v = hash(ch('oliVerge'), i >> 1, k + side * 8); return v < 0.34 ? tint(GRAVEL, i >> 1, k + 20 + side, 0.06) : v < 0.56 ? tint(n2('oliEarth', S(i).x, S(i).z, 90, 90) > 0 ? RED : PALE, i >> 1, k + 40 + side, 0.06) : dry(tint(STRAW, i >> 1, k + 60 + side, 0.06)); };

  // A place at o from the road's edge, facing the road: n the way its front looks, t to the right as seen from the front.
  const stand = (X, side, o) => { const a = spot(X, side, o), b = spot(X, side, Math.max(O0, o - 3)); if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; return { X, side, o, x: a[0], z: a[2], Y: real(a), n, t: [n[1], -n[0]] }; };
  const hits = (a, b, gap = 0.6) => { for (const u of [a.t, a.n, b.t, b.n]) { const span = (e) => { const q = e.x * u[0] + e.z * u[1], r = (Math.abs(e.t[0] * u[0] + e.t[1] * u[1]) * (e.W + gap)) / 2 + (Math.abs(e.n[0] * u[0] + e.n[1] * u[1]) * (e.D + gap)) / 2; return [q - r, q + r]; }, [p, q] = span(a), [r, s] = span(b); if (q < r || s < p) return false; } return true; };
  const turnTo = (s, a) => { const c = Math.cos(a), d = Math.sin(a), n = [s.n[0] * c - s.n[1] * d, s.n[0] * d + s.n[1] * c]; return { ...s, n, t: [n[1], -n[0]] }; };
  // Sets a long thing along the contour it stands on, then moves it back until no part of its front comes over the line given (ruins.js's).
  const seat = (s, hw, hd, line) => { if (!s) return s; const a = spot(s.X - hw / DS, s.side, s.o), b = spot(s.X + hw / DS, s.side, s.o); if (!a || !b) return s; const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, d = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], f = -d[1] * s.n[0] + d[0] * s.n[1] < 0 ? -1 : 1, n = [-d[1] * f, d[0] * f], t = [n[1], -n[0]], R = Math.ceil(hw / DS) + 3; let need = 0;
    if (line) for (let j = -R; j <= R; j++) { const p = spot(s.X + j, s.side, line(s.X + j)); if (!p) continue; const u = (p[0] - s.x) * t[0] + (p[2] - s.z) * t[1], w = (p[0] - s.x) * n[0] + (p[2] - s.z) * n[1]; if (Math.abs(u) < hw + 0.5) need = Math.max(need, hd - w); } return { ...s, n, t, x: s.x - n[0] * need, z: s.z - n[1] * need, back: need }; };
  // The land (real m) under a point of the plan, near X on that side.
  function landY(X, side, x, z) { let i = Math.round(X); for (let q = 0; q < 80; q++) { if (!own(i) || !own(i + 1)) return null; const A = col(i, side), B = col(i + 1, side); let best = null; const p = along(A, 30), e = along(B, 30); if (z < p[2] - 1e-6 && Math.abs(x - p[0]) > 0 && side === VAL) { i--; continue; } if (z >= e[2] && side === VAL) { i++; continue; } if (side === MTN) { if (z < p[2]) { i--; continue; } if (z >= e[2]) { i++; continue; } } const t = (z - p[2]) / (e[2] - p[2] || 1), x30 = mix(p[0], e[0], t), o = 30 + (x - x30) * side; best = at(i + t, side, Math.max(O0, o)); return best && real(best); } return null; }
  // A level pad for a house on a slope: cut in behind, held up by its own plinth in front. Y: the floor; foot: how far its walls go down.
  function pad(e, up = 0.35) { const G = []; for (const u of [-e.W / 2 - 1, 0, e.W / 2 + 1]) for (const w of [-e.D / 2 - 1, e.D / 2 + 1.5]) { const y = landY(e.X, e.side, e.x + e.t[0] * u + e.n[0] * w, e.z + e.t[1] * u + e.n[1] * w); if (y === null) return false; G.push(y); } const lo = Math.min(...G), hi = Math.max(...G); e.Y = hi - up * (hi - lo) + 0.1; e.foot = e.Y - lo + 0.6; e.cut = hi - e.Y; return true; }
  // ---- what stands on the land ----
  function things(P) {
    if (P.T) return P.T; const T = (P.T = { homes: [], hamlet: [], cars: [], planes: [], hives: [], pair: [], keep: [] }), h = (n) => hash(ch('oliThing'), P.st, n), keep = (s, r) => { if (s) T.keep.push([s.x, s.z, r]); return s; };
    const cafe = (x) => { const s = seat(stand(x, MTN, yardO(x)[0] + 10.4), 7, 3.5, (i) => yardO(i)[0] + 6.6); if (!s) return; T.cafe = { ...s, W: 14, D: 7, k: 1, Y: real(spot(x, MTN, yardO(x)[0] + 8)) + 0.06, foot: 1 }; const e = T.cafe; for (const g of [-5, 0, 5]) T.keep.push([e.x + e.t[0] * g + e.n[0] * 4, e.z + e.t[1] * g + e.n[1] * 4, 8]); const q = { ...s, x: s.x + s.n[0] * 7.9 + s.t[0] * 4.8, z: s.z + s.n[1] * 7.9 + s.t[1] * 4.8 }; T.planes.push({ ...q, Y: e.Y - 0.1, k: 1 }); };
    if (P.cross) { cafe(P.X(0)); return T; }
    const X = (leg, t) => P.X(P.at(leg, t)), home = (x, side, o, W, D, o2 = {}) => { let s = stand(x, side, o); if (!s) return; s = seat(s, W / 2, D / 2, null); if (side === VAL) s = turnTo(s, o2.sea ? Math.PI : 0); const e = { ...s, W, D, k: 10 + T.homes.length, floors: 2, q: h(40 + T.homes.length), ...o2 }; if (!pad(e, o2.up) || T.homes.some((b) => hits(e, b, 2))) return; T.homes.push(e); keep(e, Math.hypot(W, D) / 2 + 1.5); };
    cafe(X('ham2', 0.5));
    // two houses below the road with their roofs about its height, one above it, one alone among the olives
    home(X('ham1', 0.3), VAL, 17, 11, 8, { sea: true }); home(X('ham1', 0.78), VAL, 21, 9.5, 8, { sea: true }); home(X('ham2', 0.7), VAL, 16, 10, 7.5, { sea: true, floors: 1 }); home(X('ham1', 0.5), MTN, 21, 10.5, 8); home(X('grove', 0.45), MTN, 31, 11.5, 8, { lone: true }); home(X('run', 0.3), MTN, 40, 10, 8, { lone: true, floors: 1 });
    { const x = X('chapel', 0.5), s = seat(stand(x, MTN, 33), 2.4, 4, null); if (s) { T.chapel = { ...s, W: 4.4, D: 7.4, k: 3 }; if (pad(T.chapel, 0.3)) { keep(T.chapel, 8); for (const g of [-1, 1]) { const q = { ...T.chapel, x: s.x + s.t[0] * g * 5 + s.n[0] * 1.5, z: s.z + s.t[1] * g * 5 + s.n[1] * 1.5 }; q.Y = landY(x, MTN, q.x, q.z); if (q.Y !== null) T.pair.push({ ...q, k: g }); } } else T.chapel = null; } }
    // the red-roofed hamlet on its rise by the sea
    { let q = 0; for (let r = 0; r < 4; r++) for (let m = P.at('climb', 0.14); m < P.at('climb', 0.92); m += 14) { q++; const v = (n) => h(500 + q * 8 + n); if (v(0) > 0.74) continue; const x = P.X(m + 6 * v(1)), o = on(P.far, P.m(x)) - 27 + 15 * r + 6 * v(2), s = stand(x, VAL, o); if (!s) continue; const e = { ...turnTo(s, (v(3) < 0.5 ? 0 : Math.PI) + 0.5 * (v(3) - 0.5)), W: 8.5 + 3 * v(4), D: 7.4 + v(5), k: 900 + q, row: 5, floors: v(6) < 0.35 ? 1 : 2, q: v(7) }; if (!pad(e) || e.foot > 5 || T.hamlet.some((b) => hits(e, b, 1.4))) continue; T.hamlet.push(e); } }
    { const x = X('low', 0.52); for (const [d, k] of [[-7, 1], [-1.2, 2]]) { const s = stand(x + d / DS, VAL, 5); if (s) T.cars.push({ ...s, k, turn: (h(60 + k) < 0.5 ? 1 : -1) * 0.32 }); } const y = X('ham2', 0.5); for (const [d, k] of [[-16, 3], [-9.6, 4]]) { const s = stand(y + d / DS, MTN, 3.6); if (s) T.cars.push({ ...s, k, turn: (k & 1 ? 1 : -1) * Math.PI / 2 }); } }
    for (let q = 0; q < 7; q++) { const s = stand(X('low', 0.66) + q * 0.75, VAL, 5.3 - 0.15 * (q % 2)); if (s) T.hives.push({ ...s, k: q }); }
    T.shrine = stand(X('coveB', 0.97), VAL, 1.75); T.board = stand(X('wood', 0.86), MTN, 1.9); if (T.board) { const a = S(Math.round(T.board.X)).h; T.board.n = [Math.sin(a), Math.cos(a)]; T.board.t = [T.board.n[1], -T.board.n[0]]; } return T;
  }
  const farFrom = (X, x, z, r) => { const i = Math.round(X); for (let q = -90; q <= 90; q++) { const s = S(i + q); if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return false; } return true; };
  const clear = (P, x, z, r) => { const T = things(P); for (const [a, b, q] of T.keep) if (Math.abs(b - z) < q + r && Math.hypot(a - x, b - z) < q + r) return false; for (const e of T.hamlet) if (Math.abs(e.z - z) < 9 + r && Math.hypot(e.x - x, e.z - z) < 7 + r) return false; for (const e of T.planes) if (Math.hypot(e.x - x, e.z - z) < 5 + r) return false; return true; };

  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i) || inCut(i)) continue; const P = plan(i);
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
    const row = (i) => { const e = edge(i), P = planAt(i); if (e === null || !P || hold(i) < 0.3 || inCut(i, -1)) return null; const W = 24 + 1.5 * on(P.beach, P.m(i)) + 8 * n1('pilJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }

  // ---- plants: olives a step apart along the terraces, one dark wood of tall ones, pines on the cove's horn, cushions of scrub between ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 0.8)), b = at(X, side, o + 0.8); return a && b ? Math.abs(real(b) - real(a)) / 1.6 : 9; };
  // The rows an olive can stand in at sample i: m from the road's edge.
  const rowsOf = (i, side) => { const L = []; if (side === MTN) { const P = planAt(i), y = yardO(i); if (on(P.yard, P.m(i)) < 2 && on(P.cut, P.m(i)) < 1.6) L.push(y[1] + 0.6); for (let k = 0; k < TB; k++) { const [a, b] = floorO(i, k); L.push(mix(a, b, 0.42)); } for (let o = L.at(-1) + 8; o < 96; o += 8) L.push(o); } else { for (let k = 0; k < TS; k++) { const [a, b] = stepO(i, k); L.push(mix(a, b, 0.55)); } const [a, b] = slopeO(i); for (let o = a + 5; o < Math.min(b - 6, 84); o += 8) L.push(o); } return L; };
  const oliveKind = (v) => (v < 0.62 ? 'olivePruned' : v < 0.89 ? 'oliveOpen' : 'oliveYoung');
  function* trees(i0, i1) {
    for (const P of near(i0, i1)) { const T = things(P); for (const s of T.planes) if (s.X >= i0 && s.X < i1) { const h = (n) => hash(ch('oliPlane'), P.st, s.k * 8 + n); yield { kind: 'plain', q: h(0), p: [s.x, drop(s.Y, s.z), s.z], yaw: h(1) * TAU, z: 0.72, zy: 0.7, hex: pick([0x7fa653, 0x74994c, 0x8bb05d], h(4)), mh: h(5) }; }
      for (const s of T.pair) if (s.X >= i0 && s.X < i1) yield { kind: 'cypress', q: hash(ch('oliPair'), P.st, s.k), p: [s.x, drop(s.Y, s.z), s.z], yaw: s.k, z: 0.86, zy: 0.95 + 0.06 * s.k, hex: CYPRESS[0], mh: -1 }; }
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.35 || inCut(i, 2)) continue; const P = plan(i), g = roadY(i), m = P.m(i), tend = on(P.grove, m), wood = on(P.wood, m), pine = on(P.pines, m), fk = S(i).fk;
      for (const side of [MTN, VAL]) { const L = rowsOf(i, side);
        const pole = Math.round(i / 19) * 19, wire = side === MTN && Math.abs(i - pole) < 3 ? yardO(pole)[0] + 0.55 : -99; // (oliveworks.js's poles: no crown round one)
        for (let r = 0; r < L.length; r++) { if (Math.abs(L[r] - wire) < 3.6) continue; if ((((i + (r * 2 + (r % 3)) % 4) % 4) + 4) % 4) continue; const h = (n) => hash(ch('oliTree'), i * 2 + (side > 0 ? 1 : 0), r * 16 + n), o = L[r] + 1.5 * (h(0) - 0.5), X = i + 1.3 * (h(1) - 0.5); if (!own(Math.floor(X))) continue; const p = at(X, side, o); if (!p || o < 3.4) continue; if (slopeAt(X, side, o) > 0.9 || !clear(P, p[0], p[2], 2.6) || !farFrom(i, p[0], p[2], 8.6)) continue;
          const v = h(2), gaps = n2('oliGap', p[0], p[2], 40, 40); let kind, z = 0.86 + 0.3 * h(4), Y = real(p);
          if (wood > 0.5 && o > 5) { if (v > 0.85) continue; kind = h(3) < 0.78 ? 'oliveTall' : 'oliveOpen'; z = 0.8 + 0.3 * h(4); } else if (v < tend * (0.9 + 0.3 * Math.min(0, gaps))) kind = oliveKind(h(3)); else if (side === VAL && o > 26 && v < tend + 0.75 * pine * (1 - tend) + 0.25 * pine) { kind = 'aleppo'; z = 0.5 + 0.28 * h(4); } else if (v < 0.72 + 0.2 * (1 - tend)) { if (tend > 0.5 && h(5) < 0.6) continue; kind = 'dome'; z = 0.6 + 0.9 * h(4) ** 2; } else continue;
          if (side === VAL && tend < 0.5 && kind !== 'dome' && Y + 6 * z > g + 1.2) { kind = 'dome'; z = 0.6 + 0.5 * h(7); } if (fk && o < 6 && kind !== 'dome') continue;
          yield { kind, q: h(8), p: [p[0], p[1] - (kind === 'dome' ? 0.15 : 0.1), p[2]], yaw: h(9) * TAU, z, zy: z * (0.94 + 0.14 * h(10)), hex: pick(kind === 'dome' ? BUSHES : kind === 'aleppo' ? PINE : kind === 'oliveTall' ? DARKOLIVE : SILVER, h(11)), mh: -1, X, side, o, tree: kind.startsWith('olive') }; } }
      for (let q = 0; q < 2; q++) { const h = (n) => hash(ch('oliBush'), i, q * 12 + n), side = q & 1 ? VAL : MTN, o = (side === VAL ? 2.8 + on(P.lay, m) : 2.9 + on(P.flat, m)) + 5 * h(0), p = at(i + h(1), side, o), z = 0.4 + 0.7 * h(2); if (h(3) > 0.2 + 0.3 * (1 - tend) || on(P.yard, m) > 2 || !p || o < 2.6 + z || slopeAt(i, side, o) > 1.3 || !clear(P, p[0], p[2], z * 0.6)) continue; yield { kind: 'dome', q: h(4), p: [p[0], p[1] - 0.15 * z, p[2]], yaw: h(5) * TAU, z, zy: z * (0.8 + 0.4 * h(6)), hex: pick(BUSHES, h(7)), mh: -1 }; } }
  }
  // From afar: dots in rows on pale ground down to the shore, and up over the hill; the hamlet's black cypresses.
  function woods(i0, i1) {
    const pos = [], rgb = [], C3 = new THREE.Color(), FARS = [0xb4bba9, 0xaab29f, 0xbec5b3, 0xa2aa98], LOW = [0xa3a88c, 0xadb297, 0x999e82], N = 5;
    const put = (a, b, c, k) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); rgb.push(C3.r * k, C3.g * k, C3.b * k); } };
    const head = (p, r, H, hex, h) => { C3.set(hex); const [x, , z] = p, Y = real(p) - 0.3, t = h(20) * TAU, ring = (f, v, e) => Array.from({ length: N }, (_, q) => { const a = t + e + (q / N) * TAU, k = r * f * (0.84 + 0.32 * h(21 + q + Math.round(v * 9))); return [x + Math.cos(a) * k, drop(Y + H * v, z), z + Math.sin(a) * k]; }), B = ring(1, 0.1, 0), D = ring(0.7, 0.74, 0.4), tip = [x, drop(Y + H, z), z]; for (let q = 0; q < N; q++) { const g = (q + 1) % N, k = 1.04 - 0.1 * (q % 3); put(B[q], D[q], B[g], k * 0.84); put(B[g], D[q], D[g], k * 0.94); put(D[q], tip, D[g], k * 1.14); } };
    for (const P of near(i0, i1)) { const T = things(P); for (const e of T.hamlet) if (e.X >= i0 && e.X < i1 && e.q < 0.4) for (const g of [-1, 1]) { const q = [e.x + e.t[0] * g * (e.W / 2 + 2.2), e.z + e.t[1] * g * (e.W / 2 + 2.2)], Y = landY(e.X, VAL, ...q); if (Y === null || (g > 0 && e.q > 0.2) || T.hamlet.some((b) => b !== e && Math.hypot(b.x - q[0], b.z - q[1]) < 6.5)) continue; head([q[0], drop(Y, q[1]), q[1]], 1.3, 11 + 3 * e.q, 0x3f5f4c, (n) => hash(ch('oliHamC'), e.k, n + g)); } }
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 1) || hold(i) < 0.6 || inCut(i, 3)) continue; const P = plan(i), m = P.m(i), tend = on(P.grove, m), pine = on(P.pines, m), rows = rowsOf(i, VAL), [, z] = slopeO(i);
      if (i % 4 === 0) for (let r = 0, o = (rows.at(-1) ?? 60) + 8; o < z - 5; r++, o += 8) { const h = (n) => hash(ch('oliFarS'), i, r * 48 + n), p = at(i + (r & 1 ? 2 : 0) + 1.2 * (h(1) - 0.5), VAL, o + 1.8 * (h(0) - 0.5)); if (!p || real(p) < 1.9 || !clear(P, p[0], p[2], 2.2)) continue; const v = h(2), gap = n2('oliGap', p[0], p[2], 40, 40); if (pine > 0.4 && h(3) < pine * 0.8) { if (v < 0.9) head(p, 2.6 + 1.2 * h(4), 6 + 3 * h(5), pick(PINE, h(6)), h); } else if (v < Math.max(0.55, tend) * (0.92 + 0.5 * Math.min(0, gap))) head(p, 2.9 + 0.7 * h(4), 4 + h(5), pick(FARS, h(6)), h); else if (v < 0.8) head(p, 1 + h(4), 1 + h(5), pick(LOW, h(6)), h); }
      if (i % 4 === 2) for (let r = 0, o = 104; o < 157; r++, o += 8.4) { const h = (n) => hash(ch('oliFarM'), i, r * 48 + n), p = at(i + (r & 1 ? 2 : 0) + 1.2 * (h(1) - 0.5), MTN, Math.min(157, o + 2 * (h(0) - 0.5))); if (!p || !clear(P, p[0], p[2], 2) || !farFrom(i, p[0], p[2], 10)) continue; const ol = n2('oliGap', p[0], p[2], 60, 60) > -0.2; if (h(2) > (ol ? 0.85 : 0.5)) continue; head(p, ol ? 2.8 + 0.7 * h(4) : 1.2 + h(4), ol ? 4 + h(5) : 1.2 + h(5), pick(ol ? FARS : LOW, h(6)), h); } }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6 || inCut(i, 1)) continue; const P = plan(i), id = i * 16, m = P.m(i), h = (n) => hash(ch('oliDress'), i, n), yard = on(P.yard, m) > 2, pull = on(P.lay, m) > 2;
      for (let k = 0; k < 5; k++) { const side = k & 1 ? VAL : MTN; if (side === MTN ? yard : pull) continue; const o = (side === MTN ? 2.2 + on(P.flat, m) : 2.4 + on(P.lay, m)) + 3.4 * h(k) ** 2 - 0.5, p = at(i + h(k + 5), side, Math.max(1.7, o)); if (!p || slopeAt(i, side, o) > 0.8 || h(k + 10) > 0.62) continue; kit.bents(T, p, 0.26 + 0.34 * h(k + 15), h(k + 20) < 0.16 ? kit.tint(GREEN, id + k, 5, 0.1) : dry(kit.tint(STRAW, id + k, 5, 0.1)), id + k, false); }
      for (let k = 0; k < 3; k++) { const side = k & 1 ? VAL : MTN, o = 6 + 46 * h(k + 24), p = at(i + h(k + 28), side, o), l = 0.25 + 1.3 * h(k + 32) ** 4; if (h(k + 36) < 0.3 + 0.4 * (1 - on(P.grove, m)) && p && !yard && slopeAt(i, side, o) < 1.2 && clear(P, p[0], p[2], l) && farFrom(i, p[0], p[2], 7 + l * 1.5)) kit.block(T, p, l * 1.3, l, l * 0.8, h(k + 40) * 6.28, kit.tint(h(k + 44) < 0.6 ? WHITE : GREY, id + k, 6, 0.08), id + k + 8); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => { const T = things(P); return { m: [P.a * DS, P.b * DS], cross: P.cross, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS))])), homes: T.homes.length, hamlet: T.hamlet.length, things: Object.fromEntries(['cafe', 'chapel', 'shrine', 'board'].map((k) => [k, T[k] && Math.round(T[k].X * DS)])) }; });
  const val = (k) => (i) => { const P = planAt(i); return P ? on(P[k], P.m(i)) : 0; };
  return { inCut, footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, woods, dress, jade, verge, paint, things, clear, marks, real, roadY, drop, landY, yardO, floorO, stepO, share, stand, turnTo, lay: val('lay'), held: val('held'), cut: val('cut'), flatW: val('flat'), yard: val('yard'), wood: val('wood'), grove: val('grove'), fall: val('fall'), tip: val('tip'), col, rows: { A_STEP, A_TERR, A_CUT, A_YARD, TB, TS } };
}
