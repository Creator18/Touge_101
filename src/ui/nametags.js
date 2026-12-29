// Names over the other drivers' cars (the online rival, a race's other car): any car
// with userData.nameTag gets a little slanted tag floating above its roof, smaller
// with distance, gone behind the camera or far off.
//
//   const tags = createNameTags();
//   tags.update(cars, camera)   // every frame

import { frame } from './frame.js';
import * as THREE from 'three';

const FAR = 260, LIFT = 1.9;

export function createNameTags() {
  const root = document.createElement('div');
  root.id = 'nametags';
  document.body.appendChild(root);
  const tags = new Map(); // car → element
  const v = new THREE.Vector3();
  return {
    update(cars, camera) {
      const seen = new Set();
      for (const c of cars) {
        const name = c?.userData?.nameTag;
        if (!name || !c.parent) continue;
        seen.add(c);
        let el = tags.get(c);
        if (!el) { el = document.createElement('div'); el.className = 'nt'; root.appendChild(el); tags.set(c, el); }
        if (el.textContent !== name.toUpperCase()) el.textContent = name.toUpperCase();
        v.set(c.position.x, c.position.y + LIFT, c.position.z);
        const dist = v.distanceTo(camera.position);
        v.project(camera);
        const on = v.z < 1 && dist < FAR && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
        el.style.display = on ? '' : 'none';
        if (!on) continue;
        const x = (v.x * 0.5 + 0.5) * frame.w, y = (-v.y * 0.5 + 0.5) * frame.h;
        const k = THREE.MathUtils.clamp(26 / Math.max(1, dist), 0.7, 1.25);
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${k.toFixed(3)}) rotate(-3deg)`;
        el.style.opacity = String(THREE.MathUtils.clamp((FAR - dist) / 60, 0, 1));
      }
      for (const [c, el] of tags) if (!seen.has(c)) { el.remove(); tags.delete(c); }
    },
  };
}
