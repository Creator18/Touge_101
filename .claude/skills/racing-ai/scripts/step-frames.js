// The game's own loop stepped by hand, for when the pane is behind another window and the browser only gives it a frame a second:
//   const F = await import('/.claude/skills/racing-ai/scripts/step-frames.js'); await F.run(5)   → five seconds of game at 60 fps, as fast as it goes
// The page's clock (performance.now) runs on the stepped frames from the first call until `F.off()`. CSS animations stay on real time.
let q = [], id = 1, T = 0, on = false; const raf = window.requestAnimationFrame, caf = window.cancelAnimationFrame, real = performance.now.bind(performance);
export function take() {
  if (on) return; on = true; T = real();
  performance.now = () => T;
  window.requestAnimationFrame = (f) => { q.push([id, f]); return id++; };
  window.cancelAnimationFrame = (i) => { q = q.filter((e) => e[0] !== i); };
}
export function off() { if (!on) return; on = false; delete performance.now; window.requestAnimationFrame = raf; window.cancelAnimationFrame = caf; const l = q; q = []; for (const [, f] of l) raf.call(window, f); }
// each(t) may return true to stop early. Every `draw`-th frame is really drawn.
export async function run(seconds, { fps = 60, draw = 20, each = null, limit = 24000 } = {}) {
  take(); if (!q.length) await new Promise((r) => setTimeout(r, 1500)); const R = window.__dev.renderer, r0 = R.render, t0 = real(); let n = 0, tick = real();
  const all = Math.round(seconds * fps);
  try { for (; n < all && real() - t0 < limit; n++) {
    R.render = n % draw === draw - 1 || n === all - 1 ? r0 : () => {};
    T += 1000 / fps; const l = q; q = []; for (const [, f] of l) f(T);
    if (each?.(n / fps)) { n++; break; }
    if (real() - tick > 60) { await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); tick = real(); }
  } } finally { if (Object.hasOwn(R, 'render')) R.render = r0; }
  return { game: +(n / fps).toFixed(2), real: +((real() - t0) / 1000).toFixed(1) };
}
