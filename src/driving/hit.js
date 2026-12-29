// Hits (upgrade item 134, design/physics/134-hits.md): one rule for a car against a wall, a rock, a hedge or another car.
//
//   bounce(v, e)          the bounce of a hit at v m/s: livelier in a nudge than in a crash (panels crumple and take the energy)
//   WALLS[kind]           e: bounce of a nudge; mu: how it scrapes; h: m, how high it pushes
//   solve(b, pts)         every touching point at once. b: { vf, vl, r, m, I } the car's own speeds (ahead, to its +side, turning),
//                         mass and yaw inertia: changed in place; dt: s since the last look (left out: nothing is leaned on). pts: [{ f, sd, nf, ns, e, mu }] where (from the CG) and
//                         which way each pushes. Returns the whole push { jf, js, J, slide }: N·s ahead, to the side, into the wall; m/s along it
//
// Taking the points one at a time turned a car that met a wall dead square: the first corner took the whole hit. Here each
// round lets every point add to (or give back) its own share until all are content, so two corners share a square hit.

export const CAR_E = 0.32, CAR_MU = 0.45;
export const bounce = (v, e = CAR_E) => (e / 0.32) * (0.32 - 0.24 * Math.min(1, Math.max(0, (v - 1.5) / 8))); // full at a nudge → a quarter by ~35 km/h
export const WALLS = {
  rail: { e: 0.25, mu: 0.3, h: 0.6 },      // a steel beam
  concrete: { e: 0.2, mu: 0.4, h: 0.45 },  // tunnel walls, a held slope
  rock: { e: 0.15, mu: 0.55, h: 0.4 },
  stone: { e: 0.15, mu: 0.5, h: 0.5 },     // an English wall
  house: { e: 0.15, mu: 0.45, h: 0.6 },    // a town's walls and fronts
  bank: { e: 0.05, mu: 0.6, h: 0.5 },      // earth, hedge, bamboo
  post: { e: 0.15, mu: 0.4, h: 0.5 },      // what stands in a lay-by
};
export const DIG = { k: 0.4, most: 0.3 };  // leaned on, not just met: the beam bends, panels dig in, posts catch. Added scrape for each g it is pressed with (estimate)
const ROUNDS = 40, SLOW = 0.5; // (under SLOW m/s nothing bounces: a car leaning on a rail doesn't rattle)

export function solve(b, pts) {
  const { m, I, dt } = b; let slide = 0, first = 0;
  for (const p of pts) {
    p.tf = -p.ns; p.ts = p.nf; p.J = p.T = 0;
    const an = p.f * p.ns - p.sd * p.nf, at = p.f * p.ts - p.sd * p.tf;
    p.kn = 1 / m + (an * an) / I; p.kt = 1 / m + (at * at) / I;
    const pf = b.vf - b.r * p.sd, ps = b.vl + b.r * p.f, vn = pf * p.nf + ps * p.ns;
    p.out = vn < -SLOW ? -vn * bounce(-vn, p.e) : 0;
    p.lean = dt && vn > -SLOW; if (-vn > first) { first = -vn; slide = Math.abs(pf * p.tf + ps * p.ts); }
  }
  let jf = 0, js = 0, J = 0;
  const push = (p, f, s) => { b.vf += f / m; b.vl += s / m; b.r += (p.f * s - p.sd * f) / I; jf += f; js += s; };
  for (let k = 0, moved = 1; k < ROUNDS && (k < 8 || moved > 1e-3 * m); k++) for (const p of (moved = 0, pts)) {
    const vn = (b.vf - b.r * p.sd) * p.nf + (b.vl + b.r * p.f) * p.ns;
    const Jn = Math.max(0, p.J + (p.out - vn) / p.kn), dJ = Jn - p.J; p.J = Jn; moved = Math.max(moved, Math.abs(dJ)); if (dJ) push(p, dJ * p.nf, dJ * p.ns);
    if (k < 6) continue; // (first who pushes how hard, then the scraping that goes with it)
    const vt = (b.vf - b.r * p.sd) * p.tf + (b.vl + b.r * p.f) * p.ts;
    const mu = p.mu + (p.lean ? Math.min(DIG.most, (DIG.k * p.J) / (m * 9.81 * dt)) : 0);
    const Tn = Math.min(mu * p.J, Math.max(-mu * p.J, p.T - vt / p.kt)), dT = Tn - p.T; p.T = Tn; moved = Math.max(moved, Math.abs(dT)); if (dT) push(p, dT * p.tf, dT * p.ts);
  }
  for (const p of pts) J += p.J;
  return { jf, js, J, slide };
}
