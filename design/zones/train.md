# Train (upgrade item 54)

Built 2026-12-28 (src/world/train.js, railway.js). Written 2026-12-28. The game was read, not run, for this sheet; the model file was drawn once outside the game.

## Built
Our own faceted railcar, 16.5 x 2.93 x 4.0 m, about 1,900 triangles in place of 22,000: three liveries (blue, lime, cream and red; one to a line), front in three parts, machines under the floor, bogies. One or two cars, rarely three. Lit windows, white and red lamps and light on the ground at night. The bought model (assets/models/train) is no longer loaded; the file is still in the repo.

**Identity:** one or two long, plain, slightly boxy diesel cars: pale body, one strong colour, a front in three parts (window, door, window) with two round lamps
over the door and a dirty grey apron under it, a row of black windows, machines hanging under the floor, brown dust up to the knee.
**Not this:** a short fat car like a toy, four of them in a string, clean as a new bus.

## References (refs/train/, authors, licences and links in credits.txt)
**Good.** 27 photographs of small diesel trains by one free photographer, 11 of Tokyo trains by another (little use), and one close front view that is not free
and is told in words. All cars KiHa 100, 110, 120 or 40.

| file | shows |
|---|---|
| two-blue-and-white-cars | **the one to build from**: whole side and front, near our model's own colours. White front and roof edge, blue side with white below |
| three-short-cars-at-a-country-station | white and lime; brown rails, grey ballast; the front's three parts; grey apron, coupler |
| two-cars-in-the-fields | how it sits in a landscape: low, long, half hidden in weeds; head lamps low at the corners |
| one-car-through-a-village | one car alone, passing houses and a road with yellow rails; a crossing behind it |
| lit-windows-at-night | big square windows full of warm white light, two small red tail lamps, doors open |

**Seen, not kept:** a KiHa 110 at Onagawa, square on: door in the middle in lime with a thick grey rubber frame, black window panels left and right that hold the
red tail lamps and a small lit destination board, two round lamps in one box over the door, a brown-grey plough below.

## What every real one does and ours doesn't (the brief)
1. **It is long.** 16.5 m for the short kind, 20 for the usual one, at 2.93 m wide: 5.6 to 7 times its width. Ours is 9.1 m at 3.0: three times.
2. **One or two cars**, three at the most on such a line. Ours comes with two to four.
3. **Seven to ten windows in a row between two doors**, not three.
4. **The door ends are dark or in the strong colour**; the side reads as pale, dark, pale.
5. **The underside is full**: tanks, boxes, engine, a line of them between the bogies, in brown-grey.
6. **At night it is a row of lights.** Ours is dark inside and has no lamps.
7. **Dirt**: brown up to the floor line, dark exhaust smear on the roof, streaks under windows.

## Real sizes
| part | size | source |
|---|---|---|
| KiHa 100: long / wide / high | 16.5 / 2.93 / 4.00 m | [KiHa page] |
| KiHa 110 | 20.0 / 2.93 / 4.00 | [KiHa page] |
| floor above rail | 1.18 | [KiHa page] |
| gauge / wheels apart in a bogie | 1.067 / 2.0 to 2.1 | [KiHa page] |
| older KiHa 20 | 20.0 long over all, 2.93 wide | [search summary] |
| top speed | 100 km/h, 110 on some lines | [KiHa page] |
| doors | two a side, near the ends | [KiHa page], pictures |
| cars | one alone, or pairs | [KiHa page] |
| windows | about 0.9 high, sill 0.9 above the floor; about 8 on a short car | [by eye] |
| bogies apart | about 11 to 14 m | [by eye] |
| apron below the front | down to 0.2 to 0.3 m above the rail | [by eye] |
| gap between cars | 0.5 to 0.7 | [by eye] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| white | `#c4cecb`, `#c1c8d6` | `#dfe3de` |
| lime | `#768810`, `#92a528` | `#8aa024` |
| blue | `#3199f2`, `#4ca8fd` | `#3a8fdc` |
| windows | near black by day | `#20262a`, sky glint on top |
| under the floor | | `#4b443e` with rust `#6a5140` |
| roof | | `#8f918d`, dark by the exhaust |
| night window | | `#fff0cf` |

## Joints
- **Car to rail:** wheels hidden in dark bogies; only their lower rims show. The rail's shine runs under.
- **Car to car:** a dark bellows as wide as the end door, a gap each side where you see through.
- **Body to underside:** a clean edge at 1.0 m above the rail, shadow under it.
- **Out of the tunnel:** 0.8 to 1 m of dark round it on each side.

## Kinds that differ in outline
short boxy KiHa 120; KiHa 100 and 110 with a cut-off nose; old KiHa 40 with a rounded front and high lamps at the corners; painted "character" cars.

## What the driver sees (1280x720, camera 2.2 m up)
- At 40 m a 16.5 m car is 268 px long and 65 high: a wall that fills a fifth of the picture's width. Ours, 9 m, is 146 px.
- One real car passes in 0.7 s at 24 m/s; two take 1.4. Ours: three cars, 29 m, 1.2 s. **Two true cars take about as long as three of ours**, so play keeps its time.
- Between two portals 60 m apart, two true cars are 33 m: over half the open line.

## Wear, weather, seasons, night
Dust and rust below, snow packed under the front in winter, leaves blown up behind it in autumn. **Night:** two white lamps low or over the door, a pool on the
rails ahead, windows lit warm, two small reds at the back; its light runs over the road and the arms as it passes.

## Prints, anime, games
Not checked. A single car crossing in front of the player, windows lit, is the picture everyone knows from anime [from memory].

## What the game draws today (railway.js; assets/models/train/train.glb)
| part | now | |
|---|---|---|
| model | "metrosp" from Sketchfab, CC BY 4.0, about 22,000 triangles a car, two textures, 4.4 MB | **Very heavy** and smooth: not low poly |
| size | scaled to 3.0 m wide: 9.1 long, 3.45 high | **Half the true length**, 0.55 m low |
| look | white, blue skirt and roof, three windows, two doors, front with a middle door | Right family; squashed |
| number | 2 to 4 cars, 0.7 m apart | Too many |
| speed | 21 to 30 m/s | **Right** |
| lamps, windows at night | none | **Missing** |
| livery | always the same | |
| hit boxes | three for each car, from its length | Follow a new length by themselves |

**Must not change:** the timing to the player, the 40 t hit, the way cars are chained, the train hidden in the tunnel at both ends.

## Build brief, large to small
1. **Build our own car in facets**, KiHa 100 size: 16.5 x 2.93 x 4.0 m. Body as a 10-sided section, cut-off nose, about 600 to 900 triangles in place of 22,000.
2. Paint by faces: white ends and roof edge, one strong colour on the side; blue as now, or lime, or cream and red, chosen by hash for each line.
3. Eight windows a side as sunk dark panels, two doors a side, front in three parts, lamps, tail lamps, apron, coupler.
4. Under the floor: six or seven boxes, two bogies with 8-sided wheels.
5. Roof: two low boxes, one exhaust with a dark smear.
6. One car or two (three rarely). Same time over the road as today.
7. Night: glowing windows, lamps, a moving pool in front. Snow on the roof only in winter.
8. **If the model is kept**: stretch is no cure (doors and windows would stretch). Two windows more could be spliced in, but it stays heavy.

## Risks
- Each car is shown as soon as its nearer end is 40.3 m from the road's middle, 10 m inside the tunnel (`c.obj.visible`). A 16.5 m car then reaches back
  to 57 m, against 49 m today: it could stick out of the back of the hill. Show it later, hide its rear part, or make the hill deeper.
- True height 4.0 m needs the new portal of item 53 (5.4 m).
- The `LEN` of the car feeds the hit boxes and the "beat the train" margin: test both.
- If the model goes, its credit line can go too; if it stays, it must stay.

## Ask the user first
1. **Replace the bought model by our own faceted car** of true length?
2. One and two cars instead of two to four?
3. Which colours: the blue and white of today, lime, or old cream and red?
4. Lit windows and lamps at night?

## Not found, or thin
- A side view square on for exact window spacing; the roof from above; a car in snow close up.
- Sizes come from an encyclopedia copy, not from the maker.

## Written sources
- [KiHa page] ja.wikid.org, JR East KiHa 100 series: sizes, bogies, speed, colours.
- [search summary] ja.wikid.org, KiHa 20 series: not opened.
- trafficnews.jp/post/81250: light railcars were made for one-man running on country lines; the size part is behind a pay wall.
