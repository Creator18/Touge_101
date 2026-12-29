# Two-storey tiled town house (upgrade item 64)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28. First of the town set: `bungalow.md`, `modern-house.md`, `block-walls.md`, `carports.md`, `konbini.md`, `ramen-stall.md`, `gravel-lots.md`. The old country house is `tiled-house.md` (item 59); its roof builder should serve here too.

## Built
Seven kinds of house from one set of parts: two-storey hip, gable end to the road, 1990s boards, bungalow, single slope, narrow three-storey, flat concrete. Hoods, shutter boxes, porches, balconies with washing, air-con units, meters, aerials; about three windows in ten lit. Seen in a town (seed 22, m 840 to 1520) by day, night and winter. Frame time 0.5 to 1.1 ms more than before, triangles +16 % in a full town.

**Identity:** two boxes, the upper one a little smaller, with a strip of low roof between them, a grey tiled roof on top, and every wall carrying small things: hoods, shutter boxes, pipes, a balcony.
**Not this:** one tall box with a stripe round its middle, the same window six times, and a lid.

## References (kept: `refs/town-house/`, 15 pictures)
About 600 street-view pictures and 60 all-round ones looked at small (Shizuoka, Yaizu, Ito, Nikko, Chiba, Morioka, Kanazawa, Nara, Uji, Kyoto, Otaru), about 90 large; 25 to 30 show a house of this kind well. All kept ones are CC BY-SA 4.0 street views, many cropped.

| picture | what to take from it |
|---|---|
| `skirt-roof-corner` | **the one to build from.** Wavy tile edge, wide pale underside to the eaves, white shutter boxes beside each upper window with a hood over, low roof with a red-brown edge wrapping the corner, stone-faced strip at the foot, downpipe following the eave, gravel beside it |
| `row-of-four-sun`, `pink-and-yellow-sun` | true sunlit colours; ground floor pushes out under its own small tiled roofs; each entrance has a gabled porch; a garage cut into the yellow one |
| `two-hips-block-wall` | the plain older type: low hip above, bigger hip below, dark on cream, wall in front |
| `orange-and-black-roofs` | orange tile next to black tile, both in two layers, clipped pines higher than the wall |
| `slope-and-carport`, `gable-front-shade` | against the light: roof edges, hoods and the carport are the whole picture |
| `tiled-balcony` | wooden balcony on the street side, roofed over |
| `yellow-house-wall-pines` | painted yellow, gable end to the road, balcony as a solid box, awning |
| `old-house-plaster-wall` | the oldest sort in town: bare boards, two roofs, small roofed gate |
| `narrow-pair`, `brick-pattern-sides`, `corner-shops`, `low-hip-grey`, `cream-house-carports` | newer walls, brick-pattern boards with a band, narrow plots |

## What every real one does and ours doesn't (the brief)
1. **A low roof between the floors**, on the front at least, 0.6 to 1 m deep, usually wrapping one corner. Ours has a flat painted band.
2. **The ground floor is bigger than the upper one.** It pushes out 0.9 to 1.8 m on one side or in front. Ours is one straight box.
3. **The eaves have an underside.** From the road you look up at a wide pale soffit. Ours shows the roof's edge only.
4. **Windows differ**: a wide one upstairs, a tall sliding one below, a tiny one for the stairs or toilet, a barred one. Ours are all 1.3 x 1.15.
5. **Each window has a hood and most a shutter box at one side**, not above. Ours puts the box over the window on some.
6. **The entrance is a small building**: a porch with its own roof, often a gable, standing out about a metre.
7. **The roof line steps**: main roof, lower wing, porch. Ours is one roof.
8. **Pipes and wires show**: a downpipe bent under the eave, conduit, a meter, a power line coming in at the gable.
9. **Some gables face the road.** Ours always turn the long side to it.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| height, two storeys | middle 7.7 to 8.7 m, most 7.0 to 10.2 | **measured**: 552 houses in three Utsunomiya areas, the ministry's 3D city data | 7.1 to 7.5: a little low |
| share with one storey | about 8 % of 600 | same | 20 % |
| floor area | 107 m2 a dwelling on average | Wakayama 2023 survey, read | 84 to 143 both floors: right |
| storey | about 2.7 to 2.9 m | by eye | 2.75: right |
| eaves, new houses | none 7 %, under 0.2 m 18 %, 0.2 to 0.4 22 %, 0.4 to 0.6 23 %, 0.6 to 0.8 23 %, more 7 % | housing loan agency's 2023 survey of new houses, chart read | 0.55 all |
| roof cover, new houses | metal 52 %, slate 27 %, clay tile 11 %; **clay tile was 43 % in 2002** | same | all "tile" |
| roof shape, new houses | single slope 42 %, gable 32 %, hip 13 %, stepped 11 %, flat 1 % | same | hip 60, gable 40 |
| wall cover, new houses | patterned boards (siding) 83 % | same | plain colour |
| solar panels, new houses | 17 % | same | 35 % |
| roof slope | about 20 to 27 degrees | by eye; makers' tile sheets give 4 to 5 in 10 | 18 to 25 |
| low roof depth | 0.6 to 1.0 m | by eye | none |

The survey counts new houses with that loan only. A town's stock is older, so hip and tile should stay the majority here; single slopes belong to item 66.

## Colours
| part | hex as photographed |
|---|---|
| plaster and boards in sun | `#fbf5de` `#f4dab1` `#e6d8c4`, pink-brown `#ceaf96` |
| the same in shade | `#96806a` `#847970` `#6e6a5e` |
| painted yellow | `#fcefb9` sun, `#86836c` dull |
| dark tile | `#716d6d` lit rows, `#332f2f`, `#212021` |
| orange-brown tile | `#876657` `#6d4d3c` `#472f23` (dull day) |
| old boards | `#45392c` |

**To start from:** walls as now plus pink-beige `#d8b9a0` and pale yellow `#e3cf7a` (one house in twelve); roofs `#3a3d42`, `#4a4d52`, brown `#6b4a3c`, orange `#a85a38` (one in ten); soffit `#d8d2c4`; hoods and frames dark brown `#4a3a30` on older, white on 1980s ones, black on new. None of these is touched by the autumn recolouring (checked with `tools/season.py`); **our green roof `0x45573e` drifts to olive-brown: drop it or make it bluer.**

## Joints
| where | what happens |
|---|---|
| wall to ground | bare concrete footing 0.3 to 0.45 high with small vents, a step in front of the door |
| footing to wall | a thin drip edge; sometimes a stone-faced strip 0.8 high at the front corner |
| lower roof to upper wall | a flashing line, the wall above starts 0.6 to 1 m back |
| roof to wall at a gable | board 0.2 deep under the tiles, soffit 0.5 wide |
| gutter to ground | pipe bends back under the soffit to the corner, then straight down |
| balcony | hangs over the ground-floor room or carport, solid front in the wall's colour |

## Kinds (`hash(ch('townHouse'), t.i0, side)`)
1. **1970s to 80s, hip, low roof all round, tiled**: 35 %. 2. **Gable, end to the road**, low roof on the front, balcony at the side: 25 %. 3. **1990s to 2000s boards**: slate or tile, two wall colours with a band, bay window, white balcony: 25 %. 4. **Narrow, two and a half storeys**, garage below: 10 %. 5. **Old bare-board house**, latticed: 5 %, more in an old capital.

## Driver's view (1280x720, camera 2.2 m up)
House fronts stand 9.65 m from the road's centre line: these are among the nearest large things in the game. At 20 m ahead 1 m is 32 px, the house 250 px high, a window 40 px. At 60 m it is 85 px high. As you pass, the front fills the screen's side for about half a second. What reads, in order: roof outline and soffit, the low roof's shadow line, light and dark walls alternating down the street, balcony, windows. Tile rows are only worth drawing within about 40 m.

## Wet, snow, night, seasons
Rain: tiles darken and shine, walls streak under sills. Snow: slab on both roofs, a white line on every hood and balcony rail; walls stay clean. Night (Ito street views): **most houses are dark**; one or two windows a house, warm or white, some curtained; the porch lamp is the brightest thing. Our 55 to 60 % lit windows is too many: about 30 % looks truer, porch lamp on 60 %. Seasons: bedding over the balcony on fine days, sunshades in summer, persimmon in the yard.

## How others simplify it
From memory: anime backgrounds of such streets keep the roof as two tones with a few tile lines at the edge, one flat wall colour with one shadow under the eaves, and spend their detail on pipes, meters, wires and washing. Do the same: the shadow under eaves and hoods is worth more than wall texture.

## Today (world.js, `townPlot`, `style === 'classic'`)
**Works:** size, plot fit, door, canopy, sills, laundry pole, ridge cap, barge boards, gutters, aerial, solar, flower pots, downpipe. **Wrong:** the brief.

## Must not change
`townSite` (plot type, sizes, side lines); the order of `tr()` draws within a plot (new choices use `hash(ch('townHouse'), ...)`); eaves within 0.75 m of the plot's side lines; front of the house no nearer than 2.8 m behind the wall, except the porch (to 1.5 m) and the low roof (to 1.9 m). Lit windows go in `windows`. The chunk seam: a plot belongs to one chunk.

## Build brief, large to small
1. Two volumes: ground floor as now, upper floor set in 0.9 m on one side or the front. 2. Roof from item 59's builder: thickness, soffit, tile rows, ridge. 3. Low roof on the front and one side. 4. Porch with its own small roof. 5. Four window sizes with hoods, side shutter boxes. 6. Balcony as a solid box over the entrance side. 7. Footing with vents, stone strip. 8. Pipes, conduit, meter. 9. Height 7.4 to 8.6.
About 900 to 1300 triangles a house (today about 700 to 900, estimated from the code). Up to 16 houses in view: fine, all in the merged mesh.

## Risks
Many small parts with ink round each turn grey at 60 m: no ink on hoods, pipes and sills. Low roof and wall share a line: overlap 0.05. Taller houses close to the road darken the street; keep the 2.8 m.

## Questions for the user
1. Roof mix: mostly grey-black tile with a few brown and orange? (I advise yes.) 2. Fewer lit windows at night, about a third? 3. Drop the green roofs? They shift colour in autumn.

## Not found
A free section drawing with sizes; snow on a town house; a night close-up. Roof slope is by eye.
Sources: street views by contributors to Panoramax (see `credits.txt`); PLATEAU 3D city data, Utsunomiya 2023; Japan Housing Finance Agency, Flat 35 specification survey 2023 (n about 2,600), read from the PDF's charts; Wakayama Prefecture housing survey 2023.
