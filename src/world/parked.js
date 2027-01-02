import * as THREE from 'three';
import { openModel, defaultConfigFor } from '../cars/cars.js';
import { toon } from './track.js';

// Parked cars: the game's own (cars/cars.js), in lay-bys, carports, shops' lots, cities and harbours.
//
//   next(place, r, group)                    [id, paint] of the next car at a 'house' | 'konbini' | 'pass' | 'lot' | 'quay' | 'workshop' | 'england'
//   taken(n, share, r)  reach(id, back)      which bays are full; how far its middle is from the wheel stop
//   CARS[id]                                 length, width (over the mirrors), front and back axle from the middle, tyre's radius, m
//   park(B, F, id, paint)                    noted on a builder: F(u forward, v across, y up) → a point (as built, before the ground's lift)
//   parkCar(B, u, w, turn, id, paint)        the same in a Solid's frame: at u, w of it, nose toward the front (turn: the way it points)
//   parkedCars({ look }).stand(car, y)       the object for one noted car; y(x, y, z, anchor) → its height in the world
//   parkedCars({ look }).rolling(id, paint)  one far off on the road (traffic.js), or null while its model is still being made; ready(id): make it
//
// A model is opened the first time one is parked (the road is made far enough ahead) and boiled down, a step at a time, to
// plain coloured triangles at three finenesses; every car of that model shares them. Its paint is its material's.

export const CARS = {
  'suzuki-carry-van': { L: 3.3, W: 1.6, f: 0.92, b: 0.9, R: 0.25 }, 'suzuki-carry-truck': { L: 3.28, W: 1.45, f: 0.95, b: 0.89, R: 0.23 }, 'toyota-ae86': { L: 4.04, W: 1.82, f: 1.2, b: 1.09, R: 0.29 }, 'nissan-idx': { L: 4.09, W: 1.77, f: 1.34, b: 1.13, R: 0.28 }, 'honda-s2000': { L: 4.14, W: 1.76, f: 1.24, b: 1.16, R: 0.32 },
  'mazda-rx7': { L: 4.18, W: 1.81, f: 1.27, b: 1.11, R: 0.32 }, 'nissan-fairlady-z-s30': { L: 4.38, W: 1.86, f: 1.23, b: 1.24, R: 0.31 }, 'toyota-gr86': { L: 4.25, W: 1.98, f: 1.25, b: 1.28, R: 0.31 }, 'mitsubishi-evo': { L: 4.37, W: 1.9, f: 1.3, b: 1.27, R: 0.32 }, 'honda-civic-type-r': { L: 4.59, W: 2.1, f: 1.35, b: 1.39, R: 0.34 }, 'toyota-supra': { L: 4.56, W: 2.09, f: 1.28, b: 1.29, R: 0.34 },
  'ford-focus-rs': { L: 4.38, W: 2.01, f: 1.29, b: 1.37, R: 0.32 }, 'lotus-elise': { L: 3.78, W: 1.91, f: 1.15, b: 1.18, R: 0.34 }, 'porsche-cayman': { L: 4.29, W: 1.92, f: 1.16, b: 1.26, R: 0.34 }, 'alpine-a110': { L: 3.84, W: 1.55, f: 1.09, b: 1.02, R: 0.3 }, 'porsche-911-996': { L: 4.44, W: 1.9, f: 1.19, b: 1.18, R: 0.31 }, 'porsche-panamera': { L: 5.03, W: 2.13, f: 1.51, b: 1.4, R: 0.37 },
};
// Who parks where, and in what colour: design/zones/parked-cars.md (weights, per cent).
const V = 'suzuki-carry-van', T = 'suzuki-carry-truck', TWICE = new Set([V, T, 'ford-focus-rs']);
const JP = [V, T, 'nissan-idx', 'honda-civic-type-r', 'mitsubishi-evo', 'toyota-ae86', 'toyota-gr86', 'honda-s2000', 'mazda-rx7', 'toyota-supra', 'nissan-fairlady-z-s30'];
const WHO = {
  house: [24, 14, 12, 11, 9, 12, 8, 4, 3, 2, 1], konbini: [28, 17, 12, 12, 8, 8, 7, 3, 2, 2, 1], pass: [12, 8, 5, 11, 12, 15, 14, 8, 8, 3, 4],
  lot: [28, 10, 12, 14, 10, 6, 8, 3, 3, 5, 1], quay: [26, 44, 8, 8, 5, 6, 3, 0, 0, 0, 0], workshop: [20, 12, 3, 6, 13, 17, 4, 8, 9, 3, 5],
};
const EN = ['ford-focus-rs', 'honda-civic-type-r', 'porsche-cayman', 'porsche-911-996', 'lotus-elise', 'porsche-panamera', 'alpine-a110'], ENW = [44, 24, 9, 8, 6, 6, 3];
const WHITE = 0xe8e8e4, IVORY = 0xf0efe9, BLACK = 0x22252a, SILVER = 0xb9bdc1, NAVY = 0x2c3e5c, SKY = 0x7fa3b8, RED = 0xa5392f, BEIGE = 0xcdbf98, YELLOW = 0xd9b13a;
const JAPAN = [[WHITE, 26], [IVORY, 12], [BLACK, 20], [SILVER, 15], [0x8b9096, 4], [0x56646c, 4], [NAVY, 5], [SKY, 3], [RED, 6], [BEIGE, 4], [YELLOW, 1]];
const ENGLAND = [[0xe6e6e2, 14], [0x23262b, 21], [0xb4b8bc, 12], [0x6b7076, 14], [0x4a4f55, 10], [0x27406b, 12], [0x5f8db0, 5], [0x96302a, 10], [0xb8ab8c, 1], [0xd2aa35, 1]];
const OWN = {
  [T]: [[WHITE, 60], [IVORY, 25], [SILVER, 10], [SKY, 5]], [V]: [[WHITE, 42], [IVORY, 18], [SILVER, 22], [BLACK, 15], [NAVY, 3]], 'toyota-ae86': [[WHITE, 60], [RED, 15], [BLACK, 15], [SILVER, 10]],
  'mitsubishi-evo': [[WHITE, 40], [SILVER, 25], [NAVY, 12], [RED, 13], [BLACK, 10]], 'nissan-fairlady-z-s30': [[WHITE, 30], [SILVER, 20], [RED, 15], [NAVY, 15], [BEIGE, 20]],
};
const LOUD = new Set([NAVY, SKY, RED, YELLOW, 0x27406b, 0x5f8db0, 0x96302a, 0xd2aa35]);
const draw = (L, r) => { let t = 0; for (const e of L) t += e[1]; let q = Math.min(0.99999, r) * t; for (const e of L) if ((q -= e[1]) < 0) return e[0]; return L[0][0]; };
// The next car at a place: r(0), r(1) two draws; group: the ones already there ([] to begin with), so that no two are alike and no two loud ones stand together.
export function next(place, r, group = []) {
  const en = place === 'england', L = (en ? EN : JP).map((id, k) => [id, group.some((g) => g[0] === id) && !TWICE.has(id) ? 0 : (en ? ENW : WHO[place])[k]]), id = draw(L, r(0));
  let P = (!en && OWN[id]) || (en ? ENGLAND : JAPAN); const last = group.at(-1), same = group.filter((g) => g[0] === id).map((g) => g[1]);
  const Q = P.filter(([c]) => !(last && LOUD.has(last[1]) && LOUD.has(c)) && !same.includes(c)); if (Q.length) P = Q;
  const c = [id, draw(P, r(1))]; group.push(c); return c;
}
// How far a parked car's middle stands from the face of its wheel stop (h high), its tyre against it; back: the tail to the stop.
export const reach = (id, back, h = 0.12) => { const c = CARS[id]; return (back ? c.b : c.f) + Math.sqrt(h * (2 * c.R - h)); };
// About 0, seldom far from it: spread and the most, from two draws.
export const lean = (spread, most, a, b) => Math.max(-most, Math.min(most, spread * 2.45 * (a + b - 1)));
// Which of n bays are taken: near one end, or together with a hole, seldom scattered. r(0 … n + 4)
export function taken(n, share, r) {
  const out = new Array(n).fill(false), m = Math.min(n, Math.max(0, Math.round(n * share * 2 * r(0)))); if (!m) return out;
  const q = r(1), end = r(2) < 0.5;
  if (q > 0.9) { for (let k = 0, left = m; k < n; k++) if (r(5 + k) < left / (n - k)) { out[k] = true; left--; } return out; }
  const hole = q > 0.55 && m > 1 && m < n ? 1 + Math.floor(r(3) * (m - 1)) : -1, len = m + (hole > 0 ? 1 : 0), from = q < 0.35 ? (end ? 0 : n - len) : Math.floor(r(4) * (n - len + 0.999));
  for (let k = 0; k < len; k++) if (k !== hole) out[from + k] = true; return out;
}

// Is a noted car there, at hour h of day d? Asked when its piece of road is made, far ahead: a car never comes or goes in view. By where it stands: some never move, some are off to work by day, some only
// come by day, and on any day a few are where they were not the day before.
export function isIn(c, h, d) {
  const q = (n) => { const s = Math.sin(c.x * 12.9898 + c.z * 78.233 + n * 37.719) * 43758.5453; return s - Math.floor(s); }, kind = q(0), day = q(1 + (((d % 16) + 16) % 16));
  if (kind < 0.4) return day < 0.95; if (kind < 0.7) return h > 7.5 + q(40) && h < 16.5 + 2.5 * q(41) ? day < 0.35 : day < 0.92; return h > 7.5 + 2 * q(40) && h < 18 + 4 * q(41) ? day < 0.85 : day < 0.3;
}
export function park(B, F, id, paint) {
  const o = F(0, 0, 0), f = F(1, 0, 0);
  (B.cars ??= []).push({ id, paint, x: o[0], y: o[1], z: o[2], yaw: Math.atan2(f[0] - o[0], f[2] - o[2]), anchor: B.anchor ? [...B.anchor] : null });
}
export function parkCar(B, u, w, turn, id, paint, v = 0) { B.within(u, v, w, turn, () => park(B, (f, x, y) => B.F(x, y, f), id, paint)); }

// ---- the models, boiled down ----
const PAINT = [1, 0, 1]; // (stands for the paint in the colours: the material puts its own there)
const TINT = new THREE.Color(0x1d2831), FINE = [0, 0.085, 0.19]; // m: the grid each coarser one's corners are drawn together on
const models = new Map(), rest = () => new Promise((r) => setTimeout(r, 24));
let queue = Promise.resolve();
const done = new Map(); // id → the model, once made
const modelOf = (id) => { if (!models.has(id)) { const p = queue.then(() => boil(id)); models.set(id, p); p.then((m) => done.set(id, m), () => {}); queue = p.catch((e) => { models.delete(id); console.warn('parked car', id, e); }); } return models.get(id); };

async function boil(id) {
  const { scene, base, src } = await openModel(id), pos = [], col = [], c = new THREE.Color(), is = (r, g, b, q) => Math.abs(r - q[0]) + Math.abs(g - q[1]) + Math.abs(b - q[2]) < 6;
  await rest();
  scene.updateMatrixWorld(true);
  const v = new THREE.Vector3(), box = new THREE.Box3(), hub = new THREE.Vector3(), { wheelScale: size = 1, rideHeight: ride = 0 } = defaultConfigFor(id);
  scene.traverse((o) => {
    if (!o.isMesh || o.material.name === 'Car_Glass') return; // (that: a shell over the lamps)
    const turns = /^Wheel_/.test(o.name) || /^Wheel_/.test(o.parent?.name ?? ''); if (turns) hub.setFromMatrixPosition(o.matrixWorld); // (its own wheel size and ride height, as when driven)
    const p = o.geometry.attributes.position, uv = o.geometry.attributes.uv, ix = o.geometry.index?.array, n = ix ? ix.length : p.count, flip = o.matrixWorld.determinant() < 0;
    for (let t = 0; t < n; t += 3) {
      let U = 0, V = 0;
      for (const k of flip ? [0, 2, 1] : [0, 1, 2]) { const a = ix ? ix[t + k] : t + k; v.fromBufferAttribute(p, a).applyMatrix4(o.matrixWorld); if (turns) { v.sub(hub).multiplyScalar(size).add(hub); v.y -= hub.y * (1 - size); } else v.y += ride; pos.push(v.x, v.y, v.z); box.expandByPoint(v); U += uv.getX(a) / 3; V += uv.getY(a) / 3; }
      const q = (Math.min(base.height - 1, Math.max(0, Math.floor(V * base.height))) * base.width + Math.min(base.width - 1, Math.max(0, Math.floor(U * base.width)))) * 4, [r, g, b] = [base.data[q], base.data[q + 1], base.data[q + 2]];
      const e = is(r, g, b, src.paint) ? PAINT : is(r, g, b, src.windows) ? [TINT.r, TINT.g, TINT.b] : c.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace).toArray();
      col.push(...e, ...e, ...e);
    }
  });
  const m = box.getCenter(new THREE.Vector3()); for (let i = 0; i < pos.length; i += 3) { pos[i] -= m.x; pos[i + 1] -= box.min.y; pos[i + 2] -= m.z; }
  await rest();
  const out = { shapes: [] };
  for (const s of FINE) { out.shapes.push(shape(...(s ? coarser(pos, col, s) : [pos, col]))); await rest(); }
  out.lines = new THREE.EdgesGeometry(out.shapes[0], 22); out.lines.userData.shared = true;
  return out;
}
function shape(pos, col) {
  const g = new THREE.BufferGeometry(), C = new Uint16Array((col.length / 3) * 4); for (let i = 0, j = 0; i < col.length; i += 3, j += 4) for (let k = 0; k < 3; k++) C[j + k] = Math.round(col[i + k] * 65535);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(C, 4), 3, 0, true));
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.shared = true; return g;
}
// Corners in one cell of a grid drawn together at their middle; what falls flat goes.
function coarser(pos, col, s) {
  const cells = new Map(), at = new Int32Array(pos.length / 3), sum = [], P = [], K = [];
  for (let i = 0, n = 0; i < pos.length; i += 3, n++) {
    const k = (Math.round(pos[i] / s) + 64) * 65536 + (Math.round(pos[i + 1] / s) + 64) * 256 + Math.round(pos[i + 2] / s) + 128; let q = cells.get(k); if (q === undefined) { q = sum.length; cells.set(k, q); sum.push([0, 0, 0, 0]); }
    const S = sum[q]; S[0] += pos[i]; S[1] += pos[i + 1]; S[2] += pos[i + 2]; S[3]++; at[n] = q;
  }
  const seen = new Set();
  for (let n = 0; n < at.length; n += 3) {
    const a = at[n], b = at[n + 1], c = at[n + 2]; if (a === b || b === c || c === a) continue;
    const lo = Math.min(a, b, c), key = lo === a ? `${a},${b},${c}` : lo === b ? `${b},${c},${a}` : `${c},${a},${b}`; if (seen.has(key)) continue; seen.add(key);
    for (const q of [a, b, c]) { const S = sum[q]; P.push(S[0] / S[3], S[1] / S[3], S[2] / S[3]); } for (let k = n * 3; k < n * 3 + 9; k++) K.push(col[k]);
  }
  return [P, K];
}

// The dark under a car: nearly black between the wheels, soft at the rim.
function shade() {
  const g = new THREE.BufferGeometry(), P = [], C = [], ring = (k, a) => [[-1, -0.8], [-0.8, -1], [0.8, -1], [1, -0.8], [1, 0.8], [0.8, 1], [-0.8, 1], [-1, 0.8]].map(([x, z]) => [x * k[0], z * k[1], a]);
  const R = [ring([0.74, 0.86], 0.86), ring([0.93, 0.98], 0.7), ring([1.12, 1.04], 0)], put = (...q) => { for (const [x, z, a] of q) { P.push(x, 0, z); C.push(0.012, 0.012, 0.018, a); } };
  for (let n = 0; n < 8; n++) { const m = (n + 1) % 8; put([0, 0, 0.86], R[0][m], R[0][n]); for (let k = 0; k < 2; k++) put(R[k][n], R[k][m], R[k + 1][m], R[k][n], R[k + 1][m], R[k + 1][n]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.computeBoundingSphere(); g.userData.shared = true; return g;
}

// look(material): the world's own additions (snow, the cut before the camera).
export function parkedCars({ look }) {
  const under = shade(), dark = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); dark.userData.outlineParameters = { visible: false };
  const mats = new Map(), line = new THREE.LineBasicMaterial({ color: 0x000000 }); line.userData.outlineParameters = { visible: false };
  function matOf(paint, bold) {
    const key = paint * 2 + (bold ? 1 : 0); let m = mats.get(key); if (m) return m;
    m = toon({ vertexColors: true }); delete m.defines.INKED; m.side = THREE.DoubleSide; /* (wings, sills, a truck's bed are single sheets) */ // (a car's shade is in dots, like the one you drive)
    m.userData.outlineParameters = bold ? { visible: true, thickness: 0.009 } : { visible: false };
    const own = { value: new THREE.Color(paint) };
    m.onBeforeCompile = (s) => { s.uniforms.uPaint = own; s.vertexShader = 'uniform vec3 uPaint;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n  if (color.r > 0.99 && color.g < 0.01 && color.b > 0.99) vColor = uPaint;'); };
    look(m); mats.set(key, m); return m;
  }
  function stand(c, y) {
    const g = new THREE.LOD(), s = Math.sin(c.yaw), k = Math.cos(c.yaw), h = (f, r) => y(c.x + s * f + k * r, c.y, c.z + k * f - s * r, c.anchor);
    const L = CARS[c.id].L * 0.3, W = CARS[c.id].W * 0.4, a = h(L, 0), b = h(-L, 0), l = h(0, W), r = h(0, -W);
    g.name = 'parked'; g.position.set(c.x, (a + b) / 2 - 0.012, c.z); // (a tyre's own weight on it)
    g.rotation.set(-Math.atan2(a - b, 2 * L), c.yaw, Math.atan2(l - r, 2 * W), 'YXZ'); g.userData.id = c.id;
    modelOf(c.id).then((m) => {
      m.shapes.forEach((geo, n) => { const o = new THREE.Mesh(geo, matOf(c.paint, n < 2)); o.castShadow = n < 2; o.receiveShadow = true; if (!n) { const e = new THREE.LineSegments(m.lines, line); e.raycast = () => {}; o.add(e); }
        if (n < 2) { const e = new THREE.Mesh(under, dark); e.scale.set(CARS[c.id].W * 0.43, 1, CARS[c.id].L * 0.47); e.position.y = 0.03; e.raycast = () => {}; o.add(e); } g.addLevel(o, [0, 26, 75][n], 0.06); });
    }, () => {});
    return g;
  }
  function rolling(id, paint) {
    const m = done.get(id); if (!m) return null; const g = new THREE.LOD(), b = m.shapes[0].boundingBox, W = b.max.x - b.min.x, L = b.max.z - b.min.z;
    m.shapes.forEach((geo, n) => { const o = new THREE.Mesh(geo, matOf(paint, n < 2)); o.castShadow = n < 2; o.receiveShadow = true; if (!n) { const e = new THREE.LineSegments(m.lines, line); e.raycast = () => {}; o.add(e); }
      const e = new THREE.Mesh(under, dark); e.scale.set(W * 0.43, 1, L * 0.47); e.position.y = 0.03; e.raycast = () => {}; o.add(e); g.addLevel(o, [0, 26, 75][n], 0.06); });
    g.userData.paint = (c) => m.shapes.forEach((_, n) => { g.levels[n].object.material = matOf(c, n < 2); }); return g;
  }
  return { stand, rolling, ready: modelOf, get mats() { return [...mats.values(), line, dark]; } };
}
