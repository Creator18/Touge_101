# 151. Cinematic camera

Researched 2026-12-28. Not built. Code: `src/render/cinecam.js`; switched on in `setAuto()`, `index.html` about line 998; the race's own TV view is in `src/race/race.js` about line 617 and only picks which chase camera to show.

**Identity:** a small film crew that knows the road: it waits at the bend before the car arrives, holds the wide shot, then cuts in close, always from the same side of the road.
**Not this:** seven orbits drawn from a hat; a car always the same size in the middle; a cut in the middle of a slide; a camera that zooms to hold on to a car that has gone.

Marks: (S) sourced, (M) measured from a picture, (C) read or worked out from the code, (E) my estimate. Lens angles are vertical; the picture is 16:9.

## What the game does now (C)
| shot | asked for | what you get |
|---|---|---|
| chase | 7.5 m behind, 1.25 high, lens 55 | as asked |
| side | 6 m out, 0.9 high, lens 42 | **pushed out to 7.3 m** |
| front | 8.5 m ahead, 1.0 high, lens 48 | as asked |
| wheel | 3 m, 0.35 high, lens 72, looking up the road | **pushed out to 5.4 m, turned to the car** |
| drone | 15 m behind falling to 9, 9 m high, lens 50 | aims at the car, not 6 m ahead as asked |
| orbit | 7.5 m, 1.6 high, 20 degrees a second | as asked |
| roadside | beside the road 20 m + 2.5 s ahead, 1.1 high; lens 60 to 14 holds the car the same size | cut 70 m past |

Shots are drawn at random, never the same twice running; 4.5 to 7.5 s each; the side is a coin toss. Clear line to the car tested by rays five times a second; blocked 0.4 s: cut.

**Good, keep:** the clear-line test, its speed (triangle grid), the frame that turns gently so a drift swings the car, the planted roadside shot, the black bars, any key hands the car back.

**Weak:**
1. **No close-ups.** The rule "all of the car, always" pushes every near shot away. The wheel shot does not exist in practice.
2. **It doesn't know the road.** A hairpin and a straight get the same draw. The best view of a bend is planned, and `course` could tell it where the bend is.
3. **It doesn't know the driving.** It can cut in the middle of a drift, or stay wide and high through one.
4. **It crosses the line.** Left side, right side, by coin: the car drives to the right, then to the left.
5. **It zooms after the car.** Lens 14 at the end holds the size as it leaves: broadcasters forbid just this.
6. **No shape over time.** Every shot 4.5 to 7.5 s; no wide view to begin, no quick burst, no long hold.
7. **The car is dead centre**, with no room in front.
8. **The speed lines are the driver's.** They close in on the car like focus lines in every shot, though a side-on car wants level streaks. The edge stretch too runs with the long lens.
9. `Math.random()`: a good run can't be repeated.
10. A rival, traffic or the view is never the subject.

## What film and television do
| rule | figure | source |
|---|---|---|
| action films, all shots | about 4 s mean; adventure 5.1 | (S) stephenfollows.com |
| chases, cars coming **toward** the lens | 60 to 70 % of shots | (S) filmindependent.org |
| what tells speed | wide lens, low to the ground, the asphalt flickering by; lens can go "a few inches off the road" | (S, search summary) Papamichael on Ford v Ferrari, yahoo.com; Bauman, petapixel.com |
| camera arm on a car | 1 to 14 ft high, 12 to 16 ft reach | (S, search summary) thedrive.com |
| near things | bushes, poles close to the lens on side shots; open road looks slow | (S) neiloseman.com |
| still camera now and then | the car passes it at full speed | (S) same |
| trackside TV | low, near the kerb; on walls, not behind fences; car out of the picture, then a sharp pan as it passes; **do not zoom after it: "let the cars go away"** | (S) autosport.com 5114220 |
| long shots down a straight | show the order, not the speed | (S) same |
| side of the road | choose one and stay; a car driving straight at the lens is neutral and lets you change sides; or move across in one shot | (S) videomaker.com 12986 |
| change of angle at a cut | at least 30 degrees, or a clear change of size | (S) en.wikipedia.org/wiki/30-degree_rule |
| order | wide first to show the place, then near; go wide again when something changes; split a movement over at least two shots | (S) He, Cohen, Salesin 1996, The Virtual Cinematographer |
| pan speed | one picture width in 7 s at 24 pictures a second; quick pass-bys and swish pans are excepted; following a subject hides it | (S) reddigitalcinema.com |
| drone | stay behind, near and far by turns; know the best angle for each bend beforehand; "every few moments, make something happen" | (S) porsche.com |
| panning place | inside of the bend: the car turns round you and stays in view longer | (S) thedrive.com |

I found no shot list for the Initial D series, and no text on how Gran Turismo or Forza choose replay shots. A few pages refused me (British Cinematographer, PetaPixel) and were left.

**Drift photos.** From item 148's set I looked at how the pictures are framed. Of the 66 of one rainy D1 day, by eye: about two thirds from the front three-quarter, the rest split between side and rear three-quarter. Twelve opened large:
| picture | take from it |
|---|---|
| [RX-7, front](https://commons.wikimedia.org/wiki/File:D1_GP_%281456645763%29.jpg) | car 92 % of the width, lens at bumper height, picture tilted about 10 degrees (M) |
| [green Silvia](https://commons.wikimedia.org/wiki/File:D1_GP_%281456637485%29.jpg) | **tail cut off by the frame**, straw bales blurred in front, tilt 5 degrees |
| [BMW](https://commons.wikimedia.org/wiki/File:Pavlo_Chabanov_on_BMW_e30_%E2%80%9CBit%28OK%29%E2%80%9D_Huragan_racing_team.jpg) | side on: 78 %, lens at door-handle height, background in level streaks |
| [Silvia S15](https://commons.wikimedia.org/wiki/File:Nissan_Silvia_S15_Driftworks.jpg) | 62 %; the room is left **behind**, for the smoke |
| [hairpin from the hill](https://commons.wikimedia.org/wiki/File:FIA_PAV_Dob%C5%A1insk%C3%BD_kopec_2013-Norbert_Kov%C3%A1%C4%8Dik_BMW_M3_E46_Hell.jpg) | car 20 %, the whole bend drawn by the barrier, skid marks and smoke. **Our kind of road** |
| [Jaguar on a pass](https://commons.wikimedia.org/wiki/File:Jaguar_XFR-S_%288232249567%29.jpg) | car 16 %, low third; mountain and lake are the picture |

Sizes in all twelve: 16 to 20 % (place), 30 % (coming), 60 to 95 % (car). **Nothing between 30 and 60**, which is where all of our shots are (31 to 43 % side on, C).

## Brief
1. Three sizes: place, car, detail. Fewer middle sizes.
2. Shots chosen by the road ahead and by what the car does.
3. One side of the road, changed only by a neutral shot.
4. Let the car come, pass and go.
5. Cuts carry a rhythm; never cut a drift off.
6. Lines and stretch suit the shot.

## Recommended design (E unless marked)
**Look ahead 8 s** along the course and list events: bend (radius under 60 m), hairpin (under 25), straight (over 4 s), crest, tunnel, bridge, sea view, rival within 15 m, traffic to be passed. Choose the shot for the event, then cut to it **0.8 s before** the event.

| shot | camera | lens | car's width | for | length |
|---|---|---|---|---|---|
| **Hill** (new) | planted 25 to 45 m off, 8 to 15 m up, outside or across the bend | 25 to 35 | 15 to 20 % | opens a section, hairpins | 4 to 6 s |
| **Apex** (roadside, reworked) | planted at the inside of the bend, 2.5 m off the edge, 0.5 m high | fixed 40 | 10 to 90 %: it comes and goes | bends, drifts | 3 to 4.5 s |
| **Head-on** (new) | planted outside the exit, 0.6 m high, on or behind the barrier | fixed 20 | 30 to 80 % | neutral; changes side | 2 to 3 s |
| Side | 4.5 m out, 0.7 high, drifts 0.25 m/s | 38 | 65 to 75 % | straight, side by side | 3 to 4 s |
| Front 3/4 | 5 m ahead, 2.2 aside, 0.6 high | 42 | 70 to 90 % | held drift | 2.5 to 4 s |
| **Wheel** | 1.1 m behind the rear wheel, 0.9 out, 0.3 high, looks along the flank | 62 | cropped | slide starts, launch | **1.2 to 2 s** |
| **Front wheel** (new) | by the front wheel, looks back at it | 50 | cropped | steering into a slide | 1.2 to 2 s |
| Drone | 12 m behind to 6, 5 m up to 2.5, looks 6 m ahead | 50 | 15 to 40 % | linked bends | 5 to 8 s |
| Chase low | 5.5 m behind, 0.7 high | 55 | 35 % | straight, tunnel | 3 to 4 s |
| Orbit | as now | 50 | 35 % | only under 20 km/h | |

The planted apex shot: start aimed 6 degrees ahead of the car, follow it by, stop turning 0.4 s after it has passed and let it go; hold 0.6 s on the empty road or its smoke.

**Framing.** Whole-car rule only for hill, front, chase and orbit, and worked out from the car's box, not its ball. Crop allowed: up to 25 % of the tail, never the nose or the driver. Room: 60 : 40 in front of the car on a straight; 45 : 55 in a drift, for the smoke. Horizon in the top or bottom third.

**Tilt:** 5 to 8 degrees, only wheel and apex shots in a drift, one shot in five. Off if camera movement is off.

**Line.** Keep one side; it may change through head-on, hill from above, chase or drone. Every cut: 30 degrees or a size step.

**Rhythm.** Mean 3.6 s. Phrase: place (5 s), car (3.5), car (3), detail (1.5), car (3), then place again; about 25 s. In a held drift no cut to another distance scale; cuts only at its start (to wheel), its middle if over 3 s, or 0.5 s after its end. Toward-the-lens shots about half, over a minute.

**Seeded choice:** from road seed and metre, so the same road gives the same film.

**Manga layer.** Side, wheel and apex: level streaks along the car's path on screen in place of focus lines, 6 to 12 of them, behind the car. Hill and place shots: no lines at all. Edge stretch: only with lens over 50. Optional: at the start of a drift, two stacked panels for 0.8 s (wheel above, face of the car below), slanted cut as in the UI (slope 0.12); one a minute at most. Try it last.

**Other cars.** With a rival or traffic within 15 m, aim at the point between the two, choose side, drone or front; both fully in.

**Races:** use the same director for spectating and after the finish.

## Traps
- **Clear line.** Bank and trees hide planted cameras on a mountain road. Test each planted place at three points of the car's path (coming, near, leaving) before the cut; two tries a frame at most; if none works, front 3/4.
- Leaves and thin posts passing close to the lens are good; do not count anything thinner than 0.3 m as blocking.
- Fixed camera close to the edge can be hit by a wide car: 2.5 m on the inside, and cut if the car comes under 1.2 m.
- Ground: planted height from the ground under the **camera**; on a slope check it isn't inside the bank.
- World streaming: a hill view 45 m off with a narrow lens may look at land not built or already dropped, and at low-detail far sides. Check at all quality levels.
- See-through cone is off here: keep it off.
- Close shots show wheels, arches and undersides: check each car.
- Sickness: planted pans over 120 degrees a second for more than 0.5 s; the 0.4 s fade-in of the pan helps. No shake here.
- Cuts change brightness: no cut bursts faster than one in 0.8 s.
- Haze and light rays depend on the view direction: no pop at cuts (their easing must be reset).

## Frame cost
One view, so a cut costs nothing as such. Ray tests: today 4 rays 5 times a second. New: up to 12 rays once per planned cut, spread over 3 frames before it. Hill shots see more of the road and more cars: check draw calls against the chase view. The first look in a new direction may compile or upload: aim for no frame over 25 ms at a cut.

## Check in motion
1. Ten minutes of auto drive recorded: count shots, mean length, sizes, side changes without a neutral shot (aim 0), cuts inside drifts (aim 0).
2. Each hairpin: is there a planted or hill shot, and does it start before the car turns in?
3. Wheel shot: tyre and road fill the lower half; smoke (148) reads.
4. Turn the sound off: can you still tell which way the car is going at each cut?
5. Night, tunnel, rain, village street, bridge.
6. Same seed twice: same film.
7. Take the car back in the middle of every kind of shot.

## As built (28 Dec 2026)
Code: `src/render/cinecam.js` (the whole director), `manga.js` (the speed lines). `.claude/skills/racing-ai/scripts/film-lab.js` counts and times the film.

- **Ten shots**: planted hill, apex and head-on; moving side, front three-quarter, low chase, drone, orbit; details at the rear and front wheel.
- **Knows the road**: looks up to about 2.4 s past the next cut for a bend under 60 m and is there first. Planted places are tested for a clear line as the car comes, is near and leaves.
- **Knows the driving**: a slide over 16 degrees calls a wheel shot at its start and is not cut again until it is long or half a second over.
- **One side of the road**, changed only after a neutral shot. Planted cameras stop turning once the car is past and let it go.
- **Phrase**: place, car, car, detail, car, car. Chosen from the road's seed and the metre.
- **Lines**: focus lines closing in on the car, as when driving; none for hill, head-on, drone. (Level streaks for side, apex and details were built, then taken out on 29 December 2026: the owner does not want sideways stripes. The camera angles stay.) The edge stretch only with wide lenses.
- **Other cars** within 15 m share the side, front and drone pictures.

| 83 s of auto drive, seed 9 | |
|---|---|
| shots, mean length | 36, 2.6 s (aim 3.6) |
| side changed without a neutral shot | 0 |
| cut to another view inside a drift | 1 (aim 0) |
| frames over 33.5 ms | 0 of 4,982; longest at a cut 33 ms |

The first version had one of 85 ms: the sight-line data of the big meshes is now made ready one mesh at a time.
Seen on screen: hill, apex, head-on, side, front, front wheel; Japan and England; clear day.
**Not built:** the two-panel split at a drift's start; the same director for races. **Not checked:** rear wheel and drone pictures by eye, night, rain, another car in the picture, a second run for the same film, ten minutes.

**Later (31 December 2026):** on wide roads planted cameras stand at the real edge, or over the middle on the inner side, and high enough to see over a barrier. A planted shot is only taken if the car can be seen from the moment it starts, on every road. On a freeway the car was hidden in 7 % of looks, now 0 of 419; on an avenue 1 of 262; in narrow city streets 4 to 8 %, as the car leaves the picture.
