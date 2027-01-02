(async () => { window.__B = { done: false, out: {} }; (async () => { try {
  const [name, knobs, kind, arg] = __ARGS__, D = '/.claude/skills/racing-ai/scripts/', O = __B.out, v = '?' + Date.now(), rest = () => new Promise((r) => setTimeout(r));
  const W = await import(D + 'wall-lab.js' + v), A = await import('/src/driving/autodrive.js'), { drift, turn, ...push } = knobs, opts = { push: { ...A.PUSH, ...push }, ...(drift ? { drift } : {}) };
  if (turn) Object.assign((await import('/src/driving/turnround.js')).TURN, turn); // (over turnround.js TURN)
  const one = async (k, f) => { try { O[`${name}|${kind}|${k}`] = await f(); } catch (e) { O[`${name}|${kind}|${k}`] = { err: String(e.stack || e) }; } await rest(); };
  const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
  if (kind === 'walls') for (const n of arg.list ?? range(...arg)) await one(n, () => W.drive({ ...W.mix(n), seconds: 120, opts }));
  if (kind === 'corner') { const C = ['honda-civic-type-r', 'toyota-gt86', 'dodge-viper', 'suzuki-carry-van', 'porsche-911-996', 'ford-focus-rs', 'mazda-rx7-veilside', 'alfa-romeo-4c'];
    for (const n of range(...arg)) await one(n, () => W.drive({ ...W.mix(3147), carId: C[n % 8], env: ['dry', 'dry', 'wet'][n % 3], rnd: n, from: 49700 - n * 2, seconds: 16, opts })); }
  if (kind === 'wrong') for (const n of range(...(arg.list ?? arg))) await one(n, () => W.drive({ ...W.mix(n), density: 'high', ...arg.at, rnd: n, start: { lat: -1.6 }, seconds: 45, opts })); // (started standing in the other lane)
  if (kind === 'busy') for (const rnd of range(arg[1], arg[2])) await one(arg[0] + '/' + rnd, () => W.drive({ ...W.mix(arg[0]), density: 'high', rnd, seconds: 90, opts }));
  if (kind === 'race') { const R = await import('/src/race/race.js'), { createWorld, setClimate } = await import('/src/world/world.js'), mod = await import('/src/race/brain-a.js');
    for (const n of range(...arg)) await one(n, async () => { const M = W.mix(n), N = W.mix(n + 5000), E = { wet: 0, snow: 0, ice: 0, ...W.ENVS[M.env] }, track = createWorld(M.seed, { style: 'coast' }), cold = E.snow || E.ice, air = cold ? -4 : 15;
      setClimate({ grip: E.wet ? 1 - 0.26 * (1 - Math.exp(-4 * E.wet)) : 1, wet: E.wet, rain: E.wet, air, road: air + 2, snow: cold ? 1 : 0, roadSnow: E.snow, fresh: 0, ice: E.ice, wind: { x: 0, z: 0, gust: 0 } });
      const { trace, ...r } = await R.duel({ track }, '', { mod, carA: M.carId, carB: N.carId, optA: knobs, optB: knobs, seconds: 90, from: M.from % 12000, gapB: 15, laneA: 1.5, laneB: -1.5 }); return r; }); }
  if (kind === 'zones') { const Z = await import(D + 'zone-lab.js' + v), { seeds, only, cars = ['toyota-gt86'], envs = ['dry'], densities = ['off'], rnds = [1], log } = arg, L = await Z.list(seeds, { only });
    for (const z of L) for (const carId of cars) for (const env of envs) for (const density of densities) for (const rnd of rnds) await one([z.zone, z.seed, z.a, carId, env, density, rnd].join('/'), () => Z.one(z, { carId, env, density, rnd, opts, log })); }
  if (kind === 'suite' || kind === 'drift') { const L = await import(D + 'traffic-lab.js' + v); await one('', () => (kind === 'suite' ? L.suite({ opts, seeds: arg }) : L.driftSuite({ opts, froms: range(0, 48).map((i) => i * 350 + arg) }))); }
  if (kind === 'bend') { const L = await import(D + 'bend-lab.js' + v), all = []; for (const carId of arg.cars) for (const road of arg.roads) for (const style of ['drift', 'coast']) for (const from of [0, 2500, 5000]) { all.push(...(await L.bends({ road, style, from, seconds: 60, carId, opts }))); await rest(); } O[`${name}|bend|${JSON.stringify(arg)}`] = L.table(all); }
  if (kind === 'cars') { const M = await import(D + 'car-matrix.js' + v); M.start({ rows: arg, opts }); while (!M.job.done) await new Promise((r) => setTimeout(r, 300)); if (M.job.err) __B.err = M.job.err; O[`${name}|cars|${arg}`] = M.table(); }
} catch (e) { __B.err = String(e.stack || e); } __B.done = true; })(); return 'go'; })()
