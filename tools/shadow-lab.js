// The shadow under a car in a real slide (the driver's own physics on the real road): how much of it is seen. On a driving page:
//   O = await (await import('/.claude/skills/build-zone/scripts/other-road.js')).default(101)
//   await (await import('/tools/shadow-lab.js')).slide(1660, { blob: '/src/effects/blob.js' })   → [{ t, kmh, beta, lat, seen }], seen: share of
//   the shadow's pixels that are left with the road there, against the car alone; shots: a canvas of what it looks like
import * as THREE from 'three';
import { loadCar } from '/src/cars/cars.js';
import { createDriver } from '/src/driving/drive.js';
import { SUN_DIR } from '/src/world/world.js';
import { createSkidMarks } from '/src/effects/skids.js';
const W = 480, H = 270;
export async function slide(m, { id = 'toyota-gt86', kmh = 62, steer = 1, blob = '/src/effects/blob.js', secs = 3, lat = 0, sky = null, shots = null, count = true } = {}) {
  const sun = __dev.scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  const { renderer: r, scene } = __dev, c = O.course, car = await loadCar(id), d = createDriver(car), s = d.state; await O.go(m); O.L.hold(false);
  car.traverse((o) => { if (o.isMesh) o.castShadow = true; }); sky ??= Math.min(1, Math.max(0, 1 - sun.intensity / 2.6)); scene.add(car); d.setWorld(c.forCar()); const p = c.at(m - 22, lat); d.setStart({ x: p.x, z: p.z, heading: p.heading }); d.reset(); d.roll(Math.sin(p.heading) * kmh / 3.6, Math.cos(p.heading) * kmh / 3.6);
  const b = (await import(blob)).createBlob(scene, car), sk = createSkidMarks(scene), rt = new THREE.WebGLRenderTarget(W, H), cam = new THREE.PerspectiveCamera(50, W / H, 0.3, 3000), A = new Uint8Array(W * H * 4), B = A.slice(), out = [], w = new THREE.Vector3(), dir = new THREE.Vector3();
  const ink = (on) => { b.mesh.visible = on; const q = b.ring(); if (q) q.mesh.visible = on; }, draw = (buf) => { r.setRenderTarget(rt); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, buf); r.setRenderTarget(null); };
  const area = () => { ink(true); draw(A); ink(false); draw(B); ink(true); let n = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 6) n++; return n; };
  const bends = Math.sign(Math.atan2(Math.sin(c.at(m + 6, 0).heading - c.at(m - 6, 0).heading), Math.cos(c.at(m + 6, 0).heading - c.at(m - 6, 0).heading))) || 1, bg = scene.background;
  for (let k = 0; k < secs * 60; k++) {
    const t = k / 60; d.update(1 / 60, { throttle: t > 0.5 ? 0.9 : 0.2, brake: 0, steer: bends * steer * (t < 0.9 ? 1 : -0.3), handbrake: t > 0.15 && t < 0.6 ? 1 : 0 }); car.updateMatrixWorld(true); b.update((x, z) => c.ground(x, z), sky, sun);
    dir.set(Math.sin(s.heading), 0, Math.cos(s.heading)); car.userData.wheels.forEach((q, i) => { q.getWorldPosition(w); w.y = c.ground(w.x, w.z).y; sk.update(i, w, dir, s.marks[i] ?? 0, false); }); sk.flush();
    if (k % 6) continue; const v = Math.hypot(s.vel.x, s.vel.y), g = Math.atan2(s.vel.x, s.vel.y), q = car.position; cam.position.set(q.x - Math.sin(g) * 6, q.y + 2.3, q.z - Math.cos(g) * 6); cam.lookAt(q.x, q.y + 0.4, q.z); cam.updateMatrixWorld();
    sun.target.position.copy(q); sun.position.copy(q).addScaledVector(new THREE.Vector3(...SUN_DIR).normalize(), 160); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    const seen = count ? area() : 1; if (shots) { r.setRenderTarget(null); r.render(scene, cam); shots(r.domElement, k); } if (!count) continue; c.group.visible = false; sk.mesh.visible = false; scene.background = new THREE.Color(0x888888); const all = area(); c.group.visible = true; sk.mesh.visible = true; scene.background = bg;
    out.push({ t: +t.toFixed(2), kmh: Math.round(v * 3.6), beta: Math.round(Math.atan2(Math.sin(s.heading - g), Math.cos(s.heading - g)) * 57.3), seen: +(seen / all).toFixed(2) });
  }
  O.L.hold(true); scene.remove(car, sk.mesh); b.dispose(); rt.dispose(); return out;
}
