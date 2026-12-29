// Every car against its real figures in one go, and the same keys at 30–240 pictures a second (upgrade item 147). In preview_eval:
//   const W = await import('/.claude/skills/car-physics/scripts/whole-lab.js'); W.start(ids?);   returns at once
//   W.state                      → { done, left, err }
//   W.table()                    → a line a car: 0–60 mph, skidpad g, 100–0 km/h, top speed, each with the real figure; then the spread over frame rates
// `!` marks a figure outside the bar: 0–60 7 % beyond the real range, .03 g, 5 % of the stop, 10 % of top speed (kits and wings explain some: car-aero's cars.md), .5 % distance and 1° over frame rates.
import { MODELS, loadCar, applyConfig, defaultConfigFor } from '/src/cars/cars.js';
import { createDriver } from '/src/driving/drive.js';
import { pad, halt, REAL, EST } from './grip-lab.js';
import * as A from '../../car-aero/scripts/aero-lab.js';
// 0–60 mph, s: the range of published tests (sheet 147 S2–S16)
export const SIXTY = { 'toyota-gt86': [7.0, 7.3], 'toyota-gr86': [5.4, 6.6], 'toyota-ae86': [8.6, 9.8], 'mazda-rx7': [4.9, 5.3], 'lotus-elise': [5.5, 6.0], 'porsche-911-996': [4.9, 5.2], 'nissan-gtr': [3.1, 3.1], 'honda-civic-type-r': [4.8, 5.1], 'ferrari-f599': [3.2, 3.2], 'dodge-viper': [3.4, 3.6], 'mitsubishi-evo': [4.9, 5.4], 'corvette-c7': [3.9, 4.2], 'honda-s2000': [5.2, 6.5], 'mclaren-765lt': [2.1, 2.2] };
async function mk(id) { const car = await loadCar(id); applyConfig(car, defaultConfigFor(id)); const d = createDriver(car, { x: 0, z: 0, heading: 0 }); d.setWorld({ surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }) }); d.setStart({ x: 0, z: 0, heading: 0 }); d.reset(); return d; }
export async function sixty(id) { const d = await mk(id); if (d.state.tc === false) d.toggleTC?.(); let t = 0, t0 = 0; while (d.state.vel.length() < 26.82 && t < 60) { d.update(1 / 120, { throttle: Math.min(1, t * 2), brake: 0, steer: 0, handbrake: 0 }); t += 1 / 120; if (d.state.vel.length() < .3) t0 = t; } return t - t0; } // (timed from when it moves, as road tests are)
// the same 11 s of keys (launch, turn, lift, countersteer, brake), at each picture rate: metres covered, heading at the end
export async function rates(id, list = [30, 60, 120, 144, 240]) {
  const L = [], H = [];
  for (const f of list) { const d = await mk(id), s = d.state; let len = 0; for (let i = 0, N = 11 * f; i < N; i++) { const t = i / f, v = s.vel.length(); d.update(1 / f, { throttle: t < 5 ? Math.min(1, t * 2) : t < 7 ? .5 : 0, brake: t > 9 ? Math.min(.5, t - 9) : 0, steer: t > 5 && t < 7 ? 1 : t > 7 && t < 8 ? -1 : 0, handbrake: 0 }); len += (v + s.vel.length()) / 2 / f; } L.push(len); H.push(s.heading * 57.3); }
  return { metres: (Math.max(...L) / Math.min(...L) - 1) * 100, turn: Math.max(...H) - Math.min(...H) };
}
export const state = { done: false, left: 0, err: null }, rows = [];
export async function start(ids = MODELS.map((m) => m.id)) {
  rows.length = 0; Object.assign(state, { done: false, left: ids.length, err: null });
  try { for (const id of ids) { const r = { id, s60: await sixty(id), g: await pad(id), stop: await halt(id) }; r.rate = await rates(id); await A.run([id]); r.vmax = A.last[0]; rows.push(r); state.left--; await new Promise((k) => setTimeout(k)); } } catch (e) { state.err = String(e.stack || e); }
  state.done = true;
}
export function table() {
  return rows.map((r) => {
    const [g, m] = REAL[r.id] ?? EST[r.id] ?? [], q = SIXTY[r.id], v = r.vmax?.vmax?.kmh ?? r.vmax?.vmax, V = A.REAL_VMAX[r.id], e = REAL[r.id] ? '' : '~', b = (bad) => (bad ? '!' : '');
    return `${r.id} | ${r.s60.toFixed(1)}${q ? `/${q.join('-')}${b(r.s60 > q[1] * 1.07 || r.s60 < q[0] * .93)}` : ''} | ${r.g.toFixed(2)}${g ? `/${e}${g}${b(Math.abs(r.g - g) > .03)}` : ''} | ${r.stop.toFixed(1)}${m ? `/${e}${m}${b(Math.abs(r.stop / m - 1) > .05)}` : ''} | ${JSON.stringify(v)}/${JSON.stringify(V)}${b(typeof v === 'number' && typeof V === 'number' && Math.abs(v / V - 1) > .1)} | ${r.rate.metres.toFixed(2)}%${b(r.rate.metres > .5)} ${r.rate.turn.toFixed(1)}°${b(r.rate.turn > 1)}`;
  });
}
