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

// (all from kIn down but a few learnt by practice, bend-lab.js: 4 cars, 3 roads, dry and wet; the figures quoted beside some are from before it)
export const DRIFT = {
  kIn: 1 / 130,    // 1/m: a bend this tight (or tighter) is drifted (1 / 90 until 176: nearly every bend in Greece is wider than that)
  kOut: 1 / 320,   // 1/m: the bend is over when the road ahead is straighter than this
  exitT: 0.957,    // s the angle asked for takes to come down to nothing on the way out
  aD: 1.151,       // g sideways a drift carries on dry (the entry speed comes from it; the owner's
                   // logged entries are fast: lift, stab, momentum. 12 runs dry: GT86 lost 14 → 10, S30 10 → 9)
  aDwet: 1.7,      // aD × grip^aDwet: the fast entry fades as grip drops (at 0.76 back to the old 0.75 × grip)
  farSee: 1,       // look for the bend as far ahead as braking for it takes (0: 3 s)
  aApp: 0.225,     // g the approach braking is planned at (what the brakes give turning in, no ABS)
  vMin: 9,         // m/s: slower than this, no drift (and below 0.75 × it, it's given up)
  slow: 0.6,       // times the bend's own speed it must be doing at least to start a slide, or kick a dead one again (from a standstill in a bend it spun its
                   // wheels in first at 30 km/h for 20 s; 11 such starts, m in 25 s: 0 592, 0.45 650, 0.65 672, 0.85 703; 43 cars at speed: the same drifts)
  lead: 0.142,     // s before the bend starts that the entry begins
  beta: 0.35,      // rad of slide held (~22°) in a hairpin (radius betaR or less); less in faster
  betaR: 40,       // bends, in proportion to the curvature (at least betaMin): a big angle needs a
  betaMin: 0.317,  // yaw rate to hold it that a wide bend doesn't have (and at stock lock, 0.6 rad,
                   // a slide near 30° leaves the fronts nothing to countersteer with: it snaps back)
  hbMin: 0.427,    // s the handbrake tap lasts at least (the revs need it to build for the kick)
  hbMax: 0.606,    // s at most
  hbYaw: 0.335,    // rad/s past the bend's own turning at which the tap ends whatever its time: it's round already
  again: 0.9,      // s of bend still ahead for a slide that died to be kicked again (0: always)
  hbTill: 0.12,    // rad of slide that ends the tap after hbMin
  aTurn: 0.008,    // rad the fronts turn toward the bend on top of the line, turning in
  hbAway: 0.03,    // rad: the tap waits while the line asks to steer this far away from the bend
  hbRate: 1.4,     // or yaw rate past this share of the bend's: the rotation is coming
  thrBase: 0.564,  // throttle held at the target angle
  kP: 3.286,       // throttle per rad short of the target angle
  kI: 0.8,         // throttle per rad·s
  kD: 0.441,       // throttle off per rad/s the angle is growing
  kHead: 1,        // rad of heading per rad of the velocity's heading off the line's
  kPath: 4.077,    // rad/s of yaw rate asked per rad of that heading
  look: 0.534,     // s ahead on the line the travel is aimed at (pure pursuit)
  aFront: -0.046,  // rad the fronts pull toward the corner (feed-forward: in a held drift the
                   // fronts' grip is what balances the sliding rears' turning-out moment)
  aMax: 0.141,     // rad the fronts may point off their own travel
  kR: 0.503,       // steer per rad/s of yaw rate off the bend's (v × curvature): stops a snap back
  kOver: 0.107,    // extra countersteer per rad past the target angle
  kBeta: 1.972,    // rad/s of yaw rate asked per rad short of the angle (− past it)
  kEntryBrake: 0.1,// brake per m/s over the bend's speed while turning in (at most entryBrake:
  entryBrake: 0.45,// harder locks the fronts without ABS, and a locked front can't turn in)
  kEntryThr: 0.3,  // throttle off per m/s over the bend's speed, turning in off the handbrake
  kBrake: 0.15,    // brake per m/s over what the bend allows (left foot, in the drift)
  brakeMax: 0.45,
  spin: 0.997,     // rad of slide that means it's going round: recover
  // The tight ones (design/driving/173-tight-drifts.md): 'tight' goes 0 at a 45 m radius to 1 at 16 m
  useLine: 0.679,  // share of the planned line's own curvature (wider than the road's middle) in the speed and the turning asked
  gate: 1.319,     // times the bend's speed it may still be doing and start turning in
  linkT: 0.179,    // s for the tail to swing across by itself from one bend into the next before the handbrake helps
  hbLong: 0.171,   // s more of handbrake in the tight ones, and
  tillT: 0.082,    // rad more of slide before it's let go
  betaT: 0.055,    // rad more of slide held
  deadT: 0.168,    // s of a slide gone before it's kicked again
  hbWide: 0.245,   // rad the travel points outside the line that has it pull the handbrake again in the slide (tail out, speed off),
  hbHold: 0.252,   // for this long
  hbRest: 0.959,   // and not again for this long
  linkB: 0.162,    // rad of the last slide still there, at most, when the next bend's is begun
  swGas: 0.254,    // most throttle while the tail swings across from the last slide (flat out, it carries on round)
  kSw: 0.1,        // steer per rad/s it turns faster than the bend wants (past hbYaw), going in: the swing caught early
  aBack: 0.264,    // rad the fronts may point off their own travel the other way, countersteering (0: aMax)
  kLag: 0.06,      // s ahead the countersteer is set for (the wheel takes time to turn)
  kTurn: 0.339,    // throttle per rad/s it turns less than asked, sliding (spinning rears let go sideways, and the car turns; lifting has them bite and it stops turning)
  kFast: 0.3,      // throttle off per m/s faster than the road ahead allows, in a slide (a slide held on the power into a tighter bend)
  plan: 1.08,      // times the plan's own speed here it goes by at most, in a slide
  quit: 3,         // m/s over what the road ahead allows at which a slide is given up for the brakes (0: never), and the power is all off: going in, as much more as `gate` lets it
  over: 1,         // (0: an entry that brought no slide goes on for its 2.5 s, whatever the road does meanwhile)
  quitB: 0.1,      // rad: only as good as straight (handed over at 12 degrees and more, grip driving snatched the wheel and the car whipped round)
  retry: 0.439,    // s after a pull of the handbrake that brought no slide before the next
  bWide: 0.196,    // rad more of slide per rad it runs wide (more angle scrubs more speed)
  floor: 0.042,    // least throttle in a slide short of its angle, however wide it runs: the rears kept loose
  wideIn: 0.1,     // rad the travel is turned out of the bend per m it will be inside the line's own limit (less wideRoom) wideT s from now: a fast slide round a wide bend
  wideT: 0.5, wideRoom: 0.4, // crept in until its inside wheels met the barrier (the plan, made anew from where the car is, never said so); 113 km of new zones: 26 hits -> 0
  wideR: 60,       // m: not in bends tighter than this (fading in from there to 80 m): they slide less for it
  kLine: 1.599,    // throttle off per rad the line is inside the travel (running wide: lift and
                   // the rears bite, so the arc tightens; inside: more throttle widens it)
};

export function createDriftPilot(opt = {}) {
  const K = { ...DRIFT, ...opt };
  let state = 'grip', side = 0, t = 0, I = 0, prevB = 0, dB = 0, tIn = 0, linking = false, dead = 0, hbT = 0, drag = 0, rest = 0, idle = 0;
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
    // the curvature the car has to follow: the road's, or part of the way to its own line's
    mix: (roadK, lineK) => (K.useLine > 0 && lineK ? (d) => roadK(d) * (1 - K.useLine) + lineK(d) * K.useLine : roadK),
    step(dt, c) {
      const { s, speed, beta, curvAt } = c, lineK = this.mix(curvAt, c.lineK); // (curvAt: the road's own: is it a bend; lineK: what the car has to turn)
      t += dt;
      // the slide on the drift's side (+ = the tail out the way the bend turns)
      const bm = side ? -side * beta : 0;
      dB = dB + ((bm - prevB) / dt - dB) * Math.min(1, dt * 20); prevB = bm;
      const kNow = curvAt(0), kSoon = curvAt(Math.max(8, speed * 0.6));
      const bendLeft = Math.max(Math.abs(kNow) * Math.sign(kNow) * side, Math.abs(kSoon) * Math.sign(kSoon) * side);

      if (!c.calm || speed < K.vMin * 0.75) { if (state !== 'grip') { go('grip'); side = 0; } drag = 0; return null; }
      if (state === 'grip') {
        if (speed < K.vMin) return null;
        const b = nextBend(curvAt, speed * K.lead + 4);
        if (!b || speed > Math.min(this.vCap(lineK, speed), (c.vt ?? Infinity) * K.plan) * K.gate) return null; // (still braking for it: grip driving brakes)
        if (speed < K.slow * this.vCap(lineK, speed)) return null; // (from a standing start: up to speed first)
        side = b.side; I = 0; linking = false; hbT = 0; tIn = 0; go('entry');
      }
      tIn += dt;
      const fv = Math.atan2(s.slip + FRONT * s.yaw, Math.max(1, s.speed)); // where the fronts are going (rad, + = left of the car's nose)
      const lagged = fv - side * clamp(K.kLag * dB, -0.35, 0.35), aBack = K.aBack || K.aMax; // (where they will be going by the time the wheel is there)
      // The line asks for a yaw rate: the bend's (speed × its tightest curvature in the next
      // 0.6 s, on the drift's side), more if the car's going outside the line, less inside.
      let kMax = 0;
      for (let d = 0; d <= speed * 0.6; d += 3) { const k = lineK(d) * (side || 1); if (k > kMax) kMax = k; }
      const tight = clamp((kMax - 1 / 45) / (1 / 16 - 1 / 45), 0, 1);
      // pure pursuit: the travel heading toward a point on the line `look` s ahead (+ = left)
      const [tx, tz] = c.lineAt(Math.max(10, speed * K.look));
      let path = K.kHead * wrapA(Math.atan2(tx - s.x, tz - s.z) - c.vh);
      if (K.wideIn && side && c.half) { const in_ = side * (c.lat + K.wideT * c.latV) - (c.half - K.wideRoom); if (in_ > 0) path -= side * Math.min(0.3, K.wideIn * in_) * clamp((1 / K.wideR - kMax) / (1 / K.wideR - 1 / 80), 0, 1); }
      const rStar = (side || 1) * speed * kMax + K.kPath * path;
      // the speed the plan allows here (the bend's, plus braking at aApp to it), as the
      // speed profile that brought the car in assumed it'd be braked to
      const vBend = Math.min(this.vCap(lineK, speed), (c.vt ?? Infinity) * K.plan); // (the plan knows more of the road: standing water, a bend after this one)
      const lfb = clamp((speed - vBend - 1) * K.kBrake, 0, K.brakeMax); // left foot: scrub speed, rears still driven
      const fast_ = K.quit ? clamp(2 - (2 * (speed - vBend)) / K.quit, 0, 1) : 1; // (how much of the least throttle a slide is held with is still right: none, far too fast)
      if (K.quit && state !== 'recover' && Math.abs(beta) < K.quitB && speed - vBend > K.quit + (K.gate - 1) * vBend * clamp(1 - tIn / 1.2, 0, 1)) { go('grip'); side = 0; return null; }
      const out = (steerRad, throttle, handbrake = 0, brake = 0) => ({ throttle: clamp(throttle, 0, 1), brake, steer: clamp(steerRad / c.lock, -1, 1), handbrake, direct: true });

      if (state === 'recover') {
        if (t > 0.7 && Math.abs(beta) < 0.15) { go('grip'); side = 0; return null; }
        return out(fv + clamp(K.kR * 2 * (0 - s.yaw), -K.aMax, K.aMax), 0); // stop the rotation
      }
      if (bm > K.spin || (bm < -0.2 && !(state === 'entry' && linking && t < 1.5))) { go('recover'); return out(fv, 0); }

      if (state === 'entry') {
        // turn in along the line and tap the handbrake: the rotation comes from the rears (lab:
        // adding full lock toward the bend on top swung the car into the inside wall)
        const fast = Math.max(0, side * s.yaw - Math.abs(speed * kMax) - K.hbYaw);
        const turn = lagged + clamp(path + side * K.aTurn - side * K.kSw * fast, side > 0 ? -Math.max(aBack, K.aMax * 1.5) : -K.aMax * 1.5, side > 0 ? K.aMax * 1.5 : Math.max(aBack, K.aMax * 1.5));
        dbg.le = c.latErr; dbg.path = path;
        if (bm > 0.15 + K.tillT * tight && t > 0.1) go('hold');
        else if (bm > 0.15 && t > 0.1 && (hbT === 0 || hbT > K.hbMin)) go('hold');
        else if (K.over && bm < 0.15 && t > (linking ? K.linkT : 0.15) && kMax < K.kIn && lineK(speed * 0.35) * side < -K.kIn) { go('grip'); side = 0; return null; } // its bend is over and the next one turns the other way: it went on waiting for this slide, at times on full power, into the far wall
        else if (t > 2.5 || (bm < 0.08 && speed < K.slow * 0.8 * vBend)) { go('grip'); side = 0; return null; } // never stepped out: grip it round
        else {
          // braking drift: too fast for the bend, brake while turning in (the rear goes light
          // and steps out, and the speed comes off); at the bend's speed, throttle on, and a
          // handbrake tap if it still won't rotate
          const over = speed - vBend, swing = linking && t < K.linkT;
          if (over > 1.5 && (hbT === 0 || (hbT > K.hbMin && bm < 0.05 && !linking))) return out(turn, 0.15 * fast_, 0, clamp(over * K.kEntryBrake, 0.15, K.entryBrake));
          const rWant = Math.abs(speed * kMax);
          // (not while the line still wants the wheel turned away from the bend: a tap then
          // rotates the car the wrong way, and it slides across the road)
          if (hbT === 0 && !swing && side * path < -K.hbAway) return out(turn, clamp(1 - K.kEntryThr * Math.max(0, over), 0.2 * fast_, 1));
          hbT += dt;
          if (swing) hbT = 0;
          if (linking && bm < -0.1) return out(turn, K.swGas);
          idle = hbT > 0 && bm < 0.08 ? idle + dt : 0; if (idle > K.retry + K.hbMin && t < 2) { idle = 0; hbT = 0; }
          const hb = !swing && hbT < K.hbMax + K.hbLong * tight && side * s.yaw < rWant + K.hbYaw && (hbT < K.hbMin || (bm < K.hbTill + K.tillT * tight && side * s.yaw < K.hbRate * rWant));
          // (off the handbrake, swinging across or waiting for the tail: only as much power as
          // doesn't carry more speed into the bend than it takes)
          return out(turn, hb ? 1 : clamp(1 - K.kEntryThr * Math.max(0, over), 0.2 * fast_, 1), hb ? 1 : 0);
        }
      }
      if (state === 'hold' || state === 'exit') {
        if (state === 'hold' && bendLeft < K.kOut) go('exit');
        dead = state === 'hold' && bm < 0.1 ? dead + dt : 0;
        if (dead > K.deadT && ((K.again > 0 && side * curvAt(speed * K.again) < K.kIn) || speed < K.slow * vBend)) { dead = 0; go('exit'); } // (too little of the bend left for another)
        else if (dead > K.deadT) { dead = 0; I = 0; linking = false; hbT = 0; go('entry'); } // the slide died mid-bend: kick it again
        if (state === 'exit' && bendLeft >= K.kIn) go('hold');
        // the next bend the other way: swing straight into it
        const turnsBack = Math.sign(kSoon) === -side && Math.abs(kSoon) >= K.kIn;
        if (state === 'exit' && ((turnsBack && bm < K.linkB) || bm < 0.08 || t > 1.5)) {
          if (turnsBack && bm < K.linkB && speed <= this.vCap(lineK, speed) * Math.max(1.06, K.gate)) { side = -side; I = 0; linking = true; hbT = 0; go('entry'); return out(fv + side * K.aMax, 0.2); }
          go('grip'); side = 0; return null;
        }
        const bWant = clamp(K.beta * kMax * K.betaR, K.betaMin, K.beta) + K.betaT * tight + clamp(K.bWide * side * path, 0, 0.25);
        const want = state === 'hold' ? bWant : bWant * Math.max(0, 1 - t / K.exitT);
        const e = want - bm;
        I = clamp(I + e * dt, -0.4, 0.4);
        const wide = side * path; // + = the line is inside the travel: running wide
        let thr = (state === 'hold' ? K.thrBase + K.kP * e + K.kI * I - K.kD * dB : 0.35 + K.kP * e) - K.kLine * wide;
        if (state === 'hold') thr += K.kTurn * clamp(side * (rStar - side * K.kBeta * (bm - want) - s.yaw), -1, 1) * clamp(bm / 0.15, 0, 1);
        if (state === 'hold' && e > 0) thr = Math.max(thr, K.floor * fast_);
        thr -= K.kFast * Math.max(0, speed - vBend - 1);
        // running wide and the tail not out: another pull of the handbrake swings it round and takes the speed off
        rest -= dt;
        if (drag > 0) drag = e < -0.05 || side * s.yaw > Math.abs(speed * kMax) + K.hbYaw ? 0 : drag - dt;
        else if (state === 'hold' && rest <= 0 && wide > K.hbWide && e > 0.05 && speed > K.vMin) { drag = K.hbHold; rest = K.hbHold + K.hbRest; }
        // Past the angle: no more yaw asked of the fronts (only less), and off the left foot
        // (braking unloads the rears and swings them further)
        const over = bm - want;
        // the yaw rate asked: the line's, plus rotation toward the angle wanted (or out of it)
        let yawAsk = K.kR * (rStar - side * K.kBeta * over - s.yaw);
        // (only while the angle is still growing: once it's coming back, rotation toward the
        // corner is what damps the swing — without it the regripping rears snap the car round)
        const growing = clamp(dB / 0.3, 0, 1);
        if (over > 0 && yawAsk * side > 0) yawAsk *= 1 - growing * clamp(over / 0.1, 0, 1);
        const front = clamp(side * K.aFront * (over > 0.1 ? 0 : 1) + yawAsk - side * K.kOver * Math.max(0, over) * growing, side > 0 ? -aBack : -K.aMax, side > 0 ? K.aMax : aBack);
        const brake = lfb * clamp(-over / 0.1, 0, 1);
        Object.assign(dbg, { fv, path, rWant: rStar, front, le: c.latErr });
        if (drag > 0) return out(fv + front, 1, 1);
        return out(lagged + front, brake > 0 ? Math.max(thr, 0.3 * fast_) : thr, 0, brake);
      }
      return null;
    },
  };
}
