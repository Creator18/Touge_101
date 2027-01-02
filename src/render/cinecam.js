// Cinematic camera for auto drive: a small film crew that knows the road. It reads the bends
// ahead and what the car is doing, waits at the bend before the car gets there, holds the
// wide shot, then cuts in close, and keeps to one side of the road. The rules, the films and
// photographs they come from: design/effects/151-cinematic-camera.md.
//
//   const cam = createCineCam(camera, car, course, blockers, { seed, others });
//       blockers: groups that can hide the car; others(): other cars' roots, so as not to stand where one drives through the lens
//   cam.update(dt, speed, driver.state)   places and aims the camera
//   cam.fov (the lens), cam.lines ('focus' | 'none': speed lines closing in on the car, or none), cam.stretch (0..1: the edge stretch)
//
// Planted shots (the camera stands still and the car comes, passes and goes, never zoomed after):
//   hill, from above and off the road; apex, low on the inside of a bend; head, low outside its exit.
// Moving shots: side, front (three-quarter), chase, drone, orbit (nearly standing).
// Details: wheel and nose, fixed to the car.
// Nothing that stands ever comes between the camera and the car (design/effects/176-camera-never-blocked.md): a shot is only taken when the whole
// road the car will drive in it is in clear sight (rays: road side, buildings, trees), it is left before the first thing that would
// come between, and every frame is looked at as well. Traffic may pass between, and neither moves nor cuts the camera; only a new shot is not
// put where a car is about to drive through the lens. What makes the camera rise (a barrier, a bank) is seen ahead and taken in one slow lift.
import * as THREE from 'three';
import { HALF } from '../world/track.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rad = Math.PI / 180;
// size: how much of the picture the car fills (1 place, 2 car, 3 detail); len: s, shortest and longest.
export const SHOTS = {
  hill: { size: 1, len: [4, 6], planted: true, lines: 'none', gap: 1.4 },
  apex: { size: 2, len: [3, 5], planted: true, lines: 'focus', fov: 40, gap: 1 },
  head: { size: 2, len: [2, 4], planted: true, lines: 'none', fov: 20, neutral: true, gap: 1 },
  side: { size: 2, len: [3, 4], lines: 'focus', fov: 38 },
  front: { size: 2, len: [2.5, 4], lines: 'focus', fov: 42 },
  chase: { size: 2, len: [3, 4], lines: 'focus', fov: 55, neutral: true },
  drone: { size: 1, len: [5, 7], lines: 'none', fov: 50, neutral: true },
  close: { size: 2, len: [1.5, 2.5], lines: 'focus', fov: 62, neutral: true }, // (only when nothing else is clear)
  tail: { size: 2, len: [1.2, 2], lines: 'focus', fov: 66, neutral: true }, // (and with branches low over the road)
  orbit: { size: 2, len: [5, 8], lines: 'none', fov: 50, neutral: true },
  wheel: { size: 3, len: [1.2, 2], lines: 'focus', fov: 62 },
  nose: { size: 3, len: [1.2, 2], lines: 'focus', fov: 50 },
};
const PHRASE = ['place', 'car', 'car', 'detail', 'car', 'car'];   // …and again: about 20 s
const SLIDE = 16;                 // degrees: a drift worth filming

export function createCineCam(camera, car, course, blockers = [], { seed = 1, others = () => [] } = {}) {
  const ray = new THREE.Raycaster(), dir = new THREE.Vector3();
  // Anything that stands still between `from` and the car (roof, middle, nose and tail), as it is or as it will be: `w` is { x, y, z, h, at: s from now }. Other cars may pass between (the owner, 2 January 2027).
  const pt = new THREE.Vector3(), POINTS = [[0, 1.2, 0], [0, 0.45, 0.75], [0, 0.45, -0.75], [1.75, 0.7, 0.7], [1.75, 0.7, -0.7], [-1.75, 0.7, 0.7], [-1.75, 0.7, -0.7]];
  function shut(from, w, near = false) {
    for (const [f, u, l] of near ? [[0.9, 0.6, 0]] : POINTS) {
      pt.set(w.x + Math.sin(w.h) * f + Math.cos(w.h) * l, w.y + u, w.z + Math.cos(w.h) * f - Math.sin(w.h) * l);
      if (standing(from, pt)) return true;
    }
    return false;
  }
  // three's raycast walks every triangle of a mesh whose bounding sphere the ray meets: a
  // world chunk is one ~19k-triangle mesh, 15 ms a ray. Big meshes get a grid of their
  // triangles (6 m cells over x/z, built once per geometry), and a ray tests only the
  // cells along it.
  // (all in whole-number arrays: as lists in a Map these held 140 MB)
  const grids = new WeakMap(), inv = new THREE.Matrix4(), lray = new THREE.Ray(), hit = new THREE.Vector3();
  const ta = new THREE.Vector3(), tb = new THREE.Vector3(), tc = new THREE.Vector3(), la = new THREE.Vector3(), lb = new THREE.Vector3();
  function gridOf(g) {
    let G = grids.get(g);
    if (G) return G;
    const P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3, at = (k) => (I ? I.getX(k) : k);
    if (!g.boundingBox) g.computeBoundingBox();
    const X = g.boundingBox.min.x, Z = g.boundingBox.min.z, wx = g.boundingBox.max.x - X, wz = g.boundingBox.max.z - Z, cell = Math.max(6, wx / 300, wz / 300, n < 1500 ? Math.sqrt(wx * wz / (n * 2)) : 0), nx = Math.floor(wx / cell) + 1, nz = Math.floor(wz / cell) + 1;
    const start = new Uint32Array(nx * nz + 1), lo = (v, o) => Math.max(0, Math.floor((v - o) / cell));
    const each = (f) => { for (let t = 0; t < n; t++) {
      const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2), ax = P.getX(a), bx = P.getX(b), cx = P.getX(c), az = P.getZ(a), bz = P.getZ(b), cz = P.getZ(c);
      const x1 = Math.min(nx - 1, lo(Math.max(ax, bx, cx), X)), z0 = lo(Math.min(az, bz, cz), Z), z1 = Math.min(nz - 1, lo(Math.max(az, bz, cz), Z));
      for (let ix = lo(Math.min(ax, bx, cx), X); ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) f(ix * nz + iz, t);
    } };
    each((k) => { start[k + 1]++; }); for (let k = 0; k < nx * nz; k++) start[k + 1] += start[k];
    const list = new Uint32Array(start[nx * nz]), fill = start.slice(); each((k, t) => { list[fill[k]++] = t; });
    // (how low and how high each cell's triangles go: a line over or under them needn't look)
    const low = new Float32Array(nx * nz).fill(Infinity), top = new Float32Array(nx * nz).fill(-Infinity);
    for (let k = 0; k < nx * nz; k++) for (let j = start[k]; j < start[k + 1]; j++) for (let q = 0; q < 3; q++) { const y = P.getY(at(list[j] * 3 + q)); if (y < low[k]) low[k] = y; if (y > top[k]) top[k] = y; }
    grids.set(g, (G = { start, list, X, Z, cell, nx, nz, low, top, seen: new Uint32Array(n), stamp: 0, at }));
    return G;
  }
  // Does the line a-b (in the mesh's own space) come through its box at all?
  function meetsBox(B, a, b) {
    let t0 = 0, t1 = 1;
    for (const k of AXES) { const d = b[k] - a[k], lo = B.min[k] - a[k], hi = B.max[k] - a[k]; if (Math.abs(d) < 1e-9) { if (lo > 0 || hi < 0) return false; continue; } const u = lo / d, w = hi / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); if (t0 > t1) return false; }
    return true;
  }
  const AXES = ['y', 'x', 'z'];
  // (back: the mesh's matrix turned round, when it is known)
  function meshHit(o, from, to, back = null) {
    const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (n < 60 || (n < 1500 && o.isInstancedMesh)) { ray.intersectObject(o, false, hits); const r = hits.length > 0; hits.length = 0; return r; }
    if (!back) back = inv.copy(o.matrixWorld).invert();
    la.copy(from).applyMatrix4(back); lb.copy(to).applyMatrix4(back);
    if (!g.boundingBox) g.computeBoundingBox(); if (!meetsBox(g.boundingBox, la, lb)) return false;
    const len = la.distanceTo(lb); if (len < 1e-6) return false;
    lray.origin.copy(la); lray.direction.subVectors(lb, la).divideScalar(len);
    const G = gridOf(g), P = g.attributes.position, steps = Math.ceil(len / (G.cell * 0.5)), stamp = ++G.stamp, dy = Math.abs(lb.y - la.y) / steps + 0.01; let last = -1;
    for (let s = 0; s <= steps; s++) {
      const x = la.x + (lb.x - la.x) * (s / steps), z = la.z + (lb.z - la.z) * (s / steps);
      const ix = Math.floor((x - G.X) / G.cell), iz = Math.floor((z - G.Z) / G.cell);
      if (ix < 0 || iz < 0 || ix >= G.nx || iz >= G.nz) continue;
      const q = ix * G.nz + iz, y = la.y + (lb.y - la.y) * (s / steps); if (q === last || y + dy < G.low[q] || y - dy > G.top[q]) continue; last = q;
      for (let k = G.start[q], e = G.start[q + 1]; k < e; k++) {
        const t = G.list[k];
        if (G.seen[t] === stamp) continue;
        G.seen[t] = stamp;
        ta.fromBufferAttribute(P, G.at(t * 3)); tb.fromBufferAttribute(P, G.at(t * 3 + 1)); tc.fromBufferAttribute(P, G.at(t * 3 + 2));
        if (lray.intersectTriangle(ta, tb, tc, false, hit) && hit.distanceTo(la) < len) return true;
      }
    }
    return false;
  }
  const hits = [], seg = new THREE.Sphere(), end = new THREE.Vector3();
  // What stands about the car (the first blocker, the land): listed a few times a second, not for every ray.
  let about = [], aboutT = 0; const mid = new THREE.Vector3();
  function lookAbout(speed) {
    const p = car.position, h = car.rotation.y, far = 45 + speed * 3; mid.set(p.x + Math.sin(h) * speed * 2, p.y, p.z + Math.cos(h) * speed * 2); about = [];
    blockers[0]?.traverseVisible((o) => {
      if (!o.isMesh || o.isSprite || !o.material || o.material.transparent || !o.geometry.attributes.position) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (sph.center.distanceTo(mid) < sph.radius + far) about.push({ o, c: sph.center.clone(), r: sph.radius, back: new THREE.Matrix4().copy(o.matrixWorld).invert() });
    });
  }
  function standing(from, to) {
    dir.subVectors(to, from); const d = dir.length(); dir.divideScalar(d); ray.set(from, dir); ray.far = d - 0.3;
    end.copy(from).addScaledVector(dir, d - 0.3); seg.center.addVectors(from, end).multiplyScalar(0.5); seg.radius = (d - 0.3) / 2;
    for (const q of about) if (q.o.visible && q.c.distanceTo(seg.center) < q.r + seg.radius && meshHit(q.o, from, end, q.back)) return true;
    return false;
  }
  // The other cars, and where they will be: along the road at the speed they have now.
  let cars = []; const before = new WeakMap();
  function watchCars(dt) {
    cars = []; const p = car.position;
    for (const c of others()) {
      if (c === car || !c.visible) continue; const q = c.position, b = before.get(c); let v = b?.v ?? 0, m = b?.m;
      if (q.distanceTo(p) > 260) { before.delete(c); continue; }
      const M = course.metresAt(q.x, q.z); if (b && dt > 0) { const w = (M - b.m) / dt; if (Math.abs(w) < 90) v += (w - v) * Math.min(1, dt * 8); else v = 0; }
      if (b) { b.m = M; b.v = v; } else before.set(c, { m: M, v: 0 });
      const a = course.at(M, 0), e = course.at(M, 1); cars.push({ c, m: M, v, lat: (q.x - a.x) * (e.x - a.x) + (q.z - a.z) * (e.z - a.z), turn: c.rotation.y - a.heading, tall: q.y - course.ground(q.x, q.z).y });
    }
  }
  function carBetween(from, to, at) {
    for (const k of cars) {
      let x = k.c.position.x, y = k.c.position.y, z = k.c.position.z, h = k.c.rotation.y;
      if (at > 0.05) { const q = course.at(k.m + k.v * at, k.lat); x = q.x; z = q.z; h = q.heading + k.turn; y = course.ground(x, z).y; }
      const grow = 0.15 + Math.min(0.9, at * 0.25), S = Math.sin(h), C = Math.cos(h), L = 2.65 + grow * 2, B = 1.05 + grow * 0.5; // (the further off, the less sure)
      // the line in the car's own frame, cut to its box
      const ax = from.x - x, az = from.z - z, bx = to.x - x, bz = to.z - z, f0 = ax * S + az * C, f1 = bx * S + bz * C, s0 = ax * C - az * S, s1 = bx * C - bz * S; let t0 = 0, t1 = 1, out = false;
      for (const [a, b, lim] of [[f0, f1, L], [s0, s1, B], [from.y - y - 0.9, to.y - y - 0.9, 1.05]]) {
        const d = b - a; if (Math.abs(d) < 1e-6) { if (Math.abs(a) > lim) { out = true; break; } continue; }
        const u = (-lim - a) / d, w = (lim - a) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); if (t0 > t1) { out = true; break; }
      }
      if (!out) return true;
    }
    return false;
  }
  const over = new THREE.Vector3(), inCar = (e, at) => at < 2.5 && carBetween(e, over.copy(e).setY(e.y + 0.05), at); // (further off nobody knows where they will be)
  function solidBetween(from, to) {
    dir.subVectors(to, from); const d = dir.length(); dir.divideScalar(d);
    ray.set(from, dir); ray.far = d - 0.3;
    end.copy(from).addScaledVector(dir, d - 0.3);
    seg.center.addVectors(from, end).multiplyScalar(0.5); seg.radius = (d - 0.3) / 2;
    let found = false;
    for (const b of blockers) b.traverseVisible((o) => {
      if (found || !o.isMesh || o.isSprite || !o.material || o.material.transparent) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (!sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).intersectsSphere(seg)) return;
      if (meshHit(o, from, end)) { found = true; cam.by = o; } // (by: dev, what it was)
    });
    return found;
  }
  const sph = new THREE.Sphere();
  // The car's own measures: length, half its width, where its wheels are.
  const box = new THREE.Box3(), rot0 = car.rotation.clone(), pos0 = car.position.clone();
  car.rotation.set(0, 0, 0); car.position.set(0, 0, 0); car.updateMatrixWorld(true);
  box.setFromObject(car, true);
  const wheelZ = (car.userData.wheels ?? []).map((w) => w.getWorldPosition(new THREE.Vector3()).z);
  car.rotation.copy(rot0); car.position.copy(pos0); car.updateMatrixWorld(true);
  const long = clamp(box.max.z - box.min.z, 3, 5.6), half = clamp((box.max.x - box.min.x) / 2, 0.6, 1.1), tall = clamp(box.max.y, 1, 2), big = long / 4.3;
  const zf = wheelZ.length ? Math.max(...wheelZ) : long * 0.3, zr = wheelZ.length ? Math.min(...wheelZ) : -long * 0.3;

  // The same road gives the same film: chosen from the road's seed and the metre.
  let R = 1; const rnd = () => { R = (Math.imul(R, 1664525) + 1013904223) >>> 0; return R / 4294967296; };
  const between = ([a, b]) => a + (b - a) * rnd();

  const pos = new THREE.Vector3(), look = new THREE.Vector3(), off = new THREE.Vector3(), off2 = new THREE.Vector3(), lastCar = new THREE.Vector3(), fixed = new THREE.Vector3(), was = new THREE.Vector3();
  let shot = '', t = 0, len = 0, side = 1, yaw = car.rotation.y, snap = true, spin = 0, roll = 0, pan = 0, panV = 0, tilt = 0, gone = -1, beat = 0;
  let roomNow = 0.55, need = 0, rise = 0, lift = 0, warn = null, waitT = 0, aheadI = 0; const AHEAD = [0.15, 0.9, 0.3, 0.6, 1.1, 0.45];
  let line = 1, freed = true, slideT = 0, calm = 9, filmed = false, bendDone = -1, plan = null, hurry = false, readyT = 0, S = null;
  const cam = { fov: 50, lines: 'focus', stretch: 1, solidBetween, log: [], late: 0, get shot() { return shot; } }; // (solidBetween, log: dev)
  const detail = () => SHOTS[shot]?.size === 3;

  // The next bend: where it is tightest, how tight, which way (+ to the left), where it ends.
  function bendAhead(m, reach) {
    let best = null, last = course.at(m, 0).heading;
    for (let d = 8; d <= reach + 40; d += 8) {
      const h = course.at(m + d, 0).heading, k = Math.atan2(Math.sin(h - last), Math.cos(h - last)) / 8; last = h;
      if (Math.abs(k) > 1 / 60 && (!best || (Math.sign(k) === Math.sign(best.k) && d - best.end <= 16))) {
        if (!best) { if (d > reach) break; best = { from: m + d - 8, m: m + d - 4, k, end: d }; }
        if (Math.abs(k) > Math.abs(best.k)) { best.k = k; best.m = m + d - 4; }
        best.end = d;
      } else if (best && d - best.end > 16) break;
    }
    if (best) best.to = m + best.end;
    return best;
  }

  // How far out the road goes on side q at m, where the car is across it, and how high a camera has to be there to stand clear: on a wide road
  // (world/lanes.js) over the barrier's inner edge (a noise wall stands on it), the middle one on the inner side of our part, never in somebody's lane.
  let lat = 1.8;
  const edge = (m, q) => { const w = course.wide?.(m); return !w ? null : w.split && q !== Math.sign(lat) ? 0 : w.half - 0.4; };
  const across = (m) => { const c = course.at(m, 0), q = course.at(m, 1); return (car.position.x - c.x) * (q.x - c.x) + (car.position.z - c.z) * (q.z - c.z); };

  // The car as it will be `at` s from now, on the road where it is across it now (coming back to its own lane).
  const ghost = { x: 0, y: 0, z: 0, h: 0, going: 0, at: 0, yaw: 0 };
  function later(m, speed, at, swing = 0) {
    const a = across(m), own = course.wide?.(m) ? a : a + (1.8 - a) * Math.min(1, at / 4), q = course.at(m + speed * at, own + swing), b = course.at(Math.max(m, m + speed * at - speed / 2.6), 0);
    ghost.x = q.x; ghost.z = q.z; ghost.y = course.ground(q.x, q.z).y; ghost.h = ghost.going = q.heading; ghost.yaw = b.heading; ghost.at = at; return ghost; // (yaw: the frame of a moving shot, which lags)
  }
  // Where a planted camera could stand: [x, y, z] or null. From the moment of the cut to where it leaves the car, every 5 m of the way, a little to either side of its line, nothing may be between.
  function* stand(m, lane, up, over, now, speed, until) {
    const p = course.at(m, lane), g = course.ground(p.x, p.z).y, c = course.at(m, 0), road = course.ground(c.x, c.z).y;
    const y = over ? Math.max(road + up, g + 2.2) : Math.max(g, road - 0.5) + up;
    if (over && y - road > 24) return null;
    const from = new THREE.Vector3(p.x, y, p.z), step = 5 / Math.max(6, speed), all = (until - now) / Math.max(6, speed); let n = 0;
    for (let at = all; at >= 0.2; at -= step) { if (shut(from, later(now, speed, at, n % 3 === 1 ? 0.9 : n % 3 === 2 ? -0.9 : 0))) return null; if (++n % 3 === 0) yield null; }
    return [p.x, y, p.z];
  }
  // How long a moving shot stays clear, s (looked at as far as `far`).
  function* clearFor(kind, q, speed, s, far) {
    const now = course.metresAt(car.position.x, car.position.z), step = clamp(3.5 / Math.max(3, speed), 0.12, 0.35); let n = 0;
    for (let at = 0; at <= far; at += step) { const e = ghostEye(kind, q, at, now, speed, s); if (inCar(e, at) || shut(e, ghost, SHOTS[kind].size === 3)) return at; if (++n % 3 === 0) yield null; }
    return far;
  }
  // The eye of moving shot `kind` `at` s from now (and `ghost` set to the car there). `t0`: how long the shot has been on by now.
  const eye = new THREE.Vector3();
  function ghostEye(kind, q, at, now, speed, s, t0 = 0) {
    const keep = [shot, side, t, yaw, snap]; kp.copy(pos); kl.copy(look); const kf = cam.fov;
    if (at < 0.05) { const p = car.position, v = s?.vel; Object.assign(ghost, { x: p.x, y: p.y, z: p.z, h: car.rotation.y, going: v && v.length() > 3 ? Math.atan2(v.x, v.y) : car.rotation.y, at: 0, yaw: null }); } else later(now, speed, at);
    shot = kind; side = q; t = t0 + at; snap = ghost.yaw == null; place(0, s, ghost); eye.copy(pos);
    [shot, side, t, yaw, snap] = keep; pos.copy(kp); look.copy(kl); cam.fov = kf; return eye;
  }
  const kp = new THREE.Vector3(), kl = new THREE.Vector3();

  // What to film next, best first, one try a step (so looking for a clear place never holds a frame up).
  function* planner(speed, s, urgent) {
    const m = course.metresAt(car.position.x, car.position.z), slide = slideOf(s), bend = speed > 7 ? bendAhead(m + speed * 1.2, speed * 2.4) : null;
    const from = Math.atan2(camera.position.x - car.position.x, camera.position.z - car.position.z), old = SHOTS[shot];
    R = (Math.imul(seed | 0, 73856093) ^ Math.imul(Math.round(m / 4) + 1, 19349663)) >>> 0; rnd(); rnd();
    let best = null; const want = [], put = (...a) => want.push(...a), what = PHRASE[beat % PHRASE.length], coin = rnd();
    if (urgent) put(...(coin < 0.34 ? ['side', 'front', 'chase'] : coin < 0.67 ? ['chase', 'front', 'side'] : ['front', 'chase', 'side']));
    else if (speed < 5.5) put('orbit');
    else if (slide > SLIDE && !filmed && !detail()) put(coin < 0.65 ? 'wheel' : 'nose', 'front');
    else {
      const news = bend && bend.m !== bendDone;
      if (news) put(...(Math.abs(bend.k) > 1 / 25 ? (coin < 0.45 ? ['hill', 'apex', 'head'] : ['apex', 'hill', 'head']) : (coin < 0.65 ? ['apex', 'head', 'hill'] : ['head', 'apex', 'hill'])));
      if (what === 'place') put(...(coin < 0.6 ? ['hill', 'drone'] : ['drone', 'hill']));
      if (what === 'detail') put(coin < 0.5 ? 'wheel' : 'nose');
      const cars = coin < 0.4 ? ['front', 'side', 'chase', 'drone'] : coin < 0.75 ? ['side', 'front', 'chase', 'drone'] : ['chase', 'front', 'side', 'drone'];
      if (!news && speed > 9 && rnd() < 0.3) put('pass');
      put(...cars);
    }
    for (const name of want) {
      const kind = name === 'pass' ? 'apex' : name, D = SHOTS[kind];
      if (kind === shot && !urgent) continue;
      // The side: the one we're on, unless a neutral shot has just let us change it.
      const sides = D.neutral ? [line] : freed && rnd() < 0.5 ? [-line, line] : freed ? [line, -line] : [line];
      if (D.planted) {
        lat = course.wide?.(m) ? across(m) : 1.8; const w = bend && name !== 'pass' ? bend : null, at = w ? w.m : m + speed * 2.7, inside = w ? Math.sign(w.k) : 0, near = Math.max(m + speed * 1.1, at - 18);
        const tries = [];
        if (kind === 'apex') for (const q of w ? (freed || inside === line ? [inside] : []) : sides) for (const up of [0.5, 1.2]) { const e = edge(at, q); tries.push([at, q * (e == null ? HALF + 2.5 : e), e == null ? up : up + 0.95, e == null ? [near, at - 5, at + 8] : [near, at - 14, at - 7, at, at + 8], false, q]); }
        if (kind === 'head' && w) for (const past of [14, 24]) { const a = Math.min(w.to + 6, at + past), e = edge(a, -inside); tries.push([a, -inside * (e ?? HALF + 0.9), e == null ? 0.75 : 1.5, [near, at - 4, at + 6], false, -inside]); }
        if (kind === 'hill') for (const q of w ? (freed ? [-inside, inside] : [line]) : sides) for (const [d, up] of course.wide?.(at) ? [[5, 10], [10, 15], [26, 14]] : [[26, 9], [38, 13], [16, 8]]) tries.push([at + 6, q * ((course.wide?.(at)?.half ?? HALF) + d), up, course.wide?.(at) ? [near, at - 12, at - 6, at + 2, at + 10] : [near, at - 6, at + 10], true, q]);
        for (const [a, lane, up, watch, over, q] of tries) {
          const until = Math.max(watch.at(-1), a) + 6, at3 = yield* stand(a, lane, up, over, course.metresAt(car.position.x, car.position.z), speed, until); yield null;
          if (at3) return { kind, at: at3, side: q, bend: w, m: a, until };
        }
        continue;
      }
      for (const q of sides) {
        if (kind === 'orbit') spin = rnd() * Math.PI * 2;
        const e = ghostEye(kind, q, 0, m, speed, s), a = Math.atan2(e.x - car.position.x, e.z - car.position.z), turn = Math.abs(Math.atan2(Math.sin(a - from), Math.cos(a - from))) / rad;
        if (!(urgent || !old || turn > 30 || D.size !== old.size)) continue;
        const clear = yield* clearFor(kind, q, speed, s, D.len[1] + 0.3);
        if (clear > (D.size === 3 ? 1.1 : 2.2)) return { kind, side: q, bend: null, clear };
        if (!best || clear > best.clear) best = { kind, side: q, bend: null, clear };
        yield null;
      }
    }
    return best && best.clear > 1.2 ? best : null; // (nothing has a clear road: the shot that is on goes on, or `rescue`)
  }
  // At once, when something is about to come between and nothing better is ready: the first that is clear for the next second; close behind the car if none is.
  function rescue(speed, s) {
    const m = course.metresAt(car.position.x, car.position.z); let best = { kind: 'tail', side: line, bend: null, clear: 1.2 };
    for (const [kind, q] of [['chase', line], ['front', line], ['drone', line], ['side', line], ['chase', -line], ['front', -line], ['side', -line], ['close', line]]) {
      if (kind === shot && q === side) continue; let clear = 0; for (const at of [0, 0.3, 0.6, 0.9, 1.3]) { if (shut(ghostEye(kind, q, at, m, speed, s), ghost)) break; clear = at; }
      if (clear >= 1.3) return { kind, side: q, bend: null, clear: 1.6 };
    }
    return best;
  }
  const slideOf = (s) => (s && s.vel.length() > 7 ? Math.abs(Math.atan2(s.slip, Math.abs(s.speed) + 0.01)) / rad : 0);

  function cut(c, speed, s) {
    const D = SHOTS[c.kind], slide = slideOf(s);
    shot = c.kind; side = c.side; t = 0; len = between(D.len); snap = true; gone = -1; panV = 0; pan = null;
    S = c; if (c.at) fixed.set(...c.at); if (c.clear != null) len = Math.min(len, Math.max(0.5, c.clear - 0.25));
    if (c.bend) bendDone = c.bend.m;
    if (D.size === 3) filmed = true;
    roll = (c.kind === 'wheel' || c.kind === 'apex') && slide > SLIDE && rnd() < 0.2 ? (rnd() < 0.5 ? -1 : 1) * (5 + 3 * rnd()) * rad : 0;
    if (D.neutral) freed = true; else { if (side !== line) line = side; freed = false; }
    beat++;
    roomNow = slide > SLIDE ? -0.25 : 0.55; rise = 0; if (!D.planted && D.size !== 3) { const m = course.metresAt(car.position.x, car.position.z); for (const at of [0, 0.4, 0.8, 1.2]) { need = 0; ghostEye(shot, side, at, m, speed, s); rise = Math.max(rise, need); } } lift = rise; // (high enough from the first frame)
    cam.lines = D.lines; cam.stretch = D.fov > 50 ? 1 : 0;
    cam.log.push({ shot: c.kind, side: c.side, slide: Math.round(slide), m: Math.round(course.metresAt(car.position.x, car.position.z)), at: performance.now() }); if (cam.log.length > 400) cam.log.shift();
  }

  cam.update = (dt, speed, s) => {
    const p = car.position;
    if (lastCar.distanceToSquared(p) > 15 * 15) { shot = ''; plan = null; hurry = false; beat = 0; bendDone = -1; warn = null; waitT = 0; } // teleported (reset): begin again
    lastCar.copy(p); t += dt; watchCars(dt); aboutT -= dt; if (aboutT <= 0 || !shot) { aboutT = 0.25; lookAbout(speed); }
    const slide = slideOf(s);
    if (slide > SLIDE) { slideT += dt; calm = 0; } else { calm += dt; if (calm > 0.5) { slideT = 0; filmed = false; } }
    if (!shot) { let r; const g = planner(speed, s, false); do r = g.next(); while (!r.done); cut(r.value ?? rescue(speed, s), speed, s); place(0, s); }
    else {
      // When to cut. A drift is never cut off: only at its start, to a detail; past its middle when it is long; or once it is over.
      const D = SHOTS[shot], held = slideT > 0 && calm < 0.5;
      let due = D.planted ? gone > 0.6 || t > 7.5 : t > len;
      if (held && !D.planted && !detail()) due = t > Math.max(len, 5.5);
      if (held && !filmed && !D.planted && t > 1 && slideT > 0.12 && slideT < 0.8) due = true;
      if (!held && !D.planted && t > 1.8 && speed > 7 && !due) { const m = course.metresAt(p.x, p.z), b = bendAhead(m + speed * 1.6, speed * 1.1); if (b && b.m !== bendDone) due = true; } // (a bend is coming: be there first)
      if (D.planted && S.until != null && course.metresAt(p.x, p.z) > S.until - speed * 0.1) due = true; // (only so far is known to be clear)
      if (due && plan == null && waitT <= 0) plan = planner(speed, s, false);
      if (!due) waitT = 0; else waitT -= dt;
      // The next second of this shot, looked at a piece a frame: if something will come between, another shot is got ready, and cut to before it does.
      const m = course.metresAt(p.x, p.z); aheadI = (aheadI + 1) % AHEAD.length;
      const at = AHEAD[aheadI]; need = 0; const from = D.planted ? fixed : ghostEye(shot, side, at, m, speed, s, t); if (D.planted) later(m, speed, at); rise = Math.max(need, rise - dt * 0.7);
      if (shut(from, ghost, detail())) { if (!warn || at < warn.at - 0.15) warn = { at, t }; if (!hurry) { hurry = true; plan = planner(speed, s, true); } }
      if (plan) { const r = plan.next(); if (r.done) { plan = null; if (r.value && (t > 0.8 || hurry)) { hurry = false; warn = null; cut(r.value, speed, s); } else { waitT = 0.4; if (due && !hurry && D.planted) cut(rescue(speed, s), speed, s); } } }
      if (warn && t - warn.t > warn.at - 0.12) { warn = null; hurry = false; plan = null; cut(rescue(speed, s), speed, s); }
      place(snap ? 0 : dt, s);
      // And as it is, this frame.
      const v = s?.vel; Object.assign(ghost, { x: p.x, y: p.y, z: p.z, h: car.rotation.y, at: 0 }); if (!SHOTS[shot].planted && !snap && !detail()) { off2.copy(off).lerp(dir.subVectors(pos, p), 1 - Math.exp(-dt * 8)); eye.addVectors(p, off2); } else eye.copy(pos);
      if (shut(eye, ghost, detail())) { warn = null; hurry = false; plan = null; cam.late++; cut(rescue(speed, s), speed, s); place(0, s); }
    }
    // The big meshes near the car and up the road made ready for the sight lines, one at a time.
    readyT -= dt;
    if (readyT <= 0) {
      readyT = 0.15; seg.center.set(p.x + Math.sin(car.rotation.y) * speed * 2.5, p.y, p.z + Math.cos(car.rotation.y) * speed * 2.5); seg.radius = 50 + speed * 2; let done = false;
      for (const b of blockers) b.traverseVisible((o) => {
        if (done || !o.isMesh || o.isSprite || !o.material || o.material.transparent || grids.has(o.geometry)) return;
        const g = o.geometry; if ((g.index ? g.index.count : g.attributes.position?.count ?? 0) < 4500) return;
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld).intersectsSphere(seg)) { gridOf(g); done = true; }
      });
    }
    // (moving shots: the offset from the car is what is smoothed, so there is no lag that grows with speed)
    if (snap || SHOTS[shot].planted || detail()) off.subVectors(pos, p); else off.lerp(dir.subVectors(pos, p), 1 - Math.exp(-dt * 8));
    camera.position.addVectors(p, off);
    camera.lookAt(look); if (roll) camera.rotateZ(roll);
    snap = false;
  };

  // Where the current shot puts the camera (pos) and what it looks at (look).
  // (w: the car as it will be, for a look ahead)
  function place(dt, s, w = null) {
    const p = w ?? car.position, h = w ? w.h : car.rotation.y, D = SHOTS[shot], v = s?.vel, going = w ? w.going : v && v.length() > 3 ? Math.atan2(v.x, v.y) : h, slide = slideOf(s);
    if (D.fov) cam.fov = D.fov;
    if (D.size === 3) { // fixed to the car, looking along its flank
      const fx = Math.sin(h), fz = Math.cos(h), at = (f, l, u, out) => out.set(p.x + fx * f + fz * l, p.y + u, p.z + fz * f - fx * l);
      if (shot === 'wheel') { at(zr - 1.25, side * (half + 0.62), 0.42, pos); at(zr + 1.9, side * (half - 0.1), 0.5, look); }
      else { at(zf + 1.75, side * (half + 1.05), 0.42, pos); at(zf - 1.3, side * (half - 0.1), 0.42, look); }
      pos.y = Math.max(pos.y, course.ground(pos.x, pos.z).y + 0.2);
      return;
    }
    if (D.planted) {
      pos.copy(fixed);
      const dx = p.x - pos.x, dz = p.z - pos.z, flat = Math.hypot(dx, dz), to = Math.atan2(dx, dz), rise = Math.atan2(p.y + 0.6 - pos.y, flat);
      // past when it is moving away from us
      const away = v ? (dx * v.x + dz * v.y) / (flat * Math.max(1, v.length())) : 0;
      if (gone < 0 && t > 0.6 && away > (shot === 'hill' ? 0.6 : 0.35)) gone = 0; else if (gone >= 0) gone += dt;
      // It leads the car as it comes, goes by with it, then stops turning and lets it go.
      const across = v ? (v.x * dz - v.y * dx) / (flat * Math.max(1, v.length())) : 0, lead = shot === 'apex' ? 6 * rad * clamp((flat - 8) / 30, 0, 1) : 0;
      const wantPan = to + clamp(across * 3, -1, 1) * lead, rate = v ? (v.x * dz - v.y * dx) / Math.max(4, flat * flat) : 0; // (the lead goes over as the car goes by, it does not jump)
      if (pan == null || dt <= 0) { pan = wantPan; tilt = rise; panV = rate; }
      else if (gone < 0 || shot === 'hill') {
        const e = Math.atan2(Math.sin(wantPan - pan), Math.cos(wantPan - pan)), k = shot === 'hill' ? 10 : 15, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; // (a head with weight: it gathers speed and loses it)
        let left = e; for (let q = 0; q < n; q++) { panV += (k * k * left - 2 * k * panV) * h; pan += panV * h; left -= panV * h; } tilt += (rise - tilt) * (1 - Math.exp(-dt * 8));
      } else { panV *= Math.exp(-dt / 0.32); pan += panV * dt; }
      if (shot === 'hill') cam.fov = clamp(2 * Math.atan((long / 0.17) / 2 / Math.max(12, S.near ??= Math.max(14, flat * 0.62)) / (camera.aspect || 1.78)) / rad, 20, 48);
      const lift = shot === 'hill' ? cam.fov * 0.12 * rad : cam.fov * 0.08 * rad; // (the car in the lower part, the road and hills above it)
      look.set(pos.x + Math.sin(pan) * 10, pos.y + Math.tan(clamp(tilt + lift, -1.3, 1.3)) * 10, pos.z + Math.cos(pan) * 10);
      return;
    }
    // Moving shots sit in a frame turned with the car's way, smoothed: a drift swings the car, not the camera.
    const frame = shot === 'chase' || shot === 'drone' ? going : h + Math.atan2(Math.sin(going - h), Math.cos(going - h)) * 0.6;
    yaw = w?.yaw != null ? w.yaw : snap ? frame : yaw + Math.atan2(Math.sin(frame - yaw), Math.cos(frame - yaw)) * (1 - Math.exp(-dt * 2.6));
    const fx = Math.sin(yaw), fz = Math.cos(yaw), at = (f, l, u, out) => out.set(p.x + fx * f + fz * l, p.y + u, p.z + fz * f - fx * l);
    const room = w || snap ? roomNow : (roomNow += ((slide > SLIDE ? -0.25 : 0.55) - roomNow) * (1 - Math.exp(-dt * 2))); // (space ahead of it; in a drift behind it, for the smoke)
    switch (shot) {
      case 'chase': at(-5.5 * big, 0.3 * side, 0.55 + tall * 0.35, pos); at(6, 0, 0.8, look); break;
      case 'close': at(-3.7 * big, 0, tall + 0.55, pos); at(4, 0, 0.9, look); break;
      case 'tail': at(-3.1 * big, 0, 1, pos); at(4, 0, 0.85, look); break;
      case 'side': at(0.5 - t * 0.25, side * (4.6 * big + half * 0.3), 0.75, pos); at(room, 0, 0.72, look); break;
      case 'front': at(5 * big + half, side * 2.3, 0.65, pos); at(-0.2, side * 0.2, 0.7, look); break;
      case 'drone': { const k = clamp(t / 6, 0, 1), e = k * k * (3 - 2 * k); at(-12 + 5.5 * e, side * (2.5 - 2 * e), 5.2 - 2.4 * e, pos); at(6, 0, 0.4, look); break; }
      default: { const a = spin + t * 0.35 * side; pos.set(p.x + Math.sin(a) * 6.8 * big, p.y + 1.5, p.z + Math.cos(a) * 6.8 * big); at(0, 0, 0.6, look); }
    }
    const plain = pos.y;
    if (course.wide) { // (over the barrier when that is where it comes to be, not behind it)
      const m = course.metresAt(p.x, p.z), w = course.wide(m); if (w) {
        const c = course.at(m, 0), q = course.at(m, 1), o = (pos.x - c.x) * (q.x - c.x) + (pos.z - c.z) * (q.z - c.z), own = Math.sign((p.x - c.x) * (q.x - c.x) + (p.z - c.z) * (q.z - c.z)) || 1;
        const past = Math.max(Math.abs(o) - (w.half - 0.6), w.split ? w.mid + 0.8 - o * own : 0); if (past > 0) pos.y = Math.max(pos.y, p.y + 0.75 + Math.min(1, past / 0.6) * 0.75);
      }
    }
    const floor = course.ground(pos.x, pos.z).y; pos.y = Math.max(pos.y, floor + 0.3); // never under the ground
    if (w) { need = Math.max(0, pos.y - plain); return; } // (how much higher it has to be there: the lift below is ready by then)
    if (!snap) lift += (Math.max(rise, pos.y - plain) - lift) * (1 - Math.exp(-dt * 2.2)); pos.y = Math.max(plain + lift, floor + 0.12);
  }
  return cam;
}
