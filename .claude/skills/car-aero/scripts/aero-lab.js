// Aero lab: measures what the air does to each car, on the handling lab's headless rig
// (real drive.js physics, keyboard inputs, flat open pad). Read-only.
//
//   const A = await import('/.claude/skills/car-aero/scripts/aero-lab.js');
//   await A.run(['toyota-gt86', 'ferrari-488-gt3'])   // or A.run() for every car
//   A.table()                                         // one line per car
//   A.last                                            // full rows
//
// Per car:
//   shape    measured frontal / side area (m², at the real car's length), scale, cdA, cdASide
//   vmax     flat-out top speed (km/h) and what stops it: 'drag' or 'revs' (limiter in top)
//   at200    downforce front / rear (N, + presses, − lifts), balance (% front), drag (N)
//            at 200 km/h (or 90 % of vmax if slower)
//   r150     key held at 150 km/h, 0.6–0.8 s: radius (m) and lateral g, with the car's aero
//            and with its lift/downforce switched off (dR: what the aero is worth)
//   held150  3 s held at 150 km/h: β at 3 s, balanced setup (law: < 15°, no spin) and
//            oversteer setup (reported: a drift setup may be loose at speed)
//   slide    coasting at 90 km/h, sliding 30°: deceleration from the air (m/s²) vs straight,
//            and the air's yaw moment (N·m, + turns the slide wider) vs the yaw inertia (rad/s²)

import { rig } from '../../car-physics/scripts/handling-lab.js';

const DT = 1 / 60, D = 57.2958, KMH = 3.6;
const r0 = (x) => Math.round(x), r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

export let last = [];

// Published top speeds (km/h) of the variant each car's stock spec is, where known: a
// drag-limited vmax far off one of these means the drag (or the losses) is wrong.
export const REAL_VMAX = {
  'toyota-gt86': 226, 'toyota-gr86': 226, 'ferrari-daytona-sp3': 340, 'mazda-rx7': 250, 'lotus-elise': 200,
  'porsche-cayman': 283, 'nissan-gtr': 315, 'dodge-viper': 285, 'mitsubishi-evo': 242, 'toyota-supra': 250,
  'ford-mustang-67': 200, 'corvette-c7': 290, 'corvette-stingray': 290, 'porsche-911-996': 285, 'ford-focus-rs': 266,
  'nissan-fairlady-z-s30': 200, 'alfa-romeo-4c': 258, 'honda-s2000': 240, 'mclaren-765lt': 330, 'ferrari-f599': 330, 'honda-civic-type-r': 272,
};

// Straight line, wheel kept on the heading.
const straight = (R, thr) => R.d.update(DT, { throttle: thr, brake: 0, steer: Math.max(-1, Math.min(1, -R.s.heading * 2 - R.s.yaw * 0.5)), direct: true, handbrake: 0 });

function topSpeed(R) {
  R.fresh();
  let best = 0, since = 0, t = 0;
  while (t < 150 && since < 6) {
    straight(R, 1); t += DT;
    const v = R.v();
    if (v > best + 0.05) { best = v; since = 0; } else since += DT;
  }
  const s = R.s, sp = R.spec, top = sp.gears.length;
  const revs = s.gear === top && s.rpm > sp.engine.redline - 300;
  return { kmh: r0(best * KMH), by: revs ? 'revs' : 'drag', t: r0(t) };
}

function at(R, kmh) {
  R.fresh();
  R.runUp(kmh, () => ({ throttle: 1, brake: 0 }));
  const a = R.s.aero, down = a.downF + a.downR;
  return { kmh: r0(kmh), downF: r0(a.downF), downR: r0(a.downR), bal: down ? r0((100 * a.downF) / down) : null, drag: r0(-a.drag) };
}

function corner150(R) {
  const rad = [], g = [];
  R.corner(150, 0.8, (t) => { if (t >= 0.6) { rad.push(R.v() / Math.max(1e-3, Math.abs(R.s.yaw))); g.push(Math.abs(R.s.lateral) / 9.81); } });
  return { R: r0(med(rad)), g: r2(med(g)) };
}

function held150(R) {
  let b3 = 0, spun = false;
  R.corner(150, 3, () => { const b = Math.abs(R.beta()) * D; if (b > 60) spun = true; b3 = b; });
  return { beta3s: r1(b3), spun, pass: !spun && b3 < 15 };
}

// Coast at 90 km/h with the velocity turned 30° off the nose; one frame of forces.
function slide(R) {
  const one = (deg) => {
    R.fresh();
    R.runUp(90, () => ({ throttle: 1, brake: 0 }));
    const s = R.s, v = R.v(), h = s.heading, b = deg / D;
    s.vel.set(Math.sin(h + b) * v, Math.cos(h + b) * v);
    s.yaw = 0;
    R.d.update(1 / 360, { throttle: 0, brake: 0, steer: 0, handbrake: 0 });
    const a = s.aero;
    const fwd = [Math.sin(h), Math.cos(h)], side = [fwd[1], -fwd[0]];
    const vx = s.vel.x / v, vz = s.vel.y / v;
    // air force along the travel: decel from the air only
    const fx = a.drag * (fwd[0] * vx + fwd[1] * vz) + a.side * (side[0] * vx + side[1] * vz);
    // yaw moment signed + when it turns the car further into the slide
    return { decel: -fx / R.spec.mass, yawNm: a.yaw * Math.sign(-s.slip || 1) };
  };
  const s0 = one(0), s30 = one(30);
  return { straight: r2(s0.decel), at30: r2(s30.decel), yawNm: r0(s30.yawNm) };
}

export async function run(ids, o = {}) {
  if (!ids) ids = (await import('../../../../src/cars/cars.js')).MODELS.map((m) => m.id);
  last = [];
  for (const id of ids) {
    const R = await rig(id, { setup: o.setup ?? 'oversteer', parts: o.parts });
    const ae = R.d.aero, sp = R.spec;
    const row = {
      id, mass: sp.mass, cd: sp.cd, clA: sp.clA, aeroFront: sp.aeroFront,
      shape: { area: r2(ae.area), side: r2(ae.sideArea), scale: r2(ae.scale), cdA: r2(ae.cdA), cdASide: r2(ae.cdASide), copArm: r2(ae.copArm) },
    };
    row.vmax = topSpeed(R);
    row.at200 = at(R, Math.min(200, row.vmax.kmh * 0.9));
    if (row.vmax.kmh > 165) {
      row.r150 = corner150(R);
      const keep = [sp.clA, sp.clAF, sp.clAR]; sp.clA = sp.clAF = sp.clAR = 0;
      const noAero = corner150(R);
      [sp.clA, sp.clAF, sp.clAR] = keep;
      row.r150.noAeroR = noAero.R; row.r150.noAeroG = noAero.g;
      row.held150 = held150(await rig(id, { setup: 'balanced', parts: o.parts }));
      row.held150o = held150(R);
    }
    row.slide = slide(R);
    last.push(row);
  }
  return table();
}

export function table(rows = last) {
  return rows.map((r) => {
    const s = r.shape, c = r.r150, h = r.held150, a = r.at200;
    const real = REAL_VMAX[r.id];
    return `${r.id.padEnd(24)} A ${s.area} side ${s.side} ×${s.scale} | cdA ${s.cdA} | vmax ${r.vmax.kmh} (${r.vmax.by}${real ? `, real ${real}, ${r.vmax.kmh > real ? '+' : ''}${Math.round(100 * (r.vmax.kmh / real - 1))}%` : ''}) | @${a.kmh} F ${a.downF} R ${a.downR} N bal ${a.bal ?? '-'}% drag ${a.drag} N`
      + (c ? ` | R150 ${c.R} m ${c.g}g (no aero ${c.noAeroR} m ${c.noAeroG}g)` : '')
      + (h ? ` | held150 bal β${h.beta3s}${h.spun ? ' SPUN' : ''} / over β${r.held150o.beta3s}${r.held150o.spun ? ' SPUN' : ''}` : '')
      + ` | slide decel ${r.slide.at30} vs ${r.slide.straight} m/s², yaw ${r.slide.yawNm} N·m`
      + (h && !h.pass ? ' | FAIL held150' : '');
  });
}
