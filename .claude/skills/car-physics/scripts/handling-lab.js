// Handling lab: drives a real car's physics (drive.js) headless on a flat open pad, with
// inputs made the way the keyboard makes them (index.html: throttle ramp, S to half
// pedal then on, double-tap stamp, digital A/D), and measures it. Read-only: it builds
// its own off-scene car and driver; the car you are driving is untouched.
//
// In the page (dev server), from preview_eval:
//   const L = await import('/.claude/skills/car-physics/scripts/handling-lab.js');
//   await L.battery('toyota-ae86')                           // one car, stock, all tests
//   await L.battery('toyota-ae86', { setup: 'balanced', surface: 'wet', abs: true })
//   await L.matrix({ cars: ['toyota-ae86', 'nissan-gtr'], setups: ['oversteer', 'balanced'] })
//   L.last                                                    // the last result
//
// Options (any battery): setup 'oversteer'|'balanced' · surface 'dry'|'wet'|'snow'|number
// · abs, tc, revMatch (bool) · steerMode 'feel'|'direct' · parts { engine, diff, brakes,
// tyreGrade, weight, final } (specs.js partsFor keys) · only: ['radius', ...] to pick tests.
//
// Inputs are the player's, never forces: any slide or spin here is the physics answering.
// shortcut: the key->pedal mapping is copied from index.html (pedal / brakePedal block);
// if that block changes, change KEYS below to match.

import { SEASONAL } from '/src/driving/specs.js';
import { loadCar, applyConfig, defaultConfigFor } from '../../../../src/cars/cars.js';
import { createDriver } from '../../../../src/driving/drive.js';
import { createRough } from '../../../../src/world/rough.js';

const G = 9.81, DT = 1 / 60, D = 57.2958;
const SURF = { dry: 1, wet: 0.76, snow: 0.55 }; // climate.js: 1 - 0.24·wet, snow down to ~0.55
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;

const cache = new Map();
async function carFor(id) {
  if (!cache.has(id)) cache.set(id, await loadCar(id));
  return cache.get(id);
}

// Keyboard: the same pedal maths as the game loop (index.html pedal block, FOOT).
// slip: the driver's frontSlip (0 rolling .. 1 locked) the held-S foot eases off on.
export const FOOT = { feel: 0.12, ease: 0.11, settle: 0.045, off: 0.15, back: 0.15, drop: 0.7 }; // mutable for sweeps
export function KEYS(abs, slip = () => 0) {
  let thr = 0, bp = 0, held = 0, up = 9, stamp = false, felt = 0, edge = 0, easing = false, waited = 0;
  return (w, s, dt = DT) => {
    thr = w ? Math.min(1, thr + dt / (s ? 0.08 : 0.5)) : Math.max(0, thr - dt / 0.12);
    felt += (slip() - felt) * Math.min(1, dt / FOOT.feel);
    if (s) {
      if (held === 0 && up < 0.3) stamp = true;
      held += dt; up = 0;
      const foot = !stamp && !abs;
      const locking = foot && felt > FOOT.ease;
      // One easing per lock, then wait a reaction to feel the result; still locked, ease again.
      waited = locking && bp <= FOOT.drop * edge ? waited + dt : 0;
      if (locking && (!easing || waited > FOOT.feel * 2)) { edge = bp; waited = 0; }
      easing = locking;
      if (locking) bp = Math.max(FOOT.drop * edge, bp - dt / FOOT.off);
      else if (foot && felt > FOOT.settle) { /* holding at the edge */ }
      else if (foot && edge && bp < 0.9 * edge) bp = Math.min(0.9 * edge, bp + dt / FOOT.back);
      else if (bp < 0.5) bp = Math.min(0.5, bp + dt / (stamp ? 0.15 : 0.5));
      else if (held > 0.8 || stamp) bp = Math.min(1, bp + dt / (stamp ? 0.3 : 1.5));
    } else { held = 0; stamp = false; up += dt; edge = 0; bp = Math.max(0, bp - dt / 0.08); }
    return { throttle: thr, brake: bp };
  };
}

// The pad with a real road's bumps (rough.js): globalThis.__labIRI = 4 before a run (2 good, 4 old, 6 bad); 0 or unset: flat.
const roughPad = (iri) => { const R = createRough({ DS: 2, seed: 3, felt: () => ({ iri, worn: 1, net: [0, 0, 0, 0], things: [] }) }); return { s: 0, d: 0, k: 0, tx: 0, tz: 1, nx: 1, nz: 0, on: true, tack: 1, spot(x, z) { this.s = z; this.d = x; }, at: (s, d) => R.at(s, d - Math.round(d / 8) * 8) }; };

// The weather the tyres feel (°C of the air and the road): change it for a frosty or a baking day.
export const AIR = { air: 20, road: 28, wet: 0, snow: 0 };
export async function rig(id, o = {}) {
  const car = await carFor(id);
  { const was = SEASONAL.winter; SEASONAL.winter = false; applyConfig(car, { ...defaultConfigFor(id), ...(o.parts ?? {}) }); SEASONAL.winter = was; } // (on the tyres asked for, whatever the season outside)
  const spec = o.spec ?? globalThis.__labSpec; if (spec) car.userData.spec = { ...car.userData.spec, ...spec }; // figures changed for one run: { axles: undefined } drives on the plain geometry
  const d = createDriver(car, { x: 0, z: 0, heading: 0 });
  const grip = typeof o.surface === 'number' ? o.surface : SURF[o.surface ?? 'dry'];
  d.setWorld({ surface: () => ({ name: 'asphalt', grip, rolling: 0, drag: 0 }), sky: () => AIR, ...(globalThis.__labIRI ? { rough: roughPad(globalThis.__labIRI) } : {}) });
  d.setStart({ x: 0, z: 0, heading: 0 });
  const s = d.state;
  if (o.setup) d.setSetup(o.setup);
  if (!!o.abs !== s.abs) d.toggleABS();
  if (!!o.tc !== s.tc) d.toggleTC();
  if (!!o.revMatch !== s.revMatch) d.toggleRevMatch();
  if ((o.steerMode ?? 'feel') !== s.steerMode) d.toggleSteerMode();
  const zs = car.userData.wheels.map((w) => w.position.z), mid = (Math.max(...zs) + Math.min(...zs)) / 2;
  const front = zs.map((z) => z > mid);
  const beta = () => (s.vel.length() > 2 ? Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed))) : 0);
  const v = () => s.vel.length();
  // Front wheel speed vs the road (1 rolling, 0 locked).
  const frontRoll = () => { const f = s.wheelSpeeds.filter((_, i) => front[i]); return Math.min(...f) / Math.max(1, Math.abs(s.speed)); };
  const fresh = () => { d.reset(); if (o.setup) d.setSetup(o.setup); };
  // Straight-line run up to kmh on the keyboard, then 1 s settling on the throttle that
  // holds that speed (analog: the instrument's foot, not a player's). Returns that throttle.
  // On a slippery surface the run-up feathers (rear wheel slip held under 10 %) and keeps
  // the nose straight, as a careful driver would; on dry it is the plain keyboard W.
  const rearSlip = () => { const r = s.wheelSpeeds.filter((_, i) => !front[i]); return Math.max(...r) / Math.max(3, Math.abs(s.speed)) - 1; };
  const runUp = (kmh, keys) => {
    let t = 0, thr = 0.3, cap = 1;
    while (v() < kmh / 3.6 && t < 40) {
      const k = keys(true, false);
      cap = rearSlip() > 0.1 ? Math.max(0.05, cap - 3 * DT) : Math.min(1, cap + DT);
      d.update(DT, { throttle: Math.min(k.throttle, cap), brake: 0, steer: clamp(-s.heading * 2 - s.yaw * 0.5, -1, 1), direct: true, handbrake: 0 }); t += DT;
    }
    for (let i = 0; i < 60; i++) { thr = clamp(thr + (kmh / 3.6 - v()) * 0.08, 0, 1); d.update(DT, { throttle: thr, brake: 0, steer: 0, handbrake: 0 }); }
    return thr;
  };
  // Key held from a steady straight at kmh, throttle fixed at the cruise value, for `secs`.
  // Calls each(t) every frame; returns the cruise throttle.
  // direct: steer is a fixed wheel position (fraction of lock), not a key.
  const corner = (kmh, secs, each, steer = 1, direct = false) => {
    fresh(); const keys = KEYS(o.abs, d.frontSlip); const thr = runUp(kmh, keys);
    for (let t = DT; t <= secs + 1e-9; t += DT) { d.update(DT, { throttle: thr, brake: 0, steer, direct, handbrake: 0 }); each?.(t); }
    return { thr, keys };
  };
  return { d, s, car, grip, beta, v, frontRoll, fresh, runUp, corner, spec: d.spec, o };
}

// ---------------- tests ----------------
// Timing is the player's: a held key reaches peak front slip in feelRamp (0.3 s) and only
// winds on past the peak after overdriveAfter (0.8 s). "Steady" samples are taken at
// 0.6-0.8 s, before the wind-on; `held` looks at the long hold separately.
const TESTS = {
  // Key held at 40 and 90 km/h (cruise throttle): radius, lateral g, slip angle at 0.6-0.8 s.
  // Law: slower = tighter (R40 < R90).
  radius(R) {
    const out = {};
    for (const kmh of [40, 90]) {
      const rad = [], g = [], b = [];
      R.corner(kmh, 0.8, (t) => { if (t >= 0.6) { rad.push(R.v() / Math.max(1e-3, Math.abs(R.s.yaw))); g.push(Math.abs(R.s.lateral) / G); b.push(Math.abs(R.beta()) * D); } });
      out[kmh] = { R: r1(med(rad)), g: r2(med(g)), betaDeg: r1(med(b)) };
    }
    out.pass = out[40].R < out[90].R;
    return out;
  },
  // The same key held for 3 s at 90 km/h, throttle unchanged: does the car hold a line,
  // run wide, or rotate into a spin by itself? betaRate = growth of the slide, deg/s.
  held(R) {
    let b1 = 0, b3 = 0, spun = false, kmh = 0;
    R.corner(90, 3, (t) => { const bd = Math.abs(R.beta()) * D; if (Math.abs(t - 1) < DT / 2) b1 = bd; if (bd > 60) spun = true; b3 = bd; kmh = R.v() * 3.6; });
    return { beta1s: r1(b1), beta3s: r1(b3), betaRate: r1((b3 - b1) / 2), kmhAt3s: Math.round(kmh), spun, pass: !spun && b3 < 15 };
  },
  // Step steer at 80 km/h the standard (ISO 7401) way: the wheel stepped to a fixed angle
  // that settles at ~0.4 g, in the normal range. Yaw-rate 90 % time and overshoot against
  // the settled level (1.5-2 s). The angle is found per car: a first step, then scaled.
  // limitOs (info, not pass/fail): the held key to the grip limit, peak vs the 2 s level,
  // i.e. how hard the car bites on turn-in before the rear takes its share.
  stepSteer(R) {
    // Measured as path curvature (yaw rate / speed), which a little speed drift leaves alone.
    // ISO 7401 holds the throttle still through the step, from a steady speed. The run-up
    // leaves the most powerful cars still drifting off 80 km/h, so settle 2 s more on a
    // speed-holding throttle first, then freeze it (a throttle chasing speed mid-step adds
    // its own yaw through the driven wheels).
    const lock = R.spec.steerLock, step = (frac) => {
      R.fresh(); let thr = R.runUp(80, KEYS(R.o.abs, R.d.frontSlip)); const yr = [];
      // Frozen at the last second's mean: on the 1,600 hp cars the speed hold hunts, and a
      // frame caught at the top of a swing is power oversteer, not the step's answer.
      let sum = 0, n = 0;
      for (let t = 0; t < 2; t += DT) { thr = clamp(thr + (80 / 3.6 - R.v()) * 0.02, 0, 1); R.d.update(DT, { throttle: thr, brake: 0, steer: 0, handbrake: 0 }); if (t >= 1) { sum += thr; n++; } }
      thr = sum / n;
      for (let t = DT; t <= 2 + 1e-9; t += DT) { R.d.update(DT, { throttle: thr, brake: 0, steer: frac, direct: true, handbrake: 0 }); yr.push(Math.abs(R.s.yaw) / Math.max(1, R.v())); }
      return yr;
    };
    const settled = (yr) => med(yr.slice(-30));
    let frac = 0.02 / lock, yr = step(frac);
    frac *= (0.4 * G / (80 / 3.6) ** 2) / Math.max(1e-5, settled(yr)); yr = step(frac);
    const ss = settled(yr), peak = Math.max(...yr), t90 = (yr.findIndex((y) => y > 0.9 * ss) + 1) * DT;
    const ky = []; R.corner(80, 2, () => ky.push(Math.abs(R.s.yaw)));
    return { g: r2((ss * (80 / 3.6) ** 2) / G), wheelDeg: r1(frac * lock * D), t90: r2(t90), overshootPct: Math.round((peak / ss - 1) * 100), limitOs: Math.round((Math.max(...ky) / settled(ky) - 1) * 100), pass: t90 < 0.45 && peak / ss < 1.2 };
  },
  // Straight-line stops from 100 km/h: a normal held S, and a double-tap stamp.
  // Law: a normal press must not lock the fronts with ABS off.
  brake(R) {
    const out = {};
    for (const mode of ['hold', 'stamp']) {
      R.fresh(); const keys = KEYS(R.o.abs, R.d.frontSlip); R.runUp(100, keys);
      const x0 = R.car.position.clone(), h0 = R.s.heading;
      let t = 0, minRoll = 1, lockT = 0, peakG = 0;
      const press = (s) => R.d.update(DT, { ...keys(false, s), steer: 0, handbrake: 0 });
      if (mode === 'stamp') { for (let i = 0; i < 4; i++) press(true); for (let i = 0; i < 6; i++) press(false); t = 10 * DT; }
      while (R.v() > 0.5 && t < 15) {
        press(true); t += DT;
        if (R.v() > 3) { const fr = R.frontRoll(); minRoll = Math.min(minRoll, fr); if (fr < 0.5) lockT += DT; }
        peakG = Math.max(peakG, -R.s.accel / G);
      }
      out[mode] = { m: r1(R.car.position.distanceTo(x0)), s: r2(t), peakG: r2(peakG), frontRollMin: r2(minRoll), lockedS: r2(lockT), yawDeg: r1(Math.abs(wrap(R.s.heading - h0)) * D) };
    }
    out.pass = out.hold.lockedS < (globalThis.__labIRI ? 0.1 : 0.05) && out.hold.yawDeg < 5;
    return out;
  },
  // Trail brake: key held 0.8 s at 70 km/h, then a short S (0.35 s press) with the key
  // still held. Law: the line tightens (radius down), no spin.
  trailBrake(R) {
    const { keys } = R.corner(70, 0.8);
    const R0 = R.v() / Math.abs(R.s.yaw), b0 = Math.abs(R.beta()) * D;
    let minR = R0, maxB = b0, spun = false;
    for (let t = DT; t <= 1.5; t += DT) {
      R.d.update(DT, { ...keys(false, t < 0.35), steer: 1, handbrake: 0 });
      if (R.v() > 3) minR = Math.min(minR, R.v() / Math.max(1e-3, Math.abs(R.s.yaw)));
      maxB = Math.max(maxB, Math.abs(R.beta()) * D);
      if (maxB > 60) spun = true;
    }
    return { R0: r1(R0), Rmin: r1(minR), tighten: r2(minR / R0), beta0: r1(b0), betaMax: r1(maxB), spun, pass: minR < R0 && !spun && maxB < 25 };
  },
  // Lift-off: key held 0.8 s at 80 km/h, then W off (throttle to 0 at the key's rate).
  liftOff(R) {
    const { thr } = R.corner(80, 0.8);
    const b0 = Math.abs(R.beta()) * D; let maxB = b0, g = thr;
    for (let t = DT; t <= 1.5; t += DT) { g = Math.max(0, g - DT / 0.12); R.d.update(DT, { throttle: g, brake: 0, steer: 1, handbrake: 0 }); maxB = Math.max(maxB, Math.abs(R.beta()) * D); }
    return { beta0: r1(b0), betaMax: r1(maxB), spun: maxB > 60, pass: maxB < 25 };
  },
  // Power oversteer: key held 0.8 s at 45 km/h, then W held for 2 s (key still held).
  // Full throttle (W) on a held key from a 45 km/h corner: betaMax is reported only (in 1st
  // with TC off a strong RWD car spins, as a real one would). Then the judged part, the
  // catch: the same, but at β 20° the driver lifts off W and countersteers, letting go
  // once the car stops rotating into the slide. Law: caught, no spin (a car that never
  // reaches 20° passes).
  powerOver(R) {
    const { keys } = R.corner(45, 0.8);
    let maxB = 0;
    for (let t = DT; t <= 2; t += DT) { R.d.update(DT, { ...keys(true, false), steer: 1, handbrake: 0 }); maxB = Math.max(maxB, Math.abs(R.beta()) * D); }
    const gear = R.s.gear;
    const c = R.corner(45, 0.8);
    let phase = 'power', sign = 0, peak = 0, spun = false, at = null;
    for (let t = DT; t <= 4; t += DT) {
      const b = R.beta(), bd = Math.abs(b) * D;
      if (phase === 'power' && bd >= 20) { phase = 'catch'; sign = Math.sign(b); at = r2(t); }
      if (phase === 'catch' && ((Math.sign(R.s.yaw) === sign && Math.abs(R.s.yaw) > 0.1) || bd < 4)) phase = 'free';
      const steer = phase === 'power' ? 1 : phase === 'catch' ? sign : 0;
      R.d.update(DT, { ...c.keys(phase === 'power', false), steer, handbrake: 0 });
      if (phase !== 'power') peak = Math.max(peak, bd);
      if (bd > 75) spun = true;
    }
    return { gear, betaMax: r1(maxB), spun: maxB > 60, catch: at == null ? null : { at, betaPeak: r1(peak), spun }, pass: !spun };
  },
  // Slide and catch: 60 km/h, key + handbrake 0.5 s to throw the rear out, then the other
  // key (countersteer), then hands off everything. Two players:
  //   early: lets go as soon as the car stops rotating into the slide (what a driver does)
  //   late:  holds the countersteer until the slide is under 4° (too long: a real car
  //          snaps back here too, so this one is reported, not judged)
  // Law: on the early release the slide is caught on keys with no whip-back and no spin.
  catchSlide(R) {
    const out = {};
    for (const policy of ['early', 'late']) {
      R.fresh(); const keys = KEYS(R.o.abs, R.d.frontSlip); R.runUp(60, keys);
      let t = 0, phase = 'kick', peak = 0, kick = 0, whip = 0, freed = null, sign = 0, spun = false;
      while (t < 5) {
        const b = R.beta(), bd = Math.abs(b) * D;
        let steer = 0, hb = 0;
        if (phase === 'kick') { steer = 1; hb = 1; if (t > 0.5) { phase = 'counter'; sign = Math.sign(b); } }
        // Countersteer = the key toward where the car is going (the side β points to).
        else if (phase === 'counter') {
          steer = sign;
          const back = Math.sign(R.s.yaw) === sign && Math.abs(R.s.yaw) > 0.1; // rotating out of the slide
          if (policy === 'early' ? back || bd < 4 : bd < 4) { phase = 'free'; freed = { t: r2(t - 0.5), betaDeg: r1(bd) }; }
        }
        R.d.update(DT, { ...keys(false, false), steer, handbrake: hb }); t += DT;
        if (phase !== 'kick') peak = Math.max(peak, bd); else kick = Math.max(kick, bd);
        if (phase === 'free' && Math.sign(b) === -sign) whip = Math.max(whip, bd);
        if (bd > 75) spun = true;
      }
      out[policy] = { betaPeak: r1(peak), kickBeta: r1(kick), released: freed, whipBackDeg: r1(whip), endBeta: r1(Math.abs(R.beta()) * D), spun };
    }
    // A kick that never slid the car (under 5°: a very grippy car turning on the handbrake)
    // leaves nothing to catch: the 'countersteer' is then the turning key itself. Not
    // judged (reported as 'no slide'), unless it spins.
    out.noSlide = out.early.kickBeta < 5 && !out.early.spun;
    out.pass = out.noSlide ? undefined : !!out.early.released && out.early.whipBackDeg < 8 && !out.early.spun;
    return out;
  },
  // 0-100 km/h, W held, automatic box.
  launch(R) {
    R.fresh(); const keys = KEYS(R.o.abs, R.d.frontSlip); let t = 0;
    while (R.v() < 100 / 3.6 && t < 30) { R.d.update(DT, { ...keys(true, false), steer: 0, handbrake: 0 }); t += DT; }
    return { s0to100: r2(t) };
  },
  // Standing still, no keys: nothing should creep or twitch.
  rest(R) {
    R.fresh(); const p0 = R.car.position.clone(); let maxV = 0;
    for (let t = 0; t < 3; t += DT) { R.d.update(DT, { throttle: 0, brake: 0, steer: 0, handbrake: 0 }); maxV = Math.max(maxV, R.v()); }
    return { maxV: r2(maxV), moved: r2(R.car.position.distanceTo(p0)), pass: R.car.position.distanceTo(p0) < 0.05 };
  },
};

export let last = null;
export const tests = Object.keys(TESTS);

export async function battery(id, o = {}) {
  const R = await rig(id, o);
  const res = { car: id, layout: R.spec.drive, kg: Math.round(R.spec.mass), setup: o.setup ?? 'oversteer', surface: o.surface ?? 'dry', abs: !!o.abs, tc: !!o.tc, steerMode: o.steerMode ?? 'feel', parts: o.parts ?? {} };
  for (const k of o.only ?? tests) {
    try { res[k] = TESTS[k](R); } catch (e) { res[k] = { error: String(e) }; }
    await new Promise((r) => setTimeout(r, 0)); // let the page breathe between tests
  }
  res.fails = (o.only ?? tests).filter((k) => res[k]?.pass === false);
  last = res;
  return res;
}

// Every combination asked for; returns one row per combination (fails listed).
export async function matrix({ cars = ['toyota-ae86'], setups = ['oversteer', 'balanced'], surfaces = ['dry'], abs = [false], tc = [false], steerModes = ['feel'], parts = [{}], only } = {}) {
  const rows = [];
  for (const id of cars) for (const setup of setups) for (const surface of surfaces) for (const a of abs) for (const c of tc) for (const steerMode of steerModes) for (const p of parts)
    rows.push(await battery(id, { setup, surface, abs: a, tc: c, steerMode, parts: p, only }));
  last = rows;
  window.__lab = rows;
  return rows;
}

// One line per row, for reading many at once.
export function brief(rows = last) {
  return [].concat(rows).map((r) => [
    `${r.car} ${r.layout} ${r.kg}kg ${r.setup}/${r.surface}${r.abs ? '/ABS' : ''}${r.tc ? '/TC' : ''}${r.steerMode === 'direct' ? '/direct' : ''}${Object.keys(r.parts).length ? ' ' + JSON.stringify(r.parts) : ''}`,
    r.radius && `R40 ${r.radius[40]?.R} R90 ${r.radius[90]?.R} (${r.radius[90]?.g}g β${r.radius[90]?.betaDeg})`,
    r.held && `held3s β${r.held.beta3s} (${r.held.betaRate}°/s)${r.held.spun ? ' SPUN' : ''}`,
    r.stepSteer && `t90 ${r.stepSteer.t90} os ${r.stepSteer.overshootPct}% (limit ${r.stepSteer.limitOs}%)`,
    r.brake && `brake ${r.brake.hold?.m}m lock ${r.brake.hold?.lockedS}s / stamp ${r.brake.stamp?.m}m`,
    r.trailBrake && `trail ×${r.trailBrake.tighten} β${r.trailBrake.betaMax}${r.trailBrake.spun ? ' SPUN' : ''}`,
    r.liftOff && `lift β${r.liftOff.betaMax}`,
    r.catchSlide && (r.catchSlide.noSlide ? `catch no slide (kick β${r.catchSlide.early.kickBeta}°, whip ${r.catchSlide.early.whipBackDeg}°)` : null) || r.catchSlide && `catch early whip ${r.catchSlide.early?.whipBackDeg}°${r.catchSlide.early?.spun ? ' SPUN' : ''} late whip ${r.catchSlide.late?.whipBackDeg}°${r.catchSlide.late?.spun ? ' SPUN' : ''}`,
    r.powerOver && `power β${r.powerOver.betaMax} catch ${r.powerOver.catch ? r.powerOver.catch.betaPeak + '°' + (r.powerOver.catch.spun ? ' SPUN' : '') : '-'}`,
    r.launch && `0-100 ${r.launch.s0to100}s`,
    r.fails?.length ? `FAIL ${r.fails.join(',')}` : 'ok',
  ].filter(Boolean).join(' | '));
}
