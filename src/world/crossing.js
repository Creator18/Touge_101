import * as THREE from 'three';

// The level crossing's own shapes (upgrade item 53, design/zones/level-crossing.md), drawn into a Solid (solid.js) in frames set by
// world.js (the line, the tunnel mouths) and railway.js (the gates).
//
//   portal(B, h)     origin: the rails' middle in the wall's face; u across, v up from the road's height, w out toward the road:
//                    a horseshoe in dressed stone, its ring standing out, soot over the crown; the hill it goes into
//   hillTop(u, w)    how high that hill is
//   line(B, at, a, b, h)   stones, sleepers and rails from a to b m out (at(off, y, t) → a point; B.anchor null: it follows the ground)
//   panel(B, at, half)     the planks over it, the slots by the rails, a yellow edge each side of the road
//   gear(Solid, reach)     → { body, arm, lamps: [[x, y, z, dir], …], armLamps, hinge: [x, y, z] }: u toward the road's middle, w along the road

const mix = (a, b, t) => a + (b - a) * t, C = new THREE.Color(), dim = (hex, k) => C.set(hex).multiplyScalar(k).getHex(), blend = (a, b, t) => C.set(a).lerp(new THREE.Color(b), t).getHex();
const BLOCK = [0x8b8a84, 0x96948c, 0x7f7e78, 0x8f8a7e, 0x77766f], RING = [0xa5a39b, 0xadaaa0, 0x9b988f], SOOT = 0x36332f, CAP = [0x9a978d, 0x908d84];
const R0 = 2.5, CY = 2.9, TOP = 6.7, HALFW = 5.5;
const hole = (v) => (v >= CY ? Math.sqrt(Math.max(0, R0 * R0 - (v - CY) ** 2)) : mix(2.18, R0, Math.sqrt(Math.max(0, 1 - ((CY - v) / 3.6) ** 2))));

const WS = [-0.5, -4, -10, -18, -27, -36, -41], PEAK = [6.7, 8.6, 10.2, 11.2, 9.6, 5.2, -1.4], WIDE = [10, 13, 16, 17.5, 16.5, 12, 6];
export function hillTop(u, w) { let n = 0; while (n < WS.length - 2 && w < WS[n + 1]) n++; const t = Math.min(1, Math.max(0, (w - WS[n]) / (WS[n + 1] - WS[n]))), hw = mix(WIDE[n], WIDE[n + 1], t), p = mix(PEAK[n], PEAK[n + 1], t), e = Math.min(1, Math.abs(u) / hw); return -1.4 + (p + 1.4) * (1 - e * e) ** 0.8; }

export function portal(B, h) {
  const soot = (hex, u, v) => blend(hex, SOOT, 0.75 * Math.max(0, 1 - Math.hypot(u * 0.75, v - CY - R0 - 0.3) / 2.2));
  // the wall, course by course, each block a tone of its own; its middle left open
  let n = 0; for (let v = -1.2; v < TOP - 0.05; v += 0.527, n++) {
    const v1 = v + 0.527, g = Math.max(hole(v), hole(v1)) + 0.04, open = v < CY + R0;
    for (const s of [-1, 1]) { let u = open ? g : 0; if (!open && s > 0) u = 0; let k = 0; while (u < HALFW - 0.02) { const L = Math.min(HALFW - u, (k === 0 && n % 2 ? 0.55 : 0.95) + 0.35 * h(n, k + (s > 0 ? 40 : 0))), a = s * u, b = s * Math.min(HALFW, u + L), out = 0.03 * h(n, k + 90), hex = soot(BLOCK[Math.floor(h(n * 7 + 1, k + (s > 0 ? 50 : 0)) * 4.99)], (a + b) / 2, v + 0.26), q = 0.012, x0 = Math.min(a, b) + q, x1 = Math.max(a, b) - q; if (x1 - x0 > 0.05) { B.quad([x0, v + q, out], [x1, v + q, out], [x1, v1 - q, out], [x0, v1 - q, out], hex, [0, v, -3]); } u += L; k++; } }
  }
  B.quad([-HALFW, CY + R0 + 0.1, -0.02], [HALFW, CY + R0 + 0.1, -0.02], [HALFW, TOP, -0.02], [-HALFW, TOP, -0.02], 0x4b4a45, [0, 0, -3]); for (const s of [-1, 1]) B.quad([s * 2.1, -1.2, -0.02], [s * HALFW, -1.2, -0.02], [s * HALFW, CY + R0 + 0.1, -0.02], [s * 2.6, CY + R0 + 0.1, -0.02], 0x4b4a45, [0, 0, -3]); // (the joints: dark behind the blocks)
  // the ring: long blocks round the opening, upright stones below it, the lining going in
  const pts = [[2.2, -1.2], [2.24, 0], [2.36, 1.1], [2.46, 2.1]]; for (let k = 0; k <= 12; k++) { const t = (k / 12) * Math.PI; pts.push([Math.cos(t) * R0, CY + Math.sin(t) * R0]); } pts.push([-2.46, 2.1], [-2.36, 1.1], [-2.24, 0], [-2.2, -1.2]);
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1], key = k === Math.floor((pts.length - 1) / 2), grow = (p, d) => (p[1] >= CY ? [p[0] * (R0 + d) / R0, CY + (p[1] - CY) * (R0 + d) / R0] : [p[0] + Math.sign(p[0]) * d, p[1]]), d = key ? 0.72 : k < 3 || k > pts.length - 5 ? (k % 2 ? 0.62 : 0.44) : 0.52, A = grow(a, d), D = grow(b, d), z = key ? 0.17 : 0.1, m = 0.012, sh = (p, q) => [mix(p[0], q[0], m), mix(p[1], q[1], m)], [a1, b1, A1, D1] = [sh(a, b), sh(b, a), sh(A, D), sh(D, A)], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hex = soot(RING[Math.floor(h(3, k) * 2.99)], c[0], c[1] + 0.2), inn = [c[0] * 1.15, c[1] + (c[1] > CY ? 0.3 : 0), -0.2];
    B.quad([...a1, z], [...b1, z], [...D1, z], [...A1, z], hex, [c[0], c[1], -3]); B.quad([...A1, z], [...D1, z], [...D1, 0], [...A1, 0], hex, inn, 0.8); B.quad([...a1, z], [...A1, z], [...A1, 0], [...a1, 0], hex, inn, 0.7); B.quad([...b1, z], [...D1, z], [...D1, 0], [...b1, 0], hex, inn, 0.7);
    for (const [w0, w1, k0] of [[z, -1.2, 0x5a5852], [-1.2, -4, 0x2f2f2d], [-4, -10, 0x141516]]) B.quad([...a, w0], [...b, w0], [...b, w1], [...a, w1], blend(k0, SOOT, a[1] > CY ? 0.45 : 0), [c[0] * 3, c[1] > CY ? c[1] * 2 : c[1], (w0 + w1) / 2]);
  }
  B.quad([-2.8, -1.2, -10], [2.8, -1.2, -10], [2.8, 5.6, -10], [-2.8, 5.6, -10], 0x050606, [0, 2, -12]);
  // name plate, band, coping, a pilaster at each end, wings down the bank
  B.box(-0.62, 0.62, CY + R0 + 0.78 - 0.02, CY + R0 + 1.02, 0, 0.09, 0xb7b4a9); 
  for (const s of [-1, 1]) { const u = s * (HALFW - 0.1); for (let k = 0; k < 7; k++) { const v = -1.2 + k * 1.13; B.box(u - (k % 2 ? 0.42 : 0.5), u + (k % 2 ? 0.42 : 0.5), v + 0.012, v + 1.118, -0.5, k % 2 ? 0.2 : 0.26, dim(BLOCK[(k * 2 + (s > 0 ? 1 : 0)) % 5], 1.04), { open: 'br' }); } B.box(u - 0.6, u + 0.6, TOP + 0.02, TOP + 0.34, -0.6, 0.36, CAP[0], { inset: 0.05 });
    const W = [[4.6, 0.3], [2.6, 2.1], [0.6, 4.2]], x0 = s * (HALFW + 0.1), x1 = s * (HALFW + 0.55); for (const [k, [lo, hi]] of [[0, [5.2, 0.4]], [1, [3.6, 2.0]], [2, [1.6, 3.6]]].entries()) { const v = -1.2 + k * 1.6; B.box(Math.min(x0, x1), Math.max(x0, x1), v, v + 1.58, 0.2, 5.2 - k * 1.7, BLOCK[(k + 2) % 5], { open: 'b' }); B.box(Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05, v + 1.58, v + 1.72, k < 2 ? 5.2 - (k + 1) * 1.7 : 0.2, 5.25 - k * 1.7, CAP[1]); } }
  for (let k = 0; k < 9; k++) { const a = mix(-HALFW + 0.4, HALFW - 0.4, k / 9), b = mix(-HALFW + 0.4, HALFW - 0.4, (k + 1) / 9); B.box(a + 0.01, b - 0.01, TOP - 0.02, TOP + 0.24, -0.45, 0.2, soot(CAP[k % 2], (a + b) / 2, TOP - 0.4), { inset: 0.03 }); }
  // the hill: broad facets, its front standing on the wall and running down beside it
  const US = [-1, -0.8, -0.58, -0.34, -0.12, 0.12, 0.34, 0.58, 0.8, 1], G = [0x55703f, 0x5b7844, 0x4e683b, 0x627f49], at = (n, m) => { const j = n > 0 && n < WS.length - 1 && m > 0 && m < US.length - 1 ? 1 : 0, w = WS[n] + j * (h(n, m + 200) - 0.5) * 3, u = US[m] * WIDE[n] + j * (h(n, m + 230) - 0.5) * 1.2; return [u, hillTop(u, w) + j * (0.9 * h(n, m + 260) - (Math.abs(u) < 4 && w > -11 ? 0 : 0.4)), w]; };
  for (let n = 0; n + 1 < WS.length; n++) for (let m = 0; m + 1 < US.length; m++) { const a = at(n, m), b = at(n, m + 1), c = at(n + 1, m + 1), d = at(n + 1, m), x = G[Math.floor(h(n, m + 300) * 3.99)], y = G[Math.floor(h(n, m + 330) * 3.99)], ref = [0, -9, -18]; if ((n + m) % 2) { B.tri(a, b, c, x, ref); B.tri(a, c, d, y, ref); } else { B.tri(a, b, d, x, ref); B.tri(b, c, d, y, ref); } }
  for (const s of [-1, 1]) { const e = [[5.4, 5.6], [6.6, 4.5], [8.2, 2.6], [10, -1.4]].map(([u]) => [s * u, hillTop(s * u, -0.5), -0.5]), f = [[5.9, 5.0], [7.4, 4.6], [9.4, 3.2], [10.6, 0.4]].map(([u, w]) => [s * u, -1.4, w]); for (let k = 0; k < 3; k++) { const mid = (q) => [mix(e[q][0], f[q][0], 0.5), mix(e[q][1], f[q][1], 0.42), mix(e[q][2], f[q][2], 0.5)], M0 = mid(k), M1 = mid(k + 1); B.quad(e[k], e[k + 1], M1, M0, G[(k + 1) % 4], [0, -9, -9]); B.quad(M0, M1, f[k + 1], f[k], G[(k + 2) % 4], [0, -9, -9]); } }
}

const STONES = [0x8d8074, 0x857868, 0x968a7c, 0x7d7063];
export function line(B, at, a, b, h) {
  const n = Math.round(Math.abs(b - a) / 1.5), W = [-2.35, -1.55, -0.55, 0.55, 1.55, 2.35], Y = [-1.25, -0.13, -0.15, -0.15, -0.13, -1.25];
  for (let q = 0; q < n; q++) { const o0 = mix(a, b, q / n), o1 = mix(a, b, (q + 1) / n); for (let k = 0; k < 5; k++) { const hex = dim(blend(STONES[Math.floor(h(q, k) * 3.99)], 0x6a5546, k === 2 ? 0.55 : k === 1 || k === 3 ? 0.2 : 0), k === 0 || k === 4 ? 0.88 : 1), P = [at(o0, Y[k], W[k]), at(o0, Y[k + 1], W[k + 1]), at(o1, Y[k + 1], W[k + 1]), at(o1, Y[k], W[k])], ref = at((o0 + o1) / 2, -6, 0); if ((q + k) % 2) { B.tri(P[0], P[1], P[2], hex, ref); B.tri(P[0], P[2], P[3], hex, ref, 0.96); } else { B.tri(P[0], P[1], P[3], hex, ref); B.tri(P[1], P[2], P[3], hex, ref, 0.96); } } }
  const s = Math.sign(b - a), box = (o0, o1, y0, y1, t0, t1, hex, top) => { const V = [[o0, t0], [o1, t0], [o1, t1], [o0, t1]], c = at((o0 + o1) / 2, (y0 + y1) / 2, (t0 + t1) / 2); V.forEach((p, k) => { const e = V[(k + 1) % 4]; B.quad(at(p[0], y0, p[1]), at(e[0], y0, e[1]), at(e[0], y1, e[1]), at(p[0], y1, p[1]), hex, c); }); B.quad(...V.map((p) => at(p[0], y1, p[1])), top ?? hex, c); };
  for (let o = 0.4, k = 0; o < Math.abs(b - a); o += 0.62, k++) { const x = a + s * o, j = (h(k, 60) - 0.5) * 0.12; box(x - 0.11, x + 0.11, -0.16, -0.045, -1.03 + j, 1.03 + j, 0x4a3b32, [0x5f4e42, 0x574840, 0x68574a][Math.floor(h(k, 61) * 2.99)]); }
  for (const t of [-0.5685, 0.5685]) for (let q = 0; q < n; q++) { const o0 = mix(a, b, q / n), o1 = mix(a, b, (q + 1) / n); box(o0, o1, -0.05, 0.068, t - 0.035, t + 0.035, q % 3 ? 0x5e4534 : 0x6b4d38, 0xb9bcbc); }
  for (let k = 0; k < Math.abs(b - a) * 1.1; k++) { const o = a + s * h(k, 70) * Math.abs(b - a), t = (h(k, 71) < 0.5 ? -1 : 1) * (1.5 + 0.9 * h(k, 72)), y = mix(-0.13, -1.25, Math.max(0, (Math.abs(t) - 1.55) / 0.8)) - 0.03, g = [0x6c7f3f, 0x7d8a48, 0x5c7238][k % 3]; for (let j = 0; j < 4; j++) { const d = (h(k, 80 + j) - 0.5) * 0.5, H = 0.18 + 0.3 * h(k, 90 + j), c = at(o + d, y + H, t + (h(k, 95 + j) - 0.5) * 0.4), p = at(o + d * 0.5 - 0.04, y, t), q = at(o + d * 0.5 + 0.04, y, t + 0.03); B.tri(p, q, c, g); B.tri(q, p, c, g, null, 0.9); } } // weeds
}
export function panel(B, at, half, h) {
  const E = half + 0.35, up = (o0, o1, t0, t1, y, hex, k = 1) => B.quad(at(o0, y, t0), at(o1, y, t0), at(o1, y, t1), at(o0, y, t1), hex, at(0, -9, 0), k), P = [0x8f8a7f, 0x857f73, 0x999388, 0x7d776c];
  const bays = 6; for (let q = 0; q < bays; q++) { const a = mix(-E, E, q / bays), b = mix(-E, E, (q + 1) / bays); up(a, b, -1.32, 1.32, 0.03, 0x2b2927); [[-1.3, -1.06], [-1.05, -0.83], [-0.82, -0.615], [-0.455, -0.24], [-0.23, -0.005], [0.005, 0.23], [0.24, 0.455], [0.615, 0.82], [0.83, 1.05], [1.06, 1.3]].forEach(([t0, t1], k) => { const s = k % 2 ? 0.35 : 0; up(a + 0.012, b - 0.012, t0, t1, 0.036, P[Math.floor(h(q, k + 400) * 3.99)], 0.95 + 0.1 * h(q, k + 420)); }); for (const t of [-0.5685, 0.5685]) up(a, b, t - 0.035, t + 0.035, 0.0385, 0xb4b7b6); }
  for (const s of [-1, 1]) { const o = s * (half - 0.02); for (const [t0, t1] of [[-1.3, -0.62], [-0.45, 0.45], [0.62, 1.3]]) up(o - 0.07, o + 0.07, t0, t1, 0.04, 0xd0a93a); }
}

// The gate on one side: banded pole with its striped cross, a pair of black-shielded lamps each way, the yellow box, the arm.
export function gear(Solid, reach) {
  const Y = 0xe0ad1c, K = 0x1c1c1e, body = new Solid(), arm = new Solid(), lamps = [];
  body.box(-0.27, 0.27, -0.3, 0.12, -0.27, 0.27, 0x9b978d, { inset: 0.03 }); for (let k = 0; k < 9; k++) body.lathe(0, 0, [[0.075, 0.1 + k * 0.4], [0.075, 0.1 + (k + 1) * 0.4]], 8, k % 2 ? K : Y, { cap: k === 8 });
  for (const [a, z] of [[0.62, 0.1], [-0.62, 0.14]]) { const c = Math.cos(a), s = Math.sin(a), V = (l, q, w) => [c * l - s * q, 3.32 + s * l + c * q, w]; for (let k = 0; k < 6; k++) { const l0 = -0.62 + k * 1.24 / 6, l1 = l0 + 1.24 / 6, hex = k % 2 ? K : Y; for (const w of [z, -z]) body.quad(V(l0, -0.085, w), V(l1, -0.085, w), V(l1, 0.085, w), V(l0, 0.085, w), hex, [0, 3.32, 0]); body.quad(V(l0, 0.085, z), V(l1, 0.085, z), V(l1, 0.085, z - 0.03), V(l0, 0.085, z - 0.03), hex, [0, 3.3, 0]); body.quad(V(l0, 0.085, -z), V(l1, 0.085, -z), V(l1, 0.085, 0.03 - z), V(l0, 0.085, 0.03 - z), hex, [0, 3.3, 0]); } }
  body.lathe(0, 0, [[0.12, 3.7], [0.16, 3.78], [0.16, 3.95], [0.05, 4.02]], 7, 0x8d9294); body.box(-0.62, 0.62, 2.47, 2.55, -0.035, 0.035, K, { open: '' });
  for (const dir of [1, -1]) for (const x of [-0.36, 0.36]) { // shield, housing, hood
    const N = 12, P = (k, r, w) => [x + Math.cos((k / N) * 6.2832) * r, 2.51 + Math.sin((k / N) * 6.2832) * r, dir * w]; body.poly(Array.from({ length: N }, (_, k) => P(k, 0.26, 0.13)), 0x121214, [x, 2.51, 0]); body.poly(Array.from({ length: N }, (_, k) => P(k, 0.26, 0.115)), 0x2a2b2e, [x, 2.51, dir * 0.5]); for (let k = 0; k < N; k++) body.quad(P(k, 0.26, 0.115), P(k + 1, 0.26, 0.115), P(k + 1, 0.26, 0.13), P(k, 0.26, 0.13), K, [x, 2.51, 0]);
    for (let k = 0; k < 6; k++) { const a = P(k, 0.17, 0.13), b = P(k + 1, 0.17, 0.13), c = P(k + 1, 0.18, 0.36 - 0.02 * Math.abs(k - 2)), d = P(k, 0.18, 0.36 - 0.02 * Math.abs(k - 3)); body.quad(a, b, c, d, 0x18181a, [x, 2.51, dir * 0.2]); body.quad(a, b, c, d, 0x101012, [x, 9, dir * 0.2]); } body.box(x - 0.1, x + 0.1, 2.4, 2.62, dir > 0 ? 0.03 : -0.115, dir > 0 ? 0.115 : -0.03, K, { open: '' }); lamps.push([x, 2.51, dir * 0.15, dir, x < 0 ? 0 : 1]);
  }
  body.box(-0.68, -0.12, -0.3, 0.1, 0.32, 0.92, 0x9b978d, { inset: 0.02 }); body.box(-0.62, -0.18, 0.1, 0.98, 0.38, 0.86, Y); body.box(-0.625, -0.175, 0.42, 0.56, 0.375, 0.865, K, { open: 'tb' }); body.box(-0.64, -0.16, 0.98, 1.04, 0.36, 0.88, 0xc99a18, { inset: 0.03 });
  // the arm: a tapered pole in a clamp, banded, two red lamps on it; its counterweight behind
  for (let x = 0, k = 0; x < reach; x += 0.55, k++) { const b = Math.min(reach, x + 0.55), r = (q) => mix(0.05, 0.025, q / reach); arm.tube([[x, 0, 0, r(x)], [b, 0, 0, r(b)]], 6, k % 2 ? K : Y, { cap: b >= reach }); } arm.box(-0.12, 0.42, -0.08, 0.08, -0.07, 0.07, 0x7f8486, { open: '' }); arm.box(-0.5, -0.12, -0.05, 0.05, -0.045, 0.045, 0x6d7274, { open: '' }); arm.box(-0.66, -0.42, -0.15, 0.13, -0.11, 0.11, K, { open: '' });
  const armLamps = [reach * 0.52, reach - 0.25]; for (const x of armLamps) arm.box(x - 0.05, x + 0.05, 0.02, 0.12, -0.05, 0.05, K, { open: '' });
  return { body, arm, lamps, armLamps, hinge: [-0.4, 0.84, 0.97] };
}
