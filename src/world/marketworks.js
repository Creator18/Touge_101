import { marketHouses, BRICKS } from './markethouses.js';
import { MSIGN, NAMES } from './marketsigns.js';
import { marketMarks } from './marketmarks.js';
import { parkCar, next } from './parked.js';

// What is built in England's market town (market.js lays it out; design/zones/market-town.md): its houses' lamps and signs, the walls between them.
//
//   const W = marketWorks(kit, E, market);   W.frame(s); W.house(s, r)   a plot, in its own frame: u to the right seen from the front, v up from its floor, w out of the front
//   W.gap(g, r)                              what closes the gap between two fronts
const mix = (a, b, t) => a + (b - a) * t, pick = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
const dim = (hex, k) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return (f(16) << 16) | (f(8) << 8) | f(0); };
const IRON = 0x1c1e20, WARM = 0xffcf7e, LAMP = 0xe9e2cc, COPE = 0xa79b86;

export function marketWorks(D, E, market) {
  const { B } = D, drop = market.drop, box = (...a) => B.box(...a), quad = (...a) => B.quad(...a), bar = (...a) => B.bar(...a);
  const at = (x, z, Y, t, n) => { B.anchor = [x, z]; B.k = 1; B.yaw = Math.atan2(n[0], n[1]); B.o = [x, Y, z]; B.F = (u, v, w) => [x + t[0] * u + n[0] * w, drop(Y + v, z), z + t[1] * u + n[1] * w]; };
  function frame(s) { at(s.x, s.z, s.Y, [s.n[1], -s.n[0]], s.n); }
  const homes = marketHouses(D, E);

  // ---- on the walls ----
  // A lantern on an iron arm: on the wall at u, v (its face at w), hanging out over the pavement. y: the ground below.
  function lantern(u, v, w, y) {
    const o = w + 0.62; bar([u, v, w], [u, v, o + 0.04], 0.05, 0.05, IRON); box(u - 0.05, u + 0.05, v - 0.34, v + 0.1, w, w + 0.03, IRON); bar([u, v - 0.3, w + 0.02], [u, v - 0.1, w + 0.2], 0.03, 0.03, IRON); bar([u, v - 0.1, w + 0.2], [u, v - 0.02, w + 0.42], 0.03, 0.03, IRON);
    const L = [[0.09, v - 0.62], [0.17, v - 0.24]], q = (k, [r, h]) => { const a = Math.PI / 4 + (k * Math.PI) / 2; return [u + Math.cos(a) * r * 1.3, h, o - Math.sin(a) * r * 1.3]; }; for (let k = 0; k < 4; k++) { D.glow(q(k, L[0]), q(k + 1, L[0]), q(k + 1, L[1]), q(k, L[1]), LAMP, WARM, null, 1.15); bar(q(k, L[0]), q(k, L[1]), 0.022, 0.022, IRON); }
    B.lathe(u, o, [[0.27, v - 0.25], [0.1, v - 0.07], [0.05, v + 0.0]], 4, IRON, { turn: Math.PI / 4 }); B.lathe(u, o, [[0.03, v - 0.7], [0.13, v - 0.62]], 4, IRON, { turn: Math.PI / 4 }); D.flare(u, v - 0.43, o, 1.4, 0xffc873); D.pool(u, y + 0.13, o + 0.35, 2.5, 2.2, 1); D.pool(u, y + 0.15, o + 0.2, 1.3, 1.1, 0.7);
  }
  // A picture sign swinging from a scrolled arm. h: its board's height.
  function hanging(u, v, w, k, { h = 0.8, r = () => 0.5 } = {}) {
    const W = h * 0.8, a = w + 0.2, z = a + W, x = 0.025, t = v - 0.14; bar([u, v, w], [u, v, z + 0.1], 0.05, 0.05, IRON); box(u - 0.05, u + 0.05, v - 0.3, v + 0.42, w, w + 0.03, IRON); bar([u, v + 0.38, w + 0.02], [u, v + 0.02, z - 0.15], 0.03, 0.03, IRON);
    let p = [u, v + 0.03, w + 0.14]; for (let q = 1; q <= 6; q++) { const g = (q / 6) * 5.2, R = 0.13 - 0.014 * q, e = [u, v + 0.15 - Math.cos(g) * R, w + 0.16 + Math.sin(g) * R]; bar(p, e, 0.022, 0.022, IRON); p = e; } for (const c of [a + 0.08, z - 0.08]) bar([u, v, c], [u, t, c], 0.018, 0.018, IRON);
    box(u - x, u + x, t - h, t, a, z, 0x26221f, { open: '' }); for (const g of [-1, 1]) { const U = u + g * (x + 0.006), [p0, p1] = g > 0 ? [z, a] : [a, z]; D.sign(MSIGN.picture(k), [U, t - h + 0.02, p0 - g * 0.02], [U, t - h + 0.02, p1 + g * 0.02], [U, t - 0.02, p1 + g * 0.02], [U, t - 0.02, p0 - g * 0.02]); } void r;
  }
  // A basket of flowers on a hook.
  function basket(u, v, w, r) { bar([u, v, w], [u, v, w + 0.4], 0.03, 0.03, IRON); const o = w + 0.4, y = v - 0.55; for (const g of [-1, 1]) bar([u + g * 0.2, y + 0.1, o], [u, v, o], 0.015, 0.015, IRON); B.lathe(u, o, [[0.06, y - 0.22], [0.24, y - 0.06], [0.31, y + 0.08], [0.2, y + 0.24], [0, y + 0.3]], 7, (q, j) => (q < 1 ? 0x5b4a38 : pick([0x587c3c, 0xb8433c, 0x4c7034, 0xe3dccb, 0x7a5596, 0x587c3c], r()))); for (let k = 0; k < 6; k++) { const a = k * 1.05 + r(), x = u + Math.cos(a) * 0.29, z = o + Math.sin(a) * 0.29; B.tri([x - 0.06, y + 0.06, z], [x + 0.06, y + 0.06, z], [x, y - 0.18 - 0.2 * r(), z], 0x587c3c, [u, y, o]); B.tri([x + 0.06, y + 0.06, z], [x - 0.06, y + 0.06, z], [x, y - 0.18, z], 0x4c7034); } }

  function house(s, r) {
    const h = homes.house(s, r); if (!h) return; const L = s.look, g = h.dm > 0 ? -1 : 1, v = h.H1 + 0.52, y = (u) => mix(s.g[3], s.g[2], (u + h.a) / (2 * h.a)), rd = L.style === 'brick' || L.style === 'stucco' ? h.f : h.wf + 0.05;
    if (s.lamp) lantern(-g * (h.a - 0.45), v, rd, y(-g * (h.a - 0.45))); const pic = L.name === undefined ? null : NAMES[L.name][1]; if (pic !== null) hanging(g * (h.a - 0.5), v + 0.62, rd, pic, { h: 0.78 });
    else if (L.floor !== 'shop' && L.flowers && !s.lamp) basket(h.dm + (h.dm > 0 ? -0.95 : 0.95), h.H1 - 0.28, h.f, r);
  }

  // ---- the gaps between the fronts: a garden wall with a coping, a door in it or a pair of yard gates ----
  function gap(q, r) {
    const { A, B: Z, g, Y, s } = q, dx = Z[0] - A[0], dz = Z[1] - A[1], n0 = [dz / g, -dx / g], f = n0[0] * s.n[0] + n0[1] * s.n[1] > 0 ? 1 : -1, n = [n0[0] * f, n0[1] * f], a = g / 2, yL = f > 0 ? Y[1] : Y[0], yR = f > 0 ? Y[0] : Y[1], lo = Math.min(yL, yR), Y0 = lo; at((A[0] + Z[0]) / 2 - n[0] * 0.3, (A[1] + Z[1]) / 2 - n[1] * 0.3, Y0, [n[1], -n[0]], n);
    const y = (u) => mix(yL, yR, (u + a) / g) - Y0, hex = pick(BRICKS, r()), H = g < 1.2 ? 2.5 : 1.9 + 0.5 * r(), w = 0.15, u0 = -a - 0.05, u1 = a + 0.05, gate = g > 3.4 && r() < 0.65 ? 2.7 : g > 1.15 && r() < 0.7 ? 0.95 : 0, c = gate > 2 ? 0 : mix(-a + 0.8, a - 0.8, r()), P = gate ? [[u0, c - gate / 2], [c + gate / 2, u1]] : [[u0, u1]];
    for (const [p, e] of P) { if (e - p < 0.06) continue; const N = Math.max(1, Math.round((e - p) / 2.4)); for (let k = 0; k < N; k++) { const x0 = mix(p, e, k / N), x1 = mix(p, e, (k + 1) / N), t = Math.max(y(x0), y(x1)) + H, b = Math.min(y(x0), y(x1)) - 0.6; box(x0, x1, b, t, -w, w, hex, { open: 'bt' }); box(x0 - 0.02, x1 + 0.02, t, t + 0.1, -w - 0.07, w + 0.07, COPE); for (let j = 0; j < (x1 - x0) * 7; j++) { const l = 0.22 + 0.25 * r(), x = mix(x0, x1 - l, r()), v = b + 0.7 + Math.floor((r() * (t - b - 0.9)) / 0.16) * 0.16; if (x1 - x0 > l) quad([x, v, w + 0.006], [x + l, v, w + 0.006], [x + l, v + 0.12, w + 0.006], [x, v + 0.12, w + 0.006], dim(hex, r() < 0.5 ? 0.86 : 1.13)); } } }
    if (!gate) return; const wood = pick([0x2f4a40, 0x4a3626, 0x3b4f63, 0x5a2a26, 0x6b5a48], r()), yb = y(c), h = gate > 2 ? 2.15 : 1.98, m = Math.max(1, Math.round(gate / 0.24)); for (let k = 0; k < m; k++) { const x = c - gate / 2 + ((k + 0.5) * gate) / m, rise = gate > 2 ? 0.22 * Math.cos(((x - c) / gate) * Math.PI) : 0; box(x - gate / m / 2 + 0.008, x + gate / m / 2 - 0.008, yb + 0.05, yb + h + rise, -0.03, 0.03, dim(wood, 0.94 + 0.12 * r())); } for (const v of [0.5, 1.6]) box(c - gate / 2, c + gate / 2, yb + v, yb + v + 0.13, 0.03, 0.055, dim(wood, 0.85), { open: '' });
    for (const e of [-1, 1]) { const x = c + e * (gate / 2 + 0.02); if (gate > 2) { box(x - 0.2, x + 0.2, yb - 0.6, yb + 2.5, -0.22, 0.22, dim(hex, 1.04), { open: 'bt' }); box(x - 0.27, x + 0.27, yb + 2.5, yb + 2.62, -0.29, 0.29, COPE); B.lathe(x, 0, [[0.09, yb + 2.62], [0.17, yb + 2.8], [0.1, yb + 2.95], [0, yb + 2.98]], 7, COPE); } else box(x - 0.06, x + 0.06, yb - 0.3, yb + 2.1, -0.17, 0.17, dim(wood, 0.8)); } if (gate < 2) box(c - 0.62, c + 0.62, yb + 2.02, yb + Math.max(H, 2.14) + 0.1, -0.19, 0.19, COPE);
  }

  // The churchyard's wall along the pavement: it holds the yard up, and stands a little over it; open at the gate.
  function yardWall(V, i0, i1) {
    const { P } = V, s = V.church; if (!s) return; const M = P.M.turn, a = Math.floor(s.X) - 14, b = Math.ceil(s.X) + 14; void M; for (let i = Math.max(i0, a); i < Math.min(i1, b); i++) {
      const A = market.off(i, -1, 8.1), Z = market.off(i + 1, -1, 8.1), g0 = market.roadY(i), g1 = market.roadY(i + 1), y = (X) => mix(g0, g1, X - i), up = (X) => Math.max(y(X) + 0.85, (market.find(P, ...market.off(X, -1, 9.3).slice(0, 2))?.Y ?? y(X)) + 0.7), l = Math.hypot(Z[0] - A[0], Z[1] - A[1]), h = (A[2] + Z[2]) / 2, n = [Math.cos(h), -Math.sin(h)]; const c = [(A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2], d = (c[0] - s.x) * s.t[0] + (c[1] - s.z) * s.t[1]; if (Math.abs(d) < 1.35 + l / 2) continue;
      const Y = y(i + 0.5); at(c[0], c[1], Y, [n[1], -n[0]], n); const t = up(i + 0.5) - Y, N = Math.round(t / 0.3), rnd = (q) => { const x = Math.sin(i * 91.7 + q * 37.3) * 43758.5453; return x - Math.floor(x); }; box(-l / 2 - 0.03, l / 2 + 0.03, -0.5, t, -0.2, 0.2, 0x94836b, { open: 'btle' }); for (let k = 0; k < N; k++) { const x = -l / 2 + l * (0.3 + 0.4 * rnd(k)); for (const [p, q, e] of [[-l / 2, x, 1], [x, l / 2, 2]]) if (rnd(k * 3 + e) < 0.75) quad([p + 0.02, (k * t) / N + 0.02, 0.215], [q - 0.02, (k * t) / N + 0.02, 0.215], [q - 0.02, ((k + 1) * t) / N - 0.02, 0.215], [p + 0.02, ((k + 1) * t) / N - 0.02, 0.215], pick([0xa8957a, 0x9b886e, 0xb3a187, 0x8f7d66], rnd(k * 5 + e))); }
      box(-l / 2 - 0.04, l / 2 + 0.04, t, t + 0.13, -0.29, 0.29, COPE, { open: 'ble' }); } }
  const marks = marketMarks(D, E, homes, { lantern, hanging, basket }, { parkCar, next });
  return { ...marks, frame, house, gap, yardWall };
}
