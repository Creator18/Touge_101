import * as THREE from 'three';
import { Tris } from './track.js';

// The bridges (upgrade items 25 to 28; design/zones/arch-bridge.md, girder-bridge.md, river-piers.md, stone-bridge.md), each whole,
// from the chunk it begins in.
//
// Over a ravine:
//   through   two deep red ribs that rise from the abutments under the deck and pass beside it: a heavy gate where they are
//             high enough to drive under, lighter braces between, the deck hung from them on its cross beams
//   deck      (short ones, some of them) the same ribs under the road, posts standing on them
//   viaduct   England: tall piers and round arches in stone, nothing over the road but its parapets
//
// Over a river:
//   wall      concrete girders on one or two oval piers      plate   brown steel girders on hammerhead piers
//   old       a slab on pairs of round columns, white rails   canal   (a city's) one short span, no pier
//   stone     England: three or five flat arches, sharp noses between them (round ones in a town)
//
//   const bridges = createBridges({ … });
//   bridges.build(n, T)     bridge n (path.bridges[n]) → T, a Tris drawn as roadside things are; returns { kind, L, piers, … }
//   bridges.wakes(n, r, W)  the water round the piers of r (what build gave) → W { p, w }, for surf.js's `pier`
//   bridges.marks(a, b)     what is where (samples)
//
// Everything is placed by F(u, o, y): u m along from the bridge's first sample, o m to the left of the road's middle, y m up.
// The rail stands on the barrier line (HALF + 0.75); the ground meets the bridge along HALF + 1.7. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const LIT = 0xd04a38, RED = 0xb8322a, SIDE2 = 0xad3129, UNDER = 0x6e1f1f, RAIL = 0xc23a2c, DULL = 0xa8433a; // (one paint: its lit, side and under faces)
const KERB = [0xb4b0a6, 0xaba79d, 0xbcb8ad], SLAB = [0x9d998f, 0x949087, 0xa5a197], CAST = [0x8f8b81, 0x86827a, 0x989489], STAIN = 0x6d675c, BRONZE = 0x4d4a3a;
const QUARRY = { grit: [[0x80775f, 0x8c8268, 0x9f9272, 0x6f6651, 0x877c62, 0x625947], [0xb3a88c, 0xbcb196, 0xa79c80], [0x8f8874, 0x989079]], honey: [[0xbfa271, 0xb3966a, 0xcdb27f, 0xa98d62, 0xc2a878, 0x9c8158], [0xd6bf90, 0xdcc79b, 0xcbb283], [0xc4ab7c, 0xccb486]] }, BARREL = [0x4d4838, 0x565040, 0x454133], WETSTONE = 0x4a463a;

export function createBridges({ S, DS, HALF, WATER, ptF, bridges, gorge, eng, zone, hash, ch }) {
  const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.999 * L.length)];
  const RIB = HALF + 1.95, LINE = HALF + 0.75, EDGE = HALF + 0.98, BANK = 5, key = ch('archBridge');
  const kindOf = (n) => { const b = bridges[n], L = (b.b - b.a + 1) * DS; return b.kind === 'river' ? (eng(b.a) > 0.5 ? 'stone' : L < 30 ? 'canal' : ['wall', 'wall', 'plate', 'old'][Math.floor(hash(key, b.a, 2) * 3.999)]) : eng(b.a) > 0.5 ? 'viaduct' : L < 44 && hash(key, b.a, 1) < 0.5 ? 'deck' : 'through'; };

  // ---- drawing: solids given by their corners ----
  function tools(T, F) {
    const P = (q) => F(q[0], q[1], q[2]);
    // A run of sections (each a ring of [u, o, y], same count), faces coloured by side; closed at its ends if caps.
    const sweep = (rings, colour, caps = null) => {
      for (let k = 0; k < rings.length - 1; k++) {
        const A = rings[k].map(P), B = rings[k + 1].map(P), N = A.length, M = [0, 1, 2].map((x) => (A.reduce((s, p) => s + p[x], 0) + B.reduce((s, p) => s + p[x], 0)) / (2 * N));
        for (let q = 0; q < N; q++) { const r = (q + 1) % N, c = colour(q, k); if (c) T.quad(A[q], B[q], B[r], A[r], c, M, -1); }
      }
      if (caps) for (const [R, R2] of [[rings[0], rings[1]], [rings.at(-1), rings.at(-2)]]) { const V = R.map(P), M = P(R2[0]); for (let q = 1; q < V.length - 1; q++) T.tri(V[0], V[q], V[q + 1], caps, M, -1); }
    };
    // faces of a square section: 0 under, 1 one side, 2 top, 3 the other side
    const box = (u0, u1, o0, o1, y0, y1, c, top = c, under = c) => {
      const R = (u) => [[u, o0, y0], [u, o1, y0], [u, o1, y1], [u, o0, y1]]; sweep([R(u0), R(u1)], (q) => (q === 0 ? under : q === 2 ? top : c), c);
    };
    // a straight bar between two points, w across and h deep; wide: its width runs along the road
    const bar = (a, b, w, h, c, top = c, under = c) => {
      const A = P(a), B = P(b), d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), t0 = F(a[0] - 1, 0, 0), t1 = F(a[0] + 1, 0, 0), along = new THREE.Vector3(t1[0] - t0[0], 0, t1[2] - t0[2]).normalize();
      const s = Math.abs(d.y) > 0.9 ? along.clone() : new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), v = new THREE.Vector3().crossVectors(d, s).normalize();
      const at = (p, i, j) => [p[0] + s.x * i + v.x * j, p[1] + s.y * i + v.y * j, p[2] + s.z * i + v.z * j], R = (p) => [at(p, -w / 2, -h / 2), at(p, w / 2, -h / 2), at(p, w / 2, h / 2), at(p, -w / 2, h / 2)], V = R(A), W = R(B), M = [0, 1, 2].map((x) => (A[x] + B[x]) / 2);
      for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; T.quad(V[q], W[q], W[r], V[r], q === 0 ? under : q === 2 ? top : c, M, -1); }
    };
    return { P, sweep, box, bar };
  }
  const frame = (b) => (u, o, y) => ptF(b.a + u / DS, o, y);
  // the drawn land under the bridge at u, o (the bank's own height near its ends)
  const land = (b, u, o) => { const y = gorge.yAt(b.a + u / DS, o < 0 ? -1 : 1, Math.abs(o)); return y === null ? -0.4 : y; };
  const lowest = (b, u0, u1, o0, o1) => { let y = 0; for (let u = u0; u <= u1; u += 0.5) for (const o of [o0, (o0 + o1) / 2, o1]) y = Math.min(y, land(b, u, o)); return y; };

  // What every one of them drives on: kerb, slab edge, what carries it (side: a girder along each edge), rail, ends, underside.
  function deck(b, T, F, K) {
    const L = (b.b - b.a + 1) * DS, { sweep, box } = tools(T, F), { h } = K, [rail, lit, under] = K.paint;
    const N = Math.round(L / DS);
    for (const sd of [1, -1]) {
      for (let k = 0; k < N; k++) {
        const u = k * DS, v = u + DS, c = C(pick(KERB, h(1, k * 2 + (sd > 0 ? 1 : 0)))), e = C(pick(SLAB, h(2, k * 2 + (sd > 0 ? 1 : 0)))), M = F(u + 1, sd * (HALF + 0.5), -0.5);
        T.quad(F(u, sd * HALF, 0), F(v, sd * HALF, 0), F(v, sd * (HALF + 0.03), 0.2), F(u, sd * (HALF + 0.03), 0.2), e, M, -1);
        T.quad(F(u, sd * (HALF + 0.03), 0.2), F(v, sd * (HALF + 0.03), 0.2), F(v, sd * EDGE, 0.2), F(u, sd * EDGE, 0.2), c);
        T.quad(F(u, sd * EDGE, 0.2), F(v, sd * EDGE, 0.2), F(v, sd * EDGE, -0.24), F(u, sd * EDGE, -0.24), e, M, -1);
        T.quad(F(u, sd * EDGE, -0.24), F(v, sd * EDGE, -0.24), F(v, sd * (HALF + 0.4), -0.26), F(u, sd * (HALF + 0.4), -0.26), C(STAIN), [M[0], 5, M[2]], -1);
        // grit, and moss here and there, along the foot of the rail
        if (h(3, k * 2 + (sd > 0 ? 1 : 0)) < 0.5) { const w = 0.05 + 0.09 * h(4, k), z = 0.3 + h(5, k), g = C(h(6, k) < 0.5 ? 0x7a7658 : 0x857d6c); T.tri(F(u + z, sd * (HALF + 0.62), 0.207), F(u + z + 0.9, sd * (HALF + 0.6), 0.207), F(u + z + 0.5, sd * (HALF + 0.62 + w * 2), 0.207), g); }
      }
      K.side(sd, (o0, o1, y0, y1, colour) => sweep(Array.from({ length: N + 1 }, (_, k) => { const u = clamp(k * DS, BANK - 0.6, L - BANK + 0.6); return [[u, o0, y0], [u, o1, y0], [u, o1, y1], [u, o0, y1]]; }).filter((r, k, A) => !k || r[0][0] !== A[k - 1][0][0]), colour));
      // the rail: bars on posts
      const barAt = (y, w) => sweep(Array.from({ length: N + 1 }, (_, k) => { const u = clamp(k * DS, 0.3, L - 0.3); return [[u, sd * LINE - w / 2, y - w / 2], [u, sd * LINE + w / 2, y - w / 2], [u, sd * LINE + w / 2, y + w / 2], [u, sd * LINE - w / 2, y + w / 2]]; }), (q) => (q === 2 ? lit : q === 0 ? under : rail), rail);
      for (const [y, w] of K.bars) barAt(y, w);
      for (let k = 1; k < N; k++) { const u = k * DS; box(u - 0.05, u + 0.05, sd * LINE - K.post, sd * LINE + K.post, 0.2, K.bars[0][0] - (K.white ? -0.06 : 0.05), rail); }
      // each end: the bank's wall, its top level with the kerb, and a stone post with a bronze plate for the bridge's name
      for (const [e, g] of [[0, 1], [L, -1]]) {
        const uu = (x) => e + g * x, lo = Math.min(...[1, 3, 5, 6].map((x) => land(b, uu(x), sd * (HALF + 1.6)))) - 2.5, w1 = K.wide;
        box(uu(-0.3), uu(BANK + 0.2), sd * (EDGE - 0.02), sd * w1, lo, 0.185, C(pick(CAST, h(8, sd + e))), C(KERB[1]), C(STAIN));
        const cap = C(0xa9a59b), pu = 0.3, po = HALF + 0.87;
        box(uu(pu - 0.23), uu(pu + 0.23), sd * (po - 0.21), sd * (po + 0.21), 0.18, 1.34, C(0x97938a)); box(uu(pu - 0.28), uu(pu + 0.28), sd * (po - 0.26), sd * (po + 0.26), 1.34, 1.46, cap);
        box(uu(pu - 0.255), uu(pu - 0.2), sd * (po - 0.13), sd * (po + 0.13), 0.62, 1.2, C(BRONZE));
      }
    }
    // under the road: the slab, the cross beams, and the abutments' front walls
    for (let k = 0; k < N; k++) { const u = k * DS, c = C(pick(CAST, h(9, k)), 0.8); T.quad(F(u, -HALF - 0.52, -0.26), F(u + DS, -HALF - 0.52, -0.26), F(u + DS, HALF + 0.52, -0.26), F(u, HALF + 0.52, -0.26), c, [F(u, 0, 0)[0], 5, F(u, 0, 0)[2]], -1); }
    for (const [e, g] of [[0, 1], [L, -1]]) { const lo = lowest(b, Math.min(e, e + g * 7), Math.max(e, e + g * 7), -5, 5) - 1.5; box(e - g * 0.3, e + g * BANK, -HALF - 1, HALF + 1, Math.max(lo, -13), -0.3, C(CAST[0]), C(CAST[0]), C(STAIN)); box(e + g * (BANK - 0.02), e + g * (BANK + 0.5), -HALF - 0.95, HALF + 0.95, Math.max(lo, -13), -1.5, C(CAST[1]), C(0x77726a)); }
  }

  // ---- the red steel ones ----
  function steel(n, T, kind) {
    const b = bridges[n], L = (b.b - b.a + 1) * DS, F = frame(b), { sweep, box, bar } = tools(T, F), h = (q, k = 0) => hash(key, b.a, 10 + q, k);
    const lit = C(LIT), under = C(UNDER), red = C(RED), rail = C(RAIL), worn = (k, q) => { const r = h(q, k); return r < 0.16 ? C(DULL, 0.98) : C(r < 0.6 ? RED : SIDE2, 0.97 + 0.06 * h(q + 1, k)); };
    const mid = L / 2, STEP = 6, first = mid - Math.floor((mid - 7) / STEP) * STEP, beams = []; for (let u = first; u <= L - 7 + 0.01; u += STEP) beams.push(u);
    deck(b, T, F, { h, beams, wide: kind === 'through' ? HALF + 1.55 : HALF + 1.9, bars: [[1.12, 0.13], [0.68, 0.08]], paint: [rail, lit, under], post: 0.055,
      side: (sd, gir) => {
        gir(sd * (HALF + 0.5), sd * (HALF + 0.72), -1.36, -0.26, (q, k) => (q === 2 ? null : q === 0 ? under : worn(k, 7)));
        gir(sd * (HALF + 0.38), sd * (HALF + 0.9), -1.48, -1.36, (q) => (q === 0 ? under : q === 2 ? lit : red));
        for (let u = BANK + 1; u < L - BANK; u += 2) if (!beams.some((v) => Math.abs(u - v) < 0.4)) box(u - 0.04, u + 0.04, sd * (HALF + 0.7), sd * (HALF + 0.86), -1.36, -0.27, red); // (stiffeners)
      } });
    const out = kind === 'through' ? RIB + 0.28 : HALF + 0.5;
    for (const u of beams) box(u - 0.15, u + 0.15, -out, out, -1.12, -0.42, red, lit, under);

    // The ribs: a deep box with a lip along its top and its foot, one straight piece every two metres.
    const deep = kind === 'through' ? 0.92 : 0.8, foot = kind === 'through' ? 1.5 : 1.15, top = kind === 'through' ? clamp(L / 6.2, 8.4, 9.7) : -2.05;
    let uA = 2, uB = L - 2, y0 = -3, off = RIB;
    if (kind === 'deck') { off = HALF - 0.5; y0 = -8.4; const find = (e, g) => { let x = BANK + 0.5; while (x < L * 0.4 && (land(b, e + g * x, off) + land(b, e + g * x, -off)) / 2 > y0 + 0.6) x += 0.25; return e + g * Math.max(BANK + 0.8, x - 0.6); }; uA = find(0, 1); uB = find(L, -1); }
    const yc = (u) => { const t = (u - uA) / (uB - uA); return y0 + (top - y0) * 4 * t * (1 - t); }, slope = (u) => ((top - y0) * 4 * (1 - (2 * (u - uA)) / (uB - uA))) / (uB - uA);
    const depth = (u) => mix(foot, deep, clamp(Math.min(u - uA, uB - u) / 9)), K = Math.round((uB - uA) / 2), us = Array.from({ length: K + 1 }, (_, k) => mix(uA, uB, k / K));
    const section = (u, sd, w, a, c) => { const g = slope(u), l = Math.hypot(1, g), d = depth(u), at = (v) => [u - (g / l) * v * d, yc(u) + v * d / l], [ua, ya] = at(a), [ub, yb] = at(c); return [[ua, sd * (off - w), ya], [ua, sd * (off + w), ya], [ub, sd * (off + w), yb], [ub, sd * (off - w), yb]]; };
    const lip = 0.09;
    for (const sd of [1, -1]) {
      sweep(us.map((u) => section(u, sd, 0.3, -0.5 + lip, 0.5 - lip)), (q, k) => (q % 2 ? worn(Math.floor(k / 3) + (sd > 0 ? 40 : 0), 20) : null));
      sweep(us.map((u) => section(u, sd, 0.4, 0.5 - lip, 0.5)), (q) => (q === 2 ? lit : q === 0 ? under : red), red);
      sweep(us.map((u) => section(u, sd, 0.4, -0.5, -0.5 + lip)), (q) => (q === 0 ? under : q === 2 ? red : C(SIDE2)), red);
      // a splice every third piece: a plate standing proud of the web
      for (let k = 3; k < K; k += 3) { const u = us[k]; sweep([u - 0.3, u + 0.3].map((v) => section(v, sd, 0.335, -0.5 + lip, 0.5 - lip)), (q) => (q % 2 ? C(SIDE2, 0.92) : null), C(SIDE2, 0.92)); }
      // its shoe: a block of concrete that leans into the bank
      for (const [e, g] of [[uA, 1], [uB, -1]]) {
        const o0 = sd * (off - (kind === 'through' ? 0.62 : 0.85)), o1 = sd * (off + 0.85), lo = lowest(b, Math.min(e - g, e + g * 4.6), Math.max(e - g, e + g * 4.6), o0, o1) - 1.6, y1 = y0 + 0.7, R = (o) => (kind === 'through' ? [[e - g * 1.2, o, lo], [e + g * 5.7, o, lo], [e + g * 5.3, o, -1.3], [e + g * 4, o, 0.42], [e - g * 1.2, o, 0.3]] : [[e - g * 1.6, o, lo], [e + g * 3.6, o, lo], [e + g * 3.1, o, y1 - 1.6], [e + g * 1.9, o, y1], [e - g * 1.6, o, y1 + 0.15]]);
        sweep([R(o0), R(o1)], (q) => (q === 0 ? C(STAIN) : q === 3 ? C(CAST[2]) : q === 2 ? C(CAST[2], 1.04) : C(pick(CAST, h(30, q + (g > 0 ? 9 : 0) + (sd > 0 ? 18 : 0))))), C(CAST[1]));
      }
    }
    if (kind === 'deck') { // posts from the ribs up to the cross beams, a strut between the two feet of each pair
      for (const u of beams) {
        if (u < uA + 1.5 || u > uB - 1.5) continue; const y = yc(u) + depth(u) * 0.45; if (y > -1.55) { for (const sd of [1, -1]) box(u - 0.3, u + 0.3, sd * off - 0.2, sd * off + 0.2, yc(u), -1.1, red); continue; }
        for (const sd of [1, -1]) box(u - 0.16, u + 0.16, sd * off - 0.16, sd * off + 0.16, y - 0.2, -1.1, worn(u | 0, 33)); box(u - 0.14, u + 0.14, -off + 0.2, off - 0.2, yc(u) - 0.18, yc(u) + 0.18, red, lit, under);
      }
      return { kind, L, clear: null };
    }
    // Hangers down to the ends of the cross beams, a plate at each end.
    const over = [];
    for (const u of beams) {
      const y = yc(u) - depth(u) * 0.48; if (yc(u) > 6.35) over.push(u); if (y < 1.2) continue;
      for (const sd of [1, -1]) { const o = sd * RIB; box(u - 0.09, u + 0.09, o - 0.065, o + 0.065, -0.45, y + 0.1, worn(u | 0, 34 + sd)); box(u - 0.26, u + 0.26, o - 0.04, o + 0.04, y - 0.42, y + 0.05, C(SIDE2, 0.95)); box(u - 0.24, u + 0.24, o - 0.045, o + 0.045, -0.45, 0.02, C(SIDE2, 0.95)); }
    }
    // The gate at each end, a deep beam with a knee in each corner; lighter ones between, and one diagonal to a bay.
    over.forEach((u, k) => {
      const y = yc(u), gate = k === 0 || k === over.length - 1, in0 = RIB - 0.28;
      if (!gate) { box(u - 0.2, u + 0.2, -in0, in0, y - 0.24, y + 0.16, red, lit, under); return; }
      box(u - 0.27, u + 0.27, -in0, in0, y - 0.46, y + 0.34, C(RAIL), lit, under); box(u - 0.36, u + 0.36, -in0, in0, y + 0.34, y + 0.42, red, lit, under); box(u - 0.36, u + 0.36, -in0, in0, y - 0.54, y - 0.46, red, lit, under);
      for (const sd of [1, -1]) { const a = sd * in0, R = (v) => [[v, a, y - 1.35], [v, sd * (in0 - 1.25), y - 0.54], [v, a, y - 0.54]]; sweep([R(u - 0.12), R(u + 0.12)], (q) => (q === 0 ? under : q === 1 ? null : red), red); }
    });
    for (let k = 0; k < over.length - 1; k++) { const g = k % 2 ? 1 : -1, a = over[k], c = over[k + 1], in0 = RIB - 0.3; bar([a + 0.2, g * in0, yc(a) - 0.03], [c - 0.2, -g * in0, yc(c) - 0.03], 0.2, 0.18, C(SIDE2), lit, under); }
    return { kind, L, clear: over.length ? Math.min(...over.map((u) => yc(u))) - 0.54 : null, over };
  }

  // ---- over a river: girders on piers ----
  // Piers stand on the water at { u (m along), hw (half their width), a, b (from nose to tail, m from the road's middle) }.
  function pier(T, F, b, u, kind, h) {
    const { sweep, box } = tools(T, F), foot = lowest(b, u - 1, u + 1, -5, 5) - 1.5, FLOOD = WATER + 1.05, stem = C(pick(CAST, h(40, u | 0)), 1.06), wet = C(0x5f5c53), hem = C(0x3e3d38), shade = C(CAST[1], 0.7);
    const oval = (hw, l, y) => [[u - hw, -l + hw * 1.1, y], [u - hw * 0.42, -l, y], [u + hw * 0.42, -l, y], [u + hw, -l + hw * 1.1, y], [u + hw, l - hw * 1.1, y], [u + hw * 0.42, l, y], [u - hw * 0.42, l, y], [u - hw, l - hw * 1.1, y]];
    const shaft = (hw, l, top) => { const ys = [foot, WATER + 0.3, FLOOD, top], c = [hem, wet, stem]; for (let k = 0; k < 3; k++) sweep([oval(hw, l, ys[k]), oval(hw, l, ys[k + 1])], (q) => (k === 2 && (q + (u | 0)) % 8 === 3 ? C(CAST[1]) : c[k]), k === 2 ? stem : null); };
    const pads = (y, os) => { for (const o of os) box(u - 0.3, u + 0.3, o - 0.28, o + 0.28, y, -1.2, C(0x5a564e)); };
    const run = (hw, o0, o1, y0, y1, q) => { for (const g of [-1, 1]) { const w = 0.12 + 0.2 * h(41, q), o = mix(o0, o1, h(42, q + (g > 0 ? 9 : 0))), x = u + g * (hw + 0.03); T.quad(F(x, o, y1), F(x, o + w, y1), F(x, o + w * 0.7, mix(y1, y0, 0.5 + 0.5 * h(43, q))), F(x, o + w * 0.2, mix(y1, y0, 0.45 + 0.5 * h(43, q))), C(0x6b665b), F(u, o, y0), -1); } }; // (dirt washed down from the joint above)
    if (kind === 'plate') { // one stem, and a head that spreads under the girders
      shaft(0.8, 2.5, -2.9); const H = (g) => [[u + g * 0.72, -2.3, -3.0], [u + g * 0.72, 2.3, -3.0], [u + g * 0.72, 5.0, -2.1], [u + g * 0.72, 5.0, -1.55], [u + g * 0.72, -5.0, -1.55], [u + g * 0.72, -5.0, -2.1]];
      sweep([H(-1), H(1)], (q) => (q < 2 || q === 5 ? shade : q === 3 ? C(KERB[1]) : stem), stem); pads(-1.56, [-HALF - 0.1, -2.2, 2.2, HALF + 0.1].map((o) => o * 0.96)); for (const q of [0, 1, 2]) run(0.72, -4.4, 4.2, -2.6, -1.56, q); return { u, hw: 0.8, a: -2.5, b: 2.5 };
    }
    if (kind === 'old') { // two round columns, a cross-head on them
      for (const o of [-3, 3]) { const ring = (y) => Array.from({ length: 8 }, (_, e) => [u + Math.cos((e + 0.5) * 0.7854) * 0.62, o + Math.sin((e + 0.5) * 0.7854) * 0.62, y]), ys = [foot, WATER + 0.3, FLOOD, -1.8]; for (let k = 0; k < 3; k++) sweep([ring(ys[k]), ring(ys[k + 1])], () => [hem, wet, stem][k]); }
      box(u - 0.6, u + 0.6, -4.9, 4.9, -1.85, -0.98, stem, C(KERB[1]), shade); box(u - 0.28, u + 0.28, -2.5, 2.5, WATER + 1.3, WATER + 1.75, C(CAST[1])); for (const q of [3, 4]) run(0.6, -4.4, 4.2, -1.8, -1.0, q); return { u, hw: 0.62, a: -3.62, b: 3.62 };
    }
    shaft(0.85, 5.05, -2.05); sweep([oval(1.0, 5.2, -2.05), oval(1.0, 5.2, -1.6)], () => stem, C(KERB[1])); pads(-1.62, [-HALF - 0.3, -2.3, 0, 2.3, HALF + 0.3]); for (const q of [5, 6, 7]) run(0.85, -4, 3.8, WATER + 1.2, -2.05, q);
    return { u, hw: 0.85, a: -5.05, b: 5.05 };
  }
  // Blocks of concrete tipped in round a pier's foot, most of them at its nose.
  function blocks(T, F, p, h) {
    const q0 = Math.round(p.u) * 16, n = 4 + Math.floor(5 * h(44, q0));
    for (let k = 0; k < n; k++) {
      const s = (q) => h(45 + q, q0 + k), nose = k < n * 0.65, g = s(0) < 0.5 ? -1 : 1, u = p.u + (nose ? (s(1) - 0.5) * 2.6 : g * (p.hw + 0.5 + 0.5 * s(1))), o = nose ? p.a - 0.5 - 1.1 * s(2) : mix(p.a, p.b * 0.4, s(2)), R = 0.52 + 0.22 * s(3), e = new THREE.Euler(s(4) * 0.9 - 0.45, s(5) * 3.1, s(6) * 0.9 - 0.45), M = new THREE.Matrix4().makeRotationFromEuler(e), c = C(pick(CAST, s(7)), 0.92), y = WATER - 0.05 + 0.3 * s(8), V = [];
      for (const [x, yy, z] of [[-1, -0.7, -0.8], [1, -0.7, -0.8], [1, -0.7, 0.8], [-1, -0.7, 0.8], [-0.72, 0.7, -0.55], [0.72, 0.7, -0.55], [0.72, 0.7, 0.55], [-0.72, 0.7, 0.55]]) { const v = new THREE.Vector3(x * R, yy * R, z * R).applyMatrix4(M); V.push(F(u + v.x, o + v.z, y + v.y)); }
      const m = F(u, o, y); for (let a = 0; a < 4; a++) { const d = (a + 1) % 4; T.quad(V[a], V[d], V[d + 4], V[a + 4], c, m, -1); } T.quad(V[4], V[5], V[6], V[7], C(KERB[0]), m, -1);
    }
  }
  const RAILS = { silver: [0xb4bdbf, 0xd2d9d9, 0x6f787b], brown: [0x5b4a40, 0x75614f, 0x352a25], white: [0xd4d1c6, 0xe2dfd4, 0x8f8c82], blue: [0x7c99a8, 0x9bb4bf, 0x4b606b] };
  function girder(n, T, kind) {
    const b = bridges[n], L = (b.b - b.a + 1) * DS, F = frame(b), h = (q, k = 0) => hash(key, b.a, 300 + q, k), { box } = tools(T, F), steel2 = kind === 'plate';
    const tone = RAILS[kind === 'plate' ? 'brown' : kind === 'old' ? 'white' : kind === 'canal' ? 'blue' : h(1) < 0.65 ? 'silver' : 'brown'].map((c) => C(c)), G = steel2 ? [C(0x5c493c), C(0x725c4b), C(0x2e2520)] : [C(0x7d796f), C(0x98948a), C(0x4c4942)];
    deck(b, T, F, { h, beams: [], wide: HALF + 1.9, bars: kind === 'old' ? [[1.0, 0.12], [0.62, 0.1]] : steel2 ? [[1.12, 0.12], [0.82, 0.06], [0.52, 0.06]] : [[1.1, 0.12], [0.66, 0.08]], paint: tone, post: kind === 'old' ? 0.09 : 0.05, white: kind === 'old',
      side: (sd, gir) => {
        const face = (q, k) => (q === 2 ? null : q === 0 ? G[2] : steel2 ? C(0x5c493c, 0.93 + 0.12 * h(5, k >> 1)) : C(0x7d796f, 0.95 + 0.1 * h(5, k >> 2)));
        if (kind === 'old') { gir(sd * (HALF - 0.2), sd * (HALF + 0.86), -0.98, -0.25, face); if (sd > 0) gir(-HALF + 0.2, HALF - 0.2, -0.9, -0.8, (q) => (q === 0 ? G[2] : null)); return; }
        if (steel2) { gir(sd * (HALF + 0.34), sd * (HALF + 0.5), -1.22, -0.26, face); gir(sd * (HALF + 0.2), sd * (HALF + 0.66), -1.3, -1.22, (q) => G[q === 0 ? 2 : q === 2 ? 1 : 0]); for (let u = BANK + 1; u < L - BANK; u += 2) box(u - 0.04, u + 0.04, sd * (HALF + 0.49), sd * (HALF + 0.63), -1.22, -0.27, G[0]); gir(sd * 2.05, sd * 2.25, -1.25, -0.26, face); return; }
        gir(sd * (HALF + 0.06), sd * (HALF + 0.5), -1.25, -0.26, face); gir(sd * 2.1, sd * 2.5, -1.22, -0.26, face); if (sd > 0) gir(-0.2, 0.2, -1.22, -0.26, face);
      } });
    // the piers, few and far apart: one up to 44 m, two beyond, the middle span the longest
    const S0 = L - 2 * BANK, us = kind === 'canal' ? [] : kind === 'old' ? Array.from({ length: Math.max(1, Math.round(S0 / 14) - 1) }, (_, k, A) => BANK + (S0 * (k + 1)) / (Math.max(1, Math.round(S0 / 14) - 1) + 1)) : L <= 44 ? [L / 2] : [L / 2 - 0.19 * S0, L / 2 + 0.19 * S0];
    const piers = us.map((u) => pier(T, F, b, u, kind, h)); if (kind !== 'plate') for (const p of piers) if (h(3, p.u | 0) < 0.7) blocks(T, F, p, h);
    return { kind, L, piers };
  }

  // ---- England: stone, a viaduct over a ravine, a low bridge of an odd number of arches over a river ----
  function masonry(n, T, kind) {
    const b = bridges[n], L = (b.b - b.a + 1) * DS, F = frame(b), { sweep, box } = tools(T, F), h = (q, k = 0) => hash(key, b.a, 100 + q, k), g = gorge.valley(n);
    const OUT = HALF + 1.24, IN = LINE + 0.04, high = kind === 'viaduct', town = !high && zone(b.a) === 'boulevard', pier = high ? 1.9 : 1.8;
    const [STONE, RING, BAND] = QUARRY[!high && zone(b.a) === 'cotswold' ? 'honey' : 'grit'], stone = (r) => C(pick(STONE, r), 0.97 + 0.06 * ((r * 97) % 1));
    // Its arches: { c (middle, m along), R (half the span), crown, cy, r (its circle), t0 (the angle it springs at) }, all from one level.
    const arches = [], SPRING = high ? -1.25 - clamp(2 * g.wide(0) + 1.2, 9, 12.5) / 2 : WATER + 0.55, arch = (c, R, crown) => { const v = crown - SPRING, r = (R * R + v * v) / (2 * v), cy = crown - r; arches.push({ c, R, crown, cy, r, t0: Math.asin(clamp((SPRING - cy) / r, -1, 1)) }); };
    if (high) { const R = -1.25 - SPRING, uc = (g.A - b.a) * DS + g.middle(0); for (let k = -6; k <= 6; k++) { const c = uc + k * (2 * R + pier); if (c - R > 2.2 && c + R < L - 2.2) arch(c, R, -1.25); } }
    else { const m = L <= 48 ? 1 : 2, f = [1, 0.86, 0.72], mid = (L - 9 - 2 * m * pier) / (1 + 2 * f.slice(1, m + 1).reduce((s, x) => s + x, 0)); arch(L / 2, mid / 2, -1.0); for (let k = 1; k <= m; k++) { const w = mid * f[k], x = (k === 1 ? mid / 2 : Math.abs(arches.at(-1).c - L / 2) + arches.at(-1).R) + pier + w / 2, y = -1.0 - 0.45 * k; arch(L / 2 - x, w / 2, y); arch(L / 2 + x, w / 2, y); } arches.sort((p, q) => p.c - q.c); }
    // A wall between two edges, given as V(s, t) (s 0…1 along, t 0…1 up), in courses of long blocks, each its own tone.
    const wall = (V, len, high, M, seed, course = 0.95, dark = 0) => {
      const rows = Math.max(1, Math.round(high / course));
      for (let r = 0; r < rows; r++) { let s = 0, k = 0; while (s < 0.999) { let e = s + (1.1 + 1.7 * h(seed, r * 64 + k)) / len; if (e > 1 - 0.7 / len) e = 1; const c = stone(h(seed + 1, r * 64 + k)); if (dark) c.lerp(C(WETSTONE), dark * (1 - r / rows)); T.quad(V(s, r / rows), V(e, r / rows), V(e, (r + 1) / rows), V(s, (r + 1) / rows), c, M, -1); s = e; k++; } }
    };
    const A0 = arches[0].c - arches[0].R, B0 = arches.at(-1).c + arches.at(-1).R, NA = high ? 12 : 11;
    for (const sd of [1, -1]) {
      const M = (u, y) => F(u, 0, y);
      for (const { c, cy, r: R, t0 } of arches) { // over each arch: the wall down to its curve, and the ring of long stones standing out from it
        for (let q = 0; q < NA; q++) {
          const sw = Math.PI - 2 * t0, a = Math.PI - t0 - (sw * q) / NA, e = Math.PI - t0 - (sw * (q + 1)) / NA, p = (t, r) => [c + Math.cos(t) * r, cy + Math.sin(t) * r], [u0, y0] = p(a, R), [u1, y1] = p(e, R);
          const rows = Math.max(1, Math.round((-0.1 - Math.min(y0, y1)) / 0.95)); for (let r = 0; r < rows; r++) { const Y = (y, t) => mix(y, -0.1, t); T.quad(F(u0, sd * OUT, Y(y0, r / rows)), F(u1, sd * OUT, Y(y1, r / rows)), F(u1, sd * OUT, Y(y1, (r + 1) / rows)), F(u0, sd * OUT, Y(y0, (r + 1) / rows)), stone(h(1, (c * 3 | 0) * 40 + (q >> 1) * 8 + r + (sd > 0 ? 7 : 0))), M(c, y0), -1); }
          const [v0, z0] = p(a, R + 0.62), [v1, z1] = p(e, R + 0.62), o = sd * (OUT + 0.09), col = C(pick(RING, h(2, q + (c | 0) * 16)));
          T.quad(F(u0, o, y0), F(u1, o, y1), F(v1, o, z1), F(v0, o, z0), col, M(c, y0), -1); T.quad(F(v0, o, z0), F(v1, o, z1), F(v1, sd * (OUT - 0.02), z1), F(v0, sd * (OUT - 0.02), z0), C(RING[0], 1.05), M(c, SPRING), -1);
          T.quad(F(u0, o, y0), F(u1, o, y1), F(u1, sd * (OUT - 0.02), y1), F(u0, sd * (OUT - 0.02), y0), C(BARREL[1]), M(c, SPRING), 1);
          if (sd > 0) T.quad(F(u0, -OUT, y0), F(u1, -OUT, y1), F(u1, OUT, y1), F(u0, OUT, y0), C(pick(BARREL, h(3, q))), M(c, SPRING), 1);
        }
      }
      for (let k = 0; k < arches.length - 1; k++) { const u = arches[k].c + arches[k].R; wall((s, t) => F(u + s * (arches[k + 1].c - arches[k + 1].R - u), sd * OUT, mix(SPRING, -0.1, t)), pier, -SPRING, M(u, -3), 4 + k + (sd > 0 ? 20 : 0)); }
      // beyond the last arch a plain wall, on down into the bank
      for (const [u0, u1, q] of [[-0.4, A0, 0], [B0, L + 0.4, 1]]) { const lo = lowest(b, Math.max(0, u0), Math.min(L, u1), sd * OUT, sd * OUT) - 2; const yb = Math.max(lo, -15); wall((s, t) => F(mix(u0, u1, s), sd * OUT, mix(yb, -0.1, t)), u1 - u0, -yb, M((u0 + u1) / 2, -3), 50 + q + (sd > 0 ? 4 : 0)); }
      // one band at the road's level, then the parapet and its worn coping
      const N = Math.round(L / DS), U = (k) => -0.4 + ((L + 0.8) * k) / N;
      for (let k = 0; k < N; k++) {
        const r = (q) => h(60 + q, k * 2 + (sd > 0 ? 1 : 0)), u = U(k), v = U(k + 1), o = (a, c, y, z, col, under) => sweep([u, v].map((w) => [[w, sd * a, y], [w, sd * c, y], [w, sd * c, z], [w, sd * a, z]]), (q) => (q === 0 ? under : col));
        o(OUT - 0.05, OUT + 0.14, -0.14, 0.1, C(pick(BAND, r(0))), C(WETSTONE));
        for (const [a, y, z] of [[OUT, 0.1, 0.6], [OUT, 0.6, 1.08]]) for (const [m0, m1] of [[0, 0.5], [0.5, 1]]) T.quad(F(mix(u, v, m0), sd * a, y), F(mix(u, v, m1), sd * a, y), F(mix(u, v, m1), sd * a, z), F(mix(u, v, m0), sd * a, z), stone(h(70 + (m0 ? 1 : 0) + (y > 0.3 ? 2 : 0), k * 2 + (sd > 0 ? 1 : 0))).lerp(C(STONE[0]), 0.6), F(u, 0, 0.5), -1);
        T.quad(F(u, sd * IN, 0.12), F(v, sd * IN, 0.12), F(v, sd * IN, 0.62), F(u, sd * IN, 0.62), stone(r(12)), F(u, sd * 20, 0.5), -1); T.quad(F(u, sd * IN, 0.62), F(v, sd * IN, 0.62), F(v, sd * IN, 1.08), F(u, sd * IN, 1.08), stone(r(13)), F(u, sd * 20, 0.5), -1);
        const cy = 1.3 + 0.02 * r(14); o(IN - 0.05, OUT + 0.07, 1.08, cy, C(pick(RING, r(15)), 1.02), C(WETSTONE));
        // its stone foot along the road, moss in the corner
        o(HALF - 0.02, IN + 0.02, 0, 0.14, C(pick(BAND, r(16)), 0.94)); if (r(17) < 0.6) T.tri(F(u + 0.2, sd * (IN - 0.01), 0.147), F(v - 0.3 * r(18), sd * (IN - 0.01), 0.147), F(mix(u, v, 0.55), sd * (IN - 0.12 - 0.14 * r(19)), 0.147), C(0x6f7a3c, 0.85 + 0.2 * r(20)));
      }
      for (const [e, w] of [[0, 1], [L, -1]]) { // a square pier where the parapet ends, and the verge between it and the ground
        const pu = e - w * 0.45, po = sd * (IN + 0.27); box(pu - 0.36, pu + 0.36, po - 0.34, po + 0.34, -0.6, 1.5, C(STONE[1])); box(pu - 0.43, pu + 0.43, po - 0.41, po + 0.41, 1.5, 1.66, C(RING[0]));
        const W = [[0.75, IN + 0.3], [1.9, IN + 0.42], [3.1, IN + 0.52], [4.7, IN + 0.56]]; // and a wing curving out to meet the field walls
        for (let q = 0; q < 3; q++) for (const [y, z] of [[-0.6, 0.55], [0.55, 1.12], [1.12, 1.3]]) { const t0 = z > 1.2 ? 0.27 : 0.21; sweep([W[q], W[q + 1]].map(([x, o]) => [[e - w * x, sd * (o - t0), y], [e - w * x, sd * (o + t0), y], [e - w * x, sd * (o + t0), z], [e - w * x, sd * (o - t0), z]]), (f) => (f === 0 && z < 1.2 ? null : z > 1.2 ? C(pick(RING, h(90, q + e))) : stone(h(91, q * 9 + e + z * 5 + f * 3 + sd))), z > 1.2 ? C(RING[0]) : C(STONE[0])); }
        box(e - w * 0.4, e + w * (BANK + 0.4), sd * (OUT - 0.02), sd * (HALF + 1.85), -3.5, 0.06, C(STONE[3]), C(0x747a48), C(WETSTONE));
      }
    }
    // the piers: a little wider at every metre down, a projecting course where the arches spring
    const legs = arches.slice(0, -1).map((q) => q.c + q.R + pier / 2), piers = []; if (arches.length) for (const u of [A0 - pier / 2, B0 + pier / 2]) if (high) if (land(b, u, 0) < SPRING + 1) legs.push(u);
    for (const u of legs) {
      const lo = lowest(b, u - 1.6, u + 1.6, -OUT, OUT) - 2, H = SPRING - lo, U = (t) => pier / 2 + (1 - t) * H * 0.035, O = (t) => OUT + (1 - t) * H * 0.035, y = (t) => mix(lo, SPRING, t), M = F(u, 0, (lo + SPRING) / 2), k = Math.round(u);
      for (const sd of [1, -1]) { wall((s, t) => F(u + (s * 2 - 1) * U(t), sd * O(t), y(t)), pier, H, M, 200 + k * 4 + sd, 0.95, 0.5); wall((s, t) => F(u + sd * U(t), (s * 2 - 1) * O(t), y(t)), OUT * 2, H, M, 400 + k * 4 + sd, 0.95, 0.5); }
      if (high) { box(u - pier / 2 - 0.16, u + pier / 2 + 0.16, -OUT - 0.16, OUT + 0.16, SPRING - 0.32, SPRING, C(BAND[0]), C(BAND[1], 1.05), C(WETSTONE)); continue; }
      // the noses: a sharp wedge each end (in a town a half-round one with a cap), high over the floods, its top sloping back into the wall
      const w = pier / 2 + 0.12, reach = town ? 1.35 : 1.9, ys = [lo, WATER + 0.3, WATER + 1.2, town ? -1.9 : -2.1], cs = [C(0x3a372e), C(WETSTONE), null];
      for (const sd of [1, -1]) {
        const plan = (y, k = 1) => (town ? [[-1, -0.2], [-0.82, 0.55], [-0.32, 1], [0.32, 1], [0.82, 0.55], [1, -0.2]] : [[-1, -0.1], [-0.94, 0.12], [0, 1], [0.94, 0.12], [1, -0.1]]).map(([x, o]) => [u + x * w * k, sd * (OUT + Math.max(-0.2, o * reach * k)), y]);
        for (let k = 0; k < 3; k++) { const A = plan(ys[k]), Z = plan(ys[k + 1]), M = [0, 1, 2].map((x) => (F(u, sd * (OUT - 0.5), ys[k])[x])); for (let q = 0; q < A.length - 1; q++) T.quad(F(...A[q]), F(...A[q + 1]), F(...Z[q + 1]), F(...Z[q]), cs[k] ?? stone(h(80, q + k * 5 + (sd > 0 ? 40 : 0) + Math.round(u))), M, -1); }
        const A = plan(ys[3], 1.07), y1 = town ? -1.5 : -1.05, top = F(u, sd * (OUT - 0.1), y1), l = F(u - w * 0.75, sd * (OUT - 0.1), y1 - 0.05), rr = F(u + w * 0.75, sd * (OUT - 0.1), y1 - 0.05), M = F(u, sd * (OUT - 0.4), ys[3] - 2);
        for (let q = 0; q < A.length - 1; q++) { const f = q < (A.length - 1) / 2; T.tri(F(...A[q]), F(...A[q + 1]), q === 0 ? l : q === A.length - 2 ? rr : top, C(pick(RING, h(81, q + Math.round(u))), f ? 1 : 0.94), M, -1); }
        T.tri(l, top, F(...A[1]), C(RING[2]), M, -1); T.tri(top, rr, F(...A.at(-2)), C(RING[2], 0.94), M, -1);
        for (let q = 0; q < A.length - 1; q++) { const B = plan(ys[3], 1); T.quad(F(...A[q]), F(...A[q + 1]), F(...B[q + 1]), F(...B[q]), C(WETSTONE), [M[0], M[1] + 8, M[2]], -1); }
        if (town) { box(u - 0.55, u + 0.55, sd * (OUT - 0.05), sd * (OUT + 0.16), -1.6, -0.14, C(STONE[1])); }
      }
      piers.push({ u, hw: w, a: -OUT - reach, b: OUT + reach });
    }
    return { kind, L, arches: arches.length, span: Math.max(...arches.map((q) => q.R * 2)), piers };
  }

  // ---- the water at the piers ----
  // A flat patch on the river for each, from a little above its nose to well below its tail or the next fall; surf.js draws
  // on it only the collar at the nose, the two lines off its shoulders and the quiet tongue behind. Its data: m across from the
  // pier's middle, m down from its nose, half the pier's width, its length.
  function wakes(n, r, W) {
    const b = bridges[n], F = frame(b), g = gorge.valley(n); if (!g || !r.piers) return; const fall = Math.min(...g.falls.filter((f) => f.a > 0).map((f) => f.a), 60);
    for (const p of r.piers) {
      const end = Math.min(p.b + 15, fall - 0.5), len = p.b - p.a, rows = [p.a - 1.6]; for (let o = p.a; o < end - 0.5; o += 1.7) rows.push(o); rows.push(end);
      const at = (x, o) => { const down = Math.max(0, o - p.b), u = p.u + x + (g.middle(o) - g.middle(p.b)) * (down > 0 ? 0.8 : 0); return F(u, o, WATER + 0.03); }, X = [-1, 0, 1].map((k) => k * (p.hw + 2.6));
      for (let k = 0; k < rows.length - 1; k++) for (let q = 0; q < 2; q++) { const [o0, o1] = [rows[k], rows[k + 1]], v = (x, o) => { W.p.push(...at(x, o)); W.w.push(x, o - p.a, p.hw, len); }; v(X[q], o0); v(X[q + 1], o0); v(X[q], o1); v(X[q + 1], o0); v(X[q + 1], o1); v(X[q], o1); }
    }
  }

  const info = new Map();
  function build(n, T) { const k = kindOf(n), r = k === 'viaduct' || k === 'stone' ? masonry(n, T, k) : k === 'through' || k === 'deck' ? steel(n, T, k) : girder(n, T, k); info.set(n, { ...r, tris: T.p.length / 9 }); return r; }
  const marks = (a, b) => bridges.flatMap((q, n) => (q.a >= a && q.a < b ? [{ n, m: q.a * DS, kind: kindOf(n), L: (q.b - q.a + 1) * DS, ...info.get(n) }] : []));
  return { build, wakes, kindOf, marks };
}
