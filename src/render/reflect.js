import * as THREE from 'three';

// The wet road's mirror: the scene drawn again, small, from the camera mirrored in a flat
// plane at the road's height under the car (the oblique near plane cuts away whatever is
// below it, so the valley doesn't show up in the sky). world.js's road shader samples it,
// faint, rippled and blurred by its low resolution, where the road is wet; it fades out
// where the road climbs or drops away from that plane, and in the distance.
//
//   const mirror = createRoadMirror(renderer, scene, uniforms);
//   mirror.render(camera, planeY, strength)   // before the frame; strength 0 skips it
//   mirror.setScale(0.35)                     // resolution, a fraction of the screen's
//
// uniforms: { tex, mat, y, on } (world.js REFL), set here each frame.

// Cost: a whole second scene pass, so it is kept cheap: capped at MAX_H pixels tall
// whatever the screen (it's blurred and faint anyway), 8-bit, drawn only to 300 m, and
// redrawn every other frame (the road shader keeps sampling the last one with its matrix).
const MAX_H = 360;
const FADE = 140; // m: where world.js WET_FRAG has faded the mirror out (keep the two together)
export function createRoadMirror(renderer, scene, U, { scale = 0.35 } = {}) {
  let k = scale, frame = 0;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const dims = () => { const f = Math.min(k, MAX_H / Math.max(1, size.y)); return [Math.max(2, Math.round(size.x * f)), Math.max(2, Math.round(size.y * f))]; };
  const target = new THREE.WebGLRenderTarget(...dims());
  U.tex.value = target.texture;
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const cam = new THREE.PerspectiveCamera();
  const normal = new THREE.Vector3(0, 1, 0), point = new THREE.Vector3(), camPos = new THREE.Vector3(), view = new THREE.Vector3();
  const hidden = [];
  const sph = new THREE.Sphere(), rot = new THREE.Matrix4(), lookAt = new THREE.Vector3(), tgt = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();

  function resize() {
    renderer.getDrawingBufferSize(size);
    target.setSize(...dims());
  }
  return {
    render(camera, planeY, strength) {
      U.on.value = strength;
      if (strength < 0.01) return;
      U.y.value = planeY;
      point.set(0, planeY, 0);
      camPos.setFromMatrixPosition(camera.matrixWorld);
      if (camPos.y < planeY + 0.05) { U.on.value = 0; return; }
      if (frame++ % 2) return; // (every other frame: last frame's mirror, with its own matrix, still lines up)
      // The mirrored camera (as three's Reflector does it).
      view.subVectors(point, camPos).reflect(normal).negate().add(point);
      rot.extractRotation(camera.matrixWorld);
      lookAt.set(0, 0, -1).applyMatrix4(rot).add(camPos);
      tgt.subVectors(point, lookAt).reflect(normal).negate().add(point);
      cam.position.copy(view);
      cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal);
      cam.lookAt(tgt);
      cam.near = camera.near; cam.far = Math.min(camera.far, 300);
      cam.updateMatrixWorld();
      cam.projectionMatrix.copy(camera.projectionMatrix);
      U.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // Oblique near plane: nothing below the road plane.
      plane.setFromNormalAndCoplanarPoint(normal, point).applyMatrix4(cam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const p = cam.projectionMatrix.elements;
      q.x = (Math.sign(clip.x) + p[8]) / p[0];
      q.y = (Math.sign(clip.y) + p[9]) / p[5];
      q.z = -1;
      q.w = (1 + p[10]) / p[14];
      clip.multiplyScalar(2 / clip.dot(q));
      p[2] = clip.x; p[6] = clip.y; p[10] = clip.z + 1 - 0.003; p[14] = clip.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      // Draw it: no shadow map update (the frame's own will do), the road itself hidden
      // (it can't mirror itself).
      const sm = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget();
      renderer.shadowMap.autoUpdate = false;
      U.on.value = 0; U.tex.value = blank; // (the road drawn into its own mirror: no mirror, and not reading the target it draws to)
      renderer.setRenderTarget(target);
      renderer.clear();
      // Left out: ink lines (a third of its draw calls, lost in its blur) and whatever can't
      // show: a thing at horizontal distance D whose top is H over the plane meets the road
      // in the mirror no nearer than D·h/(h+H) (h: the camera's height), and the road
      // shader has faded the mirror out by FADE (far cars and props; tall hills stay).
      const h = camPos.y - planeY;
      scene.traverseVisible((o) => {
        if (o.isLine || o.userData.noMirror) { hidden.push(o); return; }
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled) return;
        const g = o.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
        const top = sph.center.y + sph.radius - planeY, d = Math.hypot(sph.center.x - camPos.x, sph.center.z - camPos.z) - sph.radius;
        if (top <= 0 || (d > 0 && (d * h) / (h + top) > FADE)) hidden.push(o);
      });
      for (const o of hidden) o.visible = false;
      renderer.render(scene, cam);
      for (const o of hidden) o.visible = true;
      hidden.length = 0;
      renderer.setRenderTarget(was);
      renderer.shadowMap.autoUpdate = sm;
      U.on.value = strength; U.tex.value = target.texture;
    },
    setScale(s) { k = s; resize(); },
    setSize: resize,
  };
}
