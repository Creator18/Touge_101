// The auto driver's brain (driving/autodrive.js). Forked from race/brain-a.js (its line
// solver, speed profile and tracker are the same) with the one-car racecraft replaced by
// a traffic corridor: every car on the road, predicted in time, a gap chosen per grid
// point by DP (see replan). Only pedal and steering inputs. Measured with the racing-ai
// skill's traffic lab (.claude/skills/racing-ai).
export const NAME = 'Auto Drive';

import { createDriftPilot, DRIFT } from './driftpilot.js';
import { createFeet } from './feet.js';

const G = 9.81;
const P = {
  aLat: 1.1, aLo: 1.15, aHi: 1.1,     // g used for the corner-speed limit
  aBrk: 1.05,     // g used for braking
  planBrk: 0.8,   // share of that the plan counts on: the rest is in hand for when it is late
  tightK: 1,      // how far a tight kink (R 40 m down to 15) counts at its own sharpest, not evened out with the road 6 m either side of it
  kinkK: 0.75,    // the straightest line it may count on through a kink of the road (R 40 m down to 20): this share of the road's own curvature
  onLine: 1,      // keeps to its line by the line itself (0: by the road's own metres)
  both: 1,        // braking left while cornering, as (1 - share of grip used)^this: 0.5 would be a perfect tyre circle, used perfectly
  sqA: 0.5, sqB: 0.35, // rad: a sharp bend turning less than the first is a kink; that much more, a corner
  kinkV: 0.25,     // share of speed kept in hand in a sharp corner (R 15 m, turning 75 degrees or more): it can't be turning that hard the moment it gets there
  offMax: 0.6,    // rad at most across the road, going back to its line (from a stop, metres off it, it drove straight at the far wall)
  guard: 1,       // the last look: turning away as hard as it can and braking, does it still meet a wall? Then the brakes come first
  guardB: 0.35,   // rad: a slide further out than this is seen through by the drift pilot even then
  planLow: 0.8,   // ... and of that again where grip is a third of dry (snow, ice): there is no making up for being late
  trail: 0.1,     // share of braking kept available at the grip limit
  vCap: 90,       // m/s
  margin: 1.15,   // m from the road edge to the car centre on the line
  tip: 1.1,       // drift only a car that needs this many times its tyres' grip to tip over
  driftMargin: 2.034, // same, on clear road with the drift pilot on (at 30° a car's corner is ~1.9 m out;
                  // lab: 1.15 → 2.5 m, drifts lost 23 → 9, barrier 17 → 8 s)
  look: 0.12,     // s of lookahead for steering
  offGain: 1.2,
  brakeGain: 1,
  brakeMax: 1,
  fSlip: 0.16,
  heelToe: true, downRpm: 5500, downShare: 0.74, // rpm a downshift may reach (share of the car's own redline)
  slipOk: 4, spinOk: 0.08,
  cs: 1,          // countersteer share of the slip angle
  yawGain: 0.15,  // rad of steer per rad/s of yaw-rate error
  slideFrom: 4, slideSpan: 10, trackMin: 0.3,
  brakeFadeAt: 9, brakeFloor: 1, betaFade: 3, betaSpan: 8,
  // pedal control (see step): m/s² off the pedals at 0 and per (m/s)² (rolling + engine
  // braking, drag); m/s² of extra deceleration per m/s over the target; vTol m/s over the
  // target before the brake corrects (the old bang-bang brake rode about that far over it, and
  // the drift pilot's entries were tuned on it; lab, 72 drift runs: 0.3 / 0.8 / 1.5 / 2.2 lost
  // 37 / 29 / 43 / 26, corners 76 / 74 / 88 / 69 of ~140: chaotic, 0.8 kept); brake travel per s
  // on/off; throttle per m/s short of the target, the holding integrator's rate and ceiling,
  // throttle travel per s on/off
  aCoast: [0.5, 0.00035], kSpeed: 1.2, vTol: 0.8, brakeOn: 8, brakeOff: 5,
  kThr: 0.4, kHoldI: 0.25, holdMax: 0.9, gasOn: 2.5, gasOff: 4,
  // corrOver: m/s over the target (+ vTol) a correction may run, lifting, before it brakes (when
  // no braking curve and no car ahead asks for the brake). 0 = off. Lab 2026-12-18: 0 / 1.5 / 3 / 6:
  // open brake time 22.6 / 22.0 / 20.8 / 18.6 s, no faster; medium+high (36 runs) contacts
  // 9 / 15 / 14 / 17, barrier 3.2 → 4.7–5.7 s, total brake pedal·s up (braking later, harder);
  // drift lost 12 / 13 / 14 / 15. The corrections are safety: off.
  corrOver: 0,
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
// m across a car can get in x m from a standstill on full lock (a 6 m turning radius at the
// middle of the car, the wheel still going over for the first of it)
export const swingAt = (x) => (x > 0 ? (x * x) / 12 + 0.2 * x : 0);
const PL = 70;   // planned points (6 m apart: 420 m)
const REPLAN = 0.1;

// Traffic corridor knobs (racing-ai skill: traffic-lab.js measures them).
//   wid      m centre to centre two cars need side by side (a car is ~1.85 m wide)
//   margin   m of clear air on top, growing by `grow` per s of lookahead (to 4 s); oncM more
//            for a car coming at us
//   gapM     m kept clear nose to tail on top of a car length, + relK × closing speed (s)
//   stepK    how far across per 6 m step: stepK × 6 / speed m (0.3–2.2)
//   wDev     cost per m off the free line; wOnc for a gap wholly in the other lane;
//   wSwitch  for leaving the last plan's side; wNarrow for a gap under 0.8 m wide
//   calmM    m ahead within which any car means grip driving (no pushed slides)
//   oncT     s either side of meeting a car coming at us that its lane stays blocked
//   aSw      m/s² sideways the car is trusted to move across in (gaps it can't reach don't count;
//            0 = off. Lab, 9 runs each: on, medium/high traffic contacts 3/6 → 4/6, and oncT 1.2 → 5/3)
//   aFol     g the speed comes down at to a car the plan must follow (0 = the full braking curve;
//            lab, high traffic 18 runs: 0 → 13 contacts, 0.3 → 8, 0.5 → 8; oncoming 90 → 93 km/h)
//   towLat   m either side of the line of a car we're held behind that the plan keeps to (its tow;
//            0 = off. Lab, 0.5: towOncoming contacts 2 → 0 and 1.2 → 2.5 s in the tow, but high
//            traffic 15 → 19 contacts over 36 runs and oncoming 0 → 1: off)
//   bendP    predict each car going our way slowing for the bends ahead and back up to its
//            cruise after them (world/traffic.js's rule: LAT_A across, BRAKE_A to slow), not
//            at constant speed (1 on, 0 off). Lab 2026-12-18: tow + towOncoming, 34 starts:
//            contacts 3 → 1 (the one left is a slide while swinging back, the same either way);
//            position error 3 s ahead 6.2 → 4.5 m (tow car), 0.98 → 0.75 m (random traffic);
//            scripted suite otherwise identical; medium + high, 72 runs: contacts 20 → 24, within
//            the noise (off with gapM/margin/relK nudged by 1–2 %: 26–27; rear-end 8 → ~6, head-on
//            12–19 → 16–24 across 8 draws)
//   runM     m more room to a car passed on the inside of a bend, at the grip limit (less, the easier it is taken)
//   cutIn    the same on the outside of one, as a share of runM: there it cuts in on its plan (43 cars past one car in a hard bend: 0 45 touches, 0.5 27, 1 4)
//   tuck     held by a car right in front: keep between where we are and its line (1: a moving one, 2: a stopped one too, 0: off)
//   swing    pull round a stopped car from close up: 1 on, 0 off. A car x m short of it can be
//            swingAt(x) m further across by the time it's alongside; with that much room and a
//            plan that goes clear round, the last-resort brake lets it creep out at creepV m/s
//            instead of pinning it there for being behind the car now
//   wreckM   m of clear road kept to a stopped car (a wreck, or one coming that has stopped for us): room to steer round it without reversing
export const TRAFFIC = { tuck: 1, runM: 0.6, cutIn: 1, swing: 1, creepV: 3, wreckM: 5.5, calmM: 200, slideT: 0.6, slideM: 11, home: 3, homeM: 1, homeAt: 0.6, oncT: 0, aSw: 0, wid: 1.85, margin: 0.45, grow: 0.12, oncM: 1, gapM: 2, relK: 0.22, stepK: 3.5, wDev: 0.15, wOnc: 1.2, wSwitch: 1.5, wNarrow: 2, aFol: 0.3, towLat: 0, bendP: 1 };

export function createBrain({ road }, opt = {}) {
  const o = { ...P, ...opt };
  const T = { ...TRAFFIC, ...opt.traffic };
  // With traffic about, drive at the grip limit (a slide can't brake or swerve: the tracker
  // gives up braking while sliding); on clear road, the pushed settings (drifts) come back.
  const KEYS_PUSH = ['aLat', 'aLo', 'aHi', 'slipOk', 'slideFrom', 'slideSpan'];
  const pushO = Object.fromEntries(KEYS_PUSH.map((k) => [k, o[k]])), gripO = Object.fromEntries(KEYS_PUSH.map((k) => [k, P[k]]));
  const C = { ...CRAFT, ...opt.craft };
  const aBrk0 = o.aBrk;
  // Driving like someone (driving/style.js; null: like itself). Shares of what it would do by itself, all at most 1:
  // corner [hairpins, tight, sweepers] sideways g, brake; lift: of the slowing for a bend, the share left to the car
  // rolling (clear road only); pick: how far round a bend before it goes back on the power; cutL / cutR / home / pull:
  // where on the road it likes to be, and how much that counts against the quickest line (clear road only); gas: the most
  // throttle; follow: s to a car it follows; oncT: s more in hand to a car coming; drift: share of the tight bends drifted.
  const Y = opt.style ?? null;
  const cornerK = (k) => { if (!yPace) return 1; const R = 1 / k, [a, b, c] = Y.corner; return R < 35 ? a : R < 65 ? a + ((b - a) * (R - 35)) / 30 : R < 150 ? b + ((c - b) * (R - 65)) / 85 : c; };
  let aPlan = o.aBrk, yCalm = false, yPace = false, turnIn = null, slideAt = null, owed = 0, off = false;
  const DS = 6;
  let W = road.half - o.margin; // (wider margin on clear road when drifting: a car sideways sticks out further)
  const BASE = 10, N = 40000;
  const cx = new Float64Array(N), cz = new Float64Array(N), nxA = new Float64Array(N), nzA = new Float64Array(N);
  const ex = new Float64Array(N); // (how much further out than half the road goes there: a wide road, driving/carriageway.js)
  const have = new Uint8Array(N);
  const n = new Float64Array(N);       // a free minimum-curvature line: the warm start for plans
  let solvedTo = -1;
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

  // ---- traffic's own speed ahead (world/traffic.js targetSpeed: its cruise, capped for each
  // bend within 70 m at LAT_A across, braking BRAKE_A into it; speed eased at 1.2/s, -8..2.2 m/s²)
  const TR_LAT = 2.6, TR_BRK = 3.5, PDT = 0.25, PNS = 100; // (prediction steps: 25 s)
  const kRd = new Float32Array(N * 3).fill(-1);
  function roadK(m) { // traffic.js bendAt, cached per 2 m
    const i = clamp(Math.round(m / 2) + BASE * 3, 0, N * 3 - 1);
    if (kRd[i] < 0) { const m0 = (i - BASE * 3) * 2; kRd[i] = Math.abs(wrapA(road.at(m0 + 8, 0).heading - road.at(m0 - 8, 0).heading)) / 16; }
    return kRd[i];
  }
  const bendWant = (m, latA, cruise) => {
    let want = cruise;
    for (let d = 0; d <= 70; d += 10) { const vb = Math.sqrt(latA / Math.max(roadK(m + d), 1e-4)); want = Math.min(want, Math.sqrt(vb * vb + 2 * TR_BRK * d)); }
    return want;
  };
  // Each car going our way, tracked from re-plan to re-plan (no ids: matched by where it was
  // headed), keeps the sideways g it was seen taking (a quicker car than traffic) and its
  // cruise (the speed it had while no bend held it). Its path ahead is simulated: m and speed
  // every PDT s. A car first seen in a bend is assumed to stay at its speed after it.
  const over = (a) => a.over ?? a.lat < 0; // (in the other lane; over: said by whoever measures from elsewhere than the centre line)
  let clock = 0, mem = [];
  function predictAgents(agents) {
    const out = [], next = [];
    for (const a of agents) {
      const w = { m: a.m, lat: a.lat, to: a.to, vm: a.vm, wreck: a.wreck, tr: null, tv: null };
      out.push(w);
      if (!T.bendP || a.wreck || a.vm <= 0.5) continue;
      let p = null;
      for (const q of mem) if (Math.abs(q.m + q.vm * (clock - q.t) - a.m) < 3 && Math.abs(q.lat - a.lat) < 1) { p = q; break; }
      const v0 = a.vm, seen = v0 * v0 * roadK(a.m);
      const latA = Math.max(TR_LAT, p ? p.latA : 0, seen > TR_LAT * 1.2 ? seen : 0);
      const limited = v0 > bendWant(a.m, latA, Infinity) - 1.5;
      const cruise = limited ? Math.max(v0, p ? p.cruise : 0) : v0;
      next.push({ m: a.m, lat: a.lat, vm: a.vm, latA, cruise, t: clock });
      const tr = new Float64Array(PNS + 1), tv = new Float64Array(PNS + 1);
      let m = a.m, v = v0; tr[0] = m; tv[0] = v;
      for (let i = 1; i <= PNS; i++) {
        const acc = clamp((bendWant(m, latA, cruise) - v) * 1.2, -8, 2.2);
        v = Math.max(0, v + acc * PDT); m += v * PDT; tr[i] = m; tv[i] = v;
      }
      w.tr = tr; w.tv = tv;
    }
    mem = next;
    return out;
  }
  // Across the road t s on: a car changing lanes (it signals first: a.to) from where it is to as far over as it will have got, and nothing it has left behind.
  const sideAt = (w, t) => {
    if (w.to == null || Math.abs(w.to - w.lat) < 0.3) return [w.lat, w.lat];
    const d = w.to - w.lat, far = w.lat + Math.sign(d) * Math.min(Math.abs(d), 0.5 + 1.5 * t), near = w.lat + Math.sign(d) * Math.min(Math.abs(d), Math.max(0, t - 2.5) * 0.7);
    return near < far ? [near, far] : [far, near];
  };
  const mAt = (w, t) => {
    if (!w.tr) return w.m + w.vm * t;
    const f = t / PDT, i = Math.floor(f);
    if (i >= PNS) return w.tr[PNS] + w.tv[PNS] * (t - PNS * PDT);
    return w.tr[i] + (w.tr[i + 1] - w.tr[i]) * (f - i);
  };
  // Is there room for a slide? Not how far off the next car is, but whether any will be beside us before the bend ahead is over
  // (with a car always somewhere in the next 200 m, the old rule meant that in traffic it never slid).
  function slideClear(m, v, agents) {
    if (!agents.length) return true;
    let d = 0, e = 0; const K = 1 / 110, far = Math.max(40, v * 3);
    while (d < far && roadK(m + d) < K) d += 4;
    if (d < far) { e = d; while (e < d + 200 && (roadK(m + e) >= K || roadK(m + e + 8) >= K)) e += 4; }
    const on = pilot.state !== 'grip', t = Math.max(on ? 0.8 : 1.5, e / Math.max(8, v * 0.9) + (on ? 0.4 : T.slideT));
    for (const a of agents) {
      const g = a.m - m;
      if (Math.abs(g) < T.slideM) return false; // (beside us, or as good as)
      if (g > 0 ? g + (a.vm - v) * t < T.slideM : g + (a.vm - v * 0.8) * t > -T.slideM) return false;
    }
    return true;
  }
  const vAt = (w, t) => (w.tr ? w.tv[Math.min(PNS, Math.round(t / PDT))] : w.vm);

  const aLatAt = (v) => {
    const lo = o.aLo ?? o.aLat, hi = o.aHi ?? o.aLat;
    return lo + (hi - lo) * clamp((v - 15) / 30, 0, 1);
  };

  // ---- the plan: offsets pn[q] at grid points pj + q, q = 0 .. PL + 2 ----
  const M = PL + 3;
  const wx = new Float64Array(M), wz = new Float64Array(M), wnx = new Float64Array(M), wnz = new Float64Array(M);
  const lo = new Float64Array(M), hi = new Float64Array(M), cap = new Float64Array(M);
  const wq = new Float64Array(M), mq = new Float64Array(M); // (at each point: how far out it may go either side; how far our part's middle is from the centre line)
  const pn = new Float64Array(M), trial = new Float64Array(M), best = new Float64Array(M);
  const kq = new Float64Array(M), vq = new Float64Array(M), kr = new Float64Array(M), krS = new Float64Array(M), zero = new Float64Array(M); // kr: the road's own curvature (centre line)
  let pj = -1e9, sinceRe = 9, choice = 'line', engaged = false;
  const pilot = createDriftPilot(opt.drift);
  // traffic corridor (replan): gaps per grid point (KI at most), blocks (KB at most)
  const KI = 8, KB = 16;
  const gl = new Float64Array(M * KI), gh = new Float64Array(M * KI), dp = new Float64Array(M * KI), pr = new Int16Array(M * KI);
  const gn = new Int16Array(M), ch = new Int16Array(M), tq = new Float64Array(M), gb = new Array(M).fill(null);
  const bl = new Float64Array(KB), bh = new Float64Array(KB), bAg = new Array(KB);
  let blockedAt = -1, blocker = null, lead = null, boxed = null, blockedHold = 0;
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
        a[q] = clamp(a[q] + 1.6 * (want - a[q]) + (yCalm && Y.pull > 0 ? 0.35 * Y.pull * (likes[q] - a[q]) : 0), lo[q], hi[q]);
      }
    }
  }
  // Where on the road the driver it takes after would be: their place on a straight, going over to their place in a bend.
  const likes = new Float64Array(M), raw = new Float64Array(M);
  function liked() {
    for (let q = 0; q < M; q++) { const k = kr[Math.min(q, PL + 1)], b = clamp((Math.abs(k) - 1 / 400) / (1 / 120 - 1 / 400), 0, 1); raw[q] = clamp(((1 - b) * (mq[q] > 2 ? 0 : Y.home) + b * (k > 0 ? Y.cutL : -Y.cutR)) * (wq[q] - W + road.half), -wq[q], wq[q]); }
    for (let q = 0; q < M; q++) { let t = 0, n = 0; for (let u = -4; u <= 4; u++) { const w = 5 - Math.abs(u); t += w * raw[clamp(q + u, 0, M - 1)]; n += w; } likes[q] = t / n; }
  }
  // Speeds along a plan (grip limit, braking backwards, accelerating forwards from v0,
  // and any cap[q]) into kq/vq; returns the time to the end of the plan.
  // How far a sharp corner turns in all, 15 m either side: 0 for a kink (the line goes nearly straight through), 1 for a corner.
  const square = (q) => { let t = 0; for (let i = Math.max(1, q - 2); i <= Math.min(PL + 1, q + 2); i++) t += Math.max(0, kr[i] * Math.sign(kr[q])) * DS; return clamp((t - o.sqA) / o.sqB, 0, 1); };
  function profile(a, v0, soft = false) {
    for (let q = 1; q <= PL + 1; q++) kq[q] = curvOf(a, q);
    kq[0] = kq[1];
    for (let q = 0; q <= PL + 1; q++) {
      const k = (kq[Math.max(0, q - 1)] + 2 * kq[q] + kq[Math.min(PL + 1, q + 1)]) / 4, own = Math.abs(kq[q]);
      const ak = Math.max(Math.abs(k) + Math.max(0, own - Math.abs(k)) * o.tightK * clamp((own - 1 / 40) / (1 / 15 - 1 / 40), 0, 1), o.kinkK * krS[q], 1e-5);
      const ck = cornerK(ak);
      let v = Math.sqrt((o.aLat * G * ck) / ak);
      for (let r = 0; r < 3; r++) v = Math.sqrt((aLatAt(v) * G * ck) / ak);
      if (road.weight && ak > 1 / 600) for (let r = 0; r < 6 && road.weight((pj + q) * DS, v) < 1; r++) v *= 0.94; // (it can't turn where it would be in the air: slow enough to stay down there)
      if (krS[q] > 0) v *= 1 - o.kinkV * clamp((krS[q] - 1 / 40) / (1 / 15 - 1 / 40), 0, 1) * square(q);
      vq[q] = Math.min(o.vCap, v, cap[q]);
    }
    // a car to follow (cap, and the plan is to follow it: not a pass found past a cap left by
    // an earlier sweep, which slowed passes down mid-way): roll up to its speed at aFol (a
    // lift, then a light brake), settling into its tow, rather than flat out up to it and a
    // stamp on the brakes at the last moment
    if (T.aFol > 0 && soft) {
      const aF = T.aFol * G * (o.aBrk / aBrk0); // (the road's grip)
      let vc = Infinity;
      for (let q = PL + 1; q >= 0; q--) { vc = Math.min(cap[q], Math.sqrt(vc * vc + 2 * aF * DS)); vq[q] = Math.min(vq[q], vc); }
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
      wq[q] = W + ex[k]; mq[q] = road.mid ? road.mid((j + q) * DS) : 0;
      lo[q] = -wq[q]; hi[q] = wq[q]; cap[q] = Infinity;
      pn[q] = q + shift >= 0 && q + shift < M - 2 && Math.abs(shift) < 20 ? pn[q + shift] : n[k];
    }
    pj = j;
    for (let q = 1; q <= PL + 1; q++) kr[q] = curvOf(zero, q);
    kr[0] = kr[1];
    for (let q = 0; q <= PL + 1; q++) { const k = Math.abs(kr[Math.max(0, q - 1)] + 2 * kr[q] + kr[Math.min(PL + 1, q + 1)]) / 4; krS[q] = k * clamp((k - 1 / 40) / (1 / 20 - 1 / 40), 0, 1); }
    if (yCalm) liked();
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

    // ---- traffic: a corridor through every car's predicted position ----
    // Arrival time at each grid point comes from the plan's own speed profile; each car is
    // where its speed along the road puts it at that time (lane-keeping traffic), and
    // blocks the road across its width plus a margin that grows with the lookahead. Free
    // gaps per point are linked by how far the car can move across in one step, and a DP
    // picks the cheapest chain (closest to the free line, own lane preferred, least
    // switching), so one plan can pass several cars, either side each. Where no gap is
    // reachable, the speeds before it are capped to the blocking car's and the times
    // re-run: slowed down, a gap may open (the oncoming car has gone by), else it follows.
    const agents = predictAgents(s.agents ?? []);
    blockedAt = -1; blocker = null;
    if (agents.length) {
      for (let it = 0; it < 3; it++) {
        profile(pn, speed);
        let tt = 0, v = speed; tq[0] = 0; tq[1] = (1 - frac) * DS / Math.max(1, speed);
        // (speeds the car can actually reach: it can't shed speed faster than it brakes)
        for (let q = 2; q <= PL + 1; q++) {
          const v1 = Math.max(Math.min(vq[q], Math.sqrt(v * v + 2 * C.accel * G * DS)), Math.sqrt(Math.max(0, v * v - 2 * o.aBrk * 0.85 * G * DS)));
          tt += 2 * DS / Math.max(2, v + v1); v = v1; tq[q] = tq[1] + tt;
        }
        // free gaps per grid point
        for (let q = 2; q <= PL; q++) {
          const at = (j + q) * DS, W0 = wq[q];
          let nb = 0;
          for (const a of agents) {
            const ma = mAt(a, tq[q]), va = vAt(a, tq[q]);
            // (a car coming at us owns its lane oncT s either side of meeting it: it brakes when it sees us in its way)
            const Lc = LEN + T.gapM + T.relK * Math.abs(vq[q] - va) + (a.vm < -0.5 ? (T.oncT + (Y ? Y.oncT * clamp((speed - 8) / 6, 0, 1) : 0)) * (vq[q] - a.vm) : 0);
            if (Math.abs(ma - at) >= Lc) continue;
            const half = T.wid + T.margin + T.grow * Math.min(tq[q], 4) + (a.vm < -0.5 ? T.oncM : 0);
            // (passing it on the inside of a bend taken near the grip limit, the car runs a little wide of its plan: more room there)
            const vHere = Math.min(vq[q], DS / Math.max(0.05, tq[q] - tq[q - 1])), wideBy = T.runM * Math.min(1, (vHere * vHere * Math.abs(kq[q])) / (aLatAt(vHere) * G)) ** 2;
            const [a0, a1] = sideAt(a, tq[q]); // (changing lanes: all it sweeps across on the way)
            if (nb < KB) { bl[nb] = a0 - half - (kq[q] < 0 ? wideBy : wideBy * T.cutIn); bh[nb] = a1 + half + (kq[q] > 0 ? wideBy : wideBy * T.cutIn); bAg[nb] = a; nb++; }
          }
          // complement of the blocks within the road
          let k = 0, x = -W0;
          const ord = [...Array(nb).keys()].sort((u, w) => bl[u] - bl[w]);
          for (const u of ord) { if (bl[u] > x + 0.05 && k < KI) { gl[q * KI + k] = x; gh[q * KI + k] = Math.min(bl[u], W0); k++; } x = Math.max(x, bh[u]); if (x >= W0) break; }
          if (x < W0 - 0.05 && k < KI) { gl[q * KI + k] = x; gh[q * KI + k] = W0; k++; }
          gn[q] = k;
          // who blocks here (for the follow cap): our-way cars only (oncoming ones pass)
          gb[q] = null;
          for (let u = 0; u < nb; u++) if (bAg[u].vm > -0.5 && (!gb[q] || bAg[u].m < gb[q].m)) gb[q] = bAg[u];
        }
        // DP over the gaps
        gn[1] = 1; gl[KI] = pn[1] - 0.2; gh[KI] = pn[1] + 0.2; dp[KI] = 0;
        let qEnd = PL;
        for (let q = 2; q <= PL; q++) {
          // (from a standstill the wheel can pull right out; on the move, no steeper than the tracker can follow)
          const step = clamp(DS * T.stepK / Math.max(vq[q], T.swing && speed < 4 && q < 5 ? 5 : 6), 0.3, speed < 4 && q < 5 ? (T.swing ? swingAt(DS) : 3) : 1.6);
          const nf = n[pt(j + q)], prev = pn[q];
          let any = false;
          for (let k = 0; k < gn[q]; k++) {
            // only the part of the gap the car can get to across by then (aSw m/s² sideways)
            const reach = T.aSw > 0 ? 0.3 + 0.5 * T.aSw * tq[q] * tq[q] : Infinity;
            const lo_ = Math.max(gl[q * KI + k], s.lateral - reach), hi_ = Math.min(gh[q * KI + k], s.lateral + reach);
            if (lo_ > hi_) { dp[q * KI + k] = Infinity; continue; }
            gl[q * KI + k] = lo_; gh[q * KI + k] = hi_; // (the corridor is the reachable part)
            let best_ = Infinity, par = -1;
            for (let r = 0; r < gn[q - 1]; r++) {
              const c0 = dp[(q - 1) * KI + r];
              if (c0 === Infinity) continue;
              if (lo_ > gh[(q - 1) * KI + r] + step || hi_ < gl[(q - 1) * KI + r] - step) continue;
              if (c0 < best_) { best_ = c0; par = r; }
            }
            if (par < 0) { dp[q * KI + k] = Infinity; continue; }
            const dev = Math.max(0, lo_ - nf, nf - hi_);
            const onc = hi_ + mq[q] < 0 ? T.wOnc * (1 + 3 * (blockedHold > 0)) : 0; // all of it in the other lane
            const sw = prev < lo_ - 0.2 || prev > hi_ + 0.2 ? T.wSwitch : 0;
            const narrow = hi_ - lo_ < 0.8 ? T.wNarrow : 0;
            dp[q * KI + k] = best_ + T.wDev * dev + onc + sw + narrow; pr[q * KI + k] = par; any = true;
          }
          if (!any) { qEnd = q - 1; break; }
        }
        // the chain back from the cheapest gap at qEnd
        let kk = -1, bc = Infinity;
        for (let k = 0; k < gn[qEnd]; k++) if (dp[qEnd * KI + k] < bc) { bc = dp[qEnd * KI + k]; kk = k; }
        for (let q = qEnd; q >= 2 && kk >= 0; q--) { ch[q] = kk; kk = pr[q * KI + kk]; }
        if (qEnd >= PL) { blockedAt = -1; break; }
        // blocked at qEnd + 1: arrive later, behind the car that blocks it
        blockedAt = qEnd + 1; blocker = gb[blockedAt];
        const vl = Math.max(0, blocker ? vAt(blocker, tq[blockedAt]) : 0);
        const back = Math.max(2, blockedAt - Math.ceil((LEN + (Y ? Math.max(C.follow, Math.min(45, Y.follow * vl)) : C.follow)) / DS));
        for (let q = back; q <= PL; q++) cap[q] = Math.min(cap[q], vl);
        if (it === 2) break;
      }
      // the corridor into the plan's bounds (a gap beats the near-band smoothing)
      const qTo = blockedAt > 0 ? blockedAt - 1 : PL;
      for (let q = 2; q <= qTo; q++) {
        const g0 = gl[q * KI + ch[q]], g1 = gh[q * KI + ch[q]];
        const L0 = Math.max(lo[q], g0), H0 = Math.min(hi[q], g1);
        if (L0 <= H0) { lo[q] = L0; hi[q] = H0; } else { lo[q] = g0; hi[q] = g1; }
      }
      // held up: stay in the gap we're in past the block (not back across onto the car ahead)
      if (blockedAt > 0 && qTo >= 2) for (let q = qTo + 1; q <= PL; q++) { const g0 = gl[qTo * KI + ch[qTo]], g1 = gh[qTo * KI + ch[qTo]]; lo[q] = Math.max(lo[q], g0); hi[q] = Math.min(hi[q], g1); if (lo[q] > hi[q]) { lo[q] = g0; hi[q] = g1; } }
      // shut right in front of us: no gap to be in, so nothing kept the plan off the other lane, and the free line took it there.
      // Tuck in behind the car we're held by.
      if (T.tuck && blockedAt > 0 && qTo < 2 && blocker && blocker.vm > (T.tuck > 1 ? -0.5 : 1)) for (let q = 2; q <= PL; q++) { lo[q] = Math.max(-wq[q], Math.min(s.lateral, blocker.lat) - 0.2); hi[q] = Math.min(wq[q], Math.max(s.lateral, blocker.lat) + 0.2); }
      // Held up out in the other lane with someone coming: back to our own side to wait (unless a car is right beside us there).
      if (T.home && blockedAt > 0) {
        const m0 = s.metres, meet = agents.some((a) => a.vm < -0.5 && a.m > m0 - 2 && a.m - m0 < (speed - a.vm) * T.home), beside = agents.some((a) => a.vm > -0.5 && Math.abs(a.m - m0) < LEN + T.homeM && a.lat > s.lateral && a.lat - s.lateral < 5);
        if (meet && !beside) for (let q = 2; q <= PL; q++) { const f = Math.min(T.homeAt - mq[q], Math.max(s.lateral, pn[1]) + 0.45 * (q - 1)); if (lo[q] < f) lo[q] = f; if (hi[q] < lo[q] + 0.1) hi[q] = Math.min(wq[q], lo[q] + 0.1); }
      }
      choice = blockedAt > 0 ? 'held' : 'weave';
      // Held behind a car going our way: sit in its wake, within towLat of its line — its
      // slipstream (less drag: the throttle that holds the gap is lighter, and there's more in
      // hand to pull out and pass with when a gap opens) and our own side of the road, not
      // wherever the free line runs (it can apex across the other lane).
      if (choice === 'held' && T.towLat > 0 && blocker && blocker.vm > 3) {
        for (let q = 2; q <= PL; q++) {
          const L0 = Math.max(lo[q], blocker.lat - T.towLat), H0 = Math.min(hi[q], blocker.lat + T.towLat);
          if (L0 <= H0) { lo[q] = L0; hi[q] = H0; }
        }
      }
    } else choice = 'line';
    solvePlan(pn, C.iters);
    profile(pn, speed, choice === 'held');
  }

  let guardT = 0, gas = 0, foot = 0, hold = 0, aBs = 0, dbgV = 0, dbgA = 0, lastGear = 0, sinceShift = 9, armed = true;
  const GEARS = [3.15, 2.18, 1.57, 1.19, 0.94, 0.76]; // (the GT86's: only if the car doesn't give its own)
  const feet = createFeet(o.feet);

  return {
    // nose up against a stopped car (a wreck, or one coming that has stopped for us) with too
    // little room to steer round it: { m, lat, side (+1 = out to the left), need (m across still to go) }, or null
    get boxed() { return boxed; },
    get plan() { return { choice, pj, pn: Array.from(pn) }; },
    get dump() { return { choice, pj, blockedAt, pn: Array.from(pn).map((x) => +x.toFixed(1)), tq: Array.from(tq).map((x) => +x.toFixed(1)), vq: Array.from(vq).map((x) => Math.round(x * 3.6)), gaps: Array.from(gn).map((k, q) => Array.from({ length: k }, (_, i) => `${gl[q * KI + i].toFixed(1)}..${gh[q * KI + i].toFixed(1)}`).join(' ')) }; },
    debug: () => `${pilot.debug()} vt${Math.round(dbgV * 3.6)} aw${dbgA.toFixed(1)} ${choice}${blockedAt > 0 ? '@' + blockedAt : ''}${guardT > 0.04 ? ' WALL' : ''}${lead ? ' lead' + Math.round(lead.m - (pj * DS)) : ''}`,
    step(dt, s) {
      clock += dt;
      const m = s.metres;
      const calm = T.slideT ? slideClear(m, Math.hypot(s.vx, s.vz), s.agents ?? []) : !(s.agents ?? []).some((a) => a.m - m > -25 && a.m - m < T.calmM);
      // the road's grip (wet, snow, dirt) scales every acceleration the plan trusts
      const mu = s.mu ?? 1, tip = (s.can?.tip ?? 9) / mu, slides = tip > o.tip; // (a tall car on sticky tyres, that would sooner tip over than slide, is driven round, and within what tips it)
      Object.assign(o, calm && slides ? pushO : gripO);
      // (and so does what this car can do: a kei truck plans for less than a supercar)
      for (const k of ['aLat', 'aLo', 'aHi']) if (o[k] != null) o[k] *= mu * (s.can?.lat ?? 1) * Math.min(1, 0.97 * tip);
      o.aBrk = aBrk0 * mu * (s.can?.brk ?? 1); pilot.mu = mu;
      // (with a car to get past, everything it has: slowed for the bend halfway through a pass, it swung back onto the car beside it)
      yCalm = !!Y && calm; yPace = !!Y && !(s.agents ?? []).some((a) => a.vm > -0.5 && a.m - m > -20 && a.m - m < 90);
      aPlan = o.aBrk * o.planBrk * (1 - (1 - o.planLow) * clamp((0.8 - mu) / 0.45, 0, 1)) * (yPace ? Y.brake : 1);
      let drifts = o.drift !== false && slides;
      W = road.half - (calm && drifts && !(Y && Y.pull * (1 - Y.drift) > 0.3) ? o.driftMargin : o.margin); // (someone who hardly drifts uses the width)
      const j = Math.floor(m / DS);
      ensure(j);
      const speed = Math.hypot(s.vx, s.vz);
      const frac = m / DS - j;
      sinceRe += dt;
      if (sinceRe >= REPLAN || j - pj > 3 || j < pj) { replan(j, frac, s, speed); sinceRe = 0; }
      const qc = j - pj; // where the car is in the plan
      const at = (q) => clamp(q, 0, PL + 1);

      // target speed x m further on: the plan's profile (braking distance to every point ahead)
      const vtPlan = (x, a = aPlan * G) => {
        const qx = qc + frac + x / DS, qi = Math.floor(qx);
        let v = Infinity;
        for (let q = qi + 1; q <= PL; q++) v = Math.min(v, Math.sqrt(vq[q] * vq[q] + 2 * a * Math.max(0, (q - qx) * DS)));
        const i = clamp(qi, 0, PL + 1);
        return Math.min(v, vq[i] + (vq[at(i + 1)] - vq[i]) * (qx - qi));
      };
      // ... here and 0.1 s on: how fast the target itself is falling is the deceleration to
      // brake at (the profile's braking eases where the bend takes grip: a trail-off)
      const hAhead = Math.max(1, speed) * 0.1;
      let vt = vtPlan(0), vtN = vtPlan(hAhead);
      const lineOff = pn[at(qc)] + (pn[at(qc + 1)] - pn[at(qc)]) * frac;
      // the planned line's curvature d m ahead (+ = left)
      const curvAt = (d) => { const qq = qc + frac + d / DS, i = clamp(Math.floor(qq), 1, PL), f = clamp(qq - i, 0, 1); return kq[i] * (1 - f) + kq[at(i + 1)] * f; };
      const roadAt = (d) => { const qq = qc + frac + d / DS, i = clamp(Math.floor(qq), 1, PL), f = clamp(qq - i, 0, 1); return (kr[i - 1] + 2 * kr[i] + kr[i + 1]) / 4 * (1 - f) + (kr[i] + 2 * kr[at(i + 1)] + kr[at(i + 2)]) / 4 * f; };
      const lineKAt = (d) => (curvAt(d - 6) + 2 * curvAt(d) + curvAt(d + 6)) / 4, slideK = pilot.mix(roadAt, lineKAt); // (what a drift has to turn)
      // this tight bend, drifted or not? (someone who drifts one in three: every third)
      if (Y && calm && drifts && Y.drift < 1) {
        if (slideAt && m > slideAt.to) slideAt = null;
        if (!slideAt) for (let d = 0; d < Math.max(60, speed * 3.5); d += 4) if (Math.abs(roadAt(d)) > DRIFT.kIn * 0.8) { let e = d; while (e < 400 && Math.abs(roadAt(e)) > DRIFT.kIn * 0.8) e += 4; owed += Y.drift; slideAt = { to: m + e, go: owed >= 0.999 }; if (slideAt.go) owed -= 1; break; }
        drifts = pilot.state !== 'grip' || !!slideAt?.go;
      }
      if (calm && drifts) { vt = Math.min(vt, pilot.vCap(slideK, speed)); vtN = Math.min(vtN, pilot.vCap((d) => slideK(d + hAhead), speed)); }
      if (s.water && !o.feet?.none) { vt = Math.min(vt, s.water(0)); vtN = Math.min(vtN, s.water(hAhead)); } // (no faster into standing water than its tyres can clear it)
      aBs += (Math.max(0, (vt * vt - vtN * vtN) / (2 * hAhead)) - aBs) * Math.min(1, dt / 0.08); // (smoothed: the caps are sampled every few m)
      let aBind = aBs; // m/s²
      const lineAt = (d) => { const qq = qc + frac + d / DS, i = clamp(Math.floor(qq), 0, PL), f = clamp(qq - i, 0, 1); return [X(pn, i) * (1 - f) + X(pn, i + 1) * f, Z(pn, i) * (1 - f) + Z(pn, i + 1) * f]; };

      // Last line of defence (TORCS-style): the nearest car ahead on our planned line, at
      // its predicted position; brake for it only as hard as the gap needs.
      lead = null; boxed = null; let leadNow = false;
      let leadRoom = Infinity, creep = Infinity, turn = 0, straight = false;
      for (const a of s.agents ?? []) {
        const gap = a.m - m;
        if (gap <= 0 || gap > 120) continue;
        const closing = Math.max(1, speed - a.vm), tMeet = gap / closing;
        const qm = clamp(Math.round(qc + frac + (gap - a.vm * 0) / DS), 0, PL + 1);
        const myLat = pn[qm];
        if (Math.abs(myLat - a.lat) > T.wid + 0.25 && Math.abs(s.lateral - a.lat) > T.wid + 0.25) continue;
        if (tMeet > 4 && gap > 15) continue; // (a car just ahead counts however slowly we close)
        const still = T.swing && Math.abs(a.vm) < 0.5;
        const room = gap - LEN - (T.swing && a.vm > -4 && a.vm < 0.5 && (a.wreck || over(a)) ? T.wreckM : a.vm < -0.5 ? 2 : Y && a.vm > 0.5 ? Math.max(C.follow * 0.6, Math.min(45, Y.follow * a.vm)) : C.follow * 0.6);
        if (still && speed < 6) {
          // a stopped car the plan goes clear round: is there room left to swing out past it, to
          // the side the plan takes (no plan round it: the side with the road on it)?
          const pOff = myLat - a.lat, round = Math.abs(pOff) > T.wid + 0.25;
          const side = round ? Math.sign(pOff) : over(a) ? 1 : -1, need = T.wid + 0.25 - side * (s.lateral - a.lat);
          // (with the nose already out that way, the way it points carries it across too)
          const out = clamp(side * wrapA(s.heading - s.roadHeading), 0, 0.7), across = Math.max(swingAt(gap - LEN) * (speed > 1 ? 0.7 : 1), 0.9 * (gap - LEN) * Math.tan(out));
          // (far enough across already, whatever the plan does next: straight on past it, slowly)
          if (!round && need <= 0 && gap - LEN < 6 && side * wrapA(s.heading - s.roadHeading) > -0.15) { straight = true; creep = Math.min(creep, T.creepV); continue; }
          if (round && need <= across) { if (need > 0 && gap - LEN < 8) turn = Math.sign(pOff) * Math.min(1, 0.3 + need); creep = Math.min(creep, Math.max(T.creepV, room > 0 ? Math.sqrt(2 * C.kFollow * 1.6 * mu * G * room) : 0)); continue; }
          if (speed < 1 && (a.wreck || over(a)) && gap - LEN < 6) boxed = { m: a.m, lat: a.lat, side, need };
        }
        if (room < leadRoom) { leadRoom = room; lead = a; }
      }
      if (creep < vt) { vt = creep; aBind = Math.min(aBind, C.kFollow * mu * G); }
      if (lead) {
        const aL = C.kFollow * 1.6 * mu * G, vl = Math.max(0, lead.vm);
        const vL = leadRoom >= 0 ? vl + Math.sqrt(2 * aL * leadRoom) : vl + 1.5 * leadRoom;
        // (its curve falls at aL × closing / (vL − its speed): aL when on it)
        if (vL < vt) { leadNow = true; vt = vL; aBind = leadRoom >= 0 ? Math.min(1.5 * aL, aL * Math.max(0, speed - vl) / Math.max(0.5, vL - vl)) : aL; }
      }
      // Will it meet a wall whatever it does with the wheel? In the road's own terms (across it, and the way it travels against it): turning
      // away as hard as the tyres can from a moment on, slowing as it goes, never pointing more than a little back in.
      let danger = false;
      if (o.guard && speed > 5) {
        const a = aLatAt(speed) * G * 0.95, th0 = wrapA(Math.atan2(s.vx, s.vz) - s.roadHeading), kNow = clamp(s.yaw / speed, -0.12, 0.12), wait = speed * 0.12, far = Math.min(90, speed * 1.8), dec = 2 * 0.6 * o.aBrk * G;
        for (const w of [1, -1]) {
          let x = s.lateral, h = th0, on = 0; // (on: m along the centre line; inside a bend the road goes by faster than the car)
          for (let d = 0; d < far && !danger; d += 1.5) {
            const qq = clamp(qc + frac + on / DS, 0, PL), qi = Math.floor(qq), k = kr[qi] + (kr[qi + 1] - kr[qi]) * (qq - qi), go = (1.5 * Math.max(0, Math.cos(h))) / Math.max(0.4, 1 - k * x), v2 = Math.max(25, vq[qi] * vq[qi], speed * speed - dec * d), turn_ = d < wait ? kNow : -w * Math.min(a / v2, 0.16);
            h += turn_ * 1.5 - k * go; on += go; if (h * w < -0.15) h = -0.15 * w;
            x += Math.sin(h) * 1.5;
            if (x * w > road.half + ex[pt(pj + qi)] + 0.1 && h * w > 0.12) danger = true;
          }
          if (danger) break;
        }
      }
      guardT = danger ? guardT + dt : 0;
      blockedHold = choice === 'held' ? 1.5 : Math.max(0, blockedHold - dt);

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
      // pulling round a stopped car from close up: the wheel right over, the nose up to ~30° off
      // the road until we're far enough across, then back to the plan
      if (straight && !turn) sr = 2 * wrapA(s.roadHeading - s.heading);
      if (turn) sr = 2 * wrapA(s.roadHeading + 0.55 * turn - s.heading);
      const steer = clamp(sr / 0.6, -1, 1);

      // pedals: analogue, set each tick from the plan (they never go through the keyboard's
      // pedal shaping in index.html). The deceleration wanted is the target's own (riding its
      // braking curve) plus a light correction for being off it; drag, rolling and engine
      // braking cover the first part of it (a lift), the brake only the rest, so the brake
      // comes on hard where the curve is steep and trails off with it. Below the target, the
      // throttle is a held part pedal (an integrator learns what holds the speed) plus a
      // share of the shortfall: full only when well short (a corner exit).
      const th = s.roadHeading;
      const along = s.vx * Math.sin(th) + s.vz * Math.cos(th);
      const err = vt - along; // + = below the target
      const aCoast = o.aCoast[0] + o.aCoast[1] * along * along;
      // Someone who lifts for a bend is off the power early enough for the car to roll off that share of the speed.
      let rolling = false, most = yPace ? Y.gas : 1;
      if (yCalm && Y.lift > 0.02 && choice === 'line') {
        const a = 1 / ((1 - Y.lift) / (aPlan * G) + Y.lift / aCoast);
        rolling = along > (off ? 0.94 : 1) * Math.min(vtPlan(0, a), drifts ? pilot.vCap(slideK, speed, Math.min(a, 0.35 * mu * G), 300) : Infinity); // (off it, the foot stays off a while: no fluttering along the edge)
      }
      off = rolling;
      // ... and back on it as far round the bend as they are
      if (yCalm && Y.pick > 0.02) {
        const k = roadAt(0), K = Math.abs(k);
        if (turnIn && (K < 1 / 300 || k * turnIn.k < 0)) turnIn = null;
        if (!turnIn && K > 1 / 250) { let e = 0; while (e < 350 && Math.abs(roadAt(e)) > 1 / 300 && roadAt(e) * k > 0) e += 4; turnIn = { m0: m, m1: m + e, k }; }
        if (turnIn && (m - turnIn.m0) / (turnIn.m1 - turnIn.m0) < Y.pick && along > 0.7 * vt) most = Math.min(most, 0.42); // (at about the bend's speed; not crawling up to it)
      }
      const errB = err + o.vTol; // (the brake lets the speed sit vTol over the target: a band, not a knife edge)
      const aWant = clamp(1 - errB / 1.5, 0, 1) * aBind - o.kSpeed * errB; // m/s², + = slow down
      dbgV = vt; dbgA = aWant;
      let brake = aWant > aCoast ? clamp((aWant - aCoast) / (o.aBrk * G * (s.bite ?? 1)) * o.brakeGain, 0, o.brakeMax) : 0;
      // a correction (over the target with no braking curve to ride and no car ahead): lift for
      // it, and brake only once more than corrOver m/s over
      if (o.corrOver > 0 && !leadNow && aBind <= aCoast + 0.3 && errB > -o.corrOver) brake = 0;
      // ease the brake with cornering load and slide (the rear goes light)
      const latNow = (speed * Math.abs(s.yaw)) / G;
      brake *= clamp(1 - (latNow / (o.aLat * o.brakeFadeAt)) ** 2, o.brakeFloor, 1) * clamp(1 - (Math.abs(beta) * 57.3 - o.betaFade) / o.betaSpan, 0.2, 1);
      const wall = guardT > 0.04; if (wall) brake = 1; // (feet.js gives what the tyres have left)
      // a foot, not a switch: on in ~0.12 s, off in ~0.2 s
      brake = brake > foot ? Math.min(brake, foot + o.brakeOn * dt) : Math.max(brake, foot - o.brakeOff * dt);
      if (brake < 0.02) brake = 0;
      const L = o.feet?.none ? null : s.limits; feet.step(dt, L, s.abs);
      brake = feet.brake(brake, (leadNow && aWant > 4) || (wall && Math.abs(wrapA(vh - s.roadHeading)) > 0.6));
      foot = brake;
      const rd = Math.max(3, (s.wheelSpeeds[0] + s.wheelSpeeds[1]) / 2);
      const spin = ((s.wheelSpeeds[2] + s.wheelSpeeds[3]) / 2 - rd) / rd;
      const bDeg = Math.abs(beta) * 57.3;
      if (brake === 0 && aWant < aCoast) hold = clamp(hold + o.kHoldI * err * dt, 0, o.holdMax);
      else hold = Math.max(0, hold - dt);
      if (along < 10) { most = 1; if (along < 6) rolling = false; } // (pulling away is no matter of style)
      let want = brake > 0 || aWant >= aCoast || rolling ? 0 : clamp(hold + o.kThr * err, 0, most);
      want *= clamp(1 - (bDeg - o.slipOk) / 12, 0.1, 1) * (L ? 1 : clamp(1 - (spin - o.spinOk) / 0.12, 0.15, 1));
      want = feet.gas(want);
      // squeezed on (traction out of a bend), eased off; straight off for the brake
      gas = want > gas ? Math.min(want, gas + o.gasOn * dt) : Math.max(want, gas - o.gasOff * dt);
      if (L) gas = feet.gas(gas); // (a wheel gone: the foot comes off at once)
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
      // Stopping: hold it on the handbrake rather than the pedal (held at a standstill, the
      // automatic would take the brake as asking for reverse).
      // (and pulling round a stopped car, the wheel goes over first, then the car rolls: setting
      // off with it still turning used up the room without getting across)
      if (turn && speed < 1 && Math.abs(steer * 0.6 - (s.steer ?? steer * 0.6)) > 0.2) return { throttle: 0, brake: 0, steer, handbrake: 1, direct: true };
      if (speed < 1.5 && brake > 0.05) return { throttle: 0, brake: 0, steer, handbrake: 1, direct: true };
      // Clear road and a bend worth it: the drift pilot takes the wheel (driftpilot.js).
      if (drifts && (!wall || Math.abs(beta) > o.guardB)) {
        const d = pilot.step(dt, { s, speed, beta, vh, lineHead, latErr: astray, curvAt: roadAt, lineK: lineKAt, vt, lineAt, lat: s.lateral, half: wq[at(qc)], latV: s.vx * wnx[at(qc)] + s.vz * wnz[at(qc)], calm: calm && (T.slideT ? choice !== 'held' : choice === 'line'), lock: 0.6 });
        if (d) {
          if (!d.handbrake) { d.throttle = feet.slide(d.throttle); d.brake = feet.brake(d.brake); }
          if (L) gas = d.handbrake ? 0 : d.throttle; // (handing back, the foot comes off from where it is: a dropped throttle snaps the tail round)
          return d;
        }
      }
      return { throttle: thr, brake, steer, handbrake: 0, direct: true };
    },
  };
}
