// Drift pilot for auto drive (autobrain.js hands it the wheel through clear corners).
// Inputs only — pedals, steering, handbrake — the drift itself is the physics answering
// them, as a driver's would be:
//
//   entry   turning in, a handbrake tap with the throttle held (the handbrake opens the
//           clutch: the revs come up, and letting go is a clutch kick) unloads and spins
//           the rears, so the tail steps out
//   hold    the throttle holds the angle (more: the rears spin up and lose grip sideways,
//           the tail swings further; less: they bite and pull it back); the steering
//           keeps the front wheels pointed where the front of the car is going, plus a
//           little to pull it onto the line, so the countersteer comes out of it by itself
//   exit    as the corner opens up the angle asked for comes down to nothing, and the
//           throttle with it; the next bend the other way is linked straight into
//   recover over-rotated (or sliding the wrong way): off the throttle, wheels along the
//           front's travel, then grip driving again
//
//   const dp = createDriftPilot(knobs);
//   dp.step(dt, ctx) -> null (grip driving) | { throttle, brake, steer, handbrake }
//   ctx: { s (driver state), speed, beta (rad, + = sliding left), vh (velocity heading),
//          lineAt(d) ([x, z] on the line d m ahead), curvAt(d) (the road's curvature d m ahead, 1/m, + = left),
//          calm (no traffic near), lock (rad of steering at full) }
//   dp.vCap(curvAt, speed) -> m/s the drift wants here (for the speed profile), or Infinity

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const G = 9.81, FRONT = 1.25; // m, centre of mass to the front axle (as the tracker's)

export const DRIFT = {
  kIn: 1 / 90,     // 1/m: a bend this tight (or tighter) is drifted
  kOut: 1 / 260,   // 1/m: the bend is over when the road ahead is straighter than this
  exitT: 0.8,      // s the angle asked for takes to come down to nothing on the way out
  aD: 0.9,         // g sideways a drift carries on dry (the entry speed comes from it; the owner's
                   // logged entries are fast: lift, stab, momentum. 12 runs dry: GT86 lost 14 → 10, S30 10 → 9)
  aDwet: 1.7,      // aD × grip^aDwet: the fast entry fades as grip drops (at 0.76 back to the old 0.75 × grip)
  farSee: 1,       // look for the bend as far ahead as braking for it takes (0: 3 s)
  aApp: 0.35,      // g the approach braking is planned at (what the brakes give turning in, no ABS)
  vMin: 9,         // m/s: slower than this, no drift (and below 0.75 × it, it's given up)
  lead: 0.55,      // s before the bend starts that the entry begins
  beta: 0.38,      // rad of slide held (~22°) in a hairpin (radius betaR or less); less in faster
  betaR: 40,       // bends, in proportion to the curvature (at least betaMin): a big angle needs a
  betaMin: 0.2,    // yaw rate to hold it that a wide bend doesn't have (and at stock lock, 0.6 rad,
                   // a slide near 30° leaves the fronts nothing to countersteer with: it snaps back)
  hbMin: 0.4,      // s the handbrake tap lasts at least (the revs need it to build for the kick)
  hbMax: 0.45,     // s at most
  hbYaw: 0.5,      // rad/s past the bend's own turning at which the tap ends whatever its time: it's round already
  again: 0.9,      // s of bend still ahead for a slide that died to be kicked again (0: always)
  hbTill: 0.12,    // rad of slide that ends the tap after hbMin
  aTurn: 0,        // rad the fronts turn toward the bend on top of the line, turning in
  hbAway: 0.03,    // rad: the tap waits while the line asks to steer this far away from the bend
  hbRate: 1.4,     // or yaw rate past this share of the bend's: the rotation is coming
  thrBase: 0.55,   // throttle held at the target angle
  kP: 1.6,         // throttle per rad short of the target angle
  kI: 0.8,         // throttle per rad·s
  kD: 0.35,        // throttle off per rad/s the angle is growing
  kHead: 1,        // rad of heading per rad of the velocity's heading off the line's
  kPath: 3,        // rad/s of yaw rate asked per rad of that heading
  look: 0.6,       // s ahead on the line the travel is aimed at (pure pursuit)
  aFront: 0.1,     // rad the fronts pull toward the corner (feed-forward: in a held drift the
                   // fronts' grip is what balances the sliding rears' turning-out moment)
  aMax: 0.25,      // rad the fronts may point off their own travel
  kR: 0.5,         // steer per rad/s of yaw rate off the bend's (v × curvature): stops a snap back
  kOver: 0.6,      // extra countersteer per rad past the target angle
  kBeta: 1,        // rad/s of yaw rate asked per rad short of the angle (− past it)
  kEntryBrake: 0.1, // brake per m/s over the bend's speed while turning in (at most entryBrake:
  entryBrake: 0.45, // harder locks the fronts without ABS, and a locked front can't turn in)
  kEntryThr: 0.3,  // throttle off per m/s over the bend's speed, turning in off the handbrake
  kBrake: 0.25,    // brake per m/s over what the bend allows (left foot, in the drift)
  brakeMax: 0.45,
  spin: 1.15,      // rad of slide that means it's going round: recover
  kLine: 4,        // throttle off per rad the line is inside the travel (running wide: lift and
                   // the rears bite, so the arc tightens; inside: more throttle widens it)
};

export function createDriftPilot(opt = {}) {
  const K = { ...DRIFT, ...opt };
  let state = 'grip', side = 0, t = 0, I = 0, prevB = 0, dB = 0, linking = false, dead = 0, hbT = 0;
  const go = (st) => { state = st; t = 0; };
  const dbg = { fv: 0, path: 0, rWant: 0, front: 0 };

  // Where the next bend worth drifting starts (m ahead) and its side, within `reach` m.
  function nextBend(curvAt, reach) {
    for (let d = 0; d <= reach; d += 3) { const k = curvAt(d); if (Math.abs(k) >= K.kIn) return { d, side: Math.sign(k) }; }
    return null;
  }
  return {
    get state() { return state; },
    mu: 1, // the road's grip vs dry asphalt (the brain sets it)
    debug: () => `${state}${side ? (side > 0 ? 'L' : 'R') : ''}${state !== 'grip' ? ` fv${(dbg.fv * 57.3).toFixed(0)} pa${(dbg.path * 57.3).toFixed(0)} rw${dbg.rWant.toFixed(2)} fr${(dbg.front * 57.3).toFixed(0)} le${(dbg.le ?? 0).toFixed(1)}` : ''}`,
    vCap(curvAt, speed, slow = 0, far = 0) { // (slow: m/s² to come down to it at, if not the approach's own; far: m to look)
      const mu = this.mu;
      // no faster into a bend than the drift can carry: brake for it at aApp from here
      let v = Infinity;
      // (as far ahead as it takes to brake from this speed: 3 s of road was too little for a strong car, or any car in the rain)
      const reach = K.farSee ? Math.min(420, (speed * speed) / (2 * (slow || K.aApp * mu * G))) : 0;
      for (let d = 0; d <= Math.max(60, speed * 3, far, reach); d += d < 60 ? 4 : 8) {
        const k = Math.abs(curvAt(d));
        if (k < K.kIn * 0.8) continue;
        v = Math.min(v, Math.sqrt(K.aD * mu ** K.aDwet * G / k + 2 * (slow || K.aApp * mu * G) * d)); // (both scale with the road's grip)
      }
      return v;
    },
    step(dt, c) {
      const { s, speed, beta, curvAt } = c;
      t += dt;
      // the slide on the drift's side (+ = the tail out the way the bend turns)
      const bm = side ? -side * beta : 0;
      dB = dB + ((bm - prevB) / dt - dB) * Math.min(1, dt * 20); prevB = bm;
      const kNow = curvAt(0), kSoon = curvAt(Math.max(8, speed * 0.6));
      const bendLeft = Math.max(Math.abs(kNow) * Math.sign(kNow) * side, Math.abs(kSoon) * Math.sign(kSoon) * side);

      if (!c.calm || speed < K.vMin * 0.75) { if (state !== 'grip') { go('grip'); side = 0; } return null; }
      if (state === 'grip') {
        if (speed < K.vMin) return null;
        const b = nextBend(curvAt, speed * K.lead + 4);
        if (!b || speed > this.vCap(curvAt, speed) * 1.1) return null; // (still braking for it: grip driving brakes)
        side = b.side; I = 0; linking = false; hbT = 0; go('entry');
      }
      const fv = Math.atan2(s.slip + FRONT * s.yaw, Math.max(1, s.speed)); // where the fronts are going (rad, + = left of the car's nose)
      // The line asks for a yaw rate: the bend's (speed × its tightest curvature in the next
      // 0.6 s, on the drift's side), more if the car's going outside the line, less inside.
      let kMax = 0;
      for (let d = 0; d <= speed * 0.6; d += 3) { const k = curvAt(d) * (side || 1); if (k > kMax) kMax = k; }
      // pure pursuit: the travel heading toward a point on the line `look` s ahead (+ = left)
      const [tx, tz] = c.lineAt(Math.max(10, speed * K.look));
      const path = K.kHead * wrapA(Math.atan2(tx - s.x, tz - s.z) - c.vh);
      const rStar = (side || 1) * speed * kMax + K.kPath * path;
      // the speed the plan allows here (the bend's, plus braking at aApp to it), as the
      // speed profile that brought the car in assumed it'd be braked to
      const vBend = this.vCap(curvAt, speed);
      const lfb = clamp((speed - vBend - 1) * K.kBrake, 0, K.brakeMax); // left foot: scrub speed, rears still driven
      const out = (steerRad, throttle, handbrake = 0, brake = 0) => ({ throttle: clamp(throttle, 0, 1), brake, steer: clamp(steerRad / c.lock, -1, 1), handbrake, direct: true });

      if (state === 'recover') {
        if (t > 0.7 && Math.abs(beta) < 0.15) { go('grip'); side = 0; return null; }
        return out(fv + clamp(K.kR * 2 * (0 - s.yaw), -K.aMax, K.aMax), 0); // stop the rotation
      }
      if (bm > K.spin || (bm < -0.2 && !(state === 'entry' && linking && t < 1.5))) { go('recover'); return out(fv, 0); }

      if (state === 'entry') {
        // turn in along the line and tap the handbrake: the rotation comes from the rears (lab:
        // adding full lock toward the bend on top swung the car into the inside wall)
        const turn = fv + clamp(path + side * K.aTurn, -K.aMax * 1.5, K.aMax * 1.5);
        dbg.le = c.latErr; dbg.path = path;
        if (bm > 0.15 && t > 0.1) go('hold');
        else if (t > 2.5) { go('grip'); side = 0; return null; } // never stepped out: grip it round
        else {
          // braking drift: too fast for the bend, brake while turning in (the rear goes light
          // and steps out, and the speed comes off); at the bend's speed, throttle on, and a
          // handbrake tap if it still won't rotate
          const over = speed - vBend;
          if (over > 1.5 && hbT === 0) return out(turn, 0.15, 0, clamp(over * K.kEntryBrake, 0.15, K.entryBrake));
          const rWant = Math.abs(speed * kMax);
          // (not while the line still wants the wheel turned away from the bend: a tap then
          // rotates the car the wrong way, and it slides across the road)
          if (hbT === 0 && !linking && side * path < -K.hbAway) return out(turn, clamp(1 - K.kEntryThr * Math.max(0, over), 0.2, 1));
          hbT += dt;
          const hb = !linking && hbT < K.hbMax && side * s.yaw < rWant + K.hbYaw && (hbT < K.hbMin || (bm < K.hbTill && side * s.yaw < K.hbRate * rWant));
          // (off the handbrake, swinging across or waiting for the tail: only as much power as
          // doesn't carry more speed into the bend than it takes)
          return out(turn, hb ? 1 : clamp(1 - K.kEntryThr * Math.max(0, over), 0.2, 1), hb ? 1 : 0);
        }
      }
      if (state === 'hold' || state === 'exit') {
        if (state === 'hold' && bendLeft < K.kOut) go('exit');
        dead = state === 'hold' && bm < 0.1 ? dead + dt : 0;
        if (dead > 0.5 && K.again > 0 && side * curvAt(speed * K.again) < K.kIn) { dead = 0; go('exit'); } // (too little of the bend left for another)
        else if (dead > 0.5) { dead = 0; I = 0; linking = false; hbT = 0; go('entry'); } // the slide died mid-bend: kick it again
        if (state === 'exit' && bendLeft >= K.kIn) go('hold');
        // the next bend the other way: swing straight into it
        const turnsBack = Math.sign(kSoon) === -side && Math.abs(kSoon) >= K.kIn;
        if (state === 'exit' && (turnsBack || bm < 0.08 || t > 1.5)) {
          if (turnsBack && speed <= this.vCap(curvAt, speed) * 1.06) { side = -side; I = 0; linking = true; hbT = 0; go('entry'); return out(fv + side * K.aMax, 0.2); }
          go('grip'); side = 0; return null;
        }
        const bWant = clamp(K.beta * kMax * K.betaR, K.betaMin, K.beta);
        const want = state === 'hold' ? bWant : bWant * Math.max(0, 1 - t / K.exitT);
        const e = want - bm;
        I = clamp(I + e * dt, -0.4, 0.4);
        const wide = side * path; // + = the line is inside the travel: running wide
        const thr = (state === 'hold' ? K.thrBase + K.kP * e + K.kI * I - K.kD * dB : 0.35 + K.kP * e) - K.kLine * wide;
        // Past the angle: no more yaw asked of the fronts (only less), and off the left foot
        // (braking unloads the rears and swings them further)
        const over = bm - want;
        // the yaw rate asked: the line's, plus rotation toward the angle wanted (or out of it)
        let yawAsk = K.kR * (rStar - side * K.kBeta * over - s.yaw);
        // (only while the angle is still growing: once it's coming back, rotation toward the
        // corner is what damps the swing — without it the regripping rears snap the car round)
        const growing = clamp(dB / 0.3, 0, 1);
        if (over > 0 && yawAsk * side > 0) yawAsk *= 1 - growing * clamp(over / 0.1, 0, 1);
        const front = clamp(side * K.aFront * (over > 0.1 ? 0 : 1) + yawAsk - side * K.kOver * Math.max(0, over) * growing, -K.aMax, K.aMax);
        const brake = lfb * clamp(-over / 0.1, 0, 1);
        Object.assign(dbg, { fv, path, rWant: rStar, front, le: c.latErr });
        return out(fv + front, brake > 0 ? Math.max(thr, 0.3) : thr, 0, brake);
      }
      return null;
    },
  };
}
