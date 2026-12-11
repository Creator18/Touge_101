// Engineer B: "Luca Moreau", the racer's engineer. Doesn't trust short runs: gives every
// car one long stint from a rolling part of the road and judges it on average speed and
// how it holds its minimum speed through the slow corners (where a pass is set up).
// Then works the top two hard on track width and setup, and lets the driver keep
// whatever aid makes the car calmer.
//
//   export async function engineer(lab) -> { id, tune, notes }   (see engineer-a.js)
export const NAME = 'Moreau';
export const COLOUR = '#1f5fd1';

const STINT = { from: 1200, seconds: 55 };

export async function engineer(lab) {
  const score = (r) => r.avgKmh + 0.25 * r.minKmh - 8 * r.barrierSeconds - 30 * r.resets;
  const paint = { paint: COLOUR, rims: '#c9ccd2' };

  // 1. One long stint per car, in the oversteer setup the driver was raised on.
  const runs = [];
  for (const m of lab.models) {
    const r = await lab.test(m.id, { ...paint, setup: 'oversteer' }, STINT);
    runs.push({ id: m.id, name: m.name, sc: score(r) });
    lab.log(`${m.name}: ${r.avgKmh} km/h avg, ${r.minKmh} min`);
  }
  runs.sort((a, b) => b.sc - a.sc);
  const top = runs.slice(0, 2);
  lab.log(`working on: ${top.map((c) => c.name).join(' and ')}`);

  // 2. Track width first (it changes how the car leans), then setup, per car.
  let best = { sc: -Infinity };
  for (const c of top) {
    let car = { sc: -Infinity };
    for (const track of [-0.02, 0, 0.03, 0.06]) {
      const tune = { ...paint, setup: 'oversteer', track };
      const sc = score(await lab.test(c.id, tune, STINT));
      if (sc > car.sc) car = { id: c.id, name: c.name, tune, sc };
    }
    const alt = { ...car.tune, setup: 'balanced' };
    const sc = score(await lab.test(c.id, alt, STINT));
    if (sc > car.sc) car = { ...car, tune: alt, sc };
    if (car.sc > best.sc) best = car;
  }

  // 3. ABS for stability on the brakes, if it doesn't cost pace.
  const withAbs = { ...best.tune, abs: true };
  const sc = score(await lab.test(best.id, withAbs, STINT));
  if (sc >= best.sc - 0.5) best = { ...best, tune: withAbs, sc };
  const t = best.tune;
  const notes = `${best.name}: ${t.setup} setup, track ${t.track >= 0 ? '+' : ''}${(t.track * 100).toFixed(0)} cm, ABS ${t.abs ? 'on' : 'off'}`;
  lab.log(`PICK ${notes}`);
  return { id: best.id, tune: t, notes };
}
