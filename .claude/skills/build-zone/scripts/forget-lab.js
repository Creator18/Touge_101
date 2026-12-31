// The road that forgets (item 160): worlds made off the scene and wandered along by a pretend car, forwards and back, cuts and all.
//   const F = await import('/.claude/skills/build-zone/scripts/forget-lab.js?v=1');
//   await F.near(7)        // at every cut, chunks within the land's reach (15 each way) made afresh before and after: 0 may differ
//   F.replay(7)            // the same cuts given to a new world: the same road, stretch for stretch
//   F.long(7, 500)         // km wandered: road points, tunnels and remembered things kept, and heap, as it goes on
//   F.rules(7, 60)         // cuts at random: zones side by side, countries met without a shore, steps in the road's height or line
const W = await import(`/src/world/world.js?v=${Date.now()}`);
const rnd = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const breathe = () => new Promise((r) => setTimeout(r, 0));
// A wander: some km one way, then turn (or not), in steps of 50 samples. steps(i) is called at each.
function* wander(seed, km) { const r = rnd(seed * 77 + 5); let i = 0, left = km * 500; while (left > 0) { const d = r() < 0.6 ? 1 : -1; let n = Math.round((2 + r() * 9) * 500); while (n > 0 && left > 0) { i += d * 50; n -= 50; left -= 50; yield i; } } }
const line = (c, i) => { const p = c.path.route(i); return `${p.x.toFixed(3)},${p.z.toFixed(3)},${c.elevation(p.z).toFixed(3)},${p.lay.toFixed(2)},${p.st},${p.bl.toFixed(2)}`; };

export async function near(seed, { km = 60, each = 5, max = 6 } = {}) {
  const c = W.createWorld(seed); c.setForget(true); const r = rnd(seed), bad = [], out = { cuts: 0, chunks: 0, points: 0, bad }; let was = null;
  for (const i of wander(seed, km)) {
    // the signatures of what's near must be had before the cut: ask what a cut here would do, first
    const [a, b] = c.kept, n = c.past.length, ci = Math.floor(i / 64), lo = i - 1000, hi = i + 1000;
    const due = [-1, 1].some((d) => { const q = c.path.cutAt(i, d, 1600); return q !== null && was && (d < 0 ? was[0] < q : was[1] > q); });
    let before = null;
    if (due) { const ks = new Set(); while (ks.size < each) ks.add(ci - 15 + Math.floor(r() * 31)); before = { ks: [...ks], L: [], P: [] }; for (let j = lo; j <= hi; j += 3) before.L.push(line(c, j)); for (const k of before.ks) for (const kind of ['terrain', 'detail']) if (kind === 'terrain' || Math.abs(k - ci) <= 9) { before.P.push([kind, k, c.chunkPrint(kind, k)]); await breathe(); } }
    was = [Math.min(was?.[0] ?? 1e9, i - 950), Math.max(was?.[1] ?? -1e9, i + 950)];
    c.lookFrom(i); void a; void b;
    if (c.past.length === n) continue;
    out.cuts += c.past.length - n; for (const [d, q] of c.past.slice(n)) was[d < 0 ? 0 : 1] = q;
    if (!before) { bad.push({ i, what: 'not foreseen' }); continue; }
    let w = 0; for (let j = lo; j <= hi; j += 3) { const s = line(c, j), t = before.L[w++]; out.points++; if (s !== t && bad.length < 20) bad.push({ i, j, t, s }); }
    for (const [kind, k, p] of before.P) { const q = c.chunkPrint(kind, k); out.chunks++; if (q !== p) bad.push({ i, kind, k, off: k - ci, p, q, past: c.past.slice(n) }); await breathe(); }
    if (out.cuts >= max) break;
  }
  const past = c.past; c.dispose(); return { seed, ...out, past };
}
export function replay(seed, km = 80, forks = true, countries = null) { // (forks: at some the other arm is taken)
  const c = W.createWorld(seed, { countries }); c.setForget(true); let at = 0; const q = rnd(seed + 9); let turns = 0, back = 0; for (const i of wander(seed, km)) { c.lookFrom(at = i); if (forks) for (const f of [...c.path.forks]) if (Math.abs(i - f.mid) < 26 && q() < 0.6 && c.path.choose(f, 1 - f.took)) turns++; if (forks) for (const f of [...c.path.forks]) if (f.x && Math.abs(i - f.m0) < 26 && q() < 0.6 && c.path.choose(f, 1 - f.tookB, -1)) { turns++; back++; } }
  const e = W.createWorld(seed, { past: c.past, near: at * 2, countries }), [a, b] = c.kept.map((m) => m / 2); let bad = 0, n = 0, first = null;
  for (let i = Math.floor(Math.max(a, at - 3000)); i <= Math.min(b, at + 3000); i++) { n++; if (line(c, i) !== line(e, i)) { bad++; first ??= [i, line(c, i), line(e, i)]; } }
  const R = (w) => JSON.stringify(w.regions(at - 5000, at + 5000).filter((q) => q.from >= 2 * a && q.to <= 2 * b).map((q) => [q.kind, q.city, q.old, q.from, q.to])), same = R(c) === R(e);
  const s = [e.start.x, e.start.z].map(Math.round), out = { seed, at: at * 2, cuts: c.past.length, turns, back, points: n, bad, first, zonesSame: same, start: s, near: [c.S(at).x, c.S(at).z].map(Math.round) }; c.dispose(); e.dispose(); return out;
}
export async function long(seed, km = 500, every = 50) {
  const c = W.createWorld(seed); c.setForget(true); const rows = []; let n = 0, next = 0, worst = 0; const kinds = {};
  for (const i of wander(seed, km)) {
    const t = performance.now(), was = c.past.length; c.lookFrom(i); if (c.past.length > was) worst = Math.max(worst, performance.now() - t);
    c.elevation(c.S(i).z); const z = c.regionAt(i * 2)?.kind ?? 'mountain'; kinds[z] = (kinds[z] ?? 0) + 1; n += 0.1;
    if (n >= next) { next += every; await breathe(); const [a, b] = c.kept; rows.push([Math.round(n), `at ${Math.round(i / 500)} km`, `kept ${((b - a) / 1000).toFixed(1)} km`, `tunnels ${c.path.tunnels.filter((q) => Number.isFinite(q.a)).length}`, `cuts ${c.past.length}`, `remembered ${c.memory.size}`, `${Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)} MB`].join('  ')); }
  }
  c.dispose(); return { rows, worstCutMs: +worst.toFixed(1), kinds };
}
export function rules(seed, km = 300) {
  const c = W.createWorld(seed); c.setForget(true); const P = c.path, bad = [], kinds = {}; let n = 0, last = 0, seen = new Set();
  const check = (at) => {
    const [a, b] = c.kept.map((m) => m / 2), lo = Math.max(a, at - 4000), hi = Math.min(b, at + 4000); let p = null, st = null;
    for (let i = lo; i <= hi; i++) {
      const q = c.path.route(i); if (p) { const dh = Math.abs(q.h - p.h), g = Math.abs(c.elevation(q.z) - c.elevation(p.z)) / 2, step = Math.hypot(q.x - p.x, q.z - p.z); if ((dh > 0.26 && !P.forkAt(i)?.x) || g > 0.2 || (Math.abs(step - 2) > 0.05 && !P.forkAt(i)?.x)) bad.push({ i, dh: +dh.toFixed(3), grade: +g.toFixed(3), step: +step.toFixed(2), kind: P.regionOf(q.st) }); }
      if (q.st !== st) { const k = P.regionOf(q.st), key = `${q.st}:${P.era(q.st)}`; if (!seen.has(key)) { seen.add(key); kinds[k ?? 'mountain'] = (kinds[k ?? 'mountain'] ?? 0) + 1; n++; }
        if (st !== null) { const w = P.regionOf(st); if (k && k === w) bad.push({ i, twice: k, st }); if (P.realmOf(st) !== P.realmOf(q.st) && !P.isShore(st) && !P.isShore(q.st)) bad.push({ i, noShore: [w, k] }); if (P.realmOf(q.st) === 'japan' && !P.isShore(st) && !P.isShore(q.st) && k && w && k !== 'tsuji' && w !== 'tsuji') bad.push({ i, side: [w, k], st: [st, q.st], era: [P.era(st), P.era(q.st)] }); }
        st = q.st; }
      p = q; if (bad.length > 30) return;
    }
  };
  for (const i of wander(seed + 1000, km)) { const w = c.past.length; c.lookFrom(i); if (c.past.length > w || Math.abs(i - last) > 3000) { check(i); last = i; } if (bad.length > 30) break; }
  const cuts = c.past.length; c.dispose(); return { seed, cuts, stretches: n, kinds, bad: bad.slice(0, 12), nBad: bad.length };
}
