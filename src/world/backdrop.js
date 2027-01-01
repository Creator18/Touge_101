import * as THREE from 'three';
import { SKY, SKY_GLSL, fujiClouds } from './sky.js';

// What lies far across the water (upgrade items 107 and 108; design/zones/fuji.md, tor-fells.md):
// Japan's: Fuji, two ranges, islets by the shore. England's: three walls of fells, the Tor.
//
//   const far = createBackdrop({ random, SEA });
//   far.japan(seed) / far.england(seed) → group       (they keep pace with the camera)
//   far.island(rand, x, z, tris)                      a wooded islet into a chunk's tris
//   far.mesh(tris) → [mesh, its mirror]               tris: farTris()
//
// One material. It takes its light and its haze from the sky as it is now (sky.js SKY): two
// flat tones, lit and in shade, then mixed with the very sky behind it, so far land belongs
// to its hour, and is gone, not switched off, when the weather closes in.
// aFar per vertex: haze 0 … 1 (−1: by distance, as the scene's fog), share of the height 0 … 1,
// how much lower (−) or higher (+) snow lies here, kind (0 plain, 1 Fuji, 2 fell, 3 range, 4 bare range, 5 whitewash, 6 a window: dark glass by day, lit at night).

export const farTris = () => {
  const p = [], c = [], a = [], col = new THREE.Color();
  return { p, c, a,
    // corners [x, y, z, height share, finger]; faces turn away from `ref` (or up)
    tri(A, B, C, hex, haze, kind, ref, k = 1) {
      const e = [0, 1, 2].map((q) => B[q] - A[q]), f = [0, 1, 2].map((q) => C[q] - A[q]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const out = ref ? n[0] * (A[0] - ref[0]) + n[1] * (A[1] - ref[1]) + n[2] * (A[2] - ref[2]) : n[1];
      col.set(hex); for (const v of out < 0 ? [A, C, B] : [A, B, C]) { p.push(v[0], v[1], v[2]); c.push(col.r * k, col.g * k, col.b * k); a.push(haze, v[3] ?? 0, v[4] ?? 0, kind); }
    },
    quad(A, B, C, D, ...r) { this.tri(A, B, C, ...r); this.tri(A, C, D, ...r); },
  };
};

const VERT = `attribute vec4 aFar; attribute vec3 color; varying vec3 vN, vW, vCol; varying vec4 vF;
  void main() { vF = aFar; vCol = color; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = (mirror) => `${SKY_GLSL}
  uniform vec3 landLit, landShade; uniform float mist, cloud, turn, night; uniform vec4 lines, uSeason; uniform vec2 uReach; uniform float uSea;
  varying vec3 vN, vW, vCol; varying vec4 vF;
  void main() {
    vec3 to = vW - cameraPosition; float dist = length(to.xz);
    ${mirror ? `
    float dd = uSea - vW.y, rip = fract(dd / (10.0 + dd * 0.06) + 0.18 * sin(vW.x * 0.0035 + vW.z * 0.0027)); // (broken in bands, sparser the higher the thing mirrored)
    if (rip < 0.12 + 0.6 * smoothstep(0.0, ${mirror.toFixed(1)}, dd)) discard;` : ''}
    float kind = vF.w, t = vF.y; vec3 c = vCol, n = normalize(vN); ${mirror ? 'n.y = -n.y;' : 'if (dot(n, to) > 0.0) n = -n;'}
    float lit = step(0.06, dot(n, sunDir) + 0.12 * (t - 0.4));
    float lamp = 0.0; if (kind > 5.5) { lamp = smoothstep(0.35, 0.8, night); c = mix(vec3(0.16, 0.2, 0.27), c, lamp); }
    else if (kind > 4.5) lit = max(lit, 0.72); // (whitewash: bright in the shade too, from the sky and the water)
    else if (kind > 0.5) {
      float line = kind < 1.5 ? lines.x : kind < 2.5 ? lines.y : lines.z;
      if (kind < 1.5) c = mix(c, vec3(0.42, 0.13, 0.075) * (0.7 + 0.6 * t), lines.w * smoothstep(0.16, 0.42, t));
      else if (kind < 2.5) { c = mix(c, vec3(0.33, 0.17, 0.07), (uSeason.z + 0.7 * uSeason.w) * (1.0 - smoothstep(0.3, 0.62, t + vF.z)) * 0.65); c = mix(c, vec3(0.2, 0.15, 0.22), uSeason.y * 0.45 * step(0.35, t) * step(t, 0.7)); } // (bracken; heather)
      else if (kind < 3.5) c = mix(c, vec3(0.34, 0.2, 0.09), uSeason.z * 0.4 + uSeason.w * 0.2); // (4: bare stone, the same all year but for its snow)
      if (t + vF.z > line) c = vec3(0.88, 0.92, 0.98);
      if (kind > 1.5 && kind < 2.5) lit *= step(-0.25, sin(vW.x * 0.0021 + turn * 60.0) + sin(vW.z * 0.0017 - vW.x * 0.0008 + turn * 45.0) + 0.6 - cloud); // (cloud shadow)
    }
    c *= mix(mix(landShade, landLit, lit), vec3(1.0), lamp);
    float h = vF.x < 0.0 ? min(0.92 * clamp((dist - uReach.x) / (uReach.y - uReach.x), 0.0, 1.0), 0.45 + 0.5 * mist) : vF.x * (1.0 - 0.6 * lamp);
    ${mirror ? `
    float up = (cameraPosition.y - uSea) / max(cameraPosition.y - vW.y, 1e-3), surf = dist * up; // how far off the water is where it shows
    float a = 0.5 * (1.0 - 0.8 * clamp((surf - uReach.x) / (uReach.y - uReach.x), 0.0, 1.0)) * (1.0 - 0.55 * h) * (1.0 - mist);
    if (a < 0.02) discard;
    gl_FragColor = vec4(c * 0.9, a);` : `
    if (vF.x > 0.0) h = max(h, mist);
    c = mix(c, skyAt(normalize(vec3(to.x, max(to.y, 0.0), to.z))), h);
    gl_FragColor = vec4(c, 1.0);`}
    #include <colorspace_fragment>
  }`;

export function createBackdrop({ random, SEA, season, fog }) {
  const uniforms = { ...SKY, uSeason: season, uReach: { value: fog }, uSea: { value: SEA } };
  const make = (mirror) => { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: frag(mirror), fog: false, ...(mirror ? { transparent: true } : { side: THREE.DoubleSide }) }); m.userData.outlineParameters = { visible: false }; return m; };
  const mat = make(0), low = make(260), high = make(1650);
  function mesh(T, tall = false) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(T.c, 3)); g.setAttribute('aFar', new THREE.Float32BufferAttribute(T.a, 4)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat), r = new THREE.Mesh(g, tall ? high : low); r.name = 'reflection'; r.scale.y = -1; r.position.y = 2 * SEA; r.renderOrder = -0.5;
    for (const o of [m, r]) o.userData.keepNormals = true; return [m, r];
  }
  const curve = (R) => { const K = Array.from({ length: 64 }, () => R()); return (x) => { const i = Math.floor(x), f = x - i, a = K[((i % 64) + 64) % 64], b = K[(((i + 1) % 64) + 64) % 64]; return a + (b - a) * f; }; };
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // A mountain wall along the horizon: a skyline of summed noise, spurs pushed forward between gullies.
  // o: { dist, deep, lo, hi, haze, kind, cols: [foot, slope, rock], az: [a, b], n, gaps: [[bearing, half width, how low]], rough }
  function wall(T, R, o) {
    const big = curve(R), mid = curve(R), small = curve(R), push = curve(R), drift = curve(R), rows = [0, 0.16, 0.36, 0.58, 0.8, 1], n = o.n, P = [];
    for (let j = 0; j <= n; j++) {
      const step = (o.az[1] - o.az[0]) / n, az = o.az[0] + step * (j + (j && j < n ? (R() - 0.5) * 0.7 : 0)); let k = 0.22 + 0.5 * big(j * 0.13) + 0.3 * mid(j * 0.37) + 0.22 * small(j * 0.93) * o.rough; for (const [b, w, l] of o.gaps) k *= l + (1 - l) * ss(w * 0.55, w * 1.35, Math.abs(az - b));
      const H = o.lo + (o.hi - o.lo) * k * 1.15, spur = Math.max(0, push(j * 0.55) * 1.7 - 0.45), lean = (drift(j * 0.21) - 0.5) * 9 * step, fing = (push(j * 0.55 + 0.4) - 0.5) * -0.22 + (R() - 0.5) * 0.08;
      const q = o.gaps.reduce((m, [b, w, l]) => Math.min(m, l + (1 - l) * ss(w * 0.55, w * 1.35, Math.abs(az - b))), 1), HH = (o.gaps.length ? Math.max(-20, H * q) : H) * ss(0, 0.3, Math.min(az - o.az[0], o.az[1] - az)) ** 0.8; // (run down to nothing at both ends: never cut off upright)
      P.push(rows.map((f0, r) => { const f = r && r < 5 ? f0 + (R() - 0.5) * 0.13 : f0, d = o.dist - o.deep * (1 - f) ** 1.25 * (0.55 + spur * Math.sin(Math.PI * Math.min(1, f + 0.15))) + (R() - 0.5) * 30, a = az + lean * (1 - f) + (r && r < 5 ? (R() - 0.5) * step * 0.3 : 0), y = SEA - 3 + HH * f * (r === 5 ? 1 : 1 - 0.2 * (1 - Math.min(1, spur)) * Math.sin(Math.PI * f)); return [Math.sin(a) * d, y, Math.cos(a) * d, f * HH / o.hi + 0.0, fing]; }));
    }
    for (let j = 0; j < n; j++) for (let r = 0; r < 5; r++) {
      const A = P[j][r], B = P[j + 1][r], C = P[j + 1][r + 1], D = P[j][r + 1], rock = R() < [0, 0.05, 0.15, 0.4, 0.75][r] * o.rough * 1.4, hex = rock ? o.cols[2] : o.cols[r < 1 ? 0 : 1], z = o.haze + (r === 0 ? 0.06 : 0), ref = [A[0] * 3, SEA - 3000, A[2] * 3], k = 0.94 + 0.12 * R();
      if (R() < 0.5) { T.tri(A, B, C, hex, z, o.kind, ref, k); T.tri(A, C, D, hex, z, o.kind, ref, k * 0.97); } else { T.tri(A, B, D, hex, z, o.kind, ref, k); T.tri(B, C, D, hex, z, o.kind, ref, k * 0.97); }
    }
  }

  // Fuji: a wide lone cone, straight near the top and flaring at the foot, gullies down it, the snow ending in long uneven fingers.
  const F = { height: 1650, distance: 7400, bearing: 0.55 };
  function fuji(T, R) {
    const H = F.height, n = 44, cx = Math.sin(F.bearing) * F.distance, cz = Math.cos(F.bearing) * F.distance, ref = [cx, SEA - 900, cz], rings = [0, 0.05, 0.11, 0.18, 0.26, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.93, 1];
    const radius = (t) => H * (0.095 + 1.32 * (1 - t) + 1.0 * (1 - t) ** 3), side = F.bearing + Math.PI / 2; // (seen from the road: its right shoulder)
    const S = Array.from({ length: n }, (_, k) => ({ g: k % 2 ? 1 + 0.02 * R() : 1 - 0.035 - 0.03 * R(), f: k % 2 ? 0.02 - 0.1 * R() : 0.02 + 0.07 * R() + (R() < 0.3 ? 0.14 : 0), rim: (R() - 0.5) * 0.03, w: (R() - 0.5) * 0.02 }));
    const at = (k, r) => {
      const s = S[k % n], t = rings[r], a = (k % n) / n * Math.PI * 2, mid = Math.sin(Math.PI * Math.min(1, t * 1.05)), off = Math.atan2(Math.sin(a - (Math.PI / 2 - side)), Math.cos(a - (Math.PI / 2 - side))), hoei = Math.exp(-((off / 0.3) ** 2)) * Math.exp(-(((t - 0.5) / 0.09) ** 2)) * 0.13;
      const rad = radius(t) * (1 + (s.g - 1) * mid * 1.6 + s.w + hoei); return [cx + Math.cos(a) * rad, SEA - 2 + H * (t + (r === 12 ? s.rim : 0)), cz + Math.sin(a) * rad, t, s.f + 0.05 * Math.sin(a * 2 + 1)];
    };
    const col = (t) => (t < 0.16 ? 0x35524c : t < 0.3 ? 0x46595a : t < 0.6 ? 0x5a5c70 : 0x66667a);
    for (let k = 0; k < n; k++) {
      for (let r = 0; r < 12; r++) { const A = at(k, r), B = at(k + 1, r), C = at(k + 1, r + 1), D = at(k, r + 1), h = 0.34 - 0.1 * rings[r] + (r < 2 ? 0.12 - 0.05 * r : 0), hex = col((rings[r] + rings[r + 1]) / 2), q = 0.95 + 0.1 * R(); if (k % 2) { T.tri(A, B, C, hex, h, 1, ref, q); T.tri(A, C, D, hex, h, 1, ref, q); } else { T.tri(A, B, D, hex, h, 1, ref, q); T.tri(B, C, D, hex, h, 1, ref, q); } }
      T.tri(at(k, 12), at(k + 1, 12), [cx, SEA + H * 0.965, cz, 1, 0.1], 0x5a5a6c, 0.26, 1, null);
    }
    // its foot: low wooded hills along the shore
    const Rb = radius(0), m = 72, top = Array.from({ length: m }, () => 40 + R() * 60 + (R() < 0.22 ? 70 + R() * 110 : 0)), out = Array.from({ length: m }, () => 1.02 + R() * 0.05), P = (k, f, y) => { const a = (k % m) / m * Math.PI * 2; return [cx + Math.cos(a) * Rb * f, SEA + y, cz + Math.sin(a) * Rb * f, 0.03, 0]; };
    for (let k = 0; k < m; k++) { const l = k + 1, h0 = top[k], h1 = top[l % m], r0 = out[k], r1 = out[l % m], g = [0x35564a, 0x3d5f4c, 0x2f4d44][Math.floor(R() * 3)]; T.quad(P(k, 0.84, 20), P(k, r0 - 0.05, h0), P(l, r1 - 0.05, h1), P(l, 0.84, 20), g, 0.44, 0, ref); T.tri(P(k, r0 - 0.05, h0), P(k, r0 + 0.03, 2), P(l, r1 + 0.03, 2), g, 0.46, 0, ref, 0.95); T.tri(P(k, r0 - 0.05, h0), P(l, r1 + 0.03, 2), P(l, r1 - 0.05, h1), g, 0.46, 0, ref); T.quad(P(k, r0 + 0.03, 2), P(k, r0 + 0.05, -2), P(l, r1 + 0.05, -2), P(l, r1 + 0.03, 2), 0xb9b29a, 0.5, 0, ref); }
  }

  function japan(seed) {
    const R = random(seed * 31 + 7), g = new THREE.Group(), T = farTris(), T2 = farTris(), pine = [0x3c5a4e, 0x47665a, 0x5f6a72], gap = [[F.bearing, 0.4, 0]]; g.name = 'backdrop';
    wall(T, R, { dist: 2700, deep: 520, lo: 130, hi: 430, haze: 0.58, kind: 3, cols: pine, az: [-0.12, 3.25], n: 86, gaps: gap, rough: 0.8 });
    wall(T, R, { dist: 1850, deep: 380, lo: 50, hi: 250, haze: 0.33, kind: 3, cols: pine, az: [-0.12, 3.25], n: 92, gaps: [[F.bearing, 0.46, -0.05], [1.5, 0.2, 0.1], [2.35, 0.16, 0.05]], rough: 1 });
    fuji(T2, R);
    g.add(...mesh(T), ...mesh(T2, true), fujiClouds({ az: F.bearing, far: F.distance / 1000, h: F.height / 1000, low: SEA / 1000 }));
    g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; } }); return g;
  }

  // An islet: a cliff toward the sea, a turf or pine crown, a stack or two beside it, white where the water breaks.
  function island(R, x, z, T) {
    const r = 26 + R() * 34, n = 9, tall = 7 + R() * 12, kind = R(), rot = R() * 6.28, lean = R() * 6.28, y0 = SEA, turf = [0x4f7440, 0x557c46, 0x486b3e], stone = [0x6b665f, 0x7a746a, 0x5c5852], c = [x, y0 + tall * 0.4, z];
    const ring = (f, y, wob) => Array.from({ length: n }, (_, k) => { const a = rot + k / n * 6.283, s = 1 + Math.sin(a * 2 + lean) * 0.22, up = 1 + 0.45 * Math.cos(a - lean); return [x + Math.cos(a) * r * s * f * (1 + (R() - 0.5) * wob), y0 + y * up, z + Math.sin(a) * r * s * f * (1 + (R() - 0.5) * wob)]; });
    const foot = ring(1, -1, 0.12), brow = ring(0.86, tall, 0.12), crown = ring(0.5, tall * 1.35 + 3, 0.2), top = [x, y0 + tall * 1.5 + 5, z];
    for (let k = 0; k < n; k++) { const l = (k + 1) % n, q = 0.9 + 0.2 * R(); T.quad(foot[k], foot[l], brow[l], brow[k], stone[Math.floor(R() * 3)], -1, 0, c, q); T.quad(brow[k], brow[l], crown[l], crown[k], turf[Math.floor(R() * 3)], -1, 0, [x, y0 - 40, z]); T.tri(crown[k], crown[l], top, turf[Math.floor(R() * 3)], -1, 0, [x, y0 - 40, z]); }
    const spike = (sx, sz, sr, sh) => { const m = 5, a0 = R() * 6, q = (k, f, y) => [sx + Math.cos(a0 + k * 1.2566) * sr * f, y0 + y, sz + Math.sin(a0 + k * 1.2566) * sr * f], s2 = [sx, y0, sz]; for (let k = 0; k < m; k++) { T.quad(q(k, 1, -1), q(k + 1, 1, -1), q(k + 1, 0.62, sh), q(k, 0.62, sh), stone[k % 3], -1, 0, s2); T.tri(q(k, 0.62, sh), q(k + 1, 0.62, sh), [sx, y0 + sh * 1.15, sz], stone[1], -1, 0, null); } collar(sx, sz, sr * 1.1, 6); };
    const collar = (sx, sz, sr, m) => { for (let k = 0; k < m; k++) { const a = k / m * 6.283 + rot, b = (k + 1) / m * 6.283 + rot, w0 = 1.08 + 0.2 * R(), w1 = 1.08 + 0.2 * R(), q = (t, f) => { const s = sr === r ? 1 + Math.sin(t * 2 + lean) * 0.22 : 1; return [sx + Math.cos(t) * sr * f * s, y0 + 0.15, sz + Math.sin(t) * sr * f * s]; }; if (R() < 0.86) T.quad(q(a, 0.9), q(b, 0.9), q(b, w1), q(a, w0), 0xf2f8fb, -1, 0, null); } };
    collar(x, z, r, 14);
    for (let k = 0; k < 1 + Math.floor(R() * 3); k++) { const a = lean + (R() - 0.5) * 1.6, d = r * (1.35 + R() * 0.5); spike(x + Math.cos(a) * d, z + Math.sin(a) * d, 4 + R() * 6, 4 + R() * 12); }
    if (kind > 0.25) for (let k = 0; k < 7 + Math.floor(R() * 7); k++) { // flat pine crowns
      const a = R() * 6.28, d = r * 0.62 * Math.sqrt(R()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = y0 + tall * (1.05 + 0.3 * Math.cos(a - lean) * d / r) + 1, h = 7 + R() * 5, s = 4.5 + R() * 3.5, m = 6, hex = [0x2f4f3c, 0x36583f, 0x294636][k % 3], q = (j, f, y) => [px + Math.cos(j * 1.0472 + a) * s * f, py + y, pz + Math.sin(j * 1.0472 + a) * s * f], ref = [px, py + h - 1, pz];
      T.tri([px - 0.8, py - 6, pz], [px + 0.8, py - 6, pz], [px, py + h, pz], 0x4a3f38, -1, 0, [px, py, pz + 5]);
      for (let j = 0; j < m; j++) { const w = 0.85 + 0.3 * ((j * 7 + k) % 3) / 2; T.tri(q(j, w, h - 1), q(j + 1, 0.85 + 0.3 * (((j + 1) % 6 * 7 + k) % 3) / 2, h - 1), [px, py + h + 2.2, pz], hex, -1, 0, ref); T.tri(q(j, w, h - 1), q(j + 1, 0.85 + 0.3 * (((j + 1) % 6 * 7 + k) % 3) / 2, h - 1), [px, py + h - 2, pz], hex, -1, 0, ref, 0.7); }
    }
  }

  // The Tor: a lone green whale's back, seven thin level steps round it, trees and roofs at its foot, a roofless tower.
  const TOR = { bearing: 0.42, dist: 3000 };
  function tor(T, R) {
    const H = 285, c = [Math.sin(TOR.bearing) * TOR.dist, Math.cos(TOR.bearing) * TOR.dist], ux = Math.cos(TOR.bearing), uz = -Math.sin(TOR.bearing), Y = SEA + 4, n = 34, at = (u, v, y) => [c[0] + ux * u + uz * -v, Y + y, c[1] + uz * u + ux * v, y / H, 0], ref = [c[0], Y - 60, c[1]];
    const wob = Array.from({ length: n }, () => 1 + (R() - 0.5) * 0.07), ring = (t, cut) => { const q = Math.max(0, 1 - t), a = 640 * q ** 0.62 + 16 - cut, b = 330 * q ** 0.66 + 14 - cut, u0 = 40 + 120 * t; return Array.from({ length: n }, (_, k) => { const g = k / n * 6.283, x = Math.cos(g), s = 1 + (wob[k] - 1) * q; return at(u0 + x * a * (x > 0 ? 0.78 : 1.12) * s, Math.sin(g) * b * s, t * H); }); };
    let prev = ring(0, 0);
    for (let k = 1; k <= 8; k++) { const t = k / 8 * 0.985, a = ring(t, 0), b = ring(t, k < 8 ? 13 : 6); for (let j = 0; j < n; j++) { const l = (j + 1) % n; T.quad(prev[j], prev[l], a[l], a[j], [0x5d8040, 0x668a45, 0x587a3d][(j * 3 + k) % 3], 0.24, 2, ref); T.quad(a[j], a[l], b[l], b[j], 0x9db765, 0.22, 2, null); } prev = b; }
    for (let j = 1; j < n - 1; j++) T.tri(prev[0], prev[j], prev[j + 1], 0x7a9a4a, 0.22, 2, null);
    { const m = 18, q = (k, r, y) => { const a = k / m * 6.283; return [c[0] + Math.cos(a) * r, Y + y, c[1] + Math.sin(a) * r, 0, 0]; }; for (let k = 0; k < m; k++) { T.tri(q(k, 1150, 0), q(k + 1, 1150, 0), q(0, 0, 0), k % 3 ? 0x7a9a52 : 0x89a45c, 0.3, 2, null); T.quad(q(k, 1150, 0), q(k + 1, 1150, 0), q(k + 1, 1165, -8), q(k, 1165, -8), 0x6d6f58, 0.34, 0, ref); } } // the levels
    for (let k = 0; k < 90; k++) { const a = R() * 6.283, f = 1.0 + R() * 0.32, u = 40 + Math.cos(a) * 640 * (Math.cos(a) > 0 ? 0.78 : 1.12) * f, v = Math.sin(a) * 330 * f, s = 15 + R() * 17, hex = [0x35552f, 0x3d6034, 0x2e4b2c][k % 3], P = (j, e, y) => at(u + Math.cos(j * 1.2566 + k) * s * e, v + Math.sin(j * 1.2566 + k) * s * e, y), rr = at(u, v, s * 0.5); for (let j = 0; j < 5; j++) { T.quad(P(j, 1, 0), P(j + 1, 1, 0), P(j + 1, 0.85, s), P(j, 0.85, s), hex, 0.25, 0, rr, 0.85); T.tri(P(j, 0.85, s), P(j + 1, 0.85, s), at(u, v, s * 1.5), hex, 0.25, 0, rr); } }
    for (let k = 0; k < 9; k++) { const u = -430 + k * 95 + R() * 40, v = -330 - R() * 60, w = 16 + R() * 10, d = 9, h = 12, e = 9, hex = [0xb0785a, 0xd9cdb4, 0x8d8a86][k % 3]; const q = (a, b, y) => at(u + a * w, v + b * d, y), rr = at(u, v, 8); T.quad(q(-1, -1, 0), q(1, -1, 0), q(1, -1, h), q(-1, -1, h), 0xd9ccb0, 0.22, 0, rr); for (const s of [-1, 1]) { T.quad(q(-1, s * 1.1, h), q(1, s * 1.1, h), q(1, 0, h + e), q(-1, 0, h + e), hex, 0.22, 0, rr); T.tri(q(s, -1, h), q(s, 1, h), q(s, 0, h + e), 0xd9ccb0, 0.22, 0, rr); T.quad(q(s, -1, 0), q(s, 1, 0), q(s, 1, h), q(s, -1, h), 0xcfc2a6, 0.22, 0, rr); } } // roofs before it
    { // the tower, 46 m: an arch right through its foot, a notched open top
      const u0 = 158, y0 = H * 0.985, st = 0xa39877, W = (y) => 9 - 1.3 * y / 46, box = (a, b, e, f, g, h, k = 1) => { const q = (u, v, y) => at(u0 + u, v, y0 + y), rr = q((a + b) / 2, (e + f) / 2, (g + h) / 2), z = 0.16; T.quad(q(a, e, g), q(b, e, g), q(b, e, h), q(a, e, h), st, z, 0, rr, k); T.quad(q(a, f, g), q(b, f, g), q(b, f, h), q(a, f, h), st, z, 0, rr, k); T.quad(q(a, e, g), q(a, f, g), q(a, f, h), q(a, e, h), st, z, 0, rr, k); T.quad(q(b, e, g), q(b, f, g), q(b, f, h), q(b, e, h), st, z, 0, rr, k); T.quad(q(a, e, h), q(b, e, h), q(b, f, h), q(a, f, h), st, z, 0, null, k); };
      for (const s of [-1, 1]) box(Math.min(s * 3.4, s * W(0)), Math.max(s * 3.4, s * W(0)), -9, 9, -4, 15); // either side of the arch
      box(-W(15), W(15), -W(15), W(15), 15, 28); for (const s of [-1, 1]) box(Math.min(s * 2, s * W(28)), Math.max(s * 2, s * W(28)), -W(28), W(28), 28, 38); // (its bell opening)
      box(-W(38), W(38), -W(38), W(38), 38, 42); for (const s of [-1, 1]) for (const v of [-1, 1]) box(Math.min(s * 4, s * 8), Math.max(s * 4, s * 8), Math.min(v * 4, v * 8), Math.max(v * 4, v * 8), 42, 48, 0.95); box(-1.6, 1.6, -8, -4, 42, 45.5); }
  }
  function england(seed) {
    const R = random(seed * 59 + 13), g = new THREE.Group(), T = farTris(), T2 = farTris(), az = [-0.3, 3.35], cols = [0x64803f, 0x76794e, 0x827d72], b = TOR.bearing; g.name = 'backdrop-england';
    wall(T, R, { dist: 5000, deep: 900, lo: 420, hi: 980, haze: 0.62, kind: 2, cols, az, n: 80, gaps: [[b, 0.3, 0.2]], rough: 1 });
    wall(T, R, { dist: 3900, deep: 800, lo: 240, hi: 760, haze: 0.44, kind: 2, cols, az, n: 84, gaps: [[b, 0.34, 0.03], [1.75, 0.2, 0.25]], rough: 1 });
    wall(T, R, { dist: 2700, deep: 620, lo: 90, hi: 470, haze: 0.28, kind: 2, cols: [0x5d7d3d, 0x6d7a48, 0x7d776a], az, n: 88, gaps: [[b, 0.46, -0.05], [1.35, 0.22, 0.1], [2.3, 0.2, 0.05]], rough: 0.7 });
    tor(T2, R);
    g.add(...mesh(T), ...mesh(T2)); g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; } }); return g;
  }
  // The Riviera's (design/zones/riviera-skyline.md): snow peaks far back, pale limestone ridges with white towns along their feet, and two that stand
  // in the sea: a jagged massif, scrub green with bare red knobs of rock along its crest and halfway down, and a headland under a pale cliff cap.
  // A hill in the water. o: { bearing, dist, half, deep, ridge: (u) => m high, foot: its sea cliff's colours, scrub: [colours], haze }; u: m across, v: m back. → { at, y(u, f) }
  function seaHill(T, R, o) {
    const c = [Math.sin(o.bearing) * o.dist, Math.cos(o.bearing) * o.dist], ux = Math.cos(o.bearing), uz = -Math.sin(o.bearing), Hi = 520, at = (u, v, y) => [c[0] + ux * u - uz * v, SEA - 2 + y, c[1] + uz * u + ux * v, y / Hi, 0];
    const n = 60, push = curve(R), lip = curve(R), tint = curve(R), F = [0, 0.03, 0.2, 0.38, 0.56, 0.76, 1], U = (k) => -o.half + (2 * o.half * k) / n, spur = (u) => push(u / 95) * 0.62 + push(u / 41 + 9) * 0.38, low = (u) => Math.min(o.ridge(u) * 0.5, 14 + 26 * lip(u / 70));
    const y = (u, f) => (f <= 0 ? -4 : low(u) + (o.ridge(u) - low(u)) * Math.max(0, (f - 0.03) / 0.97) ** 1.12), v = (u, f) => -o.deep * (1 - f) * (0.62 + 0.62 * spur(u) * (1 - 0.35 * f)), G = [];
    for (let k = 0; k <= n; k++) { const e = k && k < n ? 1 : 0; G.push(F.map((f, r) => { const u = U(k) + (e && r > 1 && r < 6 ? (R() - 0.5) * 22 : 0), g = r > 1 && r < 6 ? f + (R() - 0.5) * 0.07 : f; return at(u, r === 0 ? v(u, 0.03) - 6 : v(u, g), y(u, g)); }).concat([at(U(k), 160, o.ridge(U(k)) * 0.4)])); }
    for (let k = 0; k < n; k++) for (let r = 0; r < 7; r++) { const A = G[k][r], B = G[k + 1][r], C = G[k + 1][r + 1], D = G[k][r + 1], wood = tint(k * 0.21 + r * 0.6) * 0.75 + R() * 0.25, bare = r === 0 || R() < (r === 1 ? 0.3 : o.bare(U(k), F[r])), hex = bare ? o.foot[Math.floor(R() * o.foot.length)] : o.scrub[Math.floor(wood * 0.999 * o.scrub.length)], // (scrub in drifts, not in squares)
      q = 0.94 + 0.12 * R(), ref = r ? null : [c[0], SEA, c[1]]; if (R() < 0.5) { T.tri(A, B, C, hex, o.haze, 0, ref, q); T.tri(A, C, D, hex, o.haze, 0, ref, q * 0.97); } else { T.tri(A, B, D, hex, o.haze, 0, ref, q); T.tri(B, C, D, hex, o.haze, 0, ref, q * 0.97); } }
    return { at, y, v, fall: (u) => o.ridge(u) / (o.deep * 0.8) };
  }
  // A crown of bare rock: one broken lump with smaller ones leaning on it, steep on the sea's side, no two tops alike.
  function crag(T, R, H, u0, f, w0, h0, cols, haze, many = 4) {
    for (let m = 0; m < many; m++) {
      const u = u0 + (m ? (m & 1 ? 1 : -1) * w0 * (0.55 + 0.75 * R()) : 0), w = w0 * (m ? 0.42 + 0.3 * R() : 1), h = h0 * (m ? 0.35 + 0.45 * R() : 1), n = 7, fall = H.fall(u), y0 = H.y(u, f), v0 = H.v(u, f) + (m ? (R() - 0.7) * w0 * 0.7 : 0), rot = R() * 6, lean = (R() - 0.5) * 0.7;
      const wob = Array.from({ length: n }, () => 0.7 + 0.6 * R()), rise = Array.from({ length: n }, () => 0.45 + 0.75 * R()), ring = (k, t, y) => { const a = rot + (k / n) * 6.283, s = w * wob[k % n] * t, dv = Math.sin(a) * s * 0.7; return H.at(u + Math.cos(a) * s * 1.2 + lean * Math.max(0, y), v0 + dv, y0 + y + (y < 0 ? Math.min(0, dv) * fall - Math.abs(Math.cos(a)) * s * 0.5 : 0)); }, ref = H.at(u, v0, y0), top = H.at(u + lean * h + (R() - 0.5) * w * 0.5, v0, y0 + h);
      for (let k = 0; k < n; k++) { const l = (k + 1) % n, q = () => 0.88 + 0.24 * R(), hex = () => cols[Math.floor(R() * cols.length)], A = ring(k, 1.12, -h * 0.45), B = ring(l, 1.12, -h * 0.45), C = ring(l, 0.98, h * 0.42 * rise[l]), D = ring(k, 0.98, h * 0.42 * rise[k]), E = ring(l, 0.6, h * 0.9 * rise[l]), G = ring(k, 0.6, h * 0.9 * rise[k]); T.tri(A, B, C, hex(), haze, 0, ref, q()); T.tri(A, C, D, hex(), haze, 0, ref, q()); T.quad(D, C, E, G, hex(), haze, 0, ref, q()); T.tri(G, E, top, hex(), haze, 0, ref, q()); }
    }
  }
  // White towns: small pale houses under tile, thick along the water and thinning up the slope. put(u, t) → [x, y, z] of a house's foot
  function town(T, R, count, put, face, haze) {
    for (let k = 0; k < count; k++) { const p = put(R() * 2 - 1, R() ** 2.2), w = 5 + R() * 9, h = 6 + R() * 8, [ax, az] = face(p), q = (a, y, b = 0) => [p[0] + ax * a * w - az * b, p[1] + y, p[2] + az * a * w + ax * b, 0.05, 0], wall = [0xf3e7d2, 0xf6d9b8, 0xeccfae, 0xfbf3e6][k % 4], ref = [p[0] * 1.2, p[1], p[2] * 1.2]; T.quad(q(-1, -4), q(1, -4), q(1, h), q(-1, h), wall, haze, 0, ref); T.quad(q(-1.12, h), q(1.12, h), q(0.9, h + 3), q(-0.9, h + 3), 0xc8734c, haze, 0, ref); if (k % 5 < 3) { const e = ((k * 7) % 11) / 11 - 0.5, y = (k * 3) % 4, s = 2.1 / w; T.quad(q(e - s, y, 1.2), q(e + s, y, 1.2), q(e + s, y + 4.4, 1.2), q(e - s, y + 4.4, 1.2), GLOW[k % 4], haze, 6, ref); } }
  }
  const MASSIF = { bearing: 0.42, dist: 3150 }, HEAD = { bearing: 1.5, dist: 3000 };
  function riviera(seed) {
    const R = random(seed * 83 + 29), g = new THREE.Group(), T = farTris(), T2 = farTris(), az = [-0.3, 3.35], a = MASSIF.bearing, b = HEAD.bearing, lime = [0x55704c, 0x6d7f5c, 0xa8a590]; g.name = 'backdrop-riviera';
    wall(T2, R, { dist: 7200, deep: 1300, lo: 620, hi: 1640, haze: 0.42, kind: 1, cols: [0x4c5f78, 0x586a86, 0x72799a], az, n: 90, gaps: [], rough: 1.25 }); // (Fuji's own snow line, by season, and its red at dawn)
    wall(T, R, { dist: 4700, deep: 900, lo: 260, hi: 720, haze: 0.42, kind: 0, cols: lime, az, n: 84, gaps: [[a, 0.3, 0.35]], rough: 1.1 });
    wall(T, R, { dist: 3700, deep: 700, lo: 90, hi: 420, haze: 0.36, kind: 0, cols: [0x4f6e40, 0x647a48, 0xb0a98e], az, n: 88, gaps: [[a, 0.44, -0.05], [b, 0.36, -0.05], [2.4, 0.18, 0.1]], rough: 0.8 });
    const out = (p) => { const d = Math.hypot(p[0], p[2]); return [p[2] / d, -p[0] / d]; };
    for (const [from, to, n] of [[-0.12, 0.02, 60], [0.86, 1.12, 130], [1.9, 2.2, 120], [2.62, 3.0, 110]]) town(T, R, n, (u, t) => { const w = from + (to - from) * (u + 1) / 2, d = 2960 + t * 260; return [Math.sin(w) * d, SEA + 2 + t * 70, Math.cos(w) * d]; }, out, 0.3); // (on the shore before the ridges)
    for (const [from, to] of [[-0.16, 0.06], [0.82, 1.16], [1.86, 2.24], [2.58, 3.04]]) { const m = 12, P = (k, d, y) => { const w = from + (to - from) * k / m; return [Math.sin(w) * d, SEA + y, Math.cos(w) * d, 0.03, 0]; }, e = (k) => Math.sin((Math.PI * k) / m) ** 0.5; for (let k = 0; k < m; k++) { T.quad(P(k, 2945, -2), P(k + 1, 2945, -2), P(k + 1, 2955, 4 * e(k + 1)), P(k, 2955, 4 * e(k)), 0xd8cdb2, 0.3, 0, [0, SEA, 0].map((v, q) => (q === 1 ? v : P(k, 9000, 0)[q]))); T.quad(P(k, 2955, 4 * e(k)), P(k + 1, 2955, 4 * e(k + 1)), P(k + 1, 3330, 92 * e(k + 1)), P(k, 3330, 92 * e(k)), k % 2 ? 0x6b7c4a : 0x748451, 0.32, 0, null); } }
    // the red massif
    const peak = [[-1240, 210, 330], [-860, 390, 300], [-470, 300, 260], [-90, 490, 330], [300, 350, 260], [640, 450, 300], [1010, 280, 300], [1330, 150, 300]].map(([u, h, w]) => [u + (R() - 0.5) * 70, h * (0.92 + 0.16 * R()), w]), red = [0xb4583a, 0xc46a45, 0xa94f38, 0xcd7b50], half = 1750;
    const crest = (u) => { let h = 150 * Math.max(0, 1 - (u / half) ** 2); for (const [p, q, w] of peak) h = Math.max(h, q * Math.max(0, 1 - (Math.abs(u - p) / w) ** 1.6 * 0.5)); return h * ss(half, half * 0.72, Math.abs(u)); };
    const M = seaHill(T2, R, { ...MASSIF, half, deep: 640, ridge: crest, foot: red, bare: (u, f) => (f > 0.5 && crest(u) > 300 ? 0.34 : 0.05), scrub: [0x4f6a35, 0x5b7439, 0x687d3f], haze: 0.17 });
    for (const [u, h] of peak) { const big = h / 490; crag(T2, R, M, u, 0.96, 60 + 60 * big, 44 + 62 * big, red, 0.16, 5); if (h > 260) crag(T2, R, M, u + (R() - 0.5) * 210, 0.42 + 0.2 * R(), 44 + 34 * R(), 46 + 40 * R(), red, 0.15, 3); }
    for (let k = 0; k < 9; k++) crag(T2, R, M, -1550 + k * 380 + R() * 170, 0.03, 26 + 26 * R(), 18 + 26 * R(), red, 0.14, 3); // (rocks along its foot)
    // the headland: a long back, and a pale cliff at its brow
    const flip = R() < 0.5 ? -1 : 1, pale = [0xd9d0ba, 0xcbc2ab, 0xe3dbc6], back = (q) => { const u = q * flip; return (u < -160 ? 400 * ss(-1350, -160, u) ** 0.9 : 400 - 170 * ss(100, 1000, u)) * ss(1500, 900, u); };
    const D = seaHill(T2, R, { ...HEAD, half: 1500, deep: 620, ridge: back, foot: pale, bare: (u, f) => (f > 0.6 && Math.abs(u) < 700 ? 0.16 : 0.03), scrub: [0x4f6c40, 0x5a7546, 0x67804c], haze: 0.19 });
    for (const [u, w, h] of [[-90, 120, 128], [70, 110, 112], [230, 96, 84], [410, 88, 58], [600, 76, 40]]) crag(T2, R, D, u * flip, 0.93, w, h, pale, 0.18, 3);
    town(T2, R, 170, (u, t) => { const x = u * 900, f = 0.05 + t * 0.34, p = D.at(x, D.v(x, f) - 8, D.y(x, f)); return p; }, out, 0.2);
    g.add(...mesh(T), ...mesh(T2, true)); g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; } }); return g;
  }
  // Greece's (design/zones/greece-skyline.md): bare islands one behind another with water between them, a long mainland range behind all, and two that
  // stand near: the inside of a drowned volcano, its cliff in flat bands with a white town along the rim and black lava in its bay, and a sheer rock with a flat top.
  const BEDS = [[0, 0x3a3440], [18, 0x54454e], [40, 0x6e4c4e], [58, 0x4b4150], [80, 0x8a4a42], [96, 0x5a4a58], [122, 0x7a6064], [138, 0x4a3f4e], [160, 0x836a66], [178, 0x594a58], [204, 0x8a6e66], [224, 0x54475a], [252, 0x76626a], [300, 0x76626a]], PUMICE = [0xe6dac2, 0xd9cbb0, 0xeee4d0];
  // The cliff round a drowned crater: beds of lava, ash and cinder, level all along and cut by gullies, one of them red for a stretch; thick pale pumice on
  // top, grey slides fanning out at the foot between the buttresses; its back a long gentle slope.
  // o: { bearing, dist, half, crest: (u) => m, bend: m the ends come forward, haze, cap: m of pumice, red: [where, half width] }
  function rim(T, R, o) {
    const c = [Math.sin(o.bearing) * o.dist, Math.cos(o.bearing) * o.dist], ux = Math.cos(o.bearing), uz = -Math.sin(o.bearing), at = (u, v, y) => [c[0] + ux * u - uz * v, SEA + y, c[1] + uz * u + ux * v, 0.2, 0], n = Math.round(o.half / 15), U = (k) => -o.half + (2 * o.half * k) / n;
    const spur = curve(R), fine = curve(R), dip = curve(R), thick = curve(R), jit = Array.from({ length: n + 1 }, () => R()), cut = (u) => fine(u / 52 + 40), face = (u) => -o.bend * (u / o.half) ** 2 - 120 * spur(u / 170 + 20) - 60 * cut(u), front = (u, y) => { const H = o.crest(u), t = Math.min(1, Math.max(0, y / H)); return face(u) - 135 * (1 - t) ** 1.5 * (0.6 + 0.8 * cut(u)); };
    const rows = BEDS.map(([y]) => y), cap = (u) => o.cap * (0.7 + 0.6 * thick(u / 120)) * Math.min(1, o.crest(u) / 200), Y = (u, r) => { const H = o.crest(u); return r === 0 ? -3 : Math.min(H - cap(u), rows[r] + 22 * (dip(u / 420 + 7) - 0.5) + 6 * (dip(u / 90 + 31) - 0.5)); };
    const G = Array.from({ length: n + 1 }, (_, k) => { const u = U(k), L = rows.map((_, r) => at(u + (r && k && k < n ? (jit[k] - 0.5) * 9 : 0), front(u, Y(u, r)) - (r & 1 ? 8 : 0), Y(u, r))), H = o.crest(u), b = face(u), C = cap(u); return { L, mid: at(u + (jit[k] - 0.5) * 8, b - 9 + 16 * jit[k], H - C * (0.45 + 0.15 * jit[k])), top: at(u, b + 6, H - 1), brow: at(u, b + 30, H), back: at(u, b + 420, H * 0.45), foot: at(u, b + 900, -3) }; });
    const ref = (A) => [A[0] * 3, SEA - 300, A[2] * 3];
    for (let k = 0; k < n; k++) { const A = G[k], B = G[k + 1], g = (cut(U(k)) + cut(U(k + 1))) / 2, rusty = 1 - Math.min(1, Math.abs(U(k) - o.red[0]) / o.red[1]);
      for (let r = 0; r < rows.length - 1; r++) { if (A.L[r + 1][1] - A.L[r][1] < 0.5 && B.L[r + 1][1] - B.L[r][1] < 0.5) continue; let hex = BEDS[r][1]; if (rusty > 0 && r > 1 && r < 2 + 7 * rusty) hex = [0xa23c2c, 0x8c3129, 0xb54a35][(r + (k >> 2)) % 3]; T.quad(A.L[r], B.L[r], B.L[r + 1], A.L[r + 1], hex, o.haze, 0, ref(A.L[r]), (0.78 + 0.36 * g) * (0.96 + 0.08 * R())); }
      const e = rows.length - 1; T.quad(A.L[e], B.L[e], B.mid, A.mid, PUMICE[1], o.haze, 5, ref(A.top), 0.86 + 0.2 * g); T.quad(A.mid, B.mid, B.top, A.top, PUMICE[k % 2 ? 0 : 2], o.haze, 5, ref(A.top), 0.9 + 0.14 * g);
      T.quad(A.top, B.top, B.brow, A.brow, 0xc4b58e, o.haze, 0, null); T.quad(A.brow, B.brow, B.back, A.back, k % 7 < 3 ? 0x9a9066 : 0xa89c72, o.haze, 0, null); T.quad(A.back, B.back, B.foot, A.foot, 0x8b8560, o.haze, 0, null); }
    for (let u = -o.half * 0.9; u < o.half * 0.9; u += 40 + 170 * R()) { // slides: low heaps with a broken head, each a little different in the two tones of what fell
      const H = o.crest(u); if (H < 90) continue; const h = H * (0.1 + 0.26 * R() ** 1.6), w = h * (0.95 + 0.7 * R()), hex = [0x5f4f58, 0x6a585c, 0x54464f, 0x735f5e][Math.floor(R() * 4)], m = 7, skew = (R() - 0.5) * 0.5, rag = Array.from({ length: m + 1 }, () => R());
      const lo = (q) => { const f = (q / m) * 2 - 1, x = u + f * w * (0.94 + 0.12 * rag[q]); return at(x, Math.min(front(x, 2), front(u, 2)) - 8 - 26 * (1 - f * f) * (0.7 + 0.5 * rag[q]), -3); }, hi = (q) => { const f = (q / m) * 2 - 1, x = u + (f * 0.5 + skew * 0.6) * w, y = h * Math.max(0.05, 1 - Math.abs(f - skew) ** 1.3) * (0.72 + 0.42 * rag[m - q]); return at(x, front(x, y) - 5, y); };
      for (let q = 0; q < m; q++) T.quad(lo(q), lo(q + 1), hi(q + 1), hi(q), hex, o.haze, 0, ref(lo(q)), 0.88 + 0.2 * rag[q]);
    }
    return { at, face, front, crest: o.crest, cap };
  }
  const GLOW = [0xffc46a, 0xffd48a, 0xffb050, 0xffe2b0]; // (lamps behind far windows)
  // A white town: cubes in steps along a brow and down the top of its cliff, thickest in the middle; a few blue domes. put(R) → [point, how big]
  function cubes(T, R, count, put, haze) {
    for (let k = 0; k < count; k++) { const [p, z] = put(k), w = (5 + R() * 6) * z, d = 6 * z, h = (5 + R() * 5) * z, l = Math.hypot(p[0], p[2]), ax = p[2] / l, az = -p[0] / l, q = (a, b, y) => [p[0] + ax * a * w + (p[0] / l) * b * d, p[1] + y, p[2] + az * a * w + (p[2] / l) * b * d, 0.05, 0], wall = [0xfdfaf4, 0xf6f1e8, 0xfbf3e2, 0xf3e3cf, 0xfffdf8, 0xe9d2b4][Math.floor(R() * 6)], ref = q(0, 0, h / 2);
      T.quad(q(-1, -1, -6), q(1, -1, -6), q(1, -1, h), q(-1, -1, h), wall, haze, 5, ref); for (const s of [-1, 1]) T.quad(q(s, -1, -6), q(s, 1, -6), q(s, 1, h), q(s, -1, h), wall, haze, 5, ref, 0.9); T.quad(q(-1, -1, h), q(1, -1, h), q(1, 1, h), q(-1, 1, h), 0xf6f0e2, haze, 5, null);
      if (z > 1 && R() < 0.55) { const e = (R() - 0.5) * 1.1, y = h * (0.15 + 0.3 * R()), s = 2.1 / w; T.quad(q(e - s, -1.05, y), q(e + s, -1.05, y), q(e + s, -1.05, y + 4.6), q(e - s, -1.05, y + 4.6), GLOW[Math.floor(R() * 4)], haze, 6, ref); }
      if (k % 23 === 4) { const n = 7, D = (j, e, y) => { const a = (j / n) * 6.283; return [p[0] + Math.cos(a) * w * 0.8 * e, p[1] + h + y * w * 0.8, p[2] + Math.sin(a) * w * 0.8 * e, 0.05, 0]; }; for (let j = 0; j < n; j++) { T.quad(D(j, 1, 0), D(j + 1, 1, 0), D(j + 1, 0.72, 0.68), D(j, 0.72, 0.68), 0x3f74c4, haze, 5, ref); T.tri(D(j, 0.72, 0.68), D(j + 1, 0.72, 0.68), D(0, 0, 1), 0x4f86d6, haze, 5, ref); } } }
  }
  // A rock in the sea: a skirt of scrub and scree, sheer cliffs above it all round, a sloping top. o: { bearing, dist, a, b: half its length and width, h, haze }
  function mesa(T, R, o) {
    const c = [Math.sin(o.bearing) * o.dist, Math.cos(o.bearing) * o.dist], ux = Math.cos(o.bearing), uz = -Math.sin(o.bearing), at = (u, v, y) => [c[0] + ux * u - uz * v, SEA + y, c[1] + uz * u + ux * v, 0.2, 0], n = 54, W = Array.from({ length: n }, () => [R(), R(), R(), R()]), S = curve(R), ref = at(0, 0, -60), STONE = [0xb39b80, 0xa58c74, 0xc0a98d, 0x97826f], WEED = [0x7c8055, 0x6d7449, 0x8b8a5e];
    const P = (k, r) => { const w = W[k % n], a = ((k % n) / n) * 6.283, x = Math.cos(a), z = Math.sin(a), lump = 0.9 + 0.2 * S(((k % n) * 9) / n), side = 0.5 - 0.5 * x, // (1 at its low end, where the town is)
      brow = o.h * (0.74 + 0.26 * Math.sin(Math.min(1, Math.max(0, 1 - side * 0.9)) * 1.9)) * (0.96 + 0.06 * w[0]), toe = o.h * (0.3 + 0.16 * S(((k % n) * 7) / n + 30) + 0.05 * w[1]), Q = [[1.12, -3], [1.06, 9 + 6 * w[2]], [0.94, toe * 0.55], [0.84 - 0.03 * w[3], toe], [0.8 + 0.035 * (w[0] - 0.5), (toe + brow) * 0.5], [0.77 + 0.03 * (w[1] - 0.5), brow], [0.5, brow + o.h * 0.07], [0, o.h * 1.03]][r]; return at(x * o.a * lump * Q[0], z * o.b * lump * Q[0], Q[1]); };
    for (let k = 0; k < n; k++) for (let r = 0; r < 7; r++) { const hex = r === 0 ? 0x6f6259 : r < 3 ? (R() < 0.24 ? STONE[3] : WEED[Math.floor(R() * 3)]) : r < 5 ? STONE[Math.floor((k * 0.37 + R()) % 4)] : WEED[Math.floor(R() * 3)], q = (r === 3 || r === 4 ? 0.86 + 0.24 * W[k][2] : 0.95 + 0.1 * R()); T.quad(P(k, r), P(k + 1, r), P(k + 1, r + 1), P(k, r + 1), hex, o.haze, 0, r > 4 ? null : ref, q); }
    return { at };
  }
  const CRATER = { bearing: 0.42, dist: 3250 }, GIB = { bearing: 1.52, dist: 2800 };
  function greece(seed) {
    const R = random(seed * 101 + 53), g = new THREE.Group(), T = farTris(), T2 = farTris(), a = CRATER.bearing, b = GIB.bearing, bare = [0x9b9270, 0x8a8763, 0xa79a78, 0x7d8060], stone = [0xb5a78e, 0xa2937c, 0xc4b79d]; g.name = 'backdrop-greece';
    wall(T2, R, { dist: 7300, deep: 1300, lo: 380, hi: 1300, haze: 0.56, kind: 4, cols: [0x6a7890, 0x7886a0, 0x959cb0], az: [-0.3, 3.35], n: 84, gaps: [[a, 0.5, 0.12], [b, 0.3, 0.2], [2.5, 0.25, 0.25]], rough: 1.1 });
    // islands: long low backs, one or two tops each, thinner and bluer the farther off
    for (const [az, dist, half, h, haze] of [[-0.14, 5400, 1500, 330, 0.5], [0.98, 5600, 1700, 420, 0.5], [1.12, 4300, 760, 190, 0.36], [1.98, 5200, 1900, 470, 0.47], [2.22, 3900, 1050, 240, 0.32], [2.86, 4700, 1500, 360, 0.42], [3.2, 3600, 800, 210, 0.3]]) {
      const t = [[-0.35 + 0.2 * R(), 0.75 + 0.25 * R(), 0.42], [0.25 + 0.25 * R(), 0.55 + 0.45 * R(), 0.34], [0.66, 0.3 + 0.2 * R(), 0.26]], w = curve(R), flip = R() < 0.5 ? -1 : 1;
      const ridge = (u) => { const x = (u / half) * flip; let k = 0.14; for (const [p, q, s] of t) k = Math.max(k, q * Math.max(0, 1 - (Math.abs(x - p) / s) ** 1.5 * 0.62)); return h * (k + 0.08 * w(u / 130)) * ss(1, 0.8, Math.abs(x)); };
      seaHill(T, R, { bearing: az + (R() - 0.5) * 0.05, dist, half, deep: h * 1.7, ridge, foot: stone, bare: (u, f) => (f > 0.7 ? 0.4 : 0.14), scrub: bare, haze });
    }
    // the crater: its near rim with the town on it, the far island across the gap, black lava between, an islet with a pale cap
    const w = curve(R), W2 = curve(R), crest = (u) => (232 + 74 * Math.exp(-(((u + 620) / 420) ** 2)) + 96 * Math.exp(-(((u - 1000) / 330) ** 2)) + 30 * (w(u / 210 + 9) - 0.5) + 12 * (w(u / 60 + 30) - 0.5)) * ss(1720, 1380, Math.abs(u)) + 6;
    const M = rim(T2, R, { ...CRATER, half: 1700, crest, bend: 620, haze: 0.15, cap: 62, red: [260, 420] });
    const M2 = rim(T2, R, { bearing: a + 0.5, dist: 3700, half: 720, crest: (u) => (205 + 46 * (W2(u / 260) - 0.3) + 10 * W2(u / 50 + 20)) * ss(740, 500, Math.abs(u)) + 6, bend: 260, haze: 0.22, cap: 40, red: [-200, 160] });
    // the town: heaped on the brow, spilling down the pale rock under it, thickest at two places; a line of houses between and a few far along
    const mid = [[-60, 300, 1], [560, 170, 0.8]], down = (u) => mid.reduce((m, [p, q, z]) => Math.max(m, z * Math.exp(-(((u - p) / q) ** 2))), 0);
    cubes(T2, R, 620, (k) => { const [p, q] = mid[k % 3 ? 0 : 1], u = k % 9 === 8 ? -900 + 1900 * R() : p + q * 1.25 * (R() + R() + R() - 1.5), H = M.crest(u), t = R() ** 1.3 * down(u), y = H - 3 - t * H * 0.3, back = R() < 0.35 * down(u); return back ? [M.at(u, M.face(u) + 34 + 40 * R(), H + 4 + 20 * R() * down(u)), 1.25] : [M.at(u, M.front(u, y) - 8 - 6 * R(), y), 1.25]; }, 0.09);
    cubes(T2, R, 60, () => { const u = 60 + 250 * (R() + R() - 1), y = M2.crest(u) - 4; return [M2.at(u, M2.front(u, y) - 6, y), 1.15]; }, 0.18);
    { // a zigzag stair from the town down to a little harbour
      const u0 = 150, H = M.crest(u0), N = 9, P = Array.from({ length: N + 1 }, (_, q) => { const t = q / N, u = u0 + 150 * t + (q & 1 ? 34 : -34) * (0.6 + 0.4 * t), y = H * 0.74 * (1 - t) + 6; return [u, M.front(u, y) - 16, y]; });
      for (let q = 0; q < N; q++) { const [A, B] = [P[q], P[q + 1]]; T2.quad(M.at(A[0], A[1], A[2] - 2.2), M.at(B[0], B[1], B[2] - 2.2), M.at(B[0], B[1], B[2] + 2.2), M.at(A[0], A[1], A[2] + 2.2), 0xefe6d6, 0.1, 0, [0, SEA, 0].map((v, e) => (e === 1 ? v : M.at(A[0], 9000, 0)[e]))); }
      cubes(T2, R, 26, () => { const u = P[N][0] + 130 * (R() - 0.5); return [M.at(u, M.front(u, 2) - 34 - 10 * R(), 3 + 8 * R()), 1]; }, 0.09);
    }
    crag(T2, R, { at: M.at, y: (u) => M.crest(u) * 0.8, v: (u) => M.face(u) - 60, fall: () => 1.2 }, -760, 1, 64, 88, [0x6a5560, 0x5a4a55, 0x7d6664], 0.14, 3); // (the stump of an older wall, standing off the brow)
    const lava = [0x37343b, 0x2f2d34, 0x433d41], ash = [0x4b4446, 0x8f7a4c, 0x3e3a40, 0xa08a55];
    for (const [az, dist, half, h, top] of [[a + 0.07, 2480, 520, 92, ash], [a - 0.2, 2560, 260, 62, ash], [a + 0.33, 2900, 95, 46, [0xcfc2a8, 0xd9cdb5, 0xbfb196]]]) { const v = curve(R); seaHill(T2, R, { bearing: az, dist, half, deep: h * 2.2, ridge: (u) => h * (0.45 + 0.4 * Math.max(0, 1 - (u / half) ** 2) + 0.3 * (v(u / 46) - 0.4)) * ss(1, 0.7, Math.abs(u) / half) + 1, foot: lava, bare: () => (top === ash ? 0.45 : 0.1), scrub: top, haze: 0.1 }); }
    // the rock, its town at the low end, the causeway to it
    const Q = mesa(T2, R, { ...GIB, a: 640, b: 300, h: 275, haze: 0.16 });
    town(T2, R, 90, (u, t) => Q.at(-470 + u * 150, -300 + Math.abs(u) * 70 + t * 70, 10 + t * 60), (p) => { const l = Math.hypot(p[0], p[2]); return [p[2] / l, -p[0] / l]; }, 0.16);
    g.add(...mesh(T), ...mesh(T2, true)); g.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; } }); return g;
  }
  return { japan, england, riviera, greece, island, mesh, mats: [mat, low, high] };
}
