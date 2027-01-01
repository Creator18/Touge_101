# Auto drive AI: code map

## Files

| File | What |
|---|---|
| `src/driving/autodrive.js` | The wrapper: reads the car and traffic, runs the brain, the stuck timer and the back-out (no resets). Feeds the brain `mu`: the grip of the road 15 m ahead (`world.surface(...).grip` / dry asphalt: wet, snow, dirt, puddles), smoothed over 1.5 s. `PUSH` (clear-road slide settings). |
| `src/driving/autobrain.js` | The brain, a fork of `race/brain-a.js`: line solver, speed profile, tracker, plus the traffic corridor. `TRAFFIC` knobs. |
| `src/driving/feet.js` | The feet (auto drive and the race rival): no more pedal than the car says its tyres can take (`driver.limits()` in drive.js), eased when an axle spins or locks. `FEET` knobs. |
| `src/driving/driftpilot.js` | The drift pilot: takes the wheel through clear corners (grip → entry → hold → exit → recover). `DRIFT` knobs. |
| `src/driving/turnround.js` | Turning round when it faces the wrong way: plans full-lock moves inside the barriers and round stopped cars, drives one, plans again (`TURN` knobs; `design/driving/157-turning-round.md`). |
| `src/driving/style.js` | How the owner drives: learns their habits, turns them into brain settings (`opt.style`; `design/driving/156-drives-like-you.md`). No style = plain auto drive, input for input. |
| `src/world/traffic.js` | Traffic. `get agents()` → `[{ m, lat, vm, wreck }]` (metres along the road, lateral (+ = left = our way), speed along the road (negative = oncoming)). Lanes ±2.2 m; road half-width 4.5. Cars stop for the player when the player is in their lane ahead. |
| `src/world/junction.js` | Crossroads: which way each traffic car takes and who may go. `traffic.waitAt(course, m, dir, v)` tells auto drive to stop at the line when someone is going over; it does not stop for a red light with nobody there. |
| `index.html` | `setAuto(on)`: makes the auto driver and the cinematic camera; `window.__autopilot` feeds the inputs; auto drive has no reset. |
| `src/render/cinecam.js` | Auto drive's camera (not AI, but in the same mode): shots, line-of-sight checks (gridded triangles for big meshes), full-car framing. |
| `.claude/skills/racing-ai/scripts/traffic-lab.js` | The headless lab. |

## Brain, per step

1. **Mode**: `slideClear`: nobody within `slideM` of us before the bend ahead is over (+ `slideT` s) → `PUSH` (slides allowed), else
   grip settings (`P`). (Until 30 Dec 2026: no car from 25 m behind to 200 m ahead, which the game's traffic never allowed.)
2. **Re-plan** every 0.1 s (`replan`):
   - offsets `pn[q]` on a 6 m grid, `PL` = 70 points (420 m), minimum curvature within
     `lo..hi`; speed profile `vq` (corner limit `aLat`, braking `aBrk`);
   - arrival times `tq` from the profile (braking at `aBrk × 0.85`);
   - each agent predicted at constant `vm` along the road; at each point q its block is
     `Lc = LEN + gapM + relK·|vq − vm|` long and `wid + margin + grow·min(tq, 4)` (+ `oncM`
     if oncoming) wide;
   - free gaps = the complement within ±3.35 m; a DP over gaps (cost: `wDev` per m off the
     free line, `wOnc` for a gap wholly in the other lane, `wSwitch` for changing side,
     `wNarrow` under 0.8 m); lateral step per point limited to `stepK·6/speed`
     (0.3–1.6 m; up to 3 m from a standstill);
   - no path → the blocker's speed caps `vq` from behind it; iterate (3×);
   - `choice` = `line` (no traffic) | `weave` | `held` (stuck behind, keep the gap).
3. **Track**: velocity-heading tracker, countersteers by the slip angle; throttle and
   brake from the profile (pedals below).
4. **Lead brake** (last resort, TORCS style): the nearest agent within 120 m overlapping
   the planned or actual lateral (`wid + 0.25`); skipped if `tMeet > 4 s` and gap > 15 m;
   speed capped so it stops `room` short.
5. **Drift pilot** (calm and `choice` = `line`): the speed profile is capped by
   `pilot.vCap` (the drift speed `√(aD·g/k)` plus braking at `aApp` to it). Entry when a
   bend (|k| ≥ `kIn`) is within `speed·lead + 4` m: steer along the line (pure pursuit,
   `look` s ahead), throttle 1 and a handbrake tap (`hbMin`..`hbMax`, ends on yaw rate);
   braking first if over the bend's speed. Hold: throttle holds the angle (PI + `kD`),
   lifts when running wide (`kLine`); the fronts follow their own travel plus a yaw-rate
   loop (`kR`, `kPath`, `kBeta`), countersteer past the angle only while it grows. Exit
   ramps the angle to 0 over `exitT` and links into a bend the other way. Recover above
   `spin` or a wrong-way slide.
6. **Standstill**: a brake request below 1.5 m/s becomes a handbrake hold (the automatic
   gearbox turns brake-at-standstill into reverse).

## Pedals (2026-12-18)

Analogue 0..1, set every tick; `window.__autopilot`'s object goes straight into
`driver.update` (index.html), never through the keyboard pedal shaping (W ramp, S foot).
- Target `vt` (profile braking curves, the pilot's `vCap`, the lead's curve) and how fast it
  falls 0.1 s on (`aBind`, smoothed 0.08 s): the deceleration to ride it.
- `aWant = ff·aBind − kSpeed·(err + vTol)`; drag/rolling/engine braking `aCoast` covers the
  first part (a lift), the brake only `(aWant − aCoast)/(aBrk·g)`; brake slew `brakeOn/Off`.
- Throttle: holding integrator (`kHoldI`, ≤ `holdMax`) + `kThr`·shortfall, slew `gasOn/Off`.
- Heel-toe: any braking with a downshift due presses the brake to ≥ 0.18 for the blip (drive.js
  takes a blip as a downshift only over 0.15 brake). The old bang-bang law (brake on below
  −0.4 m/s, throttle ≥ 0.35 or 0) chattered at ~5 Hz and downshifted by accident.
- Following: when the plan is `held`, the speed comes down to the blocker's at `aFol` (0.3 g).
- Lab pedal metrics: `thrTV`/`brkTV` (travel per s), `thrCycles`, `brkStabs` (< 0.4 s),
  `partThr`/`partBrk` (share of pedal-on time at a part pedal).

## Slipstream

`drive.js` has it (`s.draft` 0..1 cuts drag by `draftDrag` 0.4, downforce by `draftDown`);
`race/race.js` sets it in duels; in free roam `index.html` sets it from `traffic.agents`
(same rule in road terms: 3–30 m behind a car going our way, overlap /1.9 m; since
2026-12-18). The lab does the same in every scenario (`run({ draft: false })` turns it off;
numbers before that date were without it); `towS` = s at draft > 0.25. With it on (new
pedals, 12 seeds): medium 8 contacts / 96 km/h, high 16 / 79 km/h, tow 45 s / 124 s; suite:
scripted 0 contacts except towOncoming 1 (6.5 km/h).

## Wrapper

- Facing more than 1.15 rad off the road at under 4.5 m/s: `turnround.js` drives until it is within 0.5 rad, before any
  stuck logic. Test: `scripts/turn-lab.js` (bar: every start gets away, 0 contacts).
- Style (`createAutoDrive({ style })`): pace habits (corner, brake, gas) only with no car to get past within 90 m (slowed
  mid-pass it swung back onto the car beside it); line, lift and pick-up only on a clear road; follow and `oncT` only add
  room. A new habit needs its curve measured (`style-lab.js` `go('curves')`), then `go('same')`, `go('known')`, `go('safe')`.

- Boxed in (28 Dec 2026, `design/physics/155-auto-drive-stuck.md`): nose up to a stopped car without room to
  steer round it (`brain.boxed`), backs up after 0.6 s, only until `swingAt` says there is room. Knobs `swing`,
  `creepV`, `wreckM` in TRAFFIC.
- Auto drive holds the `driver` object it was made with: anything that makes a new one (tyres, parts, car swap)
  must call `autoRefit` in index.html.
- Stuck timer: `stuck += dt` below 2 m/s, `−2·dt` otherwise (frozen while `held` in our own
  lane: waiting on purpose). Past 3 s: back out for ≤ 3.5 s / 7 m (brake = reverse), aim
  `roadHeading − clamp(0.25·(1.8 − lateral), ±0.5)`, stop if a car is within 9 m behind.
- Grip (`mu`): the brain scales `aLat/aLo/aHi`, `aBrk` and the follow braking (`kFollow`) by
  it; the pilot uses `aD·mu^aDwet` and `aApp·mu` in `vCap`.
- NaN throttle (rev-match in reverse) → 0.

## Knobs (current)

`TRAFFIC = { slideT: 0.6, slideM: 11, home: 3, homeM: 1, homeAt: 0.6, cutIn: 1, calmM: 200 (only with slideT 0), oncT: 0, aSw: 0, wid: 1.85, margin: 0.45, grow: 0.12, oncM: 1, gapM: 2, relK: 0.22, stepK: 3.5, wDev: 0.15, wOnc: 1.2, wSwitch: 1.5, wNarrow: 2, aFol: 0.3, towLat: 0, runM: 0.6, tuck: 1 }`

Pedals (`P`): `aCoast [0.5, 0.00035], kSpeed 1.2, vTol 0.8, brakeOn 8, brakeOff 5, kThr 0.4, kHoldI 0.25, holdMax 0.9, gasOn 2.5, gasOff 4`.

`PUSH = { aLat: 1.2, aLo: 1.22, aHi: 1.2, slipOk: 12, slideFrom: 10, slideSpan: 18 }` (grip `P`: 1.1 / 1.15 / 1.1, 4, 4, 10)

`DRIFT` (driftpilot.js): learnt, 30 Dec 2026 (`design/driving/173-tight-drifts.md`): the values and what each does are in the file; they were learnt together, so changing one alone
usually makes it worse. Set by hand after: `plan` 1.08, `kFast` 0.3. `driftMargin` 2.034, `tip` 1.1 (autobrain.js).

Ablations kept as comments in autobrain.js. Tried and dropped:
- `aSw` 4 (reach clip): medium 3→4 contacts.
- `oncT` 1.2 (oncoming lane blocked either side of meeting): medium 3→5 contacts.
- `calmM` 80 (drift closer to traffic): no more drift, high 6→10 contacts.
- Drift pilot (24/12-start drift suites): extra inside margin in bends, aiming at the free
  line instead of the plan, a barrier guard (bail when the projected body reaches the
  wall), capping the fronts at peak slip, lower `aD` (0.55–0.65), `aApp` 0.2: all within
  noise or worse. `beta` 0.5: slides reach the 0.6 rad lock and snap back.
- `PUSH` `aLat` 1.3: spins; `aLat` 1.25 + slipOk 12: oncoming slower, a reset; `slipOk` 16: slow 102→94 km/h, a reset.

## Walls (174)

`scripts/wall-lab.js`: real drives with the game's own traffic, every knock kept with its last 6 s; `mix(n)` = drive number n. `scripts/batch/` runs it and all the other labs several at once in a hidden browser.
Run `walls` on numbers not used before, old knobs against new: 50 drives prove nothing, 200 do. Knobs in autobrain.js from `planBrk` to `guard`, `guardB`, `quit`, `quitB` and `over` in driftpilot.js, `TURN.walk` in turnround.js: why each is there is in
`design/driving/174-into-the-wall.md`. Same settings in `race/brain-a.js`. Judge any change to them on `walls`, `corner`, `bend` and `drift` together: the margin for sharp corners once cost 8 km/h on the drift road and only `bend` showed it.

## Every car, every part

`scripts/car-matrix.js`: `await M.start({ rows, froms, cars, opts, autodrive })`, `M.table()`, `M.worst(row, 'spinS')`, `await M.why(row, carId, from)` (what led to the spin). Ten builds and roads × 43 cars × 3 stretches takes ~5 min. Before and after: `design/driving/159-auto-drive-every-car.md`. `opts: { push: { ...PUSH, feet: { none: true } }, drift: { farSee: 0 }, pools: { bend: 9, film: -1 } }` is close to the old driver.

## Bends

`scripts/bend-lab.js`: `bends({ road, style, from, seconds, carId, env, wet, autodrive, opts })` → every bend of a run by the widest radius the car can make of it; `table(rows)`, `score(row)`.
The drift suites below run on an empty road: always check with `medium` / `high` traffic too (`S.cornersDrifted`, `S.driftS`), or on screen.

## Lab

`run({ scenario, from, seconds, seed, carId, trace, opts, dumpAt, road })`; `opts` go to
`createAutoDrive` (`push`, `tune` = TRAFFIC overrides, `drift` = DRIFT overrides or
`false`). `suite({ froms, scenarios, seconds, seeds, opts, road })` returns the table.
`driftSuite({ froms, seconds, opts, road })` returns one line: corners drifted (radius
< 90 m over > 20 m, scoring > 0.6 s in it), pts/run, lost (crash/spin), angle, longest,
mult, barrier/spin seconds. `run()` also gives `episodes` (one string per pilot episode:
`@m R in out hold β avg/max HIT REC`). `trace: 0.1` samples every 0.1 s with the pilot's
`debug()`. `road` defaults to `LAB_ROAD` 7 (its own world); `'screen'` = the on-screen road.

Scenarios: `open`, `slow`, `convoy`, `oncoming`, `wreck`, `wreckOncoming`, `blocked`
(scripted); `medium` (random, ≤ 6 cars, one per 4.5 s), `high` (≤ 10, one per 2 s).

Metrics: avgKmh, topKmh, contacts (4.4 × 1.85 m road-frame overlap, 1 s debounce),
worstHitKmh, nearMiss, minClear, minTTC, stops (after the first 3 s), reverseS, resets,
barrierS, heldS, passes, oncomingLaneS, driftS (β 10–50° above 12 m/s), spinS (β > 60°).

## Drift baseline (2026-12-16, road 7, GT86, 24 × 60 s, froms 350 + 700·i)

| | corners drifted | pts/run | lost (crash/spin) | angle | barrier s |
|---|---|---|---|---|---|
| pilot | 72/97 | 959 | 18 (17/1) | 20° | 15.3 |
| grip only (`drift: false`) | 19/118 | 164 | 85 (83/2) | 18° | 36.5 |

At the start of this pilot's tuning (6 runs): 18/25 corners, 292 pts, 24 lost, barrier 14.7 s.

## Grip adaptation (road 7, 6 drift runs / full suite; adapted vs mu pinned to 1)

| grip | drift lost | drift barrier s | drift pts | traffic contacts | traffic barrier s |
|---|---|---|---|---|---|
| 1 | 5 / 5 | 1.9 / 1.8 | 280 / 259 | — | — |
| 0.76 | 1 / 12 | 2.0 / 3.3 | 463 / 812 | | |
| 0.6 | 6 / 30 | 3.1 / 9.4 | 685 / 357 | | |
| 0.65 | | | | 15 / 20 | 24 / 53 |

The drift baseline above was measured before grip was pinned (weather varied): re-measure.
Entry sweep at grip 1 (12 runs, before adaptation): base 26/53 corners, 279 pts, lost 10;
hbMin/hbMax .5/.7: 29/53, 337, 14; + aTurn .08: 29/52, 852, 28; aTurn .15: 32/48, 636, 37.

## The owner's style (drive log, 2026-12-16, S30, 8 min; `logs/` via src/dev/drivelog.js)

Flat out 81 % of the time, slows by lifting (11 s of brake in 8 min), steering-key taps of
0.05 s (~7 per corner). Drifts start with a 0.15 s handbrake stab at 86–134 km/h in 4th/5th,
off the throttle: momentum swings the tail. Spins (5 of 25 slides): countersteer at full lock
only at β 45–58°, full throttle at β 50°+, and the automatic box going 4 → 1 within 0.6 s
mid-slide (a torque spike: a possible gearbox issue, not yet looked at).
Taught to the pilot: the fast entry (`aD` 0.75 → 0.9, faded on wet by `aDwet`). 12 runs dry:
GT86 lost 14 → 6, pts 240 → 315; S30 lost 10 → 6, corners 27 → 34/52, pts 424 → 671.
Wet 0.76 unchanged in effect (GT86 11 → 17 and S30 18 → 17 lost are chaos: a near-identical
vCap; the lab swings ±50 % on 12 runs from any small change). Tried and dropped: the short
stab itself (hbMin/hbMax 0.15/0.2, with or without a lift): the AI's car barely rotates
(GT86 9 → 5 corners drifted), because the plan has already braked to the drift speed.

## Traffic on road 7 (same day, pilot on / off)

Scripted contacts: oncoming 2 / 3, wreck 0 / 1, blocked 2 / 2, rest 0. Medium 6 / 6,
high 10 / 8. Open 82 / 106 km/h (drifting is slower). Road 7 fails the 0-contact bar even
with the pilot off: the table below was on the on-screen road.

## Pedals before/after (2026-12-18, road 7, GT86; suite = 3 starts, random 3 seeds)

| | old | new |
|---|---|---|
| open: brake travel /s, stabs | 1.09, 140 | 0.25, 23 |
| oncoming km/h, contacts | 85, 1 | 93, 0 |
| medium 12 seeds: contacts, km/h | 16, 93 | 5, 97 |
| high 12 seeds: contacts, km/h | 21, 80 | 15, 80 |
| drift 72 runs (3 × 24 starts): corners, lost, barrier s | 82/141, 39, 9.3 | 74/139, 29, 8.8 |
| drift pts/run (avg of the 3 sets) | 200 | 181 |

Tried and dropped: a lower gear into drifts (heel-toe to 90 % of the redline when calm:
open barrier 0.1 → 3.3 s, lost 18); `towLat` 0.5 (sit in the wake of the car we're held
behind: high 15 → 19 contacts / 36 runs). Open problem seen in `tow*`: passing a quick car
in a bend (it slows for the bend, the plan predicts it at constant speed) swings back onto it.

## Baseline (2026-12-16, on-screen road, GT86, 60 s runs, froms 0/3000/6000, seeds 1–3 for random)

| scenario | km/h | contacts | resets | drift s | spin s |
|---|---|---|---|---|---|
| open | 105 | 0 | 0 | 15.4 | 0.7 |
| slow | 102 | 0 | 0 | 14.8 | 0.9 |
| convoy | 102 | 0 | 0 | 15.3 | 0.7 |
| oncoming | 97 | 0 | 0 | 13.1 | 0.8 |
| wreck | 103 | 0 | 0 | 14.8 | 1.2 |
| wreckOncoming | 91 | 0 | 1 | 13.6 | 1.8 |
| blocked | 102 | 0 | 0 | 13.6 | 0.0 |
| medium | 89 | 3 | 2 | 15.0 | 1.7 |
| high | 81 | 6 | 3 | 13.3 | 0.8 |

Before the corridor (the one-car brain): oncoming 84 km/h, 1 contact, 3.6 s reversing;
high 57 km/h, 5 contacts (worst 190 km/h), 15 s reversing.

Open problems: random-traffic contacts happen mid-pass (swinging back onto the car being
passed; meeting an oncoming car while partly in its lane).
