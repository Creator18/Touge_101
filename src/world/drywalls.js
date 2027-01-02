// Dry walls that follow the road (design/world/178-walls.md): the faces of terraces, and low walls standing free. masonry.js's stones, laid in runs of a dozen samples
// so that a stone goes across the joint between two samples and no course starts afresh every two metres.
//
//   const W = createDryWalls(B, mas, world);
//   yield* W.terraces(i0, i1, (i) => ({ [k]: { a, a1, up, rank } }), { hex, caps, … })   sample i's faces, k a number: a its foot, a1 its top, up a point of the ground above it ([x, y, z] each); rank (or k) ≥ near: further off, laid simpler
//   yield* W.low(i0, i1, (i) => ({ A, road } | null), { h, half, hex, caps, … })     a wall with two faces: A its middle on the ground, road a point on the road's side
//   W.piece(l, h, half, { hex, caps, back, key })                                    a straight length of the same in the frame set just now, its middle at 0
//   W.ring(F, R, v, w, { hex, n })                                                    the stones of a round arch, R its half width, v where it springs, w their depth
const RUN = 12, KEEP = 1e-4;
const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

export function createDryWalls(B, mas, world) {
  const quad = (...a) => B.quad(...a);
  // the way out of the wall between two points, on the side of `to`
  const outOf = (p, q, to) => { const n = unit(-(q[2] - p[2]), q[0] - p[0]); return n[0] * (to[0] - p[0]) + n[1] * (to[2] - p[2]) < 0 ? [-n[0], -n[1]] : n; };
  const joined = (N) => Array.from({ length: N.length + 1 }, (_, k) => { const a = N[Math.max(0, k - 1)], b = N[Math.min(N.length - 1, k)]; return unit(a[0] + b[0], a[1] + b[1]); });

  function* terraces(i0, i1, facesAt, { hex, caps, least = 0.4, cell = [0.52, 0.27], cover = 0.9, out = 0.06, cap = {}, near = 2, name = 'terrace wall' }) {
    for (let from = i0; from < i1;) {
      const to = Math.min(i1, (Math.floor(from / RUN) + 1) * RUN), C = []; for (let i = from; i <= to; i++) C.push(facesAt(i) ?? {});
      const ks = [...new Set(C.flatMap((c) => Object.keys(c)))].sort();
      for (const k of ks) for (let s = 0; s + 1 < C.length;) {
        const ok = (q) => q + 1 < C.length && C[q][k] && C[q + 1][k] && (C[q][k].a1[1] - C[q][k].a[1] + C[q + 1][k].a1[1] - C[q + 1][k].a[1]) / 2 >= least && Math.hypot(C[q + 1][k].a[0] - C[q][k].a[0], C[q + 1][k].a[2] - C[q][k].a[2]) < 5; if (!ok(s)) { s++; continue; }
        let e = s; const N = []; while (ok(e)) { const p = C[e][k], q = C[e + 1][k]; N.push(outOf(p.a, q.a, [2 * p.a[0] - p.up[0], 0, 2 * p.a[2] - p.up[2]])); e++; }
        world(); const n = joined(N), R = mas.along(C.slice(s, e + 1).map((c, q) => ({ p: c[k].a, top: c[k].a1, n: n[q] }))), H = Math.max(...C.slice(s, e + 1).map((c) => c[k].a1[1] - c[k].a[1])), key = (from + s) * 2.3 + k * 41.7, rank = C[s][k].rank ?? +k, far = rank >= near, g = far ? 1 + 0.22 * Math.min(4, rank - near + 1) : 1;
        mas.wall(R.F, R.L, -0.12, H, { hex, cover, hi: R.hi, key, cell: [cell[0] * g, cell[1] * g], out, lite: far });
        mas.cap(R, { half: 0.34, front: 0.11, h: 0.11, len: 0.8, hex: caps, key: key + 3, ...cap, v: (w) => R.hi(w) - 0.03 }); mas.done(); s = e;
      }
      from = to; yield name;
    }
  }

  function* low(i0, i1, at, { h, half, hex, caps, back, cell = [0.46, 0.24], cover = 0.92, out = 0.05, cap = {}, key: own = 0, near = 1, name = 'low wall' }) {
    for (let from = i0; from < i1;) {
      const to = Math.min(i1, (Math.floor(from / RUN) + 1) * RUN), C = []; for (let i = from; i <= to; i++) C.push(at(i));
      for (let s = 0; s + 1 < C.length;) {
        if (!C[s] || !C[s + 1]) { s++; continue; } let e = s; const N = []; while (C[e + 1]) { N.push(outOf(C[e].A, C[e + 1].A, C[e].road)); e++; }
        world(); const n = joined(N), R = mas.along(C.slice(s, e + 1).map((c, q) => ({ p: c.A, n: n[q] }))), key = (from + s) * 1.7 + own, mid = (u) => R.F(u, h / 2, 0);
        for (const g of [1, -1]) { const F = R.out(g, half); for (let q = 0; q + 1 < R.at.length; q++) { const u0 = R.at[q] + KEEP, u1 = R.at[q + 1] - KEEP; quad(F(u0, -0.4), F(u1, -0.4), F(u1, h), F(u0, h), back, mid((u0 + u1) / 2)); } mas.wall(F, R.L, -0.14, h, { hex, cover, key: key + g, cell, out, lite: g !== near }); }
        for (const [u, t, stop] of [[0, -1, !(s ? C[s - 1] : at(from - 1))], [R.L, 1, !(e + 1 < C.length ? C[e + 1] : at(to + 1))]]) if (stop) { quad(R.F(u, -0.4, -half), R.F(u, -0.4, half), R.F(u, h, half), R.F(u, h, -half), back, R.F(R.L / 2, h / 2)); mas.wall((a, v, d = 0) => R.F(u + t * d, v, a - half), 2 * half, -0.14, h, { hex, cover: 1, key: key + 9 + t, cell: [cell[0] * 1.2, cell[1]], out: 0.04 }); } // (its end, a stone or two wide)
        mas.cap(R, { half: half + 0.07, h: 0.11, len: 0.8, hex: caps, key: key + 5, ...cap, v: h }); mas.done(); s = e + 1;
      }
      from = to; yield name;
    }
  }

  function piece(l, h, half, { hex, caps, back, key = 1, cell = [0.46, 0.24], cover = 0.92, out = 0.05, foot = 0.25, cap = {} }) {
    const a = l / 2 + 0.03; B.box(-a, a, -foot, h, -half, half, back, { open: 'b' }); for (const g of [1, -1]) mas.wall((u, v, d = 0) => [g * (u - a), v, g * (half + d)], 2 * a, -foot + 0.05, h, { hex, cover, key: key + g, cell, out, lite: false });
    mas.cap({ L: 2 * a, F: (u, v, d = 0) => [u - a, v, d] }, { half: half + 0.07, h: 0.11, len: 0.8, hex: caps, key: key + 5, ...cap, v: h }); mas.done();
  }

  const ring = (F, u, R, v, w, { hex, n = 7, key = 1, out = 0.05, d = 0 }) => { const r = (q) => { const s = Math.sin(key * 12.9 + q * 78.2) * 43758.5; return s - Math.floor(s); }, P = (a, o) => [u - Math.cos(a) * (R + o), v + Math.sin(a) * (R + o)], G = d ? (x, y, e = 0) => F(x, y, d + e) : F; for (let k = 0; k < n; k++) { const a = (Math.PI * k) / n + 0.012, b = (Math.PI * (k + 1)) / n - 0.012, x = w * (0.9 + 0.25 * r(k)); mas.block(G, [P(a, 0), P(b, 0), P(b, x), P(a, x)], out * (0.8 + 0.5 * r(k + 20)), 0.02, hex[Math.floor(r(k + 40) * hex.length)], 0.96 + 0.08 * r(k + 60), [0, 0]); } };
  return { terraces, low, piece, ring };
}
