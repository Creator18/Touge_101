// Brain B: minimum-curvature racing line (box-constrained QP over the full road width,
// solved block by block ahead of the car), friction-circle speed profile along it, pure
// pursuit steering with slip-angle countersteer, and own ABS / traction control.
// Only pedal and steering inputs; everything else is the physics.
export const NAME = 'ApexHunter';

const G = 9.81;
const KSIGN = -1;
const GEARS = [3.15, 2.18, 1.57, 1.19, 0.94, 0.76]; // GT86 box (for rev-matching blips)
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createBrain({ road }, opt = {}) {
  const P = {
    h: 2,            // m between racing-line samples (the road is sampled every 2 m)
    W: road.half - 1.25, // max lateral offset of the car's centre
    aLat: 1.2,       // g usable sideways (tuned)
    aBrk: 1.0,       // g usable braking
    vCap: 100,
    block: 375, extra: 260,
    look: 0.3, lookMin: 7,
    cs: 1, yawK: 0.1, slipOk: 4, slipRange: 10,
    brkLatFade: 1.15, brkMinShare: 0.25, blip: 6, coast: 0.15, ffGain: 1.0, liftAt: 0.95, ffOn: 0.8, ellFloor: 0.015, ellPow: 1, tcSlip: 0.08, tcDown: 4, tcUp: 2,
    usK: 0, heel: true, downRpm: 7000, lugRpm: 4000, shiftGap: 0.35, edgeM: 1.0,
    ...opt,
  };
  const h = P.h;
  let own = false, s0 = null;                // metres of index 0
  const cx = [], cz = [], hd = [], kc = [], off = [], px = [], pz = [], kp = [], vmax = [];
  let N = 0;                    // committed racing-line points

  const ensureCentre = (n) => {
    for (let i = cx.length; i < n; i++) {
      const s = s0 + i * h, c = road.at(s, 0);
      cx.push(c.x); cz.push(c.z); hd.push(c.heading);
      const a = road.at(s - h, 0).heading, b = road.at(s + h, 0).heading;
      kc.push(wrapA(b - a) / (2 * h));
    }
  };

  // Solve min sum (k_i h^2 + o_{i-1} - 2 o_i + o_{i+1})^2, |o| <= W, first two fixed.
  function solveBlock(a, n, fix0, fix1) {
    ensureCentre(a + n);
    const W = P.W, lam = 1e-5, BIG = 1e6;
    const fixed = new Int8Array(n); // 0 free, 1 boundary, 2 +W, 3 -W
    const val = new Float64Array(n);
    fixed[0] = 1; val[0] = fix0; fixed[1] = 1; val[1] = fix1;
    const kh = new Float64Array(n);
    for (let i = 0; i < n; i++) kh[i] = kc[a + i] * h * h;
    const A0b = new Float64Array(n), A1b = new Float64Array(n), A2b = new Float64Array(n), bb = new Float64Array(n);
    const c = [1, -2, 1];
    for (let r = 1; r < n - 1; r++) {
      for (let p = 0; p < 3; p++) {
        const ip = r - 1 + p;
        bb[ip] -= c[p] * kh[r];
        for (let q = 0; q <= p; q++) {
          const iq = r - 1 + q, d = ip - iq, v = c[p] * c[q];
          if (d === 0) A0b[ip] += v; else if (d === 1) A1b[ip] += v; else A2b[ip] += v;
        }
      }
    }
    for (let i = 0; i < n; i++) A0b[i] += lam;
    const L0 = new Float64Array(n), L1 = new Float64Array(n), L2 = new Float64Array(n), y = new Float64Array(n), x = new Float64Array(n);
    for (let it = 0; it < 40; it++) {
      for (let i = 0; i < n; i++) {
        let a0 = A0b[i], b = bb[i];
        if (fixed[i]) { a0 += BIG; b += BIG * val[i]; }
        const l2 = i >= 2 ? A2b[i] / L0[i - 2] : 0;
        const l1 = i >= 1 ? (A1b[i] - (i >= 2 ? l2 * L1[i - 1] : 0)) / L0[i - 1] : 0;
        L2[i] = l2; L1[i] = l1; L0[i] = Math.sqrt(a0 - l1 * l1 - l2 * l2);
        y[i] = (b - (i >= 1 ? l1 * y[i - 1] : 0) - (i >= 2 ? l2 * y[i - 2] : 0)) / L0[i];
      }
      for (let i = n - 1; i >= 0; i--) {
        x[i] = (y[i] - (i + 1 < n ? L1[i + 1] * x[i + 1] : 0) - (i + 2 < n ? L2[i + 2] * x[i + 2] : 0)) / L0[i];
      }
      let changed = false;
      // residuals and gradient
      const res = new Float64Array(n);
      for (let r = 1; r < n - 1; r++) res[r] = kh[r] + x[r - 1] - 2 * x[r] + x[r + 1];
      let worst = -1, worstV = 0;
      for (let i = 2; i < n; i++) {
        if (fixed[i] === 0) {
          if (Math.abs(x[i]) > W + 1e-6) { fixed[i] = x[i] > 0 ? 2 : 3; val[i] = x[i] > 0 ? W : -W; changed = true; }
        } else if (fixed[i] >= 2) {
          let g = lam * x[i];
          if (i - 1 >= 1) g += res[i - 1];
          if (i >= 1 && i < n - 1) g -= 2 * res[i];
          if (i + 1 < n - 1) g += res[i + 1];
          const out = fixed[i] === 2 ? g : -g; // >0: wants to move inward
          if (out > worstV) { worstV = out; worst = i; }
        }
      }
      if (!changed && worst >= 0 && worstV > 1e-9) { fixed[worst] = 0; changed = true; }
      if (!changed) break;
    }
    for (let i = 0; i < n; i++) x[i] = clamp(x[i], -W, W);
    return x;
  }

  function extend(need) {
    while (N < need) {
      const n = P.block + P.extra;
      let a, f0, f1;
      if (N === 0) { a = 0; f0 = off0; f1 = off0; } else { a = N - 2; f0 = off[N - 2]; f1 = off[N - 1]; }
      const x = solveBlock(a, n, f0, f1);
      for (let j = 2; j < P.block + 2; j++) off[a + j] = x[j];
      if (N === 0) { off[0] = x[0]; off[1] = x[1]; }
      const end = a + P.block + 2;
      for (let i = px.length; i < end; i++) {
        const nx = Math.cos(hd[i]), nz = -Math.sin(hd[i]);
        px[i] = cx[i] + nx * off[i]; pz[i] = cz[i] + nz * off[i];
      }
      // path curvature (Menger), then lightly smoothed
      for (let i = Math.max(1, kp.length - 3); i < end - 1; i++) {
        const ax = px[i - 1], az = pz[i - 1], bx = px[i], bz = pz[i], qx = px[i + 1], qz = pz[i + 1];
        const cr = (bx - ax) * (qz - az) - (bz - az) * (qx - ax);
        const d1 = Math.hypot(bx - ax, bz - az), d2 = Math.hypot(qx - bx, qz - bz), d3 = Math.hypot(qx - ax, qz - az);
        kraw[i] = (2 * cr) / Math.max(1e-6, d1 * d2 * d3);
      }
      kraw[0] = kraw[1] ?? 0;
      for (let i = Math.max(0, kp.length - 3); i < end - 2; i++) {
        const k = (Math.abs(kraw[i - 1] ?? kraw[i]) + 2 * Math.abs(kraw[i]) + Math.abs(kraw[i + 1])) / 4;
        kp[i] = Math.max(k, Math.abs(kraw[i]) * 0.9);
        ks[i] = KSIGN * ((kraw[i - 1] ?? kraw[i]) + 2 * kraw[i] + kraw[i + 1]) / 4;
        vmax[i] = Math.min(P.vCap, Math.sqrt(((P.aLat / road_) * G) / Math.max(kp[i], 1e-5)));
      }
      N = end;
    }
  }
  const kraw = [], ks = [];
  const kpSigned = (f) => { const i = Math.floor(f), t = f - i; return (ks[i] ?? 0) * (1 - t) + (ks[i + 1] ?? 0) * t; };
  let off0 = 0;

  let thrCap = 1, brkCap = 1, lastSteer = 0;
  let sinceShift = 9, gearPhase = 0, gearT = 0, gearFrom = 0, exitShift = false, lastThrottle = 0;
  const vprof = new Float64Array(600); let road_ = 1;

  return {
    step(dt, o) {
      if (o.can && !own) { own = true; P.aLat *= o.can.lat; P.aBrk *= o.can.brk; } // (plans from its own car's grip)
      { const g = o.mu ?? 1; if (g !== road_) { P.aLat *= g / road_; P.aBrk *= g / road_; road_ = g; } } // (…on this road, as it is now)
      if (s0 === null) { s0 = 2 * Math.floor(o.metres / 2) - 6; off0 = clamp(o.lateral, -P.W, P.W); }
      const v = Math.hypot(o.vx, o.vz);
      const fi = (o.metres - s0) / h;
      const i0 = Math.max(0, Math.floor(fi));
      const span = Math.min(590, Math.ceil(Math.max(60, (v * v) / (2 * P.aBrk * G * 0.8) / h + 20)));
      extend(i0 + span + 10);

      // speed profile: backward pass from the far end
      const wet = Math.sqrt(road_); vprof[span] = vmax[i0 + span] * wet; // (vmax: a dry road's)
      for (let j = span - 1; j >= 0; j--) {
        const vn = vprof[j + 1], k = kp[i0 + j + 1];
        const lat = (vn * vn * k) / (P.aLat * G);
        const ab = P.aBrk * G * Math.pow(Math.max(P.ellFloor, 1 - lat * lat), P.ellPow);
        vprof[j] = Math.min(vmax[i0 + j] * wet, Math.sqrt(vn * vn + 2 * ab * h));
      }
      const fr = fi - i0;
      const vt = vprof[1] * (1 - fr) + vprof[2] * fr;

      // steering: pure pursuit on the racing line, relative to the velocity direction
      const beta = v > 2 ? Math.atan2(o.slip, Math.max(0.5, o.speed)) : 0;
      const vh = v > 2 ? Math.atan2(o.vx, o.vz) : o.heading;
      const Ld = Math.max(P.lookMin, v * P.look);
      const ft = fi + Ld / h, it = Math.floor(ft), tf = ft - it;
      const tx = px[it] * (1 - tf) + px[it + 1] * tf, tz = pz[it] * (1 - tf) + pz[it + 1] * tf;
      const alpha = wrapA(Math.atan2(tx - o.x, tz - o.z) - vh);
      const dist = Math.hypot(tx - o.x, tz - o.z);
      const kcmd = (2 * Math.sin(alpha)) / Math.max(1, dist);
      const yawErr = v * kcmd - o.yaw; // + = car rotating less left than wanted
      const kAhead = kpSigned(fi + Math.max(2, v * 0.15) / h);
      const ffSlip = P.usK * clamp((v * v * kAhead) / G, -1.4, 1.4);
      let steerRad = Math.atan(2.57 * kcmd) + beta * P.cs + P.yawK * yawErr + ffSlip;
      const steer = clamp(steerRad / 0.6, -1, 1);

      // pedals
      const err = vt - v;
      const ws = o.wheelSpeeds;
      const front = Math.max(1, (ws[0] + ws[1]) / 2), rear = (ws[2] + ws[3]) / 2;
      const spin = (rear - front) / front;
      let throttle = err > 0 ? clamp(0.3 + err * 0.4, 0, 1) : 0;
      let aReq = 0;
      for (let j = 2; j <= span; j++) {
        const vj = vprof[j];
        if (vj < v) { const d = Math.max(1, (j - fr) * h - 1.5); aReq = Math.max(aReq, (v * v - vj * vj) / (2 * d)); }
      }
      let brake = Math.max(err < -0.4 ? clamp(-err * 0.35, 0, 1) : 0, clamp((aReq / (P.aBrk * G) - P.ffOn) / (1 - P.ffOn) * P.ffGain, 0, 1));
      if (aReq > P.aBrk * G * P.liftAt) throttle = 0;
      // traction control
      if (spin > P.tcSlip) thrCap = Math.max(0.15, thrCap - P.tcDown * dt); else thrCap = Math.min(1, thrCap + P.tcUp * dt);
      const bDeg = Math.abs(beta) * 57.3;
      throttle *= thrCap * clamp(1 - (bDeg - P.slipOk) / P.slipRange, 0.05, 1) * clamp(1 - (Math.abs(yawErr) - 0.15) / 0.5, 0.1, 1);
      // brake less when the tyres are already busy cornering (rear is light on the brakes)
      const latNow = Math.abs(v * o.yaw) / G;
      brake *= clamp(1 - (latNow / (P.aLat * P.brkLatFade)) ** 2, P.brkMinShare, 1);
      if (bDeg > 6) brake *= clamp(1 - (bDeg - 6) / 8, 0, 1);
      // ABS
      const minW = Math.min(...ws);
      if (brake > 0 && v > 3 && minW < v * 0.85) brkCap = Math.max(0.2, brkCap - 6 * dt); else brkCap = Math.min(1, brkCap + 3 * dt);
      brake *= brkCap;
      if (brake > 0.02) throttle = 0;
      // edge guard: running wide toward the barrier, lift
      const latVel = o.vx * Math.cos(o.roadHeading) - o.vz * Math.sin(o.roadHeading); // + = toward the left
      const edge = Math.abs(o.lateral) - (road.half - P.edgeM);
      if (edge > 0 && latVel * Math.sign(o.lateral) > 0.3) throttle *= clamp(1 - edge / 0.6, 0, 1);
      // rear dragging (engine braking / downshift lock): feed in throttle to free it
      if (spin < -0.04 && v > 5) throttle = Math.max(throttle, clamp((-spin - 0.04) * P.blip, 0, 0.6));

      // Gears are automatic, but (as for a player) a throttle blip on the brakes asks the
      // box for a downshift; heel-toe it: hold the throttle to bring the revs up to match.
      const rpmAt = (g) => (Math.max(0, o.speed) / 0.34) * GEARS[g - 1] * 4.18 * 9.5493;
      sinceShift += dt;
      if (P.heel && o.gear >= 1) {
        if (gearPhase === 1) {
          gearT += dt;
          const target = rpmAt(o.gear);
          if (o.gear < gearFrom && o.rpm < target - 150 && gearT < 0.45) {
            throttle = clamp(0.2 + (target - o.rpm) / 1200, 0, 1);
            if (exitShift) brake = 0;
          } else if (gearT > 0.08 && (o.gear < gearFrom || gearT > 0.3)) { gearPhase = 0; sinceShift = 0; }
          else if (exitShift) brake = 0;
        } else {
          const canDown = o.gear > 1 && rpmAt(o.gear - 1) < P.downRpm && sinceShift > P.shiftGap && bDeg < 6;
          const braking = brake > 0.15;
          const lugging = !braking && throttle > 0.6 && o.rpm < P.lugRpm && v > 8;
          if (canDown && (braking || lugging)) {
            if (lastThrottle <= 0.05) {
              exitShift = !braking; brake = Math.max(brake, 0.2); throttle = Math.max(0.4, throttle);
              gearPhase = 1; gearT = 0; gearFrom = o.gear;
            } else { throttle = 0; }
          } else if (braking && throttle > 0.05) {
            // don't let a rear-freeing touch of throttle become an un-matched downshift
            throttle = lastThrottle > 0.05 ? throttle : 0;
          }
        }
      }
      lastThrottle = throttle;
      lastSteer = steer;
      if (P.dbg) P.dbg.cur = { aR: +(aReq / G).toFixed(2), vt: +vt.toFixed(1), v: +v.toFixed(1), thr: +throttle.toFixed(2), brk: +brake.toFixed(2), st: +steer.toFixed(2), b: Math.round(beta * 57.3), spin: +spin.toFixed(2), k: +(kp[i0] * 100).toFixed(1), off: +off[i0].toFixed(1), lat: +o.lateral.toFixed(1), yaw: +o.yaw.toFixed(2), thrCap, ye: +yawErr.toFixed(2), ed: +edge.toFixed(2) };
      return { throttle, brake, steer, handbrake: 0, direct: true };
    },
    debug: () => ({ ks, kc, N, off, vmax, kp, s0, px, pz, cx, cz, kraw }),
  };
}
