import * as THREE from 'three';
import { Cache } from './memory.js';

// Black ice (design/physics/132-snow-ice.md, 5g): on a winter's morning, evening or night, a thin clear sheet on about a
// third of the places where a road freezes first: a bridge, just outside a tunnel's mouth, a cut the sun never reaches.
// One lane wide at most, 6-20 m long. Never on a bend under 80 m, a grade over 5 %, or within 60 m of another.
//
//   const ice = createIce({ … });
//   ice.at(s, d)          how much of a wheel at s m along, d m across is on ice (0-1)
//   ice.build(i0, i1)     the sheets that begin there, as one mesh, or null
//   ice.marks(i0, i1)     [{ m, d, long, wide, why }]
//
// The eye and the tyre get the same outline: twelve corners, straight between them.

const N = 12, CELL = 32, GRID = 110;

export function createIce({ S, DS, path, pt, hash, ch, isCliff, dirtOn, elevation, CL }) {
  const cI = ch('blackIce'), cS = ch('blackIceShape'), sites = new Cache();
  const near = (i, n, f) => { for (let q = 1; q <= n; q++) if (f(S(i + q)) || f(S(i - q))) return true; return false; };
  // Is there a reason for ice at sample i? (the middle of its sheet)
  function why(i) {
    const p = S(i);
    if (p.br >= 0) { const b = path.bridges[p.br]; return Math.round((b.a + b.b) / 2) === i && !near(i, 30, (q) => q.tun >= 0) ? 'bridge' : ''; }
    if (p.tun >= 0) return '';
    for (const side of [-1, 1]) if (S(i + 6 * side).tun >= 0 && S(i + 5 * side).tun < 0) return near(i, 30, (q) => q.br >= 0) || (side < 0 ? S(i + 30).tun >= 0 : false) ? '' : 'tunnel';
    const k = Math.floor(i / GRID); if (i !== k * GRID + 20 + Math.floor(hash(cI, k, 3) * (GRID - 40))) return '';
    return isCliff(i, 1) && isCliff(i, -1) && !near(i, 35, (q) => q.tun >= 0 || q.br >= 0) ? 'cut' : '';
  }
  function site(i) {
    const w = why(i); if (!w || hash(cI, i) > (w === 'cut' ? 0.5 : 0.36) || dirtOn(i)) return null;
    const long = 4 + 6 * hash(cS, i, 1), wide = 0.75 + 0.75 * hash(cS, i, 2), d = (hash(cS, i, 3) < 0.5 ? -1 : 1) * (1.75 + hash(cS, i, 4)); // (half its length and breadth, m)
    for (let q = -6; q <= 6; q++) { const a = S(i + q); if (Math.abs(a.k) > 1 / 80 || a.lay > 0) return null; }
    if (Math.abs(elevation(S(i + 5).z) - elevation(S(i - 5).z)) > 10 * DS * 0.05) return null;
    return { i, s: i * DS, d, long, wide, why: w, r: Array.from({ length: N }, (_, k) => 0.58 + 0.24 * hash(cS, i, 10 + k) + 0.18 * hash(cS, i, 10 + ((k + 1) % N))) };
  }
  const cell = (c) => { let v = sites.get(c); if (!v) { if (sites.size > 400) sites.clear(); v = []; for (let i = c * CELL; i < (c + 1) * CELL; i++) { const q = site(i); if (q) v.push(q); } sites.set(c, v); } return v; };
  const near2 = (i0, i1) => { const out = []; for (let c = Math.floor(i0 / CELL); c <= Math.floor(i1 / CELL); c++) out.push(...cell(c)); return out; };
  function at(s, d) {
    const i = s / DS, c = Math.floor((i - 6) / CELL), e = Math.floor((i + 6) / CELL);
    for (let n = c; n <= e; n++) for (const q of cell(n)) {
      const x = (s - q.s) / q.long, y = (d - q.d) / q.wide, m = Math.hypot(x, y); if (m > 1.1) continue;
      const t = ((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * N, k = Math.floor(t), a = q.r[k % N], b = q.r[(k + 1) % N], f = (t - k) * (2 * Math.PI / N), W = 2 * Math.PI / N;
      const edge = (a * b * Math.sin(W)) / (a * Math.sin(f) + b * Math.sin(W - f)); // (the straight line between two corners)
      return Math.min(1, Math.max(0, ((edge - m) * q.wide) / 0.1 + 0.5));
    }
    return 0;
  }
  // Clear ice: the road shows through it, darker; it takes the sky's light at a low angle, more in some facets than others,
  // and glints back a headlamp.
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uIce: { value: 0 }, uRetro: { value: 0 } },
    vertexShader: `attribute float tilt; attribute float rim; varying float vT, vR; varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main() { vT = tilt; vR = rim; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uIce, uRetro; varying float vT, vR; varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\nvoid main() {
      if (uIce < 0.02) discard;
      vec3 v = cameraPosition - vW; float far = length(v), up = clamp(v.y / far, 0.0, 1.0);
      float sheen = pow(1.0 - up, 4.0) * (0.85 + 0.15 * vT), day = 1.0 - 0.8 * uRetro;
      float rime = 1.0 - smoothstep(0.03 + 0.05 * vT, 0.045 + 0.05 * vT, vR);
      vec3 c = mix(vec3(0.012, 0.02, 0.034) * (0.8 + 0.5 * vT), fogColor * vec3(0.72, 0.86, 1.05), 0.04 + 0.36 * sheen);
      // the light sliding over it: slanting bars that move as you do
      float s = fract(dot(vW.xz, vec2(0.16, 0.21)) + dot(cameraPosition.xz, vec2(0.05, -0.04))), bar = step(0.8, s) * step(s, 0.88) + step(0.92, s) * step(s, 0.945);
      c += bar * (0.22 * fogColor + vec3(0.6, 0.56, 0.45) * uRetro * smoothstep(60.0, 12.0, far)) * (0.35 + 0.65 * sheen);
      c = mix(c, fogColor * 0.6 * day + 0.05, 0.75 * rime);
      gl_FragColor = vec4(c, uIce * (0.72 + 0.2 * sheen) * mix(1.0, 0.75, rime));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  });
  mat.userData.outlineParameters = { visible: false };
  function build(i0, i1) {
    const P = [], T = [], R = [];
    for (const q of near2(i0, i1 - 1)) {
      if (q.i < i0 || q.i >= i1) continue;
      const put = (x, y) => { const i = q.i + (x * q.long) / DS, j = Math.floor(i), u = i - j, d = q.d + y * q.wide, a = pt(j, d, 0.032), b = pt(j + 1, d, 0.032); return [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * u); };
      const corner = (k, f) => { const a = (2 * Math.PI * k) / N; return [Math.cos(a) * q.r[k % N] * f, Math.sin(a) * q.r[k % N] * f]; };
      const tri = (n, ...v) => { const t = hash(cS, q.i, 40 + n); for (const [x, y, r] of v) { P.push(...put(x, y)); T.push(t); R.push(r); } };
      const RINGS = [0, 0.38, 0.72, 1]; // (rings close enough along it to lie on the road's own samples)
      for (let k = 0; k < N; k++) for (let n = 0; n < 3; n++) {
        const a = [...corner(k, RINGS[n]), 1 - RINGS[n]], b = [...corner(k + 1, RINGS[n]), 1 - RINGS[n]], c = [...corner(k, RINGS[n + 1]), 1 - RINGS[n + 1]], d = [...corner(k + 1, RINGS[n + 1]), 1 - RINGS[n + 1]];
        if (n) tri(k * 8 + n * 2, a, b, c); tri(k * 8 + n * 2 + 1, b, d, c);
      }
    }
    if (!P.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('tilt', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('rim', new THREE.Float32BufferAttribute(R, 1));
    const m = new THREE.Mesh(g, mat); m.name = 'ice'; m.renderOrder = 0.2; m.onBeforeRender = () => { mat.uniforms.uIce.value = CL.ice; mat.uniforms.uRetro.value = CL.uRetro.value; mat.uniformsNeedUpdate = true; };
    return m;
  }
  // (one sheet of no size, so its shader is made with the rest while the game loads)
  const seed_ = () => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['tilt', 1], ['rim', 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * n), n)); return new THREE.Mesh(g, mat); };
  return { at, build, mat, first: seed_(), marks: (i0, i1) => near2(i0, i1).map((q) => ({ m: q.s, d: q.d, long: 2 * q.long, wide: 2 * q.wide, why: q.why })) };
}
