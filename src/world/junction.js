// How traffic gets over a crossroads (item 170; design/world/170-crossroads.md). Every car within REACH of one goes by a way of its own: in by one of the four arms, over,
// out by another. Before the line it asks to go over, and goes only when no way that meets its own is in use: so two never want the same spot, and none is ever left
// waiting for the other. Who asks first: Japan by the signals (turning right gives way to what comes the other way), England by the greater road.
//
//   const J = createJunctions({ LANE });
//   J.near(course, m)                  the crossroads within reach of metre m of the road (course.junctions), or null
//   J.enter(c, e, from, to, s)         car e goes over crossroads c by the way from → to (arms: 0 mountain's and 1 sea's behind, 2 and 3 the same ahead)
//   J.speed(e, others, players)        how fast it may go: the way's bends, what stands or drives on it, the line
//   J.ask(live, players, dt)           who may go over (once a frame, before speed)
//   J.move(e, d)                       d metres on along its way: sets e.at { x, z, h, m, arm }; true when it is out at the far end
//   J.mustWait(c, player, v)           how far off the line a driver who minds the others must stop (m), or null: he can go

const REACH = 164, BOX = 11, GAP = 2.7, ETA = 4.2, LAT_A = 2.6, BRAKE_A = 3;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;

export function createJunctions({ LANE = 2.2 } = {}) {
  const known = new WeakMap(); // crossroads → its ways
  const roadOf = (a) => (a > 1 ? 3 - a : a); // (straight over: 0 ↔ 3, 1 ↔ 2)
  const over = (a) => 3 - a;
  // The way from arm a to arm b, by the left lane: points every metre or so { x, z, h, m, arm, s, v (what the bends allow) }.
  function way(c, a, b) {
    let W = known.get(c); if (!W) known.set(c, (W = { ways: new Map(), meets: new Map() })); const key = a * 4 + b; let w = W.ways.get(key); if (w) return w;
    const lane = (arm, into) => { // [x, z, m, how far from the middle], outward
      const L = c.arm(arm), out = []; let d = 0;
      for (let k = 0; k < L.length; k++) { const p = L[k], q = L[Math.min(L.length - 1, k + 1)], o = L[Math.max(0, k - 1)], tx = q[0] - o[0], tz = q[1] - o[1], l = Math.hypot(tx, tz) || 1, s = into ? -1 : 1; if (k) d += Math.hypot(p[0] - L[k - 1][0], p[1] - L[k - 1][1]); out.push([p[0] + (s * tz / l) * LANE, p[1] - (s * tx / l) * LANE, p[2], d]); }
      return out; };
    const cut = (L) => { let k = 1; while (L[k][3] < BOX) k++; const t = (BOX - L[k - 1][3]) / (L[k][3] - L[k - 1][3]); return [L[k].map((v, n) => mix(L[k - 1][n], v, t)), ...L.slice(k)]; };
    const I = cut(lane(a, true)), O = cut(lane(b, false)), dir = (L, s) => { const l = Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]); return [s * (L[1][0] - L[0][0]) / l, s * (L[1][1] - L[0][1]) / l]; };
    const p0 = I[0], p3 = O[0], t0 = dir(I, -1), t3 = dir(O, 1), chord = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]), turn = Math.acos(clamp(t0[0] * t3[0] + t0[1] * t3[1], -1, 1)), k = turn < 0.1 ? chord / 3 : (4 / 3) * Math.tan(turn / 4) * (chord / 2 / Math.sin(turn / 2));
    const P = I.slice().reverse().map((q) => [q[0], q[1], q[2], a]); const n = Math.max(6, Math.round(chord));
    for (let q = 1; q < n; q++) { const t = q / n, u = 1 - t, B = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; P.push([B[0] * p0[0] + B[1] * (p0[0] + t0[0] * k) + B[2] * (p3[0] - t3[0] * k) + B[3] * p3[0], B[0] * p0[1] + B[1] * (p0[1] + t0[1] * k) + B[2] * (p3[1] - t3[1] * k) + B[3] * p3[1], mix(p0[2], p3[2], t), t < 0.5 ? a : b]); }
    for (const q of O) P.push([q[0], q[1], q[2], b]);
    const pts = P.map(([x, z, m, arm]) => ({ x, z, m, arm, h: 0, s: 0, v: 99 }));
    for (let q = 0; q < pts.length; q++) { const o = pts[Math.max(0, q - 1)], r = pts[Math.min(pts.length - 1, q + 1)]; pts[q].h = Math.atan2(r.x - o.x, r.z - o.z); if (q) pts[q].s = pts[q - 1].s + Math.hypot(pts[q].x - pts[q - 1].x, pts[q].z - pts[q - 1].z); }
    for (let q = 2; q < pts.length - 2; q++) { const d = pts[q + 2].h - pts[q - 2].h, kk = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / (pts[q + 2].s - pts[q - 2].s); pts[q].v = Math.sqrt(LAT_A / Math.max(kk, 1e-4)); }
    for (let q = pts.length - 2; q >= 0; q--) pts[q].v = Math.min(pts[q].v, Math.sqrt(pts[q + 1].v ** 2 + 2 * BRAKE_A * (pts[q + 1].s - pts[q].s)));
    const inB = pts[I.length - 1].s, outB = pts[I.length - 1 + n].s; // (into the box, out of it)
    w = { key, a, b, pts, inB, outB, line: inB + BOX - c.stop, clear: outB + 3.5, end: pts.at(-1).s, box: pts.filter((p) => p.s > inB - 1 && p.s < outB + 2), right: turn > 0.5 && t0[0] * t3[1] - t0[1] * t3[0] > 0 };
    W.ways.set(key, w); return w;
  }
  // Do two ways meet in the box?
  function meet(c, p, q) { const W = known.get(c), key = p.key * 16 + q.key; let r = W.meets.get(key); if (r === undefined) { r = p.a !== q.a && p.box.some((u) => q.box.some((v) => (u.x - v.x) ** 2 + (u.z - v.z) ** 2 < GAP * GAP)); W.meets.set(key, r); W.meets.set(q.key * 16 + p.key, r); } return r; }
  const at = (w, s) => { const P = w.pts; let a = 0, b = P.length - 1; while (b - a > 1) { const k = (a + b) >> 1; if (P[k].s <= s) a = k; else b = k; } const p = P[a], q = P[b], t = clamp((s - p.s) / Math.max(1e-6, q.s - p.s)), d = q.h - p.h; return { x: mix(p.x, q.x, t), z: mix(p.z, q.z, t), h: p.h + Math.atan2(Math.sin(d), Math.cos(d)) * t, m: mix(p.m, q.m, t), arm: t < 0.5 ? p.arm : q.arm, v: mix(p.v, q.v, t) }; };

  function near(course, m) { for (const c of course.junctions ?? []) if (Math.abs(m - c.m) < REACH) return c; return null; }
  function enter(c, e, from, to, s = 0) { const w = way(c, from, to); e.j = { c, w, s, go: false }; e.at = at(w, s); }
  // Where along arm a (coming in) metre m is on the way.
  function sAt(c, a, b, m) { const w = way(c, a, b); let k = 0; while (k < w.pts.length - 1 && w.pts[k].s < w.inB && (a > 1 ? w.pts[k + 1].m > m : w.pts[k + 1].m < m)) k++; const p = w.pts[k], q = w.pts[k + 1]; return mix(p.s, q.s, clamp((m - p.m) / ((q.m - p.m) || 1))); }

  // The nearest thing on the way ahead: { gap, v }.
  function ahead(e, others, players) {
    const { w, s } = e.j, out = { gap: Infinity, v: 0 };
    const look = (x, z, vx, vz, wide = 0) => { if ((x - e.at.x) ** 2 + (z - e.at.z) ** 2 > 4900) return; let best = 1e9, bs = 0, bh = 0; for (const p of w.pts) { if (p.s < s + 1.5 || p.s > s + 62) continue; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = p.s; bh = p.h; } } if (best > (1.9 + wide) ** 2) return; const g = bs - s - 4.6; if (g < out.gap) { out.gap = g; out.v = vx * Math.sin(bh) + vz * Math.cos(bh); } };
    for (const o of others) if (o !== e) look(o.car.position.x, o.car.position.z, o.st.vel.x, o.st.vel.y);
    for (const P of players) look(P.car.position.x, P.car.position.z, P.state.vel.x, P.state.vel.y, 0.3);
    return out;
  }
  function speed(e, others, players) {
    const { c, w, s, go } = e.j; let want = Math.min(e.cruise, at(w, s + 1).v);
    if (!go && s < w.inB - 1) want = Math.min(want, Math.max(0, Math.sqrt(2 * 2.6 * Math.max(0, w.line - s - 0.3 * e.v)) - 0.1)); // (a little ahead of itself: the pedal is slower than the thought)
    const f = ahead(e, others, players); if (f.gap < Infinity) { want = Math.min(want, Math.max(0, Math.max(0, f.v) + (f.gap - (3 + e.v * 1.1)) * 0.6)); if (f.gap < 1.6) want = 0; } void c;
    return want;
  }

  // How a player nears a crossroads: which arm, how far from the box, when he'd be there (s), or that he's in it.
  function player(c, P, dt) {
    const x = P.car.position.x - c.x, z = P.car.position.z - c.z, r = Math.hypot(x, z), vx = P.state.vel.x, vz = P.state.vel.y, v = Math.hypot(vx, vz), was = P.junk ??= {}; const k = c.key; let q = was[k]; if (!q) q = was[k] = { v, dec: 0 }; if (dt > 0) { q.dec += ((q.v - v) / dt - q.dec) * Math.min(1, dt / 0.3); q.v = v; }
    if (r > 110) return null; const inside = r < BOX + 1.5;
    let arm = -1, best = 1e9, d = 0; for (let a = 0; a < 4; a++) { let s = 0; const L = c.arm(a); for (let k2 = 1; k2 < L.length; k2++) { s += Math.hypot(L[k2][0] - L[k2 - 1][0], L[k2][1] - L[k2 - 1][1]); if (s > 115) break; const D = (L[k2][0] - P.car.position.x) ** 2 + (L[k2][1] - P.car.position.z) ** 2; if (D < best) { best = D; arm = a; d = s; } } }
    const into = -(x * vx + z * vz) / (r || 1), halts = q.dec > 1.2 && (v * v) / (2 * q.dec) < d - BOX + 2;
    return { arm, d, inside, v, vx, vz, x: P.car.position.x, z: P.car.position.z, eta: inside ? 0 : into < 1.5 || halts ? Infinity : (d - BOX) / v };
  }
  // Is a way in use by a player, or about to be?
  function barred(c, w, p, wait) {
    if (!p) return false;
    if (p.inside) { for (let t = 0; t <= 2.4; t += 0.3) { const x = p.x + p.vx * t, z = p.z + p.vz * t; if (w.box.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 7.5)) return true; } return false; }
    if (p.eta > wait || p.arm === w.a) return false;
    for (let b = 0; b < 4; b++) if (b !== p.arm && meet(c, w, way(c, p.arm, b))) return true; return false;
  }
  // 2: goes first; 1: turning right out of the same road; 0: the lesser road.
  const rank = (c, w) => (c.signals ? (w.right ? 1 : 2) : c.major(w.a) ? (w.right ? 1.5 : 2) : w.right ? 0.5 : 1);
  function ask(live, players, dt) {
    const on = live.filter((e) => e.j && !e.wreck); if (!on.length) return;
    const near2 = new Map(), of = (c) => { let L = near2.get(c); if (!L) near2.set(c, (L = players.map((P) => player(c, P, dt)))); return L; };
    on.sort((a, b) => (a.j.w.line - a.j.s) - (b.j.w.line - b.j.s));
    for (const e of on) {
      const J = e.j, { c, w } = J, d = w.line - J.s; if (J.s > w.clear) { J.go = true; continue; }
      const light = c.signals ? c.light(roadOf(w.a)) : 0;
      if (J.go) { if (d > 1 && light > 0 && d > (e.v * e.v) / 7) J.go = false; else continue; } // (it has gone amber and there is room to stop)
      if (d > 46) continue; if (light > 0) continue;
      const wreck = live.some((o) => o.wreck && (o.car.position.x - c.x) ** 2 + (o.car.position.z - c.z) ** 2 < 400 && w.box.some((q) => (q.x - o.car.position.x) ** 2 + (q.z - o.car.position.z) ** 2 < 8)); if (wreck) continue;
      const mine = rank(c, w); let no = false;
      for (const o of on) { if (o === e || o.j.c !== c || o.j.s > o.j.w.clear) continue; const q = o.j.w;
        if (o.j.go && meet(c, w, q)) { no = true; break; }
        if (o.j.go && q.b === w.b && o.j.s > q.outB - 12 && o.v < 1.5) { no = true; break; } // (no room on the far side)
        if (!o.j.go && rank(c, q) > mine && !(c.signals && c.light(roadOf(q.a)) > 0) && meet(c, w, q) && o.v > 1 && (q.line - o.j.s) / o.v < ETA) { no = true; break; } }
      if (!no) { const wait = ETA + (d > 5 ? 0.6 : 0); for (const p of of(c)) if (barred(c, w, p, wait)) { no = true; break; } }
      if (!no) J.go = true;
    }
  }
  function move(e, d) { const J = e.j; J.s = Math.min(J.w.end, J.s + d); e.at = at(J.w, J.s); return J.s >= J.w.end - 0.01; }

  // For the auto driver, going from arm a to arm b: stop short, or on? (The others leave him room if he is nearly there: he only waits for those already going over.)
  function mustWait(live, c, a, b, d, v) {
    const w = way(c, a, b), left = d - c.stop + 0.4; if (left < -1.5) return null; const eta = (d - BOX) / Math.max(4, v);
    for (const o of live) {
      if (o.wreck || !o.j || o.j.c !== c || !o.j.go || o.j.s > o.j.w.clear || !meet(c, w, o.j.w)) continue;
      if ((o.j.w.clear - o.j.s) / Math.max(3, o.v) + 0.3 > eta - 0.4) return Math.max(0, left);
    }
    return null;
  }
  return { REACH, near, enter, sAt, speed, ask, move, mustWait, way, meet, over, roadOf };
}
