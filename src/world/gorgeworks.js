import { BEDS } from './redgorge.js';
// What stands in the Riviera's red gorge (redgorge.js lays it out; design/zones/red-gorge.md): the ribs of rock with a raw hole for the road,
// the masonry arches under it in the gullies, the thin concrete bridge, the rock like a head. Drawn with englishKit's tools: D (harbour.js's kit).
//
//   const W = gorgeWorks(D, rouge);   yield* W.rib(P, hole), W.bridge(b);   W.arch(a), W.head(h)

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const dim = (hex, k) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return (f(16) << 16) | (f(8) << 8) | f(0); };
const pick = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
const LIME = 0xefece4, STONE = [0xd3cdbf, 0xc6bfb0, 0xdcd7ca, 0xcbc4b4], RING = [0xe0dbce, 0xd5cfc0], DARK = 0x1c1413, CONC = 0xcbc1a9, CONC2 = 0xbab096, RAIL = 0xa3b3a8, LEDGE = [0x7d8a4a, 0x6f7d42, 0xb0a458, 0xa49a51, 0xb98a78];

export function gorgeWorks(D, rg) {
  const { B } = D, drop = rg.drop, HALF = rg.HALF, box = (...a) => B.box(...a), quad = (...a) => B.quad(...a), bar = (...a) => B.bar(...a);
  const rnd = (i, n) => { const x = Math.sin(i * 91.7 + n * 173.3) * 43758.5453; return x - Math.floor(x); };
  const at = (x, z, Y, t, n) => { B.anchor = [x, z]; B.k = 1; B.yaw = Math.atan2(n[0], n[1]); B.o = [x, Y, z]; B.F = (u, v, w) => [x + t[0] * u + n[0] * w, drop(Y + v, z), z + t[1] * u + n[1] * w]; };
  const world = () => { B.anchor = null; B.k = 1; B.F = (x, Y, z) => [x, drop(Y, z), z]; };

  // ---- a rib of rock across the road, bed on bed, each its own reach every way; the hole is where the beds stop short ----
  const WIDE = HALF + 1.4, SPRING = 3.7, CROWN = 7.1; // (the hole: half its width, where it begins to close, its top)
  function* rib(P, h) {
    const key = P.st * 97 + h.k * 13, n = Math.max(4, Math.round(h.len / 3) + 1), back = P.u, X0 = h.X - (back * h.len) / 2 / rg.DS, step = (back * h.len) / rg.DS / (n - 1), beds = [];
    for (let k = 0; k < BEDS.length && BEDS[k][0] < h.H; k++) { const [b, t, pale] = BEDS[k], cuts = b < CROWN ? Math.max(1, Math.round(t / 0.75)) : 1; for (let q = 0; q < cuts; q++) beds.push({ k, pale, y0: b + (t * q) / cuts, y1: b + (t * (q + 1)) / cuts, q }); }
    const st = Array.from({ length: n }, (_, j) => X0 + step * j), F = st.map((X) => rg.road(X)), wall = st.map((X) => (k) => rg.row(Math.round(X), 2 + 2 * k)?.[0] ?? 6);
    const put = (j, s, y, e = 0) => { const f = F[j]; return [f.x + f.n[0] * s + f.t[0] * e, f.Y + y, f.z + f.n[1] * s + f.t[1] * e]; };
    world(); let c = 0;
    for (const [g, L] of beds.entries()) {
      const top = g === beds.length - 1, tt = L.y0 / h.H, r = (a, b) => rnd(key + L.k * 7 + a * 1.3, b), rough = (a, b) => rnd(key + g * 11 + a * 1.7, b + 40), mid = (L.y0 + L.y1) / 2, open = mid < CROWN, half = open ? WIDE * (mid < SPRING ? 1 : Math.sqrt(Math.max(0.03, 1 - ((mid - SPRING) / (CROWN - SPRING + 0.35)) ** 2))) : 0;
      const jut = [0, 1].map((e) => (0.9 * r(e, 1) - 0.2 + 0.35 * rough(e, 2) - (0.6 + 3.4 * r(e, 8)) * clamp((tt - 0.3) / 0.7) ** 1.3 * Math.min(1, h.len / 24)) * (e ? 1 : -1) * back), ends = (j) => (j === 0 ? jut[0] : j === n - 1 ? jut[1] : 0);
      const over = clamp((L.y0 - CROWN - 1.5) / (h.H - CROWN - 1.5)), nose = (j) => (j === 0 || j === n - 1 ? 1.4 + 1.8 * r(j, 14) : 0), outer = F.map((_, j) => HALF + h.out * (1.12 - 0.12 * Math.min(1, L.y0 / CROWN)) + (L.pale ? 0.9 : 0) - (HALF + h.out + 1.5) * over ** 1.25 + 2.2 * (r(3 + Math.floor(j / 2) * 0.9, 3) - 0.5) + 0.7 * (rough(j, 4) - 0.5) - nose(j)), inner = F.map((_, j) => -(HALF + wall[j](L.k) + 2.6)), a1 = F.map((_, j) => half + 0.5 * rough(j, 5) + (mid < 0.8 ? 0.15 : 0)), a2 = F.map((_, j) => half + 0.5 * rough(j, 6) + (mid < 0.8 ? 0.15 : 0));
      const y0 = L.y0 - (g === 0 ? 1.6 : 0), y1 = L.y1 + 0.02, hue = (j, q) => rg.bedOf(L.k, st[j], key * 900 + g * 40 + j * 4 + q, L.pale).getHex(), grass = (j) => (rough(j, 9) < (top ? 0.75 : 0.5) ? pick(LEDGE, rough(j, 10)) : hue(j, 3));
      const blocks = open ? [[inner, a1.map((v) => -v), false, true], [a2, outer, true, false]] : [[inner, outer, false, false]];
      for (const [A, Z, holeA, holeZ] of blocks) { const mp = (j) => { const m = put(j, (A[j] + Z[j]) / 2, mid); return m; };
        for (let j = 0; j + 1 < n; j++) { const e0 = ends(j), e1 = ends(j + 1), M = mp(j).map((v, q) => (v + mp(j + 1)[q]) / 2), up = [M[0], M[1] - 9, M[2]], dn = [M[0], M[1] + 9, M[2]];
          quad(put(j, Z[j], y0, e0), put(j + 1, Z[j + 1], y0, e1), put(j + 1, Z[j + 1], y1, e1), put(j, Z[j], y1, e0), dim(hue(j, 0), holeZ ? 0.62 : 1), M);
          if (holeA) quad(put(j, A[j], y0, e0), put(j + 1, A[j + 1], y0, e1), put(j + 1, A[j + 1], y1, e1), put(j, A[j], y1, e0), dim(hue(j, 1), 0.62), M);
          quad(put(j, A[j], y1, e0), put(j + 1, A[j + 1], y1, e1), put(j + 1, Z[j + 1], y1, e1), put(j, Z[j], y1, e0), grass(j), up);
          if (g > 0) quad(put(j, A[j], y0, e0), put(j + 1, A[j + 1], y0, e1), put(j + 1, Z[j + 1], y0, e1), put(j, Z[j], y0, e0), dim(hue(j, 2), 0.5), dn); }
        for (const j of [0, n - 1]) { const e = ends(j), M = put(j ? n - 2 : 1, (A[j] + Z[j]) / 2, mid), N = Math.max(1, Math.round((Z[j] - A[j]) / 3.2)), s = (q) => mix(A[j], Z[j], q / N), ee = (q) => e + (q > 0 && q < N ? (rough(q + j, 12) - 0.35) * 0.9 * (j ? 1 : -1) * back : 0); // its face, in blocks with a kink at each
          for (let q = 0; q < N; q++) { quad(put(j, s(q), y0, ee(q)), put(j, s(q + 1), y0, ee(q + 1)), put(j, s(q + 1), y1, ee(q + 1)), put(j, s(q), y1, ee(q)), dim(rg.bedOf(L.k, st[j] + q * 3, key * 900 + g * 40 + q + 900, L.pale).getHex(), 0.95 + 0.1 * rough(q, 13)), M);
            for (const [y, m9, hx] of [[y1, -9, grass(q + j)], [y0, 9, dim(hue(j, 2), 0.55)]]) for (const w of [q, q + 1]) { if (w === 0 || w === N) continue; const a = put(j, s(w), y, ee(w)), b = put(j, s(w - (w === q ? -1 : 1)), y, ee(w - (w === q ? -1 : 1))), d = put(j, s(w), y, e), M2 = [a[0], a[1] + m9, a[2]]; B.tri(a, b, d, hx, M2); } } } }
      for (let j = 0; j < n; j++) { const s = outer[j] - 0.9; if (rough(j, 30) < (top ? 0.75 : 0.34) && (over > 0 || L.y0 < 0.5) && j > 0 && j < n - 1) { const p = put(j, s - (top ? 4 * rough(j, 31) : 0), y1, 0), z = 0.6 + 0.9 * rough(j, 32); W.tufts.push([p[0], drop(p[1], p[2]) - 0.2 * z, p[2], z, rough(j, 33), rough(j, 34)]); } }
      if (++c % 3 === 0) yield 'rib'; }
    // the corners at the road, whitewashed as high as a car's roof
    for (const j of [0, n - 1]) for (const g of [-1, 1]) { const s0 = g * (WIDE - 0.06), s1 = g * (WIDE + 1.5), e = (j ? 1 : -1) * back, y = [-0.2, 1.75], I = put(j, g * (WIDE + 3), 1, -e * 3); quad(put(j, s0, y[0], e * 1.02), put(j, s1, y[0], e * 1.1), put(j, s1, y[1] - 0.1, e * 1.1), put(j, s0, y[1], e * 1.02), LIME, I); quad(put(j, s0, y[0], e * 1.02), put(j, s0, y[0], -e * 1.3), put(j, s0, y[1] - 0.12, -e * 1.3), put(j, s0, y[1], e * 1.02), dim(LIME, 0.94), I); quad(put(j, s0, y[1], e * 1.02), put(j, s1, y[1] - 0.1, e * 1.1), put(j, s1, y[1] - 0.1, -e), put(j, s0, y[1] - 0.12, -e * 1.3), dim(LIME, 1), put(j, s1, -9)); quad(put(j, s1, y[0], e * 1.1), put(j, s1, y[0], -e), put(j, s1, y[1] - 0.1, -e), put(j, s1, y[1] - 0.1, e * 1.1), LIME, put(j, s0, 1)); }
    yield 'rib';
  }

  // ---- the masonry that holds the road up: courses of pale stone on the wall's face (redgorge.js: rows 2 and 3 of the land there) ----
  function* courses(P, i0, i1) {
    world(); let c = 0; for (let i = Math.max(i0, P.a + 3); i < Math.min(i1, P.b - 3); i++) { const w = rg.wallAt(i + 0.5); if (w < 1.3 || rg.bare(i)) continue; const G = (j, r) => { const p = rg.row(j, r, 1)[1]; return [p[0], rg.real(p), p[2]]; }, A = G(i, 2), Z = G(i + 1, 2), a = G(i, 3), z = G(i + 1, 3), l = Math.hypot(Z[0] - A[0], Z[2] - A[2]) || 1, n = [(Z[2] - A[2]) / l, -(Z[0] - A[0]) / l], g = (a[0] - A[0]) * n[0] + (a[2] - A[2]) * n[1] < 0 ? -1 : 1, H = Math.min(A[1] - a[1], Z[1] - z[1]); if (H < 0.9) continue;
      const pt = (t, v) => { const q = (x, s) => mix(mix(A[x], Z[x], t), mix(a[x], z[x], t), s), s = v / H; return [q(0, s) + n[0] * g * 0.05, q(1, s), q(2, s) + n[1] * g * 0.05]; }, M = [A[0] - n[0] * g * 9, A[1] - 2, A[2] - n[1] * g * 9], N = Math.floor((H - 0.1) / 0.62);
      for (let q = 0; q < N; q++) for (let e = 0; e < 2; e++) { const r = (k) => rnd(i * 31 + q * 7 + e, k); if (r(1) > 0.8) continue; const t0 = e * 0.5 + 0.02 + 0.1 * r(2) * (q % 2), t1 = Math.min(1, t0 + 0.26 + 0.2 * r(3)), v = 0.08 + (q * (H - 0.1)) / N; quad(pt(t0, v), pt(t1, v), pt(t1, v + 0.5), pt(t0, v + 0.5), dim(pick(STONE, r(4)), 0.88 + 0.16 * r(5)), M); }
      if (++c % 10 === 0) yield 'gorge wall'; }
  }

  // ---- the road on a wall of pale masonry across a gully, one round arch in it ----
  function arch(s) {
    at(s.x, s.z, s.Y, s.t, s.n); const L = 13.5, R = 4.1, SPR = -7, FOOT = -14.5, W = 1.7, plane = (v) => W + 0.03 * (-0.4 - v), half = (v) => (v < SPR ? R : v < SPR + R ? Math.sqrt(R * R - (v - SPR) ** 2) : 0);
    const cell = (u0, u1, v0, v1, k) => { if (u1 - u0 > 0.05) quad([u0, v0, plane(v0)], [u1, v0, plane(v0)], [u1, v1, plane(v1)], [u0, v1, plane(v1)], dim(pick(STONE, rnd(k, s.k)), 0.93 + 0.12 * rnd(k, 5)), [0, v0, -9]); };
    let k = 0; for (let v = FOOT; v < -0.45; v += 0.94) { const v1 = Math.min(-0.4, v + 0.94), h = Math.max(half(v), half(v1), half((v + v1) / 2)), cuts = []; for (let u = -L - (k % 2) * 0.9; u < L; u += 1.9) cuts.push(clamp(u, -L, L)); cuts.push(L); for (let q = 0; q + 1 < cuts.length; q++) { const [a, b] = [cuts[q], cuts[q + 1]]; k++; if (h <= 0) cell(a, b, v, v1, k * 3); else { if (a < -h + 0.3) cell(a, Math.min(b, -h + 0.3), v, v1, k * 3); if (b > h - 0.3) cell(Math.max(a, h - 0.3), b, v, v1, k * 3 + 1); } } k += 7; }
    const N = 13, pt = (q, r) => { const a = Math.PI * (1 - q / N); return [Math.cos(a) * r, SPR + Math.sin(a) * r]; }; for (let q = 0; q < N; q++) { const f = (e, r, w) => { const p = pt(e, r); return [p[0], p[1], w ?? plane(p[1]) + 0.12]; }; quad(f(q, R), f(q + 1, R), f(q + 1, R + 0.95), f(q, R + 0.95), pick(RING, q % 2 ? 0.9 : 0.1), [0, SPR, -9]); quad(f(q, R), f(q + 1, R), f(q + 1, R, 0.3), f(q, R, 0.3), dim(STONE[1], 0.6), [0, 99, 0]); quad(f(q, R + 0.95), f(q + 1, R + 0.95), f(q + 1, R + 0.95, 1.6), f(q, R + 0.95, 1.6), RING[0], [0, SPR, 1.7]); }
    for (const g of [1, -1]) { quad([g * R, FOOT, plane(FOOT) + 0.12], [g * R, SPR, plane(SPR) + 0.12], [g * R, SPR, 0.3], [g * R, FOOT, 0.3], dim(STONE[1], 0.6), [g * 99, -9, 1]); quad([g * L, FOOT, plane(FOOT)], [g * L, -0.4, plane(-0.4)], [g * L, -0.4, -0.4], [g * L, FOOT, -0.4], STONE[1], [0, -5, 0]); }
    const O = [[-R, FOOT], [-R, SPR], ...Array.from({ length: N - 1 }, (_, q) => pt(q + 1, R)), [R, SPR], [R, FOOT]]; for (let q = 1; q + 1 < O.length; q++) B.tri([...O[0], 0.62], [...O[q], 0.62], [...O[q + 1], 0.62], DARK, [0, -8, -9]);
    box(-L - 0.1, L + 0.1, -0.4, -0.12, -0.5, W + 0.2, RING[0], { open: '' });
    for (const u of [-9.4, -7.2, 7.2, 9.4]) for (const g of [1, -1]) bar([u - 0.6, -3.6 - g * 0.6, plane(-3.6) + 0.06], [u + 0.6, -3.6 + g * 0.6, plane(-3.6) + 0.06], 0.13, 0.06, 0x5d5a55); // (iron ties)
  }

  // ---- the bridge: a thin arch on two ribs, many slender posts, a light rail; at its far end a raw hole ----
  function* bridge(b) {
    if (!(b.L > 30)) return; at(b.x, b.z, b.Y, b.t, b.n); const HW = 2.2, E = b.L + 1, foot = (w) => b.foot(w) - b.Y; let a0 = 3, a1 = b.L - 1; while (a0 < 14 && foot(a0) > -13) a0 += 0.5; while (a1 > 34 && foot(a1) > -15) a1 -= 0.5; a0 -= 1.6; a1 += 1.6;
    const mid = (a0 + a1) / 2, half = (a1 - a0) / 2, V = Math.min(17, half * 0.58), y = (w) => -1.15 - V * ((w - mid) / half) ** 2, N = 18;
    box(-HW, HW, -0.42, 0.04, 0.7, E, CONC, { open: '', top: 0xb9b2a4 }); for (const g of [1, -1]) box(g * HW - 0.14, g * HW + 0.14, -0.55, 0.2, 0.7, E, CONC2, { open: '' });
    for (const g of [1, -1]) { let was = null; for (let q = 0; q <= N; q++) { const w = mix(a0, a1, q / N), now = [g * 1.45, y(w) - 0.35, w]; if (was) bar(was, now, 0.62, 0.8, q % 2 ? CONC : dim(CONC, 0.97)); was = now; } }
    yield 'gorge bridge';
    for (let w = 2.6; w < b.L - 1; w += 2.55) { const lo = w > a0 && w < a1 ? y(w) - 0.1 : Math.max(foot(w) - 0.6, -26); if (lo < -1.5) { for (const g of [1, -1]) box(g * 1.45 - 0.17, g * 1.45 + 0.17, lo, -0.4, w - 0.17, w + 0.17, CONC2, { open: 'bt' }); if (lo < -5) box(-1.45, 1.45, (lo - 0.4) / 2 - 0.12, (lo - 0.4) / 2 + 0.12, w - 0.1, w + 0.1, CONC2, { open: 'rl' }); } }
    for (const g of [1, -1]) { for (let w = 0.9; w < E - 1.5; w += 2.1) bar([g * HW, 0.15, w], [g * HW, 1.15, w], 0.08, 0.08, RAIL); for (const v of [0.5, 0.83, 1.15]) bar([g * HW, v, 0.9], [g * HW, v, E - 1.6], v > 1 ? 0.09 : 0.05, v > 1 ? 0.08 : 0.05, RAIL); }
    yield 'gorge bridge';
    // a bar across its end at the road
    for (const g of [1, -1]) { box(g * 2.05 - 0.13, g * 2.05 + 0.13, -0.1, 1.05, 0.95, 1.2, LIME, { open: '' }); } for (let q = 0; q < 8; q++) bar([-2.05 + q * 0.5125, 0.92, 1.08], [-2.05 + (q + 1) * 0.5125, 0.92, 1.08], 0.11, 0.07, q % 2 ? 0xc8352f : 0xf2efe8);
    // the hole in the far wall: beds left standing round it, their backs in the wall
    const f = b.L - 0.9, e = Math.max(b.in, b.L + 2) + 2.5; for (let k = 0; k < 10; k++) { const v0 = -1.8 + k * 0.85, v1 = v0 + 0.87, a = v0 < 2.2 ? 2.35 : v0 < 3 ? 2.05 : v0 < 3.8 ? 1.3 : 0, j = (n) => rnd(k * 3 + b.X, n), hx = rg.bedOf(k + 4, b.X, k * 9 + 7).getHex(), t = k / 9, o1 = 3.7 + 1.5 * j(1) - 1.4 * t, o2 = 3.7 + 1.5 * j(2) - 1.4 * t, w0 = f - 0.7 * j(3) + 2.4 * clamp(t * 1.6 - 0.6); if (a) { box(-o1, -a, v0, v1, w0, e, hx, { open: '' }); box(a, o2, v0, v1, w0, e, dim(hx, 0.96), { open: '' }); } else box(-o1, o2, v0, v1, w0, e, hx, { open: '', top: pick(LEDGE, j(4)) }); }
    quad([-2.6, -0.5, f + 1.3], [2.6, -0.5, f + 1.3], [2.6, 4.4, f + 1.3], [-2.6, 4.4, f + 1.3], DARK, [0, 1, 99]); yield 'gorge bridge';
  }

  // ---- the rock like a head on its neck, a smaller one leaning on it ----
  function head(s) {
    at(s.x, s.z, s.Y, s.t, s.n); const N = 9, cut = (L, x) => { let k = 1; while (k < L.length - 1 && L[k][0] < x) k++; const a = L[k - 1], b = L[k], t = clamp((x - a[0]) / (b[0] - a[0])); return a.map((v, q) => mix(v, b[q], t)); };
    // L: [how high, middle along, middle out, half as long, half as deep]; the beds lie tilted, thick and thin, each broken off its own way
    const stack = (L, key) => { const H = L.at(-1)[0]; let y = -1.6, k = 0; while (y < H) { const thin = rnd(k + key, 1), h = Math.min(H + 0.2 - y, k ? 0.32 + 1.15 * thin ** 1.6 : 1.7), [, u, w, a, b] = cut(L, y + h / 2), out = 1 + 0.16 * (rnd(k + key, 2) - 0.45), du = 0.75 * (rnd(k + key, 3) - 0.5), dw = 0.6 * (rnd(k + key, 4) - 0.5), P = Array.from({ length: N }, (_, q) => { const an = ((q + 0.5 * rnd(q + key, 5)) / N) * 6.283, e = out * (0.8 + 0.3 * rnd(q * 3 + Math.floor(k / 3) * 5 + key, 6) + 0.16 * rnd(q * 5 + k * 7 + key, 7)); return [u + du + Math.cos(an) * a * e, w + dw + Math.sin(an) * b * e]; }), Y = (p, v) => [p[0], v + 0.13 * p[0] - 0.05 * p[1], p[1]], hx = (q) => dim(rg.bedOf(k + key, s.X + q * 2, k * 20 + q + key * 300, k === 6).getHex(), 0.93 + 0.14 * rnd(q + k * 3, 8)), C = [u + du, w + dw], M = Y(C, y + h / 2), last = y + h >= H;
      for (let q = 0; q < N; q++) { const p = P[q], r = P[(q + 1) % N]; quad(Y(p, y), Y(r, y), Y(r, y + h), Y(p, y + h), hx(q), M); B.tri(Y(p, y + h), Y(r, y + h), Y(C, y + h + 0.03), rnd(q + k * 5, 9) < (last ? 0.5 : 0.3) ? LEDGE[q % 4] : hx(q + 9), Y(C, y - 9)); if (k) B.tri(Y(p, y), Y(r, y), Y(C, y), dim(hx(q), 0.6), Y(C, y + 9)); } y += h; k++; } };
    stack([[-1.6, 0, 0, 3.1, 2.6], [2, 0.2, 0, 2.6, 2.2], [4.2, 0.6, 0.1, 1.9, 1.7], [6.2, 0.7, 0.1, 1.5, 1.35], [7.4, 0.2, 0, 1.5, 1.4], [8, -0.9, -0.2, 2.5, 1.7], [9.6, -1.5, -0.3, 2.6, 1.8], [11, -1.1, -0.2, 2.1, 1.5], [12.4, -0.2, 0, 1.3, 1]], 3); stack([[-1.6, -4.6, 0.4, 2.2, 2], [2, -4.2, 0.4, 1.8, 1.7], [4.2, -3.6, 0.3, 1.2, 1.2], [5.6, -3.1, 0.3, 0.6, 0.6]], 31);
  }
  const W = { rib, courses, arch, bridge, head, tufts: [] }; return W; // (tufts: bushes on the ribs, [x, y, z, size, …])
}
