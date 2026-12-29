import * as THREE from 'three';
import { Solid } from './solid.js';

// The country railcar (upgrade item 54, design/zones/train.md): 16.5 m long, 2.93 wide, 4.0 high, in flat facets. Pale ends and roof
// edge, one strong colour down the side, a front in three parts, machines hung under the floor, dust to the knee; at night its windows lit.
//
//   const cars = createTrain({ toon });
//   cars.car(livery)      a Group facing +z, wheels on y = 0, its middle at the origin; share its geometry (dispose with cars.dispose())
//   cars.night(k)         0 by day … 1: windows and lamps
//   cars.lead(car, how)   its lamps: 1 white in front, red behind (a car alone, or the first); 2 red behind (the last); 0 none

export const LEN = 16.5, WIDTH = 2.93;
const LIVERY = [
  { side: 0x3a86cf, band: 0xe4e8e4, end: 0xe4e8e4, door: 0x2f70b3 },   // blue and white
  { side: 0xe2e5de, band: 0x8aa024, end: 0x8aa024, door: 0x7d9220 },   // white and lime
  { side: 0xe6d3a8, band: 0xb8402c, end: 0xb8402c, door: 0xa3381f },   // cream and red
];
const mix = (a, b, t) => a + (b - a) * t, GLASS = 0x20272c, UNDER = [0x4b443e, 0x544a40, 0x433e3a], RUST = 0x6a5140;

export function createTrain({ toon }) {
  const body = toon({ vertexColors: true }), glass = new THREE.MeshBasicMaterial({ color: 0x20272c }), white = new THREE.MeshBasicMaterial({ color: 0xe9ebe6 }), red = new THREE.MeshBasicMaterial({ color: 0x5a1410 }), pool = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0 });
  for (const m of [glass, white, red, pool]) m.userData.outlineParameters = { visible: false };
  const made = [], keep = (g) => (made.push(g), g), DAY = new THREE.Color(0x2a343b), LIT = new THREE.Color(0xffedc8), W0 = new THREE.Color(0xc9ccc6), W1 = new THREE.Color(0xfffbe8), R0 = new THREE.Color(0x6a1a14), R1 = new THREE.Color(0xff2a18);
  const simple = (P) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };

  function build(L) {
    const B = new Solid(), G = [], H = [], hw = WIDTH / 2, E = LEN / 2 - 0.3; B.place(0, 0, 0, 0);
    // across: the section from the skirt up over the roof [u, v]; its faces: skirt, side below, windows, side above, roof edge, roof
    const S = [[hw - 0.07, 0.95], [hw, 1.15], [hw, 2.0], [hw - 0.02, 2.85], [hw - 0.06, 3.2], [hw - 0.42, 3.68], [0.55, 3.86]], tone = [0, L.side, L.side, L.band, L.end === L.band ? 0xe2e5de : 0xe4e8e4, 0x9a9b97, 0x8a8c88];
    const nose = (v) => (v < 1.2 ? 0 : v < 2.05 ? 0 : mix(0, 0.5, (v - 2.05) / 1.65)); // (how far the front leans back)
    const z1 = (u, v) => E - nose(v) - 0.12 * (Math.abs(u) / hw) ** 3;
    const doors = [E - 2.3, -E + 2.3], dw = 0.55, wins = []; for (let k = 0; k < 8; k++) wins.push(mix(-E + 3.55, E - 3.55, k / 7));
    const cuts = [...new Set([-E, ...doors.flatMap((d) => [d - dw, d + dw]), -E + 1.2, E - 1.2, ...wins.flatMap((w) => [w - 0.47, w + 0.47]), E].map((q) => +q.toFixed(3)))].sort((a, b) => a - b);
    const is = (q, list, r) => list.some((d) => Math.abs(q - d) < r);
    for (const s of [-1, 1]) for (let n = 0; n + 1 < cuts.length; n++) for (let k = 0; k + 1 < S.length; k++) {
      const a = cuts[n], b = cuts[n + 1], m = (a + b) / 2, [u0, v0] = S[k], [u1, v1] = S[k + 1], zz = (z, u, v) => (n === 0 && z === a ? -z1(u, v) : n === cuts.length - 2 && z === b ? z1(u, v) : z), door = is(m, doors, 0.2), end = Math.abs(m) > E - 1.2, win = is(m, wins, 0.2);
      let hex = tone[k + 1] ?? tone.at(-1); if (k < 4 && door) hex = L.door; else if (k < 3 && end) hex = L.end; if (k === 0) hex = new THREE.Color(hex).lerp(new THREE.Color(0x7a6b58), 0.45).getHex();
      const V = [[s * u0, v0, zz(a, u0, v0)], [s * u0, v0, zz(b, u0, v0)], [s * u1, v1, zz(b, u1, v1)], [s * u1, v1, zz(a, u1, v1)]]; B.quad(...V, hex, [0, 2, m], 1 - 0.02 * ((n + k) % 3));
      if (k === 2 && (win || door || end)) { // a pane: sunk look by a dark frame, the glass on it
        const i = door ? 0.2 : end ? 0.3 : 0.07, x = s * (hw + 0.004), P = (d, z, v, e) => [s * (hw - 0.02 * (v - 2) / 0.85 + e), v, z], q0 = a + i, q1 = b - i, y0 = door ? 1.9 : 1.98, y1 = 2.78; B.quad(P(0, q0 - 0.05, y0 - 0.05, 0.006), P(0, q1 + 0.05, y0 - 0.05, 0.006), P(0, q1 + 0.05, y1 + 0.04, 0.006), P(0, q0 - 0.05, y1 + 0.04, 0.006), 0x2b2f32, [0, 2, m]);
        const Q = [P(0, q0, y0, 0.014), P(0, q1, y0, 0.014), P(0, q1, y1, 0.014), P(0, q0, y1, 0.014)]; if (s > 0) Q.reverse(); G.push(...Q[0], ...Q[1], ...Q[2], ...Q[0], ...Q[2], ...Q[3]);
      }
    }
    // a stripe under the windows, door edges, the roof's middle
    for (const s of [-1, 1]) { const x = s * (hw + 0.008); B.quad([x, 1.72, -E + 0.1], [x, 1.72, E - 0.1], [x, 1.84, E - 0.1], [x, 1.84, -E + 0.1], L.band, [0, 1.7, 0]); for (const d of doors) for (const e of [-dw, 0, dw]) B.box(Math.min(x, s * (hw - 0.05)), Math.max(x, s * (hw + 0.012)), 1.05, 2.95, d + e - 0.02, d + e + 0.02, 0x3a3e40, { open: 'b' }); B.quad([0, 3.9, -E + 0.4], [0, 3.9, E - 0.4], [s * 0.55, 3.86, E - 0.4], [s * 0.55, 3.86, -E + 0.4], 0x858783, [0, 0, 0]); }
    // the ends: window, door, window; lamps over the door; a dirty apron, plough, coupler
    for (const g of [1, -1]) {
      const us = [-hw, -hw + 0.12, -0.42, 0.42, hw - 0.12, hw], vs = [0.95, 1.2, 2.05, 2.95, 3.25, 3.62], cl = (u, v) => { const lim = v > 3.2 ? mix(hw - 0.06, 0.8, (v - 3.2) / 0.5) : v < 1.15 ? hw - 0.05 : hw; return Math.max(-lim, Math.min(lim, u)); }, P = (u, v, e = 0) => { const x = cl(u, v); return [x, v, g * (z1(x, v) + e)]; };
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const hex = b === 0 ? 0x77705f : a === 2 ? (b < 3 ? L.door : L.end) : b >= 3 ? L.end : L.end; B.quad(P(us[a], vs[b]), P(us[a + 1], vs[b]), P(us[a + 1], vs[b + 1]), P(us[a], vs[b + 1]), hex, [0, 2, 0]); }
      B.quad([-0.8, 3.62, g * z1(0.8, 3.62)], [0.8, 3.62, g * z1(0.8, 3.62)], [0.55, 3.88, g * (E - 0.45)], [-0.55, 3.88, g * (E - 0.45)], 0x8a8c88, [0, 2, 0]);
      const pane = (u0, u1, v0, v1) => { B.quad(P(u0 - 0.05, v0 - 0.05, 0.008), P(u1 + 0.05, v0 - 0.05, 0.008), P(u1 + 0.05, v1 + 0.05, 0.008), P(u0 - 0.05, v1 + 0.05, 0.008), 0x23272a, [0, 2, 0]); const Q = [P(u0, v0, 0.018), P(u1, v0, 0.018), P(u1, v1, 0.018), P(u0, v1, 0.018)]; if (g < 0) Q.reverse(); G.push(...Q[0], ...Q[1], ...Q[2], ...Q[0], ...Q[2], ...Q[3]); };
      pane(-hw + 0.2, -0.52, 2.12, 2.9); pane(0.52, hw - 0.2, 2.12, 2.9); pane(-0.27, 0.27, 2.12, 2.86);
      for (const u of [-0.44, 0.44]) for (const [v0, v1] of [[1.2, 2.05], [2.05, 2.98]]) B.bar(P(u, v0, 0.03), P(u, v1, 0.03), 0.07, 0.08, 0x5c6164); B.bar(P(-0.46, 2.98, 0.03), P(0.46, 2.98, 0.03), 0.07, 0.08, 0x5c6164); // (the gangway's rubber frame)
      for (const u of [-0.24, 0.24, -hw + 0.36, hw - 0.36]) { const top = Math.abs(u) < 0.3, v = top ? 3.38 : 1.62, r = top ? 0.13 : 0.12, z = z1(u, v), ring = (q, e) => Array.from({ length: 8 }, (_, k) => [u + Math.cos(k * Math.PI / 4) * q, v + Math.sin(k * Math.PI / 4) * q, g * (z + e)]); B.poly(ring(r + 0.05, 0.02), 0x3a3e40, [u, v, 0]); const R = ring(r, 0.035); if (g < 0) R.reverse(); for (let k = 1; k < 7; k++) H.push([g, top, [...R[0], ...R[k], ...R[k + 1]]]); }
      B.box(-1.25, 1.25, 0.28, 0.95, ...(g > 0 ? [E - 0.45, E - 0.02] : [0.02 - E, 0.45 - E]), 0x5f584d, { open: 't' }); B.box(-0.17, 0.17, 0.72, 0.98, ...(g > 0 ? [E - 0.1, E + 0.3] : [-E - 0.3, 0.1 - E]), 0x3b3835, { open: '' });
      B.poly([[-0.16, 2.0, g * (E + 0.03)], [0.16, 2.0, g * (E + 0.03)], [0.16, 1.6, g * (E + 0.03)], [-0.16, 1.6, g * (E + 0.03)]], 0xe9ebe4, [0, 1.8, 0]);
    }
    // under the floor: tanks, engine, boxes; two bogies on eight-sided wheels
    B.box(-1.3, 1.3, 0.86, 0.98, -E + 0.2, E - 0.2, 0x2f2b28, { open: '' });
    [[-2.9, 1.1, 0.42, 0], [-1.5, 1.2, 0.5, 1], [0.1, 1.7, 0.36, 2], [1.85, 1.3, 0.46, 0], [3.1, 0.8, 0.55, 1]].forEach(([z, l, y, c], k) => { for (const s of [-1, 1]) B.box(...(s > 0 ? [0.35, 1.28 - 0.05 * (k % 2)] : [-1.28 + 0.05 * ((k + 1) % 2), -0.35]), y, 0.9, z - l / 2, z + l / 2, k === 3 && s > 0 ? RUST : UNDER[(c + (s > 0 ? 1 : 0)) % 3], { open: 't' }); });
    for (const c of [-5.6, 5.6]) { for (const s of [-1, 1]) { B.box(...(s > 0 ? [0.82, 0.98] : [-0.98, -0.82]), 0.38, 0.66, c - 1.5, c + 1.5, 0x3a3531, { open: '' }); for (const w of [-1.02, 1.02]) { const N = 8, P = (k, r, x) => [s * x, 0.43 + Math.sin((k / N) * 6.2832) * r, c + w + Math.cos((k / N) * 6.2832) * r]; B.poly(Array.from({ length: N }, (_, k) => P(k, 0.43, 0.8)), 0x4a423b, [0, 0.43, c + w]); for (let k = 0; k < N; k++) B.quad(P(k, 0.43, 0.8), P(k + 1, 0.43, 0.8), P(k + 1, 0.43, 0.5), P(k, 0.43, 0.5), 0xa1a3a2, [s * 0.6, 0.43, c + w]); B.box(...(s > 0 ? [0.95, 1.08] : [-1.08, -0.95]), 0.3, 0.6, c + w - 0.16, c + w + 0.16, 0x5b4a3c, { open: '' }); } } }
    // on the roof: two coolers, the exhaust and its soot
    for (const [z, l] of [[-3.4, 2.2], [3.2, 2.6]]) { B.box(-0.72, 0.72, 3.82, 4.02, z - l / 2, z + l / 2, 0xa0a29e, { inset: 0.1 }); for (const e of [-0.3, 0.3]) B.box(-0.3, 0.3, 4.0, 4.035, z + e * l - 0.25, z + e * l + 0.25, 0x5f6361); } B.box(-0.45, -0.25, 3.8, 4.05, -0.1, 0.1, 0x3a3734); B.quad([-0.6, 3.875, 0.15], [-0.1, 3.9, 0.15], [-0.05, 3.9, 2.0], [-0.7, 3.87, 2.0], 0x565550, [0, 0, 0]);
    const geo = keep(B.geometry()); geo.deleteAttribute('anchor'); geo.computeBoundingSphere(); return { geo, glass: simple(G), lamps: [1, -1].map((g) => simple(H.filter((x) => x[0] === g).flatMap((x) => x[2]))) };
  }
  // light thrown on the ground: from the windows to each side, and before the lamps
  const light = (() => { const P = [], K = [], q = (V, c) => { for (const n of [0, 1, 2, 0, 2, 3]) { P.push(...V[n]); K.push(...c[n]); } }, z = [0, 0, 0], a = [0.2, 0.16, 0.09]; for (const s of [-1, 1]) q([[s * 1.4, 0.13, -7.4], [s * 1.4, 0.13, 7.4], [s * 5.2, 0.13, 8.4], [s * 5.2, 0.13, -8.4]], [a, a, z, z]); const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g; })();
  pool.side = THREE.DoubleSide;
  const cache = new Map();
  function car(livery = 0) {
    const L = livery % LIVERY.length; if (!cache.has(L)) cache.set(L, build(LIVERY[L])); const c = cache.get(L), g = new THREE.Group(), m = new THREE.Mesh(c.geo, body), w = new THREE.Mesh(c.glass, glass), ends = c.lamps.map((e) => new THREE.Mesh(e, white)), l = new THREE.Mesh(light, pool);
    m.castShadow = m.receiveShadow = true; l.renderOrder = 3; g.add(m, w, ...ends, l); g.userData.ends = ends; return g;
  }
  return {
    car, liveries: LIVERY.length,
    lead(g, dir) { g.userData.ends.forEach((e, k) => { const s = k ? -1 : 1; e.material = dir === 1 ? (s > 0 ? white : red) : dir === 2 && s < 0 ? red : glass; }); },
    night(k) { glass.color.lerpColors(DAY, LIT, k); white.color.lerpColors(W0, W1, k); red.color.lerpColors(R0, R1, 0.35 + 0.65 * k); pool.color.setScalar(k); pool.visible = k > 0.02; },
    dispose() { for (const g of made) g.dispose(); for (const m of [body, glass, white, red, pool]) m.dispose(); },
  };
}
