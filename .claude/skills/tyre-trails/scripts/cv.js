// the AI drives, the driving camera films (not the cinema one). start(); then set freeze(cond) to stop the world at a moment
export async function start() {
  const k = (t, c) => window.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })); k('keydown', 'KeyW'); await new Promise((r) => setTimeout(r, 400)); k('keyup', 'KeyW');
  const { createAutoDrive } = await import('/src/driving/autodrive.js'), V = viewer, ad = createAutoDrive({ course: V.track, car: V.driveCar, driver: V.driver }); V.driver.setAuto(true);
  window.__cv = { ad, log: [], when: null }; window.__autopilot = (dt) => ad.step(dt); return [!!window.__autopilot, document.body.className];
}
// wait until the car slides past deg (or secs), then hold the picture
export async function hold(deg, secs = 20) { const r = __dev.renderer, s = viewer.driver.state, orig = r.render.__o ?? r.render.bind(r); r.render = Object.assign((...a) => orig(...a), { __o: orig }); const t0 = performance.now(); for (;;) { await new Promise((q) => requestAnimationFrame(q)); const b = Math.abs(Math.atan2(s.slip, s.speed)) * 57.3; if ((b >= deg && s.vel.length() > 9) || performance.now() - t0 > secs * 1000) { await new Promise((q) => requestAnimationFrame(q)); r.render = Object.assign(() => {}, { __o: orig }); return [Math.round(b), Math.round(s.vel.length() * 3.6)]; } } }
export function go() { const r = __dev.renderer; if (r.render.__o) r.render = r.render.__o; }
// turn the car deg away from its travel at the next v km/h+, keep it there for secs, hold the picture (a posed drift, for looking)
export async function pose(deg, secs = 0.7, v = 60) { go(); const s = viewer.driver.state, raf = () => new Promise((q) => requestAnimationFrame(q)); const t0 = performance.now(); while (s.vel.length() * 3.6 < v && performance.now() - t0 < 15000) await raf(); const t1 = performance.now();
  while (performance.now() - t1 < secs * 1000) { const k = Math.min(1, (performance.now() - t1) / 300), dir = Math.atan2(s.vel.x, s.vel.y); s.heading = dir + deg * k / 57.3; await raf(); } return hold(0, 1); }
