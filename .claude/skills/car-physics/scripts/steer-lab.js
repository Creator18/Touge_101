// Steering (design/physics/140-steering.md). In preview_eval:
//   (await import('/.claude/skills/car-physics/scripts/steer-lab.js')).default(ids)
// → per car: hand speed at most (deg/s), key off from a held corner at 60 to 1°, wheel left turned at a standstill after 2 s, `light` at about .5 g, at most grip and sliding, rack N·m at .5 g, turning circle (m, middle of the outer front tyre)
import { loadCar, applyConfig, defaultConfigFor } from '/src/cars/cars.js';
import { createDriver } from '/src/driving/drive.js';
const mk = async (id) => { const car = await loadCar(id); applyConfig(car, defaultConfigFor(id)); const d = createDriver(car, { x: 0, z: 0, heading: 0 }); d.setWorld({ surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }) }); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); return [d, car]; };
const up = (d, i) => d.update(1 / 120, { throttle: 0, brake: 0, steer: 0, handbrake: 0, ...i });
export default async (ids) => { const out = []; for (const id of ids) { let [d, car] = await mk(id), s = d.state; const R = d.spec.steerRatio; let hand = 0, was = 0;
  const rate = () => { hand = Math.max(hand, Math.abs(s.steer - was) * 120 * R * 57.3); was = s.steer; };
  d.roll(0, 22); for (let i = 0; i < 360; i++) { up(d, { throttle: .3, steer: i % 180 < 90 ? 1 : 0, handbrake: 0 }); rate(); }
  d.reset(); d.roll(0, 60 / 3.6); for (let i = 0; i < 90; i++) up(d, { throttle: .2, steer: 1 }); const from = s.steer * 57.3; let k = 0; while (s.steer > .0175 && k++ < 400) up(d, { throttle: .2 });
  d.reset(); for (let i = 0; i < 120; i++) up(d, { steer: 1 }); const a = s.steer; for (let i = 0; i < 240; i++) up(d, {}); const stay = s.steer / a;
  d.reset(); while (s.steerMode !== 'direct') d.toggleSteerMode(); d.roll(0, 20); let half = null, top = [0, 0], rk = 0; for (let i = 0; i < 1100; i++) { up(d, { throttle: .35, steer: Math.min(1, i / 1100) }); const g = Math.abs(s.yaw) * s.vel.length() / 9.81; if (half === null && g > .5) { half = s.light; rk = s.rack; } if (i > 60 && g > top[0]) top = [g, s.light]; } const slid = s.light;
  d.reset(); d.setAuto(false); let x0 = 9e9, x1 = -9e9; for (let i = 0; i < 4200; i++) { up(d, { throttle: s.speed < 1.6 ? .3 : 0, steer: 1 }); if (i > 600) { const f = car.userData.wheels.map((w) => w.getWorldPosition(w.position.clone()).x); x0 = Math.min(x0, ...f); x1 = Math.max(x1, ...f); } }
  out.push(`${id} hands ${hand.toFixed(0)} · back ${from.toFixed(1)}° in ${(k / 120).toFixed(2)}s · stays ${stay.toFixed(2)} · light ${half?.toFixed(2)}/${top[1].toFixed(2)}/${slid.toFixed(2)} · rack ${rk.toFixed(1)} · circle ${(x1 - x0).toFixed(1)}`); } return out; };
