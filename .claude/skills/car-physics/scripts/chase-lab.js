// Camera lab (design/effects/150-driving-camera.md, "Check in motion"): the driving camera on a made-up car, off screen.
//   const L = await import('/.claude/skills/car-physics/scripts/chase-lab.js');
//   L.drifts()   where nose and travel sit in the picture in a steady slide      L.rates()   the same drive at 30, 60, 144 a second
//   L.sway()     linked bends: how much and how fast it turns                     L.hits()    a wall, a launch, a stop, a spin, a landing
//   L.road(world, from, to)   along a real road: least height over it, fastest turn, how near walls it stands
import * as THREE from 'three';
import * as C from '/src/driving/chase.js';
const D = 57.2958, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function stage(make = C.createChaseCamera) {
  const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 2000), car = new THREE.Object3D(), s = { heading: 0, slip: 0, speed: 0, gear: 3, accel: 0, lateral: 0, hop: 0, impact: null }, cam = make(camera, car);
  const step = (dt, v, travel, nose, world) => { car.position.x += Math.sin(travel) * v * dt; car.position.z += Math.cos(travel) * v * dt; if (world) car.position.y = world.ground(car.position.x, car.position.z).y; car.rotation.y = s.heading = nose; s.speed = v * Math.cos(travel - nose); s.slip = v * Math.sin(travel - nose); cam.update(dt, v, s, world); camera.updateMatrixWorld(); };
  const dir = () => { const e = camera.getWorldDirection(new THREE.Vector3()); return Math.atan2(e.x, e.z); }, roll = () => Math.asin(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y) * D;
  const seen = (a, d = 1) => { const q = new THREE.Vector3(car.position.x + Math.sin(a) * d, car.position.y + 0.6, car.position.z + Math.cos(a) * d).project(camera); return [Math.round(q.x * 100), Math.round(50 - q.y * 50)]; };
  return { camera, car, s, cam, step, dir, roll, seen };
}
// angle: the car seen from this far round; travel, nose: where they point on screen, % from the middle to the edge
export function drifts(make) { const o = {}; for (const b of [0, 5, 12, 20, 35, 50, 80]) for (const q of b ? [1, -1] : [1]) { const S = stage(make); let h = 0; for (let t = 0; t < 4; t += 1 / 60) { h += q * 0.45 / 60; S.step(1 / 60, 15, h, h + q * b / D); } o[b * q] = { angle: r1(wrap(S.car.rotation.y - S.dir()) * D), travel: S.seen(h, 200)[0], nose: S.seen(S.car.rotation.y, 200)[0], car: S.seen(0, 0) }; } return o; }
const drive = (S, hz, secs, each) => { let h = 0; for (let i = 0; i < secs * hz; i++) { const t = i / hz; S.s.lateral = 6 * Math.sin(t * 2); h += 0.5 * Math.sin(t * 2) / hz; const b = 0.6 * Math.sin(t * 1.1) * (t > 2 ? 1 : 0); S.s.impact = Math.abs(t - 3) < 0.5 / hz ? { dv: 4 } : null; S.step(1 / hz, 20, h, h + b); each?.(t); } };
export function rates(make) { const o = {}; for (const hz of [30, 60, 144]) { const S = stage(make); drive(S, hz, 6); o[hz] = [r1(S.dir() * D), r2(S.camera.position.distanceTo(S.car.position)), r2(S.roll())]; } return o; }
export function sway(make) { const S = stage(make); let was = 0, top = 0, sum = 0, n = 0, hw = 0; let h = 0; for (let t = 0; t < 12; t += 1 / 60) { S.s.lateral = 8 * Math.sin(t * 2.1); h += 0.45 * Math.sin(t * 2.1) / 60; S.step(1 / 60, 20, h, h + 0.05 * Math.sin(t * 2.1)); const d = S.dir(); if (t > 3) { const w = Math.abs(wrap(d - was)) * 60 * D; top = Math.max(top, w); sum += w; hw += 0.45 * Math.abs(Math.sin(t * 2.1)) * D; n++; } was = d; } return { top: r1(top), mean: r1(sum / n), road: r1(hw / n) }; }
export function hits(make) {
  const o = {}, run = (v, secs, f) => { const S = stage(make); for (let t = 0; t < 2; t += 1 / 60) S.step(1 / 60, v, 0, 0); const p0 = S.camera.position.clone().sub(S.car.position), d0 = S.dir(); let far = 0, turn = 0, dy = 0, last = 0, rate = 0, w = d0; for (let t = 0; t < secs; t += 1 / 60) { f(S, t); const p = S.camera.position.clone().sub(S.car.position), m = p.distanceTo(p0); far = Math.max(far, m); dy = Math.min(dy, p.y - p0.y); const a = Math.abs(wrap(S.dir() - d0)) * D; turn = Math.max(turn, a); rate = Math.max(rate, Math.abs(wrap(S.dir() - w)) * 60 * D); w = S.dir(); if (m > 0.01 || a > 0.05) last = t; } return { far: r2(far), down: r2(dy), turn: r1(turn), rate: r1(rate), last: r2(last) }; };
  for (const dv of [2, 8, 15]) o['wall ' + dv] = run(15, 2, (S, t) => { S.s.impact = t < 0.01 ? { dv } : null; S.step(1 / 60, 15, 0, 0); });
  o.launch = run(10, 2, (S, t) => { S.s.accel = t < 1 ? 5 : 0; S.step(1 / 60, 10, 0, 0); }); o.stop = run(40, 2, (S, t) => { S.s.accel = t < 1 ? -10 : 0; S.step(1 / 60, 40, 0, 0); });
  o.landing = run(20, 2, (S, t) => { S.s.hop = t < 0.3 ? 0.3 : 0; S.step(1 / 60, 20, 0, 0); }); o.spin = run(20, 3, (S, t) => { S.step(1 / 60, 20, 0, Math.min(t, 2) * 3.14); });
  o.shimmy = run(20, 2, (S, t) => { S.step(1 / 60, 20, 0, 0.6 * Math.exp(-t * 6)); }); return o;
}
export function road(world, from = 0, to = 4000, v = 25, lane = 2.2) {
  const S = stage(), W = world.forCar(), o = { low: 9, turn: 0, wall: 9, near: 9, pitch: 0 }; let was = null; const m0 = (m) => { const i = Math.floor(m / 2) * 2, u = (m - i) / 2, a = world.at(i, lane), b = world.at(i + 2, lane); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, h: a.heading + wrap(b.heading - a.heading) * u }; };
  let p = m0(from); S.car.position.set(p.x, 0, p.z); for (let m = from; m < to; m += v / 60) { p = m0(m); S.car.position.set(p.x, world.ground(p.x, p.z).y, p.z); S.car.rotation.y = S.s.heading = p.h; S.s.speed = v; S.s.slip = 0; S.cam.update(1 / 60, v, S.s, world); const c = S.camera.position; o.low = Math.min(o.low, c.y - world.ground(c.x, c.z).y); const d = S.dir(); if (was != null && m > from + 30) { const q = Math.abs(wrap(d - was)) * 60 * D; if (q > o.turn) { o.turn = q; o.where = m; } } was = d; const h = W.collide(c.x, c.z, undefined, false); if (h && ['rock', 'concrete', 'house', 'bank'].includes(h.kind)) { o.in = (o.in ?? 0) + 1; o.deep = Math.max(o.deep ?? 0, h.pen); } o.near = Math.min(o.near, Math.hypot(c.x - p.x, c.z - p.z)); }
  for (const k in o) o[k] = r2(o[k]); return o;
}
