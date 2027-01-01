import * as THREE from 'three';
import { SKY } from './sky.js';

// What falls and what hangs in the air (upgrade items 110 and 111; design/zones/weather.md, god-rays.md): rain in loose
// bundles that lean with the car's speed, faceted snowflakes, folded petals and leaves that turn as they come down, far
// showers, rays through a gap in broken cloud, and level sheets of mist in the valleys on still mornings.
//
//   const air = createWeather(scene);
//   air.update(dt, { camera, W, wet, bright, flash, hours, morningMist })   (climate.js, each frame)
//   air.show(true | false)                  everything drawn, whatever the weather (warmUp: the shaders compile then)
//   FALL.setCover(list)                     world.js: the roofed lengths of road near by: [ax, az, bx, bz] each
//   FALL.petals = { amount, autumn, ground, push: [x, y, z, k] }   (world.js: near the trees that shed them)
//
// The falling pieces are placed in the vertex shader: a seed each, wrapped in a box round whichever camera draws them,
// and nothing is sent but where the wind has carried them all (kept as a running offset: a change of wind never makes
// them jump). No rain, snow or petal falls under a tunnel's roof.

const COVERS = 12, BOX = 56, TALL = 26, PBOX = 46, PTALL = 15;
const cover = { value: Array.from({ length: COVERS }, () => new THREE.Vector4()) }, covers = { value: 0 };
export const FALL = {
  petals: { amount: 0, autumn: 0, ground: 0, push: [0, 0, 0, 0] },
  setCover(list) { covers.value = Math.min(COVERS, list.length); for (let k = 0; k < covers.value; k++) cover.value[k].set(...list[k]); },
};
const COMMON = /* glsl */ `
  uniform vec4 cover[${COVERS}]; uniform int covers; uniform vec3 off;
  bool roofed(vec2 p) {
    for (int i = 0; i < ${COVERS}; i++) { if (i >= covers) break; vec2 a = cover[i].xy, b = cover[i].zw - a, q = p - a; float L = length(b); b /= L; float t = dot(q, b); if (t > 0.0 && t < L && abs(b.x * q.y - b.y * q.x) < 9.0) return true; }
    return false;
  }
  vec3 wrap(vec3 seed, vec3 box) { return mod(seed + off - vec3(cameraPosition.x, cameraPosition.y, cameraPosition.z), box); }
  const vec4 NONE = vec4(2.0, 2.0, 2.0, 1.0);`;

export function createWeather(scene) {
  let s = 4711; const R = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (a, b) => a + (b - a) * R();
  const speed = new WeakMap(); let clock = 0, showAll = false;
  // A cloud of N pieces, each a copy of a small flat shape (verts: [x, y, tone] …).
  function pieces(name, N, shape, index, seeds, rnds, U, vertex, fragment, order = 6) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(shape, 3)); g.setIndex(index);
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(seeds), 3)); g.setAttribute('rnd', new THREE.InstancedBufferAttribute(new Float32Array(rnds), 4));
    const uniforms = { cover, covers, off: { value: new THREE.Vector3() }, go: { value: new THREE.Vector3() }, ...U };
    const m = new THREE.ShaderMaterial({ uniforms, vertexShader: COMMON + vertex, fragmentShader: fragment, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    m.userData.outlineParameters = { visible: false };
    const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = order; mesh.raycast = () => {}; mesh.userData.noMirror = mesh.userData.once = true;
    // How fast the camera drawing it moves (split view: each its own).
    mesh.onBeforeRender = (r, sc, cam) => {
      let v = speed.get(cam); if (!v) speed.set(cam, v = { p: cam.position.clone(), t: clock, v: new THREE.Vector3() });
      const dt = clock - v.t;
      if (dt > 0.001) { const f = v.p.sub(cam.position).multiplyScalar(-1 / dt); if (f.length() > 140 || dt > 0.5) f.set(0, 0, 0); v.v.lerp(f, Math.min(1, dt * 5)); v.p.copy(cam.position); v.t = clock; }
      uniforms.go.value.copy(v.v); m.uniformsNeedUpdate = true;
    };
    scene.add(mesh);
    return { mesh, u: uniforms, g, N, share(k) { g.instanceCount = Math.round(N * Math.min(1, k)); mesh.visible = showAll || g.instanceCount > 0; if (showAll) g.instanceCount = Math.max(1, g.instanceCount); } };
  }
  const flat = 'varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, vC.a * (2.0 - vC.a));\n#include <colorspace_fragment>\n}';

  // ---- rain: bundles of long lines at one slant ----
  const rainN = 4200, bs = [], br = [];
  for (let b = 0; b < rainN / 7; b++) { const c = [R() * BOX, R() * TALL, R() * BOX], big = R(); for (let k = 0; k < 7; k++) { bs.push(c[0] + r2(-1.3, 1.3), c[1] + r2(-2.2, 2.2), c[2] + r2(-1.3, 1.3)); br.push(R(), big, r2(0.7, 1.3), R()); } }
  const rain = pieces('rain', rainN, [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3], bs, br,
    { wind: { value: 2 }, tone: { value: new THREE.Color() }, alpha: { value: 0.5 } }, /* glsl */ `
    attribute vec3 seed; attribute vec4 rnd; uniform vec3 go, tone; uniform float wind, alpha; varying vec4 vC;
    void main() {
      vec3 p = wrap(seed, vec3(${BOX}.0, ${TALL}.0, ${BOX}.0)) - vec3(${BOX / 2}.0, 9.0, ${BOX / 2}.0);
      float d = length(p), fast = length(go.xz);
      if (d < 1.6 || roofed(p.xz + cameraPosition.xz)) { gl_Position = NONE; return; }
      // The way it seems to come: its own fall less the car's going, never past about 65 degrees.
      vec3 v = vec3(wind, -13.0, 0.0) - vec3(go.x, 0.0, go.z) * min(1.0, 24.0 / max(fast, 0.01)); vec3 way = normalize(v);
      float ahead = dot(p / d, go / max(length(go), 0.01)); // (straight ahead, at speed: few, so that the road is clear)
      if (rnd.w < smoothstep(8.0, 40.0, fast) * smoothstep(0.8, 0.97, ahead) * 0.85) { gl_Position = NONE; return; }
      float px = d * 2.0 / (projectionMatrix[1][1] * 720.0), w = max((rnd.y > 0.7 ? 0.014 : 0.008), px * 0.8), len = (0.55 + 0.018 * min(fast, 40.0)) * rnd.z * (rnd.y > 0.7 ? 1.5 : 1.0);
      vec3 side = normalize(cross(way, p));
      p += side * position.x * w * (1.0 - 0.6 * position.y) - way * position.y * len;
      vC = vec4(tone, alpha * (rnd.y > 0.7 ? 1.0 : 0.72) * (1.0 - 0.55 * smoothstep(12.0, 28.0, d)) * (1.0 - 0.6 * position.y) * smoothstep(1.6, 3.0, d));
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
    }`, flat);

  // ---- snow: six-sided flakes in two tones; few large, many small ----
  const snowN = 3600, ss = [], sr = [];
  for (let k = 0; k < snowN; k++) { ss.push(R() * BOX, R() * TALL, R() * BOX); sr.push(R(), Math.pow(R(), 4), R() * 6.28, R()); }
  const hex = [], hexI = []; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, b = a + Math.PI / 3, t = k % 2; hex.push(0, 0, t, Math.cos(a), Math.sin(a), t, Math.cos(b), Math.sin(b), t); hexI.push(k * 3, k * 3 + 1, k * 3 + 2); }
  const snow = pieces('snowfall', snowN, hex, hexI, ss, sr, { t: { value: 0 }, light: { value: 1 }, small: { value: 0 } }, /* glsl */ `
    attribute vec3 seed; attribute vec4 rnd; uniform float t, light, small; varying vec4 vC;
    void main() {
      vec3 p = wrap(seed + vec3(sin(t * 0.9 + rnd.z) * 0.8, 0.0, cos(t * 0.7 + rnd.z) * 0.8), vec3(${BOX}.0, ${TALL}.0, ${BOX}.0)) - vec3(${BOX / 2}.0, 9.0, ${BOX / 2}.0);
      float d = length(p);
      if (d < 0.9 || roofed(p.xz + cameraPosition.xz)) { gl_Position = NONE; return; }
      float r = max(mix(0.03, 0.11, rnd.y) * (1.0 - 0.45 * small), d * 1.9 / (projectionMatrix[1][1] * 720.0)), a = rnd.z + t * (rnd.x - 0.5) * 2.0;
      vec2 q = position.xy * vec2(1.0, 0.72 + 0.28 * sin(t * 1.3 + rnd.z)); q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
      vC = vec4(mix(vec3(0.93, 0.95, 1.0), vec3(0.72, 0.78, 0.9), position.z * smoothstep(20.0, 6.0, d)) * light, 0.95 * smoothstep(0.9, 2.0, d));
      vec3 o = mat3(viewMatrix) * p; o.xy += q * r;
      gl_Position = projectionMatrix * vec4(o, 1.0);
    }`, flat);

  // ---- petals and leaves: folded in two, turning over as they fall ----
  const petN = 900, ps = [], pr = [];
  for (let k = 0; k < petN; k++) { ps.push(R() * PBOX, R() * PTALL, R() * PBOX); pr.push(R(), R(), R() * 6.28, R()); }
  const petals = pieces('petals', petN, [0, -1, 0, 0, 1, 0, 1, 0.12, 1, -1, 0.12, 1], [0, 2, 1, 0, 1, 3], ps, pr,
    { t: { value: 0 }, light: { value: 1 }, autumn: { value: 0 }, ground: { value: 0 }, push: { value: new THREE.Vector4() } }, /* glsl */ `
    attribute vec3 seed; attribute vec4 rnd; uniform float t, light, autumn, ground; uniform vec4 push; varying vec4 vC;
    void main() {
      vec3 g = mod(seed + off * vec3(0.7 + 0.6 * rnd.x, 0.75 + 0.5 * rnd.y, 0.6 + 0.8 * rnd.w) + vec3(sin(t * 1.7 + rnd.z) * 0.45, 0.0, cos(t * 1.3 + rnd.z) * 0.4) - vec3(cameraPosition.x, 0.0, cameraPosition.z), vec3(${PBOX}.0, ${PTALL}.0, ${PBOX}.0));
      vec3 p = vec3(g.x - ${PBOX / 2}.0 + cameraPosition.x, ground + g.y - 0.6, g.z - ${PBOX / 2}.0 + cameraPosition.z);
      if (roofed(p.xz)) { gl_Position = NONE; return; }
      vec3 e = p - push.xyz; float n = push.w * exp(-dot(e, e) * 0.12); p += (normalize(e + 0.01) * 1.2 + vec3(0.0, 1.3, 0.0)) * n; // (thrown up and aside by the car)
      float size = mix(0.05, 0.08 + 0.05 * rnd.y, autumn) * smoothstep(0.0, 0.5, g.y) * smoothstep(${PTALL}.0, ${PTALL - 1}.0, g.y);
      float a = t * (1.5 + 2.5 * rnd.x) + rnd.z, b = t * (0.8 + rnd.y) + rnd.z * 3.0;
      vec3 q = vec3(position.x * mix(0.62, 0.8, autumn), position.y, position.z * 0.35);
      q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz; q.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.xz;
      float k = rnd.w * 4.0;
      vec3 pink = k < 2.0 ? vec3(0.93, 0.66, 0.74) : k < 3.2 ? vec3(0.95, 0.77, 0.81) : vec3(0.86, 0.56, 0.68);
      vec3 leaf = k < 1.4 ? vec3(0.62, 0.17, 0.03) : k < 2.4 ? vec3(0.42, 0.06, 0.03) : k < 3.3 ? vec3(0.68, 0.38, 0.05) : vec3(0.3, 0.17, 0.06);
      vC = vec4(mix(pink, leaf, autumn) * light * (sin(a) * (position.x > 0.0 ? 1.0 : -1.0) > 0.1 ? 0.78 : 1.0), 1.0);
      gl_Position = projectionMatrix * viewMatrix * vec4(p + q * size, 1.0);
    }`, flat);

  // ---- far off: rays through a gap in the cloud, and showers ----
  // Rays: ray = [across (km), width, 0 at the cloud … 1 at the sea, tone]; all along the sun's own direction, so the fan
  // is only perspective. (Drawn at 0.3 of their true distance and size, this side of the far ranges.)
  const veil = (name, attrs, vertex, fragment, U) => {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of attrs) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    const m = new THREE.ShaderMaterial({ uniforms: { ...SKY, ...U }, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }); m.userData.outlineParameters = { visible: false };
    const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = -1; mesh.raycast = () => {}; mesh.userData.noMirror = mesh.userData.once = true; scene.add(mesh); return { mesh, u: m.uniforms };
  };
  const P = [], K = [], quadOf = (x0, x1, w0, w1, tone) => { for (const [side, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(side, t, 0); K.push(t ? x1 : x0, t ? w1 : w0, t, tone); } };
  const GAPS = [[0.35, 0.85, 8], [-3.3, 0.5, 6], [4.6, 0.65, 5]];
  for (const [x, half, n] of GAPS) {
    let u = -half; for (let k = 0; k < n; k++) { const w = (2 * half / n) * r2(0.35, 1.25); quadOf(x + u + w / 2, x + (u + w / 2) * 1.12, w * 0.5, w * 0.62, r2(0.45, 1)); u += (2 * half / n) * r2(0.8, 1.15); }
  }
  const rays = veil('godrays', [['position', P, 3], ['ray', K, 4]], /* glsl */ `
    attribute vec4 ray; uniform vec3 sunDir; varying vec3 vR;
    void main() {
      vec3 S = normalize(vec3(sunDir.x, max(sunDir.y, 0.16), sunDir.z)); vec2 A = normalize(sunDir.xz), X = vec2(A.y, -A.x);
      vec3 p = vec3(0.0, 1.5, 0.0); p.xz = A * 5.6 + X * (ray.x + position.x * ray.y);
      p -= S * ray.z * (1.5 / S.y);
      vR = vec3(position.x, ray.z, ray.w);
      gl_Position = projectionMatrix * viewMatrix * vec4(p * 300.0 + vec3(cameraPosition.x, -44.6, cameraPosition.z), 1.0);
    }`, /* glsl */ `
    uniform vec3 glow, lit, disc; uniform float strong; varying vec3 vR;
    void main() {
      vec3 c = mix(lit, glow, 0.45); float a;
      { float e = abs(vR.x), w = fwidth(vR.x); a = (0.6 + 0.4 * (1.0 - smoothstep(0.55 - w, 0.55 + w, e))) * (1.0 - smoothstep(1.0 - 1.5 * w, 1.0, e)) * vR.z * mix(0.5, 0.2, vR.y) * smoothstep(0.0, 0.3, vR.y) * (1.0 - smoothstep(0.92, 1.0, vR.y)); }
      a *= strong; gl_FragColor = vec4(c, a * (2.0 - a));
      #include <colorspace_fragment>
    }`, { strong: { value: 0 } });
  // Showers: flat curtains from the cloud's foot to the ground, slanting, one edge torn.
  const Q = [], F = [];
  for (const [az, far, w, lean, turn] of [[1.25, 6.2, 1.5, 0.5, 0.1], [2.35, 7.4, 2.2, 0.75, 0.5], [-1.1, 6.6, 1.7, 0.6, 0.3], [0.3, 7.8, 1.9, 0.7, 0.7]]) {
    const n = 9; for (let k = 0; k < n; k++) { const u0 = k / n * 2 - 1, u1 = (k + 1) / n * 2 - 1, d = Math.min(1, (1 - (k + 0.5) / n) * 1.7 + 0.12) * r2(0.75, 1); for (const [u, t] of [[u0, 0], [u1, 0], [u1, 1], [u0, 0], [u1, 1], [u0, 1]]) { Q.push(u * w - lean * t, t, far); F.push(az, d, turn); } }
  }
  const showers = veil('showers', [['position', Q, 3], ['fall', F, 3]], /* glsl */ `
    attribute vec3 fall; uniform float turn, amount; varying vec2 vF;
    void main() {
      float a = fall.x + turn * 0.25, s = sin(a), c = cos(a); vec3 p = vec3(s * position.z + c * position.x, (1.0 - position.y) * 1.15, c * position.z - s * position.x);
      vF = vec2(fall.y * smoothstep(fall.z, fall.z + 0.25, amount), position.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(p * 300.0 + vec3(cameraPosition.x, -44.6, cameraPosition.z), 1.0);
    }`, /* glsl */ `
    uniform vec3 dark, mid; varying vec2 vF;
    void main() { float a = vF.x * mix(0.85, 0.6, vF.y); gl_FragColor = vec4(mix(dark, mid, 0.2) * 0.55, a * (2.0 - a));
      #include <colorspace_fragment>
    }`, { amount: { value: 0 } });

  // ---- mist: level sheets low in the valleys, straight-edged, the land standing out of them ----
  const mistG = new THREE.CircleGeometry(4200, 40); mistG.rotateX(-Math.PI / 2);
  const mistU = { ...SKY, strong: { value: 0 }, drift: { value: 0 }, level: { value: 0 } };
  const mistM = (level) => { const m = new THREE.ShaderMaterial({ uniforms: { ...mistU, level: { value: level } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; uniform float level; void main() { vW = vec3(position.x + cameraPosition.x, level, position.z + cameraPosition.z); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 horizon, mid, landLit; uniform float strong, drift, level; varying vec3 vW;
      float h1(vec2 p) { p = mod(p, 289.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float sheet(vec2 p) { vec2 i = floor(p), f = p - i; float a = h1(i), b = h1(i + 1.0); return f.x > f.y ? a + (h1(i + vec2(1.0, 0.0)) - a) * f.x + (b - h1(i + vec2(1.0, 0.0))) * f.y : a + (h1(i + vec2(0.0, 1.0)) - a) * f.y + (b - h1(i + vec2(0.0, 1.0))) * f.x; }
      void main() {
        vec3 to = vW - cameraPosition; float d = length(to);
        float n = 0.7 * sheet((vW.xz + vec2(drift, level * 31.0)) / vec2(150.0, 420.0)) + 0.3 * sheet((vW.xz + vec2(drift * 1.4, 0.0)) / vec2(45.0, 130.0)), line = 0.88 - 0.33 * strong, w = min(fwidth(n), 0.2) + 0.004;
        float body = smoothstep(line - w, line + w, n), thick = smoothstep(line + 0.13 - w, line + 0.13 + w, n);
        float a = body * (0.5 + 0.28 * thick) * smoothstep(3.0, 14.0, abs(cameraPosition.y - level)) * smoothstep(25.0, 90.0, d) * (1.0 - smoothstep(2500.0, 4100.0, d));
        gl_FragColor = vec4(mix(mix(horizon, vec3(0.9), 0.3), landLit, 0.25) * (0.93 + 0.07 * thick), a * smoothstep(0.0, 0.25, strong));
        #include <colorspace_fragment>
      }` }); m.userData.outlineParameters = { visible: false }; return m; };
  const mists = [-34, -22].map((y, n) => { const m = new THREE.Mesh(mistG, mistM(y)); m.name = 'mist'; m.frustumCulled = false; m.visible = false; m.renderOrder = -0.6 + n * 0.1; m.raycast = () => {}; m.userData.noMirror = true; scene.add(m); return m; });

  const ease = (o, k, to, r) => { o[k] += (to - o[k]) * Math.min(1, r); };
  let rayS = 0, rayT = 40, mood = 0;
  const move = (o, dt, x, y, z, box, tall) => { const v = o.u.off.value; v.set((v.x + x * dt) % (box * 1000), (v.y + y * dt) % (tall * 1000), (v.z + z * dt) % (box * 1000)); };
  const sm = THREE.MathUtils.smoothstep;
  return {
    show(on) { showAll = on; for (const m of [rays.mesh, showers.mesh, ...mists]) m.visible = on || m.visible; for (const o of [rain, snow, petals]) o.share(on ? 0.01 : 0); },
    update(dt, { W, gale = 1.1, wet = 0, bright = 1, flash = 0, hours, morningMist = 0 }) {
      clock += dt;
      const wind = 1 + gale; // (the wind the car feels: climate.js)
      rain.share(W.rain > 0.03 ? W.rain : 0); rain.u.wind.value = wind; move(rain, dt, wind, -17, 0, BOX, TALL);
      rain.u.alpha.value = 0.62 + 0.25 * W.rain; rain.u.tone.value.setRGB(0.74, 0.82, 0.9).multiplyScalar(0.35 + 0.65 * bright + flash);
      snow.share(W.snow > 0.03 ? W.snow : 0); snow.u.t.value += dt; snow.u.light.value = 0.4 + 0.6 * bright; snow.u.small.value = W.storm > 0.05 ? sm(W.snow, 0.6, 1) : 0;
      move(snow, dt, 0.6 + W.storm * 26, -(1.3 + W.storm * 4), 0, BOX, TALL);
      const p = FALL.petals; petals.share(p.amount); petals.u.t.value = (petals.u.t.value + dt) % 6283.185; move(petals, dt, 1 + 2.5 * W.storm, -0.55 - 0.8 * W.rain, 0.45, PBOX, PTALL);
      petals.u.autumn.value = p.autumn; petals.u.ground.value = p.ground; petals.u.push.value.set(...p.push); petals.u.light.value = (0.3 + 0.7 * bright) * (1 - 0.3 * W.cloud);
      // Rays: only in broken cloud, for a while at a time, and more after rain. They come and go slowly.
      if ((rayT -= dt) <= 0) { mood = mood || R() > 0.55 ? 0 : 1; rayT = 35 + R() * 60; }
      const broken = sm(W.cloud, 0.22, 0.42) * (1 - sm(W.cloud, 0.7, 0.86)), after = sm(wet - W.rain, 0.08, 0.3);
      const want = Math.max(mood, after) * broken * (1 - Math.min(1, W.fog * 2)) * (1 - (hours?.[3] ?? 0)) * (1 - Math.min(1, W.snow * 3));
      rayS += (want - rayS) * Math.min(1, dt / 5); if (dev.rays != null) rayS = dev.rays;
      rays.u.strong.value = rayS; rays.mesh.visible = showAll || rayS > 0.01;
      { const s = SKY.sunDir.value, y = Math.max(s.y, 0.16), h = Math.hypot(s.x, s.z) || 1, d = Math.max(1000, 0.3 * (5600 - 1500 * h / y)); SKY.lightPool.value.set(s.x / h * d, s.z / h * d, rayS, 380); }
      ease(showers.u.amount, 'value', dev.showers ?? (sm(W.cloud, 0.5, 0.65) * (1 - 0.6 * after) * (1 - Math.min(1, W.fog * 1.6)) * (1 - mood * 0.6) * (W.snow > 0.05 ? 0 : 1)), dt / 8);
      showers.mesh.visible = showAll || showers.u.amount.value > 0.12;
      const mist = dev.mist ?? sm(morningMist, 0.12, 0.6) * (1 - Math.min(1, W.rain * 2)) * (1 - 0.6 * sm(W.storm, 0, 0.5)) * (1 - W.fog);
      const low = VALLEY.at !== null, full = low ? mist * VALLEY.more : mist; // (a zone may lay them in its own valley, thicker)
      mistU.strong.value = full; mistU.drift.value += dt * 0.8; for (const [n, m] of mists.entries()) { m.visible = showAll || full > 0.02; m.material.uniforms.level.value = low ? VALLEY.at + 9 * n : [-34, -22][n]; }
    },
  };
}
export const VALLEY = { at: null, more: 1 }; // where a zone's own valley mist lies (world y of the lower sheet), and how much thicker it is: world.js, each frame
export const dev = {}; // (looking at one of them: dev.rays = 1, dev.showers = 1, dev.mist = 1)
