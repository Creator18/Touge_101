import * as THREE from 'three';
import { canvasSign } from './track.js';

// What stands along the road's edge: guardrail and its reflectors, utility poles and wires, street lamps, signs, curve
// mirrors, kilometre stakes (design/zones/guardrail.md, utility-poles.md, street-lights.md, curve-signs.md,
// curve-mirrors.md, speed-signs.md). World.js says where; this says what it looks like. No rand(): all from hash().
//
//   const side = createRoadside({ toon, addCut, addSeason, hash, ch, CL });
//   const K = side.kit(lift);   one a chunk; lift(x, y, z): the height a thing anchored at x, z ends up at (wires only)
//   K.tube / K.box / K.rail / K.post / K.pole / K.wire / K.lamp / K.board / K.disc / K.diamond / K.mirror / K.stake
//   K.meshes()                  [Mesh, …] with `anchor` (each thing is lifted whole)
//
// Every picture on a sign is a cell of one texture (ATLAS), so a chunk's signs are one mesh. Signs and reflectors throw
// the headlamps back at night (attribute retro; the reflectors' own points never get smaller than a pixel or so).

const mix = (a, b, t) => a + (b - a) * t;
const N = 1024;
const CELL = { chevron: [0, 0, 256, 160], limit: [256, 0, 128, 128], nopass: [384, 0, 128, 128], curve: [512, 0, 256, 256], mirror0: [768, 0, 256, 256], mirror1: [0, 256, 256, 256], mirror2: [768, 256, 256, 256], plate: [256, 256, 192, 64], end: [512, 256, 64, 128], chevronGB: [0, 640, 256, 160], chevronFR: [256, 640, 256, 160] };
for (let d = 0; d < 10; d++) CELL['d' + d] = [d * 64, 512, 64, 96];
function atlas(g) {
  const cell = (name, f) => { const [x, y, w, h] = CELL[name]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  g.fillStyle = '#9ea3a3'; g.fillRect(0, 0, N, N);
  const Y = '#f2c21c', K = '#1d1d1a';
  cell('chevron', (w, h) => { g.fillStyle = Y; g.fillRect(0, 0, w, h); g.fillStyle = K; for (const x of [16, 128]) { g.beginPath(); g.moveTo(x + 62, 10); g.lineTo(x + 106, 10); g.lineTo(x + 46, h / 2); g.lineTo(x + 106, h - 10); g.lineTo(x + 62, h - 10); g.lineTo(x + 2, h / 2); g.fill(); } }); // (points left)
  cell('chevronFR', (w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f56a8'; g.fillRect(7, 7, w - 14, h - 14); g.fillStyle = '#f6f6f2'; g.beginPath(); g.moveTo(150, 14); g.lineTo(206, 14); g.lineTo(120, h / 2); g.lineTo(206, h - 14); g.lineTo(150, h - 14); g.lineTo(62, h / 2); g.fill(); });
  cell('chevronGB', (w, h) => { g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f4f0'; for (const x of [16, 128]) { g.beginPath(); g.moveTo(x + 62, 10); g.lineTo(x + 106, 10); g.lineTo(x + 46, h / 2); g.lineTo(x + 106, h - 10); g.lineTo(x + 62, h - 10); g.lineTo(x + 2, h / 2); g.fill(); } });
  cell('limit', () => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#cf2f28'; g.lineWidth = 17; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); g.fillStyle = '#1f4486'; g.font = 'bold 58px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('40', 64, 68); });
  cell('nopass', () => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#1f4486'; g.lineWidth = 10; g.lineJoin = 'round'; g.beginPath(); g.moveTo(50, 98); g.lineTo(50, 40); g.moveTo(36, 54); g.lineTo(50, 34); g.lineTo(64, 54); g.moveTo(66, 98); g.lineTo(66, 82); g.lineTo(84, 66); g.lineTo(84, 40); g.stroke(); g.strokeStyle = '#cf2f28'; g.lineWidth = 15; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.moveTo(26, 26); g.lineTo(102, 102); g.stroke(); });
  cell('curve', (w) => { g.fillStyle = K; g.fillRect(0, 0, w, w); g.save(); g.translate(128, 128); g.rotate(Math.PI / 4); g.fillStyle = Y; g.fillRect(-80, -80, 160, 160); g.restore(); g.strokeStyle = K; g.lineWidth = 25; g.beginPath(); g.moveTo(148, 190); g.lineTo(148, 150); g.quadraticCurveTo(148, 112, 108, 104); g.stroke(); g.fillStyle = K; g.beginPath(); g.moveTo(64, 96); g.lineTo(118, 66); g.lineTo(110, 136); g.fill(); }); // (bends left)
  const glass = (name, sky, tree, dark, bend) => cell(name, (w) => { // what a mirror shows: sky, dark trees, a grey curve of road
    g.fillStyle = sky; g.fillRect(0, 0, w, w); g.fillStyle = '#dfeaf0'; g.beginPath(); g.ellipse(90, 60, 50, 14, 0, 0, 7); g.fill();
    g.fillStyle = tree; g.beginPath(); g.moveTo(0, 118); for (let x = 0; x <= w; x += 16) g.lineTo(x, 104 + 20 * Math.sin(x * 0.05 + bend) + 9 * Math.sin(x * 0.21)); g.lineTo(w, w); g.lineTo(0, w); g.fill();
    g.fillStyle = dark; g.beginPath(); g.moveTo(0, 150); for (let x = 0; x <= w; x += 16) g.lineTo(x, 140 + 12 * Math.sin(x * 0.07 + 2 * bend)); g.lineTo(w, w); g.lineTo(0, w); g.fill();
    g.fillStyle = '#a9adaf'; g.beginPath(); g.moveTo(66, w); g.quadraticCurveTo(110, 178, 200, 150); g.lineTo(220, 158); g.quadraticCurveTo(170, 190, 180, w); g.fill();
    g.strokeStyle = '#f0f0ec'; g.lineWidth = 4; g.beginPath(); g.moveTo(124, w); g.quadraticCurveTo(142, 186, 206, 154); g.stroke();
  });
  glass('mirror0', '#cfe4f2', '#6f9468', '#476a4a', 0.4); glass('mirror1', '#dce9f0', '#7a9b66', '#4c6e4c', 1.7); glass('mirror2', '#c4dcec', '#668c62', '#416247', 2.9);
  cell('plate', (w, h) => { g.fillStyle = '#f2f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8352b'; g.font = 'bold 34px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CAUTION', w / 2, h / 2 + 2); });
  cell('end', (w, h) => { g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#d23a28'; for (let y = -64; y < h; y += 44) { g.beginPath(); g.moveTo(0, y + 64); g.lineTo(w, y); g.lineTo(w, y + 22); g.lineTo(0, y + 86); g.fill(); } });
  for (let d = 0; d < 10; d++) cell('d' + d, (w, h) => { g.fillStyle = '#e9c02a'; g.fillRect(0, 0, w, h); g.fillStyle = K; g.font = 'bold 92px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(d), w / 2, h / 2 + 6); });
}

const RAIL = { // a pressed beam's section: [toward the road, up], and each face's colour from the top lip down
  at: [[0, 0.775], [0.075, 0.725], [0.078, 0.66], [0.005, 0.6], [0.078, 0.54], [0.075, 0.475], [0, 0.425]],
  white: [0xf7f6ef, 0xecebe4, 0x8f8f8b, 0xdad9d2, 0xe4e3dc, 0x74746f], old: [0xd8cdb4, 0xe2ddcf, 0x857d70, 0xcfc9b9, 0xd9d4c6, 0x6d685e], zinc: [0xc6c9c6, 0xb4b7b4, 0x6c706f, 0x9fa3a2, 0xaaaeab, 0x5b5f5e],
};
const ORANGE = [0xee7a20, 0xe28a48, 0xc98a66];

export function createRoadside({ toon, addCut, addSeason, hash, ch, CL }) {
  const steel = addSeason(addCut(toon({ vertexColors: true })));
  const tex = canvasSign(atlas, N, N), faces = addCut(toon({ map: tex }));
  { // (signs shine back in the headlamps)
    const prev = faces.onBeforeCompile, key = faces.customProgramCacheKey?.() ?? '';
    faces.onBeforeCompile = (s, r) => {
      prev?.call(faces, s, r); s.uniforms.uRetro = CL.uRetro;
      s.vertexShader = 'attribute float retro; varying float vRetro;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRetro = retro;');
      s.fragmentShader = 'uniform float uRetro; varying float vRetro;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (vRetro * uRetro * 0.75 * (1.0 - smoothstep(12.0, 120.0, length(vViewPosition))));\n  #include <opaque_fragment>');
    };
    faces.customProgramCacheKey = () => key + '|retro';
  }
  const dots = new THREE.ShaderMaterial({ // reflectors: small discs turned to the camera
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), fog: true,
    vertexShader: `attribute vec2 corner; attribute vec3 color; varying vec3 vC; varying vec2 vQ; uniform float uRetro;
      #include <fog_pars_vertex>
      void main() { vC = color; vQ = corner; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); float d = -mvPosition.z;
        float r = max(0.055, uRetro * min(d, 220.0) * 0.0017); mvPosition.xy += corner * r; mvPosition.z += 0.07;
        vC = color * mix(0.75, 2.4 * (1.0 - smoothstep(60.0, 240.0, d)) + 0.12, uRetro);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC; varying vec2 vQ;
      #include <fog_pars_fragment>
      void main() { if (dot(vQ, vQ) > 1.0) discard; gl_FragColor = vec4(vC, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  dots.uniforms.uRetro = CL.uRetro;
  const wires = new THREE.ShaderMaterial({ // ribbons turned to the camera; one thinner than a pixel is drawn a pixel wide and fainter, so it never flickers
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 along; attribute float across; varying float vA;
      #include <fog_pars_vertex>
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vec3 v = cameraPosition - w.xyz; float d = length(v), half_ = abs(across), h = max(half_, d * 0.00072);
        vA = pow(half_ / h, 0.8) * (1.0 - smoothstep(260.0, 520.0, d)); w.xyz += normalize(cross(along, v)) * sign(across) * h;
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vA;
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(0.013, 0.014, 0.016, vA);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  for (const m of [steel, faces, dots, wires]) m.userData.outlineParameters = { visible: false };

  function kit(lift) {
    const P = [], CO = [], AN = [], FP = [], FU = [], FA = [], FR = [], DP = [], DC = [], DK = [], DA = [], WP = [], WL = [], WX = [];
    const C = new THREE.Color();
    let A = null; // the anchor [x, z] of what is being built, or null: each corner its own
    const tri = (a, b, c, r, g, bl) => { P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let k = 0; k < 3; k++) CO.push(r, g, bl); if (A) AN.push(A[0], A[1], A[0], A[1], A[0], A[1]); else AN.push(a[0], a[2], b[0], b[2], c[0], c[2]); };
    const quad = (a, b, c, d, hex, s = 1) => { C.set(hex); const r = C.r * s, g = C.g * s, bl = C.b * s; tri(a, b, c, r, g, bl); tri(a, c, d, r, g, bl); };
    const ringOf = (p, u, w, n, t0) => Array.from({ length: n }, (_, k) => { const t = t0 + (k / n) * Math.PI * 2, c = Math.cos(t) * p[3], s = Math.sin(t) * p[3]; return [p[0] + u[0] * c + w[0] * s, p[1] + u[1] * c + w[1] * s, p[2] + u[2] * c + w[2] * s]; });
    // A tube through [x, y, z, radius], n sides; hex or a function (piece, side) → hex; its end closed (cap 'both': its foot too).
    function tube(Q, n, hex, cap = true, t0 = 0.4) {
      const D = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), rings = Q.map((p, q) => { const a = Q[Math.max(0, q - 1)], b = Q[Math.min(Q.length - 1, q + 1)]; D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (q && Math.abs(U.dot(D)) < 0.95) U.addScaledVector(D, -U.dot(D)).normalize(); else U.set(...(Math.abs(D.y) > 0.8 ? [1, 0, 0] : [0, 1, 0])).cross(D).normalize(); /* (its turn follows on: else a pipe is pinched where it starts to lean) */ V.crossVectors(D, U); return ringOf(p, U.toArray(), V.toArray(), n, t0); });
      for (let q = 0; q < Q.length - 1; q++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; quad(rings[q][k], rings[q][j], rings[q + 1][j], rings[q + 1][k], typeof hex === 'function' ? hex(q, k) : hex, 1); }
      if (cap) { C.set(typeof hex === 'function' ? hex(Q.length - 2, 0) : hex); const e = rings.at(-1); for (let k = 1; k < n - 1; k++) tri(e[0], e[k], e[k + 1], C.r, C.g, C.b); if (cap === 'both') { const f = rings[0]; for (let k = 1; k < n - 1; k++) tri(f[0], f[k + 1], f[k], C.r, C.g, C.b); } }
    }
    // A box: middle, the way it faces (yaw), width across, height, depth. In a frame: x to the right seen from the front.
    const frame = (x, y, z, yaw, tilt = 0) => { const s = Math.sin(yaw), c = Math.cos(yaw), ct = Math.cos(tilt), st = Math.sin(tilt); return (u, v, w) => { const a = u * ct - v * st, b = u * st + v * ct; return [x + c * a + s * w, y + b, z - s * a + c * w]; }; };
    function box(x, y, z, yaw, w, h, d, hex, tilt = 0, back = true) {
      const f = frame(x, y, z, yaw, tilt), W = w / 2, H = h / 2, D = d / 2, v = (a, b, c) => f(a * W, b * H, c * D);
      quad(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1), hex); if (back) quad(v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1), hex);
      quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), hex, 1.05); quad(v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1), hex, 0.8);
      quad(v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), hex, 0.92); quad(v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), hex, 0.92);
    }
    // A corner of a picture: point, and where in its cell (u right, v up, 0..1).
    const fpoint = (p, cell, u, v, retro) => { const [x, y, w, h] = CELL[cell]; FP.push(p[0], p[1], p[2]); FU.push((x + 1 + u * (w - 2)) / N, 1 - (y + 1 + (1 - v) * (h - 2)) / N); FA.push(...(A ?? [p[0], p[2]])); FR.push(retro); };
    const picture = (cell, pts, uvs, retro = 1) => { for (let k = 1; k < pts.length - 1; k++) for (const q of [0, k, k + 1]) fpoint(pts[q], cell, uvs[q][0], uvs[q][1], retro); };
    const at = (x, z, f) => { A = [x, z]; f(); A = null; };

    // ---- the guardrail ----
    // Between two places a, b: { p: [x, y, z] on its line, n: [x, z] toward the road }.
    function rail(a, b, tone = 'white', fade = 1) {
      const V = (q, [o, y]) => [q.p[0] + q.n[0] * o, q.p[1] + y, q.p[2] + q.n[1] * o], hex = RAIL[tone], L = RAIL.at, turn = (b.p[0] - a.p[0]) * a.n[1] - (b.p[2] - a.p[2]) * a.n[0] > 0;
      const put = (p, q, r, s, h) => (turn ? quad(p, q, r, s, h, fade) : quad(q, p, s, r, h, fade));
      for (let k = 0; k < 6; k++) put(V(a, L[k]), V(a, L[k + 1]), V(b, L[k + 1]), V(b, L[k]), hex[k]);
      put(V(b, [-0.004, 0.775]), V(b, [-0.004, 0.425]), V(a, [-0.004, 0.425]), V(a, [-0.004, 0.775]), hex[3]); // (its plain back)
    }
    function post(q, hex = 0xa9aeab) { const x = q.p[0] - q.n[0] * 0.12, z = q.p[2] - q.n[1] * 0.12; at(x, z, () => { tube([[x, q.p[1] - 0.12, z, 0.057], [x, q.p[1] + 0.68, z, 0.057], [x, q.p[1] + 0.71, z, 0.035]], 6, hex); quad([x + q.n[1] * 0.04, q.p[1] + 0.66, z - q.n[0] * 0.04], [x - q.n[1] * 0.04, q.p[1] + 0.66, z + q.n[0] * 0.04], [q.p[0] - q.n[1] * 0.04, q.p[1] + 0.52, q.p[2] + q.n[0] * 0.04], [q.p[0] + q.n[1] * 0.04, q.p[1] + 0.52, q.p[2] - q.n[0] * 0.04], 0x6e7371); }); }
    // A run's end: the beam curls back off the road into a flat rounded plate; facing traffic, a striped board on it. dir: unit, on past the end.
    function railEnd(q, dir, tone, marker) {
      const e = { p: [q.p[0] + dir[0] * 0.55 - q.n[0] * 0.16, q.p[1], q.p[2] + dir[1] * 0.55 - q.n[1] * 0.16], n: q.n }, f = { p: [e.p[0] + dir[0] * 0.28 - q.n[0] * 0.22, q.p[1], e.p[2] + dir[1] * 0.28 - q.n[1] * 0.22], n: q.n };
      rail(q, e, tone); rail(e, f, tone);
      if (marker) at(q.p[0], q.p[2], () => { const x = f.p[0] + dir[0] * 0.04, z = f.p[2] + dir[1] * 0.04, yaw = Math.atan2(dir[0], dir[1]), F = frame(x, q.p[1] + 0.68, z, yaw); picture('end', [F(-0.13, -0.3, 0), F(0.13, -0.3, 0), F(0.13, 0.3, 0), F(-0.13, 0.3, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]]); });
    }
    const dot = (x, y, z, hex, a = [x, z]) => { C.set(hex); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { DP.push(x, y, z); DK.push(u, v); DC.push(C.r, C.g, C.b); DA.push(a[0], a[1]); } };
    // A reflector on a stem over the rail (delineator).
    function reflector(q, hex) { const x = q.p[0] - q.n[0] * 0.05, z = q.p[2] - q.n[1] * 0.05; at(x, z, () => { tube([[x, q.p[1] + 0.7, z, 0.014], [x, q.p[1] + 0.86, z, 0.014]], 3, 0x8d9290, false); tube([[x, q.p[1] + 0.845, z, 0.03], [x, q.p[1] + 0.91, z, 0.05], [x, q.p[1] + 0.965, z, 0.03]], 5, 0xd9d9d2); }); dot(x, q.p[1] + 0.905, z, hex); }

    // ---- wires ---- a and b already lifted: [x, y, z]; dip: how far its middle hangs.
    function wire(a, b, dip, r, n = 8) {
      const at_ = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * dip * t * (1 - t), mix(a[2], b[2], t)];
      for (let k = 0; k < n; k++) {
        const p = at_(k / n), q = at_((k + 1) / n), d0 = at_(Math.max(0, k - 1) / n), d1 = at_(Math.min(n, k + 2) / n), dir = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l, (v[2] - u[2]) / l]; }, e = dir(d0, q), f = dir(p, d1);
        for (const [v, d, s] of [[p, e, r], [q, f, r], [q, f, -r], [p, e, r], [q, f, -r], [p, e, -r]]) { WP.push(...v); WL.push(...d); WX.push(s); }
      }
    }
    // A utility pole. p: { x, z, y0 (its foot), yaw (across the road), lean [x, z] at the top, toward (+1 or -1: which way along yaw the road is) }.
    function pole(p, { wood = false, town = false, drum = false, sleeve = true, H = 9.9, key = 0 } = {}) {
      const s = Math.sin(p.yaw) * p.toward, c = Math.cos(p.yaw) * p.toward, y0 = p.y0, on = (y) => { const t = y / H; return [p.x + p.lean[0] * t, y0 + y, p.z + p.lean[1] * t]; }, hex = wood ? 0x5e4a36 : 0xa9a8a1;
      at(p.x, p.z, () => {
        tube([[...on(-0.3), 0.175], [...on(4.8), 0.138], [...on(H), 0.095]], wood ? 6 : 8, (q, k) => (wood ? [0x5e4a36, 0x66513c, 0x574432][k % 3] : [0xb0afa8, 0xa5a49d, 0xacaba4, 0x9d9c95][(k + q) % 4]));
        const arm = (y, from, to, w) => { const m = on(y), u = (from + to) / 2; for (const e of wood ? [0.11] : [-0.13, 0.13]) box(m[0] + s * u + c * e, m[1], m[2] + c * u - s * e, p.yaw, w, 0.085, Math.abs(to - from), wood ? 0x574433 : 0x8f9496); };
        const knob = (y, f) => { const m = on(y); tube([[m[0] + s * f, m[1], m[2] + c * f, 0.03], [m[0] + s * f, m[1] + 0.09, m[2] + c * f, 0.055], [m[0] + s * f, m[1] + 0.17, m[2] + c * f, 0.03]], 5, wood ? 0xdcdcd6 : 0x4a3a34); };
        for (const f of p.arms) knob(H - 0.4, f);
        arm(H - 0.45, p.arms[0] - 0.12, p.arms.at(-1) + 0.12, 0.075);
        if (!wood) { const a = on(H - 1.15), b = on(H - 0.5); tube([[a[0] + s * 0.1, a[1], a[2] + c * 0.1, 0.02], [b[0] + s * (p.arms.at(-1) - 0.1), b[1], b[2] + c * (p.arms.at(-1) - 0.1), 0.02]], 3, 0x7b8082, false); arm(H - 1.7, -0.35, 0.75, 0.07); }
        const band = (y) => { const m = on(y), r = mix(0.175, 0.095, y / H) + 0.012; tube([[m[0], m[1], m[2], r], [m[0], m[1] + 0.06, m[2], r]], 8, 0x747a7b, false); };
        if (!wood) for (const y of [5.8, H - 1.7]) band(y);
        if (sleeve && !wood) { const g = Array.from({ length: 6 }, (_, k) => { const m = on(0.95 + k * 0.13); return [m[0], m[1], m[2], 0.186]; }); tube(g, 8, (q, k) => ((q + k) % 4 < 2 ? 0xe2b81f : 0x1c1c1a), false); }
        if (drum) { const m = on(H - 2.6), x = m[0] - s * 0.5, z = m[2] - c * 0.5; tube([[x, m[1] - 0.42, z, 0.27], [x, m[1] + 0.4, z, 0.27], [x, m[1] + 0.48, z, 0.2]], 9, (q, k) => (k % 2 ? 0x8d959a : 0x7f878c), 'both'); for (const e of [-0.25, 0.25]) box(m[0] - s * 0.2, m[1] + e, m[2] - c * 0.2, p.yaw, 0.07, 0.07, 0.4, 0x6e7477); for (const e of [-0.1, 0.1]) tube([[x + c * e, m[1] + 0.48, z - s * e, 0.02], [m[0] - s * 0.35 + c * e, m[1] + 1.1, m[2] - c * 0.35 - s * e, 0.014], [m[0] + s * 0.1 + c * e, m[1] + 2.1, m[2] + c * 0.1 - s * e, 0.014]], 3, 0x1d1e20, false); }
        if (town && !drum) { const m = on(5.1); box(m[0] - s * 0.2, m[1], m[2] - c * 0.2, p.yaw + Math.PI / 2, 0.34, 0.5, 0.18, 0xb9bcb8); }
      });
    }
    // Where a pole's wires hang: { thin: [[x, y, z] …], thick: […], phone } before lifting.
    const hang = (p, H = 9.9) => { const s = Math.sin(p.yaw) * p.toward, c = Math.cos(p.yaw) * p.toward, on = (y, f) => [p.x + (p.lean[0] * y) / H + s * f, p.y0 + y, p.z + (p.lean[1] * y) / H + c * f]; return { thin: p.arms.map((f) => on(H - 0.23, f)), low: [on(H - 1.62, -0.25), on(H - 1.62, 0.65)], phone: on(5.8, 0.18) }; };

    // ---- a street lamp: one thin tube that leans over into a flat head. (ix, iz): toward the road; H: the head's height ----
    function lamp(x, foot, z, ix, iz, H, reach, hex = 0xa3a8a9) {
      const yaw = Math.atan2(ix, iz), q = [[0, foot, 0.082], [0, foot + (H - foot) * 0.5, 0.064], [0, H - 1.0, 0.05], [reach * 0.12, H - 0.42, 0.047], [reach * 0.4, H - 0.1, 0.044], [reach, H + 0.03, 0.04]];
      at(x, z, () => { tube(q.map(([o, y, r]) => [x + ix * o, y, z + iz * o, r]), 6, hex); box(x + ix * (reach + 0.22), H + 0.05, z + iz * (reach + 0.22), yaw, 0.26, 0.085, 0.66, 0x757b7e); });
    }

    // ---- signs ----
    const stem = (x, y, z, h, r = 0.038, hex = 0xc9cac5, lean = [0, 0]) => tube([[x, y - 0.25, z, r], [x + lean[0] * h, y + h, z + lean[1] * h, r]], 6, hex);
    const sheet = (x, y, z, yaw, w, h, cell, { flip = false, both = false, tilt = 0, retro = 1, body = 0x9ea3a3 } = {}) => {
      box(x, y, z, yaw, w, h, 0.03, body, tilt); const F = frame(x, y, z, yaw, tilt), W = w / 2 - 0.005, H = h / 2 - 0.005, U = flip ? [1, 0] : [0, 1];
      picture(cell, [F(-W, -H, 0.02), F(W, -H, 0.02), F(W, H, 0.02), F(-W, H, 0.02)], [[U[0], 0], [U[1], 0], [U[1], 1], [U[0], 1]], retro);
      if (both) picture(cell, [F(W, -H, -0.02), F(-W, -H, -0.02), F(-W, H, -0.02), F(W, H, -0.02)], [[U[1], 0], [U[0], 0], [U[0], 1], [U[1], 1]], retro); // (the same way round from behind, seen through: it still points round the bend)
    };
    // A chevron board on its post: two black arrows on yellow, seen from both ways. left: points to its viewer's left (from the front).
    function board(x, y, z, yaw, left, { low = 1.15, tilt = 0, age = 0, armTo = null, gb = false, fr = false } = {}) {
      at(x, z, () => { const s = Math.sin(yaw), c = Math.cos(yaw); sheet(x + s * 0.06, y + low + 0.375, z + c * 0.06, yaw, 1.2, 0.75, fr ? 'chevronFR' : gb ? 'chevronGB' : 'chevron', { flip: !left, both: true, tilt, retro: 1 - 0.35 * age, body: gb || fr ? 0x8b8f90 : 0xd8ad22 }); if (!armTo) stem(x, y, z, low + 0.68, 0.045, age > 0.6 ? 0xa39a8c : 0xc4c6c2); else for (const e of [-0.4, 0.4]) tube([[x + c * e, y + low + 0.4, z - s * e, 0.025], [x + c * e + armTo[0], y + low + 0.4, z - s * e + armTo[1], 0.025]], 4, 0x8f9496, false); });
    }
    function round(x, y, z, yaw, r, cell, retro = 1, n = 16) { const F = frame(x, y, z, yaw), pts = [], uv = []; for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2, a = Math.cos(t), b = Math.sin(t); pts.push(F(a * r, b * r, 0.02)); uv.push([0.5 + a * 0.49, 0.5 + b * 0.49]); } picture(cell, pts, uv, retro); C.set(0x9ea3a3); for (let k = 0; k < n; k++) { const j = (k + 1) % n, t = (e, w) => F(Math.cos((e / n) * Math.PI * 2) * r, Math.sin((e / n) * Math.PI * 2) * r, w); if (k > 0 && k < n - 1) tri(t(0, -0.004), t(k + 1, -0.004), t(k, -0.004), C.r, C.g, C.b); quad(t(k, 0.019), t(k, -0.004), t(j, -0.004), t(j, 0.019), 0xb4b8b8); } box(x - Math.sin(yaw) * 0.02, y, z - Math.cos(yaw) * 0.02, yaw, r * 1.3, 0.05, 0.02, 0x7e8484); }
    function disc(x, y, z, yaw, cells) { at(x, z, () => { stem(x, y, z, 2.52); const s = Math.sin(yaw) * 0.06, c = Math.cos(yaw) * 0.06; cells.forEach((cell, k) => round(x + s, y + 2.2 - k * 0.68, z + c, yaw, 0.325, cell)); }); }
    function diamond(x, y, z, yaw, left) {
      at(x, z, () => { stem(x, y, z, 2.72); const F = frame(x + Math.sin(yaw) * 0.06, y + 2.32, z + Math.cos(yaw) * 0.06, yaw), R = 0.46, p = [[0, -R], [R, 0], [0, R], [-R, 0]]; picture('curve', p.map(([a, b]) => F(a, b, 0.015)), p.map(([a, b]) => [0.5 + (left ? a : -a) / R / 2 * 0.96, 0.5 + b / R / 2 * 0.96])); const b = p.map(([a, e]) => F(a, e, -0.01)); quad(b[3], b[2], b[1], b[0], 0x9ea3a3); for (const e of [-0.12, 0.12]) box(x + Math.sin(yaw) * 0.045, y + 2.32 + e, z + Math.cos(yaw) * 0.045, yaw, 0.5, 0.04, 0.02, 0x7e8484); });
    }
    // Curve mirrors on one post: yaws = the way each looks; h: hash.
    function mirror(x, y, z, yaws, h, bend) {
      const hex = ORANGE[Math.floor(h(0) * 3)], two = yaws.length > 1, H = 3.0, R = 0.4;
      at(x, z, () => {
        const mid = Math.atan2(yaws.reduce((q, a) => q + Math.sin(a), 0), yaws.reduce((q, a) => q + Math.cos(a), 0));
        if (h(1) < 0.35) { const o = 0.24, s = -Math.sin(mid), c = -Math.cos(mid); tube([[x + s * o, y - 0.25, z + c * o, 0.045], [x + s * o, y + 1.0, z + c * o, 0.045], [x, y + 1.5, z, 0.043], [x, y + H + 0.62, z, 0.042]], 6, hex); } else tube([[x, y - 0.25, z, 0.045], [x, y + H + 0.62, z, 0.042]], 6, hex);
        yaws.forEach((yaw, k) => {
          const o = two ? (k ? 0.45 : -0.45) : 0, mx = x + Math.cos(mid) * o + Math.sin(yaw) * 0.1, mz = z - Math.sin(mid) * o + Math.cos(yaw) * 0.1, F = frame(mx, y + H, mz, yaw), n = 14, on = (r, t, w) => F(Math.cos(t) * r, Math.sin(t) * r, w), T = (e) => (e / n) * Math.PI * 2 + 0.2;
          for (let e = 0; e < n; e++) { const a = T(e), b = T(e + 1); quad(on(R + 0.045, a, -0.03), on(R + 0.045, b, -0.03), on(R + 0.045, b, 0.05), on(R + 0.045, a, 0.05), hex); quad(on(R + 0.045, a, 0.05), on(R + 0.045, b, 0.05), on(R, b, 0.045), on(R, a, 0.045), hex, 1.05); C.set(hex); tri(on(0, 0, -0.05), on(R + 0.045, b, -0.03), on(R + 0.045, a, -0.03), C.r * 0.8, C.g * 0.8, C.b * 0.8); // the rim and the back
            const cell = 'mirror' + Math.floor(h(2 + k) * 3), uv = (t, r) => [0.5 + (bend > 0 ? 1 : -1) * Math.cos(t) * r * 0.49, 0.5 + Math.sin(t) * r * 0.49], q = [on(R, a, 0.045), on(R, b, 0.045), on(R * 0.55, b, 0.072), on(R * 0.55, a, 0.072)]; picture(cell, q, [uv(a, 1), uv(b, 1), uv(b, 0.55), uv(a, 0.55)], 0); picture(cell, [q[3], q[2], on(0, 0, 0.082)], [uv(a, 0.55), uv(b, 0.55), [0.5, 0.5]], 0); }
          for (let e = 0; e < 6; e++) { const a = 0.25 + (e / 6) * 2.64, b = 0.25 + ((e + 1) / 6) * 2.64, r = R + 0.05, p = [on(r, a, 0.03), on(r, b, 0.03), on(r + 0.02, b, 0.2), on(r + 0.02, a, 0.2)]; quad(p[0], p[1], p[2], p[3], hex, 0.72); quad(p[3], p[2], p[1], p[0], hex, 1); } // its peak
        });
        if (h(5) < 0.55) sheet(x + Math.sin(mid) * 0.06, y + 1.95, z + Math.cos(mid) * 0.06, mid, 0.6, 0.2, 'plate', { body: 0xd9d9d2 });
      });
    }
    // A kilometre stake: a low yellow three-sided post, its number down both front faces. n ≥ 0; a stub (0.2 m, one digit) between.
    function stake(x, y, z, yaw, n) {
      at(x, z, () => { const F = frame(x, y, z, yaw), h = 1.0, a = [-0.15, 0], b = [0, 0.13], c = [0.15, 0], d = String(n), Yl = 0xe9c02a; quad(F(a[0], -0.2, 0), F(b[0], -0.2, b[1]), F(b[0], h, b[1]), F(a[0], h, 0), Yl); quad(F(b[0], -0.2, b[1]), F(c[0], -0.2, 0), F(c[0], h, 0), F(b[0], h, b[1]), Yl, 0.94); quad(F(c[0], -0.2, 0), F(a[0], -0.2, 0), F(a[0], h, 0), F(c[0], h, 0), 0xe8e6da); C.set(Yl); tri(F(a[0], h, 0), F(b[0], h, b[1]), F(c[0], h, 0), C.r, C.g, C.b);
        [...d].forEach((q, k) => { const t = h - 0.07 - k * 0.24, e = t - 0.22; for (const [p, r] of [[a, b], [b, c]]) { const v = (f, yy) => F(mix(p[0], r[0], f), yy, mix(p[1], r[1], f) + 0.004); picture('d' + q, [v(0.08, e), v(0.92, e), v(0.92, t), v(0.08, t)], [[0, 0], [1, 0], [1, 1], [0, 1]]); } }); });
    }
    function stub(x, y, z) { at(x, z, () => tube([[x, y - 0.1, z, 0.05], [x, y + 0.12, z, 0.05], [x, y + 0.14, z, 0.051], [x, y + 0.2, z, 0.05], [x, y + 0.24, z, 0.03]], 6, (q) => (q === 1 ? 0x1c1c1a : 0xe9c02a))); }

    function meshes() {
      const out = [], put = (list, mat, name, attrs) => { if (!list.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); for (const [k, v, n] of attrs) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); const m = new THREE.Mesh(g, mat); m.name = name; out.push(m); return m; };
      let m = put(P, steel, 'roadside', [['color', CO, 3], ['anchor', AN, 2]]); if (m) { m.geometry.computeVertexNormals(); m.castShadow = m.receiveShadow = true; }
      m = put(FP, faces, 'signs', [['uv', FU, 2], ['retro', FR, 1], ['anchor', FA, 2]]); if (m) { m.geometry.computeVertexNormals(); m.receiveShadow = true; }
      m = put(DP, dots, 'reflectors', [['corner', DK, 2], ['color', DC, 3], ['anchor', DA, 2]]); if (m) m.userData.keepNormals = true;
      m = put(WP, wires, 'wires', [['along', WL, 3], ['across', WX, 1]]); if (m) { m.userData.final = true; m.renderOrder = 1; }
      return out;
    }
    return { at, tube, box, quad, frame, picture, sheet, stem, rail, post, railEnd, reflector, dot, wire, pole, hang, lamp, board, disc, diamond, mirror, stake, stub, lift, meshes };
  }
  return { kit, mats: [steel, faces, dots, wires, tex] };
}
