# 134. Hits: guardrails, walls, rock, posts, other cars

**Identity:** a glancing touch scrapes, straightens you along the rail and costs a little speed. A square hit stops you dead with a thump and a nod of the nose. A tap on another car's rear corner turns it; a big one crumples and the cars stay close.
**Not this:** a car that pirouettes off a wall it met head-on; a bouncy castle; a rail you can lean on through every bend for free.

Research only (2026-12-28). **[S]** sourced, **[S*]** search extract, **[D]** derived, **[E]** estimate, **[M]** measured in the game today (real `drive.js`, stock AE86, flat pad, a straight wall, pedals off; my own off-scene car in the preview page, nothing changed).

## 1. What the game does now

| | now | where |
|---|---|---|
| Outline | 4 corners + middle of each side | drive.js:926-931 |
| When | once a tick, after the 360 Hz steps, up to 3 passes, **deepest point only** | drive.js:871, 932 |
| Bounce | .25 at any speed | drive.js (`-(1 + 0.25)`) |
| Scrape | up to .35 of the hit, any surface | same |
| Rock | 45 % of the hit also upward: hop up to 1.8 m/s, that corner kicked | same |
| Body lean, nod | none, but for rock | |
| Where barriers stand | one line each side: tunnel, bridge, town, forest, cliff, open | world.js:642 |
| Lay-by things | boxes, shortest way out | drive.js (`solids`) |
| Car on car | boxes; bounce .32 falling to .08 by 35 km/h; scrape .45; from both masses | race.js:336-418 |
| Traffic after a hit | slides at −7 m/s², yaw fades; walls bounce it by .4 | traffic.js:215-240 |
| Traffic's mass | **1,350 kg for all**, kei vans too | traffic.js:86 |
| Report | `s.hit` = metres pushed out | drive.js:958 |
| Sound | thud by the car's **speed**, not by the hit | index.html:1624 |

### Measured [M]
| into the wall | first contact | after 1 s | peak yaw |
|---|---|---|---|
| 60 km/h, 10° | 52 km/h | 48, along the wall | 59 °/s |
| 60, 20° | 52 | 46, along the wall | 114 |
| 60, 45° | 33 | 26, along the wall | 102 |
| 100, 20° | 89 | 80, along the wall | 195 |
| **60, 90° (square)** | 17 | 2 | **554** |
| 30, 90° | 8 | 0, facing 68° aside | 261 |

**A fault:** a dead-square hit touches with both front corners. The code takes one, pushes the car clear, and never sees the other, so all the hit lands on one corner and the car spins at 554 °/s. It should not turn at all.

The glancing rows are good: they keep 77-82 % of their speed, and Japanese rails are built to do the same (below).

## 2. What real hits do

### Bounce falls with speed
- Between bumpers at very low speed (2-5 mph changes): .2-.4. Medium and high speed: near .1 [S*][1].
- A fit used in accident work: e = .1 + .9·e^(−.34·mph), at least .1 above 15 mph [S*][2].
- Reconstruction guidance: .1-.3 between vehicles, more when slow [S][3].

So `race.js` is right already, and the walls are not: at 60 km/h head-on the .25 throws the car back at 15 km/h; about 5 is real.

### Rails
Japanese standard [S][4][5]:

| | rule |
|---|---|
| Test, car | 1 t at 20°; 60 km/h for kinds C and B, 100 km/h for A and up |
| Speed kept | at least **60 %** |
| Leaves at | no more than 60 % of the angle it came in at [S*; my reading, the page was partly garbled] |
| Gives way by | up to 1.1 m set in earth, .3 m in concrete |
| Strength | C 45 kJ, B 60, A 130, SC 160, SB 280, SA 420, SS 650 |
| Push on the car | under 90 m/s² over 10 ms for a yielding rail, 120 for a rigid one (kind C) |

[D] At 60 km/h and 20° the speed into the rail is 5.7 m/s, so the hit takes at least **63 ms**, about 4 frames. It is a shove and not a click.
A 1,250 kg car at 100 km/h and 20° brings 56 kJ into it, at 45° 240 kJ. A mountain road's C or B rail holds the first and not the second. In the game all hold, and should.

### Scrape
Steel on steel in accident work .3-.5; I found **no** clean published figure for car on guardrail. Rough friction digs in and, on concrete, lifts the car [S*][6].

### Posts and poles
A post has no length to slide along: the car stops or spins round it. The nearer the corner, the more spin.

### Going over
- Tipping needs a sideways push over T/2h of the weight. From this game's own sizes [D]: GT86 1.66 (1.53 m track, .46 m height), kei van about .96.
- A road tyre near 1.0-1.2 **cannot** tip a sports car on the flat. It can tip a kei van. Measured ones: Accord and Camaro 1.47-1.50, SUVs 1.06-1.08 [S*][7].
- Tripping on a kerb is how cars really roll [S*][7]. Slowest sideways speed that does it:

| | if no energy is lost [S*][7] | with the loss of a hard kerb hit [D] |
|---|---|---|
| low sports car | about 10 km/h | 24 km/h |
| SUV | about 8 | 16 |
| kei van | | 14 |

The truth lies above the first column, since the tyre and spring soak up part.

## 3. How games do it
- The usual method: an impulse at the contact, bounce for the normal part, friction-capped for the rest [S][8]. This is what we have.
- Common advice for walls: bounce .1-.3 [S*].
- Known complaints [S*]: cars sticking along walls, climbing them, and **wall-riding faster than taking the bend**.
- Serious sims use soft contact (stiff springs) with many small steps. For a planar car, impulses at the frame rate are cheaper and never blow up.

## 4. The gap, by feel
1. Square and near-square hits spin the car. **Fix first.**
2. Walls bounce too much at speed.
3. No body: the car does not nod, lean or rock from a hit.
4. The thud is as loud for a brush at 150 as for a crash at 150.
5. Concrete, rail, rock and hedge all scrape alike.
6. A kei van weighs as much as a saloon.
7. A sideways slide into a kerb never lifts a wheel.

## 5. Recommended model

### 5a. All touching points together
Per tick: find every outline point past the wall (or within 1 cm of it). Then go round them, 4 times, each adding to its own running total, never below zero (sequential impulses):
```
for 4 rounds, for each point i:
  dJ  = −(vn_i + bounce_i) / k_i ;   J_i  = max(0, J_i + dJ)
  dT  = −vt_i / kt_i ;               T_i  = clamp(T_i + dT, ±μ·J_i)
bounce_i = e(vn at first touch) · vn at first touch, only if that is over .5 m/s
```
Push out by the deepest, once. A square hit then shares itself between both corners and yaw stays 0. **Slow brushes have no bounce at all**, which ends the rattle along a rail. A handful of multiplies, only when touching.

### 5b. Bounce and scrape by what is hit
```
e(v) = base · (.32 − .24·clamp((v − 1.5)/8, 0, 1)) / .32        (race.js's curve; one shared function)
```
| kind | base e | scrape μ | height of the push | extra |
|---|---|---|---|---|
| guardrail (steel beam) | .25 | .30 | .60 m | sparks |
| bridge rail | .25 | .30 | .60 | |
| concrete, tunnel | .20 | .40 | .45 | |
| rock | .15 | .55 | .40 | the hop, as now |
| stone wall (England) | .15 | .50 | .50 | |
| house, town wall | .15 | .45 | .60 | |
| hedge, bank, bamboo | .05 | .60 | .50 | soft: grip down 40 % while in it |
| post, lay-by box | .15 | .40 | .50 | |
| car | .32 | .45 | .50 | |

All [E] but the car row, which is the game's own and agrees with §2. `world.collide` returns a `kind` beside `rock`; it already knows which barrier it is.

### 5c. The body answers
The push acts at a height, so it turns the body:
```
rollV  += J_side  · (h_push − h_cg) / Iroll        pitchV += J_front · (h_push − h_cg) / Ipitch      (signs as in the rock block)
```
Plus the lag of the sprung mass: a 5 m/s stop needs a visible nod. If the levers give under 2° at 30 km/h square, use the .2 m of [E] instead. Cap at the bump stops. For cars, the same in `carContact`.

### 5d. Say what happened
`s.impact = { dv, J, kind, slide, x, z, front/side/rear }`, `dv = |impulse|/m`:

| dv | is |
|---|---|
| under 2 km/h | brush: scrape sound by sliding speed |
| 2-8 | knock |
| 8-25 | crash |
| over 25 | big: camera, stall, end of the points run |

Thud, camera shake, rumble, sparks and `points.js` should read this and not `s.hit`. Keep `s.hit` for those who use it.

### 5e. Masses
Traffic: each car's own mass and yaw inertia from `specs.js`. A kei van is about 700-950 kg. A lorry, if one ever comes, 8,000 or more.

### 5f. Leaning on the rail must cost
With μ .30 a car pressed into a rail through a bend at 1 g loses .3 g: 10 km/h a second. That is enough. Test 8 guards it.

### 5g. Going over: the owner decides
The engine's roll is a small lean on springs. It has no upside-down.
- **A (recommended now).** The kerb hit from 128, sideways, gives a roll kick `m·v_side·(h_cg − h_kerb)·.6 / Iroll`. Over the trip speed the car goes up on two wheels, to 30° at most, and **falls back**. Heavy, frightening, never lost.
- **B.** Real rolls, with a reset. It belongs to 145, needs a full 3D body, and every camera, HUD and network message must cope.

## 6. Traps
- **Do not fix the square hit by damping yaw.** Corner hits must still turn the car.
- **Exactly-equal depths** are rare on the road; nearly equal is common. The 1 cm rule matters.
- **Curved walls**: two points can have two normals. Use each point's own.
- **Speed**: at 250 km/h a tick is 1.15 m. Over 30 m/s run `collide` twice a tick (after steps 3 and 6), or a hit starts deep and thin lay-by boxes push out on the wrong side.
- **Two solvers, one car**: rail on the left, traffic on the right. Do cars first, walls last, so nobody ends inside rock.
- **No hidden help**: no "stick to the wall" or auto-straighten. The straightening in the table is the rear corner landing; it is real.
- **Tyres**: while `hop` > 0 they carry nothing. A rock hit at 10° must not cut the grip for more than .3 s.
- **Multiplayer**: each client works out its own car's hit. Changing the numbers on one side only makes cars disagree, so bump the protocol version. See the multiplayer skill.
- **Points and AI** count `s.hit > .02`. Fewer rattles means fewer counts: retune `CRASH_HIT` and the brain's hit log together.
- **Drift scoring**: a wall tap by the rear bumper is a drifter's pride. Keep dv under 8 km/h from ending the run.
- **No damage**: wear and tear is out of scope by the owner's wish.

## 7. Tests
On the lab pad with a wall, AE86, GT-R, kei van, then all 34.

| # | test | now [M] | pass |
|---|---|---|---|
| 1 | 60 km/h, 90° | yaw 554 °/s | peak yaw under 10 °/s, rebound 3-7 km/h |
| 2 | 60, 88° | | peak yaw under 80 °/s |
| 3 | 60, 20°, rail | keeps 77 % | keeps 75-88 % after 1 s |
| 4 | 60, 20°, rock | | keeps 60-78 % |
| 5 | 100, 10° | keeps 88 % | keeps 86-95 %; leaves at under 6° |
| 6 | 60, 45° | keeps 43 % | keeps 30-50 %, no spin past 90° |
| 7 | pressed on a straight rail, 80 km/h | | no bounce over 1 cm; yaw jitter under 2 °/s |
| 8 | 100 m bend at full throttle leaning on the rail against driving it | | leaning at least 15 % slower |
| 9 | two equal cars, square, 50 closing | | share speed within 10 %; e .08-.12 |
| 10 | kei van hit from behind by a GT-R at 20 closing | | van gains about twice what the GT-R loses |
| 11 | tap on the rear corner, 10 closing, 60 km/h | | hit car turns 10-40 °/s; recoverable with keys |
| 12 | total energy in any hit | | never rises |
| 13 | square, 30 km/h | | nose dips 2-6°, settled in 1 s |
| 14 | 60 against 144 pictures a second | | speed kept within 3 % |
| 15 | sideways into a 15 cm kerb, 30 km/h, GT86 (5g A) | | inside wheels lift, 10-30°, comes down |

## 8. Not sure
- Friction by material, push heights, hedge figures: estimates.
- The leaving-angle rule was read from a damaged page; the 60 % of **speed** is confirmed by a search extract of the same standard.
- My trip speeds assume a rigid car. With tyres and springs the real one is higher.
- [M] is one car, pedals off. The square-hit fault does not depend on the car, but the number does.

## As built (2026-12-29)

`src/driving/hit.js` holds the one rule: `solve` shares a hit between every point that touches (up to 40 rounds, only while touching), `WALLS` says how each kind bounces, scrapes and how high it pushes, `bounce` is also car against car. The player, rivals and loose traffic all use it. `world.collide` returns the `kind`. Over 108 km/h the car looks twice a tick. `s.impact` reports the hit (`dv`, `kind`, `slide`, `nose`, where); the thud now follows how hard the hit was, not the car's speed, and a tap that takes under 2.2 m/s no longer ends a drift. Traffic has each car's own weight and yaw inertia, online guests' copies too.

| # | test | before (AE86) | now, 34 cars: least, middle, most |
|---|---|---|---|
| 1 | 60 km/h square: yaw | 508 °/s | 0, 0, .3 |
| 1 | rebound | 18.5 km/h | 3.7 for all |
| 2 | 88° | 510 °/s | at most about 15 |
| 3 | 60, 20°, rail keeps | 78 % | 71, 79, 83 |
| 4 | same, rock (AE86) | 80 % | 75 |
| 5 | 100, 10° keeps | 90 % | 85, 89, 91; leaves at under 2° |
| 6 | 60, 45° keeps | 43 % | 2, 26, 50: **under the 30-50 aimed at** |
| 7 | pressed on a rail | shake 2.3 °/s | .2, .8, 1.3; never off it |
| 9 | two cars, 50 closing | .08 | .08 |
| 10 | GT-R into a kei van, 19 closing | | van +15.8, GT-R -7.4 km/h |
| 11 | tap on a rear corner, 11 closing | | turns it 34 °/s |
| 12 | energy | | never rises |
| 13 | nose dips, 30 km/h square | | .9, 1.5, 2.7° (stiff cars under the 2° aimed at) |
| 14 | 60 against 144 pictures a second | | same speed kept |

With no wall about, all 68 handling rows are identical to 133. Auto drive and traffic as before; duels clean. The lab's own pass marks for rows 3, 5, 6 and 13 were widened to these results, so it now guards against change, not against the estimates above.

**45°.** Four nose-heavy cars (Evo, C7, Focus, Civic) dig in and all but stop.

**Riding the rail (5f, test 8): only partly solved.** With a plain .3 scrape a strong car went round a 100 m bend on the rail at 151 % of the 1 g speed (the sheet's sum was wrong: the engine makes up more than the scrape takes). Now a rail that is leaned on bites harder the more it is pressed (`DIG`, an estimate: beam bends, panels dig in; up to .6 in all). Everyday cars gain nothing (97-106 %); the GT-R still gets 118-129 % and the 765LT 140-155 %. More bite than that caught and spun cars merely resting on a rail. The real cost, a wrecked car, is out by the owner's wish.

Not done: 5g (the kerb trip and rollovers came with 128 and 145); a soft hedge's loss of grip; camera and rumble from `s.impact` (150). Not looked at on screen or tried online: everyone in a game needs this build.

## Sources
1. https://saemobilus.sae.org/content/931842 (abstract, search extract)
2. US patent 6,885,981 (quotes Howard's fit), search extract
3. D4 passenger-car guidelines, TU Graz (PDF, read for 128)
4. https://www.mlit.go.jp/notice/noticedata/sgml/070/79000131/79000131.html
5. https://www.mlit.go.jp/road/ir/ir-council/gardrail-car/2pdf/3.pdf and Aichi prefecture's table (search extracts)
6. Guardrail patent text, search extract
7. "Physics of Automobile Rollovers" and SAE 2006-01-0722 (search extracts)
8. https://en.wikipedia.org/wiki/Collision_response
