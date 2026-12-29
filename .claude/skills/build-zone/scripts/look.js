// Look at one place from fixed cameras (build-zone): go there, freeze the game, draw shots.
// In the page while driving (pane visible):
//   const L = await (await import('/.claude/skills/build-zone/scripts/look.js')).default();
//   await L.go(778);                              // metres along the road; waits for it to build
//   L.shot([-26, 1.5, 2.6], [0, -10, 6]);         // eye, target: [m along from there, m across (+ sea side), m up]
//   L.release();                                  // give the screen back to the game
// Then take a screenshot after each shot().
export default async function look() {
  const { renderer: r } = window.__dev, wait = (ms) => new Promise((f) => setTimeout(f, ms));
  const orig = r.render.__orig ?? r.render.bind(r);
  let held = false, at = 0;
  r.render = Object.assign((...a) => { if (!held) orig(...a); }, { __orig: orig });
  const P = ([d, o, y]) => { const c = __dev.course(), p = c.at(at + d, 0), h = p.heading; return [p.x + Math.cos(h) * o, c.ground(p.x, p.z).y + y, p.z - Math.sin(h) * o]; };
  return {
    async go(m, back = 40, ms = 7000) { held = false; at = m; for (let t = 0; t < ms; t += 500) { __dev.placeAt(m - back, 0); await wait(500); } held = true; await wait(60); return m; },
    shot(eye, to, fov = 50) {
      const cam = __dev.camera().clone(); cam.clearViewOffset(); cam.fov = fov; cam.far = 30000;
      cam.position.set(...P(eye)); cam.lookAt(...P(to)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      orig(__dev.scene, cam); return 1;
    },
    at(m) { at = m; },
    hold(on = true) { held = on; },
    release() { held = false; r.render = orig; },
  };
}
