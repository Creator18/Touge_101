// Points: just for fun, any time you drive (free roam, and in races too, where they
// count for nothing). Two tallies: this RUN (from zero until you stop or crash) and the
// TOTAL of every point ever scored (kept in the browser).
//
//   Driving     1 point a metre at ×1 (above a crawl), times the multiplier.
//   Drifts      each drift's points (drift.js, with its own chain multiplier) when it
//               banks, times the multiplier.
//   Near miss   past another car close, quickly, without touching it: a bonus.
//   Trading paint  a light touch with another car at speed: a bonus (a hard one is a crash).
//   Threading the needle  near misses either side within a second: a bigger bonus, and
//               the multiplier up a step for a while.
//   Beat the train  over a level crossing ahead of a train (railway.js): the closer, the more.
//   Flat out    held above FAST_KMH for FAST_HOLD s: the multiplier up a step for a while
//               (up to three), held as long as you keep it up.
//   Weaving     on a parted road (a freeway, an avenue: item 169): past a car going the same way, at speed, and a chain
//               begins. Each car passed puts points in a pot and the closer it was the more the chain grows; go WEAVE.wait
//               s without a pass, slow down or leave that road and the pot is banked, times the chain. A touch and it's gone.
//   The run ends when the car stops, or crashes (a hit that takes the speed off it).
//
// Like the drift score it only watches the car; nothing here changes how it drives.
//
//   const pts = createPoints();
//   pts.update(dt, { state, car, others, contact, wide }) → events [{ type, ... }]     (wide: on a parted road)
//   pts.end(reason) (a reset)   pts.view()
//   const hud = createPointsHud(); hud.update(pts.view()); hud.event(e); hud.show(on)

import { createDriftScore } from './drift.js';

const KEY = 'touge101-points';
const MIN_KMH = 15, STOP_KMH = 4, STOP_T = 1.2;
const FAST_KMH = 150, FAST_HOLD = 5, FAST_KEEP = 10, FAST_MAX = 3;
const NEEDLE_KEEP = 12, NEEDLE_MAX = 2, NEEDLE_GAP = 1.0;
const NEAR_ALONG = 3, NEAR_MIN = 1.95, NEAR_MAX = 3.3, NEAR_REL = 8, NEAR_KMH = 40, NEAR_AGAIN = 3;
const PAINT_MAX = 3, PAINT_KMH = 50, PAINT_AGAIN = 1.2, PAINT_PTS = 400, NEEDLE_PTS = 1000;
const CRASH_DROP = 5, CRASH_HIT = 6; // m/s lost in DROP_T on a hit; m/s closing that's a crash outright
const DROP_T = 0.3;

// The passes that count: from kmh up, by at least `faster` m/s, a car within `beside` m across (the next lane). What one is worth by the air left
// between the two cars' sides, m: [less than, onto the chain, its points, its name].
export const WEAVE = { kmh: 80, faster: 4.5, beside: 5.2, wait: 7, max: 25, pass: 60, close: [[0.6, 1, 400, 'HAIR’S BREADTH'], [1.2, 0.5, 220, 'CLOSE PASS'], [1.9, 0.25, 120, 'PASS']] };

export function createPoints() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  let total = +saved.total || 0, best = +saved.best || 0, run = 0;
  let t = 0, stopT = 0, fastT = 0, fastLvl = 0, fastLeft = 0, needleLvl = 0, needleLeft = 0, paintAt = -9, lastNear = null, saveT = 0;
  const hist = []; // [t, speed]
  const drift = createDriftScore();
  let pot = 0, chain = 1, passes = 0, waitT = 0; const ahead = new WeakMap(); // (which cars were ahead of us a moment ago)
  const save = () => localStorage.setItem(KEY, JSON.stringify({ total: Math.round(total), best: Math.round(best) }));
  const mult = () => 1 + fastLvl + needleLvl;
  const add = (n) => { run += n; total += n; };

  // The chain over: into the run, or lost.
  function weaved(ev, why) {
    if (passes > 1) { if (why) ev?.push({ type: 'weave', lost: true, label: why }); else { const p = Math.round(pot * chain * mult()); add(p); ev?.push({ type: 'weave', label: `WEAVED ${passes} CARS`, pts: p, big: passes >= 8 }); } }
    else if (passes && !why) add(Math.round(pot * chain * mult())); // (one car alone: its points, without a line of its own)
    pot = 0; chain = 1; passes = 0; waitT = 0;
  }

  function end(reason) {
    weaved(null, reason === 'crash' ? 'crash' : ''); drift.lose(reason);
    const e = run >= 1 ? { type: 'end', reason, run: Math.round(run), best: run > best } : null;
    if (run > best) best = run;
    run = 0; stopT = 0; fastT = 0; fastLvl = 0; fastLeft = 0; needleLvl = 0; needleLeft = 0; lastNear = null;
    save();
    return e;
  }

  return {
    get run() { return run; }, get total() { return total; },
    get drifting() { return drift.drifting; },
    end,
    // A bonus from outside (railway.js: beating a train over a crossing), times the multiplier.
    award(label, pts, big = false) { const p = Math.round(pts * mult()); add(p); return { type: 'bonus', label, pts: p, big }; },
    update(dt, { state: s, car, others = [], contact = 0, wide = false }) {
      const ev = [];
      t += dt;
      const v = s.vel.length(), kmh = v * 3.6, m = mult();
      // On its side or its roof: the run's over, and sliding like that is no drift.
      if (Math.abs(s.roll) > 0.5) { const e = end('crash'); if (e) ev.push(e); return ev; }
      // A crash: hit something (the barrier, a car) and lost a lot of speed with it.
      hist.push([t, v]);
      while (hist.length > 2 && hist[1][0] < t - DROP_T) hist.shift();
      const drop = hist[0][1] - v;
      if (run > 0 && (contact > CRASH_HIT || ((s.hit > 0.02 || contact > 0) && drop > CRASH_DROP))) {
        const e = end('crash'); if (e) ev.push(e); return ev;
      }
      // Stopped: the run's over.
      if (kmh < STOP_KMH) { if ((stopT += dt) > STOP_T && run > 0) { const e = end('stop'); if (e) ev.push(e); } return ev; }
      stopT = 0;
      // Driving: a point a metre.
      if (kmh > MIN_KMH) add(v * dt * m);
      // Drifts: banked with the multiplier on top.
      for (const e of drift.update(dt, s, { contact })) {
        if (e?.type === 'bank' && e.points > 0) { const p = Math.round(e.points * m); add(p); ev.push({ type: 'bonus', label: 'DRIFT', pts: p }); }
      }
      // Flat out: the multiplier up a step for every FAST_HOLD s held, kept while it lasts.
      if (kmh > FAST_KMH) {
        fastLeft = FAST_KEEP;
        if ((fastT += dt) >= FAST_HOLD && fastLvl < FAST_MAX) { fastT = 0; fastLvl++; ev.push({ type: 'mult', mult: mult(), label: 'FLAT OUT' }); }
      } else {
        fastT = 0;
        if (fastLvl && (fastLeft -= dt) <= 0) { fastLvl = 0; ev.push({ type: 'mult', mult: mult(), label: 'EASED OFF', down: true }); }
      }
      if (needleLvl && (needleLeft -= dt) <= 0) { needleLvl = 0; ev.push({ type: 'mult', mult: mult(), label: 'NEEDLE COOLED', down: true }); }
      // Another car: a light touch at speed is trading paint; close past it is a near miss.
      if (!passes && contact > 0 && contact <= PAINT_MAX && kmh > PAINT_KMH && t - paintAt > PAINT_AGAIN) {
        paintAt = t; const p = Math.round(PAINT_PTS * m); add(p); ev.push({ type: 'bonus', label: 'TRADING PAINT', pts: p });
      }
      if (passes && contact > 0) weaved(ev, 'TOUCHED'); else if (passes && ((waitT -= dt) <= 0 || !wide || kmh < WEAVE.kmh * 0.75)) weaved(ev, '');
      const h = s.heading ?? car.rotation.y, fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
      for (const o of others) {
        const u = o.userData;
        if (contact > 0 && car.position.distanceToSquared(o.position) < 36) u.ptsTouch = t; // (touched: no near miss for it)
        if (wide) {
          const ex = o.position.x - car.position.x, ez = o.position.z - car.position.z, on = ex * fx + ez * fz, off = Math.abs(ex * lx + ez * lz), was = ahead.get(o);
          if (Math.abs(on) > 40) { if (was !== undefined) ahead.delete(o); continue; }
          ahead.set(o, { on, t });
          if (was && was.on > 0 && on <= 0 && t - was.t < 0.5 && off < WEAVE.beside && kmh > WEAVE.kmh && (was.on - on) / dt > WEAVE.faster && t - (u.ptsTouch ?? -9) > NEAR_AGAIN) {
            const mine = car.userData.footprint?.w ?? 0.9, air = off - mine - (u.footprint?.w ?? 0.9), k = WEAVE.close.find(([d]) => air < d); // (footprint: half widths)
            if (Math.cos((u.heading ?? o.rotation.y) - h) > 0.5) {
              passes++; waitT = WEAVE.wait; pot += k ? k[2] : WEAVE.pass; if (k) chain = Math.min(WEAVE.max, chain + k[1]);
              ev.push({ type: 'pass', label: k ? k[3] : 'PASS', close: k ? k[1] : 0 });
              const side = Math.sign(ex * lx + ez * lz); if (lastNear && lastNear.side !== side && t - lastNear.t < NEEDLE_GAP && k) { pot += NEEDLE_PTS; chain = Math.min(WEAVE.max, chain + 1); ev.push({ type: 'pass', label: 'THREADED THE NEEDLE', close: 2 }); lastNear = null; } else if (k) lastNear = { side, t };
            }
            continue;
          }
          if (Math.cos(o.rotation.y - h) > 0) continue; // (going our way: a pass is what counts, not a near miss as well)
        }
        if (kmh < NEAR_KMH || t - (u.ptsNear ?? -9) < NEAR_AGAIN || t - (u.ptsTouch ?? -9) < NEAR_AGAIN) continue;
        const dx = o.position.x - car.position.x, dz = o.position.z - car.position.z;
        const along = dx * fx + dz * fz, side = dx * lx + dz * lz, gap = Math.abs(side);
        if (Math.abs(along) > NEAR_ALONG || gap < NEAR_MIN || gap > NEAR_MAX || Math.abs(o.position.y - car.position.y) > 2) continue;
        const ov = u.driver?.state?.vel;
        const rel = ov ? Math.hypot(s.vel.x - ov.x, s.vel.y - ov.y) : v;
        if (rel < NEAR_REL) continue;
        u.ptsNear = t;
        const p = Math.round((150 + 350 * (NEAR_MAX - gap) / (NEAR_MAX - NEAR_MIN)) * m);
        add(p); ev.push({ type: 'bonus', label: 'NEAR MISS', pts: p });
        // Either side in quick succession: threaded between them.
        const sgn = Math.sign(side);
        if (lastNear && lastNear.side !== sgn && t - lastNear.t < NEEDLE_GAP) {
          const q = Math.round(NEEDLE_PTS * m); add(q); ev.push({ type: 'bonus', label: 'THREADED THE NEEDLE', pts: q, big: true });
          needleLeft = NEEDLE_KEEP;
          if (needleLvl < NEEDLE_MAX) { needleLvl++; ev.push({ type: 'mult', mult: mult(), label: 'NEEDLE' }); }
          lastNear = null;
        } else lastNear = { side: sgn, t };
      }
      if ((saveT += dt) > 3) { saveT = 0; save(); }
      return ev;
    },
    view: () => ({
      run: Math.round(run), total: Math.round(total), best: Math.round(best), mult: mult(),
      // the boost left, 0..1 (the longer-lasting of the two)
      left: Math.max(fastLvl ? fastLeft / FAST_KEEP : 0, needleLvl ? needleLeft / NEEDLE_KEEP : 0),
      fast: fastLvl ? 0 : fastT / FAST_HOLD, drift: drift.view(),
      weave: passes ? { passes, chain, pot: Math.round(pot * chain * mult()), left: Math.max(0, waitT / WEAVE.wait) } : null,
    }),
  };
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');

// Top right, under the FREE ROAM badge: the run (big) with its multiplier, the boost
// bar, the total; bonuses pop in beside it.
export function createPointsHud() {
  const root = document.createElement('div');
  root.id = 'points';
  root.innerHTML = `<div class="pt-run"><small>RUN</small><b>0</b><em><i>×</i><span>1</span></em></div><div class="pt-bar"><i></i></div>
    <div class="pt-total"><small>TOTAL</small><span>0</span></div><div class="pt-weave" hidden><b></b><em></em><span></span><i></i></div><div class="pt-pops"></div>`;
  document.body.appendChild(root);
  const runEl = root.querySelector('.pt-run b'), multEl = root.querySelector('.pt-run em'), multN = multEl.querySelector('span'), bar = root.querySelector('.pt-bar i');
  const totEl = root.querySelector('.pt-total span'), pops = root.querySelector('.pt-pops');
  const wv = root.querySelector('.pt-weave'), [wName, wMult, wPot, wLeft] = wv.children; let wTo = 0;
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  let lastMult = 1;
  function pop(cls, html) {
    const el = document.createElement('div');
    el.className = `pt-pop ${cls}`;
    el.innerHTML = html;
    pops.prepend(el);
    setTimeout(() => el.remove(), 1800);
    while (pops.children.length > 4) pops.lastChild.remove();
  }
  return {
    show(on) { root.hidden = !on; },
    update(v) {
      set(runEl, fmt(v.run));
      set(multN, String(v.mult));
      if (v.mult !== lastMult) { multEl.classList.remove('bump'); void multEl.offsetWidth; multEl.classList.add('bump'); lastMult = v.mult; }
      root.classList.toggle('boost', v.mult > 1);
      bar.style.transform = `scaleX(${(v.mult > 1 ? v.left : v.fast).toFixed(3)})`;
      bar.classList.toggle('charging', v.mult === 1);
      set(totEl, fmt(v.total));
      const w = v.weave;
      if (w && w.passes > 1) { wv.hidden = false; wv.className = 'pt-weave'; clearTimeout(wTo); wTo = 0; set(wName, 'WEAVE'); set(wMult, `×${+w.chain.toFixed(2)}`); set(wPot, fmt(w.pot)); wLeft.style.transform = `scaleX(${w.left.toFixed(3)})`; }
      else if (!wTo && !wv.hidden) wv.hidden = true;
    },
    event(e) {
      if (!e) return;
      if (e.type === 'bonus') pop(e.big ? 'big' : '', `<b>${e.label}</b><span>+${fmt(e.pts)}</span>`);
      else if (e.type === 'pass') { if (e.close) pop(e.close >= 1 ? 'mult' : '', `<b>${e.label}</b>`); wMult.classList.remove('bump'); void wMult.offsetWidth; wMult.classList.add('bump'); }
      else if (e.type === 'weave') { // (its line stays a moment: what it came to, or that it's gone)
        set(wName, e.lost ? 'CHAIN LOST' : e.label); set(wMult, ''); set(wPot, e.lost ? '' : `+${fmt(e.pts)}`); wv.hidden = false; wv.className = `pt-weave ${e.lost ? 'lost' : 'won'}`; wLeft.style.transform = 'scaleX(0)'; clearTimeout(wTo); wTo = setTimeout(() => { wTo = 0; wv.hidden = true; }, 1700);
      }
      else if (e.type === 'mult') pop(e.down ? 'down' : 'mult', `<b>×${e.mult}</b><span>${e.label}</span>`);
      else if (e.type === 'end') pop('end', `<b>${e.reason === 'crash' ? 'CRASHED!' : e.reason === 'reset' ? 'RESET' : 'RUN OVER'}</b><span>${fmt(e.run)}${e.best ? ' · BEST!' : ''}</span>`);
    },
  };
}
