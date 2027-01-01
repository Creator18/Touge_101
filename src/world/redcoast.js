import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// The Riviera's red-rock corniche (design/zones/red-corniche.md). The road keeps to a coast of red porphyry, out round every headland and
// back into every inlet: a tight bend high over the sea, a wall across an inlet's head, a cutting, down to a beach with an arched rail
// viaduct behind it, up again and round one more inlet.
//
//   const red = createRedcoast({ …, coves: path.coves });
//   red.own(i), ground(i, side, o), edge(i), top(i), at(X, side, o)   as lake.js; the land here begins 1.15 m from the road's edge
//   red.back(i, d)      what the hill behind rises by on top of that, d m in (moor.js draws it)
//   red.plan(i)         one visit: { a, b, st, m(X), X(m), at(leg, 0 … 1) }
//   red.things(P)       what stands on it: { rail, villas, crags, stacks }
//   yield* red.build(i0, i1, T), red.trees(i0, i1), red.dress(i0, i1, T, kit), red.jade(i0, i1, out), red.marks(i0, i1)
//
// m: metres along the road going out, whichever way round it lies. Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15, NV = 27;
export const RED_END = 37;
export const ROCK = [0xd9774f, 0xcf6845, 0xe08c5e, 0xc25f42, 0xd6804f], CLEFT = [0x8f4535, 0x9c4d39]; export const WET = [0x6e3b36, 0x7a433b, 0x63352f], PALE = [0xe7a878, 0xdf9a6a];
export const MAQUIS = [0x5f6a37, 0x6c753d, 0x525d31, 0x788044]; const BUSH = [0x44774f, 0x558a58, 0x3a6a48, 0x64965c], /* (the ground's: olive, so that no season turns it) */ DRY = [0xb0a458, 0xa49a51, 0xbbad60], GRAVEL = [0xc99f78, 0xbf9470, 0xd3ac84], SAND = [0xd9b184, 0xcfa678, 0xe2bd90], WETSAND = [0xa97e5e, 0x9e7557];

// The road, laid out in one go: [what, m long or [degrees (to the water: +), radius], the road's height at its end]
export function redLegs(flip, r) {
  const s = (m) => m * (0.96 + 0.08 * r());
  return layLegs([['mouth', 70, 37], ['cape', [34, 90], 41], ['reach', s(40), 43], ['round0', [-76, 42], 45], ['drop0', s(50), 44], ['cal1', [88, 30], 40.5], ['lift', s(60), 42.5], ['round1', [-92, 36], 46], ['cut', s(60), 46], ['round1b', [46, 80], 42],
    ['down', s(150), 28], ['down2', [-14, 90], 26], ['fall', s(150), 12], ['strand', 34, 9.4], ['beach', 170, 7.4], ['beach2', [36, 90], 8.6], ['climb', s(120), 18.5], ['round2', [-66, 34], 22], ['ebb', s(50), 25.5], ['cal2', [86, 28], 28.5], ['rise', s(70), 34], ['round3', [-64, 60], 38.5], ['last', [22, 90], 39], ['out', 70, 37]], flip, RED_END);
}
// How far out from the road's edge the water is.
const SHORE = [['mouth', 0, 60], ['mouth', 1, 52], ['cape', 0.5, 44], ['reach', 0.5, 41], ['round0', 0.5, 37], ['drop0', 0.4, 36], ['cal1', 0.5, 23], ['lift', 0.5, 33], ['round1', 0.5, 39], ['cut', 0.5, 45], ['round1b', 0.5, 48], ['down', 0.4, 45], ['down2', 0.5, 39], ['fall', 0.6, 34], ['strand', 0.5, 33], ['beach', 0.12, 36], ['beach', 0.9, 38], ['beach2', 0.6, 33], ['climb', 0.5, 34], ['round2', 0.5, 33], ['ebb', 0.5, 31], ['cal2', 0.5, 21], ['rise', 0.5, 31], ['round3', 0.5, 37], ['last', 1, 47], ['out', 1, 58]];
// What the hill is beside the road: [leg, along it, a cutting, a bank, a valley's floor, the spur a railway runs into]
const KEYS = [['mouth', 0, 0, 1, 0, 0], ['cape', 0.3, 0.2, 0.8, 0, 0], ['reach', 0.5, 1, 0, 0, 0], ['round0', 0.9, 1, 0, 0, 0], ['drop0', 0.8, 0.2, 0.8, 0, 0], ['cal1', 0.5, 0, 1, 0, 0], ['lift', 0.4, 0.6, 0.4, 0, 0], ['round1', 0.3, 1, 0, 0, 0], ['cut', 1, 1, 0, 0, 0], ['round1b', 0.9, 0.5, 0.5, 0, 0], ['down', 0.3, 0.15, 0.85, 0, 0], ['down', 0.75, 0.9, 0.1, 0, 0], ['fall', 0.3, 0.3, 0.7, 0, 0], ['fall', 0.8, 0.7, 0.3, 0, 0],
  ['strand', 0.2, 0, 0, 0, 1], ['beach', 0.1, 0, 0, 0, 1], ['beach', 0.2, 0, 0, 1, 0], ['beach', 0.8, 0, 0, 1, 0], ['beach', 0.9, 0, 0, 0, 1], ['beach2', 0.4, 0, 0, 0, 1], ['climb', 0.2, 0.7, 0.3, 0, 0], ['climb', 0.6, 0.1, 0.9, 0, 0], ['round2', 0.2, 1, 0, 0, 0], ['ebb', 0.3, 0.8, 0.2, 0, 0], ['cal2', 0.5, 0, 1, 0, 0], ['rise', 0.6, 0.4, 0.6, 0, 0], ['round3', 0.4, 1, 0, 0, 0], ['last', 0.4, 0.2, 0.8, 0, 0], ['out', 1, 0, 1, 0, 0]];
const OM = [O0, 1.6, 2.1, 2.7, 3.3, 4, 4.8, 5.7, 6.7, 8, 9.5, 11.5, 14, 17, 20.5, 24.5, 29, 35, 42, 50, 60, 72, 86, 102, 120, 140, 160], NM = OM.length;
const HILLS = [
  [[O0, 0], [1.6, 0.1], [2.1, 0.7], [2.7, 3.1], [3.3, 5.1], [4, 6.6], [4.8, 7.6], [6.7, 8.6], [9.5, 10.6], [14, 14], [24.5, 21], [42, 32], [72, 50], [120, 74]],
  [[O0, 0], [1.6, 0.12], [2.7, 0.7], [4, 1.7], [6.7, 3.4], [9.5, 5.2], [14, 8.4], [24.5, 15.5], [42, 28], [72, 47], [120, 73]],
  [[O0, 0], [2.7, 0.05], [9.5, 0.15], [28, 0.5], [44, 2.4], [60, 8], [86, 24], [120, 47]],
  [[O0, 0], [1.6, 0.15], [2.1, 1], [2.7, 4], [3.3, 7], [4.8, 10.5], [6.7, 14.5], [9.5, 20], [11.5, 24.5], [14, 28.5], [17, 32.5], [20.5, 36], [29, 41], [50, 50], [86, 62], [120, 73]]];
const RAIL = 19.5; // m from the road's edge to the viaduct's middle

export function createRedcoast({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, azur, liftY, elevation, hash, ch, moor, coves, other }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'corniche') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    P.shore = SHORE.map(([k, t, d]) => [P.at(k, t), d]); P.keys = [0, 1, 2, 3].map((n) => KEYS.map((q) => [P.at(q[0], q[1]), q[2 + n]])); const T = (L) => L.map(([k, t, v]) => [P.at(k, t), v]);
    P.sand = T([['strand', 0.3, 0], ['beach', 0.02, 1], ['beach', 1, 1], ['beach2', 0.5, 0]]); // (a beach, not rocks)
    P.wall = T([['round0', 0, 0.3], ['round0', 0.5, 1.8], ['drop0', 0.5, 2.4], ['cal1', 0.2, 6.5], ['cal1', 0.8, 6.5], ['lift', 0.5, 1.2], ['round1', 0.5, 1.6], ['round1b', 0, 0.3], ['fall', 0.7, 0.4], ['strand', 0.6, 2.6], ['beach2', 0.3, 2.6], ['climb', 0.2, 0.5], ['ebb', 0.5, 1.8], ['cal2', 0.2, 5.6], ['cal2', 0.8, 5.6], ['rise', 0.4, 0.8], ['last', 0, 0.3]]); // (how high a wall holds the road up)
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const top = (i) => { const P = own(i) ? plan(i) : null; return Math.max(30, 112 + 14 * n1('redTop', i, 110) - (P ? 30 * ease(P.at('strand', 0), P.at('beach', 0.3), P.m(i)) * (1 - ease(P.at('beach', 0.7), P.at('beach2', 1), P.m(i))) : 0) - roadY(i)); };
  const back = (i, d) => (78 * ease(120, 430, d) + 62 * ease(420, 860, d)) * (1 + 0.35 * n1('redBack', i, 210));
  const shoreD = (P, i) => { const D = on(P.shore, P.m(i)), s = on(P.sand, P.m(i)); return D + (1 - s) * (4.2 * n1('redShore', i, 9) + 2.2 * n1('redShore2', i, 3.4)) + 1.2 * s * n1('redSand', i, 14); };
  // Where the rock is split: 1 in the middle of a cleft … 0. It leans a little as it goes up (v: m).
  const cleft = (name, i, v = 0) => { const n = n1(name, i + 0.05 * v, 4.6); return clamp(1 - Math.abs(n) / 0.24); };

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; if (side === MTN) return [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])]; return SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  function col0(i, side) {
    const rows = side === VAL ? NV : NM, h = hold(i), Q = h < 1 ? plain(i * 2 + (side > 0 ? 1 : 0)).slice() : null; if (Q) { while (Q.length < rows) Q.push(Q.at(-1)); if (Q.length > rows) { const e = Q.at(-1); Q.length = rows; Q[rows - 1] = e; } } if (h <= 0) return Q;
    const P = planAt(i), g = roadY(i), m = P.m(i), C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (side === VAL) {
      const s = on(P.sand, m), D = shoreD(P, i), w = Math.max(0.3, on(P.wall, m)), y0 = g - w, shelf = mix(5.5 + 2.5 * n1('redShelf', i, 7), 2, s), o0 = 2.1 + 0.05 * w, o1 = Math.max(o0 + 4, D - shelf), brow = clamp(0.4 + 0.2 * n1('redBrow', i, 13), 0.2, 0.62), yS = 1.7 + 0.7 * n1('redShelfY', i, 3.1), c = cleft('redCleft', i), N = 13;
      put(1.6, g + 0.02); put(1.95, g - 0.04); put(o0, y0);
      for (let q = 1; q <= N; q++) { const t = q / N, face = clamp((t - brow) / (1 - brow)), deep = Math.min(1, (y0 - yS) / 12); // a bank of bushes, then the rock
        const y = t < brow ? mix(y0, mix(y0, yS, 0.3), (t / brow) ** 1.15) : mix(mix(y0, yS, 0.3), yS, 0.55 * face + 0.45 * ease(0.1, 0.9, face)), bulge = Math.sin(Math.PI * face) * (2.3 * n2('redBulge', i, q, 5.5, 3.2) - 3 * cleft('redCleft', i, y)) * deep, rough = face > 0 ? 0.9 * n2('redRough', i, q, 1.4, 1.1) * deep : 0.35 * n2('redLump', i * DS, t * 30, 9, 7);
        const beach = mix(y0, 1.5, ease(0, 1, t)); put(mix(o0, o1, t) + (bulge + (face > 0 ? rough * 0.6 : 0)) * (1 - s), mix(Math.max(yS - 0.2, y + rough), beach, s)); }
      const f = (q) => (1 - s) * (0.85 * n2('redKnob', i, q, 1.6, 0.8) - 1.1 * c); put(o1 + (D - o1) * 0.35, mix(yS + f(1), 1.2, s)); put(o1 + (D - o1) * 0.7, mix(Math.max(0.5, yS * 0.8 + f(2)), 0.85, s)); put(D, mix(0.55, 0.3, s)); put(D + mix(0.9, 3.5, s), mix(-0.5, -0.25, s));
      const n = NV - C.length; for (let q = 1; q <= n; q++) put(D + 2 + 86 * (q / n) ** 1.8, mix(-1.4, -0.7, s) - 5 * (q / n));
    } else {
      const W = P.keys.map((K) => ease(0, 1, on(K, m))), sum = W.reduce((a, b) => a + b, 0) || 1, rock = Math.min(1, (W[0] + W[3]) / sum), floor = W[2] / sum, tall = 1 + 0.3 * n1('redTall', i, 11), w = cleft('redCleftM', i);
      for (let q = 1; q < NM - 2; q++) { const o = OM[q]; let y = 0; W.forEach((v, n) => { y += (v / sum) * on(HILLS[n], o) * (n === 0 && o < 10 ? tall : n === 0 ? mix(tall, 1, ease(10, 30, o)) : 1); });
        const near = ease(1.7, 3, o) * (1 - ease(10, 26, o)), r = rock * near; put(o + r * (1.5 * n2('redJut', i, q + i * 0.12, 3.4, 1.6) + 2.1 * w + 0.5) * clamp((o - 1.9) * 0.8, 0, 1), g + y * (1 - 0.2 * r * w) + (r * 0.85 * n2('redJag', i, q, 1.5, 1.2)) + (1 - 0.85 * floor * (1 - ease(50, 90, o))) * ease(3, 16, o) * (0.4 + 0.02 * o) * n2('redHill', i * DS, o, 13, 9)); }
      const e = moor.at(i, 140), Y = real(e), Y0 = real(C.at(-1)[1]), o1 = C.at(-1)[0]; put(mix(o1, 160, 0.5), mix(Y0, Y, 0.5) + 1.4 * n1('redJoin', i, 13)); C.push([160, e]);
    }
    if (C.length !== rows) throw new Error(`red rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map((p, q) => [mix(Q[q][0], p[0], h), p[1].map((v, n) => mix(Q[q][1][n], v, h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (c) => { const C = col(c, side); if (o < C[0][0] || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const hill = (X, o) => (o <= 160 ? at(X, MTN, o) : moor.at(X, o - 20));
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = 4; k < C.length; k++) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; };
  // The ground at a point of the plan on the hill side, near sample X.
  function landY(X, x, z) { let best = 1e9, y = 0; for (let q = -14; q <= 14; q++) { const i = Math.round(X) + q; if (!own(i)) continue; for (let o = 2; o <= 158; o += 2) { const v = at(i, MTN, o), d = (v[0] - x) ** 2 + (v[2] - z) ** 2; if (d < best) { best = d; y = real(v); } } } return y; }

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('redHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('redTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  // Rock: broad patches of one tone, slanting layers in the cuttings, dark where it is split.
  const stone = (x, Y, z, id, c = 0) => { const bed = Math.floor((Y * 0.8 + z * 0.45 + 1.8 * n2('redBed', z, Y, 11, 7)) / 2.6), b = hash(ch('redBeds'), bed), k = b < 0.16 ? tint(PALE, bed, 3) : field(ROCK, 'redRock', z + x * 0.7, Y * 1.6, 9, id); return c > 0.45 ? k.lerp(tint(CLEFT, id, 4), 0.8) : k.multiplyScalar(0.96 + 0.08 * hash(ch('redTone'), id, 7)); };
  // What grows: maquis in drifts, dry grass between, lit gravel where it is thin.
  const green = (x, z, id, bare = 0, big = 1) => { const v = n2('redScrub', x, z, 13 * big, 13 * big) + (big > 1 ? 0.12 : 0.45) * n2('redScrub2', x, z, 5, 5) - bare; return v > -0.46 ? field(MAQUIS, 'redGreen', x, z, 10 * big, id) : v > -0.8 ? straw(field(DRY, 'redDry', x, z, 8, id)) : field(GRAVEL, 'redGrit', x, z, 8, id); };
  function hue(P, i, side, r, o, p, fl, id) {
    const Y = real(p), m = P.m(i), q = id % 5e5;
    if (side === VAL) {
      const s = on(P.sand, m), D = shoreD(P, i); if (r < 2) return field(GRAVEL, 'redGrit', p[0], p[2], 6, q); if (r === 2) return on(P.wall, m) > 1.1 ? tint([0xdcc096, 0xd3b58a], q, 2) : field(GRAVEL, 'redGrit', p[0], p[2], 6, q);
      if (s > 0.5 && o > 3) return Y < 0.75 + 0.3 * n1('redTide', i, 6) ? tint(WETSAND, q, 5, 0.04) : field(SAND, 'redSandy', p[0], p[2], 12, q); const c = cleft('redCleft', i + 0.5, Y);
      if (Y < 1.05 + 0.5 * n1('redTide', i, 4)) return tint(WET, id, 6, 0.1); if (o > D - 9 || (fl < 0.7 && Y < g0(i) - 2.5)) return fl > 0.86 && Y > 7 ? green(p[0], p[2], id) : stone(p[0], Y, p[2], id, c); return fl < 0.6 ? stone(p[0], Y, p[2], id, c) : green(p[0], p[2], id, 0.1);
    }
    if (o < 1.9) return field(GRAVEL, 'redGrit', p[0], p[2], 6, q); const steep = o < 26 ? mix(0.69, 0.86, clamp((rockAt(i)?.w ?? 0) * 1.4 - 0.4)) : 0.56 + 0.14 * n2('redBare', p[0], p[2], 24, 24);
    if (fl < steep) return stone(p[0], Y, p[2], id, o < 24 ? cleft('redCleftM', i + 0.5) : 0); return green(p[0], p[2], id, on(P.keys[2], m) * (1 - ease(40, 80, o)) * 0.3);
  }
  // The hill behind, all over the Riviera (moor.js's net).
  const paint = (p, fl, id) => (fl < 0.6 + 0.13 * n2('redBare', p[0], p[2], 40, 40) ? stone(p[0], real(p), p[2], id) : green(p[0], p[2], id, -0.1, 2.6));
  const g0 = (i) => roadY(i);
  const verge = (i, side, k, c) => { if (!own(i)) return c; const v = hash(ch('redVerge'), i >> 1, k + side * 8); return v < 0.72 ? tint(GRAVEL, i >> 1, k + 20 + side, 0.06) : straw(tint(DRY, i >> 1, k + 40 + side, 0.06)); };

  // ---- the rock that stands on the hill and in the sea ----
  // One mass: buttresses side by side with clefts between, each to a height of its own, rounded over at the top. (x, z), its foot's
  // height Y, radius R, height H; sink: how far it goes down into the ground.
  function mass(T, x, z, Y, R, H, key, { sink = R * 0.9 + 1, sea = false, rock = stone, scrub = green } = {}) {
    const h = (n, k = 0) => hash(ch('redMass'), key, n * 64 + k), N = R > 13 ? 21 : R > 5 ? 15 : 9, L = H > 24 ? 8 : H > 8 ? 6 : 4, turn = h(1) * 6.28, sq = 0.62 + 0.3 * h(2), lx = (h(3) - 0.5) * 0.24, lz = (h(4) - 0.5) * 0.24, cs = Math.cos(turn), sn = Math.sin(turn);
    const but = Array.from({ length: N }, (_, k) => { const c = k % 3 === 2 || (R > 13 && h(5, k) < 0.14); return { c, r: c ? 0.66 + 0.12 * h(6, k) : 0.93 + 0.22 * h(6, k), t: (0.58 + 0.5 * h(7, Math.floor(k / 3))) * (c ? 0.84 : 1) }; });
    const pt = (l, k) => { const b = but[k % N], t = l / L, a = ((k + 0.35 * (h(8, k % N) - 0.5)) / N) * 6.2832, step = 1 + 0.2 * (h(9 + l, k % N) - 0.5), R1 = R * b.r * step * (1 - 0.34 * t - 0.34 * Math.max(0, (t - 0.5) / 0.5) ** 2 + (sea ? 0 : 0.34 * (1 - t) ** 4)), y = l === 0 ? -sink : H * b.t * (t ** 0.92) * (1 + 0.05 * (h(20 + l, k % N) - 0.5)), u = Math.cos(a) * R1, v = Math.sin(a) * R1 * sq, X = x + u * cs - v * sn + lx * Math.max(0, y), Z = z + u * sn + v * cs + lz * Math.max(0, y); return [X, drop(Y + y, Z), Z]; };
    const G = Array.from({ length: L + 1 }, (_, l) => Array.from({ length: N }, (_, k) => pt(l, k))), mid = [x + lx * H * 0.5, drop(Y + H * 0.35, z), z + lz * H * 0.5], hi = [0, 1, 2].map((n) => G[L].reduce((s, p) => s + p[n], 0) / N); hi[1] = drop(Y + H * (0.86 + 0.14 * h(40)), hi[2]);
    const col1 = (a, b, c, k, l) => { const id = key * 512 + l * 32 + k, w = [0, 1, 2].map((n) => (a[n] + b[n] + c[n]) / 3), yy = real(w), split = but[k % N].c || but[(k + 1) % N].c; if (sea && yy < 1.1) return tint(WET, id, 2, 0.08); if (!sea && flatOf(a, b, c) > 0.8 && h(41, k + l) < 0.45) return scrub(w[0], w[2], id, -0.3); return rock(w[0], yy, w[2], id, split && l < L - 1 ? 0.6 * (h(42, k) < 0.75 ? 1 : 0) : 0).multiplyScalar(l < 1 ? 0.92 : 1); };
    for (let l = 0; l < L; l++) for (let k = 0; k < N; k++) { const g = (k + 1) % N, a = G[l][k], b = G[l][g], c = G[l + 1][g], d = G[l + 1][k]; if (h(43, l * 20 + k) < 0.5) { T.tri(a, b, c, col1(a, b, c, k, l), mid, -1); T.tri(a, c, d, col1(a, c, d, k, l), mid, -1); } else { T.tri(a, b, d, col1(a, b, d, k, l), mid, -1); T.tri(b, c, d, col1(b, c, d, k, l), mid, -1); } }
    for (let k = 0; k < N; k++) T.tri(G[L][k], G[L][(k + 1) % N], hi, col1(G[L][k], G[L][(k + 1) % N], hi, k, L), mid, -1);
  }
  // A crag: one great mass, smaller ones against it, all on the land there.
  const CRAGS = [['cape', 0.6, 74, 25, 36], ['round0', 0.35, 47, 17, 27], ['drop0', 0.6, 104, 34, 58], ['cal1', 0.5, 66, 25, 44], ['cal1', 0.9, 150, 44, 74], ['round1', 0.45, 46, 17, 25], ['round1b', 0.3, 78, 26, 42], ['down', 0.45, 112, 40, 72], ['down', 0.95, 60, 20, 30], ['fall', 0.55, 96, 30, 50], ['strand', 0.5, 62, 17, 24], ['beach', 0.35, 262, 62, 92], ['beach', 0.8, 214, 40, 60], ['beach2', 0.9, 70, 20, 30], ['climb', 0.6, 100, 34, 58], ['round2', 0.5, 46, 16, 24], ['cal2', 0.5, 66, 24, 40], ['cal2', 0.95, 146, 42, 70], ['round3', 0.4, 58, 20, 32], ['last', 0.6, 104, 30, 48]];
  function things(P) {
    if (P.T) return P.T; const h = (n, k = 0) => hash(ch('redThing'), P.st * 64 + n, k), near = (X) => clamp(X, P.a + 2, P.b - 3);
    // the railway: a straight line beside the beach, level, on nine arches
    const X = P.X(P.at('beach', 0.5)), k = Math.round(X), s = S(k), t = [Math.sin(s.h), Math.cos(s.h)], n = [Math.cos(s.h) * VAL, -Math.sin(s.h) * VAL], c = [s.x - n[0] * (HALF + RAIL), s.z - n[1] * (HALF + RAIL)], foot = (u) => { const x = c[0] + t[0] * u, z = c[1] + t[1] * u; return landY(X + u / DS, x, z); };
    const rail = { X, x: c[0], z: c[1], t, n, Y: roadY(k) + 0.5 + 24.5, L: 123, foot: memo(400, (q) => foot(q)) }, crags = [], stacks = [], villas = [];
    for (const [q, [leg, f, o, R, H]] of CRAGS.entries()) { const X1 = near(P.X(P.at(leg, clamp(f + 0.16 * (h(1, q) - 0.5))))), z = 0.88 + 0.26 * h(2, q), n0 = R > 30 ? 9 : 6, L = [];
      for (let e = 0; e < n0; e++) { const a = e * 2.4 + 1.2 * h(3, q * 16 + e), d = e ? R * z * (0.72 + 0.62 * h(4, q * 16 + e)) : 0, X2 = near(X1 + (Math.cos(a) * d) / DS), o2 = Math.max(o - R * 0.55, o + Math.sin(a) * d * 0.7), R2 = R * z * (e ? 0.3 + 0.32 * h(5, q * 16 + e) : 0.74), o3 = Math.max(o2, R2 + 15), p = hill(X2, o3), lo = p ? Math.min(...[-1.35, -0.9, 0].flatMap((v) => [-1, 0, 1].map((u) => hill(near(X2 + (u * R2) / DS), Math.max(8, o3 + v * R2)))).map((v) => (v ? real(v) : 1e9))) : 0; if (!p) continue; L.push({ x: p[0], z: p[2], Y: real(p), R: R2, H: H * z * (e ? 0.26 + 0.46 * h(6, q * 16 + e) : 0.86), sink: Math.max(R2 * 0.9 + 1, real(p) - lo + 5), key: P.st * 4096 + q * 16 + e }); }
      // broken rock lying at its foot, on the road's side
      for (let e = 0; e < (R > 30 ? 9 : 6); e++) { const r = (n) => h(30 + n, q * 16 + e), a = -Math.PI * (0.08 + 0.84 * r(0)), d = R * z * (0.85 + 0.5 * r(1)), R2 = 1.6 + R * 0.13 * r(2) ** 1.5, X2 = near(X1 + (Math.cos(a) * d) / DS), p = hill(X2, Math.max(o + Math.sin(a) * d, R2 + 17)); if (p) L.push({ x: p[0], z: p[2], Y: real(p), R: R2, H: R2 * (0.7 + 0.7 * r(3)), key: P.st * 4096 + 3072 + q * 16 + e }); }
      crags.push({ X: X1, L }); }
    for (const [q, [leg, f, many]] of [['cape', 0.7, 3], ['round0', 0.5, 5], ['drop0', 0.9, 2], ['round1', 0.5, 6], ['round1b', 0.5, 3], ['down', 0.6, 3], ['fall', 0.5, 2], ['beach2', 0.9, 3], ['round2', 0.5, 5], ['ebb', 0.9, 2], ['round3', 0.5, 4], ['last', 0.8, 2]].entries()) for (let e = 0; e < many; e++) {
      const r = (n) => h(8 + n, q * 8 + e), X1 = near(P.X(P.at(leg, f)) + 26 * (r(0) - 0.5)), i = Math.round(X1), big = e === 0 && many > 4, D = edge(i); if (D === null) continue; const R = big ? 5 + 2 * r(1) : 1.4 + 3.2 * r(1) ** 2, p = landPt(i, VAL, D + R * 1.2 + (big ? 7 : 2) + 24 * r(2) ** 1.5, 0), H = big ? 13 + 6 * r(3) : 0.9 + 3.4 * r(3) ** 1.6; if (stacks.some((b) => Math.hypot(b.x - p[0], b.z - p[2]) < b.R + R + 1)) continue; stacks.push({ X: X1, x: p[0], z: p[2], R, H, key: P.st * 4096 + 2048 + q * 8 + e }); }
    // villas in the valley, each facing the sea on a terrace of its own
    for (let q = 0; q < 26 && villas.length < 6; q++) { const u = (h(20, q) - 0.5) * 118, w = 36 + 40 * h(21, q), W = 10 + 4 * h(22, q), D = 8 + 1.6 * h(23, q), yaw = 0.5 * (h(24, q) - 0.5), x = c[0] + t[0] * u - n[0] * (w - RAIL), z = c[1] + t[1] * u - n[1] * (w - RAIL), nn = [n[0] * Math.cos(yaw) + t[0] * Math.sin(yaw), n[1] * Math.cos(yaw) + t[1] * Math.sin(yaw)], tt = [nn[1], -nn[0]]; if (villas.some((v) => Math.hypot(v.x - x, v.z - z) < (v.W + W) * 0.6 + 6)) continue;
      const Y = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => landY(X + u / DS, x + (tt[0] * a * W) / 2 + (nn[0] * b * D) / 2, z + (tt[1] * a * W) / 2 + (nn[1] * b * D) / 2)), lo = Math.min(...Y), hi = Math.max(...Y); if (hi - lo > 4.2) continue; villas.push({ X: X + u / DS, x, z, Y: Math.max(lo + 0.3, hi - 1.6), lo, n: nn, t: tt, W, D, k: q }); }
    return (P.T = { rail, crags, stacks, villas });
  }
  // Is there room for something r m across at a point?
  function clear(P, x, z, r) { const T = things(P), R = T.rail, dx = x - R.x, dz = z - R.z; if (Math.abs(dx * R.t[0] + dz * R.t[1]) < 74 && Math.abs(dx * R.n[0] + dz * R.n[1]) < 5.4 + r) return false; if (T.villas.some((s) => Math.abs((x - s.x) * s.t[0] + (z - s.z) * s.t[1]) < s.W / 2 + 1 + r && Math.abs((x - s.x) * s.n[0] + (z - s.z) * s.n[1]) < s.D / 2 + 3 + r)) return false; return !T.crags.some((g) => g.L.some((b) => Math.hypot(b.x - x, b.z - z) < b.R * 0.92 + r * 0.5)); }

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
    for (const P of near(i0, i1)) { const V = things(P); yield; for (const g of V.crags) if (g.X >= i0 && g.X < i1) { for (const b of g.L) mass(T, b.x, b.z, b.Y, b.R, b.H, b.key, { sink: b.sink }); yield; } for (const b of V.stacks) if (b.X >= i0 && b.X < i1) mass(T, b.x, b.z, 0, b.R, b.H, b.key, { sink: 0.12, sea: true }); }
  }
  // The inlets' turquoise water, and foam round the rocks that stand in it (surf.js, the sheet's sixth and third kinds).
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null || hold(i) < 0.3) return null; const P = planAt(i), m = P.m(i), W = 26 + 40 * Math.max(on(P.sand, m), ease(60, 0, Math.abs(m - P.at('cal1', 0.5))), ease(56, 0, Math.abs(m - P.at('cal2', 0.5)))) + 8 * n1('redJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
    for (const P of near(i0, i1)) for (const b of things(P).stacks) if (b.X >= i0 && b.X < i1) { const N = 14, ring = (f, k) => { const a = (k / N) * 6.2832; return [b.x + Math.cos(a) * (b.R * 0.62 + f), SEA + 0.13, b.z + Math.sin(a) * (b.R * 0.62 + f)]; }; for (let k = 0; k < N; k++) for (const [f0, f1, d0, d1] of [[0, b.R * 0.42, 0, 0.15], [b.R * 0.42, b.R * 0.42 + 1.7, 0.15, 1.7]]) for (const [f, q, d] of [[f0, k, d0], [f0, k + 1, d0], [f1, k + 1, d1], [f0, k, d0], [f1, k + 1, d1], [f1, k, d1]]) { out.p.push(...ring(f, q)); out.k.push(3, d, 0, (q % N) * 1.7 + b.key % 97); out.g.push(1, 0, 1); } }
  }

  // ---- what grows ----
  const PINES = [0x41775a, 0x4c8260, 0x3a6b52], WOOD = [0x34624c, 0x3e6f54, 0x2f5a47];
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 1)), b = at(X, side, o + 1); return a && b ? Math.abs(real(b) - real(a)) / 2 : 9; };
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.4) continue; const P = plan(i), m = P.m(i), sand = on(P.sand, m), flr = on(P.keys[2], m), h = (n) => hash(ch('redTree'), i, n);
      // umbrella pines by the road, in twos and threes
      if (i % 4 === 1) for (const side of [MTN, VAL]) { const g = side > 0 ? 40 : 0, want = ease(0.05, 0.5, n1(side > 0 ? 'redPineV' : 'redPineM', i, 23)) * (side > 0 ? 1 - sand : 1), o = (side > 0 ? 3.9 : 6.2) + (side > 0 ? 10 : 7) * h(g + 1); if (h(g) > want * 0.8) continue; const p = at(i + 3 * h(g + 2), side, o); if (!p || slopeAt(i, side, o) > 0.85 || !clear(P, p[0], p[2], 3)) continue; const z = 0.78 + 0.34 * h(g + 3); if (side > 0 && o < 5.7 * z + 0.6) continue; /* (its crown would hang in the road) */ yield { kind: 'umbrella', q: h(g + 4), p, yaw: h(g + 5) * 6.283, z, zy: z * (0.92 + 0.2 * h(g + 6)), hex: PINES[Math.floor(h(g + 7) * 3)], mh: -1 }; }
      // pine woods up the slopes
      if (i % 2 === 0) for (const [b, [o0, o1]] of [[15, 27], [29, 46], [50, 74], [80, 108], [114, 150]].entries()) { const e = 80 + b * 10, o = mix(o0, o1, h(e)), p = at(i + 2 * h(e + 1), MTN, o); if (!p) continue; const w = n2('redWood', p[0], p[2], 46, 46) + 0.35 * n2('redWood2', p[0], p[2], 14, 14) + 0.12 - flr * 0.3; if (h(e + 2) > ease(-0.25, 0.4, w) * 0.72 || slopeAt(i, MTN, o) > 1 || !clear(P, p[0], p[2], 2.2)) continue; const z = 0.7 + 0.42 * h(e + 3); yield { kind: h(e + 4) < 0.16 ? 'umbrella' : 'aleppo', q: h(e + 5), p, yaw: h(e + 6) * 6.283, z, zy: z, hex: WOOD[Math.floor(h(e + 7) * 3)], mh: -1 }; }
      // maquis
      for (const side of [MTN, VAL]) for (let q = 0; q < (side > 0 ? 5 : 6); q++) { const e = 160 + q * 8 + (side > 0 ? 60 : 0), o = side > 0 ? 2.9 + 24 * h(e) ** 1.4 : 2.6 + 44 * h(e) ** 1.7; if (side > 0 && sand > 0.3) continue; if (flr > 0.5 && side === MTN && h(e + 6) < 0.7) continue; const p = at(i + h(e + 1), side, o); if (!p) continue; const s = slopeAt(i, side, o), z = 0.7 + 1.5 * h(e + 2) ** 1.5; if (s > 0.8 || real(p) < 3.5 || h(e + 3) > 0.62 + 0.4 * n2('redScrub', p[0], p[2], 13, 13) || (side === MTN && o < 3 + z * 0.8 && s > 0.6) || o < 2 + z * (side > 0 ? 1.3 : 0.8) || !clear(P, p[0], p[2], z)) continue; yield { kind: 'dome', q: h(e + 4), p, yaw: h(e + 5) * 6.283, z: z * 1.05, zy: z * (1.15 + 0.4 * h(e + 8) - 0.4), hex: BUSH[Math.floor(h(e + 7) * 4)], mh: -1 }; }
    }
    // by the villas: cypresses, a palm, a pine
    for (const P of near(i0, i1)) for (const v of things(P).villas) if (v.X >= i0 && v.X < i1) for (let q = 0; q < 6; q++) { const h = (n) => hash(ch('redGarden'), P.st * 512 + v.k * 8 + q, n), g = q & 1 ? 1 : -1, u = g * (v.W / 2 + 2.4 + 3.4 * h(0)), w = (h(1) - 0.4) * 12, x = v.x + v.t[0] * u + v.n[0] * w, z = v.z + v.t[1] * u + v.n[1] * w; if (!clear(P, x, z, 0.7)) continue; const Y = landY(v.X + ((x - v.x) * S(Math.round(v.X)).h * 0 + (z - v.z)) / DS, x, z), kind = q < 3 ? 'cypress' : q < 5 ? 'palm' : 'umbrella', s = kind === 'umbrella' ? 0.8 : 0.85 + 0.35 * h(2); yield { kind, q: h(3), p: [x, drop(Y, z), z], yaw: h(4) * 6.283, z: s, zy: s, hex: kind === 'palm' ? 0x5c9160 : kind === 'cypress' ? 0x2f5f49 : PINES[0], mh: -1 }; }
  }
  // The hill's pine woods, from where the ones by the road leave off to the ridge: low domes in clumps, one short facet fan each.
  function woods(i0, i1) {
    if (!(azur(i0) > 0.5) && !(azur(i1) > 0.5)) return null; const pos = [], rgb = [], C = new THREE.Color(), Ps = near(i0, i1), crags = [...Ps.flatMap((P) => things(P).crags), ...(other?.() ?? []).flatMap((q) => q.near(i0, i1).flatMap((P) => q.things(P).crags ?? []))].flatMap((g) => g.L); let row = 0;
    for (let d = 10; d < 640; row++) { const gap = d < 150 ? 8.5 : d < 270 ? 11 : 16, N = Math.round(((i1 - i0) * DS) / gap);
      for (let n = 0; n < N; n++) { const h = (q) => hash(ch('redWoods'), Math.round(i0 / (i1 - i0)) * 128 + n, row * 12 + q), i = i0 + ((n + 0.5 + 0.8 * (h(0) - 0.5)) / N) * (i1 - i0), e = d + (h(1) - 0.5) * gap * 0.8, k = Math.floor(i); if (azur(k) <= 0.5 || !moor.hill(k) || (e < 134 && (own(k) || other?.().some((q) => q.own(k)))) || (e < 540 && hash(ch('redFir'), k, row) < regionW(k, 'firs') + regionW(k, 'alpe')) || S(k).tun >= 0 && e < 14 || e < 150 && ravine(k) > 0) continue;
        const p = moor.at(i, e), w = n2('redWood', p[0], p[2], 46, 46) + 0.35 * n2('redWood2', p[0], p[2], 14, 14) + 0.2; if (h(2) > ease(-0.3, 0.35, w) * 0.9) continue; const a = moor.at(i, e + 5), b = moor.at(i + 2.5, e); if (Math.hypot(a[1] - p[1], b[1] - p[1]) / 5 > 0.95 || crags.some((c) => Math.hypot(c.x - p[0], c.z - p[2]) < c.R)) continue;
        const r = gap * (0.36 + 0.2 * h(3)), up = r * (d < 270 ? 1.15 : 0.9), H = r * (d < 270 ? 0.62 + 0.25 * h(4) : 0.75 + 0.35 * h(4)), close = d < 270, s = close ? 7 : 5, t = h(5) * 6.28, R = Array.from({ length: s }, (_, q) => { const g = t + (q / s) * 6.283, f = r * (0.85 + 0.3 * h(6 + (q % 5))) * (close ? 0.94 : 1); return [p[0] + Math.cos(g) * f, p[1] + up + (q % 2 ? 0.12 : -0.12) * r, p[2] + Math.sin(g) * f]; }), top = [p[0], p[1] + up + H, p[2]], foot = close ? [p[0], p[1] + up - 0.3 * r, p[2]] : [p[0], p[1] - 0.6, p[2]]; C.set([0x4a5833, 0x435031, 0x54613a, 0x3d4a2e][Math.floor(h(11) * 4)]);
        for (let q = 0; q < s; q++) { const A = R[q], B = R[(q + 1) % s]; const mid = (V) => [mix(V[0], p[0], 0.42), V[1] + H * 0.72, mix(V[2], p[2], 0.42)], a1 = mid(A), b1 = mid(B), k1 = 1.22 - 0.1 * (q % 3); if (close && q < 3) { const w = (e) => [p[0] + Math.cos(e * 2.094) * 0.045 * r, 0, p[2] + Math.sin(e * 2.094) * 0.045 * r], c = w(q), g = w(q + 1), y0 = p[1] - 0.6, y1 = foot[1] + 0.1; for (const V of [[c[0], y0, c[2]], [c[0], y1, c[2]], [g[0], y1, g[2]], [c[0], y0, c[2]], [g[0], y1, g[2]], [g[0], y0, g[2]]]) { pos.push(...V); rgb.push(0.2, 0.09, 0.05); } }
          for (const [T3, m] of close ? [[[A, a1, B], k1], [[a1, b1, B], k1 * 0.96], [[a1, top, b1], k1 * 1.1], [[A, B, foot], 0.55]] : [[[A, top, B], 1.06 - 0.14 * (q % 3) * 0.5], [[A, B, foot], 0.62]]) { for (const v of T3) pos.push(v[0], v[1], v[2]); for (let z = 0; z < 3; z++) rgb.push(C.r * m, C.g * m, C.b * m); } } }
      d += gap * 0.85; }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i), sand = on(P.sand, m), id = i * 16, h = (n) => hash(ch('redDress'), i, n);
      for (let k = 0; k < 4; k++) { const side = k & 1 ? VAL : MTN; if (side > 0 && (sand > 0.2 || on(P.wall, m) > 1)) continue; const o = 2 + 6 * h(k) ** 1.7, p = at(i + h(k + 4), side, o); if (!p || slopeAt(i, side, o) > 0.9 || !clear(P, p[0], p[2], 0.4)) continue; if (h(k + 8) < 0.6) kit.bents(T, p, 0.26 + 0.3 * h(k + 12), kit.tint([0xc9b56c, 0xbba75f, 0xa3a35a], id + k, 5, 0.1), id + k, false); else if (h(k + 8) > 0.86) { const l = 0.25 + 0.5 * h(k + 16) ** 2; kit.block(T, p, l, l * 0.8, l * 0.6, h(k + 20) * 6.28, kit.tint(ROCK, id + k, 7, 0.1), id + k, { sides: 5, sink: 0.25 }); } }
      if (sand < 0.6) for (let k = 0; k < 2; k++) if (h(k + 30) < 0.5) { const D = shoreD(P, i), p = at(i + h(k + 32), VAL, D - 6 * h(k + 34)), l = 0.6 + 1.9 * h(k + 36) ** 3; if (p) kit.block(T, p, l * 1.2, l, l * 0.7, h(k + 38) * 6.28, kit.tint(real(p) < 1 ? WET : ROCK, id + k + 8, 7, 0.1), id + k + 8, { sides: 5, sink: 0.4 }); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), villas: things(P).villas.length }));
  // Bare rock beside the road: how much of it (0 … 1), how high its broken face goes (m).
  const rockAt = (X) => { const P = planAt(X); if (!P) return null; const W = P.keys.map((K) => ease(0, 1, on(K, P.m(X)))), s = W.reduce((a, b) => a + b, 0) || 1, a = W[0] / s, b = W[3] / s; return { w: Math.min(1, a + b) * hold(X), H: (a * 7.6 * (1 + 0.3 * n1('redTall', X, 11)) + b * 23) / Math.max(0.01, a + b) }; };
  const wallAt = (i) => { const P = planAt(i); return P ? on(P.wall, P.m(i)) : 0; }, sandAt = (i) => { const P = planAt(i); return P ? on(P.sand, P.m(i)) : 0; };
  return { own, ground, edge, top, back, at, plan, near, hold, build, trees, woods, dress, jade, verge, paint, things, clear, marks, real, roadY, drop, landY, stone, rockAt, wallAt, sandAt, mass, row: (i, q, side = MTN) => col(i, side)[q] };
}
