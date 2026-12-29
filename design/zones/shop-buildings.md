# City street-front shop buildings: fronts, awnings, windows (upgrade item 72)

Built 2026-12-28 (`src/world/city.js`, world.js). Researched 2026-12-28. Signs are `shop-signs.md`, roofs `rooftops.md`, blocks behind the street `towers.md`, the walk `pavement.md`. Two-storey houses, konbini and the ramen stall belong to items 64 to 71.

## Built
Each plot is two or three narrow buildings: shop with sign band and awning, slab of flats with real balconies, two-storey old shop, office, or shut. Windows are drawn by the wall itself in eight patterns, lit by night, evened out far off so nothing shimmers. Seen in a 1 km city (seed 50, m 600 to 1630) by day, night, rain at night and snow. Triangles 8 % fewer than before, frame time level, chunk work about half.

**Identity:** a row of narrow buildings of every height and age pressed shoulder to shoulder, each one a busy, bright, deep ground floor with quiet, repeating floors stacked on top.
**Not this:** one wide grey box after another, each with a single glass sheet and one coloured shelf.

## References (kept: `refs/shop-buildings/`)
All street pictures from Panoramax (stated CC BY-SA 4.0): Tokyo, Osaka, Kyoto, Nagoya, Yokohama, Kobe. For items 72 to 78 together about 780 small pictures were fetched, many not useful (food, statues, tunnels); about 95 were looked at larger. For this item, about 60 useful. The names on the shops are for looking only.

| picture | what to take from it |
|---|---|
| `corner-in-rain` | **the one to build from.** Brown corner block with paired round-headed windows; blue-and-white slab nine floors high beside it, hardly two windows wide; then grey, brown, cream, each a different height; a long roof over the walk; everything doubled in the wet road |
| `one-shop-building` | one lot: shop open to the street with goods outside, yellow canvas awning, two sign bands above it, then two plain floors with a full-width band of window and curtains; wires in front |
| `driver-shops-trees` | the driver's version: trees hide the upper floors; you see awnings, bright bands, people, bikes, rubbish bags at the kerb |
| `kyoto-low-street` | the quiet kind: two to five floors, buff and grey, roller shutters down, car port in the ground floor, pruned stumps of trees |
| `night-lit-floors` | the front at night: two glowing floors, dark wall above, one column of round lamps |
| `small-shops` | small houses turned shops: red awning, plastic sheet curtain, bicycles, crates |
| `osaka-crossing` | corner cut off at 45 degrees with a big front on it; canopy round the corner |
| `scaffold-and-lean-roof` | a building wrapped in dark netting: a real and common sight, very cheap to draw |
| `driver-wide-crossing` | wider modern blocks where two big roads meet |

## What every real one does and ours doesn't (the brief)
1. **Narrow lots.** Most fronts are 4 to 9 m; a 15 m front is the exception. Ours are all about 15 m, so a street has half the buildings it should.
2. **Neighbours differ** in height, colour, age and line: one stands 0.5 to 2 m back. Between them a dark slit of 0.1 to 0.5 m.
3. **The ground floor is taller** and is a deep, dark or bright hole with things in it: door to one side, a counter, goods on the walk, a stair mouth going up. Ours is one flat sheet of light.
4. **The door to the upper floors** is a separate narrow opening at one edge.
5. **Windows have a type per building**: long bands; pairs; single punched holes; full glass; balconies. Ours have one type, 1.4 x 1.5 m.
6. **Awnings are canvas**, sloping, with a front flap, 1 to 1.5 m deep, faded; or a thin metal canopy; or none. Ours is a flat bright shelf the whole width.
7. **Side walls are blank** and plain, seen wherever the next one is lower: cheap to draw, and they make the street read as separate buildings.
8. **Services show**: drain pipes, air-con units on brackets, a meter box, an outside steel stair.
9. **Some are shut**: grey roller shutters, one in four or five.

## Sizes
| thing | real | how known | ours |
|---|---|---|---|
| lot width | 4 to 9 m usual; a five-floor building in Ginza is 6.27 wide x 5.46 deep | by eye; the Ginza one from an architecture site, search summary | about 15 (plots are 16 m long) |
| floor height | ground 3.5 to 4.5, above 3.0 to 3.4 | by eye against people | 3.1 all |
| floors | 2 to 9 on ordinary streets, often 5 to 8 | counted in the pictures | 2 to 3 (40 %) or 4 to 12 |
| awning | 1 to 1.5 deep, underside 2.3 to 2.6 | by eye | 1.2 deep, flat, 2.75 |
| roof over the walk | about 3 high, as deep as the walk | by eye | none |
| window band | 1.2 to 1.5 high, sill at 0.9 | by eye | 1.5 high |
| slit between buildings | 0.1 to 0.5 | by eye | 0.3 |

A survey of front widths was looked for and not found.

## Colours (sampled: light / middle / dark)
| part | hex |
|---|---|
| brown stone-tile block, rain | `#77787a` `#72685f` `#372e27` |
| blue-grey slab | `#737e84` `#5d6b74` `#212224` |
| warm grey | `#998f83` `#665e5b` `#3c2b24` |
| pale tile, sun | `#c0d9dd` `#a4b9bc` `#616f6f` |
| brown office tile | `#a59a96` `#5c4e43` `#32281f` |
| black panel front | `#9ba9b6` `#2d333f` `#111520` |
| canvas awning, faded | `#ffaf8c` `#9c716a` |
| shop light at night | `#ac7652` `#6b4822` `#26180f` |

The dash-camera pictures are dark; lift them. **To start from:** keep our six greys and buffs, add brown tile `#7a6353`, brick red `#8a4a3c`, near-black `#30343a`, blue-grey `#6f7f8a`, white tile `#dcdcd6`. One saturated building in about ten.

## How it meets the ground
Front wall straight down onto the walk at its back edge, a 0.05 to 0.15 m step or ramp plate at the door, a dark line of dirt. No plinth. Where the lot steps back there is a strip of its own tile, bicycles, a planter, a board. The walk and kerb are built (`pavement.md`); they already dip only at konbini and car parks: a car port in a ground floor would need a dip too.

## Kinds (`hash(ch('frontKind'), k * 4 + n)`)
1. **Shop building** (45 %): open shop, two sign bands, plain floors. 2. **Narrow slab of flats or offices** (20 %): 6 m wide, 8 to 11 floors, balconies or bands. 3. **Old low shop** (15 %): two floors, awning, false front. 4. **Glass or panel office** (10 %): set back 1 to 2 m, lobby. 5. **Shut or being rebuilt** (10 %): shutter, or scaffold netting.
Cities could lean one way, as pavements do: a low quiet one, a tall bright one.

## Driver's view
The front stands 7 m from the road's middle. From the chase camera at 2.2 m, a floor of 3.1 m is 67 px at 30 m and 34 at 60; a 6 m front seen end-on is narrow, so **what reads is the row of edges**: heights, side walls, projecting things. The top half of anything above five floors leaves the picture within about 30 m. A 1.4 m window is 15 px at 60 m. Detail belongs in the bottom 6 m; above that, one window rhythm per building.

## Night, seasons, weather
**Night:** ground floors blaze (white for shops, amber for eating places), floors 2 and 3 partly, higher ones few and mostly cool white. Ours light half of all windows the same orange, day and night: the material never changes with the lamps. **Rain:** the walk and road mirror the bright strip; awnings drip dark. **Snow:** only awnings, canopies and sills take it. **Summer:** reed blinds, plants in pots. **December:** strings of small lights.

## How others simplify it
From memory, not studied here: background painters keep the upper floors as two flat tones with a window pattern and spend the detail on the street strip. That is right for our view.

## Today (`world.js`, `townPlot`, the `tower` type, and the fill-in rows behind)
Each 16 m plot: 10 % konbini, 6 % gravel lot, the rest one building nearly the plot's full width, 9 to 14 m deep, 2 to 3 or 4 to 12 floors, six body colours, one glass strip 2.1 m high, a flat awning in one of six bright colours, windows 1.4 x 1.5 lit at random, roof bits. **Works:** hard against the walk, mixed heights, facade texture with floor lines, lit shop strip. **Wrong:** the brief, width above all.

## Must not change
Plot layout (`townSite`: `TOWN_GRID` 8 samples, depth 16, wall line 6.85 m from the middle) and the order of `tr()` draws up to the point where a new kind takes over: better to draw everything new from `hash` and leave `tr()` for the old parts. Nothing may lean over the road. Old-capital plots use the same type name with other builders: leave them. Audit footprints use the plot box: stay in it.

## Build brief, large to small
1. **Split each plot into 1 to 3 lots** (4.5 to 9 m), own height, colour, set-back and depth; slits between; side walls run back 8 m or more.
2. Five kinds, each with its own window rule, drawn as recessed bands rather than separate boxes where possible.
3. Ground floor 3.8 m: opening 0.6 to 1.2 deep with a lit back wall, a side door, a stair mouth, a counter or shelves in 6 to 10 colour blocks.
4. Awnings: sloping canvas in 2 or 3 facets with a flap; metal canopy; a continuous roof over the walk on some stretches.
5. Fire stair, pipes, air-con boxes, meter, shutters.
6. On the walk against the wall only: boards, crates, pots, bicycles, vending machine.
7. Windows by night from the climate's lamp value, cooler and fewer higher up.
8. Cut corners at a stretch's end.

## Risks
Three times the buildings: merge per chunk, and drop windows on side and back faces. Recessed shop interiors double the triangles near the road: cap at about 900 a lot. Thin pipes and stair rails shimmer past 40 m. Two lots of one plot must not share a face: keep the slit at least 0.1. Lit windows as separate glowing boxes are many: consider the towers' method (picture plus glow picture).

## Questions for the user
1. Narrow lots, two or three to today's one: yes? 2. Should each city have a character (low and quiet, or tall and bright)? 3. A roof over the walk on some streets? 4. People on the walk: never, or still figures?

## Not found, and thin places
No survey of front widths or storey heights was reached; sizes are by eye. No snow picture of a city street. Photos came from few photographers, mostly of central Tokyo.
Sources: `refs/shop-buildings/credits.txt`; [the 10-tsubo Ginza building](https://architecturephoto.net/87865) (search summary; the page itself not opened).
