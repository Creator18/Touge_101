// Does the box test ever take out something that shows? (await import('…/cull-look.js')).start([metres, …]); poll job.done; job.rows: [metres, way, pixels that differ, calls and thousands of triangles without, with].
// The same picture drawn with render/cull.js off and on, twelve ways round from the driver's head and from a low spot beside the car, everything else held still. All the passes of one frame are counted (the sun's near shadows, ink; the far map, drawn only now and then, is left out).
import * as THREE from 'three';
import { cull } from '/src/render/cull.js';
export const job = { done: true };
export function start(places, { n = 12, hour = null, season = 1, weather = 0 } = {}) {
  Object.assign(job, { done: false, err: null, rows: [] });
  (async () => { try {
    const F = await import('../../racing-ai/scripts/step-frames.js'), d = window.__dev, R = d.renderer, T = new THREE.WebGLRenderTarget(960, 540), a = new Uint8Array(960 * 540 * 4), b = new Uint8Array(a.length), S = d.scene.getObjectByName('far sun').shadow, auto = R.info.autoReset;
    for (const m of places) {
      if (hour !== null) { (await import('./hours-sheet.js')).at(hour, season, weather); await F.run(2, { draw: 999 }); }
      if (typeof m === 'number') { d.placeAt(m, 1.8); await F.run(3, { draw: 999 }); d.placeAt(m, 1.8); await F.run(0.1, { draw: 2 }); }
      const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.35, d.camera().far), p = d.car().position, was = R.getRenderTarget();
      for (let k = 0; k < n; k++) {
        const y = k * 2 * Math.PI / n, low = k % 2; cam.position.set(p.x + (low ? 4 * Math.sin(y) : 0), p.y + (low ? 0.6 : 1.6), p.z + (low ? 4 * Math.cos(y) : 0)); cam.lookAt(cam.position.x + Math.sin(y), cam.position.y + 0.02, cam.position.z + Math.cos(y)); cam.updateMatrixWorld();
        const got = []; for (const [on, buf] of [[false, a], [true, b]]) { cull.on = on; S.needsUpdate = true; R.render(d.scene, cam); S.needsUpdate = false; R.info.autoReset = false; R.info.reset(); R.setRenderTarget(T); R.clear(); R.render(d.scene, cam); got.push(R.info.render.calls, Math.round(R.info.render.triangles / 1000)); R.readRenderTargetPixels(T, 0, 0, 960, 540, buf); }
        let bad = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) bad++; job.rows.push([m, Math.round(y * 57.3), bad, ...got]);
      }
      R.setRenderTarget(was); await new Promise((r) => setTimeout(r, 0));
    }
    R.info.autoReset = auto; T.dispose();
  } catch (e) { job.err = String(e.stack || e); } cull.on = true; job.done = true; })();
}
