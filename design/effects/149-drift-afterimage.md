# 149. Drift afterimage

> **Put back, 28 Dec 2026.** What "As built" describes was made and taken out again the same day: the owner likes the original better. The game has the version from before; this sheet is kept as research only.

Researched 2026-12-28. Not built. Code: `src/effects/afterimage.js`; called in `index.html` about line 1748 while `points.drifting`.

**Identity:** a few clear, separate drawings of the car, one behind the other along the slide, each older one with less in it: first tone, then only line, then gone. Two red lamp lines tie them together.
**Not this:** a smear of seven overlapping cars; a glow; ghosts brighter than the car; anything between the player and the next bend.

Marks: (S) sourced, (M) measured from a photo, (E) my estimate, (C) read from the code.

## What the game does now
| thing | value (C) |
|---|---|
| a ghost | the whole car frozen in its pose, own colours lifted 6 % to paper, bright rim, ink outline, tail lamps red |
| when | every 0.07 s while a drift counts: starts over 12 degrees and 25 km/h, ends under 7 degrees plus 0.45 s |
| fade | see-through at 0.52, gone in 0.5 s as alpha x (1 - k squared) |
| number | about 7 alive, 12 at most |
| build | 5 rigid pieces, each with a depth-only twin: 10 meshes and 5 outline draws a ghost |

**Good, keep:** true pose (roll, steer, wheel spin), fixed in the world, no memory use while driving, red lamps, first ghost at the instant the slide starts.

**Weak:**
1. **Too close together.** A step is speed x 0.07 s: 0.8 m at 40 km/h, 1.4 m at 72 km/h. A car is about 4.3 m long, so each ghost covers 70 to 80 % of the next. It reads as one thick smear, not as moments.
2. **Spaced by time, not by distance.** The slower the slide, the worse the pile.
3. **Old ghosts hide young ones.** Every depth twin is drawn before any colour (order 7, then 8), at full strength whatever the ghost's age. From behind, the oldest and faintest ghost is nearest to the camera, so where it covers the fresh ones they are cut out by something almost invisible. Read from the code; confirm on screen.
4. **Not lit.** Colours are baked and never multiplied by the light, so at night a ghost can outshine the car.
5. **It fades as glass.** Everything else in this game is flat fill, tone and ink. The owner's rule for trails: "No fades, no glow".
6. **On or off.** 13 degrees looks the same as 50.
7. **Dear.** About 7 x 15 = 105 extra draws, each of the car's full mesh.

## What real pictures show
401 small pictures looked over on Wikimedia Commons (repeated exposures, Marey's plates, motion lines, moving vehicles; about 125 of them turned out to be spinning-disc tests of no use). 12 opened large. Links only.

| picture | take from it |
|---|---|
| [Audi rally car on a bend](https://commons.wikimedia.org/wiki/File:Audi_TT_3.2_Quattro_Rally_passing_by.jpg) | **the one to build from.** Five crisp cars, **nose to tail**, about one car length apart (M). The bend itself is drawn by the row. Every car can be read |
| [Duval, hairpin](https://commons.wikimedia.org/wiki/File:Fran%C3%A7ois_Duval_-_2007_Rallye_Deutschland.jpg) | five exposures, 0.5 to 1 car length apart, turning about 90 degrees in all; see-through ones muddle where they cross, the last solid one holds the picture |
| [Loeb](https://commons.wikimedia.org/wiki/File:S%C3%A9bastien_Loeb_-_2007_Rallye_Deutschland.jpg) | three, overlapping by half: already hard to tell apart from behind. This is our camera's view |
| [Groenholm](https://commons.wikimedia.org/wiki/File:Marcus_Gr%C3%B6nholm_-_2007_Rallye_Deutschland.jpg) | four with clear gaps: easy |
| [Marey, runner, 1883](https://commons.wikimedia.org/wiki/File:Laufen_%281%29_1883.jpg) | six figures, one body width of air between: perfect to read |
| [Marey, walker, 1885](https://commons.wikimedia.org/wiki/File:Marey_La_m%C3%A9th._graphique_0752.jpg) | thirty on one plate: only the white caps and leg lines can be read |
| [barge train on the Rhine](https://commons.wikimedia.org/wiki/File:Raumbedarf_eines_Schubverbands_bei_Kurvenfahrt_%2810436608916%29.jpg) | a long body sliding round a bend, overlapping: **the outline fan shows the slide angle beautifully**, the bodies do not |
| [car lamps at night](https://commons.wikimedia.org/wiki/File:Autoscheinwerfer_bei_Nacht_%28Langzeitbelichtung%29_001.JPG) | two clean parallel lines tell the whole path |

**The lesson, from 1883 on:** few and apart, or many and only lines. Marey met our fault and dropped the body: he dressed men in black with white stripes, so that only lines printed (S: smarthistory.org, artforum.com; search summaries).

## Eye, animation and games
| fact | figure | source |
|---|---|---|
| how long the eye itself holds a flash | 100 to 300 ms by flash tests; only 2 to 5 ms by moving-dot tests | (S, search summary) Farrell, Pavel, Sperling 1990 |
| ghosts in animation | best when movement is too fast to read without them; used badly they look like a stuck frame | (S) blog.animschool.edu |
| many copies ("multiples") | suit quick repeated movement | (S) same |
| repeated figures in comics | an accepted sign for motion, order and direction; quieter than motion lines | (S, search summary) PMC12552011, 315 comics |
| Bug Fables | 5 copies, 5 pictures apart, each lasting 20, half see-through | (S) aldelaro5.github.io |
| Touhou Ice Hockey | 0.1 s apart, 0.25 s life, darkened toward blue, off at low speed; drawn behind the player | (S) chocola-mint.itch.io devlog |
| fighting games | about 50 % to start | (S, search summary) construct.net forum |
| BeamNG "TLT" | Initial D style red lamp trails; lettering at a 35 degree drift | (S) beamng.com/resources/36631 |
| Need for Speed Unbound | drawn effects with a switch; tied to turns and boosts | (S) pcgamer.com |

I found no staff account of the car or lamp trails in the Initial D films, nor of Edgerunners' coloured ghosts. Nothing here is claimed about them.

Games agree on **5 copies at most, 0.08 to 0.1 s apart, 0.25 to 0.35 s long**. Ours are more, closer and longer.

## Brief
1. Each ghost can be told from the next.
2. Older means **less drawn**, not more transparent.
3. The row shows the slide: angle and path.
4. More slide, more ghosts.
5. Never brighter than the car; never in the way.

## Recommended design (numbers E unless marked)
**Spacing by distance:** one each 0.6 of the car's own length (about 2.6 m), and never under 0.08 s apart. At 72 km/h that is one every 0.13 s.

**How many, by slide angle:** 12 to 20 degrees: 2. 20 to 35: 3. Over 35: 4. Longest life 0.45 s. A flick into a drift: the first one at once, as now.

**Three states, hard steps:**
| age | what is drawn |
|---|---|
| 0 to 0.12 s | flat fill: the body in **one** shade of its own colour, darkened 25 %, windows and tyres ink; ink outline |
| 0.12 to 0.28 s | screentone: the same shade as 45-degree dots, coverage 50 falling to 20 % in three steps; outline |
| 0.28 to 0.45 s | outline only, breaking: 100, 60, 30 % of its length, gaps opening from the nose |

Dots are fixed to the screen with a pitch of 5 px at 720 lines, stepped 12 times a second like the car's own ink. No alpha anywhere. If the owner misses the see-through look, keep state 1 as now at 0.4 and use states 2 and 3 for the rest.

**Lamp lines.** Two flat red ribbons from the tail lamps through all ghosts, 0.10 m wide at the car, to a point after 0.4 s (8 m at 72 km/h). Colour `e0220f` by day, `ff2a14` at night, thin ink edge by day only. Drawn with the brake lamps lit, over 40 km/h. This is what reads at night and in small windows.

**Light:** multiply by the hour's light and the car's shadow state. At night states 2 and 3 are line and lamp only.

**View rule:** from the chase camera, a ghost under 4 m from the lens goes straight to outline; under 2.5 m it is dropped. Ghosts never cover the screen's middle third beyond the car's own outline by more than 10 %: skip the next one instead.

**Order fix (do this first, it is small):** draw oldest to youngest, each as twin then colour; or keep one shared depth rule so a ghost past state 1 writes no depth.

**With other effects:** smoke (148) in front of ghosts; ghosts never of smoke, driver tag or shadow. Wet road: no reflection of ghosts.

**Settings:** Afterimage: full, lines only, off.

## Traps
- **Stuck-frame look.** A ghost at constant strength and then gone reads as a stutter: the steps of state 2 matter.
- **Flicker.** One ghost each 0.13 s is about 8 changes a second. The safe limit is three flashes a second or a small area, 341 x 256 px on a 1024 x 768 screen (S: WCAG 2.3.1). Lines and dark fills change brightness little; white flashes do not. Keep fills darker than paper.
- Dots crawl if fixed to the car, swim if fixed to the world: fix to screen.
- At a standstill spin (donut) ghosts pile up in one place: the distance rule gives none; keep one each 25 degrees of turn, 3 at most.
- Hitting a wall or resetting must clear them (the 15 m rule exists; add a clear on crash).
- Rivals and multiplayer cars: lamp lines only.
- Forza players report a car "after-image" in the chase view as a fault (S: forum title only). A half-seen ghost looks like a broken picture; a drawn one looks meant.

## Frame cost
- Now: about 105 draws of full car mesh, at the moment smoke is also at its worst.
- New: 4 ghosts at most. Make one simple silhouette mesh per car (aim under 1,500 faces) for states 2 and 3; body and wheels merged into one with a wheel index, so a ghost is 1 draw, plus 1 outline. Lamp lines: 1 draw, 2 x 24 pieces.
- About 10 draws in all, down from 105. Drop the depth twins.

## Check in motion
1. Freeze a 30 degree drift at 70 km/h: count the ghosts; each outline can be followed by eye.
2. Same from the chase camera: fresh ghosts are not cut away by old ones.
3. 35 km/h hairpin: no pile.
4. Night: lamps lead, no ghost brighter than the car.
5. Left-right link: the row crosses over cleanly and shows both angles.
6. Next bend visible the whole time; ask someone who has not driven it.
7. Donut, crash, reset, car change.
8. 24 pictures in a row: no pop, no pulsing.

## As built (28 Dec 2026)
Code: `src/effects/afterimage.js`. The lens and canvas now carry a stencil (`lens.js`, `index.html`).

- **Spacing** by road covered: 0.6 of the car's length, never under 0.08 s; 2, 3 or 4 ghosts over 12, 20, 35 degrees; each 25 degrees of turn when nearly standing.
- **Three states**: flat fill (0.12 s), screentone in three steps (to 0.28 s), line breaking up from the nose (to 0.45 s). No see-through anywhere. At night the tone is left out.
- **Lamp lines**: two red ribbons, 55 mm wide (the planned 100 mm hid the car), 0.35 s, over 40 km/h.
- **View**: between the driving camera and the car a ghost is line only; under 2.5 m from the lens, or still on top of the car, it isn't drawn.
- **Order**: each ghost marks its shape in the stencil and its line is drawn only outside it, so ghosts no longer cut each other or the car's own ink.
- **Cost**: 3 draws a ghost, 12 at most, and 1 for the lamps (was about 105). Built as the car arrives, not in the first drift.
- Cleared by a crash (over 2.2 m/s), a reset, a new road. No ghosts in the wet road's mirror.
- **Settings**: DRIFT AFTERIMAGE full, lines, off.

Seen on the Elise, GT-R and Carry, by day and night. **Not built:** lamp lines for rivals. **Not checked:** the other cars, a donut, a left-right link in motion, the next bend's visibility with a person driving.
