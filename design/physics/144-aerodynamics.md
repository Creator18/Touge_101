# 144. Aerodynamics: drag, lift by ride height, pitch and yaw, side force

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (see 135; the project was not edited), **[E]** estimate.
The `car-aero` skill already holds deep research on this (its `references/research.md` and `cars.md`). This sheet adds only what is missing. Wind, gusts and wakes are item 133.

## 1. What the game does now

Better than most of the car. Each car has its own drag, lift and balance; areas are measured from the 3D model.

| Thing | Now | Where |
|---|---|---|
| Drag | ½ρ·CdA·V², more in yaw: ×(1 + 2 sin²β) | drive.js:515 |
| Side force, turning moment, turn damping | yes | drive.js:516–519 |
| Lift or downforce per axle | yes, through the springs | drive.js:522–528 |
| Ride height | ×(1 − h·dz), held between 0.8 and 1.25 | drive.js:524 |
| Bottoming, stall | none: lower is always better | |
| Lift in yaw | falls with forward speed only | |
| Moving wings | none (765LT, 996, Panamera, C7 fixed) | |
| Speed limiter | none | |
| Air density | fixed 1.2 | 133 |

What the air is worth in a steady corner, side grip in g [M]:

| | 120 km/h, with / without lift | 160 km/h |
|---|---|---|
| GT86 (kit wing) | .96 / .94 | 1.02 / .98 |
| RX-7 (lifts) | .98 / 1.00 | 1.00 / 1.04 |
| '67 Mustang (lifts) | .83 / .86 | .86 / .90 |
| Viper ACR | 1.32 / 1.25 | 1.32 / 1.24 |
| 488 GT3 | 1.52 / 1.38 | 1.49 / 1.28 |

On a touge road (60–110 km/h) a road car gains or loses 1–3 % of its grip to the air. Only the race cars and the ACR care. **This is the lowest-value item in the lane.** Say so before spending on it.

## 2. What real cars do, beyond the skill's notes

**Lift in yaw.** Side wind raises lift and shifts it between the axles [S1]. A tunnel study of four vehicle kinds, 2026: on a small lorry lift grows almost in a line from 0° to about 40° of yaw, then falls; the saloon's is mostly at the rear [S2]. On the saloon the turning moment pushes the nose downwind at all angles below 85°; on the box lorry it is near zero to 25° and then turns the nose *into* the wind [S2]. The Carry van is a box: it should not have the car-shaped moment it has.

**Drag in yaw.** A saloon went from Cd 0.258 to 0.277 at 10°, +8 % [S3]. The game gives +6 %. Good.

**Wings in yaw.** Yaw lowers a wing's downforce, more so near the ground [S4]. No figure found. By simple sweep it goes as cos²β, which the game already has through forward speed.

**Close to the road.** Splitters gain until they nearly touch, then lose about 30 % on contact [S5, forum].

**Moving wings.** 997: spoiler up at 120 km/h, down at 60 [S6, forum]. New 911: a first stage at 90, high at 170 [S7]. McLarens stand the wing up under braking as an air brake [E, well known; no figure found].

**Where drag acts.** Published lift figures are measured at the axles, so the push of drag above the road is already inside them. The game's sums (total force × CG height) are right as they are. Do not add a drag moment.

## 3. How simulators do it

Tables: downforce and drag against front and rear ride height, with multipliers for yaw and roll (Assetto Corsa's patch, iRacing) [S8, in the skill]. For this game one extra factor per effect is enough. Cost: nil.

## 4. The gap, by how much it is felt

1. **Carry van's moment in a slide.** A box should resist, not feed, a slide. Slightly felt above 80.
2. **Race cars bottoming out** on a dip or under hard braking: downforce should drop, not rise. A short loss of front grip at 150+.
3. **Air brake and pop-up spoilers.** Mostly to look at.
4. **Top speeds** of a few cars are over by 9–15 % (Supra, GR86, Stingray, RX-7), in part for want of the maker's limiter.
5. Lift in yaw: 1–2 % of weight in a 30° slide at 100 km/h [D]. Not felt.

## 5. Recommended model

```
// A. ride height with a floor
near(dz) = clamp(1 - h*dz, .8, 1.25) * (1 - .3*smooth((dLow - clearance)/.015))
           // clearance = static gap + dz at that axle; dLow .025 m; only when h > 0
// B. yaw lift, all cars
clLift  += -.5 * area * |sin b| * (.35 front, .65 rear)           [E]
// C. box bodies (Carry truck and van)
copAhead = .12 -> -.02                                            [E from S2; undone in 133: measured data says otherwise]
// D. moving parts, as a second set of numbers per car
765LT:     brake > .3 and v > 100 km/h: rear clA +.5, cdA +.35     [E]
996:       v > 120 up, < 60 down: rear lift x .3                   [E from S6]
Panamera, 981: v > 100 up                                        [E]
// E. limiter: throttle fades out over the last 3 km/h
Supra 250; Panamera none; Civic none; Evo none; Kei cars 140      [E: kei limit is the common Japanese figure]
```

Static gaps: 488 GT3 60 mm front, Viper ACR 70, others not needed [E].

Per type: road cars B only. Kei: B, C, E. Race cars and ACR: A, B. Cars with moving parts: D.

**Recommended order in the list: after everything else.** The two that take minutes are C and E.

## 6. Traps

- A stall with a sharp edge makes the car porpoise. Spread it over 15 mm, and test with 137's wheel masses in.
- More rear lift in yaw feeds slides: run `held150` and `catchSlide`.
- An air brake moves load to the rear while braking: good for stability, but check brake bias at speed.
- Changing `copAhead` on the vans alters `held150`; it can only help.
- The GT86 in the game is drawn and rated with an ARS wing kit. It is not a stock car; 147 must compare it on that basis.
- Never raise Cd to hit a top speed (the skill's law). A limiter is honest.
- Real mass (139) changes no top speed on the flat by more than 1 %.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| aero-lab `vmax` | 5 cars over | all within ±10 %, or explained |
| `held150`, balanced | passes | passes |
| Carry van, 30° slide at 90: moment | feeds the slide | near zero or resists |
| 488 over a 60 mm dip at 180 | downforce up | down 15–30 % for under .3 s, no bounce after 2 swings |
| 765LT, 200–100 km/h stop | – | 3–6 % shorter than with the wing still |
| Side grip at 160 less at 80, 488 | +.10 g or more | same |
| Drag +% at 10° yaw | +6 | 5–12 |

**Not found:** downforce against yaw for any GT3 car, McLaren's wing figures, lift in yaw in numbers for a sports car (the 2026 study shows it as a graph only).

## Sources
- S1 Cranfield thesis, https://dspace.lib.cranfield.ac.uk/items/474017eb-36d3-4253-88ad-6d595b75b33e/full (search extract)
- S2 https://re.public.polimi.it/retrieve/015c4d62-e4be-4157-a4cc-5af6d807e5df/1-s2.0-S0167610526002473-main.pdf (Araya Reyes and others, J. Wind Eng. 277, 2026)
- S3 DrivAer study, https://mdpi.com/1996-1073/13/2/320 or a paper in the same search (search extract)
- S4 https://dspace.lib.cranfield.ac.uk/handle/1826/12288 (search extract)
- S5 https://grassrootsmotorsports.com/forum/grm/how-to-build-an-effective-splitter-for-only-100/201214/page1 (forum, search extract)
- S6 https://rennlist.com/forums/997-forum/559213-rear-spoiler-deployment-facts.html (forum, search extract)
- S7 https://www.carsales.com.au/editorial/details/porsche-uncorks-secrets-behind-new-911s-active-aero-117120 (search extract)
- S8 the `car-aero` skill, references/research.md, section 6


## As built (28 Dec 2026)

- **A, floor:** the two GT3 cars (60 mm) and the ACR (70 mm) lose up to 30 % of an axle's downforce when it is all but touching, over 15 mm.
- **B, lift in a slide: left out.** At .5 it spun the Elise on a held key at 150 km/h in the oversteer setup and loosened most cars there; at .25 it still tipped the Elise over. No measured figure exists and it can't be felt.
- **C, boxes:** the Carrys' side air pushes at the middle.
- **D, moving wings:** 996, 981 and Panamera spoilers rise with speed; the 765LT's wing stands up when braking hard above 100 km/h. The forces only: the wings on the models do not move.
- **E, limiter:** the Supra only, gone with a tuned engine. The Carrys never reach 140, so they need none.

| Test | Before | Now | Bar |
|---|---|---|---|
| 488 through a 60 mm dip at 180 | gained | loses up to 21 %, below normal for .47 s in all, settles in two swings | 15 to 30 %, under .3 s: **longer** |
| 765LT, 200 to 100 km/h | 68.2 m | 65.3 m (4.3 %) | 3 to 6 % |
| Truck, moment in a 30 degree slide | +107 N m | -3 | near 0 or resists |
| Van | -49 | -255 | resists |
| Supra top speed | 292 | 248 | 250 |
| Held key at 150, balanced, all cars that reach it | pass | pass | |
| 34 cars, both setups | 68 of 68 | 68 of 68 | |
| Kerb lab | 33 miss | 33 miss | |

Still over their real top speed: GR86 +13 %, RX-7 +12 %, 765LT and Stingray +9 %; C7 +7 %. The GT86 is 10 % under because of its wing kit. Not fudged. Auto drive's lab is unchanged.
**Not tested:** races, multiplayer, split screen, driving by hand.
