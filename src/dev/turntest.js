// Dev: turning test on open, flat ground. Speeds up straight to a target speed, then
// turns at a fixed steering input while holding that speed, drawing its path.
//
//   const tt = await import('./src/dev/turntest.js'); await tt.setup(viewer);
//   tt.run({ kmh: 90, steer: 1, color: 0xff8a2a, x: 0 })
//   tt.topView(true) / tt.topView(false)
import * as THREE from 'three';

let V, scene, trails = [], saved = null, flat = true;

export async function setup(viewer) {
  V = viewer;
  scene = V.driveCar.parent;
  // Empty space: hide the road and its scenery, show the flat ground and grid.
  if (V.track) V.track.group.visible = false;
  scene.traverse((o) => { if (o.isGridHelper || (o.isMesh && o.geometry?.type === 'CircleGeometry' && o.geometry.parameters.radius > 100)) o.visible = true; });
  if (scene.fog) { saved = { fog: scene.fog.far }; scene.fog.far = 2000; }
  V.driver.setWorld({ surface: () => ({ name: 'asphalt', grip: 1, rolling: 0, drag: 0 }) });
  return 'open ground';
}

export function clear() { for (const t of trails) scene.remove(t.line); trails = []; }

// One run: start at (x, 0) heading +z, speed up, then turn at `steer` holding `kmh`.
export function run({ kmh = 90, steer = 1, color = 0xff8a2a, x = 0, z = 0, turns = 1 } = {}) {
  const d = V.driver, s = d.state;
  d.setStart({ x, z, heading: 0 });
  d.reset();
  const max = 6000, pos = new Float32Array(max * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setDrawRange(0, 0);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, depthTest: false }));
  line.renderOrder = 10;
  line.frustumCulled = false;
  scene.add(line);
  const rec = { kmh, steer, line, n: 0, phase: 'speed up', turned: 0, t: 0, t90: null, R: [], g: [], done: false };
  trails.push(rec);
  let thr = 0.3, hp = 0;
  window.__turn = rec;
  window.__autopilot = (dt) => {
    const p = V.driveCar.position;
    if (rec.n < max) { pos.set([p.x, 0.06, p.z], rec.n * 3); rec.n++; geo.setDrawRange(0, rec.n); geo.attributes.position.needsUpdate = true; }
    const v = s.vel.length(), hv = Math.atan2(s.vel.x, s.vel.y);
    let out;
    if (rec.phase === 'speed up') {
      out = { throttle: 1, brake: 0, steer: 0, handbrake: 0 };
      if (v >= kmh / 3.6) { rec.phase = 'turn'; hp = hv; thr = 0.4; }
    } else if (rec.phase === 'turn') {
      // Hold the speed with the throttle; steering fixed (like holding the key).
      thr = Math.max(0, Math.min(1, thr + (kmh / 3.6 - v) * 0.05));
      let w = hv - hp; w = Math.atan2(Math.sin(w), Math.cos(w)); hp = hv;
      rec.turned += Math.abs(w); rec.t += dt;
      if (rec.t90 === null && rec.turned > Math.PI / 2) rec.t90 = +rec.t.toFixed(2);
      if (rec.t > 1.5 && dt > 0) { rec.R.push(v / Math.max(1e-3, Math.abs(w) / dt)); rec.g.push(Math.abs(s.netCar.y) / s.mass / 9.81); }
      out = { throttle: thr, brake: 0, steer, handbrake: 0 };
      if (rec.turned > Math.PI * 2 * turns) rec.phase = 'stop';
    } else {
      out = { throttle: 0, brake: 0.6, steer: 0, handbrake: 0 };
      if (v < 0.3) { rec.done = true; window.__autopilot = null; }
    }
    const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1] ?? 0; };
    rec.result = { kmh, steer, t90: rec.t90, R: +med(rec.R).toFixed(1), g: +med(rec.g).toFixed(2) };
    out.label = `TURN TEST · ${kmh} km/h · steer ${Math.round(steer * 100)}% · ${rec.phase.toUpperCase()}${rec.phase === 'turn' ? ` · ${Math.round((rec.turned * 180) / Math.PI)}°${rec.R.length ? ` · R ${rec.result.R} m` : ''}` : ''}`;
    return out;
  };
  return 'running';
}

// Top-down camera over the trails (the chase camera is held off while it's on).
let held = null;
export function topView(on, { x = 0, z = 60, h = 260 } = {}) {
  const cam = V.camera;
  if (on && !held) {
    held = { set: cam.position.set, look: cam.lookAt };
    cam.position.set = function () { return this; };
    cam.lookAt = () => {};
    THREE.Vector3.prototype.set.call(cam.position, x, h, z + 0.01);
    THREE.Object3D.prototype.lookAt.call(cam, x, 0, z);
  } else if (!on && held) {
    cam.position.set = held.set;
    cam.lookAt = held.look;
    held = null;
  }
}
