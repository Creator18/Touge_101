// Bounce lab: how much the body rides up and down on a real road, driven with keys (design/physics/137-suspension.md, Bounce).
//   const B = await import('/.claude/skills/car-physics/scripts/bounce-lab.js');
//   await B.drive('mazda-rx7', { from: 400, secs: 60, kmh: 90 })   // over the lab's own road (seed 7), taps of A and D, W on and off
//        opts: kerbs: false (no gutters), foot: false (even foot, tapped steering), bumps: false (no road noise), shape: false (no crests or dips), smooth: true (even hands and foot): what is left without each
//   await B.settle('mazda-rx7')    // pushed down 40 mm and let go, and a 0.35 g stab of brake let go: swings after it, % of the first; s until within 10 %
// heave, pitch, roll: rms of the part quicker than 1.4 s (mm, °, °), i.e. bounce, not lean or squat. swings: turns of the heave of over 12 mm a
// minute. g: rms of the body's up-and-down acceleration, quick part. air: s a minute with a wheel off the road.
import { loadCar, applyConfig, defaultConfigFor } from '/src/cars/cars.js';
import { createWorld } from '/src/world/world.js';
const V = { now: await import('/src/driving/drive.js') };
export const use = async (name, url) => { V[name] = await import(url); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r2 = (x, n = 2) => +x.toFixed(n);
const rms = (a) => Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length);
const quick = (a, fps, T = 1.4) => { // less its own average over T s
  const n = Math.round(T * fps / 2), P = [0]; for (const x of a) P.push(P.at(-1) + x); return a.map((x, i) => { const lo = Math.max(0, i - n), hi = Math.min(a.length, i + n + 1); return x - (P[hi] - P[lo]) / (hi - lo); }); };
const swings = (a, least) => { let n = 0, up = 1, top = a[0]; for (const x of a) { if ((x - top) * up > 0) top = x; else if (Math.abs(x - top) > least) { n++; up = -up; top = x; } } return n; };
export async function make(id, v = 'now', setup) { const car = await loadCar(id); applyConfig(car, defaultConfigFor(id)); const d = V[v].createDriver(car, { x: 0, z: 0, heading: 0 }); if (setup) d.setSetup(setup); return [d, car, d.state]; }
export async function drive(id, { from = 400, secs = 60, kmh = 90, fps = 60, bumps = true, shape = true, smooth = false, kerbs = true, foot = !smooth, v = 'now', setup, trace = false, seed = 7 } = {}) {
  const course = ((globalThis.__bl ??= {})[seed] ??= createWorld(seed, { style: 'coast' }));
  const [d, car, s] = await make(id, v, setup), w = course.forCar(); if (!bumps) delete w.rough; if (!kerbs) delete w.relief;
  if (!shape) { const g = w.ground; w.ground = (x, z) => ({ ...g(x, z), hxx: 0, hxz: 0, hzz: 0 }); }
  d.setWorld(w); d.setStart(course.at(from, 1.6)); d.reset(); d.roll(Math.sin(s.heading) * kmh / 3.6, Math.cos(s.heading) * kmh / 3.6);
  const dt = 1 / fps, H = [], P = [], R = [], A = [], L = []; let gas = 0, on = true, key = 0, m = from, air = 0, hop = 0, most = 0, hits = 0, stops = 0, brk = 0; const T = [];
  for (let i = 0; i < secs * fps; i++) {
    const x = car.position.x, z = car.position.z, vel = s.vel.length(); m = w.metresAt(x, z);
    const far = course.at(m + Math.max(8, vel * 0.7), 1.6), want = wrap(Math.atan2(far.x - x, far.z - z) - s.heading), reach = Math.hypot(far.x - x, far.z - z);
    const turn = Math.atan(2 * (Math.max(...car.userData.wheels.map((q) => q.position.z)) * 2) * Math.sin(want) / reach); // the lock this bend asks for, rad
    // The speed the next 60 m let it have: 0.5 g round the tightest of them.
    let k = 0; for (let q = -5; q <= 80; q += 12) { const a = course.at(m + q, 0).heading, b = course.at(m + q + 12, 0).heading; k = Math.max(k, Math.abs(wrap(b - a)) / 12); } const top = Math.min(kmh / 3.6, Math.sqrt(0.5 * 9.81 / Math.max(k, 1e-4)));
    let steer; if (!foot) { gas += (clamp((top - vel) * 0.4 + 0.2, 0, 1) - gas) * dt * 3; brk += (clamp((vel - top - 1.5) * 0.15, 0, 0.6) - brk) * dt * 4; }
    if (smooth) steer = clamp(turn / d.spec.steerLock, -1, 1); else { const e = turn - s.steer; key = Math.abs(e) > 0.03 ? Math.sign(e) : key && Math.sign(e) === key && Math.abs(e) > 0.008 ? key : 0; steer = key; }
    if (foot) { if (vel > top + 0.6) on = false; else if (vel < top - 0.6) on = true; const S = vel > top + 2.5; gas = on ? Math.min(1, gas + dt / 0.5) : Math.max(0, gas - dt / 0.12); brk = S ? Math.min(0.5, brk + dt) : 0; }
    d.update(dt, { throttle: gas, brake: brk, steer, direct: smooth, handbrake: 0 });
    const g = w.ground(car.position.x, car.position.z), li = (s.vel.x ** 2 * g.hxx + 2 * s.vel.x * s.vel.y * g.hxz + s.vel.y ** 2 * g.hzz) / 9.81;
    H.push(s.heave * 1000); P.push(s.pitch * 57.3); R.push(s.roll * 57.3); A.push(s.heaveV); L.push(li); if (s.loads.some((q) => q <= 0)) air += dt; hop = Math.max(hop, s.hop); if (s.hit > 0) hits++;
    if (trace) T.push([r2(i * dt), r2(m, 0), r2(vel * 3.6, 0), r2(H.at(-1), 0), r2(P.at(-1)), r2(R.at(-1)), r2(li), r2(gas, 1), key]);
  }
  const acc = A.map((x, i) => (i ? (x - A[i - 1]) / dt / 9.81 : 0)), q = quick(H, fps), out = { heave: r2(rms(q), 1), pitch: r2(rms(quick(P, fps))), roll: r2(rms(quick(R, fps))), swings: r2(swings(q, 12) * 60 / secs, 0), biggest: r2(Math.max(...q) - Math.min(...q), 0), g: r2(rms(quick(acc, fps)), 3), shape: r2(rms(quick(L, fps)), 3), air: r2(air * 60 / secs, 1), hop: r2(hop * 1000, 0), km: r2((m - from) / 1000), hits };
  if (trace) out.trace = T; return out;
}
export async function settle(id, { v = 'now', setup } = {}) {
  const [d, car, s] = await make(id, v, setup); d.setWorld({ surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }) }); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); d.roll(0, 25);
  const dt = 1 / 120, go = (b) => d.update(dt, { throttle: 0, brake: b, steer: 0, direct: true, handbrake: 0 }); for (let i = 0; i < 360; i++) go(0);
  const look = (get, n = 480) => { const y0 = get(), a = []; for (let i = 0; i < n; i++) { go(0); a.push(get()); } const end = a.slice(-60).reduce((p, q) => p + q) / 60, b = a.map((q) => q - end), first = y0 - end; let peaks = [], up = -Math.sign(first), best = 0; for (const q of b) { if (q * up > best) best = q * up; else if (q * up < 0 && best > 0) { peaks.push(best); up = -up; best = 0; } } const last = b.findLastIndex((q) => Math.abs(q) > 0.1 * Math.abs(first)); return { swings: peaks.slice(0, 3).map((q) => Math.round((100 * q) / Math.abs(first))), secs: r2((last + 1) * dt) }; };
  const h0 = s.heave; s.heave -= 0.04; const drop = look(() => s.heave - h0); for (let i = 0; i < 70; i++) go(0.3); const nose = look(() => s.pitch); return { drop, nose };
}
