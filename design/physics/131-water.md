# 131. Water: film, puddles, aquaplaning, drying

**Identity:** a wet road that is fine slowly and gets worse with every 20 km/h; a pool that does nothing at 40, tugs at 80 and takes the front wheels away at 110, then gives them back.
**Not this:** one grip number for "wet"; a puddle that is as slippery at a crawl as flat out; ice.

Research only (2026-12-28). **[S]** sourced, **[S*]** search extract only, **[D]** derived, **[E]** estimate.

## 1. What the game does now

| | now | where |
|---|---|---|
| Wetness | one number for the whole world, 0 to 1, up over 14 s, down over 70 s; rain gives 0.6, a storm 1 | climate.js:178 |
| Grip | 1 − 0.24·wet, **at any speed** | climate.js:182 |
| Puddles | soft patches some 9 m apart, only when wetness is over 0.4; up to 30 % less grip, **at any speed**; no drag | world.js:206-228 |
| Drawn the same | yes: the shader uses the same field | world.js:229 |
| Under a tunnel's roof | dry | world.js:703 |
| Tread | the garage's slicks and semi-slicks gain grip in the wet as in the dry | specs.js `TYRE_GRIP` |
| Tyre heat | rain does not cool it | drive.js:697 |

At 60 km/h the plain wet figure is right (below). What is missing is **speed, depth and tread**.

## 2. What real water does

### Three stages
1. **Damp and wet film.** Water in the road's pores; the tyre still touches, but slides on less.
2. **Part lifted.** Water piles up in front faster than the grooves drain it; the contact patch shrinks from its front edge.
3. **Floating.** Water carries the tyre. It neither steers nor brakes, and may stop turning.

### Grip against speed
Fits used by accident investigators [S][1], V in m/s: dry peak .95 − .0027V, dry sliding .85 − .004V; wet peak .75 − .0053V, **wet sliding .70 − .008V**.

| km/h | wet ÷ dry, peak | wet sliding ÷ wet peak |
|---|---|---|
| 30 | .76 | .89 |
| 60 | .73 | .86 |
| 90 | .70 | .81 |
| 120 | .67 | .75 |

[D]. So wet costs a quarter at town speed, a third at 120, and **a slide costs more the faster it is**.

Bosch 1996, new tyre / worn to 1.6 mm [S][2]:

| | 50 km/h | 90 | 130 |
|---|---|---|---|
| dry | .85 / 1.0 | .80 / .95 | .75 / .90 |
| wet, 0.2 mm | .65 / .50 | .60 / .20 | .55 / .20 |
| heavy rain, 1 mm | .55 / .40 | .30 / .10 | .20 / .10 |
| puddle, 2 mm | .50 / .25 | .05 / .05 | 0 / 0 |

Newer tyres do far better: a Japanese test stopped from 100 km/h on a wet road in 47.6 m with 7.6 mm of tread and 70.5 m with 3.1 mm [S*][3], which is .83 and .56 g [D]. US tests: 42 % longer from 97 km/h, and 33 % less cornering, with 3.2 mm of tread against new [S][4]. **I trust these for size and Bosch for shape.**

### How deep rain lies
D = 0.103·T^0.11·L^0.43·I^0.59 / S^0.42 − T: mm above the stones, T texture in mm, L drainage path in m, I mm/h, S slope in % [S][5].

| rain | crowned road (4.5 m, 2 %) | tilted (9 m, 2 %) | near flat (0.5 %) |
|---|---|---|---|
| 10 mm/h | none | none | 0.6 mm |
| 30 | 0.3 | 0.6 | 1.8 |
| 60 | 0.8 | 1.4 | 3.1 |
| 100 | 1.4 | 2.1 | 4.4 |

[D], T 0.8 mm. Ireland's design limit is 2.5 mm on a single road [S][5]. **So a sound sloping road hardly ever floats a good tyre. Pools do**: ruts, the low side of a bend, dips, blocked drains.

### When it floats
- Gallaway's fit (mph, psi, inches; tread in 32nds) [S][6]. For 33 psi it gives 90-98 km/h at 1-3 mm and 84-87 at 5-10 mm with 8 mm of tread; 83-91 and 78-81 at 1.6 mm [D]. Its own reviewer warns it is for smooth tyres on flat ground: a **low** limit.
- Horne's rule, 10.35·√psi mph: 96 km/h at 33 psi [D from a formula recalled, not opened].
- Japanese motoring guidance [S*][3]: new tyres are safe to about 100 km/h in 7 mm of water; 3.5 mm of tread in 6 mm at 80 km/h has half its contact left; 1.6 mm floats at 80-85.
- Pressure matters most; then tread against depth. Wider tyres float sooner [E, common knowledge].

### Drag
F = ½·ρ·V²·depth·width·0.75, below the floating speed [S][7]. For a 225 tyre [D]:

| depth | 50 km/h | 80 | 100 |
|---|---|---|---|
| 5 mm | 80 N | 210 | 330 |
| 10 mm | 160 | 420 | 650 |
| 20 mm | 330 | 830 | 1,300 |

Two left wheels in 10 mm at 80 slow a GT86 by 0.07 g and turn it at 0.36 rad/s²: a tug, not a spin.

### Drying
31.6 minutes on average in one US study; sun and wind matter most [S*][8]. Cars dry the wheel tracks first. Paint is some 15-20 % below the road around it when wet [S*][9]. The effect of the first rain on a dirty road: **no figure found**.

## 3. How games do it
Most of what I found is second-hand. iRacing: water runs to low spots, spray, a dry line on the driven path [S*]. Project Motor Racing: cells that pass water to their neighbours; the tyre asks depth [S*]. Hobby and commercial racers alike use *depth under each tyre → loss by speed → floating threshold*. BeamNG has a "wet asphalt" of .75 against 1.0, sliding .55 [S][10].

## 4. The gap, by feel
1. Speed: nothing gets worse as you go faster.
2. Pools: a warning at low speed, a threat at high. Slowing down should be the answer; today it is not.
3. Front first: the wheel goes light and the car runs wide, then bites.
4. Slicks in the rain should be hopeless.
5. A tug to the wet side.
6. A drier line under the wheels as it clears.

## 5. Recommended model

### 5a. Depth
```
film(mm) = max(0, D(rain, lean, grade))       (one sum per tick; T = .8, L = 9 m or 4.5 if crowned)
pool(mm) = 6 · puddleAt(x, z)                 (the drawn field, unchanged; storms may go to 8)  [E]
depth    = max(film, pool)
damp     = 1 − exp(−4·wet)                     (most of the loss comes with the first wetting)  [E]
```
`puddleAt` stays the only source of pools, so **what is seen is what is felt**. Later, and drawn at the same time: pools in the ruts of old lengths and on the low side of bends (129).

### 5b. Grip
```
wetGrip(V) = 1 − damp·(.21 + .0009·V_kmh)      → .76 at 30, .74 at 60, .71 at 90, .68 at 120  [D from 1]
```
Drop the 30 % puddle loss at all speeds. In a slide, `tail` (130) for wet asphalt = .86 − .0009·max(0, V−60), never under .78 [D, softened].

### 5c. Floating
```
Vf      = 150 · (2/max(depth, .8))^.32 · tread · √(p/p0)      km/h  [E, fitted]
touch   = 1 − smoothstep(.6, 1.05, V/Vf)                       share of the patch still on the road
grip   *= touch + .04·(1 − touch)
```
| tyre | tread factor | groove |
|---|---|---|
| stock, sport | 1 | 7-8 mm |
| semi-slick | .9 | 4-5 mm |
| slick | .55, and wetGrip × .75 | none |

New road tyre [D]: Vf 150 km/h at 2 mm, 112 at 5, 106 at 6, 96 at 8. In a 6 mm pool it starts to lift at 64 km/h, keeps 57 % of its touch at 85 and none at 110. Semi-slick in 6 mm at 80: 44 % left, near the 50 % of [3].

**Rear wheels follow in the fronts' tracks:** if a rear wheel is within 0.15 m of the front's path, its depth is × 0.6 [E]. This alone makes the front go first, as in life. Work it out from β and yaw: |sideways offset of the two paths|. In a drift the rear loses this help.

### 5d. Drag and spin
- Water drag per wheel: the formula above × touch, at the contact patch, against its motion. Use the `drag` path already there, as a force in N and not a share of load.
- A floating wheel meets little rolling force, so engine braking or a brake can stop it. That comes by itself from `t.F` being small. No code needed.
- Rolling resistance × 1.2 when wet [S][2].

### 5e. Drying
- Keep the 70 s fade (life is 30 minutes; the game's day is short too).
- Wheel tracks (1.45 and 3.05 m from the middle) dry 1.6× as fast: `wet_here = clamp(wet·1.6 − .6)` there once rain has stopped [E]. **Only if the shader shows it.** Ask before building.
- Tunnel mouths: wet carried in some 20 m, fading [E].

### 5f. Heat, paint, iron
Cooling of the tread × (1 + 2.5·damp) [E], so tyres run cool in the rain (136). Paint × .85 and iron × .65 when wet (129).

## 6. Traps
- **Laws.** "A normal press of S must not lock the fronts" is for the dry. In the wet the same foot *will* lock at 0.7 of dry grip. Today's key brake reads `frontSlip` and eases: check it is quick enough at `touch` .3.
- **Bite back.** Fronts that float while a key is held come out of the pool with the wheel wound on. `feelSlip` limits this to .13 rad; do not raise it in the wet.
- **Ticks.** At 110 km/h a tick is 0.5 m; pool edges are soft over 1-2 m. Fine. Do not sharpen them.
- **Never** float by depth alone: under 50 km/h a car may cross any pool here.
- Rain speeds of `climate.js` are game minutes. Map rain 0.6 → 15 mm/h, storm 1 → 60 [E].
- AI and auto drive read one `mu`. They must slow for pools at over 80 km/h, or they will leave the road in storms. `racing-ai` lab in the wet.
- Multiplayer: wetness is shared already; the pool field is the same for all.
- Fords deeper than 20 mm do not exist here. Do not build engine flooding.

## 7. Tests
1. Dry: every handling figure unchanged.
2. Wet (wet 1, no pool), stock tyres: 100-0 km/h is 1.35-1.5× dry; 50-0 is 1.25-1.35×.
3. Pool 6 mm, straight: cornering grip kept ≥ 97 % of wet at 50 km/h, 45-60 % at 85, < 8 % at 115.
4. Same pool in a steady R100 bend at 90 km/h, key held: car runs 0.5-2.5 m wide, no spin; back on line within 1 s.
5. Left wheels only, 6 mm for 10 m at 80 km/h, no keys: heading change 0.2-1.5°, no spin at 110.
6. Slicks in a storm: more than 1.7× stock tyres' 100-0 distance; dry, shorter than stock.
7. Rear in the front's tracks: with β < 2° fronts lose touch first in every car; at β 25° both do.
8. Speed through a pool never rises.
9. Balanced setup, storm, held key 3 s at 90 km/h: no spin in more than 2 of 34 cars. Report oversteer.
10. Pool edges at 30, 60 and 144 pictures a second: exit speed within 0.2 km/h.
11. Auto drive, storm, 10 km: no more barrier hits than in light rain.

## 8. Not sure
- Vf is fitted to second-hand Japanese figures and to Bosch's shape. The two disagree on new tyres: Bosch has them nearly gone at 90 in 2 mm.
- No cornering-stiffness-against-depth data was found; `touch` cuts peak and stiffness together.
- The depth of our pools (6 mm) is my choice.
- The 0.6 in the fronts' tracks is a guess. The effect is real; its size is not known to me.

## As built (2026-12-28)

The owner asked for steering and tyre contact "as realistic as possible", so 5a-5f are in, with these figures and differences.

- **Film**: under each wheel, from rain now, the pool there and the road's wetness (drive.js `filmOf`, .2 mm at least). `floatAt` gives the speed a tyre lifts at, by depth, load, tread and kind. `aqua` is the share of the print lost, `touch` what is left. A rear wheel in the front's track meets less water.
- **Pools**: `world.wetRoad(x, z, lat)` answers for eye and tyre alike; 7 mm at the deepest. A forest track's ruts hold up to 12 mm.
- **Drying**: the wheels' own tracks dry first (`uWetT`), drawn pale and felt. Asphalt stays dark, and its grip low, until it is nearly dry (`soaked`).
- **Tyres**: each kind has a `tread` and a `wet` factor (specs.js `TYRE_KINDS`). A **rain tyre** is new in the garage: 1.35 / 1.12, dry grip × .97.
- **Steering** goes light while the fronts float. No keyboard limit was changed for the wet.
- **Drivers**: auto drive and both rival brains plan by the grip of the road ahead (`wetAhead`, `mu`); auto drive looks 12, 28 and 45 m on.
- Climate's wet loss is now .26 at 60 km/h; speed and depth are the tyre's own.

**Measured** (water-lab.js; GT86 on stock tyres unless said)

| test (section 7) | bar | result |
|---|---|---|
| 1 dry matrix, 34 cars x 2 | unchanged | 68 of 68 identical |
| 2 100-0, wet / dry | 1.35-1.5 | 1.31 (49.4 / 37.7 m): **just missed** |
| 2 50-0, wet / dry | 1.25-1.35 | 1.17: **missed** |
| 3 side grip kept in 6 mm: 50 / 85 / 115 km/h | >= 97 / 45-60 / < 8 % | 100 / 68 / 9 %: **last two missed** |
| 4 pool in a bend | 0.5-2.5 m wide | 1.3 m |
| 5 left wheels only, 80 / 110 km/h | .2-1.5 deg / no spin | .31 / .46 deg |
| 6 slicks in a storm, 100-0 | > 1.7 x stock | 261 m against 49 m |
| 7 which end floats first | front | front in all 34 cars |
| 9 key held 3 s at 90, wet | <= 2 spins | 2: both GT3 cars on their slicks (488 88 deg, AMG 29) |
| 10 30 / 60 / 144 pictures a second | same | same |
| 11 auto drive on a barrier, s per run set | storm no worse than rain | .35 4.1, .6 6.6, storm 6.7; 0 resets |

- Tests 2 and 3 miss on the kind side: this wet is a little grippier than the sources. Left so; the sources disagree by more than the miss.
- **488 GT3**: on slicks it cannot reach 90 in the wet. On rain tyres with TC it holds the key at 3 deg. Without TC the rears spin up (137 km/h at 79) and it goes round. AMG on rain tyres: 3 deg without TC.
- **'67 Mustang** (bias tyres) and **Viper** can spin in a wet R100 bend at 80.
- Rival duels in the wet, both brains, 45 s: no contact, no reset. Storm frame rate: 0 of 1,081 frames over 33 ms.

**Not done**: wet carried into tunnels; deeper pools on a bend's low side and in old asphalt's ruts; snow and wet together (132); driving by hand; multiplayer; the dry traffic lab rerun after this change.

## Sources
1. SAE 830612 fits, in tugraz …/D4_Accident_Reconstruction_Guidelines.pdf p.116 · 2. hpwizard.com/tire-friction-coefficient.html (Bosch 1996)
3. webcartop.jp/2016/07/45583, car-info.tokyo, tire.bridgestone.co.jp/about/driving/rainy (extracts; JAF test as quoted there)
4. newsroom.aaa.com …/Tire-Study-Report.pdf · 5. tiipublications.ie …/review-of-geometric-design.pdf
6. Virginia Tech review, vtechworks.lib.vt.edu …/46e959ed… (Gallaway 1979) · 7. Horne, in icas.org …/ICAS2022_0329_paper.pdf
8. TRR 1172, WET-TIME · 9. mdpi.com/2075-4442/13/1/29 · 10. docs.beamng.com …/groundmodels
