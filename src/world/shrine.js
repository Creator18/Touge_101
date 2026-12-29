import * as THREE from 'three';
import { Solid } from './solid.js';

// Shrines (upgrade items 55 to 58; design/zones/hillside-shrine.md, wayside-shrine.md, stone-lantern.md, jizo.md): gates, stone
// lanterns, statues, stairs, small halls and what gathers round them. World.js says where; all choices come from the r(n) it hands in.
//
//   const shrines = createShrines({ CL });
//   const Z = shrines.kit();       one a chunk; Z.B → Solid for the chunk's Props, Z.meshes() → the lights
//   Z.place(x, y, z, yaw)          then, in that frame (w: the way it faces):
//   Z.torii({ w, h, kind: 'red' | 'stone' | 'log', rope, plaque })   Z.lantern(kind, h)   Z.jizo(n, r)   Z.box(r, red)   Z.basin(r)   Z.ema(r)
//   Z.hall(r, red)   Z.pillar(h)   Z.fox(s)   Z.banner(hex)          y = 0: the ground it stands on

const mix = (a, b, t) => a + (b - a) * t, C = new THREE.Color(), dim = (hex, k) => C.set(hex).multiplyScalar(k).getHex();
const RED = 0xb8402c, INK = 0x24221f, STONE = [0x97938a, 0x8b877d, 0xa19d92], PALE = 0xaaa69a, UNDER = 0x5d5b54, MOSS = [0x55603a, 0x4c5634, 0x606b42], STRAW = 0xc9ad78, PAPER = 0xf4f2ea;

export function createShrines({ CL }) {
  const warm = new THREE.MeshBasicMaterial({ color: 0xffd08a }); warm.userData.outlineParameters = { visible: false };
  warm.onBeforeCompile = (s) => { s.uniforms.uLamps = CL.uRetro; s.fragmentShader = 'uniform float uLamps;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(vec3(0.3, 0.29, 0.28), vec3(1.0), uLamps);\n  #include <opaque_fragment>'); }; warm.customProgramCacheKey = () => 'shrineWarm';

  function kit() {
    const B = new Solid(), G = new Solid(), place = (x, y, z, yaw = 0) => { B.place(x, y, z, yaw); G.place(x, y, z, yaw); };
    const in2 = (u, v, w, turn, f) => B.within(u, v, w, turn, () => G.within(u, v, w, turn, f));

    // A gate: leaning posts on black feet, a lower bar through them, a two-layer top beam that rises at its ends.
    function torii({ w = 2.5, h = 3.5, kind = 'red', rope = true, plaque = true, r = () => 0.5 } = {}) {
      const p = w / 2, k = h / 3.5, col = kind === 'red' ? RED : kind === 'stone' ? 0x99958b : 0x8d8272, lean = 0.075 * h * (kind === 'log' ? 0.5 : 1), R = (kind === 'log' ? 0.13 : 0.145) * k, n = kind === 'stone' ? 8 : 8, foot = (s, v) => s * (p + lean * (0.5 - v / h));
      const Y = h * 0.86; for (const s of [-1, 1]) {
        B.tube([[foot(s, -0.2), -0.2, 0, R * 1.12], [foot(s, h * 0.45), h * 0.45, 0, R * 1.03], [foot(s, Y), Y, 0, R * 0.94]], n, (q, j) => dim(col, 0.95 + 0.07 * ((j + q) % 3)), { cap: false });
        if (kind === 'red') { B.lathe(foot(s, 0.2), 0, [[R * 1.42, -0.1], [R * 1.42, 0.36 * k], [R * 1.2, 0.4 * k]], n, INK); B.lathe(foot(s, Y), 0, [[R * 1.15, Y - 0.13 * k], [R * 1.28, Y - 0.1 * k], [R * 1.28, Y]], n, INK, { cap: false }); }
        if (kind !== 'log') B.lathe(foot(s, 0), 0, [[R * 2.3, -0.12], [R * 2.2, 0.05], [R * 1.8, 0.1]], 9, STONE[1], { turn: 0.3 });
      }
      const bar = h * 0.715, bh = Math.max(0.17, 0.21 * k), U = p + 0.48 * k; B.box(-U, U, bar - bh / 2, bar + bh / 2, -0.09 * k, 0.09 * k, col, { open: '' });
      for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = foot(s, bar) + e * (R + 0.06 * k); B.box(x - 0.05 * k, x + 0.05 * k, bar + bh * 0.42, bar + bh * 0.72, -0.1 * k, 0.1 * k, kind === 'red' ? 0x8c3022 : dim(col, 0.85), { open: '' }); }
      // the top: rising toward its ends, the ends cut on a slant
      const beam = (L, y0, y1, d, hex, top, slant) => { const S = [-1, -0.8, -0.5, 0, 0.5, 0.8, 1], up = (e) => 0.17 * k * Math.abs(e) ** 2.6; for (let q = 0; q + 1 < S.length; q++) { const a = S[q], b = S[q + 1], X = (e, v) => e * L + (Math.abs(e) > 0.99 ? Math.sign(e) * slant * (v - 0.5) : 0), V = (e, v, z) => [X(e, v), mix(y0, y1, v) + up(e), z * d], M = [(a + b) / 2 * L, (y0 + y1) / 2 + up((a + b) / 2), 0]; for (const z of [-1, 1]) B.quad(V(a, 0, z), V(b, 0, z), V(b, 1, z), V(a, 1, z), hex, M); B.quad(V(a, 1, -1), V(b, 1, -1), V(b, 1, 1), V(a, 1, 1), top, M); B.quad(V(a, 0, -1), V(b, 0, -1), V(b, 0, 1), V(a, 0, 1), dim(hex, 0.7), M); if (q === 0) B.quad(V(a, 0, -1), V(a, 1, -1), V(a, 1, 1), V(a, 0, 1), hex, M); if (q === S.length - 2) B.quad(V(b, 0, -1), V(b, 1, -1), V(b, 1, 1), V(b, 0, 1), hex, M); } };
      const T = p + 0.78 * k; if (kind === 'log') { B.tube([[-T, Y + 0.18, 0, 0.15 * k], [0, Y + 0.12, 0, 0.17 * k], [T, Y + 0.2, 0, 0.14 * k]], 7, (q, j) => dim(col, 0.9 + 0.05 * (j % 4))); }
      else { beam(T * 0.94, Y, Y + 0.2 * k, 0.13 * k, col, col, 0.1 * k); beam(T, Y + 0.2 * k, Y + 0.42 * k, 0.19 * k, kind === 'red' ? RED : dim(col, 1.03), kind === 'red' ? 0x35322e : PALE, 0.18 * k); if (kind === 'red') beam(T * 1.015, Y + 0.42 * k, Y + 0.5 * k, 0.22 * k, 0x2b2926, 0x3b3834, 0.06 * k); }
      if (kind !== 'log') { B.box(-0.1 * k, 0.1 * k, bar + bh / 2, Y, -0.08 * k, 0.08 * k, col, { open: 'tb' }); if (plaque) { B.box(-0.2 * k, 0.2 * k, bar + bh * 0.55, Y - 0.02, 0.09 * k, 0.15 * k, kind === 'red' ? 0xb08a34 : 0x7f7b71, { open: '' }); B.box(-0.15 * k, 0.15 * k, bar + bh * 0.75, Y - 0.07, 0.15 * k, 0.165 * k, INK); } }
      if (rope) { // sagging, thick in the middle; straw tassels, paper zigzags
        const y = bar - bh / 2 - 0.05 * k, x = foot(1, y) - R, Q = []; for (let q = 0; q <= 8; q++) { const e = -1 + q / 4; Q.push([e * x, y - 0.24 * k * (1 - e * e), 0.02, (0.035 + 0.055 * (1 - e * e)) * k]); } B.tube(Q, 6, (q, j) => ((q + j) % 2 ? STRAW : 0xb3976a));
        for (const e of [-0.5, 0, 0.5]) { const v = y - 0.24 * k * (1 - e * e) - 0.06 * k; B.lathe(e * x, 0.02, [[0.085 * k, v - 0.3 * k], [0.05 * k, v - 0.12 * k], [0.02 * k, v + 0.02]], 5, 0xbfa26d, { turn: e }); }
        for (const e of [-0.74, -0.25, 0.25, 0.74]) { const v = y - 0.24 * k * (1 - e * e) - 0.05 * k, z = 0.05; for (let q = 0; q < 4; q++) { const s = (q % 2 ? 0.035 : -0.035) * k, a = 0.055 * k, t = 0.12 * k; const V = [[e * x + s - a, v - (q + 1) * t, z], [e * x + s + a, v - (q + 1) * t, z], [e * x + s + a, v - q * t, z + 0.02], [e * x + s - a, v - q * t, z + 0.02]]; B.quad(...V, PAPER); B.quad(V[1], V[0], V[3], V[2], PAPER); } }
      }
    }

    // A stone lantern, h high. standard (six-sided, a ring round its shaft), flared (its shaft spreads to the ground), square (old, plain), snow (a wide hat on four legs).
    function lantern(kind = 'standard', h = 1.9, { lit = true, turn = 0 } = {}) {
      const n = kind === 'square' ? 4 : 6, t0 = kind === 'square' ? Math.PI / 4 : 0, q2 = kind === 'square' ? Math.SQRT2 * 0.86 : 1, L = (prof, m, hex) => B.lathe(0, 0, prof.map(([r, v]) => [r * h * (m === n ? q2 : 1), v * h]), m, hex, { turn: turn + (m === n ? t0 : 0.2) }), st = (q, j) => (j % 2 ? STONE[0] : STONE[1]), snow = kind === 'snow';
      let b0, b1; if (snow) { b0 = 0.42; b1 = 0.6; for (let j = 0; j < 4; j++) { const a = turn + 0.785 + j * 1.571, c = Math.cos(a) * h, s = -Math.sin(a) * h; B.tube([[c * 0.36, -0.04 * h, s * 0.36, 0.055 * h], [c * 0.34, 0.16 * h, s * 0.34, 0.05 * h], [c * 0.2, 0.36 * h, s * 0.2, 0.06 * h]], 5, st, { cap: false }); } L([[0.2, 0.34], [0.33, 0.38], [0.33, b0]], n, st); }
      else {
        b0 = 0.6; b1 = 0.75; if (kind !== 'flared') { L([[0.225, -0.04], [0.22, 0.055]], n, (q, j) => (j % 2 ? MOSS[1] : 0x6d6a5e)); L([[0.185, 0.055], [0.17, 0.1], [0.1, 0.135]], n, st); L([[0.082, 0.12], [0.074, 0.3], [0.1, 0.31], [0.1, 0.35], [0.074, 0.36], [0.08, 0.51]], 8, (q, j) => (q > 0 && q < 4 ? PALE : st(q, j))); } else L([[0.24, -0.05], [0.2, 0.05], [0.11, 0.2], [0.078, 0.36], [0.09, 0.51]], n, (q, j) => (q === 0 ? MOSS[j % 3] : st(q, j)));
        L([[0.085, 0.5], [0.185, 0.555], [0.2, 0.57], [0.2, b0]], n, (q, j) => (q === 0 ? UNDER : st(q, j)));
      }
      // the box: a post at each corner, open between on four faces, closed on two; its light within
      const ro = (snow ? 0.2 : 0.135) * h * q2, P = (j, r, v) => { const a = turn + t0 + (j / n) * Math.PI * 2; return [Math.cos(a) * r, v * h, -Math.sin(a) * r]; };
      for (let j = 0; j < n; j++) { const a = P(j, ro, b0), b = P(j + 1, ro, b0), A = P(j, ro, b1), D = P(j + 1, ro, b1), l = (p, q, t) => p.map((x, e) => mix(x, q[e], t)), c = [0, (b0 + b1) / 2 * h, 0], f = 0.17; if (j % 3 === 2 && n === 6) { B.quad(a, b, D, A, STONE[1], c); continue; } B.quad(a, l(a, b, f), l(A, D, f), A, STONE[0], c); B.quad(l(a, b, 1 - f), b, D, l(A, D, 1 - f), STONE[0], c); B.quad(l(l(a, b, f), l(A, D, f), 0.84), l(l(a, b, 1 - f), l(A, D, 1 - f), 0.84), l(A, D, 1 - f), l(A, D, f), STONE[1], c); }
      (lit ? G : B).lathe(0, 0, [[ro * 0.72, b0 * h + 0.005], [ro * 0.72, b1 * h - 0.01]], n, lit ? 0xffffff : 0x34332f, { turn: turn + t0, cap: false });
      // the hat: thick edge, a flat skirt and a steep top, corners turned up; moss on it
      const R = (snow ? 0.52 : kind === 'square' ? 0.27 : 0.31) * h * (kind === 'square' ? 1.25 : 1), m = n * 2, H = (j, r, v, up) => { const cor = j % 2 === 0, a = turn + t0 + (j / m) * Math.PI * 2, x = r * (cor ? 1 : Math.cos(Math.PI / n) * 1.0); return [Math.cos(a) * x, v * h + (cor ? up : 0), -Math.sin(a) * x]; }, lift = 0.035 * h, rings = [[R * 0.55, b1, 0], [R, b1 + 0.015, lift], [R, b1 + 0.05, lift * 1.2], [R * 0.52, b1 + (snow ? 0.12 : 0.1), 0], [R * 0.2, b1 + (snow ? 0.17 : 0.165), 0]], c = [0, b1 * h + 0.03, 0];
      for (let q = 0; q + 1 < rings.length; q++) for (let j = 0; j < m; j++) { const hex = q === 0 ? UNDER : q === 1 ? STONE[0] : (j * 5 + q * 3) % 7 < 3 ? MOSS[j % 3] : PALE; B.quad(H(j, ...rings[q]), H(j + 1, ...rings[q]), H(j + 1, ...rings[q + 1]), H(j, ...rings[q + 1]), hex, q === 0 ? [0, 9, 0] : c); }
      const y = rings[4][1]; L([[0.06, y - 0.01], [0.075, y + 0.02], [0.045, y + 0.03], [0.062, y + 0.06], [0.05, y + 0.09], [0, y + 0.125]], 7, PALE);
    }

    // One small figure: a bell of a body, an egg of a head, a red bib on its chest, often a cap. s: 1 ≈ 0.72 m on its block.
    function figure(r, s = 1, block = true) {
      const st = [0x97928a, 0x8b8880, 0xa09a8c][Math.floor(r(1) * 2.99)], cloth = [0xb8302a, 0xc03a30, 0xb9665a, 0xb97a4a][Math.floor(r(2) * 3.99)], b = block ? 0.2 * s : 0; if (block) B.box(-0.19 * s, 0.19 * s, -0.05, b, -0.17 * s, 0.17 * s, MOSS[Math.floor(r(3) * 2.99)], { inset: 0.012, top: STONE[2] });
      const prof = [[0.165, 0], [0.15, 0.16], [0.15, 0.36], [0.115, 0.44], [0.05, 0.475]]; B.lathe(0, 0, prof.map(([q, v]) => [q * s, b + v * s]), 8, (q, j) => dim(st, 0.92 + 0.05 * ((q + j) % 4)), { turn: 0.39, sq: 0.85 });
      B.lathe(0, 0.01, [[0.05, 0.455], [0.105, 0.5], [0.122, 0.57], [0.108, 0.65], [0.06, 0.705], [0, 0.72]].map(([q, v]) => [q * s, b + v * s]), 8, dim(st, 1.05), { turn: 0.39 }); for (const e of [-1, 1]) B.box(e * 0.12 * s - 0.014, e * 0.12 * s + 0.014, b + 0.51 * s, b + 0.63 * s, -0.02 * s, 0.025 * s, st, { open: '' });
      for (const e of [-1, 1]) B.box(e * 0.045 * s - 0.022 * s, e * 0.045 * s + 0.022 * s, b + 0.578 * s, b + 0.586 * s, 0.1 * s, 0.131 * s, 0x3b3934);
      if (r(4) < 0.9) { const N = 4, P = (k, v) => { const a = Math.PI * (0.5 + 0.62 * (k / N - 0.5)) , rr = (v ? 0.126 : 0.172) * s; return [Math.cos(a) * rr * (v ? 0.8 : 1.02), b + (v ? 0.455 : 0.24) * s, Math.sin(a) * rr * 0.9 + 0.008]; }; for (let k = 0; k < N; k++) B.quad(P(k, 0), P(k + 1, 0), P(k + 1, 1), P(k, 1), dim(cloth, k % 2 ? 1 : 0.92), [0, b + 0.3 * s, 0]); B.lathe(0, 0.005, [[0.095, 0.44], [0.1, 0.475]].map(([q, v]) => [q * s, b + v * s]), 8, dim(cloth, 0.85), { cap: false, turn: 0.39 }); }
      if (r(5) < 0.6) B.lathe(0, 0.004, [[0.133, 0.6], [0.135, 0.635], [0.112, 0.7], [0.06, 0.755], [0, 0.77]].map(([q, v]) => [q * s, b + v * s]), 8, dim(cloth, 1.05), { turn: 0.39 });
    }
    // A row on one mossy slab, looking along w; flowers before it. shed: under a little roof of their own.
    function jizo(n, r, shed = false) {
      const L = 0.5 * n, y = shed ? 0.4 : 0.12; if (!shed) B.box(-L / 2 - 0.12, L / 2 + 0.12, -0.12, y, -0.28, 0.32, MOSS[1], { inset: 0.025, top: 0x85826f });
      else { const U = L / 2 + 0.18, D = 0.5, wood = 0x5f4a38, H = 1.55; B.box(-U - 0.06, U + 0.06, -0.1, 0.16, -D - 0.06, D + 0.06, STONE[1], { inset: 0.02 }); B.box(-U, U, 0.3, 0.4, -D, D - 0.05, 0x6d5744, { open: '' }); B.quad([-U, 0.16, -D + 0.02], [U, 0.16, -D + 0.02], [U, H, -D + 0.02], [-U, H, -D + 0.02], 0x574434, [0, 1, -3]); B.quad([-U, 0.16, -D], [U, 0.16, -D], [U, H, -D], [-U, H, -D], 0x4d3c2e, [0, 1, 3]); for (const e of [-1, 1]) { for (const w of [-D, D - 0.06]) B.box(e * U - 0.045, e * U + 0.045, 0.1, H, w - 0.045, w + 0.045, wood, { open: 'b' }); for (const k of [1, -1]) B.quad([e * U, 0.16, -D], [e * U, 0.16, 0.15], [e * U, H, 0.15], [e * U, H, -D], 0x574434, [e * U - k, 1, 0]); } B.box(-U - 0.05, U + 0.05, H - 0.1, H, D - 0.12, D - 0.02, wood); B.roof({ U: U + 0.28, W: D + 0.38, y: H, rise: 0.46, rows: 3, cols: 3, hex: [0x565a5c, 0x4f5356], edge: 0x3c3129, under: 0x4a3a2d, cap: 0x44484a, capR: 0.07, thick: 0.08, gable: { at: 0.28, half: D, hex: 0x5f4a38 } }); }
      for (let k = 0; k < n; k++) in2(-L / 2 + 0.25 + k * 0.5, y, -0.05, (r(k * 8) - 0.5) * 0.28, () => figure((q) => r(k * 8 + q), 0.86 + 0.28 * r(k * 8 + 6), !shed));
      for (const e of [-1, 1]) { const u = e * (L / 2 - 0.02), w = shed ? 0.36 : 0.22; B.lathe(u, w, [[0.035, y], [0.04, y + 0.15]], 5, 0x8a8f7c); for (let k = 0; k < 4; k++) B.lathe(u + 0.06 * Math.cos(k * 2.1 + e), w + 0.05 * Math.sin(k * 2.1), [[0, y + 0.17 + 0.03 * k], [0.04, y + 0.22 + 0.03 * k], [0, y + 0.27 + 0.03 * k]], 4, [0xe9e4d2, 0xd9a83a, 0xc86a88, 0x7f9a4a][k]); }
    }

    // A small shrine box on a stone base: thick stone hat, dark doorway. red: painted wood instead.
    function box(r, red = false) {
      B.box(-0.62, 0.62, -0.1, 0.22, -0.55, 0.55, STONE[1], { inset: 0.02, top: STONE[2] }); B.box(-0.46, 0.46, 0.22, 0.5, -0.4, 0.4, STONE[0], { inset: 0.02 }); const h = red ? 0.62 : 0.5, y = 0.5, wall = red ? 0xa93a28 : 0x8f8b80, u = red ? 0.36 : 0.29, d = red ? 0.32 : 0.27;
      B.box(-u - 0.07, u + 0.07, y, y + 0.06, -d - 0.05, d + 0.1, red ? 0x8b3020 : STONE[2]); B.box(-u, u, y + 0.06, y + h, -d, d, wall, { open: 'tb' }); B.box(-0.17, 0.17, y + 0.1, y + h - 0.1, d, d + 0.012, red ? 0x30201a : 0x2c2b28); if (red) { for (const e of [-1, 0, 1]) B.box(e * 0.17 - 0.015, e * 0.17 + 0.015, y + 0.08, y + h - 0.08, d + 0.01, d + 0.03, 0xe3ddca); for (const e of [-1, 1]) B.box(e * (u + 0.02) - 0.03, e * (u + 0.02) + 0.03, y, y + h, d - 0.02, d + 0.05, 0xb8402c); }
      const cap = red ? [0x4a4d4f, 0x525557] : [PALE, MOSS[0], STONE[0]]; B.roof({ U: u + 0.2, W: d + 0.24, y: y + h, rise: 0.34, rows: 2, cols: 2, hex: cap, edge: red ? 0x3b2a22 : STONE[1], under: red ? 0x6d2b1f : UNDER, cap: red ? 0x3b3e40 : STONE[0], capR: 0.06, thick: 0.09, sag: 0.35, gable: { at: 0.2, half: d, hex: wall } });
      B.box(-0.1, 0.1, 0.5, 0.56, 0.36, 0.5, 0xd8d2c2); for (const e of [-0.26, 0.26]) { B.lathe(e, 0.42, [[0.035, 0.5], [0.045, 0.56], [0.03, 0.62]], 6, 0xeceae2); for (let k = 0; k < 3; k++) B.tri([e - 0.05 + k * 0.05, 0.6, 0.42], [e - 0.01 + k * 0.05, 0.6, 0.44], [e - 0.09 + k * 0.09, 0.88, 0.43], 0x3f6a36), B.tri([e - 0.01 + k * 0.05, 0.6, 0.44], [e - 0.05 + k * 0.05, 0.6, 0.42], [e - 0.09 + k * 0.09, 0.88, 0.43], 0x3f6a36); }
    }
    // The trough: a hollowed block, dark water, a bamboo pipe out of a rock, two ladles across it.
    function basin(r) {
      B.box(-0.8, 0.8, -0.06, 0.03, -0.55, 0.55, 0x57564d, { inset: 0.05 }); const O = [[-0.5, -0.32], [0.5, -0.32], [0.5, 0.32], [-0.5, 0.32]], q = (k, v) => O.map(([a, b]) => [a * k, v, b * k]), a = q(0.92, 0), b = q(1, 0.6), c = q(0.78, 0.6), d = q(0.74, 0.5), M = [0, 0.3, 0]; for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; B.quad(a[n], a[m], b[m], b[n], n % 2 ? STONE[1] : 0x7f7c70, M); B.quad(b[n], b[m], c[m], c[n], PALE, [0, -3, 0]); B.quad(c[n], c[m], d[m], d[n], 0x3b443c, [0, 9, 0].map((x, e) => x + (c[n][e] + c[m][e]) * 2)); } B.quad(...d, 0x2f4147, [0, -3, 0]);
      const rock = (u, w, R, H, t) => B.lathe(u, w, [[R, -0.1], [R * 1.05, H * 0.4], [R * 0.72, H * 0.8], [R * 0.2, H]], 6, (k, j) => [0x77736a, 0x6b675e, MOSS[0], 0x827e74][(j + k * 2) % 4], { turn: t }); rock(-0.78, -0.2, 0.33, 0.95, 0.4); rock(-0.95, 0.25, 0.22, 0.42, 1.1); rock(0.72, 0.36, 0.17, 0.3, 2);
      B.tube([[-0.66, 0.92, -0.12, 0.035], [-0.2, 0.84, -0.02, 0.032]], 6, 0x8f9a4e); B.tube([[-0.2, 0.83, -0.02, 0.014], [-0.17, 0.5, -0.01, 0.018]], 4, 0xcfe0e4, { cap: false }); for (const e of [0, 1]) { B.tube([[-0.05 + e * 0.2, 0.625, 0.36, 0.012], [0.02 + e * 0.22, 0.625, -0.2, 0.012]], 4, 0xb99a62); B.lathe(0.02 + e * 0.22, -0.24, [[0.045, 0.6], [0.05, 0.67]], 6, 0xc7a86e); }
    }
    // The rack of votive plaques, in overlapping bunches under a little roof.
    function ema(r, red = false) {
      const post = red ? 0x9c3a29 : 0x6d5844; for (const u of [-0.8, 0.8]) B.box(u - 0.05, u + 0.05, -0.1, 1.72, -0.05, 0.05, post, { open: 'b' }); for (const v of [0.72, 1.08, 1.44]) B.box(-0.8, 0.8, v, v + 0.05, -0.03, 0.03, post); B.roof({ U: 1.02, W: 0.4, y: 1.7, rise: 0.24, rows: 2, cols: 3, hex: [0x5b5148, 0x635950], edge: 0x3e342c, under: 0x4d4035, cap: 0x453c35, capR: 0.05, thick: 0.05, gable: { at: 0.2, half: 0.2, hex: 0x5b4a3a } });
      let k = 0; for (const v of [0.72, 1.08, 1.44]) for (let q = 0; q < 11; q++, k++) { if (r(k) < 0.12) continue; const u = -0.7 + q * 0.14 + 0.06 * (r(k + 40) - 0.5), z = 0.04 + 0.05 * r(k + 80), t = (r(k + 120) - 0.5) * 0.5, c = Math.cos(t), s = Math.sin(t), P = (a, b) => [u + a * c - b * s, v - 0.11 + a * s + b * c, z + 0.01 * (b > 0 ? 0 : 1)], hex = [0xc9a26a, 0xd6b47c, 0xb98f58, 0xd9bd8c][Math.floor(r(k + 160) * 3.99)]; const V = [P(-0.08, -0.055), P(0.08, -0.055), P(0.08, 0.035), P(0, 0.07), P(-0.08, 0.035)]; B.poly(V, hex); B.poly([...V].reverse(), dim(hex, 0.8)); if (r(k + 200) < 0.4) B.poly([P(-0.03, -0.03), P(0.03, -0.03), P(0.03, 0.02), P(-0.03, 0.02)].map(([a, b, w]) => [a, b, w + 0.006]), [0xb8402c, 0x4a4038, 0x5b7a3a][k % 3]); }
    }

    // The small hall: on a stone base, two thin posts before it, a roof that sweeps forward over the steps. Its floor w = 0 the middle.
    function hall(r, red = false) {
      const wood = red ? 0xa93a28 : 0x6a4b36, dark = red ? 0x7f2b1e : 0x4a3527, wall = red ? 0xe4dccb : 0x7b5c43, y = 0.5; B.box(-1.6, 1.6, -1.6, 0.12, -1.35, 1.5, STONE[1], { top: STONE[0], open: 'b' }); B.box(-1.42, 1.42, 0.12, y - 0.12, -1.18, 1.05, STONE[2], { top: 0x8f8b80 }); B.box(-1.34, 1.34, y - 0.12, y, -1.1, 1.16, dark); for (let k = 0; k < 2; k++) B.box(-0.55, 0.55, 0.12, 0.38 - k * 0.14, 1.16 + k * 0.24, 1.4 + k * 0.24, k ? 0x77604a : 0x846a52);
      const U = 0.95, W0 = -0.85, W1 = 0.65, H = 2.05; for (const [a, b, out] of [[[-U, W0], [U, W0], [0, 9]], [[-U, W0], [-U, W1], [9, 0]], [[U, W0], [U, W1], [-9, 0]]]) B.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], H, b[1]], [a[0], H, a[1]], wall, [out[0] * 0.3, 1, out[1] * 0.3]);
      B.quad([-U, y, W1 - 0.06], [U, y, W1 - 0.06], [U, H, W1 - 0.06], [-U, H, W1 - 0.06], 0x2a201a, [0, 1, -3]); G.quad([-0.5, y + 0.3, W1 - 0.045], [0.5, y + 0.3, W1 - 0.045], [0.5, H - 0.35, W1 - 0.045], [-0.5, H - 0.35, W1 - 0.045], 0xffffff, [0, 1, -3]); for (let k = 0; k <= 10; k++) B.box(-0.9 + k * 0.18 - 0.016, -0.9 + k * 0.18 + 0.016, y, H, W1 - 0.03, W1 + 0.005, wood, { open: 'tb' }); for (const v of [y + 0.02, y + 0.5, y + 0.98, H - 0.18]) B.box(-U, U, v, v + 0.06, W1 - 0.03, W1 + 0.02, wood);
      for (const u of [-U, U]) for (const w of [W0, W1]) B.box(u - 0.07, u + 0.07, y, H + 0.05, w - 0.07, w + 0.07, wood, { open: 'tb' }); for (const u of [-U, U]) { B.box(u - 0.06, u + 0.06, 0.12, 2.2, 1.42, 1.54, wood, { open: 'b' }); B.bar([u, 2.12, 0.65], [u, 2.12, 1.5], 0.1, 0.08, dark); } B.box(-U - 0.22, U + 0.22, 2.0, 2.14, 1.42, 1.54, wood, { open: '' }); for (const v of [y + 0.32]) for (const u of [-1.28, 1.28]) B.bar([u, v, -1.05], [u, v, 1.1], 0.05, 0.05, wood); for (const u of [-1.28, 1.28]) for (const w of [-1.05, 0, 1.1]) B.box(u - 0.03, u + 0.03, y, y + 0.4, w - 0.03, w + 0.03, wood, { open: 'b' });
      sweep([[-1.5, 2.1], [-0.95, 2.42], [-0.45, 2.86], [-0.1, 3.2], [0.3, 2.85], [0.85, 2.5], [1.45, 2.27], [2.05, 2.16]], 1.5, 0.12, red ? [0x565a5c, 0x4e5254, 0x5e6264] : [0x5b4a3b, 0x534335, 0x64523f, 0x5a5a3c], dark, [[W0, W1, wall, 0.5]]);
      B.box(-1.62, 1.62, 3.26, 3.46, -0.24, 0.04, dark, { inset: 0.04, open: '' }); for (const e of [-1, 1]) for (const g of [-1, 1]) B.bar([e * 1.42, 3.2, -0.1 - g * 0.3], [e * 1.42, 3.82, -0.1 + g * 0.24], 0.1, 0.05, wood); for (const u of [-0.7, 0, 0.7]) B.tube([[u, 3.52, -0.42, 0.07], [u, 3.52, 0.22, 0.07]], 6, dark);
      B.box(-0.42, 0.42, y, y + 0.36, 0.78, 1.08, 0x6b4a32); for (let k = 0; k < 5; k++) B.box(-0.36 + k * 0.17 - 0.03, -0.36 + k * 0.17 + 0.03, y + 0.36, y + 0.4, 0.8, 1.06, 0x553a27); B.tube([[0, 2.02, 1.3, 0.03], [0.02, 1.1, 1.3, 0.045]], 5, (q, j) => (j % 2 ? 0xc8b48a : 0xb8402c)); B.lathe(0, 1.3, [[0.02, 1.86], [0.08, 1.9], [0.08, 1.98], [0.03, 2.03]], 7, 0xb08a34);
      { const Q = []; for (let q = 0; q <= 6; q++) { const e = -1 + q / 3; Q.push([e * U, 1.98 - 0.14 * (1 - e * e), 1.57, 0.03 + 0.03 * (1 - e * e)]); } B.tube(Q, 5, STRAW); }
    }
    // A roof by its outline from the side: prof [[w, v] …] from the back eave over the ridge to the front one; U: half its length; walls: gables to close under it.
    function sweep(prof, U, thick, hexes, edge, gables = []) {
      const H = [].concat(hexes); for (let q = 0; q + 1 < prof.length; q++) { const [w0, v0] = prof[q], [w1, v1] = prof[q + 1], cols = 4, back = v1 > v0, L = back ? [0, 0.03] : [0.03, 0]; for (let c = 0; c < cols; c++) { const a = mix(-U, U, c / cols), b = mix(-U, U, (c + 1) / cols); B.quad([a, v0 + thick + (back ? 0.03 : 0), w0], [b, v0 + thick + (back ? 0.03 : 0), w0], [b, v1 + thick + (back ? 0 : 0.03), w1], [a, v1 + thick + (back ? 0 : 0.03), w1], H[(c * 2 + q * 3) % H.length], [0, -5, 0], 0.96 + 0.03 * ((c + q) % 3)); } B.quad([-U, v0, w0], [U, v0, w0], [U, v1, w1], [-U, v1, w1], 0x3d3027, [0, 9, 0]); for (const e of [-1, 1]) B.quad([e * U, v0 - 0.02, w0], [e * U, v1 - 0.02, w1], [e * U, v1 + thick + 0.02, w1], [e * U, v0 + thick + 0.02, w0], edge, [0, (v0 + v1) / 2, (w0 + w1) / 2]); }
      for (const [w, v] of [prof[0], prof.at(-1)]) B.quad([-U, v, w], [U, v, w], [U, v + thick + 0.03, w], [-U, v + thick + 0.03, w], edge, [0, v, 0]);
      for (const [a, b, hex, back] of gables) for (const e of [-1, 1]) { const P = prof.filter(([w]) => w > a && w < b), at = (w) => { let q = 0; while (q < prof.length - 2 && prof[q + 1][0] < w) q++; return mix(prof[q][1], prof[q + 1][1], (w - prof[q][0]) / (prof[q + 1][0] - prof[q][0])); }, u = e * (U - back); B.poly([[u, 2.0, a], [u, at(a), a], ...P.map(([w, v]) => [u, v, w]), [u, at(b), b], [u, 2.0, b]], hex, [0, 2.4, 0]); }
    }

    function pillar(h = 2.2) { B.box(-0.34, 0.34, -0.12, 0.2, -0.34, 0.34, STONE[1], { inset: 0.03 }); B.box(-0.17, 0.17, 0.2, h, -0.15, 0.15, 0x9a968c); B.box(-0.17, 0.17, h, h + 0.14, -0.15, 0.15, 0x9a968c, { inset: 0.12 }); for (let k = 0; k < 4; k++) B.box(-0.085, 0.085, h - 0.45 - k * 0.32, h - 0.22 - k * 0.32, 0.15, 0.156, 0x4b4943); }
    function fox(s = 1) { // seated, white, a red bib
      B.box(-0.17 * s, 0.17 * s, -0.05, 0.42 * s, -0.24 * s, 0.24 * s, STONE[0], { inset: 0.02 }); const y = 0.42 * s, F = 0xe6e2d6; B.tube([[0, y, -0.12 * s, 0.11 * s], [0, y + 0.2 * s, -0.05 * s, 0.1 * s], [0, y + 0.42 * s, 0.04 * s, 0.06 * s]], 6, (q, j) => dim(F, 0.92 + 0.04 * (j % 3))); B.tube([[0, y + 0.42 * s, 0, 0.075 * s], [0, y + 0.45 * s, 0.1 * s, 0.05 * s], [0, y + 0.42 * s, 0.2 * s, 0.018 * s]], 5, F); for (const e of [-1, 1]) { B.lathe(e * 0.045 * s, 0.0, [[0.03 * s, y + 0.48 * s], [0, y + 0.6 * s]], 4, F); B.tube([[e * 0.05 * s, y, 0.13 * s, 0.028 * s], [e * 0.05 * s, y + 0.26 * s, 0.06 * s, 0.035 * s]], 5, F); } B.tube([[0, y + 0.02, -0.2 * s, 0.05 * s], [0, y + 0.26 * s, -0.24 * s, 0.075 * s], [0, y + 0.52 * s, -0.16 * s, 0.015 * s]], 5, F); B.lathe(0, 0.02 * s, [[0.095 * s, y + 0.29 * s], [0.075 * s, y + 0.38 * s]], 7, 0xb8302a, { cap: false });
    }
    function banner(hex = RED) { B.tube([[0, -0.1, 0, 0.022], [0, 2.35, 0, 0.018]], 4, 0xd9cfae); B.bar([-0.02, 2.24, 0], [0.42, 2.24, 0], 0.025, 0.025, 0xd9cfae); const y = [0.72, 1.2, 1.7, 2.2], z = [0.05, -0.03, 0.03, 0]; for (let k = 0; k < 3; k++) { const V = [[0.02, y[k], z[k]], [0.4, y[k], z[k] * 1.6], [0.4, y[k + 1], z[k + 1] * 1.6], [0.02, y[k + 1], z[k + 1]]]; B.quad(...V, dim(hex, k % 2 ? 0.94 : 1)); B.quad(V[1], V[0], V[3], V[2], dim(hex, 0.86)); B.quad(...[[0.15, 0.1], [0.27, 0.1], [0.27, 0.4], [0.15, 0.4]].map(([a, b]) => [a, y[k] + b, z[k] + 0.03]), 0xf0ebdc); } }

    const meshes = () => { if (!G.size) return []; const m = new THREE.Mesh(G.geometry(), warm); m.name = 'shrineLights'; return [m]; };
    return { B, G, place, within: in2, torii, lantern, figure, jizo, box, basin, ema, hall, sweep, pillar, fox, banner, meshes };
  }
  return { kit, mats: [warm] };
}
export { MOSS, STONE };
