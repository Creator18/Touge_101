import * as THREE from 'three';
import { rimWorks } from './rimworks.js';

// The canal cut in Greece's olive hills (G9; design/zones/canal-cut.md): a dead-straight slot across the road, from the sea far inland, turquoise water 37 m
// down at its foot, and the steel bridge the road crosses it by.
//
//   const cut = createCut({ elia, moor, … });       elia: olives.js, which leaves its samples [A, B) out (P.slot)
//   cut.build(i0, i1, T)     the two walls (drawn by the chunk the slot begins in)
//   cut.jade(i0, i1, out)    the water over the sea's own, for surf.js
//   cut.plants(i0, i1)       the green line at the water's edge, and what clings to the walls
//   canalWorks(D, elia, cut).bridge(P), rails, fence, lamps, second bridge
//
// The walls are drawn layer by layer: every column along the wall carries the height of each layer, tilted a little, and stepped where a fault goes through.
// x runs inland or to the sea (the slot lies straight across the coast), z along the road. Y: real m above the sea. All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const MARL = [0xeadcb4, 0xe2d0a2, 0xf0e5c8, 0xdfcb9c, 0xe8d6aa], SAND = [0xc9a878, 0xbf9b6c, 0xd2b486], BLUE = [0xc3c7bf, 0xb7bdb8, 0xced0c6], SOIL = [0xc6966c, 0xbb8a62, 0xcfa47a, 0xd0ac84], MASON = [0xbfb8a6, 0xb2ab99, 0xcac3b1];
const BACK = 1.7, FOOT = 1.1, LEAN = Math.tan((12 * Math.PI) / 180); // (the masonry at the water, m up; 78 degrees)

export function createCut({ elia, moorAt, DS, VAL, MTN, SEA, S, HALF, hash, ch }) {
  const key = ch('canalCut'), h = (a, b = 0) => hash(key, a, b), pick = (L, v) => L[Math.min(L.length - 1, Math.floor(v * L.length))];
  const here = (i0, i1) => elia.near(i0 - 64, i1 + 64).filter((P) => P.slot && P.slot[0] >= i0 && P.slot[0] < i1);
  const FAR = [160, 182, 205, 230, 262, 300, 340, 380, 460, 560, 720, 950];
  // The rim at sample i, from the sea to the far end inland: [x, real Y, z].
  function rim(i) {
    const real = (p) => [p[0], elia.real(p), p[2]], out = [], s = S(i), g = elia.roadY(i);
    const V = elia.col(i, VAL).map((c) => real(c[1])), M = elia.col(i, MTN).map((c) => real(c[1])); let e = V.length - 1; while (e > 2 && V[e][1] < 0.2) e--;
    for (let k = Math.min(V.length - 1, e + 1); k >= 0; k--) out.push(V[k]); out.push([s.x, g - 0.5, s.z]); out.push(...M); for (const d of FAR) out.push(real(moorAt(i, d)));
    return out;
  }
  const along = (R, x) => { const up = R.at(-1)[0] > R[0][0]; let k = 1; while (k < R.length - 1 && (up ? R[k][0] < x : R[k][0] > x)) k++; const a = R[k - 1], b = R[k], t = clamp((x - a[0]) / (b[0] - a[0] || 1e-6)); return [x, mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  const plans = new Map();
  function plan(P) {
    let C = plans.get(P); if (C) return C; const [A, B] = P.slot, ra = rim(A), rb = rim(B), x0 = S(A).x, dir = Math.sign(ra.at(-1)[0] - ra[0][0]), q = (n, r = 0) => h(P.st * 131 + n, r);
    const sea = Math.max(...[ra, rb].map((R) => (R[0][0] - x0) * dir)), end = Math.min(...[ra, rb].map((R) => (R.at(-1)[0] - x0) * dir)); // (u: m inland from the road; the sea's side is under 0)
    // faults: the layers step there, and the columns are doubled
    const faults = []; for (let u = -130 + 50 * q(1), n = 0; u < 940; n++, u += 60 + 60 * q(10 + n)) faults.push({ u, lean: 0.5 * (q(50 + n) - 0.5), by: (q(90 + n) < 0.5 ? -1 : 1) * (1 + 2 * q(130 + n)) });
    const shift = (u) => { let y = u * 0.022; for (const f of faults) if (u > f.u) y += f.by; return y; };
    const layers = []; for (let y = -45, n = 0; y < 95; n++) { const thin = n % 2 === 1, t = thin ? 0.45 + 0.5 * q(200 + n) : 1.9 + 2.6 * q(200 + n) ** 1.4; layers.push({ y, t, thin, n }); y += t; }
    plans.set(P, C = { P, A, B, ra, rb, x0, dir, sea, end, faults, shift, layers, q, za: S(A).z, zb: S(B).z }); if (plans.size > 60) plans.delete(plans.keys().next().value); return C;
  }
  // How far in from the rim the wall stands at height Y, on the line u: the soft top laid back, the rock steep, shallow upright ribs all down it.
  const soft = (C, w, u) => 2.3 + 0.9 * C.q(700 + w, Math.floor(u / 9)) + 0.7 * (1 + Math.sin(u / 17 + w * 2)), rib = (C, w, u) => 0.5 * Math.sin(u * 0.19 + w) * Math.sin(u * 0.071 + 2 * w) + 0.45 * (C.q(900 + w, Math.round(u * 2)) - 0.5);
  function inset(C, w, u, Y, top) { const s = soft(C, w, u), y = top - Y, r = rib(C, w, u) * ease(s, s + 5, y) * ease(0, 6, Y); return y < s ? (y / s) * (BACK + s * LEAN) : BACK + y * LEAN + r; } // (the rock's own plane doesn't follow the soft top's depth: its layers stay straight)
  function* build(i0, i1, T) {
    for (const P of here(i0, i1)) { const C = plan(P), { x0, dir, q } = C; yield;
      // u of each column: closer together near the road; two at a fault, one for each side of it
      const U = []; for (let u = C.sea; u < C.end; u += Math.abs(u) < 170 ? 3.4 : Math.abs(u) < 330 ? 7 : 22) { const f = C.faults.find((e) => Math.abs(e.u - u) < 1.9); if (f) { U.push([f.u, -1, f], [f.u, 1, f]); u = f.u; } else U.push([u, 0, null]); } U.push([C.end, 0, null]);
      for (const w of [0, 1]) { const R = w ? C.rb : C.ra, into = Math.sign((w ? C.za - C.zb : C.zb - C.za)) || 1; let c = 0;
        const col = ([u, side]) => { const p = along(R, x0 + dir * u), top = Math.max(0.3, p[1]), sh = C.shift(u + side * 0.01), low = Math.min(FOOT, top), base = top - Math.min(soft(C, w, u), top * 0.6), at = (Y, out = 0) => { const z = p[2] + into * (inset(C, w, u, Y, top) + out); return [p[0], elia.drop(Y, z), z]; }; return { u, top, base, low, sh, at, p, side }; };
        const quad = (a, b, d, e, hex, k) => { const t = new THREE.Color(hex).multiplyScalar(k), M = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, a[2] - into * 30]; T.tri(a, b, e, t, M, -1); T.tri(a, e, d, t.clone().multiplyScalar(0.985), M, -1); };
        let a = col(U[0]); for (let n = 1; n < U.length; n++) { const b = col(U[n]); if (U[n - 1][1] === -1 && U[n][1] === 1) { a = b; continue; } // (the two sides of a fault)
          const id = n * 64 + w * 8192, far = Math.abs(b.u) > 330;
          for (const e of C.layers) { const y = (k, v) => clamp(v + k.sh, k.low, k.base), a0 = y(a, e.y), a1 = y(a, e.y + e.t), b0 = y(b, e.y), b1 = y(b, e.y + e.t); if (a1 - a0 < 0.02 && b1 - b0 < 0.02) continue;
            const o = (k, y, on) => (on && !k.side && y > k.low + 0.01 && y < k.base - 0.01 ? 0.16 : 0), deep = e.y < 11 + 3 * Math.sin(e.n), hex = e.thin ? pick(SAND, h(e.n, 3)) : pick(deep ? BLUE : MARL, h(e.n, 4)), k = 0.96 + 0.07 * h(id + e.n, 5);
            quad(a.at(a0, o(a, a0, e.thin)), b.at(b0, o(b, b0, e.thin)), a.at(a1, o(a, a1, !e.thin)), b.at(b1, o(b, b1, !e.thin)), hex, k); } /* (each hard band juts out at its lower edge, and the soft one under it comes out to meet it) */
          const red = pick(SOIL, h(Math.floor(n / 2), 6)); quad(a.at(a.base), b.at(b.base), a.at(mix(a.base, a.top, 0.5), 0.25), b.at(mix(b.base, b.top, 0.5), 0.25), red, 0.95 + 0.08 * h(id, 7)); quad(a.at(mix(a.base, a.top, 0.5), 0.25), b.at(mix(b.base, b.top, 0.5), 0.25), a.at(a.top), b.at(b.top), pick(SOIL, h(n, 8)), 1 + 0.06 * h(id, 9));
          if (a.top > 1 || b.top > 1) { const st = pick(MASON, h(n, 10)), g = far ? 0 : 0.12 * (h(n, 11) - 0.5), F = (k, Y, o) => { const z = k.at(k.low)[2] + into * o; return [k.p[0], elia.drop(Y, z), z]; }; quad(F(a, -1.5, 1.05 + g), F(b, -1.5, 1.05 + g), F(a, a.low - 0.25, 0.95 + g), F(b, b.low - 0.25, 0.95 + g), st, 1); { const t = new THREE.Color(pick(MASON, h(n, 12))).multiplyScalar(1.06), A0 = F(a, a.low - 0.25, 0.95 + g), B0 = F(b, b.low - 0.25, 0.95 + g), A1 = F(a, a.low, 0), B1 = F(b, b.low, 0), M = [A0[0], -9999, A0[2]]; T.tri(A0, B0, B1, t, M, -1); T.tri(A0, B1, A1, t, M, -1); } }
          a = b; if (++c % 40 === 0) yield; }
      }
      // its far end inland: a slope of the same earth, so that it doesn't end in a plain edge
      { const pa = along(C.ra, x0 + dir * C.end), pb = along(C.rb, x0 + dir * C.end), Z = (p, o, Y) => [p[0] + dir * o, elia.drop(Y, p[2]), p[2]], c = new THREE.Color(SOIL[3]), M = [x0 + dir * (C.end + 200), 0, C.za]; const a = Z(pa, 0, pa[1]), b = Z(pb, 0, pb[1]), d = Z(pa, 0, -1), e = Z(pb, 0, -1); T.tri(a, b, d, c, M, -1); T.tri(b, e, d, c, M, -1); }
      void q; yield; }
  }
  // Where the water begins at u on either wall: z.
  const shoreZ = (C, w, u) => { const R = w ? C.rb : C.ra, p = along(R, C.x0 + C.dir * u), into = Math.sign(w ? C.za - C.zb : C.zb - C.za) || 1, top = Math.max(0.3, p[1]); return p[2] + into * (inset(C, w, u, Math.min(FOOT, top), top) + 0.95); };
  function jade(i0, i1, out) {
    for (const P of here(i0, i1)) { const C = plan(P), N = 4, row = (u) => { const a = shoreZ(C, 0, u), b = shoreZ(C, 1, u); return Array.from({ length: N + 1 }, (_, k) => { const t = k / N, z = mix(a, b, t); return { p: [C.x0 + C.dir * u, SEA + 0.125, z], y: 0.5 + 0.22 * Math.sin(Math.PI * t), v: 9 + 8 * Math.sin(Math.PI * t) }; }); };
      let A = row(C.sea + 8), ua = C.sea + 8; for (let u = ua + 9; u < C.end; u += Math.abs(u) < 300 ? 9 : 40) { const B = row(u); for (let n = 0; n < N; n++) for (const [q, j] of [[A[n], ua], [B[n], u], [B[n + 1], u], [A[n], ua], [B[n + 1], u], [A[n + 1], ua]]) { out.p.push(...q.p); out.k.push(6, q.y, q.v, j); out.g.push(0, 0, 0); } A = B; ua = u; } }
  }
  function* plants(i0, i1) {
    const GREEN = [0x73895c, 0x80956a, 0x667d53, 0x6b8a4e];
    for (const P of here(i0, i1)) { const C = plan(P); for (const w of [0, 1]) { const into = Math.sign(w ? C.za - C.zb : C.zb - C.za) || 1;
      for (let u = C.sea + 14, n = 0; u < 320; n++, u += 2.6 + Math.abs(u) / 60) { const r = (k) => C.q(3000 + n * 2 + w, k); const lamp = (u - C.sea - 30 - w * 12) / 24; if (r(0) > 0.8 || Math.abs(lamp - Math.round(lamp)) < 0.055) continue; /* (the lamps by the water) */ const z = shoreZ(C, w, u) - into * 0.6, k = 0.5 + 0.7 * r(1); yield { kind: 'dome', q: r(2), p: [C.x0 + C.dir * u, elia.drop(FOOT - 0.3, z), z], yaw: r(3) * 6.28, z: k, zy: k * (0.9 + 0.5 * r(4)), hex: pick(GREEN, r(5)), mh: -1 }; }
      for (let n = 0; n < 16; n++) { const r = (k) => C.q(5000 + n * 2 + w, k), u = mix(C.sea + 40, 260, r(0)), p = along(w ? C.rb : C.ra, C.x0 + C.dir * u), Y = mix(8, p[1] - 3, r(1)); if (p[1] < 16 || Math.abs(u) < 9) continue; const z = p[2] + into * (inset(C, w, u, Y, p[1]) + 0.1), k = 0.5 + 0.75 * r(2); yield { kind: 'dome', q: r(3), p: [C.x0 + C.dir * u, elia.drop(Y - 0.5 * k, z), z], yaw: r(4) * 6.28, z: k, zy: k * 1.1, hex: pick(GREEN, r(5)), mh: -1 }; } } }
  }
  return { build, jade, plants, plan, here, along, shoreZ, inset };
}

// ---- what is built on it ----
const STEEL = 0xb9bfbd, PALE = 0xc9cec9, SHADE = 0x8d9594, DECK = 0xb9b4a8, STONE = [0xc9c0aa, 0xbcb29b, 0xd4ccb8], IRON = 0x6f7876, RAIL = 0xe3a935, RAIL2 = 0xcf9428; // (the railings of the real road bridge are painted this yellow)
export function canalWorks(D, elia, cut) {
  const { frame, world } = rimWorks(D, elia).tools, { B, glowBox } = D, box = (...a) => B.box(...a), bar = (...a) => B.bar(...a);
  function bridge(P) {
    const C = cut.plan(P), g = elia.roadY(Math.round((C.A + C.B) / 2)), L = Math.abs(C.zb - C.za), a = L / 2, x = C.x0, z = (C.za + C.zb) / 2, W = 7.45, IN = 5.72; frame({ x, z, Y: g, n: [-1, 0], t: [0, 1] });
    // the slab, its edge beams, the footways
    box(-a - 0.6, a + 0.6, -0.62, -0.1, -W, W, DECK, { open: '' }); for (const s of [-1, 1]) { const [w0, w1] = [IN * s, W * s].sort((p, q) => p - q); box(-a - 5, a + 5, -0.1, 0.13, w0, w1, DECK, { open: 'b' }); box(-a - 0.6, a + 0.6, -0.72, 0.13, s > 0 ? W : -W - 0.12, s > 0 ? W + 0.12 : -W, PALE, { open: '' }); }
    // two trusses under it, tied together
    const n = 8, p = (2 * a) / n, hi = -0.85, lo = -4.9; for (const w of [-4.3, 4.3]) {
      bar([-a, hi, w], [a, hi, w], 0.34, 0.34, STEEL); bar([-a + p, lo, w], [a - p, lo, w], 0.34, 0.34, PALE); for (let k = 0; k <= n; k++) { const u = -a + k * p; if (k && k < n) bar([u, hi, w], [u, lo, w], 0.2, 0.2, STEEL); }
      for (let k = 0; k < n; k++) { const u = -a + k * p, odd = k % 2 === 1, half = k < n / 2; if (k === 0) bar([u, hi, w], [u + p, lo, w], 0.28, 0.28, PALE); else if (k === n - 1) bar([u + p, hi, w], [u, lo, w], 0.28, 0.28, PALE); else bar(half ? [u, hi, w] : [u, lo, w], half ? [u + p, lo, w] : [u + p, hi, w], 0.2, 0.2, odd ? STEEL : PALE); } }
    for (let k = 0; k <= n; k++) { const u = -a + k * p; bar([u, hi, -W + 0.1], [u, hi, W - 0.1], 0.22, 0.34, SHADE); if (k && k < n) bar([u, lo, -4.3], [u, lo, 4.3], 0.16, 0.16, SHADE); if (k > 0 && k < n - 1) bar([u, lo, k % 2 ? -4.3 : 4.3], [u + p, lo, k % 2 ? 4.3 : -4.3], 0.12, 0.12, SHADE); }
    // the abutments it rests on, let into the rim
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) { const o = r * 0.22, [u0, u1] = [s * (a - 0.35 - o), s * (a + 3)].sort((q, e) => q - e); box(u0, u1, -1.02 - (r + 1) * 1.25, -1.02 - r * 1.25, -W - 0.2 - o, W + 0.2 + o, STONE[r % 3], { open: '' }); }
    // railings: stout posts, three rails by the road; thin uprights outside
    const E = a + 5; for (const s of [-1, 1]) {
      const wi = s * (IN + 0.12), wo = s * (W - 0.12); for (let u = -E; u <= E + 0.01; u += E / Math.round(E / 2)) { bar([u, 0, wi], [u, 1.05, wi], 0.13, 0.13, RAIL2); bar([u, 0, wo], [u, 1.2, wo], 0.11, 0.11, RAIL2); }
      for (const [v, t] of [[0.42, 0.07], [0.74, 0.07], [1.05, 0.14]]) bar([-E, v, wi], [E, v, wi], t, t, RAIL); for (const [v, t] of [[0.28, 0.06], [1.2, 0.1]]) bar([-E, v, wo], [E, v, wo], t, t, RAIL); for (let u = -E + 0.4; u < E; u += 0.4) bar([u, 0.28, wo], [u, 1.2, wo], 0.035, 0.035, RAIL2); }
    // a tall lamp at each end, on opposite sides
    for (const s of [-1, 1]) { const u = s * (a + 3.6), w = s * (W + 0.55); B.lathe(u, w, [[0.17, -0.6], [0.14, 0.9], [0.07, 7.4]], 7, IRON); bar([u, 7.3, w], [u, 7.7, w - s * 1.9], 0.07, 0.07, IRON); box(u - 0.13, u + 0.13, 7.62, 7.74, w - s * 1.95 - 0.34, w - s * 1.95 + 0.34, IRON, { open: '' }); glowBox(u - 0.1, u + 0.1, 7.55, 7.62, w - s * 1.95 - 0.28, w - s * 1.95 + 0.28, 0xf3ead2, 0xffd890); D.flare(u, 7.5, w - s * 1.95, 1.3, 0xffc870); D.pool(u, 0.14, w - s * 3.6, 5, 4.4, -1); }
  }
  // A wire fence a few metres back from the rim, both sides of the road; small lamps along the water.
  function edge(P) {
    const C = cut.plan(P); world(); for (const w of [0, 1]) { const R = w ? C.rb : C.ra, into = Math.sign(w ? C.za - C.zb : C.zb - C.za) || 1, X = w ? C.B : C.A; for (const s of [-1, 1]) { let was = null; for (let u = 9.5; u < 92; u += 3.6) { const q = cut.along(R, C.x0 + C.dir * u * s), z = q[2] - into * 2.6, Y = elia.landY(X - into * 2, C.dir * s > 0 === (R.at(-1)[0] > R[0][0]) ? -1 : 1, q[0], z) ?? q[1]; if (q[1] < 12) break; const now = [q[0], Y, z]; bar([now[0], Y - 0.4, z], [now[0], Y + 1.15, z], 0.07, 0.07, 0x7d7468); if (was) for (const v of [0.45, 0.8, 1.1]) bar([was[0], was[1] + v, was[2]], [now[0], Y + v, z], 0.025, 0.025, 0x8d9290); was = now; } } }
    for (const w of [0, 1]) { const into = Math.sign(w ? C.za - C.zb : C.zb - C.za) || 1; for (let u = C.sea + 30 + w * 12; u < 250; u += 24) { const z = cut.shoreZ(C, w, u) - into * 0.25, x = C.x0 + C.dir * u; frame({ x, z, Y: FOOT - 0.3, n: [0, into], t: [into, 0] }); bar([0, -0.3, 0], [0, 0.7, 0], 0.07, 0.07, IRON); glowBox(-0.11, 0.11, 0.7, 0.92, -0.11, 0.11, 0xf0e0c0, 0xffa64a); D.flare(0, 0.8, 0.15, 1, 0xff9a3c); } }
  }
  // The next bridge inland, thin and flat across the slot: never driven, there for the scale.
  function second(P) {
    const C = cut.plan(P), u = 250, x = C.x0 + C.dir * u, pa = cut.along(C.ra, x), pb = cut.along(C.rb, x), Y = Math.max(pa[1], pb[1]) + 0.5, z = (pa[2] + pb[2]) / 2, a = Math.abs(pb[2] - pa[2]) / 2 + 2, n = 8, p = (2 * a) / n; frame({ x, z, Y, n: [-1, 0], t: [0, 1] });
    box(-a - 6, a + 6, -0.5, 0, -2.6, 2.6, DECK, { open: '' }); for (const w of [-2.3, 2.3]) { bar([-a + p, -3.6, w], [a - p, -3.6, w], 0.3, 0.3, PALE); bar([-a, -0.65, w], [a, -0.65, w], 0.3, 0.3, STEEL); for (let k = 0; k < n; k++) { const q = -a + k * p; bar([q, k % 2 ? -3.6 : -0.65, w], [q + p, k % 2 ? -0.65 : -3.6, w], 0.2, 0.2, STEEL); } for (const v of [0.5, 1.05]) bar([-a - 6, v, w], [a + 6, v, w], 0.08, 0.08, PALE); for (let q = -a - 6; q <= a + 6; q += 3) bar([q, 0, w], [q, 1.05, w], 0.09, 0.09, STEEL); } for (const s of [-1, 1]) { const [u0, u1] = [s * (a - 1.6), s * (a + 3)].sort((e, f) => e - f); box(u0, u1, -5, -0.5, -3, 3, STONE[1], { open: '' }); }
  }
  return { bridge, edge, second };
}
