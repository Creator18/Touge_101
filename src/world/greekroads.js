import * as THREE from 'three';
import { oliveWorks } from './oliveworks.js';

// Greece's junctions (design/zones/greek-olives.md, "The fork" and "The crossroads"): the boards, lines and things that stand where fork.js and crossroad.js lay
// the roads. Blue arrow boards in a stack, yellow Greek over white Latin, a brown one for a sight; the greater road keeps its way and the lesser one stops.
//
//   greekSigns({ toon, canvasSign })        → the painted plates: arrow(k, way), map(L, R), stop(), yield…
//   greekFork(ctx)   → { detail(f, …) }     the island of a fork
//   greekCrossing(ctx) → { ground, lines, dress }   a crossroads: filling station ahead, grove behind, café by the hill (olives.js), the view kept open by the sea

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), pick = (L, r) => L[Math.floor(r * 0.9999 * L.length)];
export const GRAVEL = [0xd8c6a6, 0xcdb896, 0xe0cfb2, 0xc9b28c], STRAW = [0xdcc184, 0xd2b677, 0xe5cd95, 0xcfae72], EARTH = [0xc98a62, 0xbf805a, 0xd3976f, 0xd2b677], DIRT = 0xbfa47c, APRON = [0xc6c2b8, 0xbdb9ae, 0xcfcbc1];
const DRY = [0xcfc8b2, 0xc0b8a3, 0xdad3c0, 0xb5afa0, 0xc9bb9c], CAPS = [0xded8c8, 0xd0c9b7], SILVER = [0xc6d3b6, 0xbac9ab, 0xd0dbc1, 0xb2c3a6], SIGHTS = new Set(['ruins', 'pillars', 'mani']), FACE = '"Avenir Next", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif';
const BLUE = '#2456a6', BROWN = '#6b3a30', YEL = '#f9cf3a', WHITE = '#f7f8f5';

export function greekSigns({ toon, canvasSign, way }) {
  const mats = new Map(), sign = (id, w, h, draw, cut) => { let m = mats.get(id); if (!m) mats.set(id, m = toon({ map: canvasSign(draw, w, h), ...(cut ? { alphaTest: 0.5 } : {}) })); return m; };
  const fit = (g, t, x, y, px, w) => { let s = px; do g.font = `700 ${s}px ${FACE}`; while (g.measureText(t).width > w && (s -= 2) > 10); g.fillText(t, x, y); };
  const ground = (k) => (SIGHTS.has(k) ? BROWN : BLUE);
  const head = (g, x, y, a, r) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r, r * 0.7); g.lineTo(-r, r * 0.7); g.fill(); g.restore(); };
  // One board of a stack. dir -1 left, 1 right: it ends in a point with a white chevron in it; 0: straight on, a plain board with an arrow.
  const arrow = (k, dir) => sign(`a${k}${dir}`, 720, 176, (g, w, h) => {
    const shape = (e) => { g.beginPath(); if (!dir) g.roundRect(e, e, w - 2 * e, h - 2 * e, 18); else { const X = (x) => (dir > 0 ? x : w - x); g.moveTo(X(e), e); g.lineTo(X(w - 78), e); g.lineTo(X(w - e * 1.3), h / 2); g.lineTo(X(w - 78), h - e); g.lineTo(X(e), h - e); g.closePath(); } g.fill(); };
    g.clearRect(0, 0, w, h); g.fillStyle = WHITE; shape(0); g.fillStyle = ground(k); shape(9); g.textBaseline = 'middle'; g.fillStyle = WHITE;
    if (!dir) { g.fillRect(52, 74, 24, 76); head(g, 64, 54, 0, 34); } else { const X = (x) => (dir > 0 ? x : w - x); g.beginPath(); for (const [x, y] of [[w - 122, 20], [w - 88, 20], [w - 34, h / 2], [w - 88, h - 20], [w - 122, h - 20], [w - 68, h / 2]]) g.lineTo(X(x), y); g.fill(); }
    const x0 = dir < 0 ? 150 : dir ? 34 : 128, W = w - (dir ? 184 : 162); g.textAlign = 'left'; g.fillStyle = YEL; fit(g, way(k)[0] ?? way(k)[1], x0, 54, 76, W); g.fillStyle = WHITE; fit(g, way(k)[1], x0, 128, 58, W); }, true);
  const plate = (g, w, h) => { g.fillStyle = WHITE; g.fillRect(0, 0, w, h); g.fillStyle = BLUE; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 22); g.fill(); g.fillStyle = g.strokeStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle'; };
  const two = (g, k, x, y, w) => { g.fillStyle = YEL; fit(g, way(k)[0] ?? way(k)[1], x, y, 66, w); g.fillStyle = WHITE; fit(g, way(k)[1], x, y + 58, 46, w); };
  const map = (L, R) => sign(`m${L}${R}`, 680, 460, (g, w, h) => { plate(g, w, h); g.lineWidth = 34; g.lineJoin = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, 446); g.lineTo(w / 2, 352); g.lineTo(w / 2 + s * 92, 262); g.stroke(); head(g, w / 2 + s * 108, 246, s * Math.PI / 4, 42); } two(g, L, 178, 80, 300); two(g, R, w - 178, 80, 300); });
  const chevrons = () => sign('chev', 400, 160, (g, w, h) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.fillStyle = YEL; g.fillRect(7, 7, w - 14, h - 14); g.fillStyle = '#17181a'; for (const s of [-1, 1]) for (const x of [34, 110]) { const X = (v) => w / 2 + s * v; g.beginPath(); for (const [a, y] of [[x, 18], [x + 34, 18], [x + 78, h / 2], [x + 34, h - 18], [x, h - 18], [x + 44, h / 2]]) g.lineTo(X(a), y); g.fill(); } });
  const splits = () => sign('split', 256, 256, (g, w) => { const T = (r, c) => { g.fillStyle = g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = 18; g.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3; g[k ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, w * 0.6 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }; g.clearRect(0, 0, w, w); T(w * 0.5, '#cf2230'); T(w * 0.34, '#f6c21c'); g.strokeStyle = '#17181a'; g.lineWidth = 17; g.beginPath(); g.moveTo(128, 200); g.lineTo(128, 160); g.lineTo(98, 128); g.moveTo(128, 160); g.lineTo(158, 128); g.stroke(); }, true);
  const stop = () => sign('stop', 256, 256, (g, w) => { const O = (r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; g.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } g.fill(); }; g.clearRect(0, 0, w, w); O(127, WHITE); O(117, '#c9252c'); g.fillStyle = WHITE; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, 'STOP', w / 2, w / 2 + 6, 92, 190); }, true);
  const prior = () => sign('prior', 256, 256, (g, w) => { const D = (r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2, w / 2 - r); g.lineTo(w / 2 + r, w / 2); g.lineTo(w / 2, w / 2 + r); g.lineTo(w / 2 - r, w / 2); g.fill(); }; g.clearRect(0, 0, w, w); D(127, WHITE); D(118, '#17181a'); D(112, WHITE); D(76, '#f6c21c'); }, true);
  const words = (id, w, h, rows, bg, edge) => sign(`w${id}`, w, h, (g) => { g.fillStyle = edge ?? bg; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(8, 8, w - 16, h - 16); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, x, y, px, c] of rows) { g.fillStyle = c; fit(g, t, x, y, px, w - 40); } });
  const town = () => sign('town', 480, 260, (g, w, h) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.fillStyle = WHITE; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = BLUE; g.fillRect(6, 6, w - 12, 30); g.fillRect(6, h - 36, w - 12, 30); g.fillStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, 'ΕΛΙΑ', w / 2, 92, 84, 420); fit(g, 'ELIA', w / 2, 174, 72, 420); });
  const prices = () => sign('prices', 300, 680, (g, w, h) => { g.fillStyle = WHITE; g.fillRect(0, 0, w, h); g.fillStyle = BLUE; g.fillRect(8, 8, w - 16, 240); g.fillStyle = '#f4c33c'; g.beginPath(); g.arc(w / 2, 96, 62, 0, 7); g.fill(); g.fillStyle = BLUE; g.beginPath(); g.moveTo(w / 2, 46); g.quadraticCurveTo(w / 2 + 58, 120, w / 2, 142); g.quadraticCurveTo(w / 2 - 58, 120, w / 2, 46); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = WHITE; fit(g, 'ΑΙΓΛΗ', w / 2, 204, 68, 260); [['95', '1.789'], ['100', '1.964'], ['D', '1.598']].forEach(([a, b], k) => { const y = 268 + k * 134; g.fillStyle = ['#2f8f4f', '#c23a34', '#2a2d32'][k]; g.fillRect(20, y, 84, 112); g.fillStyle = '#17181a'; g.fillRect(112, y, w - 132, 112); g.fillStyle = WHITE; fit(g, a, 62, y + 58, 52, 74); g.fillStyle = '#ffd24a'; fit(g, b, 198, y + 58, 62, 158); }); });
  return { arrow, map, chevrons, splits, stop, prior, words, town, prices, cafe: () => words('cafe', 704, 96, [['ΚΑΦΕΝΕΙΟΝ  Ο ΠΛΑΤΑΝΟΣ', 352, 51, 60, WHITE]], '#3f6f9c', '#f0e6cf'), brand: () => words('brand', 512, 96, [['ΑΙΓΛΗ', 256, 51, 78, WHITE]], BLUE, WHITE), dispose: () => { for (const m of mats.values()) { m.map?.dispose(); m.dispose(); } } };
}

// A plate on round posts: (x, y, z) its middle, looking along yaw.
const tools = (K, addSign) => {
  const on = (x, z, yaw, u, d = 0) => [x + Math.cos(yaw) * u + Math.sin(yaw) * d, z - Math.sin(yaw) * u + Math.cos(yaw) * d];
  const post = (x, z, y0, y1, r = 0.04, hex = 0xa3a8a8) => K.at(x, z, () => K.tube([[x, y0 - 0.35, z, r], [x, y1, z, r], [x, y1 + 0.02, z, r * 0.5]], 6, hex));
  const plate = (mat, w, h, x, y, z, yaw) => { K.at(x, z, () => K.box(x, y, z, yaw, w, h, 0.03, 0x9ea3a3)); addSign(mat, w - 0.01, h - 0.01, x + Math.sin(yaw) * 0.022, y, z + Math.cos(yaw) * 0.022, yaw); };
  // a plate that isn't square: its back follows its outline (m, round its middle)
  const cut = (mat, w, h, x, y, z, yaw, L) => { K.at(x, z, () => { const P = (u, v) => { const [a, b] = on(x, z, yaw, u); return [a, y + v, b]; }, c = P(0, 0); for (let k = 0; k < L.length; k++) { const a = P(...L[k]), b = P(...L[(k + 1) % L.length]); K.quad(c, a, b, b, 0x9ea3a3); } }); addSign(mat, w, h, x + Math.sin(yaw) * 0.012, y, z + Math.cos(yaw) * 0.012, yaw); };
  const stack = (S, L, x, y, z, yaw, w = 2.35) => { const h = (w * 176) / 720, e = 0.05, low = y + 2.2, top = low + L.length * (h + e); for (const u of [-w * 0.3, w * 0.3]) { const [a, b] = on(x, z, yaw, u, -0.05); post(a, b, y, top + 0.05); } L.forEach(([k, dir], q) => { const Y = top - h / 2 - q * (h + e), p = w / 2, t = (78 / 720) * w, O = dir ? [[-p * dir, h / 2], [(p - t) * dir, h / 2], [p * dir, 0], [(p - t) * dir, -h / 2], [-p * dir, -h / 2]] : [[-p, h / 2], [p, h / 2], [p, -h / 2], [-p, -h / 2]]; cut(S.arrow(k, dir), w, h, x, Y, z, yaw, dir < 0 ? O.slice().reverse() : O); }); };
  return { on, post, plate, cut, stack };
};
const OCT = (r) => Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 - (k * Math.PI) / 4; return [Math.cos(a) * r, Math.sin(a) * r]; }), TRI = [[0, 0.4], [0.4, -0.29], [-0.4, -0.29]], DIA = (r) => [[0, r], [r, 0], [0, -r], [-r, 0]];
// A dry wall in courses between two points on level ground.
function dryWall(K, p, q, seed, hash, key, high = 3) { for (let k = 0; k < 2; k++) for (let r = 0; r <= high; r++) { const h = (n) => hash(key, seed * 2 + k, n * 7 + r + 400), t = (k + 0.5 + 0.12 * (r & 1)) / 2, x = mix(p[0], q[0], t), z = mix(p[2], q[2], t), l = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = Math.atan2(q[0] - p[0], q[2] - p[2]) + Math.PI / 2, tp = r === high; K.at(x, z, () => K.box(x, 0.12 + r * 0.22, z, yaw, l / 2 + 0.03, tp ? 0.14 + 0.08 * h(3) : 0.23, 0.5 - 0.04 * r + (tp ? 0.1 : 0), C(pick(tp ? CAPS : DRY, h(0)), 0.95 + 0.1 * h(1)).getHex(), tp ? 0 : 0.02 * (h(2) - 0.5))); } }

export function greekFork({ S, path, DS, HALF, VAL, MTN, inner, at, P, hash, key, signs }) {
  const ground = (f, i, n, t) => C(pick(i < f.nose + 3 ? GRAVEL : n & 1 && t > 0.25 && t < 0.75 ? STRAW : hash(key, i >> 2, n + 60) < 0.3 ? EARTH : STRAW, hash(key, i, n + 40)), 0.95 + 0.1 * hash(key, i * 3, n + 90));
  function detail(f, i0, i1, { K, addSign, tree, limit, heightAt, closed, yawAt, shrine }) {
    const T = tools(K, addSign), h = (q, k = 0) => hash(key, f.F * 7 + q, k + 300), L = f.kinds[1] ?? null, R = f.kinds[0] ?? null, own = (i) => i >= i0 && i < i1, tip = f.nose;
    const beside = (i, side, out) => { const off = limit(i, side) + out, p = S(i), x = p.x + Math.cos(p.h) * off * side * VAL, z = p.z - Math.sin(p.h) * off * side * VAL; return [x, Math.min(0.1, heightAt(i, side, off)), z, yawAt(i) + Math.PI]; };
    for (const i of [f.F - 26, f.F - 74]) if (own(i)) { const [x, y, z, yaw] = beside(i, VAL, 1.5), w = 2.5, hh = 1.69; for (const u of [-0.8, 0.8]) { const [a, b] = T.on(x, z, yaw, u, -0.06); T.post(a, b, y, y + 2.2 + hh); } T.plate(signs.map(L, R), w, hh, x, y + 2.2 + hh / 2, z, yaw); }
    if (own(f.F - 50)) { const [x, y, z, yaw] = beside(f.F - 50, VAL, 0.8); T.post(x, z, y, y + 2.6); const [a, b] = T.on(x, z, yaw, 0, 0.045); T.cut(signs.splits(), 0.95, 0.95, a, y + 2.3, b, yaw, TRI); }
    if (own(tip - 4)) { const [x, y, z] = beside(tip - 4, MTN, 0.9); K.mirror(x, y, z, [Math.PI * 0.38, Math.PI * 0.62], (q) => h(8, q), 0); }
    const mid = (i, t = 0.5) => at(f, i, t);
    // the nose: a yellow kerb round its first metres, the double chevron; then the stack of boards
    const edge = (i, w) => { const W = inner(f, i) - HALF; return at(f, i, clamp(w ? 1 - 0.32 / W : 0.32 / W, 0.05, 0.95)); };
    if (own(tip)) { const a = edge(tip, 0), b = edge(tip, 1), ring = Array.from({ length: 7 }, (_, q) => { const t = (q / 6) * Math.PI; return [mix(a[0], b[0], (1 - Math.cos(t)) / 2), 0, mix(a[2], b[2], (1 - Math.cos(t)) / 2) - Math.sin(t) * 0.75]; }); const run = [edge(tip + 2, 0), edge(tip + 1, 0), ...ring, edge(tip + 1, 1), edge(tip + 2, 1)]; for (let k = 0; k + 1 < run.length; k++) { const p = run[k], q = run[k + 1], worn = k > 2 && k < 7; K.at(p[0], p[2], () => K.box((p[0] + q[0]) / 2, 0.06, (p[2] + q[2]) / 2, Math.atan2(q[0] - p[0], q[2] - p[2]) + Math.PI / 2, Math.hypot(q[0] - p[0], q[2] - p[2]) + 0.06, 0.16, 0.22, worn && h(5, k) < 0.6 ? 0xb9ad8c : h(6, k) < 0.25 ? 0xcfa940 : 0xf0c23a)); } }
    if (own(tip + 1)) { const [x, y, z] = mid(tip + 1); for (const u of [-0.45, 0.45]) { const [a, b] = T.on(x, z, Math.PI, u, -0.05); T.post(a, b, y, y + 1.15); } T.plate(signs.chevrons(), 1.45, 0.58, x, y + 0.88, z, Math.PI); }
    if (own(tip + 5)) { const [x, y, z] = mid(tip + 5); T.stack(signs, [[R, 1], [L, -1]], x, y, z, Math.PI); }
    // dry walls down both sides, from where the boards stand
    const off = (i, w) => { const W = inner(f, i) - HALF, p = at(f, i, clamp((w ? W - 1.0 : 1.0) / W, 0.02, 0.98)); return [p[0], 0, p[2]]; };
    for (const w of [0, 1]) for (let i = Math.max(i0, tip + 3); i < Math.min(i1, f.a); i++) dryWall(K, off(i, w), off(i + 1, w), i * 2 + w, hash, key, i < tip + 8 ? 1 : 3);
    // one great olive in a ring of stones; a shrine by it; olives in rows up the bank behind, low scrub between
    let great = null; for (let i = tip + 9; i < f.a - 4; i++) if (inner(f, i) - HALF > 7.2) { great = i; break; }
    if (great !== null && own(great)) { const [x, y, z] = mid(great); tree('olive', h(20), x, y - 0.15, z, h(21) * 6.28, 1.22, 1.16, SILVER[2]); for (let q = 0; q < 13; q++) { const a = (q / 13) * 6.283, r = 1.9 + 0.2 * h(22, q), s = 0.34 + 0.16 * h(23, q); K.at(x, z, () => K.box(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r, -a + 0.5 * (h(24, q) - 0.5), s * 0.8, 0.42, s * 1.3, pick(DRY, h(25, q)), 0.1 * (h(26, q) - 0.5))); } }
    if (own(tip + 8)) { const [x, y, z] = mid(tip + 8, 0.3); shrine?.(K, [x, y, z], Math.PI, Math.floor(h(27) * 1e6)); }
    for (let i = Math.max(i0, tip + 5); i < Math.min(i1, f.a - 3); i++) { const W = inner(f, i) - HALF; if (W < 4.4) continue;
      for (let k = 0; k < 2; k++) if (h(50 + k, i) < 0.3) { const [x, y, z] = at(f, i, clamp((1.9 + (W - 3.8) * h(60 + k, i)) / W, 1.8 / W, 1 - 1.8 / W)), r = 0.3 + 0.35 * h(70 + k, i); if (great !== null && Math.abs(i - great) < 3) continue; tree('dome', h(71 + k, i), x, y - 0.1, z, h(80 + k, i) * 6.28, r, r * 0.9, pick([0x9a9a6c, 0x8b925f, 0xa8a578], h(81 + k, i))); }
      if ((great === null || i > great + 4) && W > 7.4 && (i - tip) % 4 === 0) for (let k = 0; k * 6.4 < W - 6.6; k++) { const [x, y, z] = at(f, i, clamp((3.4 + k * 6.4 + h(100 + k, i)) / W, 3.2 / W, 1 - 3.2 / W)), s = 0.7 + 0.25 * h(112 + k, i); tree(pick(['olivePruned', 'oliveOpen', 'olivePruned', 'oliveYoung'], h(111 + k, i)), h(110 + k, i), x, y - 0.12, z, h(113 + k, i) * 6.28, s, s, pick(SILVER, h(114 + k, i))); } }
    return T;
  }
  return { ground, detail };
}

export function greekCrossing({ DS, HALF, R, CC, VAL, MTN, PT, LANE, P, on, arc, plot, mid, arm, isMajor, leads, beside, left, hash, key, signs, line, major, J }) {
  const ST = 29.7; // (the filling station's middle, m ahead of the junction's: its near lane is the one a car may cut through, LANE)
  const half = (f, v, s = 1) => { const q = v / DS, n = Math.floor(q); return mix(plot(f, f.X + s * n), plot(f, f.X + s * (n + 1)), q - n); };
  // ---- the ground of the two plots ----
  const hue = (f, i, k) => { const v = (i - f.X) * DS, u = k % 20; return C(pick(v > 0 ? (v < 46 ? GRAVEL : STRAW) : hash(key, (i >> 1) + 9, u + 30) < 0.45 ? EARTH : STRAW, hash(key, i, k + 40)), 0.95 + 0.1 * hash(key, i * 3, k + 90)); };
  function ground(f, land) { // the station's concrete in slabs, out to both roads where its lane is
    const V = [22.6, LANE[0] - 0.5, 27.3, 29.4, 31.3, 34, 37, 40, 43.5], N = 10; for (let q = 0; q + 1 < V.length; q++) for (let k = 0; k < N; k++) { const wide = (v) => (V[q] >= LANE[0] - 0.6 && V[q + 1] <= LANE[1] ? half(f, v) + 0.06 : Math.min(half(f, v) - 1.9, 15)), t = (n, v) => P(f, (-1 + (2 * n) / N) * wide(v), v, 0.052), a = V[q], b = V[q + 1]; land.quad(t(k, a), t(k, b), t(k + 1, b), t(k + 1, a), C(pick(APRON, hash(key, f.X + k, 800 + q)), 0.97 + 0.06 * hash(key, f.X + k, 820 + q))); } }
  // ---- the lines: the lesser road stops ----
  const SLOPED = { S: [[0.9, 1], [0.1, 1], [0.1, 0.52], [0.9, 0.52], [0.9, 0], [0.1, 0]], O: [[0.1, 0], [0.1, 1], [0.9, 1], [0.9, 0], [0.1, 0]], P: [[0.1, 0], [0.1, 1], [0.9, 1], [0.9, 0.46], [0.1, 0.46]] };
  function lines(f, road, worn, far = 10.9) {
    for (const w of [0, 1]) for (const ahead of [false, true]) { const n = w * 2 + (ahead ? 1 : 0), at = (m, o) => on(f, w, ahead, m, o), into = ahead ? -1 : 1, mine = (o) => o * into;
      if (isMajor(f, w, ahead)) { for (let k = 0; k < 2; k++) line(road, at(11.4 + k * 6, 0), at(14.4 + k * 6, 0), 0.12, worn(250 + n * 3 + k)); continue; }
      line(road, at(far, mine(0.62)), at(far, mine(HALF - 0.34)), 0.5, worn(190 + n));
      const L = (x0, a, b, k) => { const q = (p) => at(far + 1.5 + 2.9 * (1 - p[1]), mine(3.95 - x0 - p[0] * 0.6)), A = q(a), B = q(b); line(road, A, B, Math.abs(a[1] - b[1]) < 0.01 ? 0.28 : 0.11, worn(300 + n * 20 + k)); };
      let k = 0; for (const [x0, c] of [[0, 'S'], [1.6, 'O'], [2.4, 'P']]) for (let q = 0; q + 1 < SLOPED[c].length; q++) L(x0, SLOPED[c][q], SLOPED[c][q + 1], k++); L(0.8, [0.05, 1], [0.95, 1], k++); L(0.8, [0.5, 0], [0.5, 1], k++);
      // a painted drop in the middle, its thick end toward the junction
      const W = (m) => 0.5 * Math.min(1, (20.5 - m) / 7), ms = [11.4, 13.5, 16, 18.4, 20.5]; for (let q = 0; q + 1 < ms.length; q++) for (const s of [-1, 1]) line(road, at(ms[q], s * W(ms[q])), at(ms[q + 1], s * W(ms[q + 1])), 0.12, worn(360 + n * 10 + q)); line(road, at(11.4, -0.5), at(11.4, 0.5), 0.12, worn(372 + n)); for (const m of [12.5, 14.1, 15.7, 17.2]) line(road, at(m, -W(m)), at(m - 0.9 * W(m) * 2, W(m)), 0.3, worn(380 + n * 5 + m)); }
    const s = major(f) === 0 ? 1 : -1, a = (m, o) => P(f, (s * m - o) / Math.SQRT2, (m + s * o) / Math.SQRT2, 0.028); for (const m of [-7.5, -1.5, 4.5]) line(road, a(m, 0), a(m + 3, 0), 0.12, worn(260 + m)); for (const o of [-1, 1]) for (let m = -8.2; m < 7.5; m += 3) line(road, a(m, o * (HALF - 0.245)), a(m + 1.5, o * (HALF - 0.245)), 0.25, worn(270 + m + o * 20)); // (its middle goes on through; its edge in long dashes across both mouths)
  }

  // ---- what stands there ----
  function dress(f, { ED, elia, K, addSign, grove, shut, bars }) {
    const T = tools(K, addSign), W = oliveWorks(ED, elia), h = (q, k = 0) => hash(key, f.X * 7 + q, k + 300), Y = (v) => elia.roadY(f.X + Math.round(v / DS)), S = (u, v, n, more) => { const [x, , z] = P(f, u, v, 0), l = Math.hypot(...n); n = [n[0] / l, n[1] / l]; return { x, z, Y: Y(v), n, t: [n[1], -n[0]], ...more }; }, all = (G) => { for (const _ of G); }, sortOf = (i) => [i, hash(key, f.X + i, 77)];
    if (shut) bars(f, K);
    // ahead: the filling station; its words; three cypresses and olives over the wall behind
    const st = S(0, ST, [0, -1], { half: half(f, ST + 14.4) - 1.9, totem: [0, 11.6] }); W.station(st);
    { const [x, , z] = P(f, 0, ST - 11.6, 0); for (const s of [-1, 1]) addSign(signs.prices(), 1.5, 3.4, x, 0.05 + 3.9, z + s * 0.155, s > 0 ? 0 : Math.PI); const b = P(f, 0, ST - 2.47, 0); addSign(signs.brand(), 2.9, 0.54, b[0], 0.05 + 5.09, b[2] - 0.02, Math.PI); }
    for (const [u, v, q] of [[-11, 47.5, 0], [-8.6, 48.4, 1], [12, 47.8, 2]]) { const [x, , z] = P(f, u, v, 0); grove.put('cypress', h(11, q), x, -0.1, z, q, 0.62 + 0.14 * h(12, q), 0.66 + 0.16 * h(12, q), 0x3f5f44); }
    // the walls: dry stone along every arm, a white pipe rail round the corners where one looks across
    const pipe = (L) => L.forEach((p, k) => { K.at(p[0], p[2], () => K.tube([[p[0], -0.2, p[2], 0.05], [p[0], 0.84, p[2], 0.05], [p[0], 0.87, p[2], 0.03]], 6, 0xf4f2ea)); if (k) for (const y of [0.42, 0.78]) K.at(p[0], p[2], () => K.tube([[L[k - 1][0], y, L[k - 1][2], 0.032], [p[0], y, p[2], 0.032]], 5, y > 0.6 ? 0x4f86b0 : 0xf4f2ea)); });
    const wall = (L) => { if (L.length > 1) for (let k = 0; k + 1 < L.length; k++) all(W.plotWall([[L[k][0], L[k][2]], [L[k + 1][0], L[k + 1][2]]], Y((L[k][2] + L[k + 1][2]) / 2 - mid(f).z))); };
    const bus = { w: major(f) === 0 ? 0 : 1, m: 25 }, ends = [[], [], [], []], far = (w, p, ahead) => Math.hypot(p[0] - mid(f).x, p[2] - mid(f).z);
    for (const w of [0, 1]) for (const ahead of [false, true]) for (const s of [-1, 1]) { const inner = s === (w ? MTN : VAL), corner = inner ? (ahead ? 1 : 3) : w ? 0 : 2; let L = [], first = true; const end = (kind) => { if (L.length) (kind === 'pipe' ? pipe : wall)(L); L = []; };
      for (let i = f.X + (ahead ? 5 : -5); ahead ? i <= f.a - 1 : i > f.b0; i += ahead ? 1 : -1) { const p = PT[w](i, s * (HALF + 1.3), 0), v = Math.abs(p[2] - mid(f).z), m = far(w, p); if (first) { ends[corner].push(p); first = false; }
        if (inner && ahead) { if (v > LANE[0] - 1 && v < LANE[1] + 0.8) { end('pipe'); continue; } L.push(p); continue; } // (the rail is round the tip only; past the lane it is a wall again: below)
        if (inner && w === bus.w && Math.abs(m - bus.m) < 2.6) { end(); continue; } L.push(p); }
      end(); }
    for (let k = 0; k < 4; k++) { const near = (p) => ends[k].reduce((a, e) => (Math.hypot(e[0] - p[0], e[2] - p[2]) < Math.hypot(a[0] - p[0], a[2] - p[2]) ? e : a)), A = arc(f, k, R - 1.3, 8, 0), L = [near(A[0]), ...A, near(A.at(-1))]; if (k === 0 || k === 3) wall(L); else pipe(L); }
    // behind: an old grove on red earth, its crates by the wall; the bus stop's shelter in a gap of the wall, a shrine beside it
    for (let r = 0; r < 6; r++) for (let c = -3; c <= 3; c++) { const v = 17.5 + r * 7.4 + 1.6 * (h(30 + r, c) - 0.5), u = c * 7.8 + (r & 1 ? 3.9 : 0) + 1.6 * (h(40 + r, c) - 0.5); if (v > (f.X - f.b0) * DS - 8 || Math.abs(u) > half(f, v, -1) - 4.4) continue; const [x, , z] = P(f, u, -v, 0), o = on(f, bus.w, false, bus.m, (bus.w ? MTN : VAL) * (HALF + 3), 0); if (Math.hypot(x - o[0], z - o[2]) < 5.5) continue; const s = 0.84 + 0.26 * h(50 + r, c); grove.put(pick(['olive', 'olivePruned', 'oliveOpen'], h(60 + r, c)), h(70 + r, c), x, -0.1, z, h(80 + r, c) * 6.28, s, s, pick(SILVER, h(90 + r, c))); if (h(95 + r, c) < 0.3) { W.crates(S(u + 1.6, -v + 1.2, [0.4, 1]), r + c + 9); } }
    { const s = bus.w ? MTN : VAL, p = on(f, bus.w, false, bus.m, s * (HALF + 3.0), 0), q = on(f, bus.w, false, bus.m, 0, 0), n = [q[0] - p[0], q[2] - p[2]]; W.shelter(S(p[0] - mid(f).x, p[2] - mid(f).z, n)); for (const e of [-1, 1]) { const b = on(f, bus.w, false, bus.m + e * 2, s * (HALF + 1.25), 0); K.at(b[0], b[2], () => K.tube([[b[0], -0.2, b[2], 0.13], [b[0], 0.62, b[2], 0.12], [b[0], 0.66, b[2], 0.05]], 8, (k) => (k === 1 ? 0x4f86b0 : 0xf4f2ea))); } const g = on(f, bus.w, false, bus.m + 7, s * (HALF + 2.3), 0); W.shrine(S(g[0] - mid(f).x, g[2] - mid(f).z, n)); }
    // by the sea: nothing but a handful of hand-painted boards on one frame
    { const u = CC - R + 4.2, [x, , z] = P(f, u, 3.4, 0), yaw = -Math.PI / 2; for (const e of [-0.95, 0.95]) { const [a, b] = T.on(x, z, yaw, e, -0.05); T.post(a, b, 0, 2.5, 0.045, 0x8a6a50); } [['rooms', 'ROOMS', '#3f7a70', WHITE], ['tav', 'ΤΑΒΕΡΝΑ', '#f4efe2', '#a8392e'], ['honey', 'ΜΕΛΙ', '#f4c33c', '#3a2a18'], ['oil', 'ΛΑΔΙ', '#6f8a4a', WHITE]].forEach(([id, t, bg, c], k) => { const [a, b] = T.on(x, z, yaw, k & 1 ? 0.52 : -0.52); T.plate(signs.words(id, 320, 150, [[t, 160, 80, 82, c]], bg, '#efe6d2'), 0.98, 0.46, a, 2.14 - (k >> 1) * 0.52, b, yaw); }); }
    // every way in: three boards on two posts (straight on, right, left); the lesser road's octagon, the greater one's yellow diamond
    for (const w of [0, 1]) for (const ahead of [false, true]) { const [l, a, r] = leads(f, w, ahead); { const { p: [x, , z], out } = beside(f, w, ahead, 48, left(ahead) * (HALF + 2.6)); T.stack(signs, [[a, 0], [r, 1], [l, -1]], x, 0, z, out, 2.6); }
      const less = !isMajor(f, w, ahead), { p: [x, , z], out } = beside(f, w, ahead, less ? 13.6 : 30, left(ahead) * (HALF + 0.85)), [a2, b2] = T.on(x, z, out, 0, 0.045); T.post(x, z, 0, 2.75); if (less) T.cut(signs.stop(), 0.9, 0.9, a2, 2.45, b2, out, OCT(0.44)); else T.cut(signs.prior(), 0.84, 0.84, a2, 2.45, b2, out, DIA(0.4)); }
    // olives where the plots run on to the mouths, so that neither pair shows from the junction at once
    for (const s of [-1, 1]) for (let k = 0; k < 13; k++) { const v = 55 + 4.4 * Math.floor(k / 3) + 2 * h(120 + k, s), u = (-1 + (k % 3)) * 10.5 + 5 * (h(140 + k, s) - 0.5), q = 0.9 + 0.3 * h(160 + k, s); if (v > (f.a - f.X) * DS - 6) continue; const [x, , z] = P(f, u, s * v, 0), tall = h(180 + k, s) < 0.3; grove.put(tall ? 'oliveTall' : 'olive', h(190 + k, s), x, -0.1, z, h(200 + k, s) * 6.28, q * (tall ? 0.75 : 1), q * (tall ? 0.75 : 1), pick(SILVER, h(210 + k, s))); }
  }
  // The lamp on its wooden pole at the behind plot's tip, over the junction: [x, y, z, way it leans, 'wood'].
  const lamp = (f) => { const [x, , z] = P(f, 1.7, -(CC - R + 3.3), 0); return [x, 0.3, z, -0.35, 0.94, 'wood']; };
  return { ground, hue, lines, dress, lamp, signs };
}

// The words on things in the olive hills themselves: the café's name, the village's board.
export function oliveSigns(i0, i1, { elia, addSign, signs }) {
  for (const P of elia.near(i0, i1)) { const V = elia.things(P), put = (s, mat, w, h, u, v, d) => { const y = elia.drop(s.Y, s.z); addSign(mat, w, h, s.x + s.t[0] * u + s.n[0] * d, y + v, s.z + s.t[1] * u + s.n[1] * d, Math.atan2(s.n[0], s.n[1])); }, here = (e) => e && e.X >= i0 && e.X < i1;
    if (here(V.cafe)) put(V.cafe, signs.cafe(), 4.3, 0.56, 0, 3.18, V.cafe.D / 2 + 0.11); if (here(V.board)) put(V.board, signs.town(), 1.72, 0.94, 0, 1.86, 0.06); }
}
