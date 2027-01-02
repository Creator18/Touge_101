import { createMasonry } from './masonry.js';
// What is built along the Riviera's red corniche (redcoast.js lays it out; design/zones/red-corniche.md): the arched rail viaduct behind
// the beach, the tan parapet along the road, the villas in the valley. Drawn with englishKit's tools: D (harbour.js's kit), B a Solid.
//
//   const W = redWorks(D, red);   yield* W.viaduct(rail), W.parapet(P, i0, i1);   W.villa(v, r)

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const dim = (hex, k) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return (f(16) << 16) | (f(8) << 8) | f(0); };
const pick = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
const BRICK = [0xc98871, 0xc2806a, 0xcf917a], STONE = [0xe6d8b6, 0xdccca6, 0xeadfc2], UNDER = 0xa3705f, GREY = 0xd8d0bc, BALLAST = 0x9a8f86, STEEL = 0x8d9698;
const TAN0 = [0xd9bf92, 0xd1b587, 0xe0c89e], COPE0 = 0xe9d7b3, WHITE = 0xf6f2e6, TILE = [0xcf6e42, 0xda7f50, 0xc46239, 0xe09262], TRIM = 0xf6f0e0, GLASS = 0x39505c, WARM = 0xffd28a, DARK = 0x1b242c;

export function redWorks(D, red) {
  const mas = createMasonry(D.B), { B, glow } = D, TAN = red.tan ?? TAN0, COPE = red.cope ?? COPE0, drop = red.drop, box = (...a) => B.box(...a), quad = (...a) => B.quad(...a), bar = (...a) => B.bar(...a);
  const at = (x, z, Y, t, n) => { B.anchor = [x, z]; B.k = 1; B.yaw = Math.atan2(n[0], n[1]); B.o = [x, Y, z]; B.F = (u, v, w) => [x + t[0] * u + n[0] * w, drop(Y + v, z), z + t[1] * u + n[1] * w]; };
  const world = () => { B.anchor = null; B.k = 1; B.F = (x, Y, z) => [x, drop(Y, z), z]; }, rnd = (i, n) => { const x = Math.sin(i * 91.7 + n * 173.3) * 43758.5453; return x - Math.floor(x); };

  // ---- the viaduct: nine round arches of ten metres on tapering piers; pink-red walls, pale stone at every edge ----
  // v 0: the rails. Its walls run on into the hill at both ends, where each tunnel has a stone mouth.
  function* viaduct(R) {
    const PITCH = 12.9, HA = 5, SPR = -6.7, HW = 3.9, N = 10, END = 62.5, foot = (u) => R.foot(Math.round(u)) - R.Y - 1.2, ph = (v) => 1.45 + 0.022 * (SPR - v), wh = (v) => HW + 0.022 * (SPR - v); at(R.x, R.z, R.Y, R.t, R.n);
    const tone = (a, b) => dim(pick(BRICK, rnd(a, b)), 0.97 + 0.06 * rnd(a, b + 50));
    // a corner of alternate long and short stones, on the two faces that meet there
    const quoin = (u, v0, v1, su, g, widthAt) => { let k = 0; for (let v = v1; v > v0 + 0.3; v -= 0.92, k++) { const a = Math.max(v0, v - 0.86), l = k % 2 ? 0.62 : 0.36, m = k % 2 ? 0.36 : 0.62, hx = dim(pick(STONE, rnd(u * 3 + k, g + su * 2)), 0.95 + 0.07 * rnd(k, u)), U = (q) => u + su * widthAt(q), W = (q) => g * (wh(q) + 0.03), e = su * 0.03;
      quad([U(a), a, W(a)], [U(a) - su * l, a, W(a)], [U(v) - su * l, v, W(v)], [U(v), v, W(v)], hx, [u, v, 0]); quad([U(a) + e, a, W(a)], [U(a) + e, a, W(a) - g * m], [U(v) + e, v, W(v) - g * m], [U(v) + e, v, W(v)], hx, [u, v, 0]); } };
    for (let j = -4; j <= 4; j++) { const c = j * PITCH, arc = Array.from({ length: N + 1 }, (_, k) => { const a = Math.PI * (1 - k / N); return [c + Math.cos(a) * HA, SPR + Math.sin(a) * HA]; });
      for (const g of [1, -1]) for (let k = 0; k < N; k++) { const [a, b] = [arc[k], arc[k + 1]], q = (p, r) => [c + (p[0] - c) * r, SPR + (p[1] - SPR) * r, g * (HW + 0.07)]; quad([...a, g * HW], [...b, g * HW], [b[0], -0.5, g * HW], [a[0], -0.5, g * HW], tone(j * 20 + (k >> 1), g), [c, -3, 0]); // the wall over the arch, and its ring of stones
        for (const [f0, f1] of [[0, 0.47], [0.5, 0.97]]) { const L = (t) => { const s = Math.PI * (1 - (k + t) / N); return [c + Math.cos(s) * HA, SPR + Math.sin(s) * HA]; }; quad(q(L(f0), 0.995), q(L(f1), 0.995), q(L(f1), 1.15), q(L(f0), 1.15), dim(pick(STONE, rnd(j * 40 + k * 2 + (f0 ? 1 : 0), g)), 0.97 + 0.06 * rnd(k, j)), [c, 0, 0]); } }
      for (let k = 0; k < N; k++) { const [a, b] = [arc[k], arc[k + 1]]; quad([...a, HW], [...a, -HW], [...b, -HW], [...b, HW], dim(UNDER, 0.95 + 0.08 * rnd(j, k)), [c, 99, 0]); quad([...a, HW + 0.07], [...a, HW - 0.5], [...b, HW - 0.5], [...b, HW + 0.07], pick(STONE, rnd(k, j)), [c, 99, 0]); }
      yield 'viaduct arch'; }
    for (let j = -4; j < 4; j++) { const u = (j + 0.5) * PITCH, lo = Math.min(foot(u - 2), foot(u + 2)), cuts = [SPR, -11.5, -15.6, -20, lo];
      for (const g of [1, -1]) quad([u - 1.45, SPR, g * HW], [u + 1.45, SPR, g * HW], [u + 1.45, -0.5, g * HW], [u - 1.45, -0.5, g * HW], tone(j, 9), [u, -3, 0]);
      for (let k = 0; k + 1 < cuts.length; k++) { const [a, b] = [cuts[k + 1], cuts[k]]; if (a >= b) continue; const m = [u, (a + b) / 2, 0]; for (const g of [1, -1]) { quad([u - ph(a), a, g * wh(a)], [u + ph(a), a, g * wh(a)], [u + ph(b), b, g * wh(b)], [u - ph(b), b, g * wh(b)], tone(j * 9 + k, g), m); quad([u + g * ph(a), a, wh(a)], [u + g * ph(a), a, -wh(a)], [u + g * ph(b), b, -wh(b)], [u + g * ph(b), b, wh(b)], tone(j * 9 + k, 5 + g), m, 0.96); } }
      for (const su of [1, -1]) for (const g of [1, -1]) quoin(u, lo, SPR - 0.5, su, g, ph);
      for (const [v, h] of [[SPR - 0.5, 0.5], [-15.6, 0.42]]) { const a = ph(v) + 0.17, w = wh(v) + 0.17; box(u - a, u + a, v, v + h, -w, w, STONE[0], { open: '' }); } box(u - ph(lo) - 0.35, u + ph(lo) + 0.35, lo, lo + 2.4, -wh(lo) - 0.35, wh(lo) + 0.35, STONE[1]);
      for (const g of [1, -1]) { box(u - 1.25, u + 1.25, -0.5, 1.12, Math.min(g * (HW + 0.3), g * (HW + 1.15)), Math.max(g * (HW + 0.3), g * (HW + 1.15)), STONE[2], { open: '' }); quad([u - 0.8, -1.7, g * HW], [u + 0.8, -1.7, g * HW], [u + 1.25, -0.5, g * (HW + 1.15)], [u - 1.25, -0.5, g * (HW + 1.15)], STONE[1], [u, 0, 0]); for (const s of [1, -1]) B.tri([u + s * 0.8, -1.7, g * HW], [u + s * 1.25, -0.5, g * (HW + 1.15)], [u + s * 1.25, -0.5, g * HW], STONE[1], [u, -1, 0]); } // (a place to stand clear of a train)
      yield 'viaduct pier'; }
    // the solid walls at the ends, and the tunnels' mouths
    for (const e of [1, -1]) { const u0 = 4 * PITCH + HA, lo = Math.min(foot(e * u0), foot(e * (u0 + 3)), foot(e * END)), L = Math.min(e * u0, e * END), H = Math.max(e * u0, e * END), low = foot(e * u0) - 1; for (const g of [1, -1]) { quad([L, lo - 1, g * HW], [H, lo - 1, g * HW], [H, -0.5, g * HW], [L, -0.5, g * HW], tone(e * 7, g), [e * (u0 + 2), -9, 0]); quoin(e * u0, low, SPR - 0.5, -e, g, () => 0); }
      quad([e * u0, low, HW], [e * u0, low, -HW], [e * u0, SPR, -HW], [e * u0, SPR, HW], tone(e, 3), [e * 99, -9, 0], 0.96); box(Math.min(e * (u0 - 0.17), e * END), Math.max(e * (u0 - 0.17), e * END), SPR - 0.5, SPR, -HW - 0.17, HW + 0.17, STONE[0], { open: '' });
      const f = e * END, back = e * (END + 6), M = 8, w1 = 3.1, sp = 3, arc = Array.from({ length: M + 1 }, (_, k) => { const a = Math.PI * (1 - k / M); return [Math.cos(a) * w1, sp + Math.sin(a) * w1]; }), top = 8.6, wide = 5.6, m = [e * 99, 2, 0];
      for (const g of [1, -1]) { quad([f, -9, g * w1], [f, -9, g * wide], [f, sp, g * wide], [f, sp, g * w1], STONE[1], m); quad([f, -9, g * wide], [back, -9, g * wide], [back, top, g * wide], [f, top, g * wide], STONE[1], [f + e * 2, 0, 0]); quad([f, sp, g * w1], [f, sp, g * wide], [f, top, g * wide], [f, top, g * w1], STONE[2], m); quad([f, 0, g * w1], [back, 0, g * w1], [back, sp, g * w1], [f, sp, g * w1], 0x5a4640, [f, 1, g * 99]); }
      for (let k = 0; k < M; k++) { const [a, b] = [arc[k], arc[k + 1]]; quad([f, a[1], a[0]], [f, b[1], b[0]], [f, top, b[0]], [f, top, a[0]], STONE[2], m); quad([f, a[1], a[0]], [f, b[1], b[0]], [back, b[1], b[0]], [back, a[1], a[0]], 0x4a3a36, [f, 99, 0]); const r = (p, q) => [f - e * 0.08, sp + (p[1] - sp) * q, p[0] * q]; quad(r(a, 1), r(b, 1), r(b, 1.22), r(a, 1.22), pick([0xf0e6cb, 0xe2d3ae], k % 2 ? 0.9 : 0.1), m); }
      quad([back, 0, -w1], [back, 0, w1], [back, sp + w1, w1], [back, sp + w1, -w1], 0x14110f, m); box(Math.min(f - e * 0.35, back), Math.max(f - e * 0.35, back), top, top + 0.6, -wide - 0.3, wide + 0.3, STONE[0], { open: '' }); yield 'viaduct mouth'; }
    // along the top: cornice on brackets, walls, the track, masts and wires
    box(-END, END, -0.5, 0, -HW - 0.45, HW + 0.45, GREY, { open: 't' }); quad([-END - 6, 0.02, HW + 0.4], [END + 6, 0.02, HW + 0.4], [END + 6, 0.02, -HW - 0.4], [-END - 6, 0.02, -HW - 0.4], BALLAST, [0, -9, 0]);
    for (const g of [1, -1]) { const a = g * (HW + 0.12), b = g * (HW + 0.42); box(-END, END, 0, 0.92, Math.min(a, b), Math.max(a, b), GREY); box(-END, END, 0.92, 1.06, Math.min(a, b) - 0.08, Math.max(a, b) + 0.08, STONE[2], { open: '' }); for (let u = -END + 0.8; u < END; u += 1.61) box(u - 0.24, u + 0.24, -0.92, -0.5, Math.min(g * HW, g * (HW + 0.36)), Math.max(g * HW, g * (HW + 0.36)), STONE[0], { open: g > 0 ? 'rt' : 'ft' }); }
    yield 'viaduct cornice';
    for (const w of [-2.55, -1.1, 1.1, 2.55]) bar([-END - 5, 0.16, w], [END + 5, 0.16, w], 0.16, 0.09, 0x7a6a62);
    const masts = [-51.6, -25.8, 0, 25.8, 51.6]; for (const u of masts) for (const g of [1, -1]) { const w = g * (HW - 0.12); box(u - 0.13, u + 0.13, 0, 8.2, w - 0.13, w + 0.13, STEEL); bar([u, 7.5, w], [u, 7.7, g * 1.5], 0.09, 0.09, STEEL); bar([u, 6.2, w], [u, 6.5, g * 1.5], 0.09, 0.09, STEEL); bar([u, 7.5, w], [u, 6.5, g * 1.5], 0.06, 0.06, STEEL); }
    for (const g of [1, -1]) { const P = [-END - 4, ...masts, END + 4]; for (let k = 0; k + 1 < P.length; k++) { let was = [P[k], 7.65, g * 1.8]; for (let q = 1; q <= 4; q++) { const t = q / 4, now = [mix(P[k], P[k + 1], t), 7.65 - 3.2 * t * (1 - t), g * 1.8]; bar(was, now, 0.035, 0.035, 0x3c4246); was = now; } } bar([-END - 4, 6.4, g * 1.8], [END + 4, 6.4, g * 1.8], 0.035, 0.035, 0x3c4246); }
    yield 'viaduct wires';
  }

  // ---- the rock beside the road: buttresses between leaning joints, each its own depth, rounded at its edges, broken across here
  // and there where a slab has come away; laid over the land, whose face it follows. ----
  const level = (a, b, d) => { const u = [0, 1, 2].map((n) => b[n] - a[n]), v = [0, 1, 2].map((n) => d[n] - a[n]), nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1); };
  function* rock(P, i0, i1) {
    const r3 = (a, b, n) => { const x = Math.sin(a * 71.3 + b * 157.1 + n * 311.7 + P.st * 23.9) * 43758.5453; return x - Math.floor(x); }, W = 1.75, joint = (k) => (k + 0.62 * (r3(k, 0, 1) - 0.5)) * W, last = P.b - 4; let c = 0;
    const col = (i, h) => { const g = red.roadY(i); let a = null; for (let q = 2; q < 24; q++) { const e = red.row(i, q), y = red.real(e[1]) - g; if (a && y >= h) { const t = clamp((h - a[1]) / Math.max(0.01, y - a[1])); return [mix(a[0][1][0], e[1][0], t), g + h, mix(a[0][1][2], e[1][2], t), mix(a[0][0], e[0], t)]; } a = [e, Math.max(y, a ? a[1] : -9)]; } return [a[0][1][0], g + h, a[0][1][2], a[0][0]]; };
    const face = (X, h) => { const i = Math.floor(X), t = X - i, A = col(i, h), Z = t > 1e-3 ? col(i + 1, h) : A; return A.map((v, n) => mix(v, Z[n], t)); };
    const column = (k, e) => { // −1 a buttress's one edge, 0 and 0.5 its front, 1 its other edge
      const X = e < 0 ? joint(k) + 0.06 : e >= 1 ? joint(k + 1) - 0.06 : mix(joint(k), joint(k + 1), e ? 0.7 : 0.3), R = red.rockAt(X), own = R ? clamp((R.w - 0.45) / 0.35) : 0, H = (R?.H ?? 5) * (0.86 + 0.3 * r3(k, 0, 2)), deep = 0.35 + 1.1 * r3(k, 0, 3) ** 1.4, N = H > 12 ? 9 : 6, out = [], a = red.row(Math.round(X), 1)[1], b = red.row(Math.round(X), 14)[1], l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, nx = (a[0] - b[0]) / l, nz = (a[2] - b[2]) / l;
      for (let n = 0; n <= 9; n++) { const t = Math.min(1, n / N), slab = r3(k, Math.floor((n + r3(k, 0, 4)) / 2), 5), y = n > N ? H + 0.02 * (n - N) : H * clamp(t + (n && n < N ? 0.5 * (r3(k, n, 6) - 0.5) / N + 0.03 * e : 0)), mid = e === 0 || e === 0.5 ? 0.35 + 0.35 * r3(k * 3 + e * 2, n, 7) : 0, d = n >= N ? -0.7 : (0.12 + deep * (0.45 + 0.75 * slab) + mid) * (n === 0 ? 0.75 : 1 - 0.45 * t ** 3), p = face(clamp(X + 0.05 * y * own * (r3(k >> 2, 0, 8) - 0.3), P.a + 3, last), clamp(y, 0.1, 40)), q = own <= 0 ? -0.8 : mix(-0.6, Math.min(d, Math.max(0.1, p[3] - 1.75)), own); out.push([p[0] + nx * q, p[1] - (n === 0 ? 0.4 : 0), p[2] + nz * q]); }
      return { C: out, own, n: [nx, nz] }; };
    for (let k = Math.floor(i0 / W) - 2; k * W < i1 + W; k++) { const x0 = joint(k); if (x0 < i0 || x0 >= i1 || x0 < P.a + 5 || joint(k + 1) > last - 2) continue; const a = red.rockAt(x0), b = red.rockAt(joint(k + 1)); if (!((a?.w ?? 0) > 0.45 || (b?.w ?? 0) > 0.45)) continue;
      const cols = [column(k, -1), column(k, 0), column(k, 0.5), column(k, 1), column(k + 1, -1)]; world();
      const O = cols[0].C[0], U = cols[3].C[0], V = cols[0].C[5], e1 = U.map((v, n) => v - O[n]), e2 = V.map((v, n) => v - O[n]), out = (e1[1] * e2[2] - e1[2] * e2[1]) * cols[0].n[0] + (e1[0] * e2[1] - e1[1] * e2[0]) * cols[0].n[1] > 0, T = (p, q, r, hx) => (out ? B.tri(p, q, r, hx) : B.tri(p, r, q, hx));
      for (let j = 0; j < 4; j++) { const A = cols[j], Z = cols[j + 1]; if (A.own <= 0 && Z.own <= 0) continue;
        for (let n = 0; n < 9; n++) { const p = A.C[n], q = Z.C[n], s = Z.C[n + 1], d = A.C[n + 1], w = (n2) => r3(k * 5 + j, n, 30 + n2), seam = j === 3, hx = red.stone(p[0], (p[1] + d[1]) / 2, p[2], k * 64 + j * 10 + n + 3e7, seam ? 1 : 0).multiplyScalar(seam ? 0.92 : 0.97 + 0.08 * w(1)).getHex(), top = level(p, q, s) > 0.72 && level(p, s, d) > 0.72 && !seam && w(2) < 0.5 ? (w(3) < 0.6 ? 0x6c753d : 0xc4ab63) : hx; if (w(4) < 0.5) { T(p, q, s, top); T(p, s, d, dim(top, 0.96)); } else { T(p, q, d, top); T(q, s, d, dim(top, 0.96)); } } }
      if (++c % 5 === 0) yield 'red rock'; }
  }

  // ---- the beach: straw shades in two rows, loungers under them, steps down the wall ----
  function beach(P, i0, i1) {
    B.out('beach', () => { for (let q = 0; q < 14; q++) { const r = (n) => rnd(P.st * 40 + q, n + 300), X = P.X(P.at('beach', 0.3 + 0.032 * q)), o = q & 1 ? 21 : 15.5; if (X < i0 || X >= i1 || r(0) < 0.12) continue; const p = red.at(X, 1, o + 0.6 * r(1)); if (!p || !red.at(X, 1, o + 4)) continue; const e = red.at(X, 1, o + 4), g0 = Math.atan2(e[0] - p[0], e[2] - p[2]) + 0.2 * (r(2) - 0.5), n0 = [Math.sin(g0), Math.cos(g0)]; at(p[0], p[2], red.real(p), [n0[1], -n0[0]], n0); bar([0, -0.4, 0], [0.03, 2.25, 0], 0.1, 0.1, 0x9a7a56); B.lathe(0, 0, [[1.32, 1.86], [1.18, 2.02], [0.6, 2.42], [0, 2.78]], 9, (k, j) => dim([0xcba765, 0xd9b875, 0xe2c587][k], j % 2 ? 0.93 : 1.03)); B.lathe(0, 0, [[0, 2.3], [1.3, 1.87]], 9, 0x8d6f42, { cap: false });
      for (const g of [-1, 1]) { if (r(3 + g) < 0.2) continue; const u = g * 0.95, hx = pick([0xf4efe2, 0x3f8fa8, 0xf4efe2, 0xe07a4a], r(6 + g)); box(u - 0.33, u + 0.33, 0.24, 0.32, -0.7, 0.75, hx, { open: '' }); quad([u - 0.33, 0.3, -0.7], [u + 0.33, 0.3, -0.7], [u + 0.33, 0.78, -1.25], [u - 0.33, 0.78, -1.25], hx, [u, 0, -2]); for (const w of [-0.55, 0.6]) for (const e of [-0.28, 0.28]) box(u + e - 0.03, u + e + 0.03, 0, 0.25, w - 0.03, w + 0.03, 0xb9b2a2); } }
    }); // (put away for the night, the rain and the winter: outdoors.js)
    for (const f of [0.24, 0.78]) { const X = P.X(P.at('beach', f)); if (X < i0 || X >= i1) continue; const a = red.at(X, 1, 1.5), b = red.at(X, 1, 5.6); if (!a || !b) continue; const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [(b[0] - a[0]) / l, (b[2] - a[2]) / l], y0 = red.real(a), s = { x: a[0], z: a[2], Y: y0, t: [n[1], -n[0]], n }; at(s.x, s.z, s.Y, s.t, s.n); const H = 2.75, N = 14; for (let k = 0; k < N; k++) box(-0.9, 0.9, -H - 1.6, -(k + 0.5) * (H / N), 0.62 + k * 0.29, 0.62 + (k + 1) * 0.29, TAN[k % 2], { top: COPE, open: 'b' }); for (const g of [1, -1]) box(g * 1.05 - 0.15, g * 1.05 + 0.15, -H - 1.6, 0.05, 0.62, 1.5, TAN[2], { top: COPE, open: 'b' }); }
  }

  // ---- the parapet: low, tan, in lengths with gaps between, each end painted white; along the beach a white rail on it ----
  function* parapet(P, i0, i1) {
    const always = (i) => red.railed?.(i) || red.wallAt(i) > 1.1, here = (i) => i > P.a + 3 && i < P.b - 4 && !red.bare?.(i) && (always(i) || (((i % 19) + 19) % 19 > 2 && rnd(Math.floor(i / 19), P.st) < 0.86)), G = (X, o) => { const p = red.at(X, 1, o); return p && [p[0], red.real(p), p[2]]; }; let c = 0;
    for (let i = Math.max(i0, P.a + 3); i < Math.min(i1, P.b - 3); i++) {
      if (!here(i)) continue; const A = G(i, 1.3), Z = G(i + 1, 1.3), A2 = G(i, 2.1), Z2 = G(i + 1, 2.1); if (!A || !Z || !A2 || !Z2) continue; world();
      const nn = (p, q) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; return [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; }, na = nn(A, A2), nz = nn(Z, Z2), sand = red.sandAt(i) > 0.4, h = sand ? 0.42 : 0.6, w = 0.2, r = (n) => rnd(i, n), M = [(A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2 + 0.3, (A[2] + Z[2]) / 2];
      const pt = (t, v, g, d = 0) => [mix(A[0] + na[0] * g * (w + d), Z[0] + nz[0] * g * (w + d), t), mix(A[1], Z[1], t) + v, mix(A[2] + na[1] * g * (w + d), Z[2] + nz[1] * g * (w + d), t)];
      for (const g of [1, -1]) { quad(pt(0, g > 0 ? -0.7 : -0.25, g), pt(1, g > 0 ? -0.7 : -0.25, g), pt(1, h, g), pt(0, h, g), TAN[1], M); { const L = Math.hypot(Z[0] - A[0], Z[2] - A[2]) || 1, e = (X, v) => 0.11 * Math.sin((X[1] + v) * 17 + X[0] * 5.1 + X[2] * 3.7), F = (u, v, d = 0) => { const t = u / L; return pt(t + mix(e(A, v), e(Z, v), t) / L, v, g, d); }; mas.wall(F, L, g > 0 ? -0.5 : -0.1, h - 0.01, { hex: [TAN[0], TAN[1], TAN[2] ?? TAN[0], dim(TAN[1], 0.9), dim(TAN[0], 1.05), dim(TAN[1], 0.82)], cell: [0.42, 0.19], cover: 2, out: 0.035, gap: 0.008, key: 311 * r(70 + g), lite: true }); } quad(pt(0, h, g, 0.05), pt(1, h, g, 0.05), pt(1, h + 0.1, g, 0.05), pt(0, h + 0.1, g, 0.05), COPE, M); quad(pt(0, h, g, 0.05), pt(1, h, g, 0.05), pt(1, h, 0), pt(0, h, 0), COPE, [M[0], M[1] + 9, M[2]]); }
      quad(pt(0, h + 0.1, 1, 0.05), pt(1, h + 0.1, 1, 0.05), pt(1, h + 0.1, -1, 0.05), pt(0, h + 0.1, -1, 0.05), COPE, [M[0], M[1] - 9, M[2]]);
      for (const e of [0, 1]) if (!here(e ? i + 1 : i - 1)) { const f = e ? 1 : 0, b = e ? 0.72 : 0.28, o = e ? 1.02 : -0.02, V = (t, v, g) => pt(t, v, g, 0.065), E = (x) => [x[0], x[1], x[2]]; for (const g of [1, -1]) quad(E(V(b, -0.2, g)), E(V(o, -0.2, g)), E(V(o, h + 0.115, g)), E(V(b, h + 0.115, g)), WHITE, M); quad(V(o, -0.3, 1), V(o, -0.3, -1), V(o, h + 0.115, -1), V(o, h + 0.115, 1), WHITE, M); quad(V(b, h + 0.115, 1), V(o, h + 0.115, 1), V(o, h + 0.115, -1), V(b, h + 0.115, -1), WHITE, [M[0], M[1] - 9, M[2]]); void f; }
      if (sand) { const a = pt(0, 0, 0), b = pt(1, 0, 0), y = h + 0.1, U = (p, v) => [p[0], p[1] + v, p[2]]; bar(U(a, y), U(a, y + 0.72), 0.07, 0.07, WHITE); for (const v of [0.36, 0.7]) bar(U(a, y + v), U(b, y + v), 0.055, 0.055, WHITE); if (red.sandAt(i + 1) <= 0.4 || !here(i + 1)) bar(U(b, y), U(b, y + 0.72), 0.07, 0.07, WHITE); }
      mas.done(); if (++c % 14 === 0) yield 'red parapet';
    }
  }

  // ---- a villa: rendered walls, orange tiles, shutters, a balcony over the terrace ----
  function villa(s, r) {
    at(s.x, s.z, s.Y, s.t, s.n); const a = s.W / 2, f = s.D / 2, base = s.lo - s.Y - 0.8, E0 = 6.3, wall = pick([0xf6ecd8, 0xf2cfa8, 0xecbd90, 0xf0c08c, 0xfbf5e6], r()), shut = pick([0x5f8f9a, 0x7d9a86, 0x4f7f93, 0x9a5a44], r()), front = (u, v, d = 0) => [u, v, f + d], rear = (u, v, d = 0) => [-u, v, -f - d], sideF = (g) => (u, v, d = 0) => [g * (a + d), v, -g * u];
    const flat = (F, u0, u1, v0, v1, d, hex) => quad(F(u0, v0, d), F(u1, v0, d), F(u1, v1, d), F(u0, v1, d), hex, [0, v0, 0]);
    const win = (F, u, v, w, h) => { flat(F, u - w / 2 - 0.12, u + w / 2 + 0.12, v - 0.1, v + h + 0.14, 0.02, TRIM); glow(F(u - w / 2, v, 0.035), F(u + w / 2, v, 0.035), F(u + w / 2, v + h, 0.035), F(u - w / 2, v + h, 0.035), GLASS, r() < 0.45 ? WARM : DARK); flat(F, u - 0.03, u + 0.03, v, v + h, 0.045, TRIM); for (const g of [1, -1]) flat(F, Math.min(u + g * (w / 2 + 0.1), u + g * (w + 0.06)), Math.max(u + g * (w / 2 + 0.1), u + g * (w + 0.06)), v - 0.02, v + h + 0.04, 0.06, shut); };
    box(-a, a, 0, E0, -f, f, wall, { open: 'bt' }); box(-a - 0.08, a + 0.08, base, 0.35, -f - 0.08, f + 0.08, TAN[1]);
    for (const F of [front, rear]) { flat(F, -a, a, 3.12, 3.3, 0.03, TRIM); const n = s.W > 11.5 ? 4 : 3; for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * (s.W / n); win(F, u, 4.05, 0.95, 1.55); if (F === front && k === Math.floor(n / 2)) { flat(F, u - 0.75, u + 0.75, 0.35, 2.75, 0.02, TRIM); flat(F, u - 0.6, u + 0.6, 0.35, 2.6, 0.04, shut); } else win(F, u, 0.95, 0.95, 1.6); } }
    for (const g of [1, -1]) { const F = sideF(g); flat(F, -f, f, 3.12, 3.3, 0.03, TRIM); for (const u of [-f * 0.45, f * 0.45]) { win(F, u, 4.05, 0.85, 1.5); if (r() < 0.7) win(F, u, 0.95, 0.85, 1.5); } }
    // the balcony, and a roof over the terrace's end
    const b = a * 0.52, u0 = r() < 0.5 ? -a + b : a - b; box(u0 - b, u0 + b, 3.1, 3.3, f, f + 1.5, TRIM, { open: 'r' }); for (const g of [1, -1]) box(u0 + g * (b - 0.16) - 0.16, u0 + g * (b - 0.16) + 0.16, 0, 3.1, f + 1.15, f + 1.47, wall); bar([u0 - b, 4.25, f + 1.44], [u0 + b, 4.25, f + 1.44], 0.09, 0.08, WHITE); for (const g of [1, -1]) bar([u0 + g * (b - 0.04), 4.25, f], [u0 + g * (b - 0.04), 4.25, f + 1.44], 0.09, 0.08, WHITE); for (let u = u0 - b + 0.05; u <= u0 + b; u += 0.42) bar([u, 3.3, f + 1.44], [u, 4.25, f + 1.44], 0.05, 0.05, WHITE);
    const T = 2.9, gr = base - 0.6; box(-a - 1.4, a + 1.4, gr, 0.02, f, f + T, TAN[0], { open: 'r', top: 0xdcb48a }); for (const [p, q] of [[[-a - 1.3, f + T - 0.12], [a + 1.3, f + T - 0.12]], [[-a - 1.3, f + 0.1], [-a - 1.3, f + T - 0.12]], [[a + 1.3, f + 0.1], [a + 1.3, f + T - 0.12]]]) box(Math.min(p[0], q[0]) - 0.12, Math.max(p[0], q[0]) + 0.12, 0, 0.75, Math.min(p[1], q[1]) - 0.12, Math.max(p[1], q[1]) + 0.12, wall, { top: TRIM });
    B.roof({ U: a + 0.55, W: f + 0.55, y: E0 - 0.05, rise: (f + 0.55) * 0.36, hip: f + 0.5, rows: 6, cols: Math.round(s.W * 1.1), lip: 0.05, hex: TILE, edge: 0xb35a36, under: 0xeadfc8, cap: 0xd57a4c, seed: s.k + 1 });
    const cu = (r() - 0.5) * a; box(cu - 0.32, cu + 0.32, E0 + 0.5, E0 + 2.5, -f * 0.4 - 0.32, -f * 0.4 + 0.32, wall, { open: 'b' }); box(cu - 0.42, cu + 0.42, E0 + 2.5, E0 + 2.66, -f * 0.4 - 0.42, -f * 0.4 + 0.42, TILE[0], { open: '' });
  }
  void clamp; return { viaduct, rock, beach, parapet, villa };
}
