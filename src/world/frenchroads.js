import * as THREE from 'three';
import { vineWorks } from './vineworks.js';
import { EARTHS, LEAVES } from './vines.js';

// The Riviera's junctions (design/zones/riviera-vines.md, "The fork" and "The crossroads"): the boards, lines and things that stand where fork.js and crossroad.js lay
// the roads. White arrows with a yellow road number over them, white posts with a red band at every corner, a stone oratory; the lesser road stops.
//
//   frenchSigns({ toon, canvasSign, way })  → the painted plates
//   frenchFork(ctx)      → { ground, detail }              the wedge between two arms: gravel, arrows, the oratory, a block of old vines one can see across
//   frenchCrossing(ctx)  → { ground, hue, lines, dress }   a crossroads: the growers' cellar ahead, old vines behind, the farm by the hill (vines.js), the sea's side open

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.9999 * L.length)];
const GRAVEL = [0xdcc8a8, 0xd1bc9b, 0xe5d3b6, 0xcdb794], GRASS = [0xa9bb76, 0x9db36a, 0xdcc184, 0xd2b677], SOIL = EARTHS.red, APRON = [0xcfcabf, 0xc5c0b4, 0xd6d1c6], STONE = [0xd6c8a8, 0xc9bb9c, 0xddd0b4], CAP = 0xddd7c9;
const FACE = '"Avenir Next", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif', BLACK = '#1b1c1e', WHITE = '#f7f7f2', YEL = '#f0c534', RED = '#c6433b', PLUM = '#7b3a57', MUSTARD = '#f0b632';

export function frenchSigns({ toon, canvasSign, way }) {
  const mats = new Map(), sign = (id, w, h, draw, cut) => { let m = mats.get(id); if (!m) mats.set(id, m = toon({ map: canvasSign(draw, w, h), ...(cut ? { alphaTest: 0.5 } : {}) })); return m; };
  const fit = (g, t, x, y, px, w, it = '') => { let s = px; do g.font = `${it}700 ${s}px ${FACE}`; while (g.measureText(t).width > w && (s -= 2) > 10); g.fillText(t, x, y); }, name = (k) => way(k)[0] ?? way(k)[1];
  const head = (g, x, y, a, r) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.9, r * 0.6); g.lineTo(-r * 0.9, r * 0.6); g.fill(); g.restore(); };
  // One arrow: white, a black edge, its pointed end filled black. dir -1 left, 1 right; 0 straight on.
  const arrow = (k, dir, italic = false) => sign(`a${k}${dir}${italic}`, 720, 170, (g, w, h) => {
    const X = (x) => (dir >= 0 ? x : w - x), shape = (e) => { g.beginPath(); if (!dir) g.rect(e, e, w - 2 * e, h - 2 * e); else for (const [x, y] of [[e, e], [w - 92, e], [w - e * 1.5, h / 2], [w - 92, h - e], [e, h - e]]) g.lineTo(X(x), y); g.fill(); };
    g.clearRect(0, 0, w, h); g.fillStyle = BLACK; shape(0); g.fillStyle = WHITE; shape(9); g.fillStyle = BLACK; if (dir) { g.beginPath(); for (const [x, y] of [[w - 92, 0], [w, h / 2], [w - 92, h]]) g.lineTo(X(x), y); g.fill(); } else { g.fillRect(58, 74, 22, 70); head(g, 69, 58, 0, 36); }
    g.textBaseline = 'middle'; g.textAlign = 'center'; fit(g, name(k), dir ? w / 2 - dir * 42 : w / 2 + 48, h / 2 + 5, 84, w - 170, italic ? 'italic ' : ''); }, true);
  const num = (n) => sign(`n${n}`, 256, 96, (g, w, h) => { g.fillStyle = BLACK; g.fillRect(0, 0, w, h); g.fillStyle = YEL; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = BLACK; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, n, w / 2, h / 2 + 4, 66, 220); });
  const map = (L, R, nl, nr) => sign(`m${L}${R}${nl}`, 680, 460, (g, w, h) => { g.fillStyle = BLACK; g.fillRect(0, 0, w, h); g.fillStyle = WHITE; g.fillRect(9, 9, w - 18, h - 18); g.fillStyle = g.strokeStyle = BLACK; g.lineJoin = 'round'; for (const [s, lw] of [[-1, nl === 'D 28' ? 34 : 20], [1, nr === 'D 28' ? 34 : 20]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(w / 2, 448); g.lineTo(w / 2, 348); g.lineTo(w / 2 + s * 92, 258); g.stroke(); head(g, w / 2 + s * 106, 244, (s * Math.PI) / 4, lw * 1.25); } g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [k, x, n] of [[L, 176, nl], [R, w - 176, nr]]) { g.fillStyle = BLACK; fit(g, name(k), x, 78, 64, 300); g.fillStyle = BLACK; g.fillRect(x - 74, 122, 148, 62); g.fillStyle = YEL; g.fillRect(x - 69, 127, 138, 52); g.fillStyle = BLACK; fit(g, n, x, 155, 42, 120); } });
  const tri = (id, draw, flip = false) => sign(id, 256, 256, (g, w) => { const T = (r, c) => { g.fillStyle = g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = 18; g.beginPath(); for (let k = 0; k < 3; k++) { const a = (flip ? Math.PI / 2 : -Math.PI / 2) + (k * 2 * Math.PI) / 3; g.lineTo(w / 2 + Math.cos(a) * r, w * (flip ? 0.4 : 0.6) + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }; g.clearRect(0, 0, w, w); T(w * 0.5, RED); T(w * 0.33, WHITE); g.fillStyle = g.strokeStyle = BLACK; g.lineJoin = 'round'; draw?.(g); }, true);
  const splits = () => tri('split', (g) => { g.lineWidth = 17; g.beginPath(); g.moveTo(128, 204); g.lineTo(128, 162); g.lineTo(98, 128); g.moveTo(128, 162); g.lineTo(158, 128); g.stroke(); }), ahead = () => tri('ahead', (g) => { g.lineWidth = 24; g.beginPath(); g.moveTo(128, 206); g.lineTo(128, 130); g.stroke(); head(g, 128, 112, 0, 26); g.lineWidth = 11; g.beginPath(); g.moveTo(84, 174); g.lineTo(172, 174); g.stroke(); }), yields = () => tri('yield', null, true);
  const stop = () => sign('stop', 256, 256, (g, w) => { const O = (r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; g.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } g.fill(); }; g.clearRect(0, 0, w, w); O(127, WHITE); O(117, RED); g.fillStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, 'STOP', w / 2, w / 2 + 6, 92, 190); }, true);
  const prior = () => sign('prior', 256, 256, (g, w) => { const D = (r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2, w / 2 - r); g.lineTo(w / 2 + r, w / 2); g.lineTo(w / 2, w / 2 + r); g.lineTo(w / 2 - r, w / 2); g.fill(); }; g.clearRect(0, 0, w, w); D(127, BLACK); D(122, WHITE); D(82, '#f0c01e'); }, true);
  const words = (id, w, h, rows, bg, edge) => sign(`w${id}`, w, h, (g) => { g.fillStyle = edge ?? bg; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(8, 8, w - 16, h - 16); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, x, y, px, c, it] of rows) { g.fillStyle = c; fit(g, t, x, y, px, w - 40, it ?? ''); } });
  return { arrow, num, map, splits, ahead, yields, stop, prior, words, give: () => words('give', 300, 110, [['CÉDEZ', 150, 36, 40, BLACK], ['LE PASSAGE', 150, 78, 40, BLACK]], WHITE, BLACK),
    cellar: () => words('cellar', 1024, 96, [['COOPÉRATIVE  VINICOLE', 512, 51, 76, '#8a3a34']], '#f5f4ee'), year: () => words('year', 300, 110, [['1932', 150, 58, 84, '#8a3a34']], '#f5f4ee'), name: () => words('name', 900, 110, [['LA RIBAUDE', 450, 58, 82, '#f5f4ee']], PLUM, '#f5f4ee'),
    tasting: () => words('tasting', 720, 112, [['DÉGUSTATION', 360, 60, 84, '#5d2424']], MUSTARD), wine: () => words('wine', 320, 480, [['VINS', 160, 92, 110, MUSTARD], ['vente', 160, 210, 74, WHITE, 'italic '], ['directe', 160, 284, 74, WHITE, 'italic '], ['OUVERT', 160, 410, 60, MUSTARD]], PLUM, MUSTARD), dispose: () => { for (const m of mats.values()) { m.map?.dispose(); m.dispose(); } } };
}

// A plate on round posts: (x, y, z) its middle, looking along yaw.
const tools = (K, addSign) => {
  const on = (x, z, yaw, u, d = 0) => [x + Math.cos(yaw) * u + Math.sin(yaw) * d, z - Math.sin(yaw) * u + Math.cos(yaw) * d];
  const post = (x, z, y0, y1, r = 0.04, hex = 0xa9aeb0) => K.at(x, z, () => K.tube([[x, y0 - 0.35, z, r], [x, y1, z, r], [x, y1 + 0.02, z, r * 0.5]], 6, hex));
  const plate = (mat, w, h, x, y, z, yaw) => { K.at(x, z, () => K.box(x, y, z, yaw, w, h, 0.03, 0x9ea3a3)); addSign(mat, w - 0.01, h - 0.01, x + Math.sin(yaw) * 0.022, y, z + Math.cos(yaw) * 0.022, yaw); };
  const cut = (mat, w, h, x, y, z, yaw, L) => { K.at(x, z, () => { const P = (u, v) => { const [a, b] = on(x, z, yaw, u); return [a, y + v, b]; }, c = P(0, 0); for (let k = 0; k < L.length; k++) { const a = P(...L[k]), b = P(...L[(k + 1) % L.length]); K.quad(c, a, b, b, 0x9ea3a3); } }); addSign(mat, w, h, x + Math.sin(yaw) * 0.012, y, z + Math.cos(yaw) * 0.012, yaw); };
  // Arrows one under another on one pole, each with its road's number over it: [kind, way, number].
  const stack = (S, L, x, y, z, yaw, w = 1.9) => { const h = (w * 170) / 720, H = 0.24, one = h + H + 0.05, low = y + 2.1, top = low + L.length * one; { const [a, b] = on(x, z, yaw, 0, -0.07); post(a, b, y, top + 0.04, 0.055, 0xc9cdcf); } L.forEach(([k, dir, n], q) => { const Y = top - H - h / 2 - q * one, p = w / 2, t = (92 / 720) * w, shift = dir * w * 0.3, [a, b] = on(x, z, yaw, shift), O = dir ? [[-p * dir, h / 2], [(p - t) * dir, h / 2], [p * dir, 0], [(p - t) * dir, -h / 2], [-p * dir, -h / 2]] : [[-p, h / 2], [p, h / 2], [p, -h / 2], [-p, -h / 2]]; cut(S.arrow(k, dir), w, h, a, Y, b, yaw, dir < 0 ? O.slice().reverse() : O); if (n) plate(S.num(n), 0.62, 0.23, a, Y + h / 2 + 0.12, b, yaw); }); };
  // The white post with its red band that marks a junction's corner.
  const j3 = (x, y, z) => K.at(x, z, () => { K.tube([[x, y - 0.3, z, 0.1], [x, y + 0.84, z, 0.1]], 7, 0xf5f4ee); K.tube([[x, y + 0.83, z, 0.104], [x, y + 1.05, z, 0.104]], 7, 0xd23c34); K.tube([[x, y + 1.04, z, 0.1], [x, y + 1.27, z, 0.1], [x, y + 1.31, z, 0.05]], 7, 0xf5f4ee); });
  return { on, post, plate, cut, stack, j3 };
};
const OCT = (r) => Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 - (k * Math.PI) / 4; return [Math.cos(a) * r, Math.sin(a) * r]; }), TRI = [[0, 0.4], [0.4, -0.29], [-0.4, -0.29]], DOWN = [[0, -0.4], [-0.4, 0.29], [0.4, 0.29]], DIA = (r) => [[0, r], [r, 0], [0, -r], [-r, 0]];

export function frenchFork({ S, DS, HALF, VAL, MTN, inner, at, hash, key, signs }) {
  const VINES = 9; // (samples behind the tip where the block of vines begins)
  const ground = (f, i, n, t) => C(pick(i < f.nose + 4 ? GRAVEL : i < f.nose + VINES || t < 0.16 || t > 0.84 ? GRASS : SOIL, hash(key, i, n + 40)), 0.96 + 0.08 * hash(key, i * 3, n + 90));
  function oratory(K, x, y, z) { // (vineworks.js's, for the wedge; it looks down the stem, along −z)
    K.at(x, z, () => { K.box(x, y - 0.05, z, 0, 1.36, 0.5, 1.24, STONE[1]); K.box(x, y + 1.15, z, 0, 0.9, 2.0, 0.8, STONE[0]); for (let k = 0; k < 14; k++) { const h = (n) => hash(key, k, n + 500), v = y + 0.3 + 1.7 * h(1); if (k & 1) K.box(x + (k & 2 ? 0.452 : -0.452), v, z + 0.5 * (h(2) - 0.5), 0, 0.02, 0.18, 0.26, pick(STONE, h(3))); else if (v < y + 1) K.box(x + 0.6 * (h(2) - 0.5), v, z - 0.402, 0, 0.26, 0.18, 0.02, pick(STONE, h(3))); } K.box(x, y + 1.5, z - 0.405, 0, 0.5, 0.72, 0.03, 0x3a2f2c); K.box(x, y + 1.5, z - 0.41, 0, 0.1, 0.24, 0.05, 0xffc67a); K.box(x, y + 1.08, z - 0.46, 0, 0.72, 0.09, 0.14, CAP); for (const u of [-0.13, 0, 0.13]) K.box(x + u, y + 1.5, z - 0.43, 0, 0.02, 0.72, 0.02, 0x2b3036); K.box(x, y + 2.2, z, 0, 1.12, 0.1, 1.04, CAP);
      for (const g of [-1, 1]) { K.quad([x + g * 0.58, y + 2.25, z - 0.54], [x + g * 0.58, y + 2.25, z + 0.54], [x, y + 2.66, z + 0.54], [x, y + 2.66, z - 0.54], g > 0 ? 0xcf8a63 : 0xd89a72); K.quad([x - 0.5, y + 2.25, z + g * 0.5], [x + 0.5, y + 2.25, z + g * 0.5], [x, y + 2.62, z + g * 0.5], [x, y + 2.62, z + g * 0.5], STONE[0]); } K.box(x, y + 2.88, z, 0, 0.045, 0.5, 0.045, 0x2b3036); K.box(x, y + 2.96, z, 0, 0.3, 0.04, 0.04, 0x2b3036); });
  }
  function detail(f, i0, i1, { K, addSign, tree, limit, heightAt, yawAt }) {
    const T = tools(K, addSign), h = (q, k = 0) => hash(key, f.F * 7 + q, k + 300), L = f.kinds[1] ?? null, R = f.kinds[0] ?? null, own = (i) => i >= i0 && i < i1, tip = f.nose, great = h(1) < 0.5, nl = great ? 'D 28' : 'D 128', nr = great ? 'D 128' : 'D 28';
    const beside = (i, side, out) => { const off = limit(i, side) + out, p = S(i), x = p.x + Math.cos(p.h) * off * side * VAL, z = p.z - Math.sin(p.h) * off * side * VAL; return [x, Math.min(0.1, heightAt(i, side, off)), z, yawAt(i) + Math.PI]; }, mid = (i, t = 0.5) => at(f, i, t);
    for (const i of [f.F - 26, f.F - 66]) if (own(i)) { const [x, y, z, yaw] = beside(i, VAL, 1.5), w = 2.5, hh = 1.69; for (const u of [-0.8, 0.8]) { const [a, b] = T.on(x, z, yaw, u, -0.06); T.post(a, b, y, y + 1.7 + hh); } T.plate(signs.map(L, R, nl, nr), w, hh, x, y + 1.7 + hh / 2, z, yaw); }
    if (own(f.F - 46)) { const [x, y, z, yaw] = beside(f.F - 46, VAL, 0.8); T.post(x, z, y, y + 2.3); const [a, b] = T.on(x, z, yaw, 0, 0.055); T.cut(signs.splits(), 0.95, 0.95, a, y + 2.0, b, yaw, TRI); }
    // the tip: bare gravel; a red-banded post before each arrow pole; the oratory behind them, on the middle line
    const W = (i) => inner(f, i) - HALF, put = (i, out, w) => at(f, i, clamp((w ? W(i) - out : out) / W(i), 0.05, 0.95)); if (own(tip + 2)) { const [x, y, z] = mid(tip + 2); T.j3(x, y, z); } if (own(tip + 4)) for (const w of [0, 1]) { const [x, y, z] = put(tip + 4, 1.1, w); T.j3(x, y, z); }
    if (own(tip + 5)) for (const w of [0, 1]) { const p = at(f, tip + 5, clamp(0.5 + (w ? 1 : -1) * 0.9 / W(tip + 5), 0.2, 0.8)), q = mid(tip + 5), right = p[0] > q[0] === (at(f, tip + 5, 1)[0] > at(f, tip + 5, 0)[0]) ? w : 1 - w; void right; const toLeft = p[0] > q[0]; T.stack(signs, [toLeft ? [L, -1, nl] : [R, 1, nr]], p[0], p[1], p[2], Math.PI, 1.75); } // (a driver looks along +z: +x, the sea, is on the left)
    if (own(tip + 7)) oratory(K, ...mid(tip + 7));
    // a low wall down both sides, flat slabs on top
    const off = (i, w) => put(i, 0.95, w); for (const w of [0, 1]) for (let i = Math.max(i0, tip + 6); i < Math.min(i1, f.a); i++) { const p = off(i, w), q = off(i + 1, w), x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2, l = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = Math.atan2(q[0] - p[0], q[2] - p[2]) + Math.PI / 2; K.at(x, z, () => { for (let k = 0; k < 4; k++) { const u = (((k >> 1) + 0.5) / 2 - 0.5) * l, e = k & 1; K.box(x + Math.cos(yaw) * u, p[1] + 0.13 + 0.26 * e, z - Math.sin(yaw) * u, yaw, l / 2 - 0.02, 0.26, 0.42 - 0.03 * e, C(pick([0xcbc5b6, 0xbfb8a8, 0xd8d2c3], h(20 + k, i * 2 + w)), 0.96 + 0.08 * h(30 + k, i)).getHex()); } K.box(x, p[1] + 0.58, z, yaw, l + 0.02, 0.11, 0.56, h(40, i) < 0.5 ? CAP : 0xd2cbbb); }); }
    // the block of old vines, in rows along the middle line, all of one colour; pines at its far end
    const B = LEAVES.crimson; for (let i = Math.max(i0, tip + VINES); i < Math.min(i1, f.a - 6); i++) { const w = W(i), n = Math.floor((w / 2 - 1.9) / 2.4); for (let k = -n; k <= n; k++) { const [x, y, z] = at(f, i, clamp(0.5 + (k * 2.4) / w, 0.02, 0.98)), s = 1.05 + 0.2 * h(50, i * 32 + k); tree('vinebush', h(51, i * 32 + k), x + 0.2 * (h(52, i * 32 + k) - 0.5), y - 0.05, z + 0.3 * (h(53, i * 32 + k) - 0.5), h(54, i * 32 + k) * 6.28, s, s * 0.95, B.hex[0], B.mh); } }
    for (let k = 0; k < 4; k++) { const i = f.a - 5 + k; if (!own(i) || W(i) < 9) continue; const [x, y, z] = at(f, i, clamp(0.28 + 0.16 * k, 4 / W(i), 1 - 4 / W(i))); if (k !== 1) tree('umbrella', h(60, k), x, y - 0.15, z, h(61, k) * 6.28, 0.7 + 0.1 * h(62, k), 0.66, 0x4c8260); }
    for (const w of [0, 1]) for (let q = 0; q < 5; q++) { const i = tip + 5 + q * 2; if (!own(i) || W(i) < 4) continue; const [x, y, z] = put(i, 1.7 + 0.4 * h(70, q), w), r = 0.28 + 0.2 * h(71, q * 2 + w); tree('dome', h(72, q), x, y - 0.1, z, q, r, r, 0x7c9665); }
    return T;
  }
  return { ground, detail };
}

export function frenchCrossing({ DS, HALF, R, CC, VAL, MTN, PT, LANE, P, on, arc, plot, mid, isMajor, leads, beside, left, hash, key, signs, line, major }) {
  const half = (f, v, s = 1) => { const q = v / DS, n = Math.floor(q); return mix(plot(f, f.X + s * n), plot(f, f.X + s * (n + 1)), q - n); };
  // ---- the ground of the two plots: the cellar's gravel court with worn concrete where its lane is; red earth under the old vines ----
  const hue = (f, i, k) => { const v = (i - f.X) * DS, u = k % 20; return C(pick(v > 0 ? (v < 48 ? GRAVEL : GRASS) : v > -12 || u < 1 || u > 5 ? GRASS : SOIL, hash(key, i, k + 40)), 0.96 + 0.08 * hash(key, i * 3, k + 90)); };
  function ground(f, land) { const V = [LANE[0] - 0.5, 27.3, 29.4, 31.3, 33.4], N = 10; for (let q = 0; q + 1 < V.length; q++) for (let k = 0; k < N; k++) { const wide = (v) => (V[q + 1] <= LANE[1] ? half(f, v) + 0.06 : Math.min(half(f, v) - 1.9, 16)), t = (n, v) => P(f, (-1 + (2 * n) / N) * wide(v), v, 0.052), a = V[q], b = V[q + 1]; land.quad(t(k, a), t(k, b), t(k + 1, b), t(k + 1, a), C(pick(APRON, hash(key, f.X + k, 800 + q)), 0.97 + 0.06 * hash(key, f.X + k, 820 + q))); } }
  // ---- the lines: the lesser road stops at a solid bar; the greater one's short dashes go on through ----
  function lines(f, road, worn, far = 10.9) {
    for (const w of [0, 1]) for (const ahead of [false, true]) { const n = w * 2 + (ahead ? 1 : 0), at = (m, o) => on(f, w, ahead, m, o), into = ahead ? -1 : 1, mine = (o) => o * into;
      if (isMajor(f, w, ahead)) { line(road, at(10.6, 0), at(23, 0), 0.12, worn(250 + n)); continue; }
      line(road, at(far, mine(0.62)), at(far, mine(HALF - 0.34)), 0.5, worn(190 + n)); const W = (m) => 1.05 * Math.min(1, (22.5 - m) / 9), ms = [11.9, 13.5, 16, 18.4, 20.5, 22.5]; for (let q = 0; q + 1 < ms.length; q++) for (const s of [-1, 1]) line(road, at(ms[q], s * W(ms[q])), at(ms[q + 1], s * W(ms[q + 1])), 0.15, worn(360 + n * 10 + q)); line(road, at(11.9, -1.05), at(11.9, 1.05), 0.15, worn(372 + n)); for (const m of [13.2, 15, 16.8, 18.6]) line(road, at(m, -W(m) + 0.1), at(m + W(m) * 1.1, W(m) - 0.1), 0.4, worn(380 + n * 5 + m)); }
    const s = major(f) === 0 ? 1 : -1, a = (m, o) => P(f, (s * m - o) / Math.SQRT2, (m + s * o) / Math.SQRT2, 0.028); for (let m = -8.6; m < 7; m += 4.33) line(road, a(m, 0), a(m + 3, 0), 0.12, worn(260 + m)); for (const o of [-1, 1]) for (let m = -8.2; m < 7.5; m += 3.2) line(road, a(m, o * (HALF - 0.245)), a(m + 1.5, o * (HALF - 0.245)), 0.16, worn(270 + m + o * 20));
  }
  // ---- what stands there ----
  function dress(f, { ED, vine, K, addSign, grove, shut, bars }) {
    const T = tools(K, addSign), W = vineWorks(ED, vine), h = (q, k = 0) => hash(key, f.X * 7 + q, k + 300), Y = (v) => vine.roadY(f.X + Math.round(v / DS)), m0 = mid(f), S = (u, v, n, more) => { const [x, , z] = P(f, u, v, 0), l = Math.hypot(...n); n = [n[0] / l, n[1] / l]; return { X: f.X + v / DS, x, z, Y: Y(v), n, t: [n[1], -n[0]], ...more }; };
    if (shut) bars(f, K); let q0 = 0; const r = () => hash(key, f.X * 13 + 5, q0++);
    // ahead: the growers' cellar behind its court; its words; two planes before the lane, two cars in the court (well clear of both arms); its name on the low wall at the tip
    const CV = 40.6; W.cellar(S(1.25, CV, [0, -1]), r); { const put = (mat, w, hh, u, y, d) => { const [x, , z] = P(f, -u, CV - d, 0); addSign(mat, w, hh, x, y, z, Math.PI); }, C0 = -11.35; put(signs.cellar(), 5.6, 0.5, C0, 7.2 + 0.35, 5.4 + 0.08); put(signs.year(), 1.7, 0.56, C0, 7.2 + 1.18, 5.4 + 0.08); }
    { const park = []; for (const [u, v, t] of [[11.2, 30.4, 0.12], [-5.4, 30.9, -0.1]]) W.car(S(u, v, [0, -1], { k: 1, turn: t }), r, park); } for (const [k, u] of [-8.5, 8.5].entries()) { const [x, , z] = P(f, u, 21.6, 0); grove.put('plain', h(3, k), x, -0.1, z, h(4, k) * 6.28, 0.7, 0.66, 0x8fae5c, 0.9); }
    { const v = CC - R + 6.2, [x, , z] = P(f, 0, v, 0), w = 3.5; W.plotWall([[x - w, z], [x - w / 3, z], [x + w / 3, z], [x + w, z]], Y(v), 0.9); addSign(signs.name(), 4.6, 0.56, x, 0.48, z - 0.27, Math.PI); }
    for (const [u, v, q] of [[-12, 48.6, 0], [-9.6, 49.4, 1], [9.5, 48.8, 2], [12.4, 49.6, 3]]) { const [x, , z] = P(f, u, v, 0); grove.put('cypress', h(11, q), x, -0.1, z, q, 0.86 + 0.14 * h(12, q), 0.9 + 0.16 * h(12, q), 0x3f5f44); }
    // low walls along every arm and round the corners, but by the hill, where the farm's yard has a wall of its own; open where the court's lane comes out
    const ends = [[], [], [], []], wall = (L) => { if (L.length > 1) for (let k = 0; k + 1 < L.length; k++) W.plotWall([[L[k][0], L[k][2]], [L[k + 1][0], L[k + 1][2]]], Y((L[k][2] + L[k + 1][2]) / 2 - m0.z)); };
    for (const w of [0, 1]) for (const ahead of [false, true]) for (const s of [-1, 1]) { const inner = s === (w ? MTN : VAL), corner = inner ? (ahead ? 1 : 3) : w ? 0 : 2; if (corner === 2) continue; let L = [], first = true; const end = () => { wall(L); L = []; }; for (let i = f.X + (ahead ? 5 : -5); ahead ? i <= f.a - 1 : i > f.b0; i += ahead ? 1 : -1) { const p = PT[w](i, s * (HALF + 1.3), 0), v = Math.abs(p[2] - m0.z); if (first) { ends[corner].push(p); first = false; } if (inner && ahead && v > LANE[0] - 1 && v < LANE[1] + 0.8) { end(); continue; } L.push(p); } end(); }
    for (let k = 0; k < 4; k++) { const near = (p) => ends[k].reduce((a, e) => (Math.hypot(e[0] - p[0], e[2] - p[2]) < Math.hypot(a[0] - p[0], a[2] - p[2]) ? e : a)), A = arc(f, k, R - 1.3, 8, 0), L = k === 2 ? [] : [near(A[0]), ...A, near(A.at(-1))]; wall(L); const J = arc(f, k, R - 0.8, 8, 0); for (const q of [0, 8]) T.j3(J[q][0], 0, J[q][2]); }
    // behind: old bush vines on red earth over the whole plot, rows along the coast; the oratory near the tip, its niche to the crossing
    const or = S(0, -(CC - R + 7.2), [0, 1]); W.oratory(or); const band = h(15) < 0.5 ? 'crimson' : 'gold', D = (f.X - f.b0) * DS - 8; for (let c = -11; c <= 11; c++) { const u = c * 2.45, L = []; for (let v = 15; v < D; v += 1.3) { if (Math.abs(u) > half(f, v, -1) - 2.9 || v > 46 || (Math.abs(u) < 1.7 && v < CC - R + 9)) continue; const [x, , z] = P(f, u, -v, 0); L.push({ x, z, Y: Y(-v), w: half(f, v, -1) - Math.abs(u) < 8 ? 0 : L.length * 1.3, o: 9 }); } /* (one by one along the walls) */ if (L.length > 2) W.row(grove, { plot: { kind: 'bush', band, key: f.X + 11 }, k: c + 20, L }); }
    // by the sea: one umbrella pine well to the side, a farm's small arrow; a board for the wine road
    { const u = CC - R + 4.6, [x, , z] = P(f, u, 4.2, 0), yaw = -Math.PI / 2; T.post(x, z, 0, 2.4, 0.05); const [a, b] = T.on(x, z, yaw, 0, 0.07); T.plate(signs.wine(), 0.9, 1.35, a, 1.65, b, yaw); const p = P(f, CC + 15, -13, 0); grove.put('umbrella', h(21), p[0], -1.2, p[2], 1, 0.86, 0.86, 0x4c8260); }
    // every way in: arrows with their numbers; the lesser road's octagon, the greater one's yellow diamond and triangle
    for (const w of [0, 1]) for (const ahead of [false, true]) { const [l, a, r1] = leads(f, w, ahead), less = !isMajor(f, w, ahead), A = less ? 'D 128' : 'D 28', B = less ? 'D 28' : 'D 128'; { const { p: [x, , z], out } = beside(f, w, ahead, 44, left(ahead) * (HALF + 2.7)); T.stack(signs, [[a, 0, A], [l, -1, B], [r1, 1, B]], x, 0, z, out, 2.1); }
      const { p: [x, , z], out } = beside(f, w, ahead, less ? 13.4 : 30, left(ahead) * (HALF + 0.9)), [a2, b2] = T.on(x, z, out, 0, 0.055); T.post(x, z, 0, 2.6); if (less) T.cut(signs.stop(), 0.9, 0.9, a2, 2.3, b2, out, OCT(0.44)); else T.cut(signs.prior(), 0.84, 0.84, a2, 2.3, b2, out, DIA(0.4)); if (!less) { const e = beside(f, w, ahead, 58, left(ahead) * (HALF + 0.9)), [c, d] = T.on(e.p[0], e.p[2], e.out, 0, 0.055); T.post(e.p[0], e.p[2], 0, 2.5); T.cut(signs.ahead(), 0.95, 0.95, c, 2.15, d, e.out, TRI); } }
    // pines where the plots run on to the mouths, so that neither pair of them shows from the junction at once
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const v = 55 + 4.6 * Math.floor(k / 3) + 2 * h(120 + k, s), u = (-1 + (k % 3)) * 10.5 + 5 * (h(140 + k, s) - 0.5), q = 0.78 + 0.26 * h(160 + k, s); if (v > (f.a - f.X) * DS - 6) continue; const [x, , z] = P(f, u, s * v, 0); grove.put(h(180 + k, s) < 0.45 ? 'umbrella' : 'aleppo', h(190 + k, s), x, -0.1, z, h(200 + k, s) * 6.28, q, q, pick([0x4c8260, 0x41775a, 0x6b8a4e], h(210 + k, s))); }
  }
  // The lamp on its wooden pole at the behind plot's tip, over the junction: [x, y, z, way it leans, 'wood'].
  const lamp = (f) => { const [x, , z] = P(f, 1.9, -(CC - R + 4.2), 0); return [x, 0.3, z, -0.35, 0.94, 'wood']; };
  return { ground, hue, lines, dress, lamp, signs };
}

// The words on things in the vineyards themselves: the tasting hut's boards.
export function vineSigns(i0, i1, { vine, addSign, signs }) {
  for (const P of vine.near(i0, i1)) { const V = vine.things(P), s = V.tasting; if (!s || s.X < i0 || s.X >= i1) continue; const y = vine.drop(s.Y, s.z), put = (mat, w, h, u, v, d) => addSign(mat, w, h, s.x + s.t[0] * u + s.n[0] * d, y + v, s.z + s.t[1] * u + s.n[1] * d, Math.atan2(s.n[0], s.n[1])); put(signs.tasting(), 3.6, 0.54, 0, 2.81, 1.62); put(signs.wine(), 0.86, 1.3, 1.45 + 0.35, 1.25, 1.58); }
}
