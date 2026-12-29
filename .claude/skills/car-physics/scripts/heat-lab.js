// Tyre heat (design/physics/136-tyre-heat.md). In preview_eval:
//   const H = await import('/.claude/skills/car-physics/scripts/heat-lab.js');
//   await H.cruise(ids, { kmh, minutes, sky })  → skin, core, bar and grip after a steady cruise
//   await H.drift(id, { sky })                  → a long powered slide (steered to hold its angle), then a straight: rear and front skin, grip, angle
//   await H.burnout(id)                         → fronts held on the brake, rears spun up: skin each 2 s
//   await H.cold(ids)                           → 100–0 at tyres of 10 °C against tyres in their window
//   await H.rate(id)                            → skin after the same 30 s at 30, 60 and 144 frames a second
import { loadCar, applyConfig, defaultConfigFor } from '/src/cars/cars.js';
import { createDriver } from '/src/driving/drive.js';
const FIRM = { name: 'asphalt', grip: 1, rolling: 0, drag: 0 }, FAIR = { air: 20, road: 28, wet: 0, snow: 0 };
export async function mk(id, { sky = {}, parts = {}, grip = 1 } = {}) {
  const car = await loadCar(id); applyConfig(car, { ...defaultConfigFor(id), ...parts });
  const d = createDriver(car, { x: 0, z: 0, heading: 0 }), w = { ...FAIR, ...sky };
  d.setWorld({ surface: () => ({ ...FIRM, grip }), sky: () => w }); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset();
  return { d, s: d.state, car, w, f: car.userData.wheels.map((q) => q.position.z > 0) };
}
const mean = (R, k, front) => { const a = R.s[k].filter((_, i) => R.f[i] === front); return a.reduce((x, y) => x + y, 0) / a.length; };
const r0 = (x) => Math.round(x), show = (R) => ({ rear: r0(mean(R, 'temps', false)), front: r0(mean(R, 'temps', true)), core: r0(mean(R, 'cores', false)), bar: +mean(R, 'bars', false).toFixed(2), gripR: +mean(R, 'tempGrip', false).toFixed(3), gripF: +mean(R, 'tempGrip', true).toFixed(3) });
const straight = (s) => Math.max(-1, Math.min(1, -s.heading * 4 - s.yaw));
export async function cruise(ids, { kmh = 100, minutes = 10, sky } = {}) {
  const out = {};
  for (const id of ids) { const R = await mk(id, { sky }); R.d.roll(0, kmh / 3.6); for (let i = 0; i < minutes * 3600; i++) R.d.update(1 / 60, { throttle: Math.max(0, Math.min(1, 0.2 + (kmh - R.s.speed * 3.6) * 0.15)), brake: 0, steer: straight(R.s), handbrake: 0 }); out[id] = show(R); }
  return out;
}
export async function drift(id, { sky, secs = 20, want = 35, kmh = 55 } = {}) {
  const R = await mk(id, { sky }), { d, s } = R, log = []; if (s.tc) d.toggleTC(); d.roll(0, kmh / 3.6); let hb = 0.5;
  const beta = () => Math.atan2(s.slip, Math.max(1, s.speed)) * 57.3;
  for (let i = 0; i < (secs + 30) * 60; i++) {
    const t = i / 60, b = Math.abs(beta()); let c;
    if (t < secs) { hb = Math.max(0, hb - 1 / 60); c = { throttle: Math.max(0.1, Math.min(1, 0.55 + (want - b) * 0.03 + (kmh - s.vel.length() * 3.6) * 0.02)), brake: 0, steer: t < 0.6 ? 1 : Math.max(-1, Math.min(1, (want - b) * 0.05 - (Math.abs(s.yaw) - 0.7) * 0.8)), handbrake: hb > 0 ? 1 : 0 }; }
    else c = { throttle: s.vel.length() * 3.6 < 100 && b < 20 ? 0.6 : 0, brake: 0, steer: Math.max(-1, Math.min(1, beta() * -0.04 - s.yaw)), handbrake: 0 };
    d.update(1 / 60, c);
    if ([3, 5, 10, secs - 0.02, secs + 10, secs + 29.9].some((x) => Math.abs(x - t) < 0.009)) log.push({ t: r0(t), kmh: r0(s.vel.length() * 3.6), beta: r0(beta()), ...show(R) });
  }
  return log;
}
export async function burnout(id) {
  const R = await mk(id), { d, s } = R, log = []; if (s.tc) d.toggleTC();
  for (let i = 0; i <= 720; i++) { d.update(1 / 60, { throttle: 1, brake: i < 30 ? 0 : 0.35, steer: 0, handbrake: 0 }); if (i && i % 120 === 0) log.push({ t: i / 60, kmh: r0(s.speed * 3.6), spin: r0(Math.max(...s.wheelSpeeds) * 3.6), ...show(R) }); }
  return log;
}
export async function cold(ids, { air = 10 } = {}) {
  const out = {};
  for (const id of ids) {
    const m = [];
    for (const hot of [false, true]) {
      const R = await mk(id, { sky: { air, road: air + 3 } }), { d, s, car } = R, T = car.userData.spec.heat;
      const warm = T.warm; if (hot) T.warm = Math.max(T.window[0], warm ?? 0) + 5; else delete T.warm; // (cold: a slick without its tyre warmers)
      d.reset(); if (warm == null) delete T.warm; else T.warm = warm;
      if (!s.abs) d.toggleABS(); d.roll(0, 100 / 3.6); const z = car.position.z; let t = 0;
      while (s.speed > 0.3 && t < 9) { d.update(1 / 120, { throttle: 0, brake: Math.min(1, t / 0.15), steer: 0, handbrake: 0 }); t += 1 / 120; }
      m.push(car.position.z - z);
    }
    out[id] = `${m[0].toFixed(1)} m cold, ${m[1].toFixed(1)} in its window: ${((m[0] / m[1] - 1) * 100).toFixed(0)} % longer`;
  }
  return out;
}
export async function rate(id) {
  const out = {};
  for (const hz of [30, 60, 144]) { const R = await mk(id), { d, s } = R; d.roll(0, 20); for (let i = 0; i < 30 * hz; i++) { const t = i / hz; d.update(1 / hz, { throttle: 0.4, brake: 0, steer: t % 6 < 3 ? 0.6 : -0.6, handbrake: 0 }); } out[hz] = s.temps.map((x) => +x.toFixed(1)); }
  return out;
}
