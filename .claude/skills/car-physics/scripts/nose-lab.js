// Does the body come back down? Lifts the nose at full throttle, then puts a new driver on the car (new parts, a race
// swapped in and out) or new paint, and lets it stand: what is left of the lift (mm, °) must be 0.
//   const N = await import('/.claude/skills/car-physics/scripts/nose-lab.js'); await N.default(['mazda-rx7', 'alpine-a110'])
import { loadCar, applyConfig, defaultConfigFor } from '../../../../src/cars/cars.js';
import { createDriver } from '../../../../src/driving/drive.js';

const world = { surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }) };
export default async function (ids) {
  const out = [];
  for (const id of ids) {
    const car = await loadCar(id), cfg = defaultConfigFor(id), body = car.userData.parts.body, wheels = car.userData.wheels;
    const mk = () => { const d = createDriver(car, { x: 0, z: 0, heading: 0 }); d.setWorld(world); return d; };
    const run = (d, n, throttle) => { for (let i = 0; i < n; i++) d.update(1 / 60, { throttle, brake: 0, steer: 0, handbrake: 0 }); };
    const pose = () => [body.position.y * 1000, body.rotation.x * 57.2958, wheels[0].position.y * 1000];
    applyConfig(car, cfg); let d = mk(); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); run(d, 60, 0); const home = pose();
    const left = (name) => { d.reset(); run(d, 120, 0); const p = pose().map((v, i) => +(v - home[i]).toFixed(2)); out.push(`${p.some((v) => Math.abs(v) > 0.5) ? 'FAIL' : 'ok'} ${id} ${name}: body ${p[0]} mm, tilt ${p[1]}°, wheel ${p[2]} mm`); d.release(); applyConfig(car, cfg); body.rotation.x = 0; d = mk(); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); run(d, 60, 1); };
    run(d, 60, 1); left('drive only');
    d = mk(); left('race and back');
    applyConfig(car, cfg); d = mk(); left('new parts');
    applyConfig(car, cfg); run(d, 1, 0); left('new paint');
    d.release();
  }
  return out;
}
