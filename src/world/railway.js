// Level crossings (踏切): the gates, the lamps and the bell, and now and then a train
// through. The line itself (world.js) runs only between two tunnel portals either side of
// the road, so a train is one or two railcars (train.js) that come
// out of one tunnel, over the road and into the other.
//
// A train is laid on when you come up to a crossing: timed to reach the road about when you
// would at the speed you're doing, give or take a second or two. The lamps flash and the
// bell rings 8 s before it gets there; the gates come down over the left lane each way
// (traffic waits at the stop line). Over the rails ahead of it: points, the closer the
// more. Into it: it's a train (40 t a car), you lose.
//
//   const rail = createRailway(scene, { audio });
//   rail.update(dt, { course, car, driver }) → events (points.award arguments)
//   rail.lastHit (m/s, this frame's hit, for points.js), rail.holds (traffic.js)
//   rail.clear()
import * as THREE from 'three';
import { toon } from './track.js';
import { carContact } from '../race/race.js';
import { Solid } from './solid.js';
import { gear as gearShapes } from './crossing.js';
import { createTrain, LEN, WIDTH } from './train.js';

const GAP = 0.0;                       // between cars (LEN is over the couplers)
const WARN = 8, DOWN_AFTER = 2, DOWN_T = 4, UP_AFTER = 1.5; // s: bell before the train; gates
const AHEAD = 1200, BEHIND = 300;      // m: crossings kept built around you
const MARGIN = 7;                      // s: beat the train by less than this for points

export function createRailway(scene, { audio } = {}) {
  const root = new THREE.Group();
  root.name = 'railway';
  scene.add(root);
  const cars = createTrain({ toon });

  // One side's gear (crossing.js), in a frame with x toward the road's middle, y up, z along the road. Its two lamps take turns, each
  // lit both ways; those on the arm go with them; their light lies red on the road.
  const paint = toon({ vertexColors: true });
  const glowMat = () => { const m = new THREE.MeshBasicMaterial({ color: 0x3a0d08 }); m.userData.outlineParameters = { visible: false }; return m; };
  const redPool = () => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.outlineParameters = { visible: false }; return m; };
  const poolGeo = (() => { const P = [], K = [], n = 14; for (let k = 0; k < n; k++) for (const [r, a] of [[0, 0], [1, k], [1, k + 1]]) { const t = (a / n) * Math.PI * 2; P.push(Math.cos(t) * r * 3.4, 0, -Math.sin(t) * r * 4.2); K.push(...(r ? [0, 0, 0] : [0.5, 0.05, 0.03])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g; })();
  let shapes = null;
  function gear(reach) {
    shapes ??= gearShapes(Solid, reach);
    const G = new THREE.Group(), lamps = [glowMat(), glowMat()], mesh = (B) => { const q = B.geometry(); q.deleteAttribute('anchor'); const m = new THREE.Mesh(q, paint); m.castShadow = m.receiveShadow = true; return m; };
    G.add(mesh(shapes.body));
    for (const [x, y, z, dir, k] of shapes.lamps) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.155, 12), lamps[k]); l.position.set(x, y, z); if (dir < 0) l.rotation.y = Math.PI; G.add(l); }
    const hinge = new THREE.Group(); hinge.position.set(...shapes.hinge); hinge.add(mesh(shapes.arm));
    shapes.armLamps.forEach((x, k) => { for (const dir of [1, -1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), lamps[k]); l.position.set(x, 0.07, dir * 0.052); if (dir < 0) l.rotation.y = Math.PI; hinge.add(l); } });
    G.add(hinge);
    const pool = new THREE.Mesh(poolGeo, redPool()); pool.position.set(2.2, 0.06, 0); pool.renderOrder = 0.9; G.add(pool);
    return { g: G, hinge, lamps, pool };
  }

  const live = new Map(); // crossing m → state
  let lastHit = 0, holds = [], clock = 0;
  const rnd = Math.random;

  function build(course, s) {
    const g = new THREE.Group(), sides = [];
    // forward traffic (up the road) keeps to the sea side, so its gate stands there, before
    // the line; the other way's on the mountain side, past it
    for (const sd of [1, -1]) {
      const off = sd * (s.half + 0.9), along = -sd * 5.5;
      const x = s.x + s.nx * off + s.tx * along, z = s.z + s.nz * off + s.tz * along;
      const G = gear(s.half + 0.3);
      // frame: x toward the middle (−sd n), z along the road
      const ax = new THREE.Vector3(-sd * s.nx, 0, -sd * s.nz), up = new THREE.Vector3(0, 1, 0), az = new THREE.Vector3().crossVectors(ax, up);
      G.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, up, az));
      G.g.position.set(x, course.elevation(z), z);
      g.add(G.g);
      sides.push(G);
    }
    root.add(g);
    return { s, g, sides, train: null, warnAt: Infinity, phase: 'idle', decided: false, prevA: null, blink: 0, bellT: 0, gate: 0, scored: false };
  }
  function drop(st) {
    root.remove(st.g);
    st.g.traverse((o) => { if (o.isMesh && o.geometry !== poolGeo) o.geometry.dispose(); });
    for (const G of st.sides) { G.lamps.forEach((m) => m.dispose()); G.pool.material.dispose(); }
    if (st.train) for (const c of st.train.cars) root.remove(c.obj);
  }

  // Lay on a train to reach the road `eta` s from now.
  function schedule(st, eta) {
    const s = st.s, dir = rnd() < 0.5 ? 1 : -1, v = 21 + rnd() * 9, n = [1, 1, 2, 2, 2, 3][Math.floor(rnd() * 6)], livery = Math.abs(Math.round(s.m / 7)) % cars.liveries;
    const T = clock + Math.max(3, eta + (rnd() * 3.2 - 1.0)); // the front over the road's middle
    const startU = -dir * (s.P + 12);
    st.train = { dir, v, n, t0: T - (s.P + 12) / v, startU, cars: [] };
    for (let k = 0; k < n; k++) {
      const obj = cars.car(livery);
      cars.lead(obj, n === 1 ? 1 : k === 0 ? 1 : k === n - 1 ? 2 : 0);
      obj.visible = false;
      root.add(obj);
      st.train.cars.push({ obj, proxies: [-1, 0, 1].map(() => ({ car: Object.assign(new THREE.Object3D(), { userData: { footprint: { l: LEN / 6, w: WIDTH / 2 } } }), driver: { state: { mass: 40000, yawInertia: 4e6, vel: new THREE.Vector2(), yaw: 0, heading: 0 } } })) });
    }
    st.warnAt = Math.max(clock, T - WARN);
    st.phase = 'set';
  }
  // The train's front, m along the line from the road's middle (+: the sea side).
  const front = (tr) => tr.startU + tr.dir * tr.v * Math.max(0, clock - tr.t0);

  function update(dt, { course, car, driver }) {
    clock += dt;
    lastHit = 0;
    const events = [];
    const p = car.position, mNow = course.metresAt(p.x, p.z);
    // crossings about: build the near ones, drop the far
    const want = new Set();
    for (const s of course.crossings(mNow - BEHIND, mNow + AHEAD)) {
      want.add(s.m);
      if (!live.has(s.m)) live.set(s.m, build(course, s));
    }
    for (const [m, st] of live) if (!want.has(m) && !st.train) { drop(st); live.delete(m); }
    holds = [];
    cars.night(course.climate?.lamps ?? 0);
    const vel = driver.state.vel;
    for (const st of live.values()) {
      const s = st.s, dx = p.x - s.x, dz = p.z - s.z;
      const a = dx * s.tx + dz * s.tz, q = dx * s.nx + dz * s.nz; // you: along the road from the line, across (along the line)
      const vAlong = vel.x * s.tx + vel.y * s.tz;
      // coming up to it (and nothing laid on yet): perhaps a train
      const toGo = -a * Math.sign(vAlong || 1);
      if (st.phase === 'idle' && !st.decided && toGo > 160 && toGo < 420 && Math.abs(vAlong) > 8 && Math.abs(q) < s.half + 3) {
        st.decided = true;
        if (rnd() < 0.7) schedule(st, toGo / Math.abs(vAlong));
      }
      if (Math.abs(a) > 700) st.decided = false; // (well away again: the next pass may get one)

      const tr = st.train;
      const warn = tr && clock >= st.warnAt;
      // gates: down DOWN_AFTER s into the warning, up UP_AFTER s after the tail clears the road
      let cleared = false;
      if (tr) {
        const tail = front(tr) - tr.dir * tr.n * (LEN + GAP);
        cleared = tr.dir * tail > s.half + 1;
        if (cleared) st.clearT ??= clock; else st.clearT = null;
        const goDown = warn && !(cleared && clock - st.clearT > UP_AFTER);
        st.gate = THREE.MathUtils.clamp(st.gate + (goDown && clock > st.warnAt + DOWN_AFTER ? dt / DOWN_T : -dt / 3), 0, 1);
        if (goDown) holds.push(s.m);
        // gone into the far tunnel: done
        if (tr.dir * tail > s.P + 12 && st.gate === 0) {
          for (const c of tr.cars) root.remove(c.obj);
          st.train = null; st.phase = 'idle'; st.warnAt = Infinity; st.scored = false;
        }
      } else st.gate = Math.max(0, st.gate - dt / 3);
      for (const G of st.sides) G.hinge.rotation.z = (1 - st.gate) * 1.45;
      // lamps: alternating, about once a second each; the bell twice a second
      const ringing = tr && warn && !(cleared && clock - st.clearT > UP_AFTER);
      st.blink += dt;
      const on = Math.floor(st.blink * 2.2) % 2;
      for (const G of st.sides) G.lamps.forEach((l, k) => l.color.setHex(ringing && k === on ? 0xff2416 : 0x3a0d08));
      const night = course.climate?.lamps ?? 0; for (const G of st.sides) { G.pool.visible = ringing && night > 0.05; G.pool.material.color.setScalar(night * (on ? 0.9 : 0.55)); }
      const dist = Math.hypot(dx, dz);
      if (ringing && (st.bellT -= dt) <= 0) { st.bellT = 0.42; audio?.bell?.(Math.min(1, 40 / (dist + 10)), 0); }

      if (!tr) { st.prevA = a; continue; }
      // the cars: along the line from the front back; hidden past the far end wall of a tunnel
      const f = front(tr), yaw = Math.atan2(s.nx * tr.dir, s.nz * tr.dir);
      let near = Infinity;
      tr.cars.forEach((c, k) => {
        const u = f - tr.dir * (k * (LEN + GAP) + LEN / 2);
        const x = s.x + s.nx * u, z = s.z + s.nz * u;
        c.obj.position.set(x, s.y(x, z), z);
        c.obj.rotation.y = yaw;
        c.obj.visible = Math.abs(u) - LEN / 2 < s.P + 10.3 && clock >= tr.t0;
        near = Math.min(near, Math.hypot(p.x - x, p.z - z));
        // hit it: a box a third of the car long, three to a car
        if (!c.obj.visible || Math.abs(u - q) > LEN) return;
        c.proxies.forEach((px, j) => {
          const uu = u + (j - 1) * LEN / 3;
          px.car.position.set(s.x + s.nx * uu, 0, s.z + s.nz * uu);
          const st2 = px.driver.state;
          st2.heading = yaw; st2.vel.set(s.nx * tr.dir * tr.v, s.nz * tr.dir * tr.v); st2.yaw = 0;
          const hit = carContact({ car, driver }, px);
          if (hit > 0) { lastHit = Math.max(lastHit, hit); if (hit > 0.3) audio?.thud?.(Math.min(14, hit), 0); }
        });
      });
      if (near < 200) audio?.rumble?.(Math.min(1, 25 / (near + 5)));
      // over the line ahead of it: how long before it would have been where you crossed
      if (st.prevA !== null && Math.sign(st.prevA) !== Math.sign(a) && a !== 0 && Math.abs(q) < s.half + 2 && warn && !st.scored) {
        const ahead = tr.dir * (q - f); // m the front still had to go to you
        const tm = ahead / tr.v + Math.max(0, tr.t0 - clock);
        if (ahead > 0 && tm < MARGIN) {
          st.scored = true;
          events.push([tm < 1.2 ? 'CLOSE SHAVE' : 'BEAT THE TRAIN', 300 + 2700 * (1 - tm / MARGIN) ** 2, tm < 1.2]);
        }
      }
      st.prevA = a;
    }
    if (![...live.values()].some((st) => st.train)) audio?.rumble?.(0);
    return events;
  }

  function clear() {
    for (const st of live.values()) drop(st);
    live.clear();
    audio?.rumble?.(0);
  }

  // Dev: a train at the built crossing nearest `m` (metres along the road), over the road in `eta` s.
  function force(m, eta = 10) {
    let best = null;
    for (const st of live.values()) if (!best || Math.abs(st.s.m - m) < Math.abs(best.s.m - m)) best = st;
    if (best && !best.train) schedule(best, eta);
    return best?.s.m;
  }

  return { update, clear, force, get lastHit() { return lastHit; }, get holds() { return holds; }, group: root };
}
