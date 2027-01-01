import * as THREE from 'three';
import { straw } from './coast.js';
import { layLegs } from './lake.js';
import { Cache } from './memory.js';

// The Riviera's red gorge (design/zones/red-gorge.md). The road is cut into one wall of a deep slot of wine-red rock in thin flat beds: through
// a rib of it by a raw hole, back into a gully on a masonry arch, out through the next rib; a grey river far below, the other wall close across.
//
//   const rouge = createRedgorge({ …, coves: path.coves });
//   own(i), ground(i, side, o), edge(i), top(i), back(i, d), at(X, side, o), plan(i)   as redcoast.js
//   things(P)       what stands in it: { holes, arches, bridge, head, falls }
//   beds            [height over the road, how thick, pale?] of each bed of rock, going up (the works' ribs are of the same)
//   yield* build(i0, i1, T), trees(i0, i1), woods(i0, i1), dress(i0, i1, T, kit), water(i0, i1), jade(i0, i1, out), marks(i0, i1)
//
// Every column has the same rows, a bed to each two (its foot, its lip), so the beds run on along the walls as the road does, a little
// uphill and down: that is their dip. m, Y as in redcoast.js. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const on = (T, x) => { if (x <= T[0][0]) return T[0][1]; let k = 1; while (k < T.length - 1 && T[k][0] < x) k++; const a = T[k - 1], b = T[k]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const CELL = 4, HOLD = 12, O0 = 1.15;
export const GORGE_END = 37;
export const ROCK = [0xa34f4e, 0x934346, 0xb05f57, 0x853a3e, 0x9c4b4a], CLEFT = [0x5c2b2a, 0x6a3430], PALE = [0xcba38c, 0xc0967f, 0xd6b09a], WET = [0x5a302e, 0x4d2a29, 0x673a36];
const SCRUB = [0x6f7d42, 0x7d8a4a, 0x606e3a, 0x8a944f], DRY = [0xb0a458, 0xa49a51, 0xbbad60], GRIT = [0xb98a78, 0xae7f6e, 0xc49684], GRAVEL = [0xb7b4ad, 0xa9a69f, 0xc4c1b9], SILT = [0x8f918d, 0x989a95], BUSH = [0x5f8a4c, 0x4f7a46, 0x73994f, 0x84a656];
// The beds going up from the road, how thick each is (m); the pale one stands out.
const THICK = [1.8, 1.2, 2, 1.3, 2.3, 1.4, 2.6, 1.5, 2.2, 3, 1.8, 3.2, 2.4, 3.6, 3.2, 4.2], PALES = 6; let up = 0;
export const BEDS = THICK.map((h, k) => { const b = [up, h, k === PALES]; up += h; return b; }); const MB = BEDS.length, NB = 9, FB = 13;

// The road, laid out in one go: [what, m long or [degrees (+: to the water), radius], the road's height at its end]
export function gorgeLegs(flip, r) {
  const s = (m) => m * (0.97 + 0.06 * r());
  return layLegs([['mouth', 64, 38], ['turn0', [28, 90], 40], ['rib1', 58, 43], ['round1', [-60, 44], 45], ['gully1', s(44), 46.5], ['bend1', [70, 38], 48.5], ['rib2', 96, 52], ['round2', [-70, 44], 54], ['reach', s(66), 55.5], ['bend2', [62, 42], 56.5], ['rib3', 70, 57.5], ['round3', [-56, 50], 58],
    ['bridge', 84, 58], ['bend3', [60, 44], 57], ['rib4', 100, 53.5], ['round4', [-50, 60], 51], ['gully2', s(50), 48.5], ['rib5', 44, 46.5], ['last', [16, 90], 43], ['out', s(110), 37]], flip, GORGE_END);
}
// The holes: [leg, along it, how long (m), how high the rib stands over the road, how thick its outer leg is]
const HOLES = [['rib1', 0.55, 20, 18, 7], ['rib2', 0.2, 11, 13, 5.5], ['rib2', 0.68, 30, 21, 8], ['rib3', 0.5, 42, 24, 9], ['rib4', 0.22, 26, 19, 7], ['rib4', 0.74, 12, 14, 5.5], ['rib5', 0.5, 18, 17, 7]];
// The slot: is it shut in by its far wall, and its river's height over the sea; how far across.
const FAR = [['mouth', 0.75, 0], ['rib1', 0.7, 0.62], ['gully1', 0.2, 1], ['round4', 0.6, 1], ['gully2', 0.9, 0.86], ['out', 0.55, 0.1], ['out', 0.9, 0]];
const SLOT = [['mouth', 0.2, 0], ['turn0', 0.6, 1], ['gully2', 0.7, 1], ['last', 1, 0.35], ['out', 0.6, 0]]; // (1: cut right down; 0: a plain slope to the sea)
const RIVER = [['mouth', 0, -1.4], ['turn0', 1, -1.2], ['rib1', 0.5, 0.6], ['round1', 0.5, 2.4], ['rib2', 1, 4], ['round3', 0.5, 6.5], ['rib4', 1, 9], ['gully2', 1, 12], ['out', 1, 12]];
const WIDE = [['mouth', 0, 26], ['rib1', 0.5, 20], ['gully1', 0.5, 13], ['rib2', 0.5, 11], ['reach', 0.5, 17], ['rib3', 0.5, 10], ['bridge', 0.5, 14], ['rib4', 0.5, 11], ['gully2', 0.5, 16]]; // (the river's bed, bank to bank)
const GULLY = [['round1', 0.75, 0], ['gully1', 0.3, 1], ['gully1', 0.7, 1], ['bend1', 0.3, 0], ['reach', 0.1, 0], ['reach', 0.6, 0.35], ['bend2', 0.4, 0], ['round4', 0.7, 0], ['gully2', 0.35, 1], ['gully2', 0.65, 1], ['rib5', 0.05, 0]]; // (the hill's wall stands back)
const WALL = [['mouth', 0, 0.4], ['turn0', 0.5, 0.8], ['rib1', 0.2, 1.6], ['round1', 0.6, 1.4], ['gully1', 0.16, 11], ['gully1', 0.84, 11], ['bend1', 0.4, 3], ['rib2', 0.5, 1.8], ['reach', 0.5, 2.6], ['bend2', 0.5, 4], ['rib3', 0.2, 1.6], ['bridge', 0.5, 2.2], ['bend3', 0.5, 4], ['rib4', 0.5, 1.8], ['round4', 0.8, 2], ['gully2', 0.16, 10], ['gully2', 0.84, 10], ['rib5', 0.3, 1.6], ['last', 1, 0.6]]; // (masonry holding the road up, m)

export function createRedgorge({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0), real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => regionW(i, 'clue') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);

  const runs = new Cache();
  function plan(i) {
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, u: V.flip ? -1 : 1, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS };
    P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.at = (name, t = 0) => mix(...P.M[name], t);
    const T = (L) => L.map(([k, t, v]) => [P.at(k, t), v]); P.far = T(FAR); P.slot = T(SLOT); P.river = T(RIVER); P.wide = T(WIDE); P.gully = T(GULLY); P.wall = T(WALL);
    P.holes = HOLES.map(([leg, f, len, H, leg2], k) => ({ k, c: P.at(leg, f), len, H, out: leg2, X: P.X(P.at(leg, f)) })); P.head = P.at('reach', 0.3); P.span = P.at('bridge', 0.5);
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const top = (i) => Math.max(30, 142 + 14 * n1('rgTop', i, 110) - roadY(i));
  const back = (i, d) => (76 * ease(120, 430, d) + 70 * ease(420, 860, d)) * (1 + 0.35 * n1('rgBack', i, 210));
  // How far the ground beside the road reaches out toward the river before it falls: under a rib's outer leg, under the rock like a head.
  const apron = (P, m) => { let w = 0; for (const h of P.holes) w = Math.max(w, (h.out + 1.6) * (1 - ease(h.len / 2 - 1, h.len / 2 + 7, Math.abs(m - h.c)))); return Math.max(w, 7.5 * (1 - ease(4, 11, Math.abs(m - P.head)))); };
  const cleft = (i, v = 0) => clamp(1 - Math.abs(n1('rgCleft', i + 0.04 * v, 5.4)) / 0.22);

  // ---- the land's columns: [m from the road's edge, [x, y, z]] … ----
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], BACKS = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; return side === MTN ? [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...BACKS.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const along = (C, o) => { let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const RISES = [30, 38, 48, 60, 74, 90, 105, 122, 138];
  function col0(i, side) {
    const h = hold(i), Q = plain(i * 2 + (side > 0 ? 1 : 0)), P = planAt(i), g = roadY(i), m = P ? P.m(i) : 0, C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (!P) { const e = Q.at(-1)[0]; const n = side === VAL ? NV : NM; for (let q = 1; q < n; q++) { const o = mix(O0, e, q / (n - 1)); C.push([o, along(Q, o)]); } return C; }
    const c = cleft(i);
    if (side === VAL) {
      const s = on(P.slot, m), F = on(P.far, m) * (1 + 0.1 * n1('rgFar', i, 26)), fl = on(P.river, m), W = on(P.wide, m) + 2.4 * n1('rgWide', i, 13), ap = apron(P, m), w = Math.max(0.35, on(P.wall, m)) * (ap > 2 ? 0.3 : 1), y0 = g - w, slope = (o) => (o < 9 ? mix(y0, g - 4.5, o / 9) : Math.max(-6, g - 4.5 - (g - 4) * ease(-60, 112, o) * 1.0 * clamp((o - 9) / 101) - (o > 110 ? (o - 110) * 0.05 : 0)));
      put(1.6, g + 0.02); put(1.95 + ap, g - 0.04); put(2.15 + ap + 0.04 * w, y0);
      const o0 = C.at(-1)[0], N0 = 24 + 3.5 * n1('rgNear', i, 17), bank = Math.max(o0 + 9, N0), Yb = fl + 1.1; // the near wall, down to the river's bank
      for (let q = 1; q <= NB; q++) { const t = q / NB, t0 = (q - 1) / NB, sh = (t2) => o0 + (bank - o0) * (0.24 * t2 + 0.76 * t2 ** 2.6), jut = 1.5 * n2('rgJutN', i, q * 3, 5, 1) + 0.6 * n2('rgJutN2', i, q * 3, 1.7, 1) + 2 * n2('rgJutN3', i, q * 3, 12, 1) - 2.2 * c * (1 - t), lip = clamp(1 + jut, 0.1, 3) * (q < 2 ? 0.4 : 1), y1 = mix(y0, Yb, t0), y2 = mix(y0, Yb, t);
        const oa = sh(t0) + lip * 0.9, ob = sh(t0) + lip * 0.9 + 0.25; put(oa, mix(slope(oa), y1 - 0.25, s)); put(ob, mix(slope(ob), y2 + 0.15, s)); }
      const r0 = Math.max(bank, C.at(-1)[0] + 0.8), r1 = r0 + W, bed = (o, Y) => put(o, mix(slope(o), Y, s)); bed(r0, Yb); bed(r0 + 2, fl - 0.35); bed((r0 + r1) / 2, fl - 0.9); bed(r1 - 2.2, fl - 0.35); bed(r1, fl + 0.9);
      const H = g + 34 + 11 * n1('rgCrest', i, 34) + 4 * n1('rgCrest2', i, 9), D = 44 + 5 * n1('rgLean', i, 19), cf = clamp(1 - Math.abs(n1('rgCleftF', i, 6.5)) / 0.2); // the far wall, up past the road's height
      for (let q = 1; q <= FB; q++) { const t = q / FB, t0 = (q - 1) / FB, sh = r1 + D * (0.42 * t0 + 0.58 * t0 ** 1.7), jut = 1.7 * n2('rgJutF', i, q * 3, 6, 1) + 0.6 * n2('rgJutF2', i, q * 3, 1.8, 1) + 2.4 * n2('rgJutF3', i, q * 3, 14, 1) + 3 * cf * (1 - t0 * 0.6), Y = (t2) => mix(fl + 0.9, H, t2 ** 0.94), o1 = sh + clamp(2 + jut, 0.1, 5.6), y1 = mix(fl - 1, Y(t0) + 0.5 * (q > 1), Math.max(F, 0.001)), y2 = mix(fl - 1, Y(t) - 0.35, Math.max(F, 0.001)); bed(o1, y1); bed(o1 + 0.3 + 0.3 * t, y2); }
      const e = C.at(-1)[0], top2 = mix(-1.4, H + 3, F), E = [[5, 1.02], [16, 1.07 + 0.05 * n1('rgRidge', i, 15)], [34, 0.96], [58, 0.74], [84, 0.46], [106, 0.2]]; for (const [d, k] of E) bed(e + d, top2 > 0 ? top2 * k + 2.4 * F * n2('rgOver', i * DS, d, 24, 1) : top2); bed(e + 118, top2 > 0 ? mix(-1, 0.6, clamp(F * 4)) : -1.6); bed(e + 122, -1.6); bed(e + 170, -5);
    } else {
      const gl = on(P.gully, m), rib = P.holes.reduce((v, k) => Math.max(v, 1 - ease(k.len / 2, k.len / 2 + 14, Math.abs(m - k.c))), 0), foot = 1.9 + 9.5 * gl * (1 - 0.35 * Math.abs(n1('rgGul', i, 5))) + 1.3 * c * (1 - rib), s = Math.max(ease(0, 34, m - P.at('mouth', 0.2)) * (1 - ease(0, 60, m - P.at('last', 0.7))), 0);
      const lean = 0.3 + 0.2 * n1('rgWallLean', i, 21) + 0.16 * gl, tall = 1 + 0.12 * n1('rgTall', i, 24), natural = (o) => g + 0.05 + 0.62 * Math.max(0, o - 2) + (o > 30 ? 0.05 * (o - 30) : 0);
      put(1.6, g + 0.03); let o = foot; for (let k = 0; k < MB; k++) { const [b, th] = BEDS[k], jut = (0.8 * n2('rgJutM', i, k * 3, 5, 1) + 0.5 * n2('rgJutM2', i, k * 3, 1.6, 1)) * (k ? 1 : 0.3), ledge = th * lean * clamp(1 + 2.1 * n2('rgStepA', i, k * 3, 13, 1), 0.06, 2.6) + (k % 5 === 4 ? 1.8 + 1.4 * n2('rgLedge', i, k, 11, 1) : 0) * clamp(k) + (k > 7 ? th * (0.35 + 0.35 * n2('rgStepU', i, k, 15, 1)) : 0), oa = Math.max(1.75, o - jut), y1 = g + b * tall + (k ? 0.12 * n2('rgLip', i, k, 2.3, 1) : 0.04), y2 = g + (b + th) * tall - 0.14; put(oa, mix(natural(oa), y1, s)); put(oa + 0.14, mix(natural(oa), y2, s)); o += ledge; }
      const e = C.at(-1)[0], y0 = real(C.at(-1)[1]), Y140 = real(moor.at(i, 140)); for (const [q, r] of RISES.entries()) { const oo = Math.max(e + 1.2 * (q + 1), r), t = (oo - e) / (160 - e); put(oo, mix(y0, Y140, t) + 11 * Math.sin(Math.PI * t) * s + ease(0, 14, oo - e) * ease(160, 140, oo) * (2.6 * n2('rgHill', i * DS, oo, 24, 19) + 1.8 * n2('rgStep', i, q, 7, 1))); }
      C.push([160, moor.at(i, 140)]);
    }
    if (C.length !== (side === VAL ? NV : NM)) throw new Error(`gorge rows ${C.length} ${side}`);
    return h >= 1 ? C : C.map(([o, p]) => [o, along(Q, o).map((v, n) => mix(v, p[n], h))]);
  }
  const NV = 4 + NB * 2 + 5 + FB * 2 + 9, NM = 2 + MB * 2 + RISES.length + 1;
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (k) => { const C = col(k, side); return o < C[0][0] || o > C.at(-1)[0] ? null : along(C, o); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  // (the last place, going out, where the land goes under the water: the far side of the ridge)
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = C.length - 1; k > 3; k--) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; };

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('rgHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('rgTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);
  // Rock of bed k at sample i: each bed one tone for some way along, then another.
  const bedOf = (k, i, id, pale = false, c = 0) => { const q = Math.floor((i + 5 * hash(ch('rgRun'), k)) / 7), C = tint(pale ? PALE : ROCK, k * 512 + (q & 511), 3, 0.05).lerp(tint(pale ? PALE : ROCK, id, 4, 0.06), 0.3); return (c > 0.5 ? C.lerp(tint(CLEFT, id, 5), 0.75) : C).multiplyScalar(k % 3 === 1 ? 0.9 : 1); };
  const stone = (x, Y, z, id, c = 0) => { const k = Math.floor((Y + 0.05 * z) / 2.1); return bedOf(k + 40, z / DS, id, hash(ch('rgPale'), k) < 0.1, c); };
  const green = (x, z, id, bare = 0) => { const v = n2('rgScrub', x, z, 13, 13) + 0.45 * n2('rgScrub2', x, z, 5, 5) - bare; return v > -0.4 ? field(SCRUB, 'rgGreen', x, z, 10, id) : v > -0.75 ? straw(field(DRY, 'rgDry', x, z, 8, id)) : field(GRIT, 'rgGrit', x, z, 8, id); };
  function hue(P, i, side, r, o, p, fl, id) {
    const Y = real(p), m = P.m(i), wet = fl < 0.6 ? tint(WET, id, 6, 0.1) : null;
    if (r < 2) return field(GRIT, 'rgGrit', p[0], p[2], 6, id);
    if (side === VAL) {
      const r0 = 4 + NB * 2, f0 = r0 + 4; if (r === 2) return tint([0xd3cdbf, 0xc6bfb0], id, 2); if (Y < 0.7) return tint(WET, id, 6, 0.1);
      if (r < r0) { const k = (r - 3) >> 1, face = (r - 3) % 2 === 1; return on(P.slot, m) < 0.4 && fl > 0.6 ? green(p[0], p[2], id) : face || fl < 0.5 ? (Y < on(P.river, m) + 2.5 && wet ? wet : bedOf(k + 100, i, id, k === 3, cleft(i + 0.5))) : green(p[0], p[2], id, -0.15); }
      if (r <= f0) return on(P.slot, m) < 0.4 ? green(p[0], p[2], id) : r === r0 + 1 || r === r0 + 2 ? tint(SILT, id, 7) : tint(GRAVEL, id, 8, 0.1);
      if (r < f0 + FB * 2) { const k = (r - f0) >> 1, face = (r - f0) % 2 === 1; return face ? bedOf(k + 200, i, id, k === 7, clamp(1 - Math.abs(n1('rgCleftF', i, 6.5)) / 0.2)) : fl < 0.42 ? bedOf(k + 201, i, id) : green(p[0], p[2], id, -0.25); }
      return fl < 0.5 ? stone(p[0], Y, p[2], id) : green(p[0], p[2], id, -0.15);
    }
    if (r < 2 + MB * 2) { const k = (r - 2) >> 1, face = (r - 2) % 2 === 0; return face ? bedOf(k, i, id, k === PALES, cleft(i + 0.5, k * 3)) : fl < 0.45 ? bedOf(k, i, id + 1) : green(p[0], p[2], id, k < 3 ? 0.3 : -0.2); }
    return fl < 0.62 + 0.14 * n2('rgBare', p[0], p[2], 24, 24) ? stone(p[0], Y, p[2], id) : green(p[0], p[2], id, 0.25);
  }
  const paint = (p, fl, id) => (fl < 0.66 + 0.16 * n2('rgBare', p[0], p[2], 34, 34) ? stone(p[0], real(p), p[2], id) : green(p[0], p[2], id, 0.3));
  const verge = (i, side, k, c) => { if (!own(i)) return c; const v = hash(ch('rgVerge'), i >> 1, k + side * 8); return v < 0.75 ? tint(GRIT, i >> 1, k + 20 + side, 0.06) : straw(tint(DRY, i >> 1, k + 40 + side, 0.06)); };

  // ---- what stands in it ----
  function things(P) {
    if (P.T) return P.T; const frame = (X, o) => { const s = S(Math.round(X)), n = [Math.cos(s.h) * VAL, -Math.sin(s.h) * VAL], b = base(Math.round(X), VAL) + o, u = X - Math.round(X); return { X, x: s.x + n[0] * b + Math.sin(s.h) * u * DS, z: s.z + n[1] * b + Math.cos(s.h) * u * DS, n, t: [n[1], -n[0]] }; };
    const arches = ['gully1', 'gully2'].map((leg, k) => ({ ...frame(P.X(P.at(leg, 0.5)), 2.2), Y: roadY(Math.round(P.X(P.at(leg, 0.5)))), k })), Xb = P.X(P.span), B = { ...frame(Xb, 0.6), Y: roadY(Math.round(Xb)) };
    // the bridge reaches the far wall where that stands as high as the road
    B.L = B.in = 0; for (let u = 24; u < 100; u += 0.5) { const Y = landY(Xb, B.x + B.n[0] * u, B.z + B.n[1] * u); if (!B.L && Y > B.Y - 0.4) B.L = u; if (B.L && Y > B.Y + 6.6) { B.in = u; break; } } B.foot = (u) => landY(Xb, B.x + B.n[0] * u, B.z + B.n[1] * u);
    const Xh = P.X(P.head), head = { ...frame(Xh, 6), Y: roadY(Math.round(Xh)) - 0.3 };
    return (P.T = { holes: P.holes.map((h) => ({ ...h, i0: P.X(h.c - h.len / 2), i1: P.X(h.c + h.len / 2) })), arches, bridge: B, head });
  }
  function landY(X, x, z) { let best = 1e9, y = -9; for (let q = -36; q <= 36; q++) { const i = Math.round(X) + q; if (!own(i)) continue; const C = col(i, VAL); for (let k = 1; k < C.length; k++) { const a = C[k - 1][1], b = C[k][1]; if ((a[0] - x) * (b[0] - x) > 9) continue; const t = clamp((x - a[0]) / ((b[0] - a[0]) || 1e-6)), dz = mix(a[2], b[2], t) - z, dx = mix(a[0], b[0], t) - x, d = dx * dx + dz * dz; if (d < best) { best = d; y = mix(real(a), real(b), t); } } } return y; }
  const clear = (P, X, side, o, r) => { const m = P.m(X); if (side === VAL && Math.abs(m - P.span) < 5 + r) return false; if (side === VAL && o < 14 && Math.abs(m - P.head) < 6 + r) return false; return !P.holes.some((h) => Math.abs(m - h.c) < h.len / 2 + 2 + r && o < (side === VAL ? h.out + 3 : 16)); };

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
      if ((i / CELL) % 2 === 1) yield;
    }
  }
  // The river: quads for surf.js's river, bank to bank.
  function water(i0, i1) {
    const p = [], w = [], row = (i) => { const P = own(i) && own(i - 1) ? planAt(i) : null; if (!P || hold(i) < 0.9) return null; const m = P.m(i), fl = on(P.river, m); if (on(P.slot, m) < 0.96 || fl < 0.05) return null; const C = col(i, VAL), k = 4 + NB * 2, a = C[k][0] + 0.5, b = C[k + 4][0] - 0.5, Y = fl - 0.05; return Array.from({ length: 5 }, (_, q) => { const o = mix(a, b, q / 4), e = flat(i, VAL, o); return { p: [e[0], drop(Y, e[2]), e[2]], w: [o, i * DS, Math.min(o - a, b - o), -0.1] }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let q = 0; q < 4; q++) for (const v of [A[q], B[q], B[q + 1], A[q], B[q + 1], A[q + 1]]) { p.push(...v.p); w.push(...v.w); } A = B; }
    for (const P of near(i0, i1)) for (const [n, leg] of ['gully1', 'gully2'].entries()) { const i = Math.round(P.X(P.at(leg, 0.5))); if (i < i0 || i >= i1) continue; // a thin fall down the back of each gully
      const wide = (r) => 0.16 + 0.13 * hash(ch('rgFall'), P.st * 8 + n, r) + 0.012 * r, pt = (r, g) => { const v = at(i + g * wide(r) + 0.06 * (hash(ch('rgFallX'), P.st * 8 + n, r) - 0.5), MTN, Math.max(O0, col(i, MTN)[r][0] - 0.05)), f = flat(i, MTN, 0), b = flat(i, MTN, 20), l = Math.hypot(b[0] - f[0], b[2] - f[2]); return [v[0] - ((b[0] - f[0]) / l) * 0.35, v[1] + 0.22, v[2] - ((b[2] - f[2]) / l) * 0.35]; };
      let run = 0; for (let r = 2 + 24; r > 2; r--) { const a = [pt(r, -1), pt(r, 1)], b = [pt(r - 1, -1), pt(r - 1, 1)], l = Math.hypot(...a[0].map((v, q) => v - b[0][q])); for (const [v, u, d] of [[a[0], 0, 0], [a[1], 1, 0], [b[1], 1, l], [a[0], 0, 0], [b[1], 1, l], [b[0], 0, l]]) { p.push(...v); w.push(u * 1.4, run + d, 0.12, 1); } run += l; } }
    return p.length ? { p, w } : null;
  }
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null || hold(i) < 0.3) return null; const W = 26 + 8 * n1('rgJade', i, 17), k = 1 - ease(0.3, 1, hold(i)); return Array.from({ length: 6 }, (_, q) => { const v = q ? (W * q) / 5 : -1.5; return { p: landPt(i, VAL, e + v, SEA + 0.115), y: Math.max(ease(0.2, 1, q / 5), k), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j * DS); out.g.push(0, 0, 0); } A = B; }
  }

  // ---- what grows ----
  const slopeAt = (X, side, o) => { const a = at(X, side, Math.max(O0, o - 0.7)), b = at(X, side, o + 0.7); return a && b ? Math.abs(real(b) - real(a)) / 1.4 : 9; };
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 2) || hold(i) < 0.4) continue; const P = plan(i), h = (n) => hash(ch('rgTree'), i, n);
      for (const side of [MTN, VAL]) { const C = col(i, side), g = side > 0 ? 200 : 0; // bushes on the ledges, broom among them
        for (let q = 0; q < 12; q++) { const e = g + q * 9, k = side > 0 ? 4 + 2 * Math.floor(h(e) * (NB - 1)) + 1 : 3 + 2 * Math.floor(h(e) * (MB - 1)), a = C[k], b = C[k + 1]; if (!a || !b) continue; const wide = b[0] - a[0]; if (wide < 0.55 || h(e + 1) > 0.55 + 0.6 * n2('rgClump', i, k, 7, 3)) continue; const o = mix(a[0], b[0], 0.55), z = Math.min(1.7, 0.5 + wide * 0.42) * (0.75 + 0.7 * h(e + 2)), p = at(i, side, o); if (!p || o < 2.4 + z || slopeAt(i, side, o) > 1.6 || !clear(P, i, side, o, z)) continue; p[1] -= 0.2 * z; yield { kind: 'dome', q: h(e + 3), p, yaw: h(e + 4) * 6.283, z, zy: z * (0.9 + 0.5 * h(e + 5)), hex: h(e + 6) < 0.13 ? 0xe0b93a : BUSH[Math.floor(h(e + 7) * 4)], mh: -1 }; } }
      if (i % 2 === 0) for (let q = 0; q < 3; q++) { const e = 400 + q * 8, o = 40 + 34 * (q + h(e)), p = at(i, MTN, o); if (!p || h(e + 1) > 0.45 + 0.5 * n2('rgWood', p[0], p[2], 40, 40) || slopeAt(i, MTN, o) > 1.1) continue; const z = 0.6 + 0.4 * h(e + 2); yield { kind: 'aleppo', q: h(e + 3), p, yaw: h(e + 4) * 6.283, z, zy: z, hex: [0x4c8260, 0x41775a, 0x3a6b52][Math.floor(h(e + 5) * 3)], mh: -1 }; } }
  }
  // The far wall's bushes and the ridge's woods, seen from afar too: low heads of a few facets.
  function woods(i0, i1) {
    const pos = [], rgb = [], K = new THREE.Color(), N = 5, HUE = [0x55683a, 0x627541, 0x4c5e36, 0x6e8048, 0x587046];
    const head = (p, r, H, hex, h, skirt = 1.6) => { K.set(hex); const [x, y, z] = p, t = h(20) * 6.28, R = Array.from({ length: N }, (_, q) => { const a = t + (q / N) * 6.283, f = r * (0.8 + 0.36 * h(21 + q)); return [x + Math.cos(a) * f, y + H * (0.1 + 0.16 * h(30 + q)), z + Math.sin(a) * f]; }), M = R.map((v, q) => [mix(v[0], x, 0.42), y + H * (0.74 + 0.14 * h(40 + q)), mix(v[2], z, 0.42)]), top3 = [x, y + H, z];
      for (let q = 0; q < N; q++) { const g = (q + 1) % N, k = 1.12 - 0.1 * (q % 3), D = (v) => [mix(v[0], x, 0.15), y - skirt, mix(v[2], z, 0.15)]; for (const [T3, m] of [[[R[q], M[q], R[g]], k], [[M[q], M[g], R[g]], k * 0.95], [[M[q], top3, M[g]], k * 1.12], [[D(R[q]), R[q], D(R[g])], 0.6], [[R[q], R[g], D(R[g])], 0.6]]) for (const v of T3) { pos.push(v[0], v[1], v[2]); rgb.push(K.r * m, K.g * m, K.b * m); } } };
    const f0 = 4 + NB * 2 + 4; for (let i = i0; i < i1; i++) { if (!own(i) || !own(i + 1) || hold(i) < 0.6) continue; const P = plan(i), F = on(P.far, P.m(i)); if (F < 0.12) continue; const C = col(i, VAL);
      for (let k = 1; k < FB; k++) { const h = (n) => hash(ch('rgWoodsF'), i, k * 64 + n), a = C[f0 + 2 * k][0], b = C[f0 + 2 * k + 1][0], wide = b - a; if (wide < 0.9 || h(0) > 0.42 || Math.abs(P.m(i) - P.span) < 9) continue; const r = clamp(wide * 0.45, 0.7, 2) * (0.75 + 0.5 * h(1)), p = at(i, VAL, mix(a, b, 0.42)); if (p) head(p, r, r * (0.9 + 0.5 * h(2)), h(3) < 0.08 ? 0xc9a53a : HUE[Math.floor(h(4) * 5)], h, 0.3); const p2 = wide > 2.6 && h(5) < 0.7 ? at(i + 0.5, VAL, mix(a, b, 0.15 + 0.2 * h(6))) : null; if (p2) head(p2, r * 0.7, r * 0.7, HUE[Math.floor(h(7) * 5)], h, 0.3); }
      if (i % 2 === 0) for (let k = 0; k < 9; k++) { const h = (n) => hash(ch('rgWoodsR'), i, k * 64 + n), o = C[f0 + FB * 2][0] + 3 + 98 * ((k + h(0)) / 9), p = at(i, VAL, o); if (!p || real(p) < 4 || h(1) > 0.66 + 0.4 * n2('rgWood', p[0], p[2], 40, 40)) continue; const r = 1.6 + 2.2 * h(2); head(p, r, r * (0.75 + 0.5 * h(3)), HUE[Math.floor(h(4) * 5)], h); } }
    for (let i = i0; i < i1; i++) { if (i % 2 || !own(i) || !own(i + 2) || hold(i) < 0.6) continue; const e = col(i, MTN)[1 + MB * 2][0] + 1.5; // the hill over the gorge
      for (let k = 0; k < 11; k++) { const h = (n) => hash(ch('rgWoodsM'), i, k * 64 + n), o = e + (157 - e) * ((k + h(0)) / 11), p = at(i, MTN, o); if (!p || h(1) > 0.55 + 0.6 * n2('rgWood', p[0], p[2], 34, 34)) continue; const r = (1 + 1.9 * h(2)) * (o < e + 12 ? 0.7 : 1); head(p, r, r * (0.75 + 0.5 * h(3)), h(3) < 0.05 ? 0xc9a53a : HUE[Math.floor(h(4) * 5)], h); } }
    return pos.length ? { pos, rgb } : null;
  }
  function* dress(i0, i1, T, kit) {
    let c = 0; for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.6) continue; const P = plan(i), id = i * 16, h = (n) => hash(ch('rgDress'), i, n);
      for (let k = 0; k < 3; k++) { const side = k & 1 ? VAL : MTN, o = 1.7 + 1.6 * h(k), p = at(i + h(k + 4), side, o); if (!p || slopeAt(i, side, o) > 0.6 || !clear(P, i, side, o, 0.5)) continue; if (h(k + 8) < 0.4) kit.bents(T, p, 0.24 + 0.3 * h(k + 12), kit.tint([0xc9b56c, 0xbba75f, 0x9aa050], id + k, 5, 0.1), id + k, false); else if (h(k + 8) > 0.8 && side === MTN) { const l = 0.2 + 0.4 * h(k + 16) ** 2; kit.block(T, p, l, l * 0.7, l * 0.5, h(k + 20) * 6.28, kit.tint(ROCK, id + k, 7, 0.1), id + k, { sides: 5, sink: 0.2 }); } }
      const sheer = P.m(i) > P.at('mouth', 0.2) + 36 && P.m(i) < P.at('last', 0.7); for (let k = 0; k < 4 && sheer; k++) { const r = 2 + 2 * Math.floor(h(k + 60) ** 1.4 * 8), C = col(i, MTN), wd = 0.7 + 0.6 * h(k + 80), D = col(i + 1, MTN), p0 = C[r][1], q0 = D[r][1], p = p0.map((v, n) => mix(v, q0[n], 0.5)), q = q0; if (h(k + 68) > 0.6 || !p || !q || !clear(P, i, MTN, 2, 1)) continue; // thin slabs standing out of the wall
        const up = Math.max(0.3, (C[r + 1][1][1] - C[r][1][1]) * (0.25 + 0.6 * h(k + 72))), l = 1.5 + 1.5 * h(k + 76); { const f = flat(i, MTN, 0), b = flat(i, MTN, 20), L = Math.hypot(b[0] - f[0], b[2] - f[2]); p[0] += ((b[0] - f[0]) / L) * wd * 0.2; p[2] += ((b[2] - f[2]) / L) * wd * 0.2; } kit.block(T, [p[0], p[1] + up, p[2]], l, wd, 0.22 + 0.34 * h(k + 84), Math.atan2(q[0] - p[0], q[2] - p[2]), bedOf((r - 2) >> 1, i, id + k + 70, ((r - 2) >> 1) === PALES), id + k + 40, { sink: 0.02, rough: 0.22, top: 0.86 }); }
      const m = P.m(i); if (on(P.slot, m) > 0.9) for (let k = 0; k < 4; k++) if (h(k + 30) < 0.55) { const C = col(i, VAL), q = 4 + NB * 2, o = h(k + 34) < 0.7 ? C[q][0] + 3.2 * h(k + 38) : C[q + 4][0] - 3 * h(k + 38), p = at(i + h(k + 42), VAL, o), l = 0.5 + 2.2 * h(k + 46) ** 3; if (p) kit.block(T, p, l * 1.2, l, l * 0.7, h(k + 50) * 6.28, kit.tint(h(k + 54) < 0.6 ? ROCK : GRAVEL, id + k + 8, 7, 0.1), id + k + 8, { sides: 5, sink: 0.4 }); }
      if (++c % 12 === 0) yield; }
  }
  const near = (i0, i1) => { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out]; };
  const marks = (a, b) => near(a, b).map((P) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [p, q].map((v) => Math.round(P.X(v) * DS)).sort((x, y) => x - y)])), holes: P.holes.map((h) => [Math.round(h.X * DS), h.len]), bridge: +things(P).bridge.L.toFixed(1) }));
  const wallAt = (i) => { const P = planAt(i); return P ? on(P.wall, P.m(i)) : 0; };
  // The road's middle at sample X (any fraction): where, which way the river is, which way along, its height.
  const road = (X) => { const a = Math.floor(X), t = X - a, A = S(a), B = S(a + 1), h = mix(A.h, B.h, t); return { x: mix(A.x, B.x, t), z: mix(A.z, B.z, t), n: [Math.cos(h) * VAL, -Math.sin(h) * VAL], t: [Math.sin(h), Math.cos(h)], Y: mix(roadY(a), roadY(a + 1), t) }; };
  return { own, ground, edge, top, back, at, plan, near, hold, build, trees, woods, dress, water, road, HALF, DS, hangs: 2 + MB * 2, jade, verge, paint, things, clear, marks, real, roadY, drop, landY, stone, bedOf, apron, wallAt, sandAt: () => 0, rockAt: () => ({ w: 0, H: 5 }), tan: [0xd3cdbf, 0xc6bfb0, 0xdcd7ca], cope: 0xe4dfd2,
    bare: (i) => { const P = planAt(i); if (!P) return false; const m = P.m(i); return Math.abs(m - P.span) < 4 || P.holes.some((h) => Math.abs(m - h.c) < h.len / 2 + 1.2); }, railed: (i) => { const P = planAt(i); return !!P && on(P.slot, P.m(i)) > 0.4; }, holed: (i) => { const P = own(i) ? plan(i) : null; if (!P) return false; const m = P.m(i); return P.holes.some((h) => Math.abs(m - h.c) < h.len / 2); }, // (a roof of rock over the road)
    // The ribs over the road round sample i, as boxes on the plan, for their shade far off (cars/kit/materials.js: ROOF)
    roofs: (i, out, most) => { let n = 0; for (const P of near(i - 450, i + 600)) for (const h of P.holes) { if (n >= most) break; const g = h.len / 2 - 0.6, A = road(P.X(h.c - P.u * g)), B = road(P.X(h.c + P.u * g)), l = Math.hypot(B.x - A.x, B.z - A.z) || 1; out.set([A.x, A.z, (B.x - A.x) / l, (B.z - A.z) / l, l, -HALF - 9, HALF + h.out - 0.8, SEA + Math.min(A.Y, B.Y) + 7.4], 1 + 8 * n++); } out[0] = n; },
    row: (i, q, side = MTN) => col(i, side)[q] };
}
