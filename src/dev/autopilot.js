// Dev/test driver. Only ever gives pedal + steering inputs (no forces, no yaw): any
// slide or spin is the physics answering those inputs.
//
// From the browser console:
//   const ap = await import('./src/dev/autopilot.js'); ap.install(viewer);
//   __sim({ aLat: 0.95 })   -> runs a lap instantly on the real car, returns stats
//   __drive({ aLat: 0.95 }) -> drives a lap on screen
//
// There is no drift mode: the driver brakes late, trail-brakes into corners, lifts,
// and answers whatever slip the car produces (countersteer, less throttle). How much
// the car slides is up to the physics and how hard it's pushed (aLat, aBrk).

import { SPEC as BASE } from '../driving/drive.js';

export function install(V) {
  const T = V.track, d = V.driver, s = d.state;
  const DS = 2, NS = Math.round(T.length / DS), L = NS * DS, G = 9.81;
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const path = Array.from({ length: NS }, (_, i) => T.at(i * DS, 0));
  const raw = path.map((_, i) => wrapA(path[(i + 1) % NS].heading - path[(i - 1 + NS) % NS].heading) / (2 * DS));
  const K = raw.map((_, i) => { let a = 0; for (let j = -2; j <= 2; j++) a += raw[(i + j + NS) % NS]; return a / 5; });
  const ahead = (from, to) => (to - from + NS) % NS;

  function cornersOf(maxR) {
    const out = [];
    for (let i = 0; i < NS; i++) {
      if (Math.abs(K[i]) < 1 / maxR || Math.abs(K[(i - 1 + NS) % NS]) >= 1 / maxR) continue;
      const sign = Math.sign(K[i]);
      let b = i, apex = i;
      while (Math.abs(K[(b + 1) % NS]) >= 1 / maxR && Math.sign(K[(b + 1) % NS]) === sign) { b = (b + 1) % NS; if (Math.abs(K[b]) > Math.abs(K[apex])) apex = b; }
      out.push({ a: i, b, apex, sign, R: 1 / Math.abs(K[apex]) });
    }
    return out;
  }

  function makeCtl(opt = {}) {
    const o = { aLat: 0.9, aBrk: 0.85, brakeGain: 0.35, slipOk: 4, driftR: 40, tc: false, abs: false, laps: 1, name: 'AUTOPILOT', gearbox: 'auto', trail: 0.15, trailBrake: 0, gasBase: 0.25, gasRate: 2.5, cs: 1, ...opt };
    // Driving style: gasBase/gasRate = how hard and how fast the throttle goes on out of
    // a corner; cs = how much of the slip angle it countersteers (1 = all of it, at once).
    const corners = cornersOf(o.driftR); // only for the report
    const inCorner = new Int16Array(NS).fill(-1);
    corners.forEach((c, n) => { for (let i = c.a; ; i = (i + 1) % NS) { inCorner[i] = n; if (i === c.b) break; } });
    // Speed profile: grip limit everywhere, slide limit through drift corners, then braking.
    const v = K.map((k, i) => Math.min(85, Math.sqrt((o.aLat * G) / Math.max(Math.abs(k), 1e-4))));
    for (let pass = 0; pass < 4; pass++) for (let i = NS - 1; i >= 0; i--) {
      const n = (i + 1) % NS, lat = (v[n] * v[n] * Math.abs(K[n])) / (o.aLat * G);
      v[i] = Math.min(v[i], Math.sqrt(v[n] * v[n] + 2 * o.aBrk * G * Math.max(o.trail, Math.sqrt(Math.max(0, 1 - lat * lat))) * DS));
    }
    if (s.tc !== o.tc) d.toggleTC();
    if (s.abs !== o.abs) d.toggleABS();
    d.reset();
    let idx = 0, travelled = 0, t = 0, total = 0, gas = 0, lapHits = 0, top = 0;
    const res = { opt: o, log: [], laps: [], corners: corners.map((c) => ({ at: c.a * DS, R: Math.round(c.R), dir: c.sign > 0 ? 'L' : 'R', entryKmh: 0, maxBeta: 0, minKmh: 999, hits: 0, trailBrake: 0, trailM: 0 })), trail: { m: 0, peak: 0, peakG: 0 }, slide: { max: 0, m5: 0, m10: 0 }, done: false };
    let phase = 'grip';
    // Manual gearbox (gearbox: 'heeltoe' or 'noblip'): the driver picks gears itself.
    // rpm per m/s of rear-wheel speed per unit gear ratio, learned while the clutch is in.
    const SPEC = d.spec ?? BASE;
    let kCal = (SPEC.finalDrive * 60) / (2 * Math.PI * 0.34), manual = false, sinceShift = 9, shiftDir = 0, shiftInfo = null;
    res.shifts = [];

    function step(dt) {
      dt = Math.min(dt, 1 / 20);
      const p = V.driveCar.position;
      let best = Infinity, bi = idx;
      for (let j = -3; j < 25; j++) { const k = (idx + j + NS) % NS; const dd = (path[k].x - p.x) ** 2 + (path[k].z - p.z) ** 2; if (dd < best) { best = dd; bi = k; } }
      const st = ahead(idx, bi);
      if (st < NS / 2) { travelled += st * DS; idx = bi; }
      const speed = s.vel.length();
      const beta = speed > 2 ? Math.atan2(s.slip, Math.max(0.5, s.speed)) : 0;
      const bDeg = Math.abs(beta) * 57.3;
      const look = (idx + 1 + Math.round((speed * 0.12) / DS)) % NS;
      const ref = path[look], here = path[idx];
      let lane = 0;
      const off = (p.x - here.x) * Math.cos(here.heading) - (p.z - here.z) * Math.sin(here.heading);
      const vh = speed > 2 ? Math.atan2(s.vel.x, s.vel.y) : s.heading;
      // Velocity-heading tracking + countersteer by the slip angle (holds a slide).
      const track = (cs = 1) => wrapA(ref.heading - vh) + Math.atan(2.74 * K[look]) - Math.atan((1.2 * (off - lane)) / (speed + 2)) + beta * cs;
      const road = Math.max(3, (s.wheelSpeeds[0] + s.wheelSpeeds[1]) / 2);
      const spin = ((s.wheelSpeeds[2] + s.wheelSpeeds[3]) / 2 - road) / road;
      // Speed that counts is along the road, not the speed in whatever direction the
      // car happens to be going (in a slide much of it is sideways).
      const tx = Math.sin(here.heading), tz = Math.cos(here.heading);
      const along = s.vel.x * tx + s.vel.y * tz;
      const vt = v[(idx + 2) % NS], err = vt - along;

      // One continuous technique, no modes. Brake late and keep some brake on into the
      // corner (the friction-circle profile above), so the nose is loaded and the rear
      // light as it turns in; off the throttle; then the slip angle is whatever the car
      // does, and the driver answers it: countersteer by the slip angle, and squeeze
      // the throttle on less the more the rear is sliding or spinning.
      const steerRad = track(o.cs);
      let brake = err < -0.6 ? Math.min(1, -err * o.brakeGain) : 0;
      // Trail braking (trailBrake > 0): aim at the slowest point ahead (the apex) and
      // brake for what the car won't shed by itself (drag, the tyres scrubbing), then
      // keep the brake on into the turn, easing it off as the car takes on cornering
      // load, so it's off by the apex.
      const latNow = (speed * Math.abs(s.yaw)) / G; // cornering load, g
      if (o.trailBrake > 0) {
        let vMin = Infinity, dMin = 0;
        for (let j = 1; j < 70; j++) { const k = (idx + j) % NS; if (v[k] < vMin) { vMin = v[k]; dMin = j * DS; } }
        if (along > vMin + 0.5 && dMin > 1) {
          const aReq = (along * along - vMin * vMin) / (2 * dMin);
          const fade = clamp(1 - (latNow / (o.aLat * 1.1)) ** 2, 0, 1);
          brake = Math.max(brake, clamp(((aReq - 0.22 * G) / (o.aBrk * G)) * o.trailBrake, 0, 1) * fade);
        }
      }
      let want = err > 0 ? Math.min(1, o.gasBase + err * 0.35) : 0;
      want *= clamp(1 - (bDeg - o.slipOk) / 14, 0.1, 1) * clamp(1 - (spin - 0.06) / 0.12, 0.15, 1);
      if (brake > 0.05 && latNow > 0.5) { res.trail.m += speed * dt; res.trail.peak = Math.max(res.trail.peak, +brake.toFixed(2)); res.trail.peakG = Math.max(res.trail.peakG, +latNow.toFixed(2)); }
      res.slide.max = Math.max(res.slide.max, Math.round(bDeg));
      if (bDeg > 5) res.slide.m5 += speed * dt;
      if (bDeg > 10) res.slide.m10 += speed * dt;
      const cn = inCorner[idx];
      if (cn >= 0) { const r = res.corners[cn]; if (!r.entryKmh) r.entryKmh = Math.round(speed * 3.6); r.maxBeta = Math.max(r.maxBeta, Math.round(bDeg)); r.minKmh = Math.min(r.minKmh, Math.round(speed * 3.6));
        // Trail braking: brake still on while the car is already turning hard.
        if (brake > 0.03 && latNow > 0.4) { r.trailBrake = Math.max(r.trailBrake, +brake.toFixed(2)); r.trailM += speed * dt; } }
      phase = bDeg > 6 ? 'slide' : brake > 0 ? 'brake' : gas > 0.05 ? 'power' : 'lift';
      gas = Math.min(want, gas + o.gasRate * dt);
      if (want < gas) gas = want;
      const steer = clamp(steerRad / 0.6, -1, 1);

      // ---- Gears ----
      let throttleOut = gas, gearNote = '';
      if (o.gearbox !== 'auto') {
        if (!manual && s.gear >= 1 && o.gearbox !== 'autoheel') { d.shift(0); manual = true; }
        if (o.gearbox === 'autoheel') manual = true; // the box stays automatic; we only blip
        const rear = (s.wheelSpeeds[2] + s.wheelSpeeds[3]) / 2;
        const rpmFor = (g) => kCal * road * SPEC.gears[g - 1];
        sinceShift += dt;
        const busy = s.shifting > 0 || s.sync;
        if (manual && !busy && s.gear >= 1 && Math.abs(spin) < 0.03 && s.rpm > 1500) kCal = s.rpm / (Math.max(rear, 1) * SPEC.gears[s.gear - 1]);
        if (o.gearbox === 'autoheel') {
          // Automatic: on the brakes, a blip asks the box for the downshift (and revs to meet it).
          if (!busy && sinceShift > 0.5 && brake > 0.15 && s.gear > 1 && rpmFor(s.gear - 1) < SPEC.upshiftRpm - 700) {
            shiftInfo = { at: Math.round(travelled), from: s.gear, to: s.gear - 1, kmh: Math.round(speed * 3.6), rpm: Math.round(s.rpm), target: Math.round(rpmFor(s.gear - 1)), rearMin: 9, brake: +brake.toFixed(2) };
            res.shifts.push(shiftInfo); sinceShift = 0; shiftDir = -1; throttleOut = 0.3;
          } else if (!busy && sinceShift > 0.5) shiftDir = 0;
        } else if (manual && !busy && sinceShift > 0.5) {
          if (s.rpm > SPEC.upshiftRpm && gas > 0.4 && s.gear < SPEC.gears.length) { d.shift(+1); sinceShift = 0; shiftDir = 1; }
          else if ((brake > 0 || want === 0) && s.gear > 1 && rpmFor(s.gear - 1) < SPEC.upshiftRpm - 700) {
            const from = s.gear, rpm0 = s.rpm;
            d.shift(-1); sinceShift = 0; shiftDir = -1;
            shiftInfo = { at: Math.round(travelled), from, to: s.gear, kmh: Math.round(speed * 3.6), rpm: Math.round(rpm0), target: Math.round(rpmFor(s.gear)), rearMin: 9, brake: +brake.toFixed(2) };
            res.shifts.push(shiftInfo);
          }
        }
        if (shiftInfo && sinceShift < 0.6) shiftInfo.rearMin = +Math.min(shiftInfo.rearMin, rear / road).toFixed(2);
        if (shiftDir < 0 && busy) {
          // Heel-toe: toes stay on the brake, the heel blips the throttle to bring the
          // engine up to what the lower gear will turn it at. 'noblip' skips the blip.
          const target = rpmFor(s.gear);
          throttleOut = o.gearbox !== 'noblip' && (s.shifting > 0 || s.clutchSlip < -150) ? clamp(0.15 + (target - s.rpm) / 1500, 0, 1) : 0;
          gearNote = ` · ${o.gearbox === 'noblip' ? 'NO BLIP' : 'HEEL-TOE'} ${s.gear + 1}→${s.gear}`;
        } else if (shiftDir > 0 && s.shifting > 0) throttleOut = 0; // lift for the upshift
      }

      t += dt; total += dt; top = Math.max(top, speed);
      if (o.trace && travelled > o.trace[0] && travelled < o.trace[1] && Math.round(total * 60) % (o.traceEvery ?? 4) === 0)
        res.log.push(`${Math.round(travelled)} ${phase} v${Math.round(speed * 3.6)}/${Math.round(vt * 3.6)} g${gas.toFixed(2)} b${brake.toFixed(2)} st${steer.toFixed(2)} off${off.toFixed(1)} β${Math.round(beta * 57.3)} r${s.yaw.toFixed(2)} G${s.gear} rpm${Math.round(s.rpm)} cs${Math.round(s.clutchSlip)}${s.shifting > 0 ? ' OPEN' : s.sync ? ' SYNC' : ''} thr${throttleOut.toFixed(2)} rr${(((s.wheelSpeeds[2] + s.wheelSpeeds[3]) / 2) / road).toFixed(2)}${s.hit > 0 ? ' HIT' : ''}`);
      if (s.hit > 0 && total > 0.3) { lapHits++; if (cn >= 0) res.corners[cn].hits++; }
      if (travelled >= L * (res.laps.length + 1) - (T.endless ? 8 : 0)) {
        res.laps.push({ time: +t.toFixed(2), hits: lapHits, topKmh: Math.round(top * 3.6) });
        t = 0; lapHits = 0; top = 0;
        if (res.laps.length >= o.laps) res.done = true;
      }
      if (total > (o.maxTime ?? 240)) res.done = true;
      const last = res.laps.at(-1);
      return { throttle: res.done ? 0 : throttleOut, brake: res.done ? 1 : brake, steer, direct: true, handbrake: 0,
        label: `${o.name}${gearNote} · ${phase.toUpperCase()}${bDeg > 7 ? ` ${Math.round(bDeg)}°` : ''} · ${t.toFixed(1)} s${last ? ` · last ${last.time}` : ''}${s.hit > 0 ? ' · CONTACT' : ''}` };
    }
    return { step, res };
  }

  // Instant lap on the real car (blocks the page until done).
  window.__sim = (opt) => {
    window.__autopilot = null;
    const ctl = makeCtl(opt);
    while (!ctl.res.done) d.update(1 / 60, ctl.step(1 / 60));
    d.reset();
    return ctl.res;
  };
  // Drive on screen.
  window.__drive = (opt) => {
    const ctl = makeCtl(opt);
    window.__laps = ctl.res;
    window.__autopilot = (dt) => { const r = ctl.step(dt); if (ctl.res.done) window.__autopilot = null; return r; };
    return 'driving';
  };
  return { corners: cornersOf(40).map((c) => ({ at: c.a * DS, R: Math.round(c.R), dir: c.sign > 0 ? 'L' : 'R' })) };
}
