import * as THREE from 'three';

// The trees (design/zones/broadleaf.md, sakura.md, cedars.md, bamboo.md, english-trees.md). Every shape is made once, in
// metres, and written many times into two lists of facets a chunk: `ever` (wood, and leaves that stay) and `leaf`
// (leaves that thin out in autumn and are gone in winter: attribute `drop`).
//
//   const trees = createTrees({ toon, addSeason, CL });
//   const g = trees.grove();
//   g.put('wall', q, x, y, z, yaw, s, sy, hex, mh)   a tree: kind, which of its shapes (0..1), foot, way its front
//                                                    looks, width and height scale, leaf colour, autumn colour (0..1)
//   g.culm(…)                                        a bamboo;   g.hedge(sections, { d, h, hex, bloom })   a clipped hedge
//   g.meshes()                                        [Mesh, …] with `anchor` (world.js lifts each tree whole)
//
// A shape's +x is its front: the side toward the road or the light. Its shade is baked by height in the whole crown, so
// a tree reads as one form with a lit top and a dark foot; the facets stay flat.

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const BARK = { oak: 0x6a5a4a, pale: 0x8a8174, cherry: 0x463631, sugi: 0x7a5542, sugiOld: 0x6f5a4c, english: 0x6b6152, thorn: 0x5c5348, twig: 0x6e6055, beech: 0xa6a99c };
const PLANE = [0xb9b095, 0x8d8a6c, 0x9a8f7a, 0xc9c1a6];

// ---- the shapes ----
function kit() {
  let seed = 17;
  const R = () => { const v = Math.sin(seed++ * 78.233) * 43758.5453; return v - Math.floor(v); };
  const r2 = (a, b) => a + (b - a) * R();
  const many = (n, f) => Array.from({ length: n }, (_, k) => pack(f(k)));

  // One clump of leaves: a lumpy ball of 4·n facets at c, radii r.
  const lobe = (c, r, n = 6, jag = 0.24, full = false) => { // full: a rounder one, 6·n facets
    const t = R() * 6.28, at = (k, f, y) => { const a = t + ((k + (R() - 0.5) * 0.45) / n) * 6.283, q = f * (1 - jag / 2 + jag * R()); return [c[0] + Math.cos(a) * q * r[0], c[1] + (y + (R() - 0.5) * jag * 0.7) * r[1], c[2] + Math.sin(a) * q * r[2]]; };
    const rings = (full ? [[0.8, -0.5], [1.02, 0.06], [0.7, 0.62]] : [[0.92, -0.28], [0.78, 0.46]]).map(([f, y], q) => Array.from({ length: n }, (_, k) => at(k + q * 0.5, f, y)));
    const lo = [c[0] + (R() - 0.5) * 0.3 * r[0], c[1] - (full ? 0.86 : 0.72) * r[1], c[2] + (R() - 0.5) * 0.3 * r[2]], hi = [c[0] + (R() - 0.5) * 0.4 * r[0], c[1] + r[1], c[2] + (R() - 0.5) * 0.4 * r[2]];
    const f = [];
    for (let k = 0; k < n; k++) { const j = (k + 1) % n; f.push([rings[0][k], rings[0][j], lo], [rings.at(-1)[k], hi, rings.at(-1)[j]]); for (let q = 0; q < rings.length - 1; q++) { const A = rings[q], B = rings[q + 1]; f.push([A[k], B[k], A[j]], [A[j], B[k], B[j]]); } }
    return { c, r, f };
  };
  // Small clumps set on the big ones' outsides: the scallops of a crown's edge.
  const tufts = (L, n, size, y0 = -1) => {
    const big = L.slice();
    for (let k = 0; k < n; k++) { const l = big[k % big.length], a = R() * 6.28, e = r2(-0.5, 0.75), q = Math.sqrt(1 - e * e), z = size * r2(0.75, 1.25), c = [l.c[0] + Math.cos(a) * q * l.r[0] * 0.88, l.c[1] + e * l.r[1] * 0.9, l.c[2] + Math.sin(a) * q * l.r[2] * 0.88]; if (c[1] > y0) L.push(lobe(c, [z, z * 0.8, z], 5, 0.34)); }
  };
  // A crown of clumps → facets { v, s, d }: what lies inside another clump left out, shade by height in the whole.
  const crown = (lobes, { lo = 0.74, hi = 1.1, gone = 1 } = {}) => {
    let y0 = 1e9, y1 = -1e9; for (const l of lobes) { y0 = Math.min(y0, l.c[1] - l.r[1] * 0.7); y1 = Math.max(y1, l.c[1] + l.r[1]); }
    const out = [], most = Math.max(...lobes.map((l) => l.r[0]));
    // Its leaves go a clump at a time, the small ones at its edge first: never loose facets, nor holes in what is left.
    for (const l of lobes) l.t = l.r[0] < 0.62 * most ? 0.02 + 0.34 * R() : 0.3 + 0.64 * R();
    for (const l of lobes) for (const [a, b, c] of l.f) {
      if (lobes.some((m) => m !== l && [a, b, c].every((p) => ((p[0] - m.c[0]) / m.r[0]) ** 2 + ((p[1] - m.c[1]) / m.r[1]) ** 2 + ((p[2] - m.c[2]) / m.r[2]) ** 2 < 0.78))) continue;
      const v = face(a, b, c, l.c), y = (a[1] + b[1] + c[1]) / 3;
      out.push({ v: v.v, s: mix(lo, hi, clamp((y - y0) / (y1 - y0))) * (v.n[1] < -0.35 ? 0.88 : 1) * (0.95 + 0.1 * R()), d: gone * (l.t + 0.04 * R()) });
    }
    return out;
  };
  const face = (a, b, c, inside) => { // (wound to look away from `inside`)
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], l = Math.hypot(...n) || 1, m = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3 - inside[k]);
    return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? { v: [...a, ...c, ...b], n: n.map((q) => -q / l) } : { v: [...a, ...b, ...c], n: n.map((q) => q / l) };
  };
  // Wood: a bent limb through points [x, y, z, radius], n sides.
  const limb = (P, hex, n = 5, side = null) => { // (side: a way square to all of it, for one that bends over: its rings then don't turn against each other)
    const c = new THREE.Color(hex), out = [];
    const rings = P.map((p, q) => {
      const a = P[Math.max(0, q - 1)], b = P[Math.min(P.length - 1, q + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const u = side ? new THREE.Vector3(...side).cross(d).normalize() : new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), w = new THREE.Vector3().crossVectors(d, u);
      return Array.from({ length: n }, (_, k) => { const t = (k / n) * 6.283 + q * 0.3; return [0, 1, 2].map((e) => p[e] + (u.getComponent(e) * Math.cos(t) + w.getComponent(e) * Math.sin(t)) * p[3]); });
    });
    for (let q = 0; q < P.length - 1; q++) { const mid = [0, 1, 2].map((e) => (P[q][e] + P[q + 1][e]) / 2); for (let k = 0; k < n; k++) { const j = (k + 1) % n, s = 0.92 + 0.16 * R(); for (const t of [[rings[q][k], rings[q + 1][k], rings[q][j]], [rings[q][j], rings[q + 1][k], rings[q + 1][j]]]) out.push({ v: face(...t, mid).v, c: [c.r * s, c.g * s, c.b * s] }); } }
    return out;
  };
  // Bare twigs, a fan of them inside a clump: nothing to see until its leaves are gone.
  const fan = (from, c, r, n = 5, hex = BARK.twig) => {
    const out = [], C = new THREE.Color(hex);
    for (let k = 0; k < n; k++) {
      const a = (k + R()) / n * 6.283, e = 0.15 + 0.85 * R(), T = [c[0] + Math.cos(a) * r[0] * 0.82 * Math.sqrt(1 - e * e * 0.9), c[1] + r[1] * e * 0.82, c[2] + Math.sin(a) * r[2] * 0.82 * Math.sqrt(1 - e * e * 0.9)];
      const M = [mix(from[0], T[0], 0.5) + (R() - 0.5) * 0.3, mix(from[1], T[1], 0.5) + (R() - 0.3) * 0.3, mix(from[2], T[2], 0.5) + (R() - 0.5) * 0.3], w = 0.05, s = 0.9 + 0.3 * R(), col = [C.r * s, C.g * s, C.b * s];
      const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
      for (const t of [[from, [M[0] + px, M[1], M[2] + pz], [M[0] - px, M[1], M[2] - pz]], [[M[0] + px, M[1], M[2] + pz], T, [M[0] - px, M[1], M[2] - pz]]]) out.push({ v: [...t[0], ...t[1], ...t[2]], c: col });
      for (let q = 0; q < 2; q++) { const B = [M[0] + (R() - 0.5) * r[0] * 0.9, M[1] + (0.1 + 0.5 * R()) * r[1], M[2] + (R() - 0.5) * r[2] * 0.9]; const t = [[M[0], M[1], M[2]], B, [M[0] + px * 1.2, M[1] - 0.06, M[2] + pz * 1.2]]; out.push({ v: [...t[0], ...t[1], ...t[2]], c: col }); }
    }
    return out;
  };
  const tree = (wood, leaves, green = []) => ({ wood: wood.flat(), leaves, green });

  // A tree of a wood's edge: leaves from the weeds to the top on the light side, a dome of unlike clumps.
  const wall = (k) => {
    const T = 11 + R() * 1.5, lean = r2(0.2, 0.9), L = [], arms = [];
    L.push(lobe([lean + 0.1, T - 2.2, r2(-0.4, 0.4)], [2.4, 2.4, 2.5], 7, 0.2, true));
    for (const [y, x, z, r] of [[7.5, 0.9, -1.8, 2.1], [7.9, 0.7, 1.8, 2.2], [7.0, -1.4, 0.2, 2.4], [5.7, 1.2, 0.3, 2.05], [5.0, 0.3, -2.1, 2.0], [4.7, 0.2, 2.1, 2.1], [2.9, 0.65, -1.2, 1.75], [2.7, 0.5, 1.4, 1.7]]) {
      const c = [x + r2(-0.3, 0.3), y + r2(-0.5, 0.5), z + r2(-0.35, 0.35)], q = r * r2(0.86, 1.14); if (y < 3 && R() < 0.22) continue;
      L.push(lobe(c, [q, q * r2(0.9, 1.08), q * 1.05], 6, 0.2, y > 4)); if (y > 4) arms.push(c);
    }
    const trunk = [[0, -0.7, 0, 0.34], [0.03, 0.3, 0.02, 0.24], [lean * 0.3, 3.6, r2(-0.15, 0.15), 0.2], [lean * 0.7, 7.2, r2(-0.3, 0.3), 0.14], [lean, T - 1.4, 0, 0.06]], W = [limb(trunk, BARK.oak, 5)];
    for (const c of arms.slice(0, 5)) { const y = c[1] - 2.2, p = [lean * y / T, y, 0, 0.11]; W.push(limb([p, [mix(p[0], c[0], 0.55), y + 1.2, c[2] * 0.55, 0.075], [c[0], c[1], c[2], 0.04]], BARK.oak, 3)); }
    for (const l of [L[0], L[1], L[2], L[3], L[4]]) W.push(fan([l.c[0] * 0.7, l.c[1] - l.r[1] * 0.6, l.c[2] * 0.7], l.c, l.r));
    tufts(L, 13, 0.95);
    if (k % 3 === 0) bough(L, W, [lean * 0.55, 5.6, 0.2], k);
    return tree(W, crown(L));
  };
  // A bough out over the road, nearly level, three thin clumps on it, the last one ragged.
  const bough = (L, W, from, k) => {
    const z = r2(-1.2, 1.2), E = 4.6 + R();
    const P = [[...from, 0.13], [from[0] + E * 0.4, from[1] + 0.75, from[2] + z * 0.4, 0.09], [from[0] + E * 0.8, from[1] + 1.0, from[2] + z * 0.8, 0.055], [from[0] + E * 1.05, from[1] + 0.85, from[2] + z, 0.025]];
    W.push(limb(P, BARK.oak, 4));
    L.push(lobe([P[1][0] - 0.5, P[1][1] + 0.7, P[1][2]], [1.7, 1.15, 1.6], 7), lobe([P[1][0] + 1.0, P[1][1] + 0.85, P[1][2] + r2(-0.5, 0.5)], [1.4, 0.95, 1.5]), lobe([P[2][0], P[2][1] + 0.45, P[2][2] + r2(-0.4, 0.4)], [1.25, 0.75, 1.4], 6, 0.36), lobe([P[3][0] + 0.1, P[3][1] + 0.12, P[3][2]], [0.9, 0.5, 1.0], 5, 0.5), lobe([P[2][0] + 0.3, P[2][1] - 0.05, P[2][2] - 1.1], [0.7, 0.42, 0.7], 5, 0.5));
  };
  // Zelkova: a clear stem, limbs fanned like a vase, widest near the top.
  const vase = () => {
    const L = [], W = [limb([[0, -0.7, 0, 0.42], [0, 0.4, 0, 0.29], [0.05, 2.6, 0, 0.25]], BARK.pale, 6)], n = 5, t0 = R() * 6.28;
    for (let k = 0; k < n; k++) {
      const t = t0 + (k / n) * 6.283 + r2(-0.25, 0.25), out = r2(2.9, 3.9), y = r2(8.3, 10.2), x = Math.cos(t) * out + 0.5, z = Math.sin(t) * out;
      W.push(limb([[0.05, 2.3, 0, 0.17], [x * 0.3, 5.0, z * 0.3, 0.12], [x * 0.68, y - 1.2, z * 0.68, 0.075], [x * 0.95, y + 0.7, z * 0.95, 0.03]], BARK.pale, 4));
      L.push(lobe([x, y, z], [2.15 * r2(0.8, 1.15), 2.05 * r2(0.8, 1.15), 2.15 * r2(0.88, 1.12)], 6, 0.22, true));
      W.push(fan([x * 0.7, y - 1.1, z * 0.7], [x, y, z], [2, 1.7, 2], 6));
    }
    L.push(lobe([0.4, 10.9, 0], [2.8, 2.1, 2.8], 7, 0.2, true), lobe([0.5, 9.0, 0.2], [2.5, 1.7, 2.4]));
    for (let k = 0; k < 4; k++) { const t = t0 + 0.6 + k * 1.57, o = r2(1.5, 2.3); L.push(lobe([Math.cos(t) * o + 0.3, r2(6.3, 7.4), Math.sin(t) * o], [1.6, 1.35, 1.6], 6, 0.3)); }
    tufts(L, 14, 1.0);
    W.push(limb([[0.05, 2.5, 0, 0.16], [0.3, 6.5, 0.2, 0.11], [0.4, 11, 0, 0.04]], BARK.pale, 4), fan([0.3, 9.2, 0], [0.4, 11.0, 0], [2.4, 1.6, 2.4], 6));
    return tree(W, crown(L, { lo: 0.7 }));
  };
  // Maple, dogwood: low, leaning to the light, flat plates one over another.
  const layered = () => {
    const L = [], H = r2(5.4, 6.4), lean = r2(0.5, 1.3), W = [limb([[0, -0.6, 0, 0.2], [0.1, 1.2, 0.1, 0.14], [lean * 0.6, H * 0.55, -0.1, 0.1], [lean, H - 0.7, 0, 0.04]], BARK.oak, 5)];
    const plates = [[0.36, 2.3, 1.5], [0.5, 1.7, -1.6], [0.66, 2.0, 1.1], [0.8, 1.7, -0.7], [0.96, 1.5, 0.2]];
    for (const [f, r, z] of plates) {
      const c = [lean * f + r2(-0.5, 0.9), H * f + 0.2, z * r2(0.8, 1.2)], q = [r * 1.05, 0.95 + 0.15 * R(), r];
      L.push(lobe(c, q, 7, 0.34)); W.push(limb([[lean * f * 0.8, H * f - 0.8, 0, 0.07], [c[0], c[1] - 0.1, c[2], 0.03]], BARK.oak, 3), fan([lean * f * 0.8, H * f - 0.5, 0], c, [q[0] * 0.85, q[1] * 0.85, q[2] * 0.85], 5));
    }
    tufts(L, 8, 0.65);
    return tree(W, crown(L, { lo: 0.8 }));
  };
  // The same wood from farther in: one crown, a stem, no limbs.
  const plain = () => tree([limb([[0, -0.7, 0, 0.24], [0.1, 4.5, 0, 0.17], [0.2, 8, 0.1, 0.08]], BARK.oak, 4),
    // (boughs and their forks: all that is left of it in winter)
    ...[[4.2, 0.3, 2.0, 2.3], [5.0, 2.5, 1.9, 2.4], [5.7, 4.4, 1.7, 2.3], [6.5, 1.4, 1.4, 2.2], [7.2, 3.5, 1.1, 2.0], [7.9, 5.6, 0.7, 1.9]].flatMap(([y, a, o, up]) => { const c = Math.cos(a), s = Math.sin(a), k = 0.55, m = [0.12 + c * o * k, y + up * 0.42, s * o * k]; return [limb([[0.12, y, 0, 0.075], [...m, 0.05], [0.12 + c * o, y + up, s * o, 0.015]], BARK.oak, 3), limb([[...m, 0.04], [0.12 + Math.cos(a + 0.7) * o * 0.95, y + up * 0.95, Math.sin(a + 0.7) * o * 0.95, 0.012]], BARK.oak, 3)]; })], crown([lobe([0.2, 8.3, 0], [2.5, 2.4, 2.5], 7), lobe([1.0, 6.4, -1.1], [1.9, 1.9, 2.0]), lobe([-0.7, 6.0, 1.2], [2.0, 2.0, 2.0])]));

  // And up a far hillside: the same crown over a few straight boughs, half the facets.
  const plainFar = () => tree([limb([[0, -0.7, 0, 0.26], [0.2, 8, 0.1, 0.1]], BARK.oak, 3),
    ...[[4.3, 0.3, 1.9, 2.6], [5.2, 2.5, 1.8, 2.7], [5.9, 4.4, 1.6, 2.5], [6.8, 1.4, 1.2, 2.4], [7.4, 3.5, 0.9, 2.1]].map(([y, a, o, up]) => limb([[0.12, y, 0, 0.1], [0.12 + Math.cos(a) * o, y + up, Math.sin(a) * o, 0.03]], BARK.oak, 3))], crown([lobe([0.2, 8.3, 0], [2.5, 2.4, 2.5], 6), lobe([1.0, 6.4, -1.1], [1.9, 1.9, 2.0], 5), lobe([-0.7, 6.0, 1.2], [2.0, 2.0, 2.0], 5)]));

  // Cherry: black limbs run out nearly level from a low fork, a wide low cloud hangs on their ends.
  const cherry = (wide) => {
    const L = [], W = [], lean = r2(0.35, 0.8), fork = r2(1.3, 1.8), F = [lean * 0.5, fork, r2(-0.2, 0.2)], n = 5, t0 = r2(-0.3, 0.3), k0 = wide ? 1 : 0.68;
    W.push(limb([[-0.05, -0.6, 0, 0.42], [0, 0.25, 0, 0.29], [F[0] * 0.8, fork * 0.6, F[2], 0.25], [...F, 0.24]], BARK.cherry, 6));
    for (let k = 0; k < n; k++) {
      const t = t0 + (k / n) * 6.283 + r2(-0.22, 0.22), out = r2(3.3, 4.2) * k0 * (Math.cos(t) > 0.5 ? 1.14 : 1), y = r2(4.3, 5.1), cx = Math.cos(t), cz = Math.sin(t), b = r2(-0.5, 0.5);
      const P = [[...F, 0.17], [F[0] + cx * out * 0.3 - cz * b * 0.5, fork + (y - fork) * 0.55, F[2] + cz * out * 0.3 + cx * b * 0.5, 0.135], [F[0] + cx * out * 0.66 + cz * b, y - 0.35, F[2] + cz * out * 0.66 - cx * b, 0.09], [F[0] + cx * out * 1.02, y - 0.1, F[2] + cz * out * 1.02, 0.04]];
      W.push(limb(P, BARK.cherry, 4));
      const c = [F[0] + cx * out * 0.86, y + 0.45, F[2] + cz * out * 0.86], r = [1.75 * r2(0.88, 1.12) * mix(1, k0, 0.5), 0.98 * r2(0.88, 1.12), 1.75 * r2(0.88, 1.12) * mix(1, k0, 0.5)];
      L.push(lobe(c, r, 7, 0.3)); W.push(fan([P[2][0], P[2][1], P[2][2]], c, r, 5, 0x5a4742));
      if (wide || k % 2) L.push(lobe([F[0] + cx * out * 1.22 - cz * 0.7, y - 0.65, F[2] + cz * out * 1.22 + cx * 0.7], [0.95, 0.72, 0.95], 5, 0.42)); // (its rim droops)
    }
    L.push(lobe([F[0] + 0.1, wide ? 6.3 : 6.0, F[2]], [2.5 * k0, 1.25, 2.4 * k0], 7, 0.26), lobe([F[0] - 0.4, 5.3, F[2] + 0.3], [2.2 * k0, 1.0, 2.2 * k0], 6));
    W.push(limb([[...F, 0.15], [F[0] + 0.2, 4.2, F[2] + 0.25, 0.1], [F[0], 5.9, F[2], 0.04]], BARK.cherry, 4), fan([F[0], 5.0, F[2]], [F[0], 5.9, F[2]], [2.3 * k0, 1.3, 2.3 * k0], 6, 0x5a4742));
    tufts(L, wide ? 12 : 8, 0.62, 3.6);
    return tree(W, crown(L, { lo: 0.86, hi: 1.02 }));
  };
  // Mountain cherry: upright, looser, in the wood by itself.
  const wildCherry = () => {
    const L = [], W = [limb([[0, -0.7, 0, 0.3], [0, 0.4, 0, 0.22], [0.25, 4.0, 0.1, 0.17], [0.4, 9.6, 0, 0.05]], BARK.cherry, 5)];
    for (const [y, a, o, r] of [[5.3, 0.2, 1.6, 1.6], [5.9, 2.6, 1.6, 1.7], [6.3, 4.4, 1.5, 1.7], [7.6, 1.1, 1.3, 1.7], [8.0, 3.7, 1.2, 1.7], [9.3, 0, 0.2, 1.8]]) {
      const c = [Math.cos(a) * o + 0.3, y + r2(-0.4, 0.4), Math.sin(a) * o], q = r * r2(0.85, 1.12);
      L.push(lobe(c, [q, q * 0.88, q], 6, 0.3)); W.push(limb([[0.2, y - 1.9, 0, 0.09], [c[0], c[1] - 0.2, c[2], 0.035]], BARK.cherry, 3), fan([c[0] * 0.6, c[1] - 0.9, c[2] * 0.6], c, [q, q, q], 4, 0x5a4742));
    }
    return tree(W, crown(L, { lo: 0.86, hi: 1.02 }));
  };

  // Cedar: a straight pole, bare for half its height, a narrow ragged crown. `low`: how far down it is green on +x.
  const cedar = (H, from, wide, low = 0) => {
    const W = [limb([[0, -0.7, 0, 0.3], [0, 0.35, 0, 0.2], [0.05, H * 0.5, 0.03, 0.155], [0.1, H - 1.5, 0, 0.05]], BARK.sugi, 5)], G = [];
    const N = Math.max(5, Math.round((H - from) / 1.0)), n = 7, x0 = (y) => 0.1 * y / H, bend = [r2(-0.2, 0.2), r2(-0.2, 0.2)];
    for (let k = 0; k < N; k++) {
      const u = k / (N - 1), y = mix(from, H - 1.5, u) + (k && k < N - 1 ? r2(-0.3, 0.3) : 0), top = Math.min(H + 0.2, y + r2(1.7, 2.9)), w = wide * (0.5 + 0.5 * Math.sin(Math.min(1, 0.32 + u * 0.95) * 2.6)) * mix(1, 0.52, u ** 2) * r2(0.86, 1.12), t = R() * 6.28;
      const ring = Array.from({ length: n }, (_, j) => { const a = t + ((j + r2(-0.22, 0.22)) / n) * 6.283, q = w * (j % 2 ? r2(0.62, 0.78) : r2(0.92, 1.14)); return [x0(y) + Math.cos(a) * q, y - (j % 2 ? 0 : r2(0.25, 0.6)), Math.sin(a) * q]; });
      const tip = [x0(top) + bend[0] * u * u, top, bend[1] * u * u], in_ = [x0(y), y + 0.35, 0], s = mix(0.8, 1.12, u);
      for (let j = 0; j < n; j++) { const a = ring[j], b = ring[(j + 1) % n]; G.push({ v: face(a, b, tip, [x0(y), y + 0.6, 0]).v, s: s * r2(0.9, 1.1) }, { v: face(a, b, in_, [x0(y), y + 1.4, 0]).v, s: s * 0.66 }); }
    }
    for (let k = 0; k < 6; k++) { const y = r2(from * 0.5, from + 0.3), a = R() * 6.28, l = r2(0.6, 1.3), C = new THREE.Color(0x6b5a4e), A = [Math.cos(a) * 0.12, y, Math.sin(a) * 0.12], B = [Math.cos(a) * l, y - 0.12, Math.sin(a) * l], D = [A[0], y - 0.09, A[2]]; W[0].push({ v: [...A, ...B, ...D], c: [C.r, C.g, C.b] }); } // (dead branches)
    if (low) for (let k = 0; k < 11; k++) { // (toward the light its branches live on, hanging)
      const y = mix(low, from + 0.6, (k + 0.5) / 11), a = r2(-1.25, 1.25), l = wide * r2(0.55, 0.95), c = [Math.cos(a) * l, y - 0.75, Math.sin(a) * l], g = [Math.cos(a) * 0.1, y + 0.35, Math.sin(a) * 0.1], p = [-Math.sin(a) * 0.42, Math.cos(a) * 0.42];
      const m = [mix(g[0], c[0], 0.6), y - 0.05, mix(g[2], c[2], 0.6)], A = [m[0] + p[0], m[1] - 0.3, m[2] + p[1]], B = [m[0] - p[0], m[1] - 0.35, m[2] - p[1]], s = mix(0.72, 0.86, k / 11);
      for (const t of [[g, A, m], [g, m, B], [m, A, c], [m, c, B]]) { G.push({ v: face(...t, [m[0], m[1] - 2, m[2]]).v, s: s * r2(0.92, 1.1) }); }
    }
    return tree(W, [], G);
  };
  // An old giant by a shrine: a flared foot, clumps with sky between them.
  const giant = () => {
    const H = 21, W = [limb([[0, -0.9, 0, 1.25], [0, 0.5, 0, 0.78], [0, 2, 0, 0.62], [0.1, 11, 0, 0.45], [0.2, 18, 0, 0.16], [0.2, 20, 0, 0.05]], BARK.sugiOld, 8)], L = [];
    for (let k = 0; k < 16; k++) { const u = k / 15, a = k * 2.4, y = mix(8.5, H - 1.2, u), o = mix(2.2, 0.3, u ** 1.4), r = mix(2.0, 1.35, u) * r2(0.85, 1.15), c = [Math.cos(a) * o, y, Math.sin(a) * o]; L.push(lobe(c, [r, r * 0.95, r], 6, 0.36)); W.push(limb([[0, y - 0.6, 0, 0.13], [c[0], y - 0.3, c[2], 0.05]], BARK.sugiOld, 3)); }
    return tree(W, [], crown(L, { lo: 0.72 }));
  };

  // England. Oak: a short thick stem, limbs with elbows, heavy shelves of leaf, broader than it is tall.
  const oak = () => {
    const L = [], W = [limb([[0, -0.6, 0, 0.72], [0, 0.35, 0, 0.47], [0.05, 2.5, 0, 0.42]], BARK.english, 7)], n = 6, t0 = R() * 6.28;
    for (let k = 0; k < n; k++) {
      const t = t0 + (k / n) * 6.283 + r2(-0.2, 0.2), cx = Math.cos(t), cz = Math.sin(t), out = k % 2 ? r2(3.1, 3.7) : r2(4.4, 5.3), y = k % 2 ? r2(7.2, 8.2) : r2(4.7, 5.7), e = r2(0.45, 0.6);
      W.push(limb([[0, 2.2, 0, 0.27], [cx * out * e, y - (k % 2 ? 2 : 1.3), cz * out * e, 0.2], [cx * out * 0.7 - cz * 0.5, y - 0.5, cz * out * 0.7 + cx * 0.5, 0.12], [cx * out, y, cz * out, 0.05]], BARK.english, 4));
      const r = [2.35 * r2(0.88, 1.12), 1.75 * r2(0.88, 1.12), 2.35 * r2(0.88, 1.12)], c = [cx * out, y + 0.2, cz * out]; L.push(lobe(c, r, 7, 0.24, true)); W.push(fan([cx * out * 0.72, y - 0.5, cz * out * 0.72], c, r, 7, 0x6a6256));
    }
    L.push(lobe([0.2, 9.6, 0], [2.9, 1.8, 2.8], 7), lobe([-0.6, 7.4, 0.6], [2.8, 1.6, 2.7], 7));
    W.push(limb([[0, 2.4, 0, 0.26], [0.5, 5.6, 0.3, 0.18], [0.1, 9.2, 0, 0.05]], BARK.english, 4), fan([0.3, 7.6, 0.1], [0.2, 9.4, 0], [2.7, 1.9, 2.6], 8, 0x6a6256));
    tufts(L, 14, 1.05);
    return tree(W, crown(L, { lo: 0.72 }));
  };
  // London plane: patched bark, limbs rising steeply over the lamps, a tall loose crown.
  const plane = () => {
    const L = [], W = [limb([[0, -0.4, 0, 0.4], [0, 0.3, 0, 0.29], [0.03, 2.1, 0, 0.26], [0, 4.1, 0.04, 0.24], [0, 5.9, 0, 0.23]], PLANE[2], 7)], n = 4, t0 = R() * 6.28;
    for (const f of W[0]) { const c = new THREE.Color(PLANE[Math.floor(R() * 4)]); f.c = [c.r, c.g, c.b]; } // (its bark comes off in plates)
    for (let k = 0; k < n; k++) {
      const t = t0 + (k / n) * 6.283 + r2(-0.2, 0.2), cx = Math.cos(t), cz = Math.sin(t), out = r2(1.9, 2.3), y = r2(8.2, 9.4);
      W.push(limb([[0, 5.6, 0, 0.17], [cx * out * 0.45, 7.0, cz * out * 0.45, 0.12], [cx * out, y + 0.2, cz * out, 0.05]], PLANE[1], 4));
      const r = [1.95 * r2(0.9, 1.1), 1.95 * r2(0.9, 1.1), 1.95 * r2(0.9, 1.1)], c = [cx * out, y, cz * out]; L.push(lobe(c, r, 7, 0.24, true)); W.push(fan([cx * out * 0.6, y - 1.2, cz * out * 0.6], c, r, 6));
    }
    L.push(lobe([0.1, 11.6, 0], [2.3, 1.9, 2.2], 7), lobe([-0.2, 9.9, 0.2], [2.4, 1.5, 2.4], 6));
    W.push(limb([[0, 5.7, 0, 0.16], [0.15, 9, 0.1, 0.1], [0.1, 11.6, 0, 0.04]], PLANE[1], 4), fan([0.1, 9.8, 0], [0.1, 11.4, 0], [2.1, 1.9, 2.1], 7));
    tufts(L, 11, 0.9, 7);
    return tree(W, crown(L, { lo: 0.74 }));
  };
  // Hawthorn on a moor: all of it swept one way (−x), flat and torn.
  const thorn = () => {
    const L = [], W = [limb([[0.1, -0.5, 0, 0.24], [0, 0.3, 0, 0.16], [-0.5, 1.4, 0.1, 0.13], [-1.4, 2.4, 0, 0.09]], BARK.thorn, 5)];
    for (const [x, y, z, r] of [[-1.7, 2.9, 0.2, 1.35], [-2.9, 3.1, -0.5, 1.15], [-0.7, 2.7, -0.7, 0.95], [-3.9, 3.05, 0.3, 0.75]]) { const c = [x, y + r2(-0.1, 0.1), z]; L.push(lobe(c, [r * 1.15, r * 0.48, r], 6, 0.42)); W.push(limb([[-0.7, 1.7, 0, 0.08], [x, y - 0.1, z, 0.03]], BARK.thorn, 3), fan([x + 0.8, y - 0.4, z * 0.6], c, [r * 1.1, r * 0.6, r], 5, 0x5c5348)); }
    return tree(W, crown(L, { lo: 0.78 }));
  };

  // A garden pine: a bent stem, level pads with their rims turned up, sky between them. Its bush cousin: soft balls on short arms.
  const niwaki = () => {
    const W = [], L = [], H = r2(3.0, 3.8), b = r2(0.35, 0.6), t0 = R() * 6.28, P = [[0, -0.4, 0, 0.15], [0.05, 0.3, 0, 0.11], [b, H * 0.4, 0.1, 0.09], [-b * 0.5, H * 0.72, -0.1, 0.065], [0.05, H - 0.15, 0, 0.03]];
    W.push(limb(P, 0x54423a, 5));
    for (const [f, o, r] of [[0.42, 0.95, 0.8], [0.5, 0.95, 0.72], [0.66, 0.75, 0.68], [0.76, 0.7, 0.6], [1, 0, 0.62]]) { const a = t0 + f * 23, q = f < 0.6 ? P[2] : f < 1 ? P[3] : P[4], c = [q[0] + Math.cos(a) * o, H * f, q[2] + Math.sin(a) * o]; if (o) W.push(limb([[q[0], H * f - 0.25, q[2], 0.05], [c[0], c[1] - 0.05, c[2], 0.025]], 0x54423a, 3)); L.push(lobe(c, [r, 0.24, r], 7, 0.3)); for (let k = 0; k < 3; k++) { const e = R() * 6.28; L.push(lobe([c[0] + Math.cos(e) * r * 0.55, c[1] + 0.13, c[2] + Math.sin(e) * r * 0.55], [r * 0.42, 0.2, r * 0.42], 5, 0.4)); } }
    return tree(W, [], crown(L, { lo: 0.8, hi: 1.12 }));
  };
  // A churchyard yew: a short fluted stem, dense dark skirts nearly to the ground, a blunt top.
  const yew = () => {
    const L = [], W = [limb([[0, -0.4, 0, 0.62], [0, 0.4, 0, 0.42], [0.05, 1.6, 0, 0.36], [0, 3.6, 0, 0.12]], 0x5e463a, 7)], t0 = R() * 6.28;
    for (let k = 0; k < 6; k++) { const a = t0 + k * 1.047, o = r2(1.25, 1.6), c = [Math.cos(a) * o, r2(1.9, 2.4), Math.sin(a) * o]; L.push(lobe(c, [r2(1.15, 1.4), r2(1.0, 1.25), r2(1.15, 1.4)], 7, 0.26)); }
    for (let k = 0; k < 4; k++) { const a = t0 + 0.5 + k * 1.571, c = [Math.cos(a) * 0.75, r2(3.3, 3.8), Math.sin(a) * 0.75]; L.push(lobe(c, [1.15, 1.05, 1.15], 7, 0.26)); }
    L.push(lobe([0.1, 4.7, 0], [0.95, 1.05, 0.95], 7, 0.24));
    return tree(W, [], crown(L, { lo: 0.66 }));
  };
  // A tree rooted in a crack of a cliff: a stem that leans out and turns up, a few loose heads of leaves. Light: many are seen at once.
  const ledge = (k) => {
    const x = r2(0.5, 1.3), H = r2(4.6, 6), W = [limb([[-0.3, -0.7, 0, 0.2], [0.25 * x, 0.9, 0, 0.16], [0.7 * x, H * 0.45, r2(-0.2, 0.2), 0.12], [0.75 * x, H * 0.8, 0, 0.06]], BARK.english, 4)], L = [];
    for (const [u, y, z, r] of [[0.75 * x, H * 0.88, 0, 1.55], [0.7 * x + 1.2, H * 0.6, 0.6, 1.15], [0.7 * x - 1.15, H * 0.66, -0.5, 1.2], [0.6 * x, H * 0.52, -1.0, 0.9]].slice(0, 3 + (k & 1))) L.push(lobe([u + r2(-0.2, 0.2), y, z], [r, r * 0.78, r * 0.95], 5, 0.36));
    return tree(W, crown(L, { lo: 0.76 }));
  };
  // A beech in a wood: a smooth pale stem, clear for half its height, limbs that rise and spread, a flat-bottomed roof of leaves.
  const beech = (k) => {
    const H = r2(19, 21.5), f = r2(8.5, 10.5), a0 = R() * 6.28, bx = r2(-0.3, 0.3), bz = r2(-0.3, 0.3), W = [limb([[0, -0.8, 0, 0.62], [0, 0.35, 0, 0.42], [bx * 0.3, 2.4, bz * 0.3, 0.33], [bx, f, bz, 0.26], [bx * 1.5, H - 4, bz * 1.5, 0.12]], BARK.beech, 6)], L = [];
    for (const [q, g] of W[0].entries()) if (q % 12 < 3) g.c = g.c.map((v, n) => v * [0.72, 0.8, 0.68][n]); // (one shaded side, gone green)
    for (let q = 0; q < 5; q++) { const a = a0 + q * 1.257 + r2(-0.3, 0.3), o = r2(2.8, 3.9), y = H - (q & 1 ? r2(8, 9.6) : r2(5, 6.6)), x = Math.cos(a) * o, z = Math.sin(a) * o; if (q < 3) W.push(limb([[bx, f - 0.6 + q * 0.9, bz, 0.15], [x * 0.45, (f + y) / 2 + 0.4, z * 0.45, 0.1], [x * 0.9, y, z * 0.9, 0.05]], BARK.beech, 3)); L.push(lobe([x, y, z], [r2(2.7, 3.4), r2(2.1, 2.7), r2(2.7, 3.4)], 6, 0.3)); }
    L.push(lobe([bx, H - 3, bz], [3.6, 3.2, 3.6], 7, 0.26)); tufts(L, 5, 1.3); W.push(fan([bx, H - 7, bz], [bx, H - 3.5, bz], [3.6, 2.4, 3.6], 5)); return tree(W, crown(L, { lo: 0.7, gone: 0.97 }));
  };
  // The same from farther in: a stem and one spread of leaves.
  const beechFar = () => { const H = r2(18.5, 21.5), x = r2(-0.4, 0.4); return tree([limb([[0, -0.8, 0, 0.5], [0, 0.6, 0, 0.36], [x, 9, 0, 0.27], [x * 1.4, H - 3, 0, 0.12]], BARK.beech, 4), ...[[0, 0.42, 3, 6], [2.2, 0.5, 3.4, 6.4], [4.3, 0.58, 3, 5.6], [1.1, 0.68, 2.2, 4.4], [3.6, 0.76, 1.6, 3.6]].map(([a, t, o, up]) => limb([[x, H * t, 0, 0.12], [x + Math.cos(a) * o, H * t + up, Math.sin(a) * o, 0.03]], BARK.beech, 3))], crown([lobe([x + 0.6, H - 4, 0.3], [4.0, 3.9, 4.0], 7, 0.3), lobe([x - 1.9, H - 7.4, -0.9], [3.0, 2.4, 3.2], 6, 0.3), lobe([x + 1.5, H - 8, 2], [2.5, 2, 2.6], 5, 0.32)], { lo: 0.7, gone: 0.97 })); };
  // The one that stands at the road's edge: roots like toes, a tall clean stem, great limbs going up and out over the road. (+x: over it)
  const beechOver = (k) => {
    const H = r2(20, 23), f = r2(7, 9), bz = r2(-0.4, 0.4), W = [limb([[0, -0.8, 0, 0.74], [0, 0.3, 0, 0.56], [0.05, 1.4, bz * 0.2, 0.42], [0.3, f, bz, 0.33], [0.7, H * 0.66, bz * 1.4, 0.2], [0.9, H - 3.5, bz * 1.6, 0.09]], BARK.beech, 7)], L = [];
    for (const [q, g] of W[0].entries()) if (q % 14 < 4) g.c = g.c.map((v, n) => v * [0.72, 0.8, 0.68][n]); // (one shaded side, gone green)
    for (let q = 0; q < 5; q++) { const a = q * 1.257 + r2(-0.35, 0.35), o = r2(1.0, 1.5); W.push(limb([[Math.cos(a) * 0.3, 0.85, Math.sin(a) * 0.3, 0.2], [Math.cos(a) * 0.66, 0.12, Math.sin(a) * 0.66, 0.16], [Math.cos(a) * o * 0.9, -0.95, Math.sin(a) * o * 0.9, 0.1]], BARK.beech, 3)); }
    for (const [y0, x, y, z, r] of [[f - 0.8, r2(6, 7.4), r2(13, 14.6), r2(-1.4, 0.4), 0.2], [f + 1, r2(4.2, 5.4), r2(15.5, 17), r2(1.6, 3), 0.17], [f + 2.4, -r2(2.6, 3.6), r2(15, 17), r2(-2, 2), 0.15], [f + 3.6, r2(2, 3), r2(16, 18), -r2(2.6, 3.6), 0.13]]) { const s = (u) => 0.3 + (x - 0.3) * u; W.push(limb([[s(0), y0, bz, r], [s(0.34), mix(y0, y, 0.5), mix(bz, z, 0.3), r * 0.75], [s(0.72), mix(y0, y, 0.84), mix(bz, z, 0.7), r * 0.5], [s(1), y, z, 0.05]], BARK.beech, 4)); L.push(lobe([x, y + 0.9, z], [r2(3, 3.6), r2(1.8, 2.3), r2(3, 3.7)], 7, 0.3)); }
    L.push(lobe([3.4, H - 4.6, -0.6], [3.5, 2.6, 3.7], 7, 0.28), lobe([0.4, H - 3, bz], [3.5, 3, 3.5], 7, 0.26)); tufts(L, 7, 1.25, 11.5); W.push(fan([4.6, 13, -0.5], [6.4, 14.4, -0.6], [2.8, 1.6, 2.8], 5)); return tree(W, crown(L, { lo: 0.74, gone: 0.97 }));
  };
  // An old pollard: a short fat bole, a ring of poles straight up from where it was cut.
  const pollard = () => { const W = [limb([[0, -0.8, 0, 1.15], [0, 0.4, 0, 0.85], [0.1, 1.5, 0, 0.72], [0, 2.4, 0.1, 0.85], [0, 2.8, 0, 0.4]], BARK.beech, 8)], L = [], a0 = R() * 6.28; for (let q = 0; q < 7; q++) { const a = a0 + q * 0.898, o = r2(2, 3.6), y = r2(10, 14), x = Math.cos(a), z = Math.sin(a); W.push(limb([[x * 0.5, 2.2, z * 0.5, 0.24], [x * 1.2, 4.6, z * 1.2, 0.2], [x * o, y, z * o, 0.07]], BARK.beech, 4)); L.push(lobe([x * o, y + 0.8, z * o], [2.3, 1.9, 2.3], 6, 0.26)); } L.push(lobe([0, 14, 0], [2.8, 2.2, 2.8], 7)); return tree(W, crown(L, { lo: 0.7 })); };
  // Hazel and ash on the lip of a sunken lane: out of the bank, over the road, its leaves a rough shelf. (+x: over the road)
  const arch = () => {
    const e = r2(6.6, 8.4), y = r2(4.1, 5), z = r2(-0.9, 0.9), W = [limb([[-0.5, -0.8, 0, 0.26], [0.2, 0.7, 0, 0.2], [1.5, y * 0.55, z * 0.2, 0.16], [e * 0.5, y * 0.92, z * 0.6, 0.11], [e, y + 0.3, z, 0.04]], BARK.english, 5), limb([[0.3, 0.8, 0, 0.14], [0.1, 3.6, -0.6, 0.09], [0.4, 6.6, -0.9, 0.04]], BARK.english, 4)], L = [];
    for (const [u, h, w, r] of [[0.2, 6.2, -0.8, 2.3], [0.26 * e, y + 1.1, 0.5 * z + 1.1, 2.1], [0.52 * e, y + 1.5, z - 0.9, 2.2], [0.78 * e, y + 1.2, z + 0.7, 1.9], [e, y + 0.9, z - 0.3, 1.7], [0.12 * e, y - 0.6, 1.5, 1.7], [0.42 * e, y + 0.4, z + 1.9, 1.5], [0.66 * e, y + 0.5, z - 1.9, 1.4]]) L.push(lobe([u + r2(-0.3, 0.3), h + r2(-0.35, 0.35), w], [r, r * 0.6, r * r2(1, 1.2)], 6, 0.38));
    for (const [u, w] of [[0.5, -0.8], [0.85, 0.6]]) W.push(fan([u * e * 0.8, y, w * 0.4], [u * e, y + 1.1, w], [2, 0.9, 2], 5)); return tree(W, crown(L, { lo: 0.7 }));
  };
  const domes = (k) => { const L = []; for (let q = 0; q < 1 + (k % 3); q++) { const r = r2(0.42, 0.62) * (q ? 0.8 : 1), a = R() * 6.28; L.push(lobe([q ? Math.cos(a) * 0.75 : 0, r * 0.35, q ? Math.sin(a) * 0.75 : 0], [r, r * 0.8, r], 7, 0.1, true)); } return tree([], [], crown(L, { lo: 0.7, hi: 1.12 })); };

  // By the lake (lake.js). A Scots pine: a tall bare stem, orange above, a few flat pads high up, all to one side or the other.
  const scots = () => { const H = r2(14.5, 18), b = r2(-0.7, 0.7), W = [limb([[0, -0.8, 0, 0.42], [b * 0.3, H * 0.4, 0, 0.29]], 0x7d6a5c, 6), limb([[b * 0.3, H * 0.4, 0, 0.29], [b, H * 0.72, 0.2, 0.22], [b * 0.7, H * 0.95, 0, 0.08]], 0xb8744a, 6)], L = [], a0 = R() * 6.28;
    for (let q = 0; q < 6; q++) { const a = a0 + q * 2.2, y = H * (0.66 + 0.055 * q), o = r2(1.5, 3) * (1 - q * 0.08), x = b + Math.cos(a) * o, z = Math.sin(a) * o; W.push(limb([[b * 0.9, y - 1.1, 0, 0.12], [x, y, z, 0.05]], 0xb8744a, 4)); L.push(lobe([x, y + 0.5, z], [r2(1.8, 2.5), r2(0.75, 1), r2(1.8, 2.5)], 6, 0.3)); }
    L.push(lobe([b * 0.7, H + 0.2, 0], [2.3, 1.2, 2.2], 7, 0.28)); return tree(W, [], crown(L, { lo: 0.66, hi: 1.14 })); };
  // A birch: a thin white stem or two, a light narrow crown hanging at its ends.
  const birch = (k) => { const W = [], L = [], n = k % 3 ? 1 : 2; for (let e = 0; e < n; e++) { const H = r2(9, 12), s = n > 1 ? (e ? 1 : -1) : 0, tip = s * 1.9 + r2(-0.5, 0.5), z0 = r2(-0.3, 0.3); W.push(limb([[s * 0.25, -0.6, 0, 0.17], [s * 0.8, H * 0.4, z0, 0.12], [tip, H * 0.95, z0, 0.03]], 0xdcd8cc, 5));
      for (const [y, o, r] of [[0.42, 1, 1.25], [0.56, 1.25, 1.5], [0.7, 0.9, 1.45], [0.84, 0.45, 1.15], [0.97, 0, 0.8]]) for (let q = 0; q < (o > 0.6 ? 2 : 1); q++) { const a = R() * 6.28 + q * 3.1, x = s * 0.8 + (tip - s * 0.8) * y + Math.cos(a) * o, z = z0 + Math.sin(a) * o; L.push(lobe([x, H * y, z], [r * 0.95, r * 1.25, r * 0.95], 5, 0.36)); if (q === 0) W.push(fan([tip * y * 0.8, H * y - 0.8, z0], [x, H * y, z], [r, r * 1.2, r], 5, 0x7a6660)); } }
    return tree(W, crown(L, { lo: 0.78, hi: 1.12 })); };
  // A larch: a spire of drooping tiers that goes gold and then bare.
  const larch = () => { const H = r2(15, 19), W = [limb([[0, -0.8, 0, 0.34], [0, H * 0.5, 0, 0.2], [0, H, 0, 0.03]], 0x7a6455, 6)], L = []; for (let q = 0; q < 8; q++) { const t = 0.17 + q * 0.105, r = (1 - t) * 3.3 + 0.3; L.push(lobe([r2(-0.3, 0.3), H * t, r2(-0.3, 0.3)], [r, 1.5 + 0.9 * (1 - t), r], 6, 0.62)); if (q < 6 && q % 2) { const a = R() * 6.28; L.push(lobe([Math.cos(a) * r * 0.62, H * t - 0.3, Math.sin(a) * r * 0.62], [r * 0.6, 1.1, r * 0.6], 5, 0.5)); } W.push(fan([0, H * t, 0], [0, H * t, 0], [r, 0.7, r], 6, 0x7a6455)); } L.push(lobe([0, H * 0.99, 0], [0.4, 1.1, 0.4], 4)); return tree(W, crown(L, { lo: 0.72, hi: 1.12 })); };

  // The Riviera (redcoast.js). An umbrella pine: bare for more than half its height, limbs fanned like the ribs, one flat dome over them.
  const umbrella = () => { const H = r2(12.5, 16), b = r2(-0.9, 0.9), f = H * r2(0.5, 0.58), W = [limb([[0, -0.8, 0, 0.42], [b * 0.35, H * 0.28, 0.1, 0.31], [b, f, 0, 0.25]], 0x9a6a50, 6)], L = [], a0 = R() * 6.28, w = r2(4.1, 5);
    for (let q = 0; q < 6; q++) { const a = a0 + q * 1.047 + r2(-0.2, 0.2), o = w * r2(0.6, 0.74), y = H * r2(0.83, 0.87), x = b + Math.cos(a) * o, z = Math.sin(a) * o; W.push(limb([[b, f - 0.2, 0, 0.17], [b + Math.cos(a) * o * 0.45, mix(f, y, 0.55), Math.sin(a) * o * 0.45, 0.11], [x, y, z, 0.04]], 0x8d6049, 4)); L.push(lobe([x, y + 0.2, z], [w * 0.52, r2(1, 1.3), w * 0.52], 7, 0.22)); }
    L.push(lobe([b, H * 0.92, 0], [w * 0.72, 1.7, w * 0.72], 8, 0.16)); return tree(W, [], crown(L, { lo: 0.58, hi: 1.16 })); };
  // The slopes' pine: leaning, open, clumps at the ends of its limbs.
  const aleppo = () => { const H = r2(9, 13), b = r2(-1.4, 1.4), W = [limb([[0, -0.8, 0, 0.32], [b * 0.4, H * 0.42, 0.1, 0.22], [b, H * 0.9, 0, 0.06]], 0x8a6552, 5)], L = [], a0 = R() * 6.28;
    for (let q = 0; q < 7; q++) { const t = 0.42 + q * 0.075, a = a0 + q * 2.3, o = (1.25 - t) * r2(2.6, 3.8), x = b * t + Math.cos(a) * o, z = Math.sin(a) * o, r = r2(1.3, 1.9); if (q % 2 === 0) W.push(limb([[b * t, H * t - 0.6, 0, 0.1], [x, H * t + 0.5, z, 0.04]], 0x8a6552, 3)); L.push(lobe([x, H * t + 0.8, z], [r, r * 0.66, r], 6, 0.3)); }
    L.push(lobe([b, H * 0.97, 0], [1.9, 1.4, 1.9], 6, 0.26)); return tree(W, [], crown(L, { lo: 0.62, hi: 1.12 })); };
  // A cypress: one dark flame, widest a third of the way up, its sides in upright flutes that end at different heights.
  const cypress = () => { const H = r2(9.5, 12.5), N = 7, G = [], P = [[0.05, 0.34], [0.14, 0.78], [0.32, 1], [0.55, 0.84], [0.76, 0.52], [0.91, 0.2]], t0 = R() * 6.28, w = r2(0.92, 1.08), f = Array.from({ length: N }, () => r2(-0.035, 0.035)), ring = P.map(([y, q], n) => Array.from({ length: N }, (_, k) => { const a = t0 + ((k + (n % 2) * 0.35) / N) * 6.283, e = w * q * (k % 2 ? 0.8 : 1.08) * r2(0.92, 1.08); return [Math.cos(a) * e, H * (y + f[k] * (n ? 1 : 0)), Math.sin(a) * e]; })), tip = [r2(-0.08, 0.08), H, 0], mid = [0, H * 0.4, 0];
    const add = (a, b, c, s) => { const u = [0, 1, 2].map((n) => b[n] - a[n]), v = [0, 1, 2].map((n) => c[n] - a[n]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], o = n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]); G.push({ v: o < 0 ? [...a, ...c, ...b] : [...a, ...b, ...c], s }); };
    for (let n = 0; n + 1 < ring.length; n++) for (let k = 0; k < N; k++) { const g = (k + 1) % N, s = (0.8 + 0.055 * n) * (k % 2 ? 0.86 : 1.08) * r2(0.95, 1.05); add(ring[n][k], ring[n][g], ring[n + 1][k], s); add(ring[n][g], ring[n + 1][g], ring[n + 1][k], s * 1.03); }
    for (let k = 0; k < N; k++) { add(ring.at(-1)[k], ring.at(-1)[(k + 1) % N], tip, 1.12); add(ring[0][k], ring[0][(k + 1) % N], [0, H * 0.04, 0], 0.6); }
    return tree([limb([[0, -0.7, 0, 0.2], [0, H * 0.1, 0, 0.15]], 0x7a6455, 5)], [], G); };
  // A date palm: a stout ringed stem, fronds arched all round, each a folded blade.
  const palm = () => { const H = r2(5.5, 8), b = r2(-0.3, 0.3), W = [limb([[0, -0.6, 0, 0.42], [0, 0.4, 0, 0.31], [b * 0.5, H * 0.5, 0, 0.26], [b, H, 0, 0.32], [b, H + 0.5, 0, 0.12]], 0x9b7a5c, 7)], G = [];
    for (let q = 0; q < 17; q++) { const a = q * 2.4 + r2(-0.15, 0.15), up = 1.25 - (q / 17) * 1.35, l = r2(2.9, 3.6), cx = Math.cos(a), cz = Math.sin(a), P = [0, 0.34, 0.68, 1].map((t) => [b + cx * l * t * (1 - 0.18 * t), H + 0.35 + up * l * t * 0.75 - 1.9 * t * t, cz * l * t * (1 - 0.18 * t), [0.1, 0.42, 0.36, 0.02][Math.round(t * 3)]]);
      for (let k = 0; k < 3; k++) { const A = P[k], B2 = P[k + 1], e = (p, g) => [p[0] - g * cz * p[3], p[1] - 0.34 * p[3] * 1.4, p[2] + g * cx * p[3]], under = [A[0], A[1] - 5, A[2]]; for (const g of [1, -1]) for (const t of [[A.slice(0, 3), B2.slice(0, 3), e(B2, g)], [A.slice(0, 3), e(B2, g), e(A, g)]]) G.push({ v: face(...t, under).v, s: (0.78 + 0.3 * (1 - q / 17)) * r2(0.93, 1.08) }); } }
    return tree(W, [], G); };

  // The sea fronts' palms (seafront.js). A date palm: a thick stem, rough with cut stalks, a full ball of fronds.
  const blade = (G, b, H, a, up, l, fall, wide, s) => { const cx = Math.cos(a), cz = Math.sin(a), P = [0, 0.3, 0.64, 1].map((t, n) => [b + cx * l * t * (1 - 0.2 * t), H + up * l * t * 0.8 - fall * t * t, cz * l * t * (1 - 0.2 * t), [0.08, wide, wide * 0.86, 0.02][n]]); for (let k = 0; k < 3; k++) { const A = P[k], B2 = P[k + 1], e = (p, g) => [p[0] - g * cz * p[3], p[1] - 0.42 * p[3], p[2] + g * cx * p[3]], under = [A[0], A[1] - 5, A[2]]; for (const g of [1, -1]) for (const t of [[A.slice(0, 3), B2.slice(0, 3), e(B2, g)], [A.slice(0, 3), e(B2, g), e(A, g)]]) G.push({ v: face(...t, under).v, s: s * r2(0.93, 1.08) }); } };
  const datepalm = () => { const H = r2(8, 9.6), W = [], G = [], stem = [[0, -0.6, 0, 0.5], [0, 0.2, 0, 0.42]]; for (let y = 0.22; y < H - 0.7; y += 0.62) stem.push([0, y, 0, 0.335], [0, y + 0.6, 0, 0.385]); W.push(limb(stem, 0x997c5e, 7)); W.push(limb([[0, H - 0.9, 0, 0.42], [0, H, 0, 0.72], [0, H + 0.7, 0, 0.3]], 0xa98d5c, 7));
    for (let q = 0; q < 46; q++) { const f = q / 46; blade(G, 0, H + 0.4, q * 2.4 + r2(-0.14, 0.14), 1.7 - f * 2.0, r2(3.7, 4.5), 2.5 - 0.5 * f, r2(0.2, 0.27), 0.7 + 0.46 * (1 - f)); } return tree(W, [], G); };
  // A fan palm: tall and thin, a small round head of fans, a skirt of dead ones under it.
  const fanpalm = () => { const H = r2(11.5, 15), b = r2(-0.5, 0.5), W = [limb([[0, -0.6, 0, 0.36], [0, 0.6, 0, 0.27], [b * 0.4, H * 0.5, 0, 0.19], [b, H - 1.1, 0, 0.18]], 0x9a8468, 6), limb([[b, H - 2.3, 0, 0.24], [b, H - 1.0, 0, 0.5], [b, H - 0.2, 0, 0.3]], 0xa98c62, 7)], G = [];
    for (let q = 0; q < 26; q++) { const f = q / 26, a = q * 2.4 + r2(-0.15, 0.15), up = 1.3 - f * 1.75, cx = Math.cos(a), cz = Math.sin(a), l = r2(1.0, 1.45), c = [b + cx * l * Math.cos(up), H + l * Math.sin(up), cz * l * Math.cos(up)], d = [cx * Math.cos(up), Math.sin(up), cz * Math.cos(up)], s = [-cz, 0, cx], R2 = r2(1.05, 1.4), tone = 0.72 + 0.4 * (1 - f), under = [b, H - 6, 0];
      W.push(limb([[b, H - 0.3, 0, 0.05], [...c, 0.03]], 0x7f8f4c, 3)); const rim = [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map((t, k) => { const w = R2 * (k % 5 ? 1 : 0.82), x = Math.sin(t) * w, z = Math.cos(t) * w; return [c[0] + s[0] * x + d[0] * z, c[1] + d[1] * z - 0.16 * Math.abs(x) - 0.12 * z * z, c[2] + s[2] * x + d[2] * z]; }); for (let k = 0; k < 5; k++) G.push({ v: face(c, rim[k], rim[k + 1], under).v, s: tone * (k & 1 ? 0.9 : 1.05) }); }
    return tree(W, [], G); };

  // An olive on its terrace (perche.js): a foot spread into the ground, a short stem split low, limbs going up and out, a ragged crown that is silver
  // on top and dark underneath.
  const olive = () => { const H = r2(4.6, 6), f = r2(0.9, 1.5), lean = r2(-0.35, 0.35), W = [limb([[0, -0.5, 0, 0.62], [0, 0.1, 0, 0.44], [lean * 0.5, f * 0.6, 0.05, 0.29], [lean, f, 0, 0.33]], 0x7b6d5e, 7)], L = [], a0 = R() * 6.28, n = 3 + Math.floor(R() * 2);
    for (let q = 0; q < n; q++) { const a = a0 + (q * 6.283) / n + r2(-0.3, 0.3), o = r2(1.15, 1.6), y = H * r2(0.6, 0.72), x = lean + Math.cos(a) * o, z = Math.sin(a) * o; W.push(limb([[lean, f - 0.15, 0, 0.2], [lean + Math.cos(a) * o * 0.5, mix(f, y, 0.5), Math.sin(a) * o * 0.5, 0.12], [x, y, z, 0.05]], 0x746655, 4)); L.push(lobe([x * 1.12, y + 0.15, z * 1.12], [r2(1.05, 1.35), r2(0.9, 1.15), r2(1.05, 1.35)], 6, 0.46)); const b = a + 0.9; L.push(lobe([lean + Math.cos(b) * o * 0.95, y + r2(0.35, 0.9), Math.sin(b) * o * 0.95], [0.85, 0.85, 0.85], 5, 0.5)); }
    L.push(lobe([lean, H * 0.88, 0], [1.25, 1.05, 1.25], 6, 0.44)); return tree(W, [], crown(L, { lo: 0.55, hi: 1.2 })); };
  // The olive hills' (olives.js). A tended one: a low wide dome on a stub as thick as it is tall, flared at the foot; flat clumps with sky between them, its skirt waist high.
  const grove1 = (wide, H, f, girth, { clumps = 6, size = 1.25, flatY = 0.68, top = 2, open = 0.5 } = {}) => { const W = [limb([[0, -0.5, 0, girth * 1.55], [0, 0.12, 0, girth * 1.12], [r2(-0.12, 0.12), f * 0.55, r2(-0.12, 0.12), girth * 0.78], [r2(-0.16, 0.16), f, r2(-0.16, 0.16), girth * 0.9]], 0x8a7a6c, 6, [1, 0, 0])], L = [], a0 = R() * 6.28, n = 3 + Math.floor(R() * 2);
    for (let q = 0; q < n; q++) { const a = a0 + (q * 6.283) / n + r2(-0.25, 0.25), o = wide * r2(0.5, 0.62); W.push(limb([[0, f - 0.2, 0, girth * 0.5], [Math.cos(a) * o * 0.45, mix(f, H * 0.62, 0.5), Math.sin(a) * o * 0.45, girth * 0.34], [Math.cos(a) * o, H * 0.62, Math.sin(a) * o, 0.05]], 0x7f7062, 4, [-Math.sin(a), 0, Math.cos(a)])); }
    for (let q = 0; q < clumps; q++) { const a = a0 + (q * 6.283) / clumps + r2(-0.22, 0.22), o = wide * r2(0.6, 0.72), z = size * r2(0.82, 1.2), y = H * r2(0.46, 0.6); L.push(lobe([Math.cos(a) * o, y, Math.sin(a) * o], [z, z * flatY, z], 6, 0.42)); if (R() < open) { const b = a + 0.5, e = wide * r2(0.74, 0.92), t = size * r2(0.42, 0.6); L.push(lobe([Math.cos(b) * e, y - r2(0.1, 0.5), Math.sin(b) * e], [t, t * 0.8, t], 5, 0.5)); } }
    for (let q = 0; q < top; q++) { const a = a0 + q * 2.6 + 1, o = top > 1 ? wide * 0.3 : 0, z = size * r2(0.95, 1.2); L.push(lobe([Math.cos(a) * o, H * r2(0.76, 0.84), Math.sin(a) * o], [z, z * flatY, z], 6, 0.38)); } return tree(W, [], crown(L, { lo: 0.76, hi: 1.12 })); };
  const olivePruned = () => grove1(r2(2.5, 3.1), r2(4.2, 5.2), r2(0.8, 1.15), r2(0.4, 0.58), { clumps: 6 + Math.floor(R() * 2) }), oliveOpen = () => grove1(r2(2.1, 2.7), r2(5.2, 6.4), r2(1.1, 1.6), r2(0.36, 0.5), { clumps: 5, size: 1.05, flatY: 0.95, top: 3, open: 0.8 }), oliveYoung = () => grove1(r2(1.1, 1.5), r2(2.8, 3.5), r2(0.8, 1.1), 0.13, { clumps: 4, size: 0.8, flatY: 0.85, top: 1, open: 0.3 });
  // One never cut back: two or three stems from one foot, leaning apart, a tall ragged crown.
  const oliveTall = () => { const H = r2(9, 11.5), a0 = R() * 6.28, W = [limb([[0, -0.6, 0, 0.95], [0, 0.35, 0, 0.72], [0, 0.9, 0, 0.5]], 0x8b8272, 7)], L = [], n = 2 + Math.floor(R() * 2); for (let q = 0; q < n; q++) { const a = a0 + (q * 6.283) / n, o = r2(1.2, 2), x = Math.cos(a), z = Math.sin(a), t = H * r2(0.84, 1); W.push(limb([[x * 0.2, 0.4, z * 0.2, 0.36], [x * o * 0.35, t * 0.28, z * o * 0.35, 0.24], [x * o * 0.9, t * 0.55, z * o * 0.9, 0.17], [x * o * 1.15, t * 0.85, z * o * 1.15, 0.05]], 0x8b8272, 5, [-z, 0, x])); for (let k = 0; k < 5; k++) { const u = mix(0.48, 0.96, k / 4), b = a + k * 2.4, e = r2(0.7, 1.4) * (1.25 - 0.6 * u), s = r2(1.05, 1.5) * (1.2 - 0.4 * u); L.push(lobe([x * o * 1.1 + Math.cos(b) * e, t * u, z * o * 1.1 + Math.sin(b) * e], [s, s * 0.82, s], 6, 0.44)); } } return tree(W, [], crown(L, { lo: 0.54, hi: 1.16 })); };

  // The forest pass's silver firs (firpass.js). An old one: a bare grey pole for a third of its height or more, then flat plates of branches with sky
  // between them, each its own reach, the last as broad as the one below: a blunt top. At the wood's edge the plates go down nearly to the ground.
  const fir = (H, low, wide, lean = 0.3) => { const b = [r2(-lean, lean), r2(-lean, lean)], X = (y) => [b[0] * (y / H) ** 1.5, b[1] * (y / H) ** 1.5], W = [limb([[0, -0.9, 0, 0.56], [0, 0.5, 0, 0.4], [...[X(H * 0.4)].flatMap(([x, z]) => [x, H * 0.4, z]), 0.32], [...[X(H * 0.75)].flatMap(([x, z]) => [x, H * 0.75, z]), 0.17], [X(H)[0], H - 0.7, X(H)[1], 0.05]], 0xa59d90, 6)], G = [];
    const N = Math.max(6, Math.round((H * (1 - low)) / 1.75)), n = 8; let turn = R() * 6.28;
    for (let k = 0; k < N; k++) { const u = k / (N - 1), y = H * mix(low, 0.955, u) + (k && k < N - 1 ? r2(-0.35, 0.35) : 0), w = wide * (k === N - 1 ? 0.4 : (0.72 + 0.42 * Math.sin(Math.PI * clamp(u * 0.9 + 0.12))) * (1 - 0.56 * u ** 2.4)) * r2(0.8, 1.16), [x, z] = X(y), o = [x + r2(-0.22, 0.22) * w * 0.5, z + r2(-0.22, 0.22) * w * 0.5], s = mix(0.78, 1.14, u), sag = r2(0.12, 0.26) * w, th = k === N - 1 ? 1.1 : mix(1.25, 0.8, u); turn += 0.5 + R();
      const ring = Array.from({ length: n }, (_, j) => { const a = turn + ((j + r2(-0.2, 0.2)) / n) * 6.283, q = w * (j % 2 ? r2(0.5, 0.66) : r2(0.88, 1.18)); return [o[0] + Math.cos(a) * q, y - (j % 2 ? sag * 0.35 : sag), o[1] + Math.sin(a) * q]; }), tip = [x, y + th, z], in_ = [x, y - 0.1, z], c = [x, y + th * 0.3, z];
      for (let j = 0; j < n; j++) { const a = ring[j], d = ring[(j + 1) % n]; G.push({ v: face(a, d, tip, [c[0], c[1] - 1.5, c[2]]).v, s: s * r2(0.9, 1.1) }, { v: face(a, d, in_, [c[0], c[1] + 2, c[2]]).v, s: s * 0.6 }); } }
    for (let k = 0; k < 7; k++) { const y = r2(H * low * 0.35, H * low + 0.5), a = R() * 6.28, l = r2(0.7, 1.7), C = new THREE.Color(0x8d8477), [x, z] = X(y), A = [x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2], B = [x + Math.cos(a) * l, y - 0.25, z + Math.sin(a) * l]; W[0].push({ v: [...A, ...B, A[0], y - 0.12, A[2]], c: [C.r, C.g, C.b] }); } // (dead branches)
    return tree(W, [], G); };
  // From farther in: a pole and three rough tiers.
  const firIn = () => { const H = r2(22, 27), low = r2(0.42, 0.55), W = [limb([[0, -0.9, 0, 0.42], [0, H * 0.5, 0, 0.27], [0, H * 0.9, 0, 0.07]], 0x9b9386, 4)], G = [], n = 6; let t = R() * 6.28;
    for (let k = 0; k < 4; k++) { const u = k / 3, y = H * mix(low, 0.86, u), w = 3.1 * (1 - 0.5 * u ** 1.6) * r2(0.88, 1.12), top = y + mix(3.6, 2.6, u), s = mix(0.72, 1.1, u), ring = Array.from({ length: n }, (_, j) => { const a = t + ((j + r2(-0.2, 0.2)) / n) * 6.283, q = w * (j % 2 ? 0.68 : r2(0.95, 1.12)); return [Math.cos(a) * q, y - (j % 2 ? 0.1 : 0.6), Math.sin(a) * q]; }); t += 0.7; for (let j = 0; j < n; j++) { const a = ring[j], d = ring[(j + 1) % n]; G.push({ v: face(a, d, [0, top, 0], [0, y + 0.6, 0]).v, s: s * r2(0.9, 1.1) }, { v: face(a, d, [0, y + 0.3, 0], [0, y + 1.6, 0]).v, s: s * 0.6 }); } }
    return tree(W, [], G); };
  // A young one: a cone down to the ground, its tiers close, its tips bright.
  const youngFir = () => { const H = r2(5.2, 8), W = [limb([[0, -0.6, 0, 0.13], [0, H * 0.6, 0, 0.07], [0, H, 0, 0.02]], 0x9b8f7e, 4)], G = [], N = 7, n = 7; let t = R() * 6.28; for (let k = 0; k < N; k++) { const u = k / (N - 1), y = H * mix(0.07, 0.84, u), w = H * 0.27 * (1 - u * 0.84) * r2(0.88, 1.14), top = Math.min(H + 0.25, y + H * mix(0.24, 0.17, u)), s = mix(0.72, 1.16, u), ring = Array.from({ length: n }, (_, j) => { const a = t + ((j + r2(-0.2, 0.2)) / n) * 6.283, q = w * (j % 2 ? 0.66 : r2(0.95, 1.16)); return [Math.cos(a) * q, y - (j % 2 ? 0 : 0.14 * w), Math.sin(a) * q]; }); t += 0.9; for (let j = 0; j < n; j++) { const a = ring[j], d = ring[(j + 1) % n]; G.push({ v: face(a, d, [0, top, 0], [0, y + 0.2, 0]).v, s: s * r2(0.92, 1.1) * (j % 2 ? 1 : 1.06) }, { v: face(a, d, [0, y + 0.15, 0], [0, y + 1.2, 0]).v, s: s * 0.6 }); } } return tree(W, [], G); };

  // The vineyards' (vines.js). An avenue plane: a stem a metre thick, its bark in patches, a fist of old cuts at 4.7 m, two limbs out over the road (+x), the others up and
  // back; two rows of them make a roof, its lowest leaves more than 7 m over the road.
  const avenue = () => { const H = r2(18, 21), PATCH = [0xd9d3b4, 0xc4c29c, 0xa9a886, 0xe6e0c8, 0xb7b08c].map((c) => new THREE.Color(c)), bark = (F) => { for (let k = 0; k < F.length; k += 2) { const c = PATCH[Math.floor(R() * 4.99)], e = 0.94 + 0.1 * R(); for (const f of [F[k], F[k + 1]]) f.c = [c.r * e, c.g * e, c.b * e]; } return F; }, b = r2(-0.15, 0.15), L = [];
    const W = [bark(limb([[0, -0.6, 0, 0.86], [0, 0.12, 0, 0.66], [0.02, 0.9, b * 0.3, 0.5], [0.05, 2.3, b * 0.6, 0.47], [0.08, 3.7, b, 0.46], [0.1, 4.7, b, 0.6], [0.1, 5.2, b, 0.3]], 0xffffff, 8))], go = (P, n = 5) => W.push(bark(limb(P, 0xffffff, n)));
    for (const g of [-1, 1]) { const z = g * r2(1.3, 1.9), y = H * r2(0.56, 0.6); go([[0.25, 4.6, b + g * 0.2, 0.3], [1.5, 7.2, z * 0.5, 0.23], [3.4, y, z, 0.15], [5.6, H * 0.68, z * 1.3, 0.06]]); L.push(lobe([5.3, H * 0.665, z * 1.35], [r2(2.3, 2.7), r2(1.7, 2), 2.5], 7, 0.26), lobe([2.6, H * 0.74, z * 1.5], [2.7, 2.3, 2.6], 7, 0.24)); }
    for (const [x, z] of [[-1.5, 1.6], [-1.3, -1.8], [0.3, 0.2]]) { const t = H * r2(0.74, 0.8); go([[x * 0.1, 4.6, b + z * 0.1, 0.29], [x * 0.6, 7.6, z * 0.6, 0.21], [x, t * 0.8, z, 0.14], [x * 1.2, t, z * 1.15, 0.05]]); }
    for (const [x, y, z, r] of [[-2.1, 0.58, 2.1, 2.3], [-2, 0.56, -2.3, 2.3], [-2.4, 0.72, 0.2, 2.5], [0.2, 0.79, 2.1, 2.5], [0.1, 0.78, -2.2, 2.5], [0.5, 0.89, 0, 2.5]]) { const q = r * r2(0.92, 1.1); L.push(lobe([x, H * y, z], [q, q * 0.84, q], 7, 0.25)); }
    for (const g of [-1, 1]) L.push(lobe([r2(1, 1.8), H * 0.63, g * 3.5], [1.8, 1.5, 1.6], 6, 0.3)); tufts(L, 7, 1.0, 7.9); return tree(W, crown(L, { lo: 0.6, hi: 1.14 })); };
  // A bush vine: a black crooked stump, its arms like a candlestick's, and two or three heaps of leaves on them that come down near the ground.
  const vinebush = () => { const a0 = R() * 6.28, H = r2(0.42, 0.56), lean = r2(-0.09, 0.09), n = 3 + Math.floor(R() * 2), BK = 0x54433a, W = [limb([[0, -0.15, 0, 0.12], [lean * 0.4, H * 0.5, 0.02, 0.085], [lean, H, 0, 0.12]], BK, 5)], L = []; for (let q = 0; q < n; q++) { const a = a0 + (q * 6.283) / n + r2(-0.3, 0.3), o = r2(0.24, 0.34), x = lean + Math.cos(a) * o, z = Math.sin(a) * o, y = H + r2(0.14, 0.26); W.push(limb([[lean, H - 0.04, 0, 0.06], [x * 0.8, H + 0.04, z * 0.8, 0.045], [x, y, z, 0.03]], BK, 3)); } const m = 2 + Math.floor(R() * 1.6); for (let q = 0; q < m; q++) { const a = a0 + (q * 6.283) / m, o = r2(0.2, 0.3), r = r2(0.44, 0.54); L.push(lobe([lean + Math.cos(a) * o, H + 0.3 + r2(-0.08, 0.1), Math.sin(a) * o], [r, r * 0.82, r], 5, 0.4)); } return tree(W, crown(L, { lo: 0.72, hi: 1.14 })); };

  return {
    yew: many(3, yew), niwaki: many(4, niwaki), dome: many(6, domes),
    wall: many(6, wall), vase: many(4, vase), layered: many(4, layered), plain: many(5, plain),
    cherry: many(4, () => cherry(true)), smallCherry: many(3, () => cherry(false)), wildCherry: many(3, wildCherry),
    cedar: many(5, () => cedar(15.5 + R() * 1.5, 7.6 + R(), 1.75)), edgeCedar: many(4, () => cedar(15.5 + R() * 1.5, 7.2 + R(), 1.8, 2.4)), youngCedar: many(3, () => cedar(6.2 + R(), 0.9, 1.45)), giant: many(2, giant),
    oak: many(4, oak), plane: many(4, plane), thorn: many(4, thorn),
    ledge: many(5, ledge), beech: many(5, beech), beechFar: many(5, beechFar), pollard: many(2, pollard), arch: many(6, arch), scots: many(4, scots), birch: many(6, birch), larch: many(3, larch), plainFar: many(5, plainFar), beechOver: many(5, beechOver), umbrella: many(5, umbrella), aleppo: many(6, aleppo), cypress: many(3, cypress), palm: many(4, palm), datepalm: many(4, datepalm), fanpalm: many(4, fanpalm), olive: many(6, olive), fir: many(5, () => fir(r2(23.5, 28), r2(0.36, 0.5), r2(2.9, 3.4))), edgeFir: many(5, () => fir(r2(21, 26), r2(0.12, 0.26), r2(3.3, 3.9))), firIn: many(4, firIn), youngFir: many(4, youngFir), olivePruned: many(7, olivePruned), oliveOpen: many(5, oliveOpen), oliveYoung: many(4, oliveYoung), oliveTall: many(4, oliveTall), avenue: many(5, avenue), vinebush: many(7, vinebush), // (last, so that nothing drawn before it changes)
  };
}
// Facets into flat arrays: { wood: { v, c }, leaves: { v, s, d }, green: { v, s } }.
function pack({ wood, leaves, green }) {
  const flat = (F, k) => Float32Array.from(F.flatMap((f) => f[k]));
  return { wood: { v: flat(wood, 'v'), c: flat(wood, 'c') }, leaves: { v: flat(leaves, 'v'), s: flat(leaves, 's'), d: flat(leaves, 'd') }, green: { v: flat(green, 'v'), s: flat(green, 's') } };
}

// Leaves seen from behind too (item 154): through a gap autumn leaves in a crown, or up under one with no floor, its own
// shaded inside shows, never the sky. So no leaf or twig needs a second facet for its back.
export function hollow(mat, inside = 0.6) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.call(mat) ?? '';
  mat.side = THREE.DoubleSide; mat.shadowSide = THREE.BackSide; // (shadows as before)
  mat.onBeforeCompile = (sh, r) => { prev?.call(mat, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `if (!gl_FrontFacing) outgoingLight *= ${inside.toFixed(2)};\n#include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => key + '|hollow' + inside;
  return mat;
}

export function createTrees({ toon, addSeason, CL }) {
  let shapes = null; const CLEAR = 4.7; // (m kept clear over a carriageway: 4.5 by Japan's road structure order, a little more for the camber)
  const C = new THREE.Color();
  // Leaves that go: each facet has its own time (drop, 0..1); one that is gone shrinks to a point, in the shadow too.
  const drops = (mat) => {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.call(mat) ?? '';
    mat.onBeforeCompile = (sh, r) => {
      prev?.call(mat, sh, r); sh.uniforms.uSeason = CL.uSeason;
      sh.vertexShader = 'attribute float drop; uniform vec4 uSeason;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  if (drop < uSeason.z * 0.16 + uSeason.w * 0.985) transformed = vec3(0.0);');
      if (!sh.fragmentShader.includes('uniform vec4 uSeason')) sh.fragmentShader = 'uniform vec4 uSeason;\n' + sh.fragmentShader;
    };
    mat.customProgramCacheKey = () => key + '|drops';
    return mat;
  };
  const ever = hollow(addSeason(toon({ vertexColors: true }), 'evergreen'), 0.7), leaf = hollow(drops(addSeason(toon({ vertexColors: true }))));
  for (const m of [ever, leaf]) { m.userData.outlineParameters = { visible: false }; m.defines.INKED = 4; } // (4: the shade struck in full: cars/kit/materials.js)
  const depth = drops(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));

  // trim(P, k, ax, az): moves the point at P[k] of a tree standing at [ax, az] out of the room kept clear over a road (only asked under CLEAR).
  function grove(trim = null) {
    shapes ??= kit();
    const E = { pos: [], rgb: [], an: [] }, L = { pos: [], rgb: [], an: [], drop: [] };
    const nudge = (r, b, mh) => { if (!(mh >= 0)) return r; let e = r * 37 + b * 11 - mh; e -= Math.round(e); r -= e / 37; return r < 0 ? r + 1 / 37 : r; }; // (one autumn colour to a tree: mountain.js)
    function put(kind, q, x, y, z, yaw, s, sy, hex, mh = -1, bark = 1) {
      const set = shapes[kind], S = set[Math.min(set.length - 1, Math.floor(q * set.length))], c = Math.cos(yaw), n = Math.sin(yaw);
      const verts = (v, out) => { for (let k = 0; k < v.length; k += 3) { const a = v[k] * s, b = v[k + 2] * s; out.pos.push(x + a * c + b * n, y + v[k + 1] * sy, z - a * n + b * c); out.an.push(x, z); } };
      if (bark) verts(S.wood.v, E); if (bark) for (let k = 0; k < S.wood.c.length; k += 3) { const r = S.wood.c[k] * bark, g = S.wood.c[k + 1] * bark, b = S.wood.c[k + 2] * bark; E.rgb.push(r, g, b, r, g, b, r, g, b); }
      C.set(hex); verts(S.green.v, E); for (const e of S.green.s) { const r = C.r * e, g = C.g * e, b = C.b * e; E.rgb.push(r, g, b, r, g, b, r, g, b); }
      verts(S.leaves.v, L); for (let k = 0; k < S.leaves.s.length; k++) { const e = S.leaves.s[k], b = C.b * e, g = C.g * e, r = nudge(C.r * e, b, mh), d = S.leaves.d[k]; L.rgb.push(r, g, b, r, g, b, r, g, b); L.drop.push(d, d, d); }
    }
    // A facet of the evergreen list; anchored at [ax, az].
    const tri = (a, b, c, r, g, bl, ax, az) => { E.pos.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { E.rgb.push(r, g, bl); E.an.push(ax, az); } };
    // One of the falling leaves' list: a colour, its shade, where it is anchored, when it goes (0..1), its autumn colour.
    const one = (a, b, c, hex, k, ax, az, drop, mh = -1) => { C.set(hex); const g = C.g * k, bl = C.b * k, r = nudge(C.r * k, bl, mh); L.pos.push(...a, ...b, ...c); for (let n = 0; n < 3; n++) { L.rgb.push(r, g, bl); L.an.push(ax, az); L.drop.push(drop); } };
    // A bamboo: foot, height, which way it bows (unit x, z) and how far, radius, colours; front: more of it.
    function culm(x, y, z, H, dx, dz, bow, w, hex, plume, h, front) {
      C.set(hex); const cr = C.r, cg = C.g, cb = C.b, N = front ? 4 : 3, P = [[x, y - 0.5, z, w], [x + dx * bow * 0.12, y + H * 0.42, z + dz * bow * 0.12, w * 0.9], [x + dx * bow * 0.55, y + H * 0.86, z + dz * bow * 0.55, w * 0.35]];
      const v = (p, k) => { const a = (k / N) * 6.283 + 0.4; return [p[0] + Math.cos(a) * p[3], p[1], p[2] + Math.sin(a) * p[3]]; };
      for (let q = 0; q < 2; q++) for (let k = 0; k < N; k++) { const e = 0.86 + 0.22 * h(20 + k), a = v(P[q], k), b = v(P[q], k + 1), c = v(P[q + 1], k), d = v(P[q + 1], k + 1); tri(a, c, b, cr * e, cg * e, cb * e, x, z); tri(b, c, d, cr * e, cg * e, cb * e, x, z); }
      if (front) for (let q = 0; q < 4; q++) { // (joints: a pale ring)
        const f = 0.12 + q * 0.2 + 0.05 * h(30 + q), p = [mix(P[0][0], P[1][0], f), mix(P[0][1], P[1][1], f), mix(P[0][2], P[1][2], f), w * 1.12], r = [p[0], p[1] + 0.045, p[2], w * 1.12];
        for (let k = 0; k < N; k++) { const a = v(p, k), b = v(p, k + 1), c = v(r, k), d = v(r, k + 1); tri(a, c, b, 0.62, 0.62, 0.5, x, z); tri(b, c, d, 0.62, 0.62, 0.5, x, z); }
      }
      if (!plume) return;
      C.set(plume); const pr = C.r, pg = C.g, pb = C.b, n = front ? 5 : 3; // plumes: long soft leaves of facets, their tips bent over
      for (let q = 0; q < n; q++) {
        const t = 0.5 + 0.5 * (q + 0.6 * h(40 + q)) / n, a = Math.atan2(dz, dx) + (q === n - 1 ? 0 : (h(50 + q) - 0.5) * 4.2), l = mix(1.5, 1.9, h(60 + q)) * (q === n - 1 ? 1.15 : 1), cx = Math.cos(a), cz = Math.sin(a);
        const k = t < 0.86 ? (t - 0.42) / 0.44 : 1, B = [mix(P[1][0], P[2][0], k), y + H * Math.min(t, 0.9), mix(P[1][2], P[2][2], k)], e = mix(0.8, 1.12, t), W = l * mix(0.34, 0.46, h(70 + q)), up = q === n - 1 ? 1.1 : 0.55;
        const M = [B[0] + cx * l * 0.5, B[1] + up, B[2] + cz * l * 0.5], T = [B[0] + cx * l * 1.15, B[1] + up * 0.35 - 0.5 * l * (0.5 + 0.5 * h(80 + q)), B[2] + cz * l * 1.15], A = [M[0] - cz * W, M[1] - 0.42, M[2] + cx * W], D = [M[0] + cz * W, M[1] - 0.42, M[2] - cx * W], U = [M[0], M[1] - 0.95, M[2]];
        const f = (a1, b1, c1, s) => tri(a1, b1, c1, pr * s, pg * s, pb * s, x, z);
        f(B, A, M, e); f(B, M, D, e * 1.05); f(M, A, T, e * 0.96); f(M, T, D, e * 1.02); f(B, U, A, e * 0.72); f(B, D, U, e * 0.72); f(U, T, A, e * 0.66); f(U, D, T, e * 0.66);
      }
    }
    // A clipped hedge through sections { p: [x, y, z] its foot, n: [x, z] across it, w: 0..1 its own wobble }: d deep, h high,
    // flat on top with its edges taken off. bloom(k, face) → a colour for a facet in flower, or null. rough: how far from flat.
    const cr = new THREE.Color();
    function hedge(Q, { d = 0.7, h = 0.8, hex, bloom = null, rough = 0.05 }) {
      const base = new THREE.Color(hex), at = (q) => { const r = (q.w - 0.5) * 2 * rough, H = h + r, D = d / 2 + r * 0.4, v = (o, y) => [q.p[0] + q.n[0] * o, q.p[1] + y, q.p[2] + q.n[1] * o]; return [v(-D * 0.86, -0.25), v(-D, H * 0.8), v(-D * 0.7, H), v(D * 0.7, H + r * 0.5), v(D, H * 0.8), v(D * 0.86, -0.25)]; };
      const SH = [0.84, 0.98, 1.2, 0.98, 0.84], put3 = (a, b, c, A, B, D, mid, col, s) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2], n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], f = n[0] * (a[0] - mid[0]) + n[1] * (a[1] - mid[1]) + n[2] * (a[2] - mid[2]) < 0;
        E.pos.push(...a, ...(f ? c : b), ...(f ? b : c)); E.an.push(A.p[0], A.p[2], ...(f ? [D.p[0], D.p[2], B.p[0], B.p[2]] : [B.p[0], B.p[2], D.p[0], D.p[2]])); for (let k = 0; k < 3; k++) E.rgb.push(col.r * s, col.g * s, col.b * s);
      };
      for (let k = 0; k < Q.length - 1; k++) {
        const a = at(Q[k]), b = at(Q[k + 1]), A = Q[k], B = Q[k + 1], mid = [0, 1, 2].map((e) => (A.p[e] + B.p[e]) / 2 + (e === 1 ? h * 0.45 : 0));
        for (let f = 0; f < 5; f++) { const c0 = bloom?.(k, f, 0), c1 = bloom?.(k, f, 1), w = SH[f] * (0.95 + 0.1 * ((Q[k].w * 7 + f * 0.37) % 1)); put3(a[f], a[f + 1], b[f], A, A, B, mid, c0 != null ? cr.set(c0) : base, c0 != null ? 1 : w); put3(a[f + 1], b[f + 1], b[f], A, B, B, mid, c1 != null ? cr.set(c1) : base, c1 != null ? 1 : w * 1.04); }
      }
      for (const [q, m] of [[Q[0], Q[1]], [Q.at(-1), Q.at(-2)]]) { const a = at(q), mid = [m.p[0], m.p[1] + h * 0.4, m.p[2]]; for (let k = 1; k < 5; k++) put3(a[0], a[k], a[k + 1], q, q, q, mid, base, 0.9); }
    }
    function mesh(O, mat) {
      if (trim) for (let k = 0, P = O.pos, A = O.an; k < P.length; k += 3) if (P[k + 1] < CLEAR) trim(P, k, A[k / 3 * 2], A[k / 3 * 2 + 1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(O.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(O.rgb, 3)); g.setAttribute('anchor', new THREE.Float32BufferAttribute(O.an, 2));
      if (O.drop) g.setAttribute('drop', new THREE.Float32BufferAttribute(O.drop, 1));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.name = 'trees'; m.castShadow = m.receiveShadow = true; if (O.drop) m.customDepthMaterial = depth;
      return m;
    }
    return { put, culm, hedge, tri, leaf: one, meshes: () => [E.pos.length && mesh(E, ever), L.pos.length && mesh(L, leaf)].filter(Boolean) };
  }
  return { grove, mats: [ever, leaf, depth] };
}
