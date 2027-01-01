// After a reload and skyline.js's timer(): the Greek sea front's test road (seed 3, ['riviera','greece']) in clear summer daylight.
//   await (await import('/.claude/skills/build-zone/scripts/greek-boot.js')).default(5600)   then wait(), S0, S … (boot.js)
export default async function greek(m = 5600, seed = 3, countries = ['riviera', 'greece'], time = 'day') {
  window.__countries = countries; const B = window.B = await import('/.claude/skills/build-zone/scripts/boot.js'); await B.default(seed); B.extra();
  return run(async () => { await go(m); await lock({ weather: 'clear', time, season: 'summer' }, 2500); J.ok = 1; });
}
