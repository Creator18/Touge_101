// Frame-time probe. Paste into preview_eval on the game page while driving (or with
// window.__autopilot set). Evals time out at 30 s, so:
//
//   1. paste this file, then  __perf.start(20)      (seconds; returns at once)
//   2. await new Promise(r => setTimeout(r, 22000)); JSON.stringify(__perf.report())
//
// Reports frame-time percentiles, spikes, long tasks, and renderer.info (draw calls,
// triangles, programs, geometries, textures) sampled once a second. Compare before/after
// a change on the same seed, route, window size and quality setting.
// Note: the browser pane throttles when hidden — keep it visible or numbers are junk.
window.__perf = (() => {
  const r = __dev.renderer;
  let ft = new Float32Array(0), n = 0, samples = [], longTasks = [], running = false, obs = null;

  function start(seconds = 20) {
    r.info.autoReset = false; r.info.reset(); // whole-frame counts, not just the last pass
    ft = new Float32Array(seconds * 250); n = 0; samples = []; longTasks = []; running = true;
    try {
      obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) longTasks.push(Math.round(e.duration)); });
      obs.observe({ type: 'longtask', buffered: false });
    } catch { obs = null; }
    const end = performance.now() + seconds * 1000;
    let last = performance.now(), nextSample = last + 1000;
    const f = () => {
      const t = performance.now();
      if (n < ft.length) ft[n++] = t - last;
      last = t;
      if (t >= nextSample) {
        nextSample += 1000;
        const i = r.info;
        samples.push({ calls: i.render.calls, tris: i.render.triangles, programs: i.programs?.length ?? 0, geos: i.memory.geometries, tex: i.memory.textures, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null });
      }
      r.info.reset();
      if (t < end) requestAnimationFrame(f); else { running = false; obs?.disconnect(); r.info.autoReset = true; }
    };
    requestAnimationFrame(f);
    return 'running';
  }

  function report() {
    const a = Array.from(ft.subarray(1, n)).sort((x, y) => x - y);
    const pct = (p) => +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1);
    const mean = a.reduce((s, x) => s + x, 0) / a.length;
    const low1 = a.slice(Math.floor(a.length * 0.99));
    const max = (k) => Math.max(...samples.map((s) => s[k] ?? 0));
    const first = samples[0] ?? {}, lastS = samples[samples.length - 1] ?? {};
    return {
      running, frames: a.length,
      throttled: mean > 500 ? 'YES — page is in the background (rAF ~1 Hz): timings invalid, counts still valid' : false,
      fps: +(1000 / mean).toFixed(1),
      ms: { p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: +a[a.length - 1].toFixed(1) },
      low1pctFps: +(1000 / (low1.reduce((s, x) => s + x, 0) / low1.length)).toFixed(1),
      over33: a.filter((x) => x > 33.4).length, over50: a.filter((x) => x > 50).length,
      longTasks: { count: longTasks.length, max: longTasks.length ? Math.max(...longTasks) : 0 },
      drawCalls: { max: max('calls'), last: lastS.calls }, trisMax: max('tris'),
      programs: [first.programs, lastS.programs], geometries: [first.geos, lastS.geos], textures: [first.tex, lastS.tex], heapMB: [first.heapMB, lastS.heapMB],
      pixelRatio: r.getPixelRatio(), size: [innerWidth, innerHeight],
    };
  }

  return { start, report };
})();
