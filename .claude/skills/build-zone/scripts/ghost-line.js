// How much of the car's thick outline is left while its drift afterimages stand round it (afterimage.js, outline-effect.js).
//   const L = await import('/.claude/skills/build-zone/scripts/ghost-line.js?v=1'); await L.default({ drift: 25, kmh: 70 })
// Slides the car on screen sideways in steps, leaving real afterimages, and draws the last moment three times: with no outline, with it, and
// with it among the afterimages. Gives the share of the line's pixels still dark, for several eyes, and shows the pictures on the page.
// The car is put back. (`before: true` draws the afterimages in the main pass, as it was until 2 January 2027.)
import * as THREE from 'three';
import { OutlineEffect } from '/src/render/outline-effect.js';
import { createAfterimages } from '/src/effects/afterimage.js';
export default async function ({ drift = 25, kmh = 70, before = false, W = 640, H = 360 } = {}) {
  const d = window.__dev, R = d.renderer, scene = d.scene, car = d.car(), P = car.position.clone(), Q = car.quaternion.clone();
  const fx = new OutlineEffect(R, { defaultThickness: 0.006, defaultColor: [0, 0, 0] }), trail = createAfterimages(scene), size = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
  const page = document.createElement('canvas'); page.width = W * 2; page.height = H * 3; const x = page.getContext('2d', { willReadFrequently: true });
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(Q).setY(0).normalize(), up = new THREE.Vector3(0, 1, 0), a = (drift * Math.PI) / 180;
  const nose = new THREE.Quaternion().setFromAxisAngle(up, a), out = [], eyes = [[0, 2.1, -6], [3, 1.8, -5.5], [-4.5, 1.5, -2]];
  const cam = new THREE.PerspectiveCamera(60, W / H, 0.1, 3000), side = new THREE.Vector3().crossVectors(up, fwd);
  R.setPixelRatio(1); R.setSize(W, H, false);
  const shot = (q) => { fx.render(scene, cam); x.drawImage(R.domElement, (q % 2) * W, (q >> 1) * H); return x.getImageData((q % 2) * W, (q >> 1) * H, W, H).data; };
  try {
    car.quaternion.premultiply(nose);
    for (let k = 0; k < eyes.length; k++) {
      const go = () => { trail.clear(); for (let i = -11; i <= 0; i++) { car.position.copy(P).addScaledVector(fwd, (i * 0.035 * kmh) / 3.6); car.updateMatrixWorld(true); cam.position.copy(car.position).addScaledVector(side, eyes[k][0]).addScaledVector(up, eyes[k][1]).addScaledVector(fwd, eyes[k][2]); cam.lookAt(car.position.x, car.position.y + 0.7, car.position.z); cam.updateMatrixWorld(); trail.update(0.035, car, true, cam); } };
      go(); fx.late = before ? [] : trail.meshes ?? []; const live = trail.live; const withGhosts = shot(k * 2 + 1); trail.clear(); const line = shot(k * 2);
      fx.enabled = false; fx.render(scene, cam); const c = document.createElement('canvas'); c.width = W; c.height = H; const y = c.getContext('2d'); y.drawImage(R.domElement, 0, 0); const bare = y.getImageData(0, 0, W, H).data; fx.enabled = true;
      // (the car's own line: pixels the outline darkened, near the middle of the picture)
      let n = 0, left = 0, grey = 0; const L = (D, i) => D[i] + D[i + 1] + D[i + 2];
      for (let v = H * 0.2; v < H * 0.9; v++) for (let u = W * 0.25; u < W * 0.75; u++) { const i = (Math.floor(v) * W + Math.floor(u)) * 4; if (L(line, i) < 60 && L(bare, i) > 180) { n++; if (L(withGhosts, i) < 150) left++; grey += L(withGhosts, i) / 3; } }
      out.push({ eye: eyes[k], ghosts: live, line: n, left: +(left / n).toFixed(3), mean: Math.round(grey / n) });
    }
  } finally { trail.dispose(); car.position.copy(P); car.quaternion.copy(Q); car.updateMatrixWorld(true); R.setPixelRatio(pr); R.setSize(size.x, size.y, false); }
  document.getElementById('ghost-line')?.remove(); page.id = 'ghost-line'; Object.assign(page.style, { position: 'fixed', inset: 0, height: '100%', zIndex: 99999, background: '#000' }); document.body.append(page); page.onclick = () => page.remove();
  return out;
}
