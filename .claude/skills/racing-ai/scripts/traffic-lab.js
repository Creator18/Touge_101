// Traffic lab for the auto driver (src/driving/autodrive.js): headless runs of the real car
// physics on the real road against scripted traffic, scored on speed AND safety.
// Never touches the car on screen (an off-scene copy of the car, its own driver).
//
// In the browser pane, with a drive loaded (the road exists once you're driving):
//   const L = await import('/.claude/skills/racing-ai/scripts/traffic-lab.js');
//   await L.suite();            // every scenario × 3 stretches of road; L.table() prints it
//   await L.run({ scenario: 'oncoming', from: 3000, seconds: 60, trace: true })
//
// Traffic behaves like world/traffic.js: lanes at ±2.2 m (+ = left lane = our way), cruise
// 42–60 km/h our way and 50–72 coming, slows for bends (2.6 m/s² across) and for whatever
// is in its lane ahead within 90 m, the player included (so a car coming at you stops if
// you sit in its lane), wrecks stand still. Contacts are not simulated as physics: they're
// counted (road-frame box overlap, 4.4 × 1.85 m) and the run goes on through them.

import { wake, CAR } from '/src/driving/draft.js';
import { SEASONAL, buildSpec } from '/src/driving/specs.js';
import { createDriver } from '/src/driving/drive.js';
import { loadCar } from '/src/cars/cars.js';
import { createDriftScore } from '/src/driving/drift.js';
import { createWorld, setClimate } from '/src/world/world.js';

// The lab's own road, from a fixed seed (not the one on screen, which changes with N and
// between sessions), so numbers compare from one day to the next. road: 'screen' uses
// the on-screen road instead.
export const LAB_ROAD = 7;
const roads = {};
const roadFor = (seed) => (seed === 'screen' ? window.__dev?.course?.() : (roads[seed] ??= createWorld(seed, { style: 'coast' })));

export const addRoad = (name, course) => { roads[name] = course; }; // (bend-lab.js)

const LANE = 2.2, LEN = 4.4, WID = 1.85, LAT_A = 2.6, BRAKE_A = 3.5;
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Scenarios: agents relative to the start (m0). { m, lane (+1 our way / -1 coming), kmh, wreck }
export const SCENARIOS = {
  open: { desc: 'no traffic (the pace reference)', agents: () => [] },
  slow: { desc: 'one slow car ahead in our lane', agents: () => [{ m: 120, lane: 1, kmh: 45 }] },
  convoy: { desc: 'three slow cars nose to tail', agents: () => [{ m: 120, lane: 1, kmh: 45 }, { m: 150, lane: 1, kmh: 45 }, { m: 180, lane: 1, kmh: 45 }] },
  oncoming: { desc: 'slow car ahead with a stream coming the other way', agents: () => [{ m: 110, lane: 1, kmh: 45 }, ...[260, 420, 560, 760, 1000, 1150].map((m) => ({ m, lane: -1, kmh: 62 }))] },
  wreck: { desc: 'a stopped car in our lane', agents: () => [{ m: 300, lane: 1, kmh: 0, wreck: true }] },
  wreckOncoming: { desc: 'a stopped car in our lane, cars coming the other way', agents: () => [{ m: 300, lane: 1, kmh: 0, wreck: true }, ...[380, 520, 700].map((m) => ({ m, lane: -1, kmh: 60 }))] },
  blocked: { desc: 'slow car ahead, wreck in the other lane beside it later', agents: () => [{ m: 120, lane: 1, kmh: 40 }, { m: 420, lane: -1, kmh: 0, wreck: true }] },
  // A quick car ahead (a rival's pace, not traffic's: 120 km/h, 7 m/s² across in bends), slipstream
  // on (as everywhere: index.html feeds s.draft from traffic, race.js's formula). With the
  // stream coming the other way the pass waits: tow (towS = s in its wake), then pass.
  tow: { desc: 'quick car ahead in our lane, slipstream on', draft: true, agents: () => [{ m: 40, lane: 1, kmh: 120, latA: 7 }] },
  towOncoming: { desc: 'quick car ahead, a dense stream coming the other way, slipstream on', draft: true, agents: () => [{ m: 40, lane: 1, kmh: 120, latA: 7 }, ...[...Array(10)].map((_, i) => ({ m: 250 + i * 150, lane: -1, kmh: 62 }))] },
  queue: { extra: true, desc: 'a slow car ahead and an unbroken stream coming (style-lab.js: how close it follows; not in suite())', agents: () => [{ m: 60, lane: 1, kmh: 50 }, ...[...Array(60)].map((_, i) => ({ m: 130 + i * 28, lane: -1, kmh: 55 }))] },
  medium: { desc: 'game-like medium traffic (seeded): 6 cars max, one every 4.5 s, 55 % coming', random: { max: 6, every: 4.5 } },
  high: { desc: 'game-like high traffic (seeded): 10 cars max, one every 2 s', random: { max: 10, every: 2 } },
};

let carCache = null;
const results = [];

export async function run({ scenario = 'slow', from = 0, seconds = 60, seed = 1, carId = 'toyota-gt86', trace = false, autodrive = '/src/driving/autodrive.js', opts = {}, dumpAt = null, road = LAB_ROAD, grip = 1, wet = 0, snow = 0, fresh = 0, ice = 0, air = snow || ice ? -4 : 15, winter = false, wind = 0, draft, watch = null, parts = null } = {}) {
  const course = roadFor(road);
  if (!course) throw new Error('no road: drive first for road \'screen\'');
  const { createAutoDrive } = await import(autodrive + (autodrive.includes('?') ? '' : `?lab=${Date.now()}`));
  carCache ??= {};
  const car = (carCache[carId] ??= await loadCar(carId));
  SEASONAL.winter = winter; const spec = ((car.userData.labSpecs ??= {})[winter + JSON.stringify(parts)] ??= buildSpec(carId, { ...car.userData.config, ...parts })); // (parts: garage parts, { engine: 'e2', tyreGrade: 'slick', … })
  car.userData.spec = globalThis.__labSpec ? { ...spec, ...__labSpec } : spec; // (figures changed for one run, as the handling lab)
  const driver = createDriver(car);
  // Dry grip: the tyres' grip is global and follows the live weather and season (rain, snow,
  // winter cold take it down to 0.55), which would change the numbers with the clock. The run
  // below is synchronous, so the game can't set it back mid-run; its climate does next frame.
  setClimate({ grip: wet ? 1 - 0.26 * (1 - Math.exp(-4 * wet)) : grip, wet, rain: wet, air, road: air + 2, snow: snow || ice ? 1 : 0, roadSnow: snow, fresh, ice, wind: { x: wind, z: 0, gust: wind / 7 } }); // (wind: m/s on the open road, gusting)
  // (wet: 0-1, falling steadily; snow: 0-0.85 lying on the road; ice: the black ice's sheets; winter: on winter tyres)
  const world = course.forCar();
  driver.setWorld(world);
  const at = (m, lat) => course.at(m, lat);
  const place = (m, lat = LANE * 0.8) => { const p = at(m, lat); driver.setStart({ x: p.x, z: p.z, heading: p.heading }); driver.reset(); };
  place(from);
  driver.setAuto(true);
  const sc = SCENARIOS[scenario];
  const rnd = mulberry(seed * 7919 + Math.round(from));
  const mk = (a) => ({ m: from + a.m, lat: a.lane * LANE + (a.wreck ? 0 : (rnd() - 0.5) * 0.35), lane: a.lane, cruise: a.kmh / 3.6, v: a.kmh / 3.6 * (a.wreck ? 0 : 0.9), wreck: !!a.wreck, latA: a.latA ?? LAT_A, id: Math.random() });
  const drafting = draft ?? true; // (the game feeds s.draft from traffic in free roam: index.html, race.js's rule)
  const agents = (sc.agents ? sc.agents() : []).map(mk);
  let spawnT = 0;
  const me = { m: from, lat: LANE * 0.8 };
  const traffic = { get agents() { return agents.map((a) => ({ m: a.m, lat: a.lat, vm: a.v * a.lane, wreck: a.wreck, id: a.id })); } };
  const ad = createAutoDrive({ course, car, driver, traffic, ...opts });

  const bend = (m) => Math.abs(wrapA(at(m + 8, 0).heading - at(m - 8, 0).heading)) / 16;
  const S = { scenario, from, seed, seconds, m: 0, avgKmh: 0, topKmh: 0, contacts: 0, worstHitKmh: 0, nearMiss: 0, minClear: 99, minTTC: 99, stops: 0, stoppedS: 0, driftS: 0, spinS: 0, reverseS: 0, resets: 0, barrierS: 0, heldS: 0, passes: 0, passR: [], oncomingLaneS: 0, towS: 0, thrTV: 0, brkTV: 0, thrCycles: 0, brkStabs: 0, partThr: 0, partBrk: 0, log: [] };
  // pedal smoothness: total travel per s, throttle on/off cycles (off the brake), brake
  // applications shorter than 0.4 s, and the share of pedal-on time at a part pedal (0.05–0.95)
  const PD = { thr: 0, brk: 0, thrOn: false, brkT: -1, thrOnS: 0, thrPartS: 0, brkOnS: 0, brkPartS: 0 };
  const touching = new Set(), near = new Set(), behindOf = new Map();
  // Drift, as the game scores it (driving/drift.js), and per corner (radius < 90 m over
  // 20 m of road): was it taken in a scoring drift?
  const score = createDriftScore(), D = { pts: 0, drifts: 0, lost: 0, scoringS: 0, angSum: 0, peaks: [], maxMult: 1, corners: 0, cornersDrifted: 0, longest: 0 };
  let corner = null, runS = 0;
  // drift pilot episodes (entry → back to grip): what happened in each
  const eps = []; let ep = null;
  const radius = (m) => 1 / Math.max(1e-5, bend(m));
  const dt = 1 / 60;
  let t = 0, sumV = 0, stopT = 0;
  while (t < seconds) {
    // --- traffic (world/traffic.js rules)
    const s = driver.state, p = car.position;
    me.m = world.metresAt(p.x, p.z);
    { const c = at(me.m, 0); me.lat = (p.x - c.x) * Math.cos(c.heading) - (p.z - c.z) * Math.sin(c.heading); }
    const c0 = at(me.m, 0), myVm = s.vel.x * Math.sin(c0.heading) + s.vel.y * Math.cos(c0.heading);
    if (sc.random) {
      spawnT -= dt;
      if (spawnT <= 0 && agents.length < sc.random.max) {
        spawnT = sc.random.every * (0.6 + rnd() * 0.8);
        const oncoming = rnd() < 0.55, lane = oncoming ? -1 : 1, m = me.m + 320 + rnd() * 160;
        if (!agents.some((a) => a.lane === lane && Math.abs(a.m - m) < 60)) agents.push(mk({ m: m - from, lane, kmh: oncoming ? 50 + rnd() * 22 : 42 + rnd() * 18 }));
      }
    }
    for (let i = agents.length - 1; i >= 0; i--) {
      const a = agents[i];
      if (a.m < me.m - 160 || a.m > me.m + 720) { agents.splice(i, 1); continue; }
      if (a.wreck) continue;
      let want = a.cruise;
      for (let d = 0; d <= 70; d += 10) { const vb = Math.sqrt(a.latA / Math.max(bend(a.m + a.lane * d), 1e-4)); want = Math.min(want, Math.sqrt(vb * vb + 2 * BRAKE_A * d)); }
      let gap = Infinity, theirV = 0;
      const consider = (m, lat, v, len) => { const ahead = (m - a.m) * a.lane; if (ahead <= 0 || ahead > 90 || Math.abs(lat - a.lat) > 1.9) return; const g = ahead - len; if (g < gap) { gap = g; theirV = v; } };
      for (const o of agents) if (o !== a) consider(o.m, o.lat, o.wreck ? 0 : o.v * (o.lane === a.lane ? 1 : -1), LEN);
      consider(me.m, me.lat, myVm * a.lane, LEN);
      if (gap < Infinity) { const safe = 7 + a.v * 1.2; want = Math.min(want, Math.max(0, Math.max(0, theirV) + (gap - safe) * 0.6)); if (gap < 4) want = 0; }
      a.v += Math.max(-6 * dt, Math.min(2 * dt, want - a.v));
      a.m += a.v * a.lane * dt;
    }
    // slipstream (race/race.js): within 30 m behind a car going our way, overlapping it sideways
    if (drafting) {
      let want = 0;
      for (const a of agents) { const ahead = a.m - me.m, side = Math.abs(a.lat - me.lat); if (a.lane > 0 && ahead > 3 && s.vel.length() > 15) want = Math.max(want, wake(ahead - CAR, side, ahead)); }
      s.draft += (want - s.draft) * Math.min(1, dt / 0.25);
      if (s.draft > 0.25) S.towS += dt;
    }
    // --- the auto driver
    const inp = ad.step(dt);
    {
      const th = +inp.throttle || 0, br = +inp.brake || 0;
      S.thrTV += Math.abs(th - PD.thr); S.brkTV += Math.abs(br - PD.brk);
      if (br < 0.02) { const on = th > 0.05; if (on && !PD.thrOn) S.thrCycles++; PD.thrOn = on; if (on) { PD.thrOnS += dt; if (th < 0.95) PD.thrPartS += dt; } }
      if (br > 0.02) { if (PD.brkT < 0) PD.brkT = 0; PD.brkT += dt; PD.brkOnS += dt; if (br < 0.95) PD.brkPartS += dt; }
      else if (PD.brkT >= 0) { if (PD.brkT < 0.4) S.brkStabs++; PD.brkT = -1; }
      PD.thr = th; PD.brk = br;
    }
    if (dumpAt != null && Math.abs(t - dumpAt) < dt / 2) S.dump = { ...ad.dump, me: { m: +(me.m - from).toFixed(1), lat: +me.lat.toFixed(2), kmh: Math.round(driver.state.vel.length() * 3.6) }, agents: agents.map((a) => ({ dm: +(a.m - me.m).toFixed(1), lat: +a.lat.toFixed(2), kmh: Math.round(a.v * a.lane * 3.6) })) };
    driver.update(dt, inp);
    t += dt;
    watch?.(dt, { s, input: inp, metres: me.m, lat: me.lat, course, agents: traffic.agents, can: driver.can, mu: grip }); // (style-lab.js)
    // --- score
    const v = s.vel.length();
    sumV += v * dt; S.topKmh = Math.max(S.topKmh, v * 3.6);
    if (s.gear < 0) S.reverseS += dt;
    { const b = Math.abs(Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed)))) * 57.3; if (v > 12 && b > 10 && b < 50) S.driftS += dt; if (v > 5 && b > 60) S.spinS += dt; }
    if (s.hit > 0) S.barrierS += dt;
    if (me.lat < -0.5) S.oncomingLaneS += dt;
    if (v < 1.5 && t > 3) { stopT += dt; S.stoppedS += dt; if (stopT > 0.5 && stopT - dt <= 0.5) S.stops++; } else stopT = 0; // (not the standing start)
    let held = false;
    for (const a of agents) {
      const dm = a.m - me.m, dl = a.lat - me.lat;
      const clear = Math.max(Math.abs(dm) - LEN, Math.abs(dl) - WID);
      if (Math.abs(dm) < 40) S.minClear = Math.min(S.minClear, clear);
      const vRel = a.v * a.lane - myVm;
      if (Math.abs(dl) < WID + 0.2 && dm > 0 && vRel < -0.5) S.minTTC = Math.min(S.minTTC, (dm - LEN) / -vRel);
      if (clear < 0) { if (!touching.has(a) && !(a.lastTouch > t - 1)) { touching.add(a); S.contacts++; S.worstHitKmh = Math.max(S.worstHitKmh, Math.hypot(vRel, 0) * 3.6); if (trace) S.log.push(`${t.toFixed(1)}s CONTACT ${a.wreck ? 'wreck' : a.lane > 0 ? 'ahead' : 'oncoming'} at ${Math.round(Math.abs(vRel) * 3.6)} km/h`); } }
      else if (touching.has(a)) { touching.delete(a); a.lastTouch = t; } // (one scrape is one contact)
      if (clear >= 0 && clear < 0.4) { if (!near.has(a)) { near.add(a); S.nearMiss++; } } else if (clear >= 0.6) near.delete(a);
      if (a.lane > 0 && dm > 0 && dm < 25 && Math.abs(dl) < WID + 0.4 && v < a.v + 3) held = true;
      // a pass: one of ours (our way) that was ahead is now behind
      if (a.lane > 0 && behindOf.get(a) !== 'passed') { const now = dm < -LEN; if (behindOf.get(a) === false && now) { S.passes++; S.passR.push(Math.round(Math.min(radius(me.m), radius(me.m - 20), radius(me.m - 40)))); behindOf.set(a, 'passed'); } else behindOf.set(a, now); }
    }
    if (held) S.heldS += dt;
    {
      const st = (ad.debug?.() ?? '').match(/^(grip|entry|hold|exit|recover)/)?.[1] ?? 'grip';
      const bAbs = Math.abs(Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed)))) * 57.3;
      if (st !== 'grip' && !ep) ep = { m: Math.round(me.m - from), kmh: Math.round(v * 3.6), R: Math.round(1 / Math.max(1e-4, Math.max(bend(me.m + 20), bend(me.m + 40)))), t: 0, hold: 0, bMax: 0, bSum: 0, hits: 0, rec: 0, lat: [] };
      if (ep) {
        ep.t += dt; ep.bMax = Math.max(ep.bMax, bAbs);
        if (st === 'hold') { ep.hold += dt; ep.bSum += bAbs * dt; }
        if (s.hit > 0) ep.hits += dt; if (st === 'recover') ep.rec += dt;
        if (st === 'grip') { eps.push(`@${ep.m}m R${ep.R} in${ep.kmh} out${Math.round(v * 3.6)} hold${ep.hold.toFixed(1)}s β${Math.round(ep.bSum / Math.max(1e-3, ep.hold))}/${Math.round(ep.bMax)}${ep.hits ? ' HIT' + ep.hits.toFixed(1) : ''}${ep.rec ? ' REC' : ''}`); ep = null; }
      }
    }
    {
      const live0 = score.live;
      for (const e of score.update(dt, s, { contact: touching.size ? 1 : 0 })) {
        if (e.type === 'bank') { D.drifts++; D.peaks.push(e.peak); D.longest = Math.max(D.longest, runS); runS = 0; }
        else if (e.type === 'crash' || e.type === 'spin') { D.lost++; D[e.type] = (D[e.type] || 0) + 1; runS = 0; if (trace) S.log.push(`${t.toFixed(1)}s LOST ${e.type} ${Math.round(me.m - from)}m`); }
        else if (e.type === 'mult' || e.type === 'link') D.maxMult = Math.max(D.maxMult, e.mult);
      }
      const scoringNow = score.live > live0;
      if (scoringNow) { D.scoringS += dt; runS += dt; D.angSum += Math.atan2(Math.abs(s.slip), Math.max(0.5, Math.abs(s.speed))) * 57.3 * dt; }
      const inCorner = radius(me.m) < 90;
      if (inCorner && !corner) corner = { from: me.m, drifted: 0 };
      if (corner) { if (scoringNow) corner.drifted += dt; if (!inCorner && me.m - corner.from > 20) { D.corners++; if (corner.drifted > 0.6) D.cornersDrifted++; corner = null; } else if (!inCorner) corner = null; }
    }
    if (trace && Math.round(t * 60) % Math.round((trace === true ? 0.5 : trace) * 60) === 0) S.log.push(`${t.toFixed(1)}s ${Math.round(me.m - from)}m ${Math.round(v * 3.6)}km/h lat${me.lat.toFixed(1)} β${(Math.atan2(s.slip, Math.max(0.5, Math.abs(s.speed))) * 57.3).toFixed(0)} r${s.yaw.toFixed(2)} st${(+inp.steer).toFixed(2)}/${(s.steer * 57.3).toFixed(0)}° g${s.gear} thr${(+inp.throttle).toFixed(2)} br${(+inp.brake).toFixed(2)}${inp.handbrake ? ' HB' : ''}${s.hit > 0 ? ' HIT' : ''} rw${(s.rearWork ?? 0).toFixed(1)}${ad.debug ? ' ' + ad.debug() : ''}`);
  }
  D.pts = Math.round(score.total + score.live);
  Object.assign(S, { driftPts: D.pts, drifts: D.drifts, lost: D.lost, lostCrash: D.crash || 0, lostSpin: D.spin || 0, scoringS: +D.scoringS.toFixed(1), driftAngle: Math.round(D.angSum / Math.max(1e-3, D.scoringS)), peakAngle: D.peaks.length ? Math.round(D.peaks.reduce((a, b) => a + b, 0) / D.peaks.length) : 0, longestS: +Math.max(D.longest, runS).toFixed(1), maxMult: D.maxMult, corners: D.corners, cornersDrifted: D.cornersDrifted });
  S.m = Math.round(me.m - from); S.avgKmh = Math.round((sumV / t) * 3.6); S.topKmh = Math.round(S.topKmh); S.resets = ad.unsticks; // (auto drive can't reset the car: these are times it backed out)
  for (const k of ['driftS', 'spinS', 'minClear', 'minTTC', 'stoppedS', 'reverseS', 'barrierS', 'heldS', 'oncomingLaneS', 'worstHitKmh']) S[k] = +S[k].toFixed(k === 'minClear' ? 2 : 1);
  S.thrTV = +(S.thrTV / t).toFixed(2); S.brkTV = +(S.brkTV / t).toFixed(2);
  S.partThr = Math.round(100 * PD.thrPartS / Math.max(1e-3, PD.thrOnS)); S.partBrk = Math.round(100 * PD.brkPartS / Math.max(1e-3, PD.brkOnS));
  S.towS = +S.towS.toFixed(1);
  S.episodes = eps;
  if (!trace) delete S.log;
  return S;
}

// Every scenario on three stretches (different bends), one line each.
// Random-traffic scenarios run once per seed too (they're chaotic: one run proves little).
export async function suite({ froms = [0, 3000, 6000], scenarios = Object.keys(SCENARIOS).filter((k) => !SCENARIOS[k].extra), seconds = 60, seeds = [1, 2, 3], autodrive, opts, road, grip, draft } = {}) {
  results.length = 0;
  for (const scenario of scenarios) for (const from of froms) for (const seed of SCENARIOS[scenario].random ? seeds : [1]) results.push(await run({ scenario, from, seconds, seed, autodrive, opts, road, grip, draft }));
  return table();
}

// Drift test: no traffic, six stretches of road. Pro bar: most corners taken in a scoring
// drift, long held drifts at a real angle, nothing lost to spins or barriers.
export async function driftSuite({ froms = [0, 1500, 3000, 4500, 6000, 7500], seconds = 60, carId, opts, scenario = 'open', road, grip, autodrive } = {}) {
  const rows = [];
  for (const from of froms) rows.push(await run({ scenario, from, seconds, carId, opts, road, grip, autodrive }));
  return driftTable(rows);
}
export function driftTable(rows) {
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0), avg = (k) => sum(k) / rows.length;
  return `corners drifted ${sum('cornersDrifted')}/${sum('corners')} · pts ${Math.round(avg('driftPts'))}/run · scoring ${avg('scoringS').toFixed(1)} s/run · drifts ${sum('drifts')} · lost ${sum('lost')} (crash ${sum('lostCrash')}, spin ${sum('lostSpin')}) · angle ${Math.round(avg('driftAngle'))}° (peak ${Math.round(avg('peakAngle'))}°) · longest ${Math.max(...rows.map((r) => r.longestS))} s · mult ×${Math.max(...rows.map((r) => r.maxMult))} · ${Math.round(avg('avgKmh'))} km/h · barrier ${sum('barrierS').toFixed(1)} s · spin ${sum('spinS').toFixed(1)} s · resets ${sum('resets')} · pedals thr ${avg('thrTV').toFixed(2)}/s brk ${avg('brkTV').toFixed(2)}/s cycles ${sum('thrCycles')} stabs ${sum('brkStabs')}`;
}

// Per scenario: averaged pace and summed safety. Pass bar: 0 contacts, 0 reverse, 0 resets,
// no stop longer than a moment when there was room, pace near 'open' where traffic allows.
export function table(rows = results) {
  const by = {};
  for (const r of rows) (by[r.scenario] ??= []).push(r);
  const sum = (a, k) => a.reduce((x, r) => x + r[k], 0);
  return Object.entries(by).map(([k, a]) => `${k.padEnd(14)} avg ${Math.round(sum(a, 'avgKmh') / a.length)} km/h · contacts ${sum(a, 'contacts')} (worst ${Math.max(...a.map((r) => r.worstHitKmh))} km/h) · near ${sum(a, 'nearMiss')} · minClear ${Math.min(...a.map((r) => r.minClear)).toFixed(2)} m · minTTC ${Math.min(...a.map((r) => r.minTTC)).toFixed(1)} s · stops ${sum(a, 'stops')} (${sum(a, 'stoppedS').toFixed(1)} s) · reverse ${sum(a, 'reverseS').toFixed(1)} s · resets ${sum(a, 'resets')} · held ${sum(a, 'heldS').toFixed(1)} s · passes ${sum(a, 'passes')} (in bends ${a.reduce((x, r) => x + r.passR.filter((R) => R < 150).length, 0)}) · barrier ${sum(a, 'barrierS').toFixed(1)} s · drift ${sum(a, 'driftS').toFixed(1)} s · spin ${sum(a, 'spinS').toFixed(1)} s · pedals: thr ${(sum(a, 'thrTV') / a.length).toFixed(2)}/s brk ${(sum(a, 'brkTV') / a.length).toFixed(2)}/s, cycles ${sum(a, 'thrCycles')}, stabs ${sum(a, 'brkStabs')}, part thr ${Math.round(sum(a, 'partThr') / a.length)}% brk ${Math.round(sum(a, 'partBrk') / a.length)}%${sum(a, 'towS') ? ` · tow ${sum(a, 'towS').toFixed(1)} s` : ''}`).join('\n');
}
