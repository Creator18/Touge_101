// The measuring run (upgrade item 112). In the page:
//   const P = await import('/.claude/skills/optimize/scripts/perf-run.js');
//   P.start({ m: 1200, seconds: 18, season, weather, time, ratio, label })   returns at once; the auto driver drives, the usual camera follows
//   P.report()                                                              one row, a second or two after it has ended
//   P.csv()                                                                 all rows so far
// The pane must be in sight. gap: between frames (what you see); loop: the work inside a frame (what a change saves, even
// where the screen holds the rate at 60); parts: ms of that, by part; steps: the longest single steps of making road.
const NAMES = ['physics', 'sound', 'tremble', 'traffic', 'points', 'climate', 'course', 'marks', 'hud', 'mirror', 'scene', 'render', 'minimap', 'lines'];
const rows = window.__perfRows ??= []; let now = null;
const q = (a, p) => +(a[Math.min(a.length - 1, Math.floor(a.length * p))] ?? 0).toFixed(2), sorted = (a, n) => Array.from(a.subarray(0, n)).sort((x, y) => x - y);
export async function start({ m = null, seconds = 18, season = null, weather = null, time = null, ratio = null, label = '', settle = 3 } = {}) {
  const D = __dev, r = D.renderer, gl = r.getContext(), info = r.info, N = seconds * 260;
  const clim = window.__climate; if (season) clim.setLock('season', season); if (weather) clim.setLock('weather', weather); if (time) clim.setLock('time', time);
  if (ratio) r.setPixelRatio(ratio);
  if (m != null) D.placeAt(m, 2.2);
  const { createAutoDrive } = await import('/src/driving/autodrive.js'), ad = createAutoDrive({ course: D.course(), car: D.car(), driver: D.driver(), traffic: D.traffic() });
  D.driver().setAuto(true); window.__autopilot = (dt) => ad.step(dt);
  const gap = new Float32Array(N), loop = new Float32Array(N), calls = new Float32Array(N), tris = new Float32Array(N), sent = new Float32Array(N), part = Object.fromEntries(NAMES.map((k) => [k, new Float64Array(1)])), top = Object.fromEntries(NAMES.map((k) => [k, 0]));
  const steps = [], late = [], lastStep = {}; let n = -1, t0 = 0, last = 0, at = 0, bytes = 0, done = 0, on = false, inUrgent = 0, prog0 = 0, geo0 = 0, tex0 = 0, m0 = 0, heap = [1e9, 0], made = [];
  const wrap = (k) => { const f = gl[k]; gl[k] = function (...a) { const x = k === 'bufferData' ? a[1] : a[2]; bytes += typeof x === 'number' ? 0 : (k === 'bufferSubData' && a[4] ? a[4] * x.BYTES_PER_ELEMENT : x?.byteLength ?? 0); return f.apply(gl, a); }; return () => { delete gl[k]; }; };
  const un = [wrap('bufferData'), wrap('bufferSubData')];
  window.__chunkLog = (kind, k, ms, urgent, end, v) => { if (!on) return; const from = lastStep[kind + k]; lastStep[kind + k] = v; if (urgent) inUrgent += ms; if (ms > 4) steps.push([+ms.toFixed(1), kind, k, urgent ? 'urgent' : '', typeof from === 'string' ? from : '', typeof v === 'string' ? v : '']); if (end) { done++; made.push(kind); } };
  info.autoReset = false; info.reset();
  const begin = performance.now() + settle * 1000;
  window.__lap = (name) => {
    const t = performance.now();
    if (name === 'start') {
      if (!on && t > begin) { on = true; prog0 = info.programs.length; geo0 = info.memory.geometries; tex0 = info.memory.textures; m0 = D.driver().state.vel.length(); t0 = t; bytes = 0; }
      if (on && last) { n++; gap[n] = t - last; }
      last = t; at = t; made = []; return;
    }
    if (!on || n < 0) { if (name === 'end') info.reset(); return; }
    if (name === 'end') {
      loop[n] = t - last; calls[n] = info.render.calls; tris[n] = info.render.triangles; sent[n] = bytes / 1048576; info.reset(); bytes = 0;
      if (loop[n] > 20) late.push([+loop[n].toFixed(0), +sent[n].toFixed(1) + 'MB', made.join('+'), info.programs.length - prog0]);
      if (!(n % 60) && performance.memory) { const h = performance.memory.usedJSHeapSize / 1048576; heap = [Math.min(heap[0], h), Math.max(heap[1], h)]; }
      if (t - t0 > seconds * 1000 || n >= N - 2) finish(); return;
    }
    const d = t - at; at = t; part[name][0] += d; if (d > top[name]) top[name] = d;
  };
  const finish = () => {
    window.__lap = window.__chunkLog = null; for (const f of un) f(); info.autoReset = true; window.__autopilot = null; const c = n + 1, G = sorted(gap, c), L = sorted(loop, c), K = sorted(calls, c), T = sorted(tris, c), B = sorted(sent, c); steps.sort((a, b) => b[0] - a[0]); late.sort((a, b) => b[0] - a[0]);
    now = { label, m, season, weather, time, ratio: r.getPixelRatio(), quality: D.gfx.quality, frames: c, gap: [q(G, 0.5), q(G, 0.95), q(G, 0.99), q(G, 1)], over33: G.filter((x) => x > 33.4).length, over50: G.filter((x) => x > 50).length, loop: [q(L, 0.5), q(L, 0.95), q(L, 0.99), q(L, 1)],
      calls: [q(K, 0.5), q(K, 1)], ktris: [Math.round(q(T, 0.5) / 1000), Math.round(q(T, 1) / 1000)], mb: [q(B, 0.5), q(B, 0.99), q(B, 1)], programs: [prog0, info.programs.length], geometries: [geo0, info.memory.geometries], textures: [tex0, info.memory.textures], heap: heap.map(Math.round), chunks: done, urgentMs: Math.round(inUrgent), kmh: Math.round(D.driver().state.vel.length() * 3.6),
      parts: Object.fromEntries(NAMES.map((k) => [k, [+(part[k][0] / c).toFixed(3), +top[k].toFixed(1)]])), steps: steps.slice(0, 8), late: late.slice(0, 8) };
    rows.push(now);
  };
  return 'running';
}
export const report = () => now;
export function csv() { const K = ['label', 'm', 'season', 'weather', 'time', 'ratio', 'quality', 'frames', 'gap', 'over33', 'over50', 'loop', 'calls', 'ktris', 'mb', 'programs', 'geometries', 'textures', 'heap', 'chunks', 'urgentMs', 'kmh']; return [K.join(','), ...rows.map((r) => K.map((k) => [].concat(r[k] ?? '').join('|')).join(','))].join('\n'); }
