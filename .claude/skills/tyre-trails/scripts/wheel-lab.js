// Fast wheels (src/effects/wheelspin.js) on a sheet: each row a car's wheel; columns: the plain wheel, then its look at each speed.
//   const L = await import('/.claude/skills/tyre-trails/scripts/wheel-lab.js?v=1');
//   await L.sheet({ cars: ['toyota-gt86'], speeds: [20, 60, 120], fps: 60 });   // covers the page with the picture (L.close() to end)
//   await L.motion({ cars });   // numbers: at 5–300 km/h and 30–144 fps, how far the drawn angle moves in a frame against the spoke gap (over .5 reads backwards)
import * as THREE from 'three';
import { loadCar, MODELS } from '/src/cars/cars.js';
import { createWheelspin } from '/src/effects/wheelspin.js';
let cv = null;
export const ids = MODELS.map((m) => m.id);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export async function sheet({ cars, speeds = [20, 60, 120], fps = 60, frames = 40, tile = 210, angle = 0.35, wheel = 0, extra = {} }) {
  close(); const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), W = tile * (speeds.length + 1), H = tile * cars.length; r.setSize(W, H); r.autoClear = false; r.setScissorTest(true);
  cv = r.domElement; cv.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;width:${W}px;height:${H}px`; document.documentElement.append(cv); cv.lab = r;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfd3d6'); const sun = new THREE.DirectionalLight(0xffffff, 2.6), cam = new THREE.PerspectiveCamera(24, 1, 0.05, 50); sun.position.set(4, 5, 3); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8890a0, 1.3)); const ms = [];
  for (let k = 0; k < cars.length; k++) {
    const car = await loadCar(cars[k]); Object.assign(car.userData, extra); scene.add(car); car.updateMatrixWorld(true); const w = car.userData.wheels[wheel], p = w.getWorldPosition(new THREE.Vector3()), side = Math.sign(p.x); sun.position.x = 4 * side;
    cam.position.set(p.x + side * 2.1 * Math.cos(angle), p.y + 0.25, p.z + 2.1 * Math.sin(angle)); cam.lookAt(p.x, p.y, p.z);
    [0, ...speeds].forEach((v, c) => {
      const s = createWheelspin(), y = H - (k + 1) * tile; for (const q of car.userData.wheels) q.rotation.x = 0; let a = 0; const t = performance.now();
      if (v) for (let f = 0; f < frames; f++) { a += (v / 3.6 / car.userData.tuning.wheelBase[wheel].radius) / fps; for (const q of car.userData.wheels) q.rotation.x = a; s.update(1 / fps, [car]); }
      if (c === 1) ms.push(Math.round(performance.now() - t)); r.setViewport(c * tile, y, tile, tile); r.setScissor(c * tile, y, tile, tile); r.clear(); r.render(scene, cam); s.rest(car);
    });
    scene.remove(car);
  }
  return { buildMs: ms };
}
export function close() { if (cv) { cv.lab.dispose(); cv.remove(); cv = null; } }
export async function motion({ cars = ids, speeds = [5, 10, 20, 30, 45, 60, 80, 100, 130, 160, 200, 250, 300], rates = [30, 60, 144] } = {}) {
  const out = []; let worst = 0, back = 0, n = 0; const spokes = {}, ms = [];
  for (const id of cars) {
    const car = await loadCar(id), w = car.userData.wheels[0], R = car.userData.tuning.wheelBase[0].radius; car.updateMatrixWorld(true);
    for (const fps of rates) for (const v of speeds) for (const way of [1, -1]) {
      const s = createWheelspin(); let a = 0, last = 0, m = 0; for (const q of car.userData.wheels) { delete q.userData.spin; delete q.userData.drawn; q.userData.rate = 0; q.rotation.x = 0; }
      for (let f = 0; f < 30; f++) { a += (way * v / 3.6 / R) / fps; for (const q of car.userData.wheels) q.rotation.x = a; const t = performance.now(); s.update(1 / fps, [car]); const e = performance.now() - t; if (e > 2) ms.push(+e.toFixed(1)); const d = wrap(w.rotation.x - last) * way; last = w.rotation.x; if (f > 2) { const g = w.userData.whirl?.gap ?? 1.26; m = Math.max(m, d / g); if (d < 0) back++; } }
      worst = Math.max(worst, m); n++; s.rest(car);
    }
    spokes[id] = w.userData.whirl?.spokes; await new Promise((r) => setTimeout(r));
  }
  return { runs: n, worstStepOfGap: +worst.toFixed(3), framesBackwards: back, slowestMs: ms.sort((a, b) => b - a).slice(0, 8), builds: ms.length, spokes };
}
