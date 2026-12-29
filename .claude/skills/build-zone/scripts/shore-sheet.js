// Nine shots at the water's edge as time goes on (build-zone): for the shore's water, which only moves when the world is updated.
//   after fresh.js and sheet.js:  (await import('…/shore-sheet.js')).default([m, d, up], [m, d, up], { fov, step, n })
// m: metres along the road; d: m out from the water's edge (− on the sand); up: m above the sea.
export default function shore(eye, to, { fov = 55, step = 0.75, n = 9, cols = 3 } = {}) {
  const c = O.course, cam = __dev.camera().clone(), W = 1280 / cols, H = W * 9 / 16, x = document.getElementById('sheet').getContext('2d');
  const at = ([m, d, up]) => { const p = c.landAt(Math.round(m / 2), 4.5 + c.shoreEdge(m, true) + c.shoreEdge(m) + d); return [p[0], -44.6 + up, p[2]]; };
  cam.clearViewOffset(); cam.fov = fov; cam.far = 30000; cam.position.set(...at(eye)); cam.lookAt(...at(to)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  x.fillRect(0, 0, 1280, 720);
  for (let k = 0; k < n; k++) { __dev.renderer.render.__orig(__dev.scene, cam); x.drawImage(__dev.renderer.domElement, (k % cols) * W, Math.floor(k / cols) * H, W, H); for (let q = 0; q < 10; q++) c.update(step / 10, __dev.camera()); }
}
