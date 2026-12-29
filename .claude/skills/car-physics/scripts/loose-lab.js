// Loose-ground lab: what gravel, packed dirt, turf and earth do to a car (design/physics/130-loose-ground.md, section 7).
//
//   const L = await import('/.claude/skills/car-physics/scripts/loose-lab.js');
//   await L.all('toyota-gt86')            one car, every test; L.stop / side / slide / split / drift / track / park alone
//
// Flat, open ground of one kind (or two, side by side), the game's own SURFACES; keys as in handling-lab.js.
import { rig, KEYS } from './handling-lab.js';
import { SURFACES } from '../../../../src/world/track.js';

const DT = 1 / 60, G = 9.81, D = 57.2958, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
export const of = (name, wet = false) => { const s = SURFACES[name]; return { ...s, grip: wet ? s.wet ?? s.grip * 0.76 : s.grip }; };
const on = (R, left, right = left, more = {}) => R.d.setWorld({ surface: (x) => (x > 0 ? left : right), ...more }); // (+x is the car's left at heading 0)

// Metres from kmh to rest: with the ABS, and with every wheel locked from the start.
export async function stop(id, name, { wet = false, kmh = 60 } = {}) {
  const out = {};
  for (const abs of [true, false]) {
    const R = await rig(id, { abs, setup: 'balanced' }); on(R, of('asphalt')); R.fresh(); R.runUp(kmh, KEYS(true)); on(R, of(name, wet));
    const p = R.car.position.clone(); let t = 0; while (R.v() > 0.3 && t < 20) { R.d.update(DT, { throttle: 0, brake: 1, steer: 0, handbrake: abs ? 0 : 1 }); t += DT; }
    out[abs ? 'abs' : 'locked'] = r1(R.car.position.distanceTo(p));
  }
  out.longer = Math.round((out.abs / out.locked - 1) * 100); return out;
}
// The front axle's side force as the wheels are turned across it, in g of its own load: at its best, and at 25° of slip.
export async function side(id, name, { wet = false, kmh = 50 } = {}) {
  const R = await rig(id, { setup: 'balanced' }); on(R, of(name, wet)); const P = []; R.fresh(); R.runUp(kmh, KEYS(false));
  for (let t = 0; t < 1.5; t += DT) { R.d.update(DT, { throttle: 0.15, brake: 0, steer: Math.min(1, t / 1.2), direct: true, handbrake: 0 }); P.push([Math.abs(R.s.frontAlpha) * D, Math.abs(R.s.lateral) / G]); }
  const top = P.reduce((a, b) => (b[1] > a[1] ? b : a)), far = P.find((q) => q[0] >= 25);
  return { best: r2(top[1]), atDeg: r1(top[0]), at25: far ? r2(far[1]) : null };
}
// Thrown sideways at v m/s: metres to rest.
export async function slide(id, name, v = 10) {
  const R = await rig(id, { setup: 'balanced' }); on(R, of(name)); R.fresh(); R.d.roll(v, 0); const p = R.car.position.clone(); let t = 0;
  while (R.v() > 0.3 && t < 8) { R.d.update(DT, { throttle: 0, brake: 0, steer: 0, handbrake: 1 }); t += DT; }
  return { m: r1(R.car.position.distanceTo(p)), over: !!R.s.over, turned: Math.round(Math.abs(R.s.heading) * D) };
}
// Left wheels off the road at 80. S held 0.5 s, then let go (yaw °/s, beta °): how far it swings. The same with every wheel
// locked (told, not judged: without ABS a real car swings right round). No keys: metres it is drawn aside in 2 s.
export async function split(id, name, { setup = 'balanced', wet = false, kmh = 80 } = {}) {
  const out = {};
  for (const how of ['key', 'locked', 'none']) {
    const R = await rig(id, { setup }), road = of('asphalt'), off = of(name, wet); on(R, road); R.fresh(); const keys = KEYS(false, R.d.frontSlip), thr = R.runUp(kmh, keys);
    const x0 = R.car.position.x; R.d.setWorld({ surface: (x) => (x > x0 ? off : road) }); let yaw = 0, b = 0;
    for (let t = 0; t < 2; t += DT) { const k = how === 'key' ? keys(false, t < 0.5) : how === 'locked' ? { throttle: 0, brake: t < 0.5 ? 1 : 0 } : { throttle: thr, brake: 0 }; R.d.update(DT, { ...k, steer: 0, handbrake: 0 }); yaw = Math.max(yaw, Math.abs(R.s.yaw) * D); b = Math.max(b, Math.abs(R.beta()) * D); }
    if (how === 'none') out.aside = r2(R.car.position.x - x0); else out[how] = { yaw: r1(yaw), beta: r1(b) };
  }
  return out;
}
// A key held `secs` at a true cruise: loose ground costs several times the throttle, and handling-lab's one second of settling
// leaves the foot far too deep there (a power slide, not a held key), so 4 s, and the mean of the last two.
export function hold(R, kmh, secs, each) {
  R.fresh(); let thr = R.runUp(kmh, KEYS(false)), sum = 0, n = 0;
  for (let t = 0; t < 4; t += DT) { thr = Math.min(1, Math.max(0, thr + (kmh / 3.6 - R.v()) * 0.02 - R.s.accel * 0.004)); R.d.update(DT, { throttle: thr, brake: 0, steer: 0, handbrake: 0 }); if (t >= 2) { sum += thr; n++; } }
  for (let t = DT; t <= secs + 1e-9; t += DT) { R.d.update(DT, { throttle: sum / n, brake: 0, steer: 1, handbrake: 0 }); each?.(t); }
  return sum / n;
}
// A key held 3 s at kmh, then the same thrown sideways on the handbrake and caught on the keys.
export async function drift(id, name, { setup = 'balanced', kmh = 50, wet = false } = {}) {
  const R = await rig(id, { setup }), S = of(name, wet); on(R, S); let g = 0, top = 0;
  const thr = hold(R, kmh, 3, (t) => { const b = Math.abs(R.beta()) * D; top = Math.max(top, b); if (t > 0.6 && t < 1.2) g = Math.max(g, Math.abs(R.s.yaw) * R.v() / G); });
  const front = R.s.frontAlpha * D; R.fresh(); const keys = KEYS(false, R.d.frontSlip); R.runUp(60, keys); let phase = 0, sign = 0, whip = 0, kick = 0, spun = top > 75;
  for (let t = 0; t < 5; t += DT) {
    const b = R.beta(), bd = Math.abs(b) * D; let steer = 0, hb = 0;
    if (phase === 0) { steer = 1; hb = 1; kick = Math.max(kick, bd); if (bd > 20 || t > 1.2) { phase = 1; sign = Math.sign(b); } }
    else if (phase === 1) { steer = sign; if ((Math.sign(R.s.yaw) === sign && Math.abs(R.s.yaw) > 0.1) || bd < 4) phase = 2; }
    R.d.update(DT, { ...keys(false, false), steer, handbrake: hb }); if (phase === 2 && Math.sign(b) === -sign) whip = Math.max(whip, bd); if (bd > 75) spun = true;
  }
  return { thr: r2(thr), g: r2(g), beta: r1(top), front: r1(front), kick: r1(kick), whip: r1(whip), spun };
}
// Parked across a 10 % slope for 10 s: mm it creeps.
export async function park(id, name) {
  const R = await rig(id), k = 0.1; on(R, of(name), of(name), { ground: (x) => ({ y: k * x, gx: k, gz: 0, hxx: 0, hxz: 0, hzz: 0 }) }); R.fresh(); const go = (n) => { for (let i = 0; i < n; i++) R.d.update(DT, { throttle: 0, brake: 0, steer: 0, handbrake: 1 }); };
  go(60); const p = R.car.position.clone(); go(600); return Math.round(R.car.position.distanceTo(p) * 1000);
}
// 0-60 km/h: floored, and with a foot that keeps the wheels under 20 % of slip.
export async function pull(id, name) {
  const out = {};
  for (const fed of [false, true]) { const R = await rig(id); on(R, of(name)); R.fresh(); let t = 0, th = 1; while (R.v() < 60 / 3.6 && t < 30) { const sl = R.s.spin / Math.max(3, R.v()); th = fed ? Math.min(1, Math.max(0.15, th + (0.25 - sl) * 12 * DT)) : 1; R.d.update(DT, { throttle: th, brake: 0, steer: 0, handbrake: 0 }); t += DT; } out[fed ? 'fed' : 'floored'] = r2(t); }
  return out;
}
export async function all(id = 'toyota-gt86') {
  const out = {};
  for (const n of ['asphalt', 'shoulder', 'dirt', 'gravel', 'grass', 'earth']) out[n] = { stop: await stop(id, n), side: await side(id, n), slide: await slide(id, n), split: await split(id, n), drift: await drift(id, n), park: await park(id, n), pull: await pull(id, n) };
  out.wetGrass = { stop: await stop(id, 'grass', { wet: true }), split: await split(id, 'grass', { wet: true }) }; out.wetGravel = await stop(id, 'gravel', { wet: true }); out.wetDirt = await stop(id, 'dirt', { wet: true });
  return out;
}

// Every car, both setups: what breaks a rule. A held key must not spin it (25° at most), a slide of 20° must be caught with
// under 8° of swing back, and two wheels on turf or gravel under a normal press of S must not swing it past 10°.
export async function every(ids, kinds = ['dirt', 'gravel', 'grass', 'earth'], T = { rows: [], fails: [] }) {
  for (const id of ids) for (const setup of ['oversteer', 'balanced']) {
    const row = { id, setup };
    for (const n of kinds) { const q = (row[n] = await drift(id, n, { setup })); if (q.beta > 25 || q.spun || q.whip > 8) T.fails.push(`${id} ${setup[0]} ${n} held ${q.beta} whip ${q.whip}${q.spun ? ' SPUN' : ''}`); }
    for (const n of ['grass', 'gravel']) { const q = (row['split ' + n] = await split(id, n, { setup })); if (q.key.beta > 10) T.fails.push(`${id} ${setup[0]} split ${n} ${q.key.beta}`); }
    T.rows.push(row); await new Promise((r) => setTimeout(r, 0));
  }
  T.done = true; return T;
}
