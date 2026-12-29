# Rest house at the scenic parking (upgrade item 50)

Built 2026-12-28 (src/world/rest.js, placed in world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Two buildings in place of the mixed one, by hash: a long low toilet house (two open ways in with a wall seen inside, brown boards under cream plaster, a slatted strip under wide eaves that glows at night, hipped or gabled roof in tile or metal, small figures for signs, a tap) and, where there is a view, every other time an open shelter: four posts on stone feet, braces, a hipped roof, benches and a table.

**Identity:** two different small buildings, and the game has mixed them. (a) A **toilet house**: low, dark brown and cream, a wide roof with deep eaves,
open doorways without doors, a high strip of windows. (b) An **open shelter** (azumaya): four or six wooden posts, a hipped roof, a bench inside, no walls.
**Not this:** a cream box as deep as a car is wide, with two shut doors and a lit band like a shop.

## References (refs/rest-house/, authors, licences and links in credits.txt)
**Thin.** About 20 frames near mapped toilets, shelters and shops, and the lay-by pictures of item 24. Five kept. No close picture of a small
roadside toilet house was found; toge-15 in refs/lay-by (dark log toilet hut, Tsugaru Pass, rain) is still the nearest.

| file | shows |
|---|---|
| open-shelter-by-the-road | **the shelter to build from**: hipped roof on plain square posts, benches inside, behind a hedge, seen while driving |
| shelter-and-map-board | small dark hipped shelter beside a map board under its own little roof |
| roadside-station-at-dusk | long low hall, wide gable roof, green boards below and pale above, windows lit under the eaves, parking marks in front |
| mountain-rest-house-in-rain | the big kind at a mountain's fifth station: three floors, cream, deep roof |
| log-front-with-lamps-in-rain | log front, orange lamps on wet ground: how warm light reads in mist |

## What every real one does and ours doesn't (the brief)
1. **It is wider than tall and the roof is the biggest part.** Eaves stand out 0.6 to 0.9 m; the walls are in their shadow.
2. **Openings, not doors**: a public toilet by the road has an open way in on each side, a wall inside hides the rest.
3. **A strip of window or slats runs high under the eaves**, all round, for air and light. Ours has one small pane at each end.
4. **It is built of few materials, dark and quiet**: brown boards, cream plaster or concrete, dark metal or tile roof. The rule for parks asks for this.
5. **Signs are small**: two pictures of people and a flat name, not a lit shop band.
6. **A paved step and a ramp** lead in; a drain line of gravel follows the drip of the eaves.
7. **The shelter is separate and open**, with a view through it, posts on stone or concrete feet.

## Real sizes
| part | size | source |
|---|---|---|
| toilet house, usual plan | about 11.4 x 5.9 m outside, men and women, one wide cubicle between | [Env Ministry, figure 2; scaled by me from the 1.0 m cubicles] |
| smallest useful one | about 6 x 4 m | [worked out: 3 fittings each side] |
| one cubicle | 1.0 x 1.5 m; the wide one 2.0 x 2.0 | [Env Ministry] |
| shelter | 3.64 m deep in the example, about 10 long; small square ones 3 to 3.6 m | [Env Ministry, figure 17], [by eye] |
| way into it | 1.2 m or more, no step | [Env Ministry] |
| shelter eaves / top | about 2.3 to 2.5 / 3.3 to 3.6 m | [by eye] |
| roof slope | tile at least 4 in 10, metal sheet 2.5 in 10, thatch 10 in 10 | [Env Ministry] |
| shelter floor | falls 2 to 5 in 100 so it dries | [Env Ministry] |
| where | not in the direction of the view; not breaking the skyline; near the parking and in sight | [Env Ministry] |
| drinking tap | 0.70 to 0.85 high, 0.3 to 0.4 wide | [Env Ministry] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| shelter roof, shade | `#322827` | `#4a3f3a` |
| shelter post | `#5c5756` | `#6e6259` |
| boards | | `#5b4536` |
| plaster | | `#d8d0bf`, 40 % of it in the eaves' shadow |
| metal roof | | brown `#54453c` or slate `#4a5566` (the game's) |
| light inside | | `#f3ead2`, through the high strip |

## Joints
- **Ground:** a concrete base 0.15 m high, wider than the wall by 0.1; in front a paved step 1.2 m deep, level with the pad.
- **Post to ground (shelter):** a square concrete foot 0.3 m, 0.1 to 0.2 high; dark metal shoe [Env Ministry: protect the bottom 15 cm of each post].
- **Wall to roof:** a dark gap or slats 0.3 m high; rafters' ends show as a row of dots.
- **Drip line:** a band of gravel 0.4 m wide under the eaves.

## Kinds that differ in outline
toilet house with gable roof; the same with a hipped roof; log hut; open shelter, square; open shelter, long; the big mountain rest house (its own item if wanted).

## What the driver sees (1280x720, camera 2.2 m up)
- The house stands 15 m behind the car's line: 3.8 m high is 60 px at 40 m, of which today half is a pale wall. With real eaves the wall would be 20 px of
  shadow and the roof 35.
- The shelter's outline, posts with sky between, reads at 60 m; it hides much less of the view than a house.

## Wear, weather, seasons, night
Moss and needles on the north roof side, green foot on the walls, wet dark streaks under the gutter ends, leaves in the doorway. Snow 0.3 m on the roof,
hanging over the eave. **Night:** the high strip glows; one lamp over each way in; insects. Shelter: dark, or one weak lamp.

## Prints, anime, games
Hiroshige's passes have open tea stalls: thatched roof, thin posts, a bench in front, the view behind [from memory]. The open shelter is their heir and suits
the game better than a toilet.

## What the game draws today (world.js, "What stands in a lay-by")
| part | now | |
|---|---|---|
| when | every scenic parking lay-by (half of them), at one end, on its own pad 5.4 m long | **Keep** |
| body | 2.6 deep x 3.6 long x 2.4 high, cream, brown base 0.6 high, dark corner posts | **Too small** for toilets; colours good |
| front | two shut brown doors, 0.75 x 1.9; blue and red squares over them | Doors **wrong**; squares **good** |
| sign | lit band 1.1 x 0.42 between them | **Too much like a shop** |
| windows | two frosted panes at the ends | Too few |
| roof | hipped, slate, 1.1 high over eaves of 3.6 x 4.6 (0.5 m out), small finial | Shape **good**; eaves too short; plain faces |
| solid | yes | **Keep** |
| shelter | none | **Missing** |

**Must not change:** the pads' places, `world.solids`, the open view in the middle, the hash that picks which lay-bys are parking.

## Build brief, large to small
1. **Choose first** (question 1). If the shelter: 3.2 x 3.2 m, four posts 0.15 m, hipped roof 0.45 slope with 0.7 m eaves, eave 2.35 m, top 3.5; a bench
   on two sides (item 51's planks) and a table. About 150 triangles.
2. If the toilet house: 5.0 x 3.6 m on the same pad, made longer by 1.5 m if there is room; eaves 0.8 m; two open doorways 0.9 wide with a wall seen 1 m inside.
3. High strip of slats, 0.35 m, all round, glowing at night.
4. Roof in three or four broad bands with a ridge cap; rafters' ends as a dark row.
5. Base, step, gravel line. Small blue and red figures; sign unlit.
6. One lamp over each way in, on after dark.
7. Two roof colours, two wall kinds by hash.

## Risks
- Item 18 (houses) has its own rules for dark timber near black: use the lighter browns above or the shade swallows it.
- A longer house comes nearer the bays and the bench: check with `layby.js` pads and `solids`.
- Deep eaves over the pad's edge can float where the ground falls: anchor as one object.

## Ask the user first
1. **Toilet house, open shelter, or both** (shelter at the view, toilets at the end)?
2. Should some passes have a bigger rest house with a lit shop, as at a mountain's fifth station? That would be a new item.
3. Any writing on it? English only, or none?

## Not found, or thin
- A small roadside toilet house near and from the front; its real wall and roof heights; any at night; a shelter's roof from close.
- "About 11.4 x 5.9 m" is my scaling from a printed plan, not a quoted size.

## Written sources
- [Env Ministry] Technical guideline for nature park facilities, 2018 edition (env.go.jp/nature/full_H30_5.pdf): resting places (park pages 26, 53, 54),
  public toilets (toilet pages 4 to 12), timber protection.
