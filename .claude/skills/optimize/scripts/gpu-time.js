// GPU time of a still picture, by part (upgrade item 112). In the page, the car standing:
//   (await import('/.claude/skills/optimize/scripts/gpu-time.js')).default()          → ms for each case below
//   … .time(draw, 20)                                                                median GPU ms of any draw()
// Needs EXT_disjoint_timer_query_webgl2 (Chrome on most computers). Cases: the whole picture; without the outlines; with
// the shadow not redrawn; at half the resolution; with every lamp and headlight taken out (compiles new programs: slow once).
export async function time(draw, n = 20) {
  const gl = __dev.renderer.getContext(), X = gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!X) return null;
  const out = []; for (let k = 0; k < n; k++) { const q = gl.createQuery(); gl.beginQuery(X.TIME_ELAPSED_EXT, q); draw(); gl.endQuery(X.TIME_ELAPSED_EXT); gl.flush(); for (let w = 0; w < 60 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); w++) await new Promise((f) => setTimeout(f, 2)); if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(X.GPU_DISJOINT_EXT)) out.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); }
  out.sort((a, b) => a - b); return +(out[Math.floor(out.length / 2)] ?? -1).toFixed(2);
}
export default async function ({ lamps = true, n = 20 } = {}) {
  const { OutlineEffect } = await import('/src/render/outline-effect.js'), r = __dev.renderer, s = __dev.scene, cam = __dev.camera(), o = new OutlineEffect(r, { defaultThickness: 0.006, defaultColor: [0, 0, 0] }), sun = []; s.traverse((l) => { if (l.isDirectionalLight && l.castShadow) sun.push(l); });
  const all = () => o.render(s, cam), R = {}, ratio = r.getPixelRatio(); all();
  R.whole = await time(all, n); R.noOutline = await time(() => r.render(s, cam), n);
  r.shadowMap.autoUpdate = false; R.shadowKept = await time(all, n); r.shadowMap.autoUpdate = true;
  r.setPixelRatio(ratio / 2); all(); R.halfPixels = await time(all, n); r.setPixelRatio(ratio); all();
  if (lamps) { const off = []; s.traverse((l) => { if ((l.isPointLight || l.isSpotLight) && l.visible) off.push(l); }); for (const l of off) l.visible = false; all(); all(); R.noLamps = await time(all, n); for (const l of off) l.visible = true; all(); R.lampCount = off.length; }
  R.again = await time(all, n); return R;
}
