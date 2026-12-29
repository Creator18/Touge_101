---
name: car-aero
description: Aerodynamics for this touge racing game's car physics. Covers drag, lift and downforce per axle, aero balance, ride-height sensitivity, side force and the yaw moment in a slide, slipstream, speed-dependent rolling resistance and top speed. Frontal and side areas are measured from each car's 3D model (src/driving/aero.js). Coefficients come from the real car (specs.js AERO table: published figures with sources, estimates labelled), and the forces are applied in drive.js. Use for anything about top speed, drag, downforce, lift, wings, splitters, aero balance, high-speed stability or understeer, a car that is too fast or too slow on the straight, drifting drag, a new car's aero figures, or before and after ANY change to the aero block in drive.js or the AERO table. Measures with a headless aero lab on top of the car-physics handling lab.
---

# Car aero

The air acts on the car's body through forces only: drag, side force, a yaw moment,
and lift or downforce pressed through each axle's springs. Nothing adds grip directly.
Downforce makes grip only by loading the tyres. Work on it the way the car-physics skill
works: **measure first, explain the cause physically, change the smallest thing, then
re-measure every car.** This skill sits on top of `car-physics`, whose laws still apply.

Read `references/model-map.md` for where each term lives and its knobs. Read
`references/research.md` for how real cars and serious sims do it, with numbers.
`references/cars.md` has every car's figures and sources.

## The model in one screen

- **Areas from the shape.** `measureShape(car)` rasterises the model's silhouette:
  - frontal area on a 1 cm grid, side area on a 2 cm grid, and the side area's centre;
  - wheels and mirrors count; additive glows and light beams don't;
  - areas are scaled by `(len / model length)²`, because some models aren't at real size
    (the 1963 A110 is, the stylised Corvette is 0.97×).
- **Coefficients from the real car.** specs.js `AERO[id] = [cd, len, clA, front, height]`:
  - drag area `cdA = cd × measured frontal area`;
  - `clA`: positive is downforce, negative is lift (most road cars lift, nose first);
  - `front` is the front axle's share of the lift or downforce;
  - `height` (1/m) is ride-height gain, used only for underbody and diffuser cars.
- **Per axle.** Each axle's downforce is `q · clA · share`, times
  `(1 − height · dz_axle)` clamped to 0.8–1.25. It goes into heave and pitch, so it
  reaches the tyres through the springs. Braking dive moves the balance forward.
- **Close to the road** (`FLOOR`, race cars and the ACR): under 25 mm of air beneath the splitter up to 30 % of that axle's downforce goes, spread over 15 mm. Test with `A.dip(id)`.
- **Moving wings** (`WINGS`, `s.wing` 0..1): pop-up spoilers by speed, the 765LT's air brake (`A.airbrake(id)`). Forces only, the models don't move.
- **Limiter** (`LIMITED`, `topSpeed`): the maker's own, gone with a tuned engine.
- **In yaw** (β = slip angle):
  - Drag along the car is multiplied by `(1 + yawDrag·sin²β)`.
  - Side force = `½ρ · cySide·sideArea · (1 + cyGain·cos²β) · V · (crossflow at the CoP)`.
  - The centre of pressure (CoP) sits `copAhead × wheelbase` ahead of the side area's
    centre at small yaw, which makes the car weathercock-unstable. Broadside, it sits at
    the centre.
  - The strip-theory spread (`L²/12`) damps rotation.
- **Slipstream** (`src/driving/draft.js`, races and traffic alike): `s.draft` cuts drag by up to 42 %, front downforce 40 %, rear 20 %; a car close behind (`s.push`) also cuts the drag of the one in front.
- **Wind and density:** `world.air(x, z)` gives the wind and kg/m³ at the car; every aero force uses the car's speed through that air, and the engine's torque follows the density. `scripts/wind-lab.js` measures it.
- **Rolling resistance** rises with speed: `f0 · (1 + v / 160 km/h)` (Wong).

## Design laws (each is a lab bar)

| Law | Lab | Bar |
|---|---|---|
| Car-physics laws still hold | handling-lab `matrix` (32 cars × 2 setups) | no new FAIL against the baseline in model-map.md |
| Areas are the model's, at real size | aero-lab `shape` | fill factor A ÷ (width×height) 0.69–0.9 (mirrors are in the width); within ±10% of a published A where one exists |
| Coefficients are the real car's | review of `AERO` | every number has a source or an "E" with its reasoning in cars.md; road cars lift unless a source says otherwise |
| Top speed is honest | aero-lab `vmax` vs `REAL_VMAX` | a drag-limited car within ±10% of its published top speed, or the gap explained in cars.md (never fudge a published Cd to hit it) |
| Downforce works only through load | code review | no grip multiplier from aero; downforce enters heave/pitch only |
| Balanced setup is stable at speed | aero-lab `held150` (balanced) | key held 3 s at 150 km/h: β < 15°, no spin, every car |
| Oversteer setup at 150 km/h | aero-lab `held150` (oversteer) | reported, not judged: a drift setup may be loose at speed. Never let a change add a spin that wasn't there before without saying so |
| A slide costs speed | aero-lab `slide` | air decel at 30° slip > straight, every car |

## The loop

1. **Baseline** (dev server `preview_start racing`; each eval is limited to 30 s, so run
   as a background job and poll `window.__job`):
   ```js
   window.__job = { done: false };
   (async () => { const A = await import('/.claude/skills/car-aero/scripts/aero-lab.js?v=' + Date.now());
     window.__job.r = await A.run(); window.__job.done = true; })();   // ~90 s, all cars
   ```
   Then run the handling matrix (car-physics skill, about 30 s). Keep both outputs as the
   before.
2. **Explain** a failure with an ablation before changing anything. Set the term to zero
   and re-run that car: `BASE_SPEC.copAhead = 0` (or cyGain, yawDrag), or set the car's
   spec `clA` to 0 on a rig.
   - `battery()` rebuilds the spec, so a change to `R.spec` is lost there. For shared
     knobs, mutate `BASE_SPEC`; for per-car figures, use `rig()`.
   - Name one mechanism, with numbers. Example: the weathercock moment at 5° is about
     200 N·m against about 40 N·m of rotation damping on a 725 kg mid-engined car.
3. **Change** the smallest thing. Prefer a sourced figure over a knob, and a shared knob
   over a per-car hack. Write the ablation result into the knob's comment.
4. **Re-run** both labs on every car. Report before and after. A regression elsewhere is
   resolved or stated, never footnoted.

## Where problems usually come from

| Complaint | Look at |
|---|---|
| Too fast / slow on the straight | aero-lab vmax vs REAL_VMAX: the Cd source; `len` (area scale); rolling `rollingSpeed`; `efficiency` 0.86; auto box picking a too-tall top gear (rev vs drag limited) |
| Spins at high speed on a held key | `copAhead`, `cyGain` (weathercock); rear lift (`front` share of a negative clA); the oversteer setup's rear bar; ablate each |
| Understeers more and more with speed | front lift (negative clA × front share); downforce cars: `front` too low |
| Unstable under braking at speed | ride-height gain (`height`) moving the balance forward as the nose dives; `brakeFront` |
| Drifts die too fast / never slow | side force `cySide`, `cyGain`; `yawDrag` |
| A new car | measure the shape (aero-lab shape), find Cd / lift / balance (cars.md method), add the AERO row with sources, run both labs |

## Traps

- **Cd can't be read off the shape.** It depends on separation details a silhouette
  doesn't show, so use the published Cd. For an unknown one, estimate from similar cars,
  or back-solve it from a published drag-limited top speed and mark it E (the Daytona
  SP3 was done this way).
- **Areas need the real length.** Some models are not at real scale. `len` 0 means use
  the model's size (only for concepts).
- **Lift sign:** clA here is positive for downforce. GM and Sport Auto quote CL with
  lift positive; flip it.
- **"kg at v" → clA:** `clA = kg · 9.81 / (0.6 · v²)`, with v in m/s. At 200 km/h that
  is kg / 189.
- **The lab's catchSlide** marks a kick that never slid (under 5°) as "no slide", not a
  pass. High-grip cars (GT3s, Jesko, Viper ACR, C7) never slide in it, so their
  recovery is covered by powerOver instead.
- **Top speed in the lab is flat ground, no wind, `grip` 1.** Climate grip doesn't change
  drag.
- **Shape is cached** on `car.userData.aeroShape`, keyed by the body geometry. A body
  swap re-measures. Light beams are excluded by name.
