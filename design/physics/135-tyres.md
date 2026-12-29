# 135. Tyres: the force a contact patch makes

Research only, 2026-12-28. Nothing in the game was changed.
Tags: **[S#]** sourced (list at the end), **[D]** derived here, **[M]** measured on the game's own physics, **[E]** estimate.

How [M] was measured: an unedited copy of `drive.js` + `specs.js` was run headless in Node with the handling lab's tests, 19 cars × 2 setups.
Wheelbase and track came from the notes in `cars.js`. Tyre radius (0.27–0.33 m) and frontal area were typed in by hand, so read these as ±3 %.
The in-page lab stays the judge. "Trial" means the same copy with a changed tyre curve, to see which way things move.

## 1. What the game does now

| Thing | Value | Where |
|---|---|---|
| Peak grip | `mu` 1.2 sideways, `muLong` 1.32 along; × car `grip` (0.74–1.2), rear × `stagger` | drive.js:89–91, 612; specs.js:512 |
| Load | × (1 − 0.12·(load/nominal − 1)), floor 0.5; `nominal` = mass·g/4, so not tied to tyre size | drive.js:92, 282, 612 |
| Peak slip | 0.11 rad (6.3°), 0.10 slip ratio; same for every tyre and load | drive.js:93–94 |
| Curve | sin(C·atan(B·x)), C 1.341, B 2.369 [D]; falls to 0.86 | drive.js:206–210 |
| Combined | ρ = hypot(κ/κp, α/αp), one curve, force along the slip | drive.js:641–655 |
| Relaxation | 0.45 m, down to 12 % past the peak; sideways only; not load dependent | drive.js:637–638 |
| Camber | thrust 0.075 rad/rad, loss 18/rad² about a best lean of 0.03 rad | drive.js:97–99, 646–652 |
| Pressure | none | |
| Contact patch, side wall | none: no patch length, no sideways shift, no vertical spring (item 137) | |

What that means in tyre-test units [D]:

- Slope at zero slip = B·C = 3.18. Cornering stiffness ÷ load = 1.2 × 3.18 / 0.11 = **34.7 per rad (0.60 per degree)**.
- Braking stiffness ÷ load = 1.32 × 3.18 / 0.10 = **41.9**.
- At a quarter of peak slip the tyre already gives 66 % of its grip, at half 92 %. The curve is a cliff and a plateau.

Measured result [M]: understeer gradient 0.0–0.6 deg/g on every car but the two Carrys (about 1.0); step response 0.13 s; GT86 1.00–1.02 g and 100–0 in 31.6 m with ABS.

## 2. What real tyres do

**Slip stiffness.** The best data found is on real asphalt, from VTI's tyre test truck. Lund fitted a brush model to it [S1]:

| Tyre, dry asphalt, 4 kN | Braking stiffness ÷ load | Cornering ÷ load, per rad (raw; corrected) | Grip along / across |
|---|---|---|---|
| ContiSportContact 225/45 R17 | 36–39 | 29–35; 21–24 | 1.2 / 1.1 |
| ContiWinterContact 215/55 R16 | 25 | 24–28; 18–20 | 1.2 / 1.1–1.2 |

- "Corrected" takes out the sweep-rate error of the rig; both figures are the report's.
- Goodyear Eagle F1 255/45 ZR19 on a Flat-Trac: C = a3·sin(2·atan(Fz/a4)). a3/a4 = 2583 N/deg / 10 427 N at 33 psi, 2732 / 13 376 at 37, 2910 / 15 507 at 41, 3108 / 17 842 at 45 [S2]. At 37 psi and 4 kN that is 1500 N/deg = 21.5 per rad [D].
- A published MF5.2 file for a 205/60 R15 gives PKY1 −20.505, PKY2 2.028, PDY1 1.028, PDY2 −0.168 at 2.2 bar [S3]: 16.3 per rad at its rated load [D].
- So a road tyre is about 16–24 per rad. **The game's is about 1.5 to 2 times too stiff.**

**Peak slip angle.** Production tyres peak at 6–10°, and later as load rises. Milliken's data: 5.6° at 4.0 kN, 6.0° at 6.0 kN, 6.7° at 8.0 kN; F1 about 3° [S4]. Slicks have a narrower peak than street tyres; street tyres have a broad, forgiving one [S5].

**Load.** Same Milliken set: grip 1.10, 1.08, 0.97 across those loads [S4]. The Goodyear tyre falls from about 1.28 at 2 kN to about 1.08 at 10 kN (read off its fit plot, ±0.02) [S2]. PDY2 −0.168 says the same thing [S3]. The game's 0.12 is right in size, a little low for one of the three.

**Past the peak.** TRL's dry-road tests: peak about 1.2, **locked wheel 0.7–0.9** [S6], a ratio of 0.6–0.75 [D]. A TRB review puts the peak at 5–20 % slip and the drop at up to half, conditions not given [S7]. A figure for pure sideways sliding was not found. In Stanford's drifting Supra the rears held 0.73–0.95 while sliding at 40° [S8], against a peak near 1.0–1.1, so roughly 0.75–0.9 [D].

**Pressure.** Higher pressure shortens the patch (less stiffness at low load) and stiffens the carcass (more at high load). Peak grip shows no clear rule [S2]. For the sports tyre: 20 % pressure ≈ 10 % cornering stiffness [S2]. Vertical stiffness of a 225/45 R17 is 200 N/mm at 2.0 bar and 242 at 2.5 [S9].

**Relaxation length** = cornering stiffness ÷ side stiffness; the distance to 63 % of the force; roughly a wheel radius at rated load, 0.12–0.45 m, more with load [S10]. Camber thrust builds almost at once [S10].

**Camber.** Bias tyres give more camber thrust than radials [S11]. One student fit of test data put the best camber at −3.3 to −3.5°; others read the same raw data as best at 0° [S12]. No clean road-tyre figure was found.

**Speed.** Cornering stiffness does not care about rolling speed; grip does [S2]. On dry hot-rolled asphalt TRL saw locked-wheel grip flat with speed, on stone mastic asphalt falling [S6].

## 3. How good simulators do it, and what is cheap

- **Magic Formula with E.** y = D·sin(C·atan(Bx − E(Bx − atan Bx))). E lets the initial slope and the peak position be set separately. The game's version has no E, and that alone forces the 2× stiffness [D].
- **Normalised combined slip** (what the game has) is Pacejka's similarity method. Svendenius and Gäfvert take the same route from pure-slip data with no extra fitted numbers [S13]. Keep it.
- **Brush model** gives stiffness, peak, sliding and self-aligning torque from one patch. It fits the VTI data within its scatter [S1]. Costlier, and harder to shape past the peak.
- **Assetto Corsa** (community files, not Kunos papers): reference grip at a reference load, load exponents, peak slip that grows with load ("flex"), a falloff level and speed, camber and pressure gains [S14].
- **At 360 Hz:** the exponential relaxation step (drive.js:638) is stable at any speed, and the wheel step is semi-implicit through `t.D`. Lower slip stiffness makes both easier. E costs one extra `atan` per tyre: 1440 a second, nothing.

## 4. The gap, in the order a keyboard player feels it

1. **Too stiff before the peak.** The car snaps to its answer and has almost no understeer gradient, so there is no build-up to feel before the limit.
2. **Too much grip overall**, most of all in braking (GT86: 31.6 m against 38.7 m real, item 147). `muLong` is 10 % over `mu`; the measured tyres show 0–10 % [S1].
3. **Locked and spinning wheels lose too little** (0.86 against 0.6–0.75). Locking costs almost nothing now, so ABS and a careful foot are worth less than in life.
4. **One peak slip for all.** A 1967 bias-ply Mustang and a GT3 slick share 6.3°.
5. **No growth of peak slip with load:** the outside tyre should need a little more angle.
6. **Load reference by car mass, not tyre size.** Wide tyres get their benefit only through the hand-set `stagger`.
7. **Pressure** (small; mostly through heat, item 136). **Sideways shift of the patch** under the rim: about 4000 N ÷ 150 N/mm ≈ 27 mm, 3–4 % of the half track, so a little more transfer [E].

## 5. Recommended model

Per tyre, with n = Fz/Fz0:

```
mu    = mu0 · (1 − kL·(n − 1))                           as now, but Fz0 from the tyre
Ka    = Ca · Fz0 · sin(2·atan(n/p)) / sin(2·atan(1/p))   p ≈ 2.0 [S3]; 3.3 for the Goodyear at 37 psi [D]
ap    = ap0 · (1 + 0.10·(n − 1))                         Milliken: +20 % for twice the load [D]
slope = Ka·ap / (mu·Fz)                                  normalised; clamp 1.6 … 3.0
C from slide ratio (as now);  B = slope/C;  E = (B − tan(π/2C)) / (B − atan B)
relax = clamp(Ka / kSide, 0.15, 0.7) × (existing shrink past the peak)
```

Precompute C, B, E per tyre class and axle at n = 1, and leave the load effect on `ap` and `Ka` out of the first step: that keeps it to one curve lookup.
Lengthwise: same form, its own slope and slide ratio. Between the two, blend the slide ratio by the slip direction: `slide = (kn²·sLong + an²·sLat)/ρ²`.

| Class (from the `tyre` text in specs.js) | Ca, per rad | peak angle | peak ratio | slide lat / long | kL | kSide N/mm |
|---|---|---|---|---|---|---|
| Bias ply (Carry truck, '67 Mustang) | 11 [E] | 0.17 | 0.15 | 0.90 / 0.78 | 0.15 | 90 |
| Old or tall radial (AE86, S30, A110, Carry van) | 15 [E, near S3] | 0.15 | 0.13 | 0.88 / 0.75 | 0.14 | 110 |
| Road summer (GT86, Elise, 996, S2000) | 19 [S1, S3] | 0.135 | 0.12 | 0.86 / 0.74 | 0.12 | 140 |
| UHP (PS4S, P Zero, Super Sport) | 22 [S1, S2] | 0.125 | 0.11 | 0.85 / 0.72 | 0.12 | 170 |
| Semi-slick (Trofeo R, R888R, A052, Kumho V720) | 26 [E] | 0.115 | 0.10 | 0.83 / 0.70 | 0.10 | 190 |
| GT3 slick | 30 [E] | 0.105 | 0.09 | 0.82 / 0.68 | 0.09 | 210 |

- Everything in the table with no source mark is [E]: the order is sure, the values are not.
- **Deriving it:** class from the tyre name; Fz0 per axle = static axle load ÷ 2 × (section width ÷ the car's mean width)^0.8 [E], which replaces most of `stagger`.
- **Grip:** set `mu` and `muLong` last, per car, from the published skidpad and braking figures (item 147). Do not lower them on a guess.
- **Pressure** later, as one factor from tyre heat: Ka × (1 + 0.5·(p/p0 − 1)) [S2, slope D].

### Trial result [M]

| 38 runs | Fails | Step 90 % | β at 3 s, worst | Normal stop, median | Lift-off β, worst |
|---|---|---|---|---|---|
| Now | 1 (A110 balanced spins in the catch) | 0.13 s | 1.8° | 40.0 m | 3.4° |
| Slope 2.1, peak 0.125, grip unchanged | **0** | 0.20 s | 2.8° | 39.7 m | 5.5° |
| Same, and `mu` 1.02 / `muLong` 1.08 | 3 held-key failures (Viper, '67 Mustang, C7, all oversteer setup) | 0.23 s | 36° | 47.1 m | 8.8° |

**Real slip stiffness on its own passes every law and clears the one failure that is there today.** Cutting grip across the board does not; it needs a new bar balance and per-car figures.
The trial kept one curve for both directions and did not test the lower sliding grip.

## 6. Traps

- **Steering targets are tied to the peak.** `feelSlip` 0.13, `feelSlipMax` 0.24, `counterSlip` 0.03 (drive.js:156–163) assume a 0.11 peak. Make them `peak × 1.18`, `× 2.2`, `× 0.27`, or a held key will sit short of the grip on soft tyres.
- `absSlip` and TC (1.4 × peak) follow `peakRatio` by themselves. The held-S foot in index.html eases at a fixed 12 % slip: with a 0.13 peak ratio it would ease before the peak.
- Lower sliding grip lengthwise makes a locked front much worse. The no-lock law gets harder: re-check bias and FOOT on wet and snow.
- Lower sliding grip sideways makes snap oversteer. Do not go under about 0.82 lateral without driving it.
- E must stay below 1 and the curve must not cross zero at large slip. Test x from 0 to 50.
- `skids.js`, the tyre sound, `points.js` and `drift.js` read `work`/`marks` as multiples of peak slip. They keep meaning the same, but angles in degrees grow about 15 %.
- No grip term may look at body slip angle. Everything above looks at the tyre only, so the "nothing scripted" law holds.

## 7. Tests (before and after)

| Test | Now [M] | Pass |
|---|---|---|
| Pure side sweep, one tyre at rated load: slope ÷ load | 34.7 per rad × grip | within 10 % of the class value |
| Peak angle and ratio | 6.3°, 0.10 | class value ±5 % |
| Slide ÷ peak at 10 × peak slip, sideways / locked | 0.89 / 0.89 | class value ±0.03 |
| Friction ellipse: 50 % of peak braking held, side grip left | not measured | 0.85–0.90 of peak |
| Handling matrix, all cars, both setups, dry | 1 fail in 38 | 0 fails |
| Step steer 90 % | 0.12–0.17 s | 0.15–0.35 s, overshoot < 20 % |
| Understeer gradient 0.2–0.5 g at 80 km/h, balanced setup | 0.0–1.0 deg/g | rises on every car; final target in item 138 |
| Same run at 30, 60, 144 fps | n/a | path differs < 0.1 m over 10 s |

## Not found

Measured curves for a GT3 slick, a 1960s bias tyre or a 145R12 van tyre; side stiffness for any named tyre; a road-tyre grip-against-camber curve; sliding grip in pure cornering. TRL's report is encrypted, so S6 is from the search extract. SAE and Calspan full texts are paywalled.

## Sources

- S1 Lund/VTI brush model validation: https://lup.lub.lu.se/search/files/4374572/8627410.pdf
- S2 Goodyear authors, Extended Pacejka model: https://arxiv.org/pdf/2305.18422
- S3 205/60R15 MF5.2 file, seen only as a search extract (site refused a fetch): https://eng-tips.com/threads/pacejka-coefficents-for-lateral-dynamics.348016
- S4 https://en.wikipedia.org/wiki/Tire_load_sensitivity (quotes Milliken fig. 2.9; Wright)
- S5 https://jalopnik.com/2041549/street-tires-vs-racing-tires-difference-why-it-matters/ (search extract)
- S6 TRL PPR496 (search extract): https://www.trl.co.uk/uploads/trl/documents/PPR496.pdf
- S7 TRB SR 95 (search extract): https://onlinepubs.trb.org/Onlinepubs/sr/sr95/95-002.pdf
- S8 Stanford, drifting with tyre temperature: https://arxiv.org/html/2407.12989v1
- S9 Todoruț et al. (search extract): https://jesi.astr.ro/wp-content/uploads/2025/04/7_Constantin-Cosmin-Danci.pdf
- S10 https://en.wikipedia.org/wiki/Relaxation_length (quotes Pacejka, Cossalter)
- S11 https://en.wikipedia.org/wiki/Camber_thrust (search extract)
- S12 https://www.fsae.com/forums/archive/index.php/t-10979.html (forum, search extract)
- S13 Svendenius and Gäfvert, SAE 2004-01-1064 (search extract): https://doi.org/10.4271/2004-01-1064
- S14 https://www.overtake.gg/threads/tyres-once-again.134721/ (community, search extract)

## As built (2026-12-28)
`TYRE_KINDS` in `specs.js` (bias, old, road, fast, semi, slick; by each car's tyre name, or the garage's grade), `curveOf` in `drive.js` (Pacejka with E, one curve across and one along), relaxation from stiffness over side wall, the hands' slip targets and the foot's feel scaled with the tyre.
- **Handling matrix, 34 cars, both setups, dry: 0 fails of 68** (before: the A110 spun in the catch). Turn-in 0.22 s median, worst held-key slide 4 degrees, worst lift-off 8 degrees.
- **Wet and snow** (7 cars, balanced): nothing spins. The fronts lock for a moment without ABS: GT-R wet 0.08 s; on snow the Mustang 0.32 s, Carry van 0.37 s, GT-R 0.05 s. Not compared with the old tyres.
- **Gutter runs** work on every normal car (5-20 % over the road's own limit, the Elise in balanced under 1 %). The lab now starts them already turning.
- **AI traffic lab:** 11 contacts before and after, 2-3 % slower (the driver's weight).
- **Left out:** peak slip growing with load, load reference by tyre width, pressure, grip per car (147B): cars still corner and stop better than the real ones.
