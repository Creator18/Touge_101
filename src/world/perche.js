import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';
import { MAQUIS } from './redcoast.js';

// The Riviera's perched village and its olive terraces (design/zones/perched-village.md). The road climbs through terraces held up by dry
// stone walls, swings into a combe with the village straight across it on its rock, runs over the spur's neck between the village and a short
// street, and goes down again round a second combe.
//
//   const per = createPerche({ …, coves: path.coves, red: () => red });
//   per.own(i), ground(i, side, o), edge(i), top(i), back(i, d), at(X, side, o), plan(i)   as redcoast.js
//   per.things(P)       what stands on it: { knoll, houses, gate, church, street, farms, planes, crags }
//   per.flats(i, side)  the terraces across sample i: [{ n, a, b, Y }] (m from the road's edge, real m above the sea)
//   yield* per.build(i0, i1, T), per.trees(i0, i1), per.dress(i0, i1, T, kit), per.jade(i0, i1, out), per.marks(i0, i1)
//
// Terraces keep to heights of their own (DATUM less a whole number of STEPs), whatever the road does beside them: so a wall runs level, and one
// more comes out from under the road, or goes in under it, as the road climbs. m, Y as in redcoast.js. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, DATUM = 72, STEP = 2.4, BED = 5.4, LIP = 0.25, UP = 60, yOf = (n) => DATUM - n * STEP;
export const PER_END = 37;
export const LIME = [0xe9e2d2, 0xded6c4, 0xd2c9b7, 0xf0eadb, 0xd8cdb8]; const CLEFT = [0xa79c8b, 0x978c7c], RUST = [0xdcb98c, 0xe2c79c], WET = [0x8c8576, 0x7f7869, 0x999180], RUBBLE = [0xd6cbb4, 0xc8bca3, 0xe0d6c1, 0xbfb298, 0xcfc2a6];
const TURF = [0x97955a, 0xa39d5e, 0x8b8a50, 0xaea768], EARTH = [0xc2a77c, 0xb89c72, 0xccb388], PAVE = [0xe2d8c4, 0xd9ceb8, 0xe9e0ce], BUSH = [0x5a7a52, 0x4d6d4a, 0x6b8857, 0x7a9468];

// The road, laid out in one go: [what, m long or [degrees (+: to the water), radius], the road's height at its end]
export function perLegs(flip, r) {
  const s = (m) => m * (0.96 + 0.08 * r());
  return layLegs([['mouth', 64, 37], ['turn0', [24, 90], 39], ['grove1', s(150), 50], ['round0', [-58, 52], 54], ['grove2', s(100), 61], ['combe1', [82, 44], 65], ['near1', s(46), 67.5], ['neck1', [-48, 46], 70], ['place', 64, 71], ['neck2', [-44, 48], 70],
    ['near2', s(40), 68], ['combe2', [80, 42], 64.5], ['grove3', s(130), 54], ['round2', [-60, 56], 50], ['grove4', s(110), 41.5], ['last', [24, 90], 39], ['out', 64, 37]], flip, PER_END);
}
// How far out from the road's edge the water is.
const SHORE = [['mouth', 0, 118], ['mouth', 1, 112], ['grove1', 0.5, 118], ['grove1', 1, 112], ['round0', 0.5, 112], ['grove2', 0.5, 128], ['combe1', 0.2, 134], ['combe1', 0.5, 126], ['combe1', 0.9, 138], ['near1', 0.6, 176], ['neck1', 0.5, 200], ['place', 0.5, 206], ['neck2', 0.5, 200], ['near2', 0.4, 172], ['combe2', 0.1, 140], ['combe2', 0.5, 124], ['combe2', 0.8, 132],
  ['grove3', 0.5, 126], ['grove3', 1, 112], ['round2', 0.5, 112], ['grove4', 0.5, 116], ['last', 1, 112], ['out', 1, 118]];
// How far down, and up, from the road the terraces go (m); 0: scrub, or rock.
const DOWN = [['mouth', 0.6, 0], ['turn0', 0.6, 22], ['grove1', 0.2, 58], ['grove1', 0.9, 54], ['round0', 0.35, 12], ['round0', 0.8, 20], ['grove2', 0.3, 56], ['combe1', 0.2, 52], ['combe1', 0.8, 46], ['near1', 0.6, 36], ['neck1', 0.35, 0], ['neck2', 0.7, 0], ['near2', 0.5, 36], ['combe2', 0.3, 48], ['combe2', 0.9, 50], ['grove3', 0.3, 60], ['grove3', 0.9, 48], ['round2', 0.4, 0], ['round2', 0.8, 18], ['grove4', 0.3, 56], ['grove4', 0.9, 42], ['last', 0.7, 0]];
const RISE = [['mouth', 0.7, 0], ['turn0', 0.6, 16], ['grove1', 0.3, 54], ['grove1', 0.85, 40], ['round0', 0.25, 0], ['round0', 0.85, 0], ['grove2', 0.25, 48], ['combe1', 0.3, 42], ['combe1', 0.85, 34], ['near1', 0.4, 14], ['near1', 0.9, 0], ['neck1', 0.5, 30], ['neck2', 0.5, 30], ['near2', 0.3, 14], ['combe2', 0.2, 36], ['combe2', 0.9, 44], ['grove3', 0.3, 56], ['grove3', 0.8, 36], ['round2', 0.25, 0], ['round2', 0.85, 0], ['grove4', 0.25, 50], ['grove4', 0.8, 40], ['last', 0.5, 0]];
const CUT = [['round0', 0.02, 0], ['round0', 0.3, 1], ['round0', 0.8, 1], ['grove2', 0.06, 0], ['near1', 0.4, 0], ['near1', 0.95, 0.9], ['neck1', 0.35, 0], ['round2', 0.02, 0], ['round2', 0.3, 1], ['round2', 0.8, 1], ['grove4', 0.05, 0]]; // bare rock beside the road
const SQUARE = [['neck1', 0.35, 0], ['neck1', 1, 21], ['place', 0.1, 24], ['place', 0.9, 24], ['neck2', 0, 21], ['neck2', 0.65, 0]], STREET = [['neck1', 0.62, 0], ['neck1', 0.97, 13.5], ['neck2', 0.03, 13.5], ['neck2', 0.4, 0]]; // the level ground at the neck: toward the village, toward the hill
const FACE = [[O0, 0], [1.6, 0.1], [2.1, 0.7], [2.7, 3.1], [3.3, 5.1], [4, 6.6], [4.8, 7.6], [6.7, 8.6], [9.5, 10.6], [14, 14], [24.5, 21], [42, 32], [72, 50], [120, 78]], BANK = [[O0, 0], [1.6, 0.12], [2.7, 0.7], [4, 1.7], [6.7, 3.4], [9.5, 5.2], [14, 8.4], [24.5, 15.5], [42, 28], [72, 48], [120, 78]];
const MID = 79, RA = 47, RB = 53, CROWN = 19; // the village's rock: its middle, m from the road's edge; its half breadths along the road and across; how far its top is over the road

export function createPerche({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves, red, stand: standFoot }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'perche') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    const T = (L) => L.map(([k, t, v]) => [P.at(k, t), v]); P.shore = T(SHORE); P.down = T(DOWN); P.rise = T(RISE); P.cut = T(CUT); P.sqV = T(SQUARE); P.sqM = T(STREET);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const top = (i) => Math.max(30, 152 + 16 * n1('perTop', i, 120) - roadY(i));
  const back = (i, d) => (70 * ease(120, 430, d) + 80 * ease(420, 860, d)) * (1 + 0.35 * n1('perBack', i, 210));
  const shoreD = (P, i) => on(P.shore, P.m(i)) + 5 * n1('perShore', i, 10) + 2.2 * n1('perShore2', i, 3.4);
  const slope = (i, side) => (side === VAL ? 0.36 : 0.4) * (1 + 0.24 * n1(side === VAL ? 'perSlopeV' : 'perSlopeM', i, 34)), wig = (i, n, side) => 0.9 * n2('perWig', i, n * 3 + (side > 0 ? 500 : 0), 9, 1);
  const cleft = (i, v = 0) => clamp(1 - Math.abs(n1('perCleft', i + 0.05 * v, 4.6)) / 0.24);

  // ---- the land's columns: [m from the road's edge, [x, y, z], which line of the land this is] … ----
  // Lines: 0 … 3 beside the road; 100 + 2k a wall's one edge, 101 + 2k its other (k counts outward: terrace n going down, UP − n going up); 1000 … the slope beyond.
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; const C = side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); C.plain = true; return C; });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  // Which terraces cross sample i, going out: [n, where its wall is].
  function levels(P, i, side) {
    const g = roadY(i), m = P.m(i), s = slope(i, side), out = [];
    if (side === VAL) { const sq = on(P.sqV, m), T = on(P.down, m) * (1 + 0.2 * n1('perEndV', i, 7)); for (let n = Math.ceil((DATUM - g + 0.45) / STEP); n < 40; n++) { const d = g - 0.45 - yOf(n), o = 2.15 + sq + d / s + wig(i, n, side) * clamp(d / 1.5 - 0.3); if (o < 3.05 + sq) continue; if (o > T + sq) break; out.push([n, o]); } }
    else { const sq = on(P.sqM, m), T = on(P.rise, m) * (1 + 0.2 * n1('perEndM', i, 7)); if (T < 2.5) return out; for (let n = Math.floor((DATUM - g - 0.9) / STEP); n > -40; n--) { const d = yOf(n) - g, o = 2 + sq + Math.max(0, d - 1.5) / s + wig(i, n, side) * clamp((d - 1.5) / 1.5); if (o > T + sq + 2) break; out.push([n, o]); } }
    return out;
  }
  function col0(i, side) {
    const h = hold(i), Q = h < 1 ? plain(i * 2 + (side > 0 ? 1 : 0)) : null; if (h <= 0) return Q;
    const P = planAt(i), g = roadY(i), m = P.m(i), C = [], put = (key, o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p, key]); }, L = levels(P, i, side);
    C.push([O0, sec(i, side, O0), 0]);
    if (side === VAL) {
      const sq = on(P.sqV, m), D = shoreD(P, i); put(1, 1.6, g + 0.02); put(2, 1.95 + sq, g - 0.04 - 0.004 * sq); put(3, 2.15 + sq, L.length ? yOf(L[0][0]) + LIP : g - 0.5);
      for (const [n, o] of L) { put(100 + 2 * n, o, yOf(n)); put(101 + 2 * n, o + 0.22, yOf(n + 1) + LIP); }
      const oL = C.at(-1)[0], yL = real(C.at(-1)[1]), yC = Math.min(yL - 1, 7.5 + 2.5 * n1('perSeaCliff', i, 9)), o1 = Math.max(oL + 6, D - 5 - 1.5 * n1('perSeaCliff', i, 3)), full = clamp((o1 - oL) / 20);
      for (let q = 1; q <= 11; q++) { const t = q / 11; put(1000 + q, mix(oL, o1, t), mix(yL, yC, t ** 0.92) + full * Math.sin(Math.PI * t) * (1.6 * n2('perLump', i * DS, t * 90, 15, 13) + 0.6 * n2('perLump2', i * DS, t * 90, 5, 5))); }
      const c = cleft(i), r = (q) => 0.9 * n2('perKnob', i, q, 1.6, 0.8); put(1020, D - 2.6 - 1.1 * c, yC * 0.5 + r(1)); put(1021, D - 1 - 0.6 * c, 1.7 + 0.5 * r(2)); put(1022, D, 0.5); put(1023, D + 0.9, -0.5); put(1024, D + 7, -1.6); put(1025, D + 34, -4); put(1026, D + 90, -6);
    } else {
      const sq = on(P.sqM, m), rock = on(P.cut, m), tall = 1 + 0.3 * n1('perTall', i, 11), w = cleft(i, 40); put(1, 1.6, g + 0.03); put(2, 2 + sq, g + 0.06);
      let was = g + 0.06; for (const [n, o] of L) { put(100 + 2 * (UP - n), o, was); put(101 + 2 * (UP - n), o + 0.25, yOf(n)); was = yOf(n) + LIP; }
      const oL = C.at(-1)[0], yL = real(C.at(-1)[1]), run = L.length ? 74 : 3, near = L.length ? 0 : 11, nat = (o) => { const u = o - sq, y = g + mix(on(BANK, u), on(FACE, u) * (u < 10 ? tall : mix(tall, 1, ease(10, 30, u))), rock); return mix(yL + 0.3 * (o - oL), y, ease(0, run, o - oL)) + ease(6, 30, o - oL) * 3.4 * n2('perHill', i * DS, o, 46, 30); };
      // rock or bank beside the road
      if (near) for (let q = 1; q <= 9; q++) { const o = oL + near * (q / 9) ** 1.5, u = o - sq, r = rock * ease(1.7, 3, u) * (1 - ease(9, 12, u)); put(400 + q, o + r * (1.4 * n2('perJut', i, q + i * 0.12, 3.4, 1.6) + 1.9 * w + 0.5) * clamp((u - 1.9) * 0.8), nat(o) + r * 0.8 * n2('perJag', i, q, 1.5, 1.2)); }
      // then ledges of limestone lying level right along the hill: each a face (high here, nothing there) and a strip of scrub
      let o = C.at(-1)[0] + 1, y0 = real(C.at(-1)[1]); for (let k = Math.ceil((y0 + 1.5) / BED); k < 40; k++) { const Yk = k * BED + 1.6 * (hash(ch('perBedAt'), k) - 0.5); if (Yk < y0 + 1) continue; while (o < 141 && nat(o) < Yk) o += 0.5; if (o > 138) break; const a = clamp(0.52 + 0.75 * n2('perLedgeH', i, k * 2, 21, 1)) * ease(0, 6, Yk - y0), e = 1.1 * n2('perLedgeO', i, k * 2, 4.4, 1) * a, f = (BED * 0.5 - 0.5) * a; put(2000 + 2 * k, o - 0.4 - 0.5 * (1 - a) + e, Yk - f + 0.3 * n2('perLedgeF', i, k, 2, 1) * a); put(2001 + 2 * k, o + 0.35 + 0.5 * (1 - a) + e, Yk + f); }
      const e = moor.at(i, 140), Y = real(e), Y0 = real(C.at(-1)[1]), o1 = C.at(-1)[0]; put(3100, mix(Math.min(o1, 158), 160, 0.5), mix(Y0, Y, 0.5) + 1.4 * n1('perJoin', i, 13)); C.push([160, e, 3101]);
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
  const flats = (i, side) => { if (!own(i) || hold(i) < 1) return []; const P = plan(i), L = levels(P, i, side), sq = on(side === VAL ? P.sqV : P.sqM, P.m(i)); return side === VAL ? L.map(([n, o], k) => ({ n, a: k ? L[k - 1][1] + 0.22 : 2.15 + sq, b: o, Y: yOf(n) + LIP / 2 })) : L.map(([n, o], k) => ({ n, a: o + 0.25, b: k + 1 < L.length ? L[k + 1][1] : o + STEP / slope(i, MTN), Y: yOf(n) + LIP / 2 })); };

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('perHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('perTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  // Limestone: pale beds lying nearly level, a rusty one now and then, dark where it is split.
  const stone = (x, Y, z, id, c = 0) => { const bed = Math.floor((Y + z * 0.06 + 1.3 * n2('perBed', x + z, Y, 17, 9)) / 1.7), b = hash(ch('perBeds'), bed), k = b < 0.13 ? tint(RUST, bed, 3) : tint(LIME, bed, 5).lerp(field(LIME, 'perRock', z + x * 0.7, Y * 2, 8, id), 0.6); return c > 0.45 ? k.lerp(tint(CLEFT, id, 4), 0.75) : k.multiplyScalar(0.95 + 0.08 * hash(ch('perTone'), id, 7)); };
  const green = (x, z, id, bare = 0, big = 1) => { const v = n2('perScrub', x, z, 13 * big, 13 * big) + (big > 1 ? 0.12 : 0.45) * n2('perScrub2', x, z, 5, 5) - bare; return v > -0.4 ? field(MAQUIS, 'perGreen', x, z, 10 * big, id) : v > -0.75 ? straw(field(TURF, 'perDry', x, z, 8, id)) : field(EARTH, 'perGrit', x, z, 8, id); };
  const turf = (x, z, id) => { const v = n2('perTurf', x, z, 9, 9) + 0.4 * n2('perTurf2', x, z, 3.5, 3.5); return v < -0.72 ? field(EARTH, 'perGrit', x, z, 6, id) : straw(field(TURF, 'perGrass', x, z, 9, id)); };
  const patch = (i, side, key) => { const k = key >> 1, a = Math.floor((i + 3 * hash(ch('perPatch'), k, side)) / 4), id = a * 64 + (k & 63) + (side > 0 ? 3e6 : 0); return green(a * 4 * DS, (k % 1000) * 7 + side * 400, id); };
  function hue(P, i, side, key, o, p, fl, id) {
    const Y = real(p), m = P.m(i), sq = on(side === VAL ? P.sqV : P.sqM, m), wall = key >= 100 && key < 400 && key % 2 === 0;
    if (key < 2) return sq > 0.6 && o > 1.5 ? tint(PAVE, id, 3, 0.04) : field(EARTH, 'perGrit', p[0], p[2], 6, id); if (wall || (side === VAL && key === 2)) return tint(RUBBLE, id, 2, 0.1);
    if (key < 400) return key === 2 || key === 3 ? (fl < 0.7 ? tint(RUBBLE, id, 2, 0.1) : turf(p[0], p[2], id)) : fl < 0.55 ? tint(RUBBLE, id, 2, 0.1) : turf(p[0], p[2], id);
    if (side === VAL) { const D = shoreD(P, i); if (Y < 1 + 0.5 * n1('perTide', i, 4)) return tint(WET, id, 6, 0.1); if (o > D - 9 || fl < 0.62) return stone(p[0], Y, p[2], id, o > D - 9 ? cleft(i + 0.5) : 0); return patch(i, side, key); }
    if (o > 5 && !flats(i, MTN).length && n2('perOut', p[0], p[2], 15, 9) + 0.5 * n2('perOut2', p[0], p[2], 5, 4) > 0.42) return stone(p[0], Y, p[2], id, 0); // (rock showing through the plain slopes by the tunnels)
    if (fl < (o < 26 ? mix(0.62, 0.86, on(P.cut, m)) : 0.6 + 0.16 * n2('perBare', p[0], p[2], 24, 24))) return stone(p[0], Y, p[2], id, o < 24 ? cleft(i + 0.5, 40) : 0); return key < 2000 ? green(p[0], p[2], id) : patch(i, side, key);
  }
  const paint = (p, fl, id) => (fl < 0.64 + 0.15 * n2('perBare', p[0], p[2], 40, 40) ? stone(p[0], real(p), p[2], id) : green(p[0], p[2], id, -0.1, 2.6)); // (the hill behind: moor.js's net)
  const verge = (i, side, k, c) => { if (!own(i)) return c; const P = plan(i), v = hash(ch('perVerge'), i >> 1, k + side * 8); return on(side === VAL ? P.sqV : P.sqM, P.m(i)) > 0.6 ? tint(PAVE, i >> 1, k + 20 + side, 0.04) : v < 0.7 ? tint(EARTH, i >> 1, k + 20 + side, 0.06) : straw(tint(TURF, i >> 1, k + 40 + side, 0.06)); };

  // ---- the village's rock: rings of level ground one above another, a church's at the top ----
  // f: the way out from its middle, 0 to the water, ±π to the road.
  function knollOf(P) {
    const X = P.X(P.at('place', 0.5)), i = Math.round(X), s = S(i), n = [Math.cos(s.h) * VAL, -Math.sin(s.h) * VAL], t = [n[1], -n[0]], o = HALF + MID, c = [s.x + n[0] * o, s.z + n[1] * o], G = roadY(i), wave = (name, f, k) => { let v = 0; for (let q = 1; q <= 3; q++) v += Math.sin(q * k * f + 6.28 * hash(ch(name), P.st, q)) / q; return v / 1.83; };
    const K = { X, c, n, t, G, top: G + CROWN, dir: (f) => [n[0] * Math.cos(f) + t[0] * Math.sin(f), n[1] * Math.cos(f) + t[1] * Math.sin(f)] };
    K.R = (f) => (1 / Math.hypot(Math.sin(f) / RA, Math.cos(f) / RB)) * (1 + 0.13 * wave('perR', f, 1.0) * ease(-0.95, -0.3, Math.cos(f))); K.Y1 = (f) => G + 0.12 - (7 + 2.8 * wave('perY', f, 1)) * ease(-0.7, 0.55, Math.cos(f)); K.Y2 = (f) => mix(K.Y1(f), K.top, 0.36) + 1.1 * wave('perY2', f, 1); K.Y3 = (f) => mix(K.Y1(f), K.top, 0.7) + 0.8 * wave('perY3', f, 1); K.lean = 0.9 + 1.1 * hash(ch('perLean'), P.st); K.sq = (f, u) => u * (1 + (1 - u) * (0.62 * Math.cos(f - K.lean) + 0.16 * wave('perSq' + Math.round(u * 2), f, 2)));
    K.rings = [[0, () => K.top], [0.25, () => K.top], [0.255, (f) => K.Y3(f) + 0.2], [0.44, K.Y3], [0.446, (f) => K.Y2(f) + 0.2], [0.7, K.Y2], [0.706, (f) => K.Y1(f) + 0.2], [1, K.Y1]]; K.p = (f, r) => { const d = K.dir(f); return [c[0] + d[0] * r, c[1] + d[1] * r]; };
    K.polar = (x, z) => { const dx = x - c[0], dz = z - c[1], a = dx * n[0] + dz * n[1], b = dx * t[0] + dz * t[1]; return [Math.atan2(b, a), Math.hypot(a, b)]; };
    // the rock under the outer ring, and the slope at its foot down to the land: how far out from the ring's edge, how high
    K.skirt = memo(400, (q) => { const f = (q / 144) * 2 * Math.PI, R = K.R(f), w = ease(-0.62, 0, Math.cos(f)), H = 2.5 + (11 + 4.5 * wave('perRockH', f, 3)) * w, y = K.Y1(f), len = mix(2.5, 46, w), e = K.p(f, R + len), Y = landY(X, ...e), foot = Math.min(y - H - 0.5, (Y ?? y - 6) - 2), out = [[0.5, y - 0.1]];
      for (let r = 1; r <= 5; r++) { const v = r / 5; out.push([0.5 + (2.6 * v + 2.4 * n2('perLedge', q, r, 2.2, 1) * (r % 2 ? 1 : 0.3)) * w + 0.2 * v, y - H * clamp(v + (r < 5 ? 0.07 * n2('perLedgeV', q, r, 3, 1) : 0))]); } for (const [e2, v] of [[0.2, 0.26], [0.42, 0.5], [0.68, 0.74]]) out.push([mix(3, len, e2) + 1.4 * w * n2('perScreeO', q, e2 * 9, 5, 1), mix(y - H, foot, v) + 1.1 * w * n2('perScree', q, e2 * 9, 4, 1)]); out.push([len, foot]); return out.map(([a, b2]) => [R + a, b2]); });
    K.Y = (x, z) => { const [f, r] = K.polar(x, z), R = K.R(f); if (r <= R) { const u = r / R; for (let k = 1; k < K.rings.length; k++) if (u <= K.sq(f, K.rings[k][0]) + 1e-9) { const [a0, A] = K.rings[k - 1], [b0, B] = K.rings[k], a = K.sq(f, a0), b = K.sq(f, b0); return mix(A(f), B(f), (u - a) / (b - a)); } } const s0 = K.skirt(((Math.round((f / 6.2832) * 144) % 144) + 144) % 144); let k = 1; while (k < s0.length - 1 && s0[k][0] < r) k++; return r > s0.at(-1)[0] ? -99 : mix(s0[k - 1][1], s0[k][1], clamp((r - s0[k - 1][0]) / (s0[k][0] - s0[k - 1][0]))); };
    return K;
  }
  function rockOf(T, K, st) {
    const N = 144, P3 = (f, r, Y) => { const [x, z] = K.p(f, r); return [x, drop(Y, z), z]; }, F = (q) => ((q % N) / N) * 2 * Math.PI, mid = [K.c[0], drop(K.G - 30, K.c[1]), K.c[1]];
    for (let q = 0; q < N; q++) { const A = F(q), B = F(q + 1), a = K.rings.map(([r, y]) => P3(A, K.sq(A, r) * K.R(A), y(A))), b = K.rings.map(([r, y]) => P3(B, K.sq(B, r) * K.R(B), y(B)));
      for (let k = 0; k + 1 < a.length; k++) { const id = 7e6 + q * 16 + k, riser = k === 1 || k === 3 || k === 5, c = riser ? tint(RUBBLE, id, 1, 0.1) : tint(PAVE, id >> 2, 1, 0.08).multiplyScalar(0.94); T.tri(a[k], b[k + 1], a[k + 1], c); if (k) T.tri(a[k], b[k], b[k + 1], c); }
      const s = K.skirt(q), e = K.skirt((q + 1) % N), sa = [a.at(-1), ...s.map(([r, y]) => P3(A, r, y))], sb = [b.at(-1), ...e.map(([r, y]) => P3(B, r, y))];
      for (let k = 0; k + 1 < sa.length; k++) for (const [n, tr] of [[sa[k], sb[k], sb[k + 1]], [sa[k], sb[k + 1], sa[k + 1]]].entries()) { const p = [0, 1, 2].map((v) => (tr[0][v] + tr[1][v] + tr[2][v]) / 3), id = 8e6 + q * 32 + k * 2 + n + st * 97; T.tri(...tr, k < 6 ? stone(p[0], real(p), p[2], id, k && k < 6 && hash(ch('perSplit'), q >> 1, st) < 0.16 ? 1 : 0) : green(Math.round(p[0] / 5) * 5, Math.round(p[2] / 5) * 5, (q >> 2) * 16 + k + st * 97, 0.12), mid, -1); } }
  }

  // ---- what stands on it ----
  function things(P) {
    if (P.T) return P.T; const h = (n, k = 0) => hash(ch('perThing'), P.st * 64 + n, k), K = knollOf(P), houses = [], gaps = [], near = (X) => clamp(X, P.a + 14, P.b - 14);
    // houses in rings, wall to wall: two stand on each line out from the middle, one either side, so they meet and never cross
    const ring = (g, f0, f1, wide, Yf, tall) => {
      const L = [], len = 2 * Math.PI * f0 * 50; let a = 0; while (a < len) { L.push(a); a += wide * (0.8 + 0.45 * h(20 + g, L.length)); } if (len - L.at(-1) < wide * 0.6) L.pop();
      const N = L.length, F = L.map((v) => Math.PI + (v / len) * 2 * Math.PI); F.push(F[0] + 2 * Math.PI); const gate = g === 0 ? 0 : -1, off = gate === 0 ? F[1] - F[0] : 0;
      for (let k = 0; k < N; k++) { const A = F[k] - off / 2, B = F[k + 1] - off / 2, f = (A + B) / 2, r = (n) => h(24 + n + g * 12, k), n = K.dir(f), t = [n[1], -n[0]], jog = (g ? 1.7 : 1.2) * (r(0) - 0.5) - (k === gate ? 0.4 : 0), q = [[A, f0], [B, f0], [B, f1], [A, f1]].map(([e, u], c) => K.p(e, K.R(e) * K.sq(e, u) + (c < 2 ? jog : 0.7 * (r(1) - 0.5)))), m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], loc = q.map(([x, z]) => [(x - m[0]) * t[0] + (z - m[1]) * t[1], (x - m[0]) * n[0] + (z - m[1]) * n[1]]).sort((c, d) => c[1] - d[1]);
        const back2 = loc.slice(0, 2).sort((c, d) => c[0] - d[0]), front = loc.slice(2).sort((c, d) => c[0] - d[0]), sea = ease(-0.6, 0.5, Math.cos(f)), Y = Math.min(Yf(A), Yf(B)), it = { ring: g, k: houses.length, X: K.X, x: m[0], z: m[1], n, t, Y, front, back: back2, E: tall[0] + (tall[1] - tall[0]) * r(2) ** 0.9 + (g === 0 ? 2.6 * sea : 0) + (r(4) < 0.14 ? 2.6 : 0), sink: g === 0 ? 1.5 + 2.5 * sea : 1.4, sea, seen: g === 0 ? 9 : 2, road: g === 0 && sea < 0.02 };
        if (k === gate) { it.kind = 'gate'; it.E = 8.6; } else if (r(3) < 0.11 && k > 1 && k < N - 1) { gaps.push({ ...it, f, R: K.R(f) }); continue; } houses.push(it); }
    };
    ring(0, 0.965, 0.775, 6.7, K.Y1, [5.8, 10.2]); ring(1, 0.675, 0.505, 6.3, K.Y2, [6, 11]); ring(2, 0.42, 0.275, 6, K.Y3, [5.6, 9.4]);
    const church = { X: K.X, x: K.p(K.lean, 0.25 * 0.465 * K.R(K.lean))[0], z: K.p(K.lean, 0.25 * 0.465 * K.R(K.lean))[1], Y: K.top, n: K.dir(P.u * 1.25) }; church.t = [church.n[1], -church.n[0]];
    // the street across the road, against the hill
    const street = []; { const [a, b] = [P.X(P.at('place', 0.01)), P.X(P.at('place', 0.99))].sort((p, q) => p - q), N = Math.round(((b - a) * DS) / 6.9), w = Array.from({ length: N }, (_, k) => 0.8 + 0.4 * h(60, k)), sum = w.reduce((p, q) => p + q, 0); let X = a;
      for (let k = 0; k < N; k++) { const X1 = X + ((b - a) * w[k]) / sum, d = 4.5 + 0.5 * h(61, k), p = at(X, MTN, d), q = at(X1, MTN, d), Y = Math.min(real(p), real(q)), e = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...e), t = [e[0] / l, e[1] / l], M = S(Math.round((X + X1) / 2)), n = [Math.cos(M.h) * VAL, -Math.sin(M.h) * VAL], tt = [n[1], -n[0]];
        street.push({ ring: 3, k: 200 + k, X: (X + X1) / 2, x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, n, t: tt, Y, front: [[-l / 2, 0], [l / 2, 0]], back: [[-l / 2, -8], [l / 2, -8]], E: 6.4 + 3.6 * h(62, k), sink: 0.6, sea: 0, seen: 9, road: true }); X = X1; } }
    // farmhouses among the olives: each along a terrace's edge, its back dug into the wall above
    const farms = []; for (const [q, [leg, f, side, up]] of [['grove1', 0.3, VAL, 3], ['grove1', 0.72, MTN, 2], ['grove2', 0.45, VAL, 3], ['combe1', 0.4, MTN, 3], ['combe2', 0.75, VAL, 4], ['grove3', 0.35, MTN, 3], ['grove3', 0.7, VAL, 3], ['grove4', 0.3, VAL, 4], ['grove4', 0.62, MTN, 2]].entries()) {
      const X = near(P.X(P.at(leg, clamp(f + 0.12 * (h(40, q) - 0.5))))), i = Math.round(X), L = flats(i, side), e = L[Math.min(up, L.length - 1)]; if (!e || (side === VAL ? e.b < 15 : e.a < 5)) continue; const W = 9.5 + 4 * h(41, q), n0 = Math.round(W / 4) + 1, find = (j) => { const c = flats(j, side).find((v) => v.n === e.n); return c && at(j, side, side === VAL ? c.b - 0.9 : c.a + 0.9); }, A = find(i - n0), B = find(i + n0); if (!A || !B) continue;
      const d = [B[0] - A[0], B[2] - A[2]], l = Math.hypot(...d), n = [d[1] / l, -d[0] / l], M = S(i), o = [Math.cos(M.h) * VAL, -Math.sin(M.h) * VAL]; if (n[0] * o[0] + n[1] * o[1] < 0) { n[0] = -n[0]; n[1] = -n[1]; } farms.push({ ring: 4, k: 240 + q, X, x: (A[0] + B[0]) / 2, z: (A[2] + B[2]) / 2, n, t: [n[1], -n[0]], Y: yOf(e.n) + 0.1, front: [[-W / 2, 0], [W / 2, 0]], back: [[-W / 2, -7.4], [W / 2, -7.4]], E: 5.6 + 1.2 * h(42, q), sink: 3, sea: 1, seen: 9, farm: true, side, W }); }
    // plane trees over the square; crags on the hill
    const planes = Array.from({ length: 6 }, (_, k) => { const X = P.X(P.at('place', 0.09 + 0.164 * k)), p = at(X, VAL, 11.5 + 0.8 * h(44, k)); return { X, x: p[0], z: p[2], p, k }; });
    const crags = []; for (const [q, [leg, f, o, R, H]] of [['grove1', 0.75, 128, 40, 24], ['round0', 0.9, 118, 44, 30], ['combe1', 0.7, 122, 40, 26], ['place', 0.75, 146, 62, 46], ['combe2', 0.6, 126, 42, 28], ['round2', 0.95, 120, 44, 28]].entries()) {
      const X1 = near(P.X(P.at(leg, clamp(f + 0.16 * (h(1, q) - 0.5))))), z = 0.88 + 0.26 * h(2, q), n0 = R > 30 ? 9 : 6, L = [];
      for (let e = 0; e < n0; e++) { const a = e * 2.4 + 1.2 * h(3, q * 16 + e), d = e ? R * z * (0.72 + 0.62 * h(4, q * 16 + e)) : 0, X2 = near(X1 + (Math.cos(a) * d) / DS), o2 = Math.max(o - R * 0.5, o + Math.sin(a) * d * 0.7), R2 = R * z * (e ? 0.3 + 0.32 * h(5, q * 16 + e) : 0.74), o3 = Math.max(o2, R2 + 22), p = hill(X2, o3), lo = p ? Math.min(...[-1.35, -0.9, 0].flatMap((v) => [-1, 0, 1].map((u) => hill(near(X2 + (u * R2) / DS), Math.max(8, o3 + v * R2)))).map((v) => (v ? real(v) : 1e9))) : 0; if (p) L.push({ x: p[0], z: p[2], Y: real(p), R: R2, H: H * z * (e ? 0.26 + 0.46 * h(6, q * 16 + e) : 0.86), sink: Math.max(R2 * 0.9 + 1, real(p) - lo + 5), key: P.st * 4096 + q * 16 + e }); } crags.push({ X: X1, L }); }
    return (P.T = { knoll: K, houses, gaps, church, street, farms, planes, crags });
  }
  const inside = (s, x, z, r) => { const u = (x - s.x) * s.t[0] + (z - s.z) * s.t[1], w = (x - s.x) * s.n[0] + (z - s.z) * s.n[1]; return u > Math.min(s.front[0][0], s.back[0][0]) - r && u < Math.max(s.front[1][0], s.back[1][0]) + r && w < r + 0.6 && w > Math.min(s.back[0][1], s.back[1][1]) - r; };
  function clear(P, x, z, r) { const T = things(P), [f, d] = T.knoll.polar(x, z); if (d < T.knoll.R(f) + 3 + r) return false; if (T.street.some((s) => inside(s, x, z, r)) || T.farms.some((s) => inside(s, x, z, r + 0.4))) return false; return !T.crags.some((g) => g.L.some((b) => Math.hypot(b.x - x, b.z - z) < b.R * 0.92 + r * 0.5)); }

  // ---- the build ----
  function zip(T, P, Q, f) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], f(...t)); if (go) a++; else b++; } }
  // Two columns side by side, line to line; where one has a wall that the other hasn't, that wall runs out at the other's line before it.
  function* pairs(A, B, end) { let a = 0, b = 0; while (a < A.length - 1 - end || b < B.length - 1 - end) { const ka = a < A.length - 1 ? A[a + 1][2] : 1e9, kb = b < B.length - 1 ? B[b + 1][2] : 1e9, k = Math.min(ka, kb), a1 = ka === k ? a + 1 : a, b1 = kb === k ? b + 1 : b; yield [A[a], A[a1], B[b], B[b1], Math.max(a1 > a ? A[a][2] : 0, b1 > b ? B[b][2] : 0)]; a = a1; b = b1; } }
  const same = (p, q) => p === q || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6;
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i);
      for (const side of [MTN, VAL]) { const cut = side === MTN ? 1 : 0;
        for (let j = i; j < i + CELL; j++) { const A = col(j, side), B = col(j + 1, side); let r = 0; const tri = (x, y, z, key, o = 20) => { if (same(x, y) || same(y, z) || same(x, z)) return; const m = [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3); T.tri(x, y, z, hue(P, j, side, key, o, m, flatOf(x, y, z), j * 128 + r++ + (side > 0 ? 9e6 : 0))); };
          if (A.plain || B.plain) { const lim = (C) => (cut ? C.slice(0, -1) : C); zip({ tri }, lim(A), lim(B), (a, b, c) => 1000 * (a[0] > 2.5)); continue; }
          for (const [a, d, b, e, key] of pairs(A, B, cut)) { const o = (a[0] + d[0]) / 2; if ((j + r) & 1) { tri(a[1], d[1], e[1], key, o); tri(a[1], e[1], b[1], key, o); } else { tri(a[1], d[1], b[1], key, o); tri(d[1], e[1], b[1], key, o); } } }
        if (side === MTN) zip(T, Array.from({ length: CELL + 1 }, (_, n) => [i + n, col(i + n, side).at(-2)[1]]), [i, i + CELL].map((j) => [j, col(j, side).at(-1)[1]]), (a, b, c) => hue(P, i + 2, side, 3100, 150, [0, 1, 2].map((q) => (a[1][q] + b[1][q] + c[1][q]) / 3), flatOf(a[1], b[1], c[1]), i * 128 + 127)); }
      if ((i / CELL) % 2 === 1) yield;
    }
    for (const P of near(i0, i1)) { const V = things(P); yield; if (V.knoll.X >= i0 && V.knoll.X < i1) { rockOf(T, V.knoll, P.st); yield; } for (const g of V.crags) if (g.X >= i0 && g.X < i1) { for (const b of g.L) red().mass(T, b.x, b.z, b.Y, b.R, b.H, b.key, { rock: stone, scrub: green, sink: b.sink }); yield; } }
  }
  // Clear water over pale stone along the shore (surf.js, the sheet's sixth kind).
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null || hold(i) < 0.3) return null; const W = 24 + 9 * n1('perJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }

  // ---- what grows ----
  const OLIVE = [0xb1bfa0, 0xa4b293, 0xbccaae, 0xa9b795], PINES = [0x4c8260, 0x41775a, 0x3a6b52], CYP = [0x35604c, 0x2f5945, 0x3c6a52];
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 1)), b = at(X, side, o + 1); return a && b ? Math.abs(real(b) - real(a)) / 2 : 9; };
  // (ground that steps along the road between two samples: a plant there would hang over the lower side)
  const steps = (X, side, o) => { const i = Math.floor(X), a = at(i, side, o), b = at(i + 1, side, o); if (!a || !b || Math.abs(real(a) - real(b)) > 1.5) return true; const w = at(i, side, Math.max(O0, o - 1.2)), v = at(i + 1, side, o + 1.2); return !w || !v || Math.abs(real(a) + real(b) - real(w) - real(v)) > 1.2; };
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.4) continue; const P = plan(i), m = P.m(i), h = (n) => hash(ch('perTree'), i, n), sqV = on(P.sqV, m), sqM = on(P.sqM, m);
      // olives along the terraces, one row to each (every other place farther off, two samples on)
      for (const side of [MTN, VAL]) { const F = flats(i, side); for (const [k, e] of F.entries()) { const g = 10 + k * 8 + (side > 0 ? 100 : 0), w = e.b - e.a, far = k > 3; if ((((i + e.n * 2) % 4) + 4) % 4 || w < 2.6 || h(g) < (far ? 0.2 : 0.12)) continue; const o = mix(e.a, e.b, 0.5 + 0.16 * (h(g + 1) - 0.5)), z = (0.8 + 0.42 * h(g + 2)) * (o < 7 ? 0.8 : 1); if (o < 3 + 2.3 * z) continue; const p = at(i + 0.8 * h(g + 3), side, o); if (!p || !clear(P, p[0], p[2], 1.9 * z)) continue; yield { kind: 'olive', q: h(g + 4), p, yaw: h(g + 5) * 6.283, z, zy: z * (0.92 + 0.2 * h(g + 6)), hex: OLIVE[Math.floor(h(g + 7) * 4)], mh: -1 }; } }
      // cypresses in short rows by the road
      if (i % 2 === 0) for (const side of [MTN, VAL]) { const a = n1(side > 0 ? 'perCypV' : 'perCypM', i, 15), F = flats(i, side), sq = side > 0 ? sqV : sqM; if (a < 0.46 || sq > 0.3 || !F.length) continue; const o = side > 0 ? 3.35 : Math.max(3.4, F[0].a + 0.9), p = at(i, side, o), g = side > 0 ? 210 : 200, z = 0.72 + 0.3 * h(g); if (!p || slopeAt(i, side, o) > 0.5 || !clear(P, p[0], p[2], 0.8)) continue; yield { kind: 'cypress', q: h(g + 1), p, yaw: h(g + 2) * 6.283, z: z * 0.82, zy: z, hex: CYP[Math.floor(h(g + 3) * 3)], mh: -1 }; }
      // scrub and pines on the slopes past the terraces
      for (const side of [MTN, VAL]) { const F = flats(i, side), o0 = (F.length ? F.at(-1).b + 2 : side > 0 ? 3 + sqV : 4) + (side > 0 && sqV > 1 ? 4 : 0), o1 = side > 0 ? shoreD(P, i) - 8 : 118;
        for (let q = 0; q < (side > 0 ? 1 : 4); q++) { const e = 240 + q * 8 + (side > 0 ? 60 : 0), o = mix(o0, side > 0 ? Math.min(o1, o0 + 14) : o1, h(e) ** 1.3), p = o1 > o0 + 2 && at(i + h(e + 1), side, o); if (!p) continue; const s = slopeAt(i, side, o), z = 0.8 + 1.7 * h(e + 2) ** 1.4; if (s > 0.95 || steps(i + h(e + 1), side, o) || h(e + 3) > 0.62 + 0.4 * n2('perScrub', p[0], p[2], 13, 13) || o < 2.4 + z * 1.2 || !clear(P, p[0], p[2], z)) continue; if (s > 0.5) p[1] -= 0.45 * s * z * 0.6; yield { kind: 'dome', q: h(e + 4), p, yaw: h(e + 5) * 6.283, z: z * 1.05, zy: z * (0.8 + 0.4 * h(e + 6)), hex: BUSH[Math.floor(h(e + 7) * 4)], mh: -1 }; }
        if (i % 2 === 0) for (let q = 0; q < 4; q++) { const e = 370 + q * 8 + (side > 0 ? 40 : 0), o = mix(o0 + 3, o1 + (side > 0 ? -2 : 26), (q + h(e)) / 4), p = o1 > o0 + 8 && at(i + 2 * h(e + 1), side, o); if (!p) continue; const w = n2('perWood', p[0], p[2], 40, 40) + 0.35 * n2('perWood2', p[0], p[2], 14, 14); if (o < 6 || h(e + 2) > ease(-0.35, 0.45, w) * 0.62 || slopeAt(i, side, o) > 1 || steps(i + 2 * h(e + 1), side, o) || !clear(P, p[0], p[2], 2.2)) continue; const z = 0.62 + 0.4 * h(e + 3); yield { kind: 'aleppo', q: h(e + 4), p, yaw: h(e + 5) * 6.283, z, zy: z, hex: PINES[Math.floor(h(e + 6) * 3)], mh: -1 }; } }
    }
    for (const P of near(i0, i1)) { const V = things(P), K = V.knoll, h = (n, k) => hash(ch('perGarden'), P.st * 1024 + n, k), here = (X) => X >= i0 && X < i1, by = (Y, x, z) => [x, drop(Y, z), z];
      for (const f of V.farms) if (here(f.X)) for (let q = 0; q < 4; q++) { const g = q & 1 ? 1 : -1, u = g * (f.W / 2 + 1.5 + 1.2 * (q >> 1)), w = -1 - 2.2 * h(f.k, q), x = f.x + f.t[0] * u + f.n[0] * w, z = f.z + f.t[1] * u + f.n[1] * w, s = 0.75 + 0.35 * h(f.k, q + 9); yield { kind: 'cypress', q: h(f.k, q + 5), p: by(f.Y, x, z), yaw: h(f.k, q + 7) * 6.283, z: s * 0.85, zy: s, hex: CYP[q % 3], mh: -1 }; }
      if (!here(K.X)) continue; for (const t of V.planes) yield { kind: 'plane', q: h(300, t.k), p: t.p, yaw: h(301, t.k) * 6.283, z: 0.5, zy: 0.5, hex: 0x7f9a5a, mh: 0.12 };
      // cypresses round the church and in the gaps between houses; olives and scrub down the slope under the rock
      for (let q = 0; q < 9; q++) { const f = -2.2 + q * 0.52 + 0.2 * h(310, q), d = K.R(f) * K.sq(f, 0.225), [x, z] = K.p(f, d), s = 0.8 + 0.35 * h(311, q); if (inside({ ...V.church, front: [[-4.6, 0], [4.6, 0]], back: [[-4.6, -9.5], [4.6, -9.5]] }, x, z, 0.9) || Math.abs((x - V.church.x) * V.church.n[0] + (z - V.church.z) * V.church.n[1]) < 9.4 && Math.abs((x - V.church.x) * V.church.t[0] + (z - V.church.z) * V.church.t[1]) < 8.2 || Math.abs(K.Y(x, z) - K.top) > 0.5 || V.houses.some((v) => v.ring > 0 && inside(v, x, z, 1))) continue; yield { kind: 'cypress', q: h(312, q), p: by(K.top, x, z), yaw: h(313, q) * 6.283, z: s * 0.8, zy: s * 1.05, hex: CYP[q % 3], mh: -1 }; }
      for (const [q, g] of V.gaps.entries()) { const [x, z] = [g.x - g.n[0] * 3, g.z - g.n[1] * 3], s = 0.8 + 0.3 * h(320, q); yield { kind: q % 3 === 2 ? 'dome' : 'cypress', q: h(321, q), p: by(g.Y, x, z), yaw: h(322, q) * 6.283, z: q % 3 === 2 ? 2 : s * 0.8, zy: q % 3 === 2 ? 2.4 : s, hex: q % 3 === 2 ? BUSH[2] : CYP[q % 3], mh: -1 }; }
      for (let q = 0; q < 110; q++) { const f = (h(330, q) - 0.5) * 3.9, d = K.R(f) + 5 + 40 * h(331, q) ** 1.1, [x, z] = K.p(f, d), Yk = K.Y(x, z), Yl = landY(K.X, x, z); if (Yl === null || Yk < Yl) continue; const v = h(332, q), kind = v < 0.36 ? 'olive' : v < 0.52 ? 'cypress' : v < 0.72 ? 'aleppo' : 'dome', s = kind === 'dome' ? 1 + 1.7 * h(333, q) : kind === 'aleppo' ? 0.6 + 0.3 * h(333, q) : 0.8 + 0.3 * h(333, q); yield { kind, q: h(334, q), p: by(Yk - 0.25, x, z), yaw: h(335, q) * 6.283, z: s, zy: kind === 'dome' ? s * 0.95 : s, hex: (kind === 'olive' ? OLIVE : kind === 'cypress' ? CYP : kind === 'aleppo' ? PINES : BUSH)[Math.floor(h(336, q) * 3)], mh: -1 }; } }
  }
  // The scrub and woods of the slopes toward the water, close set, seen from afar too: low heads of leaves, a few facets each (redcoast.js's woods are the hill's).
  function woods(i0, i1) {
    const pos = [], rgb = [], C = new THREE.Color(), N = 6;
    const head = (x, Y, z, r, H, hex, h) => { C.set(hex); const y = drop(Y, z), t = h(20) * 6.28, R = Array.from({ length: N }, (_, q) => { const a = t + (q / N) * 6.283, f = r * (0.8 + 0.36 * h(21 + q)); return [x + Math.cos(a) * f, y + H * (0.1 + 0.16 * h(30 + q)), z + Math.sin(a) * f]; }), M = R.map((v, q) => [mix(v[0], x, 0.42), y + H * (0.74 + 0.14 * h(40 + q)), mix(v[2], z, 0.42)]), top = [x + (h(50) - 0.5) * r * 0.3, y + H, z + (h(51) - 0.5) * r * 0.3];
      for (let q = 0; q < N; q++) { const g = (q + 1) % N, k = 1.14 - 0.11 * (q % 3), D = (v) => [mix(v[0], x, 0.15), y - 1.6, mix(v[2], z, 0.15)]; for (const [T3, m] of [[[R[q], M[q], R[g]], k], [[M[q], M[g], R[g]], k * 0.95], [[M[q], top, M[g]], k * 1.12], [[D(R[q]), R[q], D(R[g])], 0.6], [[R[q], R[g], D(R[g])], 0.6]]) { for (const v of T3) pos.push(v[0], v[1], v[2]); for (let e = 0; e < 3; e++) rgb.push(C.r * m, C.g * m, C.b * m); } } };
    const HUE = [0x4a5833, 0x54613a, 0x435031, 0x5d6840, 0x4e6246];
    for (let i = i0; i < i1; i += 2) { if (!own(i) || !own(i + 2) || hold(i) < 0.6) continue; const P = plan(i), F = flats(i, VAL), sq = square(i, VAL), a = Math.max(F.length ? F.at(-1).b + 3 : 6 + sq, 8), b = shoreD(P, i) - 7; let row = 0;
      for (let o = a; o < b; row++) { const h = (n) => hash(ch('perWoods'), i, row * 64 + n), r = 1.5 + 2.4 * h(0) ** 1.3 * ease(0, 25, o - a), step = 2.6 + r * 1.3; o += step; const p = at(i + 2 * h(1), VAL, Math.min(b, o)); if (!p) continue; const w = n2('perWood', p[0], p[2], 40, 40) + 0.5 * n2('perWood2', p[0], p[2], 12, 12); if (h(2) > 0.62 + 0.6 * w || !clear(P, p[0], p[2], r * 0.6)) continue; if (K0(P, p)) continue; head(p[0], real(p), p[2], r * 1.15, r * (0.62 + 0.45 * h(3)), HUE[Math.floor(h(4) * 5)], h); } }
    // (and up the hill past the last terraces, by the tunnels, where the slope is otherwise one plain face)
    for (let i = i0; i < i1; i += 2) { if (!own(i) || !own(i + 2) || hold(i) < 0.08) continue; const P = plan(i), F = flats(i, MTN); if (F.length > 1 || on(P.sqM, P.m(i)) > 0.1 || on(P.cut, P.m(i)) > 0.4) continue; let row = 0;
      for (let o = F.length ? F.at(-1).b + 2 : 6.5; o < 76; row++) { const h = (n) => hash(ch('perWoodsM'), i, row * 64 + n), r = 0.9 + 2.1 * h(0) ** 1.4 * ease(4, 22, o), p = at(i + 2 * h(1), MTN, o += 1.6 + r * 1.25); if (!p) continue; const w = n2('perWood', p[0], p[2], 40, 40) + 0.6 * n2('perWood2', p[0], p[2], 12, 12); if (h(2) > 0.5 + 0.6 * w || slopeAt(i, MTN, o) > 1.3 || !clear(P, p[0], p[2], r * 0.6)) continue; head(p[0], real(p), p[2], r * 1.1, r * (0.65 + 0.45 * h(3)), HUE[Math.floor(h(4) * 5)], h); } }
    for (const P of near(i0, i1)) { const K = things(P).knoll; if (!(K.X >= i0 && K.X < i1)) continue; for (let q = 0; q < 620; q++) { const h = (n) => hash(ch('perWoodsK'), P.st * 1024 + q, n), f = (h(0) - 0.5) * 3.9, d = K.R(f) + 5.5 + 41 * h(1) ** 0.8, [x, z] = K.p(f, d), Yk = K.Y(x, z), Yl = landY(K.X, x, z); if (Yl === null || Yk < Yl) continue; const w = n2('perWood2', x, z, 12, 12), r = 1.3 + 2.1 * h(2); if (h(3) > 0.8 + 0.5 * w) continue; head(x, Yk, z, r * 1.15, r * (0.62 + 0.45 * h(4)), HUE[Math.floor(h(5) * 5)], h); } }
    return pos.length ? { pos, rgb } : null;
  }
  // Is this point of the land inside the village's rock?
  const K0 = (P, p) => { const K = things(P).knoll; return K.Y(p[0], p[2]) > real(p) + 0.3; };
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, h = (n) => hash(ch('perDress'), i, n), sq = on(P.sqV, P.m(i)) + on(P.sqM, P.m(i));
      for (let k = 0; k < 6; k++) { const side = k & 1 ? VAL : MTN; if (sq > 0.5) continue; const o = 2.4 + 9 * h(k) ** 1.5, p = at(i + h(k + 6), side, o); if (!p || slopeAt(i, side, o) > 0.6 || !clear(P, p[0], p[2], 0.4)) continue; if (h(k + 12) < 0.72) kit.bents(T, p, 0.24 + 0.3 * h(k + 18), kit.tint([0xc4b56a, 0xb3a65c, 0xa3a35a], id + k, 5, 0.1), id + k, false); else if (h(k + 12) > 0.9) { const l = 0.2 + 0.4 * h(k + 24) ** 2; kit.block(T, p, l, l * 0.8, l * 0.6, h(k + 30) * 6.28, kit.tint(RUBBLE, id + k, 7, 0.1), id + k, { sides: 5, sink: 0.25 }); } }
      for (let k = 0; k < 2; k++) if (h(k + 40) < 0.5) { const D = shoreD(P, i), p = at(i + h(k + 42), VAL, D - 3.5 * h(k + 44)), l = 0.7 + 1.9 * h(k + 46) ** 3; if (p) kit.block(T, p, l * 1.2, l, l * 0.7, h(k + 48) * 6.28, kit.tint(real(p) < 1 ? WET : LIME, id + k + 8, 7, 0.1), id + k + 8, { sides: 5, sink: 0.4 }); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), houses: things(P).houses.length, farms: things(P).farms.map((f) => Math.round(f.X * DS)) }));
  const rockAt = (X) => { const P = planAt(X); return P ? { w: on(P.cut, P.m(X)) * hold(X), H: 7.6 * (1 + 0.3 * n1('perTall', X, 11)) } : null; }, ROWS = [O0, 1.6, 2.1, 2.7, 3.3, 4, 4.8, 5.7, 6.7, 8, 9.5, 11.5, 14, 17, 20.5, 24.5, 29, 35, 42, 50, 60, 72, 86, 102, 120];
  const square = (i, side) => { const P = own(i) ? plan(i) : null; return P ? on(side === VAL ? P.sqV : P.sqM, P.m(i)) : 0; };
  // (what redworks.js asks of a coast: its rock beside the road, its parapet)
  return { footAt: standFoot, own, ground, edge, top, back, at, plan, near, hold, build, trees, woods, dress, jade, verge, paint, things, flats, clear, marks, real, roadY, drop, landY, stone, rockAt, square, levelY: yOf, wallAt: (i) => { const P = planAt(i); return P ? (roadY(i) - (levels(P, i, VAL)[0] ? yOf(levels(P, i, VAL)[0][0]) : roadY(i) - 1)) * 0.6 : 0; }, sandAt: () => 0, bare: (i) => square(i, VAL) > 0.8, tan: RUBBLE, cope: 0xe6dcc7, row: (i, q, side = MTN) => [ROWS[q], at(i, side, ROWS[q])] };
}
