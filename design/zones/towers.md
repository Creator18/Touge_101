# City towers: modelled ones and the skyline behind (upgrade item 75)

Built 2026-12-28 (`src/world/city.js`, world.js). Researched 2026-12-28. Street fronts: `shop-buildings.md`. Roof things: `rooftops.md`.

## Built
A tall middle every 300 m or so, lower elsewhere; five kinds of tower with base, step, crown; greys in place of pastels; plain shapes in the haze out to 510 m. The 21 bought models are no longer loaded (files kept).

**Identity:** depth. Three layers of buildings, each paler and bluer than the one before, and at the end of the street a tight group of tall ones with broken tops.
**Not this:** a ring of blocks of one height all round, in sweet pastel colours.

## References (kept: `refs/towers/`)
About 60 useful driver's pictures of central Tokyo and Yokohama, day, dusk and night (Panoramax, CC BY-SA 4.0).

| picture | what to take from it |
|---|---|
| `far-cluster` | **the one to build from** for the skyline: at the street's end a cluster in one pale blue-grey, stepped like organ pipes, gaps of sky, nothing around it nearly as tall |
| `layers-of-towers` | three depths: grey-brown stone blocks of 10 floors, dark glass at 30, pale ones behind; tops flat, faces with vertical ribs |
| `banded-tower` | one tower near: white bands and dark glass, floor by floor, corners sharp |
| `glass-and-stone` | the newer kind: dark frame, big panes, slight slant in the reflections |
| `teal-flats-dusk` | big slab of flats: floor lines and dividing walls make a fine grid, one warm window in ten or fifteen |
| `night-tower` | night from the deck: black sky, tower as separate cool-white dots in rows, corridor lights in unbroken columns |

## What every real one does and ours doesn't (the brief)
1. **Heights come in groups.** Most of a city is 5 to 12 floors; tall ones stand together near a station, 2 to 6 of them. Ours scatters 18 to 63 m evenly everywhere.
2. **Far means paler, bluer, flatter.** One tone, almost no windows at 500 m.
3. **Each has one clear face pattern**: level bands, upright ribs, grid of balconies, plain glass. Ours have one window picture.
4. **Colours are greys**: warm grey, brown-grey, blue-grey, white, dark glass. The 14 converted models are lilac, mint, yellow and pure blue.
5. **Tops are finished**: screen wall, a step, a crown, a crane for windows, a red lamp.
6. **Bottoms are wide**: two to five floors of shops, tower set back on them.
7. **Glass takes the sky**: brighter towards the top, darker below.

## Sizes
| thing | real | how known | ours |
|---|---|---|---|
| ordinary block | 15 to 35 m | floors counted | 8 to 18 m (35 %), else 18 to 63 |
| two towers beside a real junction | 99 m with 27 floors; 156 m with 42 | read directly, transport ministry papers | none so high |
| floor | flats about 3.0 to 3.2, offices about 4 | first from the two above (3.7 on average with their tall ground floors), rest from memory | 3.1 |
| flat unit width | about 6 to 7 | from memory | windows 4 m apart |
| tower width | 20 to 40 | by eye | 9 to 18 |

Our towers are slim and small: toy-sized next to real ones, yet they look large because they stand close (from 30 m out).

## Colours (sampled light / middle / dark, dull day)
Banded flats `#c9c5bc` `#676153` `#1a150f`; grey block `#a3a3a3` `#303938`; teal flats at dusk `#3a6063` `#1c534e`; glass `#486561` `#314442`; brown block `#594841` `#514038`.
**To start from:** near `#b8b3a8`, `#8d8a86`, `#6f6a64`, `#a9b2b8`, glass `#5b7480`, white `#d8d7d1`. Far layer: mix each 45 % towards the sky's horizon colour; farthest 75 %. Replace the pastels: tint models to these when they are placed, or change the converter's colours.

## How it meets the ground
Seen at the foot only through gaps in the street row: a darker base, trees in tubs, a low wall. Behind, blocks may simply stand in the land, sunk 0.5 m or more as now. No visible pavement needed.

## Kinds
1. **Stone or tile office block**, punched windows. 2. **Banded office**. 3. **Ribbed tower**. 4. **Slab of flats** with balconies and an outside stair. 5. **Glass tower** on a wide base. 6. **Tall slim flats** with a screen crown. Outline differs in 3, 5, 6; the rest in face.

## Driver's view
A 40 m block 100 m away is 260 px high; a 150 m tower 800 m away is 120 px, a 20 m width 16 px. The street is a slot: you look along it, so the **group at the vanishing point is on screen for a whole minute**, side towers for two seconds. Put the best effort there. Windows 1.5 m at 200 m are 5 px: pattern, not objects.

## Night, seasons, weather
Night: about a third of office floors lit in whole runs, cool white; flats one window in ten or more, warm, plus steady columns of corridor lights; red lamps on the tallest. Ours: 45 % of all windows, 70 % of them orange: too many, too warm. Dusk: faces go flat blue, first lights. Rain and mist: the far layer vanishes, the middle becomes the far one. Snow: tops only.

## How others simplify it
From memory: city racing games paint the farthest layer on flat cards and give the middle layer a face picture with few real edges. Our towers already do the second.

## Today (`world.js`, "The city behind"; `BUILDINGS`; `tools/buildings-convert.mjs`)
Every 10 m outward from 30 to 260 m on both sides a try for a block 9 to 18 m wide; about half of those over 18 m become one of 21 models, squeezed to fit; the rest boxes with a window picture (16 x 12.4 m tile, 30 % pale panes) and a night glow picture. Models: 14 pastel towers of mostly 1800 triangles each, 66 to 83 m tall as made, and 7 dark glass ones of 2400 to 8300 triangles (the converter's own note says 6). **Works:** the city has depth, no hills showing, glow after dark, everything keeps clear of roads. **Wrong:** the brief; and the models are plain-coloured, so they have **no windows and no light at night**.

## Must not change
The clear-distance tests (roads, plots, expressway, landmarks) and `br()` order: `w, d`, shift, then height, model choice. The old capital uses the same loop with halls and pagodas: its skyline must stay low. Hidden faces still cost: the loop already avoids steep shores.

## Build brief
1. **Height map per city**: `hash` picks one or two centres along the stretch and out from the road; height falls from 60 to 120 m there to 12 to 30 m elsewhere. 2. Move all colours to greys; one brick or teal block in fifteen. 3. Six face pictures in one sheet (bands, ribs, balconies, grid, glass, punched) with matching night pictures; use for boxes and models. 4. Six simple tower shapes of 60 to 200 triangles to replace the converted models (base, body, step, crown). 5. A far layer from 260 to 900 m: flat-sided groups, 12 to 30 triangles each, mist-coloured, no ink, near the street's end line on long straights. 6. Tops from item 74. 7. Night rules by kind.

## Risks
Triangles fall if the models go (up to 8300 each for something 100 m off). Window patterns shimmer far off: mipmaps, and fade the pattern into its average by 400 m. Far layer against mountains and sea: only where the land behind is city. Taller groups throw long shadows: far ones should not cast. A cluster must not sit in the sun's path for the shafts and glare.

## Questions for the user
1. A clear centre of tall towers in each city, lower elsewhere: yes? 2. May the pastel models go? 3. How high should the tallest be: 60, 100 or 150 m?

## Not found, and thin places
No clear long view of a skyline from outside a city, no snow, no sunset. Storey and unit sizes partly from memory.
Sources: `refs/towers/credits.txt`; [transport ministry site-visit papers, 2012](https://www.mlit.go.jp/road/ir/ir-council/syutokou/pdf/7.pdf) (read directly).
