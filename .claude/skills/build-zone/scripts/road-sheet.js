// Nine views from the road on one page: at each place the eye stands over the road, 1.5 m up, turned to one side. For walls, terraces and fronts as a driver passes them.
// After hours-sheet.js start() (which holds the clock): (await import('…/road-sheet.js')).start([[place, turn°, pitch°], …], { hour, season, fov, up }); poll job.done, then a screenshot (canvas #sheet).
// place: metres along the road, or [kind of region, how far along it 0 … 1, which of them]. turn: 0 ahead, + to the left (the sea's side), - to the right (the hill).
import * as THREE from 'three';
import { at } from './hours-sheet.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
export function start(places, { hour = 10.5, season = 1, weather = 0, fov = 50, up = 1.5, cols = 3 } = {}) {
  Object.assign(job, { done: false, err: null });
  (async () => { try {
    const d = window.__dev, R = d.renderer, w = 1280 / cols, h = Math.round(w * 9 / 16), old = document.getElementById('sheet'), s = document.createElement('canvas'), g = s.getContext('2d'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999;background:#222'; g.font = '12px sans-serif';
    for (const [q, [place, turn = -35, pitch = 2]] of places.entries()) {
      const find = () => { if (typeof place === 'number') return place; const [kind, f = 0.5, nth = 0] = place, r = d.course().regions(-12000, 75000).filter((r) => r.kind === kind)[nth]; return r ? Math.round(r.from + (r.to - r.from) * f) : null; }; // (marks move when the road grows: looked up afresh each time)
      let m = null; for (let t = 0; t < 5; t++) { const now = find(); if (now === null || now === m) break; m = now; d.placeAt(m, 1.8); await F.run(1, { draw: 30 }); await W(150); } if (m === null) continue; d.placeAt(m, 1.8); await F.run(0.6, { draw: 18 }); at(hour, season, weather); await F.run(q ? 0.4 : 3, { draw: 999 }); d.placeAt(m, 1.8); d.course().outdoors.now(); await F.run(0.1, { draw: 3 });
      const c = d.course(), p = c.at(m, 0), a = c.at(m + 10, 0), b = Math.atan2(a.x - p.x, a.z - p.z) + turn * Math.PI / 180, cam = d.camera().clone(), y = c.ground(p.x, p.z).y + up; cam.clearViewOffset(); cam.fov = fov; cam.aspect = 16 / 9; cam.position.set(p.x, y, p.z); cam.lookAt(p.x + Math.sin(b) * 20, y + Math.tan(pitch * Math.PI / 180) * 20, p.z + Math.cos(b) * 20); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.render(d.scene, cam);
      const X = (q % cols) * w, Y = Math.floor(q / cols) * h; g.drawImage(R.domElement, X, Y, w - 2, h - 2); g.fillStyle = '#000'; g.fillRect(X, Y, 130, 16); g.fillStyle = '#fff'; g.fillText(`${typeof place === 'number' ? '' : place[0] + ' '}${m} ${turn}°`, X + 4, Y + 12);
    }
    old?.remove(); document.body.append(s);
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
