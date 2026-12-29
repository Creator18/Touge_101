// Drift scoring and its pop-up, for drift races and the solo drift run.
//
// The score only watches the car: a drift is the physics' own slide (the angle between
// where the car points and where it's going), nothing here changes how the car moves.
//
//   A drift   a slide past START_DEG above MIN_KMH. It scores while it is a drift as
//             drivers and judges mean it: the rear tyres past their grip (spun, sliding
//             sideways, or both), the rear sliding at least about as much as the front
//             (oversteer, or a four-wheel drift; not a front-end plough), and the wheel at
//             or past straight (countersteered, not turned into the slide). Any entry and
//             any way of holding it counts: power, feint, braking, lift-off, clutch kick,
//             momentum. The first ENTRY s need only the rears past grip: turning in, the
//             fronts still lead. A slide with the handbrake held, or in a car whose rear
//             wheels aren't driven (FWD), scores at LESSER of the rate.
//   Points    while it scores: angle × speed, times the multiplier, held as the drift's
//             points until it ends; then banked.
//   Multiplier  builds a step for every BUILD s held in a drift, and a step for linking
//             a new drift within CHAIN s of the last. Out of a drift past CHAIN s, it
//             drops a step, and another every CHAIN s after, back to ×1.
//   Crash     touching a barrier or the other car mid-drift (or spinning round) loses the
//             points held in that drift, and the multiplier goes back to ×1.
//
//   const score = createDriftScore();
//   score.update(dt, driver.state, { contact })  → events [{ type, ... }]
//   score.total / score.live / score.mult / score.view()   score.bank() (at the flag) / score.lose()
//   const hud = createDriftHud();  hud.show(on); hud.update(score.view()); hud.event(e)

import { ransom } from '../ui/menu.js';

const MIN_KMH = 25, START_DEG = 12, END_DEG = 7, END_GRACE = 0.45, SPIN_DEG = 110;
const CHAIN = 2.5, BUILD = 2, MAX_MULT = 9;
const CRASH_DV = 2.2; // m/s a hit on something standing takes off the car before it ends a drift (a tap of the tail on a rail doesn't)
const CRASH_PEN = 0.015; // m pushed out of a barrier that counts as a crash (not a brush of the paint)
const ENTRY = 0.5, COUNTER_TOL = 0.035, NEUTRAL = 0.8, LESSER = 0.5; // s; rad of steer into the slide still let pass; front slip share a four-wheel drift may have over the rear; points rate on the handbrake or FWD

// The physics' own read of the slide (drive.js state). Countersteer is the wheel turned the
// way the car is sliding (steer and sideways speed share a sign: + is left for both).
export function driftQuality(s) {
  return {
    rearOut: s.rearWork > 1,
    oversteer: s.rearAlpha >= NEUTRAL * s.frontAlpha,
    counter: s.steer * Math.sign(s.slip) > -COUNTER_TOL,
    lesser: !!s.input?.handbrake || !s.rearDriven,
  };
}

export function createDriftScore() {
  let total = 0, live = 0, mult = 1, drifting = false, holdT = 0, buildT = 0, chainT = 0, angle = 0, kmh = 0, peak = 0;
  let inT = 0, linkDue = false, chainKept = 0;
  const S = {
    get total() { return total; }, get live() { return live; }, get mult() { return mult; }, get drifting() { return drifting; },
    reset() { total = live = 0; mult = 1; drifting = linkDue = false; holdT = buildT = chainT = 0; },
    // Lose the drift in progress (crashed, or the car put back on the road by hand).
    lose(type = 'crash') {
      if (!drifting) return null;
      const e = { type, lost: Math.round(live) };
      live = 0; drifting = linkDue = false; mult = 1; chainT = 0; buildT = 0;
      return e;
    },
    // Bank the drift in progress (at the flag it counts).
    bank() {
      if (!drifting) return null;
      const e = { type: 'bank', points: Math.round(live), mult, peak: Math.round(peak) };
      // (a slide that never scored isn't a drift: the chain runs on as if it never happened)
      chainT = live > 0 ? CHAIN : chainKept;
      total += Math.round(live); live = 0; drifting = false;
      return e;
    },
    update(dt, s, { contact = 0 } = {}) {
      const ev = [];
      const v = s.vel.length();
      kmh = v * 3.6;
      // The slide: forward speed against sideways; past 90° it's going backwards.
      angle = v > 0.5 ? (Math.atan2(Math.abs(s.slip ?? 0), s.speed ?? v) * 180) / Math.PI : 0;
      const crashed = (s.impact ? s.impact.dv > CRASH_DV : (s.hit ?? 0) > CRASH_PEN) || contact > 0.3;
      if (drifting && (crashed || angle >= SPIN_DEG)) { ev.push(S.lose(crashed ? 'crash' : 'spin')); return ev; }
      const sliding = kmh > MIN_KMH && angle > (drifting ? END_DEG : START_DEG) && angle < SPIN_DEG && !crashed;
      if (sliding) {
        if (!drifting) {
          drifting = true; live = 0; peak = 0; buildT = 0; inT = 0;
          linkDue = chainT > 0; chainKept = chainT; // (linked once it scores)
          if (!linkDue) mult = 1;
          chainT = 0;
        }
        holdT = 0;
        peak = Math.max(peak, angle);
        const q = driftQuality(s);
        inT += dt;
        const scoring = q.rearOut && (inT <= ENTRY || (q.oversteer && q.counter));
        if (scoring) {
          if (linkDue) { linkDue = false; mult = Math.min(MAX_MULT, mult + 1); ev.push({ type: 'link', mult }); }
          live += Math.min(angle, 60) * (kmh / 20) * mult * (q.lesser ? LESSER : 1) * dt;
          if ((buildT += dt) >= BUILD && mult < MAX_MULT) { buildT = 0; mult++; ev.push({ type: 'mult', mult }); }
        }
      } else if (drifting) {
        if ((holdT += dt) > END_GRACE) ev.push(S.bank());
      } else if (chainT > 0 && (chainT -= dt) <= 0) {
        // No new drift in time: the multiplier drops a step (and keeps dropping).
        if (mult > 1) { mult--; ev.push({ type: 'drop', mult }); chainT = mult > 1 ? CHAIN : 0; }
      }
      return ev;
    },
    view: () => ({ total, live: Math.round(live), mult, drifting, angle: drifting ? angle : 0, chain: drifting ? 1 : chainT / CHAIN }),
  };
  return S;
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');

// The pop-up: in the middle of the screen, above the car. A red burst
// with the multiplier, the drift's points counting up beside it, the angle under them;
// between drifts the chain bar runs down under the multiplier. Banked, crashed and
// multiplier-up flashes pop over it.
export function createDriftHud() {
  const root = document.createElement('div');
  root.id = 'drifthud';
  root.hidden = true;
  root.innerHTML = `
    <div class="dh-core">
      <div class="dh-mult"><b>×1</b><i class="dh-chain"><i></i></i></div>
      <div class="dh-live"><small>${ransom('DRIFT!!')}</small><b>0</b><span class="dh-ang"></span></div>
    </div>
    <div class="dh-pops"></div>`;
  document.body.appendChild(root);
  const core = root.querySelector('.dh-core'), multEl = root.querySelector('.dh-mult b'), chainEl = root.querySelector('.dh-chain > i');
  const liveEl = root.querySelector('.dh-live b'), angEl = root.querySelector('.dh-ang'), pops = root.querySelector('.dh-pops');
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  let lastMult = 1;
  function pop(cls, html) {
    const el = document.createElement('div');
    el.className = `dh-pop ${cls}`;
    el.innerHTML = html;
    pops.appendChild(el);
    setTimeout(() => el.remove(), 1600);
    while (pops.children.length > 3) pops.firstChild.remove();
  }
  return {
    show(on) { root.hidden = !on; },
    update(v) {
      const on = v.drifting || v.chain > 0 || v.mult > 1;
      core.classList.toggle('on', on);
      core.classList.toggle('drifting', v.drifting);
      set(multEl, `×${v.mult}`);
      if (v.mult !== lastMult) { multEl.classList.remove('bump'); void multEl.offsetWidth; multEl.classList.add('bump'); lastMult = v.mult; }
      chainEl.style.transform = `scaleX(${Math.max(0, Math.min(1, v.chain)).toFixed(3)})`;
      set(liveEl, v.drifting ? fmt(v.live) : '');
      set(angEl, v.drifting ? `${Math.round(v.angle)}°` : v.mult > 1 ? 'KEEP IT LINKED' : '');
    },
    event(e) {
      if (!e) return;
      if (e.type === 'bank' && e.points > 0) pop('bank', `<b>+${fmt(e.points)}</b>${e.mult > 1 ? `<small>×${e.mult} · ${e.peak}°</small>` : `<small>${e.peak}°</small>`}`);
      else if (e.type === 'crash' || e.type === 'spin' || e.type === 'reset') pop('crash', `<b>${e.type === 'spin' ? 'SPUN!' : e.type === 'reset' ? 'RESET!' : 'CRASH!'}</b>${e.lost > 0 ? `<small>−${fmt(e.lost)} LOST</small>` : ''}`);
      else if (e.type === 'link') pop('link', `<b>LINKED ×${e.mult}</b>`);
      else if (e.type === 'mult') pop('link', `<b>×${e.mult}!</b>`);
      else if (e.type === 'drop') pop('drop', `<b>×${e.mult}</b><small>MULTIPLIER DOWN</small>`);
    },
  };
}
