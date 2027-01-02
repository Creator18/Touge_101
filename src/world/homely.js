// One bold sign per home, at first-floor height (design/world/177-lived-in.md, "One bold sign per home"): what tells from a passing car that somebody lives here.
//
//   F(u, v, d)                          the wall's own frame: along it, up it, out of it (m)
//   const k = sign(no, n, g)            which of n signs the house has; no: its number along the street. Two next to each other never have the same (n 3 or more)
//   futons(B, F, u0, u1, v, d, r)       bedding over a rail v high whose outer face is d out: pale, edge to edge, a blanket at the end
//   rugs(B, F, u0, u1, v, d, r)         woven rugs over a rail, striped across
//   troughs(B, F, u0, u1, v, d, r)      troughs hooked on a rail, each its own colour, green and flowers high over it
//   matting(B, F, u0, u1, v0, v1, d)    reed matting tied behind a rail's bars
//   box(B, F, u, v, w, r)               a flower box under a window, leaves wider than it is, trailing
//   basket(B, F, u, v, r)               a hanging basket on an arm
//   blind(B, F, u0, u1, v0, v1, d0, d1) a reed blind from v1 at the eaves down to v0, leaning out
//   dish(B, F, u, v, d, r)              a satellite dish on a short arm
// r: () → the next number of chance, the house's own. What goes in and out with the hour or the year goes through B.out (outdoors.js).

const mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const pick = (L, x) => L[Math.min(L.length - 1, Math.floor(x * L.length))];

const BEDS = [0xf3ece2, 0xf6f3ea, 0xe9edf2, 0xb9cbe6, 0xf0d9d2, 0xdfe6d6], THROWS = [0xa9705c, 0x5f7fa8, 0xb8554a, 0xc79a4e], WOVEN = [[0xb5403a, 0xe9dcc0, 0x2f4a6c], [0x8f3a3a, 0xd99a3c, 0x3a3f46], [0x35618a, 0xefe6d2, 0xb5483c], [0xc86a3c, 0xf0e2c4, 0x4f6a4a]];
const TUBS = [0xb5674a, 0x3c3f42, 0xa85a40, 0x5d5390, 0x7d9a4a, 0xe7e2d4], LEAF = [0x4f7f3c, 0x5f9146, 0x3f6e38, 0x76a04c], HEADS = [0xd8342f, 0xe0507a, 0xf2efe6, 0xd63c50, 0xe98a3a, 0xb35ac0], REED = [0xc2a566, 0xb39556, 0xcdb377], MAT = [0x8f7a4c, 0xa08a58, 0x7c6a42];

export const sign = (no, n, g = 0) => (((2 * no + g) % n) + n) % n;

// Cloth folded over a rail: its front hangs to `h`, the turned-over flap shows as a step under the rail; a little wider and uneven at the foot.
function over(B, F, a, b, v, d, h, hex, r, { t = 0.07, flap = 0.17, bands = null } = {}) {
  const s = (r() - 0.5) * 0.07, e = 0.012 + 0.02 * r(), m = (a + b) / 2, in_ = F(m, v - h / 2, d - 2), P = (q, y, o) => F(mix(a, b, q) + (q - 0.5) * 2 * e * (y / h), v - y + (q - 0.5) * s * (y / h), d + o);
  const rows = bands ?? [[0, flap, hex, 1.05], [flap, h, hex, 1]]; for (const [y0, y1, c, k] of rows) { const o = y0 < flap - 0.01 && !bands ? t + 0.025 : t, o1 = !bands && y1 <= flap ? o : mix(t, t * 0.75, y1 / h); B.quad(P(0, y0, o), P(1, y0, o), P(1, y1, o1), P(0, y1, o1), c, in_, k); }
  if (!bands) B.quad(P(0, flap, t), P(1, flap, t), P(1, flap, t + 0.025), P(0, flap, t + 0.025), hex, F(m, v + 3, d), 0.72);
  B.quad(P(0, 0, t), P(1, 0, t), F(b, v + 0.05, d - 0.1), F(a, v + 0.05, d - 0.1), hex, F(m, v - 3, d), 1.08); B.quad(P(0, h, 0), P(1, h, 0), P(1, h, t * 0.75), P(0, h, t * 0.75), hex, F(m, v + 3, d), 0.66);
  for (const q of [0, 1]) B.quad(P(q, 0, 0), P(q, h, 0), P(q, h, t * 0.75), P(q, 0, t), hex, F(m, v - h / 2, d), 0.84);
  B.quad(F(a, v + 0.05, d - 0.1), F(b, v + 0.05, d - 0.1), F(b, v - h * 0.45, d - 0.13), F(a, v - h * 0.45, d - 0.13), hex, F(m, v - 0.2, d + 2), 0.8); // (its other half, on the inner side)
}
export function futons(B, F, u0, u1, v, d, r) {
  B.out('air', () => { const L = u1 - u0, n = Math.max(1, Math.min(4, Math.floor((L - 0.1) / 1.03))), full = n > 2 && r() < 0.45 ? n - 1 : n; let u = u0 + 0.05 + r() * Math.max(0, L - 0.1 - full * 1.03) * 0.8; for (let k = 0; k < full; k++) { const last = k === full - 1 && full > 1 && r() < 0.55, w = last ? 0.66 : 0.98; over(B, F, u, u + w, v, d, last ? 0.9 : 0.8 + 0.1 * r(), last ? pick(THROWS, r()) : pick(BEDS, r()), r, { t: last ? 0.035 : 0.075 }); u += w + 0.03; } });
}
export function rugs(B, F, u0, u1, v, d, r) {
  B.out('air', () => { const n = u1 - u0 > 2.6 && r() < 0.6 ? 2 : 1; for (let k = 0; k < n; k++) { const w = 0.85 + 0.35 * r(), lo = mix(u0, u1, k / n) + 0.08, hi = mix(u0, u1, (k + 1) / n) - w - 0.08, a = mix(lo, Math.max(lo, hi), r()), h = 0.8 + 0.25 * r(), [x, y, z] = pick(WOVEN, r()), S = [[0, 0.14, x], [0.14, 0.2, y], [0.2, 0.42, x], [0.42, 0.5, z], [0.5, 0.56, y], [0.56, 0.64, z], [0.64, 0.86, x], [0.86, 0.94, y], [0.94, 1, z]].map(([p, q, c]) => [p * h, q * h, c, 1]); over(B, F, a, a + w, v, d, h, x, r, { t: 0.03, bands: S }); } });
}

// A clump of leaves: two rings and a top, uneven; then heads of flowers standing on it, each a small lump of six faces.
function clump(B, F, u, v, d, a, h, b, r, { trail = 0, heads = 5, hue = null, leaf = pick(LEAF, r()) } = {}) {
  const n = 6, t0 = r() * 3, ring = (y, k) => Array.from({ length: n }, (_, j) => { const t = t0 + (j / n) * TAU, q = k * (0.78 + 0.44 * r()); return F(u + Math.cos(t) * a * q, v + y * h + (r() - 0.5) * 0.14 * h - (y < 0 ? 0 : 0), d + Math.sin(t) * b * q); }), m = F(u, v + h * 0.3, d);
  const R = [...(trail ? [ring(-trail / h, 0.55)] : []), ring(0.05, trail ? 1.12 : 0.9), ring(0.6, 0.86)], top = F(u + (r() - 0.5) * 0.12, v + h, d); for (let q = 0; q + 1 < R.length; q++) for (let j = 0; j < n; j++) { const i = (j + 1) % n; B.quad(R[q][j], R[q][i], R[q + 1][i], R[q + 1][j], leaf, m, q === 0 && trail ? 0.8 : 0.95 + 0.1 * (j % 2)); } const L = R.at(-1); for (let j = 0; j < n; j++) B.tri(L[j], L[(j + 1) % n], top, leaf, m, 1.06 + 0.1 * (j % 2));
  const own = hue ?? pick(HEADS, r()); for (let k = 0; k < heads; k++) { const x = u + a * 1.7 * (r() - 0.5), y = v + h * (0.45 + 0.6 * r()), z = d + b * (0.35 + 0.6 * r()), s = 0.085 + 0.045 * r(), c = r() < 0.16 ? pick(HEADS, r()) : own, P = (i) => F(x + Math.cos(i * 1.5708) * s, y + Math.sin(i * 1.5708) * s, z), tip = F(x, y, z + s), o = F(x, y, z - 1); for (let i = 0; i < 4; i++) B.tri(P(i), P(i + 1), tip, c, o, i < 2 ? 1.05 : 0.88); }
}
// A box, or a trough, in the frame F: wider at its mouth.
function tub(B, F, u, v, d, w, h, t, hex) { const a = w / 2, k = 0.86, P = (x, y, z) => F(u + x * (y ? 1 : k), v + y * h, d + (z ? t * (y ? 1 : 0.9) : 0)), m = F(u, v + h / 2, d + t / 2); B.quad(P(-a, 0, 1), P(a, 0, 1), P(a, 1, 1), P(-a, 1, 1), hex, m); for (const s of [-a, a]) B.quad(P(s, 0, 0), P(s, 0, 1), P(s, 1, 1), P(s, 1, 0), hex, m, 0.88); B.quad(P(-a, 0, 0), P(a, 0, 0), P(a, 0, 1), P(-a, 0, 1), hex, m, 0.7); B.quad(P(-a, 1, 0), P(a, 1, 0), P(a, 1, 1), P(-a, 1, 1), 0x4a3a2c, m); }

export function troughs(B, F, u0, u1, v, d, r, { full = 0.86 } = {}) {
  let u = u0 + 0.1; while (u < u1 - 0.35) { const w = Math.min(u1 - 0.05 - u, r() < 0.25 ? 0.26 : 0.55 + 0.2 * r()), m = u + w / 2; if (r() < full) { tub(B, F, m, v - 0.16, d, w, 0.2, 0.2, pick(TUBS, r())); const tall = r() < 0.28, h = tall ? 0.6 + 0.3 * r() : 0.26 + 0.14 * r(), go = () => clump(B, F, m, v + 0.02, d + 0.1, w * (tall ? 0.42 : 0.56), h, 0.17, r, { trail: !tall && r() < 0.5 ? 0.22 : 0, heads: tall ? 1 : Math.round(3 + 4 * w) }); B.out('flowers', go); } u += w + 0.07 + (r() < 0.15 ? 0.3 : 0); }
}
export function matting(B, F, u0, u1, v0, v1, d) { const n = Math.max(2, Math.round((u1 - u0) / 0.45)), m = F((u0 + u1) / 2, (v0 + v1) / 2, -4); for (let k = 0; k < n; k++) B.quad(F(mix(u0, u1, k / n), v0, d), F(mix(u0, u1, (k + 1) / n), v0, d), F(mix(u0, u1, (k + 1) / n), v1 - 0.03 * (k % 2), d), F(mix(u0, u1, k / n), v1 - 0.03 * (k % 2), d), MAT[k % 3], m); }

export function box(B, F, u, v, w, r, { hex = pick([0x2c2e2c, 0x3a4a3c, 0xe9e4d6, 0x6a4a34], r()), hue = null } = {}) {
  for (const g of [-0.34, 0.34]) B.bar(F(u + g * w, v - 0.34, 0.01), F(u + g * w, v - 0.19, 0.2), 0.03, 0.03, 0x26282a); tub(B, F, u, v - 0.19, 0.03, w, 0.18, 0.2, hex); const n = Math.max(2, Math.round(w / 0.42)), main = hue ?? pick(HEADS, r()); B.out('flowers', () => { for (let k = 0; k < n; k++) clump(B, F, u - w * 0.56 + ((k + 0.5) * w * 1.12) / n, v, 0.17, (w / n) * 0.74, 0.34 + 0.12 * r(), 0.2, r, { trail: 0.24 + 0.14 * r(), heads: 7, hue: k % 3 === 1 && r() < 0.6 ? 0xf2efe6 : main }); });
}
export function basket(B, F, u, v, r) {
  B.bar(F(u, v + 0.62, 0), F(u, v + 0.66, 0.42), 0.03, 0.03, 0x26282a); B.bar(F(u, v + 0.3, 0), F(u, v + 0.62, 0.3), 0.02, 0.02, 0x26282a); for (const g of [-0.14, 0.14]) B.bar(F(u, v + 0.62, 0.38), F(u + g, v + 0.1, 0.38), 0.012, 0.012, 0x26282a);
  const P = (q, k) => { const t = (q / 7) * TAU; return F(u + Math.cos(t) * 0.18 * k, v + (k > 0.9 ? 0.08 : -0.12), 0.38 + Math.sin(t) * 0.18 * k); }, m = F(u, v, 0.38); for (let q = 0; q < 7; q++) B.quad(P(q, 0.45), P(q + 1, 0.45), P(q + 1, 1), P(q, 1), 0x6a5236, m); B.out('flowers', () => clump(B, F, u, v + 0.08, 0.38, 0.36, 0.3, 0.34, r, { trail: 0.3, heads: 11 }));
}
// Reeds bound side by side, hung like a curtain: bands of slightly different straw, four strings down it, a stick at the foot.
export function blind(B, F, u0, u1, v0, v1, d0, d1) {
  B.out('reed', () => { const n = 7, P = (x, t, o = 0) => F(mix(u0, u1, x), mix(v1, v0, t), mix(d0, d1, t) + o), m = F((u0 + u1) / 2, (v0 + v1) / 2, -4), back = F((u0 + u1) / 2, (v0 + v1) / 2, 6); for (let k = 0; k < n; k++) B.quad(P(0, k / n), P(1, k / n), P(1, (k + 1) / n), P(0, (k + 1) / n), REED[(k * 2) % 3], m); B.quad(P(0, 0, -0.02), P(1, 0, -0.02), P(1, 1, -0.02), P(0, 1, -0.02), REED[1], back, 0.7); for (const x of [0.08, 0.36, 0.64, 0.92]) B.quad(P(x - 0.006, 0, 0.012), P(x + 0.006, 0, 0.012), P(x + 0.006, 1, 0.012), P(x - 0.006, 1, 0.012), 0x6a5a34, m); B.bar(P(-0.01, 1), P(1.01, 1), 0.045, 0.045, 0x8a7444); });
}
export function dish(B, F, u, v, d, r, { R = 0.36, hex = 0xe2e2de } = {}) {
  const g = r() < 0.5 ? -1 : 1, n = 10, t = g * (0.5 + 0.3 * r()), c = [u, v + 0.42, d + 0.24], ax = [Math.sin(t) * 0.8, 0.5, Math.cos(t) * 0.8], l = Math.hypot(...ax), A = ax.map((x) => x / l), X = [A[2], 0, -A[0]].map((x) => x / Math.hypot(A[2], A[0])), Y = [A[1] * X[2] - A[2] * X[1], A[2] * X[0] - A[0] * X[2], A[0] * X[1] - A[1] * X[0]], P = (q, k, o) => { const s = (q / n) * TAU, x = Math.cos(s) * R * k, y = Math.sin(s) * R * 1.08 * k; return F(...[0, 1, 2].map((i) => c[i] + X[i] * x + Y[i] * y + A[i] * o)); };
  const fr = F(...c.map((x, i) => x + A[i] * 2)), bk = F(...c.map((x, i) => x - A[i] * 2)), o = P(0, 0, -0.09); for (let q = 0; q < n; q++) { B.tri(P(q, 1, 0), P(q + 1, 1, 0), o, hex, bk, 1.0); B.tri(P(q, 1, -0.01), P(q + 1, 1, -0.01), P(0, 0, -0.12), hex, fr, 0.72); }
  B.bar(F(u, v, d), F(u, v + 0.34, d + 0.02), 0.05, 0.05, 0x8a8f94); B.bar(F(u, v + 0.34, d + 0.02), P(0, 0, -0.1), 0.05, 0.05, 0x8a8f94); B.bar(P(7.5, 0.95, 0), P(7.5, 0.25, 0.36), 0.025, 0.025, 0x8a8f94); B.bar(P(7.5, 0.3, 0.3), P(7.5, 0.1, 0.42), 0.08, 0.08, 0x4a4d52);
}
