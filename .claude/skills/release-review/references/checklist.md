# Review checklist (what a paid playtester checks here)

Mark each line PASS / FAIL (→ finding) / NOT TESTED. Pass bars are this project's.

## 1. Stability
- No uncaught errors or failed requests in the console from boot through 10 min of play
  (warnings noted, not failed).
- Every zone builds its road (warp: SAKANA, KONTENA, ZOSEN, TOKYO, MACHI, MURA) — a
  missing road or a `mergeGeometries` error is S0.
- Tab hidden 30 s then back: no physics explosion (dt clamp), audio resumes, race timer
  sane. Window resize and fullscreen: no stretched view, HUD repositions.
- Refresh mid-race and mid-multiplayer: clean state, no zombie room.
- WebGL context loss (`WEBGL_lose_context` ext in console): note behaviour.
- Gamepad connect/disconnect mid-drive if supported.

## 2. Performance by tier (use `optimize` skill's perf-probe.js; pane must be visible)
- High: p95 ≤ 16.7 ms, no frame > 50 ms per 20 s driving.
- Mid stand-in (quality low, pixel ratio 1, 1280×720): p95 ≤ 25 ms, ≤ 1 frame > 50 ms.
- Spikes when entering zones / at chunk boundaries / first night / first rain: count.
- Draw calls ≤ 600 high; programs flat after the first minute; geometries/textures and
  heap flat over 10 min (leak = S1).
- Load: time to first drivable frame on a warm cache, and cold if possible (≤ 20 s).
- Long session: 10 min, frame time doesn't creep up.

## 3. Visual integrity (defects only — see style rule)
For each zone, day and night, and at least 3 cars front/side/rear:
1. Z-fighting / flicker (road markings, decals, coplanar walls, water edges).
2. See-through / missing faces / holes / inverted normals (cars from all sides,
   buildings from the road, tunnel mouths, bridges).
3. Stretched or distorted meshes or textures (slopes, lifted zones, warped props).
4. Floating or sunken objects (trees, houses, poles, cranes, traffic, parked cars) —
   especially in the harbour/port dip and on steep terrain.
5. Props intersecting the road or each other (footprint overlaps).
6. Chunk seams: cracks, normal/lighting mismatch, terrain T-junction gaps.
7. Pop-in inside readable distance (< fog distance at speed).
8. Outline errors: missing, doubled, swimming, outlines through other objects.
9. Shadows: acne, peter-panning, cascade/frustum edge visible, swimming.
10. Lights: headlights from the wrong place, beams through walls, street lights off at
    night, light-pool switching visible, emissive missing.
11. Camera clipping into terrain, barriers, tunnels, other cars.
12. Transparency sorting (glass, water, smoke, rain), black frames, post-effect errors.
13. Weather: rain/snow through tunnel roofs, wet road mirror artefacts.
14. Consistency: an object in a different style from the rest (realistic texture,
    missing outline, wrong palette band) — inconsistency is a defect, the style isn't.

## 4. Handling & feel (Swink: input, response, context, polish, metaphor, rules)
- Input: key → wheel response delay; release → centring; no dead zone or snap.
- Response: 40 km/h turns tighter than 90 km/h (same steer); trail-brake tightens the
  line without a spin; lift-off oversteer is progressive; countersteer catches a slide
  without whip-back; S on a normal press doesn't lock the fronts.
- Context: road width and corner density readable; next corner visible ≥ 2 s ahead at
  the speeds players actually reach; blind crests signposted.
- Polish: sound/tyre wake/speed lines support speed; none hides a bad response.
- Metaphor: light cars feel light, heavy cars heavy; top speeds plausible.
- Rules: what costs you (walls, traffic, off-road) is consistent and visible.
- Physics-emergent law: no scripted spins/drifts, no invisible assists.

## 4b. Car physics across setups (use `car-physics` skill's handling-lab.js)
The lab drives every car headless with keyboard-exact inputs and judges the design laws.
Run all four sweeps and report every failing row with its numbers (copy `L.brief()`):
1. **Every car × both suspension setups**, dry, stock, aids off:
   `L.matrix({ cars: ids, setups: ['oversteer','balanced'] })` (~14 s).
2. **Surfaces**: a representative set (light RWD, heavy RWD, FWD, AWD, a van, the
   lightest car) × `surfaces: ['wet','snow']`.
3. **Aids and steering**: same set × `abs: [true]`, `tc: [true]`, `steerModes: ['direct']`.
4. **Garage parts**: same set × `parts: [{brakes:'race'}, {tyreGrade:'slick'},
   {engine:'<top tier>'}, {diff:'open'}, {diff:'twoway'}, {weight:'stripped'}]`.

Pass bars (from the car-physics skill; a law failure is a defect, not a feel note):
- `radius`: R40 < R90 everywhere (law: slower = easier turning).
- `trailBrake`: radius falls, β < 25°, no spin (law).
- `catchSlide.early`: caught, whip-back < 8°, no spin (law: countersteer works on keys).
- `brake.hold` on dry with ABS off: no front lock (law). Wet/snow lock: report, ask.
- `held`: a key held 3 s at 90 km/h stays under β 15° (no slow spin on its own).
- `liftOff` β < 25°; `stepSteer` (0.4 g fixed-wheel step) t90 < 0.45 s, overshoot < 20 %; `limitOs` is info only; `rest`: no creep;
  `powerOver.catch` (lift + countersteer at β 20°): no spin. `powerOver.betaMax` is a report.
- Consistency: the same part or setup should move every car the same way (a part that
  makes one car undrivable is a defect of the part's scaling, not of the player).
- Sanity vs real cars: 100–0 km/h on a normal hold 35–45 m (sports), limit 0.85–1.35 g,
  0–100 plausible for the car (research.md targets). Big gaps are S3/S4 feel notes.

Severity: law failure on a stock car = **S1** (normal input → spin/lock); on a garage part
or setup = **S2**; overshoot/sanity gaps = S3–S4. Always name the cause the lab trace
points to (see the car-physics complaint → cause table) and propose a fix for every car,
never a one-car tweak. Report only — physics changes are discussed first.

## 5. Driving correctness
- Barrier/traffic hits: no tunnelling through, no launch into the air, no sticking.
- Respawn/reset: on road, facing forward, not inside traffic or another car.
- Surfaces: wet and snow reduce grip consistently, off-road slows.
- Frame-rate independence: same input replay at fps cap 30 vs max gives the same
  outcome (lap time / drift score within 1 %).

## 6. Difficulty & AI fairness
- AI never exceeds its car's physical limits (peak speed, lateral g vs the same car
  driven by the player); no rubber-band boosts.
- AI re-plans around the player (no fixed line), doesn't ram on purpose, doesn't ghost.
- Win rate over N races per difficulty is plausible; difficulty doesn't spike between
  events; a mistake is recoverable on the easier settings.

## 7. Victory judgement (wrong = S0)
- Grip race: ranking by distance along the road, correct on hairpins where cars are
  close in space but apart in progress; finish decided once; ties broken by a stated
  rule; penalties shown with cause and amount.
- Drift race: same replay → same score; no points from donuts, wall-riding, reversing,
  respawn; lead bonus awarded to the right player; score independent of fps.
- Multiplayer: host's verdict identical on every client's results screen; a player
  leaving mid-race gives a defined result; contact steward blames the attacker
  consistently (watch replays/positions).
- Timer: race ends at the stated time on all clients (±0.2 s).

## 8. Multiplayer & network (use `multiplayer` skill's net-test.js)
- Pass bars from the multiplayer skill (wobble, bad frames, snaps) on clean, degraded,
  harsh links.
- Lifecycle: join in lobby, join mid-race (rejected or spectate cleanly), leave
  mid-race, host leaves, 6/6 full + a 7th attempt, rejoin with the same name, tab
  hidden 30 s.
- Relay case: two real networks (hotspot + home) if the user can help — otherwise NOT
  TESTED.
- Contact between players feels the same on both screens.

## 9. UI & flow
- Every screen reachable and escapable by keyboard (and gamepad if supported); focus
  never trapped; pause works everywhere.
- HUD readable at speed and at night; nothing overlaps the minimap or rank/time.
- Text fits (long driver names, 6-player roster); toasts don't stack forever.
- Settings persist; defaults sensible.

## 10. Audio
- No clipping at full revs with 6 cars; voices fade with distance; no stuck loops after
  leaving a race or room; mute/volume works; music doesn't restart on every menu.

## 11. First-run experience
- A newcomer understands how to drive, how to start a race and how to invite a friend
  within 2 minutes, without reading code; controls shown somewhere.

## 12. Content variety
- Zones distinct at a glance; roads vary (sweepers, hairpins); cars feel different;
  repetition noticed within 10 min of driving is reported as S4 with where it repeats.
