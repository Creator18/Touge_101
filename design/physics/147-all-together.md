# 147. All of it together: real figures, frame rate, AI, traffic, multiplayer

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (the project was not edited), **[E]** estimate, **[code]** read in the source. Real test figures come mostly from search extracts of road tests, some of them reposts: good to about 5 %, not better.

## 1. Two findings first

**A. The physics step is hiding weight at low speed.** The wheel update (drive.js:706–708) solves the tyre's grip ahead of time for the wheel's speed, but not for the car's. The effect is a phantom mass of `dt x D` on every wheel, where D is the tyre's stiffness divided by speed: largest at a crawl, fading as speed rises [D]. Every car launches too slowly, and **the answer depends on the picture rate**, because `ceil(dt x 360)` gives 360 steps a second at 60 pictures, 432 at 144 and 480 at 240 [code].

| 0–100 km/h, s [M] | now, 60 pictures/s | now, 240 | now, but 2880 steps/s | one-line fix, 360 steps/s | fix, 1440 steps/s |
|---|---|---|---|---|---|
| GT86 | 8.52 | 8.37 | 7.93 | **7.85** | 7.85 |
| RX-7 | 5.97 | 5.83 | 5.48 | **5.43** | 5.42 |
| GT-R | 4.05 | 3.96 | 3.73 | **3.70** | 3.70 |
| 488 GT3 | 3.88 | 3.75 | 3.42 | **3.35** | 3.35 |
| S2000 | 8.67 | 8.43 | 7.80 | **7.68** | 7.67 |

The fix [M]: add the car's own speed change to the wheel's equation,

`u = t.u + (dt*(drive - t.F) + dt*t.D * dt*(Fx/m)) / mw`

It adds no force and no grip; it removes an error. The handling matrix is unchanged by it: 1 fail of 38, the same A110 that fails now. It costs nothing measurable. **Exception:** the 765LT reads 2.72 s with the fix at 360 steps and 2.42 at 1440. The GT-R's 0–60 mph also differs (3.55 against 3.27) while its 0–100 does not. Both are twin-clutch, high-torque cars; the cause was not traced (gear-change timing is the first suspect).

**B. After the fix and the earlier items, most cars match their real sprint. Grip is then the thing that is wrong:** in the trial of everything together, cars corner 1–26 % harder than the real ones and stop 10–29 % shorter (section 3).

## 2. Frame rate now [M]

The same 11 s of keys (launch, turn, lift, countersteer, brake), distance covered:

| | 20–60 pictures/s | 120 | 144 | 240 | spread | spread with the fix (30–240) |
|---|---|---|---|---|---|---|
| GT86 | 154.8–155.6 m | 154.6 | 157.3 | 158.8 | 2.7 % | 0.3 % |
| GT-R | 289.8–290.7 | 289.1 | 293.4 | 295.2 | 2.1 % | 0.2 % |
| 488 GT3 | 295.6–297.2 | 295.1 | 300.4 | 303.1 | 2.7 % | 0.1 % |
| RX-7 | 206.5–207.6 | 206.3 | 209.5 | 211.3 | 2.4 % | 0.1 % |

So a player with a 240 Hz screen gains about 4 m on a GT86 in 11 s today: unfair in a race. Below 60, results already agree, because long frames are split (drive.js:815–822) [code].

**What remains after the fix.** Keys, gear choice and surfaces are read once per frame, so a shift can land up to a frame late. The standard cure is a fixed step: save up real time, run whole steps, and draw between the last two states [S1]. Here that means exactly 1/360 s always, leftover time carried on, and position, heading and body angles blended for drawing. The blend shows the car up to one step (2.8 ms) late [D], which nobody will feel. Do the one-line fix first; the fixed step makes the replay exact.

**Cost** [M]: 0.0047 ms per car per 60 Hz frame now, 0.0061 ms with everything below, on this Mac, with a flat road and no collisions. Even ten times that on a weak laptop is under 0.1 ms a car. Physics is not where frames are lost.

## 3. Every car against its real figures

"Now" is today's game. "All" is a trial of items 135, 137, 139, 141–143 and 145 (tyre curve, true weights, 75 kg driver, friction and inertia by engine size, shift times per gearbox, springs that cannot pull, cycling ABS), plus the fix above and a launch at 60 % of the redline. Balanced setup. 0–60 mph is from a standing start.

| Car | 0–60 mph now / all | real | Max g now / all | real | 100–0 km/h now / all, m | real, m |
|---|---|---|---|---|---|---|
| GT86 | 7.9 / 8.0 | 7.3 [S2] | 1.00 / 1.02 | 0.89–0.93 [S2] | 31.6 / 33.4 | 37–39 [S2] |
| GR86 | 6.4 / 6.4 | 5.4–6.6 [S3] | 1.05 / 1.06 | 0.95–0.98 [S3] | 28.9 / 31.0 | 37 [S3] |
| AE86 | 8.0 / 8.2 | 8.6–9.8 [S4] | .92 / .91 | none found | 36.5 / 40.0 | none found |
| RX-7 | 5.7 / 5.2 | 4.9–5.3, makers' claims; 6.3 measured to 100 km/h [S5] | 1.06 / 1.04 | none found | 28.9 / 31.3 | none found |
| Elise | 6.6 / 6.8 | 5.5–6.0 [S6] | 1.08 / 1.12 | about 1.0, a claim [S6] | 29.5 / 31.9 | none found |
| 911 (996) | 5.3 / 5.2 | 4.9–5.2 [S7] | 1.12 / 1.11 | 0.91 [S7] | 28.0 / 30.7 | 36.4 [S7] |
| GT-R | 3.9 / 3.2 | 3.1 [S8] | 1.15 / 1.16 | 0.96–1.01 [S8] | 25.7 / 27.4 | 35 [S8] |
| Civic Type R | 5.3 / 5.2 | 4.8–5.1 [S9] | 1.08 / 1.06 | 0.99–1.05 [S9] | 27.8 / 29.5 | 35 [S9] |
| F599 | 3.7 / 3.4 | 3.2 [S10] | 1.18 / 1.19 | 0.97 [S10] | 25.0 / 27.4 | 34 [S10] |
| Viper | 3.9 / 3.7 | 3.4–3.6 [S11] | 1.27 / 1.27 | 1.01 (SRT, not ACR) [S11] | 23.2 / 25.4 | 36 (SRT) [S11] |
| Evo X | 5.5 / 4.7 | 4.9–5.4 [S12] | 1.05 / 1.05 | 0.99 [S12] | 28.2 / 29.7 | 36–38 [S12] |
| Corvette C7 | 4.5 / 4.2 | 3.9–4.2 [S13] | 1.19 / 1.19 | 1.05–1.08 [S13] | 24.5 / 26.3 | 30–34 [S13] |
| S2000 | 8.3 / 7.5 | 5.2–6.5 [S14] | 1.07 / 1.07 | 0.89–0.96 [S14] | 28.2 / 30.5 | 37 [S14] |
| 765LT | 2.8 / 2.1 | 2.1–2.2 [S15] | 1.30 / 1.30 | 1.17 (Spider) [S15] | 23.3 / 24.0 | 29.5 [S15] |
| Mustang '67 | 7.2 / 6.9 | 5.7–7.2, 390 and GT500 cars [S16] | .86 / .85 | none found | 41.0 / 43.9 | none found |

Real stops given from 60 or 70 mph are scaled by speed squared to 100 km/h [D]. No figures were found that could judge the 1960s A110, the two Carrys or the 488 GT3 race car. The Carry truck never reached 60 mph within 40 s in any trial [M]. American tests often take off a first foot of roll, worth about 0.3 s (Edmunds lists a BRZ at 7.3 s without and 7.0 with [S2]).

**Reading it**
- **Sprints:** 996, GT-R, Civic, 599, Viper, C7 and 765LT land within about 7 % of the real range. The Evo is slightly quick.
- **Still slow:** S2000 (15 % beyond the slowest real test), Elise (14 %), GT86 (10 %). Likely causes, none proved: drivetrain efficiency of 0.86 for every car [code], which is low for a manual rear-drive car (0.90 is more usual [E]); a torque curve that sags low down; upshifts well before the limiter (the S2000 changes at about 8,665 of 9,000 [M]).
- **Launch:** today the clutch holds the engine near 2,850 rpm whatever the car. Real drivers slip it higher; one 911 owner reports about 5,000 [S17]. 60 % of the redline takes 0.1–0.7 s off most cars [M]. The front-drive Civic, the Mustang and the Carrys barely change.
- **Grip:** too high for every car with a real figure. This is what makes the cars feel "glued", and it is also why they stop short.
- **Top speed:** the aero lab has the GT86 6 % fast, GR86 14 %, RX-7 9 %, C7 9 %; the rest are within 6 % (see 144).

## 4. The gap, by how much a player would feel it

1. The launch error: every pull-away is soft, and screens above 120 Hz are quicker.
2. Too much grip: about 10 % for most cars in corners (over 20 % for the 996, F599 and Viper), and stops about a fifth short.
3. One launch speed and one gear-change time for every car.
4. Three cars still 10–15 % slow.
5. AI plans that assume one grip for all cars (section 6).

## 5. Recommended model

**Order of building.** Each step is measured alone, then together.

| Step | Item | Why here |
|---|---|---|
| 0 | 147A: the one-line fix, then the fixed step | every later figure depends on it |
| 1 | 139 weights, then 135 tyre curve | together they pass 38 of 38 [M]; the base for the rest |
| 2 | 145 step 1 (springs cannot pull), 137 | jumps and kerbs |
| 3 | 141 and 142 | engine, gearbox, launch |
| 4 | 143 | brakes |
| 5 | **147B: grip per car** | only now is a grip figure honest |
| 6 | 140 | slower hands need the softer tyre, and must be re-tested on the lower grip |
| 7 | 136, 144, 146 | heat, air, feel |

**Grip per car (147B).** Solve two numbers for each car, sideways and lengthways, so the lab's skidpad and 100–0 match the real car. Do not type them in by eye.

| Car | sideways x | lengthways x |
|---|---|---|
| GT86 | .89 | .91 |
| GR86 | .92 | solve |
| 996 | .82 | .92 |
| GT-R | .86 | .85 |
| Civic | .95 | .85 |
| F599 | .82 | .89 |
| Evo | .94 | .84 |
| C7 | .88 | .86 |
| S2000 | .87 | .89 |
| 765LT | .90 | .85 |

Sideways values are [D] from the table, tried [M]: ten cars land on their real g to within .03. Lengthways values are [D], interpolated between two trials (x1 and x.82); not run. For cars with no figures use .90 sideways and .88 lengthways [E], and say so in the spec. Race tyres and garage tyre upgrades keep their own gain on top.

**What the trial broke** [M]. With sideways values as above and x.82 lengthways for all but the 488: **4 fails of 38**. The Mustang fails on a held key in both setups and spins in the oversteer one; the C7 (25°) and S2000 (69°, spun) fail in the oversteer setup. The S2000 already fails (21.9°, bar 15°) before any grip cut. Lower grip leaves the same engine torque and the same stiff rear bar with less tyre to work on. The answer is each car's own bar split and diff, as the real car has, not extra rear grip and not a yaw aid. x.82 was also too deep a cut: the GT86 then needed 44.5 m against a real 37–39.

## 6. AI, traffic, multiplayer

- **AI** plans with fixed figures for every car: 1.1–1.15 g in corners and 1.05 g of braking (autobrain.js:12–13, brain-a.js:9–10) [code]. The truck has .70 g even today, so its plan is already wrong. After 147B most cars would be asked for more than they have. **Plan from the car:** at load, run the lab's skidpad and stop once per spec, store `gLat` and `gBrk`, and use about 92 % of each [E]. The wet and snow factor already multiplies these figures (autobrain.js:442–443) [code], so it carries over. Re-run the traffic lab: a car that stops 20 % longer must also look 20 % further ahead.
- **Traffic** follows its own rules, not this model. Only its following and braking gaps need checking against longer player stops.
- **Multiplayer:** each car is simulated by its owner and sent 20 times a second [code], so no two machines have to agree on the sums. Three things to do: send any new visible state (height and full roll, for jumps and rollovers); refuse a room with mixed builds, since an old build would have more grip (no build check was found in net.js or multiplayer.js); and fix the frame-rate gain above.
- **Saved bests** for races and drift will be from a faster car. Mark them by physics version instead of deleting them. This is the owner's call.

## 7. Traps and laws

- **Do not tune grip before the fix.** Launch grip and launch error look the same from the seat.
- **Never correct a sprint time with grip, or a stop with a brake multiplier.** Each figure has its own cause: power and gearing, tyre, drag.
- **Matching the skidpad does not match the feel.** Turn-in time and slide angle come from 135 and 139.
- **Slower = tighter** must be re-checked after the grip cut: the median trail-braking factor went from x.65 to x.70 in the trial, so it still tightens, but less [M].
- **More steps are not the cure for A.** Even 1,440 a second still leaves over 1 %; the fix gets there at 360.
- Real tests vary by up to 1.3 s for one car (S2000 [S14]). Aim for the range, not one number.
- Nothing here adds a scripted force, so the laws hold.

## 8. Tests

| # | Test | Now | Pass |
|---|---|---|---|
| 1 | 0–100, 360 against 1440 steps/s | 9–16 % apart (now against the fix at 1440, five cars) | within 1 %, every car, 765LT included |
| 2 | 11 s key script at 30, 60, 120, 144, 240 pictures/s | up to 2.7 % | within 0.5 % distance, 1° heading |
| 3 | 0–60 mph against the real range | 4 of 14 cars more than 10 % slow (GT-R, 599, S2000, 765LT); Elise at 10 % | within 7 % of the range |
| 4 | Skidpad g | 3–26 % high where known | within .03 g |
| 5 | 100–0 km/h | 15–36 % short where known | within 5 % |
| 6 | Top speed | four cars more than 6 % fast | within 6 %, or explained |
| 7 | Handling matrix, 38 runs | 1 fail | 0 fails |
| 8 | Traffic lab, all cars | not run here | no worse than its own baseline |
| 9 | Two-client net test, 30 against 144 pictures/s | not run here | same car, same keys, 60 s: gap under 1 % |
| 10 | Physics cost | .005 ms per car per frame | under .02 ms on the same machine |

Test 3 compares the 14 cars with a real 0–60 mph range; the Mustang is left out because the tests found are of bigger engines.

## Not found

Skidpad and stopping figures for the AE86, RX-7, Elise S1 and '67 Mustang; any instrumented test of the 1600S A110, the Carrys or the 488 GT3; the tolerances in ISO 19364, the standard for checking a car model against skidpad tests; the cause of the 765LT's leftover step error. The browser game itself was not run: all timing is headless.

## Sources

All are search extracts unless marked. S1 gafferongames.com/post/fix_your_timestep. S2 Edmunds BRZ test, reposted at thechicagogarage.com/forum/auto-news-today/118713-edmunds-full-test-2013-subaru-brz.html (7.3 s, 114 ft, .92 g), plus the GT86/FR-S figures listed in 135 and 143. S3 autos.yahoo.com/2022-subaru-brz-toyota-gr86-203300559.html; edmunds.com track test of the GR86 automatic; 0-60specs.com (aggregator). S4 blog.consumerguide.com/1985-1987-toyota-corolla-gt-s; curbsideclassic.com 1984 Corolla GT; content.advanceautoparts.com. S5 evo.co.uk and motorsportmagazine.com (claims); wheelsmag.com.au (Motor's test). S6 pistonheads.com, encycarpedia.com, honestjohn.co.uk. S7 Road & Track 2002 (facelift car) and auto motor und sport figures, in a search extract that did not name the page for each. S8 edmunds.com 2013 GT-R (106 ft, 1.01 g); Car and Driver 2009, reposted at clublexus.com (forum). S9 civicxi.com (forum repost of Car and Driver); fastestlaps.com. S10 buildpriceoption.com (quotes Motor Trend; 105 ft); germancarforum.com (forum; .97 g). S11 motorweek.org 2016 Viper ACR; Edmunds SRT figures via gmauthority.com (110 ft). S12 thechicagogarage.com Evo X test (forum repost; 112 ft); motorweek.org; clublexus.com. S13 edmunds.com Stingray tests (93–99 ft); corvetteforum.com on Motor Trend (104 ft). S14 motorweek.org 2000 S2000; s2ki.com (forum; 113 ft, .89–.96 g). S15 motor1.com; supercars.net (29.5 m, no test named); fastestlaps.com (Spider). S16 accelerationtimes.com; curbsideclassic.com. S17 rennlist.com (forum).

## As built, step 0 (147A, 2026-12-28)
- `drive.js` wheel update counts the car's own speed change; every car leaves quicker (GT86 0-100 8.75 to 8.07 s, RX-7 7.15 to 6.45, S2000 8.77 to 7.82).
- `update()` runs whole steps of 1/360 s and carries the rest; the car is shown ahead of its last step by the time left over.
- **Second fault found, the cause of the 765LT's step error:** after a gear change the clutch worked out what it needed from bare wheels, without the road's hold, and slipped by about 600 rpm for the rest of the gear. Now it counts the tyre's force (`w.uF`). 765LT 3.25 to 2.72 s.
- 360 against 1440 steps: 0-100 within 1 % on all 34 cars. The 11 s key script from 30 to 240 pictures a second: mostly 0.1-0.3 % (was up to 10.5 %); fast cars show up to 0.8 %, partly how the script adds up distance. Heading: a few cars that slide in the script still differ by more than 1 degree (RX-7 21, 765LT 15 after 135 and 139).
- **Still to do here:** 147B grip per car, AI plans from the car's own grip, a refusal of mixed builds in a room, best scores marked by physics version. AI trap seen in the traffic lab ("wreckOncoming" from 3000 m): it stops nose to nose with a car that waits for it, backs out and comes back to the same place; it was there before in other runs.

## 147B as built (2026-12-28, after 141-143)

- `specs.js` `GRIP`: two numbers a car, sideways and lengthways, solved by `scripts/grip-lab.js` (`solve`) against the real skidpad and 100-0. Ten cars from published tests; 18 from estimates I made for their tyre, weight and year (`EST` in the lab); six (AE86, A110, Z, '67 Mustang, both Carrys) already sat right and are untouched.
- The ten measured cars land within .01 g of the real skidpad, and seven of the ten within .5 m of the real stop.
- **One number cannot give both the real stop and the real launch** in the 765LT, 599, Civic, GR86 and SP3: they sit between. The Jesko was set there too, but locked its fronts, so it keeps nearly the stopping figure.

| Car | 100-0, m: before / now / real | 0-60 mph, s: now / real |
|---|---|---|
| GT86 | 33.6 / 38.2 / 38 | 7.8 / 7.3 |
| GR86 | 30.9 / 36.3 / 37 | 6.6 / 5.4-6.6 |
| 996 | 32.5 / 36.7 / 36.4 | 4.9 / 4.9-5.2 |
| GT-R | 27.8 / 35.1 / 35 | 3.2 / 3.1 |
| Civic | 29.3 / 33.4 / 35 | 5.7 / 4.8-5.1 |
| 599 | 26.3 / 32.4 / 34 | 3.6 / 3.2 |
| Evo | 29.6 / 36.9 / 37 | 5.3 / 4.9-5.4 |
| C7 | 25.2 / 32.1 / 32 | 4.0 / 3.9-4.2 |
| S2000 | 30.8 / 37.0 / 37 | 6.4 / 5.2-6.5 |
| 765LT | 22.7 / 26.9 / 29.5 | 2.6 / 2.1-2.2 |

- **AI plans from its own car**: `driver.can` (drive.js) works out what the car can hold and brake; auto drive and both race brains scale by it.

| Test | Result |
|---|---|
| Handling matrix | 68 of 68 (the trial in section 5 had 4 fails); held 4.2, lift-off 20.3 deg at most (bar 25) |
| Garage parts, 5 cars x 5 | '67 Mustang fails with a 2-way diff, and with the 428 engine |
| Wet and snow, ABS on, 4 cars | GT86 and Carry slow to turn in, 599 trail-braking on snow; no spins |
| Kerb lab | 986 results, 35 miss (34 before) |
| AI traffic lab | 10 contacts (10 before), drifts 15 of 19 corners (10 before) |
| Rivals alone, 60 s, headless | no barrier, no resets |
| Test drive | 60 fps, no frame over 33 ms |

Not tested: a full race against rivals, multiplayer, split screen, by hand. Saved best scores are from a grippier car (owner's choice whether to mark them).

## The all-together check (2026-12-29)

**34 cars, `scripts/whole-lab.js`.** Skidpad and 100-0 sit on the real or estimated figure for every car. Top speed is within 10 % except the GT86 (203 against 226 km/h, its kit wing), RX-7 (279 / 250) and GR86 (256 / 226).

**Traction control was bogging strong cars.** It cut by a fixed amount; it now cuts in proportion to the wheelspin. 599 0-60 mph 4.1 to 3.9 s, 765LT 3.07 to 2.9 s. The dry handling matrix passes 68 of 68 with it on and off.

**Pictures a second, 30 to 240:** within 0.5 % for most cars. 0.7 to 1.8 % for the SP3, C7, Jesko, 765LT, Stingray and Hoonicorn, which spin in the key script.

| Check | Result |
|---|---|
| Wet, ABS and TC on | 5 misses: SP3 lift-off; Carry truck and '67 Mustang slow to turn in (older, not from TC) |
| Six AI races, headless | 0 contacts, 0 penalties |
| AI race on screen, both halves | 59.8 pictures a second, finished with a result |
| Two players, clean / bad / awful network | wobble 2.1 / 1.9 / 2.5 %, 0 bad frames, 0 snaps; both screens agree on the race |
| Traffic, 132 runs | contacts as before (13 medium, 36 high), fewer back-outs |

**New:** a room refuses a player on a different version (`BUILD` in net.js), with a message to reload. A guest leaving an old host was tested; its message was not seen on screen.

**Fixed on the way:** auto drive jammed against the far barrier when it backed out (see 157).

**Not checked:** driving by hand, a second real computer, a slow computer, 20 km in one go (memory), 1920x1080. Split screen exists only as the AI race view.
