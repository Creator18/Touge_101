// Traffic on a wide road (items 166 and 168; design/world/165-wide-roads.md): several lanes each way, and cars that change between them. Numbers only: the cars
// themselves are traffic.js's. Every one keeps its distance to what is ahead (the Intelligent Driver Model), and looks a few times a second at whether the next lane
// would do it more good than it does the ones there harm (MOBIL): then it signals, waits, looks again, and goes over. You count as one of the cars.
//
//   const F = createFlow();
//   F.at(course, m)                       lanes.js's profile there (lanes: centres out from the middle, w: their widths), or null off a wide road
//   F.join(course, e)                     a car come onto one: gives it a lane and a speed to like
//   F.fill(course, P, live, want, make)   cars all round a player put down in the middle of one at once
//   F.feed(dt, course, P, live, want, make)   and the ones that come over the edge of what he can see. want: cars in reach; make(lane ±1, n, m, v) → e or null
//   F.step(dt, course, e, live, players, holds)   → its acceleration; sets e.n (lane, 0 innermost), e.off, e.drift (m/s to the left of the road), e.sig (±1: signalling
//                                         to the left / right of the road)
export const FLOW = {
  ahead: 560, behind: 210,             // m: how far off they come into being
  speeds: { freeway: [[100, 118], [87, 101], [74, 89]], avenue: [[56, 68], [50, 61], [43, 54]] }, // km/h a car likes, by the lane it belongs in, inside to outside
  a: 1.5, b: 2.1, s0: 2.2, T: [0.95, 1.55], len: 4.5, // the model: pull away, slow down, bumper gap, seconds behind, a car's length
  polite: 0.25, gain: 0.18, keep: 0.12, safe: 3.0, // what the others' trouble weighs, what makes it worth it, the pull back to the outside, m/s² nobody is made to brake
  signal: 2.8, over: [4.2, 6.6], cool: [5, 14], whim: 45, // s: signalled before going, taken going over, before the next, and between changes made for no reason
  sees: 150,                           // m: from how far one standing at the kerb is steered clear of
  closes: 3.6, balk: 1.7,              // s: not in front of you if you'd be there sooner; and sooner than that, it stays where it is
};
const DS = 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), ease = (t) => t * t * t * (t * (6 * t - 15) + 10);

export function createFlow() {
  const known = new Map(); let of = null;
  function at(course, m) { if (course !== of) { known.clear(); of = course; } const i = Math.round(m / DS); let P = known.get(i); if (P === undefined) { if (known.size > 6000) known.clear(); known.set(i, (P = course.wide?.(i * DS) ?? null)); } return P; }
  const open = (P, n) => !!P && P.w[n] > 2.5;
  const centre = (P, e, n) => e.lane * (P.lanes[n] ?? P.lanes[0]);
  const like = (n, kind) => { const L = FLOW.speeds[kind]; return rnd(...L[Math.min(n, L.length - 1)]) / 3.6; };
  function join(course, e, n = 0) {
    const P = at(course, e.m), last = P.lanes.length - 1; e.n = clamp(n, 0, last); if (!e.vw || e.on !== P.kind) e.vw = like(Math.random() < 0.3 ? 0 : Math.random() < 0.55 ? 1 : 2, P.kind); e.on = P.kind; e.T = rnd(...FLOW.T); e.cool = rnd(0, 6); e.bias = (Math.random() - 0.5) * 0.4; e.sig = 0; e.to = null; e.pend = null; e.drift = 0; e.tick = Math.random() * 0.25; e.exit = Math.random() < 0.6;
  }
  const leave = (e) => { e.n = undefined; e.sig = 0; e.to = e.pend = null; e.drift = 0; };

  const idm = (v, v0, gap, vl, T) => { const s = FLOW.s0 + Math.max(0, v * T + (v * (v - vl)) / (2 * Math.sqrt(FLOW.a * FLOW.b))), r = v / Math.max(1, v0); return FLOW.a * (1 - (r > 1 ? 1 + (r - 1) * 5 : r ** 4)) - (gap < Infinity ? FLOW.a * (s / Math.max(0.6, gap)) ** 2 : 0); };
  // The nearest thing ahead of and behind metre m along the line at lat y: { gap, v (the way e goes), who }.
  function round(e, y, live, players, holds) {
    const f = { gap: Infinity, v: 0, who: null }, b = { gap: Infinity, v: 0, who: null, you: false };
    const see = (m, lat, v, who, you, wide = 0) => { const d = (m - e.m) * e.lane; if (Math.abs(d) > 260 || Math.abs(lat - y) > 1.78 + wide) return; const g = Math.abs(d) - FLOW.len; if (d >= 0) { if (g < f.gap) { f.gap = g; f.v = v; f.who = who; } } else if (g < b.gap) { b.gap = g; b.v = v; b.who = who; b.you = you; } };
    for (const o of live) { if (o === e || (o.lane !== e.lane && !o.wreck)) continue; const v = o.wreck ? 0 : o.v; see(o.m, o.lat ?? o.off, v, o, false); if (o.to != null && !o.wreck) see(o.m, o.goal, v, o, false); }
    for (const P of players) see(P.m, P.lat, P.vm * e.lane, P, true, P.across ?? 0);
    for (const m of holds) if ((m - e.m) * e.lane > 0) see(m - e.lane * 7, y, 0, null, false);
    return { f, b };
  }

  // The lane its own runs out into (its width gone within the look ahead): true if it has to go in.
  function ends(course, e, n, far) { for (let d = 0; d <= far; d += 24) { const P = at(course, e.m + e.lane * d); if (!P) return n > 0; if (!open(P, n)) return true; } return false; }
  // How far it is to the end of the wide road, its way (or more than far).
  function left(P, e) { return e.lane > 0 ? P.b - e.m : e.m - P.a; }

  function step(dt, course, e, live, players, holds = []) {
    const P = at(course, e.m); if (!P) { if (e.n !== undefined) leave(e); return null; } if (e.n === undefined) join(course, e);
    const last = P.lanes.length - 1, out = left(P, e); e.n = Math.min(e.n, last);
    const v0 = Math.min(e.vw, Math.sqrt(e.cruise ** 2 + 2 * 0.8 * Math.max(0, out - 30)));
    const own = centre(P, e, e.n) + e.bias, here = round(e, e.to != null && e.v < 7 ? e.off : e.to != null ? centre(P, e, e.from) : own, live, players, holds);
    let a = idm(e.v, v0, here.f.gap, here.f.v, e.T);
    // ---- to another lane ----
    e.cool -= dt; e.tick -= dt;
    const must = e.n > 0 && ends(course, e, e.n, e.v * 8 + 90);
    const fits = (n, hard) => { // would the lane do? → what it gains, or -Infinity
      const Y = centre(P, e, n), r = round(e, Y, live, players, holds); if (r.f.gap < 1.5 + 1.1 * Math.max(0, e.v - r.f.v) || r.b.gap < 1.5 + 1.1 * Math.max(0, r.b.v - e.v)) return -Infinity;
      const mine = idm(e.v, v0, r.f.gap, r.f.v, e.T); if (mine < -FLOW.safe * (hard ? 1.2 : 0.7)) return -Infinity;
      let harm = 0; const back = r.b; if (back.who) { const t = back.v > e.v + 0.5 ? back.gap / (back.v - e.v) : Infinity; if (back.you) { if (t < (hard ? 2.4 : FLOW.closes) || back.gap < 5) return -Infinity; } else { const q = idm(back.v, back.who.vw ?? back.v, back.gap, e.v, back.who.T ?? 1.2), was = idm(back.v, back.who.vw ?? back.v, r.f.gap + back.gap + FLOW.len, r.f.v, back.who.T ?? 1.2); if (q < -FLOW.safe * (hard ? 1.3 : 0.6)) return -Infinity; harm = Math.max(0, was - q); } }
      return mine - a + (stood(r) ? -3 : stood(here) ? 1.5 : 0) - FLOW.polite * harm + (n > e.n ? FLOW.keep : -FLOW.keep);
    };
    const stood = (r) => !!r.f.who?.stand && r.f.gap < FLOW.sees; // (somebody parked there, seen from well back)
    const side = (n) => Math.sign(centre(P, e, n) - centre(P, e, e.n)) || 1;
    if (e.to == null && e.tick <= 0) {
      e.tick = 0.25;
      if (e.pend == null) {
        if (must) { e.pend = e.n - 1; e.forced = true; }
        else if ((e.cool <= 0 || (e.v < 8 && here.f.gap < 30) || stood(here)) && out > (stood(here) ? 40 : 260)) {
          let best = null, gain = FLOW.gain; const whim = Math.random() < 0.25 / FLOW.whim;
          for (const n of [e.n - 1, e.n + 1]) { if (n < 0 || n > last || !open(P, n) || ends(course, e, n, e.v * 7 + 60)) continue; let g = fits(n, false); if (whim && g > -0.5) g += 1; if (g > gain) { gain = g; best = n; } }
          if (best != null) { e.pend = best; e.forced = false; }
        }
        if (e.pend != null) { e.sigT = 0; e.wait = 0; e.sig = side(e.pend); e.goal = centre(P, e, e.pend); }
      } else {
        const ok = open(P, e.pend) && fits(e.pend, e.forced) > (e.forced ? -Infinity : -0.35);
        if (!ok && e.v < 6 && here.f.gap < 25 && (e.wait += 0.25) > 1.5) e.forced = true; // (stuck behind something: somebody lets him out)
        else if (!e.forced && !ok && (e.wait += 0.25) > 2.5) { e.pend = null; e.sig = 0; e.cool = rnd(2, 5); }
        else if (ok && e.sigT > (e.forced || e.v < 8 ? 1.4 : FLOW.signal)) { e.to = e.pend; e.from = e.n; e.pend = null; e.k = 0; e.took = rnd(...FLOW.over) * (e.forced ? 0.75 : 1); e.goal = centre(P, e, e.to); e.was = e.off - centre(P, e, e.n); }
      }
    }
    if (e.pend != null) e.sigT += dt;
    // a lane that ends: what is left of it is as good as a wall, until he is let in
    if (e.to == null && e.n > 0) { let d = 0; const far = Math.min(160, e.v * 4 + 40); while (d < far) { const q = at(course, e.m + e.lane * d); if (!q || q.w[e.n] < 2.2) break; d += 8; } if (d < far) a = Math.min(a, idm(e.v, v0, Math.max(0.6, d), Math.min(e.v, 5), 0.6)); }
    // and one signalling to come in from a lane that ends is let in
    for (const o of live) if (o.pend === e.n && o.forced && o.lane === e.lane && o.n !== e.n && !o.wreck) { const g = (o.m - e.m) * e.lane - FLOW.len; if (g > 0.5 && g < 45) a = Math.min(a, Math.max(-1.8, idm(e.v, v0, g, o.v, 0.7))); }
    // ---- where in the road ----
    let aim = own;
    if (e.to != null) {
      e.k = Math.min(1, e.k + (dt / e.took) * clamp(e.v / 7, 0.25, 1)); e.goal = centre(P, e, e.to); const there = round(e, e.goal, live, players, holds); a = Math.min(a, Math.max(-5, idm(e.v, v0, there.f.gap, there.f.v, e.T * 0.7)));
      const b = there.b, close = b.you && (b.gap < 1 ? b.gap > -9 : b.v > e.v && b.gap / (b.v - e.v) < FLOW.balk) || there.f.who && there.f.gap < -0.5;
      if (e.k < 0.4 && close && !e.back) { e.back = true; } // (someone is there after all)
      if (e.back) { e.k = Math.max(0, e.k - (2.4 * dt) / e.took); if (e.k <= 0) { e.to = null; e.back = false; e.sig = 0; e.cool = rnd(3, 6); } }
      if (e.to != null) { aim = mix(centre(P, e, e.from) + e.was, e.goal + e.bias, ease(e.k)); if (e.k >= 1) { e.n = e.to; e.to = null; e.sig = 0; e.cool = rnd(...FLOW.cool); } else e.n = e.k > 0.5 ? e.to : e.from; }
    }
    // (a little room for one going by between the lanes)
    let shy = 0; for (const Q of players) { const d = (Q.m - e.m) * e.lane, y = Q.lat - e.off; if (d > -13 && d < 8 && Math.abs(y) < 2.7) shy -= Math.sign(y || 1) * (2.7 - Math.abs(y)) * 0.55; }
    aim += clamp(shy, -0.5, 0.5); if (P.split) { const s = e.lane; aim = s * clamp(s * aim, P.mid + 1.15, P.half - 1.15); }
    const most = Math.min(0.12 + 0.45 * e.v, e.to != null ? 1.6 : 0.8), /* (nobody goes sideways standing still) */ was = e.off; e.off += clamp(aim - e.off, -most * dt, most * dt); const dr = dt > 0 ? (e.off - was) / dt : 0; e.drift += (dr - e.drift) * Math.min(1, dt / 0.25);
    return clamp(a, -8, 2.2);
  }

  // ---- where they come from ----
  const next = () => (Math.random() < 0.55 ? rnd(0.25, 0.6) : rnd(1.1, 2.4)); // (in strings, with room between)
  const wait = new Map();
  const free = (live, s, m, P, n, gap) => !live.some((o) => o.lane === s && !(Math.abs(o.m - m) > gap) && Math.abs((o.lat ?? o.off) - s * P.lanes[n]) < 2.2);
  function put(course, live, s, n, m, make) { const P = at(course, m); if (!P || !open(P, n) || P.t < 0.6) return false; const v = like(n, P.kind); if (!free(live, s, m, P, n, 16 + v * 0.35)) return false; const e = make(s, n, m, v); if (!e) return false; e.vw = v; e.on = P.kind; join(course, e, n); e.off = s * P.lanes[n] + e.bias; e.lat = e.off; e.v = v * rnd(0.9, 1); return true; }
  const rho = (want) => want / (((FLOW.ahead + FLOW.behind) / 1000) * 6) / 1000; // cars a metre a lane
  function feed(dt, course, P, live, want, make) {
    const D = rho(want); for (const fore of [1, -1]) { const o = P.dir * fore, m = P.m + o * (fore > 0 ? FLOW.ahead : FLOW.behind), Q = at(course, m); if (!Q) continue;
      for (const s of [1, -1]) for (let n = 0; n < Q.lanes.length; n++) {
        const L = FLOW.speeds[Q.kind][n], V = (s * (L[0] + L[1])) / 7.2, r = (P.vm - V) * o; if (r <= 0) continue; const key = `${P.id ?? 0} ${fore} ${s} ${n}`; let q = wait.get(key); if (!q) wait.set(key, (q = { k: 0, to: next() * Math.random() })); q.k += D * r * dt;
        if (q.k >= q.to) { if (live.filter((e) => e.n !== undefined && Math.abs(e.m - P.m) < 700).length >= want * 1.35) { q.k = q.to; continue; } if (put(course, live, s, n, m + rnd(-4, 4), make)) { q.k = 0; q.to = next(); } else q.k = q.to; } } }
  }
  function fill(course, P, live, want, make) { const D = rho(want); for (const s of [1, -1]) for (let n = 0; n < 3; n++) for (let d = -FLOW.behind + (next() * Math.random()) / D; d < FLOW.ahead; d += next() / D) if (Math.abs(d) > 45) put(course, live, s, n, P.m + P.dir * d, make); }
  // One that takes the way out before the road narrows, seen by nobody.
  const gone = (course, e, players) => { if (e.n === undefined || !e.exit || e.wreck) return false; const P = at(course, e.m); return !!P && left(P, e) < 320 && players.every((Q) => Math.abs(Q.m - e.m) > 330); };
  // One that has come off a wide road, close behind others of its kind: what keeps it off them.
  const mind = (e, live, players, holds) => { const f = round(e, e.off, live, players, holds).f; return idm(e.v, e.cruise, f.gap, f.v, e.T); };
  return { at, join, leave, mind, step, feed, fill, gone, open, get size() { return known.size; } };
}
