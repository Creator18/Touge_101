// Zone audit: run in the browser pane while driving (preview_eval with this file's text,
// wrapped as `(async () => { <this file> })()`; or paste into the console).
// Needs the world's dev hook `course.footprints(a, b)`: every placed item over samples a … b
// as { src, kind, x, z, yaw, hw, hd, y0, y1, margin, group, side, ground?: [y at corners], water? }
// (oriented boxes: centre x z, half-widths along its own x / z, yaw; heights in final metres).
// Items with the same `group` may touch (one object's parts). Everything else may not.
//
// Options (set before running): window.__auditOpts = { from: -4000, to: 12000, kinds: null, tol: 0.05, seeds: null }
// seeds: [2, 3, 5, …] also builds those worlds (createWorld(seed), not shown) and audits
// each the same way: the seed sweep.
// Returns { counts, overlaps[], intrusions[], floating[], perf, seeds? } and logs a summary.
const O = { from: -4000, to: 12000, kinds: null, tol: 0.05, seeds: null, ...(window.__auditOpts ?? {}) };
const DS = 2;

function audit(course) {
  if (!course.footprints) throw new Error('course.footprints(a, b) missing: add the dev hook (see SKILL.md step 3)');
  let items = course.footprints(Math.round(O.from / DS), Math.round(O.to / DS));
  if (O.kinds) items = items.filter((t) => O.kinds.includes(t.src));
  // Oriented-box overlap (separating axis test in xz), each box grown by its margin, plus a height check.
  const axes = (t) => [[Math.cos(t.yaw), -Math.sin(t.yaw)], [Math.sin(t.yaw), Math.cos(t.yaw)]]; // its local x, z in world xz
  const corners = (t, grow = 0) => {
    const [ax, az] = axes(t), hw = t.hw + grow, hd = t.hd + grow;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [t.x + ax[0] * hw * u + az[0] * hd * v, t.z + ax[1] * hw * u + az[1] * hd * v]);
  };
  function overlap(a, b) {
    if (b.y0 >= a.y1 - O.tol || a.y0 >= b.y1 - O.tol) return 0; // one above the other
    const ca = corners(a, (a.margin ?? 0) / 2), cb = corners(b, (b.margin ?? 0) / 2);
    let depth = Infinity;
    for (const ax of [...axes(a), ...axes(b)]) {
      const pa = ca.map(([x, z]) => x * ax[0] + z * ax[1]), pb = cb.map(([x, z]) => x * ax[0] + z * ax[1]);
      const d = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
      if (d <= O.tol) return 0;
      depth = Math.min(depth, d);
    }
    return depth;
  }
  // Broad phase: a 20 m grid.
  const cell = new Map(), key = (x, z) => `${Math.floor(x / 20)},${Math.floor(z / 20)}`;
  items.forEach((t, n) => {
    const r = Math.hypot(t.hw, t.hd) + (t.margin ?? 0);
    for (let gx = Math.floor((t.x - r) / 20); gx <= Math.floor((t.x + r) / 20); gx++)
      for (let gz = Math.floor((t.z - r) / 20); gz <= Math.floor((t.z + r) / 20); gz++) {
        const k = `${gx},${gz}`; if (!cell.has(k)) cell.set(k, []); cell.get(k).push(n);
      }
  });
  const overlaps = [], seen = new Set();
  for (const list of cell.values()) for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
    const a = items[list[p]], b = items[list[q]], id = list[p] < list[q] ? `${list[p]}|${list[q]}` : `${list[q]}|${list[p]}`;
    if (seen.has(id)) continue; seen.add(id);
    if (a.group != null && a.group === b.group) continue;
    const d = overlap(a, b);
    if (d > 0) overlaps.push({ a: `${a.src}:${a.kind}`, b: `${b.src}:${b.kind}`, depth: +d.toFixed(2), at: [Math.round(a.x), Math.round(a.z)] });
  }
  // The road: no item's (grown) footprint inside the barrier line on its side.
  const intrusions = [];
  for (const t of items) {
    if (t.overRoad) continue; // (bridges, overpasses, gantries built to span it: their own clearance check)
    for (const [x, z] of corners(t, t.margin ?? 0)) {
      const c = course.roadClear?.(x, z);
      if (c != null && c < 0) { intrusions.push({ item: `${t.src}:${t.kind}`, by: +(-c).toFixed(2), at: [Math.round(x), Math.round(z)] }); break; }
    }
  }
  // Floating or buried: the base against the ground at its corners (skipped for items on the water).
  const floating = [];
  for (const t of items) if (t.ground && !t.water) {
    const off = Math.max(...t.ground.map((g) => Math.abs(g - t.y0)));
    if (off > 0.3) floating.push({ item: `${t.src}:${t.kind}`, off: +off.toFixed(2), at: [Math.round(t.x), Math.round(t.z)] });
  }
  const counts = {}; for (const t of items) counts[t.src] = (counts[t.src] ?? 0) + 1;
  return { counts, overlaps: overlaps.slice(0, 40), nOverlaps: overlaps.length, intrusions: intrusions.slice(0, 40), nIntrusions: intrusions.length, floating: floating.slice(0, 40), nFloating: floating.length };
}
const out = audit(window.__dev.course());
const info = window.__dev.renderer.info.render;
out.perf = { triangles: info.triangles, calls: info.calls, chunks: window.__dev.course().chunks };
if (O.seeds) {
  const { createWorld } = await import('/src/world/world.js');
  out.seeds = O.seeds.map((seed) => { const r = audit(createWorld(seed)); return { seed, counts: r.counts, nOverlaps: r.nOverlaps, nIntrusions: r.nIntrusions, nFloating: r.nFloating, overlaps: r.overlaps.slice(0, 8), intrusions: r.intrusions.slice(0, 8) }; });
}
console.log('zone audit', JSON.stringify({ counts: out.counts, nOverlaps: out.nOverlaps, nIntrusions: out.nIntrusions, nFloating: out.nFloating, perf: out.perf, seeds: out.seeds?.map((r) => [r.seed, r.nOverlaps, r.nIntrusions, r.nFloating]) }));
return out;
