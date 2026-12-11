import * as THREE from 'three';
import { createMaterials } from './materials.js';
import { createBody } from './body.js';
import { createCabin } from './cabin.js';
import { createWheels } from './wheels.js';
import { createLights } from './lights.js';
import { createAero } from './aero.js';
import { createDetails } from './details.js';

// Builds the low-poly car out of separate, named component groups.
// Car faces +Z and sits on y = 0. car.userData holds:
//   parts        – { name: group } for every component
//   materials    – shared materials (change materials.paint.color to repaint)
//   wheels       – spinning wheel groups (rotate on local X)
//   frontPivots  – steering pivots for the front wheels (rotate on Y)
export function createCar({ color = 0xd62828 } = {}) {
  const car = new THREE.Group();
  car.name = 'car';
  const m = createMaterials(color);

  const wheels = createWheels(m);
  const components = [
    ...createBody(m),
    ...createCabin(m),
    ...wheels.parts,
    ...createLights(m),
    ...createAero(m),
    ...createDetails(m),
  ];

  const parts = {};
  for (const c of components) {
    car.add(c);
    parts[c.name] = c;
  }

  car.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  car.userData = { parts, materials: m, wheels: wheels.wheels, frontPivots: wheels.frontPivots };
  return car;
}

export function setCarColor(car, color) {
  car.userData.materials.paint.color.set(color);
}
