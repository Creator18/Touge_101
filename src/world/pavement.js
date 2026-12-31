import * as THREE from 'three';
import { Tris } from './track.js';
import { Cache } from './memory.js';
import { beltOf } from './lanes.js';

// Pavements (upgrade item 23, design/zones/pavement.md): a city street's walk behind its kerb, and England's flagstones
// along a boulevard and a promenade.
//
//   const pave = createPavement({ … });
//   pave.own(i, side)            0, or how many of the land's strips from the road out this draws from sample i to the next
//   pave.build(i0, i1, land)     the ground
//   pave.detail(i0, i1)          close to: grates, covers, weeds → { pos, rgb } or null
//   pave.marks(i0, i1)           what is where
//   pave.profile(s, side, P)     what a wheel feels across it at s (edge.js)
//
// One kind to a city, never mixed along a street: 'plain' (asphalt walk, the kerb standing over it), 'flags' (grey or pale,
// darker margins), 'blocks' (brown or red-buff), 'old' (an old capital: grey stone, nothing else). England: 'boulevard', 'prom'.
// The kerb is real stones in one unbroken pale line; it sinks at a shop's or a car park's drive and at a street's ends.
// o: m out from the road's edge (HALF). Wheels ride up and down it (edge.js). All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const KERB = [0xcfcdc4, 0xc4c2b9, 0xd6d4cb, 0xb9b7ae], SLAB = [0x8b8a83, 0x83827c, 0x92918a], GRANITE = [0xb8aea6, 0xaba29b, 0xc2b9b0, 0x9f9791];
const DARK = 0x4b4944, IRON = 0x4a4c4d, PIT = 0x232425, MOSS = [0x6f7a45, 0x7d8450], BLADE = [0x7fae4a, 0x6b9a49, 0x8bb84f];
const DUTY = 0.35, FACE = 0.37, TOP = 0.53, WALL = 2.35, LAND = 2.4; // (a city's section: slab to 0.35, the kerb, the walk to the walls)
const KINDS = { // tones of each band
  plain: { walk: [[0x5b5c5a, 0x656561, 0x54564f]], h: 0.075 },
  grey: { edge: [0x84888b, 0x7b7f82], walk: [[0x9ba1a3, 0xa9adad, 0x8d9497]], tact: [0xaf9a72, 0xa6916b], h: 0.15 },
  pale: { edge: [0x9a9a9b, 0x929294], walk: [[0xc0bfba, 0xb3b2ad, 0xcccbc5]], tact: [0xb8a06a, 0xae9763], h: 0.15 },
  brown: { edge: [0x72635b, 0x6b5d56], walk: [[0x8c7567, 0x7d695e, 0x9a8475]], tact: [0xb39d74, 0xab956d], h: 0.15 },
  red: { edge: [0x9a8f86, 0x91867e], walk: [[0x9f7a68, 0xad8a75, 0xb59b85]], tact: [0xb49c6e, 0xab9366], h: 0.15 },
  old: { edge: [0x8f897d, 0x878175], walk: [[0x9c978c, 0x8b867c, 0xaba69a, 0x827c72]], h: 0.15 },
};
const ENG = { boulevard: [0xb1a593, 0xa89d8d, 0xb9ad9b, 0x9a9184], prom: [0xa99c88, 0x9d9484, 0xb2a48e, 0x918b7f], market: [0xa09c91, 0x969288, 0xaaa59a, 0x89857b], mill: [0x9b9589, 0x8f897d, 0xa7a196, 0x857f73] }, BRICK = [0x85604f, 0x7b5848, 0x8f6a57];

export function createPavement({ S, DS, HALF, MTN, VAL, OFFS, section, pt, landPt, regionW, path, tunnelNear, ravine, sites, noise, hash, ch }) {
  const memo = (f, max = 20000) => { const m = new Cache(); return (k) => { let v = m.get(k); if (v === undefined) { if (m.size > max) m.clear(); m.set(k, v = f(k)); } return v; }; };
  const cK = ch('paveKind'), cT = ch('paveTone'), cF = ch('paveFlag'), cB = ch('paveBits'), id = (i, side) => i * 2 + (side > 0 ? 1 : 0);
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.999 * L.length)];

  // On an avenue (lanes.js) the kerb is further out, and a strip for trees opens behind it: what lies beyond TOP is that much further still.
  const kerbAt = (i) => (S(i).wk ? HALF + S(i).lay : HALF), belt = (i) => (S(i).wk ? beltOf(S(i).wk, S(i).wd) : 0), from = (i) => kerbAt(i) + belt(i);
  const city = memo((i) => regionW(i, 'town') > 0.99 && !!path.cityOf(S(i).st) && !tunnelNear(i, 2));
  const eng = memo((k) => { // at a sample: which of England's, on that side
    const i = k >> 1, side = k & 1 ? VAL : MTN, kind = regionW(i, 'boulevard') === 1 ? 'boulevard' : regionW(i, 'shore') === 1 && side === VAL ? 'prom' : regionW(i, 'mill') === 1 ? 'mill' : regionW(i, 'market') === 1 ? 'market' : '';
    return kind && !tunnelNear(i, 1) && !(ravine(i) > 0) && section(i, side)[5][2] === 'prom' ? kind : '';
  });
  const ROWS = { boulevard: OFFS[MTN].indexOf(7.2) + 1, prom: OFFS[VAL].indexOf(5.6) + 1, mill: OFFS[MTN].indexOf(2.4) + 1, market: OFFS[MTN].indexOf(2.4) + 1 };
  function own(i, side) {
    if (city(i)) return city(i + 1) ? 6 : 0;
    const a = eng(id(i, side)); return a && a === eng(id(i + 1, side)) ? ROWS[a] : 0;
  }
  const kindOf = memo((i) => { const st = S(i).st; if (path.oldOf(st)) return 'old'; const r = hash(cK, st); return r < 0.34 ? 'plain' : r < 0.52 ? 'grey' : r < 0.7 ? 'pale' : r < 0.86 ? 'brown' : 'red'; });
  const tactile = memo((i) => KINDS[kindOf(i)].tact && hash(cK, S(i).st, 2) < 0.7);

  // How far the kerb is down at sample i: 0 up, 1 at a drive. And 0 at a street's end, 1 from two samples in.
  const drop = memo((k) => { const i = k >> 1, side = k & 1 ? VAL : MTN; let d = 0; for (const s of sites(i, side)) d = Math.max(d, 1 - clamp((Math.abs(i - s.i) - s.half) / 1)); return d; });
  const near = memo((k) => { const i = k >> 1, side = k & 1 ? VAL : MTN; let n = 0; while (n < 2 && own(i - n - 1, side) && own(i + n, side)) n++; return n / 2; });
  const plain = (i, side, o) => { const q = section(i, side), H = from(i); if (o <= q[0][0] - H) return mix(0.015, q[0][1], clamp(o / (q[0][0] - H))); for (let k = 1; k < q.length; k++) if (o <= q[k][0] - H) return mix(q[k - 1][1], q[k][1], (o + H - q[k - 1][0]) / (q[k][0] - q[k - 1][0])); return q.at(-1)[1]; };
  const at = (s, side, o, y) => { const i = Math.floor(s + 1e-7), f = s - i, P = o > 1.2 ? landPt : (j, sd, off, h) => pt(j, sd * off, h), H = o > TOP + 0.02 ? from : kerbAt, a = P(i, side, H(i) + o, y); if (f < 1e-6) return a; const b = P(i + 1, side, H(i + 1) + o, y); return [mix(a[0], b[0], f), y, mix(a[2], b[2], f)]; };
  // Heights over sample i: top of the kerb, of the walk.
  const tops = memo((k) => {
    const i = k >> 1, side = k & 1 ? VAL : MTN, r = near(k), d = drop(k), K = KINDS[kindOf(i)], t = mix(0.15, 0.055, d), w = Math.min(K.h, t);
    return [mix(plain(i, side, 0.45), t, r), mix(plain(i, side, 1.4), w, r), r];
  });
  const lerped = (s, side) => { const i = Math.floor(s + 1e-7), f = s - i, a = tops(id(i, side)); if (f < 1e-6) return a; const b = tops(id(i + 1, side)); return a.map((v, n) => mix(v, b[n], f)); };

  function build(i0, i1, land) {
    for (const side of [MTN, VAL]) for (let i = i0; i < i1; i++) {
      if (!own(i, side)) continue;
      if (city(i)) street(i, side, land); else flagged(i, side, land, eng(id(i, side)));
    }
  }
  const facer = (land, i, side) => {
    const road = at(i + 0.5, side, -4, 2.6);
    // a face from u0 to u1 of the cell between two lines [o, y], each a number or of s
    return (u0, u1, a, b, c, up = true) => { const p = (u, [o, y]) => at(i + u, side, typeof o === 'function' ? o(i + u) : o, typeof y === 'function' ? y(i + u) : y); land.quad(p(u0, a), p(u0, b), p(u1, b), p(u1, a), c, up ? 'up' : road); };
  };

  function street(i, side, land) {
    const face = facer(land, i, side), key = id(i, side), h = (n) => hash(cT, key, n), kind = kindOf(i), K = KINDS[kind], T = (s) => lerped(s, side)[0], W = (s) => lerped(s, side)[1], R = (s) => lerped(s, side)[2];
    const g = (o, y) => (s) => mix(plain(Math.round(s), side, o), y, R(s)), age = noise(`paveAge${side}`, i, 25);
    const lip = (s) => mix(0.1, 0.05, R(s)); // (at a street's end its corner comes onto the old ground's own: no gap)
    // the gutter's slab, falling to the kerb: a pale lip, then the slab in lengths
    const wet = C(DARK, 1.2), slab = C(pick(SLAB, hash(cT, i >> 1, side + 5)), (kind === 'old' ? 0.86 : 0.95) + 0.06 * h(1));
    face(0, 1, [0, 0.015], [lip, g(0.1, 0.034)], slab.clone().multiplyScalar(0.9));
    face(0, 1, [lip, g(0.1, 0.034)], [0.27, g(0.27, 0.026)], slab);
    face(0, 1, [0.27, g(0.27, 0.026)], [DUTY, g(DUTY, 0.024)], slab.clone().lerp(wet, 0.45 + 0.25 * clamp(age))); // (dirt at the kerb's foot)
    // the kerb, stone by stone
    for (let n = 0; n < 3; n++) {
      const u0 = n / 3, u1 = (n + 1) / 3, run = Math.floor((i * 3 + n + 2 * hash(cT, i >> 2, side)) / 6), c = C(pick(KERB, hash(cF, run, side + 2)), (kind === 'old' ? 0.9 : 1) * (0.95 + 0.09 * hash(cF, i * 3 + n, side + 4)));
      face(u0, u1, [DUTY, g(DUTY, 0.02)], [FACE, T], c.clone().multiplyScalar(0.68), false);
      face(u0, u1, [FACE, T], [TOP, T], c);
    }
    // the joint behind it, and (where the walk is lower) the kerb's back
    if (belt(i) + belt(i + 1) > 0.1) for (const [u0, u1, q] of [[0, 0.5, i * 2], [0.5, 1, i * 2 + 1]]) face(u0, u1, [TOP, T], [TOP + 0.03, (s) => W(s) + 0.002], C((K.edge ?? K.walk[0])[0], 0.92 + 0.05 * hash(cF, q, 77 + side))); // (an avenue's strip between: avenue.js plants it)
    else face(0, 1, [TOP, T], [TOP + 0.03, (s) => W(s) + 0.002], C(DARK, 1.15));
    const yw = (o) => (s) => W(s) + (0.012 * (o - TOP) / (WALL - TOP)) * R(s), patch = hash(cB, i >> 2, side + 9) < 0.035 && i % 4 < 3; // (…a trench dug up and filled with asphalt)
    const band = (o0, o1, cells, tone) => { for (const [u0, u1, q] of cells) face(u0, u1, [o0, yw(o0)], [o1, yw(o1)], tone(q)); };
    const thirds = (sh) => (sh ? [[0, 1 / 6, i * 3], [1 / 6, 0.5, i * 3 + 1], [0.5, 5 / 6, i * 3 + 2], [5 / 6, 1, i * 3 + 3]] : [[0, 1 / 3, i * 3], [1 / 3, 2 / 3, i * 3 + 1], [2 / 3, 1, i * 3 + 2]]);
    const flag = (L, col, amt = 0.06) => (q) => { const r = hash(cF, q, col * 7 + (side > 0 ? 3 : 0)), s = noise(`paveStain${side}`, q / 3 + col * 3, 4); return C(patch && col > 1 && col < 5 ? 0x62625e : L[Math.floor(clamp(0.5 + 0.4 * s + 0.5 * (r - 0.5)) * 0.999 * L.length)], (1 - amt / 2 + amt * r) * (age > 0.3 ? 0.95 : 1)); };
    face(0, 1, [TOP + 0.01, (s) => W(s) - 0.02], [WALL + 0.02, (s) => W(s) - 0.012], C(K.walk[0][2], 0.86)); // (a bed under the slabs: a hairline between two shows this, never the sky)
    const E = K.edge, L = K.walk[0], o0 = TOP + 0.03;
    if (kind === 'plain') { for (const [a, b, n] of [[o0, 1.4, 0], [1.4, WALL, 1]]) band(a, b, [[0, 0.5, i * 2], [0.5, 1, i * 2 + 1]], (q) => C(patch && n ? 0x494a48 : L[Math.floor(clamp(0.5 + 0.6 * noise(`paveTar${side}${n}`, q / 2, 5)) * 2.99)], 0.98 + 0.04 * hash(cF, q, n + 20))); }
    else if (kind === 'old') { const cols = [o0, 1.14, 1.72, WALL]; for (let n = 0; n < 3; n++) band(cols[n], cols[n + 1], n & 1 ? [[0, 0.5, i * 2], [0.5, 1, i * 2 + 1]] : [[0, 0.25, i * 2], [0.25, 0.75, i * 2 + 1], [0.75, 1, i * 2 + 2]], flag(L, n + 1, 0.09)); }
    else {
      const tk = tactile(i), cols = tk ? [0.9, 1.2, 1.5, 2.06] : [0.9, 1.48, 2.06];
      band(o0, 0.9, [[0, 0.5, i * 2], [0.5, 1, i * 2 + 1]], flag(E, 0, 0.04)); band(2.06, WALL, [[0, 0.5, i * 2], [0.5, 1, i * 2 + 1]], flag(E, 6, 0.04));
      for (let n = 0; n + 1 < cols.length; n++) band(cols[n], cols[n + 1], thirds(n & 1), tk && n === 1 ? (q) => C(K.tact[q & 1], 0.94 + 0.08 * hash(cF, q, 50)) : flag(L, n + 1, kind === 'red' || kind === 'brown' ? 0.09 : 0.06));
    }
    face(0, 1, [WALL, yw(WALL)], [LAND, (s) => { const j = Math.floor(s + 1e-7), f = s - j, a = section(j, side)[5][1]; return f < 1e-6 ? a : mix(a, section(j + 1, side)[5][1], f); }], C(0x77746b), true);
  }

  // England: a broad granite kerb, then stones in courses square to it, their joints broken from course to course; along the
  // sea a brick edge under the railings.
  function flagged(i, side, land, kind) {
    const face = facer(land, i, side), key = id(i, side), prom = kind === 'prom', end = prom ? 5.6 : kind === 'mill' || kind === 'market' ? 2.4 : 7.2, L = ENG[kind], per = (y) => (s) => { const j = Math.floor(s + 1e-7), f = s - j; return f < 1e-6 ? plain(j, side, y) : mix(plain(j, side, y), plain(j + 1, side, y), f); };
    const R = (s) => { const j = Math.floor(s + 1e-7), f = s - j; return mix(near(id(j, side)), near(id(f > 1e-6 ? j + 1 : j, side)), f); }, up = (o, y, end = null) => { const p = per(end ? (o < 0.1 ? 0.1 : 0.25) : o); return (s) => mix(p(s), y, R(s)); };
    const o1 = (s) => mix(0.1, 0.09, R(s)), o2 = (s) => mix(0.25, 0.11, R(s)); // (at a street's end the kerb's corners come onto the old ground's own: no gap)
    const damp = noise(`paveMoss${side}`, i, 14);
    face(0, 1, [0, 0.015], [o1, up(0.09, 0.012, o1)], C(DARK, 1.25 + 0.2 * hash(cT, key, 1)));
    for (let n = 0; n < 2; n++) {
      const c = C(pick(GRANITE, hash(cF, i * 2 + n, side + 2)), 0.96 + 0.08 * hash(cF, i * 2 + n, side + 4));
      face(n / 2, (n + 1) / 2, [o1, up(0.09, 0.012, o1)], [o2, up(0.11, 0.155, o2)], c.clone().multiplyScalar(0.66), false); face(n / 2, (n + 1) / 2, [o2, up(0.11, 0.155, o2)], [0.41, up(0.41, 0.158)], c);
    }
    face(0, 1, [0.41, up(0.41, 0.158)], [0.44, per(0.44)], C(DARK, 1.3).lerp(C(MOSS[0]), damp > 0.2 ? 0.5 : 0));
    const bends = [...new Set([i, i + 1].flatMap((j) => { const q = section(j, side), k = (n) => (q[n][1] - q[n - 1][1]) / Math.max(1e-6, q[n][0] - q[n - 1][0]); return q.filter((_, n) => n > 0 && n < 12 && Math.abs(k(n) - k(n + 1)) > 1e-4).map((v) => +(v[0] - HALF).toFixed(4)); }))].sort((a, b) => a - b);
    // a bed just under the stones: where two of them meet halfway along a third, a hairline shows this, never the sky
    const bed = [0.42, ...bends.filter((x) => x > 0.42 && x < end - 1e-3), end - 0.01], low = (o) => { const p = per(o); return (s) => p(s) - 0.02; };
    for (let n = 0; n + 1 < bed.length; n++) face(0, 1, [bed[n], low(bed[n])], [bed[n + 1], low(bed[n + 1])], C(L[3], 0.86));
    const rows = prom ? 2 : 3, last = prom ? 5.02 : end, w0 = prom ? 0.95 : 0.55, w1 = prom ? 0.85 : 0.5;
    for (let n = 0; n < rows; n++) {
      const q = i * rows + n, u0 = n / rows, u1 = (n + 1) / rows, course = 0.97 + 0.06 * hash(cF, q, side + 30) + 0.03 * noise(`paveCourse${side}`, i, 8); let o = 0.44, m = 0;
      while (o < last - 1e-6) {
        let e = o + w0 + w1 * hash(cF, q, 60 + m * 2 + (side > 0 ? 1 : 0)); if (e > last - w0 * 0.6) e = last;
        const r = hash(cF, q, 100 + m * 2 + (side > 0 ? 1 : 0)), c = C(L[r < 0.42 ? 0 : r < 0.7 ? 1 : r < 0.9 ? 2 : 3], course * (0.97 + 0.05 * hash(cF, q, 140 + m)));
        if (damp > 0.3 && r > 0.6 && !prom) c.lerp(C(MOSS[1]), 0.18);
        let a = o; for (const k of [...bends.filter((x) => x > o + 1e-4 && x < e - 1e-4), e]) { face(u0, u1, [a, per(a)], [k, per(k)], c); a = k; } // (follows the ground's own bends: else the next course gapes)
        o = e; m++;
      }
      if (prom) face(u0, u1, [last, per(last)], [end, per(end)], C(pick(BRICK, hash(cF, q, 200)), 0.96 + 0.08 * hash(cF, q, 201)));
    }
  }

  function detail(i0, i1) {
    const T = new Tris();
    for (const side of [MTN, VAL]) for (let i = i0; i < i1; i++) {
      if (!own(i, side) || near(id(i, side)) < 1 || near(id(i + 1, side)) < 1) continue;
      const key = id(i, side), h = (n) => hash(cB, key, n), inCity = city(i), flat = (u0, u1, o0, o1, y, c) => T.quad(at(i + u0, side, o0, y), at(i + u0, side, o1, y), at(i + u1, side, o1, y), at(i + u1, side, o0, y), c);
      if (inCity && i % 10 === (side > 0 ? 3 : 8)) { // a grate in the gutter's slab
        flat(0.3, 0.58, 0.05, 0.34, 0.038, C(PIT)); for (let n = 0; n < 6; n++) flat(0.31 + n * 0.046, 0.332 + n * 0.046, 0.07, 0.33, 0.042, C(IRON, 1.5));
      }
      const w = inCity ? tops(key)[1] + 0.012 : plain(i, side, 1.7), y = Math.max(w, inCity ? tops(key + 2)[1] + 0.012 : plain(i + 1, side, 1.7)) + 0.006;
      if (h(1) < 0.055 && Math.abs(tops(key)[1] - tops(key + 2)[1]) < 0.01) { // a cover, square or round
        const o = inCity ? 1.52 + 0.24 * h(2) : 1.2 + 2.4 * h(2), u = 0.2 + 0.4 * h(3), r = 0.24, yo = inCity ? y : plain(i, side, o) + 0.008;
        if (h(4) < 0.5) { flat(u, u + 0.3, o, o + 0.56, yo, C(IRON, 1.25)); flat(u + 0.02, u + 0.28, o + 0.04, o + 0.52, yo + 0.003, C(IRON, 0.95 + 0.15 * h(5))); }
        else { const P = (n, k) => at(i + u + (Math.sin(n * 0.7854) * r * k) / DS, side, o + 0.28 + Math.cos(n * 0.7854) * r * k, yo + (k < 1 ? 0.003 : 0)), m = at(i + u, side, o + 0.28, yo + 0.003); for (let n = 0; n < 8; n++) { T.quad(P(n, 0.82), P(n, 1), P(n + 1, 1), P(n + 1, 0.82), C(IRON, 1.3)); T.tri(m, P(n, 0.82), P(n + 1, 0.82), C(IRON, n & 1 ? 1 : 0.9)); } }
      }
      // weeds in the joint behind the kerb and at its foot, a tuft here and there
      const lush = noise(`paveWeed${side}`, i, 7); if (lush > 0.05) for (let n = 0; n < 2; n++) if (h(20 + n) < 0.22 + 0.3 * lush) {
        const o = !inCity ? 0.43 : h(22 + n) < 0.6 ? TOP + 0.015 : DUTY - 0.01, s = i + h(24 + n), Y = o < 0.36 ? 0.02 : inCity ? lerped(s, side)[0] - 0.01 : plain(i, side, o), H = 0.07 + 0.1 * h(26 + n), p = at(s, side, o, Y), a0 = h(28 + n) * 6.28, c = C(pick(BLADE, h(30 + n)));
        for (let b = 0; b < 4; b++) { const a = a0 + b * 1.6, x = Math.cos(a), z = Math.sin(a), l = H * (0.7 + 0.5 * h(32 + n * 4 + b)); T.p.push(p[0] - z * 0.018, Y, p[2] + x * 0.018, p[0] + z * 0.018, Y, p[2] - x * 0.018, p[0] + x * l * 0.6, Y + l, p[2] + z * l * 0.6); for (let v = 0; v < 3; v++) T.c.push(c.r, c.g, c.b); }
      }
    }
    return T.p.length ? { pos: T.p, rgb: T.c } : null;
  }
  function marks(i0, i1) {
    const out = [];
    for (const side of [MTN, VAL]) { let was = '', low = 0; for (let i = i0; i < i1; i++) {
      const k = own(i, side) ? (city(i) ? kindOf(i) + (tactile(i) ? ' tactile' : '') : eng(id(i, side))) : ''; if (k !== was) { if (k || was) out.push({ kind: k || 'end', side, i }); was = k; }
      const d = k && city(i) ? drop(id(i, side)) : 0; if (d === 1 && low < 1) out.push({ kind: 'drop', side, i }); low = d;
    } }
    return out;
  }
  // What a wheel feels across it: the slab, the kerb's face, its top, the walk.
  function profile(s, side, P) {
    const i = Math.floor(s + 1e-7), t = clamp(s - i), rows = own(i, side); if (!rows) return false;
    const e = (own(i - 1, side) ? 1 : t) * (own(i + 1, side) ? 1 : 1 - t); // (level with the road where a street ends)
    if (city(i)) {
      const [T, W, R] = lerped(s, side);
      P.put(0.1, mix(0.034, 0.03, R) * e); P.put(DUTY, 0.024 * e); P.zone(DUTY, 'kerb');
      P.put(FACE, T * e); const B = mix(belt(i), belt(i + 1), t); P.put(TOP, T * e); P.put(TOP + 0.03 + B, W * e); P.put(WALL + B, (W + 0.012 * R) * e);
    } else {
      const r = mix(near(id(i, side)), near(id(i + 1, side)), t), low = (o) => mix(plain(i, side, o), plain(i + 1, side, o), t);
      P.put(0.09, 0.012 * e); P.put(0.11, mix(low(0.25), 0.155, r) * e); P.put(0.41, mix(low(0.41), 0.158, r) * e);
      for (const o of [0.44, 0.7, 1.15, 2.4]) P.put(o, low(o) * e);
    }
    P.zone(9, 'pavement');
    return true;
  }
  return { own, build, detail, marks, profile };
}
