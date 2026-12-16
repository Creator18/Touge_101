# Auto drive AI: code map

## Files

| File | What |
|---|---|
| `src/driving/autodrive.js` | The wrapper: reads the car and traffic, runs the brain, the stuck timer and the back-out (no resets). Feeds the brain `mu`: the grip of the road 15 m ahead (`world.surface(...).grip` / dry asphalt: wet, snow, dirt, puddles), smoothed over 1.5 s. `PUSH` (clear-road slide settings). |
| `src/driving/autobrain.js` | The brain, a fork of `race/brain-a.js`: line solver, speed profile, tracker, plus the traffic corridor. `TRAFFIC` knobs. |
| `src/driving/driftpilot.js` | The drift pilot: takes the wheel through clear corners (grip → entry → hold → exit → recover). `DRIFT` knobs. |
| `src/world/traffic.js` | Traffic. `get agents()` → `[{ m, lat, vm, wreck }]` (metres along the road, lateral (+ = left = our way), speed along the road (negative = oncoming)). Lanes ±2.2 m; road half-width 4.5. Cars stop for the player when the player is in their lane ahead. |
| `index.html` | `setAuto(on)`: makes the auto driver and the cinematic camera; `window.__autopilot` feeds the inputs; auto drive has no reset. |
| `src/render/cinecam.js` | Auto drive's camera (not AI, but in the same mode): shots, line-of-sight checks (gridded triangles for big meshes), full-car framing. |
| `.claude/skills/racing-ai/scripts/traffic-lab.js` | The headless lab. |

## Brain, per step

1. **Mode**: any agent from 25 m behind to `calmM` ahead → grip settings (`P`), else
   `PUSH` (slides allowed).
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
   brake from the profile.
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

## Wrapper

- Stuck timer: `stuck += dt` below 2 m/s, `−2·dt` otherwise (frozen while `held` in our own
  lane: waiting on purpose). Past 3 s: back out for ≤ 3.5 s / 7 m (brake = reverse), aim
  `roadHeading − clamp(0.25·(1.8 − lateral), ±0.5)`, stop if a car is within 9 m behind.
- Grip (`mu`): the brain scales `aLat/aLo/aHi`, `aBrk` and the follow braking (`kFollow`) by
  it; the pilot uses `aD·mu^aDwet` and `aApp·mu` in `vCap`.
- NaN throttle (rev-match in reverse) → 0.

## Knobs (current)

`TRAFFIC = { calmM: 200, oncT: 0, aSw: 0, wid: 1.85, margin: 0.45, grow: 0.12, oncM: 0.4, gapM: 2, relK: 0.22, stepK: 3.5, wDev: 0.15, wOnc: 1.2, wSwitch: 1.5, wNarrow: 2 }`

`PUSH = { aLat: 1.2, aLo: 1.22, aHi: 1.2, slipOk: 12, slideFrom: 10, slideSpan: 18 }` (grip `P`: 1.1 / 1.15 / 1.1, 4, 4, 10)

`DRIFT` (driftpilot.js): `aD 0.9, aDwet 1.7, aApp 0.35, beta 0.38, betaMin 0.2, hbMin 0.4, hbMax 0.45, kPath 3, kR 0.5, kBeta 1, kLine 4, kBrake 0.25, kEntryThr 0.3`; `P.driftMargin` 2.5 m.

Ablations kept as comments in autobrain.js. Tried and dropped:
- `aSw` 4 (reach clip): medium 3→4 contacts.
- `oncT` 1.2 (oncoming lane blocked either side of meeting): medium 3→5 contacts.
- `calmM` 80 (drift closer to traffic): no more drift, high 6→10 contacts.
- Drift pilot (24/12-start drift suites): extra inside margin in bends, aiming at the free
  line instead of the plan, a barrier guard (bail when the projected body reaches the
  wall), capping the fronts at peak slip, lower `aD` (0.55–0.65), `aApp` 0.2: all within
  noise or worse. `beta` 0.5: slides reach the 0.6 rad lock and snap back.
- `PUSH` `aLat` 1.3: spins; `aLat` 1.25 + slipOk 12: oncoming slower, a reset; `slipOk` 16: slow 102→94 km/h, a reset.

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
