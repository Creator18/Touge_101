import * as THREE from 'three';
import { straw } from './coast.js';

// England's sunken lane and beech wood (design/zones/sunken-lane.md). A lane between hedge banks sinks into the ground: walls of
// yellow-brown sandstone, roots and ferns, leaves meeting overhead. It climbs out into a beech wood, pale stems on a copper floor,
// round one tight bend, and leaves the trees for an open slope above the sea. Half of them run the other way.
//
//   const holl = createHolloway({ … });
//   holl.own(i), ground(i, side, o), edge(i), top(i), at(X, side, o)     as limestone.js; the land here begins 1.15 m from the road's edge
//   holl.part(X)                 { hedge, deep, wood, view }: how much of each it is at X (they add up to 1)
//   yield* holl.build(i0, i1, T), holl.trees(i0, i1), holl.hedges(i0, i1), holl.dress(i0, i1, T, kit), holl.marks(i0, i1)
//
// X, i: samples along the road. y: metres above the road beside it. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, HOLD = 12, FULL = 625, O0 = 1.15;
const SAND = [0xa38458, 0x94774f, 0xae8f63, 0x9c8059, 0x876c49], BED = [0x6c5638, 0x77603f], EARTH = [0x6e5238, 0x7a5c3f, 0x644a33], IVY = [0x2f4a30, 0x37553a, 0x41603a, 0x2b452e], MOSS = [0x5d7440, 0x687f47];
const TURF = [0x6a8a3e, 0x779548, 0x86a050, 0x93a657], LUSH = [0x557a35, 0x628740, 0x4c6e31], LITTER = [0x8c6643, 0x81603f, 0x96704a, 0x7a5a3e, 0x9d7a53], CHALKY = [0xc9bfa6, 0xbdb299], ROCK = [0xa98d64, 0x9b8058, 0xb69a70], WET = [0x6f5f48, 0x625440], ROOT = [0x6f5f4c, 0x635443, 0x7d6c56];
// Each part's land, both sides: [m from the road's edge, m up]; `crest`: where the near rows end and the far ones begin.
const LAND = {
  [-1]: {
    hedge: { crest: 4.5, P: [[1.15, 0.03], [1.3, 0.25], [1.5, 0.8], [1.75, 1.35], [2, 1.7], [2.5, 1.85], [3.1, 1.8], [4.5, 1.4], [8, 1.6], [15.5, 2.8], [30, 6], [55.5, 12]] },
    deep: { crest: 6.5, P: [[1.15, 0.03], [1.25, 0.35], [1.5, 1.4], [1.8, 2.6], [2.35, 3.6], [3.4, 5], [5, 6.8], [6.5, 7.6], [10.5, 8.4], [18, 9.6], [28, 11.6], [55.5, 18]] },
    wood: { crest: 10, P: [[1.15, 0.03], [1.5, 0.2], [2, 0.5], [2.8, 1.1], [3.8, 1.8], [5.5, 3], [10, 5.2], [15.5, 7.6], [25.5, 11.6], [38, 16.5], [55.5, 24]] },
    view: { crest: 8, P: [[1.15, 0.03], [1.5, 0.2], [2.4, 0.45], [4.5, 1], [8, 1.7], [12, 2.6], [25.5, 5.5], [55.5, 12]] } },
  [1]: {
    hedge: { crest: 4.5, P: [[1.15, 0.03], [1.3, 0.25], [1.5, 0.75], [1.75, 1.15], [2, 1.4], [2.4, 1.5], [2.9, 1.45], [4.5, 0.5], [10, -0.4], [20.5, -2.2], [35, -6], [55.5, -14]] },
    deep: { crest: 6.5, P: [[1.15, 0.03], [1.25, 0.35], [1.55, 1.3], [1.95, 2.4], [2.6, 3.2], [4, 4.4], [5.4, 5.1], [7.5, 5.4], [12, 5.2], [15.5, 4.6], [22, 2.4], [30.5, -1], [42, -7], [55.5, -14]] },
    wood: { crest: 6, P: [[1.15, 0.05], [1.4, 0.3], [1.8, 0.42], [2.3, 0.35], [3, -0.5], [4.2, -2], [5.8, -3.6], [10, -6.4], [15.5, -9], [25.5, -13.4], [40, -19], [55.5, -25]] },
    view: { crest: 4.5, P: [[1.15, 0.03], [1.4, 0.35], [1.7, 0.6], [2, 0.7], [2.5, 0.68], [3, 0.5], [4.5, -0.1], [7.5, -1.1], [13, -3.2], [20, -6.6], [35.5, -13], [55.5, -21]] } } };
const NEARN = 11, FARN = 7, NCTL = NEARN + FARN, ROWS = 26;
// The parts in order, by u: 0 … FULL.
const KEYS = [[0, 'hedge'], [118, 'hedge'], [152, 'deep'], [262, 'deep'], [300, 'wood'], [502, 'wood'], [530, 'view'], [FULL, 'view']];
export const TIGHT = [366, 408], LEAD = [318, 366]; // (where the road's one tight bend is wanted, and the one that swings out before it: world.js)

export function createHolloway({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor, flip }) {
  const memo = (max, f) => { const m = new Map(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const mine = (i) => regionW(i, 'holloway') >= 0.999 && S(i).tun < 0 && !(ravine(i) > 0);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  // One visit, end to end: { a, b, flip }.
  const runs = new Map();
  function plan(i) { const q = Math.floor(i / CELL); if (!cell(q)) return null; let P = runs.get(q); if (P) return P; let a = q, b = q; while (cell(a - 1)) a--; while (cell(b + 1)) b++; P = { a: a * CELL, b: (b + 1) * CELL, st: S(i).st }; P.flip = flip(P.st); if (runs.size > 4000) runs.clear(); for (let k = a; k <= b; k++) runs.set(k, P); return P; }
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const endOf = (X) => { const P = plan(Math.floor(X)) ?? plan(Math.floor(X) - 1); return P ? Math.min(X - P.a, P.b - X) : 0; };
  const hold = (X) => ease(0, HOLD, endOf(X)), inner = (X) => ease(10, 90, endOf(X));
  const uOf = (X) => { const P = plan(Math.floor(X)) ?? plan(Math.floor(X) - 1); return P ? ((P.flip ? P.b - X : X - P.a) * FULL) / (P.b - P.a) : 0; };
  const part = memo(20000, (X) => { const u = uOf(X), out = { hedge: 0, deep: 0, wood: 0, view: 0 }; let k = 1; while (k < KEYS.length - 1 && KEYS[k][0] < u) k++; const t = ease(KEYS[k - 1][0], KEYS[k][0], u); out[KEYS[k - 1][1]] += 1 - t; out[KEYS[k][1]] += t; return out; });
  const slumpAt = (u) => 1 - ease(4, 11, Math.abs(u - 208)); // (half way along the deep part one bank has slipped: light comes in)
  const slumpSide = (X) => { const P = plan(Math.floor(X)) ?? plan(Math.floor(X) - 1); return P && hash(ch('hollSlump'), P.st) < 0.5 ? MTN : VAL; };
  const slump = (X, side) => (side === slumpSide(X) ? slumpAt(uOf(X)) : 0);
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA), real = (p) => liftY(p[1], p[2]) - SEA;
  const top = (i) => { const w = part(i), h = inner(i); return mix(16, 34 * (w.hedge + w.view) + 52 * w.deep + 62 * w.wood + 6 * n1('hollTop', i, 80), h); }; // m the hill stands above the road, far up (moor.js)

  // ---- the cross-sections ----
  const FIT = {}; // each part's land as NCTL points: NEARN from the road to the crest, evenly along the ground, FARN beyond
  for (const side of [-1, 1]) { FIT[side] = {}; for (const [name, { crest, P }] of Object.entries(LAND[side])) {
    const yAt = (o) => { let k = 1; while (k < P.length - 1 && P[k][0] < o) k++; const [a, b] = [P[k - 1], P[k]]; return mix(a[1], b[1], clamp((o - a[0]) / (b[0] - a[0]))); }, N = P.filter((p) => p[0] < crest).concat([[crest, yAt(crest)]]), len = [0]; for (let k = 1; k < N.length; k++) len.push(len[k - 1] + Math.hypot(N[k][0] - N[k - 1][0], N[k][1] - N[k - 1][1]));
    const out = []; for (let q = 0; q < NEARN; q++) { const L = (len.at(-1) * q) / (NEARN - 1); let k = 1; while (k < N.length - 1 && len[k] < L) k++; const t = clamp((L - len[k - 1]) / Math.max(1e-6, len[k] - len[k - 1])); out.push([mix(N[k - 1][0], N[k][0], t), mix(N[k - 1][1], N[k][1], t)]); }
    for (let q = 1; q <= FARN; q++) { const o = crest * (55.5 / crest) ** (q / FARN); out.push([o, yAt(o)]); } FIT[side][name] = out; } }
  const NEARS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], HILL = [5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [O0, 1.7, 2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const sec = (i, side, o) => { const L = section(i, side), b = base(i, side) + o; let k = 1; while (k < L.length - 1 && L[k][0] < b) k++; const p = L[k - 1], q = L[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); };
  const plain = memo(8000, (key) => { const side = key & 1 ? VAL : MTN, i = key >> 1; if (side === MTN) return [...NEARS.map((o) => [o, o < 2.5 ? sec(i, MTN, o) : moor.spot(i, MTN, o)]), ...HILL.map((d) => [20 + d, moor.at(i, d)])]; return SEAS.map((o) => [o, sec(i, VAL, o)]); });
  const flat = (i, side, o) => { if (side === MTN && o > 20) { const p = moor.at(i, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; } return landPt(i, side, base(i, side) + o, 0); };
  const col0 = (i, side) => {
    const h = hold(i), Q = h < 1 ? plain(i * 2 + (side > 0 ? 1 : 0)).slice() : null, C = []; if (Q) while (Q.length < ROWS) Q.push(Q.at(-1)); if (h <= 0) return Q;
    const w = part(i), g = roadY(i), F = FIT[side], sl = slump(i, side), low = Math.min(1, Math.max(0.1, (g - 6) / 42)), swell = 1 + (0.17 * n1(side > 0 ? 'hollDeepV' : 'hollDeepM', i, 17) + 0.06 * n1('hollDeep2', i, 5)) * (w.deep + 0.6 * w.hedge), put = (o, Y) => { const p = flat(i, side, o); p[1] = drop(Math.max(0.03, Y), p[2]); C.push([o, p]); };
    const gate = w.hedge > 0.5 ? gateNear(i, side) : 0; let last = 0;
    for (let q = 0; q < NCTL; q++) {
      let o = 0, y = 0; for (const n of ['hedge', 'deep', 'wood', 'view']) if (w[n] > 0) { o += F[n][q][0] * w[n]; y += F[n][q][1] * w[n]; }
      if (q === 0) { C.push([O0, sec(i, side, O0)]); last = O0; continue; }
      const near = q < NEARN, face = w.deep * clamp((y - 0.2) / 1.2) * (near ? 1 : 0.4); y = y > 0.3 ? 0.3 + (y - 0.3) * swell : y < 0 ? y * low : y;
      if (sl > 0 && y > 0.5) { y *= 1 - 0.62 * sl * (near ? 1 : clamp(1 - (o - 6) / 26)); o += near ? 1.6 * sl * (q / NEARN) : 0; }
      if (gate > 0 && q > 1) y = mix(y, 0.1 + 0.05 * q * (side === MTN ? 1 : -0.6), gate * (near ? 1 : 0.4 * clamp(1 - (o - 5) / 12)));
      if (face > 0 && near) o += face * (0.3 * (hash(ch('hollBed'), q, side) - 0.4) + 0.34 * (hash(ch('hollRock'), i, q * 2 + (side > 0 ? 1 : 0)) - 0.5) + 0.35 * n1(side > 0 ? 'hollButtV' : 'hollButtM', i, 4.2));
      else o += (near ? 0.12 : 0.5) * (hash(ch('hollO'), i, q * 2 + (side > 0 ? 1 : 0)) - 0.5) * (q > 1 ? 1 : 0);
      y += (near ? 0.1 * (1 - w.hedge * 0.4) : 0.5 + 0.35 * w.wood) * n2(side > 0 ? 'hollLumpV' : 'hollLumpM', i * DS, o, near ? 5 : 13, near ? 1.6 : 9) * (q > 1 ? 1 : 0);
      o = Math.max(last + 0.05, o); last = o; put(o, g + y);
    }
    if (side === MTN) { const e = moor.at(i, 140), Y = real(e), Y0 = real(C.at(-1)[1]), N = ROWS - NCTL; for (let q = 1; q <= N; q++) { const u = q / N; if (q === N) C.push([160, e]); else put(mix(last, 160, u), mix(Y0, Y, 0.72 * u + 0.28 * ease(0, 1, u)) + 2.2 * n2('hollBrow', i, q, 13, 1) * (1 - u * u)); } }
    else { const Y0 = real(C.at(-1)[1]), jut = (r) => 3.4 * n2('hollSea', i, r * 3.7, 9, 1) + 1.8 * n2('hollSea2', i, r * 5.3, 3.1, 1), brow = last + 9 + 5 * n1('hollBrowV', i, 24), Yb = Y0 - Math.min(4, Y0 * 0.2); put(brow, Yb); for (let q = 1; q <= 5; q++) put(brow + jut(q) * 0.6 * clamp(Yb / 12) + (Yb * 0.3 + 4) * (q / 5), mix(Yb, 2.6, (q - (q === 2 || q === 4 ? 0.3 : 0)) / 5)); const e = brow + Yb * 0.3 + 5; put(e + 5, 0.9); put(e + 11 + 2 * n1('hollShore', i, 8), 0.03); }
    while (C.length < ROWS) C.push(C.at(-1)); if (C.length > ROWS) throw new Error(`holloway rows ${C.length}`);
    return h >= 1 ? C : C.map((p, q) => [mix(Q[q][0], p[0], h), p[1].map((v, n) => mix(Q[q][1][n], v, h))]);
  };
  const cols = { [MTN]: memo(6000, (i) => col0(i, MTN)), [VAL]: memo(6000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  // Two gateways in the hedge banks, one a side.
  const gates = memo(500, (st) => [0, 1].map((k) => ({ u: (k ? 88 : 48) + 14 * (hash(ch('hollGate'), st, k) - 0.5), side: (hash(ch('hollGate'), st, 2) < 0.5) === !!k ? MTN : VAL })));
  function gateNear(i, side) { const P = plan(i) ?? plan(i - 1); if (!P) return 0; let v = 0; for (const g of gates(P.st)) if (g.side === side) v = Math.max(v, 1 - ease(1.4, 2.6, Math.abs(uOf(i) - g.u))); return v; }
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const on = (c) => { const C = col(c, side); if (o < C[0][0] || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); }, A = on(a), B = t > 1e-6 ? on(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A; };
  const ground = (i, side, o) => (o < O0 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => (own(i) && own(i - 1) ? base(i, VAL) + col(i, VAL).at(-1)[0] : null);

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('hollHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('hollTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  const floorOf = (i, side, o) => { const w = part(i); return Math.max(w.wood, w.deep * clamp((o - 5) / 3) * (1 - ease(19, 30, o))); }; // (how much it lies under trees)
  function hue(i, side, r, o, fl, id) {
    const w = part(i), h = (n) => hash(ch('hollBit'), id, n), x = i * DS;
    if (r >= NCTL && side === VAL) { if (r >= ROWS - 3) return tint(WET, id, 1, 0.12); return fl > 0.62 ? straw(tint(TURF, id, 2)) : tint(ROCK, (i >> 2) * 8 + r, 3, 0.1).lerp(tint(ROCK, id, 4), 0.4); }
    const wood = floorOf(i, side, o) * (side === VAL ? 1 - ease(50, 62, o) : 1 - ease(118, 140, o));
    if (w.deep > 0.35 && fl < 0.72 && r < NEARN) {
      const u = r / NEARN, v = n2(side > 0 ? 'hollIvyV' : 'hollIvyM', i, r, 4.5, 3) + 0.4 * (h(0) - 0.5), sl = slump(i, side);
      if (sl > 0.4) return tint(EARTH, id, 5, 0.12).lerp(tint(SAND, id, 6), 0.35);
      if (u < 0.5) return v > 0.12 ? straw(tint(IVY, id, 7, 0.12)) : r % 3 === 0 ? tint(BED, id, 8, 0.1) : tint(SAND, (i >> 1) * 16 + r, 9, 0.12);
      return v > -0.3 ? straw(tint(IVY, id, 7, 0.14)) : tint(EARTH, id, 5, 0.12);
    }
    if (h(1) < wood) { const v = n2('hollMoss', x, o, 9, 6); return v > 0.2 + 0.3 * h(7) ? straw(tint(MOSS, id, 10, 0.1)) : fl < 0.8 && h(2) < 0.03 ? tint(CHALKY, id, 11, 0.08) : fl < 0.72 && r < NEARN ? tint(EARTH, id, 5, 0.12) : tint(LITTER, (i >> 1) * 40 + r, 12, 0.04).lerp(tint(LITTER, id, 15), 0.45).lerp(new THREE.Color(n2('hollDamp', x, o, 16, 8) > 0 ? 0x5a4a38 : 0xb39468), 0.34 * Math.abs(n2('hollDamp', x, o, 16, 8)) + 0.06); }
    if (fl < 0.6 && r < NEARN && h(3) < 0.08) return tint(EARTH, id, 13, 0.1);
    const lush = o < 5 || w.hedge > 0.5, v = clamp(0.5 + 0.5 * n2('hollTurf', x, o, 34, 20) + 0.2 * (h(4) - 0.5), 0, 0.999); return straw(lush && h(5) < 0.7 ? tint(LUSH, id, 14, 0.07) : new THREE.Color(TURF[Math.floor(v * TURF.length)]).multiplyScalar(0.97 + 0.06 * h(6)));
  }
  // The strip between the tarmac and the banks: turf in the open, mud and leaves under the trees. c: what it would be.
  const verge = (i, side, kk, c) => { const k = kk + (side > 0 ? 8 : 0); if (!own(i)) return c; const w = part(i), v = Math.max(w.deep, w.wood); return hash(ch('hollVerge'), i, k) < v * 1.15 - 0.1 ? (hash(ch('hollVerge2'), i, k) < 0.35 ? tint(EARTH, i, k + 40, 0.12) : tint(LITTER, i, k + 50, 0.14)) : c; };
  // ---- the build ----
  function zip(T, P, Q, f) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], f(...t)); if (go) a++; else b++; } }
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue;
      for (const side of [MTN, VAL]) {
        const end = side === MTN ? ROWS - 2 : ROWS - 1;
        for (let j = i; j < i + CELL; j++) { const A = col(j, side), B = col(j + 1, side); for (let r = 0; r < end; r++) { const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], id = j * 32 + r + (side > 0 ? 9e6 : 0), o = (A[r][0] + A[r + 1][0]) / 2, in_ = r >= NCTL && side === VAL ? [a[0] - 60, a[1] - 40, a[2]] : [a[0] + side * 30, a[1] - 60, a[2]]; if (A[r] === A[r + 1] && B[r] === B[r + 1]) continue; if ((j + r) & 1) { T.tri(a, d, e, hue(j, side, r, o, flatOf(a, d, e), id), in_, -1); T.tri(a, e, b, hue(j, side, r, o, flatOf(a, e, b), id + 5e5), in_, -1); } else { T.tri(a, d, b, hue(j, side, r, o, flatOf(a, d, b), id), in_, -1); T.tri(d, e, b, hue(j, side, r, o, flatOf(d, e, b), id + 5e5), in_, -1); } } }
        if (side === MTN) zip(T, Array.from({ length: CELL + 1 }, (_, n) => [i + n, col(i + n, side)[ROWS - 2][1]]), [i, i + CELL].map((j) => [j, col(j, side)[ROWS - 1][1]]), (a, b, c) => hue(i + 2, side, ROWS - 2, 140, flatOf(a[1], b[1], c[1]), i * 32 + 31));
      }
      if ((i / CELL) % 2 === 1) yield;
    }
  }
  // ---- what grows ----
  const LEAF = [0x6d9a42, 0x7aa64a, 0x628d3d, 0x86ae52], LANE = [0x4d763a, 0x588340, 0x446a36, 0x678f47];
  // { kind, q, p: its foot, yaw, z, zy, hex, mh }
  function* trees(i0, i1) {
    const near = (i, a, b) => { for (let j = Math.floor(i) - a; j <= i + b; j++) if (!own(j)) return false; return true; };
    for (let i = i0; i < i1; i++) {
      if (!own(i) || !near(i, 5, 5)) continue; const w = part(i);
      // the vault: from both lips, leaning over the lane
      if (w.deep > 0.45) for (const side of [MTN, VAL]) { const h = (n) => hash(ch('hollArch'), i, (side > 0 ? 1 : 0) * 16 + n); if (h(0) < 0.8 && slump(i, side) < 0.3 && !(slumpAt(uOf(i)) > 0.5 && h(6) < 0.6)) { const p = at(i + 0.8 * h(1), side, 3.1 + 1.3 * h(2)); if (p) yield { kind: 'arch', q: h(3), p, yaw: S(i).h + (side === VAL ? Math.PI : 0) + 0.9 * (h(4) - 0.5), z: 0.92 + 0.22 * h(5), zy: 0.9 + 0.25 * h(7), hex: LANE[Math.floor(h(8) * 4)], mh: h(9) < 0.5 ? 0.6 : 0.95, side, X: i }; }
        for (let q = 0; q < 3; q++) if (h(20 + q) < 0.3) { const p = at(i + h(23 + q), side, 7.5 + q * 5 + 4 * h(26 + q)); if (p) yield { kind: 'plain', q: h(29 + q), p, yaw: h(32 + q) * 6.28, z: 0.95 + 0.4 * h(35 + q), zy: 0.9 + 0.3 * h(38 + q), hex: LANE[Math.floor(h(41 + q) * 4)], mh: 0.9 }; } }
      if (w.view + w.hedge > 0.6) for (const side of [MTN, VAL]) { const h = (n) => hash(ch('hollField'), i, (side > 0 ? 1 : 0) * 16 + n); if (h(0) < 0.022) { const o = side === MTN ? 14 + 60 * h(1) : 14 + 24 * h(1), p = at(i, side, o); if (p) yield { kind: 'oak', q: h(2), p, yaw: h(3) * 6.28, z: 0.8 + 0.3 * h(4), zy: 0.8 + 0.3 * h(5), hex: LEAF[Math.floor(h(6) * 4)], mh: 0.86 }; } if (side === MTN && h(7) < 0.5) { const o = 70 + 85 * h(8), p = at(i, side, o); if (p && n2('hollCopse', i, o, 22, 30) > 0) yield { kind: 'plain', q: h(9), p, yaw: h(10) * 6.28, z: 1.1 + 0.4 * h(11), zy: 1.1 + 0.4 * h(12), hex: LEAF[Math.floor(h(13) * 4)], mh: 0.86 }; } }
    }
    // under them: a few young beeches and hollies
    for (let i = i0; i < i1; i++) if (own(i) && near(i, 5, 5) && part(i).wood > 0.7) for (const side of [MTN, VAL]) { const h = (n) => hash(ch('hollYoung'), i, (side > 0 ? 1 : 0) * 16 + n); if (h(0) > 0.17) continue; const p = at(i, side, 2.6 + 26 * h(1) ** 1.5), holly = h(2) < 0.4; if (p) yield { kind: holly ? 'dome' : 'ledge', q: h(3), p, yaw: h(4) * 6.28, z: holly ? 1.2 + 1.1 * h(5) : 0.4 + 0.35 * h(5), zy: holly ? 1.9 + 1.6 * h(6) : 0.45 + 0.4 * h(6), hex: holly ? 0x3a5a3c : LEAF[Math.floor(h(7) * 4)], mh: holly ? -1 : 0.66 }; }
    // the beech wood: a loose net, about 9 m each way
    const G = 4.4; for (let k = Math.floor(i0 / G) - 1; k <= i1 / G + 1; k++) for (const side of [MTN, VAL]) for (let q = 0; q < (side === MTN ? 14 : 6); q++) {
      const h = (n) => hash(ch('hollBeech'), k * 32 + q, (side > 0 ? 1 : 0) * 16 + n), X = (k + 0.5 * (q & 1) + 0.2 + 0.55 * h(0)) * G, o = 5.2 + q * 8.6 + 4.6 * h(1); if (X < i0 || X >= i1 || !own(Math.floor(X)) || !near(X, 5, 5)) continue; const w = part(Math.floor(X)), u = uOf(X), glade = (1 - ease(9, 17, Math.abs(u - 392))) * clamp(1.5 - o / 26);
      if (w.wood < 0.12 + 0.75 * h(2) || h(3) < 0.1 + 0.95 * glade) continue; const p = at(X, side, o); if (!p) continue; const old = q === 0 && h(4) < 0.045, edge2 = w.wood < 0.9;
      yield { kind: old ? 'pollard' : q < 2 ? 'beech' : 'beechFar', q: h(5), p, yaw: h(6) * 6.28, z: (0.86 + 0.32 * h(7)) * (edge2 ? 0.92 : 1), zy: (0.88 + 0.26 * h(8)) * (edge2 ? 0.85 : 1), hex: LEAF[Math.floor(h(9) * 4)], mh: [0.62, 0.7, 0.97, 0.66, 0.86][Math.floor(h(10) * 5)] };
    }
  }
  // The clipped hedges on the banks: runs of { p, n, w } for grove.hedge().
  function* hedges(i0, i1) {
    for (const side of [MTN, VAL]) { let run = []; const flush = function* () { if (run.length > 1) yield run; run = []; };
      for (let i = i0; i <= i1; i++) { const ok = own(i) && own(i - 1) && part(i).hedge > 0.55 && hold(i) > 0.8 && gateNear(i, side) < 0.05; if (!ok) { yield* flush(); continue; } const p = at(i, side, 2.55), H = S(i).h; if (!p) { yield* flush(); continue; } run.push({ p, n: [Math.cos(H), -Math.sin(H)], w: hash(ch('hollHedge'), i, side) }); }
      yield* flush(); }
  }
  // Close to: roots down the walls, ferns, long grass, litter heaps, fallen trunks.
  function* dress(i0, i1, T, kit) {
    const off = (p, i, side, d, dy = 0) => { const H = S(i).h; return [p[0] - Math.cos(H) * side * d, p[1] + dy, p[2] + Math.sin(H) * side * d]; };
    const bar = (P, hex) => { for (let k = 0; k + 1 < P.length; k++) { const [a, ra] = P[k], [b, rb] = P[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, ux = -dz / (Math.hypot(dx, dz) || 1), uz = dx / (Math.hypot(dx, dz) || 1), vx = dy * uz / l, vy = (dz * ux - dx * uz) / l, vz = -dy * ux / l, ring = (p, r) => [0, 1, 2, 3].map((n) => { const c = [1, 0, -1, 0][n] * r, s = [0, 1, 0, -1][n] * r; return [p[0] + ux * c + vx * s, p[1] + vy * s, p[2] + uz * c + vz * s]; }), A = ring(a, ra), B = ring(b, rb), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; for (let n = 0; n < 4; n++) T.quad(A[n], A[(n + 1) % 4], B[(n + 1) % 4], B[n], hex.clone().multiplyScalar(n === 1 ? 1.08 : n === 3 ? 0.78 : 0.94), m, -1); } };
    const fern = (p, r, i, side, key) => { const n = 4 + Math.floor(hash(ch('hollFern'), key, 0) * 3), H = S(i).h, face = Math.atan2(-Math.cos(H) * side, Math.sin(H) * side); for (let k = 0; k < n; k++) { const h = (q) => hash(ch('hollFern'), key, k * 8 + q), a = face + ((k + 0.5) / n - 0.5) * 3 + 0.4 * (h(1) - 0.5), l = r * (0.75 + 0.5 * h(2)), dx = Math.sin(a), dz = Math.cos(a), w = l * 0.17, up = 0.45 + 0.3 * h(3), m = [p[0] + dx * l * 0.5, p[1] + l * up, p[2] + dz * l * 0.5], t = [p[0] + dx * l, p[1] + l * (up - 0.5), p[2] + dz * l], L = [m[0] + dz * w, m[1] - 0.02, m[2] - dx * w], R = [m[0] - dz * w, m[1] - 0.02, m[2] + dx * w], c = kit.tint([0x5f8a3e, 0x6f9a48, 0x50783a], key * 8 + k, 7, 0.14), d = c.clone().multiplyScalar(0.72), up2 = [m[0], m[1] - 9, m[2]]; T.tri(p, L, R, c, up2, -1); T.tri(L, t, R, c, up2, -1); const dn = [m[0], m[1] + 9, m[2]]; T.tri(p, L, R, d, dn, -1); T.tri(L, t, R, d, dn, -1); } };
    for (let i = i0; i < i1; i++) {
      if (!own(i) || hold(i) < 0.5) continue; const w = part(i);
      for (const side of [MTN, VAL]) { const id = i * 2 + (side > 0 ? 1 : 0), h = (n) => hash(ch('hollDress'), id, n);
        const shed = Math.max(w.deep * 0.7, w.wood); if (shed > 0.3) for (let k = 0; k < 13 * shed; k++) { // leaves lying: thick along the tarmac's edge, copper and straw
          const g = (n) => hash(ch('hollLeaf'), id * 16 + k, n), o = w.deep > w.wood ? 0.2 + 1.1 * g(0) : 0.15 + 7 * g(0) ** 2, p = o < O0 ? landPt(i, side, base(i, side) + o, 0) : at(i + g(1), side, o); if (!p) continue; if (o < O0) p[1] = sec(i, side, Math.max(0.12, o))[1] + 0.02; const a = g(2) * 6.28, r = 0.1 + 0.13 * g(3), c = kit.tint([0xb98247, 0xa5683a, 0xc99a5a, 0x8f5a34, 0xd1ab6a], id * 16 + k, 9, 0.12), q = (n, e) => { const X = p[0] + Math.cos(a + n) * r * e, Z = p[2] + Math.sin(a + n) * r * e; return [X, p[1] + 0.05 + (n === 0 ? 0.05 : 0), Z]; }; T.tri(q(0, 1), q(1.7, 0.55), q(3.14, 1), c); T.tri(q(0, 1), q(3.14, 1), q(4.58, 0.55), c);
        }
        if (w.deep > 0.4 && slump(i, side) < 0.4) {
          if (h(0) < 0.3) for (let k = 0; k < 2 + 3 * h(1); k++) { const g = (n) => hash(ch('hollRoot'), id * 8 + k, n), x0 = i + 0.5 * (g(0) - 0.5), sl = 1.5 * (g(1) - 0.5), o0 = 3.6 + 0.8 * g(2), o1 = 1.3 + 1.1 * g(3), n = 5, r0 = 0.09 + 0.1 * g(4), P = []; for (let q = 0; q <= n; q++) { const u = q / n, X = x0 + sl * u + 0.22 * Math.sin(u * 5 + g(5) * 6), p = own(Math.floor(X)) && at(X, side, mix(o0, o1, u)); if (!p) break; P.push([off(p, i, side, 0.05), mix(r0, 0.035, u)]); } if (P.length > 2) bar(P, tint(ROOT, id, k, 0.12)); }
          for (let k = 0; k < 3; k++) if (h(10 + k) < 0.6) { const p = at(i + h(13 + k), side, 1.5 + 2.6 * h(16 + k)); if (p) fern(off(p, i, side, 0.04), 0.5 + 0.4 * h(19 + k), i, side, id * 4 + k); }
        } else if (w.wood > 0.5) {
          if (h(40) < 0.24) { const p = at(i + h(41), side, 1.5 + 9 * h(42)); if (p) fern(p, 0.45 + 0.35 * h(43), i, side, id * 4 + 3); }
          if (h(44) < 0.02) { const o = 6 + 16 * h(45), a = at(i, side, o), b = own(i + 5) && at(i + 3 + 2 * h(46), side, o + 5 * (h(47) - 0.5)); if (a && b) { const c = [0, 1, 2].map((n) => (a[n] + b[n]) / 2); bar([[[a[0], a[1] + 0.3, a[2]], 0.42], [[c[0], Math.max(c[1], (a[1] + b[1]) / 2) + 0.36, c[2]], 0.36], [[b[0], b[1] + 0.35, b[2]], 0.2]], kit.tint([0x7f8268, 0x8d8f7c], id, 8, 0.1)); } }
        } else { if (w.view > 0.8 && h(70) < 0.07) { const p = at(i + h(71), side, side === VAL ? 5 + 22 * h(72) : 4 + 30 * h(72)); if (p) kit.sheep(T, p, h(73) * 6.283, id, h(74) < 0.5); }
          for (let k = 0; k < 3; k++) if (h(50 + k) < 0.55) { const p = at(i + h(53 + k), side, 1.3 + (w.view > 0.5 ? 12 * h(56 + k) ** 2 : 5 * h(56 + k) ** 2)); if (p) kit.bents(T, p, 0.24 + 0.3 * h(59 + k), kit.tint([0x94a257, 0x84994c, 0xa9a968, 0x769046], id * 4 + k, 5, 0.12), id * 4 + k, false); } }
      }
      if (i % 16 === 0) yield;
    }
  }
  const marks = (a, b) => { const out = []; let seen = null; for (let i = a; i < b; i += CELL) { const P = own(i) ? plan(i) : null; if (!P || P === seen) continue; seen = P; const X = (u) => Math.round((P.flip ? P.b - (u * (P.b - P.a)) / FULL : P.a + (u * (P.b - P.a)) / FULL) * DS); out.push({ m: [P.a * DS, P.b * DS], flip: P.flip, deep: X(207), slump: X(208), glade: X(390), edge: X(515), view: X(580), hedge: X(70), gates: gates(P.st).map((g) => [X(g.u), g.side]) }); } return out; };
  return { verge, own, ground, edge, top, at, part, plan, uOf, hold, build, trees, hedges, dress, marks, gates, gateNear, slump, real, roadY };
}
