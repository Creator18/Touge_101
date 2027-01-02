import * as THREE from 'three';

// The shadows beyond the sun's own sharp map (design/world/179-shadow-reach.md). A second map lies over it, wide and coarser, of
// everything that stands still; the sharp one goes over into it, and it fades out with distance, so nowhere does a shadow begin at a line.
//
//   const far = createFarShadow(scene, sun);      (right after the sun is added: the shaders take light 0 for the near map, light 1 for the far)
//   far.on(course.group)                          driving: whose things cast
//   far.place(car's place, camera, now in ms)     each frame: drawn again when its middle has moved on, or twice a second
//   far.size(px)                                  the map's side, by the quality chosen
//
// It is a sun without light. It is drawn only now and then, so what moves is left out of it: a car's shadow is in the near map alone.

export const FAR = { half: 230, ahead: 150, depth: 1300, up: 650, step: 10, every: 500 }; // m; ms
const DIR = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Vector3();

export function createFarShadow(scene, sun) {
  const light = new THREE.DirectionalLight(0x000000, 0), S = light.shadow, was = new THREE.Vector3(1e9, 0, 0), wasZ = new THREE.Vector3(); let root = null, last = -1e9, drawn = 0, still = new WeakMap();
  light.name = 'far sun'; light.castShadow = true; S.autoUpdate = false; S.mapSize.set(2048, 2048); S.bias = -0.0002; S.normalBias = 0.22;
  Object.assign(S.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); S.camera.updateProjectionMatrix(); S.needsUpdate = true;
  const F = S.getFrustum(), inside = F.intersectsObject.bind(F);
  const stands = (o) => { let s = still.get(o); if (s === undefined) { s = false; for (let p = o; p; p = p.parent) { if (p.userData.moves || p.name === 'railway') { s = false; break; } if (p === root) { s = true; break; } } if (s) still.set(o, s); } return s; }; // (asked again while it is not part of the world yet)
  F.intersectsObject = (o) => !!root && stands(o) && inside(o);
  scene.add(light, light.target);
  return {
    light, get drawn() { return drawn; },
    on(group) { root = group; still = new WeakMap(); last = -1e9; Object.assign(S.camera, { left: -FAR.half, right: FAR.half, top: FAR.half, bottom: -FAR.half, near: 1, far: FAR.depth }); S.camera.updateProjectionMatrix(); },
    size(px) { if (S.mapSize.x === px) return; S.mapSize.set(px, px); S.map?.dispose(); S.map = null; S.needsUpdate = true; },
    place(p, camera, now, toSun = null) {
      if (!root) return; camera.getWorldDirection(DIR).setY(0); if (DIR.lengthSq() < 1e-4) DIR.set(0, 0, 1); C.copy(p).addScaledVector(DIR.normalize(), FAR.ahead);
      if (toSun) Z.copy(toSun).normalize(); else Z.subVectors(sun.position, sun.target.position).normalize();
      if (C.distanceTo(was) < FAR.step && Z.dot(wasZ) > 0.99999 && now - last < FAR.every && now >= last) return;
      was.copy(C); wasZ.copy(Z); last = now; drawn++;
      X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X); const step = (2 * FAR.half) / S.mapSize.x, a = C.dot(X), b = C.dot(Y); // (moved by whole pixels: a still thing's shadow keeps its edge)
      light.target.position.copy(C).addScaledVector(X, Math.round(a / step) * step - a).addScaledVector(Y, Math.round(b / step) * step - b); light.position.copy(light.target.position).addScaledVector(Z, FAR.up);
      light.updateMatrixWorld(); light.target.updateMatrixWorld(); S.needsUpdate = true;
    },
  };
}
