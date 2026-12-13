// Two-client netcode test. Paste into preview_eval in the browser pane (dev server on the
// game page, already driving). Evals time out at 30 s, so run it in three calls:
//
//   1. setup:   paste this file, then  await __netTest.setup()      → room code
//   2. start:   __netTest.run()                                   (returns at once)
//   3. results: await new Promise(r => setTimeout(r, 25000)); JSON.stringify(__netTest.res)
//               (repeat step 3 until res.done)
//
// Compare against the pass bar in SKILL.md. Reload the page afterwards (it leaves an
// iframe, an autopilot and a room behind).
window.__netTest = (() => {
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  const guest = () => document.getElementById('guest').contentWindow;
  const res = {};

  async function setup() {
    for (let i = 0; i < 60 && !(window.__dev && __dev.course()); i++) await sl(500);
    window.__audio?.ctx?.suspend(); if (window.__traffic) __traffic.density = 'off';
    let code = null; __dev.mp().host().then((c) => (code = c));
    for (let i = 0; i < 60 && !code; i++) await sl(500);
    const f = document.createElement('iframe');
    f.id = 'guest'; f.src = '/';
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:480px;height:300px;z-index:99';
    document.body.appendChild(f);
    for (let i = 0; i < 60 && !(guest().__dev && guest().__dev.course()); i++) await sl(500);
    guest().__audio?.ctx?.suspend(); if (guest().__traffic) guest().__traffic.density = 'off';
    guest().__dev.mp().join(code);
    for (let i = 0; i < 60 && !guest().__otherCars?.length; i++) await sl(500);
    // host drives straight-ish at moderate throttle (enough speed to show jerks)
    window.__autopilot = () => ({ throttle: 0.55, steer: 0, brake: 0, handbrake: 0, direct: true });
    await sl(4000);
    return code;
  }

  // How the guest sees the host's car over 200 frames.
  async function measure() {
    const w = guest(), o = w.__otherCars[0], s = [];
    let last = o.position.clone(), lt = performance.now(), snaps = 0;
    await new Promise((done) => {
      const f = () => {
        const t = performance.now(), d = o.position.distanceTo(last);
        if (d > 6) snaps++;
        s.push(d / ((t - lt) / 1000)); last.copy(o.position); lt = t;
        if (s.length < 200) w.requestAnimationFrame(f); else done();
      };
      w.requestAnimationFrame(f);
    });
    const v = s.slice(5); let bad = 0, dev = 0;
    for (let i = 3; i < v.length - 3; i++) {
      const avg = (v[i - 3] + v[i - 2] + v[i - 1] + v[i + 1] + v[i + 2] + v[i + 3]) / 6;
      const r = Math.abs(v[i] - avg) / Math.max(avg, 1);
      dev += r; if (r > 0.3) bad++;
    }
    return { speed: +(v.reduce((a, b) => a + b) / v.length).toFixed(1), wobble: +(dev / (v.length - 6)).toFixed(3), bad, snaps, stats: w.__dev.mp().netStats()[0] };
  }

  function run() {
    (async () => {
      window.__netSim = null; await sl(1500); res.clean = await measure();
      window.__netSim = { lag: 30, jitter: 80, loss: 0.03 }; await sl(5000); res.bad = await measure();
      window.__netSim = { lag: 80, jitter: 150, loss: 0.1 }; await sl(5000); res.awful = await measure();
      window.__netSim = null; await sl(10000); res.recovered = guest().__dev.mp().netStats()[0];
      res.done = true;
    })();
    return 'running';
  }

  return { setup, run, measure, res };
})();
