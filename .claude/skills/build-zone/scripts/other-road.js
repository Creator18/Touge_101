// (window.__countries = ['japan', 'greece'] first: a road through a country not open yet)
// Look at another seed's road without touching the saved one (build-zone): builds that world
// beside the running one and draws it with look.js.
//   const O = await (await import('/.claude/skills/build-zone/scripts/other-road.js')).default(77773);
//   await O.go(270);  O.L.shot([-46, 1.5, 2.4], [-4, -9, 7]);  O.course.latticeRuns(0, 9000);
//   O.end();          // back to the saved road
// Pass { past: [[2 + arm, F]] } for the road with that arm of the fork at sample F taken (c.path.forks). Pass { live: true } (just after a reload) to share the page's own copy of world.js: then seasons, snow and night reach it too.
export default async function other(seed, { live = false, past = [], countries = window.__countries } = {}) {
  const THREE = await import('three'), W = await import(live ? '/src/world/world.js' : `/src/world/world.js?v=${Date.now()}`), D = window.__dev;
  const was = D.course, old = was(), c = W.createWorld(seed, { style: 'coast', past, countries });
  for (let a = 0; a < 9000; a += 1500) c.at(a + 1500, 0);
  const L = await (await import('/.claude/skills/build-zone/scripts/look.js')).default();
  L.hold(); D.scene.add(c.group); old.group.visible = false; D.course = () => c;
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 12000);
  return {
    L, course: c,
    async go(m) {
      const p = c.at(m - 40, 0), q = c.at(m, 0), t0 = performance.now(); let worst = 0;
      cam.position.set(p.x, c.ground(p.x, p.z).y + 2, p.z); cam.lookAt(q.x, c.ground(q.x, q.z).y + 2, q.z); cam.updateMatrixWorld();
      for (let k = 0; k < 900 && performance.now() - t0 < 14000; k++) { const s = performance.now(); c.update(0.016, cam); worst = Math.max(worst, performance.now() - s); if (k > 3 && !c.building?.() && !c.streaming?.()) break; await new Promise((r) => setTimeout(r, 0)); }
      L.at(m); return { worst: Math.round(worst), ms: Math.round(performance.now() - t0) };
    },
    end() { D.course = was; old.group.visible = true; D.scene.remove(c.group); c.dispose?.(); L.release(); },
  };
}
