import * as THREE from 'three';
import { DIM } from './dims.js';
import { box, part } from './util.js';

// Four wheel assemblies. Each is a pivot (steers on Y) holding a fixed brake caliper
// and a spinning wheel (tyre, rim, spokes, hub, brake disc).
export function createWheels(m) {
  const parts = [];
  const wheels = [];
  const frontPivots = [];

  for (const [axle, z] of [['front', DIM.frontAxle], ['rear', DIM.rearAxle]]) {
    for (const side of [-1, 1]) {
      const name = `wheel-${axle}-${side < 0 ? 'left' : 'right'}`;
      const pivot = part(name, [side * 0.9, 0, 0]);
      pivot.position.set(side * DIM.trackHalf, DIM.wheelRadius, z);

      const spinner = createWheel(m, side);
      pivot.add(spinner);

      // Caliper stays put while the wheel turns; sits inside the rim, toward the rear.
      const caliper = box(0.05, 0.13, 0.08, m.caliper, side * 0.04, 0.055, -0.1);
      pivot.add(caliper);

      parts.push(pivot);
      wheels.push(spinner);
      if (axle === 'front') frontPivots.push(pivot);
    }
  }
  return { parts, wheels, frontPivots };
}

function polygon(radius, sides) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    pts.push(new THREE.Vector2(Math.cos(a) * radius, Math.sin(a) * radius));
  }
  return pts;
}

// Flat octagonal ring (outer radius ro, hole ri) of thickness `depth`, axis along X.
function octRing(ro, ri, depth, material) {
  const shape = new THREE.Shape(polygon(ro, 8));
  shape.holes.push(new THREE.Path(polygon(ri, 8).reverse()));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateY(Math.PI / 2);
  return new THREE.Mesh(geometry, material);
}

function createWheel(m, side) {
  const r = DIM.wheelRadius;
  const w = DIM.wheelWidth;
  const wheel = new THREE.Group();
  const axleAligned = (mesh) => { mesh.rotation.z = Math.PI / 2; return mesh; };
  const outer = side * (w / 2);

  // Tyre: octagonal ring, with a raised tread band.
  wheel.add(octRing(r, r * 0.64, w * 0.84, m.tire));
  wheel.add(octRing(r * 0.95, r * 0.66, w, m.tire));

  // Rim lip on the outer face.
  const lip = octRing(r * 0.66, r * 0.57, 0.05, m.rim);
  lip.position.x = outer - side * 0.02;
  wheel.add(lip);

  // Dark backing so you can't see through the wheel, then the brake disc.
  const backing = axleAligned(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.02, 8), m.underbody));
  backing.position.x = -side * 0.08;
  wheel.add(backing);
  const disc = axleAligned(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.025, 10), m.disc));
  disc.position.x = 0;
  wheel.add(disc);

  // Five spokes and a hub cap.
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, r * 0.5, 0.06), m.rim);
    spoke.geometry.translate(0, r * 0.31, 0);
    spoke.position.x = outer - side * 0.015;
    spoke.rotation.x = (i / 5) * Math.PI * 2;
    wheel.add(spoke);
  }
  const hub = axleAligned(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.05, 6), m.chrome));
  hub.position.x = outer;
  wheel.add(hub);

  return wheel;
}
