// The shadows while driving: the car carried along the road at a steady speed, a picture every so often (canvas #sheet), and how often the far map is drawn and what a frame costs then.
// After hours-sheet.js start(): (await import('…/shadow-drive.js')).start({ from, kmh, hour, split }); poll job.done. job.got: { frames, drawn, plain, far } (ms, middle of each).
import { at } from './hours-sheet.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const clock = () => Performance.prototype.now.call(performance), mid = (a) => a.length ? +a.sort((x, y) => x - y)[a.length >> 1].toFixed(1) : null;
export function start({ from, kmh = 120, hour = 9, season = 1, weather = 0, split = false, each = 30, n = 6 }) {
  Object.assign(job, { done: false, err: null, got: null });
  (async () => { try {
    const d = window.__dev, R = d.renderer, gl = R.getContext(), px = new Uint8Array(4), S = d.scene.getObjectByName('far sun').shadow; document.getElementById('sheet')?.remove();
    const s = document.createElement('canvas'), g = s.getContext('2d'); s.id = 'sheet'; s.width = 1280; s.height = 720; s.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999';
    d.placeAt(from, 1.8); at(hour, season, weather); await F.run(3, { draw: 999 }); const plain = [], far = []; let frames = 0, hit = false; const um = S.updateMatrices; S.updateMatrices = function (l) { hit = true; return um.call(this, l); };
    if (split) { const a = d.camera(), b = a.clone(); b.position.y += 3; window.__split = { cameras: [a, b], cars: [d.car(), d.car()] }; }
    for (let k = 0; k < n; k++) {
      for (let f = 0; f < each; f++, frames++) { const t = clock(); d.placeAt(from + (frames + 1) * kmh / 3.6 / 60, 1.8); await F.run(1 / 60, { draw: 1 }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); (hit ? far : plain).push(clock() - t); hit = false; }
      g.drawImage(R.domElement, (k % 3) * 427, Math.floor(k / 3) * 360, 426, 240);
    }
    window.__split = null; S.updateMatrices = um; document.body.append(s); job.got = { frames, plain: mid(plain), far: mid(far), drawn: far.length };
  } catch (e) { window.__split = null; job.err = String(e.stack || e); } job.done = true; })();
}
