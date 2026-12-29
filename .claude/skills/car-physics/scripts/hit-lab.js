// Hit lab (design/physics/134-hits.md, section 7): a car run into a straight wall, and into another car, on a flat pad.
//
//   const L = await import('/.claude/skills/car-physics/scripts/hit-lab.js');
//   await L.wall('toyota-ae86', { kmh: 60, deg: 20, kind: 'rail' })   one hit, pedals off
//   await L.one('toyota-ae86')                                        the sheet's table for one car
//   await L.every(ids)                                                the pass marks, every car
import { rig } from './handling-lab.js';
import { hold } from './loose-lab.js';
import { carContact } from '/src/race/race.js';
const D = 57.2958, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ROAD = { name: 'asphalt', grip: 1, rolling: 0, drag: 0 }, SKY = { air: 20, road: 28, wet: 0, snow: 0, rain: 0 };
const energy = (s) => 0.5 * s.mass * s.vel.lengthSq() + 0.5 * s.yawInertia * s.yaw * s.yaw;
const put = (R, kmh, deg, x = 0, z = 0) => { R.d.setStart({ x, z, heading: deg / D }); R.d.reset(); R.d.roll((kmh / 3.6) * Math.sin(deg / D), (kmh / 3.6) * Math.cos(deg / D)); };

// A wall along z on the +x side; the car comes at it `deg` off its line (90: square on), pedals off (or `input`).
export async function wall(id, { kmh = 60, deg = 90, kind = 'rail', hz = 60, secs = 1, input = {}, setup = 'balanced', gap = 0.15 } = {}) {
  const R = await rig(id, { setup }), s = R.s, dt = 1 / hz; let X = Infinity, touch = 0; const pts = [];
  R.d.setWorld({ surface: () => ROAD, sky: () => SKY, collide: (x, z) => (pts.push(x), x > X ? { nx: -1, nz: 0, pen: x - X, rock: kind === 'rock', kind } : null) });
  put(R, kmh, deg); R.d.update(dt, input); X = Math.max(...pts) + gap; const v0 = s.vel.length();
  let t = -1, yaw = 0, turn = 0, h0 = s.heading, back = 0, first = null, nod = 0, lean = 0, e0 = energy(s), rose = 0, away = 0, up = 0;
  for (let i = 0; i < 6 * hz && t < secs; i++) {
    const before = energy(s); R.d.update(dt, { throttle: 0, brake: 0, steer: 0, handbrake: 0, ...input });
    if (s.hit > 0) { touch++; if (t < 0) { t = 0; first = s.vel.length(); rose = energy(s) / before; } }
    if (t < 0) { h0 = s.heading; continue; } t += dt; yaw = Math.max(yaw, Math.abs(s.yaw) * D); turn = Math.max(turn, Math.abs(wrap(s.heading - h0)) * D); back = Math.max(back, -s.vel.x); nod = Math.max(nod, Math.abs(s.pitch) * D); lean = Math.max(lean, Math.abs(s.roll) * D); up = Math.max(up, s.hop ?? 0);
    if (s.vel.x < 0) away = Math.max(away, Math.atan2(-s.vel.x, Math.abs(s.vel.y)) * D);
  }
  return { first: r1(first * 3.6), after: r1(s.vel.length() * 3.6), kept: Math.round(100 * s.vel.length() / v0), yaw: r1(yaw), turn: r1(turn), back: r1(back * 3.6), away: r1(away), nod: r1(nod), lean: r1(lean), up: r2(up), touch, e: r2(rose), dv: s.impact ? r1(s.impact.dv * 3.6) : undefined };
}
// Pressed along a straight wall at speed by a key held toward it: how far it bounces off, how much its nose shakes, what it costs.
export async function lean(id, { kmh = 80, secs = 3, kind = 'rail' } = {}) {
  const R = await rig(id, { setup: 'balanced' }), s = R.s; let X = Infinity; const pts = [];
  R.d.setWorld({ surface: () => ROAD, sky: () => SKY, collide: (x, z) => (pts.push(x), x > X ? { nx: -1, nz: 0, pen: x - X, rock: kind === 'rock', kind } : null) });
  const thr = hold(R, kmh, 0); pts.length = 0; R.d.update(1 / 60, { throttle: thr }); X = Math.max(...pts) + 0.02; let off = 0, shake = 0, n = 0, was = 0; const v0 = s.vel.length();
  for (let t = 0; t < secs; t += 1 / 60) { pts.length = 0; R.d.update(1 / 60, { throttle: thr, steer: 1 }); if (t > 1) { off = Math.max(off, X - Math.max(...pts)); shake += Math.abs(s.yaw - was) * D; n++; } was = s.yaw; }
  return { off: r1(off * 100), shake: r2(shake / n), kept: Math.round(100 * s.vel.length() / v0) };
}
// Car B at vb, car A into it at va (both along z): squarely, or onto its rear corner (side: m between their middles).
export async function cars(idA, idB, { va = 80, vb = 30, side = 0, secs = 1.5, gap = 6 } = {}) {
  const A = await rig(idA, { setup: 'balanced' }), B = await rig(idB, { setup: 'balanced' }), w = { surface: () => ROAD, sky: () => SKY }; A.d.setWorld(w); B.d.setWorld(w);
  if (A.car === B.car) throw new Error('two different cars, please');
  put(A, va, 0); put(B, vb, 0, side, gap); let hit = 0, t = -1, a0, b0, a1, b1, yaw = 0, e0 = 0, e1 = 0;
  for (let i = 0; i < 400 && t < secs; i++) { for (const q of [A, B]) q.d.update(1 / 60, {}); a0 = A.v(); b0 = B.v(); e0 = energy(A.s) + energy(B.s); const h = carContact({ car: A.car, driver: A.d }, { car: B.car, driver: B.d }); if (h > 0.3 && t < 0) { t = 0; hit = h; a1 = [a0, A.v()]; b1 = [b0, B.v()]; e1 = (energy(A.s) + energy(B.s)) / e0; } if (t >= 0) { t += 1 / 60; yaw = Math.max(yaw, Math.abs(B.s.yaw) * D); } }
  return { closing: r1(hit * 3.6), A: a1?.map((v) => r1(v * 3.6)), B: b1?.map((v) => r1(v * 3.6)), e: a1 ? r2((b1[1] - a1[1]) / (a1[0] - b1[0])) : null, turned: r1(yaw), energy: r2(e1) };
}
const ROWS = [['60 90', { deg: 90 }], ['60 88', { deg: 88 }], ['30 90', { kmh: 30, deg: 90 }], ['60 20', { deg: 20 }], ['60 20 rock', { deg: 20, kind: 'rock' }], ['60 20 concrete', { deg: 20, kind: 'concrete' }], ['60 45', { deg: 45 }], ['100 10', { kmh: 100, deg: 10 }], ['100 20', { kmh: 100, deg: 20 }], ['60 20 at 144', { deg: 20, hz: 144 }]];
export async function one(id = 'toyota-ae86') { const o = {}; for (const [k, a] of ROWS) o[k] = await wall(id, a); o.lean = await lean(id); return o; }
export async function every(ids, T = { rows: [], fails: [] }) {
  for (const id of ids) {
    const sq = await wall(id, { deg: 90 }), sl = await wall(id, { deg: 88 }), g = await wall(id, { deg: 20 }), k = await wall(id, { deg: 45 }), f = await wall(id, { kmh: 100, deg: 10 }), n = await wall(id, { kmh: 30, deg: 90, secs: 1.5 }), l = await lean(id), bad = [];
    if (sq.yaw > 10) bad.push('square spins ' + sq.yaw); if (sq.back < 3 || sq.back > 7) bad.push('rebound ' + sq.back); if (sl.yaw > 80) bad.push('near square ' + sl.yaw); if (g.kept < 68 || g.kept > 88) bad.push('20 keeps ' + g.kept); if (k.kept < 15 || k.kept > 52 || k.turn > 90) bad.push('45 keeps ' + k.kept + ' turns ' + k.turn); if (f.kept < 84 || f.kept > 95 || f.away > 6) bad.push('10 keeps ' + f.kept + ' away ' + f.away); if (n.nod < 0.8 || n.nod > 6) bad.push('nod ' + n.nod); if (l.off > 1 || l.shake > 2) bad.push('lean ' + JSON.stringify(l)); if (Math.max(sq.e, sl.e, g.e, k.e, f.e, n.e) > 1) bad.push('energy');
    T.rows.push({ id, sq, sl, g, k, f, n, l }); if (bad.length) T.fails.push(id + ': ' + bad.join(' · ')); await new Promise((r) => setTimeout(r, 0));
  } T.done = true; return T;
}
// A bend of `R` m to the right with a rail 3.5 m outside the line: flat out leaning on the rail, against the fastest the car drives it on
// a held line. Both start at kmh; speeds after `secs`, km/h.
const STEER = -1; // (the key toward −x)
export async function ride(id, { R: rad = 100, kmh = 100, secs = 4, kind = 'rail' } = {}) {
  const o = {};
  for (const way of ['driven', 'leaning']) {
    const R = await rig(id, { setup: 'balanced', tc: true }), s = R.s; put(R, kmh, 0);
    R.d.setWorld({ surface: () => ROAD, sky: () => SKY, collide: way === 'driven' ? null : (x, z) => { const d = Math.hypot(x + rad, z), pen = d - rad - 1.5; return pen > 0 ? { nx: -(x + rad) / d, nz: -z / d, pen, rock: false, kind } : null; } }); // (the bend's middle is at −x: a turn to −x)
    let best = 0, sum = 0, n = 0, wide = 0;
    for (let t = 0; t < secs; t += 1 / 60) {
      const x = R.car.position.x + rad, z = R.car.position.z, d = Math.hypot(x, z), head = Math.atan2(-z, x), err = wrap(s.heading - head), off = d - rad;
      if (way === 'driven') { const cap = off > 0.6 ? 0 : 1; R.d.update(1 / 60, { throttle: cap, steer: Math.max(-1, Math.min(1, STEER * (off * 0.5 + err * 6 + (s.vel.length() * 0.02)))), brake: off > 1.5 ? 0.3 : 0 }); }
      else R.d.update(1 / 60, { throttle: 1, steer: STEER * 0.4 });
      wide = Math.max(wide, off); if (t > secs - 1) { sum += s.vel.length(); n++; }
    }
    o[way] = r1(sum / n * 3.6); o[way + 'Wide'] = r1(wide);
  }
  o.limit = r1(Math.sqrt(9.81 * rad) * 3.6); return o;
}
