import { firWorks } from './firworks.js';
import { PSIGN } from './marketsigns.js';
// What is built on the Riviera's high pass (highpass.js lays it out; design/zones/high-pass.md): guard stones and low rough walls along the drop, the old
// barracks on both sides of the road (some under grey corrugated steel, some open to the sky), the refuge, a small chapel, arched distance signs, snow
// poles. Drawn with englishKit's tools: D, B a Solid. Dry walls under the road, drains and parked cars are firworks.js's.
//
//   const W = highWorks(D, high);   yield* W.edges(P, i0, i1), W.fir.courses(P, i0, i1);   W.roofed(s, r) .ruin(s, r) .tower(s) .refuge(s, r) .chapel(s) .stone(s) .board(s) .post(s)

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const dim = (hex, k) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return (f(16) << 16) | (f(8) << 8) | f(0); };
const pick = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))];
const OCHRE = [0xcfa366, 0xbf9155, 0xdab37a, 0xad8353, 0xc79a60, 0x9a8a78], POINT = 0xe3c896, LINT = [0xd9d2c2, 0xcbc3b2], INSIDE = 0xcdb48c, STEEL = [0x747e8a, 0x808a95, 0x6a7480], RUST = 0x9a6a50, BRICK = 0xb4583c, WOOD = [0x8d8378, 0x7b7168, 0xa0958a], DARK = 0x20242a;
const GREY = [0xaaa79d, 0x9b988f, 0xbab6aa, 0x8d8b85], ROCK = [0x8e8f93, 0x7f8187, 0x9d9c9b, 0xb0aca4], PALE = [0xcdc8bb, 0xbdb8ab, 0xd9d4c8], RED = 0xb5392e, SLATE = [0x8b8a86, 0x7c7c7a, 0x9a9890], GLASS = 0x43525b, WARM = 0xffd28a, NIGHT = 0x1b242c, BLUE = 0x3f7fc0, POLE = 0xb0855a;

export function highWorks(D, high) {
  const { B, glow, glowBox, pool } = D, drop = high.drop, box = (...a) => B.box(...a), quad = (...a) => B.quad(...a), bar = (...a) => B.bar(...a), fir = firWorks(D, high);
  const frame = (s) => { const { x, z, Y, t, n } = s; B.anchor = [x, z]; B.k = 1; B.yaw = Math.atan2(n[0], n[1]); const y = drop(Y, z); high.footAt(x, y, z); B.o = [x, y, z]; B.F = (u, v, w) => [x + t[0] * u + n[0] * w, y + v, z + t[1] * u + n[1] * w]; };
  const world = () => { B.anchor = null; B.k = 1; B.F = (x, Y, z) => [x, drop(Y, z), z]; };
  const rnd = (i, n) => { const x = Math.sin(i * 91.7 + n * 173.3) * 43758.5453; return x - Math.floor(x); };

  // ---- the edge of the drop ----
  // A rough stone standing on end: five sides, broader below, its top cut at a slant.
  function boulder(c, t, n, w, d, h, hex, key) {
    const r = (q) => rnd(key, q), N = 5, a0 = r(1) * 6.28, lean = [0.16 * (r(2) - 0.5), 0.2 * (r(3) - 0.5)], P = (k, v, s) => { const e = a0 + (k / N) * 6.283, x = Math.cos(e) * w * s * (0.85 + 0.3 * rnd(key + k, 4)) + lean[0] * v, y = Math.sin(e) * d * s * (0.85 + 0.3 * rnd(key + k, 5)) + lean[1] * v; return [c[0] + t[0] * x + n[0] * y, c[1] + v, c[2] + t[1] * x + n[1] * y]; }, m = [c[0], c[1] + h * 0.4, c[2]];
    const A = [], M = [], T = []; for (let k = 0; k < N; k++) { A.push(P(k, -0.35, 1.05)); M.push(P(k, h * 0.55, 1)); T.push(P(k, h * (0.9 + 0.2 * rnd(key + k, 6)), 0.62)); }
    for (let k = 0; k < N; k++) { const g = (k + 1) % N, q = 0.9 + 0.2 * rnd(key + k, 7); quad(A[k], A[g], M[g], M[k], dim(hex, q), m); quad(M[k], M[g], T[g], T[k], dim(hex, q * 1.05), m); if (k > 1) B.tri(T[0], T[k - 1], T[k], dim(hex, 1.12), m); }
  }
  function* edges(P, i0, i1) {
    const G = (X, o) => { const p = high.at(X, 1, o); return p && [p[0], high.real(p), p[2]]; }; let c = 0; world();
    for (let i = Math.max(i0, P.a + 3); i < Math.min(i1, P.b - 3); i++) { const kind = high.guard(i), dir = (X) => { const a = G(X, 1.3), b = G(X, 1.9), e = G(Math.min(X + 0.4, i + 1), 1.3), f = G(Math.max(X - 0.4, i), 1.3); if (!a || !b || !e || !f) return null; const l = Math.hypot(e[0] - f[0], e[2] - f[2]) || 1, q = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return { p: a, t: [(e[0] - f[0]) / l, (e[2] - f[2]) / l], n: [(b[0] - a[0]) / q, (b[2] - a[2]) / q] }; };
      if (kind === 1) { for (const X of [i + 0.15, i + 0.9].filter((_, q) => ((i * 2 + q) % 3 + 3) % 3 === 0)) { const s = dir(X), r = (q) => rnd(i * 7 + 3, q); if (!s || r(1) < 0.05) continue; boulder([s.p[0] + s.n[0] * 0.18, s.p[1], s.p[2] + s.n[1] * 0.18], s.t, s.n, 0.36 + 0.12 * r(2), 0.25 + 0.08 * r(3), 0.72 + 0.3 * r(4), pick(ROCK, r(5)), i * 13); } }
      else if (kind === 2) { for (let q = 0; q < 3; q++) { const s = dir(i + (q + 0.5) / 3), r = (n) => rnd(i * 17 + q, n); if (!s) continue; const at = [s.p[0] + s.n[0] * 0.2, s.p[1], s.p[2] + s.n[1] * 0.2]; boulder(at, s.t, s.n, 0.44, 0.3 + 0.06 * r(1), 0.46 + 0.16 * r(2), dim(pick(PALE, r(3)), 0.97), i * 29 + q); if (q !== 1) boulder([at[0] + s.t[0] * 0.3, at[1] + 0.36, at[2] + s.t[1] * 0.3], s.t, s.n, 0.36, 0.24, 0.24 + 0.1 * r(4), pick(PALE, r(5)), i * 31 + q + 7); } }
      if ((((i % 13) + 13) % 13) === 4 && i > P.a + 8 && i < P.b - 9 && high.apron(i) < 1) { const s = dir(i + 0.5), h = 2.35 + 0.3 * rnd(i, 9); if (s) { const e = [s.p[0] + s.n[0] * 0.75, s.p[1], s.p[2] + s.n[1] * 0.75], q = (v) => [e[0] + 0.05 * v * (rnd(i, 3) - 0.5), e[1] + v, e[2] + 0.05 * v * (rnd(i, 4) - 0.5)]; bar(q(-0.4), q(h), 0.075, 0.075, POLE); bar(q(h - 0.45), q(h - 0.2), 0.095, 0.095, RED); } }
      if (++c % 14 === 0) yield 'pass edge'; }
  }

  // ---- walls of ochre stone, in courses with broad pale joints ----
  const face = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-e[1], e[0]]; return { l, F: (u, v, d = 0) => [a[0] + e[0] * u + o[0] * d, v, a[1] + e[1] * u + o[1] * d] }; };
  const flat = (F, u0, u1, v0, v1, d, hex, k = 1) => quad(F(u0, v0, d), F(u1, v0, d), F(u1, v1, d), F(u0, v1, d), hex, F((u0 + u1) / 2, (v0 + v1) / 2, d - 3), k);
  // Stones over a face from u0 to u1, below top(u), clear of the holes [u0, u1, v0, v1].
  const stones = (F, u0, u1, v0, top, holes, key, L = OCHRE, d = 0.04, row = 0.37) => { for (let v = v0, q = 0; v < v0 + 9; v += row, q++) { let u = u0 - (q % 2) * 0.3, e = 0, any = false; while (u < u1 - 0.08) { const r = (g) => rnd(key + q * 37 + e * 5, g), w = 0.5 + 0.55 * r(1), a = Math.max(u0, u) + 0.035, b = Math.min(u1, u + w) - 0.035, h = row - 0.075; u += w; e++; if (b - a < 0.12 || v + h > Math.min(top(a), top(b)) - 0.03) continue; any = true; if (holes.some((g) => b > g[0] - 0.1 && a < g[1] + 0.1 && v + h > g[2] - 0.1 && v < g[3] + 0.1)) continue; flat(F, a, b, v, v + h, d + 0.02 * r(2), dim(pick(L, r(3)), 0.92 + 0.16 * r(4))); } if (!any && q > 6) break; } };
  const chimney = (u, w, v0, v1, hex = BRICK) => { D.smoke(u, v1 + 0.5, w, 0.4); box(u - 0.42, u + 0.42, v0, v1, w - 0.34, w + 0.34, hex, { open: 'b' }); box(u - 0.5, u + 0.5, v1, v1 + 0.13, w - 0.42, w + 0.42, dim(hex, 0.8), { open: '' }); for (const g of [-0.2, 0.2]) box(u + g - 0.1, u + g + 0.1, v1 + 0.13, v1 + 0.42, w - 0.1, w + 0.1, dim(hex, 1.15), { inset: 0.02 }); };
  // A roof of corrugated steel from ridge to eaves, in sheets; miss(k, g): is sheet k of side g gone?
  const EAVE = 2.75, PITCH = 0.86;
  function steel(a, d, key, miss = () => false) {
    const n = Math.round((a * 2 + 0.7) / 0.92), W = d + 0.4, Y = (w) => EAVE + 0.1 + (d - Math.abs(w)) * PITCH, L = -a - 0.35, s = (a * 2 + 0.7) / n; for (const g of [1, -1]) for (let k = 0; k < n; k++) { if (miss(k, g)) continue; const r = (q) => rnd(key + k * 3 + g, q), hx = r(1) < 0.07 ? RUST : dim(pick(STEEL, r(2)), 0.96 + 0.08 * r(3)), u = L + k * s, m = [0, 0, 0];
      for (const e of [0, 1, 2]) { const p = u + (e * s) / 3, q = u + ((e + 1) * s) / 3, y = e % 2 ? 0.035 : 0; quad([p, Y(0) + y, 0], [q, Y(0) + y, 0], [q, Y(W) + y, g * W], [p, Y(W) + y, g * W], dim(hx, e % 2 ? 1.07 : 0.93), m); } quad([u, Y(0) - 0.05, 0], [u + s, Y(0) - 0.05, 0], [u + s, Y(W) - 0.05, g * W], [u, Y(W) - 0.05, g * W], 0x5d5046, [0, 40, 0]); quad([u, Y(W) - 0.06, g * W], [u + s, Y(W) - 0.06, g * W], [u + s, Y(W) + 0.036, g * W], [u, Y(W) + 0.036, g * W], dim(hx, 0.75), m); }
    return Y;
  }
  const gable = (d) => (v) => d - Math.max(0, v - EAVE) / PITCH;

  // ---- a barrack that still has its roof ----
  function roofed(s, r) {
    frame(s); const a = s.W / 2, d = s.D / 2, key = s.k * 531 + 11, H = EAVE + d * PITCH; box(-a, a, -1.6, EAVE, -d, d, POINT, { open: 'bt' }); for (const g of [1, -1]) B.tri([g * a, EAVE, -d], [g * a, EAVE, d], [g * a, H, 0], POINT, [0, EAVE, 0]);
    steel(a, d, key); for (const g of [1, -1]) for (const e of [1, -1]) bar([g * (a + 0.32), H + 0.02, 0], [g * (a + 0.32), EAVE - 0.3, e * (d + 0.4)], 0.2, 0.05, 0x51483f);
    for (const [n, [p, q]] of [[[-a, d], [a, d]], [[a, d], [a, -d]], [[a, -d], [-a, -d]], [[-a, -d], [-a, d]]].entries()) { const S = face(p, q), long = n % 2 === 0, c = long ? 5 : 2, holes = []; for (let k = 0; k < c; k++) { const u = (S.l * (k + 0.5)) / c, door = long && k === (n ? 3 : 1); if (!long && s.k % 2) continue; holes.push(door ? [u - 0.6, u + 0.6, 0, 2.15] : [u - 0.5, u + 0.5, 1, 2.15]); }
      stones(S.F, 0, S.l, 0.05, long ? () => EAVE : (u) => EAVE + (d - Math.abs(u - S.l / 2)) * PITCH, holes, key + n * 700); flat(S.F, 0, S.l, -1.4, 0.05, 0.09, OCHRE[5]);
      for (const [u0, u1, v0, v1] of holes) { flat(S.F, u0 - 0.16, u1 + 0.16, v1, v1 + 0.24, 0.09, LINT[0]); if (v0) flat(S.F, u0 - 0.16, u1 + 0.16, v0 - 0.16, v0, 0.11, LINT[1]); const shut = r() < 0.55; if (v0 && !shut) { glow(S.F(u0, v0, 0.06), S.F(u1, v0, 0.06), S.F(u1, v1, 0.06), S.F(u0, v1, 0.06), GLASS, NIGHT); for (let k = 1; k < 5; k++) { const u = mix(u0, u1, k / 5); flat(S.F, u - 0.02, u + 0.02, v0, v1, 0.1, 0xd8d6cf); } } else flat(S.F, u0, u1, v0, v1, 0.07, v0 ? 0x8a5a3c : 0x6f4a34); } }
    chimney(-a * 0.5, 0.5, H - 0.9, H + 0.75); chimney(a * 0.62, -0.5, H - 0.9, H + 0.65);
  }

  // ---- one without: walls half a metre thick, broken along the top, their windows open to the sky, a few planks still up at the ridge ----
  function ruin(s, r) {
    frame(s); const a = s.W / 2, d = s.D / 2, key = s.k * 531 + 77, th = 0.5, H = EAVE + d * PITCH, bite = (n, u) => { const q = u * 0.8 + n * 17, k = Math.floor(q), t = q - k; return mix(rnd(key + k, 50), rnd(key + k + 1, 50), t); };
    const wall = (n, p, q, top0, holes, L) => { // built in upright strips, each as high as it still stands
      const S = face(p, q), N = Math.max(4, Math.round(S.l / 0.62)), top = (u) => { const k = clamp(Math.floor((u / S.l) * N), 0, N - 1); return tops[k]; }, tops = Array.from({ length: N }, (_, k) => { const u = ((k + 0.5) / N) * S.l; return Math.max(0.5, top0(u) - 0.16 * rnd(key + k, n) - (bite(n, u) > 0.56 ? (bite(n, u) - 0.56) * L * (n === 1 || n === 3 ? 1 : clamp((Math.abs(u - S.l / 2) - 0.6) / 1.5)) : 0)); }), in3 = (u, v) => S.F(u, v, -th / 2);
      for (let k = 0; k < N; k++) { const u0 = (k / N) * S.l, u1 = ((k + 1) / N) * S.l, m = (u0 + u1) / 2, T = tops[k], g = holes.find((e) => m > e[0] && m < e[1]), seg = g && T > g[2] ? [[-1.3, g[2]], ...(T > g[3] + 0.1 ? [[g[3], T]] : [])] : [[-1.3, T]];
        for (const [v0, v1] of seg) { if (v1 <= v0) continue; const M = in3(m, (v0 + v1) / 2); flat(S.F, u0, u1, v0, v1, 0, POINT); quad(S.F(u0, v0, -th), S.F(u1, v0, -th), S.F(u1, v1, -th), S.F(u0, v1, -th), INSIDE, M); quad(S.F(u0, v1, 0), S.F(u1, v1, 0), S.F(u1, v1, -th), S.F(u0, v1, -th), dim(pick(OCHRE, rnd(key + k, 8)), 1.05), M); if (v0 > 0) quad(S.F(u0, v0, 0), S.F(u1, v0, 0), S.F(u1, v0, -th), S.F(u0, v0, -th), LINT[1], M);
          for (const [u, o] of [[u0, k - 1], [u1, k + 1]]) { const oT = tops[o] ?? -9, om = ((o + 0.5) / N) * S.l, og = holes.find((e) => om > e[0] && om < e[1]); if (o < 0 || o >= N || oT < v1 - 0.01 || (!!og !== !!g)) quad(S.F(u, v0, 0), S.F(u, v1, 0), S.F(u, v1, -th), S.F(u, v0, -th), pick(OCHRE, rnd(key + k, 9)), M); } } }
      for (const [u0, u1, v0, v1] of holes) if (v0 && top((u0 + u1) / 2) > v1) { flat(S.F, u0 - 0.18, u1 + 0.18, v1, v1 + 0.24, 0.06, LINT[0]); flat(S.F, u0 - 0.18, u1 + 0.18, v0 - 0.16, v0, 0.08, LINT[1]); if (rnd(key + u0, 3) < 0.5) for (let k = 1; k < 5; k++) { const u = mix(u0, u1, k / 5); bar(S.F(u, v0, -0.12), S.F(u, v1, -0.12), 0.035, 0.035, 0xd8d6cf); } }
      stones(S.F, 0, S.l, 0.05, top, holes, key + n * 700); const I = face(q, p); stones((u, v, e) => I.F(u, v, e + th), 0, S.l, 0.05, (u) => top(S.l - u), holes.map(([x, y, e, f]) => [S.l - y, S.l - x, e, f]), key + n * 700 + 350, [OCHRE[0], OCHRE[2], OCHRE[5], INSIDE], 0.03, 0.52); return top; };
    const win = (l, c, door) => Array.from({ length: c }, (_, k) => { const u = (l * (k + 0.5)) / c; return k === door ? [u - 0.65, u + 0.65, 0, 2.15] : [u - 0.62, u + 0.62, 1, 2.1]; }), G = (u) => EAVE + (d - Math.abs(u - d)) * PITCH;
    wall(1, [-a, d], [a, d], () => EAVE, win(2 * a, 5, 2), 4.5); wall(2, [a, d], [a, -d], G, s.k % 2 ? win(2 * d, 2, -1) : [], 2.6); wall(3, [a, -d], [-a, -d], () => EAVE, win(2 * a, 5, 1), 4.5); wall(4, [-a, -d], [-a, d], G, s.k % 2 ? [] : win(2 * d, 2, -1), 2.6); const u0 = -a / 3; wall(5, [u0, d - th], [u0, -d + th], (u) => EAVE + (d - th - Math.abs(u - d + th)) * PITCH, [[d - th - 0.7, d - th + 0.7, 0, 2.15]], 3.5);
    // what is left up there: the ridge beam, some rafters, grey boards
    const e0 = s.k % 3 === 0 ? -a + 0.1 : u0 - 0.1, e1 = s.k % 3 === 0 ? u0 + 0.1 : a - 0.1; // (from one standing gable to the next)
    bar([e0, H - 0.05, 0], [e1, H - 0.05, 0], 0.2, 0.16, WOOD[1]); for (let u = e0 + 0.4; u < e1; u += 1.15) for (const g of [1, -1]) { if (r() < 0.32) continue; const t = r() < 0.5 ? 1 : 0.45; bar([u, H - 0.05, 0], [u, H - 0.05 - (d + 0.1) * PITCH * t, g * (d + 0.1) * t], 0.13, 0.1, WOOD[1]); }
    for (let u = e0; u < e1 - 0.3; u += 0.34) for (const g of [1, -1]) if (r() < 0.62) { const w = 1 + 0.5 * r(), y = (q) => H + 0.08 - q * PITCH, m = [u, 0, 0], q = u + 0.3, hx = dim(pick(WOOD, r()), 0.95 + 0.1 * r()); quad([u, y(0), 0], [q, y(0), 0], [q, y(w), g * w], [u, y(w), g * w], hx, m); quad([u, y(0) - 0.04, 0], [q, y(0) - 0.04, 0], [q, y(w) - 0.04, g * w], [u, y(w) - 0.04, g * w], dim(hx, 0.7), [u, 40, 0]); }
    chimney(s.k % 2 ? a - 0.4 : -a + 0.4, 0.2, H - 1.4, H + 0.7);
    for (let k = 0; k < 16; k++) { const q = (n) => rnd(key + k * 3, n + 20), inn = k < 9, u = mix(-a + 0.8, a - 0.8, q(1)), w = inn ? mix(-d + 0.8, d - 0.8, q(2)) : (q(2) < 0.5 ? 1 : -1) * (d + 0.35 + 0.8 * q(3)), l = 0.22 + 0.3 * q(4); B.within(u, 0, w, q(5) * 6, () => box(-l, l, -0.3, 0.16 + 0.26 * q(6), -l * 0.7, l * 0.7, dim(pick(OCHRE, q(7)), 0.95), { inset: 0.06, open: 'b' })); }
  }

  // ---- the camp's square tower ----
  function tower(s) {
    frame(s); const a = s.W / 2, H = 6.6, m = [[-a, a], [a, a], [a, -a], [-a, -a]]; box(-a, a, -1.6, H, -a, a, POINT, { open: 'bt' }); for (let n = 0; n < 4; n++) { const S = face(m[n], m[(n + 1) % 4]), holes = [n ? [a - 0.45, a + 0.45, 1, 2.1] : [a - 0.55, a + 0.55, 0, 2.1], [a - 0.42, a + 0.42, 4.2, 5.4]]; stones(S.F, 0, S.l, 0.05, () => H, holes, s.k * 71 + n * 700); for (const [u0, u1, v0, v1] of holes) { flat(S.F, u0, u1, v0, v1, 0.07, v0 ? 0x54606a : 0x6f4a34); flat(S.F, u0 - 0.16, u1 + 0.16, v1, v1 + 0.24, 0.09, LINT[0]); if (v0) flat(S.F, u0 - 0.16, u1 + 0.16, v0 - 0.16, v0, 0.11, LINT[1]); } }
    box(-a - 0.4, a + 0.4, H, H + 0.25, -a - 0.4, a + 0.4, LINT[0], { open: '' });
  }

  // ---- the refuge: a tall stone house under slabs of slate, a low wing, red shutters ----
  function refuge(s, r) {
    frame(s); const a = s.W / 2, d = s.D / 2, E = 6.2, rise = 3, key = 9001, wall = 0xc6bfae; const Lg = GREY; box(-a, a, -1.8, E, -d, d, wall, { open: 'bt' }); B.roof({ U: a + 0.5, W: d + 0.6, y: E - 0.2, rise: rise + 0.35, rows: 6, cols: 11, hex: SLATE, edge: 0x5c5a57, under: 0x6b5b4a, thick: 0.2, lip: 0.06, tone: 0.09, seed: 4 }); box(-a - 0.5, a + 0.5, E + rise + 0.14, E + rise + 0.42, -0.17, 0.17, SLATE[2], { open: '' });
    for (const g of [1, -1]) B.tri([g * a, E, -d], [g * a, E, d], [g * a, E + rise, 0], wall, [0, E, 0]);
    const win = (F, u, v, w = 0.95, h = 1.2) => { flat(F, u - w / 2 - 0.1, u + w / 2 + 0.1, v - 0.1, v + h + 0.12, 0.09, LINT[0]); glow(F(u - w / 2, v, 0.11), F(u + w / 2, v, 0.11), F(u + w / 2, v + h, 0.11), F(u - w / 2, v + h, 0.11), GLASS, r() < 0.6 ? WARM : NIGHT); flat(F, u - 0.03, u + 0.03, v, v + h, 0.13, 0xf0ebdd); for (const g of [1, -1]) { const p = u + g * (w / 2 + 0.05), q = p + g * w * 0.5; flat(F, Math.min(p, q), Math.max(p, q), v - 0.04, v + h + 0.04, 0.14, dim(RED, g > 0 ? 1 : 0.92)); } };
    for (const [n, [p, q]] of [[[-a, d], [a, d]], [[a, d], [a, -d]], [[a, -d], [-a, -d]], [[-a, -d], [-a, d]]].entries()) { const S = face(p, q), long = n % 2 === 0, c = long ? 5 : 3, holes = []; for (let f = 0; f < 2; f++) for (let k = 0; k < c; k++) { const u = (S.l * (k + 0.5)) / c; if (n === 3 && !f) continue; holes.push(!f && !n && k === 2 ? [u - 0.8, u + 0.8, 0, 2.3] : [u - 1.05, u + 1.05, 0.8 + f * 3, 2.3 + f * 3]); } stones(S.F, 0, S.l, 0.05, long ? () => E : (u) => E + (d - Math.abs(u - d)) * (rise / d), holes, key + n * 700, Lg, 0.04, 0.42); flat(S.F, -0.05, S.l + 0.05, -1.6, 0.05, 0.1, GREY[3]);
      for (const [u0, u1, v0, v1] of holes) { const u = (u0 + u1) / 2; if (v0) win(S.F, u, v0 + 0.15); else { flat(S.F, u0 - 0.15, u1 + 0.15, 0, v1 + 0.2, 0.08, LINT[0]); flat(S.F, u0, u1, 0, v1, 0.1, RED); flat(S.F, u - 0.03, u + 0.03, 0, v1, 0.12, dim(RED, 0.7)); } } }
    B.within(-a - 3.9, 0, -0.6, 0, () => { box(-3.9, 3.95, -1.8, 3, -3.4, 3.4, wall, { open: 'bt' }); const S = face([-3.9, 3.4], [3.9, 3.4]), T = face([-3.9, -3.4], [-3.9, 3.4]); stones(S.F, 0, S.l, 0.05, () => 3, [[1, 4, 0, 2.5], [5.2, 6.8, 0.9, 2.4]], key + 5000, Lg, 0.04, 0.42); stones(T.F, 0, T.l, 0.05, () => 3, [], key + 5700, Lg, 0.04, 0.42); flat(S.F, 1.2, 3.8, 0, 2.4, 0.08, RED); for (let v = 0.4; v < 2.4; v += 0.4) flat(S.F, 1.2, 3.8, v, v + 0.05, 0.1, dim(RED, 0.75)); win(S.F, 6, 1); quad([-4.3, 2.9, 3.8], [3.95, 2.9, 3.8], [3.95, 4.3, -3.8], [-4.3, 4.3, -3.8], SLATE[0], [0, -9, 0]); quad([-4.3, 2.75, 3.8], [3.95, 2.75, 3.8], [3.95, 4.15, -3.8], [-4.3, 4.15, -3.8], 0x6b5b4a, [0, 40, 0]); for (const [p, q] of [[[-4.3, 2.82, 3.8], [3.95, 2.82, 3.8]], [[-4.3, 2.82, 3.8], [-4.3, 4.22, -3.8]], [[-4.3, 4.22, -3.8], [3.95, 4.22, -3.8]]]) bar(p, q, 0.24, 0.14, 0x5c5a57); for (const w of [-3.4]) quad([-3.9, 3, w], [3.95, 3, w], [3.95, 4.18, w], [-3.9, 4.18, w], wall, [0, 3, 0]); B.tri([-3.9, 3, 3.4], [-3.9, 3, -3.4], [-3.9, 4.1, -3.4], wall, [0, 3, 0]); });
    chimney(a * 0.55, -0.4, E + rise - 0.9, E + rise + 1.3, 0xa7a294); chimney(-a * 0.55, 0.4, E + rise - 0.9, E + rise + 1.2, 0xa7a294);
    box(-2.95, 2.95, 2.62, 3.14, d + 0.14, d + 0.24, 0x5b2a22, { open: '' }); D.sign(PSIGN.refuge, [-2.88, 2.65, d + 0.26], [2.88, 2.65, d + 0.26], [2.88, 3.11, d + 0.26], [-2.88, 3.11, d + 0.26]); const q = [1.9, 2.3, d + 0.3]; void q; for (const u of [-3.4, 3.4]) { bar([u, 2.75, d + 0.05], [u, 2.75, d + 0.4], 0.05, 0.05, DARK); glowBox(u - 0.12, u + 0.12, 2.35, 2.65, d + 0.28, d + 0.52, 0xefe6cc, 0xffd890); D.flare(u, 2.5, d + 0.4, 1.3, 0xffc060); pool(u, 0.12, d + 1.4, 3.6, 3.6, -1.1); }
    box(-a - 0.2, a + 0.2, -1.6, 0.06, d, d + 3.2, GREY[2], { open: 'b' }); for (const u of [-5, -1.9, 4.4]) { box(u - 0.9, u + 0.9, 0.66, 0.74, d + 1.5, d + 2.2, WOOD[2], { open: '' }); for (const g of [-0.55, 0.55]) { box(u - 0.9, u + 0.9, 0.4, 0.46, d + 1.85 + g * 1.35 - 0.14, d + 1.85 + g * 1.35 + 0.14, WOOD[0], { open: '' }); bar([u + g, 0, d + 1.3], [u + g, 0.68, d + 2.1], 0.07, 0.07, WOOD[1]); bar([u + g, 0, d + 2.4], [u + g, 0.68, d + 1.6], 0.07, 0.07, WOOD[1]); bar([u + g, 0.4, d + 0.98], [u + g, 0.4, d + 2.72], 0.07, 0.07, WOOD[1]); } } // (benches made in one with their tables)
  }

  // ---- the chapel: low, all of one grey stone, a square bell tower at its corner ----
  function chapel(s) {
    frame(s); const a = s.W / 2, d = s.D / 2, E = 2.5, rise = 2, wall = 0xbdb6a6, key = 7001; box(-a, a, -1.6, E, -d, d, wall, { open: 'bt' }); for (const g of [1, -1]) B.tri([-a, E, g * d], [a, E, g * d], [0, E + rise, g * d], wall, [0, E, 0]); B.within(0, 0, 0, Math.PI / 2, () => B.roof({ U: d + 0.35, W: a + 0.4, y: E - 0.15, rise: rise + 0.35, rows: 5, cols: 7, hex: SLATE, edge: 0x5c5a57, under: 0x6b665c, thick: 0.18, lip: 0.06, tone: 0.1, seed: 9 })); box(-0.15, 0.15, E + rise + 0.18, E + rise + 0.42, -d - 0.35, d + 0.35, SLATE[2], { open: '' });
    for (const [n, [p, q]] of [[[-a, d], [a, d]], [[a, d], [a, -d]], [[a, -d], [-a, -d]], [[-a, -d], [-a, d]]].entries()) { const S = face(p, q), long = n % 2 === 1, holes = n === 0 ? [[a - 0.6, a + 0.6, 0, 2.2]] : long ? [2.2, 4.5, 6.8].map((u) => [u - 0.25, u + 0.25, 0.9, 1.9]) : []; stones(S.F, 0, S.l, 0.05, long ? () => E : (u) => E + (a - Math.abs(u - a)) * (rise / a), holes, key + n * 700, GREY, 0.04, 0.4); for (const [u0, u1, v0, v1] of holes) { flat(S.F, u0 - 0.12, u1 + 0.12, v0 ? v0 - 0.1 : 0, v1 + 0.2, 0.08, LINT[0]); flat(S.F, u0, u1, v0, v1, 0.1, v0 ? GLASS : 0x6f4a34); } }
    B.within(a + 1.05, 0, d - 1.3, 0, () => { const b = 1.05, T = 7.4; box(-b, b, -1.6, T - 1.7, -b, b, wall, { open: 'bt' }); const m = [[-b, b], [b, b], [b, -b], [-b, -b]]; for (let n = 0; n < 4; n++) { const S = face(m[n], m[(n + 1) % 4]); stones(S.F, 0, S.l, 0.05, () => T - 1.7, [], key + 4000 + n * 700, GREY, 0.04, 0.4); } box(-b, b, T - 1.7, T - 1.62, -b, b, LINT[1], { open: '' }); for (const u of [-1, 1]) for (const w of [-1, 1]) box(u > 0 ? b - 0.42 : -b, u > 0 ? b : -b + 0.42, T - 1.62, T - 0.2, w > 0 ? b - 0.42 : -b, w > 0 ? b : -b + 0.42, GREY[0], { open: 'b' }); box(-b - 0.15, b + 0.15, T - 0.2, T + 0.08, -b - 0.15, b + 0.15, SLATE[2], { open: '' }); B.lathe(0, 0, [[0.36, T - 1.2], [0.27, T - 0.95], [0.17, T - 0.62], [0.05, T - 0.5]], 7, 0x8a7440); bar([0, T - 0.55, 0], [0, T - 0.2, 0], 0.08, 0.08, DARK); bar([0, T + 0.05, 0], [0, T + 1.05, 0], 0.08, 0.08, DARK); bar([-0.3, T + 0.72, 0], [0.3, T + 0.72, 0], 0.08, 0.08, DARK); });
  }

  // ---- small things ----
  // The pass's stone: a round-headed slab on four steps.
  function stone(s) {
    frame(s); for (let k = 0; k < 4; k++) { const w = 1.7 - k * 0.33, v = k * 0.26; for (const [u0, u1] of [[-w, -w * 0.3], [-w * 0.28, w * 0.36], [w * 0.38, w]]) box(u0, u1, k ? v : -0.8, v + 0.25, -w * 0.72, w * 0.72, dim(pick(PALE, rnd(k * 3 + u0, 2)), 0.97), { open: 'b' }); }
    const Q = [[-0.52, 1.04], [0.52, 1.04], [0.52, 2.7]]; for (let k = 1; k < 8; k++) { const e = (k / 8) * Math.PI; Q.push([Math.cos(e) * 0.52, 2.7 + Math.sin(e) * 0.52]); } Q.push([-0.52, 2.7]); B.prism(Q, -0.17, 0.17, 0xcfc7bb); for (let k = 0; k < 6; k++) { const w = [0.3, 0.38, 0.22, 0.36, 0.34, 0.2][k]; box(-w, w, 2.68 - k * 0.22, 2.74 - k * 0.22, 0.17, 0.18, 0x7c756c, { open: 'r' }); }
  }
  // Its name on a long low board.
  function board(s) { frame(s); B.within(0, 0, 0, 0.75, () => { for (const u of [-1.6, 1.6]) box(u - 0.05, u + 0.05, -0.5, 1.85, -0.05, 0.05, WOOD[1], { open: 'b' }); box(-1.95, 1.95, 1.4, 1.76, 0.05, 0.1, 0xe9ece6, { open: '' }); D.sign(PSIGN.high, [-1.92, 1.42, 0.115], [1.92, 1.42, 0.115], [1.92, 1.74, 0.115], [-1.92, 1.74, 0.115]); D.sign(PSIGN.high, [1.92, 1.42, 0.035], [-1.92, 1.42, 0.035], [-1.92, 1.74, 0.035], [1.92, 1.74, 0.035]); }); }
  // A distance sign: a round-headed plate, blue above, between two wooden posts' width.
  function post(s) {
    frame(s); B.within(0, 0, 0, 0.9, () => { box(-0.45, -0.35, -0.4, 1.42, -0.05, 0.05, 0x96603e, { open: 'b' }); const arc = (r, y0, o) => { const Q = [[-r, y0], [r, y0], [r, 1.02]]; for (let k = 1; k < 7; k++) { const e = (k / 7) * Math.PI; Q.push([Math.cos(e) * r, 1.02 + Math.sin(e) * r]); } Q.push([-r, 1.02]); return Q.map(([x, y]) => [x + o, y]); }; B.prism(arc(0.36, 0.42, 0.02), -0.03, 0.03, 0x96603e); for (const w of [0.035, -0.035]) { const f = w > 0 ? 0.004 : -0.004; B.poly(arc(0.315, 0.46, 0.02).map(([x, y]) => [x, y, w]), 0xf1f0ea, [0, 0.8, 0]); B.poly(arc(0.315, 0.98, 0.02).map(([x, y]) => [x, y, w + f]), BLUE, [0, 1, 0]); for (let k = 0; k < 3; k++) { const e = [0.2, 0.13, 0.17][k]; quad([0.02 - e, 0.86 - k * 0.14, w + f], [0.02 + e, 0.86 - k * 0.14, w + f], [0.02 + e, 0.91 - k * 0.14, w + f], [0.02 - e, 0.91 - k * 0.14, w + f], 0x3b3e44, [0, 0.8, 0]); } } });
  }
  return { fir, edges, roofed, ruin, tower, refuge, chapel, stone, board, post, car: fir.car, drain: fir.drain };
}
