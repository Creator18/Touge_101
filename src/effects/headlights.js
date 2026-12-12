// Headlights on the other cars (traffic, the online rivals, a race's other car), up
// when yours are. Each headlamp throws a soft beam (an additive cone, cheap); the few
// nearest cars also get a real spotlight on the road, from between their lamps. The
// spotlights are a fixed set, handed round each frame, so the number of lights in the
// scene never changes (no shader rebuilds).
import * as THREE from 'three';
import { headLamps } from '../cars/cars.js';

function beamGeometry() {
  const len = 14, r0 = 0.09, r1 = 1.7, g = new THREE.CylinderGeometry(r1, r0, len, 14, 1, true);
  // along +z, dipped by its half-angle: the top edge level with the lamp (a low beam's
  // cut-off), all the spread down onto the road
  g.translate(0, len / 2, 0); // the narrow end at the lamp (the origin), then tilt about it
  g.rotateX(Math.PI / 2 + Math.atan((r1 - r0) / len));
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = Math.max(0, 1 - p.getZ(i) / len) ** 2; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function createHeadlights(scene, count = 3) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfff0d8, vertexColors: true, transparent: true, opacity: 0, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  mat.userData.outlineParameters = { visible: false };
  // Additive: fog fades a beam to nothing (the usual fog would add its own colour).
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
      #ifdef FOG_EXP2
        float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
      #else
        float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
      #endif
      gl_FragColor.rgb *= 1.0 - fogFactor;
    #endif`);
  };
  const geo = beamGeometry();
  const rigs = new WeakMap(); // car -> { beams, key, mid }
  const spots = [];
  for (let k = 0; k < count; k++) {
    const s = new THREE.SpotLight(0xfff0d8, 0, 80, 0.46, 0.55, 1.15);
    scene.add(s, s.target);
    spots.push(s);
  }
  const v = new THREE.Vector3();
  function rigOf(car) {
    let r = rigs.get(car);
    const pts = headLamps(car), key = car.userData.headLamps.key;
    if (r && r.key === key) return r;
    r?.beams.forEach((b) => b.removeFromParent());
    const beams = pts.map((p) => {
      const b = new THREE.Mesh(geo, mat);
      b.name = 'headlight-beam';
      b.position.copy(p).add(v.set(0, 0, 0.05)); // just out of the lens
      b.castShadow = b.receiveShadow = false;
      b.raycast = () => {};
      b.renderOrder = 3;
      car.add(b);
      return b;
    });
    r = { beams, key, mid: pts.reduce((m, p) => m.add(p), new THREE.Vector3()).divideScalar(pts.length) };
    rigs.set(car, r);
    return r;
  }
  // level: 0 (day) … 1 (night), as your own headlights; from: where you are.
  function update(cars, level, from) {
    const on = level > 0.05;
    mat.opacity = 0.15 * level;
    const near = [];
    for (const car of cars) {
      if (!car) continue;
      const r = on || rigs.has(car) ? rigOf(car) : null;
      r?.beams.forEach((b) => { b.visible = on && car.visible; });
      if (on && car.visible) near.push([car.position.distanceToSquared(from), car, r]);
    }
    near.sort((a, b) => a[0] - b[0]);
    spots.forEach((s, k) => {
      const n = near[k];
      if (!n || n[0] > 160 * 160) { s.intensity = 0; return; }
      const [d2, car, r] = n;
      car.updateWorldMatrix(true, false);
      s.position.copy(car.localToWorld(v.copy(r.mid)));
      s.target.position.copy(car.localToWorld(v.set(r.mid.x, -0.6, r.mid.z + 22)));
      s.target.updateMatrixWorld();
      s.intensity = 70 * level * Math.min(1, (160 - Math.sqrt(d2)) / 40);
    });
  }
  return { update };
}
