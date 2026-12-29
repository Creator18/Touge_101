// Rough-road lab: what the road's own bumps do to a car (rough.js; design/physics/129-road-surface.md, section 7).
//   const L = await import('/.claude/skills/car-physics/scripts/rough-lab.js');
//   L.iri()                      // the noise through the standard quarter car: the IRI it was asked for, and got
//   await L.ride('nissan-r34', { iri: 4.3 })   // straight at 80 km/h: each wheel's load swing (rms, % of rest), heave m/s²
//   await L.thing('nissan-r34', { h: 0.02 })   // over one step (or { h: -0.04, long: 0.3 }) at 30, 60, 100: [least, most load × rest, s in the air]
//   await L.held('nissan-r34')   // most speed round 60 m on IRI 6 against smooth, %
//   await L.parked('nissan-r34') // mm it creeps in 10 s on IRI 8
import { loadCar, applyConfig, defaultConfigFor } from '/src/cars/cars.js';
import { createDriver } from '/src/driving/drive.js';
import { createRough } from '/src/world/rough.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const road = (iri, things = () => []) => (seed) => createRough({ DS: 2, seed, felt: (i) => ({ iri, worn: 1, net: [0, 0, 0, 0], things: things(i) }) });
export function iri(want = [2.2, 4.3, 6], seeds = [1, 2, 3], len = 1600) {
  const out = {}; for (const w of want) for (const q of seeds) { // (Sayers' golden car at 80 km/h, over a sprung mass of 1)
    const R = road(w)(q), V = 80 / 3.6, ds = 0.05, n = 4, dt = ds / V / n, K1 = 653, K2 = 63.3, MU = 0.15, C = 6; let zs = 0, vs = 0, zu = 0, vu = 0, sum = 0;
    let last = R.at(0, 0.5); for (let s = 0; s < len + 40; s += ds) { const next = R.at(s + ds, 0.5); for (let k = 0; k < n; k++) { const y = last + (next - last) * (k + 1) / n, f = K2 * (zu - zs) + C * (vu - vs), a = f, b = (K1 * (y - zu) - f) / MU; vs += a * dt; vu += b * dt; zs += vs * dt; zu += vu * dt; if (s > 40) sum += Math.abs(vs - vu) * dt; } last = next; }
    (out[w] ??= []).push(+(sum / len * 1000).toFixed(2)); } return out;
}
async function mk(id, rough, { R = 0 } = {}) {
  const car = await loadCar(id); applyConfig(car, defaultConfigFor(id)); const d = createDriver(car, { x: 0, z: 0, heading: 0 });
  const B = rough && { s: 0, d: 0, k: 0, tx: 0, tz: 1, nx: 1, nz: 0, on: true, tack: 1, spot(x, z) { if (!R) { this.s = z; this.d = 0.5; return; } const u = x - R, r = Math.hypot(u, z); this.nx = -u / r; this.nz = -z / r; this.tx = -z / r * -1; this.tz = -u / r; this.k = 1 / R; this.d = R - r; this.s = R * Math.atan2(z, -u); }, at(s, q) { const h = rough.at(s, Math.max(-4.4, Math.min(4.4, q))); this.tack = rough.tack; return h; } };
  d.setWorld({ surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }), ...(B ? { rough: B } : {}) }); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); return [d, car, d.state];
}
const hold = (d, s, v, dt) => d.update(dt, { throttle: clamp((v - s.vel.length()) * 0.6 + 0.12, 0, 1), brake: 0, steer: clamp(-s.heading * 2 - s.yaw * 0.5, -1, 1), direct: true, handbrake: 0 });
export async function ride(id, { iri: q = 4.3, kmh = 80, secs = 12, fps = 60 } = {}) {
  const [d, car, s] = await mk(id, road(q)(3)), dt = 1 / fps, v = kmh / 3.6; for (let t = 0; t < 14; t += dt) hold(d, s, v, dt);
  const L = [[], [], [], []], A = []; let was = s.heaveV ?? 0, jolts = 0; for (let t = 0, h0 = s.heave, h1 = h0; t < secs; t += dt) { hold(d, s, v, dt); s.loads.forEach((l, i) => L[i].push(l)); A.push((s.heave - 2 * h1 + h0) / dt / dt); h0 = h1; h1 = s.heave; if (s.jolt > 0.6) jolts++; }
  const rms = (a) => { const m = a.reduce((x, y) => x + y) / a.length; return [Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length), m]; };
  return { swing: L.map((a) => { const [r, m] = rms(a); return +(r / m * 100).toFixed(1); }), heave: +rms(A)[0].toFixed(2), jolts, m: +car.position.z.toFixed(1), kmh: +(s.vel.length() * 3.6).toFixed(1) };
}
export async function thing(id, { h = 0.02, long = 0, speeds = [30, 60, 100] } = {}) {
  const out = {}; for (const kmh of speeds) { const v = kmh / 3.6, at = 2 * Math.round((v * 18 + 60) / 2), R = road(0, (i) => long ? (i === at / 2 ? [{ s0: 1 - long / 2, s1: 1 + long / 2, o0: -4.5, o1: 4.5, h }] : []) : i >= at / 2 ? [{ s0: 0, s1: 2, o0: -4.5, o1: 4.5, h, open: i === at / 2 ? 2 : 3 }] : [])(1);
    const [d, car, s] = await mk(id, R), dt = 1 / 360; let lo = 9, hi = 0, air = 0, rest = 0; for (let t = 0; t < 40 && car.position.z < at + 8; t += dt) { hold(d, s, v, dt); const l = s.loads[0]; if (car.position.z < at - 3) rest = l; else { lo = Math.min(lo, l / rest); hi = Math.max(hi, l / rest); if (l <= 0) air += dt; } } out[kmh] = [+lo.toFixed(2), +hi.toFixed(2), +air.toFixed(3), +(s.heading * 57.3).toFixed(2)]; } return out;
}
export async function most(id, q, { R = 60, log = null } = {}) {
  const [d, car, s] = await mk(id, q ? road(q)(3) : null, { R }), dt = 1 / 60; if (s.tc === false) d.toggleTC();
  const zs = car.userData.wheels.map((w) => w.position.z), top = Math.min(1, ((Math.max(...zs) - Math.min(...zs)) / R + 0.12) / d.spec.steerLock); // (hands that never wind past the front tyres' best, about 7°)
  let want = Math.sqrt(0.6 * 9.81 * R), best = 0, ez = 0, last = 0, wind = 0.15;
  for (let t = 0; t < 90; t += dt) { const r = Math.hypot(car.position.x - R, car.position.z), er = r - R, dr = (er - last) / dt, v = s.vel.length(); last = er; if (t > 1) wind = clamp(wind + er * 0.15 * dt, 0, top); if (t > 12) want += 0.12 * dt;
    d.update(dt, { throttle: clamp((want - v) * 0.5 + ez, 0, 1), brake: 0, steer: clamp(wind + er * 0.25 + dr * 0.12, -1, top), direct: true, handbrake: 0 }); ez = clamp(ez + (want - v) * 0.1 * dt, 0, 1); if (t > 12) { if (Math.abs(er) < 1) best = Math.max(best, Math.min(v, want)); else if (er > 1.5) { if (log) log.push(`${t.toFixed(1)}s ${(v * 3.6).toFixed(0)} gear ${s.gear} ${s.rpm | 0} rpm`); break; } } if (log && s.gear !== log.gear) { log.gear = s.gear; if (t > 10) log.push(`${t.toFixed(1)}s ${(v * 3.6).toFixed(0)} to ${s.gear}`); } } return best;
}
export async function held(id, q = 6) { const a = await most(id, 0), b = await most(id, q); return +((b / a) ** 2 * 100).toFixed(1); }
export async function parked(id, q = 8) { const [d, car, s] = await mk(id, road(q)(3)); for (let t = 0; t < 2; t += 1 / 60) d.update(1 / 60, { throttle: 0, brake: 0, steer: 0, handbrake: 0 }); const x = car.position.x, z = car.position.z; for (let t = 0; t < 10; t += 1 / 60) d.update(1 / 60, { throttle: 0, brake: 0, steer: 0, handbrake: 0 }); return +(Math.hypot(car.position.x - x, car.position.z - z) * 1000).toFixed(3); }
