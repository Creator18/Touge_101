// Cars' lamps at night on one sheet (item 175). Just after a reload, in the page (take one screenshot after timer() to start the frames):
//   (await import('/.claude/skills/build-zone/scripts/skyline.js')).timer()
//   const B = await import('/.claude/skills/build-zone/scripts/boot.js'); await B.default(3); B.extra(); await lock({ weather: 'clear', time: 'night', season: 'summer' })
//   const Q = await (await import('/.claude/skills/build-zone/scripts/lamp-sheet.js')).default(ids, 5000)      puts those cars, one at a time, at 5000 m
//   await Q.sheet(ids, 'front' | 'rear' | 'side' | [eye, target, fov], { brake, level })                       then take a screenshot
// Eyes and targets are in the car's own frame: [to its left, up, ahead], m.
export const VIEWS = { front: [[1.6, 1.25, 7], [0, 0.6, 1.5], 32], close: [[0.9, 0.95, 4.1], [0.55, 0.62, 2], 26], rear: [[-1.5, 1.35, -6.5], [0, 0.6, -1.5], 34], side: [[11, 2.2, 7], [0, 0.6, 6], 55], chase: [[0, 2.3, -6.5], [0, 0.9, 6], 62], oncoming: [[2.6, 1.2, 26], [0, 0.7, 0], 34] };
export default async function lamps(ids, m, lane = -2.2) {
  const C = await import('/src/cars/cars.js'), HL = await import('/src/effects/headlights.js'), THREE = await import('three'), D = window.__dev, cars = {};
  await go(m); const course = O.course, other = HL.createHeadlights(D.scene); D.car().visible = false;
  for (const id of ids) { const car = await C.loadCar(id), p = course.at(m, lane); car.position.set(p.x, course.ground(p.x, p.z).y, p.z); car.rotation.y = p.heading; car.visible = false; D.scene.add(car); cars[id] = car; }
  const draw = D.renderer.render.__orig, v = new THREE.Vector3(), cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 12000);
  const x = document.getElementById('sheet').getContext('2d');
  return { cars, other, end() { for (const c of Object.values(cars)) D.scene.remove(c); D.car().visible = true; },
    sheet(list, view, { brake = 0, level = 1, cols = 3 } = {}) { return run(async () => {
      const rows = Math.ceil(list.length / cols), w = 1280 / cols, h = 720 / rows; x.fillRect(0, 0, 1280, 720); C.runningLamps(level);
      for (let n = 0; n < list.length; n++) {
        for (const c of Object.values(cars)) c.visible = false; const car = cars[list[n]], V = typeof view === 'string' ? VIEWS[view] : Array.isArray(view[0][0]) ? view[n] : view; car.visible = true; for (let k = 0; k < 20; k++) C.setBrakeLights(car, brake, 0.05);
        cam.aspect = w / h; cam.fov = V[2] ?? 40; cam.position.copy(car.localToWorld(v.set(...V[0]))); cam.lookAt(car.localToWorld(v.set(...V[1]))); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        other.update([car], level, car.position); draw(D.scene, cam); const E = D.renderer.domElement, s = Math.min(E.width / w, E.height / h), cw = w * s, chh = h * s; x.drawImage(E, (E.width - cw) / 2, (E.height - chh) / 2, cw, chh, (n % cols) * w, Math.floor(n / cols) * h, w, h);
      }
    }); } };
}
// All of it in one call, after timer() and a first screenshot:  await (await import('…/lamp-sheet.js')).ready(ids)   then  await Q.sheet(…)
export async function ready(ids, sky = { weather: 'clear', time: 'night', season: 'summer' }, m = 5000, seed = 3) {
  const B = await import('/.claude/skills/build-zone/scripts/boot.js'); await B.default(seed); B.extra(); await lock(sky); window.ids = ids; window.Q = await lamps(ids, m); return 1;
}
