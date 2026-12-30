// Where a kind of zone lies on some seeds' roads (build-zone): [[seed, [[from, to] m …]] …], worked out without building anything.
//   (await import('/.claude/skills/build-zone/scripts/find-zone.js')).default('gorge', [7, 42, 101])
export default async function find(kind, seeds = [7, 21, 42, 101], far = 24000) {
  const W = await import('/src/world/world.js'), out = [];
  for (const s of seeds) { const c = W.createWorld(s, { style: 'coast' }), R = []; for (let a = 0; a < far; a += 1500) c.at(a + 1500, 0); let on = null; for (let m = 0; m < far; m += 20) { const is = c.weightOf(m, kind) > 0.99; if (is && on === null) on = m; if (!is && on !== null) { R.push([on, m]); on = null; } } out.push([s, R]); c.dispose?.(); }
  return out;
}
