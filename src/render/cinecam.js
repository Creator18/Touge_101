// Cinematic camera for auto drive: cuts between shots every few seconds. Tracking shots
// (low chase, alongside, ahead looking back, drone, wheel level, a slow orbit) follow the car
// in a frame turned with its smoothed heading, so a drift swings the car in the frame
// instead of whipping the camera round; the roadside shot is planted up the road and pans
// with a long lens as the car goes by.
//
//   const cam = createCineCam(camera, car, course, blockers);   blockers: groups that can hide the car
// A shot is only taken with a clear line from the camera to the car (rays against the
// blockers: road side, buildings, trees, traffic), and is cut as soon as something comes between.
//   cam.update(dt, speed)    places and aims the camera; cam.fov is the lens to use
import * as THREE from 'three';
import { HALF } from '../world/track.js';

const SHOTS = ['chase', 'side', 'front', 'roadside', 'drone', 'wheel', 'orbit'];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createCineCam(camera, car, course, blockers = []) {
  const ray = new THREE.Raycaster(), dir = new THREE.Vector3(), aim = new THREE.Vector3();
  // Anything solid between `from` and the car (its roof, middle, nose and tail)?
  function blocked(from) {
    const p = car.position;
    for (const [f, u] of [[0, 1.2], [0, 0.6], [1.6, 0.7], [-1.6, 0.7]]) {
      aim.set(p.x + Math.sin(car.rotation.y) * f, p.y + u, p.z + Math.cos(car.rotation.y) * f);
      if (solidBetween(from, aim)) return true;
    }
    return false;
  }
  // three's raycast walks every triangle of a mesh whose bounding sphere the ray meets: a
  // world chunk is one ~19k-triangle mesh, 15 ms a ray. Big meshes get a grid of their
  // triangles (6 m cells over x/z, built once per geometry), and a ray tests only the
  // cells along it.
  const CELL = 6, grids = new WeakMap(), inv = new THREE.Matrix4(), lray = new THREE.Ray(), hit = new THREE.Vector3();
  const ta = new THREE.Vector3(), tb = new THREE.Vector3(), tc = new THREE.Vector3(), la = new THREE.Vector3(), lb = new THREE.Vector3();
  const key = (ix, iz) => ix * 65536 + iz;
  function gridOf(g) {
    let G = grids.get(g);
    if (G) return G;
    const P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3, at = (k) => (I ? I.getX(k) : k), cells = new Map();
    for (let t = 0; t < n; t++) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let j = 0; j < 3; j++) { const v = at(t * 3 + j), x = P.getX(v), z = P.getZ(v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let ix = Math.floor(x0 / CELL); ix <= Math.floor(x1 / CELL); ix++) for (let iz = Math.floor(z0 / CELL); iz <= Math.floor(z1 / CELL); iz++) {
        const k = key(ix, iz); let c = cells.get(k); if (!c) cells.set(k, (c = [])); c.push(t);
      }
    }
    grids.set(g, (G = { cells, seen: new Uint32Array(n), stamp: 0, at }));
    return G;
  }
  function meshHit(o, from, to) {
    const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (n < 1500) { ray.intersectObject(o, false, hits); const r = hits.length > 0; hits.length = 0; return r; }
    inv.copy(o.matrixWorld).invert();
    la.copy(from).applyMatrix4(inv); lb.copy(to).applyMatrix4(inv);
    const len = la.distanceTo(lb); if (len < 1e-6) return false;
    lray.origin.copy(la); lray.direction.subVectors(lb, la).divideScalar(len);
    const G = gridOf(g), P = g.attributes.position, steps = Math.ceil(len / (CELL * 0.5)), stamp = ++G.stamp;
    for (let s = 0; s <= steps; s++) {
      const x = la.x + (lb.x - la.x) * (s / steps), z = la.z + (lb.z - la.z) * (s / steps);
      const c = G.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
      if (!c) continue;
      for (const t of c) {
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
  let checkT = 0, blockedFor = 0;
  // The car's bounding radius (its own frame), for keeping all of it in the picture.
  const box = new THREE.Box3(), rot0 = car.rotation.clone(), pos0 = car.position.clone();
  car.rotation.set(0, 0, 0); car.position.set(0, 0, 0); car.updateMatrixWorld(true);
  box.setFromObject(car, true);
  car.rotation.copy(rot0); car.position.copy(pos0); car.updateMatrixWorld(true);
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const R = 0.5 * Math.min(size.length(), 6), centre = new THREE.Vector3(), away = new THREE.Vector3();
  const off = new THREE.Vector3(), pos = new THREE.Vector3(), look = new THREE.Vector3(), fixed = new THREE.Vector3(), lastCar = new THREE.Vector3();
  let shot = '', t = 0, len = 0, side = 1, yaw = car.rotation.y, snap = true, orbit0 = 0;
  const cam = { fov: 50, solidBetween }; // (solidBetween: dev, checked against three's raycast)

  function cut(speed) {
    // try shots in a random order until one has a clear view (else the closest chase)
    const pick = SHOTS.filter((s) => s !== shot && (s !== 'roadside' || speed > 8)).sort(() => Math.random() - 0.5);
    for (const s of pick) { setup(s, speed); place(0); if (!blocked(pos)) return; }
    setup('chase', speed); place(0);
  }
  function setup(s, speed) {
    shot = s;
    t = 0; len = 4.5 + Math.random() * 3; side = Math.random() < 0.5 ? -1 : 1; snap = true;
    orbit0 = Math.random() * Math.PI * 2;
    if (shot === 'roadside') {
      // planted beside the road ~3 s ahead of the car, at head height
      const m = course.metresAt(car.position.x, car.position.z) + 20 + speed * 2.5;
      const p = course.at(m, side * (HALF + 2.5));
      fixed.set(p.x, course.ground(p.x, p.z).y + 1.1, p.z);
      len = 9;
    }
  }

  cam.update = (dt, speed) => {
    const p = car.position;
    if (lastCar.distanceToSquared(p) > 15 * 15) shot = ''; // teleported (reset): new shot
    lastCar.copy(p);
    t += dt;
    if (!shot || t > len) cut(speed);
    else place(dt);
    // something came between: cut (after a moment, so a passing post doesn't flicker it)
    checkT -= dt;
    if (checkT <= 0) { checkT = 0.2; blockedFor = blocked(pos) ? blockedFor + 0.2 : 0; if (blockedFor >= 0.4) { blockedFor = 0; cut(speed); } }
    // (smoothing the offset from the car, not the world position: no lag that grows with
    // speed and wobbles with the frame time)
    if (snap || shot === 'roadside') off.subVectors(pos, p);
    else off.lerp(dir.subVectors(pos, p), 1 - Math.exp(-dt * 8));
    camera.position.addVectors(p, off);
    camera.lookAt(look);
    snap = false;
  };
  // Where the current shot puts the camera (pos) and what it looks at (look).
  function place(dt) {
    const p = car.position;
    // the frame the tracking shots sit in: the car's heading, smoothed (half-life ~0.3 s)
    const h = car.rotation.y;
    yaw = snap ? h : yaw + Math.atan2(Math.sin(h - yaw), Math.cos(h - yaw)) * (1 - Math.exp(-dt * 2.3));
    const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx; // forward, left
    const at = (f, l, u, out) => out.set(p.x + fx * f + lx * l, p.y + u, p.z + fz * f + lz * l);
    switch (shot) {
      case 'chase': at(-7.5, 0, 1.25, pos); at(3, 0, 0.6, look); cam.fov = 55; break;
      case 'side': at(1.2 - t * 0.25, side * 6, 0.9, pos); at(0, 0, 0.6, look); cam.fov = 42; break;
      case 'front': at(8.5, side * 1.2, 1.0, pos); at(0, 0, 0.6, look); cam.fov = 48; break;
      case 'drone': at(-15 + t * 1.2, side * 5, 9 - t * 0.4, pos); at(6, 0, 0, look); cam.fov = 50; break;
      case 'wheel': at(-2.7, side * 1.4, 0.35, pos); at(8, side * 0.9, 0.3, look); cam.fov = 72; break;
      case 'orbit': {
        const a = orbit0 + t * 0.35 * side;
        pos.set(p.x + Math.sin(a) * 7.5, p.y + 1.6, p.z + Math.cos(a) * 7.5); at(0, 0, 0.6, look); cam.fov = 50; break;
      }
      case 'roadside': {
        pos.copy(fixed); look.set(p.x, p.y + 0.6, p.z);
        const d = pos.distanceTo(look);
        cam.fov = clamp((2 * Math.atan(5 / d) * 180) / Math.PI, 14, 60); // keeps the car a similar size: a long lens far off
        if (t > 2 && d > 70 && ((p.x - fixed.x) * fx + (p.z - fixed.z) * fz) > 0) t = len; // gone past: cut
        break;
      }
    }
    // All of the car in the picture: aimed no further than ~1 m off its middle, and no
    // closer than its bounding sphere fits the lens (close-ups, but never a cropped car).
    centre.set(p.x, p.y + mid.y, p.z);
    look.sub(centre); if (look.length() > 1) look.setLength(1); look.add(centre);
    const half = (Math.PI / 180) * cam.fov / 2 * Math.min(1, camera.aspect || 1);
    const need = (R / Math.sin(half)) * 1.08 + look.distanceTo(centre);
    away.subVectors(pos, centre);
    if (away.length() < need) pos.copy(centre).addScaledVector(away.normalize(), need);
    // never under the ground
    pos.y = Math.max(pos.y, course.ground(pos.x, pos.z).y + 0.3);
  }
  return cam;
}
