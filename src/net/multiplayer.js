// Up to six players on one road (net.js links them by a room code, every guest to the host).
//
// The host's road: a guest rebuilds it from the host's seed and starts behind the host.
// Each player drives its own car and sends where it is 20 times a second (position, tilt,
// wheels, body roll, revs) to the host, which passes it on to the other guests. Each screen
// shows the other cars a moment behind real time, eased between updates, with their own
// sound, tyre wake and shadow, and solid: each side pushes its own car off the others
// (race/race.js carContact), so a touch is felt by both.
// Players are numbered P1 (the host) to P6; the number is a player's id on the wire.
// The room's invite is free roam (drive the same road together; the host can still call a
// race any time) or a race (it starts a few seconds after the latest player is in).
// A race: every car to a two-wide grid, a countdown, a timed race, the host's verdict at the
// flag (distance down the road). Contact while racing is judged by the host with the solo
// races' stewards (race/race.js judge), for every pair of cars: the attacker who causes it
// loses distance, shown to everyone as a penalty pop-up.
//
// A race is 'grip' (distance down the road decides it) or 'drift': on a twistier road
// (world.js style 'drift'), scored on drift points (drift.js) plus points for every
// second in the lead and a bonus for leading at the flag. The solo drift run is the
// same race with nobody else: your score against your best.
//
//   const mp = createMultiplayer(ctx);   // ctx: see index.html
//   mp.host({ mode: 'roam' | 'race' | 'drift', minutes }) / mp.join(code) / mp.leave()
//   mp.startRace(minutes, kind)   (host)      mp.soloDrift(minutes)   (alone)
//   mp.input(dt)    // an input that overrides the keys (grid, countdown, after the flag), or null
//   mp.update(dt)   // every frame while driving

import * as THREE from 'three';
import { createNet, MAX_PLAYERS, BUILD } from './net.js';
import { racer, trackRacer, judge } from '../race/race.js';
import { createDriftScore } from '../driving/drift.js';

const OTHER_BUILD = 'DIFFERENT VERSIONS · BOTH RELOAD THE PAGE'; // (net.js BUILD)
const SEND_HZ = 20;
// The other cars are shown a little in the past, on their sender's own clock (each update
// carries when it was sent), so a late or bunched update doesn't jerk them about. The
// delay adapts to how unevenly a car's updates arrive: 1.5 send intervals, plus the
// jitter, within DELAY_MIN … DELAY_MAX. Past the newest update a car is carried on along
// its velocity for up to EXTRAP s, then held; what it's shown at chases where it should
// be (SMOOTH s), so a correction slides in rather than snaps (unless it's > SNAP m off).
const DELAY_MIN = 0.09, DELAY_MAX = 0.35, EXTRAP = 0.25, SMOOTH = 0.07, SNAP = 6;
const clock = () => performance.now() / 1000; // (real time: the frame clock stops on a long frame)
const GRID_M = 30, ROW_M = 10, LANE = 2.2;
const HOLD = { throttle: 0, brake: 0, steer: 0, handbrake: 1, direct: true };
// Drift races: points for each second in the lead, and for leading at the flag.
const LEAD_RATE = 60, LEAD_BONUS = 1500;
const BEST_KEY = 'touge101-drift-best';
const INVITE_WAIT = 8; // s after the latest join before an invited race goes to the grid
const FIN_WAIT = 3; // s the host waits at the flag for everyone's finish report
const HOST = 1;

export function createMultiplayer(ctx) {
  const ui = ctx.ui; // { status(text), connected(info), closed(reason), toast(text), countdown(n|'GO'|null), result(r), badge(b), penalty(p) }
  let net = null, sendT = 0, tripT = 0, skyN = 0, me = 0, code = '', autoT = null;
  const rivals = new Map(); // player no → { car, state, body, buf, name, metres, dp, voice, seen }
  const infos = new Map();  // (host) player no → what it said in hello (for the ones who join later)
  const slotOf = new Map(); // (host) peer id → player no
  const wanted = new Set(); // player nos whose car should be on the road (a car still loading may have left)
  // race: { phase: 'count' | 'run' | 'flag' | 'done', t, minutes, count, kind, ids, grid, … }
  let race = null;
  let invite = { mode: 'roam', minutes: 3 };

  const myInfo = () => {
    const car = ctx.driveCar, s = ctx.driver.state;
    const carName = car.userData.model?.name ?? car.name;
    return { car: car.name, name: ctx.driverName?.() || carName, carName, config: ctx.config(), mass: s.mass, yawInertia: s.yawInertia };
  };
  const nameOf = (id) => (id === me ? 'YOU' : rivals.get(id)?.name ?? infos.get(id)?.name ?? `P${id}`);
  const realName = (id) => (id === me ? myInfo().name : nameOf(id)); // (for what's sent: 'YOU' is only you)
  // (host) To every guest but `except` (a player no).
  const sendOthers = (msg, except, fast = false) => { for (const [peer, id] of slotOf) if (id !== except) (fast ? net.sendFast(msg, peer) : net.send(msg, peer)); };

  function link() {
    rivals.clear(); infos.clear(); slotOf.clear(); wanted.clear();
    net = createNet({
      onStatus: (t) => ui.status(t),
      onOpen: (role) => {
        // A guest says who it is; the host answers with its road, where to start, who's here.
        if (role === 'guest') net.send({ t: 'hello', build: BUILD, ...myInfo() });
      },
      onMessage: receive,
      onLeft: (peer) => { // (host) a guest is gone
        const id = slotOf.get(peer);
        if (id == null) return;
        slotOf.delete(peer); infos.delete(id);
        sendOthers({ t: 'left', id });
        left(id);
      },
      onClose: (reason) => {
        for (const id of [...rivals.keys()]) dropRival(id);
        wanted.clear(); clearTimeout(autoT);
        race = null; ui.countdown(null); net = null; me = 0; code = ''; ui.closed(reason);
        ctx.climate?.adopt(null); // (our own sky again)
        ctx.traffic?.link(null); // (and our own traffic)
      },
    });
  }
  function left(id) {
    const name = nameOf(id);
    // Gone mid-race: kept for the result card as a DNF, where it was last heard.
    if (race?.ids.includes(id) && race.phase !== 'done') race.dnf.set(id, { name: realName(id), m: metresOf(id), dp: dpOf(id) });
    dropRival(id);
    if (race) race.ids = race.ids.filter((x) => x !== id);
    ui.toast(`${name.toUpperCase()} LEFT`);
    ui.roster?.();
  }

  async function receive(m, from) {
    const src = net.role === 'host' ? slotOf.get(from) : m.id ?? HOST; // who it's about
    switch (m.t) {
      case 'hello': { // (host) a guest is in: give it a number, the road, a spot, who's here
        if (slotOf.has(from)) break;
        if (m.build !== BUILD) { net.send({ t: 'build', build: BUILD }, from); net.drop(from); ui.toast(`${String(m.name ?? 'A PLAYER').toUpperCase()} HAS ANOTHER VERSION · BOTH RELOAD THE PAGE`); break; }
        let id = 2;
        while ([...slotOf.values()].includes(id)) id++;
        if (id > MAX_PLAYERS) break;
        const info = { car: m.car, name: m.name, carName: m.carName, config: m.config, mass: m.mass, yawInertia: m.yawInertia };
        slotOf.set(from, id); infos.set(id, info);
        const players = [{ id: HOST, ...myInfo() }, ...[...infos].filter(([k]) => k !== id).map(([k, v]) => ({ id: k, ...v }))];
        net.send({ t: 'welcome', build: BUILD, you: id, code, seed: ctx.seed(), past: ctx.past?.() ?? [], at: ctx.metres() - 4 - 8 * (id - 1), lane: id % 2 ? LANE : -LANE, invite, players, sky: ctx.climate?.snapshot() }, from);
        sendOthers({ t: 'join', id, ...info }, id);
        const first = rivals.size === 0 && wanted.size === 0;
        await makeRival(id, info);
        if (first) ui.connected({ role: 'host', rival: info.name, invite });
        else { ui.toast(`${info.name.toUpperCase()} JOINED · ${rivals.size + 1}/${MAX_PLAYERS}`); ui.roster?.(); }
        // A race invite: to the grid a little after the latest player is in (time for more).
        if (invite.mode !== 'roam' && !race) {
          clearTimeout(autoT);
          autoT = setTimeout(() => { if (net?.connected && rivals.size && !race) api.startRace(invite.minutes, invite.mode === 'drift' ? 'drift' : 'grip'); }, INVITE_WAIT * 1000);
          if (!first) ui.toast(`GRID IN ${INVITE_WAIT} S · ${rivals.size + 1}/${MAX_PLAYERS} IN`);
        }
        break;
      }
      case 'welcome': { // (guest) take the host's road, start a little behind the others
        if (m.build !== BUILD) { net.quit(OTHER_BUILD); break; } // (a host with an older copy, which doesn't ask)
        me = m.you; code = m.code ?? code;
        ctx.buildRoad(m.seed, 'coast', m.past, m.at); // (what the host's road has forgotten, so that it's the same road: world.js)
        if (m.sky) ctx.climate?.adopt(m.sky); // (the host's sky from the first frame)
        ctx.place(m.at, m.lane ?? -LANE);
        invite = m.invite ?? { mode: 'roam', minutes: 3 };
        await Promise.all(m.players.map((p) => makeRival(p.id, p)));
        ui.connected({ role: 'guest', rival: m.players.map((p) => p.name).join(' · '), invite });
        break;
      }
      case 'join': if (net.role === 'guest') { await makeRival(m.id, m); ui.toast(`${m.name.toUpperCase()} JOINED · ${rivals.size + 1}/${MAX_PLAYERS}`); ui.roster?.(); } break;
      case 'left': if (net.role === 'guest') left(m.id); break;
      case 's': {
        if (src == null) break;
        if (net.role === 'host') sendOthers({ ...m, id: src }, src, true); // pass it on (its ts too: their clock, not ours)
        else if (m.cl && src === HOST) ctx.climate?.adopt(m.cl);
        const r = rivals.get(src);
        if (r) take(r, m);
        break;
      }
      case 'race': beginRace(m.minutes, m.kind, m.seed, m.grid); break;
      case 'result': if (race) finishRace(m); break;
      case 'tr': if (net.role === 'guest') ctx.traffic?.take(m); break; // (the host's traffic, round us)
      case 'th': if (net.role === 'host') ctx.traffic?.applyHit(m); break; // (a guest knocked one of it)
      case 'fin': if (net.role === 'host' && race && src != null) race.fins.set(src, { m: m.m, dp: m.dp }); break;
      case 'hit': if (net.role === 'host' && src != null && rivals.has(m.with)) steward(src, m.with, m.v); break;
      case 'pen': if (race) penalise(m.who, m.metres, m.how); break;
      case 'build': net.quit(OTHER_BUILD); break; // (the host's copy of the game is another one)
      case 'full': ui.status(`that room is full (${MAX_PLAYERS} players)`); break;
      case 'bye': break;
    }
  }

  // ---- the other cars ----
  async function makeRival(id, info) {
    wanted.add(id);
    const car = await ctx.loadCar(info.car, info.config);
    if (!wanted.has(id) || !net) return; // gone while it loaded
    dropRival(id); wanted.add(id);
    car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    car.rotation.order = 'YXZ';
    ctx.carsGroup().add(car);
    const state = { // what the sound, wake and contact read off a car
      heading: 0, vel: new THREE.Vector2(), yaw: 0, mass: info.mass || 1550, yawInertia: info.yawInertia || 2200,
      rpm: 900, redline: 8400, gear: 0, input: { throttle: 0 }, marks: [0, 0, 0, 0], surfaces: [], braking: 0,
    };
    car.userData.driver = { state }; // (index.html lays its tyre wake from this)
    car.userData.nameTag = info.name; // (and floats the driver's name over it)
    const body = car.userData.parts?.body ?? null;
    rivals.set(id, { id, car, state, body, buf: [], name: info.name, metres: 0, dp: 0, voice: ctx.audio?.voice(), seen: false, off: null, jit: 0, delay: DELAY_MIN, shown: null, extrap: 0, err: 0 });
    window.__otherCars = [...rivals.values()].map((r) => r.car);
  }
  function dropRival(id) {
    wanted.delete(id);
    const r = rivals.get(id);
    if (!r) return;
    r.car.parent?.remove(r.car);
    r.voice?.update?.(0.1, { rpm: 0, input: {} }, { gain: 0 });
    r.voice?.dispose?.();
    rivals.delete(id);
    window.__otherCars = [...rivals.values()].map((x) => x.car);
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpA = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  // An update in: onto its car's timeline, by when it was sent. Its clock is learnt from
  // the gap between sending and arriving: the smallest gap seen is the fastest way
  // through (taken at once), creeping up slowly in case the clocks drift; how far an
  // update lands past that is its jitter.
  function take(r, m) {
    const at = clock(), ts = m.ts != null ? m.ts / 1000 : at; // (an older game sends no ts)
    const last = r.buf[r.buf.length - 1];
    if (last && ts <= last.ts) return; // late, or a repeat: already past it
    const gap = at - ts;
    r.off = r.off == null || gap < r.off ? gap : r.off + (gap - r.off) * 0.002;
    r.jit += (gap - r.off - r.jit) * 0.1;
    r.buf.push({ ...m, ts });
    if (r.buf.length > 40) r.buf.shift();
  }
  // Where a car is at time t on its sender's clock: between the two updates either side
  // (a Hermite curve through both, leaving and arriving at their velocities), or past the
  // newest, carried on along its velocity and turning at its yaw rate for EXTRAP s.
  const herm = (p0, v0, p1, v1, T, u) => {
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * T * v0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * T * v1;
  };
  function showRival(rival, dt) {
    const b = rival.buf;
    if (!b.length) return;
    const want = THREE.MathUtils.clamp(1.5 / SEND_HZ + 2.5 * rival.jit + 0.01, DELAY_MIN, DELAY_MAX);
    rival.delay += (want - rival.delay) * Math.min(1, dt * 0.5); // (eases, no time jumps)
    const t = clock() - rival.off - rival.delay;
    while (b.length > 2 && b[1].ts <= t) b.shift(); // (keep one at or before t)
    const c = rival.car, st = rival.state;
    let s0 = b[0], s1 = b[1] ?? b[0], u = 0, x, y, z, ry;
    rival.extrap = 0;
    if (t >= s1.ts) { // past the newest: on along its velocity
      s0 = s1;
      const e = Math.min(t - s1.ts, EXTRAP);
      rival.extrap = t - s1.ts;
      x = s1.p[0] + s1.v[0] * e; y = s1.p[1]; z = s1.p[2] + s1.v[1] * e; ry = s1.r[1] + (s1.yw ?? 0) * e;
    } else if (t <= s0.ts) { x = s0.p[0]; y = s0.p[1]; z = s0.p[2]; ry = s0.r[1]; s1 = s0; }
    else {
      const T = s1.ts - s0.ts;
      u = (t - s0.ts) / T;
      x = herm(s0.p[0], s0.v[0], s1.p[0], s1.v[0], T, u);
      z = herm(s0.p[2], s0.v[1], s1.p[2], s1.v[1], T, u);
      y = lerp(s0.p[1], s1.p[1], u);
      ry = lerpA(s0.r[1], s1.r[1], u);
    }
    // What's shown chases that: carried on at the car's own speed, the gap closed over
    // SMOOTH s (frame-rate independent); a big gap (a reset, a teleport) is jumped.
    const vx = lerp(s0.v[0], s1.v[0], u), vz = lerp(s0.v[1], s1.v[1], u);
    const sh = rival.shown;
    if (!sh || Math.hypot(x - sh.x, z - sh.z) > SNAP) rival.shown = { x, y, z, ry };
    else {
      const k = 1 - Math.exp(-dt / SMOOTH);
      sh.x += vx * dt; sh.z += vz * dt;
      sh.x += (x - sh.x) * k; sh.y += (y - sh.y) * k; sh.z += (z - sh.z) * k;
      sh.ry = lerpA(sh.ry, ry, k);
      rival.err = Math.hypot(x - sh.x, z - sh.z);
    }
    const p = rival.shown;
    c.position.set(p.x, p.y, p.z);
    c.rotation.set(lerp(s0.r[0], s1.r[0], u), p.ry, lerp(s0.r[2], s1.r[2], u));
    // (50 ms apart, a fast wheel has gone round more than once: how many times, from the car's own speed)
    { const T = s1.ts - s0.ts, go = s1.v[0] * Math.sin(s1.r[1]) + s1.v[1] * Math.cos(s1.r[1]); c.userData.wheels.forEach((w, k) => {
      const a = s0.w[k] ?? 0, d = lerpA(0, (s1.w[k] ?? 0) - a, 1), R = c.userData.tuning?.wheelBase?.[k]?.radius ?? 0.32, full = T > 0 ? d + Math.PI * 2 * Math.round(((go * T) / R - d) / (Math.PI * 2)) : 0;
      w.rotation.x = a + full * u; w.userData.turn = T > 0 ? (Math.abs(d) < 1e-3 && Math.abs(full) > 1 && s0.w[k] === s1.w[k] ? 0 : full / T) : w.userData.turn ?? 0; }); }
    c.userData.frontPivots.forEach((q, k) => { q.rotation.y = lerp(s0.st[k] ?? 0, s1.st[k] ?? 0, u); });
    if (rival.body && s1.b && s0.b) {
      rival.body.rotation.x = lerp(s0.b[0], s1.b[0], u);
      rival.body.rotation.z = lerp(s0.b[1], s1.b[1], u);
      rival.body.position.y = lerp(s0.b[2], s1.b[2], u);
    }
    st.heading = c.rotation.y;
    st.vel.set(vx, vz);
    st.yaw = s1.yw;
    st.rpm = s1.rpm; st.gear = s1.g; st.redline = s1.rl; st.input.throttle = s1.th;
    st.marks = s1.mk; st.braking = s1.br;
    rival.metres = lerp(s0.m, s1.m, u);
    if (s1.dp != null) rival.dp = s1.dp;
    ctx.setBrakeLights(c, st.braking, dt);
    if (!rival.seen) { rival.seen = true; ui.toast(`${rival.name.toUpperCase()} IS ON THE ROAD`); }
  }
  function send() {
    const car = ctx.driveCar, s = ctx.driver.state, body = car.userData.parts?.body;
    const r3 = (x) => Math.round(x * 1000) / 1000;
    net.sendFast({ // (lost is lost: the next is 50 ms behind)
      t: 's', id: net.role === 'host' ? HOST : undefined, ts: Math.round(performance.now()), // (sent at, ms: smooths it out over there)
      p: [r3(car.position.x), r3(car.position.y), r3(car.position.z)],
      r: [r3(car.rotation.x), r3(car.rotation.y), r3(car.rotation.z)],
      v: [r3(s.vel.x), r3(s.vel.y)], yw: r3(s.yaw),
      w: car.userData.wheels.map((w) => r3((w.userData.spin ?? w.rotation.x) % (Math.PI * 2))), // (its true turn, not the one drawn: wheelspin.js)
      st: car.userData.frontPivots.map((p) => r3(p.rotation.y)),
      b: body ? [r3(body.rotation.x), r3(body.rotation.z), r3(body.position.y)] : null,
      rpm: Math.round(s.rpm), g: s.gear, rl: s.redline ?? 8400, th: r3(s.input?.throttle ?? 0),
      mk: (s.marks ?? []).map(r3), br: r3(s.braking ?? 0),
      m: Math.round(ctx.metres() * 10) / 10,
      dp: race?.score ? race.score.total : undefined, // drift race: banked drift points
      cl: net.role === 'host' && ++skyN % SEND_HZ === 0 ? ctx.climate?.snapshot() : undefined, // the host's sky, once a second: one sky for all
    });
  }
  const nearest = () => { // the other car closest to ours
    let best = null, bd = Infinity;
    for (const r of rivals.values()) { const d = r.car.position.distanceToSquared(ctx.driveCar.position); if (r.seen && d < bd) { bd = d; best = r; } }
    return best;
  };

  // Where another car is NOW (not where it's shown, a moment behind): its newest distance
  // carried on at its pace for as long as that update has been on its way (time since it
  // arrived, plus the one-way trip). What ranks, gaps and the lead go by, so nobody's
  // judged on where they were.
  function liveMetres(r) {
    const b = r.buf, s1 = b[b.length - 1];
    if (!s1 || s1.m == null || r.off == null) return r.metres;
    const s0 = b[Math.max(0, b.length - 4)]; // (pace over ~150 ms: the distances are rounded)
    const pace = s1.ts > s0.ts ? (s1.m - s0.m) / (s1.ts - s0.ts) : 0;
    const age = THREE.MathUtils.clamp(clock() - r.off - s1.ts + (r.owd ?? 0), 0, EXTRAP * 2);
    return s1.m + pace * age;
  }
  // One-way trip to each other car, from the link's measured round trip (every 2 s).
  // shortcut: a car relayed through the host (guest to guest) is taken as one whole round
  // trip of ours (two legs, assumed alike); have the host share its per-guest trips if not.
  function refreshTrips() {
    if (net.role === 'host') for (const [peer, id] of slotOf) net.rtt(peer).then((x) => { const r = rivals.get(id); if (r && x != null) r.owd = x / 2; });
    else net.rtt().then((x) => { if (x != null) for (const r of rivals.values()) r.owd = r.id === HOST ? x / 2 : x; });
  }

  // One road's traffic for everyone (traffic.js): the host drives it round every player and
  // sends each guest the cars near it, 10 times a second; a guest shows those and tells
  // the host when it knocks one.
  const TRAFFIC_HZ = 10;
  let trafficT = 0;
  const trHost = { role: 'host', others: [] };
  const trGuest = { role: 'guest', onHit: (h) => net?.send({ t: 'th', ...h }) };
  function shareTraffic(dt) {
    const tr = ctx.traffic;
    if (!tr) return;
    if (!net.connected) { tr.link(null); return; }
    if (net.role === 'guest') { tr.link(trGuest); return; }
    trHost.others = [...rivals.values()].filter((r) => r.seen).map((r) => ({ id: r.id, car: r.car, state: r.state }));
    tr.link(trHost);
    if ((trafficT -= dt) > 0) return;
    trafficT = 1 / TRAFFIC_HZ;
    const ts = Math.round(performance.now());
    for (const [peer, id] of slotOf) {
      const r = rivals.get(id);
      if (r?.seen) net.sendFast({ t: 'tr', ts, cars: tr.snapshotFor(r.car.position) }, peer);
    }
  }

  // ---- racing ----
  // Where a car is in the race: down the road, less its penalties.
  const metresOf = (id) => (id === me ? ctx.metres() : rivals.has(id) ? liveMetres(rivals.get(id)) : 0);
  const shownMetres = (id) => (id === me ? ctx.metres() : rivals.get(id)?.metres ?? 0); // (where it's drawn: what contact is judged on)
  const posOf = (id) => metresOf(id) - (race?.pen.get(id)?.m ?? 0);
  function beginRace(minutes, kind = 'grip', seed = null, grid = null) {
    if (!grid && net) return;
    const ids = grid ? Object.keys(grid).map(Number) : [me];
    if (!ids.includes(me)) return; // (joined after the grid was called: free roam till the next)
    // A drift race is on the drift road: everyone builds it from the host's seed.
    if (kind === 'drift') ctx.buildRoad(seed ?? ctx.seed(), 'drift');
    const spot = grid ? grid[me] : [GRID_M, 0];
    race = { phase: 'count', t: -3.999, minutes, count: 4, kind, solo: !net, ids, spot,
      score: kind === 'drift' ? createDriftScore() : null, lead: new Map(), flagT: 0,
      dnf: new Map(), // player no → { name, m, dp }: left mid-race
      fins: new Map(), // (host) player no → { m, dp }: where each was when its own clock ran out
      // the stewards' view of every car (judged on the host), and the penalties so far
      R: new Map(), racers: new Map(ids.map((id) => [id, { ...racer(), name: id }])),
      pen: new Map(ids.map((id) => [id, { m: 0, n: 0 }])) };
    ctx.place(spot[0], spot[1]);
    ui.toast(kind === 'drift' ? (net ? 'DRIFT RACE · TO THE GRID' : 'DRIFT RUN · TO THE GRID') : 'TO THE GRID');
    ui.drift?.show(kind === 'drift');
  }
  const endRace = () => { race = null; ui.result(null); ui.drift?.show(false); };
  // A penalty on player `who`: off that car's distance, and a pop-up for everyone.
  function penalise(who, metres, how) {
    const p = race.pen.get(who) ?? { m: 0, n: 0 };
    p.m += metres; p.n++; race.pen.set(who, p);
    const mine = who === me;
    ui.penalty({ mine, who: mine ? 'YOU' : nameOf(who), metres, how, n: p.n });
  }
  // (host) Judge a touch between players a and b, seen here or reported by a guest.
  function steward(a, b, v) {
    if (race?.phase !== 'run' || !race.racers.has(a) || !race.racers.has(b)) return;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!race.R.has(key)) race.R.set(key, { t: 0, contacts: 0, incidents: [] });
    const R = race.R.get(key);
    R.t = race.t;
    const inc = judge(R, race.racers.get(a), race.racers.get(b), v);
    if (!inc?.penalised) return;
    net.send({ t: 'pen', who: inc.fault, metres: inc.metres, how: inc.how });
    penalise(inc.fault, inc.metres, inc.how);
  }
  // Everyone in the race, best first: [{ id, pos }].
  const order = () => race.ids.map((id) => ({ id, pos: posOf(id) })).sort((x, y) => y.pos - x.pos);
  function finishRace(r) {
    race.phase = 'done';
    if (r.kind === 'drift' && race.solo) {
      const best = +(localStorage.getItem(BEST_KEY) || 0), score = r.me.total;
      if (score > best) localStorage.setItem(BEST_KEY, String(score));
      ui.result({ kind: 'drift', solo: true, me: r.me, best, record: score > best });
    } else {
      const rows = r.rows.map((x) => ({ ...x, me: x.id === me, name: x.id === me ? 'YOU' : x.name }));
      ui.result({ kind: r.kind, rows, place: rows.findIndex((x) => x.me) + 1, n: rows.length });
    }
    const held = race;
    setTimeout(() => { if (race === held) endRace(); }, 9000);
  }
  // The drift race's scores: drift points, the lead's points, the flag bonus.
  const driftLine = (drift, lead, bonus) => ({ drift: Math.round(drift), lead: Math.round(lead), bonus, total: Math.round(drift + lead + bonus) });
  const dpOf = (id) => (id === me ? race.score?.total ?? 0 : rivals.get(id)?.dp ?? 0);

  const api = {
    get invite() { return invite; },
    get code() { return code; },
    get players() { return rivals.size + (net ? 1 : 0); },
    // Dev (.claude/skills/multiplayer): how smooth each other car is: shown delay and
    // jitter (ms), updates buffered, how long it's been carried past its newest (ms), and
    // how far what's shown is from where it should be (m).
    netStats() {
      return [...rivals.values()].map((r) => ({ id: r.id, name: r.name, delay: Math.round(r.delay * 1000), jitter: Math.round(r.jit * 1000), buffered: r.buf.length, extrap: Math.round(r.extrap * 1000), err: +r.err.toFixed(2), shownM: +r.metres.toFixed(1), liveM: +liveMetres(r).toFixed(1), owd: Math.round((r.owd ?? 0) * 1000) }));
    },
    // Everyone's names, P1 first (you included).
    get names() { return [me, ...rivals.keys()].sort((a, b) => a - b).map((id) => `P${id} ${id === me ? 'YOU' : nameOf(id)}`); },
    // The nearest other car's player number.
    get rivalNo() { return nearest()?.id ?? [...rivals.keys()][0] ?? 0; },
    // Free roam: a rolling start beside the nearest other car, at its speed and heading
    // (where it really is: it's shown its delay behind).
    catchUp() {
      const rival = nearest();
      if (!rival || race) return false;
      const st = rival.state, ahead = rival.delay + 0.05;
      const pos = { x: rival.car.position.x + st.vel.x * ahead, z: rival.car.position.z + st.vel.y * ahead };
      ctx.rollBeside(pos, st.heading, st.vel);
      ui.toast(`ROLLING · BESIDE P${rival.id}`);
      return true;
    },
    get connected() { return !!net?.connected && rivals.size > 0; },
    get linking() { return !!net; },
    get role() { return net?.role ?? null; },
    get racing() { return !!race; },
    async host(inv) {
      if (inv) invite = { mode: ['race', 'drift'].includes(inv.mode) ? inv.mode : 'roam', minutes: inv.minutes || 3 };
      link(); me = HOST;
      try { code = await net.host(); return code; } catch (e) { net?.leave(); throw e; }
    },
    async join(c) { link(); try { await net.join(c); code = c; } catch (e) { net?.leave(); throw e; } },
    leave() { net?.leave(); },
    startRace(minutes = 3, kind = 'grip') {
      if (net?.role !== 'host' || !rivals.size) return;
      clearTimeout(autoT);
      const seed = kind === 'drift' ? 1 + Math.floor(Math.random() * 99999) : null;
      // A two-wide grid in a random order, rows ROW_M apart.
      const ids = [HOST, ...rivals.keys()].sort(() => Math.random() - 0.5), grid = {};
      ids.forEach((id, i) => { grid[id] = [GRID_M - Math.floor(i / 2) * ROW_M, i % 2 ? -LANE : LANE]; });
      net.send({ t: 'race', minutes, kind, seed, grid });
      beginRace(minutes, kind, seed, grid);
    },
    // Alone: a timed drift run on a fresh drift road.
    soloDrift(minutes = 3) {
      if (net || race) return;
      beginRace(minutes, 'drift', 1 + Math.floor(Math.random() * 99999));
    },
    get kind() { return race?.kind ?? null; },
    // The car was put back on the road by hand (reset): a drift in progress is lost.
    carReset() {
      if (race?.score) ui.drift?.event(race.score.lose('reset'));
    },
    // The keys don't drive: on the grid until the lights, and after the flag.
    input() {
      if (!race) return null;
      if (race.phase === 'count') return HOLD;
      if (race.phase === 'done' || race.phase === 'flag') return Math.abs(ctx.driver.state.speed) > 0.5 ? { throttle: 0, brake: 1, steer: 0, handbrake: 0, direct: true } : HOLD;
      return null;
    },
    update(dt) {
      api.lastHit = 0;
      let hit = 0;
      if (net) {
        if (net.connected && ctx.driveCar && (sendT += dt) >= 1 / SEND_HZ) { sendT = 0; send(); }
        if (net.connected && (tripT -= dt) <= 0) { tripT = 2; refreshTrips(); }
        shareTraffic(dt);
        if (!rivals.size && !race) { ui.badge(null); return; }
        const cam = ctx.camera(), right = new THREE.Vector3().crossVectors(cam.getWorldDirection(new THREE.Vector3()), cam.up).normalize();
        const running = race?.phase === 'run';
        if (running) { // the stewards' view: where every car is and how it's moving
          for (const [id, A] of race.racers) {
            const c = id === me ? ctx.driveCar.position : rivals.get(id)?.car.position;
            if (!c) continue;
            A.metres = shownMetres(id); A.lateral = ctx.lateral(c.x, c.z, A.metres);
            trackRacer(A, race.t, dt);
          }
        }
        for (const rival of rivals.values()) {
          showRival(rival, dt);
          // Its sound, from where it is (quieter with distance, panned to its side).
          if (rival.voice) {
            const d = rival.car.position.clone().sub(cam.position), dist = d.length();
            rival.voice.update(dt, rival.state, { gain: Math.max(0, 1 - dist / 90) ** 1.5, pan: THREE.MathUtils.clamp(d.dot(right) / Math.max(4, dist), -0.8, 0.8) });
          }
          if (!rival.seen) continue;
          // Solid: our car pushed off theirs (they do the same with ours).
          const h = ctx.carContact({ car: ctx.driveCar, driver: ctx.driver }, { car: rival.car, driver: { state: rival.state } });
          hit = Math.max(hit, h);
          if (h > 0.3) {
            ctx.audio?.thud(h, 0);
            // The stewards (host only): who caused it. Each side sees the others a moment
            // late, so a touch may show on one screen only: guests report theirs too.
            if (running) { if (net.role === 'host') steward(me, rival.id, h); else net.send({ t: 'hit', with: rival.id, v: h }); }
          }
        }
        api.lastHit = hit;
      }
      if (!race) {
        const r = nearest();
        ui.badge(r ? { mode: 'roam', gap: ctx.metres() - liveMetres(r), rival: r.name, n: rivals.size + 1 } : null);
        return;
      }
      if (race.solo && net) { endRace(); return; } // (a room opened mid-run: the run's off)

      // Race clock, the drift score, positions, the flag.
      const ranks = race.solo ? [] : order();
      const rank = race.solo || race.phase === 'count' ? 0 : ranks.findIndex((x) => x.id === me) + 1;
      if (race.phase === 'count') {
        ctx.hold(race.spot[0], race.spot[1]);
        race.t += dt;
        const n = Math.ceil(-race.t);
        if (n !== race.count) { race.count = n; ui.countdown(n > 0 ? n : 'GO'); ctx.audio?.beep?.(n > 0 ? 520 : 1040, n > 0 ? 0.16 : 0.45); }
        if (race.t >= 0) { race.phase = 'run'; race.t = 0; setTimeout(() => ui.countdown(null), 900); }
      } else if (race.phase === 'run') {
        race.t += dt;
        if (race.score) {
          for (const e of race.score.update(dt, ctx.driver.state, { contact: hit })) ui.drift?.event(e);
          if (!race.solo && ranks.length > 1 && ranks[0].pos > ranks[1].pos) race.lead.set(ranks[0].id, (race.lead.get(ranks[0].id) ?? 0) + dt * LEAD_RATE);
        }
        if (race.t >= race.minutes * 60) {
          // The flag: a drift in progress still counts. Everyone tells the host where they
          // were when their own clock ran out (each raced the same time from their own GO,
          // so the network's delay doesn't count); the host calls the result when all have,
          // or after FIN_WAIT s on the last it heard.
          if (race.score) ui.drift?.event(race.score.bank());
          if (!race.solo) {
            const fin = { m: ctx.metres(), dp: race.score ? race.score.total : undefined };
            if (net.role === 'host') race.fins.set(me, fin); else net.send({ t: 'fin', ...fin });
          }
          race.phase = 'flag'; race.flagT = race.solo ? 0 : FIN_WAIT;
          ui.countdown('FINISH');
          setTimeout(() => ui.countdown(null), 1400);
        }
      } else if (race.phase === 'flag' && ((race.flagT -= dt) <= 0 || (!race.solo && net.role === 'host' && race.ids.every((id) => race.fins.has(id))))) {
        if (race.solo) finishRace({ kind: 'drift', me: driftLine(race.score.total, 0, 0) });
        else if (net.role === 'host') {
          // At the flag, by everyone's own report (or, missing, the last we heard).
          const fin = (id) => race.fins.get(id);
          const finals = race.ids.map((id) => ({ id, pos: (fin(id)?.m ?? metresOf(id)) - (race.pen.get(id)?.m ?? 0) })).sort((x, y) => y.pos - x.pos);
          const leader = finals.length > 1 && finals[0].pos > finals[1].pos ? finals[0].id : null; // (level at the flag: no bonus)
          let rows;
          if (race.kind === 'drift') {
            rows = race.ids.map((id) => ({ id, name: realName(id), line: driftLine(fin(id)?.dp ?? dpOf(id), race.lead.get(id) ?? 0, id === leader ? LEAD_BONUS : 0) }))
              .sort((a, b) => b.line.total - a.line.total);
          } else rows = finals.map(({ id, pos }) => ({ id, name: realName(id), value: pos - GRID_M, pen: race.pen.get(id)?.m ?? 0 }));
          // Those who left, under everyone who finished (furthest first).
          for (const [id, d] of [...race.dnf].sort((a, b) => b[1].m - a[1].m)) {
            rows.push(race.kind === 'drift' ? { id, name: d.name, dnf: true, line: driftLine(d.dp, 0, 0) } : { id, name: d.name, dnf: true, value: d.m - GRID_M });
          }
          const r = { t: 'result', kind: race.kind, rows };
          net.send(r);
          finishRace(r);
        } else race.flagT = 99; // (a guest waits for the host's result)
      }
      if (race.score) ui.drift?.view(race.score.view());
      const left = Math.max(0, race.minutes * 60 - Math.max(0, race.t));
      // The car to measure against: the one just ahead, or (leading) just behind.
      const i = rank - 1, other = rank ? ranks[i === 0 ? 1 : i - 1] : null;
      const gap = other ? posOf(me) - other.pos : 0;
      const myScore = race.score ? race.score.total + Math.round(race.lead.get(me) ?? 0) : 0;
      const top = race.solo ? null : race.ids.filter((id) => id !== me).map((id) => ({ id, s: dpOf(id) + (race.lead.get(id) ?? 0) })).sort((a, b) => b.s - a.s)[0];
      ui.badge({ mode: race.kind === 'drift' ? 'drift' : 'race', solo: race.solo, rank, n: race.ids.length, time: Math.max(0, race.t), left, gap,
        rival: other ? nameOf(other.id) : top ? nameOf(top.id) : '', scoreRival: top ? nameOf(top.id) : '',
        done: race.phase === 'done', score: myScore, rivalScore: Math.round(top?.s ?? 0), best: +(localStorage.getItem(BEST_KEY) || 0) });
    },
  };
  return api;
}
