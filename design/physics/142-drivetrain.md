# 142. Clutch, gearbox, shafts, differentials, four-wheel drive

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (see 135; the project was not edited), **[E]** estimate.

## 1. What the game does now

| Thing | Now | Where |
|---|---|---|
| Shift | clutch open 0.16 s, then back in over 0.25 s, all cars, up and down | drive.js:130–136, 417 |
| Real gap in drive, felt | 0.23–0.28 s, all cars [M] | |
| Clutch strength | 1.25 × peak torque | specs.js:525 |
| Pulling away | clutch holds the engine at idle + 250 + 1700 × throttle | drive.js:487–503 |
| Loss | 14 % of torque, flat, all layouts | drive.js, `efficiency` .86 |
| Shafts | rigid; no twist, no slack | |
| Diffs | friction clutch: preload + a share of drive or coast torque | drive.js:727–737, specs.js:29–36 |
| Four-wheel drive | clutch between axles; opens on the handbrake | drive.js:741–748 |
| AWD front diff | nearly open, all cars | specs.js:530 |
| Torque split | fixed per car | specs.js |

## 2. What real cars do

**Shift times.** Ordinary drivers 0.5–1.0 s straight through the gate, 1–2 s across it [S1]. Quick hands on a road car about 0.5 s [S2, search extract]; a flat-out racer 0.2–0.3 s [E]. GT-R twin-clutch 150 ms, Enzo single-clutch 150, McLaren 675LT about 40 [S1]; other twin-clutch boxes 80–250 [S2]. Makers measure these differently [S1]. A twin-clutch box never fully lets go of the drive.

So the game's 0.27 s is a racing driver's manual shift in every car, and far too slow for the GT-R and 765LT.

**Clutch.** Factory margin used to be about 1.5 times engine torque and has shrunk toward 1.1 [S3]. The game's 1.25 is good.

**Losses.** Manual gearbox 94–97 % [S4]. Whole-car rear drive 15–20 % by one popular account, 12 % by another [S5, S6]. The game's 14 % is fair for rear drive. Front drive has no bevel axle and loses 2–4 % less; four-wheel drive 3–5 % more [E].

**Shaft twist (shuffle).** Stamp on or lift off in a low gear and the car surges at 2–7 Hz [S7]. One four-wheel-drive car: 2.2 Hz in first, 6.4 in sixth [S7]. Half shafts on a Ford Falcon: 9,400 and 11,100 N·m/rad; tyre 22,000 [S8, search extract]. Check, GT86 in first with the inertia from 141 [D]: engine seen at the wheels 0.20 × 14.9² = 44 kg m², car 145; shafts 20,000 gives 3.9 Hz. It fits.

**Slack.** Gears and joints have a few degrees of play in total; the clunk [E: 5–10° at the wheel in an old car, 2–4° in a new one].

**Differentials.** Drive shared by torque, T₁ − T₂ ≤ T·S + preload.

| Kind | Real | The game, as torque difference ÷ drive [D] |
|---|---|---|
| Open | 2–5 % from friction | 4 % |
| Torsen type 2 | bias 2.0–2.5 : 1; the racing 2R 3–4 : 1 [S9, forum] → 33–43 % | 50 % (3 : 1) drive, 12 % coast |
| Clutch pack | sharper with a lower ramp angle; 45° locks hard, 90° not at all [S10] | 1-way 70 %, 1.5-way 60/24, 2-way 80/70 |
| Active | 0–100 %, by computer | 64 % fixed |

A Torsen has no preload [S11] and works on coast about as on drive. It needs some torque on both sides: with a wheel in the air it gives nothing. The game's helical has 15 N·m preload, and too much bias.

**Four-wheel drive.**
- GT-R: rear drive until wheels slip or the throttle asks; from about 2:98 at the start to 50:50, set by a hydraulic clutch from wheel speeds, throttle, side g and yaw rate [S12]. The game has a fixed 25 % front.
- Evo X: 50:50 through a bevel centre diff, with a clutch across it (tarmac, gravel, snow settings), and a rear diff that can drive one wheel harder than the other to turn the car [S13].

## 3. How simulators do it

- Diff as a Coulomb clutch solved exactly in one step (the game's way): stable at any rate. Bias-ratio diffs: same clutch, cap = T·(b−1)/(2(b+1)) per side, and no preload.
- Shaft twist: one extra state (twist angle) between box and wheels. At 360 Hz, stable when ω·dt < 2: at 8 Hz, ω·dt = .14. Cheap. Damping ratio .05–.15 [E].
- Twin-clutch: a torque handover, never a gap.

## 4. The gap, by how much it is felt

1. **Every gearbox shifts alike.** A GT-R should slur through; an AE86 should breathe.
2. **No shunt.** Lift and press give no nudge. This is what makes throttle feel connected to a car with weight.
3. **GT-R and Evo are ordinary fixed-split cars.** Their computers are their character.
4. **Torsen too strong**, and wrong on a lifted wheel.
5. Losses by layout: small.

## 5. Recommended model

**A. Shift per gearbox.** Tried [M]:

| | Gap | GT86 0–100 | GT-R 0–100 | 765LT 0–100 |
|---|---|---|---|---|
| Now .16 + .25 | .27 s | 8.82 | 4.37 | 3.23 |
| .30 + .25, manual | .41 | 9.15 | 4.67 | 3.53 |
| .03 + .08, twin-clutch | .06 | 8.35 | **3.92** | **2.82** |

The real GT-R and 765LT are 3-second cars. Half their gap is the shift alone.

| Box | Open / in, s | Cars |
|---|---|---|
| Quick manual | .22 / .22 | GT86, GR86, S2000, Elise, Civic, 996, Viper, C7 |
| Old manual | .28 / .25 | AE86, A110, RX-7 |
| Slow manual | .35 / .30 | '67 Mustang, Carrys |
| Twin-clutch | .03 / .08 | GT-R, Evo SST, 765LT, 981 and Panamera PDK |
| Single-clutch paddle | .10 / .12 | F599 |
| Race sequential | .05 / .06 | 488 GT3, Mustang GT3 |

A hair of clunk is allowed in the race box: no ramp, straight in.

**B. Shaft twist.**
```
twist  += (wOut - wWheels) * dt                      // rad, at the wheels
slack:  tw = twist beyond ± play/2, else 0
Tshaft  = kShaft * tw + cShaft * (wOut - wWheels)    // kShaft 20 000 RWD, 14 000 FWD, 25 000 AWD  N·m/rad at 1500 kg, by mass
cShaft  = 2 * .1 * sqrt(kShaft * Jr)                 // Jr: engine at the wheels, with the car's own inertia, in series
```
Tshaft goes to the diff. Engine and box become one body on the other side. This also removes the blend of engine inertia into the wheels, which goes with it.

**C. Diffs.** Per car: `helical` preload 0, accel .19, coast .17 (bias 2.2). Others stay. `preload` for clutch packs on road cars 60–80 N·m is sound [E].

**D. Computers, as real clutch commands** (they move real torque through real tyres; not yaw tricks).
```
GT-R:  front clutch cap = T * clamp(.04 + 1.6*max(0, rearSlip - .3) + .25*throttle*(1 - |ay|/9), 0, .5)
Evo:   centre clutch cap = .5*T on throttle, 0 under handbrake, .2*T turning in off throttle
       rear unit: moves up to 300 N·m across the axle toward the outer wheel under power      [E]
Active e-diff: lock share rises from .1 (coasting into a corner) to .8 (rear slip)            [E]
```
D's numbers are estimates throughout. Do A–C first.

**E. Loss:** FWD .89, RWD .86, AWD .83 [E].

## 6. Traps

- `diff` strength is multiplied by the likeTrack width scale (drive.js:276). With true CG heights (139) that crutch may go; check the narrow cars.
- The Evo's rear unit makes a turning moment. The owner's law bans *yaw torques added to the body*. This is a pair of wheel torques limited by tyre grip, as in the real car. Say so to him first and let him choose.
- Shaft twist plus tyre slip stiffness can ring at a standstill. Below 1 m/s raise cShaft fourfold.
- Shunt excites the pitch of the body and the camera. Keep twist damping ≥ .1 or the picture nods.
- Longer shifts drop boost (141) and make turbo manuals feel twice as slow. Tune the two together.
- The auto box must not hunt when the gap changes. Test at the uphill hairpin.
- AI and multiplayer use the same code; net cars show rpm only.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| Drive gap in 1→2, GT86 / GT-R / 488 GT3 | .28 / .27 / – | .35–.45 / < .08 / < .12 |
| Surge after a snap throttle, GT86, first | none | 3–5 Hz, dies in 3–5 swings |
| Same, fourth | none | 7–10 Hz |
| Torsen torque ratio, one side on ice at half throttle | 3.0 | 2.0–2.5 |
| Torsen, one wheel lifted | drives | drives almost nothing |
| GT-R front share: cruise / launch on dry / power slide | 25 % | 2–5 / 20–40 / 40–50 % |
| 0–100, GT-R, 765LT | 4.37, 3.23 | gain ≥ .3 s |
| Handling lab, every diff | passes on GT86 | 0 fails |
| Standstill in gear, 30 s | still | still, no hum |

**Not found:** clutch torque limits in N·m of the GT-R and Evo systems; measured bias of the GT86's Torsen; measured slack; shift times of the manual cars themselves.

## Sources
- S1 https://en.wikipedia.org/wiki/Shift_time
- S2 https://www.speedhunters.com/?p=379543 (search extract)
- S3 https://dsportmag.com/the-tech/clutch-101-getting-a-grip-on-performance-clutches and theshopmag.com (search extract)
- S4 Gear Technology, Stadtfeld, https://ik.imagekit.io/agmamedia/gt/issues/1120x/automotive-drive-concepts.pdf (search extract)
- S5 https://www.motor1.com/features/790569/what-is-drivetrain-loss/ (search extract)
- S6 https://www.corvetteforum.com/forums/c6-tech-performance/1538802-drivetrain-loss.html (forum)
- S7 https://core.ac.uk/download/9562189.pdf and related driveline papers (search extract)
- S8 https://opus.cloud1.lib.uts.edu.au/bitstream/10453/7130/1/2005003577.pdf (search extract)
- S9 https://en.wikipedia.org/wiki/Torsen and https://classicmotorsports.com/forum/grm/learn-me-torsens/26858/page1 (forum, search extract)
- S10 https://issuu.com/irjet/docs/irjet-v9i5727 (search extract)
- S11 Zexel Torsen T-2 sheet, https://www.scribd.com/document/603054271/ (search extract)
- S12 https://dsportmag.com/the-tech/education/attesa-explained-understanding-nissans-electronic-torque-split-technology/3/ and https://en.wikipedia.org/wiki/ATTESA (search extract)
- S13 https://media.mitsubishicars.com/en-US/releases/2008-lancer-evolution-press-kit and australiancar.reviews (search extract)

## As built (2026-12-28, with 141)

- One clutch now does it all: pulling away, shifts, and opening before the engine would stall. The engine turns on its own inertia; the old blend of engine weight into the wheels is gone.
- Shafts twist (20 000 N m/rad rear drive, 14 000 front, 25 000 four-wheel, by mass) with play: 1.4 deg, 3.4 on the old cars. Solved in one step with the engine's and the wheels' turning, so it holds at any stiffness.
- Shift times by `BOX_OF`. The Evo is a manual: the gears in specs.js are the 5-speed's. The driver lifts for an upshift and stays off until the clutch has brought the revs down.
- Floored from rest, the clutch holds half the redline (was 2850 rpm in every car).
- Helical diff as in C. Electronic diffs lock from .12 to .40 as the wheels slip. GT-R and Evo centre clutches as in D. **Left out: the Evo's rear unit that drives one wheel harder. The owner decides.**
- Losses are .94 / .91 / .88 (front, rear, four-wheel), not E's: the usual 14 % has the tyres in it, and those are already counted at the tyres.
- In a hard stop the clutch opens sooner and first gear waits until the car has nearly stopped: the engine's weight was pushing the SP3 and Jesko on and locking the fronts.

**Two errors found in the cars' figures**
- The S2000 lacked its gearbox's own 1.16 reduction: first ran to 84 km/h. Now 70.
- Gearing used the *drawn* wheel. The RX-7's is a quarter too big, so every gear was too long. `rollingOf` now takes the real tyre's size.

0-60 mph from first movement, seconds:

| Car | Was | Now | Real |
|---|---|---|---|
| GT86 | 7.8 | 7.8 | 7.3 |
| GR86 | 6.1 | 6.2 | 5.4-6.6 |
| AE86 | 8.2 | 8.3 | 8.6-9.8 |
| RX-7 | 6.2 | 5.0 | 4.9-5.8 |
| Elise | 6.6 | 6.3 | 5.5-6.0 |
| 996 | 4.9 | 4.9 | 4.9-5.2 |
| GT-R | 3.6 | 3.2 | 3.1 |
| Civic | 5.3 | 5.3 | 4.8-5.1 |
| 599 | 3.6 | 3.3 | 3.2 |
| Viper | 3.7 | 3.5 | 3.4-3.6 |
| Evo | 5.2 | 5.3 | 4.9-5.4 |
| C7 | 4.4 | 4.0 | 3.9-4.2 |
| S2000 | 7.6 | 6.4 | 5.2-6.5 |
| 765LT | 2.5 | 2.1 | 2.1-2.2 |
| Mustang '67 | 7.3 | 7.8 | 5.7-7.2 |

| Test | Result |
|---|---|
| Drive gap 1 to 2: GT86 / GT-R / 599 | .29 / .06 / .14 s (sheet hoped for .35-.45 in the GT86) |
| Surge in first, GT86 | 3.3 Hz, gone in about 3 swings |
| GT-R front share: cruise / launch / slide | 10 / 28 / 25-31 % |
| Standing in gear, 5 s | still |
| Handling matrix | 68 of 68, held 4.2 deg, lift-off 17.4 deg at most (was 7.5; bar 25) |
| Garage parts, 6 cars x 8 | one miss: Viper with an open diff on a held key (31 deg at 32 km/h) |
| Wet and snow, 4 cars, ABS on | no spins; one miss, GT86 on snow slow to turn in (.50 s, bar .45) |
| 0-100 at 360 and 1440 steps | within .02 s |
| Kerb lab | 986 results, 34 lines miss (23 before): the same kinds, more gutter runs sliding wide and hair misses; the 996 can wedge in an open gutter on full lock |
| AI traffic lab | 10 contacts (11 before) |
| Cost | +.001 ms a car a frame |

Not tested: a race, multiplayer, split screen, by hand, the sound of the surge and the limiter by ear.
