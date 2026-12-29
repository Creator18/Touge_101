// Water lab: a wet film, pools and floating (design/physics/131-water.md, section 7).
//
//   const L = await import('/.claude/skills/car-physics/scripts/water-lab.js');
//   await L.all('toyota-gt86')         one car, every test
//   await L.every(ids)                 the storm on every car: a held key at 90, a pool in a bend, two wheels in a pool
//
// Flat pad, a soaked road (damp .98, .745 of dry at 60 km/h) and pools of a depth (mm) where a test wants them.
import { rig, KEYS, AIR } from './handling-lab.js';
import { hold } from './loose-lab.js';

const DT = 1 / 60, G = 9.81, D = 57.2958, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
const DRY = { name: 'asphalt', grip: 1, rolling: 0, drag: 0 }, WET = { ...DRY, grip: 0.745, damp: 0.98, pool: 0 }, pool = (mm) => ({ ...WET, pool: mm });
const go = (R, f) => R.d.setWorld({ surface: f, sky: () => AIR }), run = (R, input, dt = DT) => R.d.update(dt, { throttle: 0, brake: 0, steer: 0, handbrake: 0, ...input });

// Metres to rest from kmh, the ABS on, dry and wet.
export async function stop(id, kmh = 100, parts) {
  const o = {}; for (const [n, S] of [['dry', DRY], ['wet', WET]]) { const R = await rig(id, { abs: true, setup: 'balanced', parts }); go(R, () => DRY); R.fresh(); R.runUp(kmh, KEYS(true)); go(R, () => S); const p = R.car.position.clone(); for (let t = 0; R.v() > 0.3 && t < 30; t += DT) run(R, { brake: 1 }); o[n] = r1(R.car.position.distanceTo(p)); }
  o.times = r2(o.wet / o.dry); return o;
}
// The same stop in a storm on a flat road (some 2 mm lying): the stock tyres, semi-slicks, slicks.
export async function storm(id, kmh = 100) {
  const o = {}; for (const tyreGrade of ['stock', 'semi', 'slick']) { const R = await rig(id, { abs: true, setup: 'balanced', parts: { tyreGrade } }); go(R, () => WET); R.fresh(); R.runUp(kmh, KEYS(true)); R.d.setWorld({ surface: () => WET, sky: () => ({ ...AIR, wet: 1, rain: 1 }), ground: () => ({ y: 0, gx: 0.005, gz: 0, hxx: 0, hxz: 0, hzz: 0 }) }); const p = R.car.position.clone(); for (let t = 0; R.v() > 0.3 && t < 30; t += DT) run(R, { brake: 1 }); o[tyreGrade] = r1(R.car.position.distanceTo(p)); }
  return o;
}
// How much of its print each axle keeps, straight on, at a speed in a pool; and turned `slide` degrees across its path.
export async function print(id, mm = 6, kmh = 85, slide = 0) {
  const R = await rig(id, { setup: 'balanced' }); go(R, () => pool(mm)); R.fresh(); const v = kmh / 3.6, a = slide / D; R.d.roll(v * Math.sin(a), v * Math.cos(a)); const T = []; R.d.update(DT, { throttle: 0, brake: 0, steer: 0, handbrake: 0 });
  return R.d.water().map(r2);
}
// Side grip kept in a pool against the wet road round it.
export async function kept(id, mm = 6, speeds = [50, 85, 115]) {
  const o = {}; for (const kmh of speeds) { const g = []; for (const S of [WET, pool(mm)]) { const R = await rig(id, { setup: 'balanced' }); go(R, () => WET); hold(R, kmh, 0.7); go(R, () => S); let a = 0, n = 0; for (let t = 0; t < 0.3; t += DT) { run(R, { steer: 1, throttle: 0.2 }); if (t > 0.1) { a += Math.abs(R.s.lateral); n++; } } g.push(a / n); } o[kmh] = Math.round((g[1] / g[0]) * 100); }
  return o;
}
// A steady bend of 100 m at kmh, then 10 m of pool: how far wide it is thrown, and does it spin.
export async function bend(id, { mm = 6, kmh = 80, setup = 'balanced', dt = DT } = {}) {
  const path = async (deep) => { const R = await rig(id, { setup }), S = pool(mm); go(R, () => WET); R.fresh(); let thr = R.runUp(kmh, KEYS(false)); let st = 0, far = 0, b = 0, spun = false; const P = [];
    for (let t = 0; t < 6; t += dt) { const want = R.v() / 100; st += (want - R.s.yaw) * 2 * dt; if (t > 2.5) st = P.st ??= st; far += R.v() * dt; if (t > 2.5 && P.from == null) P.from = far; go(R, () => (deep && P.from != null && far - P.from < 10 ? S : WET)); thr = Math.min(1, Math.max(0, thr + (kmh / 3.6 - R.v()) * 0.02)); run(R, { steer: Math.min(1, st), direct: true, throttle: t > 2.5 ? (P.thr ??= thr) : thr }, dt); b = Math.max(b, Math.abs(R.beta()) * D); if (t > 4.5 && !P.end) P.end = [R.car.position.x, R.car.position.z, R.v()]; } P.b = b; return P; };
  const a = await path(false), q = await path(true); return { wide: r1(Math.hypot(a.end[0] - q.end[0], a.end[1] - q.end[1])), beta: r1(q.b), kmh: [r1(a.end[2] * 3.6), r1(q.end[2] * 3.6)] };
}
// Left wheels through 10 m of pool, no keys: degrees it turns.
export async function half(id, { mm = 6, kmh = 80, dt = DT } = {}) {
  const R = await rig(id, { setup: 'balanced' }), S = pool(mm); go(R, () => WET); const thr = hold(R, kmh, 0), z0 = R.car.position.z, h = R.s.heading, x0 = R.car.position.x; let most = 0, top = 0; const v0 = R.v();
  go(R, (x, z) => (x > x0 && z > z0 + 5 && z < z0 + 15 ? S : WET)); for (let t = 0; t < 2; t += dt) { run(R, { throttle: thr }, dt); most = Math.max(most, Math.abs(R.beta()) * D); top = Math.max(top, R.v() - v0); }
  return { turned: r2((R.s.heading - h) * D), beta: r1(most), kmh: r2(R.v() * 3.6), gained: r2(top * 3.6) };
}
export async function all(id = 'toyota-gt86') {
  const o = { stop100: await stop(id), stop50: await stop(id, 50), slick: await stop(id, 100, { tyreGrade: 'slick' }), semi: await stop(id, 100, { tyreGrade: 'semi' }), kept: await kept(id), storm: await storm(id), print: { straight: await print(id), sideways: await print(id, 6, 85, 25) }, bend: await bend(id), half80: await half(id), half110: await half(id, { kmh: 110 }) };
  o.rates = []; for (const hz of [30, 60, 144]) o.rates.push((await half(id, { kmh: 100, dt: 1 / hz })).kmh); return o;
}
export async function every(ids, T = { rows: [], fails: [] }) {
  for (const id of ids) { const row = { id };
    for (const setup of ['oversteer', 'balanced']) { const R = await rig(id, { setup }); go(R, () => WET); let b = 0; hold(R, 90, 3, () => { b = Math.max(b, Math.abs(R.beta()) * D); }); row['held ' + setup[0]] = r1(b); if (b > 25) T.fails.push(`${id} ${setup[0]} held ${r1(b)}`); }
    row.bend = await bend(id); if (row.bend.beta > 25) T.fails.push(`${id} bend ${row.bend.beta}`);
    row.half = await half(id, { kmh: 110 }); if (row.half.beta > 25) T.fails.push(`${id} half ${row.half.beta}`);
    row.print = await print(id); if (Math.min(...row.print.slice(2)) < Math.min(...row.print.slice(0, 2))) T.fails.push(`${id} rear first ${row.print}`);
    T.rows.push(row); await new Promise((r) => setTimeout(r, 0)); }
  T.done = true; return T;
}
