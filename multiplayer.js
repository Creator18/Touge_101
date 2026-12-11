// Two players on one road (net.js links them by a room code).
//
// The host's road: the guest rebuilds it from the host's seed and starts beside the host.
// Each side drives its own car and sends where it is 20 times a second (position, tilt,
// wheels, body roll, revs); the other side shows that car a moment behind real time,
// eased between updates, with its own sound, tyre wake and shadow, and solid: each side
// pushes its own car off the other (race/race.js carContact), so a touch is felt by both.
// The room's invite is free roam (drive the same road together; the host can still
// call a race any time) or a race (it starts as soon as the guest is on the road).
// The host can call a race: both cars to the grid, a countdown, a timed race, the host's
// verdict at the flag (distance down the road). Contact while racing is judged by the
// host with the solo races' stewards (race/race.js judge): the attacker who causes it
// loses distance, shown to both as a penalty pop-up.
//
//   const mp = createMultiplayer(ctx);   // ctx: see index.html
//   mp.host({ mode: 'roam' | 'race', minutes }) / mp.join(code) / mp.leave() / mp.startRace(minutes)
//   mp.input(dt)    // an input that overrides the keys (grid, countdown, after the flag), or null
//   mp.update(dt)   // every frame while driving

import * as THREE from 'three';
import { createNet } from './net.js';
import { racer, trackRacer, judge } from './race/race.js';

const SEND_HZ = 20, DELAY = 0.11; // s the other car is shown behind: two updates' worth, smooth through a late one
const GRID_M = 24, LANE = 2.2;
const HOLD = { throttle: 0, brake: 0, steer: 0, handbrake: 1, direct: true };

export function createMultiplayer(ctx) {
  const ui = ctx.ui; // { status(text), connected(info), closed(reason), toast(text), countdown(n|'GO'|null), result(r), badge(b) }
  let net = null, rival = null, sendT = 0, now = 0;
  // race: { phase: 'count' | 'run' | 'done', t, minutes, count, startM }
  let race = null;
  let invite = { mode: 'roam', minutes: 3 };

  const myInfo = () => {
    const car = ctx.driveCar, s = ctx.driver.state;
    const carName = car.userData.model?.name ?? car.name;
    return { car: car.name, name: ctx.driverName?.() || carName, carName, config: ctx.config(), mass: s.mass, yawInertia: s.yawInertia };
  };

  function link() {
    net = createNet({
      onStatus: (t) => ui.status(t),
      onOpen: () => {
        // The guest says who it is; the host answers with its road and where to start.
        if (net.role === 'guest') net.send({ t: 'hello', ...myInfo() });
      },
      onMessage: receive,
      onClose: (reason) => { dropRival(); race = null; ui.countdown(null); net = null; ui.closed(reason); },
    });
  }

  async function receive(m) {
    switch (m.t) {
      case 'hello': { // (host) the guest is in: send the road, put it beside us
        const m0 = ctx.metres();
        net.send({ t: 'welcome', ...myInfo(), seed: ctx.seed(), at: m0 - 12, invite });
        await makeRival(m);
        ui.connected({ role: 'host', rival: rival.name, invite });
        // A race invite: to the grid once their car is down (it loads as ours did).
        if (invite.mode === 'race') setTimeout(() => { if (net?.connected && rival && !race) api.startRace(invite.minutes); }, 1500);
        break;
      }
      case 'welcome': { // (guest) take the host's road, start a little behind it in the other lane
        ctx.buildRoad(m.seed);
        ctx.place(m.at, -LANE);
        invite = m.invite ?? { mode: 'roam', minutes: 3 };
        await makeRival(m);
        ui.connected({ role: 'guest', rival: rival.name, invite });
        break;
      }
      case 's': if (rival) { rival.buf.push({ ...m, at: now }); if (rival.buf.length > 30) rival.buf.shift(); } break;
      case 'race': beginRace(m.minutes, m.lane); break;
      case 'result': if (race) finishRace(m); break;
      case 'hit': if (net.role === 'host' && rival) steward(m.v); break;
      case 'pen': if (race) penalise(m.who, m.metres, m.how); break;
      case 'full': ui.status('that room already has two players'); break;
      case 'bye': break;
    }
  }

  // ---- the other car ----
  async function makeRival(info) {
    dropRival();
    const car = await ctx.loadCar(info.car, info.config);
    car.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    car.rotation.order = 'YXZ';
    ctx.carsGroup().add(car);
    const state = { // what the sound, wake and contact read off a car
      heading: 0, vel: new THREE.Vector2(), yaw: 0, mass: info.mass || 1550, yawInertia: info.yawInertia || 2200,
      rpm: 900, redline: 8400, gear: 0, input: { throttle: 0 }, marks: [0, 0, 0, 0], surfaces: [], braking: 0,
    };
    car.userData.driver = { state }; // (index.html lays its tyre wake from this)
    const body = car.userData.parts?.body ?? null;
    rival = { car, state, body, buf: [], name: info.name, metres: 0, voice: ctx.audio?.voice(), seen: false };
    window.__otherCars = [car];
  }
  function dropRival() {
    if (!rival) return;
    rival.car.parent?.remove(rival.car);
    rival.voice?.update?.(0.1, { rpm: 0, input: {} }, { gain: 0 });
    rival.voice?.dispose?.();
    if (window.__otherCars?.includes(rival.car)) window.__otherCars = [];
    rival = null;
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpA = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  function showRival(dt) {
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
    ctx.setBrakeLights(c, st.braking, dt);
    if (!rival.seen) { rival.seen = true; ui.toast(`${rival.name.toUpperCase()} IS ON THE ROAD`); }
  }
  function send() {
    const car = ctx.driveCar, s = ctx.driver.state, body = car.userData.parts?.body;
    const r3 = (x) => Math.round(x * 1000) / 1000;
    net.send({
      t: 's',
      p: [r3(car.position.x), r3(car.position.y), r3(car.position.z)],
      r: [r3(car.rotation.x), r3(car.rotation.y), r3(car.rotation.z)],
      v: [r3(s.vel.x), r3(s.vel.y)], yw: r3(s.yaw),
      w: car.userData.wheels.map((w) => r3(w.rotation.x)),
      st: car.userData.frontPivots.map((p) => r3(p.rotation.y)),
      b: body ? [r3(body.rotation.x), r3(body.rotation.z), r3(body.position.y)] : null,
      rpm: Math.round(s.rpm), g: s.gear, rl: s.redline ?? 8400, th: r3(s.input?.throttle ?? 0),
      mk: (s.marks ?? []).map(r3), br: r3(s.braking ?? 0),
      m: Math.round(ctx.metres() * 10) / 10,
    });
  }

  // ---- racing ----
  function beginRace(minutes, lane) {
    race = { phase: 'count', t: -3.999, minutes, count: 4, lane,
      // the stewards' view of both cars (judged on the host), and the penalties so far
      R: { t: 0, contacts: 0, incidents: [] }, me: { ...racer(), name: 'me' }, them: { ...racer(), name: 'them' },
      pen: { me: 0, them: 0, nMe: 0, nThem: 0 } };
    ctx.place(GRID_M, lane);
    ui.toast('TO THE GRID');
  }
  // A penalty (`who`: 'host' | 'guest'): off that car's distance, and a pop-up for both.
  function penalise(who, metres, how) {
    const mine = who === net.role;
    if (mine) { race.pen.me += metres; race.pen.nMe++; } else { race.pen.them += metres; race.pen.nThem++; }
    ui.penalty({ mine, who: mine ? 'YOU' : rival?.name ?? 'RIVAL', metres, how, n: mine ? race.pen.nMe : race.pen.nThem });
  }
  // (host) Judge a touch, seen here or reported by the guest.
  function steward(v) {
    if (race?.phase !== 'run') return;
    const inc = judge(race.R, race.me, race.them, v);
    if (!inc?.penalised) return;
    const who = inc.fault === 'me' ? 'host' : 'guest';
    net.send({ t: 'pen', who, metres: inc.metres, how: inc.how });
    penalise(who, inc.metres, inc.how);
  }
  function finishRace(r) {
    race.phase = 'done';
    const mine = net.role === 'host' ? r.host : r.guest, theirs = net.role === 'host' ? r.guest : r.host;
    ui.result({ win: mine > theirs, tie: Math.abs(mine - theirs) < 0.5, mine, theirs, rival: rival?.name ?? 'RIVAL', penMine: race.pen.me, penTheirs: race.pen.them });
    setTimeout(() => { if (race?.phase === 'done') { race = null; ui.result(null); } }, 7000);
  }

  const api = {
    get invite() { return invite; },
    // Player numbers: the host is P1, the guest P2.
    get rivalNo() { return net?.role === 'host' ? 2 : 1; },
    // Free roam: a rolling start beside the other car, at its speed and heading (where it
    // really is: it's shown DELAY behind).
    catchUp() {
      if (!rival || race || !rival.seen) return false;
      const st = rival.state, ahead = DELAY + 0.05;
      const pos = { x: rival.car.position.x + st.vel.x * ahead, z: rival.car.position.z + st.vel.y * ahead };
      ctx.rollBeside(pos, st.heading, st.vel);
      ui.toast(`ROLLING · BESIDE P${this.rivalNo}`);
      return true;
    },
    get connected() { return !!net?.connected && !!rival; },
    get linking() { return !!net; },
    get role() { return net?.role ?? null; },
    get racing() { return !!race; },
    async host(inv) { if (inv) invite = { mode: inv.mode === 'race' ? 'race' : 'roam', minutes: inv.minutes || 3 }; link(); try { return await net.host(); } catch (e) { net?.leave(); throw e; } },
    async join(code) { link(); try { await net.join(code); } catch (e) { net?.leave(); throw e; } },
    leave() { net?.leave(); },
    startRace(minutes = 3) {
      if (net?.role !== 'host' || !rival) return;
      net.send({ t: 'race', minutes, lane: -LANE });
      beginRace(minutes, LANE);
    },
    // The keys don't drive: on the grid until the lights, and after the flag.
    input() {
      if (!race) return null;
      if (race.phase === 'count') return HOLD;
      if (race.phase === 'done') return Math.abs(ctx.driver.state.speed) > 0.5 ? { throttle: 0, brake: 1, steer: 0, handbrake: 0, direct: true } : HOLD;
      return null;
    },
    update(dt) {
      now += dt;
      if (!net) return;
      if (net.connected && ctx.driveCar && (sendT += dt) >= 1 / SEND_HZ) { sendT = 0; send(); }
      if (!rival) return;
      showRival(dt);
      // Its sound, from where it is (quieter with distance, panned to its side).
      if (rival.voice) {
        const cam = ctx.camera(), d = rival.car.position.clone().sub(cam.position);
        const dist = d.length(), right = new THREE.Vector3().crossVectors(cam.getWorldDirection(new THREE.Vector3()), cam.up).normalize();
        rival.voice.update(dt, rival.state, { gain: Math.max(0, 1 - dist / 90) ** 1.5, pan: THREE.MathUtils.clamp(d.dot(right) / Math.max(4, dist), -0.8, 0.8) });
      }
      // Solid: our car pushed off theirs (they do the same with ours).
      const me = { car: ctx.driveCar, driver: ctx.driver }, them = { car: rival.car, driver: { state: rival.state } };
      const hit = ctx.carContact(me, them);
      if (hit > 0.3) ctx.audio?.thud(hit, 0);
      // The stewards (host only): who caused it, and was it the attacker.
      if (race?.phase === 'run') {
        const A = race.me, B = race.them, c = ctx.driveCar.position, o = rival.car.position;
        race.R.t = race.t;
        A.metres = ctx.metres(); A.lateral = ctx.lateral(c.x, c.z, A.metres);
        B.metres = rival.metres; B.lateral = ctx.lateral(o.x, o.z, B.metres);
        trackRacer(A, race.t, dt); trackRacer(B, race.t, dt);
        // Each side sees the other car a moment late, so a touch may show on one screen
        // only (in a rear-ending, the attacker's): the guest reports its touches too.
        if (hit > 0.3) { if (net.role === 'host') steward(hit); else net.send({ t: 'hit', v: hit }); }
      }
      // Race clock, positions, the flag.
      const myM = ctx.metres(), gap = (myM - (race?.pen.me ?? 0)) - (rival.metres - (race?.pen.them ?? 0)); // (less penalties: what counts)
      if (race) {
        if (race.phase === 'count') {
          ctx.hold(GRID_M, race.lane);
          race.t += dt;
          const n = Math.ceil(-race.t);
          if (n !== race.count) { race.count = n; ui.countdown(n > 0 ? n : 'GO'); ctx.audio?.beep?.(n > 0 ? 520 : 1040, n > 0 ? 0.16 : 0.45); }
          if (race.t >= 0) { race.phase = 'run'; race.t = 0; race.startM = myM; setTimeout(() => ui.countdown(null), 900); }
        } else if (race.phase === 'run') {
          race.t += dt;
          if (net.role === 'host' && race.t >= race.minutes * 60) {
            const r = { t: 'result', host: myM - GRID_M - race.pen.me, guest: rival.metres - GRID_M - race.pen.them };
            net.send(r);
            finishRace(r);
          }
        }
        const left = Math.max(0, race.minutes * 60 - Math.max(0, race.t));
        ui.badge({ mode: 'race', rank: race.phase === 'count' ? 0 : gap >= 0 ? 1 : 2, time: Math.max(0, race.t), left, gap, rival: rival.name, done: race.phase === 'done' });
      } else ui.badge({ mode: 'roam', gap, rival: rival.name });
    },
  };
  return api;
}
