// The sun's near shadow map alone (left) and with the far one (right): (await import('…/shadow-reach.js')).start([[kind of place or metres, hour], …]); poll job.done, then a screenshot (canvas #sheet).
// After hours-sheet.js start() (which holds the clock). From over the driver's head. job.got: what one drawing costs, ms: near map alone, and on a frame that draws the far map too (render/farshadow.js).
import { at } from './hours-sheet.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const W = (ms) => new Promise((r) => setTimeout(r, ms)), clock = () => Performance.prototype.now.call(performance);
export function start(places, { season = 1, up = 7, back = 12 } = {}) {
  Object.assign(job, { done: false, err: null, got: [] });
  (async () => { try {
    const d = window.__dev, R = d.renderer, gl = R.getContext(), px = new Uint8Array(4), L = d.scene.getObjectByName('far sun'), S = L.shadow, fr = S.getFrustum(), keep = fr.intersectsObject; document.getElementById('sheet')?.remove();
    const s = document.createElement('canvas'), rows = places.length, h = Math.floor(720 / rows), w = Math.round(h * 16 / 9) > 640 ? 640 : Math.round(h * 16 / 9); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999'; document.body.append(s); const x = s.getContext('2d'); x.font = '12px sans-serif';
    for (const [q, [kind, hour = 10]] of places.entries()) {
      let m = kind; for (let t = 0; t < 4; t++) { const c = d.course(), r = c.regions(-12000, 75000).find((r) => r.kind === kind); const to = r ? Math.round((r.from + r.to) / 2) : m; if (typeof to !== 'number' || (t && to === m)) break; m = to; d.placeAt(m, 1.8); await F.run(1, { draw: 30 }); await W(150); }
      if (typeof m !== 'number') { job.got.push([kind, 'none']); continue; } at(hour, season, 0); await F.run(3, { draw: 999 }); d.placeAt(m, 1.8); await F.run(0.2, { draw: 2 });
      const cam = d.camera().clone(); cam.clearViewOffset(); cam.aspect = 16 / 9; cam.position.y += up; cam.translateZ(back); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const ms = [];
      for (const on of [false, true]) { fr.intersectsObject = on ? keep : () => false; const T = []; for (let k = 0; k < 12; k++) { S.needsUpdate = on || k === 0; const a = clock(); R.render(d.scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(clock() - a); } T.sort((a, b) => a - b); ms.push(+T[6].toFixed(1)); x.drawImage(R.domElement, on ? 640 : 0, q * h, 638, h - 2); x.fillStyle = '#000'; x.fillRect(on ? 640 : 0, q * h, 130, 16); x.fillStyle = '#fff'; x.fillText(`${kind} ${m} ${on ? 'far too' : 'near only'}`, (on ? 640 : 0) + 4, q * h + 12); }
      job.got.push([kind, m, ...ms]);
    }
    fr.intersectsObject = keep; S.needsUpdate = true;
  } catch (e) { job.err = String(e.stack || e); } job.done = true; })();
}
