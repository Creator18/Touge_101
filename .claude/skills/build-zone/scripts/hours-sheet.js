// One place at several hours of the day, on one page (design/world/177-lived-in.md). In the page, after enter.js:
//   const H = await import('/.claude/skills/build-zone/scripts/hours-sheet.js');
//   H.start([[55750, [0, -1.8, 1.6], [30, 3, 3]], …], { hours: [18, 21, 2, 7], seed: 3, season: 'fall' }); poll H.job.done, take a screenshot, then H.end()
// A row a place ([metres, eye, target]: m along from there, across, up), a column an hour. Give the page a reload when done.
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
// hour (0-24) → seconds into the day, as climate.js squeezes it
export const secs = (h) => (h >= 6 && h < 10 ? (h - 6) / 4 * 150 : h >= 10 && h < 16 ? 150 + (h - 10) / 6 * 150 : h >= 16 && h < 20 ? 300 + (h - 16) / 4 * 150 : h >= 20 && h < 23 ? 450 + (h - 20) / 6 * 150 : 525 + ((h + 1) % 24) / 7 * 75);
export function at(h, season = 2, weather = 0) { const s = __climate.snapshot(); s[0] = secs(h); s[1] = 0; s[2] = season; s[3] = weather; if (weather === 0) s.fill(0, 4); /* (clear: no wet, no snow left lying, none falling) */ __climate.adopt(s); }
export function start(places, { hours = [18, 21, 2, 7], seed = null, season = 'fall', weather = 0, fov = 55 } = {}) {
  Object.assign(job, { done: false, err: null, n: 0 });
  (async () => { try {
    const d = window.__dev, R = d.renderer, k = ['spring', 'summer', 'fall', 'winter'].indexOf(season);
    window.__autopilot = null; d.setAuto(false);
    if (!window.__hoursOn) { if (seed != null) { d.buildRoad(seed); await W(2500); } window.__hoursOn = true; F.take(); await F.run(3, { draw: 60 }); await W(1200); await F.run(12, { draw: 200 }); } // (the clock is taken once a page: taken a second time the world was lost)
    document.getElementById('sheet')?.remove(); const s = document.createElement('canvas'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; const x = s.getContext('2d'), w = 1280 / hours.length, h = Math.min(w * 9 / 16, 720 / places.length); x.fillRect(0, 0, 1280, 720); document.body.append(s); x.font = '13px sans-serif';
    for (let p = 0; p < places.length; p++) {
      const [m, eye, to] = places[p]; d.placeAt(m, 1.8); await F.run(1.5, { draw: 30 }); await W(150); await F.run(0.5, { draw: 10 });
      for (let q = 0; q < hours.length; q++) {
        at(hours[q], k, weather); await F.run(8, { draw: 999 }); d.placeAt(m, 1.8); d.course().outdoors?.now(); await F.run(0.05, { draw: 1 });
        const c = d.course(), P = ([a, o, y]) => { const e = c.at(m + a, 0), t = e.heading; return [e.x + Math.cos(t) * o, c.ground(e.x, e.z).y + y, e.z - Math.sin(t) * o]; }, cam = d.camera().clone(); cam.clearViewOffset(); cam.fov = fov; cam.aspect = w / h; cam.far = 30000; cam.position.set(...P(eye)); cam.lookAt(...P(to)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        R.render(d.scene, cam); x.drawImage(R.domElement, q * w, p * h, w - 2, h - 2); x.fillStyle = '#fff'; x.fillText(`${m} · ${hours[q]}:00`, q * w + 6, p * h + 15); job.n++;
      }
    }
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
export function end() { document.getElementById('sheet')?.remove(); F.off(); __climate.adopt(null); }
// The same where people live, found on the way (the road is made as one travels: places noted earlier may not be there later): from metre `from` on, a row for each
// place with windows by the road, at least `gap` m apart. sweep(from, { rows, gap, hours }) (out: 'wash' … finds what is put out by day instead, outdoors.js; smoke: chimneys); poll job; job.rows: where they are. Needs start() once before (the clock).
import * as THREE from 'three';
export function sweep(from, { rows = 3, gap = 1500, hours = [18, 21, 2], season = 2, weather = 0, least = 50, to = 60000, fov = 60, back = 24, up = 5, long = 6, smoke = false, out = null } = {}) {
  Object.assign(job, { done: false, err: null, n: 0, rows: [], at: from });
  (async () => { try {
    const d = window.__dev, R = d.renderer, v = new THREE.Vector3();
    document.getElementById('sheet')?.remove(); const s = document.createElement('canvas'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; const x = s.getContext('2d'), w = 1280 / hours.length, h = 720 / rows; x.fillRect(0, 0, 1280, 720); document.body.append(s); x.font = '13px sans-serif';
    for (let m = from, last = -1e9; m < to && job.rows.length < rows; m += 400) {
      job.at = m; d.placeAt(m, 1.8); await F.run(0.5, { draw: 999 }); const c = d.course(), bins = new Map(); c.group.updateMatrixWorld(true);
      c.group.traverse((o) => { if (!o.isMesh) return; if (out) { if (o.name !== 'outdoors' || !o.userData.habit.startsWith(out)) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 24) { const x = P.getX(i), z = P.getZ(i), k = c.metresAt(x, z); if (k < m + 20 || k > m + 420) continue; const p = c.at(k, 0), sd = (x - p.x) * Math.cos(p.heading) - (z - p.z) * Math.sin(p.heading) > 0 ? 1 : -1, key = [Math.round(k / 30) * 30, sd].join(); bins.set(key, (bins.get(key) ?? 0) + 1); } return; } const g = o.geometry, B = g.attributes.aBlink, A = g.attributes.aRoom, K = g.attributes.fac; if (smoke) { const S = g.attributes.aS, O = g.attributes.aC; if (!S || !O) return; for (let i = 0; i < S.count; i += 240 * 6) if (S.getZ(i) > 2.5) { const k = c.metresAt(O.getX(i), O.getZ(i)), p = c.at(k, 0), q = c.at(k, 1); if (k < m + 20 || k > m + 420 || Math.hypot(O.getX(i) - p.x, O.getZ(i) - p.z) > 60) continue; const b = `${Math.round(k / 30) * 30},${(O.getX(i) - p.x) * (q.x - p.x) + (O.getZ(i) - p.z) * (q.z - p.z) > 0 ? 1 : -1}`; bins.set(b, (bins.get(b) ?? 0) + 1); } return; }
        if (!B && !A && !K) return; const P = g.attributes.position;
        for (let i = 0; i < P.count; i += 6) { if (K ? i % 24 : B ? B.getX(i) < 900 : A.getX(i) < 0.5) continue; v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const k = c.metresAt(v.x, v.z); if (k < m + 20 || k > m + 420) continue; const p = c.at(k, 0), q = c.at(k, 1); if (Math.hypot(v.x - p.x, v.z - p.z) > 45) continue; const b = `${Math.round(k / 30) * 30},${(v.x - p.x) * (q.x - p.x) + (v.z - p.z) * (q.z - p.z) > 0 ? 1 : -1}`; bins.set(b, (bins.get(b) ?? 0) + 1); } });
      const best = [...bins].sort((a, b) => b[1] - a[1])[0]; if (!best || best[1] < least) continue; const [at0, side] = best[0].split(',').map(Number); if (at0 - last < gap) continue; last = at0;
      d.placeAt(at0 - 60, 1.8); await F.run(1, { draw: 20 }); await W(120);
      for (let q = 0; q < hours.length; q++) {
        at(hours[q], season, weather); await F.run(6, { draw: 999 }); d.placeAt(at0 - 60, 1.8); c.outdoors?.now(); await F.run(0.05, { draw: 1 });
        const P = ([a, o, y]) => { const e = c.at(at0 + a, 0), t = e.heading; return [e.x + Math.cos(t) * o, c.ground(e.x, e.z).y + y, e.z - Math.sin(t) * o]; }, cam = d.camera().clone(); cam.clearViewOffset(); cam.fov = fov; cam.aspect = w / h; cam.far = 30000; cam.position.set(...P([-back, -side * 2.5, 2.4])); cam.lookAt(...P([long, side * 13, up])); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        R.render(d.scene, cam); x.drawImage(R.domElement, q * w, job.rows.length * h, w - 2, h - 2); x.fillStyle = '#fff'; x.fillText(`${at0} · ${hours[q]}:00`, q * w + 6, job.rows.length * h + 15); job.n++;
      }
      job.rows.push([at0, side, best[1]]);
    }
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
