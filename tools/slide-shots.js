// A real slide in the running game (keys pressed, afterimages, smoke, lens and all), as a sheet of frames round the car.
// Use this, not only shadow-lab.js, for anything that goes wrong while drifting: the lab leaves the game's own effects out.
//   await (await import('/tools/slide-shots.js')).default(1660, 75, true, 3, 3, 0.6, 0.12)   metres along, km/h, to the left?, columns, rows, first shot at (s), between shots (s)
// then a screenshot; document.getElementById('slide-shots').remove() when done.
export default async function slideShots(m, kmh = 75, left = true, cols = 3, rows = 3, t0 = 0.6, dt = 0.12) {
  document.getElementById('slide-shots')?.remove(); const c = document.createElement('canvas'), x = c.getContext('2d'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  c.id = 'slide-shots'; c.width = 1280; c.height = 720; c.style = 'position:fixed;inset:0;width:1280px;height:720px;z-index:99999;display:none'; document.body.append(c); x.fillStyle = '#333'; x.fillRect(0, 0, 1280, 720);
  const key = (code, t) => window.dispatchEvent(new KeyboardEvent(t, { code, key: code === 'Space' ? ' ' : code.slice(3).toLowerCase(), bubbles: true }));
  __dev.placeAt(m, 0); await wait(2500); const d = __dev.driver(), h = d.state.heading, el = __dev.renderer.domElement, N = cols * rows, W = 1280 / cols, H = 720 / rows, T0 = performance.now(); d.roll(Math.sin(h) * kmh / 3.6, Math.cos(h) * kmh / 3.6); let n = 0, next = t0;
  const tick = () => {
    const t = (performance.now() - T0) / 1000;
    if (t > next && n < N) { next += dt; x.drawImage(el, el.width * 0.22, el.height * 0.42, el.width * 0.56, el.height * 0.56, (n % cols) * W, Math.floor(n / cols) * H, W, H); const s = d.state, g = Math.atan2(s.vel.x, s.vel.y), b = Math.atan2(Math.sin(s.heading - g), Math.cos(s.heading - g)) * 57.3; x.fillStyle = '#ff0'; x.font = 'bold 15px sans-serif'; x.fillText(`${t.toFixed(1)} s  ${Math.round(Math.hypot(s.vel.x, s.vel.y) * 3.6)} km/h  ${Math.round(b)}°`, (n % cols) * W + 4, Math.floor(n / cols) * H + 16); n++; }
    if (n < N) requestAnimationFrame(tick);
  }; requestAnimationFrame(tick);
  const A = left ? 'KeyA' : 'KeyD', B = left ? 'KeyD' : 'KeyA'; key('KeyW', 'keydown'); key(A, 'keydown'); await wait(250); key('Space', 'keydown'); await wait(600); key('Space', 'keyup'); await wait(500); key(A, 'keyup'); key(B, 'keydown'); await wait(700); key(B, 'keyup');
  while (n < N) await wait(50); key('KeyW', 'keyup'); c.style.display = 'block'; return n;
}
