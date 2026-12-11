import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The Kaze GT: an original long-nose, front-engined GT coupé body, low-poly, built here
// from cross-sections. It rides on the wheels (and the palette texture) of the base
// model it is built over, and keeps that model's overall length and width, so the car
// sits, centres and drives exactly as before: only the bodywork changes.
//
// Lines: a low, rounded, sloping nose with an oval mouth in a body-coloured bumper, tall
// front-wing crests standing over a low bonnet, slim lamps on the wing tips; a pinched
// waist with a vent behind each front wheel and black skirts; a raked screen into a
// fastback roof; broad rear haunches; a short ducktail cut off flat, with angular lamps
// across the upper corners wrapping into the wings, a dark edge under them, a black
// diffuser and twin exhausts at its corners.
//
// Body-local frame: +z forward, y up, x across, metres. Faces point their UVs at blocks of
// the shared 64 px palette, so repainting, the garage, ink lines and lights all work.

// Palette blocks (8 px squares; uv of each block's centre, texture not flipped).
const BLOCK = (px, py) => [(px + 4) / 64, (py + 4) / 64];
const UV = {
  paint: BLOCK(8, 0),     // body colour (repainted by the garage)
  trim: BLOCK(56, 24),    // black trim
  glass: BLOCK(40, 40),   // window colour
  metal: BLOCK(16, 40),   // grey (exhausts)
  head: BLOCK(32, 0),     // white, glowing: headlights
  tail: BLOCK(40, 0),     // red, glowing: tail / brake lights
  amber: BLOCK(48, 0),    // orange, glowing: indicators
};

// Overall size: the base model's (F599-sized) so the car's centre doesn't move.
const REAR = -2.315, FRONT = 2.327; // as designed (before the overhangs are shortened)
// The overhangs are drawn at these lengths, then shortened by SHORTEN each (front and
// rear alike, so the car's centre stays put): everything ahead of the front arch and
// behind the rear arch is squeezed lengthwise, the wheelbase and arches untouched.
const SHORTEN = 0.1, FRONT_PIVOT = 1.9, REAR_PIVOT = -1.78;
const shortened = (z) => z > FRONT_PIVOT ? FRONT_PIVOT + (z - FRONT_PIVOT) * (FRONT - FRONT_PIVOT - SHORTEN) / (FRONT - FRONT_PIVOT)
  : z < REAR_PIVOT ? REAR_PIVOT + (z - REAR_PIVOT) * (REAR_PIVOT - REAR - SHORTEN) / (REAR_PIVOT - REAR) : z;
const WHEELS = { front: { z: 1.443, y: 0.343, r: 0.34 }, rear: { z: -1.304, y: 0.359, r: 0.37 } };

// Piecewise-linear curve through [z, value] keys.
const curve = (keys) => (z) => {
  if (z <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (z <= keys[i][0]) {
      const [z0, v0] = keys[i - 1], [z1, v1] = keys[i];
      return v0 + ((v1 - v0) * (z - z0)) / (z1 - z0);
    }
  }
  return keys[keys.length - 1][1];
};
// Centreline height: Kamm tail and ducktail lip, rear deck, fastback, roof, raked screen
// down to the cowl, then the bonnet, low between the wings, sloping to a low round nose.
const top = curve([[-2.315, 0.81], [-2.27, 0.89], [-2.21, 0.94], [-2.12, 0.925], [-1.9, 0.935], [-1.6, 0.995], [-1.35, 1.075], [-0.95, 1.2],
  [-0.6, 1.29], [-0.3, 1.31], [-0.05, 1.3], [0.2, 1.21], [0.45, 1.07], [0.66, 0.94], [0.75, 0.905], [1.0, 0.86],
  [1.45, 0.82], [1.85, 0.74], [2.1, 0.65], [2.25, 0.57], [2.327, 0.5]]);
// The shoulder line: crests over the front wheels standing above the bonnet, a dip at
// the doors, broad haunches over the rear wheels, falling to the tail.
const belt = curve([[-2.315, 0.75], [-2.2, 0.83], [-1.9, 0.9], [-1.6, 0.945], [-1.3, 0.965], [-0.9, 0.94], [-0.3, 0.9], [0.3, 0.885],
  [0.7, 0.88], [1.1, 0.885], [1.44, 0.89], [1.8, 0.835], [2.05, 0.76], [2.22, 0.66], [2.327, 0.56]]);
// Half width at the widest: flared wings and hips, a pinched waist, a rounded nose.
const side = curve([[-2.315, 0.66], [-2.2, 0.77], [-2.0, 0.875], [-1.75, 0.955], [-1.45, 0.995], [-1.3, 1.0], [-0.85, 0.965], [-0.2, 0.93], [0.4, 0.925],
  [1.0, 0.95], [1.44, 0.97], [1.75, 0.95], [1.95, 0.9], [2.12, 0.82], [2.25, 0.71], [2.327, 0.56]]);
// Underside.
const bottom = curve([[-2.315, 0.42], [-2.2, 0.31], [-2.0, 0.2], [-1.85, 0.17], [1.9, 0.17], [2.15, 0.19], [2.327, 0.24]]);
// How much of the cross-section is cabin (0: bonnet / deck, 1: greenhouse); the screen
// meets the bonnet at the cowl.
const cabin = curve([[-1.78, 0], [-1.5, 1], [0.6, 1], [0.7, 0]]);
// Half width of the roof edge over the cabin (the screen's top and bottom edges).
const roofHalf = curve([[-1.6, 0.5], [-1.3, 0.55], [-0.9, 0.6], [-0.4, 0.635], [0.2, 0.65], [0.68, 0.76]]);

// Height of the wheel-arch opening at z (the underside height away from the wheels).
function arch(z) {
  let y = bottom(z);
  for (const w of [WHEELS.front, WHEELS.rear]) {
    const R = w.r + 0.07, dz = z - w.z;
    if (Math.abs(dz) < R) y = Math.max(y, w.y + Math.sqrt(R * R - dz * dz) * 0.97);
  }
  return y;
}

// The cross-section at z: half a ring, [x, y] from the bottom centre round to the top
// centre. 0 bottom centre · 1-2 wheel-well inner wall · 3 arch lip · 4 sill (tucked
// under) · 5 widest · 6 upper side · 7 shoulder crease · 8 crest · 9 window base / bonnet
// edge · 10 roof edge / bonnet · 11 top centre.
const NP = 12;
function section(z) {
  const b = bottom(z), a = arch(z), w = side(z), sh = belt(z), t = top(z), c = cabin(z);
  const lo = Math.max(a + 0.03, b + 0.09);
  const mid = Math.min(Math.max(b + (sh - b) * 0.5, a + 0.07), sh - 0.075);
  const p8 = [w * 0.9, sh + 0.03];
  // Bonnet / deck: a panel just inboard of the crests, nearly flat across to the centre.
  const deck9 = [p8[0] - 0.07, t + (p8[1] - t) * 0.35];
  const deck10 = [deck9[0] * 0.52, t + 0.003];
  // Cabin: side glass from just inboard of the crest up to the roof edge.
  const cab9 = [p8[0] - 0.05, sh + 0.06];
  const cab10 = [roofHalf(z), Math.max(t - 0.06, cab9[1] + 0.012)];
  const mix = (p, q) => [p[0] + (q[0] - p[0]) * c, p[1] + (q[1] - p[1]) * c];
  return [
    [0, b], [0.6, b], [0.6, a], [w * 0.955, a], [w * 0.965, lo], [w, mid], [w * 0.985, sh - 0.07],
    [w * 0.955, sh], p8, mix(deck9, cab9), mix(deck10, cab10), [0, t],
  ];
}

const inArch = (z) => arch(z) > bottom(z) + 0.01;

// Face colours by band k (between section points k and k+1) at the strip's z.
function colourOf(k, z) {
  if (k <= 2) return 'trim'; // underside and wheel wells
  if (k === 3) return inArch(z) ? 'paint' : 'trim'; // black side skirts between the arches
  if (z > 1.98 && (k === 7 || k === 8)) return 'head'; // slim lamps on the wing tips
  if (k === 5 && z > 0.78 && z < 0.98) return 'trim'; // vent behind the front wheel
  if (z < -2.08 && (k === 6 || k === 7)) return 'tail'; // lamps wrapping into the rear wings
  if (z < -2.08 && k === 8) return 'trim'; // a dark line over them
  if (k === 9 && z > -1.2 && z < 0.5) return z > -0.4 && z < -0.3 ? 'trim' : 'glass'; // side glass, B-pillar
  if (k === 10 && z > -0.15 && z < 0.66) return 'glass'; // windscreen
  if (k === 10 && z > -1.58 && z < -0.56) return 'glass'; // rear screen, big
  return 'paint';
}

// Triangles with a colour each, faced away from a reference point (or along a direction).
// Lamp faces aren't painted on: the body under a lamp becomes its dark housing, and the
// lamp itself is built on top (see lamps()).
const LAMPS = new Set(['head', 'tail', 'amber']);
class Faces {
  constructor() { this.p = []; this.uv = []; this.lampTris = new Map(); }
  tri(a, b, c, colour, away) {
    const ab = new THREE.Vector3().subVectors(b, a), ac = new THREE.Vector3().subVectors(c, a);
    const n = ab.cross(ac);
    if (n.lengthSq() < 1e-12) return; // degenerate (collapsed band)
    const mid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    const out = away.isVector3 ? mid.clone().sub(away) : away.dir;
    if (n.dot(out) < 0) [b, c] = [c, b];
    if (LAMPS.has(colour)) {
      const key = `${colour}${mid.x < 0 ? 'R' : 'L'}`;
      if (!this.lampTris.has(key)) this.lampTris.set(key, { colour, tris: [] });
      this.lampTris.get(key).tris.push([a.clone(), b.clone(), c.clone()]);
      colour = 'trim';
    }
    this.raw(a, b, c, colour);
  }
  raw(a, b, c, colour) {
    for (const v of [a, b, c]) this.p.push(v.x, v.y, v.z);
    for (let i = 0; i < 3; i++) this.uv.push(...UV[colour]);
  }
  // Each lamp as its own part: a lens shell standing proud of the housing (along the
  // surface's normals), drawn in a little from its edges so a black bezel shows round
  // it, with dark walls down to the body, so it reads as a fitted unit, not paint.
  lamps(proud = 0.014, inset = 0.93) {
    const keyOf = (v) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
    for (const { colour, tris } of this.lampTris.values()) {
      const normals = new Map(), centre = new THREE.Vector3();
      for (const [a, b, c] of tris) {
        const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
        for (const v of [a, b, c]) {
          const k = keyOf(v);
          normals.set(k, (normals.get(k) ?? new THREE.Vector3()).add(n));
          centre.add(v);
        }
      }
      centre.divideScalar(tris.length * 3);
      const lens = (v) => {
        const n = normals.get(keyOf(v)).clone().normalize();
        return v.clone().addScaledVector(n, proud).sub(centre).multiplyScalar(inset).add(centre);
      };
      const edges = new Map();
      for (const [a, b, c] of tris) {
        this.raw(lens(a), lens(b), lens(c), colour);
        for (const [p, q] of [[a, b], [b, c], [c, a]]) {
          const k = [keyOf(p), keyOf(q)].sort().join('|');
          edges.set(k, edges.has(k) ? null : [p, q]);
        }
      }
      // Walls along the lamp's outline (edges only one of its faces uses).
      for (const e of edges.values()) {
        if (!e) continue;
        const [p, q] = e, p1 = lens(p), q1 = lens(q);
        for (const [x, y, z] of [[p, q, q1], [p, q1, p1]]) {
          const n = new THREE.Vector3().subVectors(y, x).cross(new THREE.Vector3().subVectors(z, x));
          const mid = new THREE.Vector3().add(x).add(y).add(z).divideScalar(3);
          if (n.dot(mid.clone().sub(centre)) < 0) this.raw(x, z, y, 'trim');
          else this.raw(x, y, z, 'trim');
        }
      }
    }
  }
  quad(a, b, c, d, colour, away) { this.tri(a, b, c, colour, away); this.tri(a, c, d, colour, away); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

// A prism as palette-mapped triangles.
function part(geo, colour, matrix) {
  const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(matrix);
  const uv = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < uv.length; i += 2) uv.set(UV[colour], i);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

// Where mirrors go (the kit's sporty mirrors mount here; see cars.js MODELS). The body has
// none of its own.
export const KAZE_MIRRORS = { minX: 0.84, minY: 0.93, maxY: 1.1, minZ: 0.32, maxZ: 0.56 };

export function kazeBodyGeometry() {
  // Stations along the car, 10 cm apart (round arches), closer at the ends.
  const zs = [REAR, -2.28, -2.24, -2.2];
  for (let z = -2.1; z < 2.2; z += 0.1) zs.push(+z.toFixed(3));
  zs.push(2.25, 2.29, FRONT);
  const rings = zs.map(section);
  const f = new Faces();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 0; i < zs.length - 1; i++) {
    const z0 = zs[i], z1 = zs[i + 1], zm = (z0 + z1) / 2;
    const axis = V(0, 0.62, zm);
    for (let k = 0; k < NP - 1; k++) {
      const colour = colourOf(k, zm);
      for (const sx of [1, -1]) {
        const [a0, b0] = [rings[i][k], rings[i][k + 1]], [a1, b1] = [rings[i + 1][k], rings[i + 1][k + 1]];
        // Underside and wheel wells face down / out of the well; the rest away from the axis.
        const away = k <= 2 ? V(sx * (k === 1 ? 0.3 : 0), k === 1 ? 0.4 : 2, zm) : axis;
        f.quad(V(sx * a0[0], a0[1], z0), V(sx * b0[0], b0[1], z0), V(sx * b1[0], b1[1], z1), V(sx * a1[0], a1[1], z1), colour, away);
      }
    }
  }

  // The nose: a body-coloured bumper face round an oval mouth (recessed, dark), with
  // the indicators at its corners.
  {
    const ring = rings[rings.length - 1], z = FRONT, zIn = FRONT - 0.035;
    const my = 0.345, mw = 0.43, mh = 0.085;
    const mouth = Array.from({ length: NP }, (_, i) => {
      const th = -Math.PI / 2 + (i / (NP - 1)) * Math.PI;
      return [Math.cos(th) * mw, my + Math.sin(th) * mh];
    });
    const fwd = { dir: V(0, 0, 1) };
    for (let k = 0; k < NP - 1; k++) {
      const colour = k === 6 ? 'amber' : k <= 1 ? 'trim' : 'paint';
      for (const sx of [1, -1]) {
        f.quad(V(sx * ring[k][0], ring[k][1], z), V(sx * ring[k + 1][0], ring[k + 1][1], z),
          V(sx * mouth[k + 1][0], mouth[k + 1][1], zIn), V(sx * mouth[k][0], mouth[k][1], zIn), colour, fwd);
        f.tri(V(0, my, zIn - 0.01), V(sx * mouth[k][0], mouth[k][1], zIn), V(sx * mouth[k + 1][0], mouth[k + 1][1], zIn), 'trim', fwd);
      }
    }
  }
  // The tail, in three rings: at the edge, slim lamps across the upper corners (continuing
  // the ones wrapping the wings) with a dark line over them; inside, their dark housings,
  // joined across the middle by a gloss-black garnish; a body-coloured panel below it
  // and a black diffuser under everything.
  {
    const ring = rings[0], z = REAR, cy = 0.62;
    const scaled = (k0) => ring.map(([x, y]) => [x * k0, cy + (y - cy) * k0]);
    const mid = scaled(0.86), inner = scaled(0.6);
    const back = { dir: V(0, 0, -1) };
    const band = (A, B, k, colour, sx) => f.quad(V(sx * A[k][0], A[k][1], z), V(sx * A[k + 1][0], A[k + 1][1], z),
      V(sx * B[k + 1][0], B[k + 1][1], z), V(sx * B[k][0], B[k][1], z), colour, back);
    for (let k = 0; k < NP - 1; k++) {
      const edge = k <= 3 ? 'trim' : k === 6 || k === 7 ? 'tail' : k === 8 ? 'trim' : 'paint';
      const housing = k <= 3 || k >= 6 ? 'trim' : 'paint'; // the lamps' housings, joined across the top
      const centre = 'paint';
      for (const sx of [1, -1]) {
        band(ring, mid, k, edge, sx);
        band(mid, inner, k, housing, sx);
        f.tri(V(0, cy, z), V(sx * inner[k][0], inner[k][1], z), V(sx * inner[k + 1][0], inner[k + 1][1], z), centre, back);
      }
    }
  }
  f.lamps();
  const shell = f.geometry();
  const parts = [shell];
  const box = (w, h, d, colour, x, y, z, rx = 0) => parts.push(part(new THREE.BoxGeometry(w, h, d), colour, at(x, y, z, rx)));
  // Details laid on the bodywork: found by casting down onto the shell, turned to its
  // surface there (and yawed about it), and lifted by half their height.
  const probe = new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const onBody = (geo, colour, x, z, yaw = 0, lift = 0) => {
    ray.set(V(x, 3, z), V(0, -1, 0));
    const hit = ray.intersectObject(probe, false)[0];
    if (!hit) return;
    const n = hit.face.normal.clone();
    if (n.y < 0) n.negate();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw));
    geo.computeBoundingBox();
    const m = new THREE.Matrix4().compose(hit.point.clone().addScaledVector(n, -geo.boundingBox.min.y + lift), q, V(1, 1, 1));
    parts.push(part(geo, colour, m));
  };
  // Heat-extractor louvres on top of each rear haunch: a dark recess with raised slats.
  for (const sx of [1, -1]) {
    onBody(new THREE.BoxGeometry(0.2, 0.006, 0.27), 'trim', sx * 0.74, -1.62, sx * 0.08);
    for (let i = 0; i < 5; i++) onBody(new THREE.BoxGeometry(0.19, 0.016, 0.022), 'trim', sx * (0.74 + (i - 2) * 0.004), -1.73 + i * 0.055, sx * 0.08, 0.004);
  }
  // A slatted vent panel in the middle of the rear deck.
  onBody(new THREE.BoxGeometry(0.56, 0.006, 0.17), 'trim', 0, -1.9);
  for (let i = 0; i < 5; i++) onBody(new THREE.BoxGeometry(0.54, 0.014, 0.016), 'metal', 0, -1.97 + i * 0.035, 0, 0.004);
  // A black lip along the edge of the ducktail.
  for (let i = 0; i < 5; i++) onBody(new THREE.BoxGeometry(0.27, 0.022, 0.05), 'trim', -0.5 + i * 0.25, -2.205, 0);
  // Shark-fin antenna at the back of the roof.
  {
    const shape = new THREE.Shape([new THREE.Vector2(0.07, 0), new THREE.Vector2(-0.09, 0), new THREE.Vector2(-0.07, 0.065)]);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
    g.rotateY(Math.PI / 2); // profile in the y-z plane, thickness along x
    g.translate(-0.015, 0, 0);
    onBody(g, 'trim', 0, -0.62);
  }
  // Fuel cap on the left haunch.
  onBody(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 10), 'metal', 0.91, -1.12);
  // Twin big hexagonal exhausts out at the corners of the diffuser, with diffuser fins
  // between them and red reflectors at its outer corners.
  for (const x of [-0.6, 0.6]) {
    parts.push(part(new THREE.CylinderGeometry(0.062, 0.062, 0.1, 6), 'metal', at(x, 0.34, REAR + 0.052, Math.PI / 2, 0, 0)));
    parts.push(part(new THREE.CylinderGeometry(0.045, 0.045, 0.101, 6), 'trim', at(x, 0.34, REAR + 0.052, Math.PI / 2, 0, 0)));
  }
  for (const x of [-0.36, -0.12, 0.12, 0.36]) box(0.016, 0.07, 0.18, 'trim', x, 0.31, REAR + 0.1);
  for (const x of [-0.66, 0.66]) box(0.12, 0.022, 0.008, 'tail', x, 0.47, REAR + 0.004);
  // Third brake light across the top of the rear screen.
  box(0.42, 0.018, 0.04, 'tail', 0, top(-0.53) + 0.004, -0.53);
  const geo = mergeGeometries(parts.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, shortened(pos.getZ(i)));
  // Keep the car's lengthwise centre exactly where the base model's was (lamps standing
  // proud of the ends move it a hair): trim the front overhang by the difference.
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const err = (min.z + max.z) / 2 - (REAR + FRONT) / 2;
  const span = max.z - FRONT_PIVOT;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z > FRONT_PIVOT) pos.setZ(i, FRONT_PIVOT + (z - FRONT_PIVOT) * (span - 2 * err) / span);
  }
  geo.computeBoundingBox(); // refresh: the loader centres the car on it
  geo.computeVertexNormals();
  return geo;
}

// Covers over the headlights (the base model's glass material): the head-lamp faces,
// lifted a few millimetres off the body.
export function kazeLampGlass(body) {
  const p = body.attributes.position, uv = body.attributes.uv, n = body.attributes.normal;
  const out = [], uvs = [];
  for (let i = 0; i < p.count; i += 3) {
    if (Math.abs(uv.getX(i) - UV.head[0]) > 1e-4 || Math.abs(uv.getY(i) - UV.head[1]) > 1e-4) continue;
    for (let k = 0; k < 3; k++) {
      out.push(p.getX(i + k) + n.getX(i + k) * 0.006, p.getY(i + k) + n.getY(i + k) * 0.006, Math.min(shortened(FRONT), p.getZ(i + k) + n.getZ(i + k) * 0.006)); // never past the nose (keeps the car's length)
      uvs.push(0.5, 0.5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

// Rebuilds a loaded base model (the F599-format scene: body mesh, glass mesh, four wheel
// meshes) into the Kaze GT, in place: new body and lamp glass, same wheels and materials.
export function buildKaze(scene) {
  let body = null, glass = null;
  scene.traverse((o) => {
    if (!o.isMesh || o.name.startsWith('Wheel_')) return;
    if (o.material.name === 'Car_Glass') glass = o;
    else body = o;
  });
  const geo = kazeBodyGeometry();
  body.geometry.dispose();
  body.geometry = geo;
  if (glass) { glass.geometry.dispose(); glass.geometry = kazeLampGlass(geo); }
  body.parent.name = 'KazeGT';
  return scene;
}
