// Solid clash (build-zone): the clash audit for everything drawn with Solid (solid.js), which clash-audit.js cannot see (it only
// records Props.add / beam). It reads the finished meshes: triangles are grouped by their anchor (one built thing each), a thing's
// plan is the convex outline of its corners, and it reports things that stand in each other, things inside the road's barrier
// line lower than `head` m over the road, and tree parts inside a thing. arm() first, before the world is built: lift() throws the
// anchors away, this keeps them.
//   const X = await import('/.claude/skills/build-zone/scripts/solid-clash.js'); X.arm();   await (fresh.js)(21, 10000);
//   X.default(9800, 10200)     // metres, inside what is loaded
// `things` must not be 0 (nothing seen is not a pass). A bent or arched thing (a bridge, a viaduct) has a fuller outline than itself:
// judge each pair by looking. Heights are real metres, after lift().
import * as THREE from 'three';
export function arm() { const B = THREE.BufferGeometry.prototype; if (B.kept) return; B.kept = true; const del = B.deleteAttribute; B.deleteAttribute = function (n) { if (n === 'anchor') this.userData.anchor = this.attributes.anchor; return del.call(this, n); }; }
export default function clash(a, b, { tol = 0.25, head = 5, least = 0.5, show = 14 } = {}) {
  const c = __dev.course(), t0 = performance.now(), T = new Map(), stems = []; c.group.updateMatrixWorld();
  const inside = (x, z) => { const m = c.metresAt(x, z); return m >= a && m <= b ? m : null; };
  c.group.traverse((o) => {
    if (o.name === 'trees') { const P = o.geometry.attributes.position.array, E = o.matrixWorld.elements; for (let k = 0; k < P.length; k += 9) stems.push([(P[k] + P[k + 3] + P[k + 6]) / 3 + E[12], (P[k + 1] + P[k + 4] + P[k + 7]) / 3 + E[13], (P[k + 2] + P[k + 5] + P[k + 8]) / 3 + E[14], 'tree']); return; }
    const G = o.geometry?.attributes, an = o.geometry?.userData.anchor ?? G?.anchor; if (!o.isMesh || !an) return; const P = G.position.array, A = an.array, E = o.matrixWorld.elements;
    for (let k = 0, n = P.length / 3; k < n; k++) { const key = `${A[k * 2].toFixed(2)},${A[k * 2 + 1].toFixed(2)}`; let t = T.get(key); if (!t) { const x = A[k * 2] + E[12], z = A[k * 2 + 1] + E[14]; T.set(key, (t = { key, q: [], x, z, m: inside(x, z) })); } if (t.m === null) continue; t.q.push([P[k * 3] + E[12], P[k * 3 + 1] + E[13], P[k * 3 + 2] + E[14]]); }
  });
  const hull = (Q) => { const s = [...Q].sort((p, q) => p[0] - q[0] || p[1] - q[1]), X = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), half = (L) => { const h = []; for (const p of L) { while (h.length > 1 && X(h.at(-2), h.at(-1), p) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(s), ...half(s.reverse())]; };
  const things = [], road = [];
  for (const t of T.values()) {
    if (t.m === null) continue; t.m = Math.round(t.m); t.y0 = Infinity; t.y1 = -Infinity; for (const q of t.q) { t.y0 = Math.min(t.y0, q[1]); t.y1 = Math.max(t.y1, q[1]); }
    if (t.y1 - t.y0 < least || t.q.length < 24) continue; t.h = hull(t.q.map((q) => [q[0], q[2]])); if (t.h.length < 3) continue; things.push(t);
    let worst = 0; for (const [x, y, z] of t.q) { const d = c.roadClear(x, z); if (d < worst - 0.05 && y - c.ground(x, z).y < head && y > c.ground(x, z).y - 0.3) worst = d; } if (worst < 0) road.push([t.m, +worst.toFixed(2), t.key]);
  }
  const deep = (p, q) => { let d = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (d < tol) return 0; for (const h of [p.h, q.h]) for (let k = 0; k < h.length; k++) { const e = h[k], f = h[(k + 1) % h.length], l = Math.hypot(f[0] - e[0], f[1] - e[1]); if (l < 1e-6) continue; const n = [(f[1] - e[1]) / l, (e[0] - f[0]) / l], r = (g) => { let lo = Infinity, hi = -Infinity; for (const v of g) { const s = v[0] * n[0] + v[1] * n[1]; lo = Math.min(lo, s); hi = Math.max(hi, s); } return [lo, hi]; }, [a0, a1] = r(p.h), [b0, b1] = r(q.h); d = Math.min(d, Math.min(a1, b1) - Math.max(a0, b0)); if (d < tol) return 0; } return d; };
  const say = (t) => `${t.m} m ${(t.x - c.at(t.m, 0).x).toFixed(0)} across, ${(t.y1 - t.y0).toFixed(1)} high`, pairs = [];
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) { const p = things[i], q = things[j]; if (Math.abs(p.m - q.m) > 60) continue; const d = deep(p, q); if (d) pairs.push([+d.toFixed(2), say(p), say(q)]); }
  const spots = new Map(), cells = new Map(); for (const t of things) { const X = t.h.map((q) => q[0]), Z = t.h.map((q) => q[1]); for (let u = Math.floor(Math.min(...X) / 8); u <= Math.floor(Math.max(...X) / 8); u++) for (let v = Math.floor(Math.min(...Z) / 8); v <= Math.floor(Math.max(...Z) / 8); v++) { const k = u + ',' + v; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); } }
  for (const [x, y, z] of stems) for (const t of cells.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) ?? []) if (y > t.y0 && y < t.y1 - 0.5 && t.h.every((e, k) => { const f = t.h[(k + 1) % t.h.length]; return (f[0] - e[0]) * (z - e[1]) - (f[1] - e[1]) * (x - e[0]) > 0; })) { const k = Math.round(x / 4) + ',' + Math.round(z / 4); if (!spots.has(k)) spots.set(k, [0, say(t)]); spots.get(k)[0]++; }
  const trees = [...spots.values()].sort((p, q) => q[0] - p[0]);
  pairs.sort((p, q) => q[0] - p[0]); return { things: things.length, stems: stems.length, pairs: pairs.length, road: road.length, trees: trees.length, ms: Math.round(performance.now() - t0), first: pairs.slice(0, show), roadFirst: road.slice(0, 10), treesFirst: trees.slice(0, 10) };
}
