import * as THREE from 'three';
import { createWay } from '../driving/carriageway.js';
import { weightAt } from '../world/jumps.js';
import { loadCar, setBrakeLights, applyConfig, defaultConfigFor, MODELS } from '../cars/cars.js';
import { createDriver } from '../driving/drive.js';
import { createChaseCamera } from '../driving/chase.js';
import { wake, shove, sizeOf, CAR } from '../driving/draft.js';
import { bounce, CAR_MU as SCRAPE } from '../driving/hit.js';
import { HALF, STEP } from '../world/track.js';

// A race between two AI drivers ("brains", race/brain-*.js), each in its own GT86, on
// the endless coast road. A brain only ever gives pedal and steering inputs, exactly as
// a player does: every slide, spin and barrier hit is the physics answering them.
//
// Brain module:
//   export const NAME = 'Team name';
//   export function createBrain(ctx) { return { step(dt, obs) { return { throttle, brake, steer, handbrake, direct } } } }
//   ctx.road: at(metres, lane) -> { x, z, heading } (lane + = left of centre), curvature(metres)
//     (1/m, + = bending left), half (road half-width, m), step (m between road samples)
//   obs: see observe() below.
//
// From the console (driving a GT86 on the coast road):
//   const R = await import('./src/race/race.js');
//   await R.trial(viewer, './src/race/brain-a.js', 60)      -> headless run, stats
//   R.startRace(viewer, './src/race/brain-a.js', './src/race/brain-b.js', { minutes: 10 })

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function roadFor(course) {
  const way = createWay(course), at = way.at; // (on a wide road, measured from the middle of our own side of the barrier: driving/carriageway.js)
  const curvature = (m) => wrapA(course.at(m + STEP, 0).heading - course.at(m - STEP, 0).heading) / (2 * STEP);
  return { at, room: way.room, mid: way.mid, centre: (m, lane = 0) => course.at(m, lane), curvature, half: HALF, step: STEP, weight: (m, v) => weightAt(course, m, v) }; // (weight: over a crest)
}

// One car on the road: its physics, its own road lookups, its brain.
function entrant(car, course, lane, brainModule, road, brainOpt = {}) {
  const driver = createDriver(car);
  const world = course.forCar();
  driver.setWorld(world);
  const p = course.at(-6, lane);
  driver.setStart({ x: p.x, z: p.z, heading: p.heading });
  driver.reset();
  const brain = brainModule.createBrain({ road }, brainOpt);
  return { car, driver, world, brain, name: brainModule.NAME ?? 'driver', metres: -6, top: 0, hits: 0, stuck: 0, resets: 0, lastInput: null, ...racer() };
}

// ---- a car's tune (what an engineer can set, race/engineer-*.js) ----
// tune: { track: m of extra wheel offset (wider track), setup: 'oversteer' | 'balanced'
// (drive.js SPEC.setups: where the roll stiffness is), tc, abs: aids on/off,
// paint, rims: team colours }. Everything else about the car is its model's.
export function configFor(id, tune = {}) {
  const c = { ...defaultConfigFor(id) };
  if (tune.track != null) c.track = tune.track;
  if (tune.paint) c.paint = tune.paint;
  if (tune.rims) c.rims = tune.rims;
  return c;
}
export function applyTune(driver, tune = {}) {
  driver.setSetup(tune.setup ?? 'oversteer');
  driver.state.tc = !!tune.tc;
  driver.state.abs = !!tune.abs;
}

// ---- incidents: who hit whom, and the penalty ----
// "colliding to overtake will cause penalties like a subtraction from final distance
// traveled and final leading time". At each incident (touches less than 0.6 s apart are
// one), the stewards look at who caused it: into the back of the car ahead, the car
// behind; side by side, the car that moved across into the other. If that car was the
// one attacking (behind a second before), it's penalised, by more for a harder hit.
export const PENALTY = { metres: 25, metresPerKmh: 3, seconds: 2, secondsPerKmh: 0.4 };
export const racer = () => ({ pen: { metres: 0, seconds: 0, n: 0 }, past: [], latV: 0, prevLat: null });
// Each frame, after the cars have moved: sideways speed, and where it was a moment ago.
export function trackRacer(e, t, dt) {
  const lat = e.lateral ?? 0;
  if (e.prevLat != null && dt > 0) e.latV += ((lat - e.prevLat) / dt - e.latV) * Math.min(1, dt / 0.15);
  e.prevLat = lat;
  if (!e.past.length || t - e.past[e.past.length - 1][0] >= 0.25) { e.past.push([t, e.metres]); if (e.past.length > 8) e.past.shift(); }
}
const metresAgo = (e, t, ago) => { for (let i = e.past.length - 1; i >= 0; i--) if (t - e.past[i][0] >= ago) return e.past[i][1]; return e.past[0]?.[1] ?? e.metres; };
export function judge(R, A, B, hitV) {
  if (R.t - (R.lastContact ?? -9) < 0.6) { R.lastContact = R.t; return null; }
  R.lastContact = R.t;
  R.contacts++;
  const dm = A.metres - B.metres;
  let fault, how;
  if (Math.abs(dm) > 3) { fault = dm < 0 ? A : B; how = 'into the back'; }
  else {
    const toward = (e, o) => Math.sign(o.lateral - e.lateral) * e.latV;
    fault = toward(A, B) >= toward(B, A) ? A : B; how = 'moved across';
  }
  const attacker = metresAgo(A, R.t, 1) < metresAgo(B, R.t, 1) ? A : B;
  const kmh = hitV * 3.6;
  const inc = { t: +R.t.toFixed(1), kmh: Math.round(kmh), fault: fault.name, how, penalised: fault === attacker };
  if (inc.penalised) {
    const m = PENALTY.metres + PENALTY.metresPerKmh * kmh, sec = PENALTY.seconds + PENALTY.secondsPerKmh * kmh;
    fault.pen.metres += m; fault.pen.seconds += sec; fault.pen.n++;
    inc.metres = Math.round(m); inc.seconds = +sec.toFixed(1);
  }
  (R.incidents ??= []).push(inc);
  return inc;
}

// Everything a brain is told each step.
function observe(e, other, t, road) {
  const s = e.driver.state, c = e.car.position;
  // The grip of the road ahead as this driver reads it (rain, a pool, a forest track), over about a second and a half.
  { const ah = road.centre((e.metres ?? 0) + 15, e.lateral ?? 0), q = e.world.surface(ah.x, ah.z), g = Math.min(1, e.driver.wetAhead(q, s.vel.length()) + 0.4 * (q.plough ?? 0)); e.mu = e.mu == null ? g : e.mu + (g - e.mu) * 0.011; }
  const metres = e.world.metresAt(c.x, c.z);
  const ctr = road.centre(metres, 0), mid = road.mid(metres);
  const lateral = (c.x - ctr.x) * Math.cos(ctr.heading) - (c.z - ctr.z) * Math.sin(ctr.heading); // + = left
  e.metres = metres;
  e.lateral = lateral;
  return {
    t,                                  // race time, s
    x: c.x, z: c.z, heading: s.heading, // world; the car faces (sin heading, cos heading)
    vx: s.vel.x, vz: s.vel.y,           // world velocity, m/s
    speed: s.speed,                     // m/s along the car's nose
    slip: s.slip,                       // m/s sideways (+ = toward the car's left)
    yaw: s.yaw,                         // yaw rate, rad/s (+ = turning left)
    gear: s.gear, rpm: s.rpm, redline: s.redline,
    wheelSpeeds: [...s.wheelSpeeds],    // FL FR RL RR, m/s at the tread
    surfaces: [...s.surfaces],          // what each tyre is on ('asphalt', 'shoulder', 'gutter', 'grass')
    mu: e.mu,                           // that grip, against a dry road's (1)
    wide: s.wide,                       // how many times asphalt's slip the front tyres want on this ground
    hit: s.hit,                         // > 0: touching a barrier this step (metres pushed out)
    metres,                             // distance along the road from the start line
    lateral: lateral - mid,             // m from the middle of its part of the road (+ = left)
    roadHeading: mid ? road.at(metres).heading : ctr.heading,
    limits: e.driver.limits?.(), rpmIn: e.driver.rpmIn, abs: s.abs, // what the pedals can ask of its tyres now (feet.js)
    can: e.driver.can, bite: s.bite,    // what this car can do round a bend and braking (drive.js can), and what its hot brakes have left
    draft: s.draft,                     // 0..1: how deep in the other car's wake (less drag)
    // The other car (it's solid: cars collide). lateral + = left of centre.
    opponent: other ? {
      metres: other.metres, lateral: (other.lateral ?? 0) - road.mid(other.metres ?? 0), speed: other.driver.state.vel.length(),
      x: other.car.position.x, z: other.car.position.z, heading: other.driver.state.heading,
      vx: other.driver.state.vel.x, vz: other.driver.state.vel.y,
    } : null,
  };
}

// Stuck (wedged, or facing the wrong way and not getting anywhere): after 6 s the
// marshals put the car back on the road where it was, stopped. Rarely needed.
function marshal(e, dt, road) {
  const s = e.driver.state;
  const along = road.at(e.metres, 0);
  const fwdOk = Math.cos(wrapA(s.heading - along.heading)) > 0;
  e.stuck = s.vel.length() < 1.5 || !fwdOk ? e.stuck + dt : 0;
  if (e.stuck > 6) {
    const p = road.at(e.metres, e.metres > 0 ? 2.2 : 0);
    e.driver.setStart({ x: p.x, z: p.z, heading: p.heading });
    e.driver.reset();
    e.stuck = 0;
    e.resets++;
  }
}

function stepEntrant(e, other, t, dt, road) {
  const obs = observe(e, other, t, road);
  let inp;
  try { inp = e.brain.step(dt, obs) ?? {}; } catch (err) { console.error(e.name, err); inp = {}; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : 0));
  const input = { throttle: clamp(inp.throttle, 0, 1), brake: clamp(inp.brake, 0, 1), steer: clamp(inp.steer, -1, 1), handbrake: clamp(inp.handbrake, 0, 1), direct: inp.direct !== false };
  e.lastInput = input;
  e.driver.update(dt, input);
  e.top = Math.max(e.top, e.driver.state.vel.length());
  if (e.driver.state.hit > 0) e.hits += dt;
  marshal(e, dt, road);
  return obs;
}

// Paths are the page's (./race/brain-a.js), loaded fresh each time so edits show.
const fresh = (url) => { const u = new URL(url, location.href); u.searchParams.set('v', Date.now()); return import(u.href); };

// Headless test: one GT86, off screen, `seconds` of race time as fast as the page can
// run it. Returns how far it got, its speeds and its scrapes.
export async function trial(V, url, seconds = 60, { lane = 2.2 } = {}) {
  const course = V.track;
  if (!course) throw new Error('start driving first (the road is built when you drive)');
  const road = roadFor(course);
  const mod = await fresh(url);
  const car = await loadCar('toyota-gt86');
  const e = entrant(car, course, lane, mod, road);
  const dt = 1 / 60, t0 = performance.now();
  let t = 0, minKmh = Infinity, sumV = 0;
  const trace = [];
  while (t < seconds) {
    const obs = stepEntrant(e, null, t, dt, road);
    t += dt;
    const v = e.driver.state.vel.length();
    sumV += v * dt;
    if (t > 5) minKmh = Math.min(minKmh, v * 3.6);
    if (Math.round(t * 60) % 120 === 0) trace.push(`${t.toFixed(0)}s ${Math.round(obs.metres)}m ${Math.round(v * 3.6)}kmh lat${obs.lateral.toFixed(1)} k${(road.curvature(obs.metres) * 100).toFixed(1)}${obs.hit > 0 ? ' HIT' : ''}`);
  }
  return {
    name: e.name, seconds, metres: Math.round(e.metres), avgKmh: Math.round((sumV / t) * 3.6),
    topKmh: Math.round(e.top * 3.6), minKmhAfter5s: Math.round(minKmh), barrierSeconds: +e.hits.toFixed(1), marshalResets: e.resets,
    wallMs: Math.round(performance.now() - t0), trace,
  };
}

// ---- off-screen running for engineers and training ----
// Cars for off-screen runs, kept (slot: two of the same model in a duel need two cars).
const benchCars = new Map();
async function benchCar(id, slot = 0) {
  const k = `${id}#${slot}`;
  if (!benchCars.has(k)) benchCars.set(k, await loadCar(id));
  return benchCars.get(k);
}
const place = (e, course, m, lane) => { const p = course.at(m, lane); e.driver.setStart({ x: p.x, z: p.z, heading: p.heading }); e.driver.reset(); e.metres = m; e.lateral = lane; };

// One car, one tune, off screen from a standing start at `from` m: how it went.
export async function testDrive(V, url, id, tune = {}, { seconds = 40, from = 0, lane = 0, mod, brain = {} } = {}) {
  const course = V.track, road = roadFor(course);
  mod ??= await fresh(url);
  const car = await benchCar(id);
  applyConfig(car, configFor(id, tune));
  const e = entrant(car, course, lane, mod, road, brain);
  applyTune(e.driver, tune);
  place(e, course, from, lane);
  const dt = 1 / 60;
  let t = 0, sumV = 0, minV = Infinity;
  while (t < seconds) {
    stepEntrant(e, null, t, dt, road);
    t += dt;
    const v = e.driver.state.vel.length();
    sumV += v * dt;
    if (t > 6) minV = Math.min(minV, v);
  }
  return { metres: Math.round(e.metres - from), avgKmh: +((sumV / t) * 3.6).toFixed(1), topKmh: Math.round(e.top * 3.6), minKmh: Math.round(minV * 3.6), barrierSeconds: +e.hits.toFixed(2), resets: e.resets };
}

// Two cars off screen, the same way as on screen (solid cars, slipstream, stewards).
// B starts gapB m up the road. Returns passes, final gap, incidents and penalties.
export async function duel(V, url, { carA = 'toyota-gt86', carB = 'toyota-gt86', tuneA = {}, tuneB = {}, optA = {}, optB = {}, seconds = 60, from = 200, gapB = 20, laneA = 0, laneB = 0, mod } = {}) {
  const course = V.track, road = roadFor(course);
  mod ??= await fresh(url);
  const ca = await benchCar(carA, 0), cb = await benchCar(carB, 1);
  applyConfig(ca, configFor(carA, tuneA)); applyConfig(cb, configFor(carB, tuneB));
  const A = entrant(ca, course, laneA, mod, road, optA), B = entrant(cb, course, laneB, mod, road, optB);
  A.name = 'A'; B.name = 'B';
  applyTune(A.driver, tuneA); applyTune(B.driver, tuneB);
  place(A, course, from, laneA); place(B, course, from + gapB, laneB);
  const R = { t: 0, contacts: 0, incidents: [] };
  const dt = 1 / 60;
  let passT = null, aheadSince = null;
  const trace = [], walls = [];
  while (R.t < seconds) {
    if (Math.round(R.t * 60) % 60 === 0) trace.push(`${R.t.toFixed(0)}s gap${(B.metres - A.metres).toFixed(0)} A${Math.round(A.driver.state.vel.length() * 3.6)}@${(A.lateral ?? 0).toFixed(1)} B${Math.round(B.driver.state.vel.length() * 3.6)}@${(B.lateral ?? 0).toFixed(1)}${A.driver.state.hit > 0 ? ' Ahit' : ''}`);
    stepEntrant(A, B, R.t, dt, road);
    stepEntrant(B, A, R.t, dt, road);
    R.t += dt;
    for (const e of [A, B]) { const I = e.driver.state.impact; if (I && I.dv > 1) { if (R.t - (e.wallT ?? -9) > 1.5) walls.push({ who: e.name, t: +R.t.toFixed(1), m: Math.round(e.metres), dv: +I.dv.toFixed(1), head: +(Math.max(0, I.nose) * I.dv).toFixed(1), kmh: Math.round(e.driver.state.vel.length() * 3.6) }); e.wallT = R.t; } } // (what they hit that stands still)
    const hitV = carContact(A, B);
    if (hitV > 0.3) judge(R, A, B, hitV);
    slipstream(A, B, dt); slipstream(B, A, dt);
    trackRacer(A, R.t, dt); trackRacer(B, R.t, dt);
    // a pass: A clear ahead (by more than a car) and staying there 3 s
    if (A.metres - B.metres > 5) { aheadSince ??= R.t; if (passT == null && R.t - aheadSince > 3) passT = aheadSince; } else aheadSince = null;
  }
  return { passT, gap: +(A.metres - B.metres).toFixed(1), walls, km: +((A.metres + B.metres - 2 * from - gapB) / 1000).toFixed(2), contacts: R.contacts, incidents: R.incidents, penA: A.pen, penB: B.pen, barrierA: +A.hits.toFixed(2), barrierB: +B.hits.toFixed(2), resets: A.resets + B.resets, trace };
}

// What an engineer gets to work with (race/engineer-*.js): the cars, and test drives with
// the race driver. Each engineer has a lab of their own and never sees the other's.
export function createLab(V, driverUrl, log = () => {}) {
  let mod = null;
  return {
    models: MODELS.map((m) => ({ id: m.id, name: m.name })),
    async test(id, tune = {}, opts = {}) {
      mod ??= await fresh(driverUrl);
      const r = await testDrive(V, driverUrl, id, tune, { ...opts, mod });
      await new Promise((ok) => setTimeout(ok, 0)); // let the page draw between runs
      return r;
    },
    log,
  };
}

// ---- the race on screen ----
// The standings board stays out of the way (the rank and time badges say what matters);
// Tab shows or hides it.
document.addEventListener('keydown', (e) => {
  const r = document.getElementById('race');
  if (e.code !== 'Tab' || !r) return;
  e.preventDefault();
  r.classList.toggle('board');
});
function panel() {
  const el = document.createElement('div');
  el.id = 'race';
  el.innerHTML = `<style>
    #race{position:fixed;top:0;right:0;z-index:30;font:700 12px/1.25 'Zen Kaku Gothic New',system-ui,sans-serif;color:#111;pointer-events:none}
    #race .box{display:none}
    #race.board .box{display:block}
    #race .hint{position:fixed;top:168px;right:22px;font:900 11px 'Zen Kaku Gothic New',sans-serif;letter-spacing:.14em;color:#111;background:#f7f4ec;border:2px solid #111;border-radius:50%;padding:4px 14px}
    #race .hint b{font:400 10px 'Caveat Brush','Sedgwick Ave Display',sans-serif;background:#111;color:#f7f4ec;padding:1px 5px;margin-right:6px;border-radius:3px}
    body.split #race .hint{display:none}
    #race.board .hint{display:none}
    #race .box{background:#f7f4ec;border:3px solid #111;box-shadow:6px 6px 0 #111;margin:10px 12px;padding:8px 10px;min-width:330px;transform:rotate(1.2deg)}
    #race .clock{font:400 26px/1 'Caveat Brush','Sedgwick Ave Display',system-ui;letter-spacing:1px}
    #race .clock small{font:800 11px 'Zen Kaku Gothic New',sans-serif;letter-spacing:2px;margin-left:6px}
    #race table{border-collapse:collapse;width:100%;margin-top:6px}
    #race td,#race th{padding:2px 5px;text-align:right;white-space:nowrap}
    #race th{text-align:left;font-weight:900}
    #race tr.lead th::before{content:'▶ ';color:#111}
    #race thead td{font-size:10px;letter-spacing:1px;color:#555;border-bottom:2px solid #111}
    #race .swatch{display:inline-block;width:10px;height:10px;border:2px solid #111;margin-right:4px;vertical-align:-1px}
    #race .result{margin-top:8px;border-top:3px solid #111;padding-top:6px}
    #race .result b{background:#111;color:#f7f4ec;padding:0 4px}
    #race .call{font:800 13px 'Zen Kaku Gothic New',sans-serif;margin-top:4px}
    body.split .speedlines, body.split #speedo, body.split #minimap{display:none!important}
    body.split #race{left:0;right:0}
    body.split #race .box{width:max-content;margin:10px auto} /* centred over the divider (no transform on #race: its fixed plates must stay on the screen) */
    #race .divider{display:none}
    body.split #race .divider{display:block;position:fixed;top:0;bottom:0;left:50%;width:6px;margin-left:-3px;background:#111;box-shadow:0 0 0 2px #f7f4ec;z-index:-1}
    #race .plate{display:none}
    body.split #race .plate{display:block;position:fixed;bottom:18px;background:#f7f4ec;border:3px solid #111;box-shadow:4px 4px 0 #111;padding:5px 10px;font:900 14px 'Zen Kaku Gothic New',system-ui;transform:rotate(-1.5deg)}
    #race .plate .v{font:400 24px 'Caveat Brush','Sedgwick Ave Display',sans-serif;margin-left:8px}
    #race .plate .tag{font-size:10px;letter-spacing:2px;margin-left:8px;background:#111;color:#f7f4ec;padding:1px 5px}
    /* position + elapsed time, per car: the rank in big lettering, the time in a caption box */
    #race .pos{position:fixed;top:16px;right:18px;text-align:right;transform-origin:right top;font-family:'Caveat Brush','Sedgwick Ave Display',sans-serif;font-weight:400;color:#111;transform:rotate(-2deg);transform-origin:left top}
    body.split #race .pos{left:16px;right:auto;text-align:left;transform-origin:left top}
    body.split #race .pos.b{left:auto;right:18px;text-align:right;transform-origin:right top} /* (the race board covers the inner corners) */

    #race .pos.b{display:none}
    #race .pos .p-time{margin:-6px 18px 0 auto} #race .pos .p-who{margin:6px 24px 0 0}
    body.split #race .pos.a .p-time{margin:-6px 0 0 18px} body.split #race .pos.a .p-who{margin:6px 0 0 24px}
    body:not(.split) #race .box{margin-top:156px} /* one view: under the rank and time */
    body.split #race .pos.b{display:block}
    #race .p-rank{position:relative;display:inline-flex;align-items:flex-start;padding:0 4px}
    #race .p-rank b{font-weight:400;font-size:64px;line-height:1;color:#f7f4ec;-webkit-text-stroke:8px #111;paint-order:stroke fill;text-shadow:5px 5px 0 #111}
    #race .p-rank sup{font-size:26px;line-height:1;margin:6px 0 0 2px;color:#f7f4ec;-webkit-text-stroke:6px #111;paint-order:stroke fill}
    #race .p-rank i{font-style:normal;font-size:18px;align-self:flex-end;margin:0 0 8px 8px;color:#f7f4ec;background:#111;padding:0 6px}
    #race .p-time{display:block;width:max-content;margin:2px 0 0 18px;padding:3px 12px 1px;background:#f7f4ec;border:2px solid #111;font-size:24px;letter-spacing:.02em;font-variant-numeric:tabular-nums}
    #race .p-time small{font:800 11px 'Zen Kaku Gothic New',sans-serif;letter-spacing:.18em;margin-right:8px}
    #race .p-who{display:inline-block;margin:6px 0 0 24px;padding:2px 10px;background:#111;color:#f7f4ec;font:900 12px 'Zen Kaku Gothic New',sans-serif;letter-spacing:.12em}
    #race .p-who i{display:inline-block;width:9px;height:9px;margin-right:6px;border:2px solid #f7f4ec}
    #race .pos.up .p-rank{animation:p-up .5s cubic-bezier(.2,1.8,.4,1)}
    @keyframes p-up{0%{transform:scale(1.6) rotate(-6deg)}100%{transform:none}}
  </style><div class="pos a"></div><div class="pos b"></div><div class="hint"><b>TAB</b>STANDINGS</div><div class="divider"></div><div class="plate" style="left:18px"></div><div class="plate" style="left:calc(50% + 18px)"></div><div class="box"><div class="clock"></div><table><thead><tr><td style="text-align:left">DRIVER</td><td>KM</td><td>KM/H</td><td>TOP</td><td>LED</td><td>PEN</td></tr></thead><tbody></tbody></table><div class="call"></div><div class="result"></div></div>`;
  document.body.appendChild(el);
  return el;
}

// ---- car against car ----
// Each car is a box in the road plane, its own footprint (measured once from the model).
// Overlapping boxes are pushed apart along the axis of least overlap (the lighter car
// moves more) and get the impulse of the hit at the contact point, from the cars' masses
// and yaw inertia: a tap on a rear corner turns a car, a hard one can spin it. The bounce
// is livelier in a nudge than in a big hit (the panels crumple and take the energy), and
// the scrape between the bodies is metal on metal. What the tyres do after (slide, grip,
// roll the body) is the driving model's own: nothing here is scripted.
const HALF_L = 2.13, HALF_W = 0.95;
const _box = new THREE.Box3(), _part = new THREE.Box3(), _size = new THREE.Vector3();
// The car's half length and half width (body, not mirrors), measured with it turned square.
function footprint(car) {
  if (car.userData.footprint) return car.userData.footprint;
  const ry = car.rotation.y;
  car.rotation.y = 0; car.updateMatrixWorld(true);
  // (solid parts only: not the soft shadow blob under it, lights' glows and the like)
  _box.makeEmpty();
  car.traverse((o) => { if (o.isMesh && o.visible && !o.material?.transparent && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _box.union(_part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } });
  _box.getSize(_size);
  car.rotation.y = ry; car.updateMatrixWorld(true);
  const ok = _size.x > 0.5 && _size.z > 1.5;
  const fp = ok ? { l: THREE.MathUtils.clamp(_size.z / 2 - 0.02, 1.85, 2.6), w: THREE.MathUtils.clamp(_size.x / 2 - 0.08, 0.8, 1.05) } : { l: HALF_L, w: HALF_W };
  car.userData.footprint = fp;
  return fp;
}
function boxOf(e) {
  const h = e.driver.state.heading, p = e.car.position, fp = footprint(e.car);
  return { c: [p.x, p.z], f: [Math.sin(h), Math.cos(h)], s: [Math.cos(h), -Math.sin(h)], l: fp.l, w: fp.w };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
function cornersOf(b) {
  const out = [];
  for (const i of [-1, 1]) for (const j of [-1, 1]) out.push([b.c[0] + b.f[0] * b.l * i + b.s[0] * b.w * j, b.c[1] + b.f[1] * b.l * i + b.s[1] * b.w * j]);
  return out;
}
function inside(b, p) {
  const d = [p[0] - b.c[0], p[1] - b.c[1]];
  return Math.abs(dot(d, b.f)) <= b.l && Math.abs(dot(d, b.s)) <= b.w;
}
const reach = (b, ax) => b.l * Math.abs(dot(b.f, ax)) + b.w * Math.abs(dot(b.s, ax)); // half extent along ax
// Returns the hit's strength (m/s closing speed) or 0.
export function carContact(A, B) {
  const a = boxOf(A), b = boxOf(B);
  const d = [b.c[0] - a.c[0], b.c[1] - a.c[1]];
  if (dot(d, d) > 36) return 0;
  let pen = Infinity, n = null;
  for (const ax of [a.f, a.s, b.f, b.s]) {
    const o = reach(a, ax) + reach(b, ax) - Math.abs(dot(d, ax));
    if (o <= 0) return 0; // a gap along this axis: not touching
    if (o < pen) { pen = o; n = dot(d, ax) >= 0 ? ax : [-ax[0], -ax[1]]; }
  }
  // Contact point: the corners of each box inside the other; with none (side to side,
  // the faces overlapping) the middle of where the two faces overlap.
  const pts = [...cornersOf(a).filter((p) => inside(b, p)), ...cornersOf(b).filter((p) => inside(a, p))];
  let cp;
  if (pts.length) cp = [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];
  else {
    const t = [-n[1], n[0]], at = dot(a.c, t), bt = dot(b.c, t), ea = reach(a, t), eb = reach(b, t);
    const mid = (Math.max(at - ea, bt - eb) + Math.min(at + ea, bt + eb)) / 2 - at;
    const out = reach(a, n) - pen / 2;
    cp = [a.c[0] + n[0] * out + t[0] * mid, a.c[1] + n[1] * out + t[1] * mid];
  }
  const sa = A.driver.state, sb = B.driver.state;
  const ma = sa.mass, mb = sb.mass, Ia = sa.yawInertia, Ib = sb.yawInertia;
  // Apart, each by its share (the heavier car gives less ground).
  const ka = mb / (ma + mb), kb = ma / (ma + mb);
  A.car.position.x -= n[0] * pen * ka; A.car.position.z -= n[1] * pen * ka;
  B.car.position.x += n[0] * pen * kb; B.car.position.z += n[1] * pen * kb;
  // Impulse. A point r from a car's centre moves at yaw × (r.z, −r.x) from the turning.
  const ra = [cp[0] - a.c[0], cp[1] - a.c[1]], rb = [cp[0] - b.c[0], cp[1] - b.c[1]];
  const va = [sa.vel.x + sa.yaw * ra[1], sa.vel.y - sa.yaw * ra[0]];
  const vb = [sb.vel.x + sb.yaw * rb[1], sb.vel.y - sb.yaw * rb[0]];
  const rel = [vb[0] - va[0], vb[1] - va[1]];
  const vn = dot(rel, n);
  if (vn >= 0) return 0.01; // touching, already parting
  const cr = (r, v) => r[1] * v[0] - r[0] * v[1]; // how much an impulse v at r turns the car
  const along = (dir) => 1 / ma + 1 / mb + cr(ra, dir) ** 2 / Ia + cr(rb, dir) ** 2 / Ib;
  const J = (-(1 + bounce(-vn)) * vn) / along(n);
  const t = [-n[1], n[0]];
  const Jt = Math.max(-SCRAPE * J, Math.min(SCRAPE * J, -dot(rel, t) / along(t)));
  const imp = [n[0] * J + t[0] * Jt, n[1] * J + t[1] * Jt];
  sa.vel.x -= imp[0] / ma; sa.vel.y -= imp[1] / ma; sa.yaw -= cr(ra, imp) / Ia;
  sb.vel.x += imp[0] / mb; sb.vel.y += imp[1] / mb; sb.yaw += cr(rb, imp) / Ib;
  // The bodies nod and lean from it on their springs (those that have some: drive.js).
  if (sa.jar) sa.jar(-dot(imp, a.f), -dot(imp, a.s), 0.5);
  if (sb.jar) sb.jar(dot(imp, b.f), dot(imp, b.s), 0.5);
  return -vn;
}

// Slipstream (driving/draft.js): right behind another car the air is already moving with you; the deeper in, the less
// drag (drive.js: s.draft), and one close behind helps the car ahead a little (s.push).
function slipstream(e, o, dt) {
  const a = boxOf(e), p = o.car.position;
  const d = [p.x - a.c[0], p.z - a.c[1]];
  const ahead = dot(d, a.f), side = Math.abs(dot(d, a.s));
  const v = e.driver.state.vel.length();
  let want = 0, tail = 0;
  if (ahead > 3 && v > 15) want = Math.min(0.86, wake(ahead - CAR, side, ahead) * sizeOf(o.driver.aero.cdA));
  else if (ahead < -3 && v > 15) tail = shove(-ahead - CAR, side, -ahead);
  const s = e.driver.state;
  s.push += (tail - s.push) * Math.min(1, dt / 0.25);
  s.draft += (want - s.draft) * Math.min(1, dt / 0.25); // the wake builds and fades over a moment
  return s.draft;
}

let R_voice = null; // the race's extra car voice (one race at a time)

// Rolling start: the cars line up this far behind the start line and roll off together
// behind a pace speed, side by side; the race goes green as they cross the line.
const ROLL_FROM = 300, PACE = 80 / 3.6;

// The formation driver (same for both cars): keep to its lane at the pace speed (slower
// where the road ahead bends), easing on or off to stay level with the other car.
function pace(e, other, road) {
  const s = e.driver.state, c = e.car.position;
  const v = s.vel.length();
  const look = road.at(e.metres + 5 + v * 0.45, e.lane);
  const want = Math.atan2(look.x - c.x, look.z - c.z);
  const err = wrapA(want - s.heading);
  let vMax = PACE;
  for (let d = 0; d < 90; d += 4) {
    const k = Math.abs(road.curvature(e.metres + d));
    vMax = Math.min(vMax, Math.sqrt((0.55 * 9.81) / Math.max(k, 1e-4) + 2 * 4 * d));
  }
  const target = vMax + Math.max(-3, Math.min(3, (other.metres - e.metres) * 0.6));
  const dv = target - v;
  return { throttle: dv > 0 ? Math.min(0.7, 0.15 + dv * 0.25) : 0, brake: dv < -1.5 ? Math.min(0.5, -dv * 0.12) : 0, steer: Math.max(-1, Math.min(1, err / 0.6)), handbrake: 0, direct: true };
}

// opts.teams: [{ id, tune, engineer, colour }, { ... }]: each car as its engineer chose and
// tuned it (engineeredRace below); car A then replaces the page's car for the race.
export async function startRace(V, urlA, urlB, { minutes = 10, split = true, carB: idB = 'toyota-gt86', teams = null } = {}) {
  const course = V.track;
  if (!course) throw new Error('start driving first');
  stopRace();
  const road = roadFor(course);
  const [modA, modB] = await Promise.all([fresh(urlA), fresh(urlB)]);

  // Car A is the car already on screen (or engineer A's car, put in its place); car B a
  // second car beside it: a blue GT86 unless another model is asked for (opts.carB).
  let carA = V.driveCar, pageCar = null;
  if (teams) {
    carA = await loadCar(teams[0].id, configFor(teams[0].id, teams[0].tune));
    pageCar = V.swapDriveCar(carA, (d) => applyTune(d, teams[0].tune));
  }
  const carB = teams ? await loadCar(teams[1].id, configFor(teams[1].id, teams[1].tune))
    : await loadCar(idB, idB === 'toyota-gt86' ? { ...defaultConfigFor(idB), paint: '#1f5fd1', rims: '#c9ccd2' } : defaultConfigFor(idB));
  carA.parent.parent.add(carB);
  carB.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  window.__otherCars = [carB]; // its outline boils with its own speed (index.html)
  carB.userData.nameTag = modB.NAME ?? 'B'; // (its name over it, index.html)
  // Car A keeps the page's own driver (so the HUD, tyre marks and camera follow it); it
  // goes to the left lane, B to the right, side by side behind the line.
  const A = { car: carA, driver: V.driver, world: course.forCar(), brain: modA.createBrain({ road }), name: `Orange · ${modA.NAME ?? 'A'}`, metres: -6, top: 0, hits: 0, stuck: 0, resets: 0, colour: '#e2541c', ...racer() };
  A.lane = 2.2;
  const pa = course.at(-ROLL_FROM, 2.2);
  A.driver.setWorld(A.world);
  A.driver.setStart({ x: pa.x, z: pa.z, heading: pa.heading });
  A.driver.reset();
  const B = { ...entrant(carB, course, -2.2, modB, road), colour: '#1f5fd1', lane: -2.2 };
  B.name = `Blue · ${B.name}`;
  if (teams) {
    const label = (t) => `${t.engineer} · ${MODELS.find((m) => m.id === t.id)?.name ?? t.id}`;
    A.name = label(teams[0]); B.name = label(teams[1]);
    A.colour = teams[0].colour; B.colour = teams[1].colour;
    applyTune(B.driver, teams[1].tune);
  }
  carB.userData.driver = B.driver; // index.html reads it for the car's tyre wake
  const pb = course.at(-ROLL_FROM, -2.2);
  B.driver.setStart({ x: pb.x, z: pb.z, heading: pb.heading });
  B.driver.reset();
  A.metres = B.metres = -ROLL_FROM;

  const chaseB = createChaseCamera(V.camera, carB);
  // Split screen: a camera of its own behind each car, left half orange, right half blue.
  const camA = V.camera.clone(), camB = V.camera.clone();
  for (const c of [camA, camB]) { c.fov = 58; c.updateProjectionMatrix(); }
  const chaseSA = createChaseCamera(camA, carA), chaseSB = createChaseCamera(camB, carB);
  if (split) { window.__split = { cameras: [camA, camB], cars: [carA, carB] }; document.body.classList.add('split'); }
  const el = panel();
  const plates = el.querySelectorAll('.plate');
  const posEls = el.querySelectorAll('.pos');
  const lastRank = [0, 0];
  // Car B's sound (car A's is the page's own); start-line beeps.
  const audio = window.__audio;
  const voiceB = audio?.voice();
  R_voice = voiceB;
  let beeped = 0, wasHitB = false;
  const body = el.querySelector('tbody'), clock = el.querySelector('.clock'), call = el.querySelector('.call'), result = el.querySelector('.result');
  const R = { V, pageCar, teams, incidents: [], A, B, course, t: 0, rolling: true, contacts: 0, minutes, led: { A: 0, B: 0 }, leader: null, changes: 0, done: false, maxGap: { A: 0, B: 0 }, log: [] };
  window.__race = R;
  let camOn = 'A', camHold = 0;

  const row = (e, key) => `<tr class="${R.leader === key ? 'lead' : ''}"><th><span class="swatch" style="background:${e.colour}"></span>${e.name}</th><td>${(Math.max(0, e.metres) / 1000).toFixed(2)}</td><td>${Math.round(e.driver.state.vel.length() * 3.6)}</td><td>${Math.round(e.top * 3.6)}</td><td>${fmt(R.led[key])}</td><td>${e.pen.n ? `−${Math.round(e.pen.metres)} m · −${Math.round(e.pen.seconds)} s` : '–'}</td></tr>`;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // After the flag: brake to a stop, then sit on the handbrake (stopped, the brake pedal
  // would select reverse and drive the car backwards, as S does).
  const hold = (e) => (Math.abs(e.driver.state.speed) > 0.5 && e.driver.state.gear >= 0
    ? { throttle: 0, brake: 1, steer: 0, handbrake: 0, direct: true }
    : { throttle: 0, brake: 0, steer: 0, handbrake: 1, direct: true });
  // Car A through the page's race hook (keys don't take it over).
  window.__raceInput = (dt) => {
    if (R.done) return hold(A);
    if (R.rolling) { observe(A, B, 0, road); return { ...pace(A, B, road), label: 'ROLLING START' }; }
    const obs = observe(A, B, R.t, road);
    let inp;
    try { inp = A.brain.step(dt, obs) ?? {}; } catch (err) { console.error(A.name, err); inp = {}; }
    const c = (x, a, b) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : 0));
    return { throttle: c(inp.throttle, 0, 1), brake: c(inp.brake, 0, 1), steer: c(inp.steer, -1, 1), handbrake: c(inp.handbrake, 0, 1), direct: inp.direct !== false, label: `${A.name} vs ${B.name}` };
  };
  // Everything else, once a frame after car A has moved.
  window.__frameHook = (dt) => {
    if (!R.rolling) R.t += dt;
    if (R.done) {
      B.driver.update(dt, hold(B));
      setBrakeLights(carB, B.driver.state.braking, dt);
      if (split) { chaseSA.update(dt, A.driver.state.vel.length(), A.driver.state, course); chaseSB.update(dt, B.driver.state.vel.length(), B.driver.state, course); }
      return;
    }
    if (R.rolling) {
      observe(B, A, 0, road);
      B.driver.update(dt, pace(B, A, road));
      // Green flag as the pair crosses the line (the brains take over at speed).
      if ((A.metres + B.metres) / 2 >= 0) { R.rolling = false; R.greenKmh = Math.round(((A.driver.state.vel.length() + B.driver.state.vel.length()) / 2) * 3.6); R.log.push(`green at ${R.greenKmh} km/h, gap ${(A.metres - B.metres).toFixed(1)} m`); }
    } else {
      // A has already stepped (page loop); keep its bookkeeping here.
      A.top = Math.max(A.top, A.driver.state.vel.length());
      if (A.driver.state.hit > 0) A.hits += dt;
      marshal(A, dt, road);
      stepEntrant(B, A, R.t, dt, road);
    }
    setBrakeLights(carB, B.driver.state.braking, dt);
    // Cars are solid, and each feels the other's wake.
    const hitV = carContact(A, B);
    if (hitV > 0.3) audio?.thud(hitV, 0);
    if (hitV > 0.3) {
      // Touches less than 0.6 s apart are the same incident; the stewards judge each one.
      if (R.rolling) R.lastContact = R.t;
      else {
        const inc = judge(R, A, B, hitV);
        if (inc) {
          R.log.push(`${inc.t}s contact at ${inc.kmh} km/h: ${inc.fault} ${inc.how}${inc.penalised ? ` (overtaking): −${inc.metres} m, −${inc.seconds} s` : ' (no penalty: not the attacker)'}`);
          if (inc.penalised) {
            R.penText = `PENALTY ${inc.fault}: −${inc.metres} m · −${inc.seconds} s (${inc.how})`; R.penFlash = 4;
            // The on-screen pop-up (index.html, pause.js createMpHud().penalty).
            dispatchEvent(new CustomEvent('touge:penalty', { detail: { who: inc.fault, metres: inc.metres, seconds: inc.seconds, how: inc.how, n: (inc.fault === A.name ? A : B).pen.n } }));
          }
        }
      }
      R.contactFlash = 1.2;
    }
    R.contactFlash = Math.max(0, (R.contactFlash ?? 0) - dt);
    R.penFlash = Math.max(0, (R.penFlash ?? 0) - dt);
    trackRacer(A, R.t, dt); trackRacer(B, R.t, dt);
    slipstream(A, B, dt);
    slipstream(B, A, dt);
    // B's sound: right speaker in a split screen; otherwise placed and faded by where
    // it is from the camera.
    if (voiceB) {
      let pan = 0.55, gain = 1;
      if (!split) {
        const cam = V.camera, p = carB.position;
        const dx = p.x - cam.position.x, dz = p.z - cam.position.z, dist = Math.hypot(dx, dz);
        const m = cam.matrixWorld.elements; // column 0: the camera's right
        pan = Math.max(-1, Math.min(1, (dx * m[0] + dz * m[2]) / Math.max(4, dist)));
        gain = Math.min(1, 12 / Math.max(12, dist));
      }
      voiceB.update(dt, B.driver.state, { pan, gain });
      if (B.driver.state.impact?.dv > (wasHitB ? 2 : 0.3)) audio.thud(Math.min(12, B.driver.state.impact.dv), pan); // (as hard as the hit, not as fast as the car)
      wasHitB = B.driver.state.hit > 0.005;
    }
    // Start-line beeps at 150, 100 and 50 m to go, a high one at the green flag.
    if (audio) {
      const toGo = -(A.metres + B.metres) / 2;
      if (R.rolling && beeped < 3 && toGo < 150 - beeped * 50) { audio.beep(520, 0.16); beeped++; }
      if (!R.rolling && beeped < 4) { audio.beep(1040, 0.45); beeped = 4; }
    }
    if (!R.rolling) for (const e of [A, B]) e.draftTime = (e.draftTime ?? 0) + (e.driver.state.draft > 0.25 ? dt : 0);

    const gap = A.metres - B.metres;
    const leader = Math.abs(gap) < 0.05 ? R.leader : gap > 0 ? 'A' : 'B';
    if (!R.rolling && R.t > 0) {
      if (leader && leader !== R.leader && R.leader) { R.changes++; R.log.push(`${R.t.toFixed(1)}s ${leader === 'A' ? A.name : B.name} takes the lead`); }
      R.leader = leader;
      if (leader) R.led[leader] += dt;
      R.maxGap[leader] = Math.max(R.maxGap[leader] ?? 0, Math.abs(gap));
    }
    // TV camera: on the leader, unless the battle is close, then on whoever's behind
    // (so both cars are in shot). Held at least 4 s between cuts.
    if (split) {
      chaseSA.update(dt, A.driver.state.vel.length(), A.driver.state, course);
      chaseSB.update(dt, B.driver.state.vel.length(), B.driver.state, course);
      [A, B].forEach((e, n) => {
        const k = n ? 'B' : 'A';
        plates[n].innerHTML = `<span class="swatch" style="background:${e.colour}"></span>${e.name}<span class="v">${Math.round(e.driver.state.vel.length() * 3.6)}</span> km/h${!R.rolling && R.leader === k ? '<span class="tag">LEADER</span>' : !R.rolling && R.leader ? `<span class="tag">−${Math.abs(gap).toFixed(0)} m</span>` : ''}${e.driver.state.draft > 0.25 ? `<span class="tag">SLIPSTREAM ${Math.round(e.driver.state.draft * 40)}%</span>` : ''}${R.contactFlash > 0 ? '<span class="tag">CONTACT!</span>' : ''}`;
      });
    } else {
      camHold -= dt;
      const want = Math.abs(gap) < 25 ? (gap > 0 ? 'B' : 'A') : leader ?? 'A';
      if (want !== camOn && camHold <= 0) { camOn = want; camHold = 4; chaseB.reset(); }
      if (camOn === 'B') chaseB.update(dt, B.driver.state.vel.length());
    }

    // Position and elapsed time for each car (by distance less penalties: what counts at
    // the flag); a rank won flashes in.
    {
      const eff = (e) => e.metres - (e.pen?.metres ?? 0);
      const tEl = Math.max(0, R.t);
      const clockTxt = R.rolling ? '--:--.-' : `${Math.floor(tEl / 60)}:${(tEl % 60).toFixed(1).padStart(4, '0')}`;
      [A, B].forEach((e, n) => {
        const other = n ? A : B;
        const rank = R.rolling ? 0 : eff(e) >= eff(other) ? 1 : 2;
        const el2 = posEls[n];
        if (!el2.firstChild) el2.innerHTML = `<div class="p-rank"><b></b><sup></sup><i>/ 2</i></div><span class="p-time"><small></small><span class="t"></span></span><br><span class="p-who"><i></i><span></span></span>`;
        const set = (q, v) => { const x = el2.querySelector(q); if (x.textContent !== v) x.textContent = v; };
        set('.p-rank b', rank ? String(rank) : '–');
        set('.p-rank sup', rank === 1 ? 'ST' : rank === 2 ? 'ND' : '');
        set('.p-time small', R.done ? 'FINAL' : 'TIME');
        set('.p-time .t', clockTxt);
        set('.p-who span', e.name.toUpperCase());
        el2.querySelector('.p-who i').style.background = e.colour;
        if (!split) el2.style.display = (n ? 'B' : 'A') === camOn ? 'block' : 'none'; // one view: the car on camera
        if (rank === 1 && lastRank[n] === 2) { el2.classList.remove('up'); void el2.offsetWidth; el2.classList.add('up'); }
        lastRank[n] = rank;
      });
    }
    const trail = gap > 0 ? B : A;
    const secs = Math.abs(gap) / Math.max(5, trail.driver.state.vel.length());
    const left = R.minutes * 60 - Math.max(0, R.t);
    clock.innerHTML = R.rolling ? `${Math.max(0, Math.round(-(A.metres + B.metres) / 2))} m<small>ROLLING START · GREEN AT THE LINE</small>` : `${fmt(Math.max(0, left))}<small>${R.done ? 'FINISHED' : 'TO GO'} · ${R.minutes} MIN RACE</small>`;
    body.innerHTML = row(A, 'A') + row(B, 'B');
    if (R.rolling) call.textContent = 'Formation: side by side behind the pace speed';
    else if (!R.done) call.textContent = leader ? `${(leader === 'A' ? A : B).name} leads by ${Math.abs(gap).toFixed(0)} m (${secs.toFixed(1)} s) · ${R.changes} lead change${R.changes === 1 ? '' : 's'} · ${R.contacts} contact${R.contacts === 1 ? '' : 's'}${R.contactFlash > 0 ? ' · CONTACT!' : ''}${R.penFlash > 0 ? ` · ${R.penText}` : ''}` : '';
    if (R.t >= R.minutes * 60 && !R.done) finish();
  };

  function finish() {
    R.done = true;
    // Penalties come off the final distance and the time in the lead.
    const dist = (e) => e.metres - e.pen.metres;
    const led = { A: Math.max(0, R.led.A - A.pen.seconds), B: Math.max(0, R.led.B - B.pen.seconds) };
    const gap = dist(A) - dist(B);
    const win = (a, b) => (a > b ? A.name : b > a ? B.name : 'tie');
    const key = (w) => (w === A.name ? 'A' : w === B.name ? 'B' : null);
    R.result = {
      lapse: `${R.minutes} min`,
      ledLongest: { A: +led.A.toFixed(1), B: +led.B.toFixed(1), winner: win(led.A, led.B) },
      leaderAtEnd: { winner: gap > 0 ? A.name : B.name, byMetres: +Math.abs(gap).toFixed(1), bySeconds: +(Math.abs(gap) / Math.max(5, (gap > 0 ? B : A).driver.state.vel.length())).toFixed(2) },
      topSpeed: { A: Math.round(A.top * 3.6), B: Math.round(B.top * 3.6), winner: win(A.top, B.top) },
      distanceKm: { A: +(dist(A) / 1000).toFixed(3), B: +(dist(B) / 1000).toFixed(3) },
      rawDistanceKm: { A: +(A.metres / 1000).toFixed(3), B: +(B.metres / 1000).toFixed(3) },
      penalties: { A: { ...A.pen }, B: { ...B.pen } }, incidents: R.incidents,
      teams: R.teams,
      barrierSeconds: { A: +A.hits.toFixed(1), B: +B.hits.toFixed(1) }, marshalResets: { A: A.resets, B: B.resets }, leadChanges: R.changes, contacts: R.contacts, slipstreamSeconds: { A: +(A.draftTime ?? 0).toFixed(1), B: +(B.draftTime ?? 0).toFixed(1) },
    };
    const r = R.result;
    const pts = { A: 0, B: 0 };
    for (const w of [r.ledLongest.winner, r.leaderAtEnd.winner, r.topSpeed.winner]) if (key(w)) pts[key(w)]++;
    R.result.points = pts;
    R.result.overall = pts.A === pts.B ? 'tie' : pts.A > pts.B ? A.name : B.name;
    call.textContent = 'CHEQUERED FLAG';
    const penLine = (e) => (e.pen.n ? `${e.name}: ${e.pen.n} × −${Math.round(e.pen.metres)} m, −${Math.round(e.pen.seconds)} s` : null);
    const pens = [penLine(A), penLine(B)].filter(Boolean);
    result.innerHTML = `${pens.length ? `Penalties (overtaking contact): ${pens.join(' · ')}<br>` : 'No penalties<br>'}
      1 · Time in the lead: <b>${r.ledLongest.winner}</b> (${fmt(led.A)} vs ${fmt(led.B)})<br>
      2 · Leader at the end: <b>${r.leaderAtEnd.winner}</b> by ${r.leaderAtEnd.byMetres} m (${r.leaderAtEnd.bySeconds} s)<br>
      3 · Top speed: <b>${r.topSpeed.winner}</b> (${r.topSpeed.A} vs ${r.topSpeed.B} km/h)<br>
      <div class="call">WINNER: ${R.result.overall.toUpperCase()} (${Math.max(pts.A, pts.B)}–${Math.min(pts.A, pts.B)})</div>`;
    localStorage.setItem('raceResult', JSON.stringify(R.result));
  }
  return R;
}

export function stopRace() {
  const R = window.__race;
  window.__raceInput = null;
  window.__frameHook = null;
  window.__split = null;
  window.__otherCars = null;
  document.body.classList.remove('split');
  R_voice?.dispose();
  R_voice = null;
  document.getElementById('race')?.remove();
  if (R?.B?.car) R.B.car.removeFromParent();
  if (R?.pageCar) R.V.swapDriveCar(R.pageCar); // the page's own car back (an engineered race)
  else if (R?.A) R.A.driver.setWorld(R.course); // the page's car back on the shared road lookups
  window.__race = null;
}

// For tests: the contact and wake models on their own.
export const _test = { carContact, slipstream };

// ---- the engineered race ----
// Two engineers (race/engineer-*.js) each pick and tune a car on their own, with test
// drives by the race driver; then the same driver races both cars, split screen.
//   const R = await import('./src/race/race.js');
//   R.engineeredRace(viewer, { driver: './src/race/brain-a.js', engineers: ['./src/race/engineer-a.js', './src/race/engineer-b.js'] })
export async function engineeredRace(V, { minutes = 10, split = true, driver = './src/race/brain-a.js', engineers = ['./src/race/engineer-a.js', './src/race/engineer-b.js'] } = {}) {
  if (!V.track) throw new Error('start driving first');
  stopRace();
  const wall = document.createElement('div');
  wall.id = 'pitwall';
  wall.innerHTML = `<style>
    #pitwall{position:fixed;inset:0;z-index:31;display:flex;gap:18px;justify-content:center;align-items:flex-start;padding-top:60px;font:600 12px/1.35 system-ui,sans-serif;color:#111;pointer-events:none}
    #pitwall .eng{background:#fbf6ea;border:3px solid #111;box-shadow:6px 6px 0 #111;padding:10px 12px;width:340px;max-height:calc(70 * var(--vh));overflow:hidden}
    #pitwall h3{margin:0 0 4px;font:900 16px system-ui;letter-spacing:1px}
    #pitwall .sw{display:inline-block;width:12px;height:12px;border:2px solid #111;margin-right:6px;vertical-align:-1px}
    #pitwall .st{font-size:10px;letter-spacing:2px;color:#111;margin-bottom:6px}
    #pitwall .ln{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #pitwall .ln.pick{font-weight:900;color:#111;white-space:normal}
  </style>`;
  document.body.appendChild(wall);
  const teams = [];
  try {
    for (const url of engineers) {
      const mod = await fresh(url);
      const box = document.createElement('div');
      box.className = 'eng';
      box.innerHTML = `<h3><span class="sw" style="background:${mod.COLOUR}"></span>ENGINEER ${mod.NAME.toUpperCase()}</h3><div class="st">TESTING WITH THE RACE DRIVER</div><div class="lines"></div>`;
      wall.appendChild(box);
      const lines = box.querySelector('.lines');
      const log = (text) => {
        const d = document.createElement('div');
        d.className = `ln${text.startsWith('PICK') ? ' pick' : ''}`;
        d.textContent = text;
        lines.appendChild(d);
        while (lines.children.length > 18) lines.firstChild.remove();
      };
      const t0 = performance.now();
      const pick = await mod.engineer(createLab(V, driver, log));
      box.querySelector('.st').textContent = `DONE IN ${((performance.now() - t0) / 1000).toFixed(0)} S`;
      teams.push({ ...pick, engineer: mod.NAME, colour: mod.COLOUR });
    }
    await new Promise((ok) => setTimeout(ok, 2500)); // a moment to read the picks
  } finally { wall.remove(); }
  console.log('engineers:', teams.map((t) => `${t.engineer}: ${t.notes}`).join(' | '));
  const R = await startRace(V, driver, driver, { minutes, split, teams });
  R.log.push(...teams.map((t) => `${t.engineer}: ${t.notes}`));
  return R;
}
