// The houses of England's market town (design/zones/market-town.md, section P: what the photographs show). Built into the dock kit
// D (harbour.js) with english.js's tiles (E).
//
//   const H = marketHouses(D, E);   H.house(s, r)        a plot of market.js, its looks in s.look
//
// s.look: { style: 'box' eaves to the street | 'gable' | 'twin' two gables | 'low' long and low, dormers | 'brick' | 'stucco' flat Georgian fronts,
//   wood: timber's colour, wall: the panels', pat: 'square' | 'close' | 'cross', floor: 'shop' | 'white' | 'brick' | 'frame' | 'stone', jet: m each floor stands out,
//   tiles: [colours], paint: the shop front's, lean: how far it leans sideways, m per m }
//
// Floors are level; the street is not. So the ground floor's foot takes the slope up: a tarred or stone foot that grows downhill, steps at the door.
// Layers off a wall, m: stud 0.026, rail 0.031, brace 0.036, post 0.041; beams stand out for the ink to find.

import { boardOf, MSIGN } from './marketsigns.js';

const mix = (a, b, t) => a + (b - a) * t, pick = (a, q) => a[Math.min(a.length - 1, Math.floor(q * a.length))], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const dim = (hex, k) => { const f = (s) => Math.min(255, Math.round(((hex >> s) & 255) * k)); return (f(16) << 16) | (f(8) << 8) | f(0); };
const GLASS = 0x343b45, WARM = 0xffcf7e, DARK = 0x0d1018, LEAD = 0x7d858c, TAR = 0x26282b, SASH = 0xf1eee4, STEP = 0xb3aca0, UNDER = 0x2e2721, POT = 0xc8693a, STONE = [0xa3957e, 0x978a74, 0xb0a38c], IRON = 0x1c1e20;
export const WOODS = [0x5b4838, 0x66523f, 0x7d7466, 0x87796a, 0x2c2f35, 0x262a30], PANELS = [0xf0ebdd, 0xe9dfc6, 0xe4d5b2, 0xdcc394, 0xe2c4a2, 0xf2efe6], BRICKS = [0x9a6450, 0x8d5a48, 0xa3745c, 0x835142], STACKS = [0xc07850, 0xb26a47, 0xcb865c, 0xa9603f];
export const TILES = [[0x6b5952, 0x74615a, 0x625049, 0x7c665b, 0x6a5d4c], [0x7f5344, 0x8a5b49, 0x74493c, 0x92644f, 0x7b5a48], [0x5f5751, 0x69605a, 0x57504a, 0x6d6857, 0x635a55], [0x8f8b80, 0x99958a, 0x858176, 0x8d8a72]];
export const SHOPS = [0xe8e2d0, 0x9fb4bd, 0x2f4a40, 0x23303f, 0x6b2f2c, 0xd8ccb0, 0x3c3f42, 0xb8c0ae];

export function marketHouses(D, E) {
  const { B, glow } = D, { slope } = E, box = (...a) => B.box(...a), quad = (...a) => B.quad(...a), bar = (...a) => B.bar(...a);
  // A wall's plane: P(a, v, d) → [u, v, w]; a runs to the right seen from outside, d stands out from it.
  const front = (w) => (a, v, d = 0) => [a, v, w + d], rear = (w) => (a, v, d = 0) => [-a, v, w - d], side = (g, u) => (a, v, d = 0) => [u + g * d, v, -g * a];
  const flat = (P, a0, a1, v0, v1, d, hex) => quad(P(a0, v0, d), P(a1, v0, d), P(a1, v1, d), P(a0, v1, d), hex), pane = (P, a0, a1, v0, v1, d, on) => glow(P(a0, v0, d), P(a1, v0, d), P(a1, v1, d), P(a0, v1, d), GLASS, on ? WARM : DARK);
  // A timber lying on the wall from (a, v) to (b, u), t wide.
  const stick = (P, a, v, b, u, t, d, hex) => { const l = Math.hypot(b - a, u - v) || 1, x = -(u - v) / l * t / 2, y = (b - a) / l * t / 2; quad(P(a - x, v - y, d), P(b - x, u - y, d), P(b + x, u + y, d), P(a + x, v + y, d), hex); };
  // A beam that stands out: its face, top and underside. d: from … to.
  const beam = (P, a0, a1, v0, v1, d, hex, d0 = 0) => { flat(P, a0, a1, v0, v1, d, hex); quad(P(a0, v1, d), P(a1, v1, d), P(a1, v1, d0), P(a0, v1, d0), dim(hex, 1.12)); quad(P(a0, v0, d0), P(a1, v0, d0), P(a1, v0, d), P(a0, v0, d), dim(hex, 0.6)); quad(P(a0, v0, d0), P(a0, v0, d), P(a0, v1, d), P(a0, v1, d0), dim(hex, 0.85)); quad(P(a1, v0, d), P(a1, v0, d0), P(a1, v1, d0), P(a1, v1, d), dim(hex, 0.85)); };
  const spans = (a0, a1, v0, v1, W, by = 0.02) => { const L = []; let x = a0; for (const h of W.filter((q) => q.v1 > v0 && q.v0 < v1).sort((p, q) => p.a0 - q.a0)) { if (h.a0 - by > x + 0.04) L.push([x, h.a0 - by]); x = Math.max(x, h.a1 + by); } if (a1 > x + 0.04) L.push([x, a1]); return L; };

  // ---- windows ----
  // A leaded window of n lights between timber posts: out: how far it stands from the wall, on brackets when more than a hand.
  function lights(P, r, w, { hex, out = 0.07, n = Math.max(1, Math.round((w.a1 - w.a0) / 0.5)), lead = true, lit = 0.3, lid = 0x6b5952, box: flower = false } = {}) {
    const { a0, a1, v0, v1 } = w, on = r() < lit, t = 0.055, tr = mix(v0, v1, 0.68), Q = (a, v, d = 0) => P(a, v, out + d); beam(P, a0, a1, v0, v1, out, hex);
    for (let k = 0; k < n; k++) { const x0 = mix(a0, a1, k / n) + t, x1 = mix(a0, a1, (k + 1) / n) - t * 0.6; for (const [y0, y1] of [[v0 + t * 1.3, tr - 0.02], [tr + 0.03, v1 - t]]) { pane(Q, x0, x1, y0, y1, 0.012, on && (n < 4 || r() < 0.85)); if (lead) { const m = (x0 + x1) / 2; flat(Q, m - 0.007, m + 0.007, y0, y1, 0.02, LEAD); if (y1 - y0 > 0.45) for (const q of [0.33, 0.67]) { const y = mix(y0, y1, q); flat(Q, x0, x1, y - 0.007, y + 0.007, 0.02, LEAD); } } } }
    beam(Q, a0 - 0.07, a1 + 0.07, v0 - 0.09, v0 + 0.02, 0.07, hex, -0.03);
    if (out > 0.15) { quad(P(a0 - 0.1, v1, out + 0.1), P(a1 + 0.1, v1, out + 0.1), P(a1 + 0.06, v1 + 0.2, 0), P(a0 - 0.06, v1 + 0.2, 0), lid); quad(P(a0, v0 - 0.34, 0.02), P(a1, v0 - 0.34, 0.02), P(a1, v0 - 0.08, out), P(a0, v0 - 0.08, out), dim(hex, 0.75)); for (const [x, y] of [[a0, -1], [a1, 1]]) B.tri(P(x, v0 - 0.34, 0.02), P(x, v0 - 0.08, out), P(x, v0 - 0.08, 0), dim(hex, 0.7), P(x - y, v0 - 0.2, 0)); }
    if (flower) { for (let x = a0 + 0.12; x < a1 - 0.08; x += 0.2 + 0.08 * r()) { const c = pick([0xb8433c, 0xe3dccb, 0x7a5596, 0xcf7a34, 0x4c7034, 0x587c3c, 0x4c7034], r()), h = 0.13 + 0.13 * r(), R = 0.11 + 0.05 * r(), [u, y, w] = Q(x, v0 - 0.1, 0.13); B.lathe(u, w, [[R * 0.7, y - 0.06], [R, y + h * 0.45], [0, y + h]], 5, (q, j) => (q ? dim(c, 0.92 + 0.08 * (j % 3)) : dim(0x587c3c, 0.85 + 0.1 * (j % 2))), { turn: r() * 6 }); if (r() < 0.4) { const e = P(x, v0 - 0.12, out + 0.22); B.tri([e[0] - 0.07, e[1], e[2]], [e[0] + 0.07, e[1], e[2]], [e[0] + 0.03, e[1] - 0.2 - 0.12 * r(), e[2]], 0x587c3c); } } beam(Q, a0, a1, v0 - 0.24, v0 - 0.08, 0.2, dim(hex, 0.9)); }
  }
  // A sash window set in a brick or plaster front.
  function sash(P, r, a, v, w, h, { head = null, sill = STEP, lit = 0.3, rows = 4, hood = false } = {}) {
    const x = w / 2, on = r() < lit; flat(P, a - x - 0.06, a + x + 0.06, v, v + h + 0.05, 0.012, SASH); pane(P, a - x, a + x, v + 0.05, v + h, 0.02, on); for (let k = 1; k < 3; k++) flat(P, a - x + (w * k) / 3 - 0.012, a - x + (w * k) / 3 + 0.012, v + 0.05, v + h, 0.028, SASH);
    for (let k = 1; k < rows; k++) { const y = mix(v + 0.05, v + h, k / rows), q = k * 2 === rows ? 0.03 : 0.012; flat(P, a - x, a + x, y - q, y + q, 0.03, SASH); } beam(P, a - x - 0.12, a + x + 0.12, v - 0.09, v, 0.09, sill);
    if (head !== null) quad(P(a - x - 0.02, v + h + 0.05, 0.016), P(a + x + 0.02, v + h + 0.05, 0.016), P(a + x + 0.16, v + h + 0.3, 0.016), P(a - x - 0.16, v + h + 0.3, 0.016), head); if (hood) beam(P, a - x - 0.2, a + x + 0.2, v + h + 0.12, v + h + 0.22, 0.16, SASH);
  }
  // A plank or panelled door, its frame, and the steps the street's slope asks for. y: the ground there.
  function door(P, r, a, hex, { w = 0.92, h = 2.0, frame: fr = 0x5b4838, y = 0, arch = false, glass = false, hood = null, plank = true } = {}) {
    const x = w / 2; flat(P, a - x - 0.12, a + x + 0.12, Math.min(0, y) - 0.1, h + 0.12, 0.045, fr); flat(P, a - x, a + x, 0.02, h, 0.055, hex); if (arch) for (const g of [-1, 1]) B.tri(P(a + g * x, h - 0.32, 0.06), P(a + g * x, h, 0.06), P(a + g * x * 0.2, h, 0.06), fr, P(a, h, -5));
    if (glass) { pane(P, a - x + 0.12, a + x - 0.12, h * 0.42, h - 0.12, 0.062, r() < 0.4); flat(P, a - 0.015, a + 0.015, h * 0.42, h - 0.12, 0.068, hex); flat(P, a - x + 0.1, a + x - 0.1, 0.18, h * 0.36, 0.062, dim(hex, 1.2)); } else if (plank) for (let k = 1; k < 4; k++) flat(P, a - x + (w * k) / 4 - 0.01, a - x + (w * k) / 4 + 0.01, 0.06, h - 0.05, 0.061, dim(hex, 0.7)); else for (const [p, q] of [[0.1, 0.42], [0.5, 0.94]]) for (const g of [-1, 1]) flat(P, a + g * w * 0.24 - w * 0.17, a + g * w * 0.24 + w * 0.17, h * p, h * q, 0.062, dim(hex, 1.25));
    const n = y < -0.1 ? Math.min(4, Math.ceil((-y - 0.02) / 0.17)) : 0; for (let k = 0; k < n; k++) beam(P, a - x - 0.16, a + x + 0.16, y - 0.3, y + ((k + 1) * -y) / n - 0.012, 0.1 + 0.29 * (n - k), dim(STEP, 0.96 + 0.05 * (k % 2)));
    if (hood !== null) { const y1 = h + 0.24; for (const g of [-1, 1]) bar(P(a + g * (x + 0.02), y1 - 0.36, 0.03), P(a + g * (x + 0.02), y1, 0.5), 0.07, 0.07, SASH); beam(P, a - x - 0.24, a + x + 0.24, y1, y1 + 0.1, 0.62, SASH); B.tri(P(a - x - 0.24, y1 + 0.1, 0.6), P(a + x + 0.24, y1 + 0.1, 0.6), P(a, y1 + 0.46, 0.6), SASH); for (const g of [-1, 1]) quad(P(a + g * (x + 0.26), y1 + 0.1, 0.62), P(a + g * (x + 0.26), y1 + 0.1, 0), P(a, y1 + 0.5, 0), P(a, y1 + 0.5, 0.62), hood, P(a, y1 - 2, 0.3)); }
  }

  // ---- a storey's timber frame, on the wall from a0 to a1, v0 to v1 ----
  // Two panels high, the rail at the windows' sills; big braces at the corners. wins: windows [{ a0, a1, v0, v1 }] on the grid.
  function framing(P, a0, a1, v0, v1, { hex, pat, n, wins = [], r, corner = true, brace = 1, plate = true, z = 0 }) {
    const g = (a1 - a0) / n, vm = wins[0]?.v0 ?? mix(v0, v1, 0.46), Q = z ? (a, v, d = 0) => P(a, v, d + z) : P, T = pat === 'close' ? 0.15 : 0.16, on = (x, y0, y1) => !wins.some((w) => x > w.a0 - 0.02 && x < w.a1 + 0.02 && y1 > w.v0 && y0 < w.v1), h = () => dim(hex, 0.94 + 0.12 * r());
    for (let k = 1; k < n; k++) { const x = a0 + g * k; for (const [y0, y1] of [[v0 + 0.1, vm], [vm, v1]]) if (on(x, y0 + 0.02, y1 - 0.02)) flat(Q, x - T / 2, x + T / 2, y0, y1, 0.026, h()); }
    for (const w of wins) for (const x of [w.a0, w.a1]) flat(Q, x - 0.08, x + 0.08, v0 + 0.1, v1, 0.028, h());
    for (const [x0, x1] of spans(a0, a1, vm - 0.07, vm + 0.07, wins.filter((w) => w.v0 < vm - 0.05), 0)) flat(Q, x0, x1, vm - 0.075, vm + 0.075, 0.031, dim(hex, 0.97));
    if (plate) beam(Q, a0, a1, v1 - 0.17, v1, 0.055, dim(hex, 0.95)); if (corner) for (const x of [a0 + 0.11, a1 - 0.11]) flat(Q, x - 0.11, x + 0.11, v0, v1, 0.041, hex);
    // braces: from the corner posts, bowed, or straight in a V; in a cross in each lower panel
    if (brace) { const free0 = Math.min(a1, ...wins.map((w) => w.a0)) - a0, free1 = a1 - Math.max(a0, ...wins.map((w) => w.a1)), one = (x0, x1, y0, y1) => { const bow = 0.12 * Math.sign(x1 - x0), m = [mix(x0, x1, 0.5) + bow * 0.8, mix(y0, y1, 0.5) + 0.1]; stick(Q, x0, y0, m[0], m[1], 0.19, 0.036, hex); stick(Q, m[0], m[1], x1, y1, 0.19, 0.0365, hex); };
      const up = brace === 2; for (const [x, dir, room] of [[a0 + 0.16, 1, free0], [a1 - 0.16, -1, free1]]) { const run = Math.min(room - 0.2, 1.25); if (run > 0.5) { if (up) one(x + dir * run, x, v0 + 0.06, Math.min(v1 - 0.2, v0 + 0.06 + run * 1.35)); else one(x, x + dir * run, Math.max(v0 + 0.2, v1 - 0.2 - run * 1.35), v1 - 0.17); } } }
    if (pat === 'cross') for (let k = 0; k < n; k++) { const x0 = a0 + g * k + 0.1, x1 = x0 + g - 0.2, y0 = v0 + 0.16, y1 = vm - 0.09; if (!on((x0 + x1) / 2, y0, y1)) continue; const c = [(x0 + x1) / 2, (y0 + y1) / 2]; stick(Q, x0, y0, x1, y1, 0.13, 0.033, hex); stick(Q, x0, y1, x1, y0, 0.13, 0.034, hex); if (k % 2 === 0) { const s = 0.15; quad(Q(c[0] - s, c[1], 0.038), Q(c[0], c[1] - s, 0.038), Q(c[0] + s, c[1], 0.038), Q(c[0], c[1] + s, 0.038), hex); } }
    if (pat === 'herring') for (let k = 0; k < n; k++) { const x0 = a0 + g * k + 0.08, x1 = x0 + g - 0.16; for (let q = 0; q < 3; q++) { const y = mix(v0 + 0.2, vm - 0.35, q / 2); stick(Q, k % 2 ? x0 : x1, y, k % 2 ? x1 : x0, y + 0.3, 0.12, 0.024, hex); } }
  }
  // The carved boards of a gable, its spike, its frame. P: the wall's plane; a: its middle, b: half its width, v: its foot, h: how high.
  function gable(P, r, a, b, v, h, L, { spike = true, win = true, over = 0.3 } = {}) {
    const hex = L.wood, k = h / b, y = (x) => v + h - Math.abs(x) * k; B.tri(P(a - b, v), P(a + b, v), P(a, v + h), L.wall); beam(P, a - b, a + b, v - 0.1, v + 0.1, 0.06, dim(hex, 0.95));
    const c = v + h * 0.5; flat(P, a - b * 0.5, a + b * 0.5, c - 0.07, c + 0.07, 0.031, hex); const ww = win && b > 1.5 ? Math.min(1.05, b * 0.62) : 0; if (ww) lights(P, r, { a0: a - ww / 2, a1: a + ww / 2, v0: v + h * 0.14, v1: c - 0.1 }, { hex, n: 2, out: 0.05, lit: 0.24, lead: b > 2 });
    else flat(P, a - 0.08, a + 0.08, v, v + h * 0.8, 0.026, hex); flat(P, a - 0.07, a + 0.07, c, v + h * 0.86, 0.026, hex); for (const g of [-1, 1]) { const x = a + g * b * 0.62; flat(P, x - 0.07, x + 0.07, v, y(b * 0.62) - 0.05, 0.026, hex); stick(P, a + g * b * 0.44, c, a + g * 0.06, v + h * 0.78, 0.13, 0.034, hex); stick(P, a + g * b * 0.9, v + 0.05, a + g * b * 0.62, v + h * 0.3, 0.14, 0.035, hex); }
    // the boards along the edge, their lower rim cut in points
    const o = over, A = b + 0.24, Y = (x) => v + h + 0.1 - x * k, board = L.board ?? dim(hex, 0.92); for (const g of [-1, 1]) { const p = (x, d, z) => P(a + g * x, Y(x) - d, o + z), n = 5; quad(p(A, 0, 0.05), p(0, 0, 0.05), p(0, 0.3, 0.05), p(A, 0.3, 0.05), board, P(a, v, -9)); quad(p(A, 0.3, 0.05), p(0, 0.3, 0.05), p(0, 0.3, -0.03), p(A, 0.3, -0.03), dim(board, 0.55), P(a, v + 99, 0)); quad(p(A, 0, 0.05), p(A, 0.3, 0.05), p(A, 0.3, -0.03), p(A, 0, -0.03), dim(board, 0.8), P(a, v, 0)); if (L.carve) for (let q = 0; q < n; q++) { const x0 = mix(A - 0.1, 0.2, q / n), x1 = mix(A - 0.1, 0.2, (q + 1) / n), m = (x0 + x1) / 2; B.tri(p(x0, 0.29, 0.045), p(x1, 0.29, 0.045), P(a + g * m, Y(m) - 0.47, o + 0.045), board, P(a, v, -9)); flat((s, t, d) => P(a + g * m + s, Y(m) - 0.15 + t, o + d), -0.07, 0.07, -0.06, 0.06, 0.056, dim(L.wall, 0.92)); } }
    if (spike) { const [u, y0, w] = P(a, v + h + 0.02, o + 0.01); B.lathe(u, w, [[0.075, y0 - 0.5], [0.075, y0 + 0.3], [0.12, y0 + 0.36], [0.05, y0 + 0.46], [0.07, y0 + 0.6], [0, y0 + 1.25]], 4, board, { turn: Math.PI / 4 }); }
  }
  // Which way round a roof's slope runs: over the wall from w0 (its foot, y0) to the ridge.
  const tiled = (a, b, c, d, rows, cols, hexes, r, sag = 0.05) => slope(a, b, c, d, rows, Math.max(2, cols), hexes, r, { lip: 0.035, grade: 0.92, sag });
  // A big brick stack: a stepped head, clay pots.
  function stack(u, y, w, r, { a = 0.42, b = 0.55, h = 1.7, hex = pick(STACKS, r()), low = 1.6 } = {}) {
    D.smoke(u, y + h + 0.6, w, 0.15);
    box(u - a, u + a, y - low, y + h, w - b, w + b, hex, { open: 'bt' }); for (const [q, o, t] of [[h * 0.16, 0.05, 0.1], [h - 0.34, 0.05, 0.1], [h - 0.2, 0.1, 0.22]]) box(u - a - o, u + a + o, y + q, y + q + t, w - b - o, w + b + o, dim(hex, o > 0.06 ? 0.84 : 1.1), { open: '' }); if (b > 0.5) for (const g of [-1, 1]) flat(side(g, u + g * a), -w - 0.09, -w + 0.09, y + h * 0.26, y + h - 0.36, 0.05, dim(hex, 0.92));
    const n = b > 0.5 ? 2 + Math.floor(r() * 2.6) : 2; for (let k = 0; k < n; k++) { const q = w + (n > 1 ? (k / (n - 1) - 0.5) * (2 * b - 0.3) : 0), l = 0.36 + 0.24 * r(); B.lathe(u, q, [[0.13, y + h], [0.1, y + h + l], [0.13, y + h + l + 0.04]], 6, k % 2 ? dim(POT, 0.84) : r() < 0.2 ? 0xd2b48a : POT); }
  }
  // A small gabled window in the roof's front slope: middle u, foot v, its face at w.
  function dormer(r, u, v, w, L, { W = 1.25, h = 1.15, deep = 1.6 } = {}) {
    const a = W / 2, P = front(w), k = 1.15, pk = v + h + a * k; flat(P, u - a, u + a, v, v + h, 0, L.wall); lights(P, r, { a0: u - a + 0.14, a1: u + a - 0.14, v0: v + 0.16, v1: v + h - 0.06 }, { hex: L.wood, n: 2, out: 0.04, lit: 0.25 }); for (const g of [-1, 1]) { quad([u + g * a, v, w], [u + g * a, v, w - deep], [u + g * a, v + h, w - deep], [u + g * a, v + h, w], dim(L.wall, 0.94), [u, v, w - 0.5]); flat(P, u + g * (a - 0.06) - 0.06, u + g * (a - 0.06) + 0.06, v, v + h, 0.03, L.wood); }
    B.tri(P(u - a, v + h), P(u + a, v + h), P(u, pk), L.wall); flat(P, u - a, u + a, v + h - 0.05, v + h + 0.06, 0.05, L.wood); const A = a + 0.17, y0 = v + h - 0.17 * k + 0.07, T = pk + 0.09, back = w - deep - 0.9, f = w + 0.2;
    tiled([u - A, y0, w - deep], [u - A, y0, f], [u, T, f], [u, T, back], 3, 2, L.tiles, r, 0); tiled([u + A, y0, f], [u + A, y0, w - deep], [u, T, back], [u, T, f], 3, 2, L.tiles, r, 0); for (const g of [-1, 1]) stick(front(f), u + g * A, y0 - 0.06, u, T - 0.06, 0.17, 0.012, dim(L.wood, 0.95));
  }

  // ---- ground floors ----
  // A painted shop front: a panel at the foot that takes the slope up, a big window in small panes, a recessed door, a board over it all.
  function shop(P, r, a0, a1, H, L, gy) {
    const c = L.paint, W = a1 - a0, big = W > 6.2, dw = 1.0, top = H - 0.62, foot = 0.62, left = r() < 0.5, dm = big ? (a0 + a1) / 2 : left ? a0 + 0.35 + dw / 2 : a1 - 0.35 - dw / 2, bays = big ? [[a0 + 0.24, dm - dw / 2 - 0.14], [dm + dw / 2 + 0.14, a1 - 0.24]] : left ? [[dm + dw / 2 + 0.16, a1 - 0.24]] : [[a0 + 0.24, dm - dw / 2 - 0.16]], dark = (((c >> 16) & 255) + ((c >> 8) & 255)) < 260;
    flat(P, a0, a1, foot - 0.02, top, 0.012, c); const y = (a) => mix(gy[0], gy[1], clamp((a - a0) / W));
    for (const x of [a0 + 0.1, a1 - 0.1, ...(big ? [] : [left ? dm + dw / 2 + 0.07 : dm - dw / 2 - 0.07])]) { beam(P, x - 0.09, x + 0.09, y(x) - 0.2, top, 0.07, c); }
    for (const [b0, b1] of bays) { const on = r() < 0.42, n = Math.max(2, Math.round((b1 - b0) / 0.62)), t = 0.035; beam(P, b0, b1, foot - 0.07, foot + 0.02, 0.13, dim(c, 1.05)); flat(P, b0 + 0.12, b1 - 0.12, 0.12, foot - 0.17, 0.03, dim(c, dark ? 1.35 : 0.9)); pane(P, b0, b1, foot + 0.02, top - 0.04, 0.03, on);
      for (let q = b0 + 0.14; q < b1 - 0.2; ) { const w = 0.16 + 0.34 * r(), h = 0.14 + 0.42 * r() ** 1.5; if (r() < 0.72) flat(P, q, Math.min(b1 - 0.08, q + w), foot + 0.03, foot + 0.03 + h, 0.036, pick([0x8f6a48, 0xb9a57c, 0x7a4038, 0x51606a, 0xc9b99a, 0x55654a, 0xa8763c], r())); q += w + 0.06 + 0.12 * r(); } // (what is in the window)
      for (let k = 0; k <= n; k++) { const x = mix(b0, b1, k / n); flat(P, x - t / 2 - (k % n ? 0 : 0.02), x + t / 2 + (k % n ? 0 : 0.02), foot, top, 0.045, c); } const tr = top - 0.42; flat(P, b0, b1, tr - 0.02, tr + 0.02, 0.046, c); }
    door(P, r, dm, dim(c, dark ? 1.15 : 0.62), { w: dw - 0.1, h: 2.02, frame: c, y: y(dm), glass: true }); beam(P, a0, a1, top, top + 0.4, 0.12, dark ? dim(c, 1.1) : dim(c, 0.96)); flat(P, a0 + 0.14, a1 - 0.14, top + 0.05, top + 0.35, 0.128, dim(c, boardOf(c))); beam(P, a0 - 0.03, a1 + 0.03, top + 0.4, top + 0.5, 0.24, dim(c, 1.06));
    if (L.name !== undefined) { const m = (a0 + a1) / 2, h = 0.29, w = Math.min(W - 0.36, h * 11.5) / 2; D.sign(MSIGN.name(L.name), P(m - w, top + 0.2 - h / 2, 0.134), P(m + w, top + 0.2 - h / 2, 0.134), P(m + w, top + 0.2 + h / 2, 0.134), P(m - w, top + 0.2 + h / 2, 0.134)); }
    return { dm, bays };
  }
  // White-washed or bare brick, stone, or timber down to its sill: a door, one or two small windows.
  function plain(P, r, a0, a1, H, L, gy, kind) {
    const W = a1 - a0, wall = kind === 'white' ? 0xece8de : kind === 'brick' ? L.brick : kind === 'stone' ? STONE[0] : L.wall, y = (a) => mix(gy[0], gy[1], clamp((a - a0) / W)), left = r() < 0.5, dm = left ? a0 + 0.85 + 0.3 * r() : a1 - 0.85 - 0.3 * r(), free = left ? [dm + 0.75, a1 - 0.4] : [a0 + 0.4, dm - 0.75], n = free[1] - free[0] > 3.6 ? 2 : 1, wins = [];
    for (let k = 0; k < n; k++) { const m = mix(free[0], free[1], (k + 0.5) / n), w = Math.min(1.9, ((free[1] - free[0]) / n) * 0.72); wins.push({ a0: m - w / 2, a1: m + w / 2, v0: 0.86, v1: 1.98 }); }
    if (kind === 'brick') { for (let k = 0; k < W * 5; k++) { const l = 0.24 + 0.3 * r(), a = mix(a0, a1 - l, r()), v = 0.5 + Math.floor(r() * ((H - 0.7) / 0.16)) * 0.16; if (wins.some((q) => a + l > q.a0 - 0.1 && a < q.a1 + 0.1 && v > q.v0 - 0.2 && v < q.v1 + 0.2) || Math.abs(a + l / 2 - dm) < 0.75 + l / 2) continue; flat(P, a, a + l, v, v + 0.12, 0.008, dim(wall, r() < 0.5 ? 0.86 : 1.14)); } }
    if (kind === 'stone') for (let k = 0; k < W * 4; k++) { const l = 0.4 + 0.5 * r(), a = mix(a0, a1 - l, r()), v = 0.4 + Math.floor(r() * ((H - 0.7) / 0.28)) * 0.28; if (wins.some((q) => a + l > q.a0 - 0.1 && a < q.a1 + 0.1 && v > q.v0 - 0.3 && v < q.v1 + 0.2) || Math.abs(a + l / 2 - dm) < 0.75 + l / 2) continue; flat(P, a, a + l, v, v + 0.24, 0.008, dim(pick(STONE, r()), 0.88 + 0.2 * r())); }
    if (kind === 'frame') framing(P, a0, a1, 0.3, H, { hex: L.wood, pat: L.pat === 'cross' ? 'square' : L.pat, n: Math.max(3, Math.round(W / (L.pat === 'close' ? 0.46 : 0.98))), wins, r, brace: 0 });
    for (const w of wins) if (kind === 'frame' || r() < 0.6) lights(P, r, w, { hex: kind === 'white' ? TAR : L.wood, out: r() < 0.4 ? 0.22 : 0.06, box: r() < 0.3 }); else sash(P, r, (w.a0 + w.a1) / 2, w.v0, Math.min(1.1, w.a1 - w.a0), 1.25, { head: kind === 'brick' ? dim(wall, 1.2) : null });
    door(P, r, dm, pick([0x2f4a40, 0x5a2a26, 0x23303f, 0x4a3626, 0x3b4f63, 0x6b5138], r()), { frame: kind === 'white' ? 0xd9d4c8 : L.wood, y: y(dm), arch: r() < 0.4, plank: r() < 0.7 });
    return { wall, dm };
  }

  // ---- a whole house ----
  function house(s, r) {
    if (s.back) return behind(s, r); const L = s.look, a = s.W / 2, f = s.D / 2, F0 = B.F; if (L.style === 'brick' || L.style === 'stucco') return georgian(s, r);
    const N = L.style === 'low' ? 2 : s.N, q = 0.95 + 0.1 * r(), HS = L.heights ?? (L.style === 'low' ? [2.42, 2.05] : [2.72, 2.42, 2.25]).slice(0, N).map((h) => h * q), J = L.jet, Y = [0]; for (const h of HS) Y.push(Y.at(-1) + h); const H = Y[N], wf = (k) => f + J * Math.min(k, 2), top = wf(N - 1);
    if (L.lean) B.F = (u, v, w) => F0(u + L.lean * Math.max(0, v - HS[0]), v, w);
    const gy = [s.g[3], s.g[2]], base = Math.min(...s.g) - 0.6, P0 = front(f), lone = [-1, 1].map((g) => !s.next?.[g]), gb = L.style === 'gable', tan = gb ? 1.24 : L.style === 'low' ? 1.18 : 1.12, run = gb ? a : Math.min(3.3, s.D * 0.42), rise = run * tan;
    // the ground floor
    const res = L.ground ? L.ground(P0, a, HS[0], L) : L.floor === 'shop' ? shop(P0, r, -a, a, HS[0], L, gy) : plain(P0, r, -a, a, HS[0], L, gy, L.floor), g0 = L.floor === 'shop' ? dim(L.paint, 0.92) : res.wall;
    if (res.open) { const [o0, o1, oh] = res.open; flat(P0, -a, o0, base, HS[0], 0, g0); flat(P0, o1, a, base, HS[0], 0, g0); flat(P0, o0, o1, oh, HS[0], 0, g0); } else flat(P0, -a, a, base, HS[0], 0, g0); const foot = L.floor === 'stone' || L.floor === 'frame' ? STONE[1] : L.floor === 'shop' ? dim(L.paint, 0.7) : TAR, ft = L.floor === 'frame' ? 0.3 : L.floor === 'shop' ? 0.1 : 0.36; for (const [x0, x1] of spans(-a, a, 0, 1, [{ a0: res.dm - 0.58, a1: res.dm + 0.58, v0: 0, v1: 1 }, ...(res.open ? [{ a0: res.open[0], a1: res.open[1], v0: 0, v1: 1 }] : [])], 0)) beam(P0, x0, x1, base, ft, L.floor === 'shop' ? 0.05 : 0.025, foot);
    // the floors over it, each a little further out
    for (let k = 1; k < N; k++) {
      const P = front(wf(k)), v0 = Y[k], v1 = Y[k + 1], out = wf(k) - wf(k - 1); flat(P, -a, a, v0, v1, 0, L.wall);
      if (out > 0.05) { quad([-a, v0, wf(k - 1)], [a, v0, wf(k - 1)], [a, v0, wf(k)], [-a, v0, wf(k)], UNDER, [0, v0 + 9, 0]); const n = Math.round(s.W / 0.52); for (let j = 0; j < n; j++) { const x = mix(-a + 0.14, a - 0.14, (j + 0.5) / n); flat(P, x - 0.075, x + 0.075, v0 - 0.15, v0, -0.03, dim(L.wood, 1.08)); quad([x - 0.075, v0 - 0.15, wf(k - 1)], [x + 0.075, v0 - 0.15, wf(k - 1)], [x + 0.075, v0 - 0.15, wf(k) - 0.03], [x - 0.075, v0 - 0.15, wf(k) - 0.03], dim(L.wood, 0.6), [x, 99, 0]); }
        for (const g of [-1, 1]) bar([g * (a - 0.13), v0 - 0.62, wf(k - 1) + 0.02], [g * (a - 0.13), v0 - 0.12, wf(k) - 0.1], 0.16, 0.18, dim(L.wood, 0.95)); }
      beam(P, -a, a, v0 - 0.02, v0 + 0.25, 0.075, dim(L.wood, 0.96), -0.02);
      // its windows: on the frame's grid, filling whole panels
      const n = L.bays ? L.bays * 5 : Math.max(4, Math.round(s.W / (L.pat === 'close' ? 0.5 : 0.95))), gr = s.W / n, wins = [], w = L.pat === 'close' ? Math.max(3, Math.round(1.7 / gr)) : Math.max(1, Math.round((L.glassy && k === 1 ? 2.7 : 1.7) / gr)), sill = v0 + 0.25 + (v1 - v0) * 0.31, head = v1 - 0.24, count = s.W > 6.4 ? 2 : 1;
      if (L.bays) for (let q = 0; q < L.bays; q++) wins.push({ a0: -a + (q * 5 + 1) * gr, a1: -a + (q * 5 + 4) * gr, v0: sill, v1: head }); else if (count === 2) { const m = Math.max(1, Math.round((n / 2 - w) / 2)); for (const g of [0, 1]) { const c = g ? n - m - w : m; wins.push({ a0: -a + c * gr, a1: -a + (c + w) * gr, v0: sill, v1: head }); } } else { const c = Math.max(1, Math.min(n - w - 1, Math.round((n - w) / 2 + (k === 1 ? L.off ?? 0 : 0)))); wins.push({ a0: -a + c * gr, a1: -a + (c + w) * gr, v0: sill, v1: head }); }
      if (!L.bays && wins.length === 2 && wins[0].a1 > wins[1].a0 - 0.1) wins.pop();
      framing(P, -a, a, v0 + 0.2, v1, { hex: L.wood, pat: k === 1 || L.pat !== 'cross' ? L.pat : 'square', n, wins, r, brace: L.pat === 'close' && r() < 0.4 ? 0 : L.brace }); for (const q2 of wins) lights(P, r, q2, { hex: L.white ? SASH : L.wood, out: L.bays ? 0.42 : L.oriel && k === 1 ? 0.34 : 0.08, lit: L.inn ? 0.6 : 0.3, n: Math.max(2, Math.round((q2.a1 - q2.a0) / 0.48)), lid: L.tiles[0], box: L.flowers && k === 1 && !L.oriel });
    }
    // its sides and back
    for (const g of [-1, 1]) { const u = g * a, hide = !lone[g > 0 ? 1 : 0], hex = dim(L.wall, 0.97), S = side(g, u), low = L.floor === 'shop' ? (s.k % 3 ? hex : dim(L.brick, 0.97)) : g0; for (let k = 0; k < N; k++) { const w1 = wf(k), y0 = k ? Y[k] : base; quad(S(-g * w1, y0), S(g * f, y0), S(g * f, Y[k + 1]), S(-g * w1, Y[k + 1]), k ? hex : low, [0, y0, 0]); }
      if (!hide || s.taller?.[g]) { const E0 = Math.min(-g * f, g * f), E1 = -E0; if (!hide) { beam(S, E0, E1, base, 0.36, 0.025, L.floor === 'stone' || L.floor === 'frame' ? STONE[1] : TAR); if (r() < 0.8) lights(S, r, { a0: -0.1 - 0.6 * g, a1: 1.0 - 0.6 * g, v0: 1.0, v1: 1.95 }, { hex: L.wood, n: 2, out: 0.05 }); }
        if (gb) for (let k = hide ? N - 1 : 1; k < N; k++) { const n = Math.round((2 * f) / 1.15), gr = (2 * f) / n, w = !hide && r() < 0.6 ? 1 + Math.floor(r() * (n - 3)) : -9, wins = w > 0 ? [{ a0: E0 + w * gr, a1: E0 + (w + 1) * gr, v0: Y[k] + 0.95, v1: Y[k + 1] - 0.24 }] : []; beam(S, E0, E1, Y[k] - 0.1, Y[k] + 0.12, 0.05, dim(L.wood, 0.96)); framing(S, E0, E1, Y[k] + 0.05, Y[k + 1], { hex: L.wood, pat: 'square', n, wins, r, brace: L.brace || 1 }); for (const q2 of wins) lights(S, r, q2, { hex: L.wood, n: 2, out: 0.05 }); } }
      if (!gb) { const wr = top - run; B.poly([[u, H, top], [u, H + rise, wr], [u, H, -f]], hex, [0, H, wr]); if (s.D > 0 && (!hide || s.taller?.[g])) { // a gable end that shows its frame
          for (let k = 1; k < N; k++) framing(S, Math.min(g * f, -g * wf(k)), Math.max(g * f, -g * wf(k)), Y[k] + 0.05, Y[k + 1], { hex: L.wood, pat: 'square', n: 5, r, brace: 2 }); const A = (w) => -g * w, c = H + rise * 0.48; beam(S, Math.min(A(top), A(-f)), Math.max(A(top), A(-f)), H - 0.1, H + 0.12, 0.05, L.wood); const cw = [top - run * 0.48, -f + (wr + f) * 0.48]; flat(S, Math.min(A(cw[0]), A(cw[1])), Math.max(A(cw[0]), A(cw[1])), c - 0.08, c + 0.08, 0.031, L.wood); for (const w of [wr + run * 0.42, wr - (wr + f) * 0.4]) { const yy = H + (w > wr ? (top - w) * tan : ((w + f) / (wr + f)) * rise); flat(S, A(w) - 0.08, A(w) + 0.08, H, Math.min(c, yy), 0.026, L.wood); stick(S, A(w), H + 0.15, A(wr + (w - wr) * 0.12), H + rise * 0.86, 0.15, 0.036, L.wood); }
          for (const [w0, y0] of [[top + 0.2, H - 0.1], [-f - 0.15, H - 0.06]]) stick(S, A(w0), y0 + 0.02, A(wr), H + rise + 0.02, 0.22, 0.1, dim(L.wood, 0.9)); } } }
    const R = rear(-f); flat(R, -a, a, base, H, 0, dim(L.wall, 0.96)); if (gb) B.tri(R(-a, H), R(a, H), R(0, H + rise), dim(L.wall, 0.96)); for (let k = 0; k < N; k++) for (const g of [-0.5, 0.5]) if (r() < 0.75) sash(R, r, g * a, Y[k] + 0.9, 0.9, 1.1, { rows: 2 });
    // its roof
    const T = L.tiles, e = 0.3, cols = Math.round(s.W / 0.85), y0 = H + 0.1;
    if (gb) { gable(front(top), r, 0, a, H, rise, L, { over: e }); const A = a + 0.12, yE = y0 - 0.12 * tan, yR = y0 + rise + 0.04, fr = top + e + 0.04, bk = -f - 0.2, n = Math.round((fr - bk) / 1.05); tiled([-A, yE, bk], [-A, yE, fr], [0, yR, fr], [0, yR, bk], 9, n, T, r, 0.1); tiled([A, yE, fr], [A, yE, bk], [0, yR, bk], [0, yR, fr], 9, n, T, r, 0.1); bar([0, yR + 0.03, fr - 0.05], [0, yR - 0.05, bk], 0.13, 0.26, dim(T[1], 0.86)); }
    else {
      const wr = top - run, A = a + (lone[0] || lone[1] ? 0.1 : 0.02), yR = y0 + rise + 0.03, sag = L.style === 'low' ? 0.16 : 0.09; tiled([-A, y0 - e * tan, top + e], [A, y0 - e * tan, top + e], [A, yR, wr], [-A, yR, wr], L.style === 'low' ? 11 : 9, cols, T, r, sag); tiled([A, y0 - 0.12, -f - 0.2], [-A, y0 - 0.12, -f - 0.2], [-A, yR, wr], [A, yR, wr], 4, Math.round(cols * 0.45), T, r, sag);
      quad([-A, y0 - e * tan - 0.1, top + e], [A, y0 - e * tan - 0.1, top + e], [A, y0 - e * tan, top + e], [-A, y0 - e * tan, top + e], dim(L.wood, 0.8)); quad([-A, y0 - e * tan - 0.1, top + e], [A, y0 - e * tan - 0.1, top + e], [A, H - 0.02, top], [-A, H - 0.02, top], UNDER, [0, 99, 0]); for (const g of [-1, 1]) bar([g > 0 ? 0 : -A, yR + (g > 0 ? -sag : 0) + 0.02, wr], [g > 0 ? A : 0, yR + (g > 0 ? 0 : -sag) + 0.02, wr], 0.14, 0.28, dim(T[1], 0.86));
      if (L.style === 'twin') for (let q = 0; q < (L.gables ?? 2); q++) { const G = L.gables ?? 2, b = a / G - 0.05, u = -a + ((2 * q + 1) * a) / G, gh = b * 1.24, P = front(top + 0.04), back = top - Math.min(run, gh / tan) - 0.1, fr = top + 0.34, x = b + 0.14, yb = H + 0.1 - 0.14 * 1.24; gable(P, r, u, b, H, gh, L, { over: 0.26 }); tiled([u - x, yb, top - 0.1], [u - x, yb, fr], [u, H + gh + 0.12, fr], [u, H + gh + 0.12, back], 6, 3, T, r, 0); tiled([u + x, yb, fr], [u + x, yb, top - 0.1], [u, H + gh + 0.12, back], [u, H + gh + 0.12, fr], 6, 3, T, r, 0); bar([u, H + gh + 0.15, fr - 0.04], [u, H + gh + 0.15, back], 0.11, 0.22, dim(T[1], 0.86)); }
      else if (L.dorm) for (let k = 0; k < L.dorm; k++) { const u = L.dorm === 1 ? 0 : (k / (L.dorm - 1) - 0.5) * s.W * 0.52, w = top - 0.55, v = H + 0.1 + 0.55 * tan - 0.12; dormer(r, u, v, w, L); }
    }
    if (L.stack) { const g = L.stack, w = gb ? -f * 0.25 : top - run - 0.5, y = gb ? H + rise * 0.55 : H + rise * 0.86; stack(g * (a - 0.52), y, w, r, { h: gb ? rise * 0.45 + 1.3 : 1.7, low: 2 }); }
    B.F = F0; return { dm: res.dm, wf: wf(1), H1: HS[0], f, a };
  }
  // A flat Georgian front, brick or painted: sashes in rows that shorten upward, a cornice, a door with a pediment.
  function georgian(s, r) {
    const L = s.look, a = s.W / 2, f = s.D / 2, N = 3, Y = [0, 2.95, 5.7, 7.85], H = Y[N], P = front(f), hex = L.style === 'brick' ? L.brick : L.stucco, gy = [s.g[3], s.g[2]], base = Math.min(...s.g) - 0.6, nb = Math.max(2, Math.round(s.W / 2.1)), shopUp = L.floor === 'shop'; flat(P, -a, a, base, H, 0, hex);
    const res = shopUp ? shop(P, r, -a, a, 2.95, L, gy) : null, dk = Math.floor(r() * nb), cx = (k) => mix(-a, a, (k + 0.5) / nb);
    if (!shopUp) { for (let k = 0; k < nb; k++) if (k !== dk) sash(P, r, cx(k), 0.85, 1.0, 1.6, { head: L.style === 'brick' ? 0xc98a66 : null, hood: L.style === 'stucco' }); door(P, r, cx(dk), pick([0x1f2a3a, 0x5a1f22, 0x22302a, 0x1c1e20], r()), { w: 0.98, h: 2.15, frame: SASH, y: mix(gy[0], gy[1], (cx(dk) + a) / s.W), hood: 0x6f7074, plank: false }); for (const [x0, x1] of spans(-a, a, 0, 1, [{ a0: cx(dk) - 0.62, a1: cx(dk) + 0.62, v0: 0, v1: 1 }], 0)) beam(P, x0, x1, base, 0.42, 0.04, STONE[2]); }
    for (let k = 1; k < N; k++) for (let j = 0; j < nb; j++) sash(P, r, cx(j), Y[k] + 0.62, 1.0, k === 1 ? 1.62 : 1.15, { head: L.style === 'brick' ? 0xc98a66 : null, rows: k === 1 ? 4 : 2 }); beam(P, -a, a, Y[1] + 0.12, Y[1] + 0.3, 0.05, L.style === 'brick' ? STEP : dim(hex, 1.06)); beam(P, -a - 0.05, a + 0.05, H - 0.12, H + 0.1, 0.26, SASH); if (L.style === 'brick') for (let k = 0; k < s.W * 7; k++) { const l = 0.24 + 0.3 * r(), x = mix(-a, a - l, r()), v = 0.6 + Math.floor(r() * 43) * 0.165; if ((shopUp && v < 3.1) || [...Array(nb).keys()].some((j) => Math.abs(x + l / 2 - cx(j)) < 0.72 + l / 2)) continue; flat(P, x, x + l, v, v + 0.12, 0.007, dim(hex, r() < 0.5 ? 0.87 : 1.12)); }
    for (const g of [-1, 1]) { const S = side(g, g * a); quad(S(-g * f, base), S(g * f, base), S(g * f, H), S(-g * f, H), dim(L.brick ?? hex, 0.96), [0, 0, 0]); } const R = rear(-f); flat(R, -a, a, base, H, 0, dim(L.brick ?? hex, 0.95)); for (let k = 0; k < N; k++) for (const g of [-0.5, 0.5]) sash(R, r, g * a, Y[k] + 0.8, 0.95, 1.3);
    const run = f + 0.2, rise = run * 0.72, y0 = H + 0.1; tiled([-a, y0, f + 0.2], [a, y0, f + 0.2], [a, y0 + rise, 0], [-a, y0 + rise, 0], 8, Math.round(s.W / 0.95), L.tiles, r, 0.04); tiled([a, y0, -f - 0.2], [-a, y0, -f - 0.2], [-a, y0 + rise, 0], [a, y0 + rise, 0], 4, Math.round(s.W / 2), L.tiles, r, 0.04); bar([-a, y0 + rise + 0.03, 0], [a, y0 + rise + 0.03, 0], 0.12, 0.26, dim(L.tiles[1], 0.86)); for (const g of [-1, 1]) B.tri([g * a, H, f], [g * a, H, -f], [g * a, y0 + rise - 0.05, 0], dim(L.brick ?? hex, 0.96), [0, H, 0]);
    for (const g of L.stack ? [L.stack] : [-1, 1]) stack(g * (a - 0.46), y0 + rise * 0.9, 0, r, { hex: dim(L.brick ?? BRICKS[0], 1.12), h: 1.5, low: 1.6, b: 0.62 }); bar([(a - 0.12) * (dk ? -1 : 1), Math.min(...gy), f + 0.09], [(a - 0.12) * (dk ? -1 : 1), H - 0.1, f + 0.09], 0.09, 0.09, IRON); // (a rainwater pipe)
    return { dm: res?.dm ?? cx(dk), wf: f, H1: Y[1], f, a };
  }
  // One of the houses behind: a frame of a few timbers, or brick; seen over the gardens and between the others.
  function behind(s, r) {
    const L = s.look, a = s.W / 2, f = s.D / 2, H = 4.5 + 0.4 * r(), base = Math.min(...s.g) - 0.6, br = L.style === 'brick', wall = br ? L.brick : L.wall, rise = f * 1.15; for (const [P, x] of [[front(f), a], [rear(-f), a]]) { flat(P, -x, x, base, H, 0, wall); flat(P, -x, x, base, 0.4, 0.02, br ? dim(wall, 0.8) : TAR); if (!br) framing(P, -x, x, 2.3, H, { hex: L.wood, pat: 'square', n: Math.round(s.W / 1.2), r, brace: 2 }); for (const g of [-0.5, 0.5]) { sash(P, r, g * x, 0.9, 0.95, 1.1, { rows: 2 }); sash(P, r, g * x, 2.95, 0.9, 1.0, { rows: 2 }); } }
    for (const g of [-1, 1]) { const S = side(g, g * a); B.poly([[g * a, base, f], [g * a, base, -f], [g * a, H, -f], [g * a, H + rise, 0], [g * a, H, f]], dim(wall, 0.97), [0, 0, 0]); if (!br) { framing(S, -f, f, 2.3, H, { hex: L.wood, pat: 'square', n: 4, r, brace: 2 }); flat(S, -f * 0.5, f * 0.5, H + rise * 0.46, H + rise * 0.54, 0.03, L.wood); flat(S, -0.08, 0.08, H, H + rise * 0.9, 0.026, L.wood); } }
    const y0 = H + 0.08, A = a + 0.15; for (const g of [1, -1]) tiled([-g * A, y0 - 0.25, g * (f + 0.22)], [g * A, y0 - 0.25, g * (f + 0.22)], [g * A, y0 + rise, 0], [-g * A, y0 + rise, 0], 4, Math.round(s.W / 1.8), L.tiles, r, 0.06); bar([-A, y0 + rise + 0.02, 0], [A, y0 + rise + 0.02, 0], 0.12, 0.24, dim(L.tiles[1], 0.86)); stack((r() < 0.5 ? -1 : 1) * (a - 0.5), y0 + rise * 0.85, 0, r, { h: 1.3, a: 0.36, b: 0.42, low: 1.2 }); return null;
  }
  return { house, front, rear, side, flat, pane, stick, beam, lights, sash, door, framing, gable, tiled, stack, dormer, spans };
}
