# 150. Driving camera

Researched 2026-12-28. Not built. Code: `createChaseCamera` in `src/driving/drive.js` (line 1113); lens width in `renderDriving`, `index.html` (about line 1484); `src/render/lens.js` (edge stretch); see-through cone in `src/render/fx.js`. Split screen makes its own copies in `src/race/race.js`.

**Identity:** a steady low camera that looks where the car is **going**, so that in a drift you see the flank of your own car and the way out of the bend at once.
**Not this:** a camera nailed to the boot; a camera that swings with every twitch; shake for the sake of shake.

Marks: (S) sourced, (M) measured from a picture, (C) read or worked out from the code, (E) my estimate. Lens angles are vertical, as three.js takes them.

## What the game does now (C)
| speed | distance | lens | car's width on screen | horizon, from the top |
|---|---|---|---|---|
| 0 | 6.0 m | 45 | 30 % | 30 % |
| 70 km/h | 6.8 m | 46 | 25 % | 33 % |
| 100 | 7.1 m | 49 | 21 % | 34 % |
| 150 | 7.7 m | 56 | 17 % | 37 % |
| 200 | 8.2 m | 59 | 14 % | 39 % |

Height 2.2 m over the ground under the car. Looks at a point 2 m ahead of the car's middle, 0.9 m up. Turns after the car's **nose** at 7 a second, never more than 0.5 rad behind. Lens eases at 2.5 a second. No roll, pitch, shake or knock; no view back; no camera settings.

**Good, keep:** nothing wobbles; the lag is worked out the right way for any frame rate; edges stretch with speed; walls between camera and car are cut away.

**Weak:**
1. **It follows the nose, not the way you travel.** At a steady 30 degrees a second the lag is about 4 degrees, so in a held drift the car is seen from almost straight behind. A 40 degree drift looks like a 4 degree one. And at a 35 degree drift at 40 km/h your direction of travel lies at 95 % of the way to the screen's edge; beyond 36 degrees it is off the picture.
2. **The car shrinks by half with speed.** Moving back and widening the lens do the same job twice.
3. **The road's slope is ignored.** Height is taken from the ground under the car. Down a 12 % hill the road 6 m behind is 0.7 m higher, so the camera is only 1.5 m over it; over a crest the road ahead drops out of view.
4. **No feel for g, wall or landing.** Braking hard and coasting look alike.
5. **It can be inside a bank or house.** The cone hides what is in the way, but the lens may stand in the ground at a hairpin.
6. **Nothing to look back with, and no choices** for people who feel ill or want it nearer.

## Other games
| game or mod | distance, height, lens | how it behaves | source |
|---|---|---|---|
| CHASER camera (Assetto Corsa) | roof + 0.6 m, lens 65 | starts to turn at 12.5 degrees of slip, full at 65, target 35; moves back 0.3 in a drift, forward 2.25 on brakes (its own units); looks up under power (1.0), down on brakes (0.525); landing jolt 0.66 | (S) legacydmc.gitbook.io/chaser |
| Kirbycam | 3.1 m, 1.0 m | | (S, search summary) overtake.gg, for all four |
| Gran Turismo 3 style | 4.5 m, 1.15 m | | |
| Forza Motorsport 7 style | 3.5 m, 1.8 m, down 7 degrees; far 4 m, 2.5 m, 10 | | |
| Need for Speed style | 2.8 m, 1.3 m, 3.4 | | |
| Horizon Chase | | small sideways shift and tilt in turns, only above a certain speed; nearer on brakes, further on boost | (S) gamedeveloper.com |
| Formula Fusion | | craft stays **about the same size** while the background warps | (S, search summary) unrealengine.com interview |
| iRacing | | "rotate with velocity", example 20 %; chase set to the car's **direction of travel** | (S) support.iracing.com |
| WRC, players | | complain that the view does not follow the car's turn past a certain angle | (S, search summary) forums.ea.com |
| Forza, players | | dislike the brake pull-in; want the drift view on its own switch | (S, search summary) forums.forza.net |

Distances in those mods are probably from the bumper or the car's edge, ours from its middle: 4.5 m there is about 6.5 m here (E). **So our distance is normal; our height of 2.2 m is high.**

**Framing (M).** 107 pictures fetched from Wikimedia Commons; 21 are chase views of free racing games. The car or kart is 12 to 40 % of the picture's width, most often 16 to 24 %; its middle sits 60 to 75 % down; the horizon 30 to 42 % down. Good ones: [Speed Dreams, 40 %](https://commons.wikimedia.org/wiki/File:Speed_Dreams_track_sections.png), [Speed Dreams 2.4, 15 %](https://commons.wikimedia.org/wiki/File:Speed-dreams-2.4.0-screenshot-redcars.jpg), [Stunt Rally, 22 %](https://commons.wikimedia.org/wiki/File:Stunt_Rally_23.jpg), [the same, near, 30 %](https://commons.wikimedia.org/wiki/File:Stuntrally-1-9.png), [SuperTuxKart, 13 %](https://commons.wikimedia.org/wiki/File:SuperTuxKart_in-race_%282018%29.png).

**Speed feel:** low and wide (S: sumo-digital.com, Lycett). Near things rushing past, a foot or two away, matter more than the speed itself (S: neiloseman.com).

**Drift photos** (item 148's set): nearly every one a photographer chose shows the car three-quarters on. Straight from behind the slide can't be seen.

## The driver's eye, and sickness
| fact | figure | source |
|---|---|---|
| where drivers look | 1 to 2 s ahead on a bend, near its inner edge (whether at the edge itself or the path is disputed) | (S, search summary) Land and Lee 1994, nature.com/articles/369742a0 |
| wider picture, more speed felt | drivers badly underrate speed at 60 degrees against 135; one thesis found the reverse | (S, search summary) uhasselt.be; tigerprints.clemson.edu |
| worst rhythm | sway at 0.2 to 0.4 Hz; one back-and-forth every 2.5 to 5 s | (S, search summary) Diels and Howarth 2012 |
| quick lens changes | may add to sickness; not proven | (S, search summary) arxiv.org/abs/2103.05200 |
| what to offer | shake, blur and bob off or on a slider; lens slider; automatic camera moves can be turned off; more than one view | (S) Xbox guideline 117 |

A run of linked bends swings the car left and right every 3 to 6 s: **right at the worst rhythm**. So the camera must turn smoothly and no more than it needs to.

## Brief
1. Look where the car goes; show the angle of the slide.
2. Keep the car's size nearly constant; let the lens carry the speed.
3. Lower.
4. Follow the road's slope.
5. Small, short answers to g, walls and landings, all adjustable.
6. Never in the ground or a wall.

## Recommended design (E unless marked)
**Turn.** Aim = direction of travel + k x slip angle, where k says how far it leans to the nose.
| slip | k | car seen from |
|---|---|---|
| under 8 degrees | 1.0 (as now) | behind |
| 8 to 20 | eases 1.0 to 0.5 | |
| 20 to 60 | 0.5 | 35 degree slide: 17 degrees round |
| over 60, spin | hold the turn; at most 120 degrees a second | |

At a 35 degree slide travel now sits 17 degrees off centre, nose 17 the other way: both well inside the 36 degree half-width. Below 15 km/h use the nose only (travel is noise). In reverse over 1.5 s: turn round to the tail.

**Look ahead.** Add up to 6 degrees toward the road point 1.2 s ahead (S-based), from the track's own line. Off the road or in a multi-lane yard: none.

**Smoothing.** One critically damped spring on the turn, half-life 0.10 s in grip, 0.16 s in a drift, blended. Formula: theorangeduck.com/page/spring-roll-call (S). It has no kink at the start as the present one has. Limit 150 degrees a second.

**Place.**
| | now | new |
|---|---|---|
| distance from the middle | 6.0 to 9 m | 6.0 m at all speeds |
| height | 2.2 m | 1.9 m, 1.7 m by 200 km/h |
| lens | 45 to 59 | 45 to 58 (same curve, 40 to 200 km/h) |
| car's width, 100 / 200 km/h | 21 / 14 % | 27 / 22 % (C) |
| road seen beyond the roof | 9 m past the car | 13 to 20 m (at 1.9 m: roof line falls 0.6 m in 6) |

The last line gets worse with a lower camera, not better: 13 m is 0.5 s at 90 km/h. If the bend can't be read, stay at 2.0.

**Slope.** Height over the higher of the ground under the car and under the camera. Tilt follows the mean slope from 6 m behind to 10 m ahead, half-life 0.25 s, limit 8 degrees. Vertical movement half-life 0.08 s: road joints vanish, crests stay.

**g and events.** All x the "camera movement" setting.
| cause | answer |
|---|---|
| power, 0.5 g | 0.3 m back, over 0.25 s |
| brakes, 1 g | 0.35 m nearer, looks 1 degree down |
| side, 1 g | 0.14 m to the outside, roll 0.6 degrees into the bend, both over 0.25 s (were 0.25 m and 1.5 degrees: the player found it tilted too much in turns) |
| wall | shake |
| landing | dips 0.12 m, back in 0.3 s |
| wheels off the ground | height holds; the car falls in the picture |
| rough ground | shake up to 0.1 |

**Shake:** one store, 0 to 1. A hit adds closing speed / 15; it drains at 1.4 a second; strength = store squared (S: Eiserloh's GDC 2016 method, by way of bevy.org and kidscancode.org). At full: 0.35 degrees turn and tilt, 0.5 roll, 0.03 m; smooth noise at 9 Hz. 0.35 degrees is 5.6 px at 720 lines. No speed shake: the edge stretch and boiling ink already say speed.

**Walls.** One ball, 0.35 m radius, from the car's roof to the camera, against ground and barriers. Touch: come nearer at once (half-life 0.05 s), go back slowly (0.4 s). Not nearer than 3 m; past that the see-through cone takes over.

**Views:** near (4.8 m, 1.5 m), standard, far (7.5 m, 2.5 m), bonnet. Look back while a key is held: cut, not swing.

**Settings:** camera movement 0 to 100 %, shake 0 to 100 %, lens -8 to +12 degrees, drift view "where I'm going / where I'm pointing". Default for the last: going. Letters free today (C): F, H, I, J, K, L, O, T, X, Z; suggest T for the view and X to look back.

## Traps
- **Which way is left?** Turning with the slide feels odd to hands trained on the old camera. Ship with the switch, let the owner drive both.
- When grip comes back the slip angle falls in 0.2 s: without the spring the view snaps.
- Travel direction trembles at low speed: fade it in from 15 to 30 km/h.
- Speed lines, the edge stretch and the see-through cone use the car's place on screen: they follow by themselves, but the car is now off centre in a drift; check the stretch.
- Smoke (148) and ghosts (149) trail along the travel: with this camera **they lie straight between lens and car**. Their view rules must be on before this is judged.
- A lower camera makes more pixels of asphalt and more overdraw of smoke.
- Auto drive hands back to the chase: start from the car's present direction, no swing.
- `reset()` must clear spring, store and slope.

## Frame cost
Nothing per pixel. One ground look-up, one ball test a frame against barriers already near: under 0.05 ms (E). Wider lens: the same top width as now, so no more world drawn.

## Check in motion
1. Steady drift at 20, 35, 50 degrees, both ways: angle readable, exit in the picture.
2. Left-right-left at one swing each 3 s, for three minutes: anyone uneasy? Two people at least.
3. Grip lap: no more camera turn than now.
4. Crest, dip, 12 % downhill hairpin: camera never under 1.2 m from the ground.
5. Hard stop from 150; full launch; wall at 30 and 100 km/h.
6. 30, 60 and 144 pictures a second: the same path (record and compare).
7. Spin, reverse, reset, auto drive in and out, split screen.
8. All settings at 0: still.

## As built (28 Dec 2026)
Code: `src/driving/chase.js` (moved out of drive.js). Measured with `.claude/skills/car-physics/scripts/chase-lab.js`.

- **In a slide** the camera follows where the car is going and shows the car from the side; at a 35 degree slide it is seen from 23 degrees (was 3.5), and the way ahead sits 26 % off the middle of the picture (was 75 %). At 50 degrees: 43 % (was 128 %, off the screen).
- **Views** (key T): near, standard, far, bonnet. **Look back**: hold X.
- It also looks up to 6 degrees into the bend, follows the road's slope, falls back .3 m on a launch and closes .35 m in a stop, dips .07 m on a landing, shakes with a hit's strength, and stays out of rock, concrete and houses.
- **Settings** (pause menu, saved): view, in a drift (where I'm going / behind the car), movement, shake, lens.
- **Smoke and afterimages stood between this camera and the car.** Smoke now dissolves in the cone from lens to car above knee height (`smokering.js`, `uCar`); a ghost in that cone keeps its outline and a quarter of its colour, and goes under 2.5 m from the lens (`afterimage.js`, `seen`).

| check | result |
|---|---|
| turn of the view on a grip road, degrees a second | mean 16.5 (old 16.2), top 26 (25.5) |
| 30, 60, 144 pictures a second | same path |
| 4 roads, 2 lanes, 5 km each | never under 1.62 m above ground, never inside a wall |
| spin | the view turns 27 degrees |
| rain, 18 s | 1 of 1,081 frames over 33 ms, none over 50 |

Seen on screen at 1280x720 (rain, city): grip driving, 35 and 50 degree slides (posed, one each way), all four views, look back, settings and controls pages.
**Not checked:** split screen, the bonnet view on the Carry, other people's comfort over three minutes, driving by hand. **For the owner:** drive both drift settings and choose the default.

**Calmer in turns (2 January 2027, the player's wish).** Less tilt, less sideways sway, and the look into the bend ahead goes to 4 degrees, not 6. In a run of 0.9 g bends from side to side: tilt 1.24 to 0.46 degrees at most, its speed 2.2 to 0.8 degrees a second, sway 21 to 11 cm. How it follows a drift, hits, landings, slopes and the lens are as they were.
