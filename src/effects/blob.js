import * as THREE from 'three';
import { UNDER_LINEAR } from '../cars/kit/materials.js';

// A contact shadow under a car, always on, no matter what: the road under the car reads
// dark in the sun (on top of the sun's own shadow), in the shade of a cliff, in a tunnel.
//
//   const blob = createBlob(scene, car);   // car.userData.wheels give its footprint
//   blob.update(groundFn, sky, sun)           // each frame, after the car has moved; sky: 0 full sun … 1 only sky light (overcast, shade, night); below 0: only the black patch (the car select's black plinth)
//   blob.dispose()

// "any car should always have a default shadow even in shadowed areas that is visible ...
// the underside of the car should appear darkened all the time ... keep the under car
// shadow always on no matter what"
const BLOB = {
  // one flat colour (the car's underside's, kit/materials.js), solid, never tinted by the
  // light or the haze ("don't make the undershadow change color")
  margin: [0.1, 0.4],         // m past the wheel hubs, sideways and fore/aft (inside the body's outline)
  lift: 0.05,                 // m above the road: over its paint, which ends up at 0.04 (world.js: SPREAD), and the tyre marks at 0.044
};

const geo = new THREE.PlaneGeometry(2, 2, 4, 6).rotateX(-Math.PI / 2);
// Both parts bend with the road under them (uBend: its second derivatives in the car's own directions: a bank coming on, a dip,
// a crest), and count as NEARER m closer to the eye than they are, so the road never comes through them.
const NEARER = 0.1;
const LIE = /* glsl */ `
  uniform vec3 uBend;
  float bendAt(vec2 p) { return 0.5 * (uBend.x * p.x * p.x + uBend.z * p.y * p.y) + uBend.y * p.x * p.y; }
  vec4 nearer(vec4 view, vec4 clip) { vec4 c = projectionMatrix * vec4(view.xyz * max(0.5, 1.0 - ${NEARER} / max(0.2, length(view.xyz))), 1.0); clip.z = c.z / c.w * clip.w; return clip; }`;

// Round it, what the car keeps of the sky's light off the road (design/effects/158-car-shadows.md): the car's own outline seen from
// above, in two inked steps: a flat dark one that ends just past the body, then pen strokes along the way it moves (sliding too) that thin out and
// stop raggedly. Under a bright sun both are narrow and faint (the sun's own shadow does the work); under cloud and in shade they
// spread. In the air they spread and fade.
const HALO = {
  sides: 22,                 // corners of the outline
  near: [0.05, 0.12],        // m past the body the flat step ends: full sun, sky light only
  far: [0.2, 0.5],           // … and the strokes
  dark: [0.42, 0.62],        // how much of the road's light the flat step takes
  ink: [0.3, 0.52],          // … and a stroke
  low: 0.75,                 // m: only the body below this counts (not mirrors, wings)
  gone: 1.4,                 // m off the ground: nothing left of it
};
const outlines = new Map();
// The car's outline from above, as [x, z, nx, nz] … in its own metres: the corners furthest out in each of 22 directions.
function outline(car) {
  const key = car.name || car.uuid; if (outlines.has(key)) return outlines.get(key);
  car.updateMatrixWorld(true); const inv = car.matrixWorld.clone().invert(), m = new THREE.Matrix4(), N = HALO.sides, D = Array.from({ length: N }, (_, k) => [Math.cos(k / N * 2 * Math.PI), Math.sin(k / N * 2 * Math.PI)]), best = D.map(() => [-1e9, 0, 0]);
  car.traverse((o) => { const P = o.isMesh && !o.material?.transparent && o.geometry?.attributes.position; if (!P) return; const e = m.multiplyMatrices(inv, o.matrixWorld).elements; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), Y = e[1] * x + e[5] * y + e[9] * z + e[13]; if (Y > HALO.low || Y < -0.1) continue; const X = e[0] * x + e[4] * y + e[8] * z + e[12], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; if (Math.abs(X) < 0.5 && Math.abs(Z) < 1.4) continue; for (let k = 0; k < N; k++) { const s = X * D[k][0] + Z * D[k][1]; if (s > best[k][0]) best[k] = [s, X, Z]; } } });
  const Q = []; for (const [s, x, z] of best) if (s > -1e8 && !(Q.length && Math.hypot(Q.at(-1)[0] - x, Q.at(-1)[1] - z) < 0.04)) Q.push([x, z]); while (Q.length > 3 && Math.hypot(Q[0][0] - Q.at(-1)[0], Q[0][1] - Q.at(-1)[1]) < 0.04) Q.pop();
  if (Q.length < 4) return null;
  const n = Q.length, E = Q.map((p, k) => { const q = Q[(k + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }); // (each edge's way out)
  const out = Q.map((p, k) => { const a = E[(k + n - 1) % n], b = E[k], x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z) || 1, c = Math.max(0.5, (x * a[0] + z * a[1]) / l); return [p[0], p[1], x / l / c, z / l / c]; });
  outlines.set(key, out); return out;
}
// step 0: the middle; 1: the flat step's edge; 2: the strokes' edge.
function halo(car) {
  const O = outline(car); if (!O) return null; const n = O.length, p = [], out = [], step = [], put = (k, s) => { const [x, z, a, b] = O[k % n]; p.push(x, 0, z); out.push(a, b); step.push(s); };
  let cx = 0, cz = 0; for (const o of O) { cx += o[0] / n; cz += o[1] / n; }
  for (let k = 0; k < n; k++) { const mid = (j, r) => { const [x, z] = O[j % n]; p.push(cx + (x - cx) * r, 0, cz + (z - cz) * r); out.push(0, 0); step.push(0); }; mid(k, 0); mid(k + 1, 0.4); mid(k, 0.4); for (const [a, b] of [[0.4, 0.7], [0.7, 0]]) { const far = (j) => (b ? mid(j, b) : put(j, 1)); mid(k, a); mid(k + 1, a); far(k + 1); mid(k, a); far(k + 1); far(k); } put(k, 1); put(k + 1, 1); put(k + 1, 2); put(k, 1); put(k + 1, 2); put(k, 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 2)); g.setAttribute('aStep', new THREE.Float32BufferAttribute(step, 1));
  const u = { uWide: { value: new THREE.Vector2() }, uInk: { value: new THREE.Vector2() }, uWide1: { value: new THREE.Vector2(...[HALO.near, HALO.far].map((q) => q[1])) }, uInk1: { value: new THREE.Vector2(...[HALO.dark, HALO.ink].map((q) => q[1])) }, uSun: { value: null }, uSunM: { value: new THREE.Matrix4() }, uSunOn: { value: 0 }, uGo: { value: new THREE.Vector2(0, 1) }, uBend: { value: new THREE.Vector3() } };
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...UNDER_LINEAR), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = (S) => { Object.assign(S.uniforms, u);
    S.vertexShader = S.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aOut; attribute float aStep; uniform vec2 uWide, uWide1, uInk, uInk1; uniform sampler2D uSun; uniform mat4 uSunM; uniform float uSunOn; varying float vStep; varying vec2 vAt, vInk;
      #include <packing>
      // How far the car stands in something's shade (a cliff's, trees'): the sun's own shadow of it is lost there, so this one must
      // show as it does under cloud. Asked of the sun's shadow map just over its roof, where its own shadow can't be.
      float shadeHere() {
        if (uSunOn < 0.5) return 0.0; float s = 0.0;
        for (int k = 0; k < 8; k++) { float f = float(k) / 7.0 - 0.5; vec4 p = uSunM * modelMatrix * vec4(k % 2 == 0 ? 0.5 : -0.5, 1.75, f * 4.4, 1.0); vec3 q = p.xyz / p.w; if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 && q.z < 1.0) s += step(unpackRGBAToDepth(textureLod(uSun, q.xy, 0.0)) + 0.0012, q.z); }
        return s / 8.0;
      } ${LIE}`).replace('#include <begin_vertex>', `float shade = shadeHere(); vec2 wide = mix(uWide, max(uWide, uWide1), shade); vInk = mix(uInk, max(uInk, uInk1), shade);
        vec3 transformed = position; transformed.xz += aOut * (aStep > 1.5 ? wide.y : aStep > 0.5 ? wide.x : 0.0); vStep = aStep; vAt = transformed.xz; transformed.y += bendAt(vAt);`).replace('#include <project_vertex>', `#include <project_vertex>
      gl_Position = nearer(mvPosition, gl_Position);`);
    S.fragmentShader = S.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec2 uGo; varying float vStep; varying vec2 vAt, vInk; float hash1(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }`).replace('#include <opaque_fragment>', `{
        float t = vStep - 1.0;
        if (t < 0.002) diffuseColor.a = vInk.x;
        else { // pen strokes along the way it moves (uGo), 6 cm apart, thinner and fewer the further out
          float x = (vAt.x * uGo.y - vAt.y * uGo.x) / 0.06, y = dot(vAt, uGo), id = floor(x), h = hash1(vec2(id, 3.0)), piece = hash1(vec2(id, floor(y / 0.8 + h * 7.0)));
          float w = 0.68 * (1.0 - 0.75 * t) * step(t, 0.35 + 0.65 * piece), f = fwidth(x), d = abs(fract(x) - 0.5) * 2.0;
          float line = 1.0 - smoothstep(w - f, w + f, d); if (w < 0.01) line = 0.0;
          diffuseColor.a = vInk.y * mix(line, w * 0.9, smoothstep(0.35, 0.8, f)); // (far off, where strokes would crawl: their tone)
        }
      }
      #include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => 'car-halo';
  mat.userData.outlineParameters = { visible: false };
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.raycast = () => {}; mesh.name = 'carHalo';
  return { mesh, u, dispose() { g.dispose(); mat.dispose(); } };
}

export function createBlob(scene, car) {
  // Footprint from the wheel hubs (car-local), a little past them.
  let hx = 0.9, hz = 1.6;
  const w = car.userData.wheels;
  if (w?.length) {
    hx = Math.max(...w.map((o) => Math.abs(o.position.x))) + BLOB.margin[0];
    hz = Math.max(...w.map((o) => Math.abs(o.position.z))) + BLOB.margin[1];
  }
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, // (solid, but drawn after the pools of light on the road, renderOrder 0.9: lamps add their light to what is there, and turned it brown in tunnels)
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
    uniforms: { uBend: { value: new THREE.Vector3() }, size: { value: new THREE.Vector2(hx, hz) }, core: { value: new THREE.Color(...UNDER_LINEAR) } /* linear; see kit/materials.js */ },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      uniform vec2 size;
      ${LIE}
      void main() {
        vP = position.xz;
        vec2 at = position.xz * size; vec4 view = modelViewMatrix * vec4(at.x, position.y + bendAt(at), at.y, 1.0);
        gl_Position = nearer(view, projectionMatrix * view);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      uniform vec3 core;
      void main() {
        // a rounded rectangle with a hard cel edge, solid
        vec2 q = abs(vP);
        if (length(max(q - vec2(0.55), 0.0)) > 0.45) discard;
        gl_FragColor = linearToOutputTexel(vec4(core, 1.0)); // same on screen and through the speed lens
      }`,
  });
  mat.userData.outlineParameters = { visible: false };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.raycast = () => {};
  scene.add(mesh);
  let ring = null, tries = 0, lx = NaN, lz = 0, go = 0; // go: the way it moves, from the way it points (rad, a line's: ±90°)
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), qTilt = new THREE.Quaternion(), qYaw = new THREE.Quaternion();
  const e = new THREE.Euler(), fwd = new THREE.Vector3();

  function update(ground, sky = 1, sun = null) {
    const p = car.getWorldPosition(n);
    const x = p.x, y0 = p.y, z = p.z;
    const g = ground ? ground(x, z) : { y: 0, gx: 0, gz: 0 };
    mesh.position.set(x, g.y + BLOB.lift, z);
    // the car's heading (from where its nose points), on the road's slope
    fwd.set(0, 0, 1).applyQuaternion(car.getWorldQuaternion(qYaw));
    const h = Math.atan2(fwd.x, fwd.z), S = Math.sin(h), C = Math.cos(h), dx = x - lx, dz = z - lz, far = Math.hypot(dx, dz);
    if (!(far < 6)) { lx = x; lz = z; go = 0; } // (new here, or put somewhere else)
    else if (far > 0.12) { const a = Math.atan2(dx, dz) - h - go; go += Math.atan(Math.tan(a)) * Math.min(1, far * 1.5); lx = x; lz = z; }
    const { hxx = 0, hxz = 0, hzz = 0 } = g; mat.uniforms.uBend.value.set(C * C * hxx - 2 * S * C * hxz + S * S * hzz, S * C * (hxx - hzz) + (C * C - S * S) * hxz, S * S * hxx + 2 * S * C * hxz + C * C * hzz);
    qYaw.setFromEuler(e.set(0, h, 0));
    n.set(-(g.gx ?? 0), 1, -(g.gz ?? 0)).normalize();
    qTilt.setFromUnitVectors(up, n);
    mesh.quaternion.copy(qTilt).multiply(qYaw);
    mesh.visible = car.visible;
    if (!ring && tries < 60 && tries++ % 20 === 0) { ring = halo(car); if (ring) scene.add(ring.mesh); } // (a car's body may load after its shell)
    if (ring) {
      const high = Math.max(0, y0 - g.y), k = Math.max(0, 1 - high / HALO.gone), mix = (r) => r[0] + (r[1] - r[0]) * sky, spread = 1 + high * 1.5;
      ring.u.uWide.value.set(mix(HALO.near) * spread, mix(HALO.far) * spread); ring.u.uInk.value.set(mix(HALO.dark) * k, mix(HALO.ink) * k);
      ring.u.uInk1.value.set(HALO.dark[1] * k, HALO.ink[1] * k); const map = sun?.shadow?.map?.texture; ring.u.uSun.value = map ?? null; ring.u.uSunOn.value = map && sun.castShadow && sky > -0.5 ? 1 : 0; if (map) ring.u.uSunM.value = sun.shadow.matrix; // (by reference: it is set as the map is drawn)
      ring.u.uGo.value.set(Math.sin(go), Math.cos(go)); ring.u.uBend.value.copy(mat.uniforms.uBend.value); ring.mesh.position.copy(mesh.position); ring.mesh.position.y -= 0.004; ring.mesh.quaternion.copy(mesh.quaternion); ring.mesh.visible = car.visible && k > 0 && sky >= 0;
    }
  }
  function dispose() { scene.remove(mesh); mat.dispose(); if (ring) { scene.remove(ring.mesh); ring.dispose(); } }
  return { update, dispose, mesh, ring: () => ring };
}
