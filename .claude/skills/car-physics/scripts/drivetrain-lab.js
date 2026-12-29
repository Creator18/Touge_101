// drivetrain lab (141/142): default(ids) → per car, gaps, engine braking, surge, limiter, rest, 0–100; real(ids): 0–60 mph against the real cars; lag(id, rpm); share(id): the front's share; gears(ids): km/h at the redline in each gear
import { loadCar, applyConfig, defaultConfigFor } from '/src/cars/cars.js';
const V = { now: await import('/src/driving/drive.js') };
export const mk = async (id, v = 'now', parts = {}) => { const car = await loadCar(id); applyConfig(car, { ...defaultConfigFor(id), ...parts }); const d = V[v].createDriver(car, { x: 0, z: 0, heading: 0 }); d.setWorld({ surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }) }); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); return d; };
const go = (d, th, br = 0) => d.update(1 / 120, { throttle: th, brake: br, steer: 0, handbrake: 0 });
const rolling = (d, g, kmh) => { d.setAuto(false); d.roll(0, kmh / 3.6); let n = 0; while (d.state.gear !== g && n++ < 900) { if (d.state.shifting <= 0) d.shift(Math.sign(g - d.state.gear)); go(d, .15); } };
const kmhAt = (d, g, rpm) => rpm / (60 / 2 / Math.PI) / (d.spec.gears[g - 1] * d.spec.finalDrive) * 3.6 * (window.__r ?? .32);
export const one = async (id) => { const o = { id }; let d = await mk(id), s = d.state;
  let t = 0, gaps = [], low = 0, was = 1; const A = [];
  while (s.vel.length() < 27.78 && t < 40) { go(d, Math.min(1, t * 2)); t += 1 / 120; A.push([t, s.accel, s.gear, s.rpm, s.boost, s.vel.length()]); }
  o.s100 = +t.toFixed(2);
  const i = A.findIndex((a) => a[2] === 2); if (i > 0) { const ref = A[Math.min(A.length - 1, i + 150)][1]; let n = 0; for (let k = i - 5; k < Math.min(A.length, i + 120); k++) if (A[k][1] < ref * .5) n++; o.gap = +(n / 120).toFixed(2); o.maxA = +Math.max(...A.slice(i, i + 120).map((a) => a[1])).toFixed(1); }
  d = await mk(id); s = d.state; rolling(d, 3, 80); for (let k = 0; k < 120; k++) go(d, .2); let v0 = s.vel.length(); for (let k = 0; k < 60; k++) go(d, 0); v0 = s.vel.length(); const r0 = s.rpm; for (let k = 0; k < 60; k++) go(d, 0); o.over = +((v0 - s.vel.length()) / .5 / 9.81).toFixed(3) + '@' + Math.round(r0);
  // shuffle in first: steady, then floored
  d = await mk(id); s = d.state; rolling(d, 1, 20); for (let k = 0; k < 120; k++) go(d, .12); const w = []; for (let k = 0; k < 120; k++) { go(d, .6); w.push(s.accel); } let pk = []; for (let k = 1; k < w.length - 1; k++) if (w[k] > w[k - 1] && w[k] >= w[k + 1]) pk.push([k / 120, +w[k].toFixed(1)]); o.surge = pk.slice(0, 5).map((p) => p[0].toFixed(2) + ':' + p[1]).join(' ');
  // free rev drop and limiter
  d = await mk(id); s = d.state; d.setAuto(false); d.roll(0, 30); s.gear = 0; s.shifting = 0; let c = 0, on = false; for (let k = 0; k < 240; k++) { go(d, 1); if (k > 120) { if (s.cut && !on) c++; on = s.cut; } } o.bounce = c; let k = 0; while (s.rpm > 6000 && k++ < 999) go(d, 0); k = 0; while (s.rpm > 3000 && k++ < 999) go(d, 0); o.drop = +(k / 120).toFixed(2);
  // standing in gear
  d = await mk(id); s = d.state; for (let q = 0; q < 600; q++) go(d, 0); o.rest = +s.vel.length().toFixed(4); return o; };
// third gear floored from rpm: seconds to 90 % of the pull
export const lag = async (id, rpm, g = 3) => { const d = await mk(id), s = d.state; const f = s.wheelbase; d.setAuto(false); let kmh = rpm / 9.549 / (d.spec.gears[g - 1] * d.spec.finalDrive) * .32 * 3.6; rolling(d, g, kmh); for (let k = 0; k < 90; k++) { go(d, .1); } const w = []; let r0 = s.rpm; for (let k = 0; k < 360; k++) { go(d, 1); w.push(s.boost); } const top = Math.max(...w); return [id, rpm, Math.round(r0), +(w.findIndex((x) => x > .8 * top) / 120).toFixed(2)]; };
export const sprint = async (id, v) => { const d = await mk(id, v), s = d.state; let t = 0; while (s.vel.length() < 27.78 && t < 60) { go(d, Math.min(1, t * 2)); t += 1 / 120; } return +t.toFixed(2); };
export default async (ids) => { const out = []; for (const id of ids) { try { out.push(JSON.stringify(await one(id))); } catch (e) { out.push(id + ' ' + e.stack); } } return out; };

export const gears = async (ids) => { const { rollingOf } = await import('/src/driving/specs.js'); const o = []; for (const id of ids) { const d = await mk(id), p = d.spec; const k = (g) => Math.round(p.engine.redline / 9.549 / (p.gears[g] * p.finalDrive) * p.rolling * 3.6); o.push([id, p.rolling?.toFixed(3), ...p.gears.map((_, g) => k(g))].join(' ')); } return o; };

const REAL = { 'toyota-gt86': '7.3', 'toyota-gr86': '5.4-6.6', 'toyota-ae86': '8.6-9.8', 'mazda-rx7': '4.9-5.8', 'lotus-elise': '5.5-6.0', 'porsche-911-996': '4.9-5.2', 'nissan-gtr': '3.1', 'honda-civic-type-r': '4.8-5.1', 'ferrari-f599': '3.2', 'dodge-viper': '3.4-3.6', 'mitsubishi-evo': '4.9-5.4', 'corvette-c7': '3.9-4.2', 'honda-s2000': '5.2-6.5', 'mclaren-765lt': '2.1-2.2', 'ford-mustang-67': '5.7-7.2' };
export const real = async (ids = Object.keys(REAL)) => { const o = []; for (const id of ids) { const r = [id]; for (const v of ['now']) { const d = await mk(id, v), s = d.state; let t = 0, t0 = 0; while (s.vel.length() < 26.82 && t < 60) { go(d, Math.min(1, t * 2)); t += 1 / 120; if (s.vel.length() < .3) t0 = t; } r.push((t - t0).toFixed(2)); } o.push([...r, 'real', REAL[id]].join(' ')); } return o; };

// the front's share of the drive: cruise, launch, power slide
export const share = async (id) => { const d = await mk(id), s = d.state, sp = d.spec, sh = () => { const T = s.twist * sp.shaft; return +((sp.awdSplit * T + s.front) / Math.max(200, T)).toFixed(2); }; const o = {}; const L = []; for (let k = 0; k < 360; k++) { go(d, 1); if (k % 30 === 0 && k > 80) L.push(sh()); } o.launch = L; for (let k = 0; k < 240; k++) go(d, .2); o.cruise = sh(); d.reset(); d.roll(0, 14); d.setSetup('oversteer'); const S = []; for (let k = 0; k < 240; k++) { d.update(1 / 120, { throttle: 1, brake: 0, steer: 1, handbrake: 0 }); if (k % 30 === 0) S.push(sh()); } o.slide = S; return o; };
