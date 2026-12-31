import * as THREE from 'three';
import { straw } from './coast.js';
import { Cache } from './memory.js';

// England's limestone gorge (design/zones/limestone-gorge.md): the road winds along the floor between a sheer pale wall
// (the hill's side) and a steep grassy one with scars in it (a spur between road and sea, broken once by a gap). The rock
// stands in square-fronted masses, one in front of the next, trees packed in the clefts between them; level beds run
// through all of them; turf lies on the ledges.
//
//   const lime = createLimestone({ … });
//   lime.own(i)                 is the land over i … i + 1 drawn here, both sides, from 2.4 m out?
//   lime.ground(i, side, o)     its height there (null: not here). o: m from the road's edge
//   lime.edge(i)                how far out the sea begins (null: not here)
//   lime.top(i), lime.deep(i)   the hill's height behind the wall (moor.js); 0 at the gorge's ends … 1 inside
//   lime.shelf(X, side, t)      a point on ledge t (0: the foot of the wall … 3: the top): [x, y, z], or null
//   lime.at(X, side, o)         a point on the land
//   yield* lime.build(i0, i1, T), lime.dress(i0, i1, T, kit), lime.marks(i0, i1)
//
// X, i: samples along the road. Y: real metres above the sea, once lift() is done with it. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, COL = 2, HOLD = 12, DEEP = 100, MASS = 7, JOG = 0.07, PLACE = 45, GAP = 420;
const ROCK = [0xb0aca4, 0xa4a199, 0xbdb9b0, 0xb4a894, 0x9f9c97], STREAK = [0x747883, 0x666c78, 0x828490], GOLD = [0xc0a25a, 0xb39757], IVY = [0x55743a, 0x6a8c42, 0x47653a, 0x3b5634, 0x7c9d4a], CLEFT = [0x6a665c, 0x5c594f, 0x625d55], SLOT = [0x4b4943, 0x55524b], BED = [0x6f6a60, 0x7b756a], WETROCK = [0x6d6a62, 0x625f58];
const TURF = [0x74883f, 0x82954a, 0x91a052, 0xa0a85c, 0xa4a95f], LUSH = [0x5f8238, 0x6c8f40, 0x55762f], SCREE = [0xb3ab9b, 0xa59d8d, 0xc0b8a8];
// The places a gorge is made of: [m from the road's edge, m up] of each tier's foot and top, wide … middle … narrow.
const SHEER = [
  [[14, 3.5, 16], [35, 22, 33], [58, 38, 55]],
  [[8.5, 2.8, 13], [20, 16, 35], [36, 39, 59]],
  [[4.2, 1.7, 17], [11.5, 19, 41], [21, 45, 68]]];
const GRASS = [
  [[16, 3.6, 5.5], [40, 15, 19], [70, 32, 36], [92, 42, 44]],
  [[9, 2.6, 6], [30, 18, 23], [54, 37, 42], [80, 53, 55]],
  [[4.6, 1.6, 10], [17, 16, 21], [36, 37, 43], [62, 58, 61]]];

export function createLimestone({ S, DS, HALF, VAL, MTN, SEA, landPt, section, ravine, regionW, liftY, elevation, hash, ch, moor }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const n1 = (name, X, s) => n2(name, X, 0, s, 1);
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); };
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : 0);
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) { const i = q * CELL + n; if (regionW(i, 'gorge') < 0.999 || S(i).tun >= 0 || ravine(i) > 0) return false; } return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const away = memo(40000, (i) => { if (!own(i) || !own(i - 1)) return 0; let n = 1; while (n < DEEP && own(i + n) && own(i - 1 - n)) n += n < HOLD ? 1 : 4; return Math.min(n, DEEP); }); // (samples to the nearer end)
  const lerp = (f, X) => { const a = Math.floor(X + 1e-9), t = X - a; return t < 1e-6 ? f(a) : mix(f(a), f(a + 1), t); };
  const hold = (X) => ease(0, HOLD, lerp(away, X)), deep = (X) => ease(27, DEEP, lerp(away, Math.round(X)));
  const roadY = memo(40000, (i) => elevation(S(i).z) - SEA);
  const real = (p) => liftY(p[1], p[2]) - SEA;

  // ---- the masses of rock ----
  const joint = (k, side) => (k + 0.5 + 0.62 * (hash(ch('limeJoint'), k, side) - 0.5)) * MASS;
  const massAt = (X, side) => { let k = Math.floor(X / MASS); while (joint(k + 1, side) <= X) k++; while (joint(k, side) > X) k--; return k; };
  const gape = (k, side) => 0.3 + 0.55 * hash(ch('limeGape'), k, side); // (half a cleft's width, in samples)
  const inCleft = (X, k, side) => X - joint(k, side) < gape(k, side) || joint(k + 1, side) - X < gape(k + 1, side);
  // The upright ribs a mass is split into by lesser joints, each standing a little proud of its neighbour or behind it, its top
  // broken off at its own height: { id, d: m proud (-) or back (+), tooth: m its top stands over the tier's }.
  const cuts = memo(6000, (key) => { const side = key & 1 ? VAL : MTN, k = key >> 1, a = joint(k, side) + gape(k, side), b = joint(k + 1, side) - gape(k + 1, side), h = (n) => hash(ch('limeRib'), key, n), N = Math.max(2, Math.round((b - a) / 1.55 + h(0) - 0.5)), w = Array.from({ length: N }, (_, n) => 0.55 + h(n + 1)), W = w.reduce((x, y) => x + y, 0), out = []; let x = a; for (let n = 0; n < N - 1; n++) out.push(x += (w[n] / W) * (b - a)); return out; });
  const cutsOf = (k, side) => cuts(k * 2 + (side > 0 ? 1 : 0));
  const ribOf = (X, k, side) => { const L = cutsOf(k, side); let n = 0; while (n < L.length && L[n] <= X) n++; return (k * 2 + (side > 0 ? 1 : 0)) * 16 + n; };
  const ribBack = (id, t) => 1.5 * (hash(ch('limeRibD'), id) - 0.5) + 0.7 * (hash(ch('limeRibT'), id, t) - 0.5);
  const tooth = (id, t) => { const h = hash(ch('limeTooth'), id, t), g = hash(ch('limeTooth'), id, t + 8); return h < 0.16 ? 2.2 + 2.6 * g : h < 0.55 ? 1.5 * g : -1.7 * g; };
  const jointsIn = (a, b, side) => { const out = []; for (let k = Math.floor(a / MASS) - 2; k <= b / MASS + 2; k++) { const j = joint(k, side), g = gape(k, side); for (const x of [j - g - JOG, j - g + JOG, j + g - JOG, j + g + JOG, ...cutsOf(k, side).flatMap((c) => [c - 0.05, c + 0.05])]) if (x > a + 0.02 && x < b - 0.02) out.push(x); } return out; };
  // How narrow it is at X: 0 wide, 1 middle, 2 narrow; one place to PLACE samples, the pattern of a real gorge.
  const PLACES = [1, 2, 1, 0, 2, 1, 2, 0], width = (k) => PLACES[(((k + Math.floor(hash(ch('limePlace'), Math.floor(k / 64)) * 8)) % 8) + 8) % 8];
  const narrow = (X) => { const u = X / PLACE, k = Math.floor(u); return mix(width(k), width(k + 1), ease(0.66, 1, u - k)); };
  const gapAt = memo(2000, (k) => ({ X: (k + 0.3 + 0.4 * hash(ch('limeGap'), k)) * GAP, w: 15 + 8 * hash(ch('limeGap'), k, 1) }));
  const gap = (X) => { let v = 0; const q = Math.floor(X / GAP); for (let k = q - 1; k <= q + 1; k++) { const g = gapAt(k); v = Math.max(v, 1 - ease(g.w * 0.45, g.w * 1.5, Math.abs(X - g.X))); } return v; };
  const top = (i) => mix(16, 74 + 11 * n1('limeTop', i, 90), deep(i)); // m the hill stands above the road, behind the wall
  const tiers = memo(20000, (key) => { // the tiers of mass k: [m out to its foot, its foot, its top (m up)]
    const side = key & 1 ? VAL : MTN, k = key >> 1, X = (joint(k, side) + joint(k + 1, side)) / 2, h = (n) => hash(ch('limeTier'), k * 2 + (side > 0 ? 1 : 0), n), w = narrow(X), a = Math.min(1, Math.floor(w)), T = side === MTN ? SHEER : GRASS, s = deep(X) * (side === VAL ? 1 - 0.94 * gap(X) : 1), out = [];
    T[0].forEach((_, t) => { const A = T[a][t], B = T[a + 1][t], v = w - a, q = [0, 1, 2].map((n) => mix(A[n], B[n], v)); const tall = side === VAL && t < 3 ? (h(t * 4) < 0.45 ? 0.12 : 0.6 + 1.1 * h(t * 4 + 1)) : 0.8 + 0.42 * h(t * 4 + 1); let y1 = q[1] + (q[2] - q[1]) * tall; out.push([q[0] + (h(t * 4 + 2) - 0.5) * [2.2, 5.5, 8, 4][t], q[1] * s, y1 * s]); });
    if (side === MTN) for (let t = 1; t < 3; t++) if (h(t + 20) < 0.36) out[t][0] = Math.min(out[t][0], out[t - 1][0] + 2 + 0.17 * (out[t - 1][2] - out[t - 1][1])); // (here the ledge is all but gone: one tall face)
    for (let t = 0; t < out.length; t++) { if (out[t][0] < 3.6) out[t][0] = 3.6; if (t) { out[t][0] = Math.max(out[t][0], out[t - 1][0] + 1.4 + 0.16 * (out[t - 1][2] - out[t - 1][1])); out[t][1] = Math.max(out[t][1], out[t - 1][2] + 0.3); } out[t][2] = Math.max(out[t][2], out[t][1] + 0.15); }
    return out;
  });

  // ---- a column of points: { o: m out, P: [x, y, z] } ----
  const FACES = { [MTN]: [6, 7, 7], [VAL]: [4, 3, 3, 2] }, LEAN = 0.13;
  const NEARS = [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20], HILL = [0, 5, 11, 17, 23, 30, 38, 46, 55, 65, 75, 87, 100, 113, 126, 140]; // (moor.js's OUT and D)
  const SEAS = [2.4, 4.2, 5.6, 7.2, 9.5, 12, 15, 17, 20, 28, 40, 40.05, 50, 75, 75.05, 80, 85, 90, 95, 105, 120, 120.05];
  const plain = memo(8000, (key) => { // what the land is where somebody else draws the next piece: their own points
    const side = key & 1 ? VAL : MTN, i = key >> 1;
    if (side === MTN) return [...NEARS.map((o) => [o, moor.spot(i, MTN, o)]), ...HILL.slice(1).map((d) => [20 + d, moor.at(i, d)])];
    const sec = section(i, VAL), b = base(i, VAL); return SEAS.map((o) => { let k = 1; while (k < sec.length - 1 && sec[k][0] < b + o) k++; const p = sec[k - 1], q = sec[k]; return [o, landPt(i, VAL, b + o, mix(p[1], q[1], clamp((b + o - p[0]) / Math.max(1e-6, q[0] - p[0]))))]; });
  });
  const plainAt = (X, side) => { const a = Math.floor(X + 1e-9), t = X - a, A = plain(a * 2 + (side > 0 ? 1 : 0)); if (t < 1e-6) return A; const B = plain(a * 2 + 2 + (side > 0 ? 1 : 0)); return A.map((p, k) => [p[0], p[1].map((v, n) => mix(v, B[k][1][n], t))]); };
  const joinAt = (X, side) => { const f = (i) => { const sec = section(i, side), b = base(i, side) + 2.4; let k = 1; while (k < sec.length - 1 && sec[k][0] < b) k++; const p = sec[k - 1], q = sec[k]; return landPt(i, side, b, mix(p[1], q[1], clamp((b - p[0]) / Math.max(1e-6, q[0] - p[0])))); }, a = Math.floor(X + 1e-9), t = X - a, A = f(a); if (t < 1e-6) return A; const B = f(a + 1); return A.map((v, n) => mix(v, B[n], t)); }; // (the verge's own edge)
  const flat = (X, side, o) => { // x and z only, o m from the road's edge
    if (side === MTN && o > 20) { const p = moor.at(X, Math.min(o - 20, 140)); return [p[0], 0, p[2]]; }
    const a = Math.floor(X + 1e-9), t = X - a, p = landPt(a, side, base(a, side) + o, 0); if (t > 1e-6) { const q = landPt(a + 1, side, base(a + 1, side) + o, 0); p[0] = mix(p[0], q[0], t); p[2] = mix(p[2], q[2], t); } return p;
  };
  const rows = (side) => 3 + FACES[side].reduce((a, n) => a + n + 1, 0) + 2 * (FACES[side].length - 1) + (side === MTN ? 5 : 12);
  const KINDS = {}; for (const side of [MTN, VAL]) { const L = ['verge', 'apron', 'apron']; FACES[side].forEach((n, t) => { for (let q = 0; q < n; q++) L.push('face' + t); if (t < FACES[side].length - 1) L.push('ledge' + t, 'ledge' + t, 'ledge' + t); else L.push('top'); }); while (L.length < rows(side)) L.push(side === MTN ? 'top' : 'sea'); KINDS[side] = L; }
  const bump = (X, r, side) => 0.4 * n2(side > 0 ? 'limeBumpV' : 'limeBump', X, r, 1.7, 1.3);
  const column = (X, side) => {
    const h = hold(X), R = rows(side), Q = h < 1 ? plainAt(X, side).slice() : null, C = []; if (Q) while (Q.length < R) Q.push(Q.at(-1)); if (h <= 0) return Q;
    const k = massAt(X, side), F = tiers(k * 2 + (side > 0 ? 1 : 0)), g = roadY(Math.round(X)), g2 = lerp(roadY, X), cl = inCleft(X, k, side), nook = cl ? 2.6 + 3.8 * hash(ch('limeNook'), X - joint(k, side) < 2 ? k : k + 1, side) : 0, open = side === VAL ? gap(X) : 0, put = (o, Y) => { if (open > 0) Y -= open * (17 * ease(5, 46, o) + 6 * ease(40, 90, o)) * clamp((Y - 4) / 20); const p = flat(X, side, o); p[1] = drop(Math.max(0.03, Y), p[2]); C.push([o, p]); };
    const f0 = F[0], heap = cl ? 1.6 : 0.7 * (1 + n1('limeHeap', X, 5)); // (turf and scree lie highest under the clefts)
    C.push([2.4, joinAt(X, side)]); put(mix(2.4, f0[0], 0.35), g2 + 0.12 + 0.2 * f0[1]); put(mix(2.4, f0[0], 0.72), g2 + 0.6 * f0[1] + 0.3 * heap * Math.min(1, f0[1]));
    F.forEach(([o, y0, y1], t) => {
      const n = FACES[side][t], tall = y1 - y0, small = clamp(tall / 6), rec = nook * small * (1 + t * 0.35), rib = cl ? -1 : ribOf(X, k, side), set = cl ? 0 : ribBack(rib, t) * small, tip = cl ? 0 : tooth(rib, t) * small; let last = 0;
      for (let q = 0; q <= n; q++) { const u = q / n, y = y0 + tall * u, foot = q === 0 && t === 0 ? heap * small : 0; last = Math.max(3, o + rec + set + (cl ? 0 : 0.5 * (hash(ch('limeRibStep'), rib, t * 9 + (q >> 1)) - 0.5) * small) + LEAN * tall * u + bump(X, t * 9 + q, side) * small); put(last, g2 + y + foot + (q === n ? 0.35 * n1('limeEdge', X, 2.2) * small + tip : q === n - 1 ? 0.45 * tip : 0)); }
      const N = F[t + 1]; if (N) { const o2 = N[0] + nook * clamp((N[2] - N[1]) / 6) * (1 + (t + 1) * 0.35); for (const [u, v] of [[0.36, 0.26], [0.72, 0.66]]) put(mix(last, Math.max(last + 0.5, o2), u), g2 + mix(y1, N[1], v) + 0.5 * n2('limeLedge', X, t, 6, 1) * small); }
      else if (side === MTN) { const e = moor.at(X, 140), Y = real(e); for (let q = 1; q <= 5; q++) { const u = q / 5, oo = mix(last, 160, u); if (q === 5) C.push([160, e]); else put(oo, mix(g2 + y1, Y, 0.7 * u + 0.3 * ease(0, 1, u)) + 1.6 * n2('limeBrow', X, q, 14, 1) * Math.min(1, small + 0.2)); } }
      else { // over the crest, and down a cliff to the sea
        const Y = g2 + y1, brow = last + 7 + 4 * n1('limeSea', X, 26), jut = (r) => 4.4 * n2('limeSeaRib', X, r * 3.7, 9, 1) + 2.6 * n2('limeSeaRib2', X, r * 5.3, 3.1, 1) + 3 * hash(ch('limeSeaMass'), Math.floor((X + 3 * r) / 6), r); put(brow - 3, Y + 0.4); put(brow, Y - 3 - 0.05 * Y);
        for (let q = 1; q <= 7; q++) put(brow + jut(q) * 0.7 + (Y * 0.2 + 5) * (q / 7) + (q > 2 ? 2.5 : 0) + (q > 5 ? 3 : 0), mix(Y - 4 - 0.05 * Y, 3.2, (q + (q === 3 || q === 6 ? -0.65 : 0)) / 7)); const e = brow + Y * 0.2 + 10.5; put(e + 6, 1.3); put(e + 11, 0.5); put(e + 16 + 3 * n1('limeShore', X, 8), 0.03);
      }
    });
    while (C.length < R) C.push(C.at(-1)); if (C.length > R) throw new Error(`limestone rows ${C.length} > ${R}`);
    return h >= 1 ? C : C.map((p, q) => [mix(Q[q][0], p[0], h), p[1].map((v, n) => mix(Q[q][1][n], v, h))]);
  };
  const cols = { [MTN]: memo(9000, (X) => column(X, MTN)), [VAL]: memo(9000, (X) => column(X, VAL)) }, col = (X, side) => cols[side](X);
  const at = (X, side, o) => { // a point on the land, between its columns
    const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const on = (c) => { const C = col(c, side); if (o < C[0][0] || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); };
    const A = on(a), B = t > 1e-6 ? on(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : A;
  };
  const ground = (i, side, o) => (o < 2.4 || !own(i) ? null : at(i, side, o)?.[1] ?? null);
  const edge = (i) => (own(i) && own(i - 1) ? base(i, VAL) + col(i, VAL).at(-1)[0] : null);
  const shelfRow = (side, t) => (t === 0 ? 2 : 3 + FACES[side].slice(0, t).reduce((a, n) => a + n + 1, 0) + 2 * (t - 1)); // (the row in the middle of ledge t)
  const shelf = (X, side, t) => { if (!own(Math.floor(X))) return null; const i = Math.round(X), C = col(i, side), r = shelfRow(side, t), F = tiers(massAt(i, side) * 2 + (side > 0 ? 1 : 0)); return { p: C[r][1], o: C[r][0], wide: C[r + 1][0] - C[r - 1][0], cleft: inCleft(i, massAt(i, side), side), tall: t < F.length ? F[t][2] - F[t][1] : 0 }; };

  // ---- colour ----
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('limeHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('limeTone'), a, b));
  const flatOf = (a, b, c) => { const ux = b[0] - a[0], uy = liftY(b[1], b[2]) - liftY(a[1], a[2]), uz = b[2] - a[2], vx = c[0] - a[0], vy = liftY(c[1], c[2]) - liftY(a[1], a[2]), vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  function hue(X, side, r, o, fl, id) {
    const kind = KINDS[side][r], k = massAt(X, side), cl = kind !== 'sea' && inCleft(X, k, side), h = (n) => hash(ch('limeBit'), id, n), x = X * DS, pick = (L, v) => new THREE.Color(L[Math.floor(clamp(v, 0, 0.999) * L.length)]);
    const grass = () => { const v = 0.6 * n2('limeTurf', x, o, 46, 24) + 0.35 * n2('limeTurf2', x, o, 13, 9), lush = kind === 'verge' || (cl && h(3) < 0.7); return straw((lush ? pick(LUSH, h(0)) : pick(TURF, 0.5 + 0.62 * v + 0.12 * (h(0) - 0.5))).multiplyScalar(0.97 + 0.06 * h(1))); };
    if (kind === 'sea' && fl <= 0.5 && r < KINDS[side].length - 4) { const q = Math.floor((X + 3 * r) / 6), c = tint(ROCK, q, r, 0.1).lerp(tint(ROCK, id, 9), 0.4); return n1('limeRunSea', X, 2.1) > 0.45 ? c.lerp(tint(STREAK, q, 3), 0.5) : c; }
    if (kind === 'sea' && r >= KINDS[side].length - 4) return fl > 0.5 ? tint(WETROCK, id, 1, 0.1) : tint(ROCK, k, 1).lerp(tint(WETROCK, id, 2), 0.5);
    if (kind === 'apron' && fl > 0.12) { // (stones lie in a fan under every cleft, turf between)
      const near = Math.min(X - joint(k, side), joint(k + 1, side) - X), fan = 1 - near / 1.7 + 0.75 * n2('limeFan', X, r * 2 + o, 1.3, 1.7) + (r === 2 ? 0.12 : -0.1); return fan > 0.42 ? tint(SCREE, id, 4, 0.16) : grass(); }
    if (fl > (kind.startsWith('face') ? 0.62 : kind === 'apron' ? 0.36 : 0.5)) return kind === 'apron' && cl && h(2) < 0.55 ? tint(SCREE, id, 4, 0.14) : (kind[0] === 'l' || kind === 'top') && h(2) < 0.07 ? tint(ROCK, id, 5, 0.1) : grass();
    const t = +kind.at(-1), n = FACES[side][t] ?? 5, first = kind.startsWith('face') ? KINDS[side].indexOf(kind) : 0, u = kind.startsWith('face') ? (r - first) / n : 0.5;
    if (cl) return tint(CLEFT, id, 7, 0.1);
    const rib = ribOf(X, k, side), c = tint(ROCK, k * 2 + (side > 0 ? 1 : 0), 8, 0.05).lerp(tint(ROCK, rib, 9), 0.45).lerp(tint(ROCK, id, 9), 0.15), run = n1(side > 0 ? 'limeRunV' : 'limeRun', X, 1.6) + 0.4 * n1('limeRunBig', X, 11);
    if (run > 0.26 && u < 0.96) c.lerp(tint(STREAK, Math.round(X * 2), 10, 0.05), 0.85 * ease(0.26, 0.5, run)); // (water has run down here)
    if (u > 0.55 && hash(ch('limeGold'), rib, t) < 0.4 && h(4) < 1.7 * (u - 0.4)) c.lerp(tint(GOLD, id, 11), 0.22 + 0.3 * h(6)); // (lichen, on the upper end of a rib)
    return c.multiplyScalar(0.96 + 0.07 * h(5));
  }

  // ---- the build ----
  function zip(T, P, Q, f) { let a = 0, b = 0; while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]]; T.tri(t[0][1], t[1][1], t[2][1], f(...t, (t[0][0] + t[1][0] + t[2][0]) / 3)); if (go) a++; else b++; } }
  const span = (a, b, st) => { const L = []; for (let q = a; q < b; q += st) L.push(q); L.push(b); return L; };
  const yOf = (p) => liftY(p[1], p[2]) - SEA, KEY = (X, side) => massAt(X, side) * 2 + (side > 0 ? 1 : 0);
  // The point of column C's face (rows r0 … r0 + N) at height y.
  const onFace = (C, r0, N, y) => { let r = r0 + 1; while (r < r0 + N && yOf(C[r][1]) < y) r++; const p = C[r - 1][1], s = C[r][1], a = yOf(p), u = clamp((y - a) / Math.max(1e-6, yOf(s) - a)); return p.map((v, z) => mix(v, s[z], u)); };
  const THICK = [0.9, 2.3, 1.5, 3.1, 1.2, 4.2, 2, 2.7], PACK = THICK.reduce((a, b) => a + b, 0), DIP = 0.055;
  // Beds: dark cracks through every mass at the same height, sloping a little along the road, some lost for a length. Joints: a
  // dark upright crack where two ribs meet, wide at one end and gone at the other.
  function beds(T, X, side, i) {
    for (let n = 0; n < X.length - 1; n++) {
      const a = X[n], b = X[n + 1], m = (a + b) / 2, k = massAt(m, side), A = col(a, side), B = col(b, side), wide = b - a > JOG * 2.5; if (inCleft(m, k, side)) continue;
      const rib = ribOf(m, k, side), ref = [A[3][1][0] + side * 60, A[3][1][1] - 25, A[3][1][2]], out = (p, d = 0.09) => { p[0] -= side * d; return p; };
      FACES[side].forEach((N, t) => {
        const r0 = KINDS[side].indexOf('face' + t), low = Math.max(yOf(A[r0][1]), yOf(B[r0][1])) + 0.4, high = Math.min(yOf(A[r0 + N][1]), yOf(B[r0 + N][1])) - 0.4; if (high - low < 1.6) return;
        if (!wide) { const h = (q) => hash(ch('limeCrack'), rib, t * 4 + q); if (h(0) > 0.72) return; const y0 = mix(low, high, h(1) < 0.5 ? 0 : 0.3 * h(2)), y1 = mix(low, high, h(1) < 0.5 ? 0.45 + 0.5 * h(2) : 1), P = 3, up = h(1) < 0.5; for (let q = 0; q < P; q++) { const e = (v) => { const y = mix(y0, y1, v), w = up ? 1 - 0.85 * v : 0.15 + 0.85 * v, l = onFace(A, r0, N, y), g = onFace(B, r0, N, y), c = l.map((o, z) => (o + g[z]) / 2), L = Math.hypot(g[0] - l[0], g[2] - l[2]) || 1, f = Math.min(0.48, 0.2 / L) * w; return [out(c.map((o, z) => o + (l[z] - g[z]) * f), 0.12), out(c.map((o, z) => o + (g[z] - l[z]) * f), 0.12)]; }, u = e(q / P), v = e((q + 1) / P); T.quad(u[0], v[0], v[1], u[1], tint(SLOT, rib, t, 0.1), ref, -1); } return; }
        const Y0 = (x) => (x * DS) * DIP; let g = Math.floor((low - Y0(m)) / PACK), y = g * PACK, q = g * 8; for (;; q++) {
          y += THICK[((q % 8) + 8) % 8]; if (y + Y0(m) > high) break; if (y + Y0(m) < low) continue; const main = ((q % 4) + 4) % 4 === 1; if (!main && hash(ch('limeBed'), q + 4000, Math.floor(m / 2.3) * 2 + (side > 0 ? 1 : 0)) > 0.55) continue;
          const Y = (x) => y + Y0(x) + 0.2 * n1(`limeWob${((q % 5) + 5) % 5}`, x, 2.3), w = main ? 0.26 : 0.13; if (Y(a) < low || Y(b) < low || Y(a) + w > high || Y(b) + w > high) continue;
          T.quad(out(onFace(A, r0, N, Y(a))), out(onFace(A, r0, N, Y(a) + w)), out(onFace(B, r0, N, Y(b) + w)), out(onFace(B, r0, N, Y(b))), tint(BED, k * 64 + q, 13, 0.12), ref, -1);
        }
      });
    }
  }
  // Ivy: hanging from the rim of a cleft and over its shoulders in ragged tongues. How far down (m) at X:
  const hang = (X, side, t, tall) => { let v = 0; const k0 = massAt(X, side); for (let k = k0 - 1; k <= k0 + 2; k++) { const h = (n) => hash(ch('limeHang'), k * 2 + (side > 0 ? 1 : 0), t * 8 + n); if (h(0) > (side === VAL ? 0.4 : 0.6)) continue; const w = 0.7 + 1.9 * h(1) ** 1.6, u = Math.abs(X - joint(k, side) - 0.9 * (h(2) - 0.5)) / w; if (u < 1) v = Math.max(v, tall * (0.3 + 0.75 * h(3)) * (1 - u ** 1.6)); } return v > 0 ? Math.min(tall - 0.2, Math.max(0, v * (0.72 + 0.4 * n1('limeHangN', X, 0.42)))) : 0; };
  function growth(T, X, side) {
    for (let n = 0; n < X.length - 1; n++) {
      const a = X[n], b = X[n + 1], A = col(a, side), B = col(b, side), dz = B[6][1][2] - A[6][1][2], dx = B[6][1][0] - A[6][1][0], l = Math.hypot(dx, dz) || 1, s = -side * Math.sign(dz || 1), N2 = [dz / l * s, -dx / l * s];
      FACES[side].forEach((N, t) => {
        const r0 = KINDS[side].indexOf('face' + t), ta = yOf(A[r0 + N][1]), tb = yOf(B[r0 + N][1]), fa = yOf(A[r0][1]), fb = yOf(B[r0][1]), tall = Math.min(ta - fa, tb - fb); if (tall < 3) return;
        const M = Math.max(1, Math.ceil(l / 0.6)), pt = (u, y, key) => { const p = onFace(A, r0, N, y(ta)), q = onFace(B, r0, N, y(tb)), d = 0.12 + 0.55 * hash(ch('limeLeaf'), Math.round(mix(a, b, u) * 40), key); return [mix(p[0], q[0], u) + N2[0] * d, mix(p[1], q[1], u), mix(p[2], q[2], u) + N2[1] * d]; };
        for (let e = 0; e < M; e++) {
          const u0 = e / M, u1 = (e + 1) / M, L = (u) => hang(mix(a, b, u), side, t, tall), l0 = L(u0), l1 = L(u1); if (Math.max(l0, l1) < 0.5) continue; const R = Math.max(1, Math.round(Math.max(l0, l1) / 1.05));
          for (let r = 0; r < R; r++) { const v = r / R, w = (r + 1) / R, at = (u, h, z) => pt(u, (top) => top + 0.12 - h * z, Math.round(z * 24) + t * 32), id = Math.round(mix(a, b, u0) * 40) * 32 + r + t * 7, hue = (q) => tint(IVY, id, 6 + q, 0.2).multiplyScalar(1.04 - 0.2 * w), p = at(u0, l0, v), q = at(u1, l1, v), g = at(u1, l1, w), d = at(u0, l0, w); const rf = [p[0] - 9 * N2[0], p[1] - 3, p[2] - 9 * N2[1]]; T.tri(p, q, g, hue(0), rf, -1); T.tri(p, g, d, hue(1), rf, -1); }
        }
      });
    }
  }
  // A point behind a triangle of the sheet (a, further out, further along): its front is always the sheet's own upper side.
  const back = (a, b, c, side) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; return [a[0] + side * (uy * vz - uz * vy), a[1] + side * (uz * vx - ux * vz), a[2] + side * (ux * vy - uy * vx)]; };
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i += CELL) {
      if (!own(i)) continue;
      for (const side of [MTN, VAL]) {
        const J = jointsIn(i, i + CELL, side), X = [...span(i, i + CELL, 1).filter((x) => x === i || x === i + CELL || !J.some((j) => Math.abs(j - x) < 0.3)), ...J].sort((a, b) => a - b), R = rows(side), line = (r, L) => L.map((x) => [x, col(x, side)[r][1]]);
        const paint = (r) => (a, b, c, m) => hue(m, side, r, col(i + COL, side)[r][0], flatOf(a[1], b[1], c[1]), Math.round(m * 9) * 48 + r + (side > 0 ? 9e6 : 0));
        zip(T, line(0, span(i, i + CELL, 1)), line(1, X), paint(0));
        const end = side === MTN ? R - 2 : R - 2;
        for (let n = 0; n < X.length - 1; n++) { const A = col(X[n], side), B = col(X[n + 1], side), m = (X[n] + X[n + 1]) / 2; for (let r = 1; r < end; r++) { const a = A[r][1], b = B[r][1], d = A[r + 1][1], e = B[r + 1][1], id = Math.round(m * 9) * 48 + r + (side > 0 ? 9e6 : 0), o = A[r][0], f = flatOf(a, d, e), one = KINDS[side][r].startsWith('face') || KINDS[side][r] === 'sea', c = hue(m, side, r, o, f, id); T.tri(a, d, e, c, back(a, d, e, side), -1); T.tri(a, e, b, one ? c : hue(m, side, r, o, flatOf(a, e, b), id + 24), back(a, e, b, side), -1); } }
        zip(T, line(R - 2, X), line(R - 1, side === MTN ? [i, i + CELL] : span(i, i + CELL, 1)), paint(R - 2));
        if (hold(i + 2) > 0.7) { beds(T, X, side, i); growth(T, X, side); }
      }
      if ((i / CELL) % 2 === 1) yield;
    }
    yield* stands(i0, i1, T);
  }
  // ---- what stands in it ----
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
  const lift1 = (p, dy) => [p[0], drop(real(p) + dy, p[2]), p[2]];
  // Something with straight sides at p (its foot's middle): R [[half length, half width, height] …], the long way along `yaw`; hue(ring, side) → colour.
  function shaft(T, p, yaw, R, f, n = 4) {
    const c = Math.cos(yaw), s = Math.sin(yaw), y0 = real(p), P = R.map(([l, w, y, dx = 0]) => Array.from({ length: n }, (_, q) => { const a = ((q + 0.5) / n) * 6.2832, m = n === 4 ? 1.4142 : 1, u = Math.cos(a) * m * l + dx, v = Math.sin(a) * m * w, z = p[2] + c * u - s * v; return [p[0] + s * u + c * v, drop(Math.max(0.05, y0 + y), z), z]; })), mid = (k) => [p[0], (P[k][0][1] + P[k + 1][0][1]) / 2, p[2]];
    for (let k = 0; k + 1 < R.length; k++) { const flat = Math.abs(R[k][2] - R[k + 1][2]) < 0.03, m = mid(k); for (let q = 0; q < n; q++) { const g = (q + 1) % n; T.quad(P[k][q], P[k][g], P[k + 1][g], P[k + 1][q], f(k, q), flat ? [p[0], m[1] + (R[k][0] > R[k + 1][0] ? -9 : 9), p[2]] : m, -1); } }
    const L = P.at(-1); for (let q = 1; q + 1 < n; q++) T.tri(L[0], L[q], L[q + 1], f(R.length - 1, q));
  }
  // An opening, dark, on the face of something: its foot's middle, the way along it, out from it.
  function mouth(T, p, along, out, w, h, inner = 0x24221f, rim = 0x8d8473) {
    const y0 = real(p), at = (u, v, d) => { const z = p[2] + along[1] * u + out[1] * d; return [p[0] + along[0] * u + out[0] * d, drop(y0 + v, z), z]; }, ref = at(0, h / 2, -20);
    for (const [k, d, c] of [[1.2, 0.0, rim], [1, 0.07, inner]]) { const A = [[-w * 0.5, 0], [-w * 0.47, h * 0.5], [-w * 0.27, h * 0.86], [w * 0.03, h], [w * 0.31, h * 0.8], [w * 0.48, h * 0.42], [w * 0.5, 0]].map(([u, v]) => at(u * k, v * k, d)); for (let q = 1; q + 1 < A.length; q++) T.tri(A[0], A[q], A[q + 1], C(c, k > 1 ? 0.95 + 0.1 * hash(ch('limeMouth'), q) : 1), ref, -1); }
  }
  const whole = (k) => own(Math.floor(joint(k, MTN)) - 1) && own(Math.ceil(joint(k + 1, MTN)) + 1);
  const CAVE = 28, SPIRE = 14; // (masses to one of each)
  const cave = memo(2000, (g) => { const k = g * CAVE + Math.floor(hash(ch('limeCave'), g) * CAVE); if (!whole(k)) return null; const X = (joint(k, MTN) + joint(k + 1, MTN)) / 2; return deep(X) > 0.5 && tiers(k * 2)[0][2] - tiers(k * 2)[0][1] > 6 ? { k, X } : null; });
  const spire = memo(2000, (g) => { // (a pinnacle split off the wall, where the ledge under its second tier is deep enough)
    for (let q = 0; q < SPIRE; q++) { const k = g * SPIRE + (q + Math.floor(hash(ch('limeSpire'), g) * SPIRE)) % SPIRE; if (!whole(k)) continue; const F = tiers(k * 2), X = Math.round((joint(k, MTN) + joint(k + 1, MTN)) / 2), room = F[1][0] - F[0][0] - LEAN * (F[0][2] - F[0][1]); if (deep(X) > 0.8 && room > 5.5) return { k, X, room, H: Math.min(26, (F[1][2] - F[1][1]) * (0.7 + 0.35 * hash(ch('limeSpire'), g, 1)) + 3) }; } return null; });
  const ARCH = 64, arch = memo(1000, (g) => { // (a natural arch: a fin of the wall out on the ledge, worn through)
    for (let q = 0; q < ARCH; q++) { const k = g * ARCH + (q + Math.floor(hash(ch('limeArch'), g) * ARCH)) % ARCH; if (!whole(k) || spire(Math.floor(k / SPIRE))?.k === k) continue; const F = tiers(k * 2), X = Math.round((joint(k, MTN) + joint(k + 1, MTN)) / 2), room = F[1][0] - F[0][0] - LEAN * (F[0][2] - F[0][1]), tall = F[1][2] - F[1][1]; if (deep(X) > 0.7 && room > 6.4 && tall > 11) return { k, X, room, H: Math.min(19, tall * 0.85) }; } return null; });
  const tower = memo(400, (g) => { for (let q = 0; q < 90; q++) { const k = g * 90 + q; if (!whole(k)) continue; const X = Math.round((joint(k, MTN) + joint(k + 1, MTN)) / 2), d = deep(X); if (d > 0.42 && d < 0.8) return { k, X }; } return null; }); // (a lookout on the rim, near an end)
  const kiln = memo(1000, (g) => { for (let q = 0; q < 160; q++) { const X = g * 320 + q * 2; if (own(X - 4) && own(X + 6) && narrow(X) < 0.25 && deep(X) > 0.4 && gap(X) < 0.05) return { X }; } return null; });
  function* stands(i0, i1, T) {
    const here = (X) => X >= i0 && X < i1, each = function* (f, n) { for (let g = Math.floor(i0 / n) - 1; g <= Math.floor(i1 / n) + 1; g++) { const v = f(g); if (v && here(v.X)) yield v; } }, stone = (id) => (r, q) => tint(ROCK, id * 8 + r, q + 40, 0.12);
    for (const v of each(cave, CAVE * MASS)) { const i = Math.round(v.X), r = 3, A = col(i - 1, MTN)[r][1], B = col(i + 1, MTN)[r][1], P = col(i, MTN)[r][1], l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, al = [(B[0] - A[0]) / l, (B[2] - A[2]) / l], out = [al[1], -al[0]]; if (out[0] < 0) { out[0] *= -1; out[1] *= -1; } const h = (n) => hash(ch('limeCaveIs'), v.k, n); mouth(T, [P[0] + out[0] * 1.0, drop(real(P) - 0.7, P[2]), P[2] + out[1] * 1.0], al, out, 3.2 + 1.8 * h(0), 2.8 + 1.4 * h(1)); }
    for (const v of each(spire, SPIRE * MASS)) { const s = shelf(v.X, MTN, 1), h = (n) => hash(ch('limeSpireIs'), v.k, n), w = 2 + 1.1 * h(0), R = []; for (let q = 0; q <= 6; q++) { const u = q / 6; R.push([w * (1.25 - 0.4 * u) + 0.5 * (h(q + 9) - 0.5), w * (1 - 0.35 * u) + 0.5 * (h(q + 19) - 0.5), -2 + (v.H + 2) * u, 0.5 * (h(q + 29) - 0.5)]); if (q === 2 || q === 4) R.push([R.at(-1)[0] * 0.86, R.at(-1)[1] * 0.84, R.at(-1)[2] + 0.25, 0.2]); } shaft(T, s.p, 0.5 * (h(1) - 0.5), R, (r, q) => (r === R.length - 1 ? straw(tint(TURF, v.k, q)) : h(r * 4 + q + 60) < 0.12 ? straw(tint(IVY, v.k, r)) : stone(v.k)(r, q)), 5); }
    for (const v of each(arch, ARCH * MASS)) {
      const s = shelf(v.X, MTN, 1), a = col(v.X - 2, MTN), b = col(v.X + 2, MTN), r = shelfRow(MTN, 1), l = Math.hypot(b[r][1][0] - a[r][1][0], b[r][1][2] - a[r][1][2]) || 1, al = [(b[r][1][0] - a[r][1][0]) / l, (b[r][1][2] - a[r][1][2]) / l], sg = al[1] > 0 ? 1 : -1, out = [-al[1] * sg, al[0] * sg], h = (n) => hash(ch('limeArchIs'), v.k, n), W = v.room + 5, N = 10, y0 = real(s.p);
      const P = (u, y, d) => { const z = s.p[2] + out[1] * (u - 1.6) + al[1] * d; return [s.p[0] + out[0] * (u - 1.6) + al[0] * d, drop(y0 + y, z), z]; }, ring = (d, f) => Array.from({ length: N + 1 }, (_, q) => { const t = (q / N) * Math.PI, j = (n) => h(q * 5 + n) - 0.5; return f ? P(Math.cos(t) * W * 0.25 + 0.7 * j(0), q % N ? v.H * 0.62 * Math.sin(t) ** 0.6 + 0.8 * j(1) : -2.5, d * 0.85) : P(Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.6 * W * 0.5 + 0.9 * j(2), q % N ? v.H * Math.sin(t) ** 0.4 + 1.8 * j(3) : -2.5, d + 0.5 * j(4)); }), D = 1.5 + 0.5 * h(99);
      const A = [ring(-D, 1), ring(-D, 0)], B = [ring(D, 1), ring(D, 0)], mid = P(0, v.H * 0.35, 0), hueOf = (q, n) => stone(v.k)(q, n);
      for (let q = 0; q < N; q++) { const L = P(0, v.H * 0.4, 0); T.quad(A[0][q], A[1][q], A[1][q + 1], A[0][q + 1], hueOf(q, 0), L, -1); T.quad(B[0][q], B[1][q], B[1][q + 1], B[0][q + 1], hueOf(q, 0), L, -1); T.quad(A[1][q], A[1][q + 1], B[1][q + 1], B[1][q], q > 1 && q < N - 2 && h(q + 70) < 0.6 ? straw(tint(TURF, v.k, q)) : hueOf(q, 1), mid, -1); T.quad(A[0][q], A[0][q + 1], B[0][q + 1], B[0][q], hueOf(q, 2).multiplyScalar(0.9), mid, 1); }
    }
    for (const v of each(tower, 90 * MASS)) { const C2 = col(v.X, MTN), p = C2[C2.length - 5][1], dark = C(0x37393a); shaft(T, p, 0.2, [[2.1, 2.1, -2], [1.95, 1.95, 9.2], [2.3, 2.3, 9.5], [2.3, 2.3, 10.6], [1.8, 1.8, 10.62], [1.8, 1.8, 10.1]], (r, q) => C([0x9d978a, 0x948e81, 0xa7a194][(r + q) % 3], r > 2 ? 1.08 : 1)); for (const y of [3.4, 6.8]) for (const [a, o] of [[[0, 1], [1, 0]], [[1, 0], [0, 1]], [[1, 0], [0, -1]]]) { const c = Math.cos(0.2), s = Math.sin(0.2), tr = ([x, z]) => [c * x + s * z, c * z - s * x], al = tr(a), ou = tr(o), z = p[2] + ou[1] * 2.06; mouth(T, [p[0] + ou[0] * 2.06, drop(real(p) + y, z), z], al, ou, 0.55, 1.3, 0x37393a, 0xb5afa2); } void dark; }
    for (const v of each(kiln, 320)) { const o = 7.5, p = at(v.X, VAL, o), a = at(v.X - 2, VAL, o), b = at(v.X + 2, VAL, o); if (!p) continue; const l = Math.hypot(b[0] - a[0], b[2] - a[2]), al = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], out = [-al[1], al[0]]; if (out[0] > 0) { out[0] *= -1; out[1] *= -1; } const yaw = Math.atan2(al[0], al[1]), q = [p[0] - out[0] * 2.4, p[1], p[2] - out[1] * 2.4]; q[1] = drop(real(p), q[2]); shaft(T, q, yaw, [[3.7, 2.8, -1.5], [3.3, 2.4, 5.2], [3.45, 2.55, 5.25], [3.45, 2.55, 5.6]], (r, k) => C([0x9b9484, 0x8f8878, 0xa79f8e][(r * 2 + k) % 3])); const f = [q[0] + out[0] * 2.72, 0, q[2] + out[1] * 2.72]; f[1] = drop(real(p) + 0.05, f[2]); mouth(T, f, al, out, 2.5, 3, 0x1f1d1b, 0x7a7263); }
    yield;
  }
  // A small stone at p, about z across: a broken wedge, six faces.
  function chip(T, p, z, id) {
    const h = (n) => hash(ch('limeChip'), id, n), y0 = real(p), a = h(0) * 6.283, pt = (t, r, y) => { const q = p[2] + Math.cos(a + t) * r * z; return [p[0] + Math.sin(a + t) * r * z, drop(Math.max(0.03, y0 + y * z), q), q]; }, B = [0, 1.7, 3.1, 4.8].map((t, n) => pt(t + 0.5 * (h(n + 1) - 0.5), 0.5 + 0.28 * h(n + 5), -0.25)), U = [pt(0.8, 0.28, 0.4 + 0.4 * h(9)), pt(3.9, 0.3, 0.3 + 0.45 * h(10))], ref = [p[0], drop(Math.max(0.03, y0 + 0.05 * z), p[2]), p[2]], c = (k) => tint(ROCK, id, 60).multiplyScalar(k);
    T.tri(B[0], B[1], U[0], c(0.95), ref, -1); T.tri(B[1], B[2], U[1], c(0.88), ref, -1); T.tri(B[1], U[1], U[0], c(1.1), ref, -1); T.tri(B[2], B[3], U[1], c(0.93), ref, -1); T.tri(B[3], B[0], U[0], c(1), ref, -1); T.tri(B[3], U[0], U[1], c(1.12), ref, -1);
  }
  // Near the road: grass gone long, stones and scrub at the foot of the walls, sheep on the slopes. (kit: moor.js's own shapes)
  function* dress(i0, i1, T, kit) {
    for (let i = i0; i < i1; i++) {
      if (!own(i) || hold(i) < 0.4) continue;
      for (const side of [MTN, VAL]) {
        const F = tiers(massAt(i, side) * 2 + (side > 0 ? 1 : 0)), room = F[0][0], k = massAt(i, side);
        for (let q = 0; q < 5; q++) { const key = i * 16 + q + (side > 0 ? 9e6 : 0), h = (n) => hash(ch('limeDress'), key, n), o = 2.7 + h(0) ** 1.6 * Math.max(0.6, room - 3), p = at(i + h(1), side, o); if (!p || h(2) > 0.62) continue; if (h(3) < 0.06 && o > 3.4) kit.hummock(T, p, 0.5 + 0.5 * h(4), 0.6 + 0.5 * h(5), kit.tint([0x4f6b33, 0x5d7a36], key, 6), kit.tint([0x6f8f3c, 0x7a9a44], key, 5, 0.12), key, o > 12); else kit.bents(T, p, 0.26 + 0.3 * h(4), kit.tint([0xa9a968, 0x94a257, 0xb8b27a, 0x84994c], key, 5, 0.12), key, o > 9); }
        // stones: a fan of them under each cleft, a few let go from the wall, white ones coming through the turf of the slope
        const near = clamp(1 - Math.min(i + 0.5 - joint(k, side), joint(k + 1, side) - i - 0.5) / 2.4), lie = (q, o, z) => { const id = i * 32 + q + (side > 0 ? 9e6 : 0), h = (n) => hash(ch('limeLie'), id, n), p = at(i + h(1), side, o), p2 = p && at(i + h(1), side, o + 0.8); if (!p || !p2 || Math.abs(real(p2) - real(p)) > 0.75) return; if (z > 0.5) kit.block(T, p, z * (1.3 + 0.8 * h(2)), z * (0.8 + 0.4 * h(3)), z * (0.5 + 0.5 * h(4)), h(5) * 6.28, tint(ROCK, id, 60), id, { sides: 5, lean: 0.9 * (h(6) - 0.5), top: 0.6 }); else chip(T, p, z, id); };
        for (let q = 0, n = Math.round(1.4 + 7 * near); q < n; q++) { const h = (e) => hash(ch('limeFall'), i * 32 + q, side * 8 + e), o = Math.max(3, room - 0.2 - (room - 3) * h(0) ** (1.2 + near) * (0.5 + 0.5 * near)); lie(q, o, 0.14 + 0.3 * h(1) + (h(2) < 0.09 && o > 4 ? 0.3 + 0.55 * h(3) : 0)); }
        if (side === VAL) for (let q = 0; q < 3; q++) { const h = (e) => hash(ch('limePoke'), i * 8 + q, e); if (h(0) < 0.62) lie(16 + q, room + 1 + 34 * h(1) ** 1.5, 0.35 + 0.75 * h(2) ** 2); }
        { const h = (e) => hash(ch('limeScrub'), i, side * 8 + e), p = h(0) < 0.34 && room > 4.6 ? at(i + h(1), side, room - 0.5 - 0.6 * h(2)) : null, key = i * 2 + (side > 0 ? 1 : 0) + 5e6; if (p) kit.hummock(T, p, 0.6 + 0.7 * h(3), 0.7 + 0.8 * h(4), kit.tint([0x4f6b33, 0x47632f], key, 6), kit.tint([0x6f8f3c, 0x64863a], key, 5, 0.12), key, room > 9); }
        if (hash(ch('limeFlock'), i >> 4, side) < (side === VAL ? 0.42 : 0.12) && hash(ch('limeSheep'), i, side) < 0.3) { const h = (n) => hash(ch('limeSheep'), i, side * 8 + n), p = at(i + h(0), side, side === VAL ? 7 + 26 * h(1) ** 1.3 : 3.6 + (room - 4) * h(1)); if (p) kit.sheep(T, p, h(2) * 6.283, i * 2 + (side > 0 ? 1 : 0), h(3) < 0.5); }
      }
      if (i % 16 === 0) yield;
    }
  }
  const marks = (a, b) => { const out = []; for (let X = a; X < b; X += 15) if (own(X)) out.push({ m: X * DS, out: Math.round(edge(X) ?? 0), narrow: +narrow(X).toFixed(1), deep: +deep(X).toFixed(2), gap: +gap(X).toFixed(2) }); for (const [n, f, w] of [['cave', cave, CAVE * MASS], ['spire', spire, SPIRE * MASS], ['arch', arch, ARCH * MASS], ['tower', tower, 90 * MASS], ['kiln', kiln, 320]]) for (let g = Math.floor(a / w); g * w < b; g++) { const v = f(g); if (v) out.push({ stands: n, m: Math.round(v.X * DS) }); } return out; };
  return { dress, own, ground, edge, top, deep, narrow, gap, shelf, at, massAt, inCleft, joint, build, marks, rows };
}
