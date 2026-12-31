// Motion blur on the rims. A wheel turning more than half a spoke gap between two frames looks slow, still or backwards
// (a five-spoke at 60 a second: from 43 km/h). So past a fifth of a gap the rim is drawn as its own blur: its face, read once off
// the model by angle and radius, averaged over the arc it sweeps while one picture lasts, more the faster it turns. The angle
// drawn never steps far enough to be read wrong. (Plain blur is the owner's choice, 2026-12-30: no ink arcs, no stepped tones.)
// Only the look: the physics' own angle is left alone (w.userData.spin).
//
//   const spin = createWheelspin();
//   spin.update(dt, cars);     // every frame, after all that turns wheels, before drawing
//   spin.rest(car);            // back to the plain wheels (showroom, garage)

import * as THREE from 'three';

export const SPIN = {
  on: 0.2, off: 0.14,   // of a spoke gap turned in one frame: the smear comes in, goes out
  step: 0.28,           // of a gap: the most the drawn angle moves in a frame (under half: never read as backwards)
  shutter: 1 / 48,      // s of turning in one picture, at least (a longer frame: its own length)
  most: 0.82,           // of a gap: the longest blur (a whole one would cancel the spokes out and leave a disc that seems to stand still)
  far: 90,              // m from the camera past which wheels are left as they are
};
const GRID = 208, ANG = 240, RAD = 44; // the face read as a picture; then by angle and ring
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };

const pics = new WeakMap(); // (a palette's pixels, read once for all four wheels)
// The wheel's outer face, from its own meshes: colour by angle and ring, how far out each ring stands, how many spokes.
function readFace(w, meshes, side, R) {
  const depth = new Float32Array(GRID * GRID).fill(-Infinity), col = new Float32Array(GRID * GRID * 3);
  const inv = new THREE.Matrix4().copy(w.matrixWorld).invert(), M = new THREE.Matrix4(), v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3();
  const S = GRID / (2 * R);
  for (const m of meshes) {
    const g = m.geometry, p = g.attributes.position, uv = g.attributes.uv, ix = g.index, mat = Array.isArray(m.material) ? m.material[0] : m.material, img = mat.map?.image;
    let pic = null; if (img && uv) { pic = pics.get(img); if (pic?.v !== mat.map.version) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); pic = x.getImageData(0, 0, c.width, c.height); pic.v = mat.map.version; pics.set(img, pic); } }
    M.multiplyMatrices(inv, m.matrixWorld);
    for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) {
      const q = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)); q.forEach((a, k) => v[k].fromBufferAttribute(p, a).applyMatrix4(M));
      if (Math.min(...v.map((a) => Math.hypot(a.y, a.z))) > R) continue;
      const [a, b, c] = v, area = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y); if (Math.abs(area) < 1e-9) continue;
      e.subVectors(b, a); f.subVectors(c, a); e.cross(f).normalize(); const face = 0.62 + 0.38 * Math.abs(e.x); // (a spoke's flanks: darker, as they stand)
      let r = mat.color.r, gg = mat.color.g, bb = mat.color.b;
      if (pic) { const u = q.reduce((s, k) => s + uv.getX(k), 0) / 3, t = q.reduce((s, k) => s + uv.getY(k), 0) / 3, y0 = mat.map.flipY ? 1 - t : t, o = (Math.min(pic.height - 1, Math.max(0, Math.floor(y0 * pic.height))) * pic.width + Math.min(pic.width - 1, Math.max(0, Math.floor(u * pic.width)))) * 4; r *= lin(pic.data[o]); gg *= lin(pic.data[o + 1]); bb *= lin(pic.data[o + 2]); }
      const X = (t) => (t + R) * S, y0 = Math.max(0, Math.floor(X(Math.min(a.y, b.y, c.y)))), y1 = Math.min(GRID - 1, Math.ceil(X(Math.max(a.y, b.y, c.y)))), z0 = Math.max(0, Math.floor(X(Math.min(a.z, b.z, c.z)))), z1 = Math.min(GRID - 1, Math.ceil(X(Math.max(a.z, b.z, c.z))));
      for (let j = z0; j <= z1; j++) for (let h = y0; h <= y1; h++) {
        const py = (h + 0.5) / S - R, pz = (j + 0.5) / S - R, B = ((py - a.y) * (c.z - a.z) - (pz - a.z) * (c.y - a.y)) / area, C = ((b.y - a.y) * (pz - a.z) - (b.z - a.z) * (py - a.y)) / area; if (B < -0.001 || C < -0.001 || B + C > 1.001) continue;
        const d = side * (a.x + (b.x - a.x) * B + (c.x - a.x) * C), k = j * GRID + h; if (d > depth[k]) { depth[k] = d; col[k * 3] = r * face; col[k * 3 + 1] = gg * face; col[k * 3 + 2] = bb * face; }
      }
    }
  }
  const px = new Float32Array(ANG * RAD * 3), out = new Float32Array(RAD).fill(-Infinity), lum = new Float32Array(ANG);
  for (let n = 0; n < RAD; n++) for (let a = 0; a < ANG; a++) {
    let k3 = 0, cnt = 0; for (const t of [0.25, 0.75]) {
      const r = ((n + t) / RAD) * R, th = ((a + 0.5) / ANG) * Math.PI * 2, h = Math.min(GRID - 1, Math.floor((Math.cos(th) * r + R) * S)), j = Math.min(GRID - 1, Math.floor((Math.sin(th) * r + R) * S)), k = j * GRID + h; cnt++;
      if (depth[k] === -Infinity) { for (let c = 0; c < 3; c++) px[(n * ANG + a) * 3 + c] += 0.006; continue; } // (right through: the dark behind)
      out[n] = Math.max(out[n], depth[k]); for (let c = 0; c < 3; c++) px[(n * ANG + a) * 3 + c] += col[k * 3 + c];
    }
    for (let c = 0; c < 3; c++) px[(n * ANG + a) * 3 + c] /= cnt;
    if (n > RAD * 0.35 && n < RAD * 0.85) { const o = (n * ANG + a) * 3; lum[a] += Math.sqrt(px[o] * 0.3 + px[o + 1] * 0.6 + px[o + 2] * 0.1); }
  }
  for (let n = 1; n < RAD; n++) if (out[n] === -Infinity) out[n] = out[n - 1]; for (let n = RAD - 2; n >= 0; n--) if (out[n] === -Infinity) out[n] = out[n + 1];
  let spokes = 5, best = 0; for (let s = 3; s <= 24; s++) { let a = 0, b = 0; for (let k = 0; k < ANG; k++) { a += lum[k] * Math.cos((k * s * Math.PI * 2) / ANG); b += lum[k] * Math.sin((k * s * Math.PI * 2) / ANG); } const q = Math.hypot(a, b); if (q > best * 1.15) { best = q; spokes = s; } }
  return { px, out, spokes };
}

const VERT_HEAD = 'attribute vec2 face; varying vec2 vFace;\n', FRAG_HEAD = /* glsl */`
  uniform sampler2D uSum; uniform float uArc; varying vec2 vFace;
  const float NA = ${ANG}.0, NR = ${RAD}.0, TAU = 6.2831853;
  vec3 sumAt(float t, float ring) { // the running sum up to t turns round, any number of turns
    float w = floor(t), x = (t - w) * NA, k = floor(x); int j = int(ring);
    vec3 a = texelFetch(uSum, ivec2(int(k), j), 0).rgb, b = texelFetch(uSum, ivec2(int(k) + 1, j), 0).rgb; return mix(a, b, x - k) + w * texelFetch(uSum, ivec2(int(NA), j), 0).rgb;
  }
`, FRAG_MAP = /* glsl */`
  { float r = length(vFace), t = atan(vFace.y, vFace.x) / TAU, arc = max(uArc, 0.004);
    float rf = clamp(r * NR - 0.5, 0.0, NR - 1.0), r0 = floor(rf), r1 = min(r0 + 1.0, NR - 1.0), t1 = t + 2.0 + arc * 0.5, t0 = t1 - arc, px = max(fwidth(r), 1e-4);
    vec3 c = mix(sumAt(t1, r0) - sumAt(t0, r0), sumAt(t1, r1) - sumAt(t0, r1), rf - r0) / arc;
    c = mix(c, vec3(0.007), smoothstep(0.972 - px, 0.972 + px, r)); // (the rim's edge line: it turns within itself, so it stays sharp)
    diffuseColor.rgb = c; }
`;

const cache = new Map(); // one reading and one mesh shape for each kind of wheel in each colour
let blank = null;
function build(w, toonFrom) {
  const side = Math.sign(w.userData.home?.x ?? w.position.x) || 1, T = w.userData.rimR; w.updateWorldMatrix(true, true);
  const meshes = []; w.traverse((o) => { if (!o.isMesh || o.userData.whirl) return; for (let p = o; p !== w; p = p.parent) if (!p.visible) return; meshes.push(o); });
  const img = meshes.map((m) => { const q = Array.isArray(m.material) ? m.material[0] : m.material; return `${m.geometry.uuid}:${m.geometry.userData.shape ?? ''}:${q.color?.getHexString()}:${q.map?.uuid ?? ''}:${q.map?.version ?? ''}`; }).join('|');
  let F = cache.get(img);
  if (!F) {
    const { px, out, spokes } = readFace(w, meshes, side, T), sum = new Float32Array((ANG + 1) * RAD * 4);
    for (let n = 0; n < RAD; n++) for (let c = 0; c < 3; c++) { let s = 0; for (let a = 0; a <= ANG; a++) { sum[(n * (ANG + 1) + a) * 4 + c] = s; if (a < ANG) s += px[(n * ANG + a) * 3 + c] / ANG; } }
    const tex = new THREE.DataTexture(sum, ANG + 1, RAD, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    // the smear's own shape: rings of flat facets as far out as the rim stands there
    const P = [], N = [], A = [], SEG = 30, H = (n) => side * ((n <= 0 ? out[0] : n >= RAD ? out[RAD - 1] : Math.max(out[n - 1], out[n])) + 0.002), rings = [0, 6, 12, 18, 24, 30, 36, 40, 44];
    for (let k = 1; k < rings.length; k++) for (let a = 0; a < SEG; a++) {
      const pt = (n, b) => { const th = (b / SEG) * Math.PI * 2, r = n / RAD; let x = H(n); for (let m = n - 1; m <= n + 1; m++) x = side * Math.max(side * x, side * H(m)); return { p: [x, Math.cos(th) * r * T, Math.sin(th) * r * T], f: [Math.cos(th) * r, Math.sin(th) * r] }; };
      const a0 = pt(rings[k - 1], a), a1 = pt(rings[k - 1], a + 1), b0 = pt(rings[k], a), b1 = pt(rings[k], a + 1), tri = (x, y, z) => { for (const q of side > 0 ? [x, y, z] : [x, z, y]) { P.push(...q.p); A.push(...q.f); N.push(side, 0, 0); } };
      tri(b0, b1, a1); if (k > 1) tri(b0, a1, a0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('face', new THREE.Float32BufferAttribute(A, 2));
    const mean = [0, 1, 2].map((c) => { let q = 0; for (let k = c; k < px.length; k += 3) q += px[k]; return (q * 3) / px.length; });
    F = { tex, g, spokes, mean }; if (cache.size > 160) { const [k, old] = cache.entries().next().value; cache.delete(k); old.tex.dispose(); old.g.dispose(); } cache.set(img, F);
  }
  const u = { uSum: { value: F.tex }, uArc: { value: 0.05 } };
  const mat = new THREE.MeshToonMaterial({ gradientMap: toonFrom?.gradientMap ?? null }); mat.color.setRGB(...F.mean); mat.userData.outlineParameters = { visible: false }; // (its own colour shows only in the drift afterimages, which copy the car's parts: afterimage.js)
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFace = face;'); s.fragmentShader = FRAG_HEAD + s.fragmentShader.replace('#include <map_fragment>', FRAG_MAP); };
  mat.customProgramCacheKey = () => 'whirl';
  const mesh = new THREE.Mesh(F.g, mat); mesh.name = 'whirl'; mesh.userData.whirl = true; mesh.visible = false; mesh.receiveShadow = true; mesh.raycast = () => {}; w.add(mesh);
  return { mesh, mat, u, gap: (Math.PI * 2) / F.spokes, spokes: F.spokes, key: img };
}

export function createWheelspin({ camera = null, renderer = null, scene = null } = {}) {
  let made = false, warm = false; const eye = new THREE.Vector3(), at = new THREE.Vector3();
  // A new rim or colour: read again.
  function fresh(car) { for (const w of car.userData.wheels ?? []) { const d = w.userData.whirl; if (d) { show(car, w, d, false); w.remove(d.mesh); d.mat.dispose(); w.userData.whirl = null; } } }
  function show(car, w, d, on) {
    if (d.on === on) return; d.on = on; d.mesh.visible = on;
    const m = car.userData.tuning?.rimMounts?.find((q) => q.wheel === w); if (!m) return;
    if (on) { d.stock = m.stock?.visible; if (m.stock) m.stock.visible = false; m.custom.visible = false; } else { if (m.stock) m.stock.visible = m.style === 'stock' || m.style == null; m.custom.visible = true; }
  }
  function update(dt, cars) {
    if (!(dt > 0)) return; made = false; const shut = Math.max(SPIN.shutter, Math.min(dt, 0.05)); if (camera) camera.getWorldPosition(eye);
    for (const car of cars) {
      const t = car?.userData?.tuning; if (!t?.rimMounts || !car.visible) continue;
      const look = `${t.rimMounts[0]?.style}|${car.userData.config?.rims}|${car.userData.config?.tyres}|${t.rimMounts[0]?.shape?.key}`; if (car.userData.whirlLook !== look) { fresh(car); car.userData.whirlLook = look; }
      const away = camera && car.getWorldPosition(at).distanceTo(eye) > SPIN.far;
      car.userData.wheels.forEach((w, k) => {
        const S = w.userData, now = w.rotation.x; let d = S.whirl;
        if (S.drawn !== undefined && now === S.drawn) return; // (nobody turned it: paused)
        let turn = S.turn !== undefined ? S.turn * dt : now - (S.spin ?? now); S.spin = now; if (Math.abs(turn) > 12) turn = 0; // (put somewhere else)
        const rate = (S.rate = (S.rate ?? 0) + (turn / dt - (S.rate ?? 0)) * Math.min(1, dt / 0.05)), gap = d?.gap ?? 1.26, a = Math.abs(rate) * dt / gap, locked = Math.abs(turn) < 1e-5;
        if (!d && !made && !away) { made = true; const m = t.rimMounts.find((q) => q.wheel === w); S.rimR = m.radius; d = S.whirl = build(w, t.wheelLook?.toon); if (!warm && renderer && scene) { warm = true; d.mesh.visible = true; renderer.compileAsync?.(d.mesh, camera, scene).catch(() => {}); d.mesh.visible = false; } } // (one a frame, before it is needed: reading a face takes a few ms)
        if (d) show(car, w, d, !away && !locked && a > (d.on ? SPIN.off : SPIN.on));
        const most = SPIN.step * (d?.gap ?? 1.26), q = Math.abs(turn), step = q < most * 0.6 ? q : most * (0.6 + 0.4 * Math.tanh((q / most - 0.6) / 0.4));
        S.drawn = w.rotation.x = ((S.drawn ?? now) + Math.sign(turn) * step) % (Math.PI * 2);
        if (d?.on) d.u.uArc.value = Math.min(Math.abs(rate) * shut, d.gap * SPIN.most) / (Math.PI * 2);
      });
    }
  }
  function rest(car) { for (const w of car?.userData?.wheels ?? []) { const d = w.userData.whirl; if (d) show(car, w, d, false); delete w.userData.drawn; } }
  return { update, rest, fresh };
}
