// Auto drive (pause menu): driving/autobrain.js (the race AI's line solver and tracker, with
// a traffic corridor through every car's predicted position) at the wheel of the player's
// car, pushed a little past the tyres' grip so the car slides through the faster corners.
// Inputs only (pedals, steering): any drift is the physics answering them, and it never
// moves the car itself — stuck, it backs out and drives on, as a driver would.
//
//   const ad = createAutoDrive({ course, car, driver, traffic });
//     traffic.agents: [{ m, lat, vm, wreck }] (world/traffic.js)
//   ad.step(dt) -> { throttle, brake, steer, handbrake, direct }   (index.html: window.__autopilot)
//   ad.unsticks: how many times it has had to back out
import * as Brain from './autobrain.js';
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

export function createAutoDrive({ course, car, driver, traffic, push = PUSH, tune, drift } = {}) {
  const road = {
    at: (m, lane = 0) => course.at(m, lane),
    curvature: (m) => wrapA(course.at(m + STEP, 0).heading - course.at(m - STEP, 0).heading) / (2 * STEP),
    half: HALF, step: STEP,
  };
  const world = course.forCar();
  const brain = Brain.createBrain({ road }, { ...push, traffic: tune, drift });
  let stuck = 0, back = 0, unsticks = 0, mu = -1;
  const from = { x: 0, z: 0 };

  const lateralOf = (x, z, m) => { const c = course.at(m, 0); return (x - c.x) * Math.cos(c.heading) - (z - c.z) * Math.sin(c.heading); };

  return {
    step(dt) {
      const s = driver.state, p = car.position;
      const metres = world.metresAt(p.x, p.z), lateral = lateralOf(p.x, p.z, metres);
      const agents = traffic?.agents ?? [];
      const ctr = course.at(metres, 0);
      // Stuck (integrated, not one tick): slow for 3 s with nothing ahead to wait for (a
      // barrier, a spin; time spent waiting on purpose behind traffic in our own lane
      // doesn't count — the road is shut, backing off wouldn't open it). Back out: reverse (the
      // brake at a standstill selects it, and is then the accelerator) up to 7 m, the
      // car backing toward our lane; stop
      // short of a car behind. Then forward again, the brain re-planning from there.
      const v = s.vel.length(), waiting = brain.plan.choice === 'held';
      stuck = v >= 2 ? Math.max(0, stuck - 2 * dt) : waiting && lateral > 0.5 ? stuck : stuck + dt;
      if (back <= 0 && stuck > 3) { stuck = 0; back = 3.5; unsticks++; from.x = p.x; from.z = p.z; }
      if (back > 0) {
        back -= dt;
        const behind = agents.some((a) => a.m < metres && a.m > metres - 9 && Math.abs(a.lat - lateral) < 2.2);
        if (behind || Math.hypot(p.x - from.x, p.z - from.z) > 7) back = 0;
        else {
          // (backing toward our own lane: nose turned away from it, so the tail and the car go
          // its way — stopped nose to nose in the other lane, the oncoming car waits for us)
          const aim = wrapA(ctr.heading - Math.max(-0.5, Math.min(0.5, 0.25 * (OWN - lateral))) - s.heading);
          // reversing, the nose turns the other way to the wheels
          return { throttle: 0, brake: 0.6, steer: Math.max(-1, Math.min(1, -2 * aim)), handbrake: 0, direct: true };
        }
      }
      // the grip of the road ahead, as a driver reads it (wet, snow, dirt), smoothed over ~1.5 s
      const ah = course.at(metres + 15, 0), g = world.surface(ah.x, ah.z).grip / SURFACES.asphalt.grip;
      mu = mu < 0 ? g : mu + (g - mu) * Math.min(1, dt / 1.5);
      const r = brain.step(dt, {
        x: p.x, z: p.z, heading: s.heading, vx: s.vel.x, vz: s.vel.y, speed: s.speed, slip: s.slip, yaw: s.yaw,
        gear: s.gear, rpm: s.rpm, redline: s.redline, wheelSpeeds: [...s.wheelSpeeds], surfaces: [...s.surfaces],
        hit: s.hit, mu, metres, lateral, roadHeading: ctr.heading, draft: s.draft, agents,
      });
      // (the brain's rev-match has no answer in reverse or neutral: no throttle then)
      if (!Number.isFinite(r.throttle)) r.throttle = 0;
      return r;
    },
    debug: () => brain.debug(),
    get dump() { return brain.dump; },
    get unsticks() { return unsticks; },
  };

}
