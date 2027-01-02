import * as THREE from 'three';

// Built things in flat facets, each in a frame of its own: houses, shrines, machines, benches.
//
//   const B = new Solid();
//   B.place(x, y, z, yaw)            the frame: u to the right seen from the front, v up, w toward the front (yaw: the way it faces);
//                                    all built after it is lifted whole, at x, z (B.anchor = null: each corner by itself)
//   B.box / poly / quad / tri / lathe / tube / prism / roof / plank …      in that frame's metres; colours are hex
//   B.into(props)                    its triangles into a chunk's Props, with the ink lines   (or B.geometry())
//
// A face looks away from `ref`, a point inside the thing; without one it is as wound (counter-clockwise from outside).

const mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], C = new THREE.Color();
export class Solid {
  constructor() { this.p = []; this.c = []; this.a = []; this.anchor = null; this.nx = this.nz = 0; /* (without an anchor each point rises with the ground at itself, or this far from itself) */ this.F = (u, v, w) => [u, v, w]; this.k = 1; this.up = 0; /* how far the frame stands over the thing's foot */ }
  place(x, y, z, yaw = 0, k = 1) { const s = Math.sin(yaw), c = Math.cos(yaw); this.anchor = [x, z]; this.k = k; this.F = (u, v, w) => [x + c * u + s * w, y + v, z - s * u + c * w]; this.yaw = yaw; this.o = [x, y, z]; return this; }
  // The same frame moved and turned within itself for what f builds.
  within(u, v, w, turn, f) { const { F, anchor, yaw, o, up } = this, q = F(u, v, w), an = anchor; this.up = up + v; this.place(q[0], q[1], q[2], (yaw ?? 0) + turn, this.k); this.anchor = an; f(this); this.F = F; this.yaw = yaw; this.o = o; this.up = up; }
  // What f builds is kept apart, by its habit: it is there only at its own hours (outdoors.js). Cloth hangs from the highest point of what one call builds.
  out(habit, f) {
    const { p, c, a } = this, o = ((this.outs ??= {})[habit] ??= { p: [], c: [], a: [], h: [] }), n = o.p.length; this.p = o.p; this.c = o.c; this.a = o.a; f(); this.p = p; this.c = c; this.a = a;
    if (habit.startsWith('wash')) { let top = -1e9; for (let i = n + 1; i < o.p.length; i += 3) top = Math.max(top, o.p[i]); for (let i = n + 1; i < o.p.length; i += 3) o.h.push(top - o.p[i]); }
  }
  tri(a, b, c, hex, ref = null, k = 1) {
    if (ref) { const [ux, uy, uz] = sub(b, a), [vx, vy, vz] = sub(c, a), r = sub(ref, a); if ((uy * vz - uz * vy) * r[0] + (uz * vx - ux * vz) * r[1] + (ux * vy - uy * vx) * r[2] > 0) [b, c] = [c, b]; }
    if (this.F !== this.f0) { const F = this.f0 = this.F, o = F(0, 0, 0), [x, y, z] = [F(1, 0, 0), F(0, 1, 0), F(0, 0, 1)].map((q) => sub(q, o)); this.flip = x[0] * (y[1] * z[2] - y[2] * z[1]) + x[1] * (y[2] * z[0] - y[0] * z[2]) + x[2] * (y[0] * z[1] - y[1] * z[0]) < 0; } // (a frame of the builder's own may be a mirror's: then all it draws would be inside out)
    if (this.flip) [b, c] = [c, b];
    C.set(hex); const r = C.r * k * this.k, g = C.g * k * this.k, l = C.b * k * this.k;
    for (const q of [a, b, c]) { const P = this.F(q[0], q[1], q[2]); this.p.push(P[0], P[1], P[2]); this.c.push(r, g, l); if (this.anchor) this.a.push(this.anchor[0], this.anchor[1]); else this.a.push(P[0] + this.nx, P[2] + this.nz); }
  }
  quad(a, b, c, d, hex, ref = null, k = 1) { this.tri(a, b, c, hex, ref, k); this.tri(a, c, d, hex, ref, k); }
  poly(Q, hex, ref = null, k = 1) { for (let n = 1; n + 1 < Q.length; n++) this.tri(Q[0], Q[n], Q[n + 1], hex, ref, k); }
  // A box; top: its top's colour; inset: the top smaller all round; open: faces left out (by default the bottom, 'b', of what stands on the ground: what is higher is seen from below; 't', 'f' front, 'r' rear, 'l', 'e' its ends).
  box(u0, u1, v0, v1, w0, w1, hex, { top = null, inset = 0, open = this.up + v0 > 0.3 ? '' : 'b', k = 1 } = {}) {
    const i = inset, V = [[u0, v0, w1], [u1, v0, w1], [u1, v0, w0], [u0, v0, w0], [u0 + i, v1, w1 - i], [u1 - i, v1, w1 - i], [u1 - i, v1, w0 + i], [u0 + i, v1, w0 + i]];
    if (!open.includes('f')) this.quad(V[0], V[1], V[5], V[4], hex, null, k); if (!open.includes('e')) this.quad(V[1], V[2], V[6], V[5], hex, null, k); if (!open.includes('r')) this.quad(V[2], V[3], V[7], V[6], hex, null, k); if (!open.includes('l')) this.quad(V[3], V[0], V[4], V[7], hex, null, k);
    if (!open.includes('t')) this.quad(V[4], V[5], V[6], V[7], top ?? hex, null, k); if (!open.includes('b')) this.quad(V[3], V[2], V[1], V[0], hex, null, k);
  }
  // Turned round an upright axis at u, w: profile [[radius, v] …] from below up; hex, or (ring, side) → hex.
  lathe(u, w, prof, n, hex, { turn = 0, cap = true, sq = 1 } = {}) {
    const at = (q, j) => { const t = turn + (j / n) * Math.PI * 2; return [u + Math.cos(t) * prof[q][0], prof[q][1], w - Math.sin(t) * prof[q][0] * sq]; }, h = (q, j) => (typeof hex === 'function' ? hex(q, j) : hex);
    for (let q = 0; q + 1 < prof.length; q++) for (let j = 0; j < n; j++) { const a = at(q, j), b = at(q, j + 1), c = at(q + 1, j + 1), d = at(q + 1, j); if (prof[q + 1][0] < 1e-4) this.tri(a, b, c, h(q, j)); else if (prof[q][0] < 1e-4) this.tri(a, c, d, h(q, j)); else this.quad(a, b, c, d, h(q, j)); }
    const e = prof.length - 1; if (cap && prof[e][0] > 1e-4) this.poly(Array.from({ length: n }, (_, j) => at(e, j)), h(e, 0));
    if (cap && prof[0][0] > 1e-4 && this.up + prof[0][1] > 0.3) this.poly(Array.from({ length: n }, (_, j) => at(0, n - 1 - j)), h(0, 0)); // (its foot, where that is off the ground)
  }
  // A round bar through [u, v, w, radius] …
  tube(Q, n, hex, { cap = true, turn = 0.4, k = 1 } = {}) {
    let was = null; // (each ring's turn follows on from the last one's: starting afresh where a pipe goes from upright to leaning pinches it shut)
    const rings = Q.map((p, q) => { const a = Q[Math.max(0, q - 1)], b = Q[Math.min(Q.length - 1, q + 1)]; let d = sub(b, a); const l = Math.hypot(...d) || 1; d = d.map((x) => x / l); const h = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], wd = was && was[0] * d[0] + was[1] * d[1] + was[2] * d[2], x = was && Math.abs(wd) < 0.95 ? was.map((g, i) => g - d[i] * wd) : [h[1] * d[2] - h[2] * d[1], h[2] * d[0] - h[0] * d[2], h[0] * d[1] - h[1] * d[0]], m = Math.hypot(...x), e = was = x.map((g) => g / m), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; return Array.from({ length: n }, (_, j) => { const t = turn + (j / n) * Math.PI * 2, c = Math.cos(t) * p[3], s = Math.sin(t) * p[3]; return [p[0] + e[0] * c + f[0] * s, p[1] + e[1] * c + f[1] * s, p[2] + e[2] * c + f[2] * s]; }); });
    const h = (q, j) => (typeof hex === 'function' ? hex(q, j) : hex);
    for (let q = 0; q + 1 < Q.length; q++) for (let j = 0; j < n; j++) { const i = (j + 1) % n; this.quad(rings[q][j], rings[q][i], rings[q + 1][i], rings[q + 1][j], h(q, j), null, k); }
    if (cap) { this.poly(rings.at(-1), h(Q.length - 2, 0), null, k); this.poly([...rings[0]].reverse(), h(0, 0), null, k); }
  }
  // A squared bar from a to b: h high, w wide.
  bar(a, b, h, w, hex, k = 1) {
    const d = sub(b, a), l = Math.hypot(...d) || 1, D = d.map((x) => x / l), s0 = Math.abs(D[1]) > 0.95 ? [1, 0, 0] : (() => { const m = Math.hypot(D[0], D[2]); return [D[2] / m, 0, -D[0] / m]; })(), up = [D[1] * s0[2] - D[2] * s0[1], D[2] * s0[0] - D[0] * s0[2], D[0] * s0[1] - D[1] * s0[0]];
    const V = (p, i, j) => [0, 1, 2].map((q) => p[q] + s0[q] * i * w / 2 + up[q] * j * h / 2), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], m = [0, 1, 2].map((q) => (a[q] + b[q]) / 2);
    S.forEach((e, n) => { const f = S[(n + 1) % 4]; this.quad(V(a, ...e), V(a, ...f), V(b, ...f), V(b, ...e), hex, m, k); }); this.quad(...S.map((e) => V(a, ...e)), hex, m, k); this.quad(...S.map((e) => V(b, ...e)), hex, m, k);
  }
  // An outline [[u, v] …] (counter-clockwise from the front) standing from w0 back to w1's front: w0 < w1.
  prism(Q, w0, w1, hex, { side = hex, k = 1, front = true, back = true } = {}) {
    const T = front || back ? THREE.ShapeUtils.triangulateShape(Q.map(([x, y]) => new THREE.Vector2(x, y)), []) : [];
    for (const [a, b, c] of T) { const f = (w) => [a, b, c].map((n) => [Q[n][0], Q[n][1], w]); if (front) this.tri(...f(w1), hex, [Q[a][0], Q[a][1], w0], k); if (back) this.tri(...f(w0), hex, [Q[a][0], Q[a][1], w1], k); }
    for (let n = 0; n < Q.length; n++) { const a = Q[n], b = Q[(n + 1) % Q.length]; this.quad([a[0], a[1], w1], [a[0], a[1], w0], [b[0], b[1], w0], [b[0], b[1], w1], typeof side === 'function' ? side(n) : side, null, k); }
  }
  // A roof on the eaves rectangle [-U, U] x [-W, W] round u, w: its ridge runs along u, `rise` over the eaves at y. hip: how far the ridge's ends stand in
  // from the eaves' (0: gables; W: a ridge as long as a hipped roof's; U: a point). rows of tiles or boards from the eaves up, each lip high
  // where it overlaps the one below; cols: how many pieces along; sag: how hollow; lift: how far the corners turn up.
  roof({ u = 0, w = 0, U, W, y, rise, hip = 0, rows = 3, cols = 4, lip = 0.035, sag = 0, lift = 0, thick = 0.12, hex, edge = 0x2b2a28, under = 0x3a332c, cap = null, capR = 0.11, gable = null, tone = 0.05, seed = 1 }) {
    const H = Array.isArray(hex) ? hex : [hex], rnd = (a, b, c) => { const s = Math.sin(a * 12.99 + b * 78.23 + c * 37.7 + seed * 3.1) * 43758.55; return s - Math.floor(s); };
    const up = (t) => rise * (t - sag * Math.sin(Math.PI * t) * 0.5), R = U - hip, cor = (e, t) => lift * Math.abs(e) ** 4 * (1 - t) ** 2;
    const long = (g, e, t, l = 0) => [u + mix(U, R, t) * e, y + thick + up(t) + cor(e, t) + l, w + g * W * (1 - t)], short = (g, e, t, l = 0) => [u + g * mix(U, R, t), y + thick + up(t) + cor(e, t) + l, w - g * e * W * (1 - t)], in_ = [u, y - 3, w];
    for (const [f, n] of hip > 0 ? [[long, Math.max(1, cols)], [short, Math.max(1, Math.round(cols * W / U))]] : [[long, Math.max(1, cols)]]) for (const g of [1, -1]) for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = (r + 1) / rows, L = r ? lip : 0;
      for (let j = 0; j < n; j++) {
        const e0 = -1 + (2 * j) / n, e1 = -1 + (2 * (j + 1)) / n, s = g > 0 || f === short ? 1 : -1, k = 1 + tone * 2 * (rnd(r + (f === short ? 9 : 0), j, g) - 0.5), h = H[Math.floor(rnd(j, r + 5, g + 3) * H.length) % H.length];
        const V = [f(g, e0, t0, L), f(g, e1, t0, L), f(g, e1, t1), f(g, e0, t1)]; if (t1 > 0.999 && (f === short || R < 1e-3)) this.tri(V[0], V[1], V[2], h, in_, k); else this.quad(V[0], V[1], V[2], V[3], h, in_, k);
        if (r) this.quad(f(g, e0, t0, 0), f(g, e1, t0, 0), V[1], V[0], h, in_, k * 0.62);
        else { const d = (P) => [P[0], P[1] - thick, P[2]]; this.quad(d(V[0]), d(V[1]), V[1], V[0], edge, in_); const q0 = f(g, e0, 0.42, -thick), q1 = f(g, e1, 0.42, -thick); this.quad(d(V[0]), d(V[1]), [q1[0], y, q1[2]], [q0[0], y, q0[2]], under, [u, y + 9, w]); }
      }
    }
    if (!hip) for (const g of [1, -1]) { // gable ends: a board under each verge, the wall's triangle by `gable`: { at: how far in, hex }
      const P = (e, t, d) => [u + g * U, y + thick + up(t) - d, w + e * W * (1 - t)];
      for (const e of [1, -1]) for (let r = 0; r < rows; r++) { const a = r / rows, b = (r + 1) / rows; this.quad(P(e, a, 0), P(e, b, 0), P(e, b, thick * 1.5), P(e, a, r ? thick * 1.5 : thick), edge, in_); const I = (Q) => [Q[0] - g * (gable?.at ?? 0.3), Q[1], Q[2]]; this.quad(P(e, a, thick), P(e, b, thick), I(P(e, b, thick)), I(P(e, a, thick)), under, [u, y + 9, w]); }
      if (gable) { const x = u + g * (U - gable.at), q = gable.half ?? W, L = [[x, y - 0.02, w - q], [x, y - 0.02, w + q]]; const M = [[x, y + thick * 0.4 + up(1 - q / W), w + q], [x, y + thick * 0.2 + rise, w], [x, y + thick * 0.4 + up(1 - q / W), w - q]]; this.poly([...L, ...M], gable.hex, in_); }
    }
    if (cap !== null) { // the ridge, and down the hips
      const top = y + thick + rise, r = capR; if (R > 0.05) { this.box(u - R - (hip ? 0.02 : 0), u + R + (hip ? 0.02 : 0), top - r * 0.5, top + r * 1.1, w - r, w + r, cap, { inset: r * 0.45, open: '' }); } else this.box(u - r * 1.4, u + r * 1.4, top - r, top + r * 1.2, w - r * 1.4, w + r * 1.4, cap, { inset: r * 0.5 });
      if (hip) for (const g of [1, -1]) for (const e of [1, -1]) for (let q = 0; q < 2; q++) { const a = long(e, g, q / 2, 0.02), b = long(e, g, (q + 1) / 2, 0.02); this.bar(a, b, r * 0.9, r * 1.2, cap, 0.95); }
    }
  }
  get size() { return this.p.length / 9; }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('anchor', new THREE.Float32BufferAttribute(this.a, 2)); g.computeVertexNormals(); return g; }
  into(props) { if (this.p.length) props.list.push(this.geometry()); return this; }
}
