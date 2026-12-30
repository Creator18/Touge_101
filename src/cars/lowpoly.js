import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { coreOf } from './core.js';

// Cars boiled down to low poly by tools/lowpoly-convert.mjs (Toyota GT86, Ferrari Daytona
// SP3, Alpine A110), brought into the garage's format. Each file holds, facing +z with
// its wheels on y = 0, one mesh per palette colour (its material named after the block)
// and each wheel's parts centred on its hub (Wheel_FL_tyre, Wheel_FL_rim, ..., the node at
// the hub); brake calipers stay on the body.
//
// We load the F599 file for its layout and palette (64 px, fixed 8 px blocks), then swap
// the car in: each triangle gets the UV of its block (flat colours, flat-shaded: the cel
// look), the body takes everything but the wheels, and the F599's wheel nodes go to the
// car's hubs. Each car keeps its own size, so the physics drives it on its own wheelbase
// and track.
//
//   build: buildLowPoly('./assets/models/toyota-gt86/gt86_lp.glb')   (cars.js MODELS[].build)
//   build: buildLowPoly(url, { wheel: { radius, rimRadius, width } })   clean built wheels
//   build: buildLowPoly(url, { untilt: { front, rear } })   degrees of camber baked into the
//     model's wheels, taken out (they spin round a straight axle, so a baked tilt wobbles;
//     the garage's camber setting tilts them properly)

// 8 px blocks of the 64 px palette (see kaze.js).
const BLOCK = (px, py) => [(px + 4) / 64, (py + 4) / 64];
const UV = {
  paint: BLOCK(8, 0), trim: BLOCK(56, 24), glass: BLOCK(40, 40), metal: BLOCK(16, 40),
  head: BLOCK(32, 0), tail: BLOCK(40, 0), amber: BLOCK(48, 0),
  rim: BLOCK(0, 40),     // the rim colour (the garage repaints it)
  tyre: BLOCK(56, 24),   // tyre black
  caliper: BLOCK(0, 24), // red
};

const sources = new Map();
const loadSource = (url) => { if (!sources.has(url)) sources.set(url, new GLTFLoader().loadAsync(url)); return sources.get(url); };

// Flat-shaded, non-indexed geometry from a list of meshes, each painted its block.
// `drop(vertex)`: leave out triangles whose three corners it accepts.
function geometryOf(meshes, drop = null) {
  const pos = [], uv = [];
  const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const m of meshes) {
    const p = m.geometry.attributes.position, idx = m.geometry.index.array;
    const block = UV[m.material.name] ?? UV.trim;
    for (let i = 0; i + 2 < idx.length; i += 3) {
      for (let k = 0; k < 3; k++) tri[k].fromBufferAttribute(p, idx[i + k]).applyMatrix4(m.userData.toCar);
      if (drop && tri.every(drop)) continue;
      for (const v of tri) { pos.push(v.x, v.y, v.z); uv.push(...block); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

// A clean wheel in place of a converted one whose decimated tyre and rim came out lumpy:
// a rounded tyre and a twin five-spoke rim, flat-shaded and painted by block like the
// rest (the rim in the rim block, so the garage can recolour or swap it). Hub-centred,
// axle along x; `side` is +1 when the outer face looks along +x.
//   wheel: { radius, rimRadius, width }, or { front: {…}, rear: {…} } (staggered)
function cleanWheel({ radius: R, rimRadius: rr, width: w }, side) {
  const pos = [], uv = [];
  const h = w / 2;
  const tri = (a, b, c, block, from) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const mid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    if (n.dot(mid.sub(from)) < 0) [b, c] = [c, b]; // face away from `from`
    for (const v of [a, b, c]) pos.push(v.x, v.y, v.z);
    for (let i = 0; i < 3; i++) uv.push(...UV[block]);
  };
  const quad = (a, b, c, d, block, from) => { tri(a, b, c, block, from); tri(a, c, d, block, from); };
  const at = (r, x, t) => new THREE.Vector3(x, r * Math.cos(t), r * Math.sin(t));
  const ring = (profile, segs, block, from) => {
    for (let k = 0; k < segs; k++) {
      const t0 = (k / segs) * Math.PI * 2, t1 = ((k + 1) / segs) * Math.PI * 2;
      for (let i = 0; i + 1 < profile.length; i++) {
        const [r0, x0] = profile[i], [r1, x1] = profile[i + 1];
        const f = from(t0, t1, (r0 + r1) / 2, (x0 + x1) / 2);
        quad(at(r0, x0, t0), at(r1, x1, t0), at(r1, x1, t1), at(r0, x0, t1), block, f);
      }
    }
  };
  const S = 28;
  // Tyre: bead, sidewall, shoulder, tread, and back. Faces point away from the middle of
  // the rubber's cross-section.
  const mid = (rr + R) / 2;
  ring([[rr, -h + 0.012], [rr + 0.02, -h], [R - 0.035, -h + 0.004], [R - 0.008, -h + 0.02], [R, -h + 0.045],
    [R, h - 0.045], [R - 0.008, h - 0.02], [R - 0.035, h - 0.004], [rr + 0.02, h], [rr, h - 0.012]],
  S, 'tyre', (t0, t1, r, x) => at(mid, 0, (t0 + t1) / 2));
  // Rim: lip at the outer face, the barrel behind it (seen between the spokes).
  const o = side; // outer direction along x
  const face = o * (h - 0.012);
  ring([[rr + 0.006, face], [rr - 0.016, face + o * 0.004], [rr - 0.02, face - o * 0.012]], S, 'rim',
    (t0, t1) => at(rr - 0.05, face - o * 0.2, (t0 + t1) / 2));
  ring([[rr - 0.02, face - o * 0.012], [rr - 0.022, -o * (h - 0.02)]], S, 'rim',
    (t0, t1) => at(rr + 0.2, 0, (t0 + t1) / 2)); // barrel: faces inward
  // The well behind the spokes: dark, so the spokes read against it.
  const back = face - o * 0.07;
  for (let k = 0; k < S; k++) {
    const t0 = (k / S) * Math.PI * 2, t1 = ((k + 1) / S) * Math.PI * 2;
    tri(at(0, back, 0), at(rr - 0.021, back, t0), at(rr - 0.021, back, t1), 'trim', new THREE.Vector3(back - o, 0, 0));
  }
  // Ten spokes in five pairs, dished: they rise from the hub to the lip.
  const hubR = 0.058;
  const spoke = (t, wid) => {
    const dir = (a) => new THREE.Vector3(0, Math.cos(a), Math.sin(a));
    const side2 = new THREE.Vector3(0, -Math.sin(t), Math.cos(t));
    const p = (r, x, s) => dir(t).multiplyScalar(r).add(side2.clone().multiplyScalar(s)).setX(x);
    const r0 = hubR - 0.01, r1 = rr - 0.018;
    const x0 = face - o * 0.03, x1 = face - o * 0.004, d = 0.024;
    const w0 = wid * 1.25, w1 = wid;
    const pts = [p(r0, x0, -w0), p(r0, x0, w0), p(r1, x1, w1), p(r1, x1, -w1)];
    const bk = pts.map((v) => v.clone().setX(v.x - o * d));
    const c = p((r0 + r1) / 2, (x0 + x1) / 2 - o * d / 2, 0);
    quad(...pts, 'rim', c);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(pts[i], pts[j], bk[j], bk[i], 'rim', c); }
  };
  for (let k = 0; k < 5; k++) {
    const t = (k / 5) * Math.PI * 2;
    spoke(t - 0.13, 0.012);
    spoke(t + 0.13, 0.012);
  }
  // Hub: a short cap with a dark centre.
  const hubFace = face - o * 0.012;
  ring([[hubR, face - o * 0.05], [hubR, hubFace], [hubR * 0.6, hubFace + o * 0.004]], 10, 'rim',
    (t0, t1) => new THREE.Vector3(face - o * 0.2, 0, 0));
  for (let k = 0; k < 10; k++) {
    const t0 = (k / 10) * Math.PI * 2, t1 = ((k + 1) / 10) * Math.PI * 2;
    tri(at(0, hubFace + o * 0.006, 0), at(hubR * 0.6, hubFace + o * 0.004, t0), at(hubR * 0.6, hubFace + o * 0.004, t1), 'trim',
      new THREE.Vector3(hubFace - o, 0, 0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export const buildLowPoly = (url, opts = {}) => async function build(scene) {
  const gltf = await loadSource(url);
  const src = gltf.scene;
  src.updateMatrixWorld(true);

  // Centre on x and z, sit on y = 0 (it already faces +z).
  const box = new THREE.Box3().setFromObject(src);
  const c = box.getCenter(new THREE.Vector3());
  const shift = new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z);

  const bodyParts = [], wheelParts = {};
  src.traverse((o) => {
    if (!o.isMesh) return;
    const m = /^Wheel_(FL|FR|RL|RR)_/.exec(o.name);
    if (m) {
      // Wheel parts are stored centred on their hub; the hub is the node's position.
      o.userData.toCar = new THREE.Matrix4();
      (wheelParts[m[1]] ??= { hub: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(shift), parts: [] }).parts.push(o);
    } else {
      o.userData.toCar = shift.clone().multiply(o.matrixWorld);
      bodyParts.push(o);
    }
  });

  let body = null, glass = null;
  const wheels = {};
  scene.traverse((o) => {
    if (o.name.startsWith('Wheel_')) wheels[o.name] = o;
    else if (o.isMesh) { if (o.material.name === 'Car_Glass') glass = o; else body = o; }
  });
  body.geometry.dispose();
  // With built wheels, the converted body's own wheel faces (discs left inside the wheel
  // volume, which wouldn't turn) go; the brake calipers stay.
  // (one size for all four, or { front, rear } for staggered wheels)
  const sizeOf = (key) => (opts.wheel?.front ? (key[0] === 'F' ? opts.wheel.front : opts.wheel.rear) : opts.wheel);
  const hubs = Object.entries(wheelParts).map(([key, p]) => ({ hb: p.hub, sz: sizeOf(key) }));
  const inWheel = opts.wheel && ((v) => hubs.some(({ hb, sz }) => Math.abs(v.x - hb.x) < sz.width / 2 + 0.03
    && Math.hypot(v.y - hb.y, v.z - hb.z) < sz.radius - 0.004));
  body.geometry = geometryOf(opts.wheel ? bodyParts.filter((m) => m.material.name !== 'caliper') : bodyParts, inWheel);
  if (opts.wheel) {
    const calipers = geometryOf(bodyParts.filter((m) => m.material.name === 'caliper'));
    const merged = mergeGeometries([body.geometry, calipers]);
    body.geometry.dispose();
    body.geometry = merged;
  }
  // Lamp glass: a thin shell just proud of the headlamps.
  if (glass) {
    const g = geometryOf(bodyParts.filter((m) => m.material.name === 'head'));
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.005, p.getY(i) + n.getY(i) * 0.005, p.getZ(i) + n.getZ(i) * 0.005);
    g.deleteAttribute('uv');
    glass.geometry.dispose();
    glass.geometry = g;
  }
  for (const [key, { hub, parts }] of Object.entries(wheelParts)) {
    const w = wheels[`Wheel_${key}`];
    w.geometry.dispose();
    w.geometry = opts.wheel ? cleanWheel(sizeOf(key), Math.sign(hub.x) || 1) : geometryOf(parts);
    const tilt = opts.untilt?.[key[0] === 'F' ? 'front' : 'rear'];
    if (tilt) w.geometry.rotateZ(-(Math.sign(hub.x) || 1) * THREE.MathUtils.degToRad(tilt));
    w.position.copy(hub);
    w.rotation.set(0, 0, 0);
    w.scale.set(1, 1, 1);
  }
  // The shell is empty: a dark solid inside it, behind the skin (core.js).
  const on = [], wheelGeos = []; for (const [key, { hub }] of Object.entries(wheelParts)) { const g = wheels[`Wheel_${key}`].geometry; g.computeBoundingBox(); const b = g.boundingBox; on.push({ hub, radius: Math.max(b.max.y, -b.min.y), width: b.max.x - b.min.x, front: key[0] === 'F' }); wheelGeos.push(g.clone().translate(hub.x, hub.y, hub.z)); }
  const pos = coreOf([body.geometry], wheelGeos, on); for (const g of wheelGeos) g.dispose();
  if (pos.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => UV.trim).flat(), 2)); g.computeVertexNormals();
    const all = mergeGeometries([body.geometry, g]); body.geometry.dispose(); g.dispose(); body.geometry = all; body.geometry.computeBoundingBox(); body.geometry.computeBoundingSphere();
  }
  body.parent.name = url.split('/').pop().replace('.glb', '');
  return scene;
};
