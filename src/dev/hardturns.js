// Dev: hard lefts and hard rights on open ground, with the steering keys as a player
// presses them: full key, held, then straight over to the other key. Holds the speed
// with the throttle. Draws the path: orange while turning left, blue while turning right,
// red while braking. A 0 in `keys` is a straight (`straight` s, back up to speed).
// `brake` > 0 trail-brakes: that much pedal for the first `brakeFor` s of each turn,
// then holds whatever speed is left.
//
//   const tt = await import('./src/dev/turntest.js'); await tt.setup(viewer);
//   const ht = await import('./src/dev/hardturns.js'); ht.run(viewer, { kmh: 60, hold: 2, keys: [1, -1, 1, -1] })
//   window.__hard.done / .result
import * as THREE from 'three';

const LEFT = new THREE.Color(0xff8a2a), RIGHT = new THREE.Color(0x3a8cff), STRAIGHT = new THREE.Color(0xffffff), BRAKE = new THREE.Color(0xff2a2a);

export function run(V, { kmh = 60, hold = 2, keys = [1, -1, 1, -1], x = 0, z = 0, brake = 0, brakeFor = 0.8, straight = 2.5 } = {}) {
  const d = V.driver, s = d.state, scene = V.driveCar.parent;
  d.setStart({ x, z, heading: 0 });
  d.reset();
  const max = 8000, pos = new Float32Array(max * 3), col = new Float32Array(max * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setDrawRange(0, 0);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false }));
  line.renderOrder = 10;
  line.frustumCulled = false;
  scene.add(line);
  const rec = { line, n: 0, phase: 'speed up', seg: -1, t: 0, segs: [], done: false };
  window.__hard = rec;
  let thr = 0.3, hp = 0, vt = kmh / 3.6;
  window.__autopilot = (dt) => {
    const p = V.driveCar.position;
    const v = s.vel.length(), hv = Math.atan2(s.vel.x, s.vel.y);
    const key = rec.phase === 'turns' ? keys[rec.seg] : 0;
    const braking = key !== 0 && brake > 0 && rec.t < brakeFor;
    if (rec.n < max) {
      pos.set([p.x, 0.06, p.z], rec.n * 3);
      (braking ? BRAKE : key > 0 ? LEFT : key < 0 ? RIGHT : STRAIGHT).toArray(col, rec.n * 3);
      rec.n++; geo.setDrawRange(0, rec.n); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    }
    let out;
    if (rec.phase === 'speed up') {
      out = { throttle: 1, brake: 0, steer: 0, handbrake: 0 };
      if (v >= kmh / 3.6) { rec.phase = 'turns'; rec.seg = 0; rec.t = 0; hp = hv; thr = 0.4; rec.segs.push({ key: keys[0], turned: 0, g: 0, beta: 0, minKmh: 999 }); }
    } else if (rec.phase === 'turns') {
      if (key === 0) vt = kmh / 3.6;
      else if (braking || brake === 0) vt = brake === 0 ? kmh / 3.6 : v;
      thr = Math.max(0, Math.min(1, thr + (vt - v) * 0.05));
      let w = hv - hp; w = Math.atan2(Math.sin(w), Math.cos(w)); hp = hv;
      const sg = rec.segs[rec.seg];
      sg.turned += w; rec.t += dt;
      sg.g = Math.max(sg.g, Math.abs(s.netCar.y) / s.mass / 9.81);
      sg.beta = Math.max(sg.beta, Math.abs(Math.atan2(s.slip, Math.abs(s.speed))) * 57.3);
      sg.minKmh = Math.min(sg.minKmh, v * 3.6);
      out = braking ? { throttle: 0, brake, steer: key, handbrake: 0 } : { throttle: key === 0 && v < vt - 0.5 ? 1 : thr, brake: 0, steer: key, handbrake: 0 };
      if (rec.t >= (key === 0 ? straight : hold)) {
        rec.seg++; rec.t = 0;
        if (rec.seg >= keys.length) rec.phase = 'stop';
        else rec.segs.push({ key: keys[rec.seg], turned: 0, g: 0, beta: 0, minKmh: 999 });
      }
    } else {
      out = { throttle: 0, brake: 0.6, steer: 0, handbrake: 0 };
      if (v < 0.3) { rec.done = true; window.__autopilot = null; }
    }
    rec.result = rec.segs.filter((g) => g.key !== 0).map((g) => ({ dir: g.key > 0 ? 'LEFT' : 'RIGHT', turnedDeg: Math.round(Math.abs(g.turned) * 57.3), peakG: +g.g.toFixed(2), maxBeta: Math.round(g.beta), minKmh: Math.round(g.minKmh) }));
    const g = rec.segs[rec.seg];
    out.label = `HARD TURNS · ${kmh} km/h${brake ? ` · brake ${Math.round(brake * 100)}%` : ''} · ${rec.phase === 'turns' ? key === 0 ? 'STRAIGHT' : `${key > 0 ? 'A (LEFT)' : 'D (RIGHT)'}${braking ? ' + S' : ''} HELD ${rec.t.toFixed(1)} s · ${Math.round(Math.abs(g.turned) * 57.3)}°` : rec.phase.toUpperCase()}`;
    return out;
  };
  return 'running';
}
