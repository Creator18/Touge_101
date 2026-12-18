# Model map — src/driving/drive.js (+ specs.js, index.html input)

Line numbers as of 2026-12-12; grep the names if they moved. catchSlide reports 'no slide' (not judged) when the kick slid the car < 5° (2026-12-17).

| Mechanism | Where | Knobs (BASE_SPEC unless noted) |
|---|---|---|
| Aero (drag, lift/downforce per axle, side force, yaw moment, rolling resistance vs speed) | drive.js `// ---- Aero ----`, `src/driving/aero.js`, specs.js `AERO` / `AERO_PARTS` | see the **car-aero** skill (its own lab and laws) |
| Spec per car | specs.js `CARS`, `buildSpec()` | m, fw, gears, fd, grip, stagger, brake, diff, engines (cdA/clA there are fallbacks only); everything else = BASE scaled by mass (`k = mass/1550`): antiRoll, bumpStop, brakeTorque, diff preload |
| Garage parts | specs.js `partsFor()` | engine tiers, diff (open/helical/1-way/1.5-way/2-way/active), brakes (×1–1.4), tyres (grip up to 1.2), weight (−3.5 %/−8 %), final (±10 %) |
| Suspension setups | `setups` ~l.72, `setSetup()` ~l.958 | oversteer bars [5000, 17500] N/m, balanced [13800, 3700]; springs 1.3/1.22 Hz, damping 0.46 |
| Load | tyre loop ~l.537 | spring+damper+bar per corner, roll-centre share (`rollCentre` 0.06/0.11 m) transferred at once |
| Grip | ~l.549 | `mu` 1.2 × stagger × load × (1 − 0.12·(load/nominal − 1)) × heat × surface |
| Camber | ~l.554, 583, 589 | static −1.0/−0.6°, gain 0.55/0.65, thrust 0.075, loss 18/rad² |
| Slip angle | ~l.570 | relaxation 0.45 m, shrinking to 12 % past the peak; floor `roll` 1.5 m/s |
| Slip ratio | ~l.577 | `vRef` floor 3 m/s, `peakRatio` 0.1 |
| Tyre curve | top ~l.179 | sin(C·atan(B·x)) over combined normalised slip, peak 1 at x=1, slides to `slideGrip` 0.86; `peakSlip` 0.11 rad |
| Combined slip | ~l.584 | ρ = hypot(κ/κp, α/αp); force along slip; `muLong` 1.32 |
| Heat | ~l.622 | window 75–100 °C, start 60 °C |
| Wheels | ~l.640 | semi-implicit with tyre slope `t.D`; brakes `brakeTorque` 8600 × `brakeFront` (0.68 base; per car from weight split, specs.js); handbrake 2600/rear; ABS floor `absSlip` 1.15 × peak |
| Diff / AWD | ~l.663 | Coulomb clutch: preload + accel/decel × torque; AWD centre coupling opens on handbrake |
| TC | ~l.687 | throttle cut when driven κ > 1.4 × peak |
| Drivetrain | ~l.410 | clutch slip on pull-away, shift clutch re-engage (`clutchIn` 0.25 s), rev-match aid, rev caps |
| Automatic box | `update()` ~l.783 | shifts on ground speed `|vel|` (0 when rolling back), not speed along the nose: a drift no longer drops it 5 → 1 mid-slide (2026-12-16; matrix unchanged). Up at `upshiftRpm`, down below `downshiftRpm` 2200, heel-toe blip asks for one down; kickdown: throttle > 0.9 drops a gear while the lower one stays under 75 % of the redline (floored at 90 km/h in 5th → 3rd); matrix unchanged |
| Steering | ~l.481 | feel: key asks front slip `feelSlip` 0.13 over `feelRamp` 0.3 s, winds on after 0.8 s to 0.24; countersteer asks `counterSlip` 0.03 past the front's rolling direction; `steerOut` 1.6, `steerIn` 3.5, return 4/s ≤ 1.5 rad/s, lock 0.6 rad; direct below 3–13 m/s or in direct mode |
| Body | ~l.690 | planar 2D + heave/pitch/roll; slope gravity; hop |
| Step | `update()` ~l.747, `tick()` | frame ≤ 1/15 s → ≤ 1/60 s ticks → 360 Hz steps |
| Keyboard → pedals | index.html ~l.1450 | W 0.5 s up / 0.12 s down (0.08 s blip while braking); S to 0.5 in 0.5 s, on toward 1 after 0.8 s; without ABS the foot (`FOOT`) feels `driver.frontSlip()` 0.12 s late, eases to 70 % of where the fronts locked past 12 % slip, waits a reaction, presses back to 90 % of that edge, holds under 6 %; double-tap = stamp to 1, no easing |
| Weather grip | world.js ~l.86, climate.js ~l.207 | surface grip × climate grip (wet ~0.76, snow ≥ 0.55) |
| Puddles | world.js `puddleAt()`, `PUDDLE_HASH`, `surface()` | on wet asphalt (wet > 0.4, no snow): grip × (1 − 0.3 × depth); same hash as the road shader (GPU/JS agree to 0.002); ~43 % of the road at full wet |

Driver state for traces: `s.vel` (world x/z), `s.heading`, `s.yaw`, `s.speed`, `s.slip`,
`s.steer`, `s.lateral`, `s.accel`, `s.loads[]`, `s.wheelSpeeds[]`, `s.temps[]`, `s.marks[]`,
`s.gear`, `s.rpm`, `s.understeer`. Front wheels = higher `car.userData.wheels[i].position.z`.

## Baseline — 2026-12-12, working tree after bcfd570

All 28 cars × oversteer/balanced, dry, ABS/TC off, feel steering, stock parts
(`L.matrix({cars: ids, setups: ['oversteer','balanced']})`, 14 s).

Typical (passing) ranges: R40 8–17 m, R90 30–104 m, limit 0.73–1.35 g; step-steer t90
0.15–0.40 s; 100–0 normal hold 35–55 m, stamp 27–56 m; 0–100 2.2–30 s (Carry vans);
trail brake tightens to ×0.43–0.94; early-release catches: whip-back 0–6.5° on all but the Alpine.

Failures:

| Test | Car / setup | Numbers |
|---|---|---|
| held (spins on a held key at 90) | alpine-a110 oversteer | β 84° at 3 s (34°/s) |
| | ferrari-488-gt3 oversteer | β 47° (17.6°/s) |
| | toyota-ae86 oversteer | β 35° (12°/s) |
| | mazda-rx7 oversteer | β 22° (7°/s) |
| | mercedes-amg-gt3 oversteer | β 17° (5.4°/s) |
| brake.hold locks fronts (dry, no ABS) | alpine-a110 both setups | locked 2.35 s |
| | suzuki-carry-truck / van both | locked 2.05 / 1.7 s |
| liftOff | alpine-a110 oversteer 53°, mazda-rx7 oversteer 34° | |
| catchSlide early spun | alpine-a110 both setups | |
| stepSteer overshoot | carry truck/van 43–52 %, balanced setups 20–31 % (911-996, elise, gr86, 488, stingray, idx, evo) | |

After the P1–P6 fixes (2026-12-12): per-car brake bias; held S is a foot that eases off when it
feels the fronts locking (no road knowledge; held-S stops dry 31.9–58.6 m, wet 33.7–78, snow
39.8–108.9, no lock over 0.03 s; AE86 snow trail-brake now runs wide instead of lock-and-rotate); per-car anti-roll bars from a balance target
(oversteer 1.04, balanced 1.10; wheel lift capped); Alpine on staggered 165/185 R13 tyres;
stepSteer re-based on the 0.4 g fixed-wheel step. Dry 28 × 2: every law passes except the
Alpine balanced handbrake-kick catch (peak β 86°, recovers, no whip). Step steer t90 0.12–0.17 s,
overshoot 0–5 % (Carrys 5 %); limitOs 4–60 % (Stingray/C7 oversteer 60/48 %). Wet/snow: only the
Hoonicorn snow trail-brake (β 31°). Slicks on all RWD cars: pass. P4: a held countersteer key
aims at the car's direction of travel (latched for the swing back), so late-release whip on dry
is 0 on all but AE86 oversteer 27°, Carry truck 16°; on wet/snow the light cars still whip
(Carry truck 28–68°, Alpine 10–59°, RX-7 wet 20°), none spin. P8: full throttle in 1st at a
45 km/h limit corner spins the strong RWD cars (report); at half throttle all ≤ 4° but the
Mustang '67 14° and Hoonicorn 33°; the power-slide catch from β 20° holds on every car (dry peak
21–34°, wet/snow too). Still open: yaw inertia is one ratio for every car.

The table above is the original baseline, kept for comparison.

Setup sweep (6 representative cars): wet/snow, no ABS → a held S locks every car tested
except the Civic/GT-R/F599 on wet (by design per index.html). Race brakes, no ABS, dry →
GT86 and AE86 lock on a normal hold. Slick tyres → GT86/AE86 held-key spin (19–21°/s),
trail-brake β 27–34°, lift-off β 26–36°. GT86 turbo engine (e3) → held-key spin 23°/s.
AE86 + direct steering → catch spins. ABS/TC: no failures beyond the AE86 held-key spin.
