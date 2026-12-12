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
import { createNet, MAX_PLAYERS } from './net.js';
import { racer, trackRacer, judge } from '../race/race.js';
import { createDriftScore } from '../driving/drift.js';

const SEND_HZ = 20, DELAY = 0.11; // s the other cars are shown behind: two updates' worth, smooth through a late one
const GRID_M = 30, ROW_M = 10, LANE = 2.2;
const HOLD = { throttle: 0, brake: 0, steer: 0, handbrake: 1, direct: true };
// Drift races: points for each second in the lead, and for leading at the flag.
const LEAD_RATE = 60, LEAD_BONUS = 1500;
const BEST_KEY = 'touge101-drift-best';
const INVITE_WAIT = 8; // s after the latest join before an invited race goes to the grid
const HOST = 1;

export function createMultiplayer(ctx) {
  const ui = ctx.ui; // { status(text), connected(info), closed(reason), toast(text), countdown(n|'GO'|null), result(r), badge(b), penalty(p) }
  let net = null, sendT = 0, now = 0, me = 0, code = '', autoT = null;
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
  const sendOthers = (msg, except) => { for (const [peer, id] of slotOf) if (id !== except) net.send(msg, peer); };

  function link() {
    rivals.clear(); infos.clear(); slotOf.clear(); wanted.clear();
    net = createNet({
      onStatus: (t) => ui.status(t),
      onOpen: (role) => {
        // A guest says who it is; the host answers with its road, where to start, who's here.
        if (role === 'guest') net.send({ t: 'hello', ...myInfo() });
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
      },
    });
  }
  function left(id) {
    const name = nameOf(id);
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
        let id = 2;
        while ([...slotOf.values()].includes(id)) id++;
        if (id > MAX_PLAYERS) break;
        const info = { car: m.car, name: m.name, carName: m.carName, config: m.config, mass: m.mass, yawInertia: m.yawInertia };
        slotOf.set(from, id); infos.set(id, info);
        const players = [{ id: HOST, ...myInfo() }, ...[...infos].filter(([k]) => k !== id).map(([k, v]) => ({ id: k, ...v }))];
        net.send({ t: 'welcome', you: id, code, seed: ctx.seed(), at: ctx.metres() - 4 - 8 * (id - 1), lane: id % 2 ? LANE : -LANE, invite, players }, from);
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
        me = m.you; code = m.code ?? code;
        ctx.buildRoad(m.seed);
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
        if (net.role === 'host') sendOthers({ ...m, id: src }, src); // pass it on
        else if (m.cl && src === HOST) ctx.climate?.adopt(m.cl);
        const r = rivals.get(src);
        if (r) { r.buf.push({ ...m, at: now }); if (r.buf.length > 30) r.buf.shift(); }
        break;
      }
      case 'race': beginRace(m.minutes, m.kind, m.seed, m.grid); break;
      case 'result': if (race) finishRace(m); break;
      case 'hit': if (net.role === 'host' && src != null && rivals.has(m.with)) steward(src, m.with, m.v); break;
      case 'pen': if (race) penalise(m.who, m.metres, m.how); break;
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
    rivals.set(id, { id, car, state, body, buf: [], name: info.name, metres: 0, dp: 0, voice: ctx.audio?.voice(), seen: false });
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
  function showRival(rival, dt) {
    const b = rival.buf;
    if (!b.length) return;
    // The two updates either side of (now − DELAY), by when they arrived.
    const at = now - DELAY;
    let i = b.findIndex((s) => s.at > at);
    if (i === -1) i = b.length; // none newer: hold the last
    const s0 = b[Math.max(0, i - 1)], s1 = b[Math.min(b.length - 1, i)];
    const t = s1 === s0 ? 0 : THREE.MathUtils.clamp((at - s0.at) / (s1.at - s0.at), 0, 1);
    while (b.length > 2 && b[1].at < at) b.shift(); // (keep one older than the shown time)
    const c = rival.car, st = rival.state;
    c.position.set(lerp(s0.p[0], s1.p[0], t), lerp(s0.p[1], s1.p[1], t), lerp(s0.p[2], s1.p[2], t));
    c.rotation.set(lerp(s0.r[0], s1.r[0], t), lerpA(s0.r[1], s1.r[1], t), lerp(s0.r[2], s1.r[2], t));
    c.userData.wheels.forEach((w, k) => { w.rotation.x = lerpA(s0.w[k] ?? 0, s1.w[k] ?? 0, t); });
    c.userData.frontPivots.forEach((p, k) => { p.rotation.y = lerp(s0.st[k] ?? 0, s1.st[k] ?? 0, t); });
    if (rival.body && s1.b) {
      rival.body.rotation.x = lerp(s0.b[0], s1.b[0], t);
      rival.body.rotation.z = lerp(s0.b[1], s1.b[1], t);
      rival.body.position.y = lerp(s0.b[2], s1.b[2], t);
    }
    st.heading = c.rotation.y;
    st.vel.set(lerp(s0.v[0], s1.v[0], t), lerp(s0.v[1], s1.v[1], t));
    st.yaw = s1.yw;
    st.rpm = s1.rpm; st.gear = s1.g; st.redline = s1.rl; st.input.throttle = s1.th;
    st.marks = s1.mk; st.braking = s1.br;
    rival.metres = lerp(s0.m, s1.m, t);
    if (s1.dp != null) rival.dp = s1.dp;
    ctx.setBrakeLights(c, st.braking, dt);
    if (!rival.seen) { rival.seen = true; ui.toast(`${rival.name.toUpperCase()} IS ON THE ROAD`); }
  }
  function send() {
    const car = ctx.driveCar, s = ctx.driver.state, body = car.userData.parts?.body;
    const r3 = (x) => Math.round(x * 1000) / 1000;
    net.send({
      t: 's', id: net.role === 'host' ? HOST : undefined,
      p: [r3(car.position.x), r3(car.position.y), r3(car.position.z)],
      r: [r3(car.rotation.x), r3(car.rotation.y), r3(car.rotation.z)],
      v: [r3(s.vel.x), r3(s.vel.y)], yw: r3(s.yaw),
      w: car.userData.wheels.map((w) => r3(w.rotation.x)),
      st: car.userData.frontPivots.map((p) => r3(p.rotation.y)),
      b: body ? [r3(body.rotation.x), r3(body.rotation.z), r3(body.position.y)] : null,
      rpm: Math.round(s.rpm), g: s.gear, rl: s.redline ?? 8400, th: r3(s.input?.throttle ?? 0),
      mk: (s.marks ?? []).map(r3), br: r3(s.braking ?? 0),
      m: Math.round(ctx.metres() * 10) / 10,
      dp: race?.score ? race.score.total : undefined, // drift race: banked drift points
      cl: net.role === 'host' ? ctx.climate?.snapshot() : undefined, // the host's time and weather: one sky for all
    });
  }
  const nearest = () => { // the other car closest to ours
    let best = null, bd = Infinity;
    for (const r of rivals.values()) { const d = r.car.position.distanceToSquared(ctx.driveCar.position); if (r.seen && d < bd) { bd = d; best = r; } }
    return best;
  };

  // ---- racing ----
  // Where a car is in the race: down the road, less its penalties.
  const metresOf = (id) => (id === me ? ctx.metres() : rivals.get(id)?.metres ?? 0);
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
    // Everyone's names, P1 first (you included).
    get names() { return [me, ...rivals.keys()].sort((a, b) => a - b).map((id) => `P${id} ${id === me ? 'YOU' : nameOf(id)}`); },
    // The nearest other car's player number.
    get rivalNo() { return nearest()?.id ?? [...rivals.keys()][0] ?? 0; },
    // Free roam: a rolling start beside the nearest other car, at its speed and heading
    // (where it really is: it's shown DELAY behind).
    catchUp() {
      const rival = nearest();
      if (!rival || race) return false;
      const st = rival.state, ahead = DELAY + 0.05;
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
      now += dt;
      api.lastHit = 0;
      let hit = 0;
      if (net) {
        if (net.connected && ctx.driveCar && (sendT += dt) >= 1 / SEND_HZ) { sendT = 0; send(); }
        if (!rivals.size && !race) { ui.badge(null); return; }
        const cam = ctx.camera(), right = new THREE.Vector3().crossVectors(cam.getWorldDirection(new THREE.Vector3()), cam.up).normalize();
        const running = race?.phase === 'run';
        if (running) { // the stewards' view: where every car is and how it's moving
          for (const [id, A] of race.racers) {
            const c = id === me ? ctx.driveCar.position : rivals.get(id)?.car.position;
            if (!c) continue;
            A.metres = metresOf(id); A.lateral = ctx.lateral(c.x, c.z, A.metres);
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
        ui.badge(r ? { mode: 'roam', gap: ctx.metres() - r.metres, rival: r.name, n: rivals.size + 1 } : null);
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
          // The flag: a drift in progress still counts. The host waits a moment for the
          // guests' last points to arrive before it calls the result.
          if (race.score) ui.drift?.event(race.score.bank());
          race.phase = 'flag'; race.flagT = race.solo ? 0 : 0.7;
          ui.countdown('FINISH');
          setTimeout(() => ui.countdown(null), 1400);
        }
      } else if (race.phase === 'flag' && (race.flagT -= dt) <= 0) {
        if (race.solo) finishRace({ kind: 'drift', me: driftLine(race.score.total, 0, 0) });
        else if (net.role === 'host') {
          const leader = ranks.length > 1 && ranks[0].pos > ranks[1].pos ? ranks[0].id : null; // (level at the flag: no bonus)
          let rows;
          if (race.kind === 'drift') {
            rows = race.ids.map((id) => ({ id, name: realName(id), line: driftLine(dpOf(id), race.lead.get(id) ?? 0, id === leader ? LEAD_BONUS : 0) }))
              .sort((a, b) => b.line.total - a.line.total);
          } else rows = ranks.map(({ id, pos }) => ({ id, name: realName(id), value: pos - GRID_M, pen: race.pen.get(id)?.m ?? 0 }));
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
