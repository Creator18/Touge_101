import * as THREE from 'three';
import { straw } from './coast.js';
import { Cache } from './memory.js';

// What every place in Greece shares (design/zones/greece-skyline.md): the hill behind in pale limestone, dust-coloured scrub and dark
// lentisk, and what stands at the roadside: the little shrines, blue boards in two scripts, warning signs with a yellow ground.
//
//   const hellas = createHellas({ …, on: (i) => 0 … 1, taken: (i, side, o) => is that spot someone else's? });
//   hellas.paint([x, y, z], flat, id) → colour    the hill's (moor.js's net)
//   hellas.scrub(i0, i1) → { pos, rgb }           its bushes, from the verge's end to the ridge
//   hellas.site(k)                                what stands in slot k of the road: { kind, i, side, o, … } or null
//   hellas.dress(i0, i1, { K, addSign, glow })    draws them; glow: boxes lit at night
//   hellas.shrine(K, glow, [x, y, z], yaw, n)     one shrine, its door looking along yaw (the zones may set their own)
// All from hash(), no rand().

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const LIMESTONE = [0xbcb09a, 0xaea18b, 0xc9bea8, 0xa09480, 0xb7a68c], RUST = [0xc08a63, 0xb47d58], PHRYGANA = [0x929068, 0x9f9a70, 0x868660, 0xaaa27a], STRAW = [0xc9b784, 0xbeab78, 0xd4c494], LENTISK = [0x56683c, 0x4b5c35, 0x627544, 0x6d7d4a], SOIL = [0xbd9a74, 0xc8a681, 0xb18d68];
const CUSHION = [0x8d8a52, 0x9a9459, 0x7f7f4b, 0xa79c63], WHITE = 0xf6f2e8, SLOT = 110;
const PAINT = [0x3f74c4, 0x4a8fb8, 0xf2eee2, 0x6f9c86, 0xb9c0c2];

// [Greek, Latin]: plain names for places, as boards spell them
export const PLACES = [['Πύργος', 'Pyrgos'], ['Λιμάνι', 'Limani'], ['Άγιος Νικόλαος', 'Agios Nikolaos'], ['Παλαιόκαστρο', 'Palaiokastro'], ['Μύλοι', 'Myloi'], ['Κάμπος', 'Kampos'], ['Ελαιώνας', 'Elaionas'], ['Ακρωτήρι', 'Akrotiri'], ['Μαύρη Άμμος', 'Mavri Ammos'], ['Πηγάδια', 'Pigadia']];

export function createHellas({ S, DS, VAL, MTN, on, moor, limit, heightAt, pt, tunnelNear, ravine, hash, ch, toon, canvasSign, taken = () => false }) {
  const n2 = (name, x, y, sx, sy) => { const c = ch(name), u = x / sx, v = y / sy, a = Math.floor(u), b = Math.floor(v), s = ease(0, 1, u - a), t = ease(0, 1, v - b); return mix(mix(hash(c, a, b), hash(c, a + 1, b), s), mix(hash(c, a, b + 1), hash(c, a + 1, b + 1), s), t) * 2 - 1; };
  const tint = (L, a, b, by = 0.06) => new THREE.Color(L[Math.floor(hash(ch('greekHue'), a, b) * L.length)]).multiplyScalar(1 - by / 2 + by * hash(ch('greekTone'), a, b));
  const field = (L, name, x, z, s, id) => tint(L, id, 10, 0.05).lerp(new THREE.Color(L[Math.floor(clamp(0.5 + 0.65 * n2(name, x, z, s, s), 0, 0.99) * L.length)]), 0.65);

  // ---- the hill ---- ribs of pale rock in level beds, scrub in drifts, straw between; now and then a rusty stain down the rock
  function rock(x, Y, z, id) { const bed = Math.floor((Y + 1.6 * n2('greekBed', x + z, Y, 26, 14)) / 3.4), r = hash(ch('greekBeds'), bed); const k = field(LIMESTONE, 'greekRock', x + z * 0.6, Y * 1.5, 12, id), w = ease(0.5, 0.85, n2('greekRust', x + z * 0.8, Y, 20, 60)); return (w > 0 ? k.lerp(field(RUST, 'greekRust2', x, z, 20, id), 0.4 * w) : k).multiplyScalar(0.94 + 0.12 * r); }
  function paint(p, flat, id) {
    const [x, y, z] = p; if (flat < 0.5 + 0.2 * n2('greekBare', x, z, 44, 44)) return rock(x, y, z, id);
    const v = n2('greekScrub', x, z, 38, 30) + 0.35 * n2('greekScrub2', x, z, 11, 11); return v > 0.42 ? field(LENTISK, 'greekDark', x, z, 24, id).lerp(field(PHRYGANA, 'greekDust', x, z, 26, id), 0.55) : v > -0.3 ? field(PHRYGANA, 'greekDust', x, z, 26, id) : v > -0.62 ? straw(field(STRAW, 'greekStraw', x, z, 22, id)) : v > -0.8 ? field(SOIL, 'greekSoil', x, z, 16, id) : rock(x, y, z, id);
  }
  // Its bushes: low cushions of thorn, and dark lentisk taller than a man; none on bare rock.
  function scrub(i0, i1) {
    if (!(on(i0) > 0.5) && !(on(i1) > 0.5)) return null; const pos = [], rgb = [], C = new THREE.Color(); let row = 0;
    for (let d = 8; d < 560; row++) { const gap = d < 150 ? 7.5 : d < 270 ? 11 : 17, N = Math.round(((i1 - i0) * DS) / gap);
      for (let n = 0; n < N; n++) { const h = (q) => hash(ch('greekBush'), Math.round(i0 / (i1 - i0)) * 128 + n, row * 12 + q), i = i0 + ((n + 0.5 + 0.85 * (h(0) - 0.5)) / N) * (i1 - i0), e = d + (h(1) - 0.5) * gap * 0.85, k = Math.floor(i); if (on(k) <= 0.5 || !moor.hill(k) || (S(k).tun >= 0 && e < 14) || (e < 150 && ravine(k) > 0) || taken(k, MTN, e + 20)) continue;
        const p = moor.at(i, e), v = n2('greekScrub', p[0], p[2], 38, 30) + 0.35 * n2('greekScrub2', p[0], p[2], 11, 11); if (h(2) > ease(-0.55, 0.5, v) * 0.8) continue; const a = moor.at(i, e + 5), b = moor.at(i + 2.5, e), gx = (a[1] - p[1]) / 5, gz = (b[1] - p[1]) / 5; if (Math.hypot(gx, gz) > 1.15) continue;
        const dark = h(3) < ease(-0.1, 0.7, v), r = gap * (dark ? 0.2 + 0.16 * h(4) : 0.11 + 0.1 * h(4)), H = r * (dark ? 1 + 0.5 * h(5) : 0.75 + 0.25 * h(5)), s = d < 270 ? 7 : 5, t = h(6) * 6.28, ring = (f, y) => Array.from({ length: s }, (_, q) => { const g = t + (q / s) * 6.283, w = r * f * (0.86 + 0.28 * h(7 + (q % 4))); return [p[0] + Math.cos(g) * w, p[1] + y + (q & 1 ? 0.07 : -0.07) * r, p[2] + Math.sin(g) * w]; }), A = ring(0.86, -0.35 * r), B = ring(1, H * 0.38), D = ring(0.55, H * 0.86), top = [p[0], p[1] + H, p[2]]; C.set((dark ? LENTISK : CUSHION)[Math.floor(h(11) * 4)]);
        const put = (m, ...T) => { for (const w of T) pos.push(w[0], w[1], w[2]); for (let q = 0; q < 3; q++) rgb.push(C.r * m, C.g * m, C.b * m); };
        for (let q = 0; q < s; q++) { const j = (q + 1) % s, m = 1.08 - 0.1 * (q % 3); put(m * 0.72, A[q], B[q], B[j]); put(m * 0.72, A[q], B[j], A[j]); put(m, B[q], D[q], B[j]); put(m * 0.95, D[q], D[j], B[j]); put(m * 1.14, D[q], top, D[j]); } }
      d += gap * 0.85; }
    return pos.length ? { pos, rgb } : null;
  }

  // ---- what stands by the road ----
  const memo = (f, M = new Cache()) => (k) => { let v = M.get(k); if (v === undefined) M.set(k, v = f(k)); return v; };
  const free = (i, side, o) => on(i) > 0.99 && Math.abs((((i + 9) % 18) + 18) % 18 - 9) > 3 && /* (the power poles': one every 18 samples) */ !tunnelNear(i, 7) && S(i).br < 0 && !(side === VAL && S(i).lay > 0) && ravine(i) < 0.01 && !taken(i, side, o) && Math.abs(heightAt(i, side, limit(i, side) + o)) < 1.1;
  const site = memo((k) => {
    const h = (q) => hash(ch('greekRoadside'), k, q), a = k * SLOT + 8, n = SLOT - 16; let best = a, sharp = 0; for (let i = a; i < a + n; i += 3) if (Math.abs(S(i).k) > sharp) { sharp = Math.abs(S(i).k); best = i; }
    if (sharp > 1 / 90 && h(0) < 0.4) { const out = Math.sign(S(best).k) > 0 ? -1 : 1; for (const side of [out, -out]) for (const q of [0, 4, -4, 8, -8, 12, -12]) if (free(best + q, side, 1.3)) return { kind: 'shrine', i: best + q, side, o: 1.3, n: Math.floor(h(1) * 1e6) }; } // (at the bend, on its outside if there is ground)
    const dir = h(2) < 0.5 ? 1 : -1, side = dir > 0 ? VAL : MTN; // (on the driver's left: the game keeps left)
    if (sharp > 1 / 70) { const i = [32, 36, 28].map((d) => best - dir * d).find((j) => free(j, side, 0.75)); if (i !== undefined) { const turn = Math.sign(S(best).k) * dir; return { kind: h(3) < 0.25 ? 'rocks' : turn > 0 ? 'left' : 'right', i, side, o: 0.75, dir }; } }
    for (let q = 0; q < 8; q++) { const i = a + Math.floor(h(4 + q) * n); if (h(13) < 0.55 && free(i, side, 1.5)) return { kind: 'board', i, side, o: 1.5, dir, n: Math.floor(h(12) * 1e6) }; }
    return null;
  });
  const mats = new Map(), sign = (id, w, h, draw, cut) => { let m = mats.get(id); if (!m) mats.set(id, m = toon({ map: canvasSign(draw, w, h), ...(cut ? { alphaTest: 0.5 } : {}) })); return m; }, FACE = '"Avenir Next", "Trebuchet MS", Arial, sans-serif';
  const fit = (g, t, x, y, px, w) => { let s = px; do g.font = `700 ${s}px ${FACE}`; while (g.measureText(t).width > w && (s -= 2) > 10); g.fillText(t, x, y); };
  const board = (A, B) => sign(`b${A[0]}${A[2]}${B[0]}${B[2]}`, 640, 400, (g, w, h) => { // two places and how far: Greek in yellow, Latin in white
    g.fillStyle = '#f2f4f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4f9e'; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 20); g.fill(); g.textBaseline = 'middle';
    [A, B].forEach(([p, , km], k) => { const y = 64 + k * 180; g.textAlign = 'left'; g.fillStyle = '#f7c71e'; fit(g, PLACES[p][0], 40, y, 80, 430); g.fillStyle = '#f7f8f5'; fit(g, PLACES[p][1], 40, y + 80, 66, 430); g.textAlign = 'right'; g.fillText(String(km), w - 40, y + 40); }); });
  const tri = (kind) => sign(`t${kind}`, 256, 256, (g, w) => {
    const T = (r, c) => { g.fillStyle = g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = 18; g.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3; g[k ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, w * 0.6 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); };
    g.clearRect(0, 0, w, w); T(w * 0.5, '#cf2230'); T(w * 0.34, '#f6c21c'); g.fillStyle = g.strokeStyle = '#17181a'; g.lineCap = 'butt';
    if (kind === 'bumps') { g.beginPath(); g.moveTo(68, 186); g.bezierCurveTo(88, 140, 108, 140, 126, 176); g.lineTo(130, 176); g.bezierCurveTo(148, 140, 168, 140, 188, 186); g.closePath(); g.fill(); }
    else if (kind === 'rocks') { g.beginPath(); g.moveTo(84, 196); g.lineTo(84, 128); g.lineTo(104, 112); g.lineTo(112, 140); g.lineTo(126, 152); g.lineTo(134, 196); g.closePath(); g.fill(); for (const [x, y, r] of [[146, 138, 9], [160, 166, 11], [150, 190, 8], [176, 192, 7]]) { g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(x + Math.cos(q * 1.05 + r) * r, y + Math.sin(q * 1.05 + r) * r); g.fill(); } }
    else { g.save(); if (kind === 'right') { g.translate(w, 0); g.scale(-1, 1); } g.lineWidth = 17; g.beginPath(); g.moveTo(146, 200); g.lineTo(146, 168); g.quadraticCurveTo(146, 142, 118, 134); g.stroke(); g.beginPath(); g.moveTo(88, 122); g.lineTo(126, 108); g.lineTo(116, 152); g.closePath(); g.fill(); g.restore(); }
  }, true);

  // A shrine: a church no bigger than a letterbox, on legs, on a post or on a whitewashed pillar; a glass door, a lamp behind it, a cross on top.
  function shrine(K, glow, [x, y, z], yaw, n) {
    const h = (q) => hash(ch('greekShrine'), n, q), kind = h(0) < 0.3 ? 'legs' : h(0) < 0.48 ? 'post' : h(0) < 0.62 ? 'niche' : 'pillar', body = kind === 'pillar' ? WHITE : PAINT[Math.floor(h(1) * PAINT.length)], trim = kind === 'pillar' ? [0x3f74c4, 0xb5563c, WHITE][Math.floor(h(2) * 3)] : body === PAINT[2] ? 0x3f74c4 : WHITE;
    const W = kind === 'pillar' ? 0.5 + 0.12 * h(3) : 0.38 + 0.08 * h(3), D = W * (0.85 + 0.25 * h(4)), B = W * (1 + 0.15 * h(5)), Y = kind === 'pillar' ? 0.78 + 0.2 * h(6) : 0.95 + 0.25 * h(6), lean = kind === 'pillar' ? 0 : (h(7) - 0.5) * 0.09, f = K.frame(x, y, z, yaw, lean);
    const box = (u, v, w, a, b, c, hex, k = 1) => { const q = (i, j, l) => f(u + (i * a) / 2, v + (j * b) / 2, w + (l * c) / 2); K.quad(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1), hex, k); K.quad(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1), hex, k); K.quad(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), hex, k * 1.05); K.quad(q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1), hex, k * 0.8); K.quad(q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), hex, k * 0.92); K.quad(q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1), hex, k * 0.92); };
    const arch = (w, v0, v1, d, hex) => { const m = 6, c = v1 - w; K.quad(f(-w, v0, d), f(w, v0, d), f(w, c, d), f(-w, c, d), hex); for (let q = 0; q < m; q++) { const a = (q / m) * Math.PI, b = ((q + 1) / m) * Math.PI, M = f(0, c, d); K.quad(M, f(Math.cos(a) * w, c + Math.sin(a) * w, d), f(Math.cos(b) * w, c + Math.sin(b) * w, d), M, hex); } }; // (a round-headed opening, from v0 up to v1)
    if (kind === 'niche') { // a whitewashed slab with a round head, as high as a child, a blue door with a pane in it
      const w = 0.29, H = 1.18 + 0.2 * h(3), d = 0.21, c = H - w, m = 8, rim = [[-w, -0.25], [w, -0.25], ...Array.from({ length: m + 1 }, (_, q) => [Math.cos((q / m) * Math.PI) * w, c + Math.sin((q / m) * Math.PI) * w])], blue = [0x3f74c4, 0x2f6aa8, 0x5f9a8a][Math.floor(h(2) * 3)];
      K.at(x, z, () => { for (const sd of [1, -1]) for (let q = 1; q < rim.length - 1; q++) { const T = [rim[0], rim[q], rim[q + 1]].map(([u, v]) => f(u, v, sd * d)); if (sd < 0) T.reverse(); K.quad(T[0], T[1], T[2], T[2], WHITE); } for (let q = 1; q < rim.length; q++) { const a = rim[q], b = rim[(q + 1) % rim.length]; K.quad(f(a[0], a[1], d), f(a[0], a[1], -d), f(b[0], b[1], -d), f(b[0], b[1], d), WHITE, q > 3 && q < 9 ? 1.04 : 0.92); }
        arch(w * 0.76, 0.06, H - w * 0.24, d + 0.006, blue); arch(w * 0.5, H * 0.56, H - w * 0.46, d + 0.012, 0x39464f); box(0, H * 0.3, d + 0.012, w * 0.9, H * 0.3, 0.012, blue, 0.86); box(0, 0.02, 0.06, w * 2.5, 0.1, d * 2.7, 0xcfc7b4); box(0, H + 0.07, 0, 0.024, 0.17, 0.024, WHITE); box(0, H + 0.1, 0, 0.1, 0.022, 0.022, WHITE); });
      const e = f(0, H * 0.64, d + 0.013); glow?.(e[0], e[1], e[2], yaw, 0.08, 0.1, 0.02, x, z); return;
    }
    K.at(x, z, () => {
      if (kind === 'legs') { for (const u of [-1, 1]) for (const w of [-1, 1]) K.tube([[...f(u * W * 0.62, -0.25, w * D * 0.62), 0.017], [...f(u * W * 0.44, Y, w * D * 0.44), 0.015]], 4, 0x6b6f72, false); for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) K.tube([[...f(a[0] * W * 0.54, 0.4, a[1] * D * 0.54), 0.009], [...f(b[0] * W * 0.54, 0.4, b[1] * D * 0.54), 0.009]], 3, 0x6b6f72, false); }
      else if (kind === 'post') { K.tube([[...f(0, -0.3, 0), 0.045], [...f(0, Y, 0), 0.04]], 7, 0x7d8284, false); box(0, 0.02, 0, 0.34, 0.14, 0.34, 0xb9b2a2); }
      else { const rubble = h(8) < 0.5; box(0, Y * 0.5 - 0.15, 0, W * 0.86, Y + 0.3, D * 0.86, rubble ? 0x8d8577 : WHITE);
        if (rubble) for (let q = 0; q < 4; q++) for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) for (let e = 0; e < 2; e++) { const g = (n) => h(40 + q * 24 + (nx + 2 * nz + 3) * 4 + e * 2 + n * 0.5), hw = (nz ? W : D) * 0.43, c = (e ? 0.5 : -0.5) * hw * 1.02 + (g(1) - 0.5) * 0.05, a = hw * (0.4 + 0.07 * g(0)), v0 = 0.12 + (q * (Y - 0.16)) / 4, v1 = v0 + (Y - 0.16) / 4 - 0.022, dd = (nz ? D : W) * 0.43 + 0.012, P = (t, v) => (nz ? f(t * nz, v, dd * nz) : f(dd * nx, v, -t * nx)); K.quad(P(c - a, v0), P(c + a * 0.96, v0 + 0.012 * g(1)), P(c + a, v1), P(c - a * 0.94, v1 - 0.015 * g(0)), LIMESTONE[Math.floor(g(0) * 4.99)]); } box(0, 0.03, 0, W * 1.25, 0.16, D * 1.25, 0xcfc7b4); }
      box(0, Y, 0, W * 1.14, 0.045, D * 1.14, trim); const y0 = Y + 0.022, y1 = y0 + B, o = 0.055;
      box(0, (y0 + y1) / 2, 0, W, B, D, body); // its walls; a door or an arched niche of glass in the front, a pane in each side
      const pane = (u0, u1, v0, v1, w, hex) => K.quad(f(u0, v0, w), f(u1, v0, w), f(u1, v1, w), f(u0, v1, w), hex); if (kind === 'pillar') { arch(W * 0.31, y0 + B * 0.08, y0 + B * 0.9, D / 2 + 0.006, trim === WHITE ? 0xa9543c : trim); arch(W * 0.24, y0 + B * 0.12, y0 + B * 0.82, D / 2 + 0.011, 0x39464f); } else { pane(-W * 0.34, W * 0.34, y0 + B * 0.1, y0 + B * 0.86, D / 2 + 0.006, trim); pane(-W * 0.27, W * 0.27, y0 + B * 0.16, y0 + B * 0.79, D / 2 + 0.011, 0x39464f); pane(-W * 0.02, W * 0.02, y0 + B * 0.16, y0 + B * 0.79, D / 2 + 0.014, trim); }
      pane(-W * 0.2, -W * 0.05, y0 + B * 0.34, y0 + B * 0.66, D / 2 + 0.013, 0xc99a3c); // (an icon, gold)
      for (const s of [-1, 1]) { const q = (v, w) => f(s * (W / 2 + 0.006), v, w * s), a = y0 + B * 0.35, b = y0 + B * 0.75; K.quad(q(a, D * 0.2), q(a, -D * 0.2), q(b, -D * 0.2), q(b, D * 0.2), 0x39464f); }
      const roof = kind === 'pillar' && h(9) < 0.5 ? 'dome' : 'gable', R = W / 2 + o, L = D / 2 + o; let tip;
      if (roof === 'gable') { tip = y1 + R * 0.62; const a = [-R, y1 - 0.01], b = [0, tip], c = [R, y1 - 0.01], hex = kind === 'pillar' ? 0xc06a48 : trim; for (const [p, q] of [[a, b], [b, c]]) K.quad(f(p[0], p[1], L), f(q[0], q[1], L), f(q[0], q[1], -L), f(p[0], p[1], -L), hex, p === a ? 1 : 0.94); for (const [p, q] of [[a, b], [b, c]]) K.quad(f(p[0], p[1] - 0.025, -L), f(q[0], q[1] - 0.025, -L), f(q[0], q[1] - 0.025, L), f(p[0], p[1] - 0.025, L), hex, 0.7); for (const s of [1, -1]) { const A = f(-W / 2 * s, y1, s * D / 2), E = f(W / 2 * s, y1, s * D / 2), T = f(0, tip - 0.03, s * D / 2); K.quad(A, E, T, T, body); for (const [p, q] of [[a, b], [b, c]]) { const P = [f(p[0], p[1] - 0.025, s * L), f(q[0], q[1] - 0.025, s * L), f(q[0], q[1], s * L), f(p[0], p[1], s * L)]; K.quad(...(s > 0 ? P : P.reverse()), hex, 0.88); } } }
      else { box(0, y1 + 0.02, 0, W * 1.1, 0.045, D * 1.1, WHITE); const r = Math.min(W, D) * 0.4, m = 8, at = (q, e, v) => { const a = (q / m) * 6.283; return f(Math.cos(a) * r * e, y1 + 0.04 + v, -Math.sin(a) * r * e); }, hh = 0.1; for (let q = 0; q < m; q++) { K.quad(at(q, 1, 0), at(q + 1, 1, 0), at(q + 1, 1, hh), at(q, 1, hh), WHITE); for (const [e0, v0, e1, v1] of [[1.1, 0, 0.86, 0.55], [0.86, 0.55, 0.45, 0.9], [0.45, 0.9, 0, 1.02]]) K.quad(at(q, e0, hh + v0 * r), at(q + 1, e0, hh + v0 * r), at(q + 1, e1, hh + v1 * r), at(q, e1, hh + v1 * r), 0x3f74c4, 1.06 - 0.1 * (q % 3)); } tip = y1 + 0.04 + hh + r; }
      const c = kind === 'pillar' ? WHITE : 0xd8d4c6; box(0, tip + 0.085, 0, 0.022, 0.19, 0.022, c); box(0, tip + 0.115, 0, 0.11, 0.022, 0.02, c);
    });
    const e = f(W * 0.1, y0At(Y, B), D / 2 + 0.014); glow?.(e[0], e[1], e[2], yaw, 0.07, 0.1, 0.02, x, z); // (the lamp behind the glass)
  }
  const y0At = (Y, B) => Y + 0.022 + B * 0.34;
  const yawTo = (i, side) => S(i).h - (side * Math.PI) / 2; // facing the road from that side
  function spot(q) { const off = limit(q.i, q.side) + q.o, [x, , z] = pt(q.i, q.side * off, 0); return [x, Math.min(0.15, heightAt(q.i, q.side, off)), z]; }
  function dress(i0, i1, { K, addSign, glow }) {
    for (let k = Math.floor(i0 / SLOT); k * SLOT < i1; k++) {
      const q = site(k); if (!q || q.i < i0 || q.i >= i1) continue; const [x, y, z] = spot(q); if (q.kind === 'shrine') { shrine(K, glow, [x, y, z], yawTo(q.i, q.side), q.n); continue; }
      const yaw = S(q.i).h + (q.dir > 0 ? Math.PI : 0), s = Math.sin(yaw), c = Math.cos(yaw);
      if (q.kind === 'board') { const a = q.n % 10, b = (a + 1 + (q.n >> 5) % 8) % 10, near = 2 + ((q.n >> 9) % 9), m = board([a, 0, near], [b, 0, near + 4 + ((q.n >> 13) % 23)]), w = 2.1, hh = 1.31, Y = y + 2.1; K.at(x, z, () => { for (const u of [-0.7, 0.7]) K.tube([[x + c * u - s * 0.06, y - 0.3, z - s * u - c * 0.06, 0.04], [x + c * u - s * 0.06, Y + 0.6, z - s * u - c * 0.06, 0.04]], 6, 0xa3a8a8); K.box(x, Y, z, yaw, w, hh, 0.03, 0x9ea3a3); }); addSign(m, w - 0.01, hh - 0.01, x + s * 0.022, Y, z + c * 0.022, yaw); continue; }
      warn(K, addSign, [x, y, z], yaw, q.kind);
    }
  }
  function warn(K, addSign, [x, y, z], yaw, kind) { const s = Math.sin(yaw), c = Math.cos(yaw), Y = y + 2.2, w = 0.95; K.at(x, z, () => { K.tube([[x, y - 0.3, z, 0.035], [x, Y + 0.4, z, 0.035], [x, Y + 0.42, z, 0.02]], 6, 0xa3a8a8); const f = K.frame(x + s * 0.043, Y, z + c * 0.043, yaw); K.quad(f(0, 0.4, 0), f(0.4, -0.29, 0), f(-0.4, -0.29, 0), f(-0.4, -0.29, 0), 0x9a9fa0); }); addSign(tri(kind), w, w, x + s * 0.05, Y, z + c * 0.05, yaw); }
  const marks = (a, b) => { const out = []; for (let k = Math.floor(a / SLOT); k * SLOT < b; k++) { const q = site(k); if (q && q.i >= a && q.i < b) out.push({ ...q, m: q.i * DS, across: limit(q.i, q.side) + q.o, sea: q.side === VAL }); } return out; };
  return { on, STONE: LIMESTONE, GREEN: PHRYGANA, paint, scrub, site, dress, shrine, warn, tri, marks };
}
