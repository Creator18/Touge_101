import * as THREE from 'three';
import { UNDER_LINEAR } from '../cars/kit/materials.js';

// A contact shadow under a car, always on, no matter what: the road under the car reads
// dark in the sun (on top of the sun's own shadow), in the shade of a cliff, in a tunnel.
//
//   const blob = createBlob(scene, car);   // car.userData.wheels give its footprint
//   blob.update(groundFn)                  // each frame, after the car has moved
//   blob.dispose()

// "any car should always have a default shadow even in shadowed areas that is visible ...
// the underside of the car should appear darkened all the time ... keep the under car
// shadow always on no matter what"
const BLOB = {
  // one flat colour (the car's underside's, kit/materials.js), solid, never tinted by the
  // light or the haze ("don't make the undershadow change color")
  margin: [0.1, 0.4],         // m past the wheel hubs, sideways and fore/aft (inside the body's outline)
  lift: 0.031,                // m above the road (under the skid marks at 0.034)
};

const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

export function createBlob(scene, car) {
  // Footprint from the wheel hubs (car-local), a little past them.
  let hx = 0.9, hz = 1.6;
  const w = car.userData.wheels;
  if (w?.length) {
    hx = Math.max(...w.map((o) => Math.abs(o.position.x))) + BLOB.margin[0];
    hz = Math.max(...w.map((o) => Math.abs(o.position.z))) + BLOB.margin[1];
  }
  const mat = new THREE.ShaderMaterial({
    depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
    uniforms: { size: { value: new THREE.Vector2(hx, hz) }, core: { value: new THREE.Color(...UNDER_LINEAR) } /* linear; see kit/materials.js */ },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      uniform vec2 size;
      void main() {
        vP = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * size.x, position.y, position.z * size.y, 1.0);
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
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), qTilt = new THREE.Quaternion(), qYaw = new THREE.Quaternion();
  const e = new THREE.Euler(), fwd = new THREE.Vector3();

  function update(ground) {
    const p = car.getWorldPosition(n);
    const x = p.x, z = p.z;
    const g = ground ? ground(x, z) : { y: 0, gx: 0, gz: 0 };
    mesh.position.set(x, g.y + BLOB.lift, z);
    // the car's heading (from where its nose points), on the road's slope
    fwd.set(0, 0, 1).applyQuaternion(car.getWorldQuaternion(qYaw));
    qYaw.setFromEuler(e.set(0, Math.atan2(fwd.x, fwd.z), 0));
    n.set(-(g.gx ?? 0), 1, -(g.gz ?? 0)).normalize();
    qTilt.setFromUnitVectors(up, n);
    mesh.quaternion.copy(qTilt).multiply(qYaw);
    mesh.visible = car.visible;
  }
  function dispose() { scene.remove(mesh); mat.dispose(); }
  return { update, dispose, mesh };
}
