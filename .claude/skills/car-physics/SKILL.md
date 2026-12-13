---
name: car-physics
description: Vehicle dynamics for this touge racing game (src/driving/drive.js at 360 Hz, specs.js per-car figures and garage parts, oversteer/balanced suspension setups, feel/direct keyboard steering, ABS/TC/rev-match aids, wet/snow grip). Use for anything about handling, tyres, grip, slides, drifting, spins, understeer/oversteer, braking, wheel lock, countersteer, trail-braking, weight transfer, anti-roll bars, diffs, gearing, launch, keyboard steering feel, "the car feels wrong", a car or part that drives badly, or before and after ANY change to drive.js / specs.js. Measures first with a headless handling lab (keyboard-exact inputs, every car and setup), keeps the owner's design laws as pass/fail tests, and proposes changes for discussion before making them.
---

# Car physics

The handling is a real vehicle model: four tyre contact patches, sprung body, drivetrain,
nothing scripted. Work on it like a vehicle-dynamics engineer with a test track: **measure,
explain the cause in physics, propose, discuss, change, re-measure everything.**

Read `references/model-map.md` (where each mechanism lives, the knobs, the baseline numbers)
and, for theory and target numbers, `references/research.md`.

## Design laws (the owner's; each is a lab test that can fail)

| Law | Lab test | Pass bar |
|---|---|---|
| **Simulator, not arcade**: fix the real-car cause (brake bias, bars, diff, tyre data per car) before any input shaping; keyboard shaping only models what a real driver's foot/hands do | review of any proposal | the physics change comes first; an input aid never hides a physics flaw |
| Handling is physics-emergent: no scripted spins, drifts, yaw torques, grip boosts keyed to drift angle, or assists that act on the simulation | code review of any change | inputs and tyre forces only; aids shape *inputs* (steer target, pedal, torque) |
| Slower = easier, tighter turning | `radius` | R(40 km/h) < R(90 km/h), every car/setup/surface |
| Light trail-braking tightens the line | `trailBrake` | radius falls, β stays < 25°, no spin |
| Countersteer works on keys, no whip-back, no auto-countersteer on key release | `catchSlide` (early release) | caught, whip-back < 8°, no spin; wheel only returns to centre when keys are off |
| A normal S press must not lock the fronts | `brake.hold` (ABS off) | front wheels never < 50 % of road speed, on dry |
| AI drivers re-plan their line live | not this skill (race/ AI) | — |

Also judged: `held` (a key held 3 s at 90 km/h must not rotate the car into a spin by itself:
β < 15° at 3 s), `liftOff` (β < 25°), `stepSteer` (ISO 7401 style: a fixed wheel step to ~0.4 g at 80 km/h, throttle held,
measured as path curvature; 90 % in < 0.45 s, overshoot < 20 %; `limitOs`, the held key to the
grip limit, is reported only: a limit turn-in bites before the rear takes its share),
`rest` (no creep at a standstill), `powerOver.catch` (full throttle on a held key until β 20°,
then lift and countersteer: caught, no spin). `powerOver.betaMax` and `catchSlide.late` are
reported, not judged (full throttle in 1st with TC off, or holding opposite lock too long, may
spin a real car too).

## The loop

1. **Baseline.** Dev server (`preview_start racing`), then in `preview_eval`:
   ```js
   const L = await import('/.claude/skills/car-physics/scripts/handling-lab.js');
   const ids = (await import('/src/cars/cars.js')).MODELS.map(m => m.id);
   await L.matrix({ cars: ids, setups: ['oversteer', 'balanced'] }); L.brief()
   ```
   About 14 s for all 28 cars × 2 setups. Add `surfaces: ['wet','snow']`, `abs: [true]`,
   `tc: [true]`, `steerModes: ['direct']`, `parts: [{brakes:'race'}, {tyreGrade:'slick'},
   {engine:'e3'}, {diff:'open'}, {diff:'twoway'}, {weight:'stripped'}]` for the setup sweep.
   Keep the `brief()` lines: they are the before.
2. **Explain** a failure physically before touching anything: trace it (sample `s.yaw`,
   β, `s.steer`, `s.loads`, `s.wheelSpeeds`, `s.lateral` every 0.1 s, as the lab does) and name
   the mechanism — rear saturating first (roll-stiffness share × load sensitivity), front
   brake torque past the front tyres' grip, rear regaining grip abruptly, steering target
   beyond lock, etc. One cause, with the numbers that show it.
3. **Propose** the smallest change that fixes the cause for *every* car (prefer deriving a
   value from the car's own spec over a per-car constant), with the predicted effect on the
   lab numbers. **Discuss with the user before editing** drive.js / specs.js / index.html
   pedal code.
4. **Change**, then re-run the *whole* matrix, not just the failing car. Report before/after
   per test; any new failure elsewhere is a regression to resolve, not a footnote.
5. **Drive it** on screen too (`__drive` autopilot in `src/dev/autopilot.js`, or by hand in
   the pane): the lab is flat open ground; the road adds slopes, crests, kerbs and barriers.

## Where problems usually come from (complaint → cause)

| Complaint | Look at |
|---|---|
| Spins on its own in a long fast corner | rear roll-stiffness share (`setups.*.antiRoll`) too high for that car's grip/CG/track; `tyre.loadSensitivity`; `rearGrip` stagger |
| Snap oversteer on lift / light brake | `diff.decel` (coast lock), `brakeFront`, rear bar, `slideGrip` (post-peak drop) |
| Locks the fronts on a normal brake | specs.js `brakeFront` (from the weight split) and the held-S foot (index.html `FOOT`, reading drive.js `frontSlip()`): it eases off when it feels the fronts locking, a reaction late, so it knows nothing of the road; tune `ease`/`drop`/`feel` there and in the lab's `FOOT` |
| Whip-back / pendulum after a catch | feel steering's countersteer target (`counterSlip`, `steerFollow`) reaching full lock; rear `relaxation`; how fast rear grip comes back below the peak |
| Ice skating / no bite | `mu`, `peakSlip` too small vs steering rate, `slideGrip` too high |
| On rails / can't rotate | front roll-stiffness share, `diff.preload`/`accel`, `steerLock` |
| Twitch or creep at standstill | low-speed slip floors (`vRef` 3 m/s, `roll` 1.5 m/s), the parked-settle block |
| Different at low frame rate | `update()` splits frames to ≤ 1/60 s and 360 Hz ticks; check dt caps |

## Traps

- **Don't tune one car.** specs.js scales the base to each car's mass only; balance also
  depends on grip level, CG height, track, weight split and stagger. Every change runs the
  28-car matrix.
- **Test with keyboard inputs.** The lab's `KEYS()` copies index.html's pedal maths (W ramp
  0.5 s, S to half pedal in 0.5 s then on toward full after 0.8 s, the held-S foot easing off on `driver.frontSlip()` without ABS, double-tap stamp). If that block
  changes, change `KEYS()` too.
- **Steady-state samples at 0.6–0.8 s.** A held key winds on past peak slip after
  `overdriveAfter` (0.8 s); a longer hold is a different test (`held`).
- **Fixed cruise throttle in corners.** A speed-holding throttle adds power as the car slows
  in a slide and manufactures power oversteer; the lab holds the straight-line throttle.
- **Wet/snow without ABS locks by design** (index.html comment). Whether the law covers wet
  is the owner's call: ask, don't assume.
- The lab drives an off-scene copy (`loadCar` + `createDriver`); it never touches the car on
  screen. Reload the page after editing physics files (ES modules cache).
