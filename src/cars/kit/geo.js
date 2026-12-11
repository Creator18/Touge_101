import * as THREE from 'three';

// A kit mesh: material is assigned later from its slot (see materials.js).
export function mesh(geometry, slot) {
  const m = new THREE.Mesh(geometry);
  m.userData.slot = slot;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Side profile (points [z, y]) extruded across x, centred on x0.
export function sideExtrude(points, width, x0 = 0) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(x0 + width / 2, 0, 0);
  return g;
}

// Top-view outline (points [x, z]) extruded upward from y0 by `thickness`.
export function topExtrude(points, thickness, y0) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // shape y -> world z, extrusion -> world -y
  g.translate(0, y0 + thickness, 0);
  return g;
}

// Face-on outline (points [x, y]) extruded toward -z from z = 0 by `depth`.
export function faceExtrude(shapeOrPoints, depth) {
  const shape = shapeOrPoints instanceof THREE.Shape
    ? shapeOrPoints
    : new THREE.Shape(shapeOrPoints.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth);
  return g;
}

export function circlePoints(r, segments, phase = 0) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = phase + (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return pts;
}

// Flat ring facing +z, from z = 0 back to -depth.
export function ring(ro, ri, depth, segments = 16) {
  const shape = new THREE.Shape(circlePoints(ro, segments));
  shape.holes.push(new THREE.Path(circlePoints(ri, segments).reverse()));
  return faceExtrude(shape, depth);
}

export function box(w, h, d, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

// Lofts a closed cross-section along x. sectionAt(x) returns [z, y] points (same count
// for every x, counter-clockwise seen from +x). Faceted normals for the low-poly look.
export function loftX(xs, sectionAt) {
  const sections = xs.map((x) => sectionAt(x).map(([z, y]) => new THREE.Vector3(x, y, z)));
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let s = 0; s < sections.length - 1; s++) {
    const A = sections[s];
    const B = sections[s + 1];
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      quad(A[i].toArray(), A[j].toArray(), B[j].toArray(), B[i].toArray());
    }
  }
  // End caps.
  for (const [sec, flip] of [[sections[0], true], [sections[sections.length - 1], false]]) {
    const flat = sec.map((v) => new THREE.Vector2(v.z, v.y));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const tri = flip ? [sec[a], sec[c], sec[b]] : [sec[a], sec[b], sec[c]];
      for (const v of tri) pos.push(v.x, v.y, v.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function range(a, b, n) {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}
