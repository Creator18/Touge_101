// Review helpers for the browser pane (game page, driving). Load once per page:
//   eval(await (await fetch('/.claude/skills/release-review/scripts/review-sweep.js')).text())
// then drive the tour step by step (each eval < 30 s), taking preview_screenshot after
// each step and LOOKING at it against checklist §3:
//
//   __review.zones()                 → which zones exist ahead and where (metres)
//   await __review.go('harbour')     → car placed in that zone, chunks settled
//   __review.time('night')           → lock time: 'morning'|'day'|'evening'|'night'|'cycle'
//   __review.weather('rain')         → 'clear'|'cloudy'|'rain'|'storm'|'fog'|'snow'|'blizzard'|'auto'
//   await __review.counters()        → whole-frame renderer counters + heap
//   __review.errors()                → console errors/warnings captured since load of this file
//   __review.restore()               → time/weather back to how they were
//
// Kinds: village, town, city, harbour, port, shipyard (and any other region kind the
// course reports). Locks persist in localStorage — always call restore() at the end.
window.__review = (() => {
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  const log = [];
  for (const level of ['error', 'warn']) {
    const orig = console[level].bind(console);
    console[level] = (...a) => { log.push({ level, t: Math.round(performance.now()), msg: a.map(String).join(' ').slice(0, 300) }); orig(...a); };
  }
  addEventListener('error', (e) => log.push({ level: 'uncaught', msg: String(e.message) }));
  addEventListener('unhandledrejection', (e) => log.push({ level: 'rejection', msg: String(e.reason) }));
  const saved = window.__climate ? { ...__climate.lock } : null;

  function zones(km = 200) {
    const c = __dev.course(), out = [], DS = 2;
    for (let a = 0; a < km * 500; a += 5000) {
      for (const r of c.regions(a, a + 5000)) {
        const kind = r.kind === 'town' && r.city ? 'city' : r.kind;
        out.push({ kind, from: r.from, to: r.to });
        if (kind === 'port') {
          const b = c.footprints(r.from / DS, r.to / DS).find((f) => f.kind === 'berth');
          if (b) out.push({ kind: 'shipyard', from: c.metresAt(b.x, b.z) - 120, to: c.metresAt(b.x, b.z) });
        }
      }
    }
    return out;
  }

  async function go(kind, nth = 0) {
    const z = zones().filter((r) => r.kind === kind && r.to - r.from > 100)[nth];
    if (!z) return `no ${kind} found within 200 km`;
    __dev.placeAt(z.from + 150, 0);
    await sl(4000); // let chunks stream and the camera settle
    return { kind, metres: Math.round(z.from + 150), errorsSoFar: log.filter((l) => l.level !== 'warn').length };
  }

  const time = (v) => { __climate.setLock('time', v); return __climate.lock; };
  const weather = (v) => { __climate.setLock('weather', v); return __climate.lock; };
  const restore = () => { if (saved) for (const k of Object.keys(saved)) __climate.setLock(k, saved[k]); return __climate?.lock; };

  // Whole-frame counts (several passes per frame: shadow, main, outline, lens, mirror).
  async function counters() {
    const r = __dev.renderer, i = r.info;
    const frame = () => new Promise((d) => requestAnimationFrame(d));
    i.autoReset = false;
    await frame(); i.reset(); await frame(); // exactly one frame between
    const out = { calls: i.render.calls, tris: i.render.triangles, programs: i.programs?.length, geos: i.memory.geometries, tex: i.memory.textures, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
    i.autoReset = true;
    return out;
  }

  return { zones, go, time, weather, restore, counters, errors: () => log.slice(-50) };
})();
