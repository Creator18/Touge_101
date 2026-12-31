// left standing at an angle to the road: default({ yaws, lats, froms, with: { carId, autodrive, agents } }) → s until it is on its way again
import { createWorld } from '/src/world/world.js';
import { loadCar } from '/src/cars/cars.js';
import { createDriver } from '/src/driving/drive.js';
const W = {};
export const one = async ({ yaw, lat, from = 0, carId = 'toyota-gt86', autodrive = '/src/driving/autodrive.js', agents = [], secs = 40, trace = 0, road = 7, roll = 0, slide = null }) => {
  const course = (W[road] ??= createWorld(road, { style: 'coast' })), car = await loadCar(carId), d = createDriver(car), { createAutoDrive } = await import(autodrive);
  const world = course.forCar(); d.setWorld(world); const p = course.at(from, lat); d.setStart({ x: p.x, z: p.z, heading: p.heading + yaw / 57.3 }); d.reset();
  const traffic = { agents: agents.map((a) => ({ ...a, m: from + a.m })) }, ad = createAutoDrive({ course, car, driver: d, traffic }), s = d.state, log = []; if (roll) d.roll(0, roll / 3.6); if (slide) { const c = course.at(from, 0); s.vel.set(Math.sin(c.heading) * slide / 3.6, Math.cos(c.heading) * slide / 3.6); } let t = 0, ok = null, hit = 0, touch = 0, minClear = 99, best = 0, moves = 0, was = 0, wrong = 0;
  while (t < secs) {
    const m = world.metresAt(car.position.x, car.position.z), c = course.at(m, 0), la = (car.position.x - c.x) * Math.cos(c.heading) - (car.position.z - c.z) * Math.sin(c.heading), h = Math.atan2(Math.sin(s.heading - c.heading), Math.cos(s.heading - c.heading)) * 57.3, along = s.vel.x * Math.sin(c.heading) + s.vel.y * Math.cos(c.heading);
    for (const a of traffic.agents) { if (!a.wreck) { const g = (m - a.m) * a.lane; const stop = g > 0 && g < 30 && Math.abs(la - a.lat) < 1.9 + 1.3 * Math.max(0, Math.abs(Math.sin(h / 57.3)) - .25); a.v = stop ? Math.max(0, a.v - 6 / 120) : Math.min(a.cruise, a.v + 2 / 120); a.m += a.v * a.lane / 120; a.vm = a.v * a.lane; } for (const f of [1.25, 0, -1.25]) for (const g of [1.3, 0, -1.3]) if (Math.hypot(la + Math.sin(h / 57.3) * f - a.lat, m + Math.cos(h / 57.3) * f - a.m - g) < 1.75) { touch += 1 / 120; if (trace) log.push(t.toFixed(2) + ' TOUCH ' + (ad.turning ? 'turning' : 'driving') + ' ' + (a.wreck ? 'wreck' : (a.v * 3.6).toFixed(0)) + ' us ' + (s.vel.length() * 3.6).toFixed(0)); } }
    const inp = ad.step(1 / 120); d.update(1 / 120, inp); t += 1 / 120; if (s.hit > 0) hit += 1 / 120;
    if (Math.sign(s.gear) !== was && s.vel.length() > .2) { moves++; was = Math.sign(s.gear); }
    if (Math.abs(h) > 90) wrong = t; if (ok == null && Math.abs(h) < 25 && along > 6) ok = t;
    if (trace && Math.round(t * 120) % Math.round(trace * 120) === 0) log.push(`${t.toFixed(1)}s m${(m - from).toFixed(0)} lat${la.toFixed(1)} h${h.toFixed(0)} v${(s.speed * 3.6).toFixed(0)} g${s.gear} thr${inp.throttle.toFixed(2)} br${inp.brake.toFixed(2)} hb${inp.handbrake} st${inp.steer.toFixed(2)}${s.hit > 0 ? ' HIT' : ''}`);
    if (ok != null && t > ok + 2 && !trace) break;
  }
  return { ok: ok && +ok.toFixed(1), wrong: +wrong.toFixed(1), moves, hit: +hit.toFixed(1), touch: +touch.toFixed(1), un: ad.unsticks, log };
};
export default async (o = {}) => { const out = []; for (const yaw of o.yaws ?? [60, 90, 135, 180, -135, -90, -60]) { const r = []; for (const lat of o.lats ?? [2, 0, -2]) for (const from of o.froms ?? [300, 3000, 6000]) { const q = await one({ yaw, lat, from, ...o.with }); r.push(q); await new Promise((f) => setTimeout(f)); } const f = r.filter((q) => q.ok == null).length, k = r.filter((q) => q.ok != null).map((q) => q.ok).sort((a, b) => a - b); out.push(`${yaw}°: failed ${f}/${r.length} · median ${k[k.length >> 1]} worst ${k.at(-1)} s · moves ${(r.reduce((a, q) => a + q.moves, 0) / r.length).toFixed(1)} · wall ${r.reduce((a, q) => a + q.hit, 0).toFixed(1)} s · touch ${r.reduce((a, q) => a + q.touch, 0).toFixed(1)}`); } return out; };
