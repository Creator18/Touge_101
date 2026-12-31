import * as THREE from 'three';
import { straw } from './coast.js';
import { Cache } from './memory.js';

// England's mill valley (design/zones/mill-valley.md): the road along a narrow gritstone valley. Up the hill's side streets
// of soot-dark terraces stand one over the other on their retaining walls; on the sea's side, below the road, a canal
// climbs by locks, mills straight out of the water beyond it, and a wooded ridge shuts the sea out but for one gap.
//
//   const mill = createMill({ … });
//   mill.own(i)                 is the land over i … i + 1 drawn here, both sides, from 2.4 m out?
//   mill.ground(i, side, o)     its height there (null: not here). o: m from the road's edge
//   mill.edge(i)                how far out the sea begins (null: not here)
//   mill.top(i)                 the hill's height behind (moor.js)
//   mill.plan(i)                all of one valley, laid out: { a, b, locks, blocks, lots, viaduct, gap, stacks, houses, … }
//   yield* mill.build(i0, i1, T), mill.water(i0, i1), mill.trees(i0, i1), mill.footprints(i0, i1), mill.marks(i0, i1)
//
// X, i: samples along the road. Y: real metres above the sea, once lift() is done with it. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, HOLD = 12, EDGE = 0.03, LOCK = 6, LOW = 1.65; // (LOCK: half a lock's length, in samples)
const NEAR_BANK = 7.5, FAR_BANK = 18.5, GATE = [10.7, 15.0]; // (the canal's edges, m from the road's; a lock's)
export const TIER = [12.5, 27.5, 42.5], STEP = [5.4, 5.3, 5.4]; // (the retaining walls up the hill: how far out, how high)
const GRIT = [0x7a7260, 0x857c69, 0x6f6857, 0x6d6250], SOOT = [0x5d5548, 0x665d4e, 0x564f44], GRASS = [0x66853c, 0x739145, 0x5c7a38, 0x809a4e], WOOD = [0x566e38, 0x4f6533, 0x617a3f, 0x6d7440];
const SETT = [0x77736a, 0x6e6a62, 0x807b70], PATH = [0x9a917c, 0x908772, 0xa39a85], FLAG = [0xa7a196, 0x9b9589, 0xb0aa9e], WET = [0x4c4a3f, 0x454338, 0x55533f], ROCK = [0x6f6857, 0x7a7260, 0x625c4e];

export function createMill({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const real = (p) => liftY(p[1], p[2]) - SEA;
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) { const i = q * CELL + n; if (regionW(i, 'mill') < 0.999 || S(i).tun >= 0 || ravine(i) > 0) return false; } return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA), rY = (X) => lerp(roadY, X);

  // ---- the lie of one valley ----
  const plans = new Cache();
  function plan(i) {
    if (!own(i)) return null;
    const st = S(i).st; let P = plans.get(st); if (P) return P;
    let a = Math.floor(i / CELL) * CELL, b = a + CELL; while (own(a - CELL)) a -= CELL; while (own(b)) b += CELL;
    P = layout(a, b, st); if (plans.size > 60) plans.clear(); plans.set(st, P); return P;
  }
  const turn = (X, w) => { let lo = 9, hi = -9; for (let q = -w; q <= w; q += 2) { const h = S(Math.round(X + q)).h; lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo; }; // (how much the road turns within w samples of X)
  function layout(a, b, st) {
    const h = (n, k = 0) => hash(ch('mill'), st * 64 + n, k), L = b - a, P = { a, b, st, locks: [], blocks: [], lots: [], houses: [], stacks: [], boats: [], hangs: [], climbs: [] };
    P.c0 = a + 26; P.c1 = b - 26; // the canal: from one low arch to another
    // levels: a length of water keeps its height till the road has left it, then a lock
    const mean = (X, n) => { let s = 0, m = 0; for (let q = 0; q <= n; q += 4) { s += roadY(Math.min(b, Math.round(X + q))); m++; } return s / m - LOW; };
    let W = mean(P.c0, 40), last = P.c0; const seg = [{ x0: P.c0, x1: P.c1, W }];
    for (let X = P.c0 + 16; X < P.c1 - 20; X++) { if (X - last < 24) continue; const off = mean(X + 6, 30) - W, now = roadY(X + 10) - LOW - W; if (Math.abs(off) < 1.5 && Math.abs(now) < 1.35) continue; const s = Math.abs(off) > 0.6 ? off : now, up = Math.sign(s) * clamp(Math.abs(s), 1.7, 3); W += up; P.locks.push({ X: X + LOCK, up, lo: up > 0 ? W - up : W, hi: up > 0 ? W : W - up, full: h(1, P.locks.length) < 0.4 }); seg.at(-1).x1 = X + LOCK; seg.push({ x0: X + LOCK, x1: P.c1, W }); last = X + 2 * LOCK; X = last; }
    P.seg = seg;
    const inLock = (X, m = 3) => P.locks.some((l) => Math.abs(X - l.X) < LOCK + m);
    const best = (from, to, cost) => { let q = null, c = 1e9; for (let X = Math.round(from); X <= to; X += 2) { const v = cost(X); if (v < c) { c = v; q = X; } } return { X: q, c }; };
    // the viaduct, where the road runs straight and nearly along the coast's line
    const v = best(a + L * 0.42, a + L * 0.86, (X) => Math.abs(S(X).h) * 2 + turn(X, 12) * 3 + (inLock(X, 6) ? 1 : 0) + 0.1 * h(3, X)); P.viaduct = L > 260 && v.c < 1.5 ? { X: v.X } : null;
    const offV = (X, m) => !P.viaduct || Math.abs(X - P.viaduct.X) > m;
    // the big mill, along the straightest length of water
    const W0 = [22, 24, 26][Math.floor(h(4) * 3)] * 2.8, m = best(a + L * 0.16, a + L * 0.84, (X) => turn(X, W0 / DS / 2 + 4) * 4 + 0.6 * Math.abs(S(X).h) + (offV(X, W0 / DS / 2 + 16) ? 0 : 9)); P.big = m.c < 5 ? { X: m.X, W: W0 } : null;
    // the gap in the ridge
    const g = best(a + L * 0.25, a + L * 0.8, (X) => (offV(X, 48) ? 0 : 9) + (P.big && Math.abs(X - P.big.X) < W0 / DS / 2 + 34 ? 9 : 0) + h(5, X)); P.gap = g.c < 5 ? { X: g.X, w: 17 + 5 * h(6) } : null;
    // the hill's side: blocks of stacked streets, woods between
    for (let X = a + 30 + 14 * h(7), k = 0; X < b - 60; k++) { let len = 40 + 34 * h(8, k); const n = k === 0 ? 3 : [3, 2, 3, 1][Math.floor(h(9, k) * 4)]; let x1 = Math.min(b - 32, X + len); if (P.viaduct && x1 > P.viaduct.X - 11 && X < P.viaduct.X + 11) { if (P.viaduct.X - 11 - X > 28) x1 = P.viaduct.X - 11; else { X = P.viaduct.X + 11; k--; continue; } } if (x1 - X > 24) P.blocks.push({ x0: Math.round(X), x1: Math.round(x1), n, k, mill: P.blocks.length % 3 === 1 }); X = x1 + 14 + 26 * h(10, k); }
    // rows that climb: two of them face to face over a setted lane, straight up the hill from the road, in the woods between the blocks
    { const E = [{ x1: a + 14 }, ...P.blocks, { x0: b - 14 }]; for (let k = 0; k + 1 < E.length; k++) { const x0 = E[k].x1, x1 = E[k + 1].x0; if (x1 - x0 < 13 || h(12, k) > 0.8) continue; const X = Math.round((x0 + x1) / 2); if (offV(X, 12) && Math.abs(S(X).h) < 0.62) P.climbs.push({ X, side: MTN, o0: 9, n: 6 + Math.floor(4 * h(13, k)), k }); } }
    // across the water: streets hung on the ridge's own slope, facing the road, woods and climbing rows between
    const clearG = (x0, x1) => (!P.gap || x1 < P.gap.X - P.gap.w * 1.8 || x0 > P.gap.X + P.gap.w * 1.8) && (!P.viaduct || x1 < P.viaduct.X - 9 || x0 > P.viaduct.X + 9), steep = (x0, x1) => { for (let X = Math.round(x0); X <= x1; X += 3) if (Math.abs(S(X).h) > 0.8) return true; return false; }, bigAt = (x0, x1) => P.big && x1 > P.big.X - 6 && x0 < P.big.X + 6;
    for (let X = a + 46 + 10 * h(14), k = 0; X < b - 74; k++) { let len = 26 + 26 * h(15, k); while (len > 20 && !(clearG(X, X + len) && !bigAt(X, X + len) && !steep(X, X + len))) len -= 3; if (len <= 20) { X += 6; k--; continue; } P.hangs.push({ x0: Math.round(X), x1: Math.round(Math.min(X + len, b - 46)), n: h(16, k) < 0.65 ? 3 : 2, k }); X = P.hangs.at(-1).x1; const w = 15 + 18 * h(17, k), c = Math.round(X + w / 2); if (w > 17 && h(18, k) < 0.75 && clearG(c - 6, c + 6) && !bigAt(c - 6, c + 6) && !steep(c - 6, c + 6)) P.climbs.push({ X: c, side: VAL, o0: 50, n: 6 + Math.floor(3 * h(19, k)), k: 40 + k }); X += w; }
    P.hangs = P.hangs.filter((q) => q.x1 - q.x0 > 16); P.inLock = inLock; return P;
  }
  // The water's height over X; the towpath's (half a metre over it, a ramp below each lock); how much of a channel there is; the canal's edges.
  const water = (P, X) => { for (const s of P.seg) if (X <= s.x1) return s.W; return P.seg.at(-1).W; };
  const lockAt = (P, X) => P.locks.find((l) => Math.abs(X - l.X) <= LOCK + 1e-6);
  const tow = (P, X) => { let T = water(P, clamp(X, P.c0, P.c1)); for (const l of P.locks) { const d = (X - l.X) * Math.sign(l.up); if (d > -LOCK - 5 && d <= 0.001) T = mix(l.lo, l.hi, ease(-LOCK - 5, -LOCK, d)); } return T + 0.5; }; // (level along the lock, down to the lower water past its tail)
  const cut = (P, X) => X > P.c0 && X < P.c1;
  const banks = (P, X) => (lockAt(P, X) ? GATE : [NEAR_BANK, FAR_BANK]);
  const inGap = (P, X) => (P.gap ? 1 - ease(P.gap.w * 0.5, P.gap.w * 1.7, Math.abs(X - P.gap.X)) : 0);
  const ends = (P, X) => ease(8, 70, Math.min(X - P.a, P.b - X)); // (0 at the valley's ends … 1 well inside)
  const hangAt = (P, X) => P.hangs.find((q) => X > q.x0 && X < q.x1), climbAt = (P, X, side, m) => P.climbs.find((q) => q.side === side && Math.abs(X - q.X) < m);
  const HANG_O = [48, 48.3, 62, 62.3, 76, 76.3, 90], HANG_Y = [0.8, 5.2, 5.6, 11.1, 11.5, 17, 17.8]; // (its walls and streets: m out, m over the yards)
  const blockAt = (P, X) => P.blocks.find((q) => X > q.x0 && X < q.x1);
  const top = (i) => { const P = plan(i) ?? plan(i - 1); return P ? mix(14, 60 + 9 * n1('millTop', i, 90), ends(P, i)) : 14; };
  const away = memo(40000, (i) => { const P = own(i) ? plan(i) : null; return P && own(i - 1) ? Math.min(i - P.a, P.b - i) : 0; }), hold = (X) => ease(0, HOLD, lerp(away, X));

  // ---- a column of points: { o: m out, P: [x, y, z] } ----
  const NEARS = [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], HILL = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const O_M = [2.4, 2.9, 7, 12.5, 12.8, 18.5, 27.5, 27.8, 33.5, 42.5, 42.8, 50, 57, 64, 72, 80, 90, 100, 110, 122, 134, 146, 153, 160], R_M = O_M.length, R_V = 26;
  const plain = memo(6000, (key) => {
    const side = key & 1 ? VAL : MTN, i = key >> 1;
    if (side === MTN) return [...NEARS.map((o) => [o, moor.spot(i, MTN, o)]), ...HILL.map((d) => [20 + d, moor.at(i, d)])];
    const sec = section(i, VAL), b = base(i, VAL), Q = SEAS.map((o) => { let k = 1; while (k < sec.length - 1 && sec[k][0] < b + o) k++; const p = sec[k - 1], q = sec[k]; return [o, landPt(i, VAL, b + o, mix(p[1], q[1], clamp((b + o - p[0]) / Math.max(1e-6, q[0] - p[0]))))]; }); while (Q.length < R_V) Q.push(Q.at(-1)); return Q;
  });
  const plainAt = (X, side) => { const a = Math.floor(X + 1e-9), t = X - a, s = side > 0 ? 1 : 0, A = plain(a * 2 + s); if (t < 1e-6) return A; const B = plain(a * 2 + 2 + s); return A.map((p, k) => [p[0], p[1].map((v, n) => mix(v, B[k][1][n], t))]); };
  const joinAt = (X, side) => { const f = (i) => { const sec = section(i, side), b = base(i, side) + 2.4; let k = 1; while (k < sec.length - 1 && sec[k][0] < b) k++; const p = sec[k - 1], q = sec[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); }, a = Math.floor(X + 1e-9), t = X - a, A = f(a); if (t < 1e-6) return A; const B = f(a + 1); return A.map((v, n) => mix(v, B[n], t)); };
  const flat = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a, p = landPt(a, side, base(a, side) + o, 0); if (t > 1e-6) { const q = landPt(a + 1, side, base(a + 1, side) + o, 0); p[0] = mix(p[0], q[0], t); p[2] = mix(p[2], q[2], t); } return p; };
  const open = [[2.4, 0.17], [2.9, 0.5], [7, 1.5], [12.5, 2.7], [18.5, 4.3], [27.5, 6.7], [42.5, 10.4], [50, 12.6]], on = (T, o) => { let k = 1; while (k < T.length - 1 && T[k][0] < o) k++; const [a, b] = [T[k - 1], T[k]]; return mix(a[1], b[1], (o - a[0]) / (b[0] - a[0])); };
  const stacked = (n) => { const T = [[2.4, 0.17], [2.9, 0.2], [12.5, 0.26]]; let y = 0.26; for (let q = 0; q < n; q++) { y += STEP[q]; T.push([TIER[q] + 0.3, y]); if (q < n - 1) T.push([TIER[q] + 6, y + 0.12], [TIER[q + 1], y += 0.35]); } T.push([50, y + 0.44 * (50 - TIER[n - 1])]); return T; }, STACK = [1, 2, 3].map(stacked);
  const hillAt = (P, X, o) => { const q = blockAt(P, X); return q ? on(STACK[q.n - 1], o) : on(open, o) + (o > 3 ? 0.35 * n2('millBank', X, o, 9, 7) : 0); };
  const column = (X, side) => {
    const h = hold(X); if (h <= 0) return plainAt(X, side); const P = plan(Math.floor(X + 1e-9)) ?? plan(Math.floor(X + 1e-9) - 1), g = rY(X), C = [], put = (o, Y) => { const p = flat(X, side, o); p[1] = drop(Math.max(0.03, Y), p[2]); C.push([o, p]); };
    C.push([2.4, joinAt(X, side)]);
    if (side === MTN) {
      const e = moor.at(X, 140), far = real(e), y50 = g + hillAt(P, X, 50);
      for (const o of O_M.slice(1, -1)) { if (o <= 50) put(o, g + hillAt(P, X, o)); else { const u = (o - 50) / 110; put(o, mix(y50, far, 0.62 * u + 0.38 * ease(0, 1, u)) + 1.5 * n2('millHill', X, o, 17, 19) * clamp(u * 6) * clamp((1 - u) * 5)); } }
      C.push([160, e]);
    } else {
      const is = cut(P, X), l = is ? lockAt(P, X) : null, [n, f] = banks(P, X), T = tow(P, X), W = water(P, clamp(X, P.c0, P.c1)), bed = (l ? l.lo : W) - 0.8, hump = g + 0.9 + 0.5 * n1('millHump', X, 9), low = inGap(P, X), en = ends(P, X), yard = T + 0.12, Y = (o, y) => put(o, is ? y : o < 19 ? mix(g + 0.2, hump, ease(2.6, 9, o)) : mix(hump, y, ease(19, 40, o)));
      put(2.75, g + 0.2); Y(4.6, Math.min(g, T + 0.05)); Y(n - 0.35, T); Y(n, T); Y(n + 0.02, bed); Y(f - 0.02, bed); Y(f, T); Y(f + 0.35, T); Y(f + 5, yard);
      const ridge = (18 + 10 * en + 4.5 * n1('millRidge', X, 34) + 1.6 * n1('millRidge2', X, 8)) * (1 - low), r = (o, u, w = 0.6) => Y(o, yard + ridge * u + (w ? w * n2('millSlope', X, o, 8, 9) * (1 - low) * clamp(u * 5) : 0) - low * clamp((o - 40) / 60) * 2.5);
      const hg = hangAt(P, X); if (hg) { r(33, 0.004); HANG_O.forEach((o, q) => Y(o, yard + (hg.n < 3 && q > 4 ? mix(12.2, 17.5, (q - 5) * 1) : HANG_Y[q]))); const t = Math.max(ridge, 22.5); Y(102, yard + t); Y(110, yard + t * 0.93); }
      else { r(33, 0.004); r(45, 0.015); r(56, 0.05); r(63, 0.19); r(71, 0.4); r(79, 0.62); r(87, 0.81); r(95, 0.94); r(102, 1); r(110, 0.93); }
      const c = real(C.at(-1)[1]), jut = (q) => 3.4 * n2('millSea', X, q * 3.1, 8, 1) + 2 * n2('millSea2', X, q * 5.7, 2.9, 1); [[0.86, 5], [0.62, 11], [0.36, 16], [0.13, 22], [0.02, 28]].forEach(([u, d], q) => put(110 + d + jut(q) * (q < 4 ? 1 : 0.5), Math.max(0.4, c * u + 0.6 * jut(q + 9) * u))); put(146 + 3 * n1('millShore', X, 8), 0.03);
      while (C.length < R_V) C.push(C.at(-1)); if (C.length > R_V) throw new Error(`mill rows ${C.length}`);
    }
    if (h >= 1) return C; const Q = plainAt(X, side); return C.map((p, q) => [mix(Q[q][0], p[0], h), p[1].map((v, n) => mix(Q[q][1][n], v, h))]);
  };
  const cols = { [MTN]: memo(9000, (X) => column(X, MTN)), [VAL]: memo(9000, (X) => column(X, VAL)) }, col = (X, side) => cols[side](X);
  // The columns over a cell: every sample, and a pair wherever something starts or stops sharply.
  const sharp = (P, side) => (side === VAL ? [P.c0, P.c1, ...P.locks.flatMap((l) => [l.X - LOCK, l.X + LOCK]), ...P.hangs.flatMap((q) => [q.x0, q.x1])].sort((p, q) => p - q) : P.blocks.flatMap((q) => [q.x0, q.x1]));
  const colsIn = (a, b, side) => { const P = plan(a), L = []; for (let q = a; q <= b; q++) L.push(q); if (P) for (const x of sharp(P, side)) for (const e of [-EDGE, EDGE]) if (x + e > a + 0.001 && x + e < b - 0.001) L.push(x + e); return L.sort((p, q) => p - q); };
  const pair = memo(6000, (key) => { const i = key >> 1; return colsIn(i, i + 1, key & 1 ? VAL : MTN); });
  const at = (X, side, o) => { // a point on the land, between its columns
    const a = Math.floor(X + 1e-9); if (!own(a)) return null; const L = pair(a * 2 + (side > 0 ? 1 : 0)); let k = 1; while (k < L.length - 1 && L[k] < X) k++; const x0 = L[k - 1], x1 = L[k], t = clamp((X - x0) / (x1 - x0));
    const f = (x) => { const C = col(x, side); if (o < C[0][0] || o > C.at(-1)[0]) return null; let q = 1; while (q < C.length - 1 && C[q][0] < o) q++; const p = C[q - 1], s = C[q], u = clamp((o - p[0]) / Math.max(1e-6, s[0] - p[0])); return p[1].map((v, n) => mix(v, s[1][n], u)); };
    const A = f(x0), B = t > 1e-6 ? f(x1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A;
  };
  const ground = (i, side, o) => (o < 2.4 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => (own(i) && own(i - 1) ? base(i, VAL) + col(i, VAL).at(-1)[0] : null);

  // ---- colour ----
  const tint = (L, a, b, by = 0.07) => new THREE.Color(L[Math.floor(hash(ch('millHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('millTone'), a, b));
  const levelOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  function hue(P, X, side, r, o, fl, id) {
    const lane = fl > 0.4 && climbAt(P, X, side, 1.01); if (lane && o > 2.6 && o > lane.o0 - (side === VAL ? 12 : 9) && o < lane.o0 + lane.n * 5 + 3) return tint(SETT, id, 14, 0.1);
    if (side === VAL && r > 11 && r < 18 && fl >= 0.45 && hangAt(P, X)) return hash(ch('millBit'), id, 5) < 0.2 ? tint(PATH, id, 12) : tint(SETT, id, 12, 0.06);
    const h = (n) => hash(ch('millBit'), id, n), x = X * DS, grass = (L = GRASS) => straw(new THREE.Color(L[Math.floor(clamp(0.5 + 0.55 * n2('millTurf', x, o, 30, 16) + 0.3 * (h(0) - 0.5), 0, 0.999) * L.length)]).multiplyScalar(0.96 + 0.08 * h(1)));
    if (side === MTN) {
      const q = blockAt(P, X), n = q?.n ?? 0, last = n ? TIER[n - 1] : 0;
      if (q && r < 10 && o < last + 1) return fl < 0.4 ? tint(h(2) < 0.4 ? SOOT : GRIT, id, 1, 0.12) : o > 12 && (o - 12.6) % 15 < 5.8 ? tint(SETT, id, 2, 0.06) : h(3) < 0.35 ? tint(PATH, id, 3) : tint(SETT, id, 3);
      if (fl < 0.4) return tint(ROCK, id, 4, 0.1); if (r < 1) return tint(FLAG, id, 5); return o > 100 + 12 * n2('millMoor', x, o, 40, 30) ? grass([0x8a8150, 0x7f7f49, 0x968a58, 0x76803f]) : grass(o > 14 ? WOOD : GRASS);
    }
    const is = cut(P, X);
    if (r >= 19) return fl > 0.72 && r < 22 ? grass(WOOD) : tint(ROCK, Math.floor((X + 2.3 * r) / 5) * 16 + r, 6, 0.12).lerp(tint(ROCK, id, 6), 0.25);
    if (is && r >= 3 && r <= 7) return r === 3 || r === 7 ? tint(FLAG, id, 7, 0.1) : tint(WET, id, 8, 0.1);
    if (fl < 0.45) return tint(h(2) < 0.35 ? SOOT : GRIT, id, 9, 0.12); if (r === 0) return tint(FLAG, id, 5); if (!is || r === 1) return grass(); if (r === 2) return tint(PATH, id, 10, 0.06);
    if (r < 12) { const lot = works(P, X); return lot ? (h(4) < 0.12 ? tint(PATH, id, 11) : tint(SETT, id, 11)) : grass(); } return grass(WOOD);
  }
  const works = (P, X) => { stand(P); return P.lots.find((l) => l.kind !== 'trees' && Math.abs(X - l.X) < l.half + 1); };

  // ---- what stands in it ----
  // A plain rectangle by the far bank, its front as near the water as the bend lets it: { x, z, yaw, Y, … } or null.
  function byWater(P, X, w, d, back = 0.35) {
    const p = S(Math.round(X)), h = p.h, t = [Math.sin(h), Math.cos(h)], n = [Math.cos(h), -Math.sin(h)], c = flat(X, VAL, FAR_BANK); let hi = -9, lo = 9, Y = -9;
    for (let q = -w / 2 / DS - 1; q <= w / 2 / DS + 1; q++) { const e = flat(X + q, VAL, FAR_BANK), k = (e[0] - c[0]) * n[0] + (e[2] - c[2]) * n[1]; hi = Math.max(hi, k); lo = Math.min(lo, k); Y = Math.max(Y, tow(P, X + q)); }
    if (hi - lo > 4.5) return null; const o = hi + back + d / 2; return { x: c[0] + n[0] * o, z: c[2] + n[1] * o, u: t, w: [-n[0], -n[1]], W: w, D: d, Y: Y + 0.14, bend: hi - lo };
  }
  // A plot with its sides along the land's own lines (they run straight across the coast): front corners on row o.
  function plot(X0, X1, side, o, d) { const A = flat(X0, side, o), B = flat(X1, side, o), a = side === MTN ? B : A, b = side === MTN ? A : B, W = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [(b[0] - a[0]) / W, (b[2] - a[2]) / W], w = [side === MTN ? 1 : -1, 0]; return { x: (a[0] + b[0]) / 2 - w[0] * d / 2, z: (a[2] + b[2]) / 2, u, w, W, D: d, X: (X0 + X1) / 2, side }; }
  function stand(P) {
    if (P.stood) return P; P.stood = true; const h = (n, k = 0) => hash(ch('millLot'), P.st * 64 + n, k), taken = (x0, x1) => P.lots.some((l) => x1 > l.X - l.half && x0 < l.X + l.half);
    const free = (x0, x1) => x0 > P.c0 + 6 && x1 < P.c1 - 6 && !(P.gap && x1 > P.gap.X - P.gap.w * 1.35 && x0 < P.gap.X + P.gap.w * 1.35) && !(P.viaduct && x1 > P.viaduct.X - 7 && x0 < P.viaduct.X + 7) && !taken(x0, x1);
    const add = (kind, X, w, d, o = {}) => { const s = byWater(P, X, w, d, o.back); if (!s) return null; const half = (w / 2 + Math.abs(s.u[0]) * d) / DS + 1.5; if (!free(X - half, X + half)) return null; const l = { kind, X, half, ...s, ...o, k: P.lots.length }; P.lots.push(l); return l; };
    const stack = (l, u, w, H, type) => { P.stacks.push({ X: l.X, x: l.x + l.u[0] * u + l.w[0] * w, z: l.z + l.u[1] * u + l.w[1] * w, Y: l.Y - 0.2, H, type, yaw: Math.atan2(l.w[0], l.w[1]) }); };
    if (P.big) for (let q = 0; q < 12; q++) { const l = add('mill', P.big.X + (q & 1 ? 1 : -1) * Math.ceil(q / 2) * 3, P.big.W, 16.5, { N: 5, fh: 4, bay: 2.8, big: true, flip: h(0) < 0.5 }); if (l) { stack(l, (l.flip ? -1 : 1) * (l.W * 0.5 - 12), -l.D / 2 - 11, 54 + 8 * h(1), 0); break; } }
    // then along the water: a small mill, a row of cottages, sheds, trees, in turn
    let k = Math.floor(h(2) * 6), stacks = 1; const KIND = ['small', 'trees', 'row', 'shed', 'small', 'trees'];
    for (let X = P.c0 + 12; X < P.c1 - 12;) {
      const kind = KIND[k % 6], r = (n) => h(20 + n, k); let l = null;
      if (kind === 'small') { const bays = 11 + Math.floor(r(0) * 5), w = bays * 2.6; l = add('mill', X + w / DS / 2 + 3, w, 11 + 2 * r(1), { N: 3 + (r(2) < 0.5 ? 1 : 0), fh: 3.3, bay: 2.6, flip: r(3) < 0.5 }); if (l && stacks < 5) { const type = [1, 2, 0, 3][stacks % 4]; stack(l, (l.flip ? 1 : -1) * (l.W / 2 - 5), -l.D / 2 - 7, type === 3 ? 14 : 28 + 9 * r(4), type); stacks++; } }
      else if (kind === 'shed') { const n = 5 + Math.floor(r(0) * 4); l = add('shed', X + n * 3 / DS + 3, n * 6, 22, { back: 1.6, n }); }
      else if (kind === 'row') { const n = 5 + Math.floor(r(0) * 5), half = n * 2.5 / DS / 2 * 2, Xc = X + half + 2; if (free(Xc - half - 1, Xc + half + 1)) { l = { kind: 'row', X: Xc, half: half + 1, k: P.lots.length, n }; P.lots.push(l); const tone = r(1); for (let q = 0; q < n; q++) { const x0 = Xc - half + q * 2.5, s = plot(x0, x0 + 2.5, VAL, FAR_BANK + 4.2, 7.4); P.houses.push({ ...s, Y: Math.max(tow(P, x0), tow(P, x0 + 2.5)) + 0.2, nF: 2, up: 0, tone, seed: (P.st * 64 + l.k) * 64 + q, first: q === 0, last: q === n - 1 }); } } }
      else { const w = 9 + 10 * r(0); if (free(X, X + w)) { l = { kind: 'trees', X: X + w / 2, half: w / 2, k: P.lots.length }; P.lots.push(l); } }
      if (l) { X = Math.max(X + 4, l.X + l.half + 1.5); k++; } else X += 4, r(9) < 0.3 && k++;
    }
    // the hill's streets
    for (const q of P.blocks) for (let t = 0; t < q.n; t++) {
      const o = t ? TIER[t - 1] + 6.4 : 3.05, d = t ? 8.3 : TIER[0] - 0.1 - o, x1 = q.x1 - 1.2; let X = q.x0 + 1.2 + (t ? 3 * h(3, q.k * 4 + t) : 0), run = 0, tone = h(4, q.k * 8 + t), nF = t ? 2 : [2, 4, 2, 3, 4][(q.k + Math.floor(h(5) * 5)) % 5];
      if (t === 0 && q.mill) { const w = 12.5; q.front = { ...plot(X, X + w, MTN, o, d), kind: 'mill', N: 4, fh: 3.1, bay: 2.5, k: 60 + q.k, X: X + w / 2, half: w / 2, Y: Math.max(rY(X), rY(X + w)) + 0.3, plain: true }; X += w + 1; }
      while (X + 2.5 <= x1) { if (run > 4 && h(6, q.k * 512 + t * 128 + Math.round(X)) < 0.22) { if (t < q.n && t === 0) (P.steps ??= []).push({ ...plot(X, X + 1, MTN, o, d), Y: Math.max(rY(X), rY(X + 1)) + 0.2, rise: STEP[0] + 0.05 }); X += 1; run = 0; tone = h(4, q.k * 512 + t * 128 + Math.round(X)); continue; } const s = plot(X, X + 2.5, MTN, o, d), gy = (x) => rY(x) + on(STACK[q.n - 1], o + 0.3); P.houses.push({ ...s, Y: Math.max(gy(X), gy(X + 2.5)) + 0.12, nF, up: t === 0 ? STEP[0] + 0.1 : 0, tone, seed: (P.st * 64 + 32 + q.k) * 4096 + t * 1024 + Math.round(X * 2), first: run === 0, last: X + 5 > x1, tier: t, far: t > 0 }); run++; X += 2.5; }
    }
    // the streets across the water, and the rows that climb
    const hits = (s) => { const box = (o, m) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, -1], [0, 1]].map(([a, b]) => [o.x + o.u[0] * a * (o.W / 2 + m) + o.w[0] * b * (o.D / 2 + m), o.z + o.u[1] * a * (o.W / 2 + m) + o.w[1] * b * (o.D / 2 + m)]), inside = (o, [x, z]) => { const dx = x - o.x, dz = z - o.z, det = o.u[0] * o.w[1] - o.u[1] * o.w[0]; return Math.abs((dx * o.w[1] - dz * o.w[0]) / det) < o.W / 2 && Math.abs((o.u[0] * dz - o.u[1] * dx) / det) < o.D / 2; }, Q = box(s, 1); return P.lots.some((l) => l.W && Q.some((q) => inside(l, q))) || P.stacks.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < 9.5) || P.houses.some((o) => o.side === s.side && !o.far && Math.abs(o.X - s.X) < 12 && Q.some((q) => inside(o, q))); };
    const row = (X0, X1, o, d, nF, up, key, tone0) => { let X = X0, run = 0, tone = tone0; while (X + 2.5 <= X1) { if (run > 5 && h(40, key * 256 + run + Math.round(X)) < 0.16) { X += 1; run = 0; tone = h(41, key + Math.round(X)); P.houses.at(-1).last = true; continue; } const s = plot(X, X + 2.5, VAL, o, d); if (hits(s)) { if (run) P.houses.at(-1).last = true; run = 0; X += 2.5; continue; } const gy = (x) => { const p = at(x, VAL, o + 0.4); return p ? real(p) : 0; }; P.houses.push({ ...s, Y: Math.max(gy(X + 0.05), gy(X + 2.45)) + 0.12, nF, up, tone, seed: (P.st * 64 + 48) * 4096 + key * 256 + Math.round(X), first: run === 0, last: X + 5 > X1, far: true }); run++; X += 2.5; } };
    for (const q of P.hangs) for (let t = 0; t < q.n; t++) { const over = t < q.n - 1; row(q.x0 + 1.2 + 4 * h(42, q.k * 4 + t), q.x1 - 1.2 - 3 * h(43, q.k * 4 + t), HANG_O[t * 2] + 6.4, 7.4, over ? [4, 3, 2][Math.floor(3 * h(44, q.k * 4 + t))] : 2 + (h(45, q.k) < 0.35), over ? 5.6 : 0, q.k * 4 + t, h(46, q.k * 4 + t)); }
    for (const q of P.climbs) for (const g of [-1, 1]) for (let n = 0; n < q.n; n++) { // (g: which side of the lane; each house a step above the last)
      const o = q.o0 + 5 * n + 2.5, c = flat(q.X, q.side, o), d = 7.6, w = [0, -g], u = [w[1], 0], e = at(q.X + g, q.side, o), y = e && real(e); if (!e) continue; const up = flat(q.X, q.side, o + 1)[0] > c[0] ? 1 : -1, low = u[0] === up; // (low: its left end is the lower one)
      if (hits({ x: c[0], z: c[2] + g * (1.9 + d / 2), u, w, W: 5, D: d, X: q.X, side: q.side })) continue;
      P.houses.push({ x: c[0], z: c[2] + g * (1.9 + d / 2), u, w, W: 5, D: d, X: q.X + (g * (1.9 + d / 2)) / DS, side: q.side, Y: y + 0.35, nF: 2 + (n === 0 && h(47, q.k) < 0.5), up: 0, tone: h(48, q.k * 2 + (g > 0)), seed: (P.st * 64 + 56) * 4096 + q.k * 64 + n * 2 + (g > 0), first: low ? n === 0 : n === q.n - 1, last: low ? n === q.n - 1 : n === 0, far: q.side === VAL || n > 1, climb: true });
    }
    // a humpback bridge over the water, near a lock's tail; boats
    const okB = (X) => cut(P, X - 6) && cut(P, X + 6) && !P.inLock(X, 4) && !P.houses.some((s) => s.side === VAL && Math.abs(s.X - X) < 3.5) && !P.lots.some((l) => l.kind !== 'trees' && l.kind !== 'row' && Math.abs(X - l.X) < l.half + 1.5) && !(P.viaduct && Math.abs(X - P.viaduct.X) < 12) && Math.abs(S(Math.round(X)).h) < 0.5; P.bridges = [];
    for (const f of [0.3, 0.68]) for (let q = 0; q < 170; q++) { const X = Math.round(P.a + (P.b - P.a) * f + (q & 1 ? 1 : -1) * Math.ceil(q / 2) * 2); if (okB(X) && !P.bridges.some((b) => Math.abs(b.X - X) < 60)) { P.bridges.push({ X, W: water(P, X) }); break; } }
    for (let X = P.c0 + 14, q = 0; X < P.c1 - 14; q++) { const L = 11 + 6.5 * h(30, q), hf = L / 2 / DS; X += hf + 2 + 16 * h(31, q) ** 2; if (X > P.c1 - 12) break; const far = h(32, q) < 0.25; if (h(33, q) < 0.8 && !P.inLock(X, hf + 1.5) && !P.bridges.some((b) => Math.abs(b.X - X) < hf + 3.5) && turn(X, hf + 1) < 0.25) P.boats.push({ X, L, o: far ? FAR_BANK - 1.9 : NEAR_BANK + 1.35, W: water(P, X), seed: P.st * 256 + q }); X += hf; }
    return P;
  }

  // ---- the build ----
  function zip(T, P, Q, f) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], f(...t, (t[0][0] + t[1][0] + t[2][0]) / 3)); if (go) a++; else b++; } }
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i), plainX = Array.from({ length: CELL + 1 }, (_, q) => i + q);
      for (const side of [MTN, VAL]) {
        const X = colsIn(i, i + CELL, side), R = side === MTN ? R_M : R_V, line = (r, L) => L.map((x) => [x, col(x, side)[r][1]]), key = (m, r) => Math.round(m * 9) * 64 + r + (side > 0 ? 9e6 : 0);
        const paint = (r) => (a, b, c, m) => hue(P, m, side, r, col(i + 2, side)[r][0], levelOf(a[1], b[1], c[1]), key(m, r));
        zip(T, line(0, plainX), line(1, X), paint(0));
        for (let n = 0; n < X.length - 1; n++) { const A = col(X[n], side), B = col(X[n + 1], side), m = (X[n] + X[n + 1]) / 2; for (let r = 1; r < R - 2; r++) { const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], o = A[r][0], id = key(m, r); T.tri(a, d, e, hue(P, m, side, r, o, levelOf(a, d, e), id)); T.tri(a, e, b, hue(P, m, side, r, o, levelOf(a, e, b), id + 32)); } }
        zip(T, line(R - 2, X), line(R - 1, side === MTN ? [i, i + CELL] : plainX), paint(R - 2));
      }
      if ((i / CELL) % 2 === 1) yield;
    }
    for (const P of near(i0, i1)) { for (const s of P.stacks) if (s.X >= i0 && s.X < i1) { chimney(T, s); yield; } if (P.viaduct && P.viaduct.X >= i0 && P.viaduct.X < i1) { viaduct(T, P); yield; } for (const [x, g] of [[P.c0, 1], [P.c1, -1]]) if (x >= i0 && x < i1) mouth(T, P, x, g); }
  }
  const near = (i0, i1) => { const L = new Set(); for (let i = Math.floor(i0 / CELL) * CELL; i < i1; i += CELL * 4) { const P = plan(i); if (P) L.add(stand(P)); } const e = plan(i1 - 1); if (e) L.add(stand(e)); return [...L]; };
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), wpt = (x, Y, z) => [x, drop(Math.max(0.05, Y), z), z];
  // Rings of an upright shaft: R [[radius, Y] …], n sides; f(ring, side) → colour.
  function shaft(T, x, z, yaw, R, n, f) { const P = R.map(([r, Y]) => Array.from({ length: n }, (_, q) => { const a = yaw + ((q + 0.5) / n) * 6.2832; return wpt(x + Math.cos(a) * r, Y, z + Math.sin(a) * r); })); for (let k = 0; k + 1 < R.length; k++) { const flatR = Math.abs(R[k][1] - R[k + 1][1]) < 0.02, m = wpt(x, (R[k][1] + R[k + 1][1]) / 2 + (flatR ? (R[k][0] > R[k + 1][0] ? -9 : 9) : 0), z); for (let q = 0; q < n; q++) { const g = (q + 1) % n; T.quad(P[k][q], P[k][g], P[k + 1][g], P[k + 1][q], f(k, q), m, -1); } } const L = P.at(-1); for (let q = 1; q + 1 < n; q++) T.tri(L[0], L[q], L[q + 1], f(R.length - 1, q)); }
  function chimney(T, { x, z, Y, H, type, yaw }) { // 0: tall, eight-sided, stone; 1: the same, plainer; 2: round, of brick; 3: a square stump
    const id = Math.round(x * 3 + z), brick = [0x6b4538, 0x623f33, 0x744d3e], k = (r, q) => { const L = type === 2 ? brick : GRIT, up = r / 12; return C(L[Math.floor(hash(ch('stackHue'), id + r, 0) * L.length)], (1.02 - 0.2 * up) * (q % 2 ? 0.97 : 1.03)); }, dark = C(0x3a352e), Rb = type === 3 ? 1.9 : 1.5 + H * 0.02, Rt = type === 3 ? 1.35 : Rb * 0.63;
    if (type === 3) { shaft(T, x, z, yaw, [[2.7, Y - 1], [2.6, Y + 2.5], [Rb, Y + 2.9], [Rt, Y + H - 1.2], [Rt + 0.35, Y + H - 1], [Rt + 0.35, Y + H - 0.5], [Rt, Y + H - 0.4], [Rt, Y + H], [Rt * 0.6, Y + H]], 4, (r, q) => (r >= 7 ? dark : k(r, q))); return; }
    const n = type === 2 ? 10 : 8, plinth = 5 + H * 0.05; shaft(T, x, z, yaw, [[3.95, Y - 1.5], [3.85, Y + plinth], [4.2, Y + plinth + 0.05], [4.2, Y + plinth + 0.5]], 4, k); shaft(T, x, z, yaw, [[3.4, Y + plinth + 0.4], [Rb, Y + plinth + 2]], n, k);
    const r0 = plinth + 2, R = [], seg = 7; for (let q = 0; q <= seg; q++) { const u = q / seg; R.push([mix(Rb, Rt, u), Y + mix(r0, H - 4, u)]); if (q === 4 && type !== 2) R.push([mix(Rb, Rt, u) + 0.14, Y + mix(r0, H - 4, u) + 0.05], [mix(Rb, Rt, u) + 0.14, Y + mix(r0, H - 4, u) + 0.45], [mix(Rb, Rt, u), Y + mix(r0, H - 4, u) + 0.5]); }
    const e = Y + H, over = type === 2 ? 0.75 : 0.55; R.push([Rt + over, e - 3.2], [Rt + over, e - 2.5], [Rt + over * 0.3, e - 2.4], [Rt + (type === 2 ? 0.3 : 0), e], [Rt * 0.62, e]); shaft(T, x, z, yaw, R, n, (r, q) => (r >= R.length - 2 ? dark : r >= R.length - 3 && type !== 2 ? C(brick[q % 3], 0.8) : k(r, q)));
    if (type === 1 || type === 2) for (let q = 1; q < 4; q++) { const u = q / 4, r = mix(Rb, Rt, u) + 0.05, y = Y + mix(r0, H - 4, u); shaft(T, x, z, yaw, [[r - 0.03, y], [r, y + 0.02], [r, y + 0.16], [r - 0.03, y + 0.18]], n, () => C(0x2c2a27)); }
  }
  // The canal's own low tunnel, where it leaves the valley: a stone face over the end of the channel, and the dark in it.
  function mouth(T, P, X, g) {
    const W = water(P, X), a = flat(X, VAL, NEAR_BANK), b = flat(X, VAL, FAR_BANK), l = Math.hypot(b[0] - a[0], b[2] - a[2]), u = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], h = S(Math.round(X)).h, t = [Math.sin(h) * g, Math.cos(h) * g], at = (s, Y, d) => wpt(a[0] + u[0] * s + t[0] * d, Y, a[2] + u[1] * s + t[1] * d), ref = at(l / 2, W, -30), top = tow(P, X) + 3.4, half = 2.6, m = l / 2;
    for (let r = 0; r < 5; r++) for (let q = 0; q < 8; q++) { const s0 = mix(-3, l + 3, (q + (r % 2) * 0.5) / 8.5), s1 = mix(-3, l + 3, (q + 1 + (r % 2) * 0.5) / 8.5), y0 = mix(W - 0.8, top, r / 5), y1 = mix(W - 0.8, top, (r + 1) / 5); T.quad(at(s0, y0, 0.16), at(s1, y0, 0.16), at(s1, y1, 0.16), at(s0, y1, 0.16), tint(GRIT, r * 9 + q, 70, 0.14), ref, -1); }
    T.quad(at(-3.3, top, 0.3), at(l + 3.3, top, 0.3), at(l + 3.3, top + 0.35, 0.3), at(-3.3, top + 0.35, 0.3), C(0x968d78), ref, -1); T.quad(at(-3.3, top + 0.35, 0.3), at(l + 3.3, top + 0.35, 0.3), at(l + 3.3, top + 0.35, -0.8), at(-3.3, top + 0.35, -0.8), C(0xa0977f)); T.quad(at(-3.3, top, 0.3), at(l + 3.3, top, 0.3), at(l + 3.3, top, 0), at(-3.3, top, 0), C(0x4a453b), at(m, top + 9, 0), -1);
    for (const [R, d, c] of [[half + 0.5, 0.2, 0x978e79], [half, 0.24, 0x1b1c1c]]) { const A = [at(m - R, W - 0.8, d), ...Array.from({ length: 9 }, (_, q) => { const an = Math.PI * (1 - q / 8); return at(m + Math.cos(an) * R, W + 0.7 + Math.sin(an) * R * 0.86, d); }), at(m + R, W - 0.8, d)]; for (let q = 1; q + 1 < A.length; q++) T.tri(A[0], A[q], A[q + 1], C(c), ref, -1); }
  }
  // The railway's viaduct, straight across the coast's line over road and water: { deck, piers } laid out from the road outwards.
  const arches = (P) => { if (P.arch) return P.arch; const X = P.viaduct.X, c = S(X), deck = roadY(X) + 17.2, L = [], land = (side, o) => { const p = at(X, side, o - HALF); return p ? real(p) : 99; }; for (const side of [MTN, VAL]) { let o = 8.9; const Q = [o]; if (side === VAL) Q.push(o = 24.6); while (o < 170 && land(side, o + 5.5) < deck - 3) Q.push(o += 11); L.push([side, Q]); } P.arch = { X, x: c.x, z: c.z, deck, sides: L }; return P.arch; };
  function viaduct(T, P) {
    const V = arches(P), hw = 4.2, X = V.X, pier = 0.9, at2 = (d, Y, w) => wpt(V.x + d, Y, V.z + w), id = (a, b) => tint(hash(ch('viaHue'), a, b) < 0.5 ? SOOT : GRIT, a * 40 + b, 80, 0.14), D = []; for (const [side, Q] of V.sides) for (const o of Q) D.push(side * o); D.sort((a, b) => a - b); const under = V.deck - 1.1;
    const foot = (d) => { const p = at(X, d < 0 ? MTN : VAL, Math.abs(d) - HALF); return p ? real(p) : V.deck - 3; };
    D.forEach((d, n) => { // the piers, a course at a time, wider below; from the ground up to where the arches spring
      const g = foot(d) - 1.5, wide = Math.max(D[n + 1] - d || 0, d - D[n - 1] || 0), R = Math.min((wide - 2 * pier) / 2, 7.1), s = Math.min(under - 0.75 - (Math.min((D[n + 1] ?? d + 11) - d, d - (D[n - 1] ?? d - 11)) / 2 - pier), under - 0.75), spring = n && D[n + 1] !== undefined ? s : s, N = Math.max(2, Math.round((spring - g) / 2.4)); void R;
      for (let q = 0; q < N; q++) { const y0 = mix(g, spring, q / N), y1 = mix(g, spring, (q + 1) / N), b = (y) => (spring - y) * 0.022, m = at2(d, (y0 + y1) / 2, 0), A = (y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, w]) => at2(d + a * (pier + b(y)), y, w * (hw + b(y) * 0.7))), E = A(y0), F = A(y1); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; T.quad(E[k], E[j], F[j], F[k], id(n * 8 + q, k), m, -1); } }
      const e = 0.18, m = at2(d, spring, 0); const A = (y, o) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, w]) => at2(d + a * (pier + o), y, w * (hw + o))), E = A(spring - 0.35, e), F = A(spring, e), G = A(spring - 0.5, 0); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; T.quad(E[k], E[j], F[j], F[k], C(0x8f8671), m, -1); T.quad(G[k], G[j], E[j], E[k], C(0x5a5347), m, -1); } T.quad(...F, C(0x978e79));
    });
    const face = (pts, w, c) => { for (let q = 1; q + 1 < pts.length; q++) T.tri(at2(...pts[0], w), at2(...pts[q], w), at2(...pts[q + 1], w), c, at2(pts[0][0], pts[0][1], 0), -1); };
    for (let n = 0; n + 1 < D.length; n++) { // the arches: soffit, a ring of darker stones, the wall over it
      const a = D[n] + pier, b = D[n + 1] - pier, r = (b - a) / 2, m = (a + b) / 2, crown = under - 0.75, spring = crown - r, K = r > 5.5 ? 12 : 8, A = Array.from({ length: K + 1 }, (_, q) => { const t = Math.PI * (1 - q / K); return [m + Math.cos(t) * r, spring + Math.sin(t) * r]; }), O = A.map(([x, y], q) => { const t = Math.PI * (1 - q / K); return [x + Math.cos(t) * 0.62, y + Math.sin(t) * 0.62]; });
      const lowS = under - 0.75 - (Math.min(D[n + 1] - D[n], 99) / 2 - pier); void lowS;
      for (const [q, d] of [[0, D[n]], [K, D[n + 1]]]) { const s = Math.sign(d - m) || 1; for (const w of [-hw, hw]) face([[A[q][0], spring], [d, spring], [d, under], [A[q][0], under]], w, id(n * 3 + q, w > 0 ? 5 : 6)); void s; }
      for (let q = 0; q < K; q++) { T.quad(at2(...A[q], -hw), at2(...A[q + 1], -hw), at2(...A[q + 1], hw), at2(...A[q], hw), id(n * 16 + q, 9).multiplyScalar(0.8), at2(m, spring - 3, 0), 1); for (const w of [-hw, hw]) { const s = Math.sign(w); face([A[q], A[q + 1], [A[q + 1][0], under], [A[q][0], under]], w, id(n * 16 + q, w > 0 ? 7 : 8)); const g = (p) => [p[0], Math.min(p[1], under - 0.02)]; face([A[q], A[q + 1], g(O[q + 1]), g(O[q])], w + 0.05 * s, C(q % 2 ? 0x4a453b : 0x575044)); } }
    }
    const x0 = D[0] - 8, x1 = D.at(-1) + 8, N = Math.ceil((x1 - x0) / 3.4);
    for (const w of [-hw, hw]) for (const [d0, d1] of [[x0, D[0]], [D.at(-1), x1]]) face([[d0, V.deck - 7], [d1, V.deck - 7], [d1, under], [d0, under]], w, id(3, 3)); // (its ends, into the hill)
    for (let q = 0; q < N; q++) { const a = mix(x0, x1, q / N), b = mix(x0, x1, (q + 1) / N); for (const s of [-1, 1]) { const w = s * hw, box = (y0, y1, w0, w1, c) => { T.quad(at2(a, y0, s * w1), at2(b, y0, s * w1), at2(b, y1, s * w1), at2(a, y1, s * w1), c, at2(a, y0, 0), -1); T.quad(at2(a, y1, s * w0), at2(b, y1, s * w0), at2(b, y1, s * w1), at2(a, y1, s * w1), c.clone().multiplyScalar(1.1)); T.quad(at2(a, y0, s * w0), at2(b, y0, s * w0), at2(b, y1, s * w0), at2(a, y1, s * w0), c, at2(a, y0, s * 9), -1); T.quad(at2(a, y0, s * w0), at2(b, y0, s * w0), at2(b, y0, s * w1), at2(a, y0, s * w1), c.clone().multiplyScalar(0.6), at2(a, y0 + 9, w), -1); }; box(under, under + 0.4, hw - 0.6, hw + 0.32, C(0x8f8671)); box(under + 0.4, V.deck + 0.95, hw - 0.42, hw + 0.02, id(q, s > 0 ? 11 : 12)); box(V.deck + 0.95, V.deck + 1.15, hw - 0.5, hw + 0.1, C(0x968d78)); } T.quad(at2(a, V.deck, -hw), at2(b, V.deck, -hw), at2(b, V.deck, hw), at2(a, V.deck, hw), C(0x6c675c)); }
    for (const [x, s] of [[x0 + 0.6, 1], [x1 - 0.6, -1]]) { const m = at2(x - s * 9, V.deck + 3, 0), R = (d, w0, w1, y0, y1, c) => T.quad(at2(x + s * d, y0, w0), at2(x + s * d, y0, w1), at2(x + s * d, y1, w1), at2(x + s * d, y1, w0), c, m, -1); R(0, -7, 7, V.deck - 3, V.deck + 8, C(0x6f6857)); R(0.2, -7.3, 7.3, V.deck + 8, V.deck + 8.5, C(0x8f8671)); T.quad(at2(x + s * 0.2, V.deck + 8.5, -7.3), at2(x + s * 0.2, V.deck + 8.5, 7.3), at2(x - s * 1.5, V.deck + 8.5, 7.3), at2(x - s * 1.5, V.deck + 8.5, -7.3), C(0x978e79)); const A = [[-3.6, 0], ...Array.from({ length: 9 }, (_, q) => { const t = Math.PI * (1 - q / 8); return [Math.cos(t) * 3.6, 2.9 + Math.sin(t) * 3.4]; }), [3.6, 0]].map(([w, y]) => at2(x + s * 0.06, V.deck + y, w)); for (let q = 1; q + 1 < A.length; q++) T.tri(A[0], A[q], A[q + 1], C(0x1b1c1c), m, -1); }
  }

  // The water: quads for surf.js's canal: { p, w: [m across, m along, m from the bank, how dark what stands over it] }.
  function waterOf(i0, i1) {
    const p = [], w = [];
    for (const P of near(i0, i1)) {
      const X = [...new Set([...Array.from({ length: i1 - i0 + 1 }, (_, q) => i0 + q), ...P.locks.flatMap((l) => [l.X - LOCK, l.X, l.X + LOCK])])].filter((x) => x >= i0 && x <= i1 && x >= P.c0 && x <= P.c1).sort((a, b) => a - b);
      for (let n = 0; n + 1 < X.length; n++) {
        const m = (X[n] + X[n + 1]) / 2, l = lockAt(P, m), [a, b] = l ? GATE : [NEAR_BANK, FAR_BANK], Y = l ? (l.full ? l.hi : l.lo) : water(P, m), lot = P.lots.find((q) => Math.abs(m - q.X) < q.half), dark = l ? 1 : lot ? (lot.kind === 'mill' ? 1 : lot.kind === 'trees' ? 0.7 : 0.5) : 0.15, O = l ? [a, b] : [a, a + 2.5, (a + b) / 2, b - 5, b];
        for (let q = 0; q + 1 < O.length; q++) { const v = (x, o) => { const e = flat(x, VAL, o); p.push(e[0], drop(Y, e[2]), e[2]); w.push(o, x * DS, b - o, dark * (o > (a + b) / 2 || l ? 1 : 0)); }; v(X[n], O[q]); v(X[n + 1], O[q]); v(X[n + 1], O[q + 1]); v(X[n], O[q]); v(X[n + 1], O[q + 1]); v(X[n], O[q + 1]); }
      }
    }
    return p.length ? { p, w } : null;
  }
  // Woods and the odd tree by the water: [{ kind, p, z, zy, hex, h }]. clear(x, z, r): nothing standing there.
  function* trees(i0, i1) {
    const Ps = near(i0, i1); if (!Ps.length) return;
    for (let i = i0; i < i1; i++) { const P = own(i) ? plan(i) : null; if (!P || hold(i) < 0.6) continue; const h = (n, q) => hash(ch('millTree'), i * 16 + q, n), en = ends(P, i);
      const put = function* (side, o, q, big, near2) { const p = at(i + h(1, q), side, o + 5 * (h(2, q) - 0.5)); if (!p || (P.viaduct && Math.abs(i - P.viaduct.X) < 6) || (side === VAL && o > 40 && o < 98 && (hangAt(P, i) || hangAt(P, i + 1))) || climbAt(P, i, side, 7) && o < 96 || (side === VAL && o < 44 && P.bridges.some((v) => Math.abs(v.X - i) < 6))) return; const z = (0.75 + 0.45 * h(3, q)) * big, L = [0x5f7d38, 0x6b8a3e, 0x527034, 0x7b9446, 0x4c6630]; yield { near: near2, far: o > 38, q: h(4, q), p, yaw: h(5, q) * 6.283, z, zy: z * (0.95 + 0.25 * h(6, q)), hex: L[Math.floor(h(7, q) * 5)], birch: h(8, q) < 0.2 }; };
      for (let q = 0, o = 58; o < 116; o += 7.5, q++) if (h(0, q) < 0.34 * (1 - inGap(P, i)) && n2('millWood', i, o, 26, 22) > -0.62) yield* put(VAL, o, q, 0.85 + 0.35 * en, false);
      const b = blockAt(P, i), from = b ? TIER[b.n - 1] + 6 : 8; for (let q = 0, o = 8; o < 125; o += 7.5, q++) if (o >= from && h(0, q + 8) < 0.36 && n2('millWoodM', i, o, 30, 26) > (o > 95 ? 0.1 : -0.55)) yield* put(MTN, o, q + 8, o < 22 ? 0.8 : 1.05, o < 10 && h(9, q) < 0.6);
      const l = P.lots.find((v) => v.kind === 'trees' && Math.abs(i - v.X) < v.half - 1); if (l && h(9, 1) < 0.3) yield* put(VAL, 25 + 16 * h(10, 1), 1, 0.9, h(11, 1) < 0.4);
    }
  }
  // Close to: grass gone long on the bank and the yards' edges, buddleia out of the walls. (kit: moor.js's own shapes)
  function* dress(i0, i1, T, kit) {
    for (let i = i0; i < i1; i++) { const P = own(i) && hold(i) > 0.4 ? stand(plan(i)) : null; if (!P) continue; const is = cut(P, i), b = blockAt(P, i);
      for (const side of [MTN, VAL]) for (let q = 0; q < 6; q++) { const key = i * 16 + q + (side > 0 ? 9e6 : 0), h = (n) => hash(ch('millDress'), key, n); let o; if (side === MTN) { if (b) continue; o = 3.2 + 9 * h(0) ** 1.5; } else { if (h(0) < 0.55) o = 3.0 + 1.5 * h(1); else o = is ? 19.6 + 14 * h(1) : 3 + 12 * h(1); if (is && lockAt(P, i)) continue; } if (P.bridges.some((v) => Math.abs(v.X - i) < 3) || climbAt(P, i, side, 3)) continue;
        const p = at(i + h(2), side, o); if (!p || (o > 19 && works(P, i)) || !clear(p[0], p[2], 0.8, P)) continue;
        if (h(3) < 0.07) kit.hummock(T, p, 0.45 + 0.5 * h(4), 0.8 + 0.7 * h(5), kit.tint([0x4c6236, 0x566e38], key, 6), h(6) < 0.12 ? kit.tint([0x86779c, 0x7d6f8e], key, 5, 0.1) : kit.tint([0x6b8a3e, 0x78964a], key, 5, 0.12), key, o > 9); else if (h(3) < 0.75) kit.bents(T, p, 0.24 + 0.3 * h(4), kit.tint([0x94a257, 0x84994c, 0xa9a968, 0x769046], key, 5, 0.12), key, o > 8); }
      if (i % 16 === 0) yield;
    }
  }
  const boxOf = (s, H, kind) => { const yaw = Math.atan2(s.w[0], s.w[1]), sk = Math.abs(s.u[0] * s.w[1] - s.u[1] * s.w[0]); return { src: 'mill', kind, x: s.x, z: s.z, yaw: Math.atan2(-s.u[1], s.u[0]), hw: s.W / 2, hd: (s.D / 2) * sk, y0: s.Y, y1: s.Y + H, margin: 0, side: s.side ?? VAL, i: Math.round(s.X), skew: Math.cos(yaw) }; };
  const footprints = (a, b) => { const out = []; for (const P of near(a, b)) { for (const s of P.houses) if (s.X >= a && s.X < b) out.push(boxOf(s, 9, 'terrace')); for (const l of P.lots) if (l.W && l.X >= a && l.X < b) out.push(boxOf(l, 16, l.kind)); for (const q of P.blocks) if (q.front && q.front.X >= a && q.front.X < b) out.push(boxOf(q.front, 14, 'mill')); } return out; };
  const clear = (x, z, r, P) => ![...P.houses, ...P.lots.filter((l) => l.W), ...P.blocks.map((q) => q.front).filter(Boolean)].some((s) => { const dx = x - s.x, dz = z - s.z, det = s.u[0] * s.w[1] - s.u[1] * s.w[0], u = (dx * s.w[1] - dz * s.w[0]) / det, w = (s.u[0] * dz - s.u[1] * dx) / det; return Math.abs(u) < s.W / 2 + r && Math.abs(w) < s.D / 2 + r; }) && !P.stacks.some((s) => Math.hypot(s.x - x, s.z - z) < r + 4);
  const lit = (i) => { const P = own(i) ? plan(i) : null; return !!P && !!blockAt(P, i); };
  const marks = (a, b) => { const out = []; for (const P of near(a, b)) out.push({ m: [P.a * DS, P.b * DS], canal: [P.c0 * DS, P.c1 * DS], locks: P.locks.map((l) => [Math.round(l.X * DS), +l.up.toFixed(1)]), blocks: P.blocks.map((q) => [q.x0 * DS, q.x1 * DS, q.n]), viaduct: P.viaduct && P.viaduct.X * DS, gap: P.gap && P.gap.X * DS, lots: P.lots.map((l) => [l.kind + (l.big ? '!' : ''), Math.round(l.X * DS), Math.round(l.half * DS)]), stacks: P.stacks.map((s) => [Math.round(s.X * DS), Math.round(s.H), s.type]), houses: P.houses.length, hangs: P.hangs.map((q) => [q.x0 * DS, q.x1 * DS, q.n]), climbs: P.climbs.map((q) => [q.X * DS, q.side, q.n]), boats: P.boats.length, bridges: P.bridges.map((q) => q.X * DS), worst: [0, 1].map((k) => { let v = k ? -9 : 9; for (let X = P.c0; X <= P.c1; X++) { const d = roadY(Math.round(X)) - water(P, X); v = k ? Math.max(v, d) : Math.min(v, d); } return +v.toFixed(2); }) }); return out; };
  return { dress, laneAt: (P, X) => climbAt(P, X, MTN, 1.05), railed: (P, X) => !P.bridges.some((b) => Math.abs(b.X - X) < 6) && hash(ch('millRail'), Math.floor(X / 40)) < 0.68, own, ground, edge, top, plan, stand, at, flat, build, water: waterOf, trees, footprints, clear, lit, marks, near, tow, waterAt: water, blockAt, drop, real, roadY: rY, cut, inGap, LOCK, GATE, BANKS: [NEAR_BANK, FAR_BANK], arches };
}
