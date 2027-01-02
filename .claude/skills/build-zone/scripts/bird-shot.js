// Birds close up (src/world/birds.js): (await import('…/bird-shot.js')).start([[metres, kind, hour, t], …], { season, dist }); poll job.done, then a screenshot (canvas #sheet, four a page).
// After hours-sheet.js start() (which holds the clock). dist 0: from the driver's seat, looking at the flock. Otherwise that many metres from its first bird, where the shader puts it at that moment.
import { at } from './hours-sheet.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
// where bird b of flock f is at time t: loop() of birds.js
const where = (f, b, t) => { const a = 6.28318 * (t * b[1] + b[2]), q = b[6] * 6.28318, r = b[0] * (1 + b[3] * 0.5 * Math.sin(a * 0.62 + q)); return [f.p[0] + Math.cos(a) * r * b[7], f.p[1] + b[4] * (Math.sin(a * 0.83 + q * 3) + 0.5 * Math.sin(a * 1.7 + q)), f.p[2] + Math.sin(a) * r / b[7]]; };
export function start(places, { season = 1, dist = 4, fov = 40 } = {}) {
  Object.assign(job, { done: false, err: null, got: [] });
  (async () => { try {
    const d = window.__dev, R = d.renderer; let s = document.getElementById('sheet'); if (!s) { s = document.createElement('canvas'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; document.body.append(s); } const x = s.getContext('2d');
    for (const [q, [m, kind, hour = 11, t = 30, from = 0]] of places.entries()) {
      d.placeAt(m, 1.8); await F.run(1, { draw: 20 }); await W(250); at(hour, season, 0); await F.run(5, { draw: 999 }); d.placeAt(m, 1.8); await F.run(0.1, { draw: 2 });
      const c = d.course(), B = c.birds, e = c.at(m, 0), cam = d.camera().clone(); B.update(t, Math.round(m / 2), d.camera(), true);
      const L = B.list.filter((f) => f.kind === kind).sort((a, b) => Math.hypot(a.p[0] - e.x, a.p[2] - e.z) - Math.hypot(b.p[0] - e.x, b.p[2] - e.z)), f = L[0]; job.got.push([m, B.list.map((g) => `${g.kind}${g.n}${g.out ? '' : '-'}`).join(' '), f && Math.round(Math.hypot(f.p[0] - e.x, f.p[2] - e.z))]); if (!f) continue;
      const p = where(f, f.birds[0], t); cam.clearViewOffset(); cam.fov = dist ? fov : 60; cam.aspect = 16 / 9; if (dist) cam.position.set(p[0] + Math.cos(from) * dist, p[1] - dist * 0.35, p[2] + Math.sin(from) * dist); else cam.position.set(e.x, c.ground(e.x, e.z).y + 1.4, e.z); cam.lookAt(...(dist ? p : f.p)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      R.render(d.scene, cam); x.drawImage(R.domElement, (q % 2) * 640, (q >> 1) * 360, 638, 358);
    }
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
// What the driver sees: wide([[kind of place, m into it, hour], …], { season }): two full-width strips (the upper half of the game's own view). job.got: each flock in view, its distance and where on the screen.
export function wide(places, { season = 1 } = {}) {
  Object.assign(job, { done: false, err: null, got: [] });
  (async () => { try {
    const d = window.__dev, R = d.renderer, { Vector3 } = await import('three'), v = new Vector3(); document.getElementById('sheet')?.remove(); const s = document.createElement('canvas'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; document.body.append(s); const x = s.getContext('2d');
    for (const [q, [kind, into, hour = 11]] of places.entries()) {
      let m = null; for (let t = 0; t < 5; t++) { const r = d.course().regions(-12000, 40000).find((r) => (kind === 'front' ? r.kind === 'shore' && d.course().frontOwn((r.from + r.to) >> 2) : r.kind === kind)); if (!r) break; const to = r.from + into, same = m === to; m = to; d.placeAt(m, 1.8); await F.run(1, { draw: 20 }); await W(250); if (same) break; }
      if (m === null) { job.got.push([kind, 'none on this road']); continue; } at(hour, season, 0); await F.run(4, { draw: 999 }); d.placeAt(m, 1.8); await F.run(0.2, { draw: 2 });
      const cam = d.camera(), L = []; cam.updateMatrixWorld(); for (const f of d.course().birds.list) { v.set(...f.p); const D = v.distanceTo(cam.position); v.project(cam); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) L.push(`${f.kind}${f.n}${f.out ? '' : ' (in)'} ${Math.round(D)} m (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`); } job.got.push([kind, m, L]);
      R.render(d.scene, cam); const c = R.domElement; x.drawImage(c, 0, 0, c.width, c.height / 2, 0, q * 360, 1280, 360);
    }
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
