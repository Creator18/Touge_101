import * as THREE from 'three';
import { surfGeometry } from './surf.js';
import { Cache } from './memory.js';

// The Riviera's sea front (design/zones/sea-front.md): the shore road where it meets that country. A planted strip, a dusty red walk and a low
// wall along the sea, grey pebbles below it; across the road a pavement and a row of pale hotels. The road runs level here, 3 m above the sea.
//
//   const front = createSeafront({ … });
//   front.own(i)                        is the ground from sample i to the next drawn here, both sides, from the road's edge out?
//   front.ground(i, side, o)            its height (as before lift()); null: not here
//   front.edge(i)                       m from the centre line to the water
//   front.lots(i0, i1)                  what stands across the road: { kind, X, W, D, o, x, z, Y, t, n, k }
//   front.walk(i0, i1)                  what stands on the walk and the beach: { kind, X, o, k }
//   front.trees(i0, i1), lamps(i0, i1), clear(x, z, r)
//   yield* front.build(i0, i1, T, G)    the ground into T, the watered lawns into G; returns the water { sheet, wave }
//   yield* front.dress(i0, i1, T)       near the road: pebbles, flowers
//
// i, X: samples along the road; o: m from its edge; Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 4, HOLD = 10, LOT = 48;
export const STRIP = 2.5, WALK = 8.7, WALL = 9.4, TOE = 11.1, KERB = 0.42, PAVE = 3.4; // (m from the road's edge: the strip's end, the walk's, the wall's, the slope's foot; and the pavement's over the road)
const STONE = [0xd9d4c8, 0xcfcabd, 0xe2ddd1], ROSE = [0xb98a7c, 0xb38476, 0xbf907f], EDGE = [0xe0d6c4, 0xd6ccba], LAWN = [0x6c9f46, 0x76a84d, 0x64953f], COPE = [0xd9c3ae, 0xd1baa6, 0xe0ccb8];
const SETTS = [0xe0d1b8, 0xd5c4a9, 0xcbb99d, 0xe8dcc6], PEBBLE = [0xb4b6b3, 0xbabcb8, 0xc1c2bd, 0xb7b8b2], RIDGE = [0xc5c6c1, 0xcbccc6, 0xbfc1bd], DAMP = [0x8d9293, 0x858b8d], WET = [0x6b7274, 0x636a6d, 0x737a7b];
const CHIP = [0xdfdfd8, 0xcfcfc9, 0x9a9f9f, 0x8b9192, 0xe9e6dc, 0xc3b8a8], GRAVEL = [0xe0d1b6, 0xdccdb1, 0xe5d7be], BANK = [0x7c8848, 0x86914e, 0x727f42];
const PINK = [0xe0507a, 0xf0806f, 0xd94f7c, 0xf6f0ea, 0xe04848], LEAF = [0x4d8a48, 0x5a9950, 0x437c40];

// The land's section, as world.js lays it out (offset, height, kind, noise)
export const FRONT_V = [[0.1, 0.012, 'prom', 0], [0.25, 0.15, 'prom', 0], [9.4, 0.17, 'prom', 0], [9.5, -8, 'seawall', 0], [12, -25, 'shingle', 0], [20, -24, 'shingle', 0], [28, -32, 'shingle', 0], [40, -43, 'shingle', 0], [50, -44.5, 'sea', 0], [170, -44.5, 'sea', 0]];
export const FRONT_M = [[0.1, 0.012, 'prom', 0], [0.25, 0.15, 'prom', 0], [15, 0.17, 'prom', 0], [17, 0.3, 'field', 0], [20, 1.6, 'field', 0]];

export function createSeafront({ S, DS, HALF, VAL, MTN, SEA, landPt, pt, section, ravine, on, liftY, elevation, noise, hash, ch }) {
  const memo = (max, f) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const drop = (Y, z) => { const e = elevation(z), y = SEA + Y; return y >= e && e > SEA ? y - e : y <= SEA ? y : SEA + (Y * -SEA) / Math.max(1, e - SEA); }; // (what lift() will make Y of)
  const shift = (Y, z) => SEA - elevation(z) * clamp((drop(Y, z) - SEA) / -SEA); // (what a thing standing at Y, moved as one piece, is drawn off by)
  const base = (i, side) => HALF + (side === VAL ? S(i).lay : S(i).lm ?? 0), roadY = (i) => elevation(S(i).z) - SEA, real = (p) => liftY(p[1], p[2]) - SEA;
  const mine = (i) => on(i) >= 0.999 && S(i).tun < 0 && S(i).br < 0 && !(ravine(i) > 0) && !S(i).wk;
  const cell = memo(20000, (q) => { for (let n = 0; n <= CELL; n++) if (!mine(q * CELL + n)) return false; return true; });
  const own = (i) => cell(Math.floor(i / CELL));
  const hold = memo(40000, (i) => { let n = 0; while (n < HOLD && own(i + n) && own(i - 1 - n)) n++; return ease(0, HOLD, n); }); // (0 where the ground beside is world.js's: there it lies on the section)
  const plain = (i, side, o) => { const s = section(i, side), b = base(i, side); if (o <= s[0][0] - b) return mix(0.012, s[0][1], clamp(o / (s[0][0] - b))); let k = 1; while (k < s.length - 1 && s[k][0] - b < o) k++; const p = s[k - 1], q = s[k]; return mix(p[1], q[1], clamp((o + b - p[0]) / Math.max(1e-6, q[0] - p[0]))); };
  const place = (i, side, o) => (o > 1.2 ? landPt(i, side, base(i, side) + o, 0) : pt(i, side * (base(i, side) + o), 0));

  // ---- the ground's points at sample i: [o, [x, y, z], what lies from the point before it to here] ----
  const water = memo(40000, (i) => mix(43, 41 + 3.2 * noise('frBay', i, 60) + 1.2 * noise('frCusp', i, 7), hold(i)));
  const BEACH = [[0, 1.42], [0.16, 1.36], [0.34, 1.4], [0.43, 1.66], [0.5, 1.98], [0.55, 1.94], [0.63, 1.48], [0.7, 1.3], [0.78, 0.86], [0.86, 0.55], [0.94, 0.22], [1, 0.03]]; // (level, one ridge, two ledges, the water)
  const col0 = (i, side) => {
    const h = hold(i), g = roadY(i), C = [], put = (o, Y, what, own = true) => { const p = place(i, side, o), y0 = plain(i, side, o); p[1] = own ? mix(y0, drop(Y, p[2]), h) : y0; C.push([o, p, what]); };
    put(0, g + 0.012, ''); if (h > 0) { put(mix(0.1, 0.11, h), g + 0.012, 'gutter'); put(mix(0.25, 0.13, h), g + 0.15, 'kerbface'); } else { put(0.1, 0, 'gutter', false); put(0.25, 0, 'kerbface', false); }
    put(KERB, g + 0.155, 'kerb');
    if (side === MTN) { put(PAVE, g + 0.17, 'rose'); for (const o of [5.6, 8.2, 11.5, 15]) put(o, 0, 'court', false); for (const o of [17, 20]) put(o, 0, 'bank', false); return C; }
    put(1.45, g + 0.21, 'lawn'); put(STRIP - 0.2, g + 0.18, 'lawn'); put(STRIP, g + 0.2, 'edging'); put(STRIP + 0.02, g + 0.17, 'joint'); put(4.7, g + 0.175, 'rose'); put(6.8, g + 0.175, 'rose'); put(WALK, g + 0.17, 'rose');
    put(WALK + 0.02, g + 0.34, 'copeface'); put(WALL - 0.12, g + 0.36, 'cope'); put(WALL + 0.1, g + 0.2, 'cope'); put(WALL + 0.16, g - 0.12, 'lip'); put(WALL + 0.08, g - 0.3, 'under');
    const D = water(i); for (const t of [0.25, 0.5, 0.75]) put(mix(WALL + 0.12, TOE, t ** 1.15), mix(g - 0.32, 1.42, t), 'setts');
    BEACH.forEach(([t, Y], q) => put(mix(TOE, D, t), Y * (1 + (q > 1 && q < 11 ? 0.06 * noise(`frLump${q}`, i, 6) : 0)) + (q === 4 || q === 5 ? 0.3 * noise('frRidge', i, 19) : 0), q === 0 ? 'setts' : q === 4 || q === 5 ? 'ridge' : q > 9 ? 'wet' : q === 9 ? 'damp' : 'beach'));
    if (h <= 0) { const b = base(i, side), s = section(i, side), out = C.filter((c) => c[0] < 9.4); for (const q of s) { const o = q[0] - b; if (o >= 9.39 && o <= D) { const p = place(i, side, o); p[1] = q[1]; out.push([o, p, o < 9.45 ? 'cope' : o < 12.1 ? 'setts' : 'beach']); } } const p = place(i, side, D); p[1] = plain(i, side, D); out.push([D, p, 'beach']); return out; } // (at a run's end: the section, corner for corner)
    return C;
  };
  const cols = { [MTN]: memo(4000, (i) => col0(i, MTN)), [VAL]: memo(4000, (i) => col0(i, VAL)) }, col = (i, side) => cols[side](i);
  const at = (X, side, o) => { const a = Math.floor(X + 1e-9), t = X - a; if (!own(a)) return null; const f = (c) => { const C = col(c, side); if (o < 0 || o > C.at(-1)[0]) return null; let k = 1; while (k < C.length - 1 && C[k][0] < o) k++; const p = C[k - 1], q = C[k], u = clamp((o - p[0]) / Math.max(1e-6, q[0] - p[0])); return p[1].map((v, n) => mix(v, q[1][n], u)); }, A = f(a), B = t > 1e-6 ? f(a + 1) : A; return A && B ? A.map((v, n) => mix(v, B[n], t)) : null; };
  const ground = (i, side, o) => (own(i) && o >= 0 ? at(i, side, o)?.[1] ?? null : null);
  const edge = (i) => (own(i) || own(i - 1) ? base(i, VAL) + water(i) : null);

  // ---- colour ----
  const tint = (L, a, b, by = 0.05) => new THREE.Color(L[Math.floor(hash(ch('frHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('frTone'), a, b));
  const field = (L, name, x, y, s, a, b) => new THREE.Color(L[Math.floor(clamp(0.5 + 0.62 * (noise(name, x + y * 0.62, s) + 0.7 * noise(name + 'b', x * 0.9 - y * 0.83, s * 0.6)) + 0.1 * (hash(ch('frFleck'), a, b) - 0.5), 0, 0.99) * L.length)]).multiplyScalar(0.98 + 0.04 * hash(ch('frTone'), a, b));
  const bed = (i) => noise('frBeds', i, 9) > 0.18; // (flowers in the strip)
  const lotAt = (X) => { for (const l of cellLots(Math.floor(X / LOT))) if (Math.abs(X - l.X) * DS < l.W / 2 + (l.kind === 'palace' ? 5 : 0.6)) return l; return null; };
  function hue(what, i, o, Y, q) {
    const k = i * 40 + q;
    switch (what) {
      case 'gutter': return tint([0x8c8a86, 0x83817d], i >> 1, 1); case 'kerbface': return tint(STONE, i, 2).multiplyScalar(0.7); case 'kerb': return tint(STONE, i, 2);
      case 'lawn': return field(LAWN, 'frLawn', i, 0, 8, k, 3); case 'edging': return tint(EDGE, i, 4); case 'joint': return tint(EDGE, i, 4).multiplyScalar(0.7);
      case 'rose': { const patch = hash(ch('frPatch'), i >> 1, q) < 0.05; return tint(ROSE, i >> 2, q, 0.03).multiplyScalar(patch ? 0.88 : 1); }
      case 'court': { const l = lotAt(i + 0.5); return !l || l.kind === 'garden' ? field(LAWN, 'frYard', i, o, 9, k, 5) : l.kind === 'villa' || l.kind === 'palace' ? field(GRAVEL, 'frGravel', i, o, 8, k, 5) : tint(ROSE, i >> 2, 3, 0.03); }
      case 'bank': return field(BANK, 'frBank', i, o, 9, k, 6);
      case 'copeface': return tint(COPE, i, 7).multiplyScalar(0.8); case 'cope': return tint(COPE, i >> 1, 8); case 'lip': return tint(COPE, i >> 1, 8).multiplyScalar(0.9); case 'under': return tint(COPE, i >> 1, 8).multiplyScalar(0.55);
      case 'setts': return tint(SETTS, i * 2 + (q & 1), q, 0.08);
      case 'wet': return field(WET, 'frWet', i, 0, 12, k, 9); case 'damp': return field(DAMP, 'frDamp', i, 0, 9, k, 9); case 'ridge': return field(RIDGE, 'frRidgeH', i, 0, 9, k, 9);
      default: return Y < 0.5 ? field(WET, 'frWet', i, 0, 12, k, 9) : field(PEBBLE, 'frPebble', i, o, 11, k, 9);
    }
  }

  // ---- the build ----
  const wet = (what, i) => what === 'lawn' || (what === 'court' && (lotAt(i + 0.5)?.kind ?? 'garden') === 'garden'); // (watered: green all the year)
  function zip(T0, P, Q, i, G) {
    const T = { tri: (a, b, c, n, what, q, o) => (wet(what, i) ? G : T0).tri(a, b, c, hue(what, i, o, (real(a) + real(b) + real(c)) / 3, q)) };
    let a = 0, b = 0; if (P.length === Q.length) { for (let n = 0; n + 1 < P.length; n++) for (const t of [[P[n], P[n + 1], Q[n + 1]], [P[n], Q[n + 1], Q[n]]]) T.tri(t[0][1], t[1][1], t[2][1], 0, P[n + 1][2], n, (t[0][0] + t[1][0] + t[2][0]) / 3); return; } // (corner to corner: the wall's lip overhangs)
    while (a < P.length - 1 || b < Q.length - 1) { const go = b >= Q.length - 1 || (a < P.length - 1 && P[a + 1][0] + P[a][0] <= Q[b + 1][0] + Q[b][0]), t = go ? [P[a], P[a + 1], Q[b]] : [P[a], Q[b + 1], Q[b]], what = go ? P[a + 1][2] : Q[b + 1][2], n = go ? a : b; T.tri(t[0][1], t[1][1], t[2][1], 0, what, n, (t[0][0] + t[1][0] + t[2][0]) / 3); if (go) a++; else b++; } }
  function* build(i0, i1, T, G) {
    let any = false; for (let i = i0; i <= i1 && !any; i++) any = own(i); if (!any) return null;
    for (let i = i0; i < i1; i++) { if (!own(i)) continue; for (const side of [MTN, VAL]) zip(T, col(i, side), col(i + 1, side), i, G); if ((i & 3) === 3) yield; }
    yield;
    return surfGeometry({ i0, i1, DS, on: own, extra: { pos: [], rgb: [] }, rnd: (i, q) => hash(ch('frSpray'), i, q), up: [4.6, 3.6, 2.6, 1.6, 0.8, 0, -1.2],
      at: (i, d) => { const o = water(i) + d, p = landPt(i, VAL, base(i, VAL) + o, 0); if (d >= -0.01) return [p[0], SEA + 0.1, p[2]]; const y = own(i) ? at(i, VAL, o) : at(i - 1, VAL, o); return [p[0], drop(Math.max(0.1, (y ? real(y) : 0) + 0.1), p[2]), p[2]]; },
      strength: (i, w) => hold(i) * ease(-0.35, 0.3, noise(`frSwell${w}`, i, 21)) * (0.5 + 0.2 * noise('frSwellH', i + w * 31, 6)), phase: (i) => 0.14 * noise('frSwellAt', i, 55) + 5, far: (i) => 4 + hold(i) * (17 + 5 * noise('frBar', i, 18)) });
  }

  // ---- across the road: 96 m at a time, a grand hotel in every fourth ----
  const all = (a, b) => { for (let q = Math.floor(a); q <= Math.ceil(b); q += 2) if (!own(q)) return false; return own(Math.ceil(b)); };
  const cellLots = memo(2000, (k) => {
    const h = (n, q = 0) => hash(ch('frLot'), k * 64 + n, q), mid = k * LOT + LOT / 2, out = [], add = (kind, u, W, o, D, extra = {}) => {
      const X = mid + u / DS; if (!all(X - W / 2 / DS - 4, X + W / 2 / DS + 4)) return; const c = Math.floor(X), f = X - c, A = place(c, MTN, o + D / 2), B = place(c + 1, MTN, o + D / 2), hd = mix(S(c).h, S(c + 1).h, f), n = [Math.cos(hd) * VAL, -Math.sin(hd) * VAL];
      out.push({ kind, X, W, D, o, x: mix(A[0], B[0], f), z: mix(A[2], B[2], f), Y: roadY(c) + 0.17, n, t: [n[1], -n[0]], k: k * 8 + out.length, ...extra }); };
    if (((k % 4) + 4) % 4 === 1) { add('palace', 0, 72, 8.4, 13.4, { rose: h(1) < 0.4, name: Math.floor(h(2) * 6) }); for (const e of [-1, 1]) add('garden', e * 43.5, 9, PAVE, 13); return out; }
    let u = -46, was = ''; for (let q = 0; q < 6 && u < 40; q++) { const r = h(3, q), left = 46 - u; let kind = r < 0.38 ? 'block' : r < 0.66 ? 'modern' : r < 0.83 ? 'villa' : 'garden'; if (kind === was && (kind === 'garden' || kind === 'modern')) kind = 'block'; let W = kind === 'block' ? 18 + 3.5 * Math.floor(3 * h(4, q)) : kind === 'modern' ? 24 + 4 * Math.floor(3 * h(4, q)) : kind === 'villa' ? 17 : 11 + 5 * h(4, q); if (W > left) { if (left < 9) break; kind = left < 17 ? 'garden' : left < 18 ? 'villa' : 'block'; W = kind === 'block' ? Math.min(left, 25) : left; }
      add(kind, u + W / 2, W - (kind === 'garden' ? 0 : 1.2), kind === 'villa' ? 9.2 : kind === 'modern' ? 6.6 : kind === 'garden' ? PAVE : 5.4, kind === 'villa' ? 9 : kind === 'garden' ? 13 : kind === 'modern' ? 13.6 : 14.4); u += W; was = kind; }
    return out; });
  const lots = (i0, i1) => { const out = []; for (let k = Math.floor(i0 / LOT) - 1; k <= Math.floor(i1 / LOT) + 1; k++) for (const l of cellLots(k)) if (l.X >= i0 && l.X < i1) out.push(l); return out; };

  // ---- on the walk: lamps every 28 m, palms half way between and at the quarters, benches, a pergola, beach clubs with their steps ----
  const LAMP = 14, CLUB = 96;
  const mod = (a, n) => ((a % n) + n) % n;
  const walk = (i0, i1) => {
    const out = [], put = (kind, X, o, k, extra) => { if (X >= i0 && X < i1 && all(X - 5, X + 5)) out.push({ kind, X, o, k, ...extra }); };
    for (let k = Math.floor(i0 / 10) - 1; k * 10 < i1; k++) { const h = (n) => hash(ch('frBench'), k, n), X = k * 10 + 5; if (mod(X, 160) > 62 && mod(X, 160) < 98) continue; if (Math.abs(mod(X, CLUB) - 13) < 3.5) continue; /* (the way to the beach stays free) */ if (h(0) < 0.62) put('bench', X, 7.5, k); else if (h(0) < 0.85) put('chairs', X, 7.1, k, { n: 2 + Math.floor(3 * h(1)) }); }
    for (let k = Math.floor(i0 / 160) - 1; k * 160 < i1; k++) put('pergola', k * 160 + 80, 6.1, k);
    for (let k = Math.floor(i0 / CLUB) - 1; k * CLUB < i1 + CLUB; k++) { const X = k * CLUB + 30, c = Math.floor(hash(ch('frClub'), k, 1) * 5); put('steps', X - 17, WALL, k); put('hut', X - 11, TOE + 3.2, k, { c });
      for (let q = 0; q < 26; q++) put('shade', X - 7 + (q >> 1) * 2.1, q & 1 ? 17.4 : 22, k * 32 + q, { c }); }
    return out; };
  const lamps = (i0, i1) => { const out = []; for (let k = Math.ceil(i0 / LAMP); k * LAMP < i1; k++) { const i = k * LAMP; if (!all(i - 2, i + 2)) continue; const p = at(i, VAL, 1.5), h = S(i).h; out.push({ i, x: p[0], y: p[1], z: p[2], yaw: Math.atan2(-Math.cos(h) * VAL, Math.sin(h) * VAL), ix: -Math.cos(h) * VAL, iz: Math.sin(h) * VAL }); } return out; };
  const within = (X, x, z, r) => { const k = Math.floor(X / LOT); for (let q = k - 1; q <= k + 1; q++) for (const l of cellLots(q)) if (l.kind !== 'garden' && Math.abs((x - l.x) * l.t[0] + (z - l.z) * l.t[1]) < l.W / 2 + r && Math.abs((x - l.x) * l.n[0] + (z - l.z) * l.n[1]) < l.D / 2 + r - 0.3) return true; return false; }; // (in a building?)
  function* trees(i0, i1) {
    const h = (n, k) => hash(ch('frTree'), k, n);
    for (let k = Math.floor(i0 / 7) - 1; k * 7 < i1 + 7; k++) { // the strip's palms
      const X = k * 7 + 3.5; if (X < i0 || X >= i1 || !all(X - 2, X + 2)) continue; const p = at(X, VAL, 1.5), fan = k & 1; yield { kind: fan ? 'fanpalm' : 'datepalm', q: h(0, k), p, yaw: h(1, k) * 6.28, z: 0.92 + 0.16 * h(2, k), zy: 0.88 + 0.26 * h(3, k) }; }
    for (const l of lots(i0 - LOT, i1 + LOT)) { // gardens, and before the hotels
      const L = []; if (l.kind === 'garden') { L.push([0, 3.5, 'datepalm'], [-l.W * 0.28, 8, h(9, l.k) < 0.5 ? 'umbrella' : 'fanpalm'], [l.W * 0.25, 10.5, 'cypress']); if (l.W > 12) L.push([l.W * 0.36, 5, 'palm']); }
      else if (l.kind === 'villa') L.push([-6.2, 3.2, 'palm'], [6, 2.6, 'fanpalm']); else if (l.kind === 'palace') for (const u of [-29, -17.5, 17.5, 29]) L.push([u, 1.75, 'datepalm']);
      const from = l.kind === 'garden' ? PAVE : PAVE; for (const [q, [u, w, kind]] of L.entries()) { const X = l.X + u / DS; if (X < i0 || X >= i1) continue; const p = at(X, MTN, from + w); if (p && !within(X, p[0], p[2], kind === 'umbrella' ? 1.4 : 0.9)) yield { kind, q: h(10 + q, l.k), p, yaw: h(20 + q, l.k) * 6.28, z: kind === 'umbrella' ? 0.62 : kind === 'cypress' ? 0.9 : l.kind === 'palace' ? 0.8 : 0.9, zy: kind === 'umbrella' ? 0.75 : 0.8 + 0.25 * h(30 + q, l.k) }; } } }
  // Is a point behind the hotels free (for the hill's own trees)?
  const clear = (i, side, x, z, r) => { if (side !== MTN || !(on(Math.round(i)) > 0)) return true; for (let k = Math.floor(i / LOT) - 1; k <= Math.floor(i / LOT) + 1; k++) for (const l of cellLots(k)) if (Math.abs((x - l.x) * l.t[0] + (z - l.z) * l.t[1]) < l.W / 2 + 1.5 + r && Math.abs((x - l.x) * l.n[0] + (z - l.z) * l.n[1]) < l.D / 2 + 1.5 + r) return false; return true; };

  // ---- close to: loose pebbles, flowers in the strip ----
  function* dress(i0, i1, T) {
    for (let i = i0; i < i1; i++) { if (!own(i) || hold(i) < 1 || hold(i + 1) < 1) continue; const D = water(i), G = (X, o, dy) => { const p = at(X, VAL, o); return p && [p[0], drop(real(p) + dy, p[2]), p[2]]; };
      for (let q = 0; q < 46; q++) { const h = (n) => hash(ch('frChip'), i * 64 + q, n), X = i + 0.05 + 0.9 * h(0), o = TOE + 0.3 + (D - TOE - 0.6) * h(1), R = 0.08 + 0.17 * h(2) ** 2, a = h(3) * 3.14, V = [[1, 0], [0.1, 0.6], [-0.9, 0.1], [-0.1, -0.6]].map(([d, e]) => G(Math.min(i + 0.999, Math.max(i, X + ((Math.cos(a) * d - Math.sin(a) * e) * R) / DS)), o + (Math.sin(a) * d + Math.cos(a) * e) * R, 0.03)); if (V.some((v) => !v)) continue; const c = tint(CHIP, i * 64 + q, 11, 0.08); if (o > TOE + (D - TOE) * 0.84) c.multiplyScalar(0.62); T.tri(V[0], V[1], V[2], c); T.tri(V[0], V[2], V[3], c.clone().multiplyScalar(0.94)); }
      if (bed(i) && Math.abs(mod(i, 7) - 3) > 1 && mod(i, LAMP) > 1 && mod(i, LAMP) < LAMP - 1) for (let q = 0; q < 9; q++) { // (a bed: low clumps set close, leaves with blooms on them, one colour to a bed)
        const h = (n) => hash(ch('frBloom'), i * 16 + q, n), X = i + 0.06 + (q + 0.8 * h(0)) / 9.6, o = 1.05 + 0.9 * ((q * 0.38) % 1) + 0.15 * h(1), r = 0.24 + 0.1 * h(2), y = 0.17 + 0.1 * h(3), c = PINK[Math.floor(hash(ch('frBloomHue'), Math.floor(i / 12)) * PINK.length)], P = (a, w, up) => G(Math.min(i + 0.999, Math.max(i, X + (Math.cos(a) * w) / DS)), o + Math.sin(a) * w, up), t = P(0, 0, y + 0.07), m = P(0, 0, -0.2), N = 7;
        const ring = [[r, -0.03], [r * 0.86, y * 0.7], [r * 0.45, y + 0.03]].map(([w, up], n) => Array.from({ length: N }, (_, k) => P((k + n * 0.5) * 6.2832 / N, w * (0.86 + 0.28 * h(20 + k + n * 7)), up))); if (!t || !m || ring.flat().some((v) => !v)) continue;
        for (let k = 0; k < N; k++) { const g = (k + 1) % N; for (let n = 0; n < 2; n++) T.quad(ring[n][k], ring[n][g], ring[n + 1][g], ring[n + 1][k], tint(LEAF, i * 16 + q, k + n * 8, 0.16), m, -1); T.tri(ring[2][k], ring[2][g], t, tint(LEAF, i * 16 + q, k + 30, 0.1), m, -1); }
        for (let k = 0; k < 7; k++) { const e = h(50 + k) * 6.28, w = r * 0.85 * Math.sqrt(h(60 + k)), up = y + 0.1 - 0.55 * y * (w / r) ** 2, d = 0.055 + 0.03 * h(70 + k), V = [0, 1, 2, 3, 4].map((n) => P(e, w, up + (n & 1 ? 0.02 : 0)) && ((p) => [p[0] + Math.cos(n * 1.2566 + e) * d, p[1], p[2] + Math.sin(n * 1.2566 + e) * d])(P(e, w, up))), f = new THREE.Color(c).multiplyScalar(0.92 + 0.14 * h(80 + k)); if (V.some((v) => !v)) continue; for (let n = 1; n < 4; n++) T.tri(V[0], V[n], V[n + 1], f, m, -1); } }
      if ((i & 3) === 3) yield; } }
  // What a wheel feels across it (edge.js): the gutter, the kerb's face, its top, the walk.
  function profile(s, side, P) {
    const i = Math.floor(s + 1e-7), t = clamp(s - i); if (!own(i)) return false; const h = mix(hold(i), hold(i + 1), t), e = (own(i - 1) ? 1 : t) * (own(i + 1) ? 1 : 1 - t);
    P.put(0.1, 0.012 * e); P.put(mix(0.25, 0.13, h), 0.15 * e); P.put(KERB, 0.155 * e); P.put(1.4, 0.18 * e); P.put(2.4, 0.18 * e); P.zone(9, 'pavement'); return true;
  }
  const marks = (i0, i1) => [...lots(i0, i1).map((l) => ({ kind: l.kind, m: l.X * DS, W: l.W })), ...walk(i0, i1).filter((w) => w.kind !== 'shade').map((w) => ({ kind: w.kind, m: w.X * DS }))];
  return { own, ground, edge, at, real, drop, shift, lots, walk, lamps, trees, clear, build, dress, profile, marks, roadY, hold };
}
