// What stands in the road on the arms of the forks and crossroads, where deck-test.js alone can't look (it follows the road's own line, which at a crossroads runs up the middle between the arms):
//   const A = (await import('/.claude/skills/build-zone/scripts/arm-deck.js')).default;
//   await A(O, 0, 40000, 6)      // other-road.js's O; metres; at most this many places
// → [kind, stem, metre, arm, what deck-test.js found on its open part]; empty is right.
import deck from './deck-test.js';
export default async function arms(O, from, to, most = 8) {
  const c = O.course, out = []; for (let m = from; m < to; m += 3000) c.at(m + 3000, 0);
  const L = c.path.forks.filter((f) => f.F * 2 > from && f.F * 2 < to).slice(0, most);
  for (const f of L) {
    const mid = (f.x ? f.X : f.nose ?? f.F) * 2; await O.go(mid);
    for (const [w, A] of f.arms.entries()) {
      const n = A.length, px = { group: c.group, ground: (x, z) => c.ground(x, z), at: (m, d) => { const u = Math.max(0, Math.min(n - 1.001, m / 2)), i = Math.floor(u), t = u - i, p = A[i], r = A[i + 1], h = Math.atan2(r.x - p.x, r.z - p.z); return { x: p.x + (r.x - p.x) * t + d * Math.cos(h), z: p.z + (r.z - p.z) * t - d * Math.sin(h) }; } };
      const a = f.x ? f.b0 - f.F : 0, b = f.a - f.F, r = await deck(px, a * 2, Math.min(n - 2, b) * 2); // (the rest is tunnel, inside the hill)
      out.push([f.kind ?? 'fork', f.stem, mid, w, Object.keys(r).length ? r : '']); await new Promise((q) => setTimeout(q, 0));
    }
  }
  return out;
}
