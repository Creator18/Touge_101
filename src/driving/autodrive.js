// Auto drive (pause menu): driving/autobrain.js (the race AI's line solver and tracker, with
// a traffic corridor through every car's predicted position) at the wheel of the player's
// car, pushed a little past the tyres' grip so the car slides through the faster corners.
// Inputs only (pedals, steering): any drift is the physics answering them, and it never
// moves the car itself — stuck, it backs out and drives on, as a driver would.
//
//   const ad = createAutoDrive({ course, car, driver, traffic });
//     traffic.agents: [{ m, lat, vm, wreck }] (world/traffic.js)
//   ad.step(dt) -> { throttle, brake, steer, handbrake, direct }   (index.html: window.__autopilot)
//     style: drive like someone (driving/style.js styleFor()); nothing: like itself
//   ad.unsticks: how many times it has had to back out
import * as Brain from './autobrain.js';
import { weightAt } from '../world/jumps.js';
import { DRIFT } from './driftpilot.js';
import { createTurnRound } from './turnround.js';
import { createWay } from './carriageway.js';
import { HALF, STEP, SURFACES } from '../world/track.js';

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const OWN = 1.8; // m: the middle of our lane (+ = left)
// A little past the grip limit (1.1 g is the racing brain's own): the rear steps out in the
// faster bends, and it keeps some throttle while sliding instead of lifting straight away.
// Headless, GT86, 2 × 100 s: same pace as the stock brain, about twice the time sliding
// (β 10-50°), no resets. aLat 1.3 spun and needed a reset. Traffic lab (open/slow/convoy/
// oncoming × 3 stretches): slipOk 8→12, slideFrom 7→10, slideSpan 14→18 (more throttle held
// into the slide) drift 51→59 s, spin 4.9→3.1 s, a little faster; aLat 1.25 or slipOk 16 worse.
export const PUSH = { aLat: 1.2, aLo: 1.22, aHi: 1.2, slipOk: 12, slideFrom: 10, slideSpan: 18 };

// The grip of the road just ahead, 1 = dry asphalt.
export function roadGrip(course, world, driver, metres, v, own = () => OWN) {
  let g = 1; const sky = world.sky?.();
  for (const far of sky?.wet > 0.05 || sky?.snow > 0.02 || sky?.ice > 0.02 ? [12, 28, 45] : [15]) { // (in the wet, the worst of the water coming)
    let q2 = 0; for (const o of [-0.75, 0.75]) { const ah = course.at(metres + far, own(metres + far) + o), q = world.surface(ah.x, ah.z); q2 += (driver.wetAhead(q, v) + 0.4 * (q.plough ?? 0)) / SURFACES.asphalt.grip / 2; }
    g = Math.min(g, q2);
  }
  return g;
}

// Standing water on the road ahead: how fast this car may be at each point for its tyres to reach the road through it
// (drive.js floatsAt: their tread, width and load), slowing for it gently, as grip is short there. Read every 12 m, and
// again every few seconds as the rain changes.
export const WATER = { keep: 0.5, film: 0.3, bend: 1 / 250 }; // share of the tyres' print wanted on the road: where it turns tighter than `bend` (1/m), pools and all; on the straight, in the rain lying between them
export function createWaterWatch(course, world, driver, { keep, film, bend } = WATER, own = () => OWN) {
  const CELL = 12, FAR = 22, EASY = 2.2, seen = new Map(); let now = 0, m0 = 0, wet = false; // (EASY: m/s² it slows for it at)
  const at = (i) => {
    let c = seen.get(i);
    if (!c || now - c.t > 4) {
      let v = Infinity;
      // (pools are a few metres long: straight across one is nothing much, turning on it is; the film between them has no end)
      const turns = Math.abs(wrapA(course.at((i + 1) * CELL, 0).heading - course.at((i - 1) * CELL, 0).heading)) / (2 * CELL) > bend;
      for (const o of [-0.75, 0.75]) { const p = course.at(i * CELL, own(i * CELL) + o), q = world.surface(p.x, p.z); v = Math.min(v, driver.floatsAt(turns ? q : { ...q, pool: 0 }, world.ground?.(p.x, p.z), turns ? keep : film)); }
      seen.set(i, c = { t: now, v: Math.max(12, v) });
      if (seen.size > 200) for (const k of seen.keys()) if (k < i - FAR - 5 || seen.size > 400) seen.delete(k);
    }
    return c.v;
  };
  return {
    step(dt, metres) { now += dt; m0 = metres; wet = (world.sky?.()?.wet ?? 0) > 0.02 || (world.sky?.()?.pool ?? 0) > 0; },
    // the speed for d m further on
    speed(d) {
      if (!wet) return Infinity;
      let v = Infinity; const i0 = Math.floor((m0 + d) / CELL);
      for (let i = i0; i <= i0 + FAR; i++) { const f = at(i); if (f < Infinity) v = Math.min(v, Math.sqrt(f * f + 2 * EASY * Math.max(0, i * CELL - m0 - d))); }
      return v;
    },
  };
}

export function createAutoDrive({ course, car, driver, traffic, push = PUSH, tune, drift, pools, style = null } = {}) {
  const world = course.forCar();
  if (style) drift = { ...drift, beta: DRIFT.beta * style.beta, betaMin: DRIFT.betaMin * style.beta, aD: DRIFT.aD * style.aD };
  // (the brain keeps the road by the metre from 0 up: it is given its own metres, from a little behind where it takes over. The road
  // goes back past 0 too, and may start far from it)
  const start = () => { const m = world.metresAt(car.position.x, car.position.z); return m >= 0 && m < 4000 ? 0 : Math.floor((m - 600) / 600) * 600; };
  let M0, way, water, brain, turns; const round = createTurnRound({ course, world, car, driver });
  // (all of these keep the road ahead by the metre: at a fork it becomes another road, and they start again. Else it drives on by the old one, into the wall)
  function read() {
  M0 = start(); turns = course.turns ?? 0; way = createWay(course); // (our part of the road: on a wide one, our own side of the barrier)
  const road = {
    at: (m, lane = 0) => way.at(m + M0, lane),
    curvature: (q, m = q + M0) => wrapA(course.at(m + STEP, 0).heading - course.at(m - STEP, 0).heading) / (2 * STEP),
    half: HALF, step: STEP, room: (m) => way.room(m + M0), mid: (m) => way.mid(m + M0),
    weight: (m, v) => weightAt(course, m + M0, v), // (over a crest)
  };
  water = createWaterWatch(course, world, driver, { ...WATER, ...pools }, way.own);
  brain = Brain.createBrain({ road }, { ...push, traffic: tune, drift, style });
  }
  read();
  // (backing out again at the same spot — two cars each waiting for the other: further each time, until the other can go by)
  let tries = 0, lastOut = -1e9; const again = (m) => { tries = Math.abs(m - lastOut) < 30 ? Math.min(3, tries + 1) : 0; lastOut = m; return 3.5 * (1 + tries); };
  let shut = false, push_ = 0, stuck = 0, back = 0, box = 0, nose = null, unsticks = 0, mu = -1;
  const from = { x: 0, z: 0 };

  const lateralOf = (x, z, m) => { const c = course.at(m, 0); return (x - c.x) * Math.cos(c.heading) - (z - c.z) * Math.sin(c.heading); };

  return {
    step(dt) {
      const s = driver.state, p = car.position;
      if ((course.turns ?? 0) !== turns) read();
      const metres = world.metresAt(p.x, p.z), lateral = lateralOf(p.x, p.z, metres);
      if (metres < M0 - 10 || metres > M0 + 235000) read(); // (put back behind where we began, as RESTART does, or a very long way on: the brain keeps 240 km from M0, and off its ends the game stopped)
      const agents = traffic?.agents ?? [];
      if (Math.abs(lateral) > 7 && course.takeArm) { const f = course.takeArm(p.x, p.z, true); if (f) traffic?.dropPast?.(f); if (course.turns !== turns) return this.step(dt); } // (knocked into a fork's other arm: that one is the road now)
      const ctr = course.at(metres, 0);
      // Stuck (integrated, not one tick): slow for 3 s with nothing ahead to wait for (a
      // barrier, a spin; time spent waiting on purpose behind traffic in our own lane
      // doesn't count — the road is shut, backing off wouldn't open it). Back out: reverse (the
      // brake at a standstill selects it, and is then the accelerator) up to 7 m, the
      // car backing toward our lane; stop
      // short of a car behind. Then forward again, the brain re-planning from there.
      const v = s.vel.length(), waiting = brain.plan.choice === 'held';
      // Facing the wrong way, or across the road (a spin, a crash): turn it round first (turnround.js).
      const tr = back > 0 ? null : round.step(dt, { metres, lateral, off: wrapA(s.heading - ctr.heading), v, agents, free: shut });
      if (shut && Math.hypot(p.x - from.x, p.z - from.z) > 6) shut = false;
      if (tr) { stuck = box = 0; return tr; }
      stuck = v >= 2 ? Math.max(0, stuck - 2 * dt) : waiting && lateral > 0.5 ? stuck : stuck + (v > 0.5 && s.gear > 0 ? 0.3 : 1) * dt; // (creeping forward round something is getting on, if slowly)
      // Nose up against a stopped car without the room to steer round it: waiting won't make any,
      // so back up at once, only as far as gives that room (aligned with it, ~5.5 m clear).
      box = brain.boxed && v < 1 && Math.cos(s.heading - ctr.heading) > 0.45 ? box + dt : 0;
      if (back <= 0 && box > 0.6) { box = stuck = 0; back = again(metres); nose = { ...brain.boxed, m: brain.boxed.m + M0, lat: brain.boxed.lat + way.mid(brain.boxed.m + M0) }; unsticks++; from.x = p.x; from.z = p.z; push_ = 0; }
      if (back <= 0 && stuck > 3) { nose = null; stuck = 0; back = again(metres); unsticks++; from.x = p.x; from.z = p.z; push_ = 0; }
      if (back > 0) {
        back -= dt; push_ = v < 0.3 ? push_ + dt : 0;
        const behind = agents.some((a) => a.m < metres && a.m > metres - 9 && Math.abs(a.lat - lateral) < 2.2);
        // (room enough to get across by what's still needed, and a third as much again in hand)
        const clear = nose && Brain.swingAt(nose.m - metres - 4.4 - 0.5) * 0.7 > 2.1 - nose.side * (lateral - nose.lat) + 0.2;
        if (behind || (clear && !tries) || Math.hypot(p.x - from.x, p.z - from.z) > 7 * (1 + tries) || push_ > 2) { back = 0; if ((behind || push_ > 2) && Math.hypot(p.x - from.x, p.z - from.z) < 0.6) shut = true; } // (a car right behind as well, or it is caught on something and won't go back: turnround.js works it out from between them)
        else {
          // (backing toward our own lane: nose turned away from it, so the tail and the car go
          // its way — stopped nose to nose in the other lane, the oncoming car waits for us)
          // — but only as far as the barrier beside it leaves the front corner room (against the far barrier the
          // corner jams on it and the car goes nowhere): then straight back first.
          let turn = Math.max(-0.5, Math.min(0.5, 0.25 * (way.own(metres) - lateral)));
          const out = turn > 0 ? -1 : 1, room = (course.edgeAt?.(metres, out) ?? HALF + 0.8) - out * lateral - 1.0;
          turn = Math.sign(turn) * Math.min(Math.abs(turn), Math.max(0, room) / 2.2);
          const aim = wrapA(ctr.heading - turn - s.heading);
          // reversing, the nose turns the other way to the wheels
          return { throttle: 0, brake: 0.6, steer: Math.max(-1, Math.min(1, -2 * aim)), handbrake: 0, direct: true };
        }
      }
      // the grip of the road ahead, as a driver reads it (wet, snow, dirt), smoothed over ~1.5 s
      // (under where its wheels will run, and with half of what loose ground piles up against them)
      const g = roadGrip(course, world, driver, metres, v, way.own);
      mu = mu < 0 ? g : mu + (g - mu) * Math.min(1, dt / 1.5);
      water.step(dt, metres);
      // (the traffic as the brain measures it; what is over the barrier it never hears of)
      const mid = way.mid(metres), seen = !M0 && !mid && !way.mid(metres + 400) ? agents : agents.filter((a) => way.mine(a.m, a.lat)).map((a) => { const c = way.mid(a.m); return { ...a, m: a.m - M0, lat: a.lat - c, to: a.to == null ? null : a.to - c, over: a.lat < 0 }; });
      const r = brain.step(dt, {
        x: p.x, z: p.z, heading: s.heading, vx: s.vel.x, vz: s.vel.y, speed: s.speed, slip: s.slip, yaw: s.yaw, steer: s.steer,
        gear: s.gear, rpm: s.rpm, redline: s.redline, wheelSpeeds: [...s.wheelSpeeds], surfaces: [...s.surfaces],
        wide: s.wide, hit: s.hit, mu: mu * s.warmth, can: driver.can, limits: driver.limits?.(), water: water.speed, rpmIn: driver.rpmIn, abs: s.abs, bite: s.bite, metres: metres - M0, lateral: lateral - mid, roadHeading: mid ? way.at(metres).heading : ctr.heading, draft: s.draft, agents: seen,
      });
      // (the brain's rev-match has no answer in reverse or neutral: no throttle then)
      if (!Number.isFinite(r.throttle)) r.throttle = 0;
      // A crossroads with someone going over (world/junction.js): stop at the line for them.
      const line = traffic?.waitAt?.(course, metres, 1, v) ?? null;
      if (line !== null) { const need = (v * v) / (2 * Math.max(0.6, line)); if (v < 0.6 && line < 6) { stuck = 0; return { ...r, throttle: 0, brake: 0, handbrake: 1 }; } if (need > 2.6) { r.throttle = 0; r.brake = Math.max(r.brake, Math.min(1, need / 8.5)); r.handbrake = 0; } }
      return r;
    },
    get turning() { return round.active; },
    debug: () => brain.debug(),
    get dump() { return brain.dump; },
    get unsticks() { return unsticks; },
  };

}
