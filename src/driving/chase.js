import * as THREE from 'three';

// The driving camera (upgrade item 150, design/effects/150-driving-camera.md).
//
//   const chase = createChaseCamera(camera, car);
//   chase.update(dt, speed, s, world)   s: the driver's state, world: the road (either may be left out: then it just stays behind)
//   chase.reset()                       straight behind the car, everything still
//   chase.lens, chase.inside            degrees to add to the lens; true: it sits on the car (nothing to cut away)
//   CAM                                 the player's settings, one set for the page; save() keeps them; VIEWS
//
// It looks where the car is going, not where it points: up to 8° of slide it sits behind the nose as ever; from 20° half way
// between nose and travel, so a drift shows the car's flank and the way out of the bend at once; past 60° (a spin) it holds
// still and lets the car go round. It turns on one critically damped spring, the same path at any frame rate. The car keeps
// its size at any speed: the lens alone says how fast it is going.

const D = Math.PI / 180, G = 9.81, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (x, a, b) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const fade = (dt, half) => 1 - Math.pow(0.5, dt / half); // the share of the way gone in dt

export const VIEWS = {
  near: { label: 'NEAR', back: 4.8, up: 1.55, fast: 1.45 },
  standard: { label: 'STANDARD', back: 6, up: 1.9, fast: 1.75 },
  far: { label: 'FAR', back: 7.6, up: 2.5, fast: 2.35 },
  bonnet: { label: 'BONNET' },
};
const KEY = 'touge101-camera';
export const CAM = { view: 'standard', drift: 'going', move: 1, shake: 1, lens: 0 }; // (drift: 'going' where it travels, 'nose' where it points; move, shake: 0-1; lens: degrees wider or longer)
try { const c = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in CAM) if (typeof c[k] === typeof CAM[k]) CAM[k] = c[k]; if (!VIEWS[CAM.view]) CAM.view = 'standard'; } catch { /* nothing saved */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(CAM)); } catch { /* no room */ } };

const HOLD = 30 * D, SPIN = 120 * D, TURN = 150 * D; // the most it leaves the nose; the fastest it turns in a spin, and otherwise, rad/s
const WALL = { rock: 1, concrete: 1, house: 1, bank: 1 }; // (things too tall to look over: hit.js kinds)

// A critically damped spring, exact for any dt.
function spring(o, goal, half, dt) { const y = (2 * Math.LN2) / half, a = o.x - goal, b = o.v + a * y, e = Math.exp(-y * dt); o.x = goal + e * (a + b * dt); o.v = e * (o.v - b * y * dt); }

export function createChaseCamera(camera, car) {
  const yaw = { x: 0, v: 0 }, dip = { x: 0, v: 0 }, high = { y: 0 };
  let first = true, slope = 0, back = 6, pull = 1, ax = 0, ay = 0, bend = 0, store = 0, clock = 0, rev = 0, air = 0, near = null, nearOf = null, was = '';
  const at = new THREE.Vector3(), self = {
    lens: 0, inside: false, behind: false, // (behind: looking back, while its key is held)
    update(dt, speed, s = null, world = null) {
      const p = car.position, h = s?.heading ?? car.rotation.y, V = VIEWS[CAM.view], M = CAM.move, v = Math.abs(speed);
      if (nearOf !== world) { nearOf = world; near = world?.forCar?.() ?? world; }
      self.lens = CAM.lens; self.inside = CAM.view === 'bonnet' && !self.behind;
      clock += dt;

      // Which way: from the nose toward the way it travels, by how far it slides.
      let off = 0, spin = 0, slid = 0;
      if (s && CAM.drift === 'going') {
        const b = v > 0.5 ? Math.atan2(s.slip, s.speed) : 0, a = Math.abs(b), sure = smooth(v, 15 / 3.6, 30 / 3.6);
        rev = a > 2.4 && v > 15 / 3.6 ? rev + dt : 0;
        slid = smooth(a, 8 * D, 20 * D);
        // (past 60° it keeps its place by the travel, so the car turns under it and the view doesn't)
        off = a > HOLD * 2 ? b - Math.sign(b) * HOLD * (1 - smooth(a, 100 * D, Math.PI)) : b * 0.5 * slid;
        spin = smooth(a, 55 * D, 70 * D);
        if (s.gear < 0 && rev < 1.5) off = spin = 0; // (backing up: over its shoulder only once it means it)
        off *= sure;
      }
      // …and a little into the bend ahead, where a driver looks.
      let ahead = 0;
      if (near?.at && near.metresAt && v > 5 && s) {
        const m = near.metresAt(p.x, p.z), r = near.at(m, 0), left = (p.x - r.x) * Math.cos(r.heading) - (p.z - r.z) * Math.sin(r.heading);
        if (Math.abs(left) < 7 && Math.abs(wrap(r.heading - h)) < 1.2) ahead = 6 * D * Math.tanh((wrap(near.at(m + v * 1.2, 0).heading - r.heading) / 2) / (9 * D));
      }
      bend += (ahead * M - bend) * fade(dt, 0.25);

      const g = s && dt > 0 ? s : null;
      ax += ((g?.accel ?? 0) / G - ax) * fade(dt, 0.12); ay += ((g?.lateral ?? 0) / G - ay) * fade(dt, 0.16);
      if (first) { yaw.x = h + off; yaw.v = 0; bend = ahead * M; ax = ay = store = 0; dip.x = dip.v = 0; }
      const goal = yaw.x + wrap(h + off + bend - yaw.x), most = spin > 0.5 ? SPIN : TURN, x0 = yaw.x;
      spring(yaw, goal, 0.1 + 0.06 * Math.max(slid, spin), dt);
      if (Math.abs(yaw.x - x0) > most * dt) { yaw.x = x0 + Math.sign(yaw.x - x0) * most * dt; yaw.v = clamp(yaw.v, -most, most); }
      if (!s) yaw.x = h - clamp(wrap(h - yaw.x), -0.5, 0.5); // (nothing known of its slide: never far off its tail)

      // The road's own slope along the view, from behind the camera's feet to a little ahead.
      const sy = Math.sin(yaw.x), cy = Math.cos(yaw.x), G0 = world?.ground ? world.ground(p.x, p.z).y : p.y;
      const tilt = world?.ground ? clamp((world.ground(p.x + sy * 10, p.z + cy * 10).y - world.ground(p.x - sy * 6, p.z - cy * 6).y) / 16, -0.14, 0.14) : 0;
      slope = first ? tilt : slope + (tilt - slope) * fade(dt, 0.25);

      // A hit fills the store, and it drains; coming down off a jump dips the view.
      if (s?.impact) store = Math.min(1, Math.max(store, s.impact.dv / 11 + store * (store < 0.3 ? 1 : 0)));
      store = Math.max(0, store - 1.4 * dt);
      const hop = s?.hop ?? 0; if (air > 0.04 && hop < 0.01) { dip.v -= Math.min(6.5, 2.5 + air * 10); air = 0; } else air = hop > 0.01 ? Math.max(air, hop) : 0;
      spring(dip, 0, 0.07, dt);
      const k = store * store * CAM.shake, n = (q) => (Math.sin(clock * 49 + q * 2.1) + Math.sin(clock * 61.3 + q * 4.7) + Math.sin(clock * 37.1 + q)) / 3;

      if (self.inside) {
        const o = car.userData.outline, z = o ? (o.front + o.oz) * (o.height > 1.6 ? 1.02 : 0.42) : 0.9, up = (o?.height ?? 1.25) * (o?.height > 1.6 ? 0.72 : 0.86);
        camera.up.set(0, 1, 0); at.set(0, up, z).applyEuler(car.rotation).add(p); camera.position.copy(at);
        at.set(0, up - 0.35, z + 10).applyEuler(car.rotation).add(p); camera.lookAt(at);
        camera.rotateX(k * 0.35 * D * n(1)); camera.rotateZ(k * 0.5 * D * n(3)); first = false; was = CAM.view; return;
      }

      const W = V.back ? V : VIEWS.standard, face = self.behind ? yaw.x + Math.PI : yaw.x, fx = Math.sin(face), fz = Math.cos(face), lean = self.behind ? -1 : 1;
      const want = W.back + M * (ax > 0 ? Math.min(0.4, ax * 0.6) : Math.max(-0.4, ax * 0.35)) * lean;
      back = first || was !== CAM.view ? want : back + (want - back) * fade(dt, 0.12);
      const side = -ay * 0.25 * M; // (toward the outside of the bend)
      const up = W.up + (W.fast - W.up) * smooth(v, 60 / 3.6, 200 / 3.6), s1 = slope * lean;
      const place = (d) => camera.position.set(p.x - fx * d + Math.cos(yaw.x) * side, 0, p.z - fz * d - Math.sin(yaw.x) * side);

      // Kept out of rock, walls and houses: as far back as it has room for (nearer at once, back out slowly).
      let room = 1;
      if (near?.collide && !self.behind) for (let q = 1; q <= 4; q++) {
        place(back * q / 4); const c = camera.position, hit = near.collide(c.x, c.z, undefined, false); if (!hit || !(hit.kind in WALL)) continue;
        room = Math.max(3 / back, (q / 4) - (hit.pen + 0.35) / Math.max(0.5, back * Math.max(0.15, Math.abs(fx * hit.nx + fz * hit.nz)))); break;
      }
      pull = first ? room : pull + (room - pull) * fade(dt, room < pull ? 0.05 : 0.4);
      const d = back * pull; place(d);

      // Its height over the road, not over the car: a car that leaves the ground falls out of the picture's middle.
      const floor = G0 - slope * d * lean;
      let y = floor + up + dip.x * M;
      y = first || Math.abs(high.y - y) > 3 ? y : high.y + (y - high.y) * fade(dt, 0.04);
      if (world?.ground) y = Math.max(y, world.ground(camera.position.x, camera.position.z).y + 1.25);
      camera.position.y = high.y = y;
      const drop = (W.up - 0.9) / (W.back + 2); // how far down it looks on the level
      at.set(camera.position.x + fx * 10, camera.position.y + (slope * lean - drop - (ax < 0 ? -ax : 0) * D * M) * 10, camera.position.z + fz * 10);
      camera.up.set(0, 1, 0); camera.lookAt(at);
      camera.rotateY(k * 0.35 * D * n(0)); camera.rotateX(k * 0.35 * D * n(1)); camera.rotateZ(clamp(ay, -1.2, 1.2) * 1.5 * D * M * lean + k * 0.5 * D * n(2));
      camera.position.x += k * 0.03 * n(4); camera.position.y += k * 0.03 * n(5);
      first = false; was = CAM.view;
    },
    reset() { first = true; rev = air = 0; },
    get yaw() { return yaw.x; },
  };
  return self;
}
