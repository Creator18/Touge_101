// Brain A: a line re-optimised on the go (minimum curvature from where the car is, with
// the other car planned around), grip-limited speed profile with a backwards braking
// pass, and a velocity-heading tracker that countersteers by the slip angle. Only pedal
// and steering inputs.
export const NAME = 'Apex Hunter';

import { createFeet } from '../driving/feet.js';

const G = 9.81;
const P = {
  aLat: 1.1, aLo: 1.15, aHi: 1.1,     // g used for the corner-speed limit
  aBrk: 1.05,     // g used for braking
  trail: 0.1,     // share of braking kept available at the grip limit
  // Not into the wall (as auto drive's, driving/autobrain.js has the reasons; design/driving/174-into-the-wall.md):
  planBrk: 0.8, planLow: 0.8, tightK: 1, kinkK: 0.75, kinkV: 0.25, sqA: 0.5, sqB: 0.35, both: 1, onLine: 1, offMax: 0.6, guard: 1,
  vCap: 90,       // m/s
  margin: 1.15,   // m from the road edge to the car centre on the line
  look: 0.12,     // s of lookahead for steering
  offGain: 1.2,
  brakeGain: 1,
  brakeMax: 1,
  fSlip: 0.16,
  heelToe: true, downRpm: 5500, downShare: 0.74,
  slipOk: 4, spinOk: 0.08,
  cs: 1,          // countersteer share of the slip angle
  yawGain: 0.15,  // rad of steer per rad/s of yaw-rate error
  slideFrom: 4, slideSpan: 10, trackMin: 0.3,
  brakeFadeAt: 9, brakeFloor: 1, betaFade: 3,
  // pedal control (as auto drive's, driving/autobrain.js; see step): m/s² off the pedals at 0
  // and per (m/s)² (rolling + engine braking, drag); m/s² of extra deceleration per m/s over
  // the target; vTol m/s over the target before the brake corrects; brake travel per s
  // on/off; throttle per m/s short of the target, the holding integrator's rate and ceiling,
  // throttle travel per s on/off
  aCoast: [0.5, 0.00035], kSpeed: 1.2, vTol: 0.8, brakeOn: 8, brakeOff: 5,
  kThr: 0.4, kHoldI: 0.25, holdMax: 0.9, gasOn: 2.5, gasOff: 4,
};

// Racecraft, and the line: there is no fixed racing line. Every REPLAN seconds the
// driver re-solves its line (minimum curvature, inside the road) over the next PL
// points, starting from where the car actually is and the way it's moving. With the
// other car in reach, where it will be is part of the problem: the driver solves a
// line past it on the left, one on the right, and one staying behind it, and takes
// whichever gets it down the road soonest (with a little hysteresis, so it commits).
// Alongside, the line leaves the other car a car's width of road. Lined up behind it
// with no better way, it holds a gap instead of driving into it. Values from
// race/train.js (headless duels: passes made, minus contacts and penalties).
//   look     m ahead the other car is planned around
//   sep      m between the two cars' centre lines when side by side (cars are ~1.9 m wide)
//   close    m/s of closing speed before a pass is worth planning
//   pad      m of extra length kept clear fore and aft of the other car when side by side
//   follow   m of clear road kept to a car directly ahead
//   kFollow  g of braking the closing speed is judged with (lower: more caution)
//   edge     m from the road edge to the car centre, at most, while passing
//   hyst     s a different plan must gain before the driver switches to it
//   accel    g the time estimate allows for accelerating
//   stray    m off its plan before the driver re-plans from where the car actually is
//   iters    solver sweeps per re-plan
//   near     s (at my speed) ahead where a re-plan may only bend gradually from the last
//   bend     m of change allowed per 6 m step there
//   span     s (at my speed) of the move planned hard, past the two car lengths
//   hold     how much the time lost stuck behind a slower car counts against staying there
//   move     s of road (at my speed) a pass must leave me to get across before alongside
export const CRAFT = {
  on: true, look: 68.8, sep: 2.4, close: 2.72, pad: 2.34, follow: 6.68, kFollow: 0.5, edge: 1.55, hyst: 0.099,
  accel: 0.45, stray: 0.99, iters: 60, move: 0.4, hold: 0.756, span: 1.36, near: 1.83, bend: 0.214,
}; // trained: race/train.js, 110 rounds (slower cars passed cleanly; side by side without penalties)
const LEN = 4.4; // a car's length, m
const PL = 70;   // planned points (6 m apart: 420 m)
const REPLAN = 0.1;

export function createBrain({ road }, opt = {}) {
  const o = { ...P, ...opt };
  const C = { ...CRAFT, ...opt.craft };
  const DS = 6;
  const W = road.half - o.margin;
  const BASE = 10, N = 40000;
  const cx = new Float64Array(N), cz = new Float64Array(N), nxA = new Float64Array(N), nzA = new Float64Array(N);
  const ex = new Float64Array(N); // (how much further out than half the road goes there: a wide road, driving/carriageway.js)
  const have = new Uint8Array(N);
  const n = new Float64Array(N);       // a free minimum-curvature line: the warm start for plans
  let solvedTo = -1, own = false;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  function pt(i) {
    const k = i + BASE;
    if (!have[k]) {
      const p = road.at(i * DS, 0);
      cx[k] = p.x; cz[k] = p.z; nxA[k] = Math.cos(p.heading); nzA[k] = -Math.sin(p.heading);
      if (road.room) ex[k] = road.room(i * DS) - road.half;
      have[k] = 1;
    }
    return k;
  }
  const PX = (i) => { const k = pt(i); return cx[k] + n[k] * nxA[k]; };
  const PZ = (i) => { const k = pt(i); return cz[k] + n[k] * nzA[k]; };
  function solve(i0, i1, fix) {
    for (let i = i0; i <= i1 + 2; i++) pt(i);
    for (let it = 0; it < 600; it++) {
      for (let i = i0 + fix; i <= i1; i++) {
        const tx = (4 * (PX(i - 1) + PX(i + 1)) - (PX(i - 2) + PX(i + 2))) / 6;
        const tz = (4 * (PZ(i - 1) + PZ(i + 1)) - (PZ(i - 2) + PZ(i + 2))) / 6;
        const k = i + BASE;
        const want = (tx - cx[k]) * nxA[k] + (tz - cz[k]) * nzA[k];
        n[k] = clamp(n[k] + 1.6 * (want - n[k]), -W - ex[k], W + ex[k]);
      }
    }
  }
  const WIN = 150, KEEP = 70;
  function ensure(j) {
    while (solvedTo < j + PL + 30) {
      const i0 = Math.max(-1, solvedTo - 12);
      const fix = solvedTo < 0 ? 2 : 4;
      solve(i0, i0 + WIN, fix);
      for (let i = i0 + KEEP + 13; i <= i0 + WIN + 2; i++) n[pt(i)] = 0;
      solvedTo = i0 + KEEP + 12;
    }
  }

  const aLatAt = (v) => {
    const lo = o.aLo ?? o.aLat, hi = o.aHi ?? o.aLat;
    return lo + (hi - lo) * clamp((v - 15) / 30, 0, 1);
  };

  // ---- the plan: offsets pn[q] at grid points pj + q, q = 0 .. PL + 2 ----
  const M = PL + 3;
  const wx = new Float64Array(M), wz = new Float64Array(M), wnx = new Float64Array(M), wnz = new Float64Array(M);
  const lo = new Float64Array(M), hi = new Float64Array(M), cap = new Float64Array(M);
  const wq = new Float64Array(M); // (how far out it may go at each point)
  const pn = new Float64Array(M), trial = new Float64Array(M), best = new Float64Array(M);
  const kq = new Float64Array(M), vq = new Float64Array(M), kr = new Float64Array(M), krS = new Float64Array(M), zero = new Float64Array(M); // (kr: the road's own curvature)
  let aPlan = o.aBrk; // g of braking the plan counts on
  let pj = -1e9, sinceRe = 9, choice = 'line', engaged = false;
  const X = (a, q) => wx[q] + a[q] * wnx[q], Z = (a, q) => wz[q] + a[q] * wnz[q];
  function curvOf(a, q) {
    const ax = X(a, q - 1), az = Z(a, q - 1), bx = X(a, q), bz = Z(a, q), qx = X(a, q + 1), qz = Z(a, q + 1);
    const cr = (bx - ax) * (qz - bz) - (bz - az) * (qx - bx);
    const d = Math.hypot(bx - ax, bz - az) * Math.hypot(qx - bx, qz - bz) * Math.hypot(qx - ax, qz - az);
    return (-2 * cr) / d; // + = bending left
  }
  // Minimum curvature within lo..hi, the first two and last two points held.
  function solvePlan(a, iters) {
    for (let it = 0; it < iters; it++) {
      for (let q = 2; q <= PL; q++) {
        const tx = (4 * (X(a, q - 1) + X(a, q + 1)) - (X(a, q - 2) + X(a, q + 2))) / 6;
        const tz = (4 * (Z(a, q - 1) + Z(a, q + 1)) - (Z(a, q - 2) + Z(a, q + 2))) / 6;
        const want = (tx - wx[q]) * wnx[q] + (tz - wz[q]) * wnz[q];
        a[q] = clamp(a[q] + 1.6 * (want - a[q]), lo[q], hi[q]);
      }
    }
  }
  // Speeds along a plan (grip limit, braking backwards, accelerating forwards from v0,
  // and any cap[q]) into kq/vq; returns the time to the end of the plan.
  // How far a sharp corner turns in all, 15 m either side: 0 for a kink (the line goes nearly straight through), 1 for a corner.
  const square = (q) => { let t = 0; for (let i = Math.max(1, q - 2); i <= Math.min(PL + 1, q + 2); i++) t += Math.max(0, kr[i] * Math.sign(kr[q])) * DS; return clamp((t - o.sqA) / o.sqB, 0, 1); };
  function profile(a, v0) {
    for (let q = 1; q <= PL + 1; q++) kq[q] = curvOf(a, q);
    kq[0] = kq[1];
    for (let q = 0; q <= PL + 1; q++) {
      const k = (kq[Math.max(0, q - 1)] + 2 * kq[q] + kq[Math.min(PL + 1, q + 1)]) / 4, tight = Math.abs(kq[q]);
      const ak = Math.max(Math.abs(k) + Math.max(0, tight - Math.abs(k)) * o.tightK * clamp((tight - 1 / 40) / (1 / 15 - 1 / 40), 0, 1), o.kinkK * krS[q], 1e-5);
      let v = Math.sqrt((o.aLat * G) / ak);
      for (let r = 0; r < 3; r++) v = Math.sqrt((aLatAt(v) * G) / ak);
      if (road.weight && ak > 1 / 600) for (let r = 0; r < 6 && road.weight((pj + q) * DS, v) < 1; r++) v *= 0.94; // (it can't turn where it would be in the air: jumps.js)
      if (krS[q] > 0) v *= 1 - o.kinkV * clamp((krS[q] - 1 / 40) / (1 / 15 - 1 / 40), 0, 1) * square(q);
      vq[q] = Math.min(o.vCap, v, cap[q]);
    }
    for (let q = PL; q >= 0; q--) {
      const vn = vq[q + 1];
      const lat = (vn * vn * Math.abs(kq[q + 1])) / (aLatAt(vn) * G);
      const fc = Math.max(o.trail, Math.max(0, 1 - lat * lat) ** o.both) * (road.weight ? road.weight((pj + q) * DS, vn) : 1);
      vq[q] = Math.min(vq[q], Math.sqrt(vn * vn + 2 * aPlan * G * fc * DS));
    }
    let v = v0, t = 0;
    for (let q = 1; q <= PL; q++) { v = Math.min(vq[q], Math.sqrt(v * v + 2 * C.accel * G * DS)); t += DS / Math.max(1, v); }
    return t;
  }

  function replan(j, frac, s, speed) {
    // the window, warm-started from the last plan where they overlap, else the free line
    const shift = j - pj;
    const cont = Math.abs(shift) < 20 && shift >= 0 && shift + 1 < M - 2;
    const prev0 = cont ? pn[shift] : 0, prev1 = cont ? pn[shift + 1] : 0;
    for (let q = 0; q < M; q++) {
      const k = pt(j + q);
      wx[q] = cx[k]; wz[q] = cz[k]; wnx[q] = nxA[k]; wnz[q] = nzA[k];
      wq[q] = W + ex[k];
      lo[q] = -wq[q]; hi[q] = wq[q]; cap[q] = Infinity;
      pn[q] = q + shift >= 0 && q + shift < M - 2 && Math.abs(shift) < 20 ? pn[q + shift] : n[k];
    }
    pj = j;
    for (let q = 1; q <= PL + 1; q++) kr[q] = curvOf(zero, q);
    kr[0] = kr[1];
    for (let q = 0; q <= PL + 1; q++) { const k = Math.abs(kr[Math.max(0, q - 1)] + 2 * kr[q] + kr[Math.min(PL + 1, q + 1)]) / 4; krS[q] = k * clamp((k - 1 / 40) / (1 / 20 - 1 / 40), 0, 1); }
    // Start from the last plan where the car is still on it (the tracker takes out small
    // errors); strayed from it (a slide, a hit, a big correction), start from where the
    // car is and the way it's going.
    const th = s.roadHeading;
    const vF = s.vx * Math.sin(th) + s.vz * Math.cos(th), vL = s.vx * Math.cos(th) - s.vz * Math.sin(th);
    const slope = speed > 3 ? clamp(vL / Math.max(3, vF), -0.35, 0.35) : 0;
    const planHere = prev0 + (prev1 - prev0) * frac;
    const onPlan = cont && Math.abs(s.lateral - planHere) < C.stray;
    if (onPlan) { pn[0] = prev0; pn[1] = prev1; }
    else { pn[0] = s.lateral - frac * DS * slope; pn[1] = s.lateral + (1 - frac) * DS * slope; }
    lo[0] = hi[0] = pn[0]; lo[1] = hi[1] = pn[1];
    // the far end joins the free line
    for (const q of [PL + 1, PL + 2]) pn[q] = lo[q] = hi[q] = n[pt(j + q)];
    // Close to the car, a new plan may only bend away from the last one gradually (a
    // change of mind mustn't yank the wheel): the allowed change grows with distance.
    if (onPlan) {
      const qNear = Math.ceil((6 + speed * C.near) / DS);
      for (let q = 2; q <= Math.min(PL, qNear); q++) {
        const band = C.bend * (q - 1);
        lo[q] = Math.max(lo[q], Math.min(pn[q], wq[q]) - band);
        hi[q] = Math.min(hi[q], Math.max(pn[q], -wq[q]) + band);
      }
    }

    const op = s.opponent;
    let zone = null; // grid points where we'd be side by side, and how
    if (op && C.on) {
      const gap = op.metres - (j + frac) * DS, closing = speed - op.speed;
      const L2 = LEN + C.pad;
      const qAt = (sAhead) => clamp(Math.round(frac + sAhead / DS), 2, PL);
      const dLat = s.lateral - op.lateral;
      if (Math.abs(gap) < L2) {
        // side by side now: until one is clear of the other
        const tEnd = closing > 0.3 ? (gap + L2) / closing : closing < -0.3 ? (L2 - gap) / -closing : 3;
        zone = { a: 2, b: qAt(Math.min(250, speed * Math.min(tEnd, 6))), sides: [dLat >= 0 ? 1 : -1], now: true };
      } else if (gap > 0 && gap < C.look && (closing > C.close || engaged)) {
        // catching it (or already on the move): where I'd draw alongside, and how long it
        // would take to get by
        const cl = Math.max(closing, C.close);
        const tA = Math.max(0, gap - L2) / cl, tB = (gap + L2) / cl;
        // (planned hard only for the first part of the move: once alongside, the other
        // driver leaves room, as this one does)
        const a = qAt(speed * tA);
        zone = { a, b: Math.min(qAt(Math.min(300, speed * tB)), a + Math.ceil((2 * L2 + speed * C.span) / DS)), sides: [1, -1], now: false };
      }
      if (zone) {
        const Wp = (q) => wq[q] + o.margin - C.edge;
        // Where it will be across the road: it drives a line much like mine (the free line
        // here), from however far off that line it is now, drifting back to it.
        const iOp = Math.round(op.metres / DS), off0 = op.lateral - n[pt(iOp)];
        const opLat = (q) => { const ahead = Math.max(0, (j + q) * DS - op.metres); return clamp(n[pt(j + q)] + off0 * Math.exp(-ahead / 60), -wq[q] - o.margin, wq[q] + o.margin); };
        let bestT = Infinity, bestName = null;
        const options = [...zone.sides.map((sd) => (sd > 0 ? 'left' : 'right')), ...(zone.now ? [] : ['behind'])];
        for (const name of options) {
          for (let q = 0; q < M; q++) { trial[q] = pn[q]; }
          const lo0 = lo.slice(), hi0 = hi.slice(), cap0 = cap.slice();
          let ok = true;
          // Moving over takes road: a pass that would need me alongside sooner than I can
          // get across (about a second and 10 m) isn't on, unless I'm already on that side.
          let qa = zone.a;
          if (!zone.now && name !== 'behind') {
            const sd = name === 'left' ? 1 : -1;
            if (sd * (s.lateral - opLat(zone.a)) < C.sep) qa = Math.max(qa, Math.ceil((10 + speed * C.move) / DS));
            if (qa > zone.b) ok = false;
          }
          for (let q = qa; q <= zone.b; q++) {
            const ol = opLat(q);
            if (name === 'left') { lo[q] = Math.max(lo[q], ol + C.sep); hi[q] = Math.max(hi[q], Math.min(Wp(q), lo[q])); }
            else if (name === 'right') { hi[q] = Math.min(hi[q], ol - C.sep); lo[q] = Math.min(lo[q], Math.max(-Wp(q), hi[q])); }
            if (lo[q] > hi[q] + 1e-6 || (name !== 'behind' && Math.abs(ol + (name === 'left' ? C.sep : -C.sep)) > Wp(q))) ok = false;
          }
          if (ok) {
            solvePlan(trial, C.iters);
            let t = profile(trial, speed);
            // Staying behind: the free line, but held up behind a slower car through the
            // stretch where I'd otherwise get by (as much time as its slower pace costs there).
            if (name === 'behind') {
              const len = (zone.b - zone.a + 1) * DS, opv = Math.max(5, op.speed), mine = Math.max(opv, speed);
              t += C.hold * len * Math.max(0, 1 / opv - 1 / mine);
            }
            if (name === choice) t -= C.hyst;
            if (t < bestT) { bestT = t; bestName = name; best.set(trial); }
          }
          lo.set(lo0); hi.set(hi0); cap.set(cap0);
        }
        if (bestName) {
          choice = bestName;
          engaged = choice === 'left' || choice === 'right';
          pn.set(best);
        } else { choice = 'behind'; solvePlan(pn, C.iters); }
      } else { choice = 'line'; engaged = false; solvePlan(pn, C.iters); }
    } else { choice = 'line'; engaged = false; solvePlan(pn, C.iters); }
    profile(pn, speed);
  }

  let guardT = 0, gas = 0, foot = 0, hold = 0, aBs = 0, lastGear = 0, sinceShift = 9, armed = true;
  let road_ = 1;
  const GEARS = [3.15, 2.18, 1.57, 1.19, 0.94, 0.76]; // (the GT86's: only if the car doesn't give its own)
  const feet = createFeet(o.feet); // (auto drive's: driving/feet.js)

  return {
    get plan() { return { choice, pj, pn: Array.from(pn) }; },
    step(dt, s) {
      if (s.can && !own) { own = true; for (const k of ['aLat', 'aLo', 'aHi']) if (o[k] != null) o[k] *= s.can.lat; o.aBrk *= s.can.brk; } // (plans from its own car's grip)
      { const g = s.mu ?? 1; if (g !== road_) { for (const k of ['aLat', 'aLo', 'aHi', 'aBrk']) if (o[k] != null) o[k] *= g / road_; road_ = g; } } // (…on this road, as it is now)
      aPlan = o.aBrk * o.planBrk * (1 - (1 - o.planLow) * clamp((0.8 - (s.mu ?? 1)) / 0.45, 0, 1));
      const m = s.metres;
      const j = Math.floor(m / DS);
      ensure(j);
      const speed = Math.hypot(s.vx, s.vz);
      const frac = m / DS - j;
      sinceRe += dt;
      if (sinceRe >= REPLAN || j - pj > 3 || j < pj) { replan(j, frac, s, speed); sinceRe = 0; }
      const qc = j - pj; // where the car is in the plan
      const at = (q) => clamp(q, 0, PL + 1);

      // target speed x m further on: the plan's profile (braking distance to every point ahead)
      const vtPlan = (x) => {
        const qx = qc + frac + x / DS, qi = Math.floor(qx);
        let v = Infinity;
        for (let q = qi + 1; q <= PL; q++) v = Math.min(v, Math.sqrt(vq[q] * vq[q] + 2 * aPlan * G * Math.max(0, (q - qx) * DS)));
        const i = clamp(qi, 0, PL + 1);
        return Math.min(v, vq[i] + (vq[at(i + 1)] - vq[i]) * (qx - qi));
      };
      // ... here and 0.1 s on: how fast the target itself is falling is the deceleration to
      // brake at (the profile's braking eases where the bend takes grip: a trail-off)
      const hAhead = Math.max(1, speed) * 0.1;
      let vt = vtPlan(0);
      const vtN = vtPlan(hAhead);
      aBs += (Math.max(0, (vt * vt - vtN * vtN) / (2 * hAhead)) - aBs) * Math.min(1, dt / 0.08); // (smoothed: the profile is sampled every 6 m)
      let aBind = aBs, leadNow = false; // m/s²
      const lineOff = pn[at(qc)] + (pn[at(qc + 1)] - pn[at(qc)]) * frac;

      // Lined up behind the other car: closing no faster than I could shed at kFollow g
      // before `follow` m behind it (whatever the plan says).
      const op = s.opponent;
      if (op && C.on) {
        const gap = op.metres - m;
        if (gap > 0 && Math.abs(s.lateral - op.lateral) < C.sep - 0.3) {
          const room = gap - LEN - C.follow;
          // inside the follow gap already: drop back (slower than it), don't just match it
          const aL = C.kFollow * G;
          const vL = room >= 0 ? op.speed + Math.sqrt(2 * aL * room) : op.speed + 1.5 * room;
          // (its curve falls at aL × closing / (vL − its speed): aL when on it)
          if (vL < vt) { leadNow = true; vt = vL; aBind = room >= 0 ? Math.min(1.5 * aL, aL * Math.max(0, speed - op.speed) / Math.max(0.5, vL - op.speed)) : aL; }
        }
        if (o.debug && (o.debug.n = (o.debug.n ?? 0) + 1) % 30 === 0) o.debug.push(`${s.t.toFixed(1)} gap${gap.toFixed(0)} ${choice} line${lineOff.toFixed(1)} lat${s.lateral.toFixed(1)} vt${(vt * 3.6).toFixed(0)} v${(speed * 3.6).toFixed(0)} op${(op.speed * 3.6).toFixed(0)}@${op.lateral.toFixed(1)}`);
      }

      // steering: follow the plan
      // Where it is on its line, and how far off it: measured to the line itself, not along the middle of the road. Hugging the inside of a
      // 10 m corner a car passes the road's metres half as fast again as its own, and the line looked bent the wrong way half way round.
      let lq = qc + frac + (2 + speed * o.look) / DS, astray = s.lateral - lineOff;
      if (o.onLine) {
        let bd = Infinity, bq = 0, bu = 0, bL = DS;
        for (let q = Math.max(0, qc - 2); q <= Math.min(PL, qc + 3); q++) {
          const ax = X(pn, q), az = Z(pn, q), ux = X(pn, q + 1) - ax, uz = Z(pn, q + 1) - az, l2 = ux * ux + uz * uz, u = clamp(((s.x - ax) * ux + (s.z - az) * uz) / l2, 0, 1), dx = s.x - ax - ux * u, dz = s.z - az - uz * u, d = dx * dx + dz * dz;
          if (d < bd) { bd = d; bq = q; bu = u; bL = Math.sqrt(l2); astray = (dx * uz - dz * ux) / bL + ((kq[q] * (1 - u) + kq[at(q + 1)] * u) * l2 * u * (1 - u)) / 2; } // (+ = left of it; the line bows out from the straight between two points)
        }
        let left = 2 + speed * o.look + bu * bL; lq = bq;
        while (lq < PL) { const l = Math.hypot(X(pn, lq + 1) - X(pn, lq), Z(pn, lq + 1) - Z(pn, lq)); if (left < l) { lq += left / l; break; } left -= l; lq++; }
      }
      const li = clamp(Math.floor(lq), 1, PL), lf = clamp(lq - li, 0, 1);
      const headOf = (q) => Math.atan2(X(pn, q + 1) - X(pn, q), Z(pn, q + 1) - Z(pn, q));
      let lineHead = headOf(li);
      if (o.onLine) { const n = clamp(lf < 0.5 ? li - 1 : li + 1, 0, PL); lineHead += wrapA(headOf(n) - lineHead) * Math.abs(lf - 0.5); } // (a stretch's heading is its middle's)
      const kl = kq[li] * (1 - lf) + kq[at(li + 1)] * lf;
      // Will it meet a wall whatever it does with the wheel? (as auto drive's)
      let danger = false;
      if (o.guard && speed > 5) {
        const a = aLatAt(speed) * G * 0.95, th0 = wrapA(Math.atan2(s.vx, s.vz) - s.roadHeading), kNow = clamp(s.yaw / speed, -0.12, 0.12), wait = speed * 0.12, far = Math.min(90, speed * 1.8), dec = 2 * 0.6 * o.aBrk * G;
        for (const w of [1, -1]) {
          let x = s.lateral, h = th0, on = 0; // (on: m along the centre line; inside a bend the road goes by faster than the car)
          for (let d = 0; d < far && !danger; d += 1.5) {
            const qq = clamp(qc + frac + on / DS, 0, PL), qi = Math.floor(qq), k = kr[qi] + (kr[qi + 1] - kr[qi]) * (qq - qi), go = (1.5 * Math.max(0, Math.cos(h))) / Math.max(0.4, 1 - k * x), v2 = Math.max(25, vq[qi] * vq[qi], speed * speed - dec * d), turn = d < wait ? kNow : -w * Math.min(a / v2, 0.16);
            h += turn * 1.5 - k * go; on += go; if (h * w < -0.15) h = -0.15 * w;
            x += Math.sin(h) * 1.5;
            if (x * w > road.half + ex[pt(pj + qi)] + 0.1 && h * w > 0.12) danger = true;
          }
          if (danger) break;
        }
      }
      guardT = danger ? guardT + dt : 0;
      const vh = speed > 2 ? Math.atan2(s.vx, s.vz) : s.heading;
      const beta = speed > 2 ? Math.atan2(s.slip, Math.max(0.5, s.speed)) : 0;
      const bDeg0 = Math.abs(beta) * 57.3;
      const trackW = clamp(1 - (bDeg0 - o.slideFrom) / o.slideSpan, o.trackMin, 1); // sliding: catching it comes first
      const kHere = kq[at(qc)] * (1 - frac) + kq[at(qc + 1)] * frac;
      const yawErr = speed * kHere - s.yaw; // + = turning less left than the line
      const steerRad = trackW * (wrapA(lineHead - vh) - clamp(Math.atan((o.offGain * astray) / (speed + 2)), -o.offMax, o.offMax)) + Math.atan(2.74 * kl) + beta * o.cs + o.yawGain * yawErr;
      let sr = steerRad;
      if (o.fSlip > 0 && s.speed > 5) {
        // don't steer the fronts past their grip peak (more lock only scrubs)
        const fv = Math.atan2(s.slip + 1.25 * s.yaw, s.speed);
        const most = o.fSlip * (s.wide ?? 1); sr = clamp(sr, fv - most, fv + most); // (further on loose ground)
      }
      const steer = clamp(sr / 0.6, -1, 1);

      // pedals: analogue, set each tick from the plan (as auto drive's). The deceleration
      // wanted is the target's own (riding its braking curve) plus a light correction for
      // being off it; drag, rolling and engine braking cover the first part of it (a lift),
      // the brake only the rest, so the brake comes on hard where the curve is steep and
      // trails off with it. Below the target, the throttle is a held part pedal (an
      // integrator learns what holds the speed) plus a share of the shortfall: full only
      // when well short (a corner exit).
      const th = s.roadHeading;
      const along = s.vx * Math.sin(th) + s.vz * Math.cos(th);
      const err = vt - along; // + = below the target
      const aCoast = o.aCoast[0] + o.aCoast[1] * along * along;
      const errB = err + o.vTol; // (the brake lets the speed sit vTol over the target: a band, not a knife edge)
      const aWant = clamp(1 - errB / 1.5, 0, 1) * aBind - o.kSpeed * errB; // m/s², + = slow down
      let brake = aWant > aCoast ? clamp((aWant - aCoast) / (o.aBrk * G * (s.bite ?? 1)) * o.brakeGain, 0, o.brakeMax) : 0;
      // ease the brake with cornering load and slide (the rear goes light)
      const latNow = (speed * Math.abs(s.yaw)) / G;
      brake *= clamp(1 - (latNow / (o.aLat * o.brakeFadeAt)) ** 2, o.brakeFloor, 1) * clamp(1 - (Math.abs(beta) * 57.3 - o.betaFade) / 8, 0.2, 1);
      if (guardT > 0.04) brake = 1; // (feet.js gives what the tyres have left)
      // a foot, not a switch: on in ~0.12 s, off in ~0.2 s
      brake = brake > foot ? Math.min(brake, foot + o.brakeOn * dt) : Math.max(brake, foot - o.brakeOff * dt);
      if (brake < 0.02) brake = 0;
      const L = o.feet?.none ? null : s.limits; feet.step(dt, L, s.abs);
      brake = feet.brake(brake, leadNow && aWant > 4);
      foot = brake;
      const rd = Math.max(3, (s.wheelSpeeds[0] + s.wheelSpeeds[1]) / 2);
      const spin = ((s.wheelSpeeds[2] + s.wheelSpeeds[3]) / 2 - rd) / rd;
      const bDeg = Math.abs(beta) * 57.3;
      if (brake === 0 && aWant < aCoast) hold = clamp(hold + o.kHoldI * err * dt, 0, o.holdMax);
      else hold = Math.max(0, hold - dt);
      let want = brake > 0 || aWant >= aCoast ? 0 : clamp(hold + o.kThr * err, 0, 1);
      want *= clamp(1 - (bDeg - o.slipOk) / 12, 0.1, 1) * (L ? 1 : clamp(1 - (spin - o.spinOk) / 0.12, 0.15, 1));
      want = feet.gas(want);
      // squeezed on (traction out of a bend), eased off; straight off for the brake
      gas = want > gas ? Math.min(want, gas + o.gasOn * dt) : Math.max(want, gas - o.gasOff * dt);
      if (L) gas = feet.gas(gas);
      if (brake > 0) gas = 0;

      // Heel-toe with the automatic: on the brakes, a fresh blip asks it for the next
      // gear down (one per blip) and revs the engine to meet it, so the car leaves the
      // corner in the gear it wants rather than the one it came in with.
      let thr = gas;
      if (s.gear !== lastGear) { sinceShift = 0; lastGear = s.gear; }
      sinceShift += dt;
      const rpmFor = (L && s.rpmIn) || ((g) => (rd / 0.34) * GEARS[g - 1] * 4.18 * 9.549);
      const downRpm = L ? Math.min(o.downShare * L.top, L.down) : o.downRpm;
      // (any braking for a bend: the pedal goes to at least 0.18 for the blip, as the gearbox
      // only takes a blip over 0.15 of brake as a downshift; a light brake alone stayed in gear)
      if (o.heelToe && brake > 0.03) {
        if (sinceShift < 0.2) {
          // rev-match while the clutch is out (holding the throttle doesn't ask again)
          thr = sinceShift < 0.17 ? clamp(0.15 + (rpmFor(s.gear) - s.rpm) / 1500, 0.06, 1) : 0;
          if (thr > 0) brake = Math.max(brake, 0.18);
        } else if (s.gear > 1 && rpmFor(s.gear - 1) < downRpm && feet.settled && (!L || L.brake > 0.2)) {
          thr = armed ? 0.4 : 0;
          brake = Math.max(brake, 0.18);
        } else thr = 0;
      } else if (brake > 0) thr = 0;
      armed = !(thr > 0.05);
      if (o.stats) {
        const st = o.stats;
        st.t = (st.t || 0) + dt;
        if (err > 1.5 && brake === 0) { st.under = (st.under || 0) + dt; st.underLoss = (st.underLoss || 0) + err * dt; }
        if (err < -1.5) st.over = (st.over || 0) + dt;
        if (bDeg > 5) st.slide = (st.slide || 0) + dt;
        if (spin > 0.1) st.spin = (st.spin || 0) + dt;
        if (gas < want - 0.05) st.ramp = (st.ramp || 0) + dt;
        if (want < 0.99 && err > 0.5) st.part = (st.part || 0) + dt;
        if (o.logFrom && m > o.logFrom && m < o.logFrom + o.logLen && Math.round(st.t * 60) % 6 === 0) (st.log = st.log || []).push(`${Math.round(m)} v${Math.round(speed * 3.6)}/${Math.round(vt * 3.6)} g${gas.toFixed(2)} b${brake.toFixed(2)} st${steer.toFixed(2)} off${(s.lateral - lineOff).toFixed(1)} ln${lineOff.toFixed(1)} β${(beta * 57.3).toFixed(0)} r${s.yaw.toFixed(2)} k${(kl * 1000).toFixed(0)} sp${spin.toFixed(2)} G${s.gear}`);
        if (s.hit > 0) (st.hits = st.hits || []).length < 20 && st.hits.push(Math.round(m) + '@' + Math.round(speed * 3.6) + ' vt' + Math.round(vt * 3.6) + ' b' + bDeg.toFixed(0) + ' off' + (s.lateral - lineOff).toFixed(1));
      }
      return { throttle: thr, brake, steer, handbrake: 0, direct: true };
    },
  };
}
