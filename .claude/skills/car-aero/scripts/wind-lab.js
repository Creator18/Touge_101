// Wind lab (design/physics/133-air.md, section 7).
//
//   const L = await import('/.claude/skills/car-aero/scripts/wind-lab.js');
//   await L.one('toyota-gt86')     gusts, head wind, parked, density, drag behind a car
//   await L.every(ids)             a 10 m/s side gust at 100, a key held at 90 and 150 in it, both setups
//   await L.keep(id)               a storm at 90 km/h, held in lane by taps alone
import { rig, KEYS } from '../../car-physics/scripts/handling-lab.js';
import { hold } from '../../car-physics/scripts/loose-lab.js';
import { wake, CAR } from '/src/driving/draft.js';

const DT = 1 / 60, D = 57.2958, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
const ROAD = { name: 'asphalt', grip: 1, rolling: 0, drag: 0 }, blow = (R, x = 0, z = 0, rho = 1.2, sky) => R.d.setWorld({ surface: () => ROAD, sky: () => sky ?? { air: 20, road: 28, wet: 0, snow: 0, rain: 0 }, air: () => ({ rho, x, z }) });
const run = (R, input = {}) => R.d.update(DT, { throttle: 0, brake: 0, steer: 0, handbrake: 0, ...input });

// Straight on at kmh, hands still, a side wind for a second.
export async function gust(id, { kmh = 100, w = 10, setup = 'balanced' } = {}) {
  const R = await rig(id, { setup }); blow(R); const thr = hold(R, kmh, 0), x = R.car.position.x, h = R.s.heading, o = {}; let yaw = 0, b = 0;
  for (let t = DT; t <= 3.001; t += DT) { blow(R, t <= 1 ? w : 0); run(R, { throttle: thr }); yaw = Math.max(yaw, Math.abs(R.s.yaw) * D); b = Math.max(b, Math.abs(R.beta()) * D); if (Math.abs(t - 1) < 0.009) o.at1 = r2(R.car.position.x - x); }
  o.at3 = r2(R.car.position.x - x); o.yaw = r1(yaw); o.beta = r1(b); o.turned = r1((R.s.heading - h) * D); return o;
}
export async function drag(id, w, rho = 1.2, kmh = 150) { const R = await rig(id); blow(R); R.fresh(); R.d.roll(0, kmh / 3.6); blow(R, 0, -w, rho); run(R); return -R.s.aero.drag; }
export async function parked(id, w = 16) { const R = await rig(id); blow(R); R.fresh(); for (let i = 0; i < 60; i++) run(R, { handbrake: 1 }); blow(R, w, 0); for (let i = 0; i < 30; i++) run(R); const p = R.car.position.clone(); for (let i = 0; i < 1800; i++) run(R); return r2(R.car.position.distanceTo(p) * 1000); }
export async function sprint(id, rho) { const R = await rig(id, { tc: true }); blow(R, 0, 0, rho); R.fresh(); let t = 0; while (R.v() < 27.78 && t < 40) { run(R, { throttle: 1 }); t += DT; } return r2(t); }
// A storm (as world.js gusts, clock of its own) at 90 km/h on a straight road: a tap of the key whenever it is .4 m off its line and going further.
export async function keep(id, { mean = 7, open = 1, secs = 60, kmh = 90, tap = 2, see = 0.8, wait = 0.6, band = 0.4 } = {}) {
  const R = await rig(id, { setup: 'balanced' }); blow(R); const thr = hold(R, kmh, 0), x0 = R.car.position.x, n = (k, s) => { const i = Math.floor(k), f = k - i, u = f * f * (3 - 2 * f), h = (q) => { const v = Math.sin(q * 127.1 + s * 311.7) * 43758.5453; return 2 * (v - Math.floor(v)) - 1; }; return h(i) + (h(i + 1) - h(i)) * u; };
  let taps = 0, down = 0, most = 0, key = 0, lift = 0; for (let t = 0; t < secs; t += DT) { const g = 0.55 * n(t / 4, 1) + 0.3 * n(t / 1.5, 2) + 0.15 * n(t / 0.7, 3); blow(R, mean * open * (1 + 0.6 * g)); const off = R.car.position.x - x0, go = R.s.vel.x; most = Math.max(most, Math.abs(off));
    if (down > 0) down -= DT; else { key = 0; lift -= DT; const want = off + see * go; if (lift <= 0 && Math.abs(want) > band) { key = -Math.sign(want); down = (tap - 1.5) / 60; lift = wait; taps++; } } run(R, { throttle: Math.min(1, thr + (kmh / 3.6 - R.v()) * 0.1), steer: key }); }
  return { taps, most: r2(most) };
}
export async function one(id = 'toyota-gt86') {
  const o = { gust60: await gust(id, { kmh: 60 }), gust5: await gust(id, { w: 5 }), gust10: await gust(id), gust15: await gust(id, { w: 15 }) }; const still = await drag(id, 0);
  o.headwind = r3((await drag(id, 10)) / still); o.parked = await parked(id); o.sprint = [await sprint(id, 1.2), await sprint(id, 1.06)]; o.keep = await keep(id); o.bridge = await keep(id, { open: 1.5, secs: 20 });
  o.behind = [0.55, 1, 2, 4].map((g) => r2(1 - 0.42 * wake(g * CAR, 0, (g + 1) * CAR))); return o;
}
export async function every(ids, T = { rows: [], fails: [] }) {
  for (const id of ids) for (const setup of ['oversteer', 'balanced']) { const row = { id, s: setup[0], ...(await gust(id, { setup })) };
    for (const kmh of [90, 150]) for (const w of [-10, 10]) { const R = await rig(id, { setup }); blow(R); let b = 0; const thr = hold(R, kmh, 0); if (R.v() < kmh / 3.6 * 0.9) continue; blow(R, w); for (let t = 0; t < 3; t += DT) { run(R, { throttle: thr, steer: 1 }); b = Math.max(b, Math.abs(R.beta()) * D); } row[kmh] = Math.max(row[kmh] ?? 0, r1(b)); }
    T.rows.push(row); if (row.beta > 3 || row[90] > 15 || row[150] > 15) T.fails.push(JSON.stringify(row)); await new Promise((r) => setTimeout(r, 0)); }
  T.done = true; return T;
}
