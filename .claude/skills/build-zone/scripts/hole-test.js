// Hole test (build-zone): looks straight down over a headland's land (headland.js), from the roadside rock to the cliff's
// foot, and over the slope and beach to the water's edge (shore.js), and reports points with nothing under them. (crack-test.js does the metres beside the road.) Under 1 s for 400 m; { past: 40 } looks on over
// the sea, where it must report points: a check on the test itself. valley(m), beside it, does the same for the whole valley of
// the bridge near m metres (gorge.js), from the mountain's foot to the sea and under the deck; { past: 40 } as above.
// village(a, b) does it for the paddies (paddies.js), on both sides: from the verge to the sea, and 100 m in to the wood; { past: 40 } as above.
// causeway(a, b): the same for a causeway's two banks (armour.js), from the crown to just short of the water; { past: 40 } as above.
// tea(a, b): the same for the tea fields (tea.js), 130 m in to the wood.
// moor(a, b): the same for England's moor and pasture (moor.js), from 95 m down to 340 m up over the fell.
// chalk(a, b): the same for the chalk downs (chalk.js), from the beach at the cliff's foot, over the cliff and road, 300 m up the down.
// mill(a, b): the same for the mill valley (mill.js), from the ridge over the terraces, road and canal to the sea cliff.
// limestone(a, b): the same for the limestone gorge (limestone.js), both walls and the cliff to the sea.
// lane(a, b): the same for the sunken lane and beech wood (holloway.js).
// market(a, b): the same for the market town (market.js), its street, gardens and hill.
// cove(a, b): the same for the fishing cove (cove.js), its quay, sand and hill.
// lake(a, b): the same for the lakeside (lake.js), its hill, its shore and its bed.
// red(a, b): the same for the Riviera's red corniche (redcoast.js), from the water's edge up the hill.
// seafront(a, b): the same for the Riviera's sea front (seafront.js), from the water's edge over the walk, the road and the hotels' yards up the hill.
// firs(a, b): the same for its forest pass (firpass.js).
// clue(a, b): the same for its red gorge (redgorge.js), over both walls and the ridge beyond.
// perche(a, b): the same for the Riviera's perched village (perche.js), from the water's edge over the spur and the road up the terraces.
// shingle(a, b): the same from England's road down to the water, over its sea wall and beaches (shingle.js).
//   const H = (await import('/.claude/skills/build-zone/scripts/hole-test.js')).default;  H(900, 1300)
import { HALF } from '/src/world/track.js';
function land(c, z0, z1) { // the land's triangles, by z
  const bins = new Map(); c.group.updateMatrixWorld();
  c.group.traverse((o) => {
    const G = o.geometry?.attributes; if (!o.isMesh || o.isInstancedMesh || !G.color || G.uv || G.aK || G.aW || G.aR || G.anchor || G.aFar || /^(trees|roadside|reflection|grass|blades|reeds)$/.test(o.name) || o.name === 'sea') return;
    const P = G.position.array;
    for (let k = 0; k < P.length; k += 9) {
      const lo = Math.min(P[k + 2], P[k + 5], P[k + 8]), hi = Math.max(P[k + 2], P[k + 5], P[k + 8]); if (hi < z0 || lo > z1 || hi - lo > 40) continue;
      for (let q = Math.floor(lo); q <= Math.floor(hi); q++) { let l = bins.get(q); if (!l) bins.set(q, l = []); l.push(P, k); }
    }
  });
  return bins;
}
const under = (M, x, z, top = Infinity) => {
  for (let n = 0; n < M.length; n += 2) {
    const T = M[n], k = M[n + 1], ax = T[k], az = T[k + 2], bx = T[k + 3], bz = T[k + 5], cx = T[k + 6], cz = T[k + 8], det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(det) < 1e-9) continue;
    const e = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, f = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
    if (e > -1e-5 && f > -1e-5 && e + f < 1.00001 && (top === Infinity || e * T[k + 1] + f * T[k + 4] + (1 - e - f) * T[k + 7] < top)) return true;
  }
  return false;
};
export function valley(m, { step = 0.41, out = 0.57, past = 0, side = 6, cap = 0.25, all = false } = {}) {
  const c = __dev.course(), g = c.gorgeMarks(m - 120, m + 120).sort((p, q) => Math.abs((p.from + p.to) / 2 - m) - Math.abs((q.from + q.to) / 2 - m))[0]; if (!g) return null;
  const t0 = performance.now(), a = g.from - side, b = g.to + side, zs = [a, b].map((q) => c.at(q, 0).z), bins = land(c, Math.min(...zs) - 8, Math.max(...zs) + 8), bad = []; let points = 0;
  for (let q = a; q < b; q += step) {
    const i = Math.floor(q / 2), u = q / 2 - i, E = [c.gorgeEdge(i), c.gorgeEdge(i + 1)], inside = q > g.from && q < g.to; if (E[0] === null || E[1] === null) continue;
    const edge = E[0] + (E[1] - E[0]) * u;
    for (let o = -24.4 + (q * 7.31) % out; o < edge - 0.3 + past; o += out) {
      if (!inside && o < 80) continue; // (beside it: only the beach's last few metres are the valley's)
      const d = Math.abs(o), p = c.landAt(i, o), r = c.landAt(i + 1, o), x = p[0] + (r[0] - p[0]) * u, z = p[2] + (r[2] - p[2]) * u; points++;
      if (!under(bins.get(Math.floor(z)) ?? [], x, z, d < 7 ? c.ground(x, z).y - cap : Infinity)) bad.push([+q.toFixed(1), +o.toFixed(1)]);
    }
  }
  return { points, bad: bad.length, ms: Math.round(performance.now() - t0), first: all ? bad : bad.slice(0, 14) };
}
export const causeway = (a, b, o = {}) => village(a, b, { out: 0.31, ...o, inland: HALF + 6, foot: () => HALF + 6.6 });
export const tea = (a, b, o = {}) => village(a, b, { ...o, inland: 130, foot: (c, i) => (c.teaOwn(i, 1) && c.teaOwn(i, -1) ? c.shoreEdge(i * 2 + 1) : null) });
export const moor = (a, b, o = {}) => village(a, b, { ...o, inland: 340, foot: (c, i) => (c.moorOwn(i) && c.moorHill(i) ? HALF + 95 : null) });
export const shingle = (a, b, o = {}) => village(a, b, { ...o, inland: 0, foot: (c, i) => (c.shingleOwn(i) ? HALF + Math.min(c.shingleEdge(i), c.shingleEdge(i + 1)) : null) });
export const chalk = (a, b, o = {}) => village(a, b, { ...o, inland: 300, foot: (c, i) => (c.chalkOwn(i) && c.chalkOwn(i + 1) ? Math.min(c.chalkFoot(i), c.chalkFoot(i + 1)) : null) });
export const mill = (a, b, o = {}) => village(a, b, { ...o, inland: 100, foot: (c, i) => (c.millOwn(i) && c.millOwn(i + 1) ? Math.min(c.millFoot(i), c.millFoot(i + 1), HALF + 140) : null) });
export const limestone = (a, b, o = {}) => village(a, b, { ...o, inland: 130, foot: (c, i) => (c.limeOwn(i) && c.limeOwn(i + 1) ? Math.min(c.limeFoot(i) ?? 999, c.limeFoot(i + 1) ?? 999) : null) });
export const lane = (a, b, o = {}) => village(a, b, { ...o, inland: 160, foot: (c, i) => (c.hollOwn(i) && c.hollOwn(i + 1) ? Math.min(c.hollFoot(i) ?? 99, c.hollFoot(i + 1) ?? 99) : null) });
export const market = (a, b, o = {}) => village(a, b, { ...o, inland: 160, foot: (c, i) => (c.marketOwn(i) && c.marketOwn(i + 1) ? Math.min(c.marketFoot(i) ?? 999, c.marketFoot(i + 1) ?? 999) : null) });
export const cove = (a, b, o = {}) => village(a, b, { ...o, inland: 160, foot: (c, i) => (c.coveOwn(i) && c.coveOwn(i + 1) ? Math.min(c.coveFoot(i) ?? 999, c.coveFoot(i + 1) ?? 999) : null) });
export const lake = (a, b, o = {}) => village(a, b, { ...o, inland: 150, foot: (c, i) => (c.lakeOwn(i) && c.lakeOwn(i + 1) ? HALF + 95 : null) }); // (out over the lake's bed as well)
export const red = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.redOwn(i) && c.redOwn(i + 1) ? Math.min(c.redFoot(i) ?? 999, c.redFoot(i + 1) ?? 999) : null) });
export const perche = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.perOwn(i) && c.perOwn(i + 1) ? Math.min(c.perFoot(i) ?? 999, c.perFoot(i + 1) ?? 999) : null) });
export const quay = (a, b, o = {}) => { const q = __dev.course().quayFront(); return village(a, b, { ...o, inland: 158, foot: (c, i) => (q.own(i) && q.own(i + 1) && q.edge(i) && q.edge(i + 1) ? Math.min(q.edge(i).o, q.edge(i + 1).o) - 0.1 : null) }); }; // (Greece's sea front, quayfront.js: walk, quay, rocky ramps, the hill)
export const seafront = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.frontOwn(i) && c.frontOwn(i + 1) ? Math.min(c.frontFoot(i) ?? 999, c.frontFoot(i + 1) ?? 999) : null) });
export function village(a, b, { step = 0.61, out = 0.73, past = 0, inland = 100, foot: footAt = (c, i) => c.paddyFoot(i) } = {}) {
  const c = __dev.course(), t0 = performance.now(), z0 = c.at(a, 0).z, z1 = c.at(b, 0).z, bins = land(c, Math.min(z0, z1) - 8, Math.max(z0, z1) + 8), bad = []; let points = 0;
  for (let m = a; m < b; m += step) {
    const i = Math.floor(m / 2), u = m / 2 - i, foot = footAt(c, i); if (foot === null) continue;
    for (let o = -inland + (m * 7.31) % out; o < foot - 0.6 + past; o += out) {
      if (Math.abs(o) < HALF + 2) continue; const p = c.landAt(i, o), q = c.landAt(i + 1, o), x = p[0] + (q[0] - p[0]) * u, z = p[2] + (q[2] - p[2]) * u; points++;
      if (!under(bins.get(Math.floor(z)) ?? [], x, z)) bad.push([+m.toFixed(1), +o.toFixed(1)]);
    }
  }
  return { points, bad: bad.length, ms: Math.round(performance.now() - t0), first: bad.slice(0, 14) };
}
export default function holes(a, b, { from = 17, step = 0.47, out = 0.83, past = 0 } = {}) {
  const c = __dev.course(), t0 = performance.now(), bad = []; let points = 0;
  const z0 = Math.min(c.at(a, 0).z, c.at(b, 0).z) - 6, z1 = Math.max(c.at(a, 0).z, c.at(b, 0).z) + 6, bins = land(c, z0, z1);
  for (let m = a; m < b; m += step) {
    const i = Math.floor(m / 2) * 2, u = (m - i) / 2, A = c.at(i, 0), B = c.at(i + 2, 0), cape = c.headlandBrow(m), beach = cape === null ? c.shoreEdge(m) : null, brow = cape ?? (beach === null ? null : beach - 0.3), lay = cape === null ? c.shoreEdge(m, true) : c.headlandBrow(m, true);
    if (brow === null) continue;
    const P0 = c.landAt(i / 2, HALF + lay), P1 = c.landAt(i / 2 + 1, HALF + lay), L = bins.get(Math.floor(P0[2] + (P1[2] - P0[2]) * u)) ?? [];
    for (let o = from + (m * 7.31) % out; o < brow + past; o += out) {
      const p = c.landAt(i / 2, HALF + lay + o), q = c.landAt(i / 2 + 1, HALF + lay + o), x = p[0] + (q[0] - p[0]) * u, z = p[2] + (q[2] - p[2]) * u; points++; const ok = under(bins.get(Math.floor(z)) ?? L, x, z);
      if (!ok) bad.push([+m.toFixed(1), +o.toFixed(1)]);
    }
  }
  return { points, bad: bad.length, ms: Math.round(performance.now() - t0), first: bad.slice(0, 14) };
}
export const highs = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.highOwn(i) && c.highOwn(i + 1) ? Math.min(c.highFoot(i) ?? 999, c.highFoot(i + 1) ?? 999) : null) });
export const firs = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.firOwn(i) && c.firOwn(i + 1) ? Math.min(c.firFoot(i) ?? 999, c.firFoot(i + 1) ?? 999) : null) });
export const rim = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.rimOwn(i) && c.rimOwn(i + 1) ? Math.min(c.rimFoot(i) ?? 999, c.rimFoot(i + 1) ?? 999) : null) }); // (Greece's white rim, rim.js: the brow's shelves, the crater's wall, the vine terraces)
export const mani = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.maniOwn(i) && c.maniOwn(i + 1) ? Math.min(c.maniFoot(i) ?? 999, c.maniFoot(i + 1) ?? 999) : null) }); // (Greece's tower coast, mani.js)
export const pillars = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.pillarOwn(i) && c.pillarOwn(i + 1) ? Math.min(c.pillarFoot(i) ?? 999, c.pillarFoot(i + 1) ?? 999) : null) }); // (Greece's rock pillars, pillars.js)
export const ruins = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.ruinOwn(i) && c.ruinOwn(i + 1) ? Math.min(c.ruinFoot(i) ?? 999, c.ruinFoot(i + 1) ?? 999) : null) }); // (Greece's ruins, ruins.js)
export const slate = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.slateOwn(i) && c.slateOwn(i + 1) ? Math.min(c.slateFoot(i) ?? 999, c.slateFoot(i + 1) ?? 999) : null) }); // (Greece's slate villages, slate.js)
export const olives = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.oliveOwn(i) && c.oliveOwn(i + 1) ? Math.min(c.oliveFoot(i) ?? 999, c.oliveFoot(i + 1) ?? 999) : null) }); // (Greece's olive hills, olives.js)
export const vines = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.vineOwn(i) && c.vineOwn(i + 1) ? Math.min(c.vineFoot(i) ?? 999, c.vineFoot(i + 1) ?? 999) : null) }); // (the Riviera's vineyards, vines.js)
export const clue = (a, b, o = {}) => village(a, b, { ...o, inland: 158, foot: (c, i) => (c.clueOwn(i) && c.clueOwn(i + 1) ? Math.min(c.clueFoot(i) ?? 999, c.clueFoot(i + 1) ?? 999) : null) });
