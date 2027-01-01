// Headlights (item 175; what a lit lamp looks like is lamps.js): your car's and everyone else's. Each headlamp has its glass lit, a
// dazzle round it, and its light in the air ahead: a beam that begins as the glass itself. They hang on the sprung body, so they
// lean and dive with it. The two nearest other cars also get real spotlights on the road, one from each outer lamp: a fixed set, handed
// round each frame, so the number of lights in the scene never changes (no shader rebuilds).
import * as THREE from 'three';
import { headLamps } from '../cars/cars.js';
import { beam, glare, lensGeometry, lensMaterial } from './lamps.js';

// Old bulbs burn warm, gas and diode lamps nearly white.
const OLD = new Set(['alpine-a110', 'mazda-rx7', 'lotus-elise', 'dodge-viper', 'mitsubishi-evo', 'toyota-ae86', 'toyota-supra', 'suzuki-carry-truck', 'suzuki-carry-van', 'ford-mustang-67', 'porsche-911-996', 'honda-nsx-r', 'ford-focus-rs', 'nissan-fairlady-z-s30', 'honda-s2000', 'bugatti-atlantic', 'mazda-rx7-veilside', 'mazda-rx7-fortune', 'porsche-911-rwb', 'ferrari-f599', 'corvette-stingray', 'honda-civic-type-r']);
const WARM = { beam: 0xffdca0, mid: 0xffe9b4, rim: 0xffb95e, spot: 0xffe6bf }, WHITE = { beam: 0xe6f0ff, mid: 0xeaf3ff, rim: 0xa9c6ee, spot: 0xf4f6ff };
const FAR = 120 * 120; // (beams further off than this are a pixel or two: the dazzle stands for them)

export function createHeadlights(scene, count = 2) {
  const level = { value: 0 }; // (one for all: everyone's lamps are up when yours are)
  for (const k of [WARM, WHITE]) k.lens = lensMaterial(0xffffff, k.mid, k.rim, level);
  const rigs = new WeakMap(); // car -> { on, beams, key, pair, tone }
  const spots = [];
  for (let k = 0; k < count * 2; k++) {
    const s = new THREE.SpotLight(0xfff0d8, 0, 80, 0.46, 0.55, 1.15);
    scene.add(s, s.target);
    spots.push(s);
  }
  const v = new THREE.Vector3(), m = new THREE.Matrix4();
  function rigOf(car) {
    let r = rigs.get(car);
    const pts = headLamps(car), H = car.userData.headLamps, key = H.key;
    if (r && r.key === key) return r;
    if (r) { r.on.removeFromParent(); r.on.traverse((o) => { if (!o.isMesh) return; if (o.name !== 'lamp-halo') o.geometry.dispose(); if (o.name !== 'head-lens') o.material.dispose(); }); }
    const tone = OLD.has(car.userData.model?.id) ? WARM : WHITE, on = new THREE.Group(), beams = [], share = { value: 0 };
    on.matrixAutoUpdate = false; on.matrix.copy(H.inv); H.on.add(on);
    const twins = pts.length > 2;
    for (const p of pts) {
      const q = p.shape, tris = q.tris ?? disc(q);
      const lens = new THREE.Mesh(lensGeometry(tris, q, q.n), tone.lens); lens.name = 'head-lens'; lens.renderOrder = 2;
      const halo = glare([Math.max(0.62, Math.min(0.85, q.w * 1.6)) * (twins ? 0.8 : 1), Math.max(0.56, Math.min(0.7, q.h * 3)) * (twins ? 0.8 : 1)], tone.beam, new THREE.Vector3(0, 0, 1), { narrow: 1, level }); halo.name = 'lamp-halo'; halo.position.set(q.x, q.y, q.z + 0.03);
      const b = beam(q, tone.beam, q.y, share); b.position.set(q.x, q.y, q.z + 0.004); beams.push(b);
      for (const o of [lens, halo, b]) { o.castShadow = o.receiveShadow = false; o.raycast = () => {}; o.userData.light = true; on.add(o); }
    }
    const xs = pts.map((p) => p.x), at = (x) => { const p = pts[xs.indexOf(x)], q = p.shape; return new THREE.Vector3(q.x, q.y, Math.max(p.z, q.z) + 0.14); }; // (the real light from just ahead of the nose, or it would light the car's own paint)
    r = { on, beams, key, tone, share, each: twins ? 0.55 : 1, body: H.on, inv: H.inv, pair: [at(Math.min(...xs)), at(Math.max(...xs))] };
    rigs.set(car, r);
    return r;
  }
  // No glass of its own to light (a bulb in an open pod, a lamp not found): a round one.
  function disc(q) { const T = [], c = new THREE.Vector3(q.x, q.y, q.z), e = (k) => new THREE.Vector3(q.x + Math.cos(k * Math.PI / 6) * q.w / 2, q.y + Math.sin(k * Math.PI / 6) * q.h / 2, q.z); for (let k = 0; k < 12; k++) T.push([c, e(k), e(k + 1)]); return T; }
  // A place in the car's own space, where the body has it now → the world
  const held = (r, p, out) => out.copy(p).applyMatrix4(m.multiplyMatrices(r.body.matrixWorld, r.inv));
  // lit: 0 (day) … 1 (night), as your own headlights; from: where you are; own: your own car (its spotlights: aim).
  function update(cars, lit, from, own = null) {
    const on = lit > 0.05; level.value = on ? lit : 0;
    const near = [];
    for (const car of own ? [own, ...cars] : cars) {
      if (!car || car.userData.plain) continue;
      const r = on || rigs.has(car) ? rigOf(car) : null; if (!r) continue;
      const d = car.position.distanceToSquared(from); r.on.visible = on; if (!on) continue;
      r.share.value = lit * r.each * (car === own ? 0.8 : 1); for (const b of r.beams) b.visible = d < FAR;
      if (car.visible && car !== own) near.push([d, car, r]);
    }
    near.sort((a, b) => a[0] - b[0]);
    spots.forEach((s, k) => {
      const n = near[k >> 1];
      if (!n || n[0] > 160 * 160) { s.intensity = 0; return; }
      const [d2, car, r] = n, lamp = r.pair[k & 1];
      car.updateWorldMatrix(true, false); r.body.updateWorldMatrix(true, false);
      held(r, lamp, s.position);
      held(r, v.set(lamp.x, -0.6, lamp.z + 22), s.target.position);
      s.target.updateMatrixWorld(); s.color.set(r.tone.spot);
      s.intensity = 35 * lit * Math.min(1, (160 - Math.sqrt(d2)) / 40);
    });
  }
  // Your own car's two (its children, so in its own space): at its outer lamps, wherever the body has them.
  const back = new THREE.Matrix4();
  function aim(car, pair) {
    if (!pair || level.value <= 0) return; const r = rigOf(car); r.body.updateWorldMatrix(true, false); back.copy(car.matrixWorld).invert();
    pair.forEach((s, k) => { const p = r.pair[k]; held(r, p, s.position).applyMatrix4(back); held(r, v.set(p.x, -0.6, p.z + 22), s.target.position).applyMatrix4(back); s.color.set(r.tone.spot); });
  }
  return { update, aim };
}
