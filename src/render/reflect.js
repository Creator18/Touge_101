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

export function createRoadMirror(renderer, scene, U, { scale = 0.35 } = {}) {
  let k = scale;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(Math.max(2, Math.round(size.x * k)), Math.max(2, Math.round(size.y * k)), { type: THREE.HalfFloatType });
  U.tex.value = target.texture;
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const cam = new THREE.PerspectiveCamera();
  const normal = new THREE.Vector3(0, 1, 0), point = new THREE.Vector3(), camPos = new THREE.Vector3(), view = new THREE.Vector3();
  const rot = new THREE.Matrix4(), lookAt = new THREE.Vector3(), tgt = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();

  function resize() {
    renderer.getDrawingBufferSize(size);
    target.setSize(Math.max(2, Math.round(size.x * k)), Math.max(2, Math.round(size.y * k)));
  }
  return {
    render(camera, planeY, strength) {
      U.on.value = strength;
      if (strength < 0.01) return;
      U.y.value = planeY;
      point.set(0, planeY, 0);
      camPos.setFromMatrixPosition(camera.matrixWorld);
      if (camPos.y < planeY + 0.05) { U.on.value = 0; return; }
      // The mirrored camera (as three's Reflector does it).
      view.subVectors(point, camPos).reflect(normal).negate().add(point);
      rot.extractRotation(camera.matrixWorld);
      lookAt.set(0, 0, -1).applyMatrix4(rot).add(camPos);
      tgt.subVectors(point, lookAt).reflect(normal).negate().add(point);
      cam.position.copy(view);
      cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal);
      cam.lookAt(tgt);
      cam.near = camera.near; cam.far = Math.min(camera.far, 600);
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
      renderer.render(scene, cam);
      renderer.setRenderTarget(was);
      renderer.shadowMap.autoUpdate = sm;
      U.on.value = strength; U.tex.value = target.texture;
    },
    setScale(s) { k = s; resize(); },
    setSize: resize,
  };
}
