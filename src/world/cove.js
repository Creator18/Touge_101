import * as THREE from 'three';
import { straw } from './coast.js';
import { Cache } from './memory.js';

// England's fishing cove (design/zones/fishing-cove.md). The road leaves the cliff top, turns inland and comes down one side of a
// cleft to a short quay, turns by the pub and climbs out along the other side. So the cleft lies between the two legs of the road,
// open to the sea, a curved stone pier across its mouth, sand and boats inside, white slate-roofed houses stacked behind the quay.
//
//   const cove = createCove({ …, coves: path.coves });
//   cove.own(i), ground(i, side, o), edge(i), top(i), at(X, side, o)     as limestone.js; the land here begins 1.15 m from the road's edge
//   cove.near(i0, i1)            the coves whose plan touches these samples: { houses, piers, boats, … } (plan(P), once each)
//   yield* cove.build(i0, i1, T), cove.trees(i0, i1), cove.dress(i0, i1, T, kit), cove.marks(i0, i1)
//
// The cleft is shaped in plan: u = along the coast (z) from the quay's middle, v = out to sea (x) from the road there. A column of
// land runs straight out to sea from each sample, so the water's edge is one number per sample: shoreV. Y: real m above the sea
// (half tide, fixed). All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, HOLD = 12, O0 = 1.15, QUAY = 4.6, NV = 24, NM = 35, NCTL = 26;
const SLATE = [0x5f5b55, 0x4d4b49, 0x6d675d, 0x585550, 0x776e60], RUST = [0x84693f, 0x7a6148], QUARTZ = 0xb9b3a6, WET = [0x3c3b38, 0x45433c, 0x4a4a38], LICHEN = [0x9a8a44, 0xa8954a];
const TURF = [0x5f7838, 0x6c8340, 0x546c33, 0x7b8a48], SCRUB = [0x4a6430, 0x546e36, 0x43592d, 0x62753a, 0x6b6339], SAND = [0xc7b692, 0xbca986, 0xcfc09e], WETSAND = [0x9a8b6c, 0x8d7f63, 0xa39474];
const FLAG = [0x9c968a, 0x918b7f, 0xa69f92, 0x878176], WALL = [0x7d7566, 0x6e675a, 0x8a8170, 0x756e62], LANE = [0x8d887e, 0x827d73];
// The road's legs, in order along it: m long, heading, R of the bend after it, m above the sea at each end.
export function coveLegs(flip, r) {
  const q = 70 + 16 * r(), a = 0.76 + 0.05 * r(), b = 0.76 + 0.05 * r(), j = r();
  const L = [
    { m: 44, h: 0, R: 70, Y: [37, 36.5] }, { m: 116 + 10 * j, h: -a, R: 48, Y: [35, 26] }, { m: 6, h: -a + 0.44, R: 48, Y: [23.5, 23] },
    { m: 128 + 10 * r(), h: -a, R: 31, Y: [19, 8.6] }, { m: q, h: 0, R: 20 + 3 * r(), Y: [6.5, 6.5], quay: true }, { m: 196 + 14 * r(), h: b, R: 54, Y: [6.7, 20.5] },
    { m: 6, h: b - 0.4, R: 54, Y: [23, 23.4] }, { m: 146 + 12 * r(), h: b, R: 70, Y: [25.8, 35.5] }, { m: 60, h: 0.02, R: 0, Y: [36.8, 37] }];
  return flip ? L.map((l, k) => ({ ...l, h: -l.h, Y: [l.Y[1], l.Y[0]], R: L[k - 1]?.R ?? 0 })).reverse() : L;
}
// The hill's side: [m from the road's edge, m up] at the quay (benches with retaining walls), beside the legs, on the cliff top.
// Lanes run along it one above another (LANES: the row at each one's outer edge, the top of the wall that holds it); the lower four
// have a row of houses between them and the next wall, the upper ones houses on shelves cut into the slope behind.
const UP = [27.7, 30.2, 36.8, 37.1, 39.5, 44, 49, 49.3, 51.8, 57, 62, 62.3, 64.8, 73, 81, 90], over = (L) => L.map((y, k) => [UP[k], y]), LANES = [4, 7, 10, 13, 17, 21], TIER = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6];
const HILL_AT = {
  quay: [[1.15, 0], [1.9, 0.12], [2.6, 0.14], [8.9, 0.2], [9.2, 5], [11.9, 5.05], [18.2, 5.15], [18.5, 10], [21.2, 10.05], [27.4, 10.2], ...over([14, 14.1, 14.4, 18.6, 18.7, 21.5, 24.6, 27, 27.1, 30.8, 34, 36.2, 36.3, 41.2, 45.6, 50])],
  // (the lowest lane runs on out of the village above the road, one long wall holding it and the houses dug in behind; wild: past its end)
  bank: [[1.15, 0], [1.5, 2.3], [2.1, 2.6], [5.6, 3.9], [5.9, 6.1], [9.2, 6.15], [17, 6.35], [17.4, 9.7], [20.4, 11.2], [23.6, 13], ...over([15.6, 17.4, 22.8, 23, 24.6, 27.2, 30, 30.2, 31.6, 34.4, 37, 37.1, 38, 41.4, 44.7, 48])],
  wild: [[1.15, 0], [1.5, 0.25], [1.9, 1.5], [2.4, 2.5], [3.6, 3.2], [5.5, 4.2], [9, 5.9], [13, 7.8], [18, 10.6], [23, 13.6]],
  top: [[1.15, 0], [1.5, 0.15], [1.9, 0.5], [2.4, 0.9], [3.6, 1.3], [5.5, 1.8], [9, 2.7], [13, 3.6], [18, 5], [23, 6.4], ...over([8, 8.8, 11.2, 11.3, 12.1, 13.6, 15.4, 15.5, 16.4, 18.2, 20, 20.1, 20.9, 23.6, 26.3, 29])] };

export function createCove({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, coves }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const mine = (i) => regionW(i, 'cove') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0) && coves.has(S(i).st);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const runs = new Cache();
  function plan(i) { // one visit: { a, b, st, qa, qb: the quay's ends (samples), Q: its middle, x, z there, half: m }
    const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; const st = S(i).st, V = coves.get(st), [qa, qb] = V.quay, Q = Math.round((qa + qb) / 2);
    P = { a: a * CELL, b: (b + 1) * CELL, st, qa, qb, Q, x: S(Q).x, z: S(Q).z, half: (S(qb).z - S(qa).z) / 2, flip: V.flip }; P.pier = hash(ch('covePier'), st) < 0.5 ? 1 : -1; // (which side the long pier stands on)
    if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); }, planAt = (X) => plan(Math.floor(X)) ?? plan(Math.floor(X) - 1);
  const hold = (X) => { const P = planAt(X); return P ? ease(0, HOLD, Math.min(X - P.a, P.b - X)) : 0; };
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA), real = (p) => liftY(p[1], p[2]) - SEA;
  const off = (i, P) => Math.max(0, P.qa - i, i - P.qb); // samples past the quay's end
  const terr = (i, P) => 1 - ease(22, 33, off(i, P)); // how much of the benches
  const shelf = (i, P) => (1 - ease(74, 92, off(i, P))) * (1 - ease(24, 31, roadY(i))); // how much of the lowest lane, which runs on along the legs
  const laneAt = (i, P, k) => (k === 0 ? Math.max(terr(i, P), shelf(i, P)) : k === 1 ? terr(i, P) : terr2(i, P, k + 1)); // … and of any (LANES)
  const terr2 = (i, P, k = 4) => { const j = 7 * n1(`coveEnd${k}`, P.st + (i > P.Q ? 0.5 : 0), 1), e = [48, 48, 48, 50, 44, 34, 20][k] + j; return 1 - ease(e, e + 24, off(i, P)); }; // … and of the lanes higher up, which run on along the hill
  const top = (i) => Math.max(16, 80 + 7 * n1('coveTop', i, 60) - roadY(i));

  // ---- the shape in plan ----
  // How far out (v) the land ends, u m along; hard: 1 a quay wall … 0 a cliff's foot.
  function shoreV(P, i) {
    const u = S(i).z - P.z, a = Math.abs(u) - P.half, road = S(i).x - P.x, s = u > 0 ? 1 : 0, wob = ease(24, 50, a) * (5 * n2('coveCoast', u, P.st, 23, 1) + 2.4 * n2('coveCoast2', u, P.st, 8, 1));
    const cleft = a < -16 ? 16.5 : 16.5 + 80 * clamp((a + 16) / 45) ** 1.3, head = cleft + 36 * ease(27, 58, a), far = road + 40 + 6 * n2('coveFar', u, P.st, 60, 1);
    return { v: Math.max(a < 60 ? head : mix(head, far, ease(60, 125, a)), road + 16.4) + wob, hard: 1 - ease(9 + 6 * s, 20 + 6 * s, a), a, road, u };
  }
  const floor = (P, v) => (v < 62 ? mix(1.05, 0, clamp((v - 16) / 46)) : v < 108 ? mix(0, -1.9, (v - 62) / 46) : mix(-1.9, -5, clamp((v - 108) / 30))); // the sand

  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], HILL = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const plain = memo(4000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; if (side === MTN) return [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...HILL.map((d) => [20 + d, moor.at(i, d)])]; return SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const outAt = (i, P, v) => { const p = landPt(i, VAL, base(i, VAL) + 30, 0); return 30 + P.x + v - p[0]; }; // v → o
  function col0(i, side) {
    const rows = side === VAL ? NV : NM, h = hold(i), Q = h < 1 ? plain(i * 2 + (side > 0 ? 1 : 0)).slice() : null; if (Q) { while (Q.length < rows) Q.push(Q.at(-1)); if (Q.length > rows) { const e = Q.at(-1); Q.length = rows; Q[rows - 1] = e; } } if (h <= 0) return Q;
    const P = planAt(i), g = roadY(i), C = [], put = (o, Y) => { if (C.length && o < C.at(-1)[0] + 0.05) o = C.at(-1)[0] + 0.05; const p = flat(i, side, o); p[1] = drop(Y, p[2]); C.push([o, p]); };
    C.push([O0, sec(i, side, O0)]);
    if (side === VAL) {
      const s = shoreV(P, i), os = outAt(i, P, s.v), k = s.hard, cut = clamp((g - QUAY) * mix(0.1, 0.62, k), 0.25, 5.4), y1 = g - cut, e = mix(1.6, QUAY, k), strip = Math.min((os - 2.45) * 0.72, mix(1.2, 9, k)), o1 = os - strip;
      const j = (r, A) => A * (1 - k) * n2('coveJut', i + r * 2.1, r * 3.7, 3.3, 1), brow = 0.5 + 0.12 * n1('coveBrow', i, 14);
      put(1.75, g + 0.02); put(2.15, g); put(2.45, y1);
      for (let q = 1; q <= 8; q++) { const t = q / 8, o = mix(2.45, o1, t), cliff = t < brow ? y1 * (1 - 0.2 * t / brow) : mix(y1 * 0.8, e, ease(0, 1, ((t - brow) / (1 - brow)) ** 0.8)), soft = mix(y1, QUAY, t), y = mix(cliff, soft, k) + (1 - ease(0.8, 1, t)) * 0.7 * n2('coveLump', i * DS, o, 9, 7) * clamp((g - 7) / 6); put(o + (q < 8 ? j(q, 1.7) : 0), Math.max(e, y)); }
      put(os - 0.4 - 0.5 * (1 - k), e); put(os, e - 0.02); const f = floor(P, s.v), foot = mix(0.5, Math.max(f, -1.2), k); put(os + mix(1.6, 0.18, k), Math.min(e - 0.3, foot));
      const n = NV - C.length; for (let q = 1; q <= n; q++) { const v = s.v + mix(1.6, 0.18, k) + 118 * (q / n) ** 1.7, y = mix(-0.7 - 4.3 * clamp(q / 4), 1, 0); put(outAt(i, P, v), Math.min(real(C.at(-1)[1]) - 0.01, mix(y, floor(P, v), Math.max(k, 1 - ease(26, 34, s.a))))); }
    } else {
      const w0 = terr(i, P), W2 = [3, 4, 5, 6].map((k) => terr2(i, P, k)), bend = LANES.map((_, k) => (k < 4 ? 0 : (0.5 + 0.55 * (k - 2)) * n1(`coveBend${k}`, i, 27))), hi = ease(25, 34, g), tier = LANES.map((_, k) => (0.55 + 0.1 * k) * n1(`coveTier${k}`, i, 42)), A = HILL_AT.quay, D = HILL_AT.top, sh = shelf(i, P), B = HILL_AT.bank.map((p, q) => (q < 10 ? p.map((v, n) => mix(HILL_AT.wild[q][n], v, sh)) : p));
      for (let q = 1; q < NCTL; q++) { const T = TIER[q], w = q < 10 ? w0 : W2[T - 3], t = hi * (1 - w), v = q < 3 ? w ** 5 : w, o = A[q][0] * v + B[q][0] * (1 - v - t) + D[q][0] * t + (T > 3 ? w * bend[T - 1] * (q > 23 ? 0.4 : 1) : 0), y = A[q][1] * w + B[q][1] * (1 - w - t) + D[q][1] * t + (T ? w * tier[T - 1] : 0); put(o + (q > 3 ? 0.35 * (1 - (q < 8 ? Math.max(w, sh) : w)) * (hash(ch('coveO'), i, q) - 0.5) : 0), g + y + (1 - (q < 8 ? Math.max(w, 0.9 * sh) : w) * (q > 13 && !LANES.includes(q) && !LANES.includes(q - 1) ? 0.45 : 1)) * (q > 3 ? 0.45 + 0.018 * o : 0.1) * (1 - 0.8 * 4 * w * (1 - w)) * n2('coveHill', i * DS, o, 11, 8)); }
      const e = moor.at(i, 140), Y = real(e), Y0 = real(C.at(-1)[1]), o1 = C.at(-1)[0], N = NM - NCTL; for (let q = 1; q <= N; q++) { const u = q / N; if (q === N) C.push([160, e]); else put(mix(o1, 160, u), mix(Y0, Y, u) + 1.6 * n2('coveBack', i, q, 13, 1) * (1 - u * u)); }
    }
    if (C.length !== rows) throw new Error(`cove rows ${C.length}`);
    return h >= 1 ? C : C.map((p, q) => [mix(Q[q][0], p[0], h), p[1].map((v, n) => mix(Q[q][1][n], v, h))]);
  }
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const on = (c) => { const C = col(c, side); if (o < C[0][0] || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); }, A = on(a), B = t > 1e-6 ? on(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => { if (!own(i) || !own(i - 1)) return null; const C = col(i, VAL); for (let k = 4; k < C.length; k++) { const a = real(C[k - 1][1]), b = real(C[k][1]); if (b < 0.12 && a >= 0.12) return base(i, VAL) + mix(C[k - 1][0], C[k][0], (a - 0.12) / (a - b)); } return base(i, VAL) + C.at(-1)[0]; };
  const along = (P, z) => { let lo = P.a, hi = P.b - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S(m).z <= z) lo = m; else hi = m; } return lo + clamp((z - S(lo).z) / Math.max(0.01, S(hi).z - S(lo).z)); }; // the sample beside a point out at sea
  // The land's real height at a point of the plan, by column: [Y, sample, side] or null.
  function find(P, x, z) { let lo = P.a, hi = P.b - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S(m).z <= z) lo = m; else hi = m; } const t = clamp((z - S(lo).z) / Math.max(0.01, S(hi).z - S(lo).z)), X = lo + t, rx = mix(S(lo).x, S(hi).x, t), side = x > rx ? VAL : MTN; const o = (() => { let a = O0, b = 170; for (let n = 0; n < 24; n++) { const m = (a + b) / 2, p = at(X, side, m); if (!p || (side > 0 ? p[0] > x : p[0] < x)) b = m; else a = m; } return (a + b) / 2; })(); const p = at(X, side, o); return p ? { Y: real(p), X, side, o } : null; }

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('coveHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('coveTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  function hue(P, i, side, r, p, fl, id) { // p: the facet's middle [x, y, z]
    const h = (n) => hash(ch('coveBit'), id, n), Y = real(p);
    if (side === VAL) {
      const k = shoreV(P, i).hard;
      if (r >= 14) { if (k > 0.3 || shoreV(P, i).a < 30) { const q = 0.5 + 0.5 * n2('coveSand', p[0], p[2], 15, 24), c = new THREE.Color(SAND[2]).lerp(new THREE.Color(SAND[1]), clamp(q * 1.2 - 0.1)).lerp(new THREE.Color(WETSAND[0]), ease(0.8, 0.12, Y + 0.25 * (q - 0.5))); return c.multiplyScalar(0.985 + 0.03 * h(11)); } return tint(WET, id, 3, 0.12); }
      if (fl < 0.6 && k > 0.5) { if (r >= 13 || Y < 2.6) { const a = r === 13 ? hash(ch('coveCourse'), id) : 0; return Y < 3 && r >= 12 ? tint(WALL, id, 4, 0.12).lerp(new THREE.Color(0x4e4c34), 0.42 + 0.2 * a) : tint(WALL, id, 4, 0.14); } return tint(WALL, id, 4, 0.14); } // (quay walls, weed on their foot)
      if ((r >= 11 && k > 0.35) || (k > 0.8 && r > 3 && Y < QUAY + 0.35)) return new THREE.Color(FLAG[0]).lerp(new THREE.Color(FLAG[1]), clamp(0.5 + 0.7 * n2('coveFlag', p[0], p[2], 9, 14))).multiplyScalar(0.985 + 0.03 * h(12)); // (the quay's floor: worn in broad patches)
      if (r < 5 && fl < 0.86 && Y > roadY(i) - 3.2) return tint(WALL, id, 4, 0.1); // (what holds the road up, all one wall)
      if (Y < 1.3 && k < 0.5) return tint(WET, id, 3, 0.12);
      if (fl < 0.64) { // tilted beds, one hard, one soft; rust and quartz in them; lichen above the spray
        const bed = Math.floor((p[2] * 0.62 + Y * 1.05 + 1.3 * n2('coveBed', p[2], Y, 9, 5)) / 1.7), q = hash(ch('coveBeds'), bed); if (Y > 14 && h(1) < 0.3) return straw(tint(SCRUB, id, 6)); if (Y > 3 && Y < 9 && h(2) < 0.09) return tint(LICHEN, id, 7, 0.1); return q < 0.1 ? tint(RUST, bed, 8, 0.1) : q > 0.96 ? new THREE.Color(QUARTZ) : tint(SLATE, bed, 9, 0.04).multiplyScalar(0.96 + 0.08 * h(3)); }
      if (fl < 0.8 && Y < 8 && h(4) < 0.45) return tint(SLATE, id, 9, 0.08);
      return straw(n2('coveScrub', p[0], p[2], 12, 9) + 0.5 * (h(5) - 0.5) > 0.05 ? tint(SCRUB, id, 6, 0.1) : tint(TURF, id, 10, 0.08));
    }
    const T = TIER[r + 1] ?? 6, w = r < 9 ? terr(i, P) : terr2(i, P, T), g = Y - roadY(i), q = id % 5e5; // (q: the same for both halves of a facet)
    if (r < 7 && w < 0.5 && shelf(i, P) > 0.5 && r > 2) return r === 3 || r === 6 ? tint(WALL, q, 4, 0.1) : r === 4 ? tint(LANE, q, 11, 0.06) : hash(ch('covePlot'), Math.floor(i / 4), 9) < 0.6 ? straw(tint(TURF, q, 10, 0.05)) : tint(FLAG, q, 11, 0.08); // (the lane along the legs)
    if (w > 0.5 && LANES.includes(r + 1)) return tint(WALL, q, 4, 0.1); if (w > 0.5 && LANES.includes(r)) return tint(LANE, q, 11, 0.06); // a lane and the wall that holds it
    if (fl < 0.62 && w > 0.04 && LANES.includes(r + 1)) return tint(WALL, q, 4, 0.1); // (a lane's wall where it dies away into the hill)
    if (w > 0.6 && r < 12) return r < 3 ? tint(FLAG, id, 5, 0.08) : hash(ch('covePlot'), Math.floor(i / 4), T) < 0.5 ? straw(tint(TURF, q, 10, 0.05)) : tint(FLAG, q, 11, 0.08); // (gardens and yards, plot by plot)
    if (fl < 0.62 && r < 6 && g > 0.2) return h(8) < 0.5 || r < 4 ? tint(WALL, q, 4, 0.1) : straw(tint(SCRUB, id, 6, 0.1));
    const high = ease(30, 48, Y), v = n2('coveScrub', p[0], p[2], 19, 15) + 0.25 * (hash(ch('coveBit'), q, 9) - 0.5); return straw(tint(v > -0.25 + 0.75 * high ? SCRUB : TURF, q, 6, 0.05).lerp(new THREE.Color(v > -0.25 + 0.75 * high ? SCRUB[0] : TURF[0]), 0.45));
  }
  // Between the tarmac and the land: flags in the village and along the quay, turf elsewhere. c: what it would be.
  const verge = (i, side, k, c) => { if (!own(i)) return c; const P = plan(i), w = side === MTN ? terr(i, P) : shoreV(P, i).hard; return hash(ch('coveVerge'), i, k + side * 8) < w * 1.4 - 0.2 ? tint(FLAG, i >> 1, k + 20 + side, 0.07) : straw(tint(TURF, i >> 1, k + 40 + side, 0.06)).lerp(c, 0.25); };
  // The harbour's green water, from the sand's edge to the pier and a little past it (surf.js, the sheet's fifth kind).
  function jade(i0, i1, out) {
    const row = (i) => { const e = edge(i); if (e === null) return null; const P = planAt(i), s = shoreV(P, i); if (s.a > 62) return null; const v0 = landPt(i, VAL, e, 0)[0] - P.x, v1 = Math.max(v0 + 4, 150 - 24 * ease(20, 62, s.a)); return Array.from({ length: 6 }, (_, q) => { const v = q ? mix(v0, v1, q / 5) : v0 - 1.5; return { p: landPt(i, VAL, e + v - v0, SEA + 0.115), y: Math.max(ease(118, 150, v) , ease(44, 62, s.a)), v }; }); };
    let A = row(i0); for (let i = i0; i < i1; i++) { const B = row(i + 1); if (A && B) for (let n = 0; n < 5; n++) for (const [q, j] of [[A[n], i], [B[n], i + 1], [B[n + 1], i + 1], [A[n], i], [B[n + 1], i + 1], [A[n + 1], i]]) { out.p.push(...q.p); out.k.push(5, q.y, q.v, S(j).z - (plan(i) ?? planAt(i)).z); out.g.push(0, 0, 0); } A = B; }
  }
  function zip(T, P, Q, f) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], f(...t)); if (go) a++; else b++; } }
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue; const P = plan(i);
      for (const side of [MTN, VAL]) {
        const rows = side === VAL ? NV : NM, end = side === MTN ? rows - 2 : rows - 1;
        for (let j = i; j < i + CELL; j++) { const A = col(j, side), B = col(j + 1, side); for (let r = 0; r < end; r++) {
          if (A[r] === A[r + 1] && B[r] === B[r + 1]) continue; const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], id = j * 64 + r + (side > 0 ? 9e6 : 0);
          const put = (x, y, z, n) => { const m = [0, 1, 2].map((q) => (x[q] + y[q] + z[q]) / 3); T.tri(x, y, z, hue(P, j, side, r, m, flatOf(x, y, z), id + n)); }; // (nothing here overhangs: every facet looks up)
          if ((j + r) & 1) { put(a, d, e, 0); put(a, e, b, 5e5); } else { put(a, d, b, 0); put(d, e, b, 5e5); } } }
        if (side === MTN) zip(T, Array.from({ length: CELL + 1 }, (_, n) => [i + n, col(i + n, side)[rows - 2][1]]), [i, i + CELL].map((j) => [j, col(j, side)[rows - 1][1]]), (a, b, c) => hue(P, i + 2, side, rows - 2, [0, 1, 2].map((q) => (a[1][q] + b[1][q] + c[1][q]) / 3), flatOf(a[1], b[1], c[1]), i * 64 + 63));
      }
      if ((i / CELL) % 2 === 1) yield;
    }
  }

  // ---- the plan of what stands here ----
  const hits = (a, b, by = 0) => { a = a.foot ?? a; b = b.foot ?? b; for (const [p, q] of [[a, b], [b, a]]) for (const [ax, h] of [[p.t, p.W / 2], [p.n, p.D / 2]]) { const d = Math.abs((q.x - p.x) * ax[0] + (q.z - p.z) * ax[1]), e = Math.abs(q.t[0] * ax[0] + q.t[1] * ax[1]) * q.W / 2 + Math.abs(q.n[0] * ax[0] + q.n[1] * ax[1]) * q.D / 2; if (d > h + e + by) return false; } return true; };
  const corners = (s, by = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [s.x + a * (s.W / 2 + by) * s.t[0] + b * (s.D / 2 + by) * s.n[0], s.z + a * (s.W / 2 + by) * s.t[1] + b * (s.D / 2 + by) * s.n[1]]);
  const plans = memo(60, (st) => ({ st }));
  // Worked out over many frames (ready, before anything asks), or in one go if it is asked for sooner.
  const layout = (P) => { const M = plans(P.st); M.job ??= laying(P, M); while (!M.done) M.job.next(); return M; };
  function* ready(i0, i1) { for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (!P) continue; const M = plans(P.st); M.job ??= laying(P, M); while (!M.done) { M.job.next(); if (!M.done) yield; } } }
  function* laying(P, M) {
    const H = [], R = (k) => (n) => hash(ch('coveHouse'), P.st * 4096 + k, n); let K = 0;
    const clearRoad = (s, by) => { for (const [x, z] of [...corners(s.foot ?? s), [s.x, s.z]]) { const f = find(P, x, z); if (!f) return false; const i = Math.round(f.X); for (let j = i - 14; j <= i + 14; j++) if (Math.hypot(x - S(j).x, z - S(j).z) < HALF + by) return false; } return true; };
    // A house at sample X, o m out: front to the sea (n), along the road there (t).
    function lot(X, side, o, W, D, o2 = {}) {
      const p = at(X, side, o); if (!p) return null; const hd = lerp((i) => S(i).h, X) + (o2.turn ?? 0), s = { x: p[0], z: p[2], t: [-Math.sin(hd), -Math.cos(hd)], n: [Math.cos(hd), -Math.sin(hd)], W, D, X, side, o, k: K, ...o2 }, d2 = o2.court?.d ?? 0; if (d2) s.foot = { ...s, foot: undefined, x: s.x + s.n[0] * d2 / 2, z: s.z + s.n[1] * d2 / 2, W: W + 1.1, D: D + d2 };
      if (!clearRoad(s, side === VAL ? 2.7 : 1.7)) return null; if (H.some((q) => hits(s, q, o2.gap ?? -0.02))) return null;
      const n = (u, w) => { const f = find(P, s.x + s.t[0] * u + s.n[0] * w, s.z + s.t[1] * u + s.n[1] * w); return f && f.Y > 3.2 ? f.Y : null; }, a = W / 2, f = D / 2, G = [n(-a, -f), n(a, -f), n(a, f), n(-a, f)], F = n(0, f), K0 = n(0, -f), q = R(K)(20), dc = s.court?.d; if ([...G, F, K0].includes(null)) return null;
      s.lo = Math.min(...G, F, K0); s.hi = Math.max(...G, F, K0); if (s.hi - s.lo > 7) return null;
      if (dc) { // on a shelf of its own, more dug in than held up by its wall
        const c = [n(-a - 0.5, f + dc), n(a + 0.5, f + dc)]; if (c.includes(null)) return null; const w = Math.min(...c); s.Y = Math.min(w + 1.9, Math.max(F + 0.15, (F + K0) / 2 - 0.5)); if (s.Y - Math.max(...c) < 0.3 || Math.max(G[0], G[1]) - s.Y > 4.3 || s.Y - w > 2.2) return null; s.court = { ...s.court, g: c.map((y) => y - s.Y) }; s.road = 1;
      } else if (s.kind !== 'house') s.Y = side === MTN ? Math.max(G[2], G[3], F) + 0.12 : Math.max(s.hi - 0.15, s.lo + 0.2);
      else if (side === VAL && K0 - F > 1.1) { s.Y = K0 + 0.1 + 0.15 * q; s.road = -1; } // (its door at the back, on the side of the road)
      else { s.Y = F + 0.08 + 0.26 * q; s.road = 1; } // its floor is taken at its own door
      s.g = G.map((y) => y - s.Y); if (s.kind === 'house' && Math.min(...s.g) < -4.4) return null; return s;
    }
    const keep = (s) => { if (s) { H.push(s); K++; } return s; };
    // the big ones first
    const e = P.pier > 0 ? 1 : -1, qEnd = (g, d) => (g > 0 ? P.qb + d : P.qa - d);
    keep(lot(qEnd(-e, 1), MTN, 5.8, 12.5, 6.1 * Math.cos(S(qEnd(-e, 1)).h), { kind: 'pub', N: 3 })); keep(lot(P.Q + 3 * e, MTN, 15.1, 8, 6, { kind: 'chapel' }));
    for (const [kind, g, W, D, os] of [['loft', e, 11, 5.6, [7.2, 8.5, 10]], ['lifeboat', -e, 7, 11.5, [9, 10.5, 12]]]) { let s = null; for (let d = 1; d < 16 && !s; d++) for (const o of os) if (!s) { s = lot(qEnd(g, d), VAL, o, W, D, { kind }); } keep(s); if (s && kind === 'lifeboat') { let w = D / 2 + 1; const Y = (q) => find(P, s.x + s.n[0] * q, s.z + s.n[1] * q)?.Y ?? -9; while (w < 45 && Y(w) > s.Y - 1.6) w += 0.25; s.edge = w; s.P = P; const L = w + 14 + D / 2, m = (L - D) / 2; s.foot = { ...s, x: s.x + s.n[0] * m, z: s.z + s.n[1] * m, W: W + 1, D: L }; } } // (nothing on its slip, which starts at the quay's edge)
    // (the land runs straight inland, so where the road turns away the benches are that much shallower)
    const slim = (X) => Math.cos(lerp((i) => S(i).h, X));
    // stepped alleys first, straight up from each lane to the next (o: from … to, m from the road's edge)
    for (const [q, [o0, o1]] of [[2.7, 9.3], [11.9, 18.6], [21.2, 27.8], [30.2, 37.2]].entries()) for (let k = -3; k <= 3; k++) { if (k === 0) yield; const r = R(7000 + q * 16 + k), X = P.Q + (k + 0.5 * (q & 1) + 0.5 * (r(0) - 0.5)) * 17; if (X < P.qa - 15 || X > P.qb + 15 || r(1) < 0.12) continue; const a = at(X, MTN, o0), b = at(X, MTN, o1); if (!a || !b) continue; const y = real(a), rise = real(b) - y; if (rise < 2 || rise > 7.5) continue; const s = lot(X, MTN, (o0 + o1) / 2, 2.2, (o1 - o0) * slim(X), { kind: 'ope', w: 1.6, rise }); if (s) { s.Y = y; keep(s); } }
    // rows: along the lanes, along the bank beside the legs, down the cleft's sides under the road
    const row = function* (from, to, side, o, D, dens, extra = {}) { const dir = Math.sign(to - from) || 1; let X = from, n = 0; for (let t = 0; t < 130 && (to - X) * dir > 0; t++) { if (t % 6 === 5) yield;
      const r = R(K * 7 + t + 1000 * Math.round(o) + (side > 0 ? 500000 : 0) + (from & 1023)), W = (extra.wide ?? 3.9) + 3 * r(0) ** 1.3; if (r(1) > dens) { X += dir * (W + 2) / DS; n = 0; continue; }
      const N = r(2) < (extra.tall ?? 0.24) ? 3 : 2, turn = n === 0 && W < 6 && r(8) < (extra.gable ?? 0.12), pad = turn ? 0.5 : 0, s = lot(X + dir * (W / 2 + pad) / DS, side, o + 0.4 * (r(3) - 0.5), W, (D - 0.5 * r(4)) * (side === MTN && !extra.court ? slim(X) : 1), { kind: 'house', N, turned: turn, turn: (r(5) - 0.5) * (extra.turn ?? 0.05), lod: o < 10 ? 2 : o < 26 ? 1 : 0, seed: r(6), court: extra.court ? { d: extra.court + 0.7 * r(9), top: r(10) < 0.5 ? 'lawn' : 'flags' } : undefined });
      if (s) { keep(s); X += dir * (W + 0.03 + 2 * pad) / DS; if (turn || ++n >= (extra.run ?? 3) + 4 * r(7)) { X += dir * (1.5 + 0.8 * r(11)) / DS; n = 0; } } else X += dir * 0.4; } };
    const reach = 21; for (const [q, o] of [5.7, 15, 24.2].entries()) yield* row(P.qa - reach + q * 2, P.qb + reach - q * 2, MTN, o, 5.7, [0.98, 0.94, 0.9][q], { tall: [0.38, 0.24, 0.15][q] }); yield* row(P.qa - 40, P.qb + 40, MTN, 33.4, 5.7, 0.74, { tall: 0.1 });
    for (const g of [-1, 1]) { for (const o of [6.4, 15, 24, 33]) yield* row(qEnd(g, 3), qEnd(g, 40), VAL, o, 5.6, o < 8 ? 0.72 : 0.84, { turn: 0.12, tall: o < 8 ? 0 : 0.2 }); yield* row(qEnd(g, reach + 13), qEnd(g, reach + 52), MTN, 13.1, 7.4, 0.86, { turn: 0.03, tall: 0.12, wide: 4.6, gable: 0.15, run: 2.4 }); }
    // and up the hill, each on its own shelf above the lane, thinning out as it climbs
    for (const [q, [o0, dens]] of [[39.7, 0.86], [52, 0.72], [65, 0.5]].entries()) { let X = P.qa - 52 + 6 * q; for (let t = 0; t < 40 && X < P.qb + 52 - 6 * q; t++) { if (t % 5 === 4) yield; const r = R(9000 + q * 64 + t), W = 5.6 + 5 * r(0), D = (q ? 5.6 : 5.2) + 0.8 * r(1), d = (q ? 2.3 : 1.7) + (q ? 1.3 : 0.7) * r(2); if (r(3) > dens) { X += (W + 3) / DS; continue; }
      const s = lot(X + W / 2 / DS, MTN, (col(Math.round(X + W / 2 / DS), MTN)?.[LANES[q + 3]]?.[0] ?? o0 - 2.4) + 2.7 + d + D / 2, W, D, { kind: 'house', N: 2, lod: 0, late: W > 7 || r(4) < 0.4, big: W > 8.2, turn: 0.2 * (r(5) - 0.5), turned: W < 6.6 && r(6) < 0.3, seed: r(7), hill: true, court: { d, top: r(8) < 0.7 ? 'lawn' : 'flags' } }); if (s) keep(s); X += (W + 1.6 + 4.5 * r(9) ** 2) / DS; } }
    // who stands next to whom; what the hill leaves open at the back; hips on free ends
    let seen = 0; for (const s of H) { if (++seen % 12 === 0) yield; if (s.kind !== 'house') continue; const r = R(20000 + s.k), beside = (e, by, w = 0, all = false) => { const x = s.x + s.t[0] * e * (s.W / 2 + by) + s.n[0] * w, z = s.z + s.t[1] * e * (s.W / 2 + by) + s.n[1] * w, d = { x, z, t: s.t, n: s.n, W: 0.05, D: 0.05 }; return H.some((q) => q !== s && (all || q.kind !== 'ope') && hits(d, q)); };
      s.free = [-1, 1].map((e) => !beside(e, 0.4)); s.room = [-1, 1].map((e) => ![1, 2.4, 3.6, 4.6].some((b) => beside(e, b, 0, true) || beside(e, b, -2, true))); s.ends = [0, 1].map((e) => { const q = r(e); return !s.free[e] || s.turned ? 'g' : q < 0.27 ? 'h' : q < 0.4 ? 's' : 'g'; }).join('');
      const b = s.side === MTN ? at(s.X, MTN, s.o + s.D / 2 + 0.9) : null; s.behind = b ? real(b) - s.Y : undefined; s.turn = !!s.turned; }
    M.houses = H; yield;
    // the piers: the long one from one flank, half of it straight, then curving over the mouth; a short arm from the other
    const W2 = (u, v) => [P.x + v, P.z + u * e], line = (u, v, a, L, turn, n) => { const out = [[u, v]]; let h = a; const st = L / n; for (let q = 0; q < n; q++) { if (q >= n * 0.45) h += turn / (n * 0.55); u += Math.cos(h) * st; v += Math.sin(h) * st; out.push([u, v]); } return out.map(([a2, b]) => W2(a2, b)); };
    const a0 = P.half + 28; M.piers = [{ line: line(a0, 80, Math.PI * 0.7, 124, Math.PI * 0.36, 30), long: true, sea: e }, { line: line(-a0 - 2, 78, Math.PI * 0.3, 44, -0.2, 11), long: false, sea: -e }];
    // boats: on the sand and leaning, or afloat
    M.boats = []; const B = M.boats; for (let k = 0; k < 90 && B.length < 17; k++) { if (k % 15 === 14) yield; const r = (n) => hash(ch('coveBoat'), P.st * 256 + k, n), v = 25 + 78 * r(0), wide = P.half - 12 + 0.5 * (v - 16), u = (r(1) * 2 - 1) * (wide - 6), [x, z] = W2(u, v), f = find(P, x, z), lug = k === 0 || k === 7, L = lug ? 11.5 : 4.6 + 3.4 * r(2) ** 1.4, Y = floor(P, v); if (!f || f.Y > 1.02) continue; if (B.some((b) => Math.hypot(b.x - x, b.z - z) < (b.L + L) * 0.55 + 1.5)) continue; if (H.some((s) => { if (s.kind !== 'lifeboat') return false; const a = (x - s.x) * s.n[0] + (z - s.z) * s.n[1], b = (x - s.x) * s.t[0] + (z - s.z) * s.t[1]; return a > 0 && a < 34 + L * 0.5 && Math.abs(b) < 3 + L * 0.5; })) continue; if (M.piers.some((q) => q.line.some(([a, b]) => Math.hypot(a - x, b - z) < L * 0.55 + 4.5))) continue; B.push({ x, z, L, Y: Math.max(Y, -0.25), dry: Y > -0.2, yaw: r(3) * 6.28, lug, X: f.X, seed: k + P.st * 97 }); }
    M.lights = []; M.done = true;
  }
  function near(i0, i1) { const out = new Set(); for (let i = i0; i < i1; i += CELL) { const P = own(i) ? plan(i) : null; if (P) out.add(P); } return [...out].map((P) => ({ P, ...layout(P) })); }
  const clear = (P, x, z, r) => { const s = { x, z, t: [1, 0], n: [0, 1], W: r * 2, D: r * 2 }; return !layout(P).houses.some((q) => hits(s, q)); };
  // Dark woodland behind and between the houses up the hill, thinning to thorn and scrub beside the legs; a few pines over it all.
  function* trees(i0, i1) {
    for (let i = i0; i < i1; i++) { if (!own(i) || !own(i - 5) || !own(i + 5)) continue; const P = plan(i), d = off(i, P);
      for (const side of [MTN, VAL]) for (let q = 0; q < (side === MTN ? 10 : 7); q++) { const h = (n) => hash(ch('coveTree'), i * 16 + q, (side > 0 ? 16 : 0) + n), o = side === MTN ? 11 + 84 * h(0) : 5 + 40 * h(0), X = i + h(1), p = at(X, side, o); if (!p) continue; const Y = real(p), s = side === VAL ? shoreV(P, i) : null; if (s && (s.hard > 0.3 || Y < 9 || p[0] - P.x > s.v - 14 || d < 45)) continue;
        const low = side === MTN && terr(i, P) > 0.05; if (low && o < 39) continue; let lane = 9; if (side === MTN) for (const [k, r] of LANES.entries()) if (laneAt(i, P, k) > 0.3) { const c = col(i, MTN)[r][0]; lane = Math.min(lane, o < c ? c - o : Math.max(0, o - c - 2.7)); }
        const wood = side === MTN ? (1 - ease(62, 100, d)) * ease(26, 36, o) * (1 - 0.55 * ease(70, 92, o)) : 0, thick = ease(0, 0.35, n2('coveClump', i, o, 13, 12)), dense = wood * (0.62 + 0.38 * ease(-0.4, 0.1, n2('coveWood', i, o, 19, 16)));
        if (h(2) < dense * 0.46) { const z = 0.56 + 0.5 * h(3), pine = h(5) < 0.1, R = 3.3 * z; if (lane < R * 0.55 || !clear(P, p[0], p[2], R * 1.35)) continue; yield { kind: pine ? 'oak' : 'plain', q: h(6), p, yaw: h(7) * 6.28, z: pine ? z * 1.25 : z, zy: z * (pine ? 1.4 : 1.05 + 0.3 * h(9)), hex: [0x31502f, 0x3a5a33, 0x2b472d, 0x44643a, 0x355138][Math.floor(h(8) * 5)], mh: -1 }; continue; }
        const z = 1.7 + 1.3 * thick + 2.2 * h(3) * h(10); if (h(4) > (side === MTN ? 0.08 + 0.5 * thick + 0.5 * wood : 0.06 + 0.4 * thick) * (q < 7 ? 1 : 0.4) || lane < z * 0.7 || !clear(P, p[0], p[2], 0.95 * z)) continue;
        yield { kind: h(5) < 0.12 ? 'thorn' : 'dome', q: h(6), p, yaw: h(7) * 6.28, z: h(5) < 0.12 ? 0.75 + 0.18 * z : z, zy: h(5) < 0.12 ? 0.7 + 0.16 * z : z * 0.92, hex: [0x3f5a30, 0x4a6636, 0x38522c, 0x5b6d36][Math.floor(h(8) * 4)], mh: h(9) < 0.5 ? -1 : 0.96 }; } }
  }
  // Close to: gorse in flower, long grass.
  function* dress(i0, i1, T, kit) {
    yield* ready(i0, i1);
    for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 0.5) continue; const P = plan(i), d = off(i, P);
      for (const side of [MTN, VAL]) { if (side === MTN ? terr(i, P) > 0.05 : shoreV(P, i).hard > 0.2) continue; const id = i * 2 + (side > 0 ? 1 : 0), h = (n) => hash(ch('coveDress'), id, n);
        for (let k = 0; k < 3; k++) if (h(k) < 0.5) { const p = at(i + h(3 + k), side, (side === VAL ? 2.7 : 1.6) + 9 * h(6 + k) ** 2); if (p && clear(P, p[0], p[2], 0.5)) kit.bents(T, p, 0.24 + 0.3 * h(9 + k), kit.tint([0x94a257, 0x84994c, 0xa9a968, 0x769046], id * 4 + k, 5, 0.12), id * 4 + k, false); } void d; }
      if (i % 16 === 0) yield; }
  }
  const marks = (a, b) => near(a, b).map(({ P, houses, piers, boats }) => ({ m: [P.a * DS, P.b * DS], flip: P.flip, quay: [P.qa * DS, P.qb * DS], pier: P.pier, houses: houses.length, kinds: houses.reduce((m, s) => ({ ...m, [s.kind]: (m[s.kind] ?? 0) + 1 }), {}), boats: boats.length, gap: Math.hypot(piers[0].line.at(-1)[0] - piers[1].line.at(-1)[0], piers[0].line.at(-1)[1] - piers[1].line.at(-1)[1]) }));
  return { ready, verge, jade, own, ground, edge, top, at, find, along, plan, near, layout, clear, hold, build, trees, dress, marks, real, roadY, drop, floor, shoreV, terr, terr2, lane: laneAt, shelf, off, QUAY, LANES, row: (i, q, side = MTN) => col(i, side)[q] };
}
