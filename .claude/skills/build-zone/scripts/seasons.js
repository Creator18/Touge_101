// One place in four lights (build-zone), just after a reload: summer day left to other sheets; here autumn day, winter evening, spring night, spring morning.
//   await (await import('/.claude/skills/build-zone/scripts/seasons.js')).default(21, 8700, [[[60,1.6,2.2],[110,0,6]], …up to 3 views])
// Gives the locks back when done. Season names: spring summer fall winter; times: morning day evening night (any other name stops the game).
export default async function seasons(seed, m, views) {
  const w = (t) => new Promise((r) => setTimeout(r, t)); await w(1500); await (await import('./ready.js')).default();
  const set = (s, t) => { __climate.setLock('season', s); __climate.setLock('time', t); }; set('fall', 'day'); __climate.setLock('weather', 'clear'); await w(2000);
  window.O = await (await import('./other-road.js')).default(seed, { live: true }); await O.go(m); (await import('./sheet.js')).default(); S0(views.length, 4);
  try { for (const [s, t] of [['fall', 'day'], ['winter', 'evening'], ['spring', 'night'], ['spring', 'morning']]) { set(s, t); await w(2600); await O.go(m); for (const v of views) S(v[0], v[1], v[2] ?? 62); } }
  finally { set('cycle', 'day'); __climate.setLock('time', 'cycle'); __climate.setLock('weather', 'auto'); }
}
