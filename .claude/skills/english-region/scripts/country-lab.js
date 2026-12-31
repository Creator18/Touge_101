// The country layer (src/world/realms.js, design/world/r0-countries.md): its laws, for any number of countries.
//   const C = await import('/.claude/skills/english-region/scripts/country-lab.js?v=1');
//   C.order(['japan', 'england', 'riviera'])      // who follows whom, 200 runs either way: 0 the same twice, every one met every N runs
//   await C.roads(3, ['japan', 'england', 'riviera'], 60)   // one road built and read: changes of country off a shore road, short shores,
//                                                 // Japan's things abroad, England's outside England, two far lands at once off a shore road
const nap = () => new Promise((r) => setTimeout(r, 0));
export async function order(list) {
  const { createRealms } = await import('/src/world/realms.js'), R = createRealms({ countries: list }), N = R.list.length, out = { twice: 0, awayMost: 0, shoreNotBetween: 0, visitsOff: 0 }, last = {};
  for (let st = -1600; st < 1600; st++) {
    const a = R.of(st).id, b = R.of(st + 1).id; if (a !== b && !R.isShore(st)) out.shoreNotBetween++;
    if (R.isShore(st)) { if (N > 1 && a === b) out.twice++; if (![a, b].includes(R.owner(st).id)) out.shoreNotBetween++; }
    if (R.pos(st) === 0) { if (last[a] !== undefined) { out.awayMost = Math.max(out.awayMost, R.run(st) - last[a]); if (R.visit(st, a) - R.visit(st - N * R.RB, a) !== 1) out.visitsOff++; } last[a] = R.run(st); }
  }
  return out;
}
export async function roads(seed, countries, km = 60) {
  const W = await import('/src/world/world.js'), w = W.createWorld(seed, { countries }), P = w.path, a = -km * 125, b = km * 375, out = { seed, met: {}, direct: 0, shortShores: [], twoFar: 0, japanAbroad: 0, japanAbroadWhat: {}, englandOutside: 0, bamboo: 0, nullAbroad: 0 };
  const R = w.realms(a, b); for (let k = 1; k < R.length; k++) { const [p, q] = [R[k - 1], R[k]]; if (p.realm !== q.realm && p.realm !== 'shore' && q.realm !== 'shore') out.direct++; if (q.realm === 'shore' && k < R.length - 1 && q.to - q.from < 2500) out.shortShores.push(Math.round(q.to - q.from)); }
  for (const r of R) out.met[r.realm] = (out.met[r.realm] ?? 0) + 1;
  for (let i = a; i < b; i += 40) { const [A, B, t] = w.farView(i * 2), p = w.S(i); if (t > 0 && t < 1 && !P.isShore(p.st)) out.twoFar++; if (A !== B && !P.isShore(p.st) && !(p.bl > 0)) out.twoFar++; if (P.realmOf(p.st) !== 'japan' && P.regionOf(p.st) === null) out.nullAbroad++; if (i % 4000 === 0) await nap(); }
  for (const f of w.footprints(a, b)) { const m = w.metresAt(f.x, f.z); if (['house', 'shrine', 'town'].includes(f.src) && w.abroad(m) > 0.5) { out.japanAbroad++; out.japanAbroadWhat[f.src] = (out.japanAbroadWhat[f.src] ?? 0) + 1; } if (f.src === 'england' && w.eng(m) < 0.5) out.englandOutside++; }
  for (const m of [...w.bamboo, ...w.shrines]) if (w.abroad(m) > 0.5) out.bamboo++;
  w.dispose(); return out;
}
