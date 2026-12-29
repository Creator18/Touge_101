// A wet road with its own mirror (after other-road.js as O and sheet.js): await (await import("…/wet-shot.js")).default(); await O.go(m); WS([along, side, up], [along, side, up], fov)
export default async function () {
  const { createRoadMirror } = await import('/src/render/reflect.js'), W = await import('/src/world/world.js'), THREE = await import('three');
  const r = __dev.renderer, m = createRoadMirror(r, __dev.scene, W.REFL);
  let at = 0; const go = O.go; O.go = async (x) => { at = x; return go(x); };
  const P = ([d, o, y]) => { const c = __dev.course(), p = c.at(at + d, 0), h = p.heading; return [p.x + Math.cos(h) * o, c.ground(p.x, p.z).y + y, p.z - Math.sin(h) * o]; };
  window.WS = (eye, to, fov) => {
    const cam = __dev.camera().clone(); cam.clearViewOffset(); cam.fov = fov; cam.far = 30000; cam.position.set(...P(eye)); cam.lookAt(...P(to)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    O.L.hold(false); for (let k = 0; k < 2; k++) m.render(cam, P([8, 0, 0])[1], 1); O.L.hold(true); S(eye, to, fov);
  };
}
