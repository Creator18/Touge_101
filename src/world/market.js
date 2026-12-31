import * as THREE from 'three';
import { straw } from './coast.js';
import { WOODS, PANELS, BRICKS, TILES, SHOPS } from './markethouses.js';
import { Cache } from './memory.js';

// England's half-timbered market town (design/zones/market-town.md): the road swings round a stone gate, squeezes between two
// fronts, opens on the market place, runs up a narrow street, climbs a double bend and comes out by the church. The low end is by the
// water, next to the shore road; the high end looks out over the country.
//
//   const V = marketLegs(flip, r, up)      the road, sample by sample: { K: bend, Y: m above the sea, h0, h1: heading at its ends, at: { gate: [a, b], … } }
//   const market = createMarket({ …, coves: path.coves });
//   market.own(i), ground(i, side, o), edge(i), top(i), at(X, side, o)      as cove.js; the land here begins 2.4 m from the road's edge
//   market.near(i0, i1)                    the towns whose plan touches these samples: { P, lots, walls, … } (once each)
//   yield* market.build(i0, i1, T), market.trees(i0, i1), market.dress(i0, i1, T, kit), market.marks(i0, i1)
//
// m: metres along the town from its low end, whichever way round it lies. Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, HOLD = 12, O0 = 2.4, NV = 24, NM = 24, RAD = Math.PI / 180;
export const MARKET_LOW = 2.6, MARKET_HIGH = 26;
const SETT = [0x8b8378, 0x80796f, 0x958d80, 0x777168], FLAG = [0x9d998e, 0x928e84, 0xa7a297, 0x86827a], YARD = [0x8f8878, 0x847d6e, 0x9a9282], SOIL = [0x6d5a45, 0x77634b], LAWN = [0x68873c, 0x729145, 0x5e7b38], FIELD = [0x6f8c42, 0x7c984b, 0x65803c, 0x8a9a50];
const WALL = [0x8a7a66, 0x7d6e5c, 0x968671], RED = [0x94573f, 0xa0634a, 0x864c38, 0xa8705a], WET = [0x5d4a3c, 0x524337, 0x665445], MUD = [0x7b6d58, 0x6f624f];

// [name, m, degrees it turns (+: to the sea), m it rises]
export function marketLegs(flip, r, up = MARKET_HIGH) {
  const L = [['way', 100 + 10 * r(), 0, 1], ['gate', 36, -32, 0.4], ['close', 20, 0, 0.2], ['pinch', 36, 24, 0.4], ['market', 150 + 14 * r(), -5, 1.5], ['lower', 134 + 18 * r(), -6, 1.5], ['tilt', 40, -9, 0.9], ['foot', 50, 0, 3],
    ['bend1', 38, 62, 3], ['mid', 28, 0, 2.2], ['bend2', 37, -58, 2.9], ['top', 128 + 16 * r(), -4, 6.4], ['church', 80, 0, 1.6], ['turn', 50, 30, 0.2], ['out', 160 + 12 * r(), 2, 0]];
  const K = [], T = [], at = {}; let Y = MARKET_LOW; const knots = [[0, Y]];
  for (const l of L) { const n = Math.round(l[1] / 2), a = K.length; for (let j = 0; j < n; j++) K.push((l[2] * RAD) / (n * 2)); at[l[0]] = [a, K.length]; Y += l[3]; if (l[0] === 'out') Y = up; knots.push([K.length, Y]); T.push(l[2]); }
  const n = K.length, soft = K.map((_, i) => { let s = 0; for (let q = -3; q <= 3; q++) s += (K[i + q] ?? 0) / 7; return s; }), h0 = 6 * RAD, h1 = h0 + T.reduce((s, q) => s + q, 0) * RAD; // (eased into and out of each bend)
  if (!flip) return { K: soft, knots, h0, h1, at, n, flip };
  return { K: soft.reverse(), knots: knots.map(([q, y]) => [n - q, y]).reverse(), h0: -h1, h1: -h0, at: Object.fromEntries(Object.entries(at).map(([k, [a, b]]) => [k, [n - b, n - a]])), n, flip };
}

export function createMarket({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const mine = (i) => regionW(i, 'market') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const runs = new Cache();
  function plan(i) { // one visit: { a, b: its samples, st, flip, M: { gate: [m, m], … }, m(X), X(m) }
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [x0, x1] = V.span;
    P = { a: a * CELL, b: (b + 1) * CELL, st, flip: V.flip, m: V.flip ? (X) => (x1 - X) * DS : (X) => (X - x0) * DS, X: V.flip ? (m) => x1 - m / DS : (m) => x0 + m / DS, len: (x1 - x0) * DS }; P.M = Object.fromEntries(Object.entries(V.at).map(([k, [p, e]]) => [k, V.flip ? [(x1 - x0 - e) * DS, (x1 - x0 - p) * DS] : [p * DS, e * DS]])); P.u = V.flip ? -1 : 1;
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); }, planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA), rY = (X) => lerp(roadY, X), real = (p) => liftY(p[1], p[2]) - SEA, slant = (X) => Math.max(0.7, Math.cos(lerp((i) => S(i).h, X)));
  const top = (i) => Math.max(16, 58 + 8 * n1('markTop', i, 70) - 0.7 * roadY(i));

  // ---- where the fronts stand: m from the middle of the road ----
  const PLACE = [[0, 7.2], [4, 26], [24, 24], [46, 19], [68, 15.5], [90, 12.6], [110, 10.4], [126, 8.6], [140, 7.2]];
  function front(P, m, side) {
    const { pinch, market, bend1, bend2, mid } = P.M; let f = 7.2 - 0.9 * (1 - ease(12, 26, Math.abs(m - (pinch[0] + pinch[1]) / 2)));
    if (side === VAL) { const q = m - market[0] - 2; if (q > 0 && q < 140) { let k = 1; while (PLACE[k][0] < q) k++; const [a, b] = [PLACE[k - 1], PLACE[k]]; f = mix(a[1], b[1], (q - a[0]) / (b[0] - a[0])); } f = Math.max(f, 7.2 + 2.8 * (1 - ease(10, 26, Math.abs(m - (bend1[0] + bend1[1]) / 2)))); }
    else f = Math.max(f, 7.2 + 2.8 * (1 - ease(10, 26, Math.abs(m - (bend2[0] + bend2[1]) / 2)))); void mid; return f;
  }
  const place = (P, m) => ease(P.M.market[0] - 12, P.M.market[0] + 2, m) * (1 - ease(P.M.market[0] + 96, P.M.market[0] + 142, m)); // how much of a market place
  const level = (P, X, side) => (side === VAL ? 16 + 24 * place(P, P.m(X)) : 15.5) / slant(X); // how far the ground is level, m from the road's edge
  // the churchyard: a level piece above the road, on the outside of the last bend
  const yard = memo(60, (st) => { const V = coves.get(st), [x0, x1] = V.span, c = V.at.turn, X = V.flip ? c[1] - 2 : c[0] + 2; return { X: x0 + X, Y: null, st, x1 }; });
  const yardAt = (P, X) => { const y = yard(P.st); y.Y ??= roadY(Math.round(y.X)) + 1.15; return { w: 1 - ease(17, 27, Math.abs(X - y.X)), Y: y.Y }; };
  const low = (g) => 1 - ease(8, 19, g); // 1 by the water: a wall along it; 0 up the hill: a red cliff
  const bank = (P, X) => { const g = rY(X), k = low(g); return { k, E: Math.max(mix(86, 50, k) + mix(5, 1, k) * n1('markCoast', X, 15) + mix(2.5, 0, k) * n1('markCoast2', X, 4), level(P, X, VAL) + 9), Y: mix(8.5 + 1.8 * n1('markEdge', X, 13), 2.15, k), g }; };

  const NEARS = [O0, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], HILL = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1, Q = side === MTN ? [...NEARS.map((o) => [o, moor.spot(i, MTN, o)]), ...HILL.map((d) => [20 + d, moor.at(i, d)])] : SEAS.map((o) => [o, sec(i, VAL, o)]); while (Q.length < Math.max(NV, NM)) Q.push(Q.at(-1)); return Q; });
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  function col0(i, side) {
    const h = hold(i); if (h <= 0) return plain(i * 2 + (side > 0 ? 1 : 0)); const P = planAt(i), g = roadY(i), C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); }, lv = level(P, i, side);
    C.push([O0, sec(i, side, O0)]); put(2.75, g + 0.17);
    for (let q = 1; q <= 8; q++) put(mix(2.75, lv, q / 8), g + 0.17 + 0.02 * q);
    if (side === VAL) {
      const e = bank(P, i), y0 = g + 0.33; for (let q = 1; q <= 8; q++) { const t = q / 8; put(mix(lv, e.E, t), mix(y0, e.Y, 0.55 * t + 0.45 * ease(0, 1, t)) + (q < 8 ? (1 - e.k) * 0.8 * n2('markLump', i * DS, q * 9, 13, 11) : 0)); }
      const j = (r) => (1 - e.k) * 2 * n2('markJut', i + r * 3.1, r * 5.3, 3.2, 1); put(e.E + mix(3 + j(1), 0.08, e.k), mix(e.Y * 0.62, -0.2, e.k)); put(e.E + mix(6.5 + j(2), 0.14, e.k), mix(0.7, -0.9, e.k)); put(e.E + 13, -0.95); put(e.E + 30, -2.5); put(e.E + 60, -5); while (C.length < NV) C.push(C.at(-1));
    } else {
      const e = moor.at(i, 140), far = real(e), y0 = g + 0.33, O = [21, 27, 34, 42, 51, 61, 72, 84, 97, 111, 126, 143], y51 = y0 + 0.13 * (51 - lv), Q = yardAt(P, i);
      for (const [q, o] of O.entries()) put(o, o <= 51 ? y0 + 0.13 * (o - lv) + 0.3 * n2('markGarden', i * DS, o, 14, 9) : mix(y51, far, 0.55 * ((o - 51) / 109) + 0.45 * ease(51, 160, o)) + 1.7 * n2('markHill', i, o, 19, 21) * clamp((q - 3) / 3) * clamp((160 - o) / 40));
      if (Q.w > 0) for (const p of C.slice(2)) { const u = 1 - ease(44, 60, p[0]); if (u > 0) p[1][1] = drop(mix(real(p[1]), Q.Y, u * Q.w), p[1][2]); }
      while (C.length < NM - 1) C.push(C.at(-1)); C.push([160, e]);
    }
    if (C.length !== (side === VAL ? NV : NM)) throw new Error(`market rows ${C.length}`);
    if (h >= 1) return C; const Q = plain(i * 2 + (side > 0 ? 1 : 0)); return C.map((p, q) => [mix(Q[q][0], p[0], h), p[1].map((v, n) => mix(Q[q][1][n], v, h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const on = (c) => { const C = col(c, side); if (o < C[0][0] || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); }, A = on(a), B = t > 1e-6 ? on(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = 4; k < C.length; k++) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; };
  const walled = (i) => { const P = planAt(i); return !!P && hold(i) > 0.99 && low(roadY(i)) > 0.95; };
  const along = (P, z) => { let lo = P.a, hi = P.b - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S(m).z <= z) lo = m; else hi = m; } return lo + clamp((z - S(lo).z) / Math.max(0.01, S(hi).z - S(lo).z)); };
  // The land's real height at a point of the plan: { Y, X, side, o } or null (on the road, or off the net).
  function find(P, x, z) { const X = along(P, z), side = x > lerp((i) => S(i).x, X) ? VAL : MTN; let a = O0, b = 160; for (let n = 0; n < 22; n++) { const m = (a + b) / 2, p = at(X, side, m); if (!p || (side > 0 ? p[0] > x : p[0] < x)) b = m; else a = m; } const o = (a + b) / 2, p = at(X, side, o); return p && Math.abs(p[0] - x) < 1 ? { Y: real(p), X, side, o } : null; }

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('markHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('markTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const built = (P, m, side = MTN) => (side === VAL ? ease(P.M.gate[1] - 6, P.M.gate[1] + 6, m) : ease(P.M.way[1] - 14, P.M.way[1] + 4, m)) * (1 - ease(P.M.turn[0] - 26, P.M.turn[0] - 8, m)); // 1 where the fronts are shoulder to shoulder
  function hue(P, i, side, r, p, fl, id, o) {
    const q = id % 5e5, m = P.m(i + 0.5), Y = real(p), b = built(P, m, side), plot = Math.floor(m / 7.3), hp = (n) => hash(ch('markPlot'), plot * 2 + (side > 0 ? 1 : 0), n + Math.floor(o / 9));
    if (side === VAL) {
      if (r >= 18) { if (Y < 0.2 || r >= 20) return tint(MUD, id, 1, 0.08); return bank(P, i).k > 0.5 ? tint(WALL, id, 2, 0.12) : r === 19 && Y < 1.6 ? tint(WET, id, 3, 0.12) : tint(RED, Math.floor(Y / 1.6 + 0.4 * n1('markBed', p[2], 9)), 4, 0.05).multiplyScalar(0.95 + 0.1 * hash(ch('markBit'), id, 5)); }
      if (r < 10 && o + HALF < front(P, m, VAL) + 1 && b > 0.3) return tint(SETT, q, 6, 0.06); // the market place, and the foot of the fronts
      if (fl < 0.66) return tint(RED, id, 4, 0.1);
    } else if (r < 2 && b > 0.3) return tint(SETT, q, 6, 0.06);
    if (r < 10 && b > 0.5) return hash(ch('markPlot'), plot, side + 7) < 0.6 ? tint(YARD, q, 7, 0.06) : tint(FLAG, q, 8, 0.06);
    if (o < 52 && b > 0.2) return hp(1) < 0.16 ? tint(SOIL, q, 9, 0.1) : straw(tint(LAWN, plot * 8 + Math.floor(o / 9), 10, 0.1).multiplyScalar(0.97 + 0.06 * hash(ch('markBit'), q, 11)));
    const f = Math.floor((i + 0.25 * o) / 34) * 3 + Math.floor((o - 52) / 42); return straw(tint(FIELD, f, 12, 0.08).multiplyScalar(0.96 + 0.08 * hash(ch('markBit'), q, 13)));
  }

  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i);
      for (const side of [MTN, VAL]) { const rows = side === VAL ? NV : NM, end = side === MTN ? rows - 2 : rows - 1;
        for (let j = i; j < i + CELL; j++) { const A = col(j, side), B = col(j + 1, side); for (let r = 0; r < end; r++) {
          if (A[r] === A[r + 1] && B[r] === B[r + 1]) continue; const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], id = j * 64 + r + (side > 0 ? 9e6 : 0), om = (A[r][0] + A[r + 1][0]) / 2;
          const put = (x, y, z, n) => { if (x === z || y === z || x === y) return; const c = [0, 1, 2].map((k) => (x[k] + y[k] + z[k]) / 3); T.tri(x, y, z, hue(P, j, side, r, c, flatOf(x, y, z), id + n, om)); };
          if ((j + r) & 1) { put(a, d, e, 0); put(a, e, b, 5e5); } else { put(a, d, b, 0); put(d, e, b, 5e5); } } }
        if (side === MTN) { const A = Array.from({ length: CELL + 1 }, (_, n) => [i + n, col(i + n, side)[rows - 2][1]]), B = [i, i + CELL].map((j) => [j, col(j, side)[rows - 1][1]]); let a = 0, b = 0; while (a < A.length - 1 || b < 1) { const go = b >= 1 || (a < A.length - 1 && A[a + 1][0] + A[a][0] <= B[1][0] + B[0][0]), t = go ? [A[a], A[a + 1], B[b]] : [A[a], B[b + 1], B[b]], c = [0, 1, 2].map((k) => (t[0][1][k] + t[1][1][k] + t[2][1][k]) / 3); T.tri(t[0][1], t[1][1], t[2][1], hue(P, i + 2, side, rows - 2, c, 1, i * 64 + 63, 150)); if (go) a++; else b++; } }
      }
      if ((i / CELL) % 2 === 1) yield;
    }
  }

  // ---- the plan of what stands here ----
  const hits = (a, b, by = 0) => { a = a.foot ?? a; b = b.foot ?? b; for (const [p, q] of [[a, b], [b, a]]) for (const [ax, h] of [[p.t, p.W / 2], [p.n, p.D / 2]]) { const d = Math.abs((q.x - p.x) * ax[0] + (q.z - p.z) * ax[1]), e = Math.abs(q.t[0] * ax[0] + q.t[1] * ax[1]) * q.W / 2 + Math.abs(q.n[0] * ax[0] + q.n[1] * ax[1]) * q.D / 2; if (d > h + e + by) return false; } return true; };
  const spot = (s, u, w) => [s.x + s.t[0] * u + s.n[0] * w, s.z + s.t[1] * u + s.n[1] * w];
  const plans = memo(60, (st) => ({ st })), layout = (P) => { const M = plans(P.st); M.job ??= laying(P, M); while (!M.done) M.job.next(); return M; };
  function* ready(i0, i1) { for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (!P) continue; const M = plans(P.st); M.job ??= laying(P, M); while (!M.done) { M.job.next(); if (!M.done) yield; } } }
  // A point off the road: X along, f m from its middle.
  const off = (X, side, f) => { const a = Math.floor(X + 1e-9), t = X - a, p = S(a), q = S(a + 1), h = mix(p.h, q.h, t); return [mix(p.x, q.x, t) + side * Math.cos(h) * f, mix(p.z, q.z, t) - side * Math.sin(h) * f, h]; };
  function* laying(P, M) {
    const H = [], M0 = P.M, R = (k) => (n) => hash(ch('markHouse'), P.st * 4096 + k, n); let K = 0;
    const clearRoad = (s, by) => { const e = s.foot ?? s; for (const [u, w] of [[-1, 1], [1, 1], [-1, -1], [1, -1], [0, 1], [0, -1]]) { const [x, z] = spot(e, u * e.W / 2, w * e.D / 2), c = Math.round(along(P, z)); for (let j = c - 16; j <= c + 16; j++) if (Math.hypot(x - S(j).x, z - S(j).z) < HALF + by) return false; } return true; };
    // A plot: the middle of its front at m along the town, f m from the road's middle. n: out of its front, t: to the right seen from the house's own eyes… (as cove.js)
    function lot(m, side, f, W, D, o = {}) {
      const X = P.X(m); if (X < P.a + 4 || X > P.b - 5) return null; const [px, pz, h] = off(X, side, f), turn = o.turn ?? 0, hd = h + turn, n = [-side * Math.cos(hd), side * Math.sin(hd)], s = { m, X, side, f, W, D, n, t: [n[1], -n[0]], x: px - n[0] * D / 2, z: pz - n[1] * D / 2, k: K, ...o };
      if (o.extra) { const e = o.extra; s.foot = { t: s.t, n: s.n, W: W + (e.w ?? 0), D: D + (e.f ?? 0) + (e.b ?? 0), x: s.x + s.n[0] * ((e.f ?? 0) - (e.b ?? 0)) / 2, z: s.z + s.n[1] * ((e.f ?? 0) - (e.b ?? 0)) / 2 }; }
      if (!clearRoad(s, o.by ?? 1.55) || H.some((q) => hits(s, q, o.gap ?? -0.03))) return null;
      const Y = (u, w) => find(P, ...spot(s, u, w))?.Y ?? null, a = W / 2, b = D / 2, G = [Y(-a, -b), Y(a, -b), Y(a, b), Y(-a, b)], F = Y(0, b); if ([...G, F].includes(null) || Math.min(...G) < 1.6) return null;
      s.lo = Math.min(...G, F); s.hi = Math.max(G[2], G[3], F); if (Math.max(...G) - s.lo > (o.steep ?? 3.4)) return null; s.Y = (o.sit ?? 0.1) + s.hi; s.g = G.map((y) => y - s.Y); s.gf = F - s.Y; return s;
    }
    const keep = (s) => { if (s) { H.push(s); K++; } return s; }, slope = (m, side) => Math.atan2(front(P, m + 2, side) - front(P, m - 2, side), 4) * side * P.u, force = (ms, ...a) => { for (const d of ms) { const s = lot(a[0] + d, ...a.slice(1)); if (s) return keep(s); } return null; }, NEAR = [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6, 8, -8];
    // the big ones
    const mk = M0.market[0]; M.hall = force(NEAR, mk + 32, VAL, 8.4, 16.4, 8.6, { kind: 'hall', sit: 0.02, gap: 0.5 }); M.inn = force(NEAR, mk + 34, MTN, 7.2, 14.4, 11, { kind: 'inn' });
    M.gate = force(NEAR, (M0.gate[0] + M0.gate[1]) / 2, MTN, 8.4, 6.4, 11.5, { kind: 'gate', sit: 0.02, turn: Math.PI / 2 * 0, by: 2.2 });
    const c = P.m(yard(P.st).X); M.church = force(NEAR, c, MTN, 17, 13, 27, { kind: 'church', by: 6, extra: { w: 8, b: 3 }, steep: 6 });
    M.cross = force(NEAR, mk + 12, VAL, 15, 4, 4, { kind: 'cross', sit: 0.02, gap: 1 });
    M.alms = force(NEAR, 46, MTN, 11.5, 27, 7.4, { kind: 'alms' }); M.corner = force(NEAR, (M0.mid[0] + M0.mid[1]) / 2 + 2, MTN, front(P, M0.mid[0] + 12, MTN), 9, 9.5, { kind: 'house', N: 3, corner: true, style: 'box', seed: 0.31 }); yield;
    // alleys: kept open (a plot nothing is built on, but its paving, its lamp)
    for (const [m, side, w] of [[mk + 150, VAL, 2.8], [M0.lower[0] + 74, VAL, 3], [M0.lower[0] + 40, MTN, 2.6], [M0.top[0] + 46, VAL, 2.8], [M0.top[0] + 84, MTN, 3], [mk + 88, MTN, 2.7]]) force(NEAR, m, side, front(P, m, side) - 0.2, w, 17, { kind: 'alley', sit: 0, gap: 0.01, steep: 9 });
    // the fronts, shoulder to shoulder
    const kinds = []; // (what the last few were: neighbours always differ)
    function* fronts(from, to, side, dens = 1, D0 = 9.4) {
      let m = from; for (let t = 0; t < 420 && m < to; t++) { if (t % 7 === 6) yield; const r = R(3000 + t + (side > 0 ? 1000 : 0) + Math.round(from) * 7), W = 4.8 + 4.2 * r(0) ** 1.2 + (r(1) < 0.14 ? 3 : 0), X = P.X(m), k = S(Math.round(X)).k; if (r(2) > dens) { m += W; continue; }
        const f = front(P, m + W / 2, side), q = Math.max(0.55, 1 - side * k * f), run = (W / q) / 2, c = m + run + 0.01, round = Math.abs(k) > 0.012, D = Math.min(D0 + 2.4 * r(3), side * k > 0.012 ? 6.6 : 99), inPlace = place(P, m) > 0.3 && Math.abs(c - mk) < 170;
        const s = lot(c, side, front(P, c, side), W, D, { kind: 'house', turn: slope(c, side), sit: 0.06 + 0.16 * r(4), seed: r(5), N: r(6) < (inPlace || round ? 0.66 : 0.42) ? 3 : 2, row: true });
        if (s) { keep(s); m = c + run + 0.02; } else m += 0.35; }
    }
    yield* fronts(M0.close[0] - 4, M0.turn[0] - 24, MTN); yield* fronts(M0.close[0] - 2, M0.turn[0] + 6, VAL);
    // and standing apart at either end, behind their garden walls
    yield* fronts(66, M0.gate[0] - 6, MTN, 0.5, 7.4); yield* fronts(16, M0.gate[0] + 10, VAL, 0.5, 7.4); yield* fronts(M0.turn[1] + 14, M0.out[1] - 40, VAL, 0.42, 7.4); yield* fronts(M0.turn[1] + 4, M0.out[1] - 36, MTN, 0.4, 7.4);
    // a second row behind, along lanes of its own
    for (const [side, f0, a, b] of [[MTN, 26, M0.close[0], M0.turn[0] - 36], [VAL, 25, M0.lower[0] + 10, M0.church[1]], [MTN, 44, M0.pinch[1], M0.top[0] + 60]]) { let m = a; for (let t = 0; t < 130 && m < b; t++) { if (t % 6 === 5) yield; const r = R(6000 + t + f0 * 131 + (side > 0 ? 500 : 0)), W = 5.4 + 4 * r(0); if (r(1) < 0.22) { m += W; continue; } const s = lot(m + W / 2, side, f0 + 3 * r(2), W, 6.4 + 1.6 * r(3), { kind: 'house', back: true, N: 2, turn: 0.16 * (r(4) - 0.5) + (r(5) < 0.25 ? Math.PI / 2 : 0), seed: r(6), gap: 0.6, sit: 0.1, steep: 2.6 }); if (s) { keep(s); m += W + 0.8 + 5 * r(7) ** 2; } else m += 1; } }
    // what stands about in the market place and at the pinch
    const put = (kind, m, side, f, W, D, o = {}) => keep(lot(m, side, f, W, D, { kind, thing: true, sit: 0, gap: 0.25, by: 0.5, ...o })), rt = R(9000);
    for (let k = 0; k < 5; k++) put('stall', mk + 46 + k * 4.3, VAL, 8.1, 3.1, 2.3); for (let k = 0; k < 3; k++) put('stall', mk + 47 + k * 4.4, VAL, 13.2, 3.1, 2.3, { turn: k === 1 ? Math.PI : 0 });
    for (let k = 0; k < 6; k++) if (rt(k) < 0.85) put('car', mk + 72 + k * 6.1, VAL, 7.5 + 0.12 * rt(k + 10), 4.7, 2, { nose: (rt(k + 20) < 0.5 ? 1 : -1) * Math.PI / 2 }); for (let k = 0; k < 3; k++) if (rt(k + 30) < 0.8) put('car', mk + 27 + k * 3.1, VAL, 18.4, 2.1, 4.7, { nose: rt(k + 40) < 0.5 ? 0 : Math.PI, gap: 0.3 });
    put('phone', mk + 5, VAL, 9.4, 1.15, 1.15); put('pillar', mk + 7.4, VAL, 9.4, 0.6, 0.6); put('pump', mk + 20, VAL, 10.5, 2.1, 1.3); for (const [m, f] of [[mk + 16, 19.5], [mk + 10, 20], [mk + 43, 9]]) put('bench', m, VAL, f, 1.9, 0.8); for (const [m, f] of [[mk + 9, 9], [mk + 42, 8], [mk + 68, 8.2]]) put('column', m, VAL, f, 0.6, 0.6);
    for (const [m, f] of [[mk + 3, 8.6], [mk + 14, 8.6], [mk + 18, 8.6], [mk + 45, 17], [mk + 66, 9.5], [mk + 67.4, 9.5]]) put('tub', m, VAL, f, 1, 1); for (const side of [MTN, VAL]) for (let m = M0.pinch[0] + 4; m < M0.pinch[1] - 3; m += 3.4) put('bollard', m, side, 5.62, 0.22, 0.22, { by: 1.05, gap: 0 }); for (const [m, side, f] of [[(M0.bend1[0] + M0.bend1[1]) / 2, VAL, 7.6], [(M0.bend2[0] + M0.bend2[1]) / 2, MTN, 7.6]]) { put('bench', m, side, f, 1.9, 0.8, { gap: 0.1 }); put('tub', m - 2.2, side, f, 1, 1, { gap: 0.1 }); put('tub', m + 2.2, side, f, 1, 1, { gap: 0.1 }); }
    if (M.church) M.church.path = roadY(Math.round(M.church.X)) + 0.17; yield;
    // who is next to whom along the fronts, and the gaps between them
    const line = [MTN, VAL].map((side) => H.filter((s) => s.side === side && !s.back && ['house', 'inn', 'alley', 'gate', 'alms'].includes(s.kind)).sort((a, b) => a.m - b.m)); M.gaps = []; void kinds;
    for (const L of line) for (let k = 0; k < L.length; k++) { const s = L[k], up = L[k + 1], e = P.u * s.side > 0 ? 1 : -1; if (!up) continue; // (e: which end of s, along t, lies up the town)
      const e2 = -e, A = spot(s, e * s.W / 2, s.D / 2), B = spot(up, e2 * up.W / 2, up.D / 2), g = Math.hypot(A[0] - B[0], A[1] - B[1]); const shut = g < 0.9 && ![s.kind, up.kind].some((k) => k === 'alley' || k === 'gate'); (s.next ??= {})[e] = shut ? up : null; (up.next ??= {})[e2] = shut ? s : null; if (g > 0.12 && g < 9 && s.kind !== 'alley' && up.kind !== 'alley' && s.kind !== 'gate' && up.kind !== 'gate') M.gaps.push({ A, B, g, X: (s.X + up.X) / 2, Y: [s.Y + s.g[e > 0 ? 2 : 3], up.Y + up.g[e2 > 0 ? 2 : 3]], s, up }); }
    // what each looks like: gables come in twos and threes, black timber never thrice running, no two shop fronts of one colour side by side
    const pk = (Q, q) => Q[Math.min(Q.length - 1, Math.floor(q * Q.length))], names = []; for (const L of line) { let run = 0, black = 0, flatRun = 0, was = {}; const hs = L.filter((s) => s.kind === 'house');
      for (const s of hs) { const r = R(30000 + s.k), out = built(P, s.m) < 0.5, inn = place(P, s.m) > 0.4, lean = 0.011 * n1('markLean', s.m, 34) * (r(20) < 0.12 ? 1.7 : 1); let style;
        if (s.corner) style = 'twin'; else if (out) style = r(0) < 0.75 ? 'low' : 'box'; else if (run > 0) { style = s.W > 7.4 ? 'twin' : 'gable'; run--; } else { const q = r(0); style = q < 0.17 && !flatRun && s.W > 5.4 ? (r(1) < 0.68 ? 'brick' : 'stucco') : q < 0.46 ? (s.W > 7.2 ? 'twin' : 'gable') : q < 0.7 && s.W > 6.4 && !inn ? 'low' : 'box'; if (style === 'gable' && r(2) < 0.75) run = 1 + Math.floor(2.4 * r(3)); }
        flatRun = style === 'brick' || style === 'stucco' ? 2 : Math.max(0, flatRun - 1); let w = r(4) < 0.25 && black < 2 ? 4 + Math.floor(2 * r(5)) : Math.floor(4 * r(5)); black = w > 3 ? black + 1 : 0; let wall = w > 3 ? (r(6) < 0.6 ? PANELS[5] : PANELS[0]) : pk(PANELS, r(6)); if (wall === was.wall) wall = pk(PANELS, r(7)); let paint = pk(SHOPS, r(8)); if (paint === was.paint) paint = SHOPS[(SHOPS.indexOf(paint) + 3) % SHOPS.length];
        const fq = r(9), floor = out ? (fq < 0.5 ? 'white' : fq < 0.8 ? 'brick' : 'stone') : fq < (inn ? 0.72 : 0.5) ? 'shop' : fq < 0.67 ? 'white' : fq < 0.8 ? 'brick' : fq < 0.93 ? 'frame' : 'stone', pq = r(10);
        s.look = { style, wood: WOODS[w], wall, pat: pq < 0.46 ? 'square' : pq < 0.72 ? 'close' : pq < 0.9 ? 'cross' : 'herring', floor, jet: style === 'low' && r(11) < 0.6 ? 0 : 0.34 + 0.12 * r(12), tiles: pk(TILES, r(13) ** 1.4), brick: pk(BRICKS, r(14)), stucco: pk([0xe9e0cb, 0xd8cdb4, 0xcfd3cc, 0xe6cfae], r(14)), paint, lean: s.corner || style === 'brick' || style === 'stucco' ? 0 : lean, brace: r(15) < 0.5 ? 1 : r(15) < 0.8 ? 2 : 0, white: r(16) < 0.22, oriel: r(17) < 0.3, flowers: r(18) < 0.3, glassy: r(19) < 0.35, off: r(21) < 0.5 ? 0 : 1, carve: r(22) < 0.6, dorm: style === 'low' ? 1 + (s.W > 7.6 ? 1 : 0) : style === 'box' && r(23) < 0.45 ? 1 + (s.W > 7 ? 1 : 0) : 0, stack: r(24) < 0.62 ? (r(25) < 0.5 ? -1 : 1) : 0, board: r(26) < 0.18 ? 0xe9e4d6 : undefined };
        if (floor === 'shop') { const p = SHOPS.indexOf(paint), c = (names[p] = (names[p] ?? (((P.st * 7 + p) % 4) + 4) % 4) + 1); s.look.name = p + 8 * (c % 4); }
        if (style === 'low') s.N = 2; if (inn && style !== 'low') s.N = 3; if (style === 'brick' || style === 'stucco') s.N = 3.3; was = s.look; } }
    for (const s of H) if (s.kind === 'house' && s.back) { const r = R(30000 + s.k); s.look = { style: r(0) < 0.4 ? 'brick' : 'box', wood: WOODS[Math.floor(6 * r(1))], wall: pk(PANELS, r(2)), brick: pk(BRICKS, r(3)), tiles: pk(TILES, r(4)) }; }
    for (const s of H) if (s.next) for (const g of [-1, 1]) { const o = s.next[g]; if (o?.look && s.look && s.Y + s.N * 2.4 > o.Y + o.N * 2.4 + 1.1) (s.taller ??= {})[g] = true; }
    for (const L of line) { let last = -99; for (const s of L) if (['house', 'inn'].includes(s.kind) && s.m - last > 19 + (last < 0 && s.side > 0 ? -90 : 0) && s.m > M0.close[0] - 4 && s.m < M0.turn[0] + 8) { if (last < 0 && s.side > 0 && s.m < M0.close[0] + 9) continue; s.lamp = true; last = s.m; } }
    M.lots = H; M.done = true;
  }
  function near(i0, i1) { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out].map((P) => ({ P, ...layout(P) })); }
  const clear = (P, x, z, r) => { const s = { x, z, t: [1, 0], n: [0, 1], W: r * 2, D: r * 2 }; return !layout(P).lots.some((q) => hits(s, q)); };
  // Orchards at both ends, a fruit tree in a garden here and there, yews by the church, oaks and field hedges up the hill.
  const GREEN = [0x4f7038, 0x5b7c3e, 0x466636, 0x688544];
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i - 5) || !own(i + 5) || hold(i) < 0.6) continue; const P = plan(i), m = P.m(i);
      for (const side of [MTN, VAL]) { const b = built(P, m, side), h = (n) => hash(ch('markTree'), i * 2 + (side > 0 ? 1 : 0), n), put = (X, o, kind, z, zy, r, hex = GREEN[Math.floor(h(9) * 4)], mh = 0.9) => { const p = at(X, side, o); if (!p || real(p) < 3 || !clear(P, p[0], p[2], r) || (side === VAL && o > bank(P, i).E - 4)) return null; return { kind, q: h(8), p, yaw: h(7) * 6.28, z, zy, hex, mh }; }, X = i + h(0) * 0.8; let t = null;
        if (b < 0.5 && i % 3 === 0 && !(side === MTN && yardAt(P, i).w > 0.05)) for (const [q, o] of [9.5, 16, 22.5, 29, 35.5].entries()) if (hash(ch('markOrch'), i * 2 + (side > 0 ? 1 : 0), q) < 0.55) { const z = 0.62 + 0.24 * hash(ch('markOrch'), i, q + 9); t = put(i + (q % 2) * 1.4, o, 'smallCherry', z, z * 0.95, 1.9, GREEN[(q + i) % 4]); if (t) yield t; }
        if (b >= 0.5 && h(1) < (side === MTN ? 0.2 : 0.12)) { const z = 0.6 + 0.4 * h(2); t = put(X, (side === MTN ? 19 : 18) + 30 * h(3), h(4) < 0.6 ? 'smallCherry' : 'plain', h(4) < 0.6 ? z : z * 0.75, h(4) < 0.6 ? z : z * 0.8, 3 * z); if (t) yield t; }
        if (side === MTN) { const y = yardAt(P, i); if (y.w > 0.7 && h(5) < 0.24) { t = put(X, 7 + 34 * h(6), 'yew', 0.8 + 0.4 * h(2), 0.85 + 0.4 * h(3), 2.6, 0x2a4230, -1); if (t) yield t; } if (h(10) < 0.13) { t = put(X, 56 + 80 * h(11), 'oak', 0.75 + 0.4 * h(2), 0.75 + 0.35 * h(3), 5, GREEN[Math.floor(h(12) * 4)], 0.86); if (t) yield t; } } } }
  }
  // Runs of clipped hedge { p, n, w }: along the backs of the gardens, between them, between the fields.
  function* hedges(i0, i1) {
    const w = (a, b) => hash(ch('markHedge'), a, b); for (const [side, o, a, b] of [[MTN, 53, 0.02, 1.1], [MTN, 98, 0, 1.1], [VAL, 4.6, 0, 0.3], [MTN, 4.6, 0, 0.3]]) { let run = []; for (let i = i0; i <= i1; i++) { const P = own(i) && own(i - 1) && hold(i) > 0.7 ? plan(i) : null, m = P ? P.m(i) : 0, q = P && !(o < 5 && ((side === MTN && yardAt(P, i).w > 0.02) || (layout(P).alms && side === MTN && Math.abs(m - layout(P).alms.m) < 15))) ? built(P, m, side) : -1, p = P && q >= a - (a ? 0 : 1e-9) && q < b && w(Math.floor(i / 7), o) < 0.86 ? at(i, side, o) : null; if (p && clear(P, p[0], p[2], 1.7)) run.push({ p, n: [Math.cos(S(i).h), -Math.sin(S(i).h)], w: w(i, o + side) }); else { if (run.length > 2) yield run; run = []; } } if (run.length > 2) yield run; }
    for (let i = Math.ceil(i0 / 8) * 8; i < i1; i += 8) { const P = own(i) && hold(i) > 0.9 ? plan(i) : null; if (!P || built(P, P.m(i)) < 0.8) continue; for (const [side, a, b] of [[MTN, 20, 52], [VAL, 19, 36], [MTN, 54, 97]]) { if (side === VAL && built(P, P.m(i), VAL) < 0.8) continue; if (a === 54 && i % 24) continue; let run = []; for (let o = a; o <= b; o += 2) { const p = at(i, side, o); if (p && real(p) > 3 && clear(P, p[0], p[2], 0.8) && !(side === MTN && yardAt(P, i).w > 0.1 && o < 50) && !(side === VAL && o > bank(P, i).E - 3)) { const d = S(i).h; run.push({ p, n: [Math.sin(d) * side, Math.cos(d) * side], w: w(i, o) }); } else { if (run.length > 2) yield run; run = []; } } if (run.length > 2) yield run; } }
  }
  function* dress(i0, i1) { yield* ready(i0, i1); }
  const marks = (a, b) => near(a, b).map(({ P, lots, gaps }) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, at: Object.fromEntries(Object.entries(P.M).map(([k, [p, q]]) => [k, [P.X(p) * DS, P.X(q) * DS].map(Math.round)])), lots: lots.length, kinds: lots.reduce((m, s) => ({ ...m, [s.back ? 'back' : s.kind]: (m[s.back ? 'back' : s.kind] ?? 0) + 1 }), {}), gaps: gaps.length }));
  return { ready, own, ground, edge, walled, top, at, find, along, plan, near, layout, clear, hold, build, trees, hedges, dress, marks, real, roadY, drop, front, place, built, off, spot, yardAt, bank, level };
}
