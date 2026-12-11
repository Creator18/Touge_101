// Engineer A: "Hana Sato", the data engineer. Sweeps the whole garage on two short
// stretches (a twisty one and a fast one), then refines the best few cars: suspension
// setup, track width, aids. Scores distance covered, and docks barrier time hard: a
// car the driver can't keep off the walls loses races, whatever its pace.
//
//   export async function engineer(lab) -> { id, tune, notes }
//   lab.models: [{ id, name }]; lab.test(id, tune, { seconds, from, lane }) -> stats;
//   lab.log(text) shows a line on the pit wall.
export const NAME = 'Sato';
export const COLOUR = '#e2541c';

const STRETCHES = [{ from: 200, seconds: 30 }, { from: 2600, seconds: 30 }];

export async function engineer(lab) {
  const score = (r) => r.metres - 60 * r.barrierSeconds - 400 * r.resets;
  async function rate(id, tune) {
    let total = 0;
    for (const s of STRETCHES) total += score(await lab.test(id, tune, s));
    return total;
  }
  const paint = { paint: COLOUR, rims: '#1b1b1b' };

  // 1. Every car, as it comes (balanced setup: the honest baseline).
  const base = [];
  for (const m of lab.models) {
    const sc = await rate(m.id, { ...paint, setup: 'balanced' });
    base.push({ id: m.id, name: m.name, sc });
    lab.log(`${m.name}: ${Math.round(sc)}`);
  }
  base.sort((a, b) => b.sc - a.sc);
  const shortlist = base.slice(0, 3);
  lab.log(`shortlist: ${shortlist.map((c) => c.name).join(', ')}`);

  // 2. The shortlist: setup × track width.
  let best = { sc: -Infinity };
  for (const c of shortlist) {
    for (const setup of ['balanced', 'oversteer']) {
      for (const track of [0, 0.04]) {
        const tune = { ...paint, setup, track };
        const sc = await rate(c.id, tune);
        if (sc > best.sc) best = { id: c.id, name: c.name, tune, sc };
      }
    }
  }
  lab.log(`best so far: ${best.name}, ${best.tune.setup}, track +${best.tune.track} m`);

  // 3. Aids on the winner: traction control, ABS.
  for (const aid of [{ tc: true }, { abs: true }, { tc: true, abs: true }]) {
    const tune = { ...best.tune, ...aid };
    const sc = await rate(best.id, tune);
    if (sc > best.sc) best = { ...best, tune, sc };
  }
  const t = best.tune;
  const notes = `${best.name}: ${t.setup} setup, track +${(t.track * 100).toFixed(0)} cm, TC ${t.tc ? 'on' : 'off'}, ABS ${t.abs ? 'on' : 'off'}`;
  lab.log(`PICK ${notes}`);
  return { id: best.id, tune: t, notes };
}
