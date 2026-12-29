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
| Whip-back / pendulum after a catch | feel steering's countersteer target (`counterSlip`, `counterRate`) reaching full lock; rear `relaxation`; how fast rear grip comes back below the peak |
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

## Kerbs and gutters

After any change to `contact.js`, `edge.js` or the wheel loads in drive.js, run `scripts/kerb-lab.js` too (usage at its top; all 34 cars take about 30 s). The flat-road matrix must stay identical. Results and loosened limits: `design/physics/kerbs-and-gutters.md` section 10.

## Weights, tyres and steps (items 135, 139, 147A)
- `WEIGHTS` and `TYRE_KINDS` in specs.js hold each car's centre of gravity, turning inertia and kind of tyre. A new car needs a line in `WEIGHTS`, and a tyre name `kindOf` can read.
- `update()` always runs whole 1/360 s steps and shows the car ahead of the last one by the time left over. `car.position` is therefore the shown place; the physics takes the difference off again. Never add a step whose length depends on the frame.
- Anything that solves for a wheel's speed ahead of time must count the tyre's hold (`t.D`, `t.F` at `t.uF`) and the car's own speed change, or it answers differently at another step length. Check it with a copy of drive.js at `HZ = 1440`: 0-100 within 1 %.
- Springs, dampers, stops, wheel masses and anti-dive are `RIDES` in specs.js (item 137); a car not in `RIDE_OF` rides as `sports`. `t.zw` is the wheel's height, `t.Fs` what the suspension presses on it, `t.load` what the tyre's own spring carries.
- Fronts locking on a held S is often the rears locking first: the nose goes light. Look at both axles' wheel speeds before touching the foot.
- Rolling over: `goOver`, `tumble`, `upright` in drive.js; test with `scripts/roll-lab.js` (usage at its top) after any change to weights, springs, tyres or contact.js. `state.over` counts how long it has lain still, `state.righted` how often it was set back.
- Engine, clutch, shafts, diffs: test with `scripts/drivetrain-lab.js` (`default(ids)`, `real(ids)` against real 0–60 mph times, `gears`, `lag`, `share`) after any change to engines, gears or tyres' sizes. A new car needs its litres (`l`), its gearbox in `BOX_OF` and its real tyre size in `tyre`.
- Brakes: `scripts/brake-lab.js` (`abs`, `steer`, `stop1`, `descent`) after any change to the ABS valve, discs or pads. Tests that brake again and again warm the discs: `reset()` cools them.
- Steering: `scripts/steer-lab.js` (`default(ids)`: hand speed at the rim, return, standstill, weight in N·m, lightness, turning circle) after any change to `RATIO`, `hands`, `counterRate` or the steering block. Slowing `counterRate` below 4.4 breaks catching a slide on keys.
- Tyre heat: `scripts/heat-lab.js` (`cruise`, `drift`, `burnout`, `cold`, `rate`) after any change to `heatTyres`, `heatGrip` or `TYRE_KINDS` heat. A world without `sky()` is 20 °C air over a 28 °C road; the handling lab's `AIR` changes it (run frost `{air:-2, road:0}` and heat `{air:34, road:58}` too). Grip may depend on temperature only, never on slip angle or drift time.
- What the player hears: `src/audio/feel.js` turns the car's state into sound levels, `scripts/feel-lab.js` measures it (`onset`, `levels`, `blows`, `drive`). Run `onset` after any change to the tyre curve: the tyres should first speak at 75–90 % of their grip. `s.works`, `s.gas`, `s.jolt`, `s.absHits`, `s.rock` are for ears and eyes only; nothing in the motion reads them.
- Suspension geometry: `scripts/geometry-lab.js` (`all`: roll, dive, rear steer, straight running, open-diff launch; `against(id)`: with and without it) after any change to `AXLES` or the links. To run any lab on the plain geometry set `window.__labSpec = { axles: undefined }` (then back to `null`), so a before and after is one page. Camber costs grip: re-run `grip-lab.js` `measure`, and `solve` if a car has left its real figures.
- Grip per car: `GRIP` in specs.js, from `scripts/grip-lab.js` (`measure`, `solve`). Re-solve after any change to the tyre curve, load sensitivity, weights or ABS; a new car needs a real figure in `REAL` or an estimate in `EST`. Never tune a sprint with grip where power or gearing is the cause.
- `FOOT` lives in index.html and in handling-lab.js: change both.
- The lab's `ok` means nothing if a test threw: look for `error` in the rows.
- Every car against its real figures in one go: `scripts/whole-lab.js` (`start()`, poll `state`, `table()`): 0-60, skidpad, 100-0, top speed, and how far apart 30 to 240 pictures a second end. Run it after any change that touches every car.
