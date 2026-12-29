// After a reload: wait for the game, lock the weather for looking, open another seed's road at a place (build-zone).
//   location.reload();   then   await (await import('/.claude/skills/build-zone/scripts/fresh.js')).default(77773, 830)
// leaves it in window.O (other-road.js). Give the locks back afterwards: cycle, cycle, auto.
export default async function fresh(seed, m, { season = 'summer', time = 'day', weather = 'clear' } = {}) {
  await new Promise((f) => setTimeout(f, 1500));
  await (await import('./ready.js')).default();
  __climate.setLock('season', season); __climate.setLock('time', time); __climate.setLock('weather', weather);
  await new Promise((f) => setTimeout(f, 800));
  window.O = await (await import('./other-road.js')).default(seed);
  return O.go(m);
}
