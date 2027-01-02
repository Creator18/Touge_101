// The long run (health.js) on screen, driven by auto drive's own brain, with a switch to steer into the wall:
//   const R = await import('/.claude/skills/racing-ai/scripts/long-run-lab.js'); await R.start(); await R.wall(1)
// `backup()` first and `restore()` last keep the owner's points and best run as they were.
const W = (ms) => new Promise((r) => setTimeout(r, ms)), KEYS = ['touge101-points', 'touge101-long-run'];
export const key = (code) => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code, key: code, bubbles: true })); };
export const backup = () => { localStorage.longRunLabKeep ??= JSON.stringify(KEYS.map((k) => localStorage.getItem(k))); };
export const restore = () => { if (localStorage.longRunLabKeep) JSON.parse(localStorage.longRunLabKeep).forEach((v, i) => (v === null ? localStorage.removeItem(KEYS[i]) : localStorage.setItem(KEYS[i], v))); delete localStorage.longRunLabKeep; };
export const pick = async (re) => { key('Escape'); await W(700); [...document.querySelectorAll('button,[role=button],li')].filter((e) => e.offsetParent && re.test(e.textContent)).pop()?.click(); };
export const mode = { wall: 0, gas: 1 };
export const seen = [];
export async function drive() {
  const d = window.__dev, { createAutoDrive } = await import('/src/driving/autodrive.js');
  const ad = createAutoDrive({ course: d.course(), car: d.car(), driver: d.driver(), traffic: d.traffic() });
  window.__autopilot = (dt) => { const o = ad.step(dt); return mode.wall ? { throttle: mode.gas, brake: 0, steer: mode.wall, handbrake: 0 } : o; };
}
let eye = null;
export async function start() {
  backup(); await pick(/LONG RUN/); await W(4000); await drive();
  eye ??= new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => /pt-pop/.test(n.className ?? '') && seen.push([+(performance.now() / 1000).toFixed(1), n.innerText]))));
  eye.observe(document.body, { subtree: true, childList: true });
}
export const now = () => ({ kmh: Math.round(window.__dev.driver().state.vel.length() * 3.6), time: document.body.innerText.match(/TIME\s*(\S+)/)?.[1], money: document.querySelector('.pt-health')?.parentElement?.innerText.replace(/\s+/g, ' ') });
// Steer into a wall until it costs something; then the brain has the car back.
export async function wall(side = 1, ms = 4000) { const a = now(), n = seen.length, t = performance.now(); mode.wall = side; while (seen.length === n && performance.now() - t < ms) await W(50); await W(120); mode.wall = 0; return [a, seen.slice(n), now()]; }
