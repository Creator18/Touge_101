// Level crossings (踏切): the gates, the lamps and the bell, and now and then a train
// through. The line itself (world.js) runs only between two tunnel portals either side of
// the road, so a train is a few railcars (assets/models/train/train.glb, chained) that come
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
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toon } from './track.js';
import { carContact } from '../race/race.js';

const WIDTH = 3.0, GAP = 0.7;          // a railcar's width (the model's scaled to it), between cars
const WARN = 8, DOWN_AFTER = 2, DOWN_T = 4, UP_AFTER = 1.5; // s: bell before the train; gates
const AHEAD = 1200, BEHIND = 300;      // m: crossings kept built around you
const MARGIN = 7;                      // s: beat the train by less than this for points
const YELLOW = 0xf2c200, BLACK = 0x161616, GREY = 0x8e9092;

export function createRailway(scene, { audio } = {}) {
  const root = new THREE.Group();
  root.name = 'railway';
  scene.add(root);
  // The railcar, once loaded: facing +z, wheels on y = 0, WIDTH wide.
  let proto = null, LEN = 9;
  new GLTFLoader().load('./assets/models/train/train.glb', (g) => {
    const inner = g.scene, box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const s = WIDTH / size.z;
    inner.position.set(-c.x, -box.min.y, -c.z);
    inner.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      o.material = toon({ map: m.map ?? null, color: m.color ?? 0xffffff });
      o.castShadow = true;
    });
    const holder = new THREE.Group();
    holder.add(inner); holder.scale.setScalar(s); holder.rotation.y = Math.PI / 2;
    proto = new THREE.Group(); proto.add(holder);
    LEN = size.x * s;
  });

  const mat = (c, extra) => toon({ color: c, ...extra });
  const M = { yellow: mat(YELLOW), black: mat(BLACK), grey: mat(GREY), white: mat(0xf2f0ea) };
  const lampOff = () => mat(0x3a0d08, { emissive: 0x000000 });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };

  // One side's gear: in a frame with x toward the road's middle, y up, z along the road.
  // A striped post, the crossbuck, two lamps each way, the gate box and its striped arm.
  function gear(reach) {
    const g = new THREE.Group(), lamps = [lampOff(), lampOff()];
    for (let k = 0; k < 7; k++) g.add(box(0.14, 0.42, 0.14, k % 2 ? M.black : M.yellow, 0, 0.21 + k * 0.42, 0));
    for (const a of [0.6, -0.6]) { const b = box(1.2, 0.16, 0.04, M.yellow, 0, 3.25, 0); b.rotation.z = a; g.add(b); } // the ✕, facing both ways
    g.add(box(0.9, 0.08, 0.06, M.black, 0, 2.55, 0));
    for (const k of [0, 1]) { // two red lamps side by side, lit both ways, taking turns
      const x = k ? 0.3 : -0.3, l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), lamps[k]);
      l.rotation.x = Math.PI / 2; l.position.set(x, 2.55, 0); g.add(l);
      for (const z of [-0.08, 0.08]) g.add(box(0.36, 0.05, 0.14, M.black, x, 2.72, z)); // (the hoods)
    }
    g.add(box(0.42, 1.1, 0.5, M.grey, -0.35, 0.55, 0)); // the gate machine
    const hinge = new THREE.Group();
    hinge.position.set(-0.35, 1.0, 0);
    for (let x = 0.2; x < reach; x += 0.6) hinge.add(box(Math.min(0.6, reach - x), 0.09, 0.07, Math.round(x / 0.6) % 2 ? M.black : M.yellow, x + 0.3, 0, 0.3));
    g.add(hinge);
    return { g, hinge, lamps };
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
    st.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    for (const G of st.sides) G.lamps.forEach((m) => m.dispose());
    if (st.train) for (const c of st.train.cars) root.remove(c.obj);
  }

  // Lay on a train to reach the road `eta` s from now.
  function schedule(st, eta) {
    const s = st.s, dir = rnd() < 0.5 ? 1 : -1, v = 21 + rnd() * 9, n = 2 + Math.floor(rnd() * 3);
    const T = clock + Math.max(3, eta + (rnd() * 3.2 - 1.0)); // the front over the road's middle
    const startU = -dir * (s.P + 12);
    st.train = { dir, v, n, t0: T - (s.P + 12) / v, startU, cars: [] };
    for (let k = 0; k < n; k++) {
      const obj = proto.clone();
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
    const vel = driver.state.vel;
    for (const st of live.values()) {
      const s = st.s, dx = p.x - s.x, dz = p.z - s.z;
      const a = dx * s.tx + dz * s.tz, q = dx * s.nx + dz * s.nz; // you: along the road from the line, across (along the line)
      const vAlong = vel.x * s.tx + vel.y * s.tz;
      // coming up to it (and nothing laid on yet): perhaps a train
      const toGo = -a * Math.sign(vAlong || 1);
      if (st.phase === 'idle' && proto && !st.decided && toGo > 160 && toGo < 420 && Math.abs(vAlong) > 8 && Math.abs(q) < s.half + 3) {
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
      for (const G of st.sides) G.lamps.forEach((l, k) => l.emissive.setHex(ringing && k === on ? 0xff2a10 : 0x000000));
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
    if (best && !best.train && proto) schedule(best, eta);
    return best?.s.m;
  }

  return { update, clear, force, get lastHit() { return lastHit; }, get holds() { return holds; }, group: root };
}
