# Shadow, black and tone (upgrade item 126)

Built 2026-12-28 (src/cars/kit/materials.js, src/world/ink.js (foot)). Researched 2026-12-28. Read `lines-overview.md` first.

## Built
the dots stay on the cars; scenery has pen strokes that lie on the facet, in patches in half shade, everywhere in deep shade and cast shadows, a second way across in places, evenly spaced on the screen at any distance; a rough black foot, 5 to 10 cm wide, where upright things meet the ground. Not built: black gaps in crowns, separate night and rain sets.

**Identity:** three steps only: empty, struck with parallel lines, solid black. The light always comes from one side.
**Not this:** dots and strokes over the whole picture, or grey dirt in every corner.

## What was looked at
| source | what it teaches |
|---|---|
| *Sand Land* | shade by strokes in one direction per facet, crossed only in the deepest; black only under and inside things |
| mountain lesson (Sato) | white is sunlight; two crossed layers, **as diamonds, not squares**, for green slopes; three for deep rock shade; even spacing |
| kakeami article | small patches of parallel strokes set side by side at changing angles; 1 to 4 layers for darkness; graded by dropping layers |
| MAEDAX lesson | tone over everything looks cold and flat; put it in the near stones and dark water only |
| Too Corporation, tone tips | common screen is 65 lines per inch; 5 % is very light, above 75 % very dark; do not stack several tones over 60 % |
| CGWORLD, computer backgrounds | dark corners found by the computer, then cut into 3 steps, each filled with one more turned layer of one stroke tile; a printed-looking result |
| *Initial D* | night is one middle tone, with white kept for lamps, paint, rail and smoke, black for bushes and gaps |
| Otomo, Nihei, *Maison Ikkoku* | black buildings with white windows; or black with light only along edges |
| Taniguchi | dusk: sky graded, land and buildings one light tone; wet road: flat tone with upright white cuts |
| *Children of the Sea* | rain: uneven slanted strokes; white scraped over dark |
| Shogakukan course, part 2 | black flash with white lines for impact; speed lines dense where fast |

## Measured balance
Share of the panel that reads as dark, middle and light when the picture is slightly blurred. Rough: scans differ.

| panel | dark | middle | light |
|---|---|---|---|
| *Sand Land*, desert noon | 2 | 19 | **78** |
| *Sand Land*, ruined city | 6 | 28 | 66 |
| Taniguchi, street, lane, shore | 1 to 6 | 27 to 33 | 61 to 71 |
| *Emma*, lane | 8 | 42 | 50 |
| *Golgo 13*, dry valley | 16 | 21 | 64 |
| Asano, hill road | 28 | 31 | 41 |
| *Uzumaki*, town and sea | 23 | 50 | 27 |
| *Mushishi*, wood | 30 | 52 | 18 |
| ***Initial D*, night cliff, two panels** | **25 to 29** | **53 to 57** | **15 to 22** |
| *Initial D*, night guardrail | 49 | 27 | 24 |
| Taniguchi, dusk tower | 26 | 64 | 10 |
| *Akira*, night towers | 41 | 51 | 8 |
| *Blame!* | 61 | 34 | 5 |

**Even the darkest race panels keep 15 to 24 % clean light.** That light is the road, the rail and the car.

## Rules in numbers
| step | used for | spacing at 720 / 1080 | stroke | area inked |
|---|---|---|---|---|
| 0 empty | lit facets, snow, wet glare | – | – | 0 to 3 % |
| 1 one layer | shade facets, near and middle | 6 / 9 px | 1.2 / 1.8 | 20 % |
| 2 two layers, 35 to 50° apart | deep shade: under trees, gorge, undersides | 6 / 9 | 1.2 / 1.8 | about 36 % |
| 3 black | see below | – | – | 100 % |

- Hatching is **a layer of ink over the shade colour**, 50 to 70 % opaque, not a replacement. With it, lift the shade colour 5 to 10 % so the total stays the same.
- **Direction**: down the slope on rock and earth, upright on walls, along the length on beams, level on water, along the road under cars. One per facet.
- **Edge**: strokes start firmly at the shade border and thin away from it. A border of 5 to 10 ragged strokes is worth more than a filled face.
- **Distance**: step 1 to 60 m, thinning to 150 m, then colour only.
- **Dots**: sky, smoke and flat night distance only. 65 lines per inch cannot carry to a screen; use 4 to 6 px dots spacing at 720, 6 to 9 at 1080. The interface already uses dots; in the world, use strokes. The cars carry dots today; that is their look and is left alone here.

**Solid black, and only here:**
1. **Under every car**: already there and right (`src/effects/blob.js`: one flat near-black, always on, by the user's own rule). Leave it alone.
2. **Foot line** where cliff, wall, house or tree meets the ground: uneven, 0.05 to 0.25 m, broken a third of the way, thicker on the shade side.
3. Cracks, drain slots, vents, open doors, under eaves, between boulders.
4. Gaps in leaves and between trunks, 5 to 10 % of a crown.
5. Night: nearest bushes and trees against the sky.

**Target for our picture:** black 3 to 6 % by day, 10 to 20 % at night. Hatched area 10 to 15 % by day.

## By time and weather
| time | light | strokes | black | sky |
|---|---|---|---|---|
| noon | large empty areas, short shadows | shade facets only | feet and gaps | empty, one cloud edge |
| morning, evening | long shadows across the road, one side of everything in shade | one direction, long, along the shadow | more | graded, a few level strokes |
| overcast | no lit side | fewer; only undersides | feet | flat, light |
| **night** | **lamp pools and paint empty** | on what lamps graze, short, fading with the lamp | bushes, far walls | flat; darkest at the top |
| rain | sheen: upright pale cuts below lamps and cars | reflections upright; road edge strokes | darker edges | low, level strokes |
| snow | almost nothing on snow; upright faces hatched | only on faces without snow | trunks, rock, water look blackest | **darker than the ground** |
| fog | front layer only | none past 40 m | front feet only | none |
| speed over 120 km/h | – | strokes along travel at the frame edges | under cars stays | speed lines as now |

**Rain strokes**: slanted 5 to 20° (more with speed), lengths uneven 1 to 4, about 1 in 8 bold, pale over dark and dark over pale sky; gaps between groups. Splash: small broken crown. Ours are all one opacity and colour.

## What our game does wrong
1. **Corrected 2026-12-28:** an earlier version of this sheet said the world has no tone or hatching. It has: `src/cars/kit/materials.js` changes three.js's toon shader for **every** toon material, land and cars alike. The middle step gets 45° dots every 5 device pixels (30 % darker inside a dot), the darkest step and cast shadows get bigger dots and diagonal hatching every 4.5 pixels (25 %). It is **fixed to the screen**, one direction everywhere, the same near and far. So it slides over the land as the camera moves, it does not follow facets, and on a sharp screen the dots shrink because they are counted in device pixels.
   **Likely fault, to check by eye:** the shader takes the *lowest* light step over **all** lamps, and three.js runs that sum for unlit lamps too (read in r170's source). A sunlit face turned away from a lamp that is off, or parked at the start of the road, can then be dotted or hatched as if in shade. If so, tone covers far more than the shade. Test: count only the sun in `mangaLit` and compare the same frozen frame.
2. No black in the scenery: cars have it under them, but houses, walls and trees look placed on top of the ground.
3. Night multiplies all colours down, so the balance slides to dark and middle, and the light part is lamps only. Rail tops, paint and posts should hold.
4. Rain is one kind of thin line.
5. The start sketch in `src/render/lens.js` (`drawing()`) already hatches dark parts, 5 px apart: also **fixed to the screen**, but it only shows in the short reveal.

## Build brief, large to small
1. **Settle today's tone first**: check the lamp fault above, then decide with the user whether the screen dots stay, go, or stay on cars only. New hatching on top of the old would be double.
2. **Foot lines** under walls, houses, cliffs and trees, in the same near-black as the car's shadow. Largest gain for least cost: dark strips made with the chunk. Cast sun shadows already have crisp edges; keep them.
3. **Hatching on shade facets of cliffs, slopes, walls**, in the shared toon material: a stroke tile laid in world metres on the facet's own plane, turned by the slope; shown only where the light step is shade; faded by distance. One texture read.
4. **Keep spacing steady on screen**: strokes fixed in the world get denser with distance. Use nested sizes: at each doubling of distance every second stroke fades out, the rest keep their width (Praun's method). Then nothing slides and nothing jumps.
5. **Ragged shade border**: shift the light step by the stroke tile, so the border breaks into strokes.
6. **Black gaps in crowns and between trunks.**
7. **Night set**: hold paint, rail top, posts and car at least two steps lighter than what is behind them.
8. **Long shadows with strokes** across the road, morning and evening.
9. **Rain and snow sets.**
10. Optional: dots in the night sky, fixed to the sky.

## Risks
- **Swimming and shimmer**: strokes on the screen swim; strokes on the world shimmer without the nested sizes. *Return of the Obra Dinn* had this trouble and fixed its dots to a sphere round the camera (read second-hand). Strokes on moving cars: none.
- **Stretching** on steep faces if laid from above: use the facet's own plane.
- **Moire** with dots at changing screen sizes: keep dots out of the 3D world.
- **Legibility at night**: black beside the road must never hide a wall or a car. Hazards keep a pale edge.
- **Too dirty**: start at half the strengths above.
- **Frame time**: one more texture read on the largest surfaces. Small on a normal card, felt on old laptops; switch off with the low setting. Not measured.

## Questions for the user
1. Hatching by day at all, or only in deep shade and at night? (I recommend by day too, on cliffs and walls.)
2. Is true black under trees and at feet wanted, or the darkest colour of the season (deep blue at night, brown in autumn)?
3. Crossed strokes (two layers) or single strokes only? Single is cleaner on low poly.
4. Today's screen dots and hatching on land and cars: keep, limit to cars, or replace on land with strokes that stay on the rock (recommended)?

## Sources
As in `lines-overview.md`: nlab 3273500; archives 151280 and 155067; japanesewithanime.com/2020/03/kakeami.html; tips.clip-studio.com/en-us/articles/4256; cgworld.jp 202003-cgw259t1manga-2 and -3; hhoppe.com/proj/hatching; alanzucconi.com (Obra Dinn). Stroke spacing, black shares and foot widths are my proposals from the pages, not taught figures. The game was not run.
