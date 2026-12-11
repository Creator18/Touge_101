import * as THREE from 'three';
import { box, part } from './util.js';

// Headlights (bezel + lens + indicator) and a full-width tail light bar.
export function createLights(m) {
  const front = part('headlights', [0, 0, 0.6]);
  for (const side of [-1, 1]) {
    const unit = new THREE.Group();
    unit.position.set(side * 0.6, 0.73, 2.078);
    unit.rotation.x = 0.81; // lie flat on the sloped nose
    unit.add(box(0.46, 0.03, 0.18, m.trim));                     // bezel
    unit.add(box(0.3, 0.035, 0.11, m.headlight, side * -0.05, 0.004, 0.01)); // lens
    unit.add(box(0.08, 0.035, 0.08, m.indicator, side * 0.17, 0.004, 0.01)); // indicator
    front.add(unit);
  }

  const rear = part('taillights', [0, 0, -0.6]);
  const z = -2.205;
  rear.add(box(1.5, 0.05, 0.02, m.trim, 0, 0.71, z));             // dark strip behind
  rear.add(box(1.36, 0.022, 0.025, m.taillight, 0, 0.71, z - 0.004)); // light bar
  for (const side of [-1, 1]) {
    rear.add(box(0.26, 0.09, 0.03, m.taillight, side * 0.6, 0.71, z - 0.006));
    rear.add(box(0.07, 0.05, 0.035, m.reverse, side * 0.38, 0.71, z - 0.008));
  }

  return [front, rear];
}
