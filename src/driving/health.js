// The long run (design/roguelite/design.md): one car, whose damage counts, and the points it earns are its money.
//
//   const run = createRun(points);      points: points.js, which keeps the money (its keep mode: a crash or a stop doesn't empty it)
//   run.start(m)   run.end(why) → { metres, earned, … }   run.on   run.over (the car is finished: its health is gone)
//   run.step(dt, { state, knock, metres }) → events [{ type: 'hurt', loss, side } | { type: 'low' } | { type: 'over' }]
//                                       knock: { dv, f, sd } a touch with another car: m/s it changed ours by, and where on the car
//   run.price()    what it costs to mend all of it now
//   run.mend()     mends what there is money for and takes it → { healed, paid }
//   run.health     0 … 100          run.sides { nose, tail, left, right }: 0 … 1 each, for what the car looks like
//
// It only watches the car (drive.js s.impact), as points.js does: nothing here changes how it drives.
//
// What a hit costs. By the speed it takes off the car, in m/s: nothing up to FREE, then more than in proportion, so one hard hit costs more than
// several soft ones. Blows less than JOIN s apart are one crash, and no one crash takes more than MOST. Sliding along a wall costs a little a second.
// (Set from 31 km of the owner's own logged driving: 4 blows over FREE a km, the middle one 9 m/s, one in ten over 18, and 1,700 points a km. A
// person who drives like that, without trying to spare the car, loses about 37 a km; 9 m/s costs 7, 18 costs 24.)
const FREE = 1.5, K = 0.35, POW = 1.5, MOST = 50, JOIN = 0.45, TICK = 0.3;
const SCRAPE = 1.6, SCRAPE_V = 25; // (health a second, at this many m/s along the wall or more)
const ROLLED = 15;                 // (on its side or roof, on top of the blows)
export const LOW = 35;             // under this the multiplier is a step up
const PRICE = 80, FURTHER = 0.04;  // points for each point of health; that much more for every km driven
const KEY = 'touge101-long-run';

export const cost = (dv) => (dv > FREE ? Math.min(MOST, K * (dv - FREE) ** POW) : 0);
// Which side of the car a blow at f m ahead and sd m to the + side (its left) of its middle landed on.
export const sideOf = (f, sd) => (Math.abs(f) * 0.42 > Math.abs(sd) ? (f > 0 ? 'nose' : 'tail') : sd > 0 ? 'left' : 'right');

export function createRun(points) {
  let best = { metres: 0, earned: 0 }; try { best = { ...best, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
  const R = { on: false, over: false, health: 100, sides: null, metres: 0, mends: 0, crashes: 0, get best() { return best; } };
  let t = 0, last = null, blow = 0, blowT = -9, most = 0, shown = 0, rolled = false, low = false;
  const clean = () => { R.health = 100; R.sides = { nose: 0, tail: 0, left: 0, right: 0 }; low = false; };
  clean();

  function take(loss, side) {
    const was = R.health; R.health = Math.max(0, was - loss); if (side) R.sides[side] = Math.min(1, R.sides[side] + loss / 45); return was - R.health;
  }
  R.start = (m) => { clean(); Object.assign(R, { on: true, over: false, metres: 0, mends: 0, crashes: 0 }); t = 0; last = m; blow = 0; blowT = -9; rolled = false; points.keep(true); };
  R.end = (why = 'left') => {
    if (!R.on) return null; const w = points.wallet, out = { why, metres: Math.round(R.metres), earned: Math.round(w.earned), left: Math.round(w.money), mends: R.mends, crashes: R.crashes };
    out.record = out.metres > best.metres; out.best = Math.max(best.metres, out.metres); // (the record is the road driven: money spent on the car never lowers it)
    best = { metres: out.best, earned: Math.max(best.earned, out.earned) }; localStorage.setItem(KEY, JSON.stringify(best));
    R.on = R.over = false; points.keep(false); return out;
  };
  R.step = (dt, { state: s, knock = null, metres }) => {
    const ev = []; if (!R.on || R.over) return ev; t += dt;
    if (last !== null && Math.abs(metres - last) < 60) R.metres += Math.abs(metres - last); last = metres; // (further: put back on the road)
    for (const h of [s.impact, knock]) {
      if (!h) continue; const side = sideOf(h.f ?? 0, h.sd ?? 0);
      if (h.dv < TICK) { if (h.slide > 2) take(SCRAPE * Math.min(1, h.slide / SCRAPE_V) * dt, side); continue; }
      if (t - blowT > JOIN) { blow = 0; shown = 0; most = (s.vel?.length() ?? 99) + h.dv; } blowT = t;
      // (A crash can't take more speed than the car came with: pushing on against the wall costs nothing more.)
      const before = cost(blow); blow = Math.min(blow + h.dv, most); const loss = take(cost(blow) - before, side);
      if (loss > 0) { if (!shown) R.crashes++; shown += loss; ev.push({ type: 'hurt', loss: shown, more: shown > loss + 1e-6, side }); }
    }
    const over = Math.abs(s.roll) > 1.2; if (over && !rolled) { const loss = take(ROLLED, s.roll > 0 ? 'right' : 'left'); R.crashes++; ev.push({ type: 'hurt', loss }); } rolled = over;
    if (R.health < LOW && !low) { low = true; ev.push({ type: 'low' }); }
    points.extra(low ? 1 : 0);
    if (R.health <= 0) { R.over = true; ev.push({ type: 'over' }); }
    return ev;
  };
  const rate = () => PRICE * (1 + (FURTHER * R.metres) / 1000);
  R.price = () => Math.ceil((100 - R.health) * rate());
  R.mend = () => {
    const need = 100 - R.health, all = R.price(); if (!R.on || R.over || need < 0.5) return { healed: 0, paid: 0 };
    const paid = Math.min(all, Math.floor(points.wallet.money)), part = paid / all; if (!(paid > 0)) return { healed: 0, paid: 0 };
    points.spend(paid); R.health = part >= 1 ? 100 : R.health + need * part; for (const k in R.sides) R.sides[k] *= 1 - part;
    R.mends++; if (R.health >= LOW) { low = false; points.extra(0); } return { healed: need * part, paid, full: part >= 1 };
  };
  R.view = () => ({ health: R.health, low, price: R.price(), metres: R.metres });
  return R;
}
