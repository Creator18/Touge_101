// A chimney's smoke close up (house.js smoke()): await (await import('…/smoke-shot.js')).default(n, { hour, season, off: [x, y, z], fov }) draws the n-th nearest lit chimney
// on the page. After hours-sheet.js start() (which holds the clock). Take a screenshot, then a reload or hours-sheet's end().
import { at } from './hours-sheet.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export default async function (n = 0, { hour = 8, season = 3, off = [20, 2, -26], fov = 40, kind = 3, up = 4, wait = 6 } = {}) {
  const d = window.__dev, R = d.renderer, L = new Map(), e = d.car().position ?? d.camera().position;
  d.course().group.traverse((o) => { if (o.name !== 'steam') return; const C = o.geometry.attributes.aC, S = o.geometry.attributes.aS; for (let i = 0; i < C.count; i += 96) if (kind === 3 ? S.getZ(i) >= 3 : S.getZ(i) === kind) L.set([C.getX(i), C.getY(i), C.getZ(i)].map((v) => v.toFixed(1)).join(), +S.getZ(i).toFixed(2)); });
  const all = [...L].map(([k, id]) => [k.split(',').map(Number), id]).sort((a, b) => Math.hypot(a[0][0] - e.x, a[0][2] - e.z) - Math.hypot(b[0][0] - e.x, b[0][2] - e.z)), t = all[n]; if (!t) return all.length;
  at(hour, season); await F.run(wait, { draw: 999 });
  const cam = d.camera().clone(), [x, y, z] = t[0]; cam.clearViewOffset(); cam.fov = fov; cam.aspect = 16 / 9; cam.updateProjectionMatrix(); cam.position.set(x + off[0], y + off[1], z + off[2]); cam.lookAt(x, y + up, z); cam.updateMatrixWorld(); R.render(d.scene, cam);
  let s = document.getElementById('sheet'); if (!s) { s = document.createElement('canvas'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; document.body.append(s); } s.getContext('2d').drawImage(R.domElement, 0, 0, 1280, 720);
  return { of: all.length, at: t, near: all.slice(0, 5) };
}
