import * as THREE from 'three';
import { canvasSign } from './track.js';
import { Solid } from './solid.js';

// What stands where you stop: vending machines and can bins, the toilet house or the open shelter, benches, picnic tables
// (upgrade items 49 to 51; design/zones/vending-machines.md, rest-house.md, benches.md). World.js says where; all from hash().
//
//   const rest = createRest({ toon, hash, ch, CL });
//   const R = rest.kit();       one a chunk
//   R.vending(x, y, z, yaw, kind, r)  R.bin(…)  R.toilets(…)  R.shelter(…)  R.bench(…, { L, back })  R.picnic(…)      yaw: the way its front looks
//   R.solid → Solid (into the chunk's Props), R.meshes() → the lit cases and high windows, R.lights → [[x, z, along, across], …] pools at night

const W = 1.1, H = 1.83, D = 0.74;
// Cabinets: colour, the poster on it, the bottom plinth.
const KINDS = { wood: { hex: 0x6b4433, print: 1, dark: 0x3a2821 }, red: { hex: 0xc22a2e, print: 0, dark: 0x7c1a1e }, white: { hex: 0xe6e8e4, print: 2, dark: 0x8d9294 }, blue: { hex: 0x2c5aa3, print: 2, dark: 0x1c3a6b }, pink: { hex: 0xd8708a, print: 3, dark: 0x91445a } };
const DRINK = ['#c8342c', '#e8b426', '#2f8f52', '#2c5fae', '#f2f2ee', '#7a4e30', '#e0792a', '#8fb7d8', '#27331f', '#c9a36a', '#5d3a86'];

function drawCases(g) { // four lit cases of three rows over price strips (256 x 256 each), four posters (128 x 128), the coin panel, the slats
  g.fillStyle = '#20252a'; g.fillRect(0, 0, 1024, 512);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < 4; k++) {
    const x0 = k * 256; g.fillStyle = '#dbe8ef'; g.fillRect(x0, 0, 256, 256); g.fillStyle = '#c3d3dd'; g.fillRect(x0, 0, 256, 6); g.fillRect(x0, 0, 5, 256); g.fillRect(x0 + 251, 0, 5, 256);
    for (let row = 0; row < 3; row++) {
      const base = 66 + row * 84, n = 10; g.fillStyle = 'rgba(70,95,115,0.25)'; g.fillRect(x0 + 6, base - 62, 244, 12);
      let c = DRINK[Math.floor(r() * DRINK.length)];
      for (let q = 0; q < n; q++) { // bottles above, cans below; two or three alike side by side
        if (r() < 0.62) c = DRINK[Math.floor(r() * DRINK.length)]; const x = x0 + 10 + q * 23.8, h = row === 0 ? 54 + 4 * (q % 2) : row === 1 ? (q < 5 ? 50 : 36) : 35, w = row === 0 ? 15 : 16;
        g.fillStyle = c; g.fillRect(x + 2, base - h, w, h); if (h > 45) { g.fillStyle = '#dbe8ef'; g.fillRect(x + 2, base - h, 4, 10); g.fillRect(x + w - 2, base - h, 4, 10); g.fillStyle = r() < 0.5 ? '#f4f4f0' : '#d23a2c'; g.fillRect(x + 6, base - h - 1, w - 8, 5); }
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.75)' : 'rgba(20,24,28,0.55)'; g.fillRect(x + 2, base - h * 0.55, w, 9); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 4, base - h + 11, 3, h - 13);
      }
      g.fillStyle = '#fbfbf7'; g.fillRect(x0 + 4, base, 248, 18); for (let q = 0; q < n; q++) { const x = x0 + 11 + q * 23.8, hot = row === 2 && q > 5; g.fillStyle = hot ? '#d8422e' : '#3b78c4'; g.fillRect(x + 1, base + 3, 17, 5); g.fillStyle = '#2b2f33'; g.fillRect(x + 4, base + 10, 11, 5); }
    }
  }
  const at = (k, f) => { g.save(); g.beginPath(); g.rect(k * 128, 256, 128, 128); g.clip(); g.translate(k * 128, 256); f(); g.restore(); }, dot = (x, y, q, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }, poly = (c, ...P) => { g.fillStyle = c; g.beginPath(); P.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  at(0, () => { g.fillStyle = '#f2ece0'; g.fillRect(0, 0, 128, 128); poly('#c22a2e', [0, 128], [128, 60], [128, 128]); g.fillStyle = '#7a4e30'; g.fillRect(48, 30, 34, 66); g.fillStyle = '#f7d9a0'; g.fillRect(48, 50, 34, 18); g.fillStyle = '#d8d8d4'; g.fillRect(48, 26, 34, 6); });
  at(1, () => { g.fillStyle = '#e8c79a'; g.fillRect(0, 0, 128, 128); dot(92, 34, 15, '#d2452f'); poly('#8b5a42', [0, 96], [40, 40], [84, 96]); poly('#f4efe4', [30, 54], [40, 40], [51, 54], [44, 60], [38, 55]); poly('#5f3b2c', [50, 104], [92, 62], [128, 100], [128, 128], [0, 128], [0, 92]); });
  at(2, () => { g.fillStyle = '#6fb1dd'; g.fillRect(0, 0, 128, 128); poly('#f4f7f8', [0, 84], [30, 66], [60, 86], [90, 62], [128, 84], [128, 128], [0, 128]); g.fillStyle = '#2c5aa3'; g.fillRect(52, 24, 24, 74); g.fillStyle = '#e8f3fa'; g.fillRect(52, 50, 24, 20); g.fillRect(58, 14, 12, 10); });
  at(3, () => { g.fillStyle = '#e694a8'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 13; n++) { const x = 10 + r() * 108, y = 10 + r() * 108; for (let q = 0; q < 5; q++) dot(x + 8 * Math.cos(q * 1.257), y + 8 * Math.sin(q * 1.257), 6, '#f8dfe4'); dot(x, y, 4, '#c9556f'); } });
  g.save(); g.translate(512, 256); g.fillStyle = '#31363b'; g.fillRect(0, 0, 96, 128); g.strokeStyle = '#d2362c'; g.lineWidth = 7; g.strokeRect(6, 6, 84, 116); g.fillStyle = '#9fe08a'; g.fillRect(18, 18, 38, 14); g.fillStyle = '#c9cdd0'; g.fillRect(66, 18, 12, 26); g.fillStyle = '#15181b'; g.fillRect(18, 44, 38, 10); g.fillStyle = '#4b8fd0'; g.fillRect(18, 66, 60, 26); g.fillStyle = '#e9edf0'; g.fillRect(22, 70, 24, 18); g.fillStyle = '#aab0b4'; g.fillRect(18, 102, 60, 12); g.restore();
}
const CASE = (k) => [k * 256, 0, 256, 256], POSTER = (k) => [k * 128, 256, 128, 128], COINS = [512, 256, 96, 128];

export function createRest({ toon, hash, ch, CL }) {
  const tex = canvasSign(drawCases, 1024, 512), lit = new THREE.MeshBasicMaterial({ map: tex }), high = new THREE.MeshBasicMaterial({ color: 0xffffff }), print = toon({ map: tex });
  const glow = (m, day, night, key) => { m.onBeforeCompile = (s) => { s.uniforms.uLamps = CL.uRetro; s.fragmentShader = 'uniform float uLamps;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= mix(vec3(${day}), vec3(${night}), uLamps);\n  #include <opaque_fragment>`); }; m.customProgramCacheKey = () => key; };
  glow(lit, '0.74, 0.77, 0.8', '1.08, 1.14, 1.2', 'restLit'); glow(high, '0.2, 0.21, 0.21', '1.0, 0.86, 0.6', 'restHigh');
  for (const m of [lit, high, print]) m.userData.outlineParameters = { visible: false };

  function kit() {
    const B = new Solid(), E = new Solid(), lights = [], pics = [[], []]; // pics: [lit, printed], each { p, uv, a }
    for (const q of pics) Object.assign(q, { p: [], uv: [], a: [] });
    const h = (q, ...n) => hash(ch(q), ...n), pick = (L, r) => L[Math.floor(r * 0.9999 * L.length)];
    const pic = (L, [x, y, w, d], u0, u1, v0, v1, z, back = false) => { const q = back ? [[u1, v0], [u0, v0], [u0, v1], [u1, v1]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], t = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const n of [0, 1, 2, 0, 2, 3]) { L.p.push(...B.F(q[n][0], q[n][1], z)); L.uv.push((x + 1 + t[n][0] * (w - 2)) / 1024, 1 - (y + 1 + (1 - t[n][1]) * (d - 2)) / 512); L.a.push(...B.anchor); } };

    function vending(x, y, z, yaw, kind, r) {
      const M = KINDS[kind], u = W / 2, f = D / 2; B.place(x, y, z, yaw + (r(0) - 0.5) * 0.02);
      for (const e of [-0.33, 0.33]) B.box(e - 0.1, e + 0.1, -0.02, 0.09, -f + 0.05, f - 0.04, 0x8f8c84); // (two blocks, dark between)
      B.box(-u, u, 0.09, 0.2, -f, f - 0.015, M.dark); B.box(-u, u, 0.2, H, -f, f, M.hex, { top: 0x6e7272 });
      B.box(-u * 0.84, u * 0.84, H - 0.055, H, f, f + 0.02, M.hex, { k: 1.08 });
      { const a = 0.87, b = 1.77, v = u * 0.86; for (const [p, q, s, t] of [[-v - 0.03, v + 0.03, a - 0.03, a], [-v - 0.03, v + 0.03, b, b + 0.025], [-v - 0.03, -v, a, b], [v, v + 0.03, a, b]]) B.box(p, q, s, t, f - 0.005, f + 0.03, 0x9aa1a4); pic(pics[0], CASE(Math.floor(r(1) * 4)), -v, v, a, b, f + 0.012); }
      pic(pics[1], POSTER(M.print), -u * 0.86, 0.1, 0.49, 0.83, f + 0.004); pic(pics[1], COINS, 0.2, u * 0.86, 0.47, 0.83, f + 0.006);
      B.box(-0.36, 0.22, 0.26, 0.44, f, f + 0.028, 0x8a9294); B.box(-0.33, 0.19, 0.285, 0.415, f + 0.02, f + 0.034, 0x24282b);
      lights.push([...B.F(0, 0, f + 1.0), 1.0, 1.35]);
    }
    function bin(x, y, z, yaw, r) {
      B.place(x, y, z, yaw + (r(0) - 0.5) * 0.3); const hex = pick([0x9aa09f, 0x3c6fae, 0x8d9392], r(1)), w = 0.2, f = 0.2;
      B.box(-w, w, 0.02, 0.86, -f, f, hex, { inset: 0.012 }); B.box(-w - 0.01, w + 0.01, 0.84, 0.98, -f - 0.01, f + 0.01, 0xe4e4dd, { inset: 0.03 });
      for (const e of [-0.095, 0.095]) { const n = 8, P = (k, q, d) => [e + Math.cos((k / n) * 6.2832) * q, 0.73 + Math.sin((k / n) * 6.2832) * q, f + d - 0.01]; B.poly(Array.from({ length: n }, (_, k) => P(k, 0.075, 0.006)), 0xe4e4dd); B.poly(Array.from({ length: n }, (_, k) => P(k, 0.055, 0.012)), 0x17191b); }
      B.box(-0.14, 0.14, 0.42, 0.58, f - 0.012, f, 0xe4e4dd);
    }

    // The toilet house: long and low, two open ways in, a lit strip high under wide eaves. Its frame: u along the road, w toward it.
    function toilets(x, y, z, yaw, r) {
      B.place(x, y, z, yaw); E.place(x, y, z, yaw);
      const U = 2.45, Wd = 1.5, T = 2.46, tile = r(0) < 0.5, hip = r(1) < 0.55, board = pick([0x6a5040, 0x5d4a3e, 0x75604b], r(2)), boardB = new THREE.Color(board).multiplyScalar(0.9).getHex(), pl = pick([0xd9d1c0, 0xcfc9ba, 0xe0d8c4], r(3)), post = 0x4d3c30, roof = tile ? [0x4c5663, 0x525d6a, 0x47515d] : [0x5e4d42, 0x665448, 0x574639];
      B.box(-U - 0.12, U + 0.12, -0.05, 0.12, -Wd - 0.12, Wd + 0.12, 0xa19d93, { top: 0xaeaaa0 }); B.box(-U + 0.3, U - 0.3, -0.05, 0.06, Wd + 0.12, Wd + 0.75, 0x9a968c, { top: 0xa6a298 });
      const boards = (a, b, w, out) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 0.32)); for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n); if (out === 'w') B.quad([p, 0.12, w], [q, 0.12, w], [q, 1.02, w], [p, 1.02, w], k % 2 ? board : boardB, [0, 1, 0], 0.95 + 0.1 * r(20 + k)); else B.quad([w, 0.12, p], [w, 0.12, q], [w, 1.02, q], [w, 1.02, p], k % 2 ? board : boardB, [0, 1, 0], 0.95 + 0.1 * r(40 + k)); } };
      const wall = (a, b, w) => { boards(a, b, w, 'w'); B.quad([a, 1.02, w], [b, 1.02, w], [b, 2.1, w], [a, 2.1, w], pl, [0, 1, 0]); }, end = (u) => { boards(-Wd, Wd, u, 'u'); B.quad([u, 1.02, -Wd], [u, 1.02, Wd], [u, 2.1, Wd], [u, 2.1, -Wd], pl, [0, 1, 0]); };
      wall(-U, U, -Wd); end(-U); end(U); const d0 = 0.92, d1 = 1.88; for (const [a, b] of [[-U, -d1], [-d0, d0], [d1, U]]) wall(a, b, Wd);
      for (const g of [-1, 1]) { // a way in: a recess, a wall seen inside it, a figure beside it, a lamp over it
        const a = g > 0 ? d0 : -d1, b = a + 0.96, i = Wd - 0.95, I = [(a + b) / 2, 1, Wd + 3]; B.quad([a, 0.12, i], [b, 0.12, i], [b, 2.1, i], [a, 2.1, i], pl, [(a + b) / 2, 1, i - 1], 0.62); for (const u of [a, b]) B.quad([u, 0.12, i], [u, 0.12, Wd], [u, 2.1, Wd], [u, 2.1, i], pl, [u + (u === a ? -1 : 1), 1, 1], 0.72); B.quad([a, 0.125, i], [b, 0.125, i], [b, 0.125, Wd], [a, 0.125, Wd], 0x85817a, [0, -3, 0]); B.box(a + 0.1, b - 0.1, 0.12, 1.5, i + 0.03, i + 0.06, g > 0 ? 0x8d5a55 : 0x4f637c);
        for (const u of [a - 0.05, b + 0.05]) B.box(u - 0.05, u + 0.05, 0.12, 2.1, Wd - 0.03, Wd + 0.04, post);
        const s = g > 0 ? 0.62 : -0.62, hex = g > 0 ? 0xc23b36 : 0x2f5fa8; B.box(s - 0.18, s + 0.18, 1.32, 1.76, Wd, Wd + 0.03, 0xf0efe8); const z1 = Wd + 0.04, P = (Q) => B.poly(Q.map(([p, q]) => [s + p, 1.32 + q, z1]), hex); P([[-0.05, 0.33], [0, 0.29], [0.05, 0.33], [0.05, 0.38], [0, 0.41], [-0.05, 0.38]]); if (g > 0) { P([[-0.12, 0.12], [0.12, 0.12], [0.03, 0.28], [-0.03, 0.28]]); P([[-0.05, 0.03], [0.05, 0.03], [0.05, 0.12], [-0.05, 0.12]]); } else { P([[-0.08, 0.16], [0.08, 0.16], [0.09, 0.28], [-0.09, 0.28]]); P([[-0.05, 0.03], [0.05, 0.03], [0.05, 0.16], [-0.05, 0.16]]); }
        B.box((a + b) / 2 - 0.14, (a + b) / 2 + 0.14, 2.13, 2.22, Wd + 0.02, Wd + 0.16, 0x5f6668); E.box((a + b) / 2 - 0.12, (a + b) / 2 + 0.12, 2.1, 2.13, Wd + 0.03, Wd + 0.15, 0xffffff, { open: 't' }); lights.push([...B.F((a + b) / 2, 0, Wd + 0.9), 1.1, 1.1]);
      }
      B.box(-U - 0.03, U + 0.03, 2.08, 2.17, -Wd - 0.03, Wd + 0.03, post, { open: 'tb' });
      E.box(-U + 0.02, U - 0.02, 2.17, T, -Wd + 0.02, Wd - 0.02, 0xffffff, { open: 'tb' }); // (the strip, and slats over it)
      for (let k = 0; k <= 22; k++) { const u = mix(-U, U, k / 22), t = k % 11 === 0 ? 0.07 : 0.028; for (const w of [-Wd, Wd]) B.box(u - t, u + t, 2.17, T + 0.06, w - 0.03, w + 0.03, post, { open: 'tb' }); } for (let k = 0; k <= 12; k++) { const w = mix(-Wd, Wd, k / 12), t = k % 12 === 0 ? 0.07 : 0.028; for (const u of [-U, U]) B.box(u - 0.03, u + 0.03, 2.17, T + 0.06, w - t, w + t, post, { open: 'tb' }); }
      for (const u of [-U, U]) for (const w of [-Wd, Wd]) B.box(u - 0.07, u + 0.07, 0.12, T, w - 0.07, w + 0.07, post, { open: 'tb' });
      const eU = U + (hip ? 0.8 : 0.62), eW = Wd + 0.82; for (let k = 0; k < 12; k++) { const u = mix(-eU + 0.3, eU - 0.3, k / 11); for (const g of [1, -1]) B.box(u - 0.04, u + 0.04, T - 0.02, T + 0.07, g > 0 ? Wd : -eW + 0.06, g > 0 ? eW - 0.06 : -Wd, post, { open: 'tr' }); }
      B.roof({ U: eU, W: eW, y: T + 0.06, rise: hip ? 1.05 : 0.98, hip: hip ? eW * 0.95 : 0, rows: 4, cols: 6, hex: roof, edge: 0x33302d, under: 0x4a3c31, cap: tile ? 0x3f4852 : 0x4b3d33, gable: hip ? null : { at: 0.62, half: Wd + 0.02, hex: pl }, seed: r(5) * 9 });
      { const u = U + 0.02; B.tube([[u + 0.06, 0.1, Wd - 0.12, 0.035], [u + 0.06, T, Wd - 0.12, 0.035]], 5, 0x6b5c50, { cap: false }); } // a rain pipe; a tap in a stone trough by the end
      B.box(-U - 0.62, -U - 0.16, -0.02, 0.62, 0.2, 0.62, 0x938f86, { inset: 0.02, top: 0x5f6a6e }); B.tube([[-U - 0.2, 0.6, 0.4, 0.02], [-U - 0.2, 0.95, 0.4, 0.02], [-U - 0.36, 0.95, 0.4, 0.02], [-U - 0.36, 0.86, 0.4, 0.02]], 4, 0xb9bcba);
    }

    // The open shelter: four posts, a hipped roof with deep eaves, a bench on two sides, the view through it. w: toward the road.
    function shelter(x, y, z, yaw, r) {
      B.place(x, y, z, yaw); const a = 1.35, post = pick([0x7a6655, 0x6e6259, 0x846d57], r(0)), beam = 0x5c4c40, roof = pick([[0x54483f, 0x5c5046, 0x4d4239], [0x4f6660, 0x566e67, 0x496059], [0x4c5663, 0x525d6a, 0x47515d]], r(1));
      for (const u of [-a, a]) for (const w of [-a, a]) { B.box(u - 0.17, u + 0.17, -0.03, 0.17, w - 0.17, w + 0.17, 0xa5a196, { inset: 0.03 }); B.box(u - 0.075, u + 0.075, 0.15, 2.3, w - 0.075, w + 0.075, post); for (const [p, q] of [[-Math.sign(u), 0], [0, -Math.sign(w)]]) B.bar([u + p * 0.05, 1.75, w + q * 0.05], [u + p * 0.5, 2.22, w + q * 0.5], 0.09, 0.07, beam); }
      for (const e of [-a, a]) { B.box(-a - 0.35, a + 0.35, 2.2, 2.36, e - 0.06, e + 0.06, beam); B.box(e - 0.06, e + 0.06, 2.24, 2.4, -a - 0.35, a + 0.35, beam); }
      for (let k = 0; k < 8; k++) { const u = mix(-1.9, 1.9, k / 7); for (const g of [1, -1]) { B.box(u - 0.035, u + 0.035, 2.33, 2.42, g > 0 ? 1.3 : -2.1, g > 0 ? 2.1 : -1.3, beam, { open: 'tr' }); B.box(g > 0 ? 1.3 : -2.1, g > 0 ? 2.1 : -1.3, 2.33, 2.42, u - 0.035, u + 0.035, beam, { open: 'tr' }); } }
      B.roof({ U: 2.2, W: 2.2, y: 2.4, rise: 1.12, hip: 2.2, rows: 4, cols: 4, hex: roof, edge: 0x37302b, under: 0x5a4a3d, cap: 0x3d3733, seed: r(2) * 9 }); B.lathe(0, 0, [[0.12, 3.6], [0.15, 3.72], [0.07, 3.82], [0, 3.95]], 6, 0x3d3733);
      const plank = [0xa39a86, 0x9b927f, 0xaba18c]; for (const g of [-1]) for (let k = 0; k < 3; k++) B.box(-1.2, 1.2, 0.36, 0.42, g * 1.3 + k * 0.14 - 0.02, g * 1.3 + k * 0.14 + 0.1, plank[k]); // benches: at the view's side, and at one end
      for (let k = 0; k < 3; k++) B.box(1.0 + k * 0.14, 1.12 + k * 0.14, 0.36, 0.42, -0.78, 1.15, plank[(k + 1) % 3]); for (const [u, w] of [[-0.95, -1.14], [0.6, -1.14], [1.2, -0.5], [1.2, 0.9]]) B.box(u - 0.09, u + 0.09, 0, 0.36, w - 0.12, w + 0.12, 0x8d8576, { open: 'tb' });
      B.box(-0.62, 0.42, 0.62, 0.69, -0.45, 0.5, plank[0], { top: 0xb0a690 }); B.lathe(-0.1, 0.02, [[0.22, 0], [0.14, 0.1], [0.12, 0.62]], 6, 0x7e7568, { cap: false });
    }

    // A bench: thick planks on two log legs; back: slats on an iron frame, leaning. It looks along +w.
    function bench(x, y, z, yaw, r, { L = 1.8, back = false } = {}) {
      B.place(x, y, z, yaw + (r(0) - 0.5) * 0.05); const l = L / 2, grey = pick([0x9a8a70, 0x8f826c, 0xa3937a], r(1));
      if (!back) { B.box(-l, l, 0.34, 0.415, -0.21, -0.005, grey, { inset: 0.008 }); B.box(-l + 0.02 * r(2), l + 0.03 * r(3), 0.34, 0.41, 0.01, 0.21, r(4) < 0.35 ? 0xbfae90 : grey, { inset: 0.008, k: 0.95 }); for (const e of [-1, 1]) B.lathe(e * (l - 0.3), 0, [[0.115, -0.05], [0.12, 0.34]], 7, (q, j) => (j % 2 ? 0x7d7160 : 0x86796a), { cap: false, turn: r(5) }); return; }
      const iron = 0x24403a, slat = [0xa58d70, 0xad9577, 0x9d8568]; for (let k = 0; k < 4; k++) B.box(-l, l, 0.385, 0.42, -0.2 + k * 0.115, -0.105 + k * 0.115, slat[k % 3]); for (let k = 0; k < 3; k++) { const t = 0.12 + k * 0.105, w = -0.22 - t * 0.33; B.bar([-l, 0.42 + t, w], [l, 0.42 + t, w], 0.085, 0.03, slat[(k + 1) % 3]); }
      for (const e of [-l + 0.22, l - 0.22]) { B.bar([e, 0, 0.2], [e, 0.37, 0.12], 0.05, 0.06, iron); B.bar([e, 0, -0.28], [e, 0.4, -0.16], 0.05, 0.06, iron); B.box(e - 0.03, e + 0.03, 0.335, 0.385, -0.22, 0.24, iron); B.bar([e, 0.36, -0.2], [e, 0.8, -0.37], 0.045, 0.05, iron); }
    }
    function picnic(x, y, z, yaw, r) { // a table with its two planks to sit on, all on A-shaped ends
      B.place(x, y, z, yaw + (r(0) - 0.5) * 0.12); const g = [0xa39a86, 0x9b927f, 0xada38e], dark = 0x7a7060; for (let k = 0; k < 4; k++) B.box(-0.85, 0.85, 0.66, 0.71, -0.36 + k * 0.183, -0.19 + k * 0.183, g[k % 3]); for (const e of [-1, 1]) for (let k = 0; k < 2; k++) B.box(-0.85, 0.85, 0.37, 0.415, e * 0.68 - 0.15 + k * 0.155, e * 0.68 - 0.01 + k * 0.155, g[(k + 1) % 3]);
      for (const u of [-0.62, 0.62]) { for (const e of [-1, 1]) B.bar([u, 0, e * 0.52], [u, 0.66, e * 0.22], 0.05, 0.09, dark); B.box(u - 0.03, u + 0.03, 0.29, 0.37, -0.82, 0.82, dark); B.box(u - 0.03, u + 0.03, 0.59, 0.66, -0.34, 0.34, dark); }
    }

    function meshes() {
      const out = [], put = (L, m, name) => { if (!L.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2)); g.setAttribute('anchor', new THREE.Float32BufferAttribute(L.a, 2)); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.name = name; out.push(e); };
      put(pics[0], lit, 'cases'); put(pics[1], print, 'posters'); if (E.size) { const e = new THREE.Mesh(E.geometry(), high); e.name = 'highWindows'; out.push(e); } return out;
    }
    return { solid: B, vending, bin, toilets, shelter, bench, picnic, lights, meshes };
  }
  return { kit, mats: [tex, lit, high, print] };
}
const mix = (a, b, t) => a + (b - a) * t;
