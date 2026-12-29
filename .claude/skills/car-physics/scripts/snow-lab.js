// Snow and ice lab (design/physics/132-snow-ice.md, section 7).
//
//   const L = await import('/.claude/skills/car-physics/scripts/snow-lab.js');
//   await L.all('toyota-gt86')         one car, every test
//   await L.every(ids)                 every car, both setups: a held key on packed snow at 50, and a slide caught
//
// Flat pad, whole covers: packed, fresh (mm deep), slush, ice at -1 or -8 °C.
import { rig, KEYS, AIR } from './handling-lab.js';
import { hold } from './loose-lab.js';

const DT = 1 / 60, G = 9.81, D = 57.2958, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
const WIDE = [1.6, 2, 1.4, 1.2, 1.2], FALL = [0.5, 0, 0.7, 1.8, 2], COLD = { ...AIR, air: -3, road: -3, snow: 0.85 }; // (world.js FROST_*)
export const DRY = { name: 'asphalt', grip: 1, rolling: 0, drag: 0 };
const on = (mix, depth = 0) => ({ ...DRY, frost: { cover: 1, depth, mix }, wide: mix.reduce((a, m, n) => a + m * WIDE[n], 0), fall: mix.reduce((a, m, n) => a + m * FALL[n], 0), plough: depth > 40 ? mix[1] * 0.1 : 0 });
export const PACKED = on([1, 0, 0, 0, 0], 8), fresh = (mm) => on([0, 1, 0, 0, 0], mm), SLUSH = on([0, 0, 1, 0, 0], 20), ICE1 = on([0, 0, 0, 0, 1]), ICE8 = on([0, 0, 0, 1, 0]);
const go = (R, f, more) => R.d.setWorld({ surface: typeof f === 'function' ? f : () => f, sky: () => COLD, ...more }), run = (R, input, dt = DT) => R.d.update(dt, { throttle: 0, brake: 0, steer: 0, handbrake: 0, ...input });

export async function stop(id, S, tyreGrade = 'stock', kmh = 40, abs = true) {
  const R = await rig(id, { abs, setup: 'balanced', parts: { tyreGrade } }); go(R, DRY); R.fresh(); R.runUp(kmh, KEYS(true)); go(R, S); const p = R.car.position.clone(), v = R.v() * 3.6;
  for (let t = 0; R.v() > 0.2 && t < 40; t += DT) run(R, { brake: 1 }); return r1(R.car.position.distanceTo(p) * (kmh / v) ** 2);
}
// The fastest circle of radius r it can hold, km/h: from the most g a held key makes.
export async function circle(id, S, tyreGrade, r = 50) {
  const R = await rig(id, { setup: 'balanced', parts: { tyreGrade } }); go(R, S); let g = 0, n = 0, was = null; hold(R, 42, 2.2, (t) => { const a = Math.atan2(R.s.vel.x, R.s.vel.y); if (t > 1.2) { g += (Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))) / DT) * R.v() / G; n++; } was = a; }); g /= n; /* (how fast its path turns, not its nose) */ return r1(Math.sqrt(g * G * r) * 3.6);
}
// Coasting at kmh: g lost more than on packed snow.
export async function drag(id, mm = 50, kmh = 60) {
  const o = []; for (const S of [PACKED, fresh(mm)]) { const R = await rig(id, { setup: 'balanced' }); go(R, DRY); R.fresh(); R.d.roll(0, kmh / 3.6); go(R, S); for (let t = 0; t < 0.3; t += DT) run(R, {}); const v = R.v(); for (let t = 0; t < 0.5; t += DT) run(R, {}); o.push((v - R.v()) / 0.5 / G); } return r3(o[1] - o[0]);
}
// From rest up a slope (degrees): km/h after 6 s.
export async function climb(id, S, tyreGrade, deg, thr = 0.6, tc = true) {
  const k = Math.tan(deg / D), R = await rig(id, { tc, setup: 'balanced', parts: { tyreGrade } }); go(R, S, { ground: (x, z) => ({ y: k * z, gx: 0, gz: k, hxx: 0, hxz: 0, hzz: 0 }) }); R.fresh(); for (let t = 0; t < 1; t += DT) run(R, { handbrake: 1 }); const z = R.car.position.z; for (let t = 0; t < 6; t += DT) run(R, { throttle: thr }); return [r1(R.v() * 3.6), r1(R.car.position.z - z)];
}
// A sheet of ice 15 m long at 60: straight on, on the brakes, on the gas; and in a bend of 120 m.
export async function sheet(id, tyreGrade = 'winter', ice = ICE1, tc = true) {
  const o = {}; for (const [n, input] of [['coast', {}], ['brake', { brake: 0.5 }], ['gas', { throttle: 0.6 }]]) { const R = await rig(id, { abs: true, setup: 'balanced', parts: { tyreGrade } }); go(R, DRY); hold(R, 60, 0); const h = R.s.heading, z = R.car.position.z; go(R, (x, q) => (q > z + 3 && q < z + 18 ? ice : DRY)); let m = 0; for (let t = 0; t < 1.5; t += DT) { run(R, input); m = Math.max(m, Math.abs(R.s.heading - h) * D); } o[n] = r2(m); }
  const path = async (deep) => { const R = await rig(id, { tc, setup: 'balanced', parts: { tyreGrade } }); go(R, DRY); R.fresh(); let thr = R.runUp(60, KEYS(false)), st = 0, far = 0, b = 0, from = null, end = null; for (let t = 0; t < 5; t += DT) { if (t < 2.5) { st += (R.v() / 120 - R.s.yaw) * 2 * DT; thr = Math.min(1, Math.max(0, thr + (60 / 3.6 - R.v()) * 0.02)); } else from ??= far; far += R.v() * DT; go(R, () => (deep && from != null && far - from < 15 ? ice : DRY)); run(R, { steer: st, direct: true, throttle: thr }); b = Math.max(b, Math.abs(R.beta()) * D); if (from != null && far - from > 18) { end ??= [R.car.position.x, R.car.position.z]; } } return { end, b }; };
  const a = await path(false), q = await path(true); o.wide = r1(Math.hypot(a.end[0] - q.end[0], a.end[1] - q.end[1])); o.beta = r1(q.b); return o;
}
// The left wheels in deep new snow at 60, hands off: m it has moved that way after 1 s, and degrees turned.
export async function edge(id, mm = 90) {
  const R = await rig(id, { setup: 'balanced', parts: { tyreGrade: 'winter' } }); go(R, PACKED); const thr = hold(R, 60, 0), x = R.car.position.x, h = R.s.heading, S = fresh(mm); go(R, (q) => (q > x ? S : PACKED)); for (let t = 0; t < 1; t += DT) run(R, { throttle: thr }); return [r2(R.car.position.x - x), r2((R.s.heading - h) * D)];
}
export async function all(id = 'toyota-gt86') {
  const o = { packed: {}, ice1: {}, ice8: {}, fresh: {}, circle: {}, climb: {} };
  for (const t of ['winter', 'stock', 'semi', 'slick']) { o.packed[t] = await stop(id, PACKED, t); o.fresh[t] = await stop(id, fresh(50), t); if (t !== 'semi') { o.ice1[t] = await stop(id, ICE1, t); o.ice8[t] = await stop(id, ICE8, t); } }
  o.locked = { packed: await stop(id, PACKED, 'winter', 40, false), fresh: await stop(id, fresh(50), 'winter', 40, false), ice: await stop(id, ICE1, 'winter', 40, false) };
  for (const t of ['winter', 'stock']) { o.circle[t] = await circle(id, PACKED, t); o.climb[t] = await climb(id, PACKED, t, 5.9); }
  o.drag = await drag(id); o.sheet = await sheet(id); o.edge = await edge(id); return o;
}
export async function every(ids, T = { rows: [], fails: [] }, tyreGrade = 'winter', kmh = 50) {
  for (const id of ids) for (const setup of ['oversteer', 'balanced']) {
    const R = await rig(id, { setup, parts: { tyreGrade } }); go(R, PACKED); let b = 0, g = 0, n = 0, was = null; hold(R, kmh, 3, (t) => { const q = Math.abs(R.beta()) * D; b = Math.max(b, q); const a = Math.atan2(R.s.vel.x, R.s.vel.y); if (t > 1.2 && t < 2.2) { g += (Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))) / DT) * R.v() / G; n++; } was = a; }); g /= n;
    R.fresh(); const keys = KEYS(false, R.d.frontSlip); R.runUp(kmh, keys); let ph = 0, sg = 0, whip = 0, spun = false, kick = 0;
    for (let t = 0; t < 8; t += DT) { const q = R.beta(), bd = Math.abs(q) * D; let steer = 0, hb = 0; if (ph === 0) { steer = 1; hb = 1; kick = Math.max(kick, bd); if (bd > 18 || t > 1.5) { ph = 1; sg = Math.sign(q); } } else if (ph === 1) { steer = sg; if ((Math.sign(R.s.yaw) === sg && Math.abs(R.s.yaw) > 0.08) || bd < 4) ph = 2; } R.d.update(DT, { ...keys(false, false), steer, handbrake: hb }); if (ph === 2 && Math.sign(q) === -sg) whip = Math.max(whip, bd); if (bd > 75) spun = true; }
    const row = { id, setup: setup[0], held: r1(b), g: r2(g), kick: r1(kick), whip: r1(whip), spun }; T.rows.push(row); if (b > 25 || whip > 12 || spun) T.fails.push(row); await new Promise((r) => setTimeout(r, 0)); }
  T.done = true; return T;
}
