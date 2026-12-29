import * as THREE from 'three';

// The sky (upgrade item 109; design/zones/sky.md): a dome of flat printed bands with the
// sun or the moon in it, and clouds as low-poly shapes: level bases, heaped tops, in rows
// that shrink to the horizon by true perspective.
//
//   const sky = createSky(sunDir);   scene.add(sky.mesh);   climate.update(dt, { sky: sky.uniforms })
//   driveSky(uniforms, {…})          (climate.js) the clouds' colours and kinds for the hour, season, weather
//
// The clouds are drawn after the dome and before everything else, at the far plane, with no
// depth of their own. They are only ever seen from the middle, so their order is fixed when
// they are built: far facets first, the hidden ones left out. One draw.
// Kinds: 0 fair heaps, 1 long banks, 2 tower, 3 streaks, 4 lightning. A cloud comes in when
// its kind's weight passes its own turn, growing from its base.
// Alpha: 2 = open sky (the god rays, lens.js), 1 = cloud, which stops them.

const HOURS = [ // light, middle, dark: morning, day, evening, night
  [0xfff0e2, 0xdcd3e0, 0xa4abc8], [0xffffff, 0xdde7f5, 0xa6b9d8], [0xffb47c, 0xcb8c88, 0x786a8e], [0x46557f, 0x18233f, 0x0a1123],
].map((r) => r.map((h) => new THREE.Color(h)));
const LAND = [[0xffeeda, 0x8c94b6], [0xffffff, 0x8b9dc2], [0xffbd90, 0x6e6993], [0x2c3860, 0x151c38]].map((r) => r.map((h) => new THREE.Color(h))); // far land, lit and in shade

function build(belt) {
  let s = 90210; const R = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (a, b) => a + (b - a) * R(), F = []; // facets: { p: 9 numbers, n, c: centre, k: [kind, turn, haze, tone] , d }
  const ball = (detail) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, V = [], key = new Map(), T = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], q = v.map((x) => x.toFixed(4)).join(); if (!key.has(q)) { key.set(q, V.length); V.push(v); } T.push(key.get(q)); } return { V, T }; };
  const B1 = ball(1), B2 = ball(2);
  // One cloud: lobes [x across, y up from the base, z away, rx, ry, rz] at bearing az, distance far (km), its base `low` km up.
  function cloud(kind, turn, az, far, low, haze, L, detail = 1) {
    const S = Math.sin(az), C = Math.cos(az), at = (x, y, z) => [S * (far + z) + C * x, low + y, C * (far + z) - S * x], c = at(0, 0, 0), top = Math.max(...L.map((l) => l[1] + l[4])), { V, T } = detail === 2 ? B2 : B1;
    L.forEach((l, me) => {
      const a = R() * 6.28, ca = Math.cos(a), sa = Math.sin(a), W = V.map(([x, y, z]) => { const j = r2(0.86, 1.12), u = x * ca - z * sa, w = x * sa + z * ca; return [l[0] + u * l[3] * j, Math.max(0, l[1] + y * l[4] * j), l[2] + w * l[5] * j]; });
      for (let t = 0; t < T.length; t += 3) {
        const q = [W[T[t]], W[T[t + 1]], W[T[t + 2]]], m = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k]) / 3);
        if (L.some((o, k) => k !== me && ((m[0] - o[0]) / o[3]) ** 2 + ((m[1] - o[1]) / o[4]) ** 2 + ((m[2] - o[2]) / o[5]) ** 2 < 0.8) && m[1] > 0.001) continue; // (inside another lobe)
        const P = q.map((v) => at(...v)), e = [0, 1, 2].map((k) => P[1][k] - P[0][k]), f = [0, 1, 2].map((k) => P[2][k] - P[0][k]);
        const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], ln = Math.hypot(...n); if (ln < 1e-9) continue;
        const M = at(...m), d = Math.hypot(...M); if ((n[0] * M[0] + n[1] * M[1] + n[2] * M[2]) >= 0) continue; // (its far side)
        F.push({ p: P.flat(), n: n.map((v) => v / ln), c, k: [kind, turn, haze, m[1] / top + r2(-0.09, 0.09)], d });
      }
    });
  }
  const GA = 2.39996;
  if (belt) { // long flat clouds before Fuji, and a cap over its top: built round its bearing at their true distance (km; belt: { az, far, h, low })
    const { az, far, h, low } = belt;
    for (const [i, u, y, w] of [[0, -0.27, 0.3, 1.5], [1, 0.05, 0.22, 2.1], [2, 0.3, 0.36, 1.2], [3, -0.02, 0.45, 0.8]]) { const n = 8, L = []; for (let k = 0; k < n; k++) { const q = (k + 0.5) / n * 2 - 1, hh = w * 0.09 * (1.2 - q * q) * r2(0.7, 1.3); L.push([q * w * 0.9, hh * 0.2, r2(-0.1, 0.1), w / n * r2(1.4, 2), hh, w / n * 1.4]); } cloud(5, 0.1 + i * 0.2, az + u * 0.8, far * 0.62, low + (h * y) * 0.62, 0.12, L); }
    { const L = []; for (let k = 0; k < 7; k++) { const q = k / 6 * 2 - 1; L.push([q * 0.5 + 0.12, 0.03, 0, 0.24, 0.1 * (1.25 - q * q), 0.24]); } cloud(6, 0.4, az, far * 0.93, low + h * 0.955, 0.12, L); }
  } else {
  // Fair heaps: near ones with shape, then rows closing up toward the horizon.
  const heap = (w, h, n) => { const L = []; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, k = Math.sqrt(1 - u * u * 0.75), r = w / n * r2(0.95, 1.35); L.push([u * w * 0.72, r * 0.25, r2(-0.2, 0.2) * w, r * 1.05, h * k * r2(0.42, 0.62), r]); } const m = Math.max(2, Math.round(n * 0.6)), o = r2(-0.25, 0.25); for (let i = 0; i < m; i++) { const u = (i + 0.5) / m * 2 - 1, r = w / n * r2(0.8, 1.1); L.push([(u * 0.42 + o) * w, h * r2(0.42, 0.6), r2(-0.12, 0.12) * w, r, h * r2(0.34, 0.46), r * 0.9]); } L.push([(o + r2(-0.1, 0.1)) * w, h * 0.82, 0, w / n * 0.8, h * 0.3, w / n * 0.8]); return L; };
  for (let i = 0; i < 13; i++) { const far = [3.6, 5.2, 4.4, 6.8, 8.4][i % 5] * r2(0.92, 1.1), w = r2(0.75, 1.35) * (0.75 + far * 0.11); cloud(0, 0.06 + 0.8 * ((i * 0.618) % 1), i * GA + r2(-0.15, 0.15), far, 0.95, 0.05 + far * 0.012, heap(w, w * r2(0.5, 0.75), 4 + Math.floor(R() * 3)), 1); }
  for (let i = 0; i < 40; i++) { const row = [11, 15, 20, 27][i % 4], far = row * r2(0.93, 1.07), w = r2(0.8, 1.7) * (0.8 + far * 0.045); cloud(0, 0.05 + 0.75 * ((i * 0.618) % 1), i * GA * 1.31 + r2(-0.1, 0.1), far, 0.95, Math.min(0.62, 0.1 + far * 0.019), heap(w, w * r2(0.36, 0.55), 3 + Math.floor(R() * 2)), 1); }
  // Banks: long, level, low in height.
  for (let i = 0; i < 34; i++) { const far = [4.2, 6.5, 9, 14, 21][i % 5] * r2(0.9, 1.1), w = r2(1.5, 2.6) * (0.75 + far * 0.07), n = 7 + Math.floor(R() * 4), L = []; for (let k = 0; k < n; k++) { const u = (k + 0.5) / n * 2 - 1, r = w / n * r2(1.3, 1.9), h = w * 0.17 * (1.15 - u * u * 0.8) * r2(0.7, 1.35); L.push([u * w * 0.9, h * 0.2, r2(-0.25, 0.25) * w * 0.5, r, h, r * 1.2]); } cloud(1, 0.05 + 0.8 * ((i * 0.618) % 1), i * GA * 1.17, far, 1.05, Math.min(0.55, 0.06 + far * 0.018), L, 1); }
  // The tower: one great heap, 10 km high, far out to sea; a lesser one inland.
  for (const [turn, az, far, k] of [[0.25, 1.05, 34, 1], [0.6, -1.9, 40, 0.8]]) { const L = [], rows = [[7.2, 0.5, 6, 1.7], [6.0, 2.2, 5, 1.9], [4.4, 4.2, 4, 1.85], [2.9, 6.1, 3, 1.6], [1.3, 7.8, 2, 1.35], [0, 9, 1, 1.15]];
    for (const [w, y, n, r] of rows) for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; L.push([(u * w + y * 0.16 + r2(-0.5, 0.5)) * k, (y + r2(-0.35, 0.5)) * k, r2(-0.8, 0.5) * k, r * r2(0.9, 1.25) * k, r * r2(0.85, 1.15) * k, r * k]); }
    cloud(2, turn, az, far, 0.9, 0.3, L, 1); }
  // Streaks: combed lines 7 km up, all one way.
  for (let g = 0; g < 9; g++) { const az = g * GA, far = r2(10, 24), cx = Math.sin(az) * far, cz = Math.cos(az) * far, wx = 0.42, wz = 0.91, c = [cx, 7, cz], n = 6 + Math.floor(R() * 5); for (let i = 0; i < n; i++) { const o = (i - n / 2) * r2(0.55, 0.8), a0 = r2(-6.5, -2), a1 = r2(3, 9), w = r2(0.05, 0.15), Q = (a, b) => [cx + wx * a - wz * b, 7, cz + wz * a + wx * b], hook = r2(0.08, 0.3), P = [Q(a0, o - w), Q(a0 + (a1 - a0) * 0.3, o + w), Q(a0 - 0.5, o + hook), Q(a1, o + r2(-0.1, 0.1))]; for (const t of [[0, 1, 2], [0, 3, 1]]) F.push({ p: t.flatMap((k) => P[k]), n: [0, 1, 0], c, k: [3, 0.1 + 0.85 * ((g * 0.618) % 1), 0.55, 0.9], d: 90, both: true }); } }
  // Lightning: one white fork from the cloud's base to the horizon.
  { const far = 9, w = (y) => 0.03 + 0.05 * y, P = [[0, 1.6]]; for (let k = 1; k <= 7; k++) P.push([P[k - 1][0] + r2(-0.26, 0.3), 1.6 * (1 - k / 7)]); const line = (Q, m) => { for (let k = 1; k < Q.length; k++) { const [a, b] = [Q[k - 1], Q[k]], u = w(a[1]) * m, v = w(b[1]) * m; for (const t of [[[a[0] - u, a[1]], [a[0] + u, a[1]], [b[0] + v, b[1]]], [[a[0] - u, a[1]], [b[0] + v, b[1]], [b[0] - v, b[1]]]]) F.push({ p: t.flatMap(([x, y]) => [x, y, far]), n: [0, 1, 0], c: [0, 0, far], k: [4, 0.5, 0, 1], d: 5, both: true }); } }; line(P, 1); line([P[2], [P[2][0] + 0.3, P[2][1] - 0.22], [P[2][0] + 0.36, P[2][1] - 0.46], [P[2][0] + 0.66, P[2][1] - 0.66]], 0.6); line([P[4], [P[4][0] - 0.25, P[4][1] - 0.2], [P[4][0] - 0.3, P[4][1] - 0.4]], 0.5); }
  }
  F.sort((a, b) => b.d - a.d);
  const g = new THREE.BufferGeometry(), put = (name, n, f) => g.setAttribute(name, new THREE.Float32BufferAttribute(F.flatMap(f), n));
  put('position', 3, (q) => q.p); put('normal', 3, (q) => [...q.n, ...q.n, ...q.n]); put('mid0', 3, (q) => [...q.c, ...q.c, ...q.c]); put('kind', 4, (q) => [...q.k, ...q.k, ...q.k]);
  return g;
}

const V3 = (h) => ({ value: new THREE.Color(h) });
// The sky as it is now, shared: the dome and the clouds, and what takes its colour from it (surf.js: the sea; backdrop.js: far land).
export const SKY = {
  sunDir: { value: new THREE.Vector3(0.7, 0.3, 0.6) }, zenith: V3(0x3d5f9c), mid: V3(0x9fa6c4), horizon: V3(0xf4ab70), glow: V3(0xffc27a), disc: V3(0xfff0cc),
  night: { value: 0 }, cloud: { value: 0 },
  moon: { value: 0 }, phase: { value: 0 },   // the disc is the moon; its phase, 0 full … 0.5 new
  sheet: { value: 0 }, low: { value: 0 },    // the rain's grey ceiling; the pink band opposite a low sun
  lit: V3(0xffffff), halfTone: V3(0xdde7f5), dark: V3(0xa6b9d8), kinds: { value: new THREE.Vector4(1, 0, 0, 0) }, turn: { value: 0 }, bolt: { value: new THREE.Vector2(0, 0) },
  landLit: V3(0xffffff), landShade: V3(0x8ea0c4), // far land's two tones
  mist: { value: 0 },                        // how far the weather has closed in on the far land (0 … 1)
  wind: { value: 0.1 }, dull: { value: 0 },  // white horses on the sea; its colour gone grey
  glint: { value: 0 },                       // the road of light under the sun or moon
  lines: { value: new THREE.Vector4(0.5, 1.3, 1.3, 0) }, // snow lines (share of the height): Fuji, the fells, the ranges; w: Fuji red
  lightPool: { value: new THREE.Vector4(0, 0, 0, 900) }, // the lit patch on the sea under a gap in the cloud: where (from the camera), how strong, how wide (weather.js)
  belt: { value: new THREE.Vector2(0, 0) },  // cloud across Fuji, cloud on its top
};
// skyAt(d): the dome's colour in direction d, without stars, sun or moon.
export const SKY_GLSL = /* glsl */ `
  uniform vec3 sunDir, zenith, mid, horizon, glow; uniform float sheet, low;
  // A value in flat steps (n of them per unit), each edge soft by about a pixel:
  // the sky laid in as a few flat bands of colour, as a printed sky is.
  float bands(float x, float n) { float y = x * n, w = fwidth(y) + 0.02; return (floor(y) + smoothstep(0.5 - w, 0.5 + w, fract(y))) / n; }
  vec3 skyAt(vec3 d) {
    float h = max(d.y, 0.0), hb = bands(h, 9.0);
    // Warm low down, through a lilac band, to blue overhead: in flat bands.
    vec3 c = mix(horizon, mid, smoothstep(0.0, 0.22, hb));
    c = mix(c, zenith, smoothstep(0.18, 0.45, hb)); // (flat overhead: bands there would ring the zenith)
    float s = max(dot(d, sunDir), 0.0);
    // Opposite a low sun: blue-grey at the horizon, a pink band over it.
    if (low > 0.01) {
      float away = low * smoothstep(0.25, -0.75, dot(normalize(d.xz + 1e-5), normalize(sunDir.xz)));
      float hp = bands(h, 18.0);
      c = mix(c, mix(mid, zenith, 0.3) * 0.94, away * 0.75 * (1.0 - smoothstep(0.08, 0.17, hp)));
      c = mix(c, vec3(0.80, 0.47, 0.52), away * 0.5 * smoothstep(0.1, 0.17, hp) * (1.0 - smoothstep(0.22, 0.34, hp)));
    }
    // Below the horizon (seen only past the sea's edge): the haze.
    c = mix(c, horizon * 0.92, smoothstep(0.0, -0.08, d.y));
    // The sun's glow: wide and warm along the horizon, one soft fall round the disc.
    c += glow * (pow(s, 6.0) * (0.55 + 0.45 * (1.0 - smoothstep(0.0, 0.35, h))) * 0.75 + pow(s, 90.0) * 0.42 + pow(s, 900.0) * 0.35);
    // Rain and snow: one grey ceiling, a few level bars in it, closer together lower down.
    if (sheet > 0.01) {
      float az = atan(d.x, d.z), y = 1.0 / (h + 0.13) + 0.35 * sin(az * 3.0) + 0.2 * sin(az * 7.0 + 1.3), b = sin(y * 2.6), w = fwidth(b) + 0.03;
      vec3 g = mix(horizon, mid, 0.55 + 0.45 * smoothstep(0.0, 0.3, hb)) * (1.0 - 0.12 * smoothstep(0.1 - w, 0.1 + w, b) - 0.11 * smoothstep(0.72 - w, 0.72 + w, b));
      c = mix(c, g, sheet * smoothstep(-0.02, 0.05, d.y));
    }
    return c;
  }`;

const plain = (o) => { const m = new THREE.ShaderMaterial({ uniforms: SKY, depthWrite: false, fog: false, ...o }); m.userData.outlineParameters = { visible: false }; return m; };
// near: standing in the world (the belt before Fuji), not out at the far plane.
const cloudMat = (near) => plain({
    side: THREE.DoubleSide,
    vertexShader: `uniform vec4 kinds; uniform vec2 bolt; uniform float turn; uniform vec3 sunDir, lit, half_, dark, horizon, mid; uniform vec2 belt; uniform float mist;
      attribute vec3 mid0; attribute vec4 kind; varying vec3 vC;
      vec3 yaw(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
      void main() {
        float w = kind.x < 0.5 ? kinds.x : kind.x < 1.5 ? kinds.y : kind.x < 2.5 ? kinds.z : kind.x < 3.5 ? kinds.w : kind.x < 4.5 ? bolt.x : kind.x < 5.5 ? belt.x : belt.y;
        float grow = smoothstep(kind.y - 0.05, kind.y + 0.12, w), a = kind.x > 4.5 ? 0.0 : kind.x > 3.5 ? bolt.y : kind.x > 1.5 && kind.x < 2.5 ? turn * 0.3 : turn;
        vec3 p = yaw(mix(mid0, position, grow), a), n = yaw(normal, a), v = normalize(p);
        float h = kind.w, sun = dot(n, sunDir), k = sun * 0.62 + n.y * 0.2 + (h - 0.42) * 0.85;
        // Three flat tones: lit on the sun's side, the base and the far side dark; a bright edge where the sun is behind.
        float edge = (1.0 - smoothstep(0.12, 0.42, abs(dot(n, v)))) * smoothstep(0.8, 0.98, dot(v, sunDir));
        vec3 c = k > 0.24 ? lit : k > -0.08 ? half_ : dark;
        c = mix(c, k > 0.24 ? half_ : dark, 0.22 * fract(h * 7.3)); // (no two facets quite alike)
        c = mix(c, lit * 1.1, edge * 0.8);
        c = mix(c, mix(horizon, mid, smoothstep(0.02, 0.2, v.y)), max(kind.z, kind.x > 4.5 ? mist : 0.0));
        vC = kind.x > 3.5 && kind.x < 4.5 ? vec3(1.6, 1.6, 1.9) : c;
        #ifdef NEAR
          vec4 q = projectionMatrix * modelViewMatrix * vec4(p * 1000.0, 1.0);
          gl_Position = grow < 0.002 ? vec4(2.0, 2.0, 2.0, 1.0) : q;
        #else
          vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * p * 100.0, 1.0);
          gl_Position = grow < 0.002 ? vec4(2.0, 2.0, 2.0, 1.0) : q.xyww;
        #endif
      }`.replaceAll('half_', 'halfTone'),
    fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);
      #include <colorspace_fragment>
    }`,
    ...(near ? { defines: { NEAR: 1 }, transparent: true, blending: THREE.NoBlending } : {}),
});
export function fujiClouds(o) { const m = new THREE.Mesh(build(o), cloudMat(true)); m.name = 'fuji-clouds'; m.frustumCulled = false; m.renderOrder = 0.2; m.raycast = () => {}; return m; }

export function createSky(sunDir) {
  const uniforms = SKY; uniforms.sunDir.value.set(...sunDir);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 48, 24), plain({
    side: THREE.BackSide,
    vertexShader: `varying vec3 vDir;
      void main() { vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: SKY_GLSL + `uniform vec3 disc; uniform float night, moon, phase; varying vec3 vDir;
      vec3 hash33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0), s = max(dot(d, sunDir), 0.0);
        vec3 c = skyAt(d);
        if (night > 0.01 && d.y > 0.03) { // stars of three sizes, none in the haze
          vec3 q = floor(d * 150.0), r = hash33(q);
          if (r.x > 0.9955) {
            float k = r.y, size = k > 0.93 ? 0.0024 : k > 0.65 ? 0.0016 : 0.0011, e = length(d - normalize(q + 0.3 + 0.4 * hash33(q + 19.0)));
            c += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.92, 0.8), r.z) * (1.0 - smoothstep(size * 0.6, size, e)) * (0.35 + 0.65 * k) * night * smoothstep(0.06, 0.28, h);
          }
        }
        vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), sunDir)), up = cross(sunDir, rt);
        vec2 q = vec2(dot(d, rt), dot(d, up)) / 0.01745; q = mat2(0.94, 0.34, -0.34, 0.94) * q;
        float r = length(q), aa = fwidth(r);
        if (s > 0.9997) { // the disc, 2 degrees across: the sun, or the moon in its phase
          float in1 = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
          float a = cos(phase * 6.2832), edge = -a * sqrt(max(0.0, 1.0 - q.y * q.y)), side = phase > 0.5 ? -q.x : q.x;
          float on = mix(1.0, smoothstep(edge - aa, edge + aa, side), moon);
          float mare = 1.0 - 0.13 * moon * step(length(q - vec2(-0.25, 0.3)), 0.42) - 0.1 * moon * step(length(q - vec2(0.35, -0.1)), 0.3);
          c = mix(c, mix(c * 1.25 + 0.006, disc * mix(1.6, 0.98, moon) * mare, on), in1);
        }
        gl_FragColor = vec4(c, 2.0); // (2: open sky, for the god rays: the sea writes no depth and would pass for it)
        #include <colorspace_fragment>
      }`,
  }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  dome.onBeforeRender = (r, sc, cam) => dome.position.copy(cam.position);
  const clouds = new THREE.Mesh(build(), cloudMat(false));
  clouds.name = 'clouds'; clouds.frustumCulled = false; clouds.renderOrder = -9; clouds.raycast = dome.raycast = () => {};
  dome.add(clouds);
  return { mesh: dome, uniforms };
}
const grey = new THREE.Color();
// hours: how much of morning, day, evening, night; seasons: Vector4; W: climate.js's weather now; days: how many have gone by.
export function driveSky(sky, { dt, hours, seasons, W, days, flash, morningMist = 0 }) {
  if (!sky.kinds) return;
  const ss = THREE.MathUtils.smoothstep, cl = W.cloud, night = hours[3];
  const sheet = Math.min(1, Math.max(W.rain / 0.6, W.snow / 0.55, W.fog * 1.1) * 0.95), clear = 1 - ss(cl, 0.15, 0.55), dry = 1 - ss(sheet, 0.35, 0.95);
  const streak = (seasons.z * 0.75 + seasons.x * 0.25 * hours[0] + seasons.w * 0.3) * clear, tower = Math.max(seasons.y * (hours[1] * 0.8 + hours[2]) * clear, W.storm);
  sky.kinds.value.set(clear * (0.85 - 0.45 * seasons.z - 0.35 * seasons.w - 0.3 * tower), ss(cl, 0.2, 0.6) * dry + 0.35 * W.storm, tower, streak);
  ['lit', 'halfTone', 'dark'].forEach((k, n) => { const c = sky[k].value.setRGB(0, 0, 0); hours.forEach((w, h) => { const q = HOURS[h][n]; c.r += q.r * w; c.g += q.g * w; c.b += q.b * w; }); grey.setScalar(c.r * 0.3 + c.g * 0.59 + c.b * 0.11); c.lerp(grey, cl * 0.7).multiplyScalar(1 - cl * [0.12, 0.25, 0.38][n] - 0.25 * W.storm); if (flash) c.lerp(grey.setRGB(0.9, 0.92, 1), flash * 0.5); });
  sky.sheet.value = sheet; sky.moon.value = night > 0.5 ? 1 : 0; sky.phase.value = [0.44, 0.36, 0.25, 0.12, 0, 0.88, 0.75, 0.62][((days + 4) % 8 + 8) % 8];
  sky.low.value = (1 - ss(sky.sunDir.value.y, 0.28, 0.5)) * (1 - ss(night, 0.05, 0.5)) * (1 - cl);
  sky.turn.value = (sky.turn.value + dt * (0.0007 + 0.0012 * cl + 0.0016 * W.storm)) % 6.283185;
  if (flash > 0.55 && !sky.bolt.value.x) sky.bolt.value.set(1, Math.random() * 3.4 - 0.3); else if (flash < 0.5) sky.bolt.value.x = 0;
  // the far land and the sea
  ['landLit', 'landShade'].forEach((k, n) => { const c = sky[k].value.setRGB(0, 0, 0); hours.forEach((w, h) => { const q = LAND[h][n]; c.r += q.r * w; c.g += q.g * w; c.b += q.b * w; }); grey.setScalar(c.r * 0.3 + c.g * 0.59 + c.b * 0.11); c.lerp(grey, cl * 0.6).multiplyScalar(1 - cl * (n ? 0.1 : 0.35)); });
  sky.mist.value = ss(Math.max(W.fog, morningMist * 0.3), 0.1, 0.42);
  sky.wind.value = Math.max(0.1 + 0.18 * seasons.w, cl * 0.6 - W.fog * 0.5, W.storm);
  sky.dull.value = Math.min(1, W.rain * 0.45 + W.snow * 0.35 + W.storm * 0.4 + W.fog * 0.3);
  sky.glint.value = (1 - ss(cl, 0.2, 0.75)) * (0.55 + 0.45 * hours[2] + 0.2 * hours[0] - 0.05 * night) * (1 - 0.7 * 4 * hours[2] * night);
  const h1 = Math.abs(Math.sin((days + 1) * 12.9898) * 43758.5453) % 1, h2 = Math.abs(Math.sin((days + 1) * 78.233) * 43758.5453) % 1;
  sky.lines.value.set(0.52 * seasons.x + 1.02 * seasons.y + 0.86 * seasons.z + 0.4 * seasons.w, 1.4 * (1 - seasons.w) + (0.62 - 0.35 * W.snow) * seasons.w, 1.5 * (1 - seasons.w) + (0.8 - 0.5 * W.snow) * seasons.w,
    Math.min(1, (0.35 * seasons.y + 0.45 * seasons.z) * (1 + (h2 < 0.35 ? 1.6 : 0.2) * (hours[0] + 0.6 * hours[2]))));
  sky.belt.value.set(h1 < 0.6 ? 0.35 + h2 * 0.65 : 0, h2 > 0.62 && cl < 0.3 ? 1 : 0);
}
