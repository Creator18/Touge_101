// Crests a fast car leaves the ground over, and what stands beside them (upgrade item 172, design/world/172-jumps.md).
//
//   const jumps = createJumps({ … });
//   jumps.rise(f)          m the road stands higher at sample f (fractional) for a crest there: world.js adds it to elevation()
//   jumps.near(i)          the crest whose rise is felt at sample i, or null: { i, sharp, half, st }
//   jumps.marks(a, b)      the crests from sample a to b
//   jumps.wall(i, side)    m something solid must stand at the road's edge there, so that no flight goes over it (0: nothing needed)
//
// A crest is a fold in the land: up a short ramp, over a top as round as a circle of radius R, down the other side. It lies where the road's own
// swell has a top, on a straight, so the ground falls away behind it whichever way you come. A car leaves the ground where v² / R is more than g.
// Nothing about the flight is made up: it is what drive.js does with this ground. fly() works the same flights out beforehand, for every speed up
// to what the fastest car can have there, every place across the road and a little to either side of straight on, both ways along the road.
//
// One crest at most in each length of CELL samples, chosen by that length alone, so the road that forgets and grows again has the same ones.
import { Cache } from './memory.js';

const G = 9.81, CELL = 240, EDGE = 44, STEP = 0.25, DS_ = 2; // (m; samples; samples; m; m a sample)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// Slope either side, radius of the top, length of the ramp, radius of its foot.
export const SHAPES = [
  { name: 'yump', slope: 0.075, R: 80, ramp: 12, foot: 300 },
  { name: 'crest', slope: 0.06, R: 80, ramp: 10, foot: 300 },
  { name: 'fold', slope: 0.046, R: 80, ramp: 8, foot: 300 },
  { name: 'hump', slope: 0.034, R: 80, ramp: 7, foot: 300 },
];
const FAR = 70, HIGH = 2.2; // m: no flight is to be longer or higher than this, in any car
// Its height, every STEP m from the top outward: the slope is laid out, smoothed over 3 m (so the curve doesn't start all at once), and added up.
function lay(q) {
  const a = q.slope * q.R, b = a + q.ramp, c = b + q.slope * q.foot, s = (x) => { const m = Math.abs(x), g = m < a ? m / q.R : m < b ? q.slope : m < c ? q.slope - (m - b) / q.foot : 0; return -Math.sign(x) * g; };
  const half = c + 2, n = Math.ceil(half / STEP) + 1, y = new Float64Array(n + 1), sm = (x) => { let t = 0; for (let k = -6; k <= 6; k++) t += s(x + k * 0.25); return t / 13; };
  for (let k = n - 1; k >= 0; k--) y[k] = y[k + 1] - sm((k + 0.5) * STEP) * STEP;
  return { ...q, half, y };
}
const LAID = SHAPES.map(lay);
// (a curve through the points, not straight pieces: a wheel feels the corners of those)
function heightOf(q, m) {
  const a = Math.abs(m); if (a >= q.half) return 0; const f = a / STEP, k = Math.floor(f), t = f - k, Y = q.y, p0 = Y[Math.abs(k - 1)], p1 = Y[k], p2 = Y[k + 1] ?? 0, p3 = Y[k + 2] ?? 0;
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}

export function createJumps({ S, DS, HALF, path, swell, level, kindAt, limit, tall, hash, ch, on = true }) {
  const cells = new Cache(), bases = new Cache(), base = (i) => { let y = bases.get(i); if (y === undefined) { if (bases.size > 4000) bases.clear(); bases.set(i, y = swell(S(i).z)); } return y; };
  // What a crest needs: one stretch, open ground, no bridge, tunnel, lay-by or fork near, straight over the top, and at the road's usual height.
  function fits(i, say = false) {
    S(i + 80); const st = S(i).st, no = (w) => (say ? w : false); // (grown first: a fork is laid as the road gets there)
    for (let q = -40; q <= 40; q += 2) { const p = S(i + q); if (p.st !== st || p.tun >= 0 || p.br >= 0 || p.cx) return no('near'); if (Math.abs(q) < 24 && p.lay > 0) return no('lay'); }
    for (let q = -9; q <= 9; q++) if (Math.abs(S(i + q).k) > 1 / 260) return no('bend');
    if (Math.abs(S(i).h) > 0.75) return no('skew');
    for (const f of path.forks) if (i > f.F - 60 && i < (f.e ?? f.F) + 60) return no('fork');
    return (level(i - 40) && level(i) && level(i + 40)) || no('level');
  }
  function find(k) {
    if (!on || (k > -2 && k < 2)) return null; if (hash(ch('jump'), k) > 0.92) return null;
    const L = [];
    for (let i = k * CELL + EDGE; i < (k + 1) * CELL - EDGE; i += 3) {
      const z = S(i).z, a = swell(z - 24), b = swell(z), c = swell(z + 24), bend = -(a - 2 * b + c) / 576, tilt = Math.abs(c - a) / 48;
      if (bend > -1.2e-3 && tilt < 0.07 && kindAt(i) !== undefined && fits(i)) L.push([Math.max(fastest(i, 1), fastest(i, -1)) / 10 + tilt * 40 + Math.abs(bend) * 900, i]); // (best: slow to come to, level, not on a hill's own top)
    }
    // the strongest crest whose longest flight is still a sane one
    L.sort((p, q) => p[0] - q[0]); const kept = []; for (const e of L) if (kept.every((q) => Math.abs(q[1] - e[1]) > 24)) { kept.push(e); if (kept.length === 5) break; }
    for (const [, i] of kept) for (const q of LAID) { const c = { i, k, st: S(i).st, sharp: q.name, half: q.half, high: q.y[0], q, kind: kindAt(i) }, F = fly(c); if (F.far <= FAR && F.high <= HIGH) { c.F = F; return c; } }
    return null;
  }
  const cell = (k) => { let c = cells.get(k); if (c === undefined) { cells.set(k, null); c = find(k); cells.set(k, c); } return c; };
  const near = (i) => { const c = cell(Math.floor(i / CELL)); return c && Math.abs(i - c.i) * DS < c.half + 2 ? c : null; };
  let flat = false; // (for the labs: the same road without them)
  const rise = (f) => { if (flat) return 0; const c = cell(Math.floor(f / CELL)); return c ? heightOf(c.q, (f - c.i) * DS) : 0; };
  function marks(a, b) { const L = []; for (let k = Math.floor(a / CELL); k <= Math.floor(b / CELL); k++) { const c = cell(k); if (c && c.i >= a && c.i <= b) L.push(c); } return L; }

  // The fastest any car can be at sample i coming from `dir`'s side: held by the bends before it (2.2 g, more than any car here holds), gaining as the
  // strongest does (1000 W a kilogram less the air's drag, no more than 11 m/s²).
  function fastest(i, dir) {
    let v = 130; const F = []; for (let q = 0; q < 330; q++) F.push(Math.sqrt(22 / Math.max(1e-4, Math.abs(S(i - dir * q).k))));
    v = Math.min(130, F.at(-1)); for (let q = F.length - 2; q >= 0; q--) v = Math.min(F[q], 130, Math.sqrt(v * v + 2 * Math.max(0, Math.min(11, 1000 / Math.max(v, 1)) - 3.2e-4 * v * v) * DS)); return v;
  }
  // Every flight from the crest c: how high above the road a car's wheels are where it comes to the edge. Returns { need: Map key → m, far, high, vmax }.
  const key = (i, side) => i * 2 + (side > 0 ? 1 : 0);
  function fly(c, { all = false, half = 0.9, skew = [-1, -0.5, 0, 0.5, 1], lanes = [-3, 0, 3] } = {}) {
    const need = new Map(), out = { need, far: 0, high: 0, vmax: 0, runs: 0, time: 0 }, Y = (f) => { const i = Math.floor(f), t = f - i, a = base(i); return a + (base(i + 1) - a) * t + heightOf(c.q, (f - c.i) * DS); };
    for (const dir of [1, -1]) {
      const vm = fastest(c.i, dir); out.vmax = Math.max(out.vmax, vm);
      for (let v = vm; v >= 24; v -= 3) { // (the fastest first: if that one is too far, the rest needn't be tried)
        if (!all && (out.far > FAR || out.high > HIGH)) return out;
        // along the road, over the ground's shape; each time it leaves the ground, every way it could be pointing then
        const dt = 0.5 / v, end = c.half + 30; let f = c.i - dir * (c.half / DS), y = Y(f), vy = (Y(f + dir * 0.25) - y) * v * 2, air = 0; let from = null;
        for (let n = 0; n < 6000 && (f - c.i) * dir * DS < end; n++) {
          const g = f + (dir * v * dt) / DS, yg = Y(g), yf = y + vy * dt - 0.5 * G * dt * dt;
          if (yf > yg) { if (!air) from = [f, y, vy]; air += dt; vy -= G * dt; y = yf; }
          else { if (air > 0.08) launch(...from, v, dir); air = 0; vy = (yg - Y(f)) / dt; y = yg; }
          f = g;
        }
        if (air > 0.08) launch(...from, v, dir);
      }
    }
    function launch(f, y0, vy, v, dir) {
      out.runs++;
      const i0 = Math.floor(f), t = f - i0, a = S(i0), b = S(i0 + 1), h0 = a.h + (b.h - a.h) * t;
      for (const lat of lanes) for (const sk of skew) {
        const h = h0 + (dir < 0 ? Math.PI : 0) + sk * Math.min(0.07, 3 / v), dx = Math.sin(h) * v, dz = Math.cos(h) * v, dT = 1 / v;
        let x = a.x + (b.x - a.x) * t + Math.cos(h0) * lat, z = a.z + (b.z - a.z) * t - Math.sin(h0) * lat, i = i0, T = dT;
        for (; T < 5; T += dT) {
          x += dx * dT; z += dz * dT; let p = S(i), al = 0;
          for (let q = 0; q < 8; q++) { p = S(i); al = (x - p.x) * Math.sin(p.h) + (z - p.z) * Math.cos(p.h); if (al > DS) i++; else if (al < 0) i--; else break; }
          const d = (x - p.x) * Math.cos(p.h) - (z - p.z) * Math.sin(p.h), over = y0 + vy * T - 0.5 * G * T * T - Y(i + clamp(al / DS));
          if (over <= 0 && T > 0.08) break; out.high = Math.max(out.high, over);
          const side = Math.sign(d) || 1; if (p.tun >= 0) break;
          if (Math.abs(d) + half > limit(i, side)) { const k = key(i, side); if (over > (need.get(k) ?? 0)) need.set(k, over); break; }
        }
        if (v * T > out.far) { out.far = v * T; out.time = T; }
      }
    }
    return out;
  }
  // The walls a crest asks for: where a car would come to the edge higher than a rail stops it (LOW), as high as it flies there and the best part of a car
  // more (OVER), carried on some metres past the last such place, a height that changes slowly along it, and at least MIN.
  const LOW = 0.35, OVER = 1.25, MIN = 2.1, PAST = 6;
  function wallsOf(c) {
    if (c.walls) return c.walls; const F = c.F, W = new Map(); c.flight = { far: F.far, high: F.high, vmax: F.vmax };
    for (const side of [1, -1]) {
      const L = [...F.need].filter(([k, h]) => (k & 1) === (side > 0 ? 1 : 0) && h > LOW).map(([k, h]) => [k >> 1, h]).sort((a, b) => a[0] - b[0]); if (!L.length) continue;
      const runs = []; for (const [i, h] of L) { const r = runs.at(-1); if (r && i - r.b <= 16) { r.b = i; r.h = Math.max(r.h, h); } else runs.push({ a: i, b: i, h }); }
      for (const r of runs) for (let i = r.a - PAST; i <= r.b + PAST; i++) if (!tall(i, side)) W.set(key(i, side), Math.max(MIN, Math.ceil((r.h + OVER) * 5) / 5));
    }
    return c.walls = W;
  }
  function wall(i, side) { const k0 = Math.floor(i / CELL); for (let k = k0 - 1; k <= k0 + 1; k++) { const c = cell(k); if (c) { const h = wallsOf(c).get(key(i, side)); if (h) return h; } } return 0; }
  const why = (k) => { const r = {}; for (let i = k * CELL + EDGE; i < (k + 1) * CELL - EDGE; i += 3) { const z = S(i).z, a = swell(z - 24), b = swell(z), c = swell(z + 24), q = -(a - 2 * b + c) / 576, t = Math.abs(c - a) / 48, w = kindAt(i) === undefined ? 'kind:' + path.regionOf(S(i).st) : q <= -1.2e-3 ? 'dip' : t >= 0.07 ? 'tilt' : fits(i, true); r[w] = (r[w] ?? 0) + 1; } return r; };
  return { set flat(v) { flat = v; }, why, cell, CELL, rise, near, marks, wall, wallsOf, fly, fastest, SHAPES };
}

// For whoever plans ahead (driving/autodrive.js, race/race.js): over a crest at v m/s, how much of its weight a car has at m metres along the road.
// In the air, and while it lands, it can neither brake nor turn.
export function weightAt(course, m, v) {
  const J = course.jumps; if (!J) return 1; const i = m / DS_;
  for (const c of J.marks(i - 45, i + 3)) { const d = (i - c.i) * DS_; if (v * v < c.q.R * 9.2) continue; if (d > -4 && d < 9 + (2.2 * c.q.slope * v * v) / G) return 0.12; }
  return 1;
}
