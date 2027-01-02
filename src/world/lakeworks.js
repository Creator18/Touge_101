// What is built beside England's lake (lake.js lays it out; design/zones/lakeside.md): the low slate wall along the water, the mossed
// wall that holds the wood back, field walls, a boathouse with its dock, a jetty with a steam yacht, the hotel on its lawn, boats.
// Built into the dock kit D (harbour.js), with the smaller pieces of english.js (E). Boats are stand-ins until the owner's models come.
//
//   const W = lakeWorks(D, E, lake);   yield* W.walls(P, i0, i1)   W.boathouse(s, r)   W.hotel(s, r)   W.jetty(j, r)   W.boat(b, r)   W.bits(P, here, r)

import { LAKE } from './lake.js';

const mix = (a, b, t) => a + (b - a) * t, pick = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const dim = (hex, k) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return (f(16) << 16) | (f(8) << 8) | f(0); };
// (stone is never let greener than this: the seasons take anything greener for a leaf, and the wall goes to red brick in autumn)
const blend = (a, b, t) => { const f = (s) => Math.round(mix((a >> s) & 255, (b >> s) & 255, clamp(t))), r = f(16), l = f(0), g = Math.min(f(8), Math.max(r, l) + 2); return (r << 16) | (g << 8) | l; };
const SLATE = [0x74807f, 0x83908c, 0x667270, 0x8d9290, 0x7b8a88], MOSS = [0x7fa63e, 0x6b9438, 0x8fb348], WMOSS = [0x6f7350, 0x7a7e59, 0x65684a], /* (olive: any greener and the seasons take it for leaves, and the wall goes to red brick in autumn) */ CRAG = [0x7d8489, 0x889094, 0x737a80, 0x8f9596], ROOF = [0x56657a, 0x61718a, 0x4d5b70, 0x6a7a86], GLASS = 0x36424f, WARM = 0xffd890, DARK = 0x0d1018, RENDER = 0xf0eadb, TRIM = 0x2f4a55, OAKWOOD = 0x8a6a48, PALEWOOD = 0xb39a78, VARNISH = 0x9a5a2c, CREAM = 0xf3ecd8;

export function lakeWorks(D, E, lake) {
  const { B, glow } = D, { slope } = E, drop = lake.drop, box = (...a) => B.box(...a), quad = (...a) => B.quad(...a), bar = (...a) => B.bar(...a);
  const at = (x, z, Y, t, n) => { B.anchor = [x, z]; B.k = 1; B.yaw = Math.atan2(n[0], n[1]); B.o = [x, Y, z]; B.F = (u, v, w) => [x + t[0] * u + n[0] * w, drop(Y + v, z), z + t[1] * u + n[1] * w]; };
  const frame = (s) => at(s.x, s.z, s.Y, s.t, s.n), world = () => { B.anchor = null; B.k = 1; B.F = (x, Y, z) => [x, drop(Y, z), z]; };
  const front = (w) => (a, v, d = 0) => [a, v, w + d], rear = (w) => (a, v, d = 0) => [-a, v, w - d], side = (g, u) => (a, v, d = 0) => [u + g * d, v, -g * a];
  const flat = (f, a0, a1, v0, v1, d, hex) => quad(f(a0, v0, d), f(a1, v0, d), f(a1, v1, d), f(a0, v1, d), hex), pane = (f, a0, a1, v0, v1, d, on) => glow(f(a0, v0, d), f(a1, v0, d), f(a1, v1, d), f(a0, v1, d), GLASS, on ? WARM : DARK);
  function win(f, r, a, v, w, h, { hex = 0xf4f1e6, lit = 0.4, bars = 1 } = {}) {
    const x = w / 2; flat(f, a - x - 0.1, a + x + 0.1, v - 0.06, v + h + 0.1, 0.012, TRIM); flat(f, a - x, a + x, v, v + h, 0.02, hex); pane(f, a - x + 0.06, a + x - 0.06, v + 0.06, v + h - 0.06, 0.028, r() < lit); for (let k = 1; k <= bars; k++) { const u = a - x + (w * k) / (bars + 1); flat(f, u - 0.03, u + 0.03, v, v + h, 0.036, hex); } flat(f, a - x, a + x, v + h * 0.55 - 0.03, v + h * 0.55 + 0.03, 0.038, hex);
    quad(f(a - x - 0.16, v - 0.08, 0.13), f(a + x + 0.16, v - 0.08, 0.13), f(a + x + 0.16, v - 0.02, 0), f(a - x - 0.16, v - 0.02, 0), 0xaab0ac); }
  // Slate rubble on a wall: long thin stones of other tones, a few mossed.
  const rubble = (f, a, v0, v1, r, n, moss = 0.12) => { for (let k = 0; k < n; k++) { const l = Math.min(0.45 + 1 * r(), a * 1.3), x = mix(-a, a - l, r()), y = mix(v0, v1 - 0.25, r()); flat(f, x, x + l, y, y + 0.12 + 0.16 * r(), 0.008, r() < moss ? pick(WMOSS, r()) : dim(pick(SLATE, r()), 0.86 + 0.28 * r())); } };
  const quoins = (f, a, v0, v1, hex) => { for (let v = v0, k = 0; v < v1 - 0.2; v += 0.36, k++) for (const g of [-1, 1]) { const l = k % 2 ? 0.55 : 0.32; flat(f, g > 0 ? a - l : -a, g > 0 ? a : -a + l, v, Math.min(v1, v + 0.33), 0.014, dim(hex, 0.94 + 0.1 * ((k * 7 + g) % 3) / 2)); } };
  // A round slate stack, the local kind.
  const stack = (u, w, v0, v1, r) => { D.smoke(u, v1 + 0.5, w, 0.22); B.lathe(u, w, [[0.46, v0], [0.42, v1]], 8, () => pick(SLATE, r())); B.lathe(u, w, [[0.54, v1], [0.54, v1 + 0.1]], 8, 0x59646a); for (const g of [-1, 1]) B.bar([u + g * 0.16, v1 + 0.05, w], [u, v1 + 0.5, w], 0.05, 0.3, 0x59646a); };

  // ---- the crag's rock: one broken face laid over the land. Buttresses a few metres wide, each its own depth and its own beds;
  // every bed is cut under at its foot, stands out, and ends in a ledge; the joints between lean, and so do the beds. ----
  function* crag(P, i0, i1) {
    const rnd = (a, b, n) => { const x = Math.sin(a * 71.3 + b * 157.1 + n * 311.7 + P.st * 23.9) * 43758.5453; return x - Math.floor(x); }, W = 2.1, BEDS = 7, joint = (k) => (k + 0.5 * (rnd(k, 0, 1) - 0.5)) * W, last = P.b - 8;
    const col = (i, h) => { const g = lake.roadY(i); let a = null; for (let q = 3; q < 28; q++) { const e = lake.row(i, q), y = lake.real(e[1]) - g; if (a && y >= h) { const t = clamp((h - a[1]) / Math.max(0.01, y - a[1])); return [mix(a[0][1][0], e[1][0], t), g + h, mix(a[0][1][2], e[1][2], t), mix(a[0][0], e[0], t)]; } a = [e, Math.max(y, a ? a[1] : -9)]; } return [a[0][1][0], g + h, a[0][1][2], a[0][0]]; };
    const face = (X, h) => { const i = Math.floor(X), t = X - i, A = col(i, h), Z = t > 1e-3 ? col(i + 1, h) : A; return A.map((v, n) => mix(v, Z[n], t)); };
    // One column of the face: side −1 a buttress's left edge, 0 its middle, 1 its right edge.
    const column = (k, e) => {
      const X = e < 0 ? joint(k) + 0.07 : e > 0 ? joint(k + 1) - 0.07 : mix(joint(k), joint(k + 1), 0.3 + 0.4 * rnd(k, 0, 2)), w = lake.cragW(P, P.m(X)), own = clamp((w - 0.3) / 0.35), H = 24 * lake.cragH(X) * w, deep = 0.35 + 1.5 * rnd(k, 0, 3) ** 1.5, shift = 0.9 * (rnd(k, 0, 4) - 0.5), out = [];
      const a = lake.row(Math.round(X), 1)[1], b = lake.row(Math.round(X), 14)[1], l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, nx = (a[0] - b[0]) / l, nz = (a[2] - b[2]) / l;
      const put = (h, d, n) => { const lean = (0.055 * h + 0.35 * (rnd(k + (e > 0 ? 1 : 0), Math.floor(n / 3), 5) - 0.5)) * own * (e ? 1 : 0.7), p = face(clamp(X + lean, P.a + 6, last), clamp(h, 0.12, 40)), q = own <= 0 ? -0.8 : mix(-0.6, Math.min(d, Math.max(0.12, p[3] - 2.4)), own); out.push([p[0] + nx * q, p[1], p[2] + nz * q]); };
      put(-0.2, 0.25, 0);
      for (let n = 0; n < BEDS; n++) { const y = (t) => H * clamp((t + (t > 0.01 ? shift + 0.35 * (rnd(k, Math.round(t), 6) - 0.5) + 0.12 * e : 0)) / BEDS, 0, 1), y0 = y(n), y1 = y(n + 1), D = y1 - y0, r = (q) => rnd(k * 3 + e, n, 10 + q), stand = deep * (0.6 + 0.8 * rnd(k, n, 7)) * (n === BEDS - 1 ? 0.5 : 1), mid = e === 0 ? 0.25 + 0.45 * r(1) : 0;
        put(y0 + 0.1 * D, 0.2 + 0.25 * stand, n * 3 + 1); put(y0 + (0.3 + 0.2 * r(2)) * D, 0.3 + stand + mid, n * 3 + 2); put(y1 - (0.04 + 0.1 * r(3)) * D, 0.28 + stand * (0.75 + 0.3 * r(4)) + mid * 0.8, n * 3 + 3); }
      put(H + 0.3, -0.8, BEDS * 3); return { C: out, own, n: [nx, nz] }; };
    let c = 0;
    for (let k = Math.floor(i0 / W) - 2; k * W < i1 + W; k++) { const x0 = joint(k); if (x0 < i0 || x0 >= i1 || x0 < P.a + 8 || joint(k + 1) > last - 2) continue; if (lake.cragW(P, P.m(x0)) < 0.3 && lake.cragW(P, P.m(joint(k + 1))) < 0.3) continue;
      const cols = [column(k, -1), column(k, 0), column(k, 1), column(k + 1, -1)]; world();
      // (which way round the face is wound: one answer for all of it, so the joints' sides, which look along the road, are not turned inside out)
      const O = cols[0].C[0], U = cols[2].C[0], V = cols[0].C.at(-2), e1 = U.map((v, n) => v - O[n]), e2 = V.map((v, n) => v - O[n]), out = (e1[1] * e2[2] - e1[2] * e2[1]) * cols[0].n[0] + (e1[0] * e2[1] - e1[1] * e2[0]) * cols[0].n[1] > 0, T = (a, b, d, hx) => (out ? B.tri(a, b, d, hx) : B.tri(a, d, b, hx));
      for (let j = 0; j < 3; j++) { const A = cols[j], Z = cols[j + 1]; if (A.own <= 0 && Z.own <= 0) continue;
        for (let n = 0; n < A.C.length - 1; n++) { const a = A.C[n], b = Z.C[n], c2 = Z.C[n + 1], d = A.C[n + 1], bed = Math.floor((n - 1) / 3), part = (n - 1) % 3, r = (q) => rnd(k * 3 + j, n, 30 + q);
          const run = Math.hypot(d[0] - a[0], d[2] - a[2]), rise = Math.max(0.01, d[1] - a[1]), ledge = part === 2 && run > rise * 0.9, seam = j === 2, wet = rnd(k, 0, 8) < 0.14;
          const rock = dim(pick(wet ? [0x626b72, 0x5a6269] : CRAG, rnd(k, bed, 9)), (seam ? 0.86 : 1) * (part === 0 ? 0.88 : 1) * (0.96 + 0.09 * r(1))), hx = ledge && r(2) < 0.75 ? pick([0x6c8f45, 0x7c944c, 0x5f8242, 0x8a8a4c], r(3)) : r(4) < 0.05 ? 0xa3a88f : rock;
          if (r(5) < 0.5) { T(a, b, c2, hx); T(a, c2, d, dim(hx, 0.96)); } else { T(a, b, d, hx); T(b, c2, d, dim(hx, 0.96)); } } }
      if (++c % 4 === 0) yield 'lake crag';
    }
  }

  // ---- walls along the road ----
  function* walls(P, i0, i1) {
    const T = lake.things(P), rnd = (i, n) => { const x = Math.sin(i * 97.3 + n * 193.7 + P.st * 41.9) * 43758.5453; return x - Math.floor(x); }, low0 = P.at('sweep', 0.55), low1 = P.at('bay', 0.15), f0 = P.at('front', 0), f1 = P.at('front', 1); let c = 0;
    const tall = (X) => { const m = P.m(X), e = (a, b, x) => clamp((x - a) / (b - a)), l = Math.max(e(low0 - 14, low0, m) * (1 - e(low1, low1 + 14, m)), e(f0 - 14, f0, m) * (1 - e(f1, f1 + 14, m))); return mix(1.12, 0.86, l); };
    const G = (X, sd, o) => { const p = lake.at(X, sd, o); return p && [p[0], lake.real(p), p[2]]; };
    // How mossed it is at a place: in patches some metres long that hang from the top.
    const lushAt = (X, v) => { const k = Math.floor(X / 2.2), t = X / 2.2 - k, e = t * t * (3 - 2 * t), n = mix(rnd(k, 400), rnd(k + 1, 400), e), n2 = rnd(Math.floor(X * 2), 401 + Math.floor(v * 6)); return 0.85 * clamp((v * 0.8 + n * 1.1 + n2 * 0.35 - 1.2) * 1.5); };
    for (let i = Math.max(i0, P.a + 4); i < Math.min(i1, P.b - 4); i++) {
      if (lake.hold(i) < 0.4) continue; const m = P.m(i), r = (n) => rnd(i, n), wooded = lake.shade(P, m, 3) > 0.55; world();
      const strip = (A, Z, nx, nz, h0, h1, w0, w1, hexes, rows, bothSides, mossTop) => { // a wall from A to Z: its near face in stones, its far one plain, flat stones on edge on top
        const M = [(A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2 + 0.4, (A[2] + Z[2]) / 2], pt = (t, v, g) => { const h = mix(h0, h1, t), w = mix(w0, w1, v) * g; return [mix(A[0], Z[0], t) + nx * w, mix(A[1], Z[1], t) - 0.4 * (1 - v) + h * v, mix(A[2], Z[2], t) + nz * w]; };
        // (the wall's own body is the dark of its joints; the stones lie on it, long and thin, no two alike, near in tone)
        for (const g of [1, -1]) { quad(pt(0, 0, g), pt(1, 0, g), pt(1, 1, g), pt(0, 1, g), bothSides && g < 0 ? 0x5b6a70 : 0x4c5a60, M); if (g < 0) continue; let v = 0.2; for (let q = 0; q < rows; q++) { const v1 = q === rows - 1 ? 0.99 : v + (0.8 / rows) * (0.8 + 0.4 * r(q + 3)); let t = -0.12 * r(q + 7); for (let e = 0; e < 7 && t < 0.98; e++) { const t1 = Math.min(1, t + 0.13 + 0.17 * r(q * 7 + e + 90)); const M2 = lushAt(i + t, v1) * (wooded ? 1 : 0.35), hx = blend(dim(pick(hexes, r(q * 7 + e + 130)), 0.95 + 0.1 * r(q * 7 + e + 170)), pick(WMOSS, r(q + e + 210)), M2); quad(pt(Math.max(0, t) + 0.008, v + 0.02, g * 1.05), pt(t1 - 0.008, v + 0.02, g * 1.05), pt(t1 - 0.008, v1 - 0.02, g * 1.07), pt(Math.max(0, t) + 0.008, v1 - 0.02, g * 1.07), hx, M); t = t1; } v = v1; } }
        for (let k = 0; k < 4; k++) { const t0 = (k + 0.02) / 4, t1 = (k + 0.94) / 4, h = 0.13 + 0.12 * r(k + 40), a = [pt(t0, 1, 1), pt(t1, 1, 1), pt(t1, 1, -1), pt(t0, 1, -1)], b = a.map((p, n) => [mix(p[0], M[0], 0), p[1] + h - (n === 1 || n === 2 ? 0.04 : 0), mix(p[2], M[2], 0)]), hx = blend(dim(pick(SLATE, r(k + 44)), 1.02 + 0.14 * r(k + 48)), pick(WMOSS, r(k + 54)), (mossTop ? 1.1 : 0.3) * lushAt(i + t0, 1.2)), C = [(a[0][0] + a[2][0]) / 2, a[0][1] + 0.05, (a[0][2] + a[2][2]) / 2]; for (let n = 0; n < 4; n++) quad(a[n], a[(n + 1) % 4], b[(n + 1) % 4], b[n], hx, C); quad(b[0], b[1], b[2], b[3], dim(hx, 1.06), C); }
      };
      const gap = T.gaps.some((g) => Math.abs(i + 0.5 - g) < 1.2), A = G(i, 1, 1.42), Z = G(i + 1, 1, 1.42);
      if (!gap && A && Z) { const l = Math.hypot(Z[0] - A[0], Z[2] - A[2]) || 1, nx = -(Z[2] - A[2]) / l, nz = (Z[0] - A[0]) / l; strip(A, Z, nx, nz, tall(i), tall(i + 1), 0.27, 0.21, SLATE, 4, true, wooded); }
      const ms = lake.moss(P, m), ms1 = lake.moss(P, P.m(i + 1));
      if (ms > 0.02 || ms1 > 0.02) { // the hill held back: a leaning face of slate, bright with moss, earth behind
        const V = (X, w, o, v) => { const p = G(X, -1, o), h = (1.75 + 0.5 * rnd(Math.round(X), 60)) * w; return [p[0], G(X, -1, 1.6)[1] - 0.25 + (h + 0.25) * v, p[2]]; }, F = [0, 1].map((n) => { const w = n ? ms1 : ms; return [0, 0.34, 0.68, 1].map((v) => V(i + n, w, 2.0 + 0.42 * v, v)); }), back = [G(i, -1, 6.4), G(i + 1, -1, 6.4)], ref = [back[0][0], -99, back[0][2]], refB = [back[0][0], F[0][1][1], back[0][2]];
        const L3 = (t, v) => { const q = Math.min(2, Math.floor(v * 3)), f = v * 3 - q; return [0, 1, 2].map((e) => mix(mix(F[0][q][e], F[0][q + 1][e], f), mix(F[1][q][e], F[1][q + 1][e], f), t)); }, fx = -(F[1][0][2] - F[0][0][2]), fz = F[1][0][0] - F[0][0][0], fl = Math.hypot(fx, fz) || 1, sg = (F[0][0][0] - refB[0]) * fx + (F[0][0][2] - refB[2]) * fz > 0 ? 1 : -1, out = (p, d) => [p[0] + (sg * fx * d) / fl, p[1], p[2] + (sg * fz * d) / fl];
        quad(L3(0, 0), L3(1, 0), L3(1, 1), L3(0, 1), 0x43544a, refB); let v = 0.1; for (let q = 0; q < 8; q++) { const v1 = q === 7 ? 1 : v + 0.112 * (0.75 + 0.5 * r(q + 160)); let t = -0.15 * r(q + 170); for (let e = 0; e < 6 && t < 0.98; e++) { const t1 = Math.min(1, t + 0.15 + 0.22 * r(q * 5 + e + 180)), hx = blend(dim(pick(SLATE, r(q * 5 + e + 210)), 0.9 + 0.14 * r(q * 5 + e + 240)), pick(WMOSS, r(q * 5 + e + 270)), 1.25 * lushAt(i + t, v1 * 1.25)), d = 0.02 + 0.05 * r(q * 5 + e + 300), a0 = Math.max(0, t) + 0.008; quad(out(L3(a0, v + 0.012), d), out(L3(t1 - 0.008, v + 0.012), d), out(L3(t1 - 0.008, v1 - 0.012), d), out(L3(a0, v1 - 0.012), d), hx, refB); t = t1; } v = v1; }
        for (let n = 0; n < 2; n++) { const t0 = n / 2, t1 = (n + 1) / 2, L = (a, b, t) => [0, 1, 2].map((e) => mix(a[e], b[e], t)); quad(L(F[0][3], F[1][3], t0), L(F[0][3], F[1][3], t1), L(back[0], back[1], t1), L(back[0], back[1], t0), pick([0x6a8f3c, 0x7a7f44, 0x5d8238], r(84 + n)), ref); }
      } else if (lake.field(P, m) && lake.field(P, P.m(i + 1))) { const a = G(i, -1, 3.4), b = G(i + 1, -1, 3.4); if (a && b) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; strip(a, b, (b[2] - a[2]) / l, -(b[0] - a[0]) / l, 1.22, 1.22, 0.33, 0.22, SLATE, 4, true, false); } }
      if (++c % 10 === 0) yield 'lake walls';
    }
  }

  // ---- the boathouse: slate rubble, its gable to the water over a round-headed dock; doors to the land behind ----
  function boathouse(s, r) {
    frame(s); const a = s.W / 2, f = s.D / 2, E0 = 3.7, R = E0 + 2.75, v0 = -2.6, c = SLATE[0], hw = 1.6, spring = 1.15, n = 8;
    for (const g of [-1, 1]) { flat(side(g, g * a), -f, f, v0, E0, 0, c); rubble(side(g, g * a), f - 0.6, 0.1, E0, r, 26); quoins(side(g, g * a), f, 0, E0, 0x9aa5a2); }
    B.poly([[a, v0, -f], [-a, v0, -f], [-a, E0, -f], [0, R, -f], [a, E0, -f]], c); rubble(rear(-f), a - 0.5, 1.2, E0, r, 12);
    // the front, round its arch
    const arc = Array.from({ length: n + 1 }, (_, k) => { const t = Math.PI * (1 - k / n); return [Math.cos(t) * hw, spring + Math.sin(t) * 1.35]; }), top = [[-a, E0], [-a * 0.75, E0], [-a * 0.5, mix(E0, R, 0.5)], [-a * 0.25, mix(E0, R, 0.75)], [0, R], [a * 0.25, mix(E0, R, 0.75)], [a * 0.5, mix(E0, R, 0.5)], [a * 0.75, E0], [a, E0]].map(([u], k) => { const q = -a + (2 * a * k) / n; void u; return [q, E0 + (R - E0) * (1 - Math.abs(q) / a)]; });
    for (const g of [-1, 1]) quad([g * a, v0, f], [g * hw, v0, f], [g * hw, spring, f], [g * a, spring, f], c, [0, 0, 0]);
    for (const g of [-1, 1]) B.tri([g * a, spring, f], [g * hw, spring, f], [g * a, E0, f], c, [0, 1, 0]); for (let k = 0; k < n; k++) quad([...arc[k], f], [...arc[k + 1], f], [...top[k + 1], f], [...top[k], f], c, [0, 1, 0]);
    rubble((x, v, d = 0) => [x, v, f + d], a - 0.6, 3.0, E0 + 0.3, r, 9); for (const g of [-1, 1]) rubble((x, v, d = 0) => [g * (hw + 0.95) + x, v, f + d], 0.85, 0.1, 2.9, r, 6);
    for (let k = 0; k < n; k++) { const t0 = Math.PI * (1 - k / n), t1 = Math.PI * (1 - (k + 0.9) / n), P = (t, q) => [Math.cos(t) * (hw + q), spring + Math.sin(t) * (1.35 + q), f + 0.03]; quad(P(t0, 0), P(t1, 0), P(t1, 0.38), P(t0, 0.38), dim(0xa7b1ac, 0.92 + 0.14 * r()), [0, 1, 0]); quad([arc[k][0], arc[k][1], f], [arc[k + 1][0], arc[k + 1][1], f], [arc[k + 1][0], arc[k + 1][1], f - 0.7], [arc[k][0], arc[k][1], f - 0.7], dim(c, 0.6), [0, 9, 0]); }
    for (const g of [-1, 1]) quad([g * hw, v0, f], [g * hw, spring, f], [g * hw, spring, f - 0.7], [g * hw, v0, f - 0.7], dim(c, 0.6), [g * 9, 0, f]);
    quad([-hw - 0.3, v0, f - 0.7], [hw + 0.3, v0, f - 0.7], [hw + 0.3, spring + 1.7, f - 0.7], [-hw - 0.3, spring + 1.7, f - 0.7], 0x121820, [0, 0, -9]); // (dark inside)
    for (const g of [-1, 1]) { quad([g * hw, 0.18, f + 0.02], [g * (hw + 0.12), 0.18, f + 1.35], [g * (hw + 0.12), 2.2, f + 1.35], [g * hw, 2.45, f + 0.02], 0x2f5a62, [g * 9, 1, f]); quad([g * hw + g * 0.05, 0.18, f + 0.02], [g * (hw + 0.17), 0.18, f + 1.35], [g * (hw + 0.17), 2.2, f + 1.35], [g * hw + g * 0.05, 2.45, f + 0.02], 0x27505a, [0, 1, f]); } // (its doors, folded back)
    win((x, v, d = 0) => [x, v, f + d], r, 0, 4.25, 1.0, 1.0, { lit: 0.2 });
    for (const g of [1, -1]) slope([g * (a + 0.32), E0 - 0.24, g * (f + 0.35)], [g * (a + 0.32), E0 - 0.24, -g * (f + 0.35)], [0, R + 0.1, -g * (f + 0.35)], [0, R + 0.1, g * (f + 0.35)], 8, 11, [...ROOF, ...(g > 0 ? [0x6a6e58] : [])], r, { lip: 0.05, ink: 0 });
    box(-0.14, 0.14, R + 0.04, R + 0.24, -f - 0.36, f + 0.36, 0x7b8a92, { open: 'b' }); for (const w of [f + 0.36, -f - 0.36]) for (const g of [1, -1]) bar([g * (a + 0.32), E0 - 0.3, w], [0, R + 0.02, w], 0.24, 0.05, 0xe9e4d4);
    // the stair up its side to the loft over the dock, on the land end; a door
    const u = a; for (let k = 0; k < 9; k++) box(u, u + 1.05, -0.4, 0.75 + k * 0.23, -f + 0.8 + k * 0.32, -f + 1.14 + k * 0.32, pick(SLATE, r()), { top: 0x9aa5a2 }); box(u, u + 1.05, -0.4, 2.8, -f + 3.66, -f + 5.1, SLATE[1], { top: 0x9aa5a2 }); { const F = side(1, u), w = f - 4.4; flat(F, w - 0.5, w + 0.5, 2.82, 3.68, 0.03, 0x2f5a62); }
    { const F = rear(-f); flat(F, -0.62, 0.62, 0.6, 2.75, 0.02, 0xe9e4d4); flat(F, -0.52, 0.52, 0.6, 2.65, 0.03, 0x2f5a62); }
    for (const g of [-1, 1]) { const x = g > 0 ? hw + 0.25 : -a; box(x, g > 0 ? a : -hw - 0.25, -2, 0.45, f, f + 2.4, SLATE[2], { top: 0x9aa5a2 }); } bar([-a + 0.4, 0.45, f + 2.1], [-a + 0.4, 1.35, f + 2.1], 0.14, 0.14, OAKWOOD);
  }

  // ---- the jetty: planks on posts, a lamp and a life-ring at its end ----
  function jetty(j, r) {
    at(j.x, j.z, LAKE, [0, -1], [1, 0]); const h = 0.72, W = 1.25, L = j.L; for (let w = -3.2; w < L; w += 0.42) box(-W, W, h - 0.07, h, w, w + 0.37, dim(PALEWOOD, 0.86 + 0.24 * r()), { open: '' });
    for (const g of [-1, 1]) bar([g * (W - 0.2), h - 0.16, -3], [g * (W - 0.2), h - 0.16, L - 0.1], 0.18, 0.12, OAKWOOD); for (let w = 1; w <= L; w += 3.9) for (const g of [-1, 1]) B.tube([[g * (W + 0.02), -2.4, w, 0.13], [g * (W + 0.02), h + (w > L - 4 ? 0.75 : 0.35), w, 0.12]], 6, 0x6f5a44);
    for (const [a, b] of [[-3.2, -1.8]]) box(-W, W, -0.6, h - 0.08, a, b, SLATE[0], { top: SLATE[1] });
    at(j.x + L - 0.5, j.z, LAKE + h, [0, -1], [1, 0]); bar([W - 0.2, 0, 0], [W - 0.2, 3, 0], 0.1, 0.1, TRIM); box(W - 0.38, W - 0.02, 3, 3.08, -0.18, 0.18, TRIM, { open: '' }); for (const [a, b, c2, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) glow([W - 0.2 + a * 0.13, 3.08, b * 0.13], [W - 0.2 + c2 * 0.13, 3.08, d * 0.13], [W - 0.2 + c2 * 0.16, 3.42, d * 0.16], [W - 0.2 + a * 0.16, 3.42, b * 0.16], 0xf6efd6, 0xffd68a); B.lathe(W - 0.2, 0, [[0.27, 3.42], [0, 3.66]], 6, TRIM); D.flare(W - 0.2, 3.25, 0, 1.3, 0xffd890);
    bar([-W + 0.2, 0, 0], [-W + 0.2, 1.25, 0], 0.1, 0.1, 0xf3efe4); for (let k = 0; k < 10; k++) { const t0 = k * 0.6283, t1 = t0 + 0.6283, P = (t, q) => [-W + 0.2 + Math.cos(t) * q, 0.95 + Math.sin(t) * q, 0.1]; quad(P(t0, 0.2), P(t0, 0.36), P(t1, 0.36), P(t1, 0.2), k % 5 < 2 ? 0xf6f2e8 : 0xe0492f, [-W + 0.2, 0.95, -5]); }
  }

  // ---- the hotel: rendered, slate roofs, bays at both ends, a glazed veranda, a lawn before it ----
  function hotel(s, r) {
    frame(s); const a = s.W / 2, f = s.D / 2, base = s.lo - s.Y - 0.6, E0 = 7.7, R = 11.3, fr = (x, v, d = 0) => [x, v, f + d]; box(-a - 0.1, a + 0.1, base, 0.45, -f - 0.1, f + 0.1, SLATE[1], { open: 'b' }); rubble((x, v, d = 0) => [x, v, f + 0.1 + d], a, Math.max(base, -1), 0.4, r, 20);
    box(-a, a, 0.45, E0, -f, f, RENDER, { open: 'bt' }); for (const F of [fr, rear(-f)]) { quoins(F, a, 0.45, E0, 0xb7beb6); flat(F, -a, a, 4.05, 4.2, 0.03, 0xb7beb6); } for (const g of [-1, 1]) { quoins(side(g, g * a), f, 0.45, E0, 0xb7beb6); flat(side(g, g * a), -f, f, 4.05, 4.2, 0.03, 0xb7beb6); }
    const roof = (u0, u1, w0, w1, e, h, hip) => { const o = 0.45, U0 = u0 - o, U1 = u1 + o, W0 = w0 - o, W1 = w1 + o, m = (W0 + W1) / 2, y = e - 0.05; slope([U0, y, W1], [U1, y, W1], [U1 - hip, h, m], [U0 + hip, h, m], 9, Math.round((U1 - U0) / 1.5), ROOF, r, { lip: 0.03 }); slope([U1, y, W0], [U0, y, W0], [U0 + hip, h, m], [U1 - hip, h, m], 6, Math.round((U1 - U0) / 2), ROOF, r, { lip: 0.03 }); slope([U1, y, W1], [U1, y, W0], [U1 - hip, h, m], [U1 - hip, h, m], 8, 6, ROOF, r, { lip: 0.03 }); slope([U0, y, W0], [U0, y, W1], [U0 + hip, h, m], [U0 + hip, h, m], 8, 6, ROOF, r, { lip: 0.03 });
      quad([U0, y, W0], [U1, y, W0], [U1, y, W1], [U0, y, W1], 0xe9e4d4, [0, 99, 0]); for (const w of [W0, W1]) bar([U0, y - 0.05, w], [U1, y - 0.05, w], 0.2, 0.1, TRIM); for (const u of [U0, U1]) bar([u, y - 0.05, W0], [u, y - 0.05, W1], 0.2, 0.1, TRIM); bar([U0 + hip, h + 0.05, m], [U1 - hip, h + 0.05, m], 0.18, 0.24, 0x7b8a92); };
    roof(-a, a, -f, f, E0, R, 5.6);
    // canted bays, two storeys, each with its own little roof
    for (const g of [-1, 1]) { const u = g * 7.6, Q = [[-2, 0], [-1.25, 1.35], [1.25, 1.35], [2, 0]].map(([x, w]) => [u + x, f + w]); for (let k = 0; k < 3; k++) { const [p, q] = [Q[k], Q[k + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, (q[0] - p[0]) / l], F = (x, v, d = 0) => [mix(p[0], q[0], 0.5 + x / l) - n[0] * d, v, mix(p[1], q[1], 0.5 + x / l) + n[1] * d]; flat(F, -l / 2, l / 2, base, 7.5, 0, RENDER); flat(F, -l / 2, l / 2, base, 0.45, 0.02, SLATE[1]); for (const v of [1.15, 4.75]) win(F, r, 0, v, l - 0.42, v < 2 ? 2.3 : 2, { lit: 0.55, bars: k === 1 ? 2 : 0 }); }
      const c = [u, 9.4, f - 0.6]; for (let k = 0; k < 3; k++) { const o = (p) => [u + (p[0] - u) * 1.14, 7.45, f + (p[1] - f) * 1.18]; B.tri(o(Q[k]), o(Q[k + 1]), c, ROOF[k], [u, 5, f]); } bar([u - 2.25, 7.44, f + 0.1], [u - 1.4, 7.44, f + 1.55], 0.18, 0.1, TRIM); bar([u - 1.4, 7.44, f + 1.55], [u + 1.4, 7.44, f + 1.55], 0.18, 0.1, TRIM); bar([u + 1.4, 7.44, f + 1.55], [u + 2.25, 7.44, f + 0.1], 0.18, 0.1, TRIM); }
    for (const u of [-3.6, -1.2, 1.2, 3.6]) win(fr, r, u, 4.8, 1.15, 1.9); // the middle, and the veranda under it
    for (const u of [-3.7, -2, 2, 3.7]) win(fr, r, u, 1.0, 1.2, 2.3, { lit: 0.8 }); flat(fr, -0.85, 0.85, 0.45, 3.1, 0.02, 0xf4f1e6); flat(fr, -0.7, 0.7, 0.45, 2.75, 0.03, 0x2b5f6e); pane(fr, -0.7, 0.7, 2.8, 3.05, 0.035, true);
    box(-5.2, 5.2, base, 0.42, f, f + 2.5, SLATE[1], { top: 0xaab0ac }); for (let k = 0; k <= 6; k++) bar([-5.1 + k * 1.7, 0.42, f + 2.4], [-5.1 + k * 1.7, 3.35, f + 2.4], 0.11, 0.11, 0xf4f1e6); bar([-5.2, 3.35, f + 2.4], [5.2, 3.35, f + 2.4], 0.2, 0.12, 0xf4f1e6); slope([-5.35, 3.4, f + 2.6], [5.35, 3.4, f + 2.6], [5.35, 4.0, f + 0.02], [-5.35, 4.0, f + 0.02], 2, 8, [0x7f949c, 0x8aa0a8], r, { lip: 0.02 }); quad([-5.35, 3.38, f + 2.6], [5.35, 3.38, f + 2.6], [5.35, 3.96, f], [-5.35, 3.96, f], 0xd9dcd0, [0, 99, f]); for (let k = 0; k < 3; k++) box(-1.3, 1.3, base, 0.42 - (k + 1) * 0.14, f + 2.5 + k * 0.32, f + 2.82 + k * 0.32, 0xaab0ac);
    for (const u of [-3.4, 0, 3.4]) { const w = f - 1.9; box(u - 0.75, u + 0.75, 8.2, 9.7, w - 2, w + 0.1, RENDER, { open: 'b' }); win((x, v, d = 0) => [x, v, w + 0.1 + d], r, u, 8.55, 0.95, 1.0); for (const g of [-1, 1]) quad([u + g * 0.98, 9.62, w + 0.3], [u + g * 0.98, 9.62, w - 2.6], [u, 10.5, w - 2.6], [u, 10.5, w + 0.3], ROOF[1], [u, 9, w]); B.tri([u - 0.9, 9.68, w + 0.12], [u + 0.9, 9.68, w + 0.12], [u, 10.42, w + 0.12], RENDER, [u, 9.9, w - 1]); }
    for (const g of [-1, 1]) for (const [w, k] of [[-2.6, 0], [2.6, 1]]) win(side(g, g * a), r, w, k ? 1.1 : 4.8, 1.1, 1.9); for (const [w, v] of [[-2.6, 1.1], [2.6, 4.8]]) for (const g of [-1, 1]) win(side(g, g * a), r, w, v, 1.1, 1.9); for (const u of [-8, -4, 0, 4, 8]) for (const v of [1.1, 4.8]) win(rear(-f), r, u, v, 1.1, 1.8);
    for (const u of [-6.5, 6.5]) stack(u, -0.5, 9, 12.6, r); for (const u of [-2, 2.6]) stack(u, -2, 9.4, 12.6, r);
    for (const [u, w] of [[-6.5, 10], [5.5, 9.4], [8.6, 11]]) { const v = -0.35; B.lathe(u, w, [[0.42, v + 0.72], [0.42, v + 0.76]], 8, 0xf4f1e6); bar([u, v - 0.5, w], [u, v + 0.74, w], 0.06, 0.06, TRIM); for (const g of [-1, 1]) { box(u + g * 0.85 - 0.22, u + g * 0.85 + 0.22, v - 0.3, v + 0.42, w - 0.22, w + 0.22, 0xf4f1e6, { inset: 0.03 }); } bar([u, v + 0.7, w], [u, v + 2.3, w], 0.05, 0.05, OAKWOOD); B.lathe(u, w, [[1.3, v + 1.95], [0, v + 2.45]], 8, (q, j) => (j % 2 ? 0xf6f2e8 : 0x3f8fa8), { cap: false }); }
  }

  // ---- boats (stand-ins) ----
  function boat(b, r) {
    const n = [Math.sin(b.yaw), Math.cos(b.yaw)], ashore = b.kind === 'ashore'; let Y = LAKE; if (ashore) { const P = lake.near(Math.floor(b.X), Math.floor(b.X) + 1)[0]; Y = P ? lake.high(P, b.x, b.z, true) : LAKE + 0.5; } at(b.x, b.z, Y, [n[1], -n[0]], n);
    if (b.kind === 'yacht') { const L = 20, h = D.hull({ L, W: 3.7, D: 1.0, rise: 0.75, n: 9, side: 0x24505e, stripe: 0xd9b34a, deck: 0xc7a26a, deckAt: 0.4, low: 0x7a2f28, drop: 0.7 }), y = h.deck; box(-1.2, 1.2, y, y + 1.75, -6.5, 1.8, VARNISH, { inset: 0.06, top: CREAM }); for (const g of [-1, 1]) for (let k = 0; k < 7; k++) { const w = -6 + k * 1.12, u = g * 1.18; glow([u + g * 0.02, y + 0.75, w - g * -0.0], [u + g * 0.02, y + 0.75, w + 0.8], [u - g * 0.01, y + 1.45, w + 0.8], [u - g * 0.01, y + 1.45, w], 0xbfd8dc, WARM); glow([u + g * 0.02, y + 0.75, w + 0.8], [u + g * 0.02, y + 0.75, w], [u - g * 0.01, y + 1.45, w], [u - g * 0.01, y + 1.45, w + 0.8], 0xbfd8dc, WARM); }
      box(-1.35, 1.35, y + 1.75, y + 1.85, -6.8, 4.6, CREAM, { open: '' }); for (const g of [-1, 1]) for (const w of [2.8, 4.4]) bar([g * 1.2, y, w], [g * 1.2, y + 1.76, w], 0.07, 0.07, 0xf4f1e6); B.lathe(0, 3.2, [[0.34, y], [0.34, y + 3.5], [0.4, y + 3.55], [0.4, y + 3.8]], 8, (q) => (q === 2 ? 0x22282c : 0xd9b34a)); bar([0, y, 7.2], [0, y + 3.4, 7.2], 0.08, 0.08, OAKWOOD); return; }
    if (b.kind === 'sail') { const L = 7.4, h = D.hull({ L, W: 2.1, D: 0.75, rise: 0.5, n: 7, side: 0xf6f2e8, stripe: 0x2b7f9e, deck: 0xc79a62, deckAt: 0.55, drop: 0.4 }), y = h.deck; bar([0, y, 0.9], [0, y + 8.6, 0.9], 0.1, 0.1, OAKWOOD); B.poly([[0.02, y + 0.8, 0.8], [0.5, y + 0.8, -3.1], [0.35, y + 4.6, -1.5], [0.02, y + 8.2, 0.7]], 0xd9683c); B.poly([[0.02, y + 8.2, 0.7], [0.35, y + 4.6, -1.5], [0.5, y + 0.8, -3.1], [0.02, y + 0.8, 0.8]], 0xc95c34); B.poly([[0.02, y + 0.5, 3.4], [0.35, y + 0.7, 1.1], [0.02, y + 6.6, 1.0]], 0xe07a48); B.poly([[0.02, y + 6.6, 1.0], [0.35, y + 0.7, 1.1], [0.02, y + 0.5, 3.4]], 0xd06a3c); bar([0, y + 0.75, 0.9], [0.5, y + 0.75, -3.1], 0.08, 0.08, OAKWOOD); return; }
    if (ashore) { const L = 4.8, c = pick([VARNISH, 0x2f7f8a, 0xf3ecd8, 0x3f8f5a], r()), P = (t, q) => { const w = (t - 0.5) * L, k = 0.68 * (1 - Math.abs(2 * t - 1) ** 2.4), a = (q / 4) * Math.PI; return [Math.cos(a) * Math.max(0.03, k), 0.02 + Math.sin(a) * (0.2 + 0.4 * (1 - Math.abs(2 * t - 1) ** 3)), w]; }; for (let k = 0; k < 7; k++) for (let q = 0; q < 4; q++) quad(P(k / 7, q), P((k + 1) / 7, q), P((k + 1) / 7, q + 1), P(k / 7, q + 1), dim(c, 0.92 + 0.12 * ((q + k) % 2)), [0, 0, 0]); bar([0, 0.24, -L / 2 + 0.1], [0, 0.66, 0], 0.06, 0.07, dim(c, 0.7)); bar([0, 0.66, 0], [0, 0.24, L / 2 - 0.1], 0.06, 0.07, dim(c, 0.7)); return; } // (upside down on the stones)
    const L = 5.8, h = D.hull({ L, W: 1.4, D: 0.5, rise: 0.4, n: 7, side: VARNISH, stripe: null, deck: 0xc79a62, deckAt: 0.3, drop: 0.25 }), y = h.deck; for (const w of [-1.4, 0, 1.4]) box(-0.6, 0.6, y + 0.16, y + 0.21, w - 0.14, w + 0.14, 0xd0a870, { open: '' }); for (const g of [-1, 1]) bar([g * 0.2, y + 0.25, -1.9], [g * 0.32, y + 0.27, 1.3], 0.05, 0.06, PALEWOOD);
  }

  // ---- by the road: a bench to the lake, a finger post, a slate milestone, a field gate, steps to the shingle, the hotel's board and gate piers ----
  function bits(P, here, r) {
    const T = lake.things(P), put = (m, sd, o, face, f) => { const X = P.X(m); if (!here(X)) return; const p = lake.at(X, sd, o), q = lake.at(X, sd, o + 0.6); if (!p || !q) return; const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, n = [face * (q[0] - p[0]) / l, face * (q[2] - p[2]) / l]; at(p[0], p[2], lake.real(p), [n[1], -n[0]], n); f(); };
    put(P.at('gap', 0.6), 1, 3.4, 1, () => E.bench()); put(P.at('point', 0.8), 1, 5, 1, () => E.bench()); put(P.at('reed', 0.5), -1, 2.1, -1, () => E.finger(r)); put(P.at('front', 0.95), 1, 2.4, -1, () => E.finger(r));
    put(P.at('sweep', 0.75), -1, 2.0, -1, () => { B.prism([[-0.24, -0.4], [0.24, -0.4], [0.24, 0.62], [0.12, 0.78], [-0.12, 0.78], [-0.24, 0.62]], -0.07, 0.07, 0x8d9a98); for (const v of [0.5, 0.36, 0.22]) quad([-0.14, v, 0.075], [0.14, v, 0.075], [0.14, v + 0.05, 0.075], [-0.14, v + 0.05, 0.075], 0x46525a); });
    for (const g of [-1, 1]) put(P.at('front', 0.5) + g * 3.4, -1, 2.6, -1, () => { box(-0.42, 0.42, -0.5, 1.7, -0.42, 0.42, SLATE[1], { inset: 0.03 }); rubble((a, v, d = 0) => [a, v, 0.4 + d], 0.38, 0, 1.6, r, 7); box(-0.52, 0.52, 1.7, 1.84, -0.52, 0.52, 0xaab0ac, { open: '' }); B.lathe(0, 0, [[0.12, 1.84], [0.26, 2.05], [0.22, 2.28], [0, 2.4]], 8, 0xaab0ac); });
    void T;
  }
  return { frame, walls, crag, boathouse, jetty, hotel, boat, bits };
}
