// Bank lab: how fast a car gets round a circle that leans, against the same circle flat (design/physics/129-road-surface.md).
//   const L = await import('/.claude/skills/car-physics/scripts/bank-lab.js');
//   await L.circle('nissan-r34', { R: 60, e: 0.06 })    // e: + leans into the turn. → { kmh, g } it holds at the most
//   await L.gain(['nissan-r34', …], { R: 60, e: 0.06 }) // % faster than flat, each car. Points on paper: √((μ + e)/(μ(1 − μe))) − 1, about 6 % at 6 %
// Its foot winds the speed up slowly and its hands hold the circle; the most is where the car leaves it by 1 m.
import { loadCar, applyConfig, defaultConfigFor } from '/src/cars/cars.js';
import { createDriver } from '/src/driving/drive.js';
const DT = 1 / 60, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export async function circle(id, { R = 60, e = 0, grip = 1, from = 0.6 } = {}) {
  const car = await loadCar(id); applyConfig(car, defaultConfigFor(id));
  const d = createDriver(car, { x: 0, z: 0, heading: 0 }), s = d.state;
  // a cone round (R, 0): it rises e per metre outward
  d.setWorld({ surface: () => ({ name: 'asphalt', grip, rolling: 0, drag: 0 }), ground: (x, z) => { const u = x - R, r = Math.max(5, Math.hypot(u, z)), c = u / r, n = z / r; return { y: e * (r - R), gx: e * c, gz: e * n, hxx: (e * n * n) / r, hxz: (-e * c * n) / r, hzz: (e * c * c) / r }; } });
  d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); if (s.tc === false) d.toggleTC();
  const zs = car.userData.wheels.map((w) => w.position.z), top = Math.min(1, ((Math.max(...zs) - Math.min(...zs)) / R + 0.12) / d.spec.steerLock); // (hands that never wind past the front tyres' best, about 7°)
  let want = Math.sqrt(from * 9.81 * R), best = 0, ez = 0, last = 0, wind = 0.15;
  for (let t = 0; t < 90; t += DT) {
    const r = Math.hypot(car.position.x - R, car.position.z), er = r - R, dr = (er - last) / DT, v = s.vel.length(); last = er; if (t > 1) wind = clamp(wind + er * 0.15 * DT, 0, top);
    if (t > 12) want += 0.12 * DT;
    d.update(DT, { throttle: clamp((want - v) * 0.5 + ez, 0, 1), brake: 0, steer: clamp(wind + er * 0.25 + dr * 0.12, -1, top), direct: true, handbrake: 0 }); ez = clamp(ez + (want - v) * 0.1 * DT, 0, 1);
    if (t > 12) { if (Math.abs(er) < 1) best = Math.max(best, Math.min(v, want)); else if (er > 1.5) break; }
  }
  return { kmh: +(best * 3.6).toFixed(1), g: +(best * best / R / 9.81).toFixed(3) };
}
export async function gain(ids, o = {}) { const out = {}; for (const id of ids) { const a = await circle(id, { ...o, e: 0 }), b = await circle(id, o); out[id] = [a.kmh, b.kmh, +((b.kmh / a.kmh - 1) * 100).toFixed(1)]; } return out; }
