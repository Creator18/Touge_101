// What a car's own state sounds like (design/physics/146-feeling-it.md): plain numbers in, levels out, no Web Audio here,
// so it can be measured (car-physics skill, feel-lab.js). audio.js plays them.
//
//   const F = createFeel(); F.update(dt, driver.state, { tunnel })  → F (the fields below; reused every frame)
//
// The tyres talk before they let go: each axle has its own voice, the front higher ("running wide"), the rear lower
// ("stepping out"). It takes a sideways slip *speed* to make rubber sing, so a slow slide is quieter than a fast one.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How loud each kind of ground is under a rolling tyre, and where its noise sits (Hz, low and high bands).
export const GROUND = {
  asphalt: { k: 0.1, low: 250, high: 900 }, kerb: { k: 0.14, low: 220, high: 800 }, pavement: { k: 0.15, low: 200, high: 750 }, shoulder: { k: 0.16, low: 180, high: 700 }, gutter: { k: 0.16, low: 180, high: 700 },
  dirt: { k: 0.24, low: 160, high: 1200, stones: 0.5 }, gravel: { k: 0.3, low: 160, high: 1400, stones: 1 }, loose: { k: 0.3, low: 160, high: 1400, stones: 1 }, earth: { k: 0.2, low: 130, high: 500, stones: 0.2 }, grass: { k: 0.2, low: 140, high: 400 }, turf: { k: 0.2, low: 140, high: 400 }, snow: { k: 0.12, low: 120, high: 200 },
};
const HARD = new Set(['asphalt', 'kerb', 'pavement', 'shoulder', 'gutter']);

export function createFeel() {
  let steady = 0, wasBoost = 0, wasGas = 0, wasGear = 1, wasAbs = 0, absT = 0, joltT = 0, dumpT = 0;
  const F = { front: 0, rear: 0, frontCry: 0, rearCry: 0, frontPitch: 1, rearPitch: 1, spin: 0, dry: 1, hiss: 0, scrub: 0, road: 0, low: 250, high: 900, stones: 0, whistle: 0, whistleHz: 2500, scrape: 0, load: 0,
    dump: 0, clack: 0, abs: 0, knock: 0, knockPan: 0 }; // (the last five are one-offs: how hard, this frame only)
  F.update = (dt, s, { tunnel = 0 } = {}) => {
    const v = s.vel ? s.vel.length() : 0, W = s.works;
    F.dump = F.clack = F.abs = F.knock = 0;
    // ---- the ground under it ----
    const damp = (s.wet ?? 0) * (1 - tunnel), white = (s.snowy ?? 0) * (1 - tunnel), sing = (1 - smooth(0.12, 0.45, damp)) * (1 - smooth(0.08, 0.35, white)); // (rubber only sings on a dry road)
    let k = 0, low = 0, high = 0, stones = 0, dry = 0, wet = 0; const n = s.surfaces?.length || 0;
    for (let i = 0; i < n; i++) {
      const name = s.surfaces[i], g = GROUND[white > 0.35 && HARD.has(name) ? 'snow' : name] ?? GROUND.asphalt;
      k += g.k / n; low += g.low / n; high += g.high / n; stones += (g.stones ?? 0) / n;
      if (HARD.has(name)) { dry += sing / n; wet += (damp * (1 - Math.min(1, white * 2))) / n; }
    }
    if (!n) { k = 0.1; low = 250; high = 900; dry = sing; }
    const air = s.hop > 0.02 ? 0 : 1; // (nothing on the road, no road noise)
    const pace = Math.pow(v / 22, 1.5);
    F.road = ((k * pace) / (1 + 0.1 * pace)) * // (+8 dB for twice the speed, a little less when flat out: the engine must still be heard)
      (1 + 0.6 * tunnel) * (s.loud ?? 1) * air; F.low = low; F.high = high; F.stones = stones * air * smooth(1, 6, v); F.dry = dry;
    F.hiss = wet * air * Math.min(1, v / 30) ** 1.5 * (1 + 0.12 * Math.min(8, s.deep ?? 0)); // (louder through a pool)
    // ---- the tyres ----
    if (W) {
      let live = 0;
      for (const front of [true, false]) {
        // (by the load on each: an inside wheel hanging light doesn't scream)
        let L = 0, u = 0, across = 0;
        for (let i = 0; i < W.length; i++) if (s.fronts[i] === front) { L += s.loads[i]; u += W[i] * s.loads[i]; across += s.sides[i] * s.loads[i]; }
        if (L > 0.05) { u /= L; across /= L; }
        const vs = v * Math.sin(Math.min(1.57, front ? s.frontAlpha : s.rearAlpha)), share = Math.min(1.3, L / 2), lat = Math.min(1, across);
        const talk = smooth(0.35, 0.95, u) * smooth(0.4, 1.2, vs) * lat, cry = smooth(1, 1.9, u) * smooth(1, 3, vs) * lat;
        const spin = (1 - lat) * smooth(1, 2, u) * smooth(1, 4, Math.max(v * 0.3, s.spin ?? 0));
        const key = front ? 'front' : 'rear'; live = Math.max(live, talk * (1 - cry));
        F[key] = share * (0.26 * talk + 0.5 * Math.pow(Math.max(cry, spin), 1.3)) * dry; F[key + 'Cry'] = share * Math.max(cry, spin) * dry;
        F[key + 'Pitch'] = (front ? 0.8 : 0.68) + 0.15 * Math.min(1.6, u);
        if (front) F.spin = spin; else F.spin = Math.max(F.spin, spin);
      }
      // A long steady bend near the limit would drone: it steps back after a second and a half.
      steady = live > 0.5 ? steady + dt : Math.max(0, steady - 2 * dt);
      const duck = 1 - 0.3 * smooth(1.5, 2.5, steady); F.front *= duck; F.rear *= duck;
      F.scrub = smooth(0.5, 1, s.light ?? 0) * smooth(3, 12, v) * dry * air;
      if (Math.min(...s.tempGrip) < 0.97 && Math.max(...s.temps) > s.heatWindow[1]) { F.front *= 1.25; F.rear *= 1.25; } // (hot rubber sings louder)
    } else {
      // Another player's car: only its slip angle comes over the net.
      const m = Math.max(0, ...(s.marks ?? [0])); F.front = 0; F.scrub = 0; F.spin = 0; F.rearCry = Math.min(1, m); F.rear = 0.5 * Math.pow(F.rearCry, 1.3); F.rearPitch = 0.68 + 0.15 * (1 + 0.6 * m);
    }
    // ---- the engine's own work, not the pedal ----
    const gas = s.gas ?? s.input?.throttle ?? 0; F.load = gas;
    const b = s.boost ?? 0; F.whistle = s.turbo ? b * b * smooth(0.1, 0.5, b) : 0; F.whistleHz = 2500 + 6500 * Math.sqrt(Math.max(0, b)) * Math.min(1, (s.rpm || 0) / (s.redline || 8000));
    dumpT -= dt; if (s.turbo && wasBoost > 0.4 && gas < 0.1 && wasGas > 0.3 && dumpT <= 0) { F.dump = wasBoost; dumpT = 0.7; }
    wasGas = gas; wasBoost = b;
    if (s.gear !== wasGear && !(s.shifting > 0)) { if (s.gear && v > 1) F.clack = s.quick ? 0.4 : 1; wasGear = s.gear; } // (as the new gear goes home)
    // ---- ABS: a tick each time its valve lets go ----
    absT -= dt; const hits = s.absHits ?? 0; if (hits > wasAbs && absT <= 0) { F.abs = 1; absT = 0.05; } wasAbs = hits;
    // ---- blows ----
    joltT -= dt; const j = s.jolt ?? 0; if (j > 0.6 && joltT <= 0) { F.knock = Math.min(1, (j - 0.6) / 1.5); F.knockPan = s.joltSide ?? 0; joltT = 0.09; }
    F.scrape += (Math.min(1, (s.scrape ?? 0) / 4000) * Math.min(1, v / 8) - F.scrape) * Math.min(1, dt * 25);
    return F;
  };
  return F;
}
