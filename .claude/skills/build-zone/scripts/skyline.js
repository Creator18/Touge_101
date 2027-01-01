// A country's far land from the road, one sheet (build-zone; world/backdrop.js). Right after a reload, in the page:
//   await (await import('/.claude/skills/build-zone/scripts/skyline.js')).default(['japan', 'greece'], 3, 9000)
//   await sky({ time: 'evening' }, [[0.42, 50], [0.5, 18], …])      [bearing in rad, field of view] …, up to six
// then a screenshot. Works with the pane out of view too: it runs the page's frames on a timer (take one screenshot first, to start them).
export const timer = () => { if (!window.__timer) { window.__timer = 1; window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 30); } return 1; };
export default async function skyline(countries, seed, m) {
  window.__countries = countries; const B = await import('/.claude/skills/build-zone/scripts/boot.js'), r = await B.default(seed); if (r.err) return r; B.extra();
  window.sky = (o = {}, views = [[0.42, 50], [1.5, 50], [0.42, 20], [2.5, 60]], up = 30, at = m) => run(async () => {
    await lock({ weather: 'clear', time: 'day', season: 'summer', ...o }); if (window.__at !== at) { await go(at); window.__at = at; } S0(views.length > 4 ? 3 : 2, 2);
    for (const [b, fov] of views) { const h = b - O.course.at(at, 0).heading; S([0, 4, up], [Math.cos(h) * 2000, Math.sin(h) * 2000, up - 10], fov); }
  });
  return r;
}
