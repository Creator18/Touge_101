// What the car tells the player's ears (src/audio/feel.js, design/physics/146-feeling-it.md). In preview_eval:
//   const F = await import('/.claude/skills/car-physics/scripts/feel-lab.js');
//   await F.onset(ids)      → the wheel wound on slowly at 80 km/h: at what share of its best g the tyres first speak; and with a
//                             held key: s from the first sound to the most g, and which axle is louder
//   await F.levels(id)      → road noise at 50 and 100 km/h (dB between), and a 15° slide at 20 and 90 km/h
//   await F.blows(id)       → the hardest blow in hard cornering and braking (should knock 0 times), off a 5, 15 and 30 cm drop
//   await F.drive(ids, s)   → auto drive on the lab road: % of the time the tyres talk and cry, knocks, shifts, ABS ticks a minute
import { rig } from './handling-lab.js';
import { createFeel } from '/src/audio/feel.js';
const db = (x) => Math.round(200 * Math.log10(Math.max(1e-6, x))) / 10, r2 = (x) => Math.round(x * 100) / 100;
const latG = (s) => Math.abs(s.yaw) * s.vel.length() / 9.81;
export async function onset(ids) {
  const out = {};
  for (const id of ids) {
    const row = {};
    for (const held of [false, true]) {
      const R = await rig(id, { setup: 'balanced' }), { d, s } = R, F = createFeel(); if (!held) while (s.steerMode !== 'direct') d.toggleSteerMode();
      d.roll(0, 80 / 3.6); let best = 0, at = 0, first = null, g1 = 0, thr = 0.2, lead = 0; const q = [];
      for (let i = 0; i < (held ? 150 : 720); i++) {
        thr = Math.max(0, Math.min(1, thr + ((80 / 3.6 - s.vel.length()) * 0.5 - s.accel * 0.05) / 30));
        d.update(1 / 60, { throttle: thr, brake: 0, steer: held ? 1 : Math.min(1, i / 600), handbrake: 0 }); F.update(1 / 60, s);
        q.push(latG(s)); if (q.length > (held ? 4 : 20)) q.shift(); const g = q.reduce((a, b) => a + b) / q.length;
        if (g > best && Math.abs(s.slip / Math.max(1, s.speed)) < 0.35) { best = g; at = i / 60; }
        if (first == null && Math.max(F.front, F.rear) > 0.02) { first = i / 60; g1 = g; }
        if (held && i > 60) lead += F.front - F.rear;
      }
      if (!held) row.speaks = first == null ? 'never' : `${Math.round((100 * g1) / best)}% of ${r2(best)} g`;
      else { row.warning = first == null ? 'never' : r2(at - first); row.louder = lead > 0 ? 'front' : 'rear'; }
    }
    out[id] = row;
  }
  return out;
}
export async function levels(id = 'toyota-gt86') {
  const out = {}, R = await rig(id, { setup: 'balanced' }), { d, s } = R;
  for (const v of [50, 60, 100]) { const F = createFeel(); R.fresh(); d.roll(0, v / 3.6); for (let i = 0; i < 20; i++) { d.update(1 / 60, { throttle: 0, brake: 0, steer: 0, handbrake: 0 }); F.update(1 / 60, s); } out[v] = r2(F.road * 100) / 100; }
  out.dB = db(out[100] / out[50]);
  for (const v of [20, 90]) { const F = createFeel(); R.fresh(); d.roll(0, v / 3.6); d.update(1 / 60, { throttle: 0, brake: 0, steer: 0, handbrake: 0 }); const w = v / 3.6, b = 15 / 57.3; s.vel.set(Math.sin(s.heading + b) * w, Math.cos(s.heading + b) * w); let m = 0; for (let i = 0; i < 12; i++) { d.update(1 / 60, { throttle: 0, brake: 0, steer: 0, handbrake: 0 }); F.update(1 / 60, s); m = Math.max(m, F.front + F.rear); } out[`slide${v}`] = r2(m); }
  return out;
}
export async function blows(id = 'toyota-gt86') {
  const out = {}, R = await rig(id, { setup: 'balanced', abs: true }), { d, s } = R;
  { const F = createFeel(); R.fresh(); d.roll(0, 25); let j = 0, n = 0; for (let i = 0; i < 480; i++) { const t = i / 60; d.update(1 / 60, { throttle: t < 4 ? 0.5 : 0, brake: t > 5 ? 1 : 0, steer: t < 4 ? (t % 2 < 1 ? 1 : -1) : 0, handbrake: 0 }); F.update(1 / 60, s); j = Math.max(j, s.jolt); if (F.knock) n++; } out.hard = { jolt: r2(j), knocks: n }; }
  for (const cm of [5, 15, 30]) {
    const F = createFeel(), h = cm / 100, y = (z) => (z < 40 ? h : 0); R.d.setWorld({ surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }), relief: (x, z, P) => { P.on = false; return P; } });
    R.fresh(); d.roll(0, 15); for (let i = 0; i < 30; i++) d.update(1 / 60, { throttle: 0.2, brake: 0, steer: 0, handbrake: 0 });
    s.heave += h; s.heaveV = 0; R.lift?.(h); let j = 0, k = 0, t = 0, when = null; for (let i = 0; i < 90; i++) { d.update(1 / 60, { throttle: 0, brake: 0, steer: 0, handbrake: 0 }); F.update(1 / 60, s); if (F.knock && when == null) when = i; j = Math.max(j, s.jolt); k = Math.max(k, F.knock); } out[cm] = { jolt: r2(j), knock: r2(k), frame: when };
  }
  return out;
}
export async function drive(ids, secs = 60) {
  const C = await import('/src/cars/cars.js'), D = await import('/src/driving/drive.js'), A = await import('/src/driving/autodrive.js'), W = await import('/src/world/world.js'), out = {}, course = (globalThis.__c7 ??= W.createWorld(7, { style: 'coast' }));
  for (const id of ids) {
    const car = await C.loadCar(id); C.applyConfig(car, C.defaultConfigFor(id)); const d = D.createDriver(car), s = d.state, F = createFeel(); d.setWorld(course.forCar()); d.setStart(course.at(200)); d.reset();
    const ad = A.createAutoDrive({ car, driver: d, course, traffic: { agents: [] } }); let talk = 0, cry = 0, silent = 0, k = 0, km = 0, c = 0, a = 0, dump = 0; const on = {}, n = secs * 60;
    for (let i = 0; i < n; i++) { d.update(1 / 60, ad.step(1 / 60)); F.update(1 / 60, s); const x = Math.max(F.frontCry, F.rearCry); if (x > 0.1) cry++; else if (Math.max(F.front, F.rear) > 0.02) talk++; if (Math.max(...s.marks) > 0.3 && Math.max(F.front, F.rear) < 0.02) silent++; if (F.knock) { k++; km = Math.max(km, F.knock); const w = [...new Set(s.surfaces)].filter((q) => q !== 'asphalt').join('+') || (s.hit > 0 ? 'barrier' : s.hop > 0 ? 'landing' : 'road'); on[w] = (on[w] ?? 0) + 1; } if (F.clack) c++; if (F.abs) a++; if (F.dump) dump++; }
    out[id] = { talk: `${Math.round((100 * talk) / n)}%`, cry: `${Math.round((100 * cry) / n)}%`, slidUnheard: `${Math.round((100 * silent) / n)}%`, knocks: k, on, worst: r2(km), shifts: c, abs: a, dumps: dump };
  }
  return out;
}
