import * as THREE from 'three';

// Nothing is drawn that the camera looking cannot see (design/world/180-culling.md). three.js leaves out a mesh whose bounding sphere is
// outside the picture; a stretch of road with its houses is long and low, and its sphere reaches far over what it holds. So for anything
// large its box is tried too. It sits in the one test every drawing goes through: whichever camera is looking (driver, cinematic, a half of
// the split screen, the wet road's mirror, the ink's pass) and both shadow maps, which ask it of the sun's view: a thing behind you still
// throws its shadow into the picture.

const BIG = 10, SPARE = 3; // m: a smaller sphere is close enough; spare for what sways, and for the width of ink lines and glows
const B = new THREE.Box3(), V = new THREE.Vector3(), kept = new WeakMap(); // geometry → its box, and the sphere it was taken with

function boxOf(g) {
  const s = g.boundingSphere, k = kept.get(g);
  if (k && k.s === s && k.r === s.radius && k.x === s.center.x && k.z === s.center.z) return k.box;
  let box = null;
  if (s.radius < 1e5 && (g.boundingBox || (!g.isInstancedBufferGeometry && g.attributes.position && !g.morphAttributes.position))) { // (an instanced one's own points say nothing: only if it was given a box)
    if (!g.boundingBox) g.computeBoundingBox();
    if (s.radius <= g.boundingBox.getSize(V).length() / 2 + 0.01) box = g.boundingBox.clone().expandByScalar(SPARE); // (a sphere set larger by hand knows of movement the points don't)
  }
  kept.set(g, { s, r: s.radius, x: s.center.x, z: s.center.z, box });
  return box;
}

const P = THREE.Frustum.prototype, bySphere = P.intersectsObject;
export const cull = { on: true }; // (cull-audit.js turns it off to compare)
P.intersectsObject = function (o) {
  if (!bySphere.call(this, o)) return false;
  const g = o.geometry; if (!cull.on || o.boundingSphere !== undefined || !g || !(g.boundingSphere.radius > BIG)) return true;
  const box = boxOf(g); return !box || this.intersectsBox(B.copy(box).applyMatrix4(o.matrixWorld));
};

// The sun's near map is drawn every frame: of what stands in it, only what can throw its shadow into the picture. A thing's box is drawn out
// along the light, as far as its shadow could fall; if all of that lies outside one side of the camera's view, it is left out.
//   cullCasters(scene, sun)      once (the far map is drawn now and then, and the camera turns meanwhile: that one keeps everything)
const FALL = 400; // m: as far as a shadow is followed
export function cullCasters(scene, sun) {
  const F = sun.shadow.getFrustum(), inSun = F.intersectsObject.bind(F), view = new THREE.Frustum(), M = new THREE.Matrix4(), S = new THREE.Sphere(), ray = new THREE.Vector3(), was = scene.onBeforeRender; let seen = null;
  scene.onBeforeRender = function (r, s, camera, t) { was.call(this, r, s, camera, t); view.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); ray.subVectors(sun.target.position, sun.position).normalize().multiplyScalar(FALL); seen = camera; };
  F.intersectsObject = (o) => {
    if (!inSun(o)) return false; if (!cull.on || !seen || o.boundingSphere !== undefined || !(o.geometry.boundingSphere.radius < 1e5)) return true;
    const g = o.geometry, box = g.boundingSphere.radius > BIG ? boxOf(g) : null; if (box) B.copy(box).applyMatrix4(o.matrixWorld); else S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    for (const { normal: n, constant } of view.planes) {
      const d = box ? n.x * (n.x > 0 ? B.max.x : B.min.x) + n.y * (n.y > 0 ? B.max.y : B.min.y) + n.z * (n.z > 0 ? B.max.z : B.min.z) : n.dot(S.center) + S.radius + SPARE;
      if (d + constant + Math.max(0, n.dot(ray)) < 0) return false;
    } return true;
  };
}
