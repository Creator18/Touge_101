// Kerb lab: the tests of design/physics/kerbs-and-gutters.md section 8, on a made-up straight (or bend) with a made-up edge.
//   const K = await import('/.claude/skills/car-physics/scripts/kerb-lab.js');
//   await K.all(['alpine-a110', …])            // → a line a test, 'FAIL' where it fails
//   await K.run(id, { edge, kmh, deg, … })     // one run: what happened
import { rig } from './handling-lab.js';
import { faces } from '../../../../src/world/edge.js';

const HALF = 4.5, G = 9.81, D = 57.2958, DT = 1 / 60;
const P1 = new Set(['open', 'apron']);
export const EDGES = {
  kerb: (P) => { P.put(0, 0); P.put(0.35, 0.024); P.put(0.37, 0.15); P.put(9, 0.16); },
  low: (P) => { P.put(0, 0); P.put(0.35, 0); P.put(0.37, 0.05); P.put(9, 0.05); },
  open: (P) => { P.slot = true; for (const q of [[0, 0], [0.07, 0.034], [0.17, 0.034], [0.2, -0.12], [0.68, -0.12], [0.73, 0.135], [0.85, 0.135], [0.87, 0.05], [9, 0.05]]) P.put(...q); },
  apron: (P) => { for (const q of [[0, 0], [0.07, 0.034], [0.2, 0.034], [0.48, 0.012], [0.63, 0], [0.665, 0.115], [0.85, 0.115], [0.87, 0.05], [9, 0.05]]) P.put(...q); },
  flat: () => {},
};
// The road: along +z; or round a circle of radius `bend`, centre at x = +bend + HALF side (the edge on the inside, at +x).
export function road(edge, bend = 0, wet = 0) {
  const grip = wet ? 0.76 : 1, off = (x, z) => { if (!bend) return [x, 1, 0]; const dx = bend - x, dz = -z, l = Math.hypot(dx, dz); return [bend - l, dx / l, dz / l]; };
  return {
    surface: () => ({ name: 'asphalt', grip, rolling: 0, drag: 0 }),
    relief(x, z, P) { const [d, nx, nz] = off(x, z); P.clear(); P.side = 1; P.at = d - HALF; P.nx = nx; P.nz = nz; if (P.at < -0.8) return; EDGES[edge](P); faces(P); },
    off,
    collide(x, z) { const [d, nx, nz] = off(x, z), pen = d - HALF - 1.05; return P1.has(edge) && pen > 0 ? { nx: -nx, nz: -nz, pen, rock: false } : null; }, // (a gutter has its barrier)
  };
}
// o0: where the outer front wheel's middle starts, m out from the edge; deg: heading toward the edge; key(t, s, o): steer −1 … 1 (+ toward the edge)
export async function run(id, { edge = 'kerb', kmh = 60, deg = 0, o0 = -0.6, bend = 0, wet = 0, secs = 3, key = () => 0, thr = 0, brk = 0, setup = 'oversteer', fps = 60, hold = true, until, from = 0, rise = 0, turning = false, direct = false } = {}) {
  const R = await rig(id, { setup, surface: wet ? 'wet' : 'dry' }), { d, s, car } = R, w = car.userData.wheels, W = road(edge, bend, wet);
  const lx = Math.max(...w.map((q) => q.getWorldPosition(q.position.clone()).x - car.position.x)), fz = Math.max(...w.map((q) => q.getWorldPosition(q.position.clone()).z - car.position.z));
  const h = deg / D, v = kmh / 3.6, x = HALF + o0 - (lx * Math.cos(h) + fz * Math.sin(h)); // (the front left tyre at o0)
  d.setWorld(W); d.setStart({ x, z: 0, heading: h }); d.reset(); d.setSetup(setup); if (v) d.roll(v * Math.sin(h), v * Math.cos(h)); if (bend && turning) s.yaw = v / (bend - x);
  const m = d.spec.mass, E = () => 0.5 * m * s.vel.lengthSq() + 0.5 * s.yawInertia * s.yaw ** 2 + m * G * s.heave;
  const rec = { v0: v * 3.6, load: 0, up: 0, yawMax: 0, beta: 0, hop: 0, E0: E(), Emax: 0, air: 0, scrape: 0, wallT: 0, tilt: 0, trace: [] }; let air = 0, h0 = s.heading, T = thr;
  for (let t = 0; t < secs; t += 1 / fps) {
    if (hold && v) T = Math.max(0, Math.min(1, thr + (v + rise * t - s.vel.length()) * 0.4));
    const dir = bend ? W.off(car.position.x, car.position.z) : null, along = dir ? Math.atan2(-dir[2], dir[1]) : 0; // (which way the road runs here)
    const o = W.off(car.position.x + lx * Math.cos(s.heading) + fz * Math.sin(s.heading), car.position.z - lx * Math.sin(s.heading) + fz * Math.cos(s.heading))[0] - HALF;
    const steer = key(t, s, o, along); d.update(1 / fps, { throttle: hold ? T : thr, brake: brk, steer, handbrake: false, direct });
    if (t >= from) rec.load = Math.max(rec.load, ...s.loads.map((q, i) => (q * m * G) / 4 / (m * G / 4))); rec.up = Math.max(rec.up, s.heave); rec.low = Math.min(rec.low ?? 0, s.heave); rec.hop = Math.max(rec.hop, s.hop); rec.yawMax = Math.max(rec.yawMax, Math.abs(s.yaw) * D);
    rec.Emax = Math.max(rec.Emax, E()); if (s.vel.length() > 2) rec.beta = Math.max(rec.beta, Math.abs(Math.atan2(s.slip, Math.abs(s.speed))) * D);
    air = t >= from && Math.min(...s.loads) === 0 ? air + 1 / fps : 0; rec.air = Math.max(rec.air, air); rec.scrape = Math.max(rec.scrape, s.scrape); if (Math.max(...s.walls) > 0) rec.wallT += 1 / fps;
    if (!(Math.floor((t + 1e-6) * 10) === Math.floor((t - 1 / fps + 1e-6) * 10))) rec.trace.push([+t.toFixed(1), +o.toFixed(2), +((s.heading - along) * D).toFixed(1), +(s.vel.length() * 3.6).toFixed(1), s.lift.map((q) => Math.round(q * 100)).join(), s.walls.map((q) => Math.round(q / 100)).join(), s.loads.map((q) => q.toFixed(1)).join(), +(s.steer * D).toFixed(1)]);
    rec.tilt = Math.max(rec.tilt, Math.abs(s.pitch) * D, Math.abs(s.roll) * D);
    rec.o = o; if (Number.isNaN(s.vel.x)) { rec.nan = true; break; } if (until?.(t, s, o)) { rec.t = t; break; }
  }
  Object.assign(rec, { droop: d.spec.ride?.droop, x: car.position.x, z: car.position.z, v: s.vel.length() * 3.6, turn: (s.heading - h0) * D, lift: [...s.lift], s });
  return rec;
}
// (springs with little droop, race cars and kei vans: a wheel hangs until the body follows it down)
const short = (r) => (r.droop ?? 1) < 0.065;
const f1 = (x) => (x == null ? '-' : (+x).toFixed(1)), up = (r) => Math.max(...r.lift) > 0.1;
export async function all(ids, only) {
  const out = []; const T = async (n, name, f) => { if (only && !only.includes(n)) return; const bad = [], seen = []; for (const id of ids) for (const setup of ['oversteer', 'balanced']) { const r = await f(id, setup); seen.push(r[1]); if (!r[0]) bad.push(`${id.split('-').pop()}/${setup[0]} ${r[1]}`); } out.push(`${n} ${name}: ${bad.length ? 'FAIL ' + bad.join(' | ') : 'ok ' + seen.filter((_, i) => i % 4 === 0).join(' | ')}`); };
  const K = (id, setup, o) => run(id, { setup, ...o });
  for (const kmh of [30, 60, 100]) await T(5, `head-on ${kmh}`, async (id, setup) => { const q = { kmh, deg: 90, hold: false, secs: 1.2, o0: -1 }, r = await K(id, setup, q), c = await K(id, setup, { ...q, edge: 'flat' }), loss = c.v - r.v; return [!r.nan && up(r) && r.up < (kmh < 50 ? 0.27 : 0.33) && r.hop < 0.03 && loss > 0.1 && loss < 4, `up${r.up.toFixed(2)} -${f1(loss)} N${f1(r.load)}`]; });
  for (const deg of [2, 5, 15]) await T(6, `low ${deg}°`, async (id, setup) => { const r = await K(id, setup, { edge: 'low', kmh: 100, deg, hold: false, secs: 1 }); return [r.lift[0] > 0.03 || r.lift[1] > 0.03 ? Math.abs(r.turn) < 2 && r.load < 3.6 : false, `turn${f1(r.turn)} N${f1(r.load)}`]; });
  for (const kmh of [30, 60, 100]) await T(7, `2° ${kmh}`, async (id, setup) => { const r = await K(id, setup, { kmh, deg: 2, hold: false, secs: 0.6 / Math.sin(2 / D) / (kmh / 3.6) + 20 / (kmh / 3.6) }), c = await K(id, setup, { edge: 'flat', kmh, deg: 2, hold: false, secs: 0.6 / Math.sin(2 / D) / (kmh / 3.6) + 20 / (kmh / 3.6) }); return [!up(r) && c.v - r.v < 3 && r.beta < 6, `o${r.o.toFixed(2)} -${f1(c.v - r.v)} b${f1(r.beta)}`]; });
  for (const [kmh, yes] of [[30, 0], [60, 1], [100, 1]]) await T(8, `5° ${kmh}`, async (id, setup) => { const r = await K(id, setup, { kmh, deg: 5, secs: 1.6 }); return [up(r) === !!yes && r.beta < 15, `${up(r) ? 'up' : 'scrub'} b${f1(r.beta)}`]; });
  for (const kmh of [60, 100]) await T(9, `10° ${kmh}`, async (id, setup) => { const r = await K(id, setup, { kmh, deg: 10, secs: 1.5 }); return [up(r) && r.beta < 15, `b${f1(r.beta)} N${f1(r.load)}`]; });
  for (const wet of [0, 1]) await T(10, `6° 60 ${wet ? 'wet' : 'dry'}`, async (id, setup) => { const r = await K(id, setup, { kmh: 60, deg: 6, wet, secs: 1.2 }); return [up(r) === !wet, up(r) ? 'up' : 'scrub']; });
  // (leaning on the kerb its wheels lean too, and it pulls gently to the low side: the driver holds it, with this much at the front wheels)
  await T(11, 'one side up', async (id, setup) => { let hand = 0; const r = await K(id, setup, { kmh: 50, o0: 0.9, secs: 3, from: 1.2, direct: true, key: (t, s, o) => { if (t > 1.5) hand = Math.max(hand, Math.abs(s.steer) * D); return Math.max(-0.1, Math.min(0.1, -0.1 * (o - 0.9) - 0.8 * s.heading)); } }); return [up(r) && r.load < 2.6 && Math.abs(r.turn) < 2 && hand < 1.5, `N${f1(r.load)} roll${f1(r.s.roll * D)} turn${f1(r.turn)} hands${f1(hand)}`]; });
  await T(12, 'off at 5°', async (id, setup) => { const r = await K(id, setup, { kmh: 60, deg: -5, o0: 2.4, secs: 2.6, from: 1 }); return [Math.max(...r.lift) < 0.02 && r.air < (short(r) ? 0.4 : 0.18) && r.load < (short(r) ? 4.7 : 3.2), `air${(r.air * 1000) | 0} N${f1(r.load)} turn${f1(r.turn)}`]; });
  await T(13, 'parked half on', async (id, setup) => { const r = await K(id, setup, { kmh: 0, o0: 0.6, secs: 6, hold: false }), q = await K(id, setup, { kmh: 0, o0: 0.6, secs: 0.02, hold: false }); return [Math.hypot(r.x - q.x, r.z - q.z) < 0.01, `${(Math.hypot(r.x - q.x, r.z - q.z) * 1000).toFixed(1)}mm`]; });
  await T(14, 'in the slot 40', async (id, setup) => { const r = await K(id, setup, { edge: 'open', kmh: 40, o0: 0.44, hold: false, secs: 5.4 }), c = await K(id, setup, { edge: 'flat', kmh: 40, o0: 0.44, hold: false, secs: 5.4 }); return [Math.min(...r.lift) < -0.09 && 40 - r.v < 2 * (40 - c.v) + 0.5 && Math.abs(r.turn) < 1, `-${f1(40 - r.v)}/${f1(40 - c.v)} scr${r.scrape | 0} o${r.o.toFixed(2)} t${f1(r.turn)}`]; });
  await T(20, 'hands off, let in crooked', async (id, setup) => { const r = await K(id, setup, { edge: 'open', kmh: 40, deg: 1, o0: 0.4, secs: 4 }); return [Math.min(...r.lift) < -0.09 && Math.abs(r.turn) < 3, `t${f1(r.turn)} o${r.o.toFixed(2)}`]; });
  for (const kmh of [40, 60]) await T(19, `steer out ${kmh}`, async (id, setup) => { let outT = 0; const c = await K(id, setup, { edge: 'flat', kmh, o0: -3, secs: 1.6, key: (t) => (t > 0.5 ? -1 : 0) }), r = await K(id, setup, { edge: 'open', kmh, o0: 0.44, secs: 3, key: (t, s, o) => { if (o < -0.15 && !outT) outT = t; return t > 0.5 && (!outT || t < outT + 0.1) ? -1 : 0; } }); return [outT > 0 && outT - 0.5 < 15 / (kmh / 3.6) && r.yawMax < c.yawMax * (short(r) ? 2 : 1.45) && r.beta < 15, `${outT ? f1((outT - 0.5) * kmh / 3.6) + 'm' : 'stuck'} yaw${f1(r.yawMax)}/${f1(c.yawMax)} b${f1(r.beta)}`]; });
  for (const deg of [5, 15]) await T(22, `dropping in ${deg}°`, async (id, setup) => { const r = await K(id, setup, { edge: 'open', kmh: 60, deg, secs: 1.5 }); return [!r.nan && r.load < 5.3 && r.beta < 20 && r.tilt < (deg > 9 ? 80 : 50) && !r.s.righted, `tilt${f1(r.tilt)} o${r.o.toFixed(2)} N${f1(r.load)} b${f1(r.beta)}`]; });
  await T(22, 'out in first gear', async (id, setup) => { const r = await K(id, setup, { edge: 'open', kmh: 0, o0: 0.44, hold: false, thr: 0.4, secs: 9, key: () => -1, until: (t, s, o) => o < -0.3 }), q = r.t > 0 ? r : await K(id, setup, { edge: 'open', kmh: 0, o0: 0.44, hold: false, thr: 0.8, secs: 9, key: () => -1, until: (t, s, o) => o < -0.3 }); return [q.t > 0, `${f1(q.t)}s${q === r ? '' : ' (more gas)'}`]; });
  await T(3, 'energy', async (id, setup) => { let worst = 0; for (const o of [{ deg: 10, kmh: 60 }, { deg: 3, kmh: 100 }, { deg: 8, kmh: 60, edge: 'open' }, { deg: -8, kmh: 60, o0: 0.8 }]) { const r = await K(id, setup, { ...o, hold: false, secs: 2 }); worst = Math.max(worst, r.Emax / r.E0 - 1); } return [worst < 0.01, `+${(worst * 100).toFixed(2)}%`]; });
  await T(4, '30/144 fps', async (id, setup) => { const [a, b] = [await K(id, setup, { deg: 10, kmh: 60, fps: 30, secs: 1.2, hold: false }), await K(id, setup, { deg: 10, kmh: 60, fps: 144, secs: 1.2, hold: false })]; return [Math.abs(a.v - b.v) < 1 && Math.abs(a.x - b.x) < 0.3, `dx${(a.x - b.x).toFixed(2)} dv${f1(a.v - b.v)}`]; });
  // The hook: round a 40 m bend, inner wheels at the edge, the speed rising slowly until they leave it (or the road's own line).
  // (the road's limit: the fastest a held key still turns inside that line)
  const line = 40 - 4.5 + 0.5, road1 = async (id, setup) => { let v = 45; for (; v < 110; v += 1.5) { const r = await K(id, setup, { edge: 'flat', kmh: v, o0: -90, secs: 1.4, key: () => 1 }); if (r.s.vel.length() / Math.abs(r.s.yaw) > line) break; } return v - 1.5; };
  // (already turning with the bend, the key eased on: from dead straight a tyre's first swing throws the wheel over the far lip)
  const slot = (id, setup, edge, key) => K(id, setup, { edge, kmh: 45, o0: 0.42, bend: 40, secs: 40, rise: 0.4, turning: true, key: (t) => key * Math.min(1, 0.4 + t), until: (t, s, o) => t > 2 && (o < -0.5 || o > 2) });
  await T(15, 'gutter run', async (id, setup) => { const a = await road1(id, setup), c = await slot(id, setup, 'open', 0.7), h = await slot(id, setup, 'open', 0.25); return [Math.max(c.v, h.v) > a * 1.02 && Math.max(c.v, h.v) < a * 1.2 && c.beta < 25 && c.load < 5.1, `road ${f1(a)} gutter ${f1(c.v)}/${f1(h.v)} b${f1(c.beta)} N${f1(c.load)}`]; });
  return out;
}
