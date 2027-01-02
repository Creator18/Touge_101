// What a place's stones cost (src/world/masonry.js): (await import('…/stone-cost.js')).start(metres, { seed }); poll job.done → job.got = { plain, stones }.
// After hours-sheet.js start() (which holds the clock). Builds the road anew without them, then with them; at the same place, from the
// driver's seat and turned round: triangles and draws in the picture, the middle and worst time to draw it, and triangles standing near.
import { STONES } from '/src/world/masonry.js';
import * as F from '../../racing-ai/scripts/step-frames.js';
export const job = { done: true };
const clock = () => Performance.prototype.now.call(performance); // (the page's own is held by step-frames.js)
const W = (ms) => new Promise((r) => setTimeout(r, ms));
export function start(m, { seed = 3, n = 80 } = {}) {
  Object.assign(job, { done: false, err: null, got: {} });
  (async () => { try {
    const d = window.__dev, R = d.renderer, gl = R.getContext(), px = new Uint8Array(4);
    for (const on of [false, true]) {
      STONES.on = on; STONES.laid = 0; const t0 = clock(); await d.buildRoad(seed); for (let t = 0; t < 3; t++) { d.placeAt(m, 1.8); await F.run(1.5, { draw: 45 }); await W(150); }
      const cam = d.camera().clone(), T = [], auto = R.info.autoReset; R.info.autoReset = false; let tri = 0, calls = 0; cam.clearViewOffset(); cam.updateProjectionMatrix();
      for (let k = 0; k < n; k++) { if (k === n / 2) { cam.rotateY(Math.PI * 0.35); cam.updateMatrixWorld(); } R.info.reset(); const a = clock(); R.render(d.scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(clock() - a); tri = Math.max(tri, R.info.render.triangles); calls = Math.max(calls, R.info.render.calls); } // (reading one pixel waits for the graphics card)
      R.info.autoReset = auto; T.sort((a, b) => a - b); job.got[on ? 'stones' : 'plain'] = { triangles: tri, calls, ms: +T[n >> 1].toFixed(1), worst: +T[n - 2].toFixed(1), laid: STONES.laid, built: Math.round(clock() - t0) };
    }
  } catch (e) { job.err = String(e.stack || e); } STONES.on = true; job.done = true; })();
}
