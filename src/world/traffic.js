import * as THREE from 'three';
import { MODELS, loadCar, applyConfig, defaultConfigFor, setBrakeLights } from '../cars/cars.js';
import { carContact } from '../race/race.js';

// Traffic on the coast road. Japan keeps left: the left lane (lane +, world.js) runs
// toward increasing metres, the right lane (lane −) the other way. So driving forward
// you catch up with cars ahead of you in your lane, and meet cars coming at you in the
// other one.
//
//   const traffic = createTraffic(scene, { audio, camera, onWarn });
//   traffic.density = 'medium';          // 'off' | 'low' | 'medium' | 'high'
//   await traffic.prepare();             // loads the cars for that density (~0.1 s each)
//   traffic.update(dt, { course, player: { car, driver }, on });
//   traffic.cars                         // the ones on the road (for wake, blob, ink boil)
//   traffic.clear()                      // all off the road (a new road, a race)
//
// The cars are the game's own models in everyday paint, loaded once into a pool and
// reused. Each one drives itself along the road: it keeps to its lane, slows for the
// bends ahead (a few m/s² across at most) and for whatever is in its lane ahead (another
// car, or you), and gets back up to its own cruising speed. Hit one hard and it stops
// driving: it slides off the impact like any loose car and scrubs to a stop.
//
// A car comes into view 320–480 m up the road and leaves once it's well behind you; on
// the way, at WARN_M, `onWarn` hears about it: { kind: 'ahead' | 'oncoming', side:
// 'LEFT' | 'RIGHT', dist } and then, while it closes, the distance (`onWarn` with the
// same car's object each frame until it's close).

export const DENSITIES = ['off', 'low', 'medium', 'high'];
const LEVELS = {
  off: { max: 0, every: Infinity },
  low: { max: 3, every: 9 },     // at most this many on the road; a new one every ~`every` s
  medium: { max: 6, every: 4.5 },
  high: { max: 10, every: 2 },
};
const SPAWN_NEAR = 320, SPAWN_FAR = 480; // m up the road
const GONE_BEHIND = 160, GONE_AHEAD = 720;
const WARN_M = 260, WARN_CLOSE = 35, WARN_FOR = 4.5;
const LANE = 2.2;
const LAT_A = 2.6;    // m/s² across: how hard they take a bend
const BRAKE_A = 3.5;  // m/s²: how hard they plan to slow for one
const DS = 2;         // world.js samples the centre line every 2 m
const WRECK_HIT = 2.2; // m/s closing: harder than this and the car's knocked out of its driving

// Everyday paint: white, silver, black, gunmetal, navy, pearl, red, kei yellow, green,
// sky blue, champagne, orange.
const PAINTS = ['#f1f0ec', '#c4c8cd', '#16181c', '#4c5058', '#1d3566', '#e6e2d6', '#b5121b', '#e8c11c', '#2d5f38', '#7fb0d4', '#cdbf9c', '#d9581e'];
const RIMS = ['#c9ccd2', '#2a2c30', '#8a8d91'];

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createTraffic(scene, { audio, camera, onWarn } = {}) {
  const group = new THREE.Group();
  group.name = 'traffic';
  scene.add(group);
  let lastHit = 0;
  const pool = [];     // loaded cars not on the road
  const live = [];     // { car, st, ... } on the road
  let loaded = 0, loading = null;
  let density = 'off';
  let spawnT = 0, dir = 1, lastM = null;
  const voice = audio?.voice?.() ?? null; // the nearest car's engine, as it goes by
  let warned = null, warnT = 0; // the car the warning's about, and how long it's been up

  // The pool: one car per slot the density allows, models shuffled. Every third slot is
  // a Carry van or truck (the everyday kei work vehicles, so the commonest on the road).
  const KEI = ['suzuki-carry-van', 'suzuki-carry-truck'];
  const order = MODELS.map((m) => m.id).filter((id) => !KEI.includes(id)).sort(() => Math.random() - 0.5);
  async function loadOne() {
    const k = loaded++;
    const id = k % 3 === 0 ? KEI[(k / 3) % 2] : order[k % order.length];
    const car = await loadCar(id, { ...defaultConfigFor(id), paint: pick(PAINTS), rims: pick(RIMS) });
    car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    car.rotation.order = 'YXZ';
    car.visible = false;
    group.add(car);
    // what the contact, sound, wake and blob read off a car (like the online rival's)
    const st = {
      heading: 0, vel: new THREE.Vector2(), speed: 0, yaw: 0, mass: 1350, yawInertia: 2000,
      rpm: 900, redline: 7000, gear: 3, input: { throttle: 0.25 }, marks: [0, 0, 0, 0], surfaces: [], braking: 0,
    };
    car.userData.driver = { state: st };
    pool.push(car);
  }
  function prepare() {
    const want = LEVELS[density].max;
    loading ??= (async () => { while (loaded < want) await loadOne(); loading = null; })();
    return loading;
  }

  // ---- the road, read smoothly (world.js answers per 2 m sample) ----
  function poseAt(course, m, lane) {
    const i = Math.floor(m / DS), t = m / DS - i;
    const a = course.at(i * DS, lane), b = course.at((i + 1) * DS, lane);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: a.heading + wrapA(b.heading - a.heading) * t };
  }
  // How much the road turns per metre around m (rad/m).
  const bendAt = (course, m) => Math.abs(wrapA(course.at(m + 8, 0).heading - course.at(m - 8, 0).heading)) / 16;
  // Where a point is on the road: metres along and metres left of the centre line.
  function where(course, look, x, z) {
    const m = look.metresAt(x, z), c = course.at(m, 0);
    return { m, lat: (x - c.x) * Math.cos(c.heading) - (z - c.z) * Math.sin(c.heading) };
  }

  function spawn(course, playerM) {
    if (!pool.length) return;
    // Which lane: coming at you, or going your way (slower, to catch).
    const oncoming = Math.random() < 0.55;
    const lane = oncoming ? -dir : dir; // +1 runs toward increasing metres
    const m = playerM + dir * (SPAWN_NEAR + Math.random() * (SPAWN_FAR - SPAWN_NEAR));
    // room in that lane
    if (live.some((e) => e.lane === lane && Math.abs(e.m - m) < 60)) return;
    const car = pool.pop();
    applyConfig(car, { ...car.userData.config, paint: pick(PAINTS), rims: pick(RIMS) }); // fresh paint each time it comes round
    const e = {
      car, st: car.userData.driver.state, lane, m,
      off: lane * LANE + (Math.random() - 0.5) * 0.35, // where in its lane it keeps
      cruise: (oncoming ? 50 + Math.random() * 22 : 42 + Math.random() * 18) / 3.6,
      v: 0, wreck: false, still: 0, look: course.forCar(), warned: false, spin: 0,
      wheelR: 0.32,
    };
    e.v = e.cruise * 0.85;
    car.visible = true;
    car.userData.fxLast = null;
    place(course, e, 0);
    live.push(e);
  }
  function drop(e) {
    e.car.visible = false;
    setBrakeLights(e.car, 0, 1);
    live.splice(live.indexOf(e), 1);
    pool.push(e.car);
    if (warned === e) warned = null;
  }
  function clear() { while (live.length) drop(live[0]); warned = null; onWarn?.(null); lastM = null; }

  // Driving: along its lane at e.v, posed on the road.
  function place(course, e, dt) {
    const p = poseAt(course, e.m, e.off);
    const h = wrapA(p.heading + (e.lane < 0 ? Math.PI : 0));
    const st = e.st, c = e.car;
    st.yaw = dt > 0 ? wrapA(h - st.heading) / dt : 0;
    st.heading = h;
    st.vel.set(Math.sin(h) * e.v, Math.cos(h) * e.v);
    st.speed = e.v;
    c.position.x = p.x; c.position.z = p.z;
    pose(course, e, dt);
    // front wheels turned into the bend
    const steer = THREE.MathUtils.clamp(st.yaw / Math.max(1, e.v) * 2.6, -0.5, 0.5);
    c.userData.frontPivots?.forEach((f) => { f.rotation.y = steer; });
  }
  function pose(course, e, dt) {
    const c = e.car, h = e.st.heading;
    const g = course.ground(c.position.x, c.position.z);
    const fx = Math.sin(h), fz = Math.cos(h);
    c.position.y = g.y;
    c.rotation.set(-Math.atan(g.gx * fx + g.gz * fz), h, Math.atan(g.gx * fz - g.gz * fx));
    e.spin += (e.st.vel.length() / e.wheelR) * dt;
  }

  // How fast this car wants to go: its cruise, the bends ahead, what's in its lane.
  function targetSpeed(course, e, others, player, pp) {
    let want = e.cruise;
    // bends: slow enough for each one ahead, braking gently from here
    for (let d = 0; d <= 70; d += 10) {
      const k = bendAt(course, e.m + e.lane * d);
      const vb = Math.sqrt(LAT_A / Math.max(k, 1e-4));
      want = Math.min(want, Math.sqrt(vb * vb + 2 * BRAKE_A * d));
    }
    // the nearest thing in its lane ahead (other traffic, a wreck, or you)
    let gap = Infinity, theirV = 0;
    const consider = (m, lat, v, len) => {
      const ahead = (m - e.m) * e.lane;
      if (ahead <= 0 || ahead > 90) return;
      if (Math.abs(lat - e.off) > 1.9) return; // not in its way
      const g = ahead - len;
      if (g < gap) { gap = g; theirV = v; }
    };
    for (const o of others) if (o !== e) consider(o.m, o.lat ?? o.off, o.wreck ? 0 : o.v * (o.lane === e.lane ? 1 : -1), 4.5);
    if (pp) {
      // your speed along its way (coming at it: negative, so it stops for you)
      const fx = Math.sin(e.st.heading), fz = Math.cos(e.st.heading);
      const pv = player.driver.state.vel.x * fx + player.driver.state.vel.y * fz;
      consider(pp.m, pp.lat, pv, 4.5);
    }
    if (gap < Infinity) {
      const safe = 7 + e.v * 1.2;
      const vf = Math.max(0, theirV) + (gap - safe) * 0.6;
      want = Math.min(want, Math.max(0, vf));
      if (gap < 4) want = 0;
    }
    return want;
  }

  // Knocked loose: it slides on with what the hit gave it, scrubbing off speed and spin.
  function slide(course, e, dt) {
    const st = e.st, c = e.car;
    c.position.x += st.vel.x * dt; c.position.z += st.vel.y * dt;
    st.heading = wrapA(st.heading + st.yaw * dt);
    const v = st.vel.length();
    if (v > 0) st.vel.multiplyScalar(Math.max(0, v - 7 * dt) / v);
    st.yaw *= Math.exp(-2.5 * dt);
    const hit = e.look.collide(c.position.x, c.position.z);
    if (hit && hit.pen > 0) {
      c.position.x += hit.nx * hit.pen; c.position.z += hit.nz * hit.pen;
      const vn = st.vel.x * hit.nx + st.vel.y * hit.nz;
      if (vn < 0) { st.vel.x -= 1.4 * vn * hit.nx; st.vel.y -= 1.4 * vn * hit.nz; st.yaw *= 0.6; }
    }
    pose(course, e, dt);
    const w = where(course, e.look, c.position.x, c.position.z);
    e.m = w.m; e.lat = w.lat;
    e.v = v;
    e.still = v < 0.3 ? e.still + dt : 0;
  }
  // Back on the road after a nudge that didn't knock it out: on in its lane from where it is.
  function rejoin(course, e) {
    const c = e.car, w = where(course, e.look, c.position.x, c.position.z);
    e.m = w.m;
    e.off += THREE.MathUtils.clamp(w.lat - e.off, -0.6, 0.6);
    e.off = THREE.MathUtils.clamp(e.off, e.lane * LANE - 1, e.lane * LANE + 1);
    const fx = Math.sin(e.st.heading), fz = Math.cos(e.st.heading);
    e.v = Math.max(0, e.st.vel.x * fx + e.st.vel.y * fz);
  }

  const camDir = new THREE.Vector3(), camRight = new THREE.Vector3(), rel = new THREE.Vector3();
  function update(dt, { course, player, on }) {
    lastHit = 0;
    if (!course || !on || density === 'off' || !course.endless) {
      if (live.length) clear();
      voice?.update(dt, { rpm: 0, input: {}, vel: null }, { gain: 0 });
      return;
    }
    const pc = player.car.position;
    const playerM = course.metresAt(pc.x, pc.z);
    // Which way you're going along the road (held while you're slow).
    if (lastM !== null && Math.abs(playerM - lastM) > 0.05 && player.driver.state.vel.length() > 2) dir = Math.sign(playerM - lastM);
    if (lastM !== null && Math.abs(playerM - lastM) > 200) clear(); // put somewhere else on the road
    lastM = playerM;
    const pp = where(course, { metresAt: () => playerM }, pc.x, pc.z);

    // New cars up the road.
    const L = LEVELS[density];
    spawnT -= dt;
    if (spawnT <= 0) {
      if (live.length < L.max) spawn(course, playerM);
      spawnT = L.every * (0.5 + Math.random());
    }

    // Drive them.
    for (const e of [...live]) {
      const behind = (playerM - e.m) * dir, ahead = -behind;
      if (behind > GONE_BEHIND || ahead > GONE_AHEAD) { drop(e); continue; }
      if (e.wreck) { slide(course, e, dt); if (e.still > 6 && pc.distanceTo(e.car.position) > 70) drop(e); continue; }
      const want = targetSpeed(course, e, live, player, pp);
      const a = THREE.MathUtils.clamp((want - e.v) * 1.2, -8, 2.2);
      e.v = Math.max(0, e.v + a * dt);
      e.m += e.lane * e.v * dt;
      e.lat = e.off;
      place(course, e, dt);
      setBrakeLights(e.car, a < -0.8 || e.v < 0.5 ? Math.min(1, -a / 4 + 0.3) : 0, dt);
    }

    // Contact: with you, and with each other.
    const me = { car: player.car, driver: player.driver };
    lastHit = 0;
    for (const e of live) {
      if (pc.distanceToSquared(e.car.position) > 49) continue;
      const hit = carContact(me, { car: e.car, driver: { state: e.st } });
      lastHit = Math.max(lastHit, hit);
      if (hit > 0.3) audio?.thud?.(Math.min(12, hit), 0);
      if (hit > WRECK_HIT) e.wreck = true;
      else if (hit > 0 && !e.wreck) rejoin(course, e);
    }
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const A = live[i], B = live[j];
      if (!A.wreck && !B.wreck) continue; // driving cars keep their distance themselves
      if (A.car.position.distanceToSquared(B.car.position) > 49) continue;
      const hit = carContact({ car: A.car, driver: { state: A.st } }, { car: B.car, driver: { state: B.st } });
      if (hit > WRECK_HIT) A.wreck = B.wreck = true;
      else if (hit > 0) for (const e of [A, B]) if (!e.wreck) rejoin(course, e);
    }
    for (const e of live) e.car.userData.wheels?.forEach((w) => { w.rotation.x = e.spin; });

    // The warning: the nearest car up the road that hasn't been called yet.
    let next = null, nextD = Infinity;
    for (const e of live) {
      if (e.wreck) continue;
      const d = (e.m - playerM) * dir;
      if (!e.warned && d > WARN_CLOSE && d < WARN_M && d < nextD) { next = e; nextD = d; }
    }
    // (one at a time: the current call stays up until that car's close, or for WARN_FOR s)
    if (next && !warned) { next.warned = true; warned = next; warnT = 0; }
    if (warned) {
      const d = (warned.m - playerM) * dir;
      warnT += dt;
      if (d < WARN_CLOSE || warnT > WARN_FOR || warned.wreck || !live.includes(warned)) { warned = null; onWarn?.(null); }
      else onWarn?.({ id: warned, kind: warned.lane === dir ? 'ahead' : 'oncoming', side: warned.lane * dir > 0 ? 'LEFT' : 'RIGHT', dist: d });
    }

    // The nearest car's engine, from where it is.
    if (voice && camera) {
      let near = null, nd = Infinity;
      for (const e of live) { const d = e.car.position.distanceTo(pc); if (d < nd) { nd = d; near = e; } }
      if (near) {
        const cam = camera();
        rel.copy(near.car.position).sub(cam.position);
        cam.getWorldDirection(camDir);
        camRight.crossVectors(camDir, cam.up).normalize();
        const st = near.st;
        st.rpm = 1100 + near.v * 95; // third gear, cruising
        st.input.throttle = near.wreck ? 0 : 0.3;
        const dist = rel.length();
        voice.update(dt, st, { gain: 0.7 * Math.max(0, 1 - dist / 70) ** 1.6, pan: THREE.MathUtils.clamp(rel.dot(camRight) / Math.max(4, dist), -0.8, 0.8) });
      } else voice.update(dt, { rpm: 0, input: {}, vel: null }, { gain: 0 });
    }
  }

  return {
    group,
    update, prepare, clear,
    get cars() { return live.map((e) => e.car); },
    get lastHit() { return lastHit; }, // (this frame's touch with you, m/s closing: points.js)
    get density() { return density; },
    set density(d) { density = DENSITIES.includes(d) ? d : 'off'; if (LEVELS[density].max < live.length) while (live.length > LEVELS[density].max) drop(live[live.length - 1]); },
    // Dev: what's on the road.
    get live() { return live; },
  };
}

// The warning pop-up: a slanted card from the left with the lane and the distance.
export function createTrafficHud() {
  const el = document.createElement('div');
  el.id = 'trafficwarn';
  el.innerHTML = `<div class="tw-burst"></div><div class="tw-sign"><b>!</b></div><div class="tw-text"><div class="tw-head"></div><div class="tw-sub"><small></small><span></span></div></div>`;
  document.body.appendChild(el);
  const head = el.querySelector('.tw-head'), lane = el.querySelector('.tw-sub small'), dist = el.querySelector('.tw-sub span');
  let shown = null, outT = 0;
  return {
    show(w) {
      if (!w) {
        if (shown) { shown = null; el.classList.remove('on'); el.classList.add('out'); clearTimeout(outT); outT = setTimeout(() => el.classList.remove('out'), 400); }
        return;
      }
      if (shown !== w.id) {
        shown = w.id;
        clearTimeout(outT);
        el.classList.remove('out', 'on');
        el.classList.toggle('oncoming', w.kind === 'oncoming');
        void el.offsetWidth; // (restart the slam-in)
        el.classList.add('on');
        head.textContent = w.kind === 'oncoming' ? 'ONCOMING!' : 'TRAFFIC AHEAD';
        lane.textContent = `${w.side} LANE${w.kind === 'oncoming' ? ' · COMING AT YOU' : ' · YOUR WAY'}`;
      }
      dist.textContent = `${Math.round(w.dist / 5) * 5} M`;
    },
  };
}
