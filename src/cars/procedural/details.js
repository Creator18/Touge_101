import * as THREE from 'three';
import { box, part } from './util.js';

// Small trim: grille, wing mirrors, exhaust tips, number plates.
export function createDetails(m) {
  const parts = [];

  const grille = part('grille', [0, 0, 0.9]);
  grille.add(box(1.0, 0.14, 0.03, m.trim, 0, 0.5, 2.165));
  for (const dy of [-0.035, 0, 0.035]) {
    grille.add(box(0.96, 0.012, 0.02, m.chrome, 0, 0.5 + dy, 2.183));
  }
  parts.push(grille);

  for (const side of [-1, 1]) {
    const mirror = part(side < 0 ? 'mirror-left' : 'mirror-right', [side * 0.6, 0.3, 0]);
    mirror.add(box(0.14, 0.03, 0.05, m.trim, side * 0.96, 1.0, 0.6));       // stalk
    mirror.add(box(0.09, 0.09, 0.15, m.paint, side * 1.05, 1.03, 0.6));     // housing
    mirror.add(box(0.07, 0.07, 0.01, m.glass, side * 1.05, 1.03, 0.52));    // glass
    parts.push(mirror);
  }

  const exhaust = part('exhaust', [0, -0.1, -0.7]);
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 8), m.chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.55, 0.36, -2.2);
    exhaust.add(pipe);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.161, 8), m.underbody);
    hole.rotation.x = Math.PI / 2;
    hole.position.copy(pipe.position);
    exhaust.add(hole);
  }
  parts.push(exhaust);

  const plates = part('plates'); // stays with the body in the exploded view
  plates.add(box(0.5, 0.11, 0.02, m.plate, 0, 0.365, 2.145));
  plates.add(box(0.5, 0.11, 0.02, m.plate, 0, 0.56, -2.215));
  parts.push(plates);

  return parts;
}
