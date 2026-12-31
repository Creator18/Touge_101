// Cinematic camera for auto drive: a small film crew that knows the road. It reads the bends
// ahead and what the car is doing, waits at the bend before the car gets there, holds the
// wide shot, then cuts in close, and keeps to one side of the road. The rules, the films and
// photographs they come from: design/effects/151-cinematic-camera.md.
//
//   const cam = createCineCam(camera, car, course, blockers, { seed, others });
//       blockers: groups that can hide the car; others(): other cars' roots, to share the picture with
//   cam.update(dt, speed, driver.state)   places and aims the camera
//   cam.fov (the lens), cam.lines ('focus' | 'none': speed lines closing in on the car, or none), cam.stretch (0..1: the edge stretch)
//
// Planted shots (the camera stands still and the car comes, passes and goes, never zoomed after):
//   hill, from above and off the road; apex, low on the inside of a bend; head, low outside its exit.
// Moving shots: side, front (three-quarter), chase, drone, orbit (nearly standing).
// Details: wheel and nose, fixed to the car.
// A shot is only taken with a clear line to the car (rays: road side, buildings, trees,
// traffic), and is cut when something stays between.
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
  orbit: { size: 2, len: [5, 8], lines: 'none', fov: 50, neutral: true },
  wheel: { size: 3, len: [1.2, 2], lines: 'focus', fov: 62 },
  nose: { size: 3, len: [1.2, 2], lines: 'focus', fov: 50 },
};
const PHRASE = ['place', 'car', 'car', 'detail', 'car', 'car'];   // …and again: about 20 s
const SLIDE = 16;                 // degrees: a drift worth filming

export function createCineCam(camera, car, course, blockers = [], { seed = 1, others = () => [] } = {}) {
  const ray = new THREE.Raycaster(), dir = new THREE.Vector3(), aim = new THREE.Vector3();
  // Anything solid between `from` and a car standing at x, y, z facing h (roof, middle, nose and tail)?
  function hidden(from, x, y, z, h, few = false) {
    for (const [f, u] of few ? [[0, 1.1], [1.2, 0.6]] : [[0, 1.2], [0, 0.6], [1.6, 0.7], [-1.6, 0.7]]) {
      aim.set(x + Math.sin(h) * f, y + u, z + Math.cos(h) * f);
      if (solidBetween(from, aim)) return true;
    }
    return false;
  }
  const blocked = (from) => { const p = car.position; return detail() ? solidBetween(from, look) : hidden(from, p.x, p.y, p.z, car.rotation.y); };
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
    const X = g.boundingBox.min.x, Z = g.boundingBox.min.z, wx = g.boundingBox.max.x - X, wz = g.boundingBox.max.z - Z, cell = Math.max(6, wx / 300, wz / 300), nx = Math.floor(wx / cell) + 1, nz = Math.floor(wz / cell) + 1;
    const start = new Uint32Array(nx * nz + 1), lo = (v, o) => Math.max(0, Math.floor((v - o) / cell));
    const each = (f) => { for (let t = 0; t < n; t++) {
      const a = at(t * 3), b = at(t * 3 + 1), c = at(t * 3 + 2), ax = P.getX(a), bx = P.getX(b), cx = P.getX(c), az = P.getZ(a), bz = P.getZ(b), cz = P.getZ(c);
      const x1 = Math.min(nx - 1, lo(Math.max(ax, bx, cx), X)), z0 = lo(Math.min(az, bz, cz), Z), z1 = Math.min(nz - 1, lo(Math.max(az, bz, cz), Z));
      for (let ix = lo(Math.min(ax, bx, cx), X); ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) f(ix * nz + iz, t);
    } };
    each((k) => { start[k + 1]++; }); for (let k = 0; k < nx * nz; k++) start[k + 1] += start[k];
    const list = new Uint32Array(start[nx * nz]), fill = start.slice(); each((k, t) => { list[fill[k]++] = t; });
    grids.set(g, (G = { start, list, X, Z, cell, nx, nz, seen: new Uint32Array(n), stamp: 0, at }));
    return G;
  }
  function meshHit(o, from, to) {
    const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (n < 1500) { ray.intersectObject(o, false, hits); const r = hits.length > 0; hits.length = 0; return r; }
    inv.copy(o.matrixWorld).invert();
    la.copy(from).applyMatrix4(inv); lb.copy(to).applyMatrix4(inv);
    const len = la.distanceTo(lb); if (len < 1e-6) return false;
    lray.origin.copy(la); lray.direction.subVectors(lb, la).divideScalar(len);
    const G = gridOf(g), P = g.attributes.position, steps = Math.ceil(len / (G.cell * 0.5)), stamp = ++G.stamp;
    for (let s = 0; s <= steps; s++) {
      const x = la.x + (lb.x - la.x) * (s / steps), z = la.z + (lb.z - la.z) * (s / steps);
      const ix = Math.floor((x - G.X) / G.cell), iz = Math.floor((z - G.Z) / G.cell);
      if (ix < 0 || iz < 0 || ix >= G.nx || iz >= G.nz) continue;
      for (let k = G.start[ix * G.nz + iz], e = G.start[ix * G.nz + iz + 1]; k < e; k++) {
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
      if (meshHit(o, from, end)) found = true;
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

  const pos = new THREE.Vector3(), look = new THREE.Vector3(), off = new THREE.Vector3(), lastCar = new THREE.Vector3(), fixed = new THREE.Vector3(), was = new THREE.Vector3();
  let shot = '', t = 0, len = 0, side = 1, yaw = car.rotation.y, snap = true, spin = 0, roll = 0, pan = 0, panV = 0, tilt = 0, gone = -1, beat = 0, checkT = 0, blockedFor = 0;
  let line = 1, freed = true, slideT = 0, calm = 9, filmed = false, bendDone = -1, plan = null, hurry = false, readyT = 0, S = null;
  const cam = { fov: 50, lines: 'focus', stretch: 1, solidBetween, log: [], get shot() { return shot; } }; // (solidBetween, log: dev)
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

  // Where a planted camera could stand: [x, y, z] or null. Tested as the car comes, is near, and leaves.
  // (early: where the car will be as the shot begins, which has to be clear whatever else is.)
  function stand(m, lane, up, watch, over = false, early = null) {
    const p = course.at(m, lane), g = course.ground(p.x, p.z).y, c = course.at(m, 0), road = course.ground(c.x, c.z).y;
    const y = over ? Math.max(road + up, g + 2.2) : Math.max(g, road - 0.5) + up;
    if (over && y - road > 24) return null;
    was.set(p.x, y, p.z);
    const sees = (w) => { const q = course.at(w, lat); return !hidden(was, q.x, course.ground(q.x, q.z).y, q.z, q.heading, true); };
    if (early != null && !sees(early)) return null;
    let clear = 0;
    for (const w of watch) if (sees(w)) clear++;
    return clear >= watch.length - (watch.length > 2 ? 1 : 0) ? [p.x, y, p.z] : null;
  }

  // What to film next, best first, one try a step (so looking for a clear place never holds a frame up).
  function* planner(speed, s, urgent) {
    const m = course.metresAt(car.position.x, car.position.z), slide = slideOf(s), bend = speed > 7 ? bendAhead(m + speed * 1.2, speed * 2.4) : null;
    const from = Math.atan2(camera.position.x - car.position.x, camera.position.z - car.position.z), old = SHOTS[shot];
    R = (Math.imul(seed | 0, 73856093) ^ Math.imul(Math.round(m / 4) + 1, 19349663)) >>> 0; rnd(); rnd();
    const want = [], put = (...a) => want.push(...a), what = PHRASE[beat % PHRASE.length], coin = rnd();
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
          const at3 = stand(a, lane, up, watch, over, Math.min(m + speed * 0.4, near)); yield null;
          if (at3) return { kind, at: at3, side: q, bend: w, m: a, until: watch.at(-1) };
        }
        continue;
      }
      for (const q of sides) {
        const keep = [shot, side, t, yaw, snap, roll, pos.clone(), look.clone(), cam.fov];
        shot = kind; side = q; t = 0; snap = true; roll = 0; place(0, s);
        const a = Math.atan2(pos.x - car.position.x, pos.z - car.position.z), turn = Math.abs(Math.atan2(Math.sin(a - from), Math.cos(a - from))) / rad;
        const ok = (urgent || !old || turn > 30 || D.size !== old.size) && !blocked(pos);
        [shot, side, t, yaw, snap, roll] = keep; pos.copy(keep[6]); look.copy(keep[7]); cam.fov = keep[8];
        if (ok) return { kind, side: q, bend: null };
        yield null;
      }
    }
    return { kind: shot === 'chase' ? 'drone' : 'chase', side: line, bend: null };
  }
  const slideOf = (s) => (s && s.vel.length() > 7 ? Math.abs(Math.atan2(s.slip, Math.abs(s.speed) + 0.01)) / rad : 0);

  function cut(c, speed, s) {
    const D = SHOTS[c.kind], slide = slideOf(s);
    shot = c.kind; side = c.side; t = 0; len = between(D.len); snap = true; gone = -1; panV = 0; pan = null; blockedFor = 0; spin = rnd() * Math.PI * 2;
    S = c; if (c.at) fixed.set(...c.at);
    if (c.bend) bendDone = c.bend.m;
    if (D.size === 3) filmed = true;
    roll = (c.kind === 'wheel' || c.kind === 'apex') && slide > SLIDE && rnd() < 0.2 ? (rnd() < 0.5 ? -1 : 1) * (5 + 3 * rnd()) * rad : 0;
    if (D.neutral) freed = true; else { if (side !== line) line = side; freed = false; }
    beat++;
    cam.lines = D.lines; cam.stretch = D.fov > 50 ? 1 : 0;
    cam.log.push({ shot: c.kind, side: c.side, slide: Math.round(slide), m: Math.round(course.metresAt(car.position.x, car.position.z)), at: performance.now() }); if (cam.log.length > 400) cam.log.shift();
  }

  cam.update = (dt, speed, s) => {
    const p = car.position;
    if (lastCar.distanceToSquared(p) > 15 * 15) { shot = ''; plan = null; hurry = false; beat = 0; bendDone = -1; } // teleported (reset): begin again
    lastCar.copy(p); t += dt;
    const slide = slideOf(s);
    if (slide > SLIDE) { slideT += dt; calm = 0; } else { calm += dt; if (calm > 0.5) { slideT = 0; filmed = false; } }
    if (!shot) { let r; const g = planner(speed, s, false); do r = g.next(); while (!r.done); cut(r.value, speed, s); place(0, s); }
    else {
      // When to cut. A drift is never cut off: only at its start, to a detail; past its middle when it is long; or once it is over.
      const D = SHOTS[shot], held = slideT > 0 && calm < 0.5;
      let due = D.planted ? gone > 0.6 || t > 7.5 : t > len;
      if (held && !D.planted && !detail()) due = t > Math.max(len, 5.5);
      if (held && !filmed && !D.planted && t > 1 && slideT > 0.12 && slideT < 0.8) due = true;
      if (!held && !D.planted && t > 1.8 && speed > 7 && !due) { const m = course.metresAt(p.x, p.z), b = bendAhead(m + speed * 1.6, speed * 1.1); if (b && b.m !== bendDone) due = true; } // (a bend is coming: be there first)
      // something came between: cut (after a moment, so a passing post doesn't flicker it)
      checkT -= dt;
      if (checkT <= 0) { checkT = 0.2; blockedFor = blocked(pos) ? blockedFor + 0.2 : 0; }
      const lost = blockedFor >= (D.planted ? (gone >= 0 ? 0.3 : 1.3) : 0.5);
      if (lost && t > 0.8 && !hurry) { hurry = true; plan = planner(speed, s, true); }
      if (plan || (due && t > 0.8)) { plan ??= planner(speed, s, false); const r = plan.next(); if (r.done) { plan = null; hurry = false; cut(r.value, speed, s); } }
      place(snap ? 0 : dt, s);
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
  function place(dt, s) {
    const p = car.position, h = car.rotation.y, D = SHOTS[shot], v = s?.vel, going = v && v.length() > 3 ? Math.atan2(v.x, v.y) : h, slide = slideOf(s);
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
      const wantPan = to + Math.sign(across) * lead;
      if (pan == null || dt <= 0) { pan = wantPan; tilt = rise; panV = 0; }
      else if (gone < 0 || shot === 'hill') {
        const e = Math.atan2(Math.sin(wantPan - pan), Math.cos(wantPan - pan)), k = shot === 'hill' ? 5 : 9, n = e * (1 - Math.exp(-dt * k * Math.min(1, 0.35 + t * 1.6)));
        pan += n; panV = n / dt; tilt += (rise - tilt) * (1 - Math.exp(-dt * 8));
      } else { panV *= Math.exp(-dt / 0.16); pan += panV * dt; }
      if (shot === 'hill') cam.fov = clamp(2 * Math.atan((long / 0.17) / 2 / Math.max(12, S.near ??= Math.max(14, flat * 0.62)) / (camera.aspect || 1.78)) / rad, 20, 48);
      const lift = shot === 'hill' ? cam.fov * 0.12 * rad : cam.fov * 0.08 * rad; // (the car in the lower part, the road and hills above it)
      look.set(pos.x + Math.sin(pan) * 10, pos.y + Math.tan(clamp(tilt + lift, -1.3, 1.3)) * 10, pos.z + Math.cos(pan) * 10);
      return;
    }
    // Moving shots sit in a frame turned with the car's way, smoothed: a drift swings the car, not the camera.
    const frame = shot === 'chase' || shot === 'drone' ? going : h + Math.atan2(Math.sin(going - h), Math.cos(going - h)) * 0.6;
    yaw = snap ? frame : yaw + Math.atan2(Math.sin(frame - yaw), Math.cos(frame - yaw)) * (1 - Math.exp(-dt * 2.6));
    const fx = Math.sin(yaw), fz = Math.cos(yaw), at = (f, l, u, out) => out.set(p.x + fx * f + fz * l, p.y + u, p.z + fz * f - fx * l);
    // Another car close by shares the picture.
    let mate = null, gap = 15; for (const c of others()) if (c !== car && c.visible) { const d = c.position.distanceTo(p); if (d < gap && d > 1) { gap = d; mate = c; } }
    const wide = mate && (shot === 'side' || shot === 'drone' || shot === 'front') ? 1 + gap / 11 : 1, room = slide > SLIDE ? -0.25 : 0.55; // (space ahead of it; in a drift behind it, for the smoke)
    switch (shot) {
      case 'chase': at(-5.5 * big, 0.3 * side, 0.55 + tall * 0.35, pos); at(6, 0, 0.8, look); break;
      case 'side': at(0.5 - t * 0.25, side * (4.6 * big * wide + half * 0.3), 0.75, pos); at(room, 0, 0.72, look); break;
      case 'front': at(5 * big * wide + half, side * 2.3 * wide, 0.65, pos); at(-0.2, side * 0.2, 0.7, look); break;
      case 'drone': { const k = clamp(t / 6, 0, 1), e = k * k * (3 - 2 * k); at((-12 + 5.5 * e) * wide, side * (2.5 - 2 * e), (5.2 - 2.4 * e) * wide, pos); at(6, 0, 0.4, look); break; }
      default: { const a = spin + t * 0.35 * side; pos.set(p.x + Math.sin(a) * 6.8 * big, p.y + 1.5, p.z + Math.cos(a) * 6.8 * big); at(0, 0, 0.6, look); }
    }
    if (mate && wide > 1) look.lerp(aim.copy(mate.position).setY(mate.position.y + 0.7), 0.4);
    if (course.wide) { // (over the barrier when that is where it comes to be, not behind it)
      const m = course.metresAt(p.x, p.z), w = course.wide(m); if (w) {
        const c = course.at(m, 0), q = course.at(m, 1), o = (pos.x - c.x) * (q.x - c.x) + (pos.z - c.z) * (q.z - c.z), own = Math.sign((p.x - c.x) * (q.x - c.x) + (p.z - c.z) * (q.z - c.z)) || 1;
        const past = Math.max(Math.abs(o) - (w.half - 0.6), w.split ? w.mid + 0.8 - o * own : 0); if (past > 0) pos.y = Math.max(pos.y, p.y + 0.75 + Math.min(1, past / 0.6) * 0.75);
      }
    }
    pos.y = Math.max(pos.y, course.ground(pos.x, pos.z).y + 0.3); // never under the ground
  }
  return cam;
}
