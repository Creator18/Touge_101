import * as THREE from 'three';
import { MODELS, loadCar, applyConfig, defaultConfigFor, setBrakeLights, headLamps, tailPoints } from '../cars/cars.js';
import { carContact } from '../race/race.js';
import { solve, WALLS } from '../driving/hit.js';
import { buildSpec } from '../driving/specs.js';
import { createJunctions } from './junction.js';
import { createFlow, FLOW } from './flow.js';
import { parkedCars } from './parked.js';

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
  off: { max: 0, every: Infinity, wide: 0, full: 0 },
  low: { max: 3, every: 9, wide: 12, full: 7 },     // at most this many on the road; a new one every ~`every` s
  medium: { max: 6, every: 4.5, wide: 24, full: 11 }, // wide: how many within sight on a road of several lanes (flow.js); full: whole cars for the ones close by
  high: { max: 10, every: 2, wide: 40, full: 15 },
};
const SPAWN_NEAR = 320, SPAWN_FAR = 480; // m up the road
const GONE_BEHIND = 160, GONE_AHEAD = 720;
const WARN_M = 260, WARN_CLOSE = 35, WARN_FOR = 4.5;
const LANE = 2.2;
const LAT_A = 2.6;    // m/s² across: how hard they take a bend
const BRAKE_A = 3.5;  // m/s²: how hard they plan to slow for one
const DS = 2;         // world.js samples the centre line every 2 m
const WHOLE = 140, PLAIN = 170; // m: nearer than this a car is the whole model; further than that, on a wide road, a stand-in (parked.js) that costs next to nothing
const WRECK_HIT = 2.2; // m/s closing: harder than this and the car's knocked out of its driving

// Everyday paint: white, silver, black, gunmetal, navy, pearl, red, kei yellow, green,
// sky blue, champagne, orange.
const PAINTS = ['#f1f0ec', '#c4c8cd', '#16181c', '#4c5058', '#1d3566', '#e6e2d6', '#b5121b', '#e8c11c', '#2d5f38', '#7fb0d4', '#cdbf9c', '#d9581e'];
const RIMS = ['#c9ccd2', '#2a2c30', '#8a8d91'];

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// A car's outline (cars.js outline) as points to test against the barriers, car frame
// [forward, left]: the four corners and the middle of each side.
const footPts = (fp) => {
  const f = fp.front + fp.oz, r = fp.rear + fp.oz, l = fp.left + fp.ox, rt = fp.right + fp.ox, m = (f + r) / 2;
  return (fp.pts ??= [[f, l], [f, rt], [r, l], [r, rt], [m, l], [m, rt]]);
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createTraffic(scene, { audio, camera, onWarn } = {}) {
  const group = new THREE.Group();
  group.name = 'traffic';
  scene.add(group);
  let lastHit = 0;
  const J = createJunctions({ LANE }); let sideT = 0; // (crossroads: junction.js; when the next car comes in by one of the other roads)
  const F = createFlow(), stands = parkedCars({ look: () => {} }), plain = new Map(), kinds = new Map(); let night = 0; // (wide roads: flow.js; stand-ins not in use, by model; what is known of each model)
  let holds = []; // metres of level crossings with their gates down
  const pool = [];     // loaded cars not on the road
  const live = [];     // { car, st, ... } on the road
  let loaded = 0, loading = null;
  let density = 'off';
  let spawnT = 0, dir = 1, lastM = null;
  const voice = audio?.voice?.() ?? null; // the nearest car's engine, as it goes by
  let warned = null, warnT = 0; // the car the warning's about, and how long it's been up

  // Online (multiplayer.js link): one road's traffic for everyone. The host drives it round
  // every player and sends each guest the cars near it (snapshotFor); a guest shows those
  // (take: a moment behind, eased like the other players' cars) and tells the host when
  // it knocks one (onHit → applyHit).
  //   null (alone) | { role: 'host', others: [{ id, car, state }] } | { role: 'guest', onHit }
  let net = null, nextK = 1, spawnI = 0;
  const otherW = new Map(); // (host) player id → { look, lastM, dir }: where each other player is going

  // The pool: one car per slot the density allows, models shuffled. Every third slot is
  // a Carry van or truck (the everyday kei work vehicles, so the commonest on the road).
  const KEI = ['suzuki-carry-van', 'suzuki-carry-truck'];
  const order = MODELS.map((m) => m.id).filter((id) => !KEI.includes(id)).sort(() => Math.random() - 0.5);
  // what the contact, sound, wake and blob read off a car (like the online rival's)
  const newState = () => ({
    heading: 0, vel: new THREE.Vector2(), speed: 0, yaw: 0, mass: 1350, yawInertia: 2000,
    rpm: 900, redline: 7000, gear: 3, input: { throttle: 0.25 }, marks: [0, 0, 0, 0], surfaces: [], braking: 0,
  });
  async function makeCar(id) {
    const car = await loadCar(id, { ...defaultConfigFor(id), paint: pick(PAINTS), rims: pick(RIMS) });
    car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    car.rotation.order = 'YXZ';
    car.visible = false;
    car.userData.driver = { state: newState() };
    { const S = buildSpec(id, car.userData.config), W = car.userData.wheels?.map((w) => w.position.z), L = W?.length ? Math.max(...W) - Math.min(...W) : 2.5; Object.assign(car.userData.driver.state, { mass: S.mass, yawInertia: S.yawInertia * S.mass * L * L }); } // (its own weight: a kei van isn't a saloon)
    kindOf(id, car); group.add(car);
    return car;
  }
  async function loadOne() {
    const k = loaded++;
    pool.push(await makeCar(k % 3 === 0 ? KEI[(k / 3) % 2] : order[k % order.length]));
  }
  function prepare(want = Math.max(LEVELS[density].max, LEVELS[density].full)) {
    // (one load at a time; asked for more meanwhile, on to that after. With nothing to load it
    // must not leave `loading` set: started with traffic off, it never loaded any again)
    if (loading) return loading.then(() => prepare(want));
    if (loaded >= want) return Promise.resolve();
    loading = (async () => { while (loaded < want) await loadOne(); })().finally(() => { loading = null; });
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

  function spawn(course, playerM, dir) {
    if (!pool.length) return;
    // Which lane: coming at you, or going your way (slower, to catch).
    const oncoming = Math.random() < 0.55;
    const lane = oncoming ? -dir : dir; // +1 runs toward increasing metres
    const m = playerM + dir * (SPAWN_NEAR + Math.random() * (SPAWN_FAR - SPAWN_NEAR));
    if (F.at(course, m)) return; // (a wide road: flow.js brings its own)
    // room in that lane
    if (live.some((e) => e.lane === lane && Math.abs(e.m - m) < 60)) return;
    const e = fresh(course, lane, m, (oncoming ? 50 + Math.random() * 22 : 42 + Math.random() * 18) / 3.6); if (!e) return;
    place(course, e, 0);
    live.push(e);
  }
  // (far: a long way off on a wide road: a stand-in will do)
  function fresh(course, lane, m, cruise, far = false) {
    const paint = pick(PAINTS), rims = pick(RIMS); let car = null, id = null;
    if (far) { const near = new Set(live.filter((e) => Math.abs(e.m - m) < 150).map((e) => e.id)), all = [...kinds.keys()], some = all.filter((q) => !near.has(q)); id = pick(some.length ? some : all); car = standIn(id, paint); }
    if (!car) { car = pool.pop(); if (!car) return null; id = car.userData.model.id; applyConfig(car, { ...car.userData.config, paint, rims }); } // fresh paint each time it comes round
    const e = {
      car, id, st: newState(), lane, m, k: nextK++, paint, rims,
      off: lane * LANE + (Math.random() - 0.5) * 0.35, // where in its lane it keeps
      cruise,
      v: 0, wreck: false, still: 0, look: course.forCar(), warned: false, spin: 0,
      wheelR: 0.32,
    };
    e.v = e.cruise * 0.85;
    wear(e, car);
    return e;
  }
  function drop(e) {
    live.splice(live.indexOf(e), 1);
    away(e.car);
    if (warned === e) warned = null; if (!live.length) filled = false;
  }
  // ---- whole cars and stand-ins ----
  // What a model is, for the far ones: its size, weight, and where its lamps are.
  function kindOf(id, car) {
    if (kinds.has(id)) return; const o = car.userData.outline, s = car.userData.driver.state, hw = (o.left - o.right) / 2, L = (o.front - o.rear) / 2, up = o.height;
    let F2 = null, R2 = null; try { F2 = headLamps(car)?.map((p) => [p.x, p.y, p.z]); R2 = tailPoints(car)?.map((p) => [p.x, p.y, p.z]); } catch { /* (its own lamps not found: about where they'd be) */ }
    const pair = (P, z) => { const l = P?.filter((p) => p[0] > 0.2), r = P?.filter((p) => p[0] < -0.2); return l?.length && r?.length ? [l.reduce((a, b) => (b[0] > a[0] ? b : a)), r.reduce((a, b) => (b[0] < a[0] ? b : a))] : [[hw * 0.74, up * 0.46, z], [-hw * 0.74, up * 0.46, z]]; };
    kinds.set(id, { mass: s.mass, yawInertia: s.yawInertia, outline: o, front: pair(F2, L), rear: pair(R2, -L), hw, L }); stands.ready(id).catch?.(() => {});
  }
  function standIn(id, paint) {
    const c = parseInt(paint.slice(1), 16), spare = plain.get(id)?.pop(), g = spare ?? stands.rolling(id, c); if (!g) return null; const K = kinds.get(id);
    if (spare) g.userData.paint(c); else { Object.assign(g.userData, { model: { id }, outline: K.outline, plain: true, footprint: { l: THREE.MathUtils.clamp(K.L - 0.02, 1.85, 2.6), w: THREE.MathUtils.clamp(K.hw - 0.18, 0.8, 1.05) } }); g.rotation.order = 'YXZ'; g.name = 'traffic-far'; const P = lampDots(K); g.userData.dots = P; g.add(P.front, P.rear); group.add(g); }
    return g;
  }
  // An entry of `live` gets a car to show it; its own state goes along.
  function wear(e, car) {
    const was = e.car; car.userData.driver = { state: e.st }; const K = kinds.get(car.userData.model.id); if (K) { e.st.mass = K.mass; e.st.yawInertia = K.yawInertia; }
    if (was && was !== car) { car.position.copy(was.position); car.rotation.copy(was.rotation); away(was); } e.car = car; car.visible = true; car.userData.fxLast = null; if (e.sig) blink(car, 0);
  }
  function away(car) {
    car.visible = false; blink(car, 0); if (car.userData.plain) { const id = car.userData.model.id; if (!plain.has(id)) plain.set(id, []); plain.get(id).push(car); return; }
    setBrakeLights(car, 0, 1); pool.push(car);
  }
  // The near ones whole, the far ones not (one change a frame each way: a coat of paint takes a moment).
  function sort(eye) {
    let near = null, nd = WHOLE * WHOLE; for (const e of live) { const d = e.car.position.distanceToSquared(eye); if (e.car.userData.plain) { if (d < nd) { nd = d; near = e; } } else if (e.n !== undefined && !e.wreck && d > PLAIN * PLAIN) { const g = standIn(e.id, e.paint); if (g) { wear(e, g); break; } } }
    if (!near) return; let k = pool.findIndex((c) => c.userData.model.id === near.id && c.userData.config?.paint === near.paint); if (k < 0) k = pool.findIndex((c) => c.userData.model.id === near.id); if (k < 0 && nd > 110 * 110) k = pool.length - 1; if (k < 0) return; // (its own model is out already: another one, as long as nobody could tell)
    const car = pool.splice(k, 1)[0]; near.id = car.userData.model.id; if (car.userData.config?.paint !== near.paint) applyConfig(car, { ...car.userData.config, paint: near.paint, rims: near.rims }); wear(near, car);
  }
  // Lamps as dots that never get smaller than a few pixels: a far car's lights at night, and anyone's indicators.
  function dotMat(color, size, least, add) { const m = new THREE.PointsMaterial({ color, size, map: dotMap(add), transparent: true, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !add }); m.userData.outlineParameters = { visible: false }; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', `gl_PointSize = max(gl_PointSize, ${least.toFixed(1)});\n#include <logdepthbuf_vertex>`); }; m.customProgramCacheKey = () => `dot${least}`; return m; }
  function dotMap(soft) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); if (soft) { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } else { const disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(32, 32, r, 0, 7); x.fill(); }; disc(31, 'rgba(255,190,90,.38)'); disc(20, '#fff'); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const headDot = dotMat(0xfff2d0, 1, 5, true), tailDot = dotMat(0xff2a18, 0.95, 5, true), amber = dotMat(0xff9a1e, 0.34, 4, false);
  const dots = (P, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 0.5; const o = new THREE.Points(g, mat); o.raycast = () => {}; o.renderOrder = 4; o.visible = false; return o; };
  const lampDots = (K) => ({ front: dots(K.front.map(([x, y, z]) => [x, y, z + 0.1]), headDot), rear: dots(K.rear.map(([x, y, z]) => [x, y, z - 0.1]), tailDot) });
  // Its indicators: the way it is going to go (+1 its own left), blinking.
  function blink(car, side) {
    const D = car.userData; if (!side && !D.blink) return; const id = D.model.id; if (!D.blink) { const K = kinds.get(id); if (!K) return; D.blink = [1, -1].map((s) => { const f = K.front[s > 0 ? 0 : 1], r = K.rear[s > 0 ? 0 : 1], out = (p) => s * Math.min(Math.abs(p[0]) + 0.1, K.hw * 0.86), o = dots([[out(f), f[1] - 0.04, f[2] + 0.06], [out(r), r[1], r[2] - 0.09]], amber); // (at the outer end of its lamps)
      o.name = 'indicator'; car.add(o); return o; }); }
    const on = side && (performance.now() % 700) < 370, both = Math.abs(side) > 1; D.blink[0].visible = !!on && (both || side > 0); D.blink[1].visible = !!on && (both || side < 0); // (±2: all of them, one that has stopped)
  }
  // The road past here is another one now (a fork's other arm taken): the cars on it went with the old one.
  // (m: a metre, all past it; { below: m }: all before it. One on its way over a crossroads stays: neither the arms nor their tunnels have changed)
  function dropPast(m) { for (const e of [...live]) if (!e.j && (typeof m === 'number' ? e.m > m : e.m < m.below)) drop(e); }
  function clear() { while (live.length) drop(live[0]); warned = null; onWarn?.(null); lastM = null; }

  // ---- crossroads (junction.js) ----
  // A car on the road comes within reach of one: which way will it go over? Straight on along the road we are on, more often than not.
  function atCrossroads(course, e) {
    const c = J.near(course, e.m); if (!c || (e.m - c.m) * e.lane > 0) return; const arms = [0, 1, 2, 3], from = arms.find((a) => (a > 1) === (e.m > c.m) && c.taken(a)), on = arms.find((a) => (a > 1) !== (e.m > c.m) && c.taken(a));
    const to = c.shut || Math.random() < 0.55 ? on : pick(arms.filter((a) => a !== from && a !== on));
    J.enter(c, e, from, to, J.sAt(c, from, to, e.m)); e.jo = e.off * e.lane - LANE;
  }
  // Another comes in by a road we aren't on.
  function spawnSide(course, c) {
    if (!pool.length || c.shut) return; const from = pick([0, 1, 2, 3].filter((a) => !c.taken(a))); if (live.some((e) => e.j?.c === c && e.j.w.a === from && e.j.s < 40)) return;
    const to = Math.random() < 0.6 ? J.over(from) : pick([0, 1, 2, 3].filter((a) => a !== from && a !== J.over(from))), e = fresh(course, from > 1 ? -1 : 1, 0, (44 + Math.random() * 20) / 3.6); if (!e) return; J.enter(c, e, from, to); e.jo = (Math.random() - 0.5) * 0.35; follow(course, e, 0); live.push(e);
  }
  // On along its way; out at the far end it is on the road again, or gone.
  function follow(course, e, dt) {
    const done = J.move(e, e.v * dt), p = e.at, st = e.st, c = e.car; st.yaw = dt > 0 ? wrapA(p.h - st.heading) / dt : 0; st.heading = p.h; st.vel.set(Math.sin(p.h) * e.v, Math.cos(p.h) * e.v); st.speed = e.v;
    c.position.x = p.x + Math.cos(p.h) * e.jo; c.position.z = p.z - Math.sin(p.h) * e.jo; pose(course, e, dt); const steer = THREE.MathUtils.clamp(st.yaw / Math.max(1, e.v) * 2.6, -0.5, 0.5); c.userData.frontPivots?.forEach((f) => { f.rotation.y = steer; });
    const { c: X, w, s } = e.j, over = s > (w.inB + w.outB) / 2; e.m = p.m; e.lane = (over ? w.b : w.a) > 1 === over ? 1 : -1;
    // (across the road: where it is as that sees it; on another arm altogether: nowhere)
    e.lat = X.taken(p.arm) && (s < w.inB || s > w.outB) ? e.lane * (LANE + e.jo) : s > w.inB - 8 && s < w.outB + 8 ? where(course, { metresAt: () => e.m }, c.position.x, c.position.z).lat : 99;
    if (!done) return true; if (!X.taken(w.b)) return false; e.off = e.lane * (LANE + e.jo); e.lat = e.off; e.j = null; e.over = X; return true;
  }

  // Driving: along its lane at e.v, posed on the road.
  function place(course, e, dt) {
    const p = poseAt(course, e.m, e.off);
    const h = wrapA(p.heading + (e.lane < 0 ? Math.PI : 0) + (e.drift ? e.lane * Math.atan2(e.drift, Math.max(4, e.v)) : 0)); // (going over to another lane: a little across the road)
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
  function targetSpeed(course, e, others, players) {
    let want = e.cruise;
    // bends: slow enough for each one ahead, braking gently from here
    for (let d = 0; d <= 70; d += 10) {
      const k = bendAt(course, e.m + e.lane * d);
      const vb = Math.sqrt(LAT_A / Math.max(k, 1e-4));
      want = Math.min(want, Math.sqrt(vb * vb + 2 * BRAKE_A * d));
    }
    // the nearest thing in its lane ahead (other traffic, a wreck, or you)
    let gap = Infinity, theirV = 0;
    const consider = (m, lat, v, len, across = 0) => { // across: how much further it reaches sideways, standing across the road
      const ahead = (m - e.m) * e.lane;
      if (ahead <= 0 || ahead > 90) return;
      if (Math.abs(lat - e.off) > 1.9 + across) return; // not in its way
      const g = ahead - len;
      if (g < gap) { gap = g; theirV = v; }
    };
    for (const o of others) if (o !== e) consider(o.m, o.lat ?? o.off, o.wreck ? 0 : o.v * (o.lane === e.lane ? 1 : -1), 4.5);
    for (const m of holds) consider(m - e.lane * 7, e.off, 0, 0); // a level crossing's gates down (railway.js): wait at the stop line
    for (const P of players) {
      // a player's speed along its way (coming at it: negative, so it stops for them)
      const fx = Math.sin(e.st.heading), fz = Math.cos(e.st.heading);
      consider(P.m, P.lat, P.state.vel.x * fx + P.state.vel.y * fz, 4.5, 1.3 * Math.max(0, Math.abs(Math.sin(P.state.heading - e.st.heading)) - 0.25)); // (a car turning round: its nose and tail count)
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
    // The barriers: its whole body kept off them (corners and the middle of each side,
    // cars.js outline), hit by the same rule as the player's car (driving/hit.js).
    const fp = c.userData.outline;
    for (let pass = 0; pass < 3; pass++) {
      const fx = Math.sin(st.heading), fz = Math.cos(st.heading), hits = [];
      let worst = null;
      for (const [pz, px] of fp ? footPts(fp) : [[0, 0]]) {
        const hit = e.look.collide(c.position.x + fz * px + fx * pz, c.position.z - fx * px + fz * pz);
        if (!(hit?.pen > 0)) continue;
        const K = WALLS[hit.kind] ?? WALLS.rail, h = { ...hit, f: pz, sd: px, e: K.e, mu: K.mu, nf: hit.nx * fx + hit.nz * fz, ns: hit.nx * fz - hit.nz * fx }; hits.push(h); if (!worst || h.pen > worst.pen) worst = h;
      }
      if (!worst) break;
      c.position.x += worst.nx * worst.pen; c.position.z += worst.nz * worst.pen;
      const b = { vf: st.vel.x * fx + st.vel.y * fz, vl: st.vel.x * fz - st.vel.y * fx, r: st.yaw, m: st.mass, I: st.yawInertia };
      if (solve(b, hits).J > 0) { st.vel.set(fx * b.vf + fz * b.vl, fz * b.vf - fx * b.vl); st.yaw = b.r; }
    }
    pose(course, e, dt);
    const w = where(course, e.look, c.position.x, c.position.z);
    e.m = w.m; e.lat = w.lat;
    e.v = v;
    e.still = v < 0.3 ? e.still + dt : 0;
  }
  // Back on the road after a nudge that didn't knock it out: on in its lane from where it is.
  function rejoin(course, e) {
    if (e.stand) return;
    if (e.j) { e.v = Math.max(0, e.st.vel.x * Math.sin(e.st.heading) + e.st.vel.y * Math.cos(e.st.heading)); return; }
    const c = e.car, w = where(course, e.look, c.position.x, c.position.z);
    e.m = w.m;
    e.off += THREE.MathUtils.clamp(w.lat - e.off, -0.6, 0.6);
    { const P = e.n === undefined ? null : F.at(course, e.m), y = P ? e.lane * P.lanes[Math.min(e.n, P.lanes.length - 1)] : e.lane * LANE, r = P ? (e.to != null ? 4 : 1.3) : 1; e.off = THREE.MathUtils.clamp(e.off, y - r, y + r); }
    const fx = Math.sin(e.st.heading), fz = Math.cos(e.st.heading);
    e.v = Math.max(0, e.st.vel.x * fx + e.st.vel.y * fz);
  }

  const camDir = new THREE.Vector3(), camRight = new THREE.Vector3(), rel = new THREE.Vector3();
  function update(dt, { course, player, on }) {
    if (net?.role === 'guest') return updateGuest(dt, { course, player, on });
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
    if (!net && lastM !== null && Math.abs(playerM - lastM) > 200) clear(); // put somewhere else on the road
    const fresh0 = lastM === null; lastM = playerM;
    // Everyone it's for: you, and (hosting) the other players, each going its own way.
    const players = [{ id: 0, car: player.car, state: player.driver.state, m: playerM, dir }];
    for (const o of net?.others ?? []) {
      let w = otherW.get(o.id);
      if (!w || w.course !== course) otherW.set(o.id, (w = { course, look: course.forCar(), lastM: null, dir: 1 }));
      const m = w.look.metresAt(o.car.position.x, o.car.position.z);
      if (w.lastM !== null && Math.abs(m - w.lastM) > 0.05 && o.state.vel.length() > 2) w.dir = Math.sign(m - w.lastM);
      w.lastM = m;
      players.push({ id: o.id, car: o.car, state: o.state, m, dir: w.dir });
    }
    for (const P of players) { P.lat = where(course, { metresAt: () => P.m }, P.car.position.x, P.car.position.z).lat; const h = course.at(P.m, 0).heading; P.vm = P.state.vel.x * Math.sin(h) + P.state.vel.y * Math.cos(h); P.across = 1.3 * Math.max(0, Math.abs(Math.sin(P.state.heading - h)) - 0.25); }

    // New cars up the road, round each player in turn (each its own share).
    const L = LEVELS[density];
    if (players.length > 1 && loaded < L.max * players.length) prepare(L.max * players.length);
    const make = (lane, n, m, v) => { const e = fresh(course, lane, m, (50 + Math.random() * 22) / 3.6, players.every((P) => Math.abs(P.m - m) > WHOLE)); if (!e) return null; e.off = 0; live.push(e); return e; }, narrow = (e) => e.n === undefined;
    if (L.wide && kinds.size) { if ((fresh0 || !filled) && F.at(course, playerM)) { filled = true; F.fill(course, players[0], live, L.wide, make); } for (const P of players) F.feed(dt, course, P, live, L.wide, make); }
    if (L.wide && kinds.size && (standT -= dt) <= 0) { standT = 0.4; kerb(course, players, make); }
    spawnT -= dt;
    if (spawnT <= 0) {
      const P = players[spawnI++ % players.length];
      if (live.filter((e) => narrow(e) && Math.abs(e.m - P.m) < GONE_AHEAD).length < L.max) spawn(course, P.m, P.dir);
      spawnT = (L.every * (0.5 + Math.random())) / players.length;
    }

    if ((sideT -= dt) <= 0) { sideT = Math.max(1.6, L.every * (0.35 + 0.5 * Math.random())); const P = players[0], c = (course.junctions ?? []).find((q) => Math.abs(q.m - P.m) < 330); if (c && live.length < L.max + 2) spawnSide(course, c); }

    // Drive them (off the road once they're behind or far ahead of everyone).
    const gone = (e) => players.every((P) => { const behind = (P.m - e.m) * P.dir; return behind > (e.n === undefined ? GONE_BEHIND : FLOW.behind + 40) || -behind > GONE_AHEAD; }) || F.gone(course, e, players);
    J.ask(live, players, dt);
    for (const e of [...live]) {
      if (gone(e)) { drop(e); continue; }
      if (e.wreck) { e.j = null; slide(course, e, dt); if (e.still > 6 && players.every((P) => P.car.position.distanceTo(e.car.position) > 70)) drop(e); continue; }
      if (e.stand) { e.v = 0; e.lat = e.off; place(course, e, dt); continue; }
      if (!e.j) atCrossroads(course, e);
      if (e.j) { const want = J.speed(e, live, players), a = THREE.MathUtils.clamp((want - e.v) * 3, -8, 2.2); e.v = Math.max(0, e.v + a * dt); if (!follow(course, e, dt)) { drop(e); continue; } e.brake = a < -0.8 || e.v < 0.5 ? Math.min(1, -a / 4 + 0.3) : 0; setBrakeLights(e.car, e.brake, dt); continue; }
      const flow = F.step(dt, course, e, live, players, holds); // (several lanes: flow.js)
      if (flow === null && Math.abs(e.off - e.lane * LANE) > 0.4) e.off += (e.lane * LANE - e.off) * Math.min(1, dt); // (back in the one lane)
      let a = flow ?? THREE.MathUtils.clamp((targetSpeed(course, e, live, players) - e.v) * 1.2, -8, 2.2); if (flow === null && e.T) a = Math.max(-8, Math.min(a, F.mind(e, live, players, holds)));
      e.v = Math.max(0, e.v + a * dt);
      e.m += e.lane * e.v * dt;
      e.lat = e.off;
      place(course, e, dt);
      e.brake = a < -0.8 || e.v < 0.5 ? Math.min(1, -a / 4 + 0.3) : 0;
      setBrakeLights(e.car, e.brake, dt);
    }
    show(live, pc);

    // Contact: with you, and with each other.
    const me = { car: player.car, driver: player.driver };
    lastHit = 0;
    for (const e of live) {
      if (pc.distanceToSquared(e.car.position) > 49) continue;
      const hit = carContact(me, { car: e.car, driver: { state: e.st } });
      lastHit = Math.max(lastHit, hit);
      if (hit > 0.3) audio?.thud?.(Math.min(12, hit), 0);
      if (hit > WRECK_HIT || (e.stand && hit > 0.6)) { e.wreck = true; e.sig = 0; }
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

    callouts(dt, live, playerM, pc, course);
  }
  let filled = false, standT = 0, struckOn = null; const struck = new Set();
  // Cars pulled up at the kerb of an avenue, hazards going (avenue.js says where): there as long as anyone is near; one that has been knocked about is not put back.
  function kerb(course, players, make) {
    if (struckOn !== course) { struck.clear(); struckOn = course; }
    for (const P of players) for (const q of course.stands?.(P.m - (P.dir > 0 ? FLOW.behind : FLOW.ahead), P.m + (P.dir > 0 ? FLOW.ahead : FLOW.behind)) ?? []) {
      const id = q.m * 2 + (q.lane > 0 ? 1 : 0), d = Math.abs(q.m - P.m); if (struck.has(id) || d < 45) continue; if (live.some((e) => e.stand === id || (e.lane === q.lane && Math.abs(e.m - q.m) < 16 && Math.abs(e.off - q.off) < 2.4))) continue;
      const e = make(q.lane, 2, q.m, 0); if (!e) return; Object.assign(e, { stand: id, n: 2, off: q.off, lat: q.off, v: 0, sig: 2 * q.lane, vw: 1, T: 1.2 });
    }
    for (const e of live) if (e.stand && e.wreck) struck.add(e.stand);
  }
  // Whole cars near you and stand-ins further off, with their lamps and indicators.
  function show(list, pc) {
    if (net?.role === 'guest') sortShown(list); else sort(pc); const cam = camera?.();
    for (const e of list) { const c = e.car; if (e.sig || c.userData.blink) blink(c, e.wreck ? 0 : (e.sig ?? 0) * e.lane); const far = cam && c.position.distanceToSquared(cam.position) > 22 * 22; if (!c.userData.plain && !far && !c.userData.dots) continue;
      if (!c.userData.dots) { const K = kinds.get(c.userData.model.id); if (!K || night <= 0.05) continue; const P = c.userData.dots = lampDots(K); c.add(P.front, P.rear); } // (a whole one far enough off that its own lamps are a pixel)
      const D = c.userData.dots, lit = night > 0.05 && (far || !!c.userData.plain); let fore = true; if (lit && cam) fore = (cam.position.x - c.position.x) * Math.sin(e.st.heading) + (cam.position.z - c.position.z) * Math.cos(e.st.heading) > 0; D.front.visible = lit && fore; D.rear.visible = lit && !fore; }
  }

  // The warning (the nearest car up the road that hasn't been called yet) and the nearest
  // car's engine. `list`: cars with { car, st, m, lane, v, wreck, warned }.
  function callouts(dt, list, playerM, pc, course) {
    let next = null, nextD = Infinity; const wide = !!F.at(course, playerM)?.split; // (several lanes of them: no news)
    for (const e of list) {
      if (e.wreck || wide) continue;
      const d = (e.m - playerM) * dir;
      if (!e.warned && d > WARN_CLOSE && d < WARN_M && d < nextD) { next = e; nextD = d; }
    }
    // (one at a time: the current call stays up until that car's close, or for WARN_FOR s)
    if (next && !warned) { next.warned = true; warned = next; warnT = 0; }
    if (warned) {
      const d = (warned.m - playerM) * dir;
      warnT += dt;
      if (d < WARN_CLOSE || warnT > WARN_FOR || warned.wreck || !list.includes(warned)) { warned = null; onWarn?.(null); }
      else onWarn?.({ id: warned, kind: warned.lane === dir ? 'ahead' : 'oncoming', side: warned.lane * dir > 0 ? 'LEFT' : 'RIGHT', dist: d });
    }

    // The nearest car's engine, from where it is.
    if (voice && camera) {
      let near = null, nd = Infinity;
      for (const e of list) { const d = e.car.position.distanceTo(pc); if (d < nd) { nd = d; near = e; } }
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

  // ---- online ----
  function link(n) {
    const was = net?.role;
    net = n;
    if (was === 'guest' && n?.role !== 'guest') clearShown();
    if (n?.role === 'guest' && was !== 'guest') clear(); // (our own off the road: the host's instead)
    if (n?.role !== 'host') otherW.clear();
  }
  // (host) The cars near a player, for its screen: [no, model, paint, rims, x, z, heading,
  // vx, vz, metres, lane, wrecked, brake, indicator (+1 its own left), 1 on a wide road (a stand-in will do far off)].
  function snapshotFor(pos, range = 900) {
    const r2 = (x) => Math.round(x * 100) / 100;
    return live.filter((e) => e.car.position.distanceToSquared(pos) < range * range).map((e) => [
      e.k, e.car.userData.model.id, e.paint, e.rims, r2(e.car.position.x), r2(e.car.position.z), r2(e.st.heading),
      r2(e.st.vel.x), r2(e.st.vel.y), Math.round(e.m * 10) / 10, e.lane, e.wreck ? 1 : 0, r2(e.brake ?? 0), (e.sig ?? 0) * e.lane, e.n !== undefined ? 1 : 0]);
  }
  // (host) A guest knocked one: it takes the knock as that guest saw it.
  function applyHit(h) {
    const e = live.find((x) => x.k === h.k);
    if (!e) return;
    e.st.vel.set(h.vx, h.vz); e.st.yaw = h.yaw ?? 0;
    if (h.wreck) e.wreck = true;
    else if (!e.wreck) e.v = Math.max(0, h.vx * Math.sin(e.st.heading) + h.vz * Math.cos(e.st.heading));
  }

  // (guest) The host's cars, each shown a moment behind on the host's clock (as the other
  // players' cars are: multiplayer.js), eased between its updates.
  const shown = new Map(); // car no → { k, car, st, buf, m, lane, v, wreck, warned, spin, hitT }
  const spare = new Map(); // model → cars not on the road
  let off = null, jit = 0, listTs = -Infinity;
  const clock = () => performance.now() / 1000;
  const herm = (p0, v0, p1, v1, T, u) => {
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * T * v0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * T * v1;
  };
  function take(msg) {
    if (net?.role !== 'guest') return;
    const at = clock(), ts = msg.ts / 1000, gap = at - ts;
    off = off == null || gap < off ? gap : off + (gap - off) * 0.002;
    jit += (gap - off - jit) * 0.1;
    if (ts <= listTs) return; // (late: a newer list's in)
    listTs = ts;
    const seen = new Set();
    for (const [k, model, paint, rims, x, z, h, vx, vz, m, lane, wreck, brake, sig = 0, wide = 0] of msg.cars) {
      seen.add(k);
      let p = shown.get(k);
      if (!p) {
        p = { k, car: null, st: newState(), buf: [], m, lane, v: 0, wreck: false, warned: false, spin: 0, hitT: 0, wheelR: 0.32, model, paint, rims, far: !!wide };
        shown.set(k, p);
        const pc = eye, g = wide && kinds.has(model) && pc && (x - pc.x) ** 2 + (z - pc.z) ** 2 > PLAIN * PLAIN ? standIn(model, paint) : null; if (g) put(p, g); else fetchCar(p);
      }
      p.buf.push({ ts, x, z, h, vx, vz, m, wreck, brake });
      if (p.buf.length > 20) p.buf.shift();
      p.lane = lane; p.sig = sig * lane; p.far = !!wide;
    }
    for (const p of [...shown.values()]) if (!seen.has(p.k)) unshow(p); // (each list is all of them near us)
  }
  let eye = null; // (where we were last frame)
  async function fetchCar(p) {
    if (p.busy) return; p.busy = true;
    const car = spare.get(p.model)?.pop() ?? await makeCar(p.model); p.busy = false;
    kindOf(p.model, car);
    if (shown.get(p.k) !== p) { park(car); return; } // (gone while it loaded)
    applyConfig(car, { ...car.userData.config, paint: p.paint, rims: p.rims });
    put(p, car);
  }
  function put(p, car) {
    const was = p.car, K = kinds.get(p.model); if (K) { p.st.mass = K.mass; p.st.yawInertia = K.yawInertia; }
    car.userData.driver = { state: p.st }; car.userData.fxLast = null;
    if (was) { car.position.copy(was.position); car.rotation.copy(was.rotation); park(was); }
    p.car = car; car.visible = !!was;
  }
  // The near ones whole, the far ones on a wide road stand-ins, as on the host's screen (one change a frame).
  function sortShown(list) {
    for (const p of list) { const d = p.car.position.distanceToSquared(eye), low = p.car.userData.plain; if (low && d < WHOLE * WHOLE && !p.busy) { fetchCar(p); return; } if (!low && p.far && !p.wreck && d > PLAIN * PLAIN && kinds.has(p.model)) { const g = standIn(p.model, p.paint); if (g) { put(p, g); return; } } }
  }
  function park(car) {
    if (car.userData.plain) { away(car); return; }
    car.visible = false; blink(car, 0); if (car.userData.dots) car.userData.dots.front.visible = car.userData.dots.rear.visible = false;
    setBrakeLights(car, 0, 1);
    const id = car.userData.model.id;
    if (!spare.has(id)) spare.set(id, []);
    spare.get(id).push(car);
  }
  function unshow(p) {
    shown.delete(p.k);
    if (p.car) park(p.car);
    if (warned === p) { warned = null; onWarn?.(null); }
  }
  function clearShown() { for (const p of [...shown.values()]) unshow(p); off = null; jit = 0; listTs = -Infinity; }

  function updateGuest(dt, { course, player, on }) {
    lastHit = 0;
    if (!course || !on) {
      if (shown.size) clearShown();
      voice?.update(dt, { rpm: 0, input: {}, vel: null }, { gain: 0 });
      return;
    }
    const pc = eye = player.car.position;
    const playerM = course.metresAt(pc.x, pc.z);
    if (lastM !== null && Math.abs(playerM - lastM) > 0.05 && player.driver.state.vel.length() > 2) dir = Math.sign(playerM - lastM);
    lastM = playerM;
    // 10 updates a second: two of them behind, plus how unevenly they come
    const t = clock() - (off ?? 0) - THREE.MathUtils.clamp(0.2 + 2.5 * jit, 0.15, 0.45);
    const list = [];
    for (const p of shown.values()) {
      const b = p.buf;
      if (!p.car || !b.length) continue;
      while (b.length > 2 && b[1].ts <= t) b.shift();
      let s0 = b[0], s1 = b[1] ?? b[0], u = 0, x, z, h;
      if (t >= s1.ts) { // past the newest: on along its velocity a little, then held
        const e = Math.min(t - s1.ts, 0.3);
        s0 = s1; x = s1.x + s1.vx * e; z = s1.z + s1.vz * e; h = s1.h;
      } else if (t <= s0.ts) { s1 = s0; x = s0.x; z = s0.z; h = s0.h; }
      else {
        const T = s1.ts - s0.ts;
        u = (t - s0.ts) / T;
        x = herm(s0.x, s0.vx, s1.x, s1.vx, T, u); z = herm(s0.z, s0.vz, s1.z, s1.vz, T, u);
        h = s0.h + wrapA(s1.h - s0.h) * u;
      }
      const st = p.st, c = p.car;
      st.yaw = dt > 0 ? wrapA(h - st.heading) / dt : 0;
      st.heading = h;
      st.vel.set(s0.vx + (s1.vx - s0.vx) * u, s0.vz + (s1.vz - s0.vz) * u);
      p.v = st.speed = st.vel.length();
      p.m = s0.m + (s1.m - s0.m) * u;
      p.wreck = !!s1.wreck;
      c.position.x = x; c.position.z = z;
      pose(course, p, dt);
      const steer = THREE.MathUtils.clamp(st.yaw / Math.max(1, p.v) * 2.6, -0.5, 0.5);
      c.userData.frontPivots?.forEach((f) => { f.rotation.y = p.wreck ? 0 : steer; });
      c.userData.wheels?.forEach((w) => { w.rotation.x = p.spin; });
      setBrakeLights(c, s1.brake ?? 0, dt);
      c.visible = true;
      list.push(p);
    }
    // Contact: we push ourselves off (as with the other players' cars), and the host hears
    // how the car was knocked (it drives it: it takes the knock for everyone).
    const me = { car: player.car, driver: player.driver };
    for (const p of list) {
      p.hitT -= dt;
      if (pc.distanceToSquared(p.car.position) > 49) continue;
      const hit = carContact(me, { car: p.car, driver: { state: p.st } });
      lastHit = Math.max(lastHit, hit);
      if (hit > 0.3) audio?.thud?.(Math.min(12, hit), 0);
      if (hit > 0 && (p.hitT <= 0 || hit > WRECK_HIT)) {
        p.hitT = 0.15;
        net.onHit?.({ k: p.k, vx: Math.round(p.st.vel.x * 100) / 100, vz: Math.round(p.st.vel.y * 100) / 100, yaw: Math.round(p.st.yaw * 100) / 100, wreck: hit > WRECK_HIT });
      }
    }
    show(list, pc);
    callouts(dt, list, playerM, pc, course);
  }

  return {
    group,
    update, prepare, clear, dropPast,
    link, snapshotFor, applyHit, take,
    get cars() { return (net?.role === 'guest' ? [...shown.values()].filter((p) => p.car?.visible) : live).filter((e) => !e.car.userData.plain).map((e) => e.car); }, // (whole ones: the stand-ins far off see to themselves)
    set lamps(v) { night = v; }, flow: F,
    set holds(v) { holds = v; },
    get lastHit() { return lastHit; }, // (this frame's touch with you, m/s closing: points.js)
    get density() { return density; },
    set density(d) { density = DENSITIES.includes(d) ? d : 'off'; { const L = LEVELS[density], most = L.max + L.wide; while (live.length > most) drop(live[live.length - 1]); } },
    // For the auto driver (driving/autodrive.js): each car on the road as m along it, lat
    // across (+ = left), vm its speed along +metres (coming at you: negative), wreck.
    get agents() { return net?.role === 'guest' ? [] : live.filter((e) => e.lat !== 99).map((e) => ({ m: e.m, lat: e.lat ?? e.off, vm: e.wreck ? 0 : e.v * e.lane, wreck: e.wreck, id: e, to: e.pend != null || e.to != null ? (e.goal ?? e.off) : null })); },
    // For the auto driver at a crossroads: how far to the line he must stop at (m), or null.
    waitAt(course, m, dir, v) { const c = J.near(course, m); if (!c || (m - c.m) * dir > 0 || live.length === 0) return null; const arms = [0, 1, 2, 3], a = arms.find((q) => (q > 1) === (m > c.m) && c.taken(q)), b = arms.find((q) => (q > 1) !== (m > c.m) && c.taken(q)), w = J.way(c, a, b); return J.mustWait(live, c, a, b, w.inB + 11 - J.sAt(c, a, b, m), v); },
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
        head.innerHTML = w.kind === 'oncoming' ? '<b>ONCOMING!!</b>' : '<b>TRAFFIC AHEAD</b>';
        lane.textContent = `${w.side} LANE${w.kind === 'oncoming' ? ' · COMING AT YOU' : ' · YOUR WAY'}`;
      }
      dist.textContent = `${Math.round(w.dist / 5) * 5} M`;
    },
  };
}
