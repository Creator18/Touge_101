import * as THREE from 'three';
import { mesh, faceExtrude, ring, box } from './geo.js';

export const RIM_STYLES = ['stock', 'tri-spoke', 'five-spoke', 'split-spoke', 'mesh', 'deep-dish', 'turbofan', 'steelie'];

// Builds a rim of outer radius R in "face space": the outer face is the z = 0 plane and
// the rim extends back toward -z. The caller turns +z to face out of the car.
export function buildRim(style, R, hub = 0.2) {
  const g = new THREE.Group();
  g.name = `rim-${style}`;
  if (style === 'stock') return g;

  // Shared: barrel, back plate, brake disc, outer lip.
  const barrel = new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.16, 16, 1, true);
  barrel.rotateX(Math.PI / 2);
  barrel.translate(0, 0, -0.1);
  g.add(mesh(barrel, 'rimInner'));
  const back = new THREE.CircleGeometry(R * 0.9, 16);
  back.translate(0, 0, -0.18);
  g.add(mesh(back, 'rimInner'));
  const disc = new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.02, 16);
  disc.rotateX(Math.PI / 2);
  disc.translate(0, 0, -0.12);
  g.add(mesh(disc, 'disc'));

  const lipInner = style === 'deep-dish' ? 0.62 : 0.86;
  g.add(mesh(ring(R, R * lipInner, 0.03), style === 'deep-dish' ? 'chrome' : 'rim'));

  const spokes = (count, build) => {
    for (let i = 0; i < count; i++) {
      const s = build(i);
      s.rotateZ((i / count) * Math.PI * 2);
      g.add(mesh(s, 'rim'));
    }
  };
  const taper = (w0, w1, r0, r1, depth, z) => {
    const s = faceExtrude([[-w0, r0], [w0, r0], [w1, r1], [-w1, r1]], depth);
    s.translate(0, 0, z);
    return s;
  };

  switch (style) {
    case 'tri-spoke':
      // Three broad blades, widening out to the lip and swept slightly, on a big hub.
      spokes(3, () => {
        const s = taper(0.045, 0.085, R * 0.14, R * 0.88, 0.04, -0.018);
        s.rotateZ(0.14);
        return s;
      });
      g.add(mesh(cap(R * 0.3, 0.045, -0.008), 'rim'));
      g.add(mesh(cap(R * 0.13, 0.05, -0.004), 'chrome'));
      break;
    case 'five-spoke':
      spokes(5, () => taper(0.045, 0.026, R * 0.12, R * 0.9, 0.035, -0.015));
      g.add(mesh(cap(R * 0.22, 0.04, -0.01), 'rim'));
      break;
    case 'split-spoke':
      spokes(10, (i) => {
        const s = taper(0.018, 0.012, R * 0.15, R * 0.9, 0.03, -0.015);
        s.rotateZ((i % 2 ? 1 : -1) * 0.13);
        return s;
      });
      g.add(mesh(cap(R * 0.22, 0.04, -0.01), 'rim'));
      break;
    case 'mesh':
      spokes(16, (i) => {
        const s = taper(0.011, 0.009, R * 0.1, R * 0.9, 0.02, i % 2 ? -0.03 : -0.015);
        s.rotateZ(i % 2 ? 0.28 : -0.28);
        return s;
      });
      g.add(mesh(ring(R * 0.88, R * 0.8, 0.02), 'rim'));
      g.add(mesh(cap(R * 0.18, 0.04, -0.01), 'chrome'));
      break;
    case 'deep-dish': {
      // Recessed centre: a step barrel down to six spokes set well back, but never behind the car's own hub (hub: m in from the face).
      const set = Math.max(-0.08, 0.022 - hub);
      const step = new THREE.CylinderGeometry(R * 0.62, R * 0.62, 0.08, 16, 1, true);
      step.rotateX(Math.PI / 2);
      step.translate(0, 0, -0.07);
      g.add(mesh(step, 'rimInner'));
      spokes(6, () => taper(0.03, 0.022, R * 0.1, R * 0.64, 0.03, set));
      g.add(mesh(cap(R * 0.16, 0.05, set + 0.01), 'chrome'));
      break;
    }
    case 'turbofan': {
      const face = new THREE.CircleGeometry(R * 0.87, 16);
      face.translate(0, 0, -0.04);
      g.add(mesh(face, 'rim'));
      for (let i = 0; i < 12; i++) {
        const blade = box(0.022, R * 0.55, 0.035);
        blade.rotateY(0.6);
        blade.translate(0, R * 0.55, -0.02);
        blade.rotateZ((i / 12) * Math.PI * 2);
        g.add(mesh(blade, 'rim'));
      }
      g.add(mesh(cap(R * 0.24, 0.035, -0.005), 'chrome'));
      break;
    }
    case 'steelie': {
      const face = new THREE.CircleGeometry(R * 0.87, 16);
      face.translate(0, 0, -0.04);
      g.add(mesh(face, 'rim'));
      for (let i = 0; i < 8; i++) {
        const hole = new THREE.CircleGeometry(R * 0.09, 8);
        const a = (i / 8) * Math.PI * 2;
        hole.translate(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6, -0.038);
        g.add(mesh(hole, 'rimInner'));
      }
      for (let i = 0; i < 5; i++) {
        const nut = new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6);
        nut.rotateX(Math.PI / 2);
        const a = (i / 5) * Math.PI * 2;
        nut.translate(Math.cos(a) * R * 0.28, Math.sin(a) * R * 0.28, -0.03);
        g.add(mesh(nut, 'chrome'));
      }
      g.add(mesh(cap(R * 0.16, 0.03, -0.02), 'chrome'));
      break;
    }
  }
  return g;
}

function cap(r, depth, z) {
  const c = new THREE.CylinderGeometry(r * 0.8, r, depth, 10);
  c.rotateX(Math.PI / 2);
  c.translate(0, 0, z);
  return c;
}
