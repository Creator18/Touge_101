// Wall lab (item 174): long unattended drives of auto drive on the game's own road with the game's own traffic, logging every
// hard hit on something standing, with the seconds before it (design/driving/174-into-the-wall.md).
//   const W = await import('/.claude/skills/racing-ai/scripts/wall-lab.js?v=1');
//   const r = await W.drive({ seed, from, seconds, carId, parts, env: 'wet', density: 'medium', start: { v, yaw, lat }, rnd: 5 });
//   r.hits: [{ m, kind, dv (m/s the hit took off), head (m/s of it along the car), kmh, place, tail: [lines] }]
// The same arguments give nearly the same drive (Math.random is seeded for the length of it; which cars are about depends on the drives before it in this tab).
import * as THREE from 'three';
import { SEASONAL, buildSpec } from '/src/driving/specs.js';
import { createDriver } from '/src/driving/drive.js';
import { loadCar } from '/src/cars/cars.js';
import { createWorld, setClimate } from '/src/world/world.js';
import { createTraffic } from '/src/world/traffic.js';

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const ENVS = { dry: {}, damp: { wet: 0.4 }, wet: { wet: 1 }, snow: { snow: 0.6, winter: true }, ice: { snow: 0.3, ice: 0.7, winter: true } };
const cars = {}, traf = {}; let away = false;
const f1 = (x) => (+x).toFixed(1);

export async function drive({ seed = 7, from = 0, seconds = 120, carId = 'toyota-gt86', parts = null, env = 'dry', density = 'medium', start = null, rnd = 1, style = null, opts = {}, autodrive = '/src/driving/autodrive.js', hitch = 0, tailS = 6, log = 0, course = null, min = 2.5, watch = null } = {}) {
  const { createAutoDrive } = await import(autodrive);
  course ??= createWorld(seed, { style: 'coast' });
  const car = (cars[carId] ??= await loadCar(carId)), E = { wet: 0, snow: 0, ice: 0, winter: false, ...ENVS[env] };
  SEASONAL.winter = E.winter; car.userData.spec = (car.userData.labSpecs ??= {})[E.winter + JSON.stringify(parts)] ??= buildSpec(carId, { ...car.userData.config, ...parts });
  const old = Math.random, scene = (traf.scene ??= new THREE.Scene());
  let T = null;
  if (density !== 'off') { Math.random = mulberry(99); T = traf[density] ??= createTraffic(scene, {}); T.density = density; await T.prepare(); T.clear(); }
  Math.random = mulberry(rnd * 7919 + seed * 31 + Math.round(from));
  try {
    const driver = createDriver(car), air = E.snow || E.ice ? -4 : 15;
    setClimate({ grip: E.wet ? 1 - 0.26 * (1 - Math.exp(-4 * E.wet)) : 1, wet: E.wet, rain: E.wet, air, road: air + 2, snow: E.snow || E.ice ? 1 : 0, roadSnow: E.snow, fresh: 0, ice: E.ice, wind: { x: 0, z: 0, gust: 0 } });
    const world = course.forCar(); driver.setWorld(world);
    const p0 = course.at(from, start?.lat ?? 1.8); driver.setStart({ x: p0.x, z: p0.z, heading: p0.heading + (start?.yaw ?? 0) }); driver.reset(); driver.setAuto(true);
    const s = driver.state;
    if (start?.v) driver.roll(Math.sin(p0.heading + (start.yaw ?? 0)) * start.v, Math.cos(p0.heading + (start.yaw ?? 0)) * start.v); // (switched on at speed)
    const ad = createAutoDrive({ course, car, driver, traffic: T, style, ...opts });
    away = false; const ring = [], hits = [], out = { seed, from, carId, parts, env, density, rnd, start, hits, bumps: 0, wallS: 0, rolls: 0 }; let t = 0, lastHit = -9, lastBump = -9, bumpBy = '', dist = 0, over = false;
    const kindAt = (m) => { const w = course.wide?.(m); return [course.regionAt(m)?.realm, course.regionAt(m)?.kind ?? 'open', course.inTunnel?.(m) ? 'tunnel' : '', w ? 'wide:' + w.kind + ':' + f1(w.t) : ''].filter(Boolean).join(' '); };
    while (t < seconds) {
      const dt = hitch && ((t * 60) | 0) % 97 === 0 ? hitch : 1 / 60, p = car.position;
      const from2 = course.takeArm?.(p.x, p.z); if (from2) { T?.dropPast(from2); (out.arms ??= []).push([+f1(t), typeof from2 === 'number' ? from2 : -from2.below]); }
      const m = world.metresAt(p.x, p.z), c = course.at(m, 0), lat = (p.x - c.x) * Math.cos(c.heading) - (p.z - c.z) * Math.sin(c.heading);
      const vx = s.vel.x, vz = s.vel.y;
      T?.update(dt, { course, player: { car, driver }, on: true });
      const inp = ad.step(dt), v0 = s.vel.length();
      const knock = Math.hypot(s.vel.x - vx, s.vel.y - vz); if (knock > 0.5 && t - lastBump > 1) { out.bumps++; bumpBy = f1(knock); } if (knock > 0.3) lastBump = t;
      const h0 = s.heading;
      driver.update(dt, inp);
      if (!Number.isFinite(p.x)) { out.nan = t; break; }
      dist += s.vel.length() * dt; if (s.hit > 0) out.wallS += dt; if (!!s.over !== over) { over = !!s.over; if (over) out.rolls++; }
      if (watch?.(dt, { t, s, inp, m, lat, ad, course, T, driver }) === 'stop') break;
      if (Math.round(t * 60) % 6 === 0) {
        const R = 1 / Math.max(1e-4, Math.abs(wrapA(course.at(m + 38, 0).heading - course.at(m + 22, 0).heading)) / 16);
        const near = (T?.agents ?? []).filter((a) => a.m - m > -15 && a.m - m < 60).sort((a, b) => Math.abs(a.m - m) - Math.abs(b.m - m)).slice(0, 3).map((a) => `${Math.round(a.m - m)}/${f1(a.lat)}/${Math.round(a.vm * 3.6)}${a.wreck ? 'w' : ''}`).join(' ');
        ring.push(`${f1(t)} m${Math.round(m)} ${Math.round(v0 * 3.6)}km/h lat${f1(lat)} off${Math.round(wrapA(h0 - c.heading) * 57.3)} b${Math.round(Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed))) * 57.3)} yaw${s.yaw.toFixed(2)} st${(+inp.steer).toFixed(2)}/${Math.round(s.steer * 57.3)} th${f1(inp.throttle)} br${f1(inp.brake)}${inp.handbrake ? ' HB' : ''} g${s.gear} R30=${Math.round(R)}${ad.turning ? ' TURN' : ''} | ${ad.debug?.() ?? ''} | ${near}`);
        if (ring.length > tailS * 10) ring.shift();
        if (log) (out.log ??= []).push(ring[ring.length - 1]);
      }
      { const w = course.wide?.(m), out2 = Math.abs(lat) > (w ? 16 : 7); if (out2 && !away && !s.over) (out.strays ??= []).push({ t: +f1(t), m: Math.round(m), lat: +f1(lat), place: kindAt(m), tail: ring.slice() }); if (out2 !== away) away = out2; }
      if (ad.unsticks >= (out.jam ? 1e9 : 5)) out.jam = { t: +f1(t), m: Math.round(m), place: kindAt(m), tail: ring.slice() }; // (it keeps backing out)
      const I = s.impact;
      if (I && I.dv > min && t - lastHit > 1.5) { const head = Math.max(0, I.nose) * I.dv; hits.push({ t: +f1(t), m: Math.round(m), kind: I.kind, dv: +f1(I.dv), head: +f1(head), kmh: Math.round(v0 * 3.6), lat: +f1(lat), off: Math.round(wrapA(h0 - c.heading) * 57.3), place: kindAt(m), bump: t - lastBump < 4 ? bumpBy : '', over: !!s.over, tail: ring.slice() }); }
      if (I && I.dv > 1) lastHit = t;
      t += dt;
    }
    return Object.assign(out, { km: +(dist / 1000).toFixed(2), backed: ad.unsticks, wallS: +f1(out.wallS) });
  } finally { Math.random = old; }
}

// A lot of drives, each its own mix of road, place, car, parts, weather and traffic, all from one number.
import { CARS } from '/src/driving/specs.js';
import { MODELS } from '/src/cars/cars.js';
export function mix(n, { seeds = 12, far = 50000 } = {}) {
  const r = mulberry(n * 104729 + 17), of = (a) => a[Math.floor(r() * a.length)], carId = of(MODELS).id, C = CARS[carId], parts = {};
  if (r() < 0.55) { if (r() < 0.6) parts.engine = 'e' + Math.floor(r() * C.engines.length); if (r() < 0.6) parts.tyreGrade = of(['stock', 'sport', 'semi', 'slick']); if (r() < 0.4 && C.diffs.includes('twoway')) parts.diff = 'twoway'; if (r() < 0.4) parts.brakes = 'race'; if (r() < 0.4) parts.weight = 'stripped'; if (r() < 0.3) parts.final = 'short'; }
  return { seed: 1 + Math.floor(r() * seeds), from: Math.round(r() * far), carId, parts: Object.keys(parts).length ? parts : null, env: of(['dry', 'dry', 'dry', 'damp', 'wet', 'snow', 'ice']), density: of(['off', 'medium', 'medium', 'high']), rnd: n };
}
