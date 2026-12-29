import { newProfile, heightAt } from '../world/edge.js';

// A wheel on uneven ground (upgrade item 128, design/physics/kerbs-and-gutters.md): kerbs climbed or scrubbed along,
// gutters dropped into and held by their walls. drive.js keeps one foot a wheel.
//
//   const foot = createFoot(radius, mass);
//   foot.read(world, x, z, vx, vz, dt)   once a tick: the ground's cross-section where the wheel is and will be
//   foot.on                              false on level ground: drive.js then does exactly what it always did
//   foot.step(dt, f, …)                  each physics step: moves foot.y (the wheel's height, m), foot.vy, and sets
//                                        foot.push (N outward: a wall's push), foot.rub (N against rolling)
//   foot.under(o)                        the ground's height at o
//
// A tyre rounds a step off (five points round its tread, three strips across it) and its own mass and carcass smooth
// what is left (a 12 Hz filter: an edge presses into a tyre far easier than flat road; the wheel's own mass and spring are drive.js's). A face standing more than ROLL over what the wheel is on is a wall: it pushes back
// until the wheel meets it hard enough, or is steered into it long enough, to climb.

const ROLL = 0.05, HALFW = 0.1, W = 2 * Math.PI * 12, Z = 1;
const WALL = 250e3, DAMP = 6e3, LIMIT = 18e3, RUB = 0.15; // N/m, N·s/m, N (for 1550 kg), share
const FAST = 1.33, SCRUB = 0.12, SLOT = 0.16, RIM = 8, SQUARE = 0.17, AIM = Math.sin(4 / 57.3), AIM2 = Math.sin(16 / 57.3), HOLD = 0.25, FORCED = 0.14, KEEP = 0.15;
export const TUG = { k: 0.9 }; // a wall's hold on a wheel against what it carries (what a gutter run is worth)
const XS = [0, 0.4, -0.4, 0.8, -0.8], ZS = [0, 0.7, -0.7];

export function createFoot(R, mass, rest) { // (rest: N on it at rest)
  const DROP = XS.map((x) => R - Math.sqrt(R * R - x * x * R * R)), limit = (LIMIT * mass) / 1550;
  let A = newProfile(), B = newProfile(), lx = NaN, lz = NaN, mixf = 0, lo = -Infinity, hi = Infinity;
  const over = { on: false, o: 0, d: 0, low: 0, h: 0, p: 0, far: false }; // the face being climbed
  const raw = (q) => { const a = A.n ? heightAt(A, q) : 0, b = B.n ? heightAt(B, q) : 0; return a + (b - a) * mixf; };
  const seen = (q) => {
    let y = raw(Math.min(hi, Math.max(lo, q)));
    if (over.on && over.p < 1 && over.d * (q - over.o) > 0) y = Math.min(y, over.low + over.p * over.h);
    return y;
  };
  function support(o, a, b) {
    let top = -Infinity;
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) { const y = seen(o + XS[k] * R * a + ZS[i] * HALFW * b) - DROP[k]; if (y > top) top = y; }
    return top;
  }
  const foot = {
    on: false, y: 0, vy: 0, sup: 0, o: 0, nx: 0, nz: 0, push: 0, rub: 0, hold: 0, lean: 0, climbed: 0, walled: false, easy: false, // (easy: walking up a wall it is steered into)
    under: (o) => raw(o),
    clear() { foot.on = false; foot.y = foot.vy = foot.sup = foot.push = foot.rub = foot.hold = foot.lean = 0; over.on = false; A.clear(); B.clear(); lx = NaN; },
    read(world, x, z, vx, vz, dt) {
      const fresh = !(Math.abs(x - lx) + Math.abs(z - lz) < 0.5); // (just put here)
      const t = A; A = B; B = t;
      if (fresh) { foot.y = foot.vy = foot.sup = 0; over.on = false; world.relief(x, z, A); }
      lx = x + vx * dt; lz = z + vz * dt;
      world.relief(lx, lz, B);
      if (A.side !== B.side) A.clear();
      foot.on = A.n > 0 || B.n > 0 || foot.y !== 0 || foot.vy !== 0;
      if (!foot.on) return;
      foot.nx = B.nx; foot.nz = B.nz; foot.o = B.at - (vx * B.nx + vz * B.nz) * dt;
      if (fresh) { mixf = 0; lo = -Infinity; hi = Infinity; foot.y = foot.sup = support(foot.o, 0, 1); }
    },
    // f: how far through the tick; vo: its speed outward, vl: along itself; a, b: how far it points outward, and its axle;
    // load on it, N; slick: 1 dry … 0; driven: a pedal asks it to move
    step(dt, f, vo, vl, a, b, load, wet, driven) {
      mixf = f; foot.o += vo * dt;
      const P = B.n ? B : A, o = foot.o, base = foot.sup, v = Math.abs(vl), way = vl < -0.05 ? -1 : 1, A1 = Math.min(1, Math.abs(a));
      let held = false, lean = false; foot.push = 0; foot.rub = 0; foot.walled = false; lo = -Infinity; hi = Infinity;
      if (over.on) {
        const e = HALFW * b + 0.8 * R * A1 - over.d * (over.o - o);
        over.p = Math.min(1, over.p + (over.far ? Math.max(v, 0.3) / 0.5 : Math.max(Math.abs(vo), 0.3) / 0.1) * dt);
        if (e < -KEEP || over.d * (o - over.o) > 0.6) over.on = false;
      }
      for (let k = 0; k < P.nf; k++) {
        const d = P.fd[k], gap = d * (P.fo[k] - o), h = P.ft[k] - base;
        if (gap < 0 || h <= ROLL || (over.on && over.d === d && Math.abs(over.o - P.fo[k]) < 0.1)) continue;
        const chord = h < R ? Math.sqrt(h * (2 * R - h)) : R, into = HALFW * b + chord * A1 - gap;
        if (into > 0) {
          const vn = d * vo, aim = d * a * way, rim = vn > 1.2 && v < 0.8 * vn, L = Math.min(rim ? RIM * limit : limit, (rim ? 4 : 1) * (WALL * into + DAMP * Math.max(0, vn))); // (rim: sliding square into it, a wheel can't roll up: the rim takes it)
          const light = h > SQUARE + 0.01 ? 1 : Math.min(1.3, Math.max(0.3, load / rest)); // (a wheel with little on it takes little lifting; a gutter's far wall is a wall to any)
          let go = rim ? (into > 0.3 ? 1 : 0) : vn >= FAST * Math.sqrt((h / 0.15) * light) * (1 + 0.7 * wet) || into > FORCED ? 1 : 0;
          if (!go && !rim && h <= SQUARE && aim >= (AIM + (P.slot && h <= SLOT ? 0 : Math.max(0, (h - SCRUB) / (SQUARE - SCRUB)) * AIM2)) * Math.min(1, light) * (1 + 1.2 * wet)) {
            if (L >= (0.9 + 0.1 * wet) * load || (P.slot && v < 2.8 && driven)) { held = true; foot.hold += Math.max(v, 0.5) * dt; if (foot.hold >= HOLD) go = 2; }
          }
          // leaning on a gutter's wall with more than its own load, it works its way up and out (what ends a gutter run)
          if (!go && P.slot && h <= SLOT && L > TUG.k * (1 - 0.2 * wet) * load) { lean = true; foot.lean += dt; if (foot.lean > 0.25) go = 1; }
          if (go) { over.on = true; over.o = P.fo[k]; over.d = d; over.low = P.fy[k]; over.h = P.ft[k] - P.fy[k]; over.p = 0; over.far = go === 2; foot.hold = foot.lean = 0; foot.climbed++; continue; }
          foot.push -= d * L; foot.rub += RUB * L; foot.walled = true;
        }
        if (d > 0) hi = Math.min(hi, P.fo[k]); else lo = Math.max(lo, P.fo[k]);
      }
      if (!lean) foot.lean = Math.max(0, foot.lean - 2 * dt);
      if (!held) foot.hold = Math.max(0, foot.hold - dt);
      foot.easy = over.on && over.far;
      foot.sup = support(o, a, b);
      foot.vy += (W * W * (foot.sup - foot.y) - 2 * Z * W * foot.vy) * dt; foot.y += foot.vy * dt;
      if (!A.n && !B.n && Math.abs(foot.y) < 1e-5 && Math.abs(foot.vy) < 1e-4) { foot.y = foot.vy = foot.sup = 0; foot.on = false; }
    },
  };
  return foot;
}
