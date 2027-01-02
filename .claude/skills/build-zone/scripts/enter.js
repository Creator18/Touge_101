// From the menu into the drive (build-zone), when a reload stops at CHOOSE YOUR RIDE; then it waits for the road:
//   await (await import('/.claude/skills/build-zone/scripts/enter.js')).default();   → true once the road is there
export default async function enter(ms = 24000) {
  const t = Date.now(), W = (q) => new Promise((r) => setTimeout(r, q)), on = () => !!window.__dev?.course?.(), seen = (L, f) => [...document.querySelectorAll(L)].find((e) => e.offsetParent && f(e));
  while (!on() && Date.now() - t < ms) {
    if (document.body.className.includes('menu')) { for (const k of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(k, { key: 'Enter', code: 'Enter', bubbles: true })); await W(1500); const i = seen('input', (e) => e.type !== 'password'); if (i && !i.value) { i.value = 'Test'; i.dispatchEvent(new Event('input', { bubbles: true })); } seen('button', (b) => /LET'S GO/.test(b.textContent))?.click(); }
    await W(700);
  }
  return on();
}
