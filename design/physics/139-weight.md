# 139. Weight: centre of gravity, inertias, driver, fuel, unsprung mass, transfer

Research only, 2026-12-28. Tags: **[S#]** sourced, **[D]** derived, **[M]** measured on a headless copy of the game's physics (see 135; the project itself was not edited), **[E]** estimate.

## 1. What the game does now

| Thing | Now | Where |
|---|---|---|
| Mass | kerb weight, less the weight cut, plus engine-swap kg | specs.js:480–507 |
| Driver, passenger, fuel | none | |
| CG height | 0.51 m for all, then × track ÷ 1.81 for every car with `likeTrack` (all but four) | drive.js:55, 267–269 |
| Yaw inertia | 0.21 m L², all cars | drive.js:56 |
| Pitch inertia | 0.13 m L² | drive.js:57 |
| Roll inertia | 0.13 m T² | drive.js:58 |
| Sprung and unsprung mass | one lump | |
| Transfer | through springs, dampers, bars and roll centres; lengthways through pitch | drive.js:776–796 |

What `likeTrack` does to the CG, in mm [M]:

| GT86 | GR86 | AE86 | A110 | RX-7 | Elise | 996 | GT-R | Carry truck | Carry van | '67 Mustang | Evo | C7 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 468 | 437 | 378 | 366 | 400 | 400 | 417 | 473 | **296** | **318** | 417 | 423 | 445 |

So all those cars share one side-to-side leverage: track ÷ (2 × CG height) = 1.77. A kei van corners with the leverage of a low sports car. It cannot tip, whatever the tyres do.

## 2. What real cars do

**CG height.** Measured and published:

| Car | CG, mm | Source |
|---|---|---|
| BRZ / FR-S | 450–457 | [S1, forum quoting Car and Driver, Road & Track] |
| C7 Corvette | 445–457 | [S1] (quotes disagree by half an inch) |
| 911 (991), Cayman | 475–483 | [S1] |
| 1963 Corvette | 419 | [S1] |
| Small saloon, US 1990s, mean | 519 | [S2] |
| Large saloon | 585 | [S2] |
| Large van | 698 | [S2] |

The GT86, GR86 and C7 are right in the game, by luck of their width. The narrow cars are 80 to 250 mm too low.

**Tipping leverage.** NHTSA's static stability factor is T ÷ 2H [S3]. Minivans average 1.24, SUVs 1.17–1.21 [S4, search extract]. The saloon means above work out at 1.39 and 1.25 [D].

**Turning inertia.** From NHTSA's measured cars, by sprung mass [S2, ratios D]:

| | yaw ÷ m L² | pitch ÷ m L² | roll ÷ m T² | yaw k² ÷ (a b) |
|---|---|---|---|---|
| Small saloon | .291 | .264 | .194 | 1.17 |
| Large saloon | .287 | .273 | .209 | 1.15 |
| Van | .288 | .275 | .213 | 1.15 |
| Supra A90 (Stanford) [S5] | .249 | | | 1.00 |
| **Game, all cars** | **.21** | **.13** | **.13** | .84–.89 |

Pitch and yaw inertia are near equal and about five times roll in the whole set [S2]. In the game pitch is well under two thirds of yaw. The game's cars turn like mid-engined racers, and nod and lean about twice as readily as real ones.

A simulator's owner-made data gives a 996 Carrera 2360 kg m² [S6, forum, unverified]; the game has 1557.

**Why k² ÷ (a b) matters.** At 1.0 a push at the front axle does not disturb the rear one at all: the car pivots about the rear axle. Below 1 the tail steps the other way a little and the car darts; above 1 the rear drags behind. Stanford notes most cars are similar in this ratio [S7]. Older American cars were far lower: 0.6 in 1954, 0.8 by 1969, 0.9 by 1980 [S8].

**Driver and fuel.** DIN kerb weight has 90 % fuel and no driver; the EU convention adds 75 kg [S9, search extract]. Petrol is 0.74 kg/L [E, common figure], so 50 L is 37 kg. In an 870 kg Elise the driver is 9 % of the car.

**Unsprung mass.** See 137: 28–60 kg a corner. It carries its own transfer straight to its own axle, with no spring in between.

**Transfer per g**, share of the weight: lengthways H ÷ L, sideways H ÷ T. With real heights: GT86 .18 and .28; Carry truck .30 and .52 [D].

## 3. How simulators do it

A rigid body with a full inertia tensor, wheels as separate masses. Most take the tensor from a box or from measured values. All of this is constants; the running cost at 360 Hz is nil. Driver and fuel are point masses folded in once when the car is built:

m = m₀ + Σmᵢ; H = (m₀H₀ + ΣmᵢHᵢ) ÷ m; I = I₀ + m₀d₀² + Σmᵢdᵢ² [D].

## 4. The gap, by how much it is felt

1. **Kei truck, van, old Mustang and AE86 do not lean or tip as they should.** Every narrow car has a sports car's leverage. Also blocks item 145.
2. **Cars nod and lean too quickly.** Roll and pitch inertia are about half to two thirds of real. Body moves look light.
3. **Turn-in is a little too quick, and alike in all cars.** Yaw inertia 15–30 % low. An Elise and a Mustang should feel different.
4. No driver: light cars 8–10 % too light, so too quick.
5. Fuel: a small, constant thing. Burn-off is not worth modelling (a 5-minute run uses a few kg [E]).

## 5. Recommended model

**Tried [M]:** each car's own CG height from the table below, yaw .25, pitch .21, roll .17, nothing else changed. **0 fails in 38 runs; today's build has 1.**

| | Now | With real weight |
|---|---|---|
| Time to 90 % of turn rate, median | .13 s | .17 s |
| Longest held slide angle | 1.8° | 1.8° |
| Trail braking, radius × | .64 | .65 |
| Whip-back after late catch, max | about 5° or a spin (A110) | 5.8° |
| Radius at 90 km/h, median | 62.6 m | 59.1 m |
| Carry truck roll per g | 2.1° | 4.1° |
| Carry truck dive in an ABS stop | 3.5° | 6.0° |
| '67 Mustang roll per g | 1.9° | 2.9° |

This is the safest change in the whole lane.

```
WEIGHT[car] = { cg, kYaw, kPitch, kRoll }          // own numbers, no likeTrack on cg
m   = kerb - cut + swap + 75 (driver) + fuel       // if kerb is "dry", add .74 * tank
cg  = (kerb*cg + 75*(cg + .10) + ...) / m          // a seated driver's middle is a little above the car's
Izz = kYaw   * m * L*L
Iyy = kPitch * m * L*L
Ixx = kRoll  * m * T*T
```
`likeTrack` may stay for bars, roll centres and diff clutches until 137 and 138 replace it.

| Car | CG mm | Yaw k | Basis |
|---|---|---|---|
| GT86 / GR86 | 460 / 455 | .25 | [S1] / E |
| AE86 | 500 | .25 | E |
| A110 (old) | 460 | .25 | E, rear engine: mass at one end |
| RX-7 | 470 | .23 | E, engine behind the axle |
| Elise | 470 | .22 | E, middle engine |
| 996 | 485 | .26 | E from the 991; engine hung behind |
| GT-R | 495 | .25 | E |
| Civic Type R | 530 | .27 | E, engine across the front |
| Carry truck / van | 550 / 600 | .24 / .26 | E |
| F599 | 480 | .24 | E, front-middle |
| Viper | 470 | .24 | E |
| 488 GT3 | 400 | .22 | E |
| '67 Mustang | 530 | .27 | E |
| Evo | 520 | .27 | E |
| C7 | 450 | .24 | [S1] / E |
| S2000 | 470 | .23 | E |
| 765LT | 440 | .22 | E |

The trial used .25 for all. The per-car spread is a further step and must be run again. Pitch k = .85 × yaw k; roll k .17 sports, .20 saloon and van [from S2, D].

If wheels become masses (137), use the *sprung* mass here and take 4 × m_u out, with m_u × H_wheel kept in the CG sum. Do not count them twice.

## 6. Traps

- `likeTrack` was put in to make narrow cars pass the handling bars. With the CG freed, roll stiffness must still balance: the bar solver has to be fed the new height, or the front/rear balance moves.
- A taller CG with today's grip still does not tip any car: the Carry van's leverage is 1.13 ÷ 1.20 = .94 g against .71 g of grip. Good. Any later grip rise must be checked against it (145).
- Kerb weights in specs.js come from mixed standards. A driver on top of an EU figure is double counting; check each source.
- Adding 75 kg slows every car by 5–8 %, and 141 and 147 must be tuned after it, not before.
- Multiplayer sends state, not specs. Everyone must run the same build.
- Heavier pitch inertia with today's damping lowers the damping ratio: pitch 21/13 gives √ → 21 % less. Dampers are due in 137 anyway.

## 7. Tests

| Test | Now | Pass |
|---|---|---|
| Handling lab, all cars, both setups | 1 fail of 38 | 0 |
| CG height, narrow cars | 296–417 mm | 440–600 |
| T ÷ 2H, Carry van | 1.77 | .9–1.1 |
| T ÷ 2H, GT86 | 1.77 | 1.75–1.85 (game's own track) |
| Pitch ÷ yaw inertia | .62 | .80–.95 |
| Yaw k² ÷ ab, GT86 | .84 | .98–1.05 |
| Step steer to 90 %, median | .13 s | .16–.22 |
| Roll per g, Carry truck | 2.1° | 3.5–5 |
| Roll per g, GT86 | 2.2° | unchanged ± .3 |
| Added driver, Elise 0–100 | 7.3 s | 7–10 % slower |
| Four static wheel loads sum to m g | yes | to 1 N |

**Not found:** measured CG of the GT-R, Elise, S2000, RX-7, AE86, Evo or any kei truck; measured inertias of any car in the game. NHTSA's full table (SAE 1999-01-1336) is behind a paywall. The game's tracks and wheelbases are the 3D models' own, and some are 5–10 % off the real cars.

## Sources
- S1 https://www.corvetteforum.com/forums/c7-general-discussion/3368461-an-important-overlooked-spec.html (forum, quoting magazines)
- S2 https://www.me.psu.edu/sommer/me481/notes_07_04.pdf (class means from SAE 1999-01-1336)
- S3 https://nap.nationalacademies.org/read/10308 (search extract)
- S4 https://crashstats.nhtsa.dot.gov/Api/Public/Publication/812444 and /809868 (search extract)
- S5 https://arxiv.org/html/2407.12989v1
- S6 Live for Speed forum car data (search extract, unverified)
- S7 Bobier and Gerdes, Stanford, on envelope control (search extract)
- S8 B. Wiegand, mass properties and automotive design, slides 4 (slideshare)
- S9 https://www.evo.co.uk/features/21040/what-is-kerb-weight-and-how-much-does-your-car-weigh (search extract)

## As built (2026-12-28)
`WEIGHTS` in `specs.js`: own centre of gravity and yaw inertia for all 34 cars, pitch .85 of yaw, roll .17 (.20 for tall cars), a 75 kg driver. Brake bias from each car's own height over wheelbase. `likeTrack` stays for bars, roll centres and diffs.
- **Changed from the sheet:** '67 Mustang yaw .21, S30 .22 (the sheet's own source puts cars of 1969 near 0.8); with .27 the Mustang turned in too slowly (0.52 s, limit 0.45).
- **Left out:** wheels as separate masses (137), fuel (kerb weights mostly include it), checking whether each kerb weight already includes a driver.
- Tall kei vans no longer gain from a gutter: their inner wheels go light. Dropping into a gutter at 5 degrees leans them 20-24 degrees (lab limit 18).
