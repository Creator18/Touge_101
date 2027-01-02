# 148. Ring tyre smoke

> **Put back, 28 Dec 2026.** What "As built" describes was made and taken out again the same day: the owner likes the original better. The game has the version from before; this sheet is kept as research only.

Researched 2026-12-28. Not built. Code: `src/effects/smokering.js`, fed by `layTyreMarks()` in `index.html` (about line 763).

**Identity:** a white collar that wraps the spinning tyre inside its arch, is thrown off backwards, and rolls up into a few big inked puffs that hang on the road behind.
**Not this:** soft grey fog; a string of equal hoops; smoke that starts at the hub; two sides that are exact mirrors; a wall in front of the player's own car.

Marks: (S) sourced, (M) measured from a photo, (E) my estimate. Sizes (M) are scaled from the car's known length and are good to about 20 %.

## What the game does now
| thing | value | where |
|---|---|---|
| ring | wind streaks on half an ellipsoid round the axle, ray-traced in a box, hard edge, paper / grey / ink | FRAG |
| life, gap | 0.55 s; a pair every 0.07 s at full smoke (14 a second) | `RING.life`, `gap` |
| size | 1.05 to 2.5 x tyre radius, so about 0.34 to 0.8 m radius; back half stretched up to 2.4 x | `open`, `stretch` |
| travel | keeps 0.3 of the car's speed, rises 0.5 m/s | `carry`, `rise` |
| amount | the harder-working tyre of the axle: (marks - 0.15) / 0.85, over 0.12 | index.html |
| pool | 48 meshes, each its own material; hidden within 3.5 to 1.5 m of the camera | |

**Good, keep:** the ring itself, the hard ink look, true depth against car and road, the ring as an arch cut by the road.

**Weak:**
1. **It ends too soon.** Everything has gone 0.55 s after birth. At 15 m/s that is 8 m of trail at the very most, and in truth the rings fade over the last car length. Real smoke is still growing then.
2. **It never becomes a cloud.** It stays a thin streaked band; it has no body, no lit side and no shaded side.
3. **Even beat, equal size.** One ring each 0.07 s, all alike. "Repeated, even timing quickly becomes apparent and unnatural" (S: awn.com, Gilland).
4. **The sides are exact copies** (same seed), and the easy tyre smokes as much as the hard one. In a slide the loaded outer rear should lead.
5. **It opens round the hub.** Real smoke is born where the rubber meets the road, then climbs the tyre.
6. **It moves at full frame rate** while the ink line round the car is redrawn 12 times a second (`fx.js`). The two do not look drawn by one hand.
7. **It doesn't know the surface or the tyre's heat.** Wet road, cold tyre and hot tyre give the same smoke.
8. `Math.random()` seed: no two test runs match.

## What real smoke does
About 640 small pictures looked over on Wikimedia Commons (drift events, burnouts, racing lock-ups, smoke rings); roughly a third show tyre smoke. 27 opened large. Links only, no copies kept.

| picture | take from it |
|---|---|
| [wheel in smoke](https://commons.wikimedia.org/wiki/File:Demonstrations_with_motorcycles_-_Iran_%286%29.jpg) | **the one to build from.** A complete collar: smoke fills the gap between tyre and arch all the way round, about 0.25 wheel diameters thick, blue-grey and thin in the arch, white and thick at the road |
| [Nova at night](https://commons.wikimedia.org/wiki/File:Eugene_Nova_Burnout_%2818657499315%29.jpg) | the same collar as a clean pale ring outside the black tyre; one plume leaves its top and climbs the body |
| [motorcycle tyre](https://commons.wikimedia.org/wiki/File:MRA_Toy_Run_2009_%284183120660%29.jpg) | smoke rides round stuck to the tread's edge and leaves at the top in rags |
| [D1, side on](https://commons.wikimedia.org/wiki/File:D1_GP_%281457486290%29.jpg) | drift: about 1.2 m high 1.5 m behind the wheel, 1.7 m high one car length back (M) |
| [D1, RX-8](https://commons.wikimedia.org/wiki/File:D1_GP_%281457508806%29.jpg) | the smoke's top is level with the boot, 1.4 m (M), flat bottom on the road, streaked by speed near the car and lumpy further back |
| [Corvette](https://commons.wikimedia.org/wiki/File:Gridlife-gingerman-raceway_%28cropped%29.jpg) | big billows 2 x the car's height; **lit top, clearly darker underside**; small curls right at the wheel, big shapes behind |
| [two Mustangs](https://commons.wikimedia.org/wiki/File:Abdulhadi_Al_Qahtani_Drifting_at_Gatebill_2013_along_with_Vaughn_Gittin_Jr..jpg) | the cloud is 2.5 m high just behind and about 3 m further back (M); its top edge is a row of rounded bumps, large and small mixed |
| [Jaguar](https://commons.wikimedia.org/wiki/File:Jaguar_XFR_-_Goodwood_Festival_of_Speed_%285872290296%29.jpg) | the top edge climbs at about 20 to 25 degrees (M); bottom edge flat |
| [Camaro lock-up](https://commons.wikimedia.org/wiki/File:Camaro_at_Barber_2010.jpg) | light smoke: a few separate rags, not a cloud |
| [lab-clean ring](https://commons.wikimedia.org/wiki/File:%D0%9A%D0%BE%D0%BB%D1%8C%D1%86%D0%BE_%D0%B8%D0%B7_%D0%B4%D1%8B%D0%BC%D0%B0.jpg) | the tube is a quarter of the ring's outer width (M); hole edge ragged |
| [big old ring](https://commons.wikimedia.org/wiki/File:NNSA-NSO-263.jpg) (1955 test, public domain) | an old ring swells: about ten bumps on the outside, the hole closes to a slot |
| [rings and curls](https://commons.wikimedia.org/wiki/File:Smoke_Rings_%284446627539%29.jpg) | a ring dies into hooks and commas, not into haze |

**Same in nearly all of them:** white at the road, thinner and bluer higher up; a flat bottom; a lumpy top; smoke only behind the wheel in a moving car, all round it when the car stands; the outside rear smokes most. On a wet track (one rainy D1 event, about 60 pictures) there is **spray and hardly any smoke**.

| fact | figure | source |
|---|---|---|
| what it is | vapour from the rubber's oils that condenses in the air, "more like steam", white; rubber up to about 400 degrees | (S) carthrottle.com/news/if-you-think-tyres-produce-smoke-during-burnout-youre-wrong |
| heat matters | smoke starts once the tyre is hot, then grows with slip; rides round with the tyre and comes off it | (S) beamng.com/resources/smoke-dust-fx.39628 |
| trail | hangs 10 to 20 s in that simulation | (S) same |
| where it goes | piles up at the contact patch, wraps the tyre, thrown off the top of the tread | (S) beamng.com/resources/gfx-volumetrics-real-3d-tyre-smoke.40391 |
| a clean ring | forms only from a short push; longer than about 4 diameters and it drags a tail | (S) en.wikipedia.org/wiki/Vortex_ring |
| growth | a ring's width grows steadily with time | (S, search summary only) viscous-decay study |

**Height behind the wheel (M, 5 photos):** 0.6 m at the wheel, 0.9 to 1.4 m at the bumper, 1.7 to 2.5 m one car length back, about 3 m at two. Rule: height = 0.6 + 0.35 x distance, up to 3 m.

**Colours, light / middle / dark (M):**
| where | colour |
|---|---|
| grey day | `e6e8e9 / d5d8dc / a3a9b1`; `dae0e0 / cfd7da / c1cbd0` |
| sun, thick | `f5f2ef / e7e1de / d2c7c0` |
| thin, over dark road | `cad0db / 9898a2 / 596276` |
| night, by lamps | `728ba3 / 576784 / 363d52`; `8a8c8b / 7d7f7f / 556275` |

By day the shade is only 15 to 30 % under the light. At night smoke is mid blue-grey, **never white**, unless a lamp is on it.

## How it is drawn and how other games do it
- **Hand-drawn effects** (S: awn.com, Gilland): the outline first, then big, middle and small shapes mixed; never equal puffs; parts overlap in time.
- **Anime smoke tools** offer 1, 2 or 3 pictures per drawing (S, search summary: superhivemarket). Two (12 drawings a second) suits this game; the car's ink already runs at 12.
- **Need for Speed Unbound:** drawn smoke over a real world, tied to bumps, turns and boosts as a reward for good driving; can be toned down (S: gdcvault.com/play/1029028, pcgamer.com). Lesson: smoke may say "well done", and it needs a switch.
- **Forza Horizon 5:** smoke depends on tyre heat: much in summer and long drifts, little in winter (S: racinggames.gg).
- **F1 25:** players complain of smoke in every braking zone without a lock-up (S, search summary: EA forum). Lesson: no slip, no smoke.
- **Stylised smoke in engines** (S: realtimevfx.com/t/21571): flat cards look flat however they are lit. Solid shapes shade properly.
- I found no text that explains how Shigeno draws tyre smoke, and I took no manga pages.

## Brief
1. Keep the ring. It becomes **the first act** of three: collar, throw, puff.
2. Body: a lit side, a shaded side, an ink edge. Solid fills, no fade to transparency (the owner's rule for trails, `tyre-trails` skill).
3. Low at the wheel, higher behind, flat on the road.
4. Uneven: size, gap and timing vary; the harder tyre smokes more.
5. Smoke follows slip, load, heat and surface.
6. The player always sees the car and the way it is heading.

## Recommended design
**Act 1, collar (0 to 0.18 s).** The present ring, tighter: radius 1.05 to 1.3 x tyre, band 0.25 of the wheel's width across, not stretched. Starts at the contact patch and sweeps round with the wheel in 0.08 s. In a standing burnout it stays; above 5 m/s only the back 200 degrees show.

**Act 2, throw (0.1 to 0.45 s).** The ring leaves back and outward, as now: to 2.2 x radius, stretch 1.4. Its edge breaks into 7 to 10 bumps, then hooks.

**Act 3, puffs (new; 0.25 to 1.4 s).** Low-poly lumps, facets visible.
| part | number (E) |
|---|---|
| shape | 3 shapes, a squashed ball of 40 to 80 faces with 5 to 7 lumps, flat underneath |
| size | born 0.35 m across, 1.3 m at 0.4 s, 1.8 m at the end; each x 0.7 to 1.4 |
| rise | centre to 0.45 of its height; then 0.4 m/s |
| speed | keeps 0.25 of the car's speed, drag 3/s; plus the wind |
| rate | 5 a second per tyre at full smoke, gap varied by 40 % |
| life | 0.9 to 1.4 s |
| death | holes open and the lump shrinks into 2 or 3 rags over the last 0.35 s; no alpha |
| colour | paper `f2f1ec`, shade `cfd2d6` (darker under and away from the sun), ink edge; x the light of the hour; within 6 m of the brake lamps a flat red patch |

**Amount** = slip power, not slip alone: `clamp((marks - 0.15) / 0.85) x (0.4 + 0.6 x load share) x heat x surface`.
| heat | tyre under 60 C (the display's own cold mark): 0.3; 80 C and over: 1 |
|---|---|
| surface | dry 1; damp 0.4; wet 0.1 (use spray instead); snow 0; gravel: dust of its own colour, item 129-134's work |

Each tyre takes its own amount and its own seed. Below 0.35: collar and rags only. Above 0.6: puffs.

**Drawn on twos.** Shape, streaks and holes step 12 times a second. **Position never steps**: it moves every frame, or it judders against the road.

**A held drift builds:** rate x 0.7 in the first 0.4 s, 1.0 to 2 s, 1.25 after. It rewards holding on and stops every flick being a cloud.

**View rule.** From the chase camera (6 to 9 m back, 2.2 m up) the smoke lies between player and car. So: puffs in the cone from camera to car stay under 0.9 m high; nothing within 3.5 m of the camera (as now); cap the share of screen covered at about 20 % by lowering the rate. In the cinematic camera and replays drop the 0.9 m cap: there the smoke is the picture.

**Settings:** Smoke: full, light (acts 1 and 2 only), off.

## Traps
- Growing smoke hides the road exit. Test with the car at 40 degrees, both ways.
- The smoke must not be picked up by the car's afterimage (149), or it copies itself.
- **Flicker.** 14 hard white rings a second beat over a large area. The web safety limit is three flashes a second, or under 25 % of a 10-degree field, about 341 x 256 px on a 1024 x 768 screen (S: w3.org, WCAG 2.3.1). Overlap births so brightness at one spot does not pulse; test at night, where white on black is worst.
- Ink outline round every puff turns to scribble at distance: drop the inner lines past 25 m, the puffs past 80 m.
- Puffs cutting into walls and barriers: shrink to the free side, or accept; do not draw through.
- Multiplayer and rivals: same smoke from their own slip, at half rate.

## Frame cost
- **Now:** up to 48 boxes, each its own draw and its own material; each pixel solves a sphere and up to four noise look-ups; it writes depth, so the early depth test is lost. Boxes near the camera overlap. This is the dear part.
- **New:** acts 1 and 2 live half as long: cap 24. Puffs: one instanced mesh, cap 64 (about 5,000 faces), motion worked out in the vertex shader from birth time, so the processor only writes a birth. One draw plus one for ink.
- Budget: not over today's worst case, and under 1 ms at 1280x720 on the reference laptop (E; measure with the `optimize` probe). For scale: a full 3D smoke simulation costs 1.1 to 4.8 ms on an RTX 5070 Ti at 3440x1440 (S: beamng 40391).
- Low setting: 12 rings, 24 puffs, no ink on puffs.

## Check in motion
1. Standing burnout, side view: collar is whole, plume climbs the body.
2. 60 km/h drift, side view: heights at bumper and one car length match the table.
3. Long drift from the chase camera, left and right: can you see the exit the whole time?
4. Front lock-up: a few rags, no cloud. Hard braking under ABS: next to nothing.
5. Wet: spray, no white cloud. Cold tyre: light.
6. Step through 24 pictures: no two rings alike, sides differ, no pop at birth or death.
7. Night with brake lights: blue-grey, red patch near the lamps, no white flash.
8. Same seed, same run, twice: identical.

## As built (28 Dec 2026)
Code: `src/effects/tyresmoke.js` (how much each tyre smokes), `smokering.js` (acts 1 and 2), `puffs.js` (act 3), called from `layTyreMarks()` in `index.html`.

- **Amount** = slide x load x heat x surface, each tyre on its own with its own seed. Cold rubber (under 50 C) gives 0.3, full from 95 C. Wet: rings only, at 0.45, as thrown water. No smoke on snow.
- **Rings**: run round the tyre from the road in 0.08 s, 0.5 s long, uneven gaps and sizes, streaks redrawn 12 times a second.
- **Puffs**: 7 low-poly lumps each, one mesh for fills and one for ink, 64 at most, one each 0.95 m of road at full smoke (5 to 15 a second a tyre), to 2 m across, 0.9 to 1.4 s; torn open at the end, never see-through.
- **Dust and powder** (added): the same puffs in the ground's colour off dry dirt, gravel, turf and earth; white off lying snow.
- **Light**: takes the hour's light; blue-grey at night, red where the brake lamps reach it.
- **View**: from the driving camera nothing over 0.85 m stands between lens and car. The cinematic camera sees it all.
- **Settings**: TYRE SMOKE full, light (rings), off. Other cars smoke at half rate.

| check | result |
|---|---|
| 20 s of repeated 35 degree slides, dry, day | 0 of 1,201 frames over 33 ms, longest 23 ms, 21 puffs at most |
| 18 s the same in rain (Carry) | 4 of 1,081 over 33 ms, longest 38 ms |

Seen: day, tunnel, night, rain, snow, forest track; from the side, the front and the driver's seat (slides posed by script).
**Different from the plan:** more puffs and closer (at 5 a second they stood apart like balls); rings kept in the wet.
**Not checked:** standing burnout, front lock-up, other cars' smoke in a race, a slow computer, same seed twice.

## Which way it goes (2 January 2027)

The owner: the smoke always looked as if the car were driving forward; the sides were right. The look is the original ring shader still; only its ends and its push changed (`smokering.js`).
The smoke goes where the tread throws it over the road, less what the car leaves behind: `0.35 × (car's speed along itself − tread speed)`, at most 7 m/s, minus 0.7 of the car's speed. The sign says which end of the ring stretches.

| | smoke goes |
|---|---|
| wheelspin from rest | to the tail |
| spinning in reverse | to the nose |
| rolling back, gas on or wheels locked | to the nose |
| locked going forward; a slide | to the tail |

The streaks wind the way the wheel turns. Sideways lean as before.
