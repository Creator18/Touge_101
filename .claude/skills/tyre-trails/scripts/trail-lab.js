// Trail lab: freeze the game on one frame and look at the tyre trail from fixed cameras,
// optionally against another version of src/effects/wake.js laid on the very same drive.
// Run in the page while driving (dev server up, pane visible):
//
//   const lab = await (await import('/.claude/skills/tyre-trails/scripts/trail-lab.js')).default();
//   await lab.against(oldSource);          // optional: the text of another wake.js (same emit API,
//                                          // or the first one's: pass { legacy: true })
//   await lab.run(1.5);                    // hold full throttle for s seconds, then freeze
//   lab.view('side'); lab.view('side', 'other');   // then take a screenshot of each
//   lab.cost();                            // ms per frame one car's trail takes to update
//   lab.release();
//
// Views: game (the chase camera), behind, low, side, quarter, top. `info()` gives speed, marks,
// surfaces, and how high each trail's tallest tip stands off the road (m).
const VIEWS = { // back, up, side: camera from the car (m); at: metres behind the car, height
  behind: { c: [10, 3, 0], at: [3, 0.2] }, low: { c: [11, 1.1, 0], at: [2, 0.4] },
  side: { c: [5.5, 1.2, -5], at: [5.5, 0.1] }, quarter: { c: [10, 2, -4], at: [4, 0.1] }, top: { c: [6, 9, 0], at: [5.5, 0] },
};

export default async function lab() {
  const THREE = await import('three');
  const { renderer: r, scene } = window.__dev, wait = (ms) => new Promise((f) => setTimeout(f, ms));
  const orig = r.__orig ??= r.render.bind(r);
  let held = false, other = null, stop = false;
  r.render = (...a) => { if (!held) orig(...a); };
  const key = (t, c) => document.body.dispatchEvent(new KeyboardEvent(t, { key: c, code: c, bubbles: true, cancelable: true }));
  const mine = () => scene.children.filter((o) => o.name === 'wake' && !other?.meshes.includes(o));

  async function against(src, { legacy = false } = {}) {
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const before = new Set(scene.children), wake = (await import(url)).createWake(scene);
    other = { meshes: scene.children.filter((o) => !before.has(o)), wake };
    other.shown = other.meshes.filter((m) => m.visible);
    const p = new THREE.Vector3(), vel = new THREE.Vector3(), fwd = new THREE.Vector3();
    let last = performance.now();
    (function tick(now) {
      if (stop) return;
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0)); last = now;
      if (held) return;
      const d = __dev.driver().state, course = __dev.course(), th = d.input?.throttle ?? 0;
      vel.set(d.vel.x, 0, d.vel.y); fwd.set(Math.sin(d.heading), 0, Math.cos(d.heading));
      __dev.car().userData.wheels.forEach((w, i) => {
        w.getWorldPosition(p); p.y = course?.ground?.(p.x, p.z).y ?? 0;
        const on = th > 0.05 && (d.marks[i] ?? 0) <= 0.15;
        if (legacy) wake.emit(i, p, vel, fwd, d.surfaces?.[i], dt, on); else wake.emit(i, p, vel, fwd, dt, on ? th : 0);
      });
      wake.update(dt);
      for (const m of other.meshes) m.visible = false;
    })(last);
  }
  async function run(s = 1.5, steer = null) {
    held = false; key('keydown', 'KeyW'); await wait(s * 700);
    if (steer) key('keydown', steer);
    await wait(s * 300); held = true; await wait(50);
    if (steer) key('keyup', steer);
    return info();
  }
  function view(name, which = 'mine') {
    const own = mine();
    own.forEach((m) => { m.visible = which === 'mine'; });
    other?.shown.forEach((m) => { m.visible = which === 'other'; });
    const cam = __dev.camera().clone();
    if (name !== 'game') {
      const v = VIEWS[name], p = __dev.car().position, h = __dev.driver().state.heading, fx = Math.sin(h), fz = Math.cos(h);
      cam.clearViewOffset(); cam.fov = 45;
      cam.position.set(p.x - fx * v.c[0] + fz * v.c[2], p.y + v.c[1], p.z - fz * v.c[0] - fx * v.c[2]);
      cam.lookAt(p.x - fx * v.at[0], p.y + v.at[1], p.z - fz * v.at[0]);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    orig(scene, cam);
    own.forEach((m) => { m.visible = true; }); other?.meshes.forEach((m) => { m.visible = false; });
    return name + ' ' + which;
  }
  function info() {
    const d = __dev.driver().state, course = __dev.course();
    const height = (list) => {
      let top = 0;
      for (const m of new Set(list.map((o) => o.geometry))) {
        const a = m.attributes.position, near = __dev.car().position;
        for (let i = 0; i < a.count; i++) {
          const x = a.getX(i), z = a.getZ(i);
          if (Math.hypot(x - near.x, z - near.z) < 60) top = Math.max(top, a.getY(i) - course.ground(x, z).y);
        }
      }
      return +top.toFixed(3);
    };
    return { kmh: Math.round(Math.hypot(d.vel.x, d.vel.y) * 3.6), throttle: d.input?.throttle, marks: d.marks.map((m) => +m.toFixed(2)), surfaces: d.surfaces, highest: height(mine()), otherHighest: other && height(other.shown) };
  }
  async function cost(n = 600) {
    const { createWake } = await import('/src/effects/wake.js'), wake = createWake(new THREE.Scene());
    const p = new THREE.Vector3(), v = new THREE.Vector3(0, 0, 45), f = new THREE.Vector3(0, 0, 1), t = performance.now();
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < 4; i++) wake.emit(i, p.set(i % 2, 0, k * 0.75 - (i > 1 ? 2.6 : 0)), v, f, 1 / 60, 1);
      wake.update(1 / 60);
    }
    const ms = (performance.now() - t) / n; wake.dispose();
    return +ms.toFixed(3);
  }
  function release() {
    stop = true; held = false; key('keyup', 'KeyW'); r.render = orig; delete r.__orig;
    if (other) { other.wake.dispose(); other = null; }
  }
  return { against, run, view, info, cost, release };
}
