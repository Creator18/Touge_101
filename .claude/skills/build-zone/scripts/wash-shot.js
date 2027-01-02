// Washing close up (outdoors.js), four places on one page: (await import('…/wash-shot.js')).start([[metres, nth, hour], …], { hour, season, dist, habit }); poll job.done, then a screenshot.
// After hours-sheet.js start() (which holds the clock). From the road's side of it. wind: [x, z] m/s to try another wind.
import { at } from './hours-sheet.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
export function start(places, { hour = 12, season = 1, dist = 7, habit = 'wash', fov = 45, up = 0.3, weather = 0, wind = null } = {}) {
  Object.assign(job, { done: false, err: null, got: [] });
  (async () => { try {
    const d = window.__dev, R = d.renderer; let s = document.getElementById('sheet'); if (!s) { s = document.createElement('canvas'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; document.body.append(s); } const x = s.getContext('2d');
    for (const [q, [m, nth = 0, when = hour]] of places.entries()) {
      d.placeAt(m, 1.8); await F.run(1.5, { draw: 30 }); await W(400); at(when, season, weather); await F.run(4, { draw: 999 }); d.placeAt(m, 1.8); const c = d.course(); c.outdoors.now(); await F.run(0.1, { draw: 2 });
      const L = []; for (const o of c.outdoors.all) { if (!o.userData.habit.startsWith(habit)) continue; const P = o.geometry.attributes.position, N = o.geometry.attributes.normal; for (let i = 0; i < P.count; i += 36) L.push([[P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getZ(i)], o.visible]); }
      const e = c.at(m, 0), far = ([p]) => Math.hypot(p[0] - e.x, p[2] - e.z); L.sort((a, b) => far(a) - far(b)); const t = L[nth]; job.got.push([m, L.length, t && Math.round(far(t)), t?.[2]]); if (!t) continue;
      let [nx, nz] = t[1]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const [px, py, pz] = t[0], r = c.at(c.metresAt(px, pz), 0); if ((r.x - px) * nx + (r.z - pz) * nz < 0) { nx = -nx; nz = -nz; }
      const cam = d.camera().clone(); cam.clearViewOffset(); cam.fov = fov; cam.aspect = 16 / 9; cam.updateProjectionMatrix(); cam.position.set(px + nx * dist + nz * dist * 0.35, py + up, pz + nz * dist - nx * dist * 0.35); cam.lookAt(px, py - 0.4, pz); cam.updateMatrixWorld(); if (wind) c.outdoors.mats[2].uniforms.uWind.value.set(...wind); R.render(d.scene, cam); x.drawImage(R.domElement, (q % 2) * 640, (q >> 1) * 360, 638, 358);
    }
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
