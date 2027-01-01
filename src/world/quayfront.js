import * as THREE from 'three';
import { Cache } from './memory.js';

// Greece's sea front (design/zones/greek-seafront.md): the shore road where it meets that country. Coming down, a rocky shore under a low wall; along
// the level, a harbour town: a paved walk with palms, a step down to the stone quay and deep water at its foot; across the road a row of tall
// pastel houses wall to wall, lanes of steps between them, the town heaped up the hill behind and a fortress over it all. An islet with a small
// fort out in the bay. The road is level in the town, 2.6 m above the sea.
//
//   const quay = createQuayfront({ … });
//   quay.own(i), ground(i, side, o), edge(i), at(X, side, o), real(p), drop, shift, hold(i), profile, marks    as seafront.js has them
//   quay.level(i)                       0 (the rocky shore) … 1 (the town's quay)
//   quay.lots(i0, i1)                   what stands across the road and up the hill: { kind, row, X, W, D, N, x, z, Y, t, n, k, … }
//   quay.walk(i0, i1)                   what stands on the walk and the quay
//   quay.trees, lamps, clear            as seafront.js
//   quay.fort(i), islet(i)              the fortress and the islet of the shore road sample i is on, or null
//   yield* quay.build(i0, i1, T)        the ground
//   quay.afar(i0, i1) → { pos, rgb }    what is seen from further than a chunk's details are built: the houses' bulk, the fortress, the islet
//
// i, X: samples along the road; o: m from its edge; Y: real m above the sea, for what is by the water; on the hill it is the land's own height
// (before lift(), which raises it by the road's elevation). All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, mod = (a, n) => ((a % n) + n) % n;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, HOLD = 10, LOT = 48;
export const KERB = 0.42, PAVE = 4.4, UP = 6.7, LOW = 1.2, QUAY = 12.6; // (m from the road's edge: the kerb, the house fronts, the walk's end, the quay's; LOW: the quay's height over the sea)
const STONE = [0xd8d0c0, 0xcdc5b4, 0xe0d9ca], FLAG = [0xd9cdb6, 0xd0c3aa, 0xe2d7c2, 0xc8bba2], SLATE = [0x6f747a, 0x666b72, 0x7a7f84], MARBLE = [0xe9e3d5, 0xded7c8, 0xf1ecdf], APRON = [0xc2b59c, 0xb8ab92, 0xcabfa7, 0xafa289];
const ASHLAR = [0xbba98a, 0xae9c7e, 0xc7b697, 0xa39274], WEED = [0x4c5444, 0x434b3f, 0x56604a], TIDE = [0x857a66, 0x7b705d], ROCK = [0xb9ab92, 0xa99b82, 0xc8bba2, 0x9a8c75], WETROCK = [0x6d6455, 0x625a4d, 0x776e5e], DUST = [0x97936a, 0xa39d72, 0x8a8862, 0xb5aa7c];

// The land's section, as world.js lays it out (offset, height, kind, noise): only seen where this file's own ground ends.
export const QUAY_V = [[0.1, 0.012, 'prom', 0], [0.25, 0.15, 'prom', 0], [6.7, 0.19, 'prom', 0], [6.8, -24, 'seawall', 0], [12.6, -25, 'prom', 0], [12.7, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
export const QUAY_M = [[0.1, 0.012, 'prom', 0], [0.25, 0.15, 'prom', 0], [15, 0.17, 'prom', 0], [17, 0.3, 'field', 0], [20, 1.6, 'field', 0]];

export const WALLS = [0xf7e3b4, 0xf3d08c, 0xf9efd9, 0xf2c5a0, 0xeeb48c, 0xfbf5e6, 0xe9c67a, 0xf5dcbf, 0xdedccc, 0xe8a987, 0xfdf3de, 0xcfdbe0]; // (ochre, cream, apricot, terracotta pink, a little grey-green and grey-blue)
export const TILES = [0xc9703f, 0xd58150, 0xbd6338, 0xdb935f];

export function createQuayfront({ S, DS, HALF, VAL, MTN, SEA, landPt, pt, section, ravine, on, liftY, elevation, moor, noise, hash, ch }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); }; // (what lift() will make Y of)
  const shift = (Y, z) => SEA - elevation(z) * clamp((drop(Y, z) - SEA) / -SEA);
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : S(i).lm ?? 0), roadY = (i) => elevation(S(i).z) - SEA, real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => on(i) >= 0.999 && S(i).tun < 0 && S(i).br < 0 && !(ravine(i) > 0) && !S(i).wk;
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const hold = memo(40000, (i) => { let n = 0; while (n < HOLD && own(i + n) && own(i - 1 - n)) n++; return ease(0, HOLD, n); });
  const level = memo(40000, (i) => 1 - ease(3.3, 5.2, roadY(i)));
  const plain = (i, side, o) => { const s = section(i, side), b = base(i, side); if (o <= s[0][0] - b) return mix(0.012, s[0][1], clamp(o / (s[0][0] - b))); let k = 1; while (k < s.length - 1 && s[k][0] - b < o) k++; const p = s[k - 1], q = s[k]; return mix(p[1], q[1], clamp((o + b - p[0]) / Math.max(1e-6, q[0] - p[0]))); };
  const place = (i, side, o) => (o > 1.2 ? landPt(i, side, base(i, side) + o, 0) : pt(i, side * (base(i, side) + o), 0));

  // ---- the ground's points at sample i: [o, [x, y, z], what lies from the point before it to here] ----
  // The rocky shore: how far out its foot is, and its line from the wall down (0 … 1 of the way out, of the height), broken into ledges.
  const reach = memo(40000, (i) => { const g = roadY(i); return 4.2 + 0.72 * g + (1.2 + 0.1 * g) * noise('qyCape', i, 23) + 0.9 * noise('qyCape2', i, 6); });
  const LEDGE = [[0.06, 0.02], [0.13, 0.12], [0.24, 0.21], [0.33, 0.42], [0.46, 0.5], [0.56, 0.71], [0.74, 0.79], [0.86, 0.93], [1, 1]];
  const QUAYLINE = [[4.5, 0.2, 'flag'], [UP, 0.19, 'flag'], [UP + 0.02, null, 'face'], [9.4, LOW + 0.03, 'apron'], [QUAY - 0.55, LOW, 'apron'], [QUAY - 0.54, LOW + 0.05, 'cope'], [QUAY, LOW + 0.05, 'cope'], [QUAY + 0.03, 0.42, 'ashlar'], [QUAY + 0.06, -0.9, 'weed']];
  const col0 = (i, side) => {
    const h = hold(i), g = roadY(i), L = level(i), C = [], put = (o, Y, what) => { const p = place(i, side, o), y0 = plain(i, side, o); p[1] = mix(y0, drop(Y, p[2]), h); C.push([o, p, what]); }, keep = (o, what) => { const p = place(i, side, o); p[1] = plain(i, side, o); C.push([o, p, what]); };
    put(0, g + 0.012, ''); put(mix(0.1, 0.11, h), g + 0.012, 'gutter'); put(mix(0.25, 0.13, h), g + 0.15, 'kerbface'); put(KERB, g + 0.155, 'kerb');
    if (side === MTN) { const w = L > 0.5; put(1.5, g + 0.16, w ? 'slate' : 'dust'); put(2.9, g + 0.17, w ? 'flag' : 'dust'); put(PAVE, g + 0.17, w ? 'flag' : 'dust'); for (const o of [6.5, 9, 12, 15]) keep(o, w ? 'court' : 'dust'); for (const o of [17, 20]) keep(o, 'dust'); return C; }
    put(mix(1.1, 1.0, L), g + 0.18, L > 0.5 ? 'flag' : 'dust'); put(mix(1.9, 1.7, L), g + 0.19, L > 0.5 ? 'slate' : 'dust'); // (the palms' line)
    const R = reach(i), top = g + 0.1; LEDGE.forEach(([t, d], q) => { const [o, Y, what] = QUAYLINE[q], n = q > 0 && q < 8 ? 0.05 * noise(`qyLump${q}`, i, 5) : 0, bo = 1.9 + (R - 1.9) * (t + n), bY = mix(top, -0.9, clamp(d + n * 0.8)), qo = o, qY = q < 2 ? g + Y : Y ?? LOW; put(mix(bo, qo, L), mix(bY, qY, L), L > 0.5 ? what : 'rock'); });
    return C;
  };
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (c) => { const C = col(c, side); if (o < 0 || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : null; };
  const ground = (i, side, o) => (own(i) && o >= 0 ? at(i, side, o)?.[1] ?? null : null);
  const edge = memo(20000, (i) => { if (!own(i) && !own(i - 1)) return null; const C = cols[VAL](i), k = C.findIndex((c) => real(c[1]) < 0.12); if (k < 1) return null; const p = C[k - 1], q = C[k], a = real(p[1]), b = real(q[1]); return { o: base(i, VAL) + mix(p[0], q[0], clamp((a - 0.12) / Math.max(1e-6, a - b))), wall: level(i) > 0.5 }; });

  // ---- colour ----
  const tint = (L, a, b, by = 0.05) => new THREE.Color(L[Math.floor(hash(ch('qyHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('qyTone'), a, b));
  const field = (L, name, x, y, s, a, b) => tint(L, a, b, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.62 * noise(name, x + y * 0.62, s), 0, 0.99) * L.length)]), 0.6);
  function hue(what, i, o, Y, q, up) {
    const k = i * 40 + q;
    switch (what) {
      case 'gutter': return tint([0x8c8a86, 0x83817d], i >> 1, 1); case 'kerbface': return tint(STONE, i, 2).multiplyScalar(0.7); case 'kerb': return tint(STONE, i, 2);
      case 'slate': return tint(mod(i, 3) ? SLATE : MARBLE, i, 3, 0.04); case 'flag': return tint(FLAG, i * 2 + (o > 3 ? 1 : 0), q, 0.06); case 'court': return tint(FLAG, i >> 1, q, 0.04).multiplyScalar(0.94);
      case 'face': return tint(ASHLAR, i, 7, 0.08).multiplyScalar(0.94); case 'apron': return field(APRON, 'qyApron', i, o, 9, i * 3 + q, 5); case 'cope': return tint(MARBLE, i >> 1, 8);
      case 'ashlar': return tint(ASHLAR, i, 9, 0.1); case 'weed': return Y > 0.1 ? tint(TIDE, i, 10) : tint(WEED, i, 10);
      case 'dust': return field(DUST, 'qyDust', i, o, 11, k, 11);
      default: return Y < 0.5 ? field(WETROCK, 'qyWet', i, 0, 9, k, 12) : up > 0.82 && Y > 3 && hash(ch('qyTuft'), i, q) < 0.5 ? field(DUST, 'qyDust', i, o, 11, k, 13) : field(ROCK, 'qyRock', i, Y * 2, 7, k, 12);
    }
  }
  function* build(i0, i1, T) {
    for (let i = i0; i < i1; i++) { if (!own(i)) continue;
      for (const side of [MTN, VAL]) { const P = col(i, side), Q = col(i + 1, side); for (let n = 0; n + 1 < P.length; n++) for (const t of (i + n) & 1 ? [[P[n], P[n + 1], Q[n + 1]], [P[n], Q[n + 1], Q[n]]] : [[P[n], P[n + 1], Q[n]], [P[n + 1], Q[n + 1], Q[n]]]) {
        const [a, b, c] = t.map((v) => v[1]), u = [0, 1, 2].map((m) => b[m] - a[m]), v = [0, 1, 2].map((m) => c[m] - a[m]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        T.tri(a, b, c, hue(P[n + 1][2], i, (t[0][0] + t[1][0] + t[2][0]) / 3, (real(a) + real(b) + real(c)) / 3, n * 2 + (t === 0 ? 0 : 1), Math.abs(N[1]) / (Math.hypot(...N) || 1))); } }
      if ((i & 3) === 3) yield; } }

  // ---- the town ----
  const town = (i) => own(i) && hold(i) >= 1 && level(i) > 0.999;
  const all = (a, b) => { for (let q = Math.floor(a); q <= Math.ceil(b); q += 2) if (!town(q)) return false; return town(Math.ceil(b)); };
  // The level of one shore road: its first and last sample, its fortress, its islet.
  const runs = new Cache(), runOf = (i) => { i = Math.round(i); if (!town(i)) return null; const st = S(i).st; let r = runs.get(st); if (r === undefined) { let a = i, b = i; while (town(a - 1)) a--; while (town(b + 1)) b++; const h = (n) => hash(ch('qyRun'), st, n), m = mix(a, b, 0.42 + 0.16 * h(0)); runs.set(st, r = { st, a, b, m, half: (b - a) / 2, fort: Math.round(m), isle: Math.round(m + (h(1) < 0.5 ? -1 : 1) * (110 + 60 * h(2))) }); } return r; };
  // Which way a thing at X up the hill looks: to the sea, square to the road there.
  const aim = (X) => { const c = Math.floor(X), f = X - c, hd = mix(S(c).h, S(c + 1).h, f), n = [Math.cos(hd) * VAL, -Math.sin(hd) * VAL]; return { n, t: [n[1], -n[0]] }; };
  // A spot up the hill, X along and d m in from its foot, measured square to the road like the front row (the hill's own net runs straight
  // across the map instead, and the road may come in at 40 degrees to it): the net's place under it, found in a few steps.
  const upOf = (X, d) => { const c = Math.floor(X + 1e-9), f = X - c, lat = (i) => pt(i, MTN * (base(i, MTN) + 20 + d), 0), A = lat(c), B = f > 1e-6 ? lat(c + 1) : A, T = [mix(A[0], B[0], f), 0, mix(A[2], B[2], f)], h = mix(S(c).h, S(c + 1).h, f); let x = X, e = Math.max(0, d), p = moor.at(x, e); for (let n = 0; n < 5; n++) { const ex = T[0] - p[0], ez = T[2] - p[2]; if (Math.abs(ex) + Math.abs(ez) < 0.02) break; const dx = ez / (DS * Math.cos(h)); x += dx; e = Math.max(0, e + Math.sin(h) * DS * dx - ex); p = moor.at(x, e); } return p; };
  const ups = new Cache(), up = (X, d) => { const k = Math.round(X * 64) + ':' + Math.round(d * 16); let p = ups.get(k); if (!p) ups.set(k, p = upOf(X, d)); return p; };
  const thick = (X, row) => { const r = runOf(X); if (!r) return 0; const e = Math.abs(X - r.m) / r.half; return clamp(1.25 - (0.5 + 0.28 * row) * e ** 1.5 + 0.35 * noise('qyThick', X + row * 311, 40)); }; // (the town thins out toward its ends and up the hill)
  const HILL = [[], [9.5, 9, 0.02], [26, 8.6, 0.12], [42, 8.6, 0.24], [58, 8.2, 0.36], [75, 8, 0.5]]; // (row: how far up the hill its houses' middle is, their depth, how many are left out)
  const cellLots = memo(600, (k) => {
    const h = (n, q = 0) => hash(ch('qyLot'), k * 64 + n, q), mid = k * LOT + LOT / 2, out = []; if (!all(mid - LOT / 2, mid + LOT / 2)) return out;
    const lanes = [-46 + 92 * 0, -14 + 7 * h(1), 17 + 9 * h(2)].slice(1), square = mod(k, 3) === 1, add = (o) => { out.push({ k: k * 128 + out.length, ...o }); return o; };
    // the front row, wall to wall between the lanes; every third cell a square with the church at its back
    const sq = square ? [lanes[0] + 1.5, lanes[1] - 1.5] : null, runs2 = square ? [[-48, lanes[0] - 1.5], [lanes[1] + 1.5, 48]] : [[-48, lanes[0] - 1.4], [lanes[0] + 1.4, lanes[1] - 1.4], [lanes[1] + 1.4, 48]];
    const front = (kind, u, W, D, o, extra) => { const X = mid + u / DS, c = Math.floor(X), f = X - c, edge = (Y, q) => { const a = Math.floor(Y), g = Y - a, P = pt(a, MTN * (base(a, MTN) + q), 0), Q = pt(a + 1, MTN * (base(a + 1, MTN) + q), 0); return [mix(P[0], Q[0], g), mix(P[2], Q[2], g)]; }, { n } = aim(X), C = edge(X, o + D / 2), back = Math.max(0, ...[-1, 1].map((g) => { const E = edge(X + (g * W) / 2 / DS, 0); return o + D / 2 - ((E[0] - C[0]) * n[0] + (E[1] - C[1]) * n[1]); })); /* (on a bend: back, until its corners keep the walk too) */ add({ kind, row: 0, X, W, D, o: o + back, x: C[0] - n[0] * back, z: C[1] - n[1] * back, Y: roadY(c) + 0.17, ...aim(X), ...extra }); };
    for (const [e, [a, b]] of runs2.entries()) { const L = b - a, n = Math.max(1, Math.round(L / (8.6 + 2.2 * h(5, e)))), w = Array.from({ length: n }, (_, q) => 0.8 + 0.5 * h(6 + e, q)), sum = w.reduce((s, v) => s + v, 0); let u = a; for (let q = 0; q < n; q++) { const W = (w[q] / sum) * L, r = h(10 + e, q); front('house', u + W / 2, W, 10.6, PAVE + 0.15 * Math.floor(3 * h(13 + e, q)), { N: r < 0.14 ? 2 : r < 0.74 ? 3 : 4, hue: Math.floor(h(16 + e, q) * WALLS.length), first: q === 0, last: q === n - 1 }); u += W; } }
    for (const u of lanes) add({ kind: 'lane', row: 0, X: mid + u / DS, W: 2.8, D: 12, o: PAVE, ...aim(mid + u / DS) });
    if (sq) add({ kind: 'square', row: 0, X: mid + (sq[0] + sq[1]) / 2 / DS, W: sq[1] - sq[0], D: 12, o: PAVE, ...aim(mid + (sq[0] + sq[1]) / 2 / DS) });
    // up the hill: each house with its foot dug in at the back; on a line of its own, clear of the lanes' steps
    for (let row = 1; row < HILL.length; row++) { const [d0, D, less] = HILL[row]; let u = -47 + 2 * h(20 + row);
      if (square && row === 1) { const X = mid + (sq[0] + sq[1]) / 2 / DS; hill('church', X, 14, 14, 11.6, 1, { half: (sq[1] - sq[0]) / 2 }); }
      for (let q = 0; q < 12 && u < 41; q++) { const g = (n) => h(30 + row * 8 + n, q), W = 6.6 + 3.2 * g(0), X0 = mid + (u + W / 2) / DS, e0 = up(X0 - 2, d0), e1 = up(X0 + 2, d0), a = u, b = u + W / Math.min(1, Math.hypot(e0[0] - e1[0], e0[2] - e1[2]) / (4 * DS)); /* (inside a bend the plots narrow up the hill) */ u = b + (g(1) < 0.45 ? 0.6 : 1.2 + 5 * g(1)); if (b > 47.5) break; if (lanes.some((v) => a < v + 1.7 && b > v - 1.7) || (square && row === 1 && a < (sq[0] + sq[1]) / 2 + 8.5 && b > (sq[0] + sq[1]) / 2 - 8.5) || g(2) < less || g(3) > thick(mid + (a + b) / 2 / DS, row)) continue; hill('house', mid + (a + b) / 2 / DS, W, D, d0 + 2.4 * (g(4) - 0.5), row, { N: g(5) < 0.5 ? 2 : g(5) < 0.8 ? 1 : 3, hue: Math.floor(g(6) * WALLS.length), flat: g(7) < 0.12 }); } }
    function hill(kind, X, W, D, d, row, extra = {}) { const r = runOf(X); if (!r || (Math.abs(X - r.fort) < 74 && d > 74)) return; const A = aim(X), c = up(X, d), corner = (u, w) => up(X + u / DS, d - w)[1], F = [-W / 2, 0, W / 2].map((u) => corner(u, D / 2)), K = [-W / 2, 0, W / 2].map((u) => corner(u, -D / 2)), lo = Math.min(...F), hi = Math.max(...K); if (hi - lo > (kind === 'church' ? 11 : 7.5)) return; add({ kind, row, X, W, D, d, x: c[0], z: c[2], Y: Math.max(...F) - 0.15, lo: lo - 0.5, hi, ...A, ...extra }); }
    return out; });
  const lots = (i0, i1) => { const out = []; for (let k = Math.floor(i0 / LOT) - 1; k <= Math.floor(i1 / LOT) + 1; k++) for (const l of cellLots(k)) if (l.X >= i0 && l.X < i1) out.push(l); return out; };
  const hit = (l, x, z, r) => Math.abs((x - l.x) * l.t[0] + (z - l.z) * l.t[1]) < l.W / 2 + r && Math.abs((x - l.x) * l.n[0] + (z - l.z) * l.n[1]) < l.D / 2 + r;
  const clear = (i, side, x, z, r) => { if (side !== MTN || !(on(Math.round(i)) > 0)) return true; const f = fortAt(i); if (f && Math.abs(i - f.i) < 78) { const d = Math.abs(x - f.x0(z)); if (d > 92 && d < 200) return false; } for (let k = Math.floor(i / LOT) - 1; k <= Math.floor(i / LOT) + 1; k++) for (const l of cellLots(k)) if (l.x !== undefined && hit(l, x, z, r + 0.8)) return false; return true; };
  // Up the hill, is the spot taken (the scrub's question: hellas.js)? o: m from the road's edge.
  const taken = (i, o) => { if (!own(i)) return false; if (o < 21) return true; const r = runOf(i); if (!r) return false; if (Math.abs(i - r.fort) < 78 && o > 108 && o < 215) return true; if (o > 110) return false; const p = moor.at(i, o - 20); return !clear(i, MTN, p[0], p[2], 2.2) || onLane(i, p[0], p[2], 3.2); };
  const onLane = (X, x, z, r) => { for (let k = Math.floor(X / LOT) - 1; k <= Math.floor(X / LOT) + 1; k++) for (const l of cellLots(k)) if (l.kind === 'lane') { const a = up(l.X, 0), e = (x - a[0]) * l.n[0] + (z - a[2]) * l.n[1]; if (e < 6 && e > -92 && Math.abs((x - a[0]) * l.t[0] + (z - a[2]) * l.t[1]) < r) return true; } return false; };

  // ---- the fortress: a wall along the brow over the middle of the town, three bastions, a keep behind ----
  function fortOf(r) {
    const c = r.fort, A = aim(c), o = moor.at(c, 0), h = (n) => hash(ch('qyFort'), r.st, n); return { i: c, r, h, n: A.n, t: A.t, x0: (z) => { const q = moor.at(Math.round(c + ((z - o[2]) / DS)), 0); return q[0]; } }; }
  const forts = new Cache(), fortAt = (i) => { const r = runOf(i); if (!r || r.half < 200) return null; let f = forts.get(r.st); if (!f) forts.set(r.st, f = fortOf(r)); return f; };
  const fort = (i) => fortAt(i), islet = (i) => { const r = runOf(i); return r && r.half >= 200 ? r.isle : null; };

  // ---- on the walk and the quay ----
  const LAMP = 12;
  const lamps = (i0, i1) => { const out = []; for (let k = Math.ceil(i0 / LAMP); k * LAMP < i1; k++) { const i = k * LAMP; if (!town(i - 2) || !town(i + 2)) continue; const p = at(i, VAL, 1.35), h = S(i).h; out.push({ i, x: p[0], y: p[1], z: p[2], yaw: Math.atan2(-Math.cos(h) * VAL, Math.sin(h) * VAL), ix: -Math.cos(h) * VAL, iz: Math.sin(h) * VAL }); } 
    for (const l of lots(i0 - 16, i1 + 16)) if (l.kind === 'square') for (const g of [-1, 1]) { const i = Math.round(l.X + (g * (l.W / 2 - 4.6)) / DS), p = i >= i0 && i < i1 && at(i, MTN, PAVE + 7.6); if (p) out.push({ i, x: p[0], y: p[1], z: p[2], yaw: Math.atan2(l.n[0], l.n[1]), ix: l.n[0], iz: l.n[1], o: 0.6, py: p[1] + 0.06, r: [5.2, 4.2] }); } // (two in the square)
    return out; };
  const stepsAt = (i) => mod(i, 32) === 17 && all(i - 4.5, i + 5.5); // (from the walk down to the quay)
  const walk = (i0, i1) => {
    const out = [], put = (kind, X, o, k, extra) => { if (X >= i0 && X < i1 && all(X - 5, X + 5)) out.push({ kind, X, o, k, ...extra }); };
    for (let i = Math.floor(i0 / 32) * 32 - 32; i < i1 + 32; i += 32) { const k = i / 32, h = (n) => hash(ch('qyItem'), k, n); put('steps', i + 17.5, UP, k);
      // a taverna's tables: under a canopy on the quay, or parasols on the walk; the same hand as the house across the road
      const kind = h(0); if (kind < 0.62) { put('canopy', i + 7, 9.9, k, { c: Math.floor(h(1) * 5), n: 4 + Math.floor(3 * h(2)) }); } else put('tables', i + 7, 9.6, k, { c: Math.floor(h(1) * 5), n: 5 });
      if (h(3) < 0.7) put('bench', i + 22, 5.7, k); if (h(4) < 0.5) put('bench', i + 27.5, 5.7, k + 7); put('nets', i + 26 + 2 * h(5), 10.4, k, { q: h(6) }); if (h(7) < 0.5) put('pots', i + 13, 5.9, k);
      for (let q = 0; q < 4; q++) put('bollard', i + 2 + q * 8, QUAY - 0.95, k * 4 + q); if (h(8) < 0.35) put('kiosk', i + 30, 3.9, k); }
    return out; };
  function* trees(i0, i1) {
    const h = (n, k) => hash(ch('qyTree'), k, n);
    for (let k = Math.floor(i0 / 6) - 1; k * 6 < i1 + 6; k++) { const X = k * 6 + 3; if (X < i0 || X >= i1 || !town(Math.floor(X) - 1) || !town(Math.floor(X) + 2)) continue; const p = at(X, VAL, 1.35); yield { kind: h(4, k) < 0.2 ? 'fanpalm' : 'datepalm', q: h(0, k), p, yaw: h(1, k) * 6.28, z: 0.86 + 0.16 * h(2, k), zy: 0.72 + 0.3 * h(3, k) }; }
    for (let k = Math.floor(i0 / 5) - 1; k * 5 < i1 + 5; k++) for (let q = 0; q < 5; q++) { // up the hill: cypresses and pines between the houses
      const g = (n) => h(10 + q * 8 + n, k), X = k * 5 + 5 * g(0), d = 4 + 100 * g(1); if (X < i0 || X >= i1 || !town(Math.floor(X)) || !town(Math.floor(X) + 1) || g(2) > 0.55) continue; const p = up(X, d), cy = g(3) < 0.55; if (!clear(X, MTN, p[0], p[2], cy ? 1.1 : 2.2) || onLane(X, p[0], p[2], 3)) continue;
      yield { kind: cy ? 'cypress' : 'umbrella', q: g(4), p, yaw: g(5) * 6.28, z: cy ? 0.75 + 0.3 * g(6) : 0.5 + 0.2 * g(6), zy: cy ? 0.7 + 0.4 * g(7) : 0.5 + 0.25 * g(7) }; }
    for (const l of lots(i0 - LOT, i1 + LOT)) if (l.kind === 'square') for (const [u, w, kind] of [[-l.W * 0.2, 2.4, 'umbrella'], [l.W * 0.2, 2.4, 'datepalm']]) { const X = l.X + u / DS; if (X < i0 || X >= i1) continue; const p = at(X, MTN, PAVE + w); if (p) yield { kind, q: h(5, l.k), p, yaw: h(6, l.k) * 6.28, z: 0.8, zy: 0.8 }; } }

  // ---- seen from afar ----
  function afar(i0, i1) {
    if (!(on(i0) > 0) && !(on(i1) > 0)) return null; const pos = [], rgb = [], C = new THREE.Color();
    const tri = (a, b, c, hex, k, mid) => { const u = [0, 1, 2].map((n) => b[n] - a[n]), v = [0, 1, 2].map((n) => c[n] - a[n]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = mid && N[0] * ((a[0] + b[0] + c[0]) / 3 - mid[0]) + N[1] * ((a[1] + b[1] + c[1]) / 3 - mid[1]) + N[2] * ((a[2] + b[2] + c[2]) / 3 - mid[2]) < 0; for (const p of s ? [a, c, b] : [a, b, c]) pos.push(...p); C.set(hex); for (let n = 0; n < 3; n++) rgb.push(C.r * k, C.g * k, C.b * k); }, quad = (a, b, c, d, hex, mid, k = 1) => { tri(a, b, c, hex, k, mid); tri(a, c, d, hex, k, mid); };
    const G = { tri, quad };
    for (const l of lots(i0, i1)) { if (l.kind !== 'house') continue; const far = l.row > 2, e = far ? 0 : 0.5, a = l.W / 2 - e, b = l.D / 2 - e, y0 = l.row ? l.lo : drop(l.Y, l.z), y1 = (l.row ? l.Y : drop(l.Y, l.z)) + (l.row ? 0.3 + 3.1 * l.N : 4.0 + 3.5 * (l.N - 1)) - e, P = (u, v, w) => [l.x + l.t[0] * u + l.n[0] * w, v, l.z + l.t[1] * u + l.n[1] * w], m = P(0, (y0 + y1) / 2, 0), wall = WALLS[l.hue];
      for (const [p, q] of [[[-a, b], [a, b]], [[a, b], [a, -b]], [[a, -b], [-a, -b]], [[-a, -b], [-a, b]]]) quad(P(p[0], y0, p[1]), P(q[0], y0, q[1]), P(q[0], y1, q[1]), P(p[0], y1, p[1]), wall, m);
      const A = a + (far ? 0.35 : 0), B = b + (far ? 0.35 : 0), top = y1 + (l.flat ? 0 : B * 0.42), r = Math.max(0, A - B), c4 = [[-A, B], [A, B], [A, -B], [-A, -B]].map(([u, w]) => P(u, y1, w)), L = P(-r, top, 0), R = P(r, top, 0), hex = l.flat ? 0xd9d2c2 : TILES[l.k & 3]; if (l.flat) quad(...c4, hex, m); else { quad(c4[0], c4[1], R, L, hex, m); quad(c4[2], c4[3], L, R, hex, m, 0.94); tri(c4[1], c4[2], R, hex, 0.98, m); tri(c4[3], c4[0], L, hex, 0.98, m); if (far) quad(...c4, 0xd8c9ac, [m[0], 1e4, m[2]], 0.7); }
      if (far) { const n = Math.max(2, Math.round(l.W / 2.6)); for (let q = 0; q < l.N; q++) for (let j = 0; j < n; j++) { const u = -a + ((j + 0.5) * 2 * a) / n, v = (l.Y) + 1.1 + 3.1 * q; quad(P(u - 0.5, v, b + 0.06), P(u + 0.5, v, b + 0.06), P(u + 0.5, v + 1.6, b + 0.06), P(u - 0.5, v + 1.6, b + 0.06), 0x4c6272, m); for (const g of [-1, 1]) quad(P(u + g * 0.52, v, b + 0.08), P(u + g * 0.98, v, b + 0.08), P(u + g * 0.98, v + 1.6, b + 0.08), P(u + g * 0.52, v + 1.6, b + 0.08), [0x5b8a86, 0x7a9a78, 0x6d8fa8, 0x8a6a50][l.k % 4], m); } } }
    drawFort?.(G, i0, i1); return pos.length ? { pos, rgb } : null; }
  let drawFort = null; // (quayworks.js: castle())

  function profile(s, side, P) {
    const i = Math.floor(s + 1e-7), t = clamp(s - i); if (!own(i)) return false; const h = mix(hold(i), hold(i + 1), t), e = (own(i - 1) ? 1 : t) * (own(i + 1) ? 1 : 1 - t);
    P.put(0.1, 0.012 * e); P.put(mix(0.25, 0.13, h), 0.15 * e); P.put(KERB, 0.155 * e); P.put(1.4, 0.17 * e); P.put(2.4, 0.18 * e); P.zone(9, 'pavement'); return true;
  }
  const marks = (i0, i1) => [...lots(i0, i1).map((l) => ({ kind: l.kind, row: l.row, m: l.X * DS, W: l.W })), ...walk(i0, i1).map((w) => ({ kind: w.kind, m: w.X * DS }))];
  return { own, ground, edge, at, real, drop, shift, hold, level, town, roadY, lots, walk, lamps, trees, clear, taken, stepsAt, runOf, fort, islet, aim, moor, up, build, afar, castle: (f) => { drawFort = f; }, profile, marks };
}
