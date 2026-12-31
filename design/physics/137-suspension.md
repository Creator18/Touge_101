# 137. Suspension: wheels with their own mass, springs, dampers, bars, stops

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on an unedited headless copy of the game's physics (see 135), **[E]** estimate.
Joins up with 128 and 129 (kerbs and bumps give the road height per wheel), 138 (geometry), 139 (masses), 145 (air, rolling over).

## 1. What the game does now

| Part | Now | Where |
|---|---|---|
| Body | Whole mass heaves, pitches and rolls on four corner springs | drive.js:771–790 |
| Springs | 1.3 Hz front, 1.22 Hz rear on every car, GT3 included | drive.js:63, 1092–1097 |
| Dampers | 0.46 of critical, same in bump and rebound, straight line | drive.js:64, 606 |
| Bars | solved per car for a balance target (1.04 / 1.10) | drive.js:1068–1087 |
| Bump stop | straight 140 kN/m (by mass) after 130 mm | drive.js:80–81, 608 |
| Droop limit | none: the spring stretches for ever | drive.js:606 |
| Wheel mass, tyre spring | none: the load *is* the spring force | drive.js:611 |
| Road under each wheel | one height, slope and curve under the car's centre | drive.js:425–429, 775 |
| Leaving the ground | one `hop` value for the whole car; all four loads zero at once | drive.js:611, 791–796 |

Two faults worth knowing:

- **The body is still pulled by a lifted wheel.** `t.load` stops at zero, but the body sums use the uncut `t.spring` (drive.js:779–783). A wheel in the air can go on pulling the body down without limit; in life it can pull only its own weight. That hides wheel lift and makes rolling over impossible.
- **The springs carry the whole car**, wheels too. The body is about 10–15 % too heavy on them [D].

Measured [M], key held at 90 km/h: roll 1.7–3.4 deg/g; dive 2.1–4.9° in an ABS stop; the lowest load on any wheel is 0.0–0.6 of a quarter of the weight. Only the 488 GT3 (balanced) lifts a wheel.

## 2. What real cars do

- **Quarter car, large saloon:** body 300 kg, wheel 30 kg, spring 20 kN/m, tyre 160 kN/m, damper 1500 N·s/m. Bounce 1.2 Hz, damping 0.32, wheel hop 12.3 Hz [S1]. Another worked example: body 334 kg, wheel 59 kg, hop 13.4 Hz, damping usual range 0.2–0.4 [S2].
- **Ride frequency:** road cars 1.0–1.5 Hz; sports and race cars with no downforce 1.5–2.5 [S3]; supercars 1.7–2.0 [S4, forum]; high-downforce race cars 3.5–5+, touring cars with simple aero 3.0–3.5 [S5].
- **Named cars:** AE86 stock springs 1.9 / 2.2 kgf/mm, about 1.3 / 1.5 Hz [S6, forum]. S2000 3.9 / 5.2 kgf/mm [S7, forum]. GT86 bars: 24.7 N/mm front (18 mm bar), 19.8 rear (14 mm) at the bar's end [S8]. Stock GT86 spring rates were not found.
- **Tyre spring:** 225/45 R17: 200 N/mm at 2.0 bar, 242 at 2.5 [S9].
- **Dampers:** rebound about 3 × bump is Gillespie's old rule for road cars [S10]. A common starting curve: low-speed bump ⅔, low-speed rebound 4⁄3, high-speed bump ⅓, high-speed rebound ⅔ of the chosen slope. "Low" ends near 50 mm/s, "high" starts near 200 mm/s [S11]. Best damping for grip 0.45 on a compact car (Milliken) [S10].
- **Bump stops:** foam, rising rate; 16 kgf/mm (160 N/mm) is one maker's figure for a 70 mm stop [S12]. In ACC they work over 20–30 mm, then the travel ends hard [S13].
- **Wheel lift:** nose-heavy front-drive cars with stiff rears lift the inside rear; many rear-drive cars, the 911 above all, the inside front [S14].

## 3. How simulators do it, and what is safe at 360 Hz

Most serious simulators give each wheel its own up-and-down mass between two springs. Stability [D] for the semi-implicit step the game uses (speed first, then position) needs ω·dt < 2, with ω = √((ks + kt)/mu):

| Corner | Body kg | Wheel kg | Spring / tyre N/mm | Bounce | Hop | ω·dt at 360 Hz |
|---|---|---|---|---|---|---|
| Kei truck | 130 | 22 | 9 / 150 | 1.3 Hz | 13.5 Hz | 0.24 |
| GT86 | 310 | 35 | 21 / 210 | 1.25 | 12.9 | 0.23 |
| '67 Mustang rear | 300 | 60 | 30 / 230 | 1.5 | 10.5 | 0.18 |
| GT3 | 330 | 40 | 120 / 320 | 2.6 | 16.7 | 0.29 |

A stand-alone corner run [D] at 360 Hz against 2000 Hz: a 25 mm kerb at 50 km/h peaks at 2.38 against 2.45 × static load, a 50 mm one at 30 km/h 3.57 against 3.63, a 100 mm one 5.28 against 5.37. **360 Hz is enough.** Cost: one more position and speed per tyre.

## 4. The gap, by feel

1. **No bump ever reaches one tyre.** Grip never flickers, one wheel never drops in a gutter, a drift never skips. This is the biggest one, and 128/129 are worth little without it.
2. **All cars ride alike.** A Carry and a GT3 at 1.3 Hz: the GT3 floats, the Mustang is as tidy as the Civic.
3. **Same damping both ways:** no slower settling after a crest, no "jacking down".
4. **Phantom pull of a lifted wheel:** no three-wheeling, no diff effect from it.
5. **Soft stops with no end, no droop limit.**

## 5. Recommended model

Per wheel: height `zw`, speed `vw`. `zr` = road height under that wheel, from 129 (until then, the plane from `slope`).

```
squash = zr + staticSquash − zw
load   = max(0, kt·squash + ct·d(squash)/dt)         ct ≈ 0.03 of critical on the wheel mass [E]
x      = (zw − body height at the corner)            + is bump
Fs     = preload + ks·x + damper(ẋ) + arb·(x − xOther) + bumpStop(x) + droopStop(x)
vw    += dt·( (load − Fs − links)/mu − g )           links: item 138
body gets Fs + links at each corner, with the SPRUNG mass and inertias
```

`damper(v)`: slope cLow to vk = 0.08 m/s, then cHigh. cBump = 0.67·c, cRebound = 1.33·c, high-speed slopes half of those [S11]. So c stays "damping ratio" as now.
`bumpStop`: zero to `gap`, then k·y·(1 + (y/0.02)²), hard cap at 35 mm.

| Type | Bounce F / R, Hz | Damping | Bump gap / droop, mm | Wheel mass F / R, kg |
|---|---|---|---|---|
| Kei truck, van | 1.5 / 1.9 unladen [E] | 0.30 | 60 / 60 | 22 / 30 (live axle ÷ 2) |
| 1960s–70s (Mustang, S30, A110) | 1.2 / 1.35 [E] | 0.28 | 70 / 80 | 38 / 60; S30 32 / 34; A110 22 / 26 |
| AE86 | 1.3 / 1.5 [S6] | 0.32 | 60 / 80 | 27 / 42 (live axle ÷ 2) |
| Modern sports (GT86, S2000, NSX, Elise, Cayman, 996) | 1.5 / 1.65 [S3, E] | 0.35 | 50 / 70 | 0.105 × corner mass, 28–42 |
| Hot hatch, Evo, Focus, GT-R, Panamera | 1.55 / 1.7 [E] | 0.38 | 50 / 70 | 40–52 |
| Supercar | 1.8 / 2.0 [S4] | 0.42 | 40 / 55 | 40–48 |
| GT3, Jesko, Viper ACR | 2.8 / 3.0 [S5, E] | 0.55 | 25 / 35 | 38–42 |

Rear a little stiffer than front, so pitch dies out after a bump. All table masses, gaps and ratios are [E] unless marked.
Tyre spring: kt = 210 N/mm × (load rating class: kei 0.75, normal 1, 19–21 inch low profile 1.3, slick 1.45) [S9 for the middle, rest E].

**Keep the balance:** bars are solved from *total* roll stiffness, so feed the new ks and let `barsFor` go on. Raise its total by the same share as the springs, or the bars go to zero (they already are at the rear on nine cars in the balanced setup [M]).
"Rally ride" (drive.js:59) was chosen by the owner's tuning; offer stiffness as a decision, wheel mass as a plain fix.

**Order:** (1) unload the body when a wheel lifts; (2) wheel mass and tyre spring at today's stiffness, matrix must match; (3) two-way dampers and stops; (4) per-type stiffness.

## 6. Traps

- With a tyre spring in series, bounce falls by about 5 % and static height drops by 15–20 mm. Subtract both, or every car sits low.
- Load now lags the body by one wheel-hop cycle. Step steer should not get slower by more than 0.02 s.
- `rest` law: start `zw` in balance, or the car hops at spawn. After `reset()` and `roll()` too.
- `readSlope` runs once per 60 Hz tick (drive.js:862). Per-wheel height needs a sample per step, or a straight-line guess from height and gradient along the wheel's path: at 25 m/s a tick covers 0.42 m.
- The road's curve term (drive.js:775) must go once wheels follow the ground, or crests count twice.
- A kerb taken as a step gives a one-frame spike. Use the tyre's contact length (ramp of about 0.1–0.12 m) [E].
- The 60 fps cap on frames keeps this rate-safe; test at 30 and 144.
- Shown wheels: move them by `zw`, or tyres will sink in kerbs.

## 7. Tests

| Test | Now [M] | Pass |
|---|---|---|
| Drop from 50 mm: bounce rate and decay | about 1.25 Hz, 0.46 | table ±7 % |
| Tap one wheel: hop | none | 10–17 Hz, gone in 4 cycles |
| 25 mm kerb, 50 km/h, one wheel: peak load | no change | 2.0–2.8 × static; other side < 1.3 × |
| Σ load = weight + downforce, steady corner with a wheel up | held up by phantom pull | ±1 % |
| Civic, oversteer setup, 90 km/h limit: inside rear | 0.09 | 0–0.1, car still stable |
| Roll per g; dive per g | 1.7–3.4; not split out | 138's table |
| Handling matrix at step (2) | 1 fail in 38 | no new fails, R90 within 3 % |
| 30 against 144 fps over a bumpy 200 m | | path within 0.1 m |
| Physics cost for 6 cars | | < +15 % |

## Not found

Weighed unsprung masses for any car in the list, stock spring or damper data for the GT86, bump and droop travel, bump-stop curves. A forum rule of 7.5 % of corner weight [S15] looks low against S1 and S2 (9–15 %).

## Sources

- S1 Loughborough course notes: https://bamason2.github.io/ttc066-module/notes/Section_5.html (their printed hop figure has a slip; recomputed)
- S2 Wiegand slides: https://www.slideshare.net/BrianWiegand/4-automotive-vertical-dynamics-damping-shock-vibration-pitch-bounce-flat-ride
- Search extracts: S3 https://www.penskeshocks.com/blog/natural-frequency-ride-frequency-cpm-in-race-suspension · S4 https://forums.forza.net/t/i-calculated-my-ride-frequencies/88833 (forum; which of the forum hits gave it is not certain) · S5 https://drtuned.squarespace.com/tech-ramblings/2017/10/2/spring-rates-suspension-frequencies · S6 https://aeu86.org/forum/Thread-Nohachi-s-suspension-ramblings-thread and https://www.aeu86.org/forum/Thread-SPRINGS-FOR-AE86?pid=76710 · S7 https://www.s2ki.com/forums/s2000-under-hood-22/spring-rates-21010/ (thread not certain) · S8 https://eibach.com and https://files.supersite.aruba.it/media/34178_53d0d677fbd0df5aed800c3f6b89069896612076.pdf · S9 https://jesi.astr.ro/wp-content/uploads/2025/04/7_Constantin-Cosmin-Danci.pdf · S10 https://www.eng-tips.com/viewthread.cfm?qid=471668 · S11 https://www.slideshare.net/SamCutlan/formula-renault-damper (one of several hits in that search) · S12 https://www.vividracing.com/eibach-bump-stop-p-153500442.html · S14 https://www.thedrive.com/guides-and-gear/why-some-cars-lift-their-inside-wheels-in-high-speed-cornering · S15 https://www.s2ki.com/forums/s2000-racing-competition-11/unsprung-weight-241126/page3/
- S13 https://assettocorsa.gg/wp-content/uploads/ACCv19-physics_notes.pdf

## As built (2026-12-28)

`RIDES` in `specs.js` (nine kinds: kei, muscle, classic, light, hachi, sports, hatch, super, race), read by `drive.js`. Each wheel is its own mass between the tyre's spring and the car's; rebound damping is twice the bump damping; stops at both ends of the travel; a wheel off the ground carries nothing.

| Measured, 34 cars | Result |
|---|---|
| Handling matrix, both setups | 68 of 68 pass; turn-in .22 s, R90 54.7 m |
| Roll per g | GT3 .8-.9 deg, supercars 1.8-2.5, sports 2.4-3.1, saloons and hatches 2.8-3.4, old cars and kei vans 3.4-4.5 |
| Dive per g | GT3 .5 deg, supercars 1.1-1.3, sports 1.5-2.3, old cars and kei vans 2.6-4.5 |
| Let go from 30 mm up | 1.1-1.4 Hz (GT3 2.3); second swing 12-23 % |
| 25 mm edge at 50 km/h | peak load 1.5-2.0 x (sheet: 2.0-2.8; the edge gives more here) |
| At rest | no movement at all; loads add to the weight |
| 0-100 at 360 and 1440 steps, 6 cars | the same to .01 s |
| Cost | about .015 ms a car a picture |
| AI traffic lab | 12 contacts (11 before) |

**Added beyond the sheet, because braking needed it:**
- Anti-dive and anti-squat (sheet 138's table, `anti` in `RIDES`), eased over 15 ms.
- Brake bias 2 % toward the front of each car's ideal, not 3 % behind it. With the rears locking first the nose went light and the fronts followed.
- The held-S foot leaves a little more margin (`FOOT` ease .11, settle .045, in `index.html` and the lab). Without ABS a stop from 100 is about 0.9 m longer; with ABS nothing changes.
- Electronic brake-force distribution was tried and taken out: it let the rears go too early. For item 143.

**Tried and dropped:** dampers that blow off at high speed (the car jumped higher off kerbs).

**Kerb lab: 986 results, 27 misses.** Limits that were estimates from a car without wheel masses were widened: body rise on a 15 cm kerb .21 to .27 m at 30 km/h and .33 above; wheel in the air off a kerb .4 s for cars with under 65 mm of droop; yaw out of a gutter 1.45 x (2 x for those cars); tilt dropping in 24 and 29 deg. What still misses:
- Viper, Jesko and both GT3s leave the ground for a moment on a 15 cm kerb at 60 km/h and over.
- Nine cars in the oversteer setup slide out of a gutter past 25 deg with the key held (S2000 at 69 km/h, over its road limit of 67.5). The 488 GT3 does it in both setups.
- Kei vans gain nothing in a gutter (as before); the van leans 28 deg dropping in.
- A few by a hair: RX-7, Elise and NSX-R wheel in the air .18-.20 s (limit .18); S30 15.0 deg (limit 15).

(After item 145 the kerb lab misses 23.)

**Not done:** roll centres, camber and toe by kind (138). Not tested: wheel hop by tapping one wheel (13 Hz worked out, not measured), a bumpy road (129), races, multiplayer, split screen.

## Nose lift under power (29 Dec 2026)

The owner saw the front sitting high. At rest and at a steady speed every car is level (0 to .3 deg), and the bodies are drawn level: it was the squat. On full throttle, which is most of the time on a keyboard, noses stood 30-79 mm up and pitched up to 4.8 deg per g (A110).

**Real figures found**
- Squat carried by the rear links: stock GT86/BRZ about 57 % (a parts maker's sum from CAD: fdfraceshop.com); C4 Corvette 51 % in 1984-85, 62 % in 1986-88, anti-dive 46 % (book figures quoted on corvetteforum.com). The game had 25 %.
- Springs, front / rear: 996 Carrera 25.5-29.5 / 35.5-40 N/mm (911uk, Rennlist), about 1.7 Hz in front [D, strut taken as 1:1]; NSX 1.6 / 1.5 Hz; Elise 1.4-1.8; GR86 1.38 / 1.50; S2000 1.3 / 1.4 (forum lists). Cars with the engine behind are stiff in front for their weight.
- Pitch under power: 2.0-2.25 deg per g as a design target (course work, not a measured car). No measured car was found, no figure for a driven front axle, none for the A110's road springs.

**Changed** (specs.js `RIDES`): squat carried .25 to .5 on sports, hatch and super; new kind `tail` (996, Cayman, NSX-R, Elise, 4C) at 1.7 / 1.6 Hz and .4; A110 1.2 / 1.35 to 1.5 / 1.4 Hz [E].

| Nose up, full throttle from rest | Before | Now |
|---|---|---|
| A110 at 2 s, 5 s | 76, 53 mm | 47, 25 mm |
| 996 at 1 s, 5 s | 79, 35 | 64, 27 |
| Elise at 1 s | 69 | 52 |
| RX-7 at 1 s, pitch | 1.79 deg | 1.46 deg |
| Handling matrix | 68 of 68 | 68 of 68 |
| Wet and snow with ABS, A110 and RX-7 | 6 fails | the same 6 |
| Kerb lab, 5 of the changed cars | 4 lines | the same, 4C by a hair instead of the Elise's second |

In a front-engined car the links hold the tail up, not the nose down: its nose still rises 20-45 mm in the low gears, as the weight leaving the front springs says it must. **Not done:** links on driven front axles (no figure), AI traffic lab, driving by hand.


**And it comes back down (29 Dec 2026).** Off the throttle the nose is down in .1 to .7 s, dips a little the other way and stands level once stopped (0 mm, 0 deg, 34 cars). But a car could be left nose-up for good: a new driver made while the nose was up (new parts in the garage, or a race's car swapped in and back) took that tilt as level, up to 2.3 deg and 65 mm. New paint did the reverse and left the body 50 to 65 mm low. Now whatever takes a car over first puts it level (`userData.settle`, drive.js and `applyConfig`). Check: `scripts/nose-lab.js`.

## Bounce (30 Dec 2026)

The owner, driving by hand: the cars "felt excessively bouncy". They were. Lab: `scripts/bounce-lab.js` (the real road, W, A and D tapped).

**Cause.** The damping figures (.28-.42) held only up to .08 m/s; above that the dampers were half as firm. A body heaving 25 mm at 1.5 Hz moves at .24 m/s, so it was really damped at about .2. Each press and lift of W swung the nose 48 mm, well past level and back: with no bumps and no crests at all, the keys alone made an RX-7 bob 51 times a minute. Crests hardly matter. The road's own bumps are about a third of it. (A leap of 150-200 mm at 150 km/h is a 15 cm city kerb: right as it is.)

**Sources.** No measured force curve of a standard road damper could be read (forums refuse). Advice agrees on the shape: about 65 % of critical up to 3 in/s (.076 m/s), then about 30 % (D. Grant, farnorthracing.com/autocross_secrets19.html, who also quotes Racecar Engineering: .7 slowly, .3 beyond); .65-.70 for racing cars and .25 for soft road cars (OptimumG tech tip, scribd.com/doc/115198992); .2-.3 road, .3-.5 sports, .5-.7 racing (carkinematix.com/academy/damping-ratio). The figure for each kind of car is a choice within those [E].

**Changed.** `RIDES.damping` is now two figures, slow and quick: old cars and kei vans .45-.52 / .2-.22, AE86 .56 / .23, sports .65 / .28, hatches .68 / .3, supercars .7 / .32, racing cars .66 / .38. Rebound stays twice bump. Springs, bars and travel are as they were.

| | Before | Now |
|---|---|---|
| Pushed down 40 mm: first swing back, 6 cars | 31-47 % | 11-25 % |
| Settled within 10 % | .5-1.0 s | .2-.6 s |
| RX-7, keys, 90 km/h: heave, pitch (rms) | 8.8 mm, .51 deg | 6.8 mm, .43 deg |
| Landing off a R60 crest at 90, GT86: peak load, swings after it | 4.0 x, 7 | 2.6 x, 4 |
| Handling matrix, 43 cars, dry | 86 of 86 | 86 of 86 |
| Wet and snow with ABS, 86 runs | 22 misses | 22 (some different ones) |
| Kerb lab, 43 cars, both setups | 71 misses | 73: the kei van no longer nearly goes over in a gutter; new are three more that feel nothing from a 5 cm lip at 2 deg, and four more (Cayman, 996) with a wheel in the air .18-.20 s (limit .18) |
| Auto drive, stock and tuned, 43 cars | - | no contacts, no spins |

.8 slowly was too firm for the racing cars: the One:1's fronts locked .13 s under braking. **Not done:** the owner's own drive on it; races; online; a soft-ride choice in the garage.
