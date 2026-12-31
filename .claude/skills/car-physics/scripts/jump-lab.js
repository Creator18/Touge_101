// Jump lab (item 172, design/world/172-jumps.md): real cars over the road's own crests (src/world/jumps.js).
//   const J = await import('/.claude/skills/car-physics/scripts/jump-lab.js');
//   J.sites(7)                                  the crests of seed 7's first 30 km
//   await J.one('toyota-gt86', { seed: 7, n: 0, kmh: 150 })     over crest n: air s, far m, high m (all wheels off), load × standing weight at the landing,
//                                              swings after, how far it strays, whether it hits a side and how high it is there. dir: -1 the other way, skew rad, lat m
//   await J.sweep(ids, [100, 150, 200], { seed: 7, n: 0 })
import { loadCar, applyConfig, defaultConfigFor, MODELS } from '/src/cars/cars.js';
import { createWorld } from '/src/world/world.js';
import { createDriver } from '/src/driving/drive.js';
const roads = (globalThis.__jl ??= {}), cars = {}, r = (x, n = 2) => +x.toFixed(n), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const ids = MODELS.map((m) => m.id);
export const road = (seed) => (roads[seed] ??= createWorld(seed, { style: 'coast' }));
export const sites = (seed, km = 30) => { const c = road(seed); c.path.get(km * 500 + 200); return c.jumps.marks(200, km * 500); };
export async function one(id, { seed = 7, n = 0, kmh = 150, dir = 1, skew = 0, lat = dir * 1.9, before = 4, after = 60, setup, parts, trace = false, thr = 0.5, course = road(seed), site = sites(seed)[n], steer: hands = true } = {}) {
  const car = (cars[id] ??= await loadCar(id)); applyConfig(car, { ...defaultConfigFor(id), ...parts }); const d = createDriver(car), s = d.state; if (setup) d.setSetup(setup);
  const w = course.forCar(); d.setWorld(w); const M = site.i * 2, p0 = course.at(M - dir * (site.half + before), lat), h = p0.heading + (dir < 0 ? Math.PI : 0) + skew;
  d.setStart({ x: p0.x, z: p0.z, heading: h }); d.reset(); d.setAuto?.(true); d.roll((Math.sin(h) * kmh) / 3.6, (Math.cos(h) * kmh) / 3.6);
  const dt = 1 / 120, y = () => s.hop, out = { id, kmh, air: 0, far: 0, high: 0, load: 0, stray: 0, hit: null, over: 0 }; let landed = false, up = 0, run = 0, m = 0, seen = 0, T = [], pk = [], last = 0, sg = 0;
  for (let i = 0; i < 1400; i++) {
    const P = car.position, v = s.vel.length(); m = w.metresAt(P.x, P.z); if ((m - M) * dir > site.half + after) break; if (v < 4) break;
    const q = course.at(m + dir * Math.max(10, v * 0.6), lat), t = skew && !hands ? 0 : wrap(Math.atan2(q.x - P.x, q.z - P.z) - s.heading), wb = 2.6;
    d.update(dt, { throttle: landed ? 0 : v * 3.6 < kmh ? thr : 0.1, brake: landed ? 0.35 : 0, steer: skew && (m - M) * dir < 6 ? 0 : clamp(Math.atan((2 * wb * Math.sin(t)) / Math.max(10, v * 0.6)) / d.spec.steerLock, -1, 1), direct: true, handbrake: 0 });
    const c = course.at(m, 0), dd = (car.position.x - c.x) * Math.cos(c.heading) - (car.position.z - c.z) * Math.sin(c.heading), L = s.loads.reduce((a, b) => a + b, 0) / 4;
    if (s.hop > 0.005) { up += dt; run += v * dt; } else { if (up > out.air) { out.air = up; out.far = run; } if (up > 0.1) { seen = 60; landed = true; } up = run = 0; }
    out.high = Math.max(out.high, s.hop); if (seen > 0) { seen--; out.load = Math.max(out.load, L); } out.stray = Math.max(out.stray, Math.abs(dd - lat));
    if (s.hit > 0 && !out.hit) out.hit = { at: r((m - M) * dir, 0), hop: r(s.hop), v: r(v * 3.6, 0) }; if (s.over > 0) out.over = 1; if (out.air > 0.1 && !up) { const e = s.heave; if (Math.sign(e - last) !== sg && Math.abs(e - last) > 0.012) { sg = Math.sign(e - last); pk.push(r(e, 3)); } if (Math.sign(e - last) === sg) last = e; }
    if (trace && i % 4 === 0) T.push([r((m - M) * dir, 1), r(v * 3.6, 0), r(s.hop), r(s.heave), r(s.pitch * 57.3, 1), r(s.roll * 57.3, 1), r(L), r(dd, 1), r(s.yaw, 2), r(s.scrape / 1000, 1)]);
  }
  for (const k of ['air', 'far', 'high', 'load', 'stray']) out[k] = r(out[k]); out.swings = pk.length; out.end = r(s.vel.length() * 3.6, 0); if (trace) out.trace = T; return out;
}
export async function sweep(list = ids, speeds = [100, 150, 200], o = {}) { const L = []; for (const id of list) for (const kmh of speeds) L.push(await one(id, { ...o, kmh })); return L.map((q) => `${q.id.padEnd(26)} ${q.kmh}: air ${q.air} s, ${q.far} m, ${q.high} m high, load ${q.load}, swings ${q.swings}, stray ${q.stray}${q.hit ? `, HIT ${JSON.stringify(q.hit)}` : ''}${q.over ? ', OVER' : ''}, end ${q.end}`).join('\n'); }
