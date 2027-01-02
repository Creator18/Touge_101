// Clash audit (build-zone): every piece every system draws, checked against every other.
//
// zone-audit.js and realm-lab audit() only see the site planners' footprints (houses,
// terraces, quays). Most visible clashes are elsewhere: a wall through a barn, a tree crown
// in a facade, a lamp in a doorway, a pole through a roof, a field wall across a garden.
// This records every Props.add / Props.beam call made while chunks build (world.js and
// england.js alike), as an oriented box tagged with the code that drew it (from the call
// stack), and reports every pair of different objects that interpenetrate, plus pieces
// inside the road's barrier line.
//
// Runs in the browser pane (preview_eval), car-select showroom is enough (no login):
//   const C = await import('/.claude/skills/build-zone/scripts/clash-audit.js?v=1');
//   const r = await C.run({ seed: 1, from: 5600, to: 7200, where: 'england' }); // metres along the road
//   C.table(r)          // one line per clashing pair of drawers, most frequent first
//   r.pairs[0].examples // metres, side, offset from the road centre, depth, for repro / screenshots
// A long range runs > 30 s: start it as a job (window.__job = C.run(...).then(...)) and poll.
//
// It sees only what is drawn with Props: pieces built with Solid (solid.js: the sea fronts, the Riviera, Greece, most newer kits) are NOT recorded. Few or no pieces means untested, not clean.
//
// Reading it:
//   - Each clash group is "drawer A × drawer B": the function chain that drew each piece
//     (e.g. building<draw england.js:151 × tree<draw england.js:396).
//   - Some contacts are meant (coping on a wall, a field wall meeting the verge wall, a
//     gate post in a wall's gap). Judge each group; pass `ignore: ['labelA|labelB', ...]`
//     to drop the ones you have judged intended, and say so in the report.
//   - One object's own parts never clash (same P.anchor), nor do the segments of one run
//     (anchorless pieces from the same source line: wall and rail runs).
//   - Heights are pre-lift (land height): fine for comparing neighbours, not absolute metres.

import { Props } from '/src/world/track.js';

const rec = { on: false, list: [] };
let patched = false;
function patch() {
  if (patched) return;
  patched = true;
  const add0 = Props.prototype.add;
  Props.prototype.add = function (geo, color, x, y, z, yaw = 0, scale = null, tilt = 0) {
    add0.call(this, geo, color, x, y, z, yaw, scale, tilt);
    if (!rec.on) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const b = geo.boundingBox, s = scale ?? { x: 1, y: 1, z: 1 };
    const cx = (b.min.x + b.max.x) / 2 * s.x, cz = (b.min.z + b.max.z) / 2 * s.z;
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const g = this.list.at(-1);
    g.computeBoundingBox();
    rec.list.push({
      x: x + cx * c + cz * sn, z: z - cx * sn + cz * c, yaw,
      hw: (b.max.x - b.min.x) / 2 * Math.abs(s.x), hd: (b.max.z - b.min.z) / 2 * Math.abs(s.z),
      y0: g.boundingBox.min.y, y1: g.boundingBox.max.y,
      anchor: this.anchor ? `${this.anchor[0].toFixed(2)},${this.anchor[1].toFixed(2)}` : null,
      ...caller(), color,
    });
  };
}
// The drawing code: the first frames outside track.js and this file.
function caller() {
  const lines = new Error().stack.split('\n').slice(2);
  const fr = [];
  for (const l of lines) {
    const m = l.match(/at (?:(\S+) \()?.*\/src\/(world\/[\w.-]+\.js)[^:]*:(\d+):\d+/);
    if (!m || m[2] === 'world/track.js') continue;
    fr.push({ fn: (m[1] ?? 'anon').replace(/^Object\./, ''), file: m[2].replace('world/', ''), line: +m[3] });
    if (fr.length === 3) break;
  }
  if (!fr.length) return { label: 'unknown', src: 'unknown' };
  return { label: `${fr.map((f) => f.fn).join('<')} ${fr[0].file}:${fr[0].line}`, src: `${fr[0].file}:${fr[0].line}` };
}

// Separating-axis depth of two oriented boxes in xz (0 if apart), and their height overlap.
const axesOf = (t) => [[Math.cos(t.yaw), -Math.sin(t.yaw)], [Math.sin(t.yaw), Math.cos(t.yaw)]];
function corners(t) {
  const [ax, az] = axesOf(t);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [t.x + ax[0] * t.hw * u + az[0] * t.hd * v, t.z + ax[1] * t.hw * u + az[1] * t.hd * v]);
}
function depth(a, b, tol) {
  const dy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (dy <= tol) return 0;
  const ca = a.c ??= corners(a), cb = b.c ??= corners(b);
  let d = dy;
  for (const ax of [...axesOf(a), ...axesOf(b)]) {
    const pa = ca.map(([x, z]) => x * ax[0] + z * ax[1]), pb = cb.map(([x, z]) => x * ax[0] + z * ax[1]);
    const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
    if (o <= tol) return 0;
    d = Math.min(d, o);
  }
  return d;
}

// Build the world for `seed` and stream chunks over from … to (metres) while recording.
export async function run({ seed = 1, from = 0, to = 2000, where = 'england', tol = 0.06, ignore = [], minSize = 0.04, road = true, countries } = {}) {
  patch();
  const THREE = await import('three');
  const W = await import(`/src/world/world.js?v=${Date.now()}`);
  const w = W.createWorld(seed, { style: 'coast', ...(countries && { countries }) });
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 12000);
  rec.list = []; rec.on = true;
  try {
    w.setReach(900);
    for (let m = from - 300; m <= to + 300; m += 250) {
      const p = w.at(m, 0), q = w.at(m + 30, 0);
      cam.position.set(p.x, w.elevation(p.z) + 2, p.z); cam.lookAt(q.x, w.elevation(q.z) + 2, q.z);
      for (let k = 0; k < 400; k++) { w.update(0.016, cam); if (!w.building() && !w.streaming()) break; await new Promise((r) => setTimeout(r, 0)); }
    }
  } finally { rec.on = false; }
  // de-duplicate (a chunk built twice) and keep the range / realm
  const seen = new Set(), P = [];
  for (const t of rec.list) {
    if (t.hw < minSize && t.hd < minSize) continue;
    const key = `${t.src}|${t.x.toFixed(2)}|${t.z.toFixed(2)}|${t.y0.toFixed(2)}`;
    if (seen.has(key)) continue; seen.add(key);
    const m = w.metresAt(t.x, t.z);
    if (m < from || m > to) continue;
    if (where === 'england' && w.eng(m) < 0.5) continue;
    if (where === 'japan' && w.eng(m) >= 0.5) continue;
    t.m = m; P.push(t);
  }
  // broad phase: 6 m grid
  const G = 6, cell = new Map();
  P.forEach((t, n) => {
    const r = Math.hypot(t.hw, t.hd);
    for (let gx = Math.floor((t.x - r) / G); gx <= Math.floor((t.x + r) / G); gx++)
      for (let gz = Math.floor((t.z - r) / G); gz <= Math.floor((t.z + r) / G); gz++) {
        const k = gx * 100003 + gz; let l = cell.get(k); if (!l) cell.set(k, (l = [])); l.push(n);
      }
  });
  const ign = new Set(ignore), groups = new Map(), done = new Set();
  for (const l of cell.values()) for (let p = 0; p < l.length; p++) for (let q = p + 1; q < l.length; q++) {
    const a = P[l[p]], b = P[l[q]];
    if (a.anchor && a.anchor === b.anchor) continue;              // one object's parts
    if (!a.anchor && !b.anchor && a.src === b.src) continue;       // one run's segments
    const id = l[p] < l[q] ? l[p] * 1e7 + l[q] : l[q] * 1e7 + l[p];
    if (done.has(id)) continue; done.add(id);
    const d = depth(a, b, tol);
    if (!d) continue;
    const [A, B] = a.label < b.label ? [a, b] : [b, a], key = `${A.label}|${B.label}`;
    if (ign.has(key)) continue;
    // count objects, not pieces: one clash per pair of objects
    const oa = A.anchor ?? `${A.src}@${A.x.toFixed(1)},${A.z.toFixed(1)}`, ob = B.anchor ?? `${B.src}@${B.x.toFixed(1)},${B.z.toFixed(1)}`;
    let g = groups.get(key); if (!g) groups.set(key, (g = { a: A.label, b: B.label, objs: new Set(), maxDepth: 0, examples: [] }));
    const ok = `${oa}|${ob}`;
    g.maxDepth = Math.max(g.maxDepth, d);
    if (g.objs.has(ok)) continue; g.objs.add(ok);
    if (g.examples.length < 6) {
      const h = w.roadClear(A.x, A.z);
      g.examples.push({ m: Math.round(A.m), region: w.regionAt(A.m)?.kind, side: Math.sign(w.at(A.m, 0).x - A.x) || 1, offRoad: +h.toFixed(1), depth: +d.toFixed(2), at: [+A.x.toFixed(1), +A.z.toFixed(1)] });
    }
  }
  const pairs = [...groups.values()].map((g) => ({ a: g.a, b: g.b, count: g.objs.size, maxDepth: +g.maxDepth.toFixed(2), examples: g.examples })).sort((x, y) => y.count - x.count);
  // pieces inside the barrier line (the road's limit on their side)
  const intr = new Map(), base = new Map();
  for (const t of P) if (t.anchor) base.set(t.anchor, Math.min(base.get(t.anchor) ?? Infinity, t.y0));
  if (road) for (const t of P) {
    if (t.anchor && t.y0 - base.get(t.anchor) > 2.5) continue; // (overhead: a crown, a lantern, an eave over the barrier line is fine)
    const worst = Math.min(...(t.c ??= corners(t)).map(([x, z]) => w.roadClear(x, z)));
    if (worst >= -0.05) continue;
    let g = intr.get(t.label); if (!g) intr.set(t.label, (g = { label: t.label, count: 0, worst: 0, examples: [] }));
    g.count++; g.worst = Math.min(g.worst, worst);
    if (g.examples.length < 4) g.examples.push({ m: Math.round(t.m), region: w.regionAt(t.m)?.kind, by: +(-worst).toFixed(2) });
  }
  const counts = {};
  for (const t of P) counts[t.label] = (counts[t.label] ?? 0) + 1;
  w.dispose?.();
  return { seed, from, to, where, pieces: P.length, drawers: Object.keys(counts).length, pairs, intrusions: [...intr.values()].sort((x, y) => y.count - x.count), counts };
}

export function table(r) {
  const out = [`seed ${r.seed} ${r.from}-${r.to} m (${r.where}): ${r.pieces} pieces from ${r.drawers} drawers; ${r.pairs.length} clashing pairs, ${r.intrusions.length} drawers in the road`];
  for (const p of r.pairs) out.push(`${String(p.count).padStart(4)}× depth≤${p.maxDepth} m  ${p.a}  ×  ${p.b}   e.g. ${p.examples.slice(0, 3).map((e) => `${e.m}m ${e.region} off ${e.offRoad}`).join('; ')}`);
  for (const t of r.intrusions) out.push(`ROAD ${String(t.count).padStart(4)}× by ≤${(-t.worst).toFixed(2)} m  ${t.label}   e.g. ${t.examples.map((e) => `${e.m}m ${e.region}`).join('; ')}`);
  return out;
}
