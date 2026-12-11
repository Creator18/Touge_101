import * as THREE from 'three';

// Side profile (pairs of [z, y], z = along the car, +z = front) extruded across `width`,
// centred on x = 0.
export function extrudeProfile(points, width, material) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  // Shape x -> world z, extrusion -> world x.
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(width / 2, 0, 0);
  return new THREE.Mesh(geometry, material);
}

// Flat shape in the side plane (points are [z, y]) placed at world x.
export function sidePanel(points, x, material) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateY(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.x = x;
  return mesh;
}

// Thin panel spanning from a = [z, y] to b = [z, y], `width` wide in x, nudged `out` along
// its normal. `facing` = +1 for panels facing forward/up, -1 for backward/up.
export function slopedPanel(a, b, width, material, { thickness = 0.02, inset = 0.05, out = 0.012, facing = 1 } = {}) {
  const dz = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dz, dy);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, len - inset * 2), material);
  mesh.rotation.x = Math.atan(-dy / dz);
  const ny = Math.abs(dz) / len;
  const nz = (facing * Math.abs(dy)) / len;
  mesh.position.set(0, (a[1] + b[1]) / 2 + ny * out, (a[0] + b[0]) / 2 + nz * out);
  return mesh;
}

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

// A named component group. `explode` is where it moves to in the exploded view.
export function part(name, explode = [0, 0, 0]) {
  const g = new THREE.Group();
  g.name = name;
  g.userData.explode = new THREE.Vector3(...explode);
  return g;
}

// Low-poly arc of points around (cz, cy), from angle a0 to a1.
export function arc(cz, cy, r, a0, a1, segments) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = a0 + ((a1 - a0) * i) / segments;
    pts.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}
