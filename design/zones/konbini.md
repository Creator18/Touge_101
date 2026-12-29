# Konbini, its car park and pole sign (upgrade item 69)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28. Parked cars: `carports.md`. Lay-by paint and wheel stops: `lay-by.md`. City shops are items 72 and 73.

## Built
Low box at the back of its car park, one band and name (four invented chains), lit glass wall with shelves, sign on a white pole, low entrance sign, rails, bins, machines, flags.

**Identity:** a low white box with one lit band and a wall of glass, alone at the back of a black car park far too big for it, and a square sign high on a white pole that you see long before the shop.
**Not this:** a tall white block pressed against its sign with an empty strip in front.

## References (kept: `refs/konbini/`, 9 pictures)
**Photos were thin on close views and on night**: four real konbini and one pole sign in about 660 street views, plus similar roadside shops. No free picture of one lit at night.

| picture | what to take from it |
|---|---|
| `corner-store-sun` | **the shop to build from.** White fascia with one navy band (about 0.45 m) and the name; glass below full of posters and red banners; white tiled end wall; round-topped bike rails; **a pitched grey metal roof behind the fascia** |
| `store-behind-pavement` | side-on: the band turns the corner, tiled side wall, white rails at the wall, yellow kerb, van parked across the front |
| `pole-sign-and-low-sign` | **the sign to build from.** White round pole, square board near the top: green, white with name, thin blue line, red strip for liquor and tobacco; floodlights half way up; a second low board at the pavement with an arrow and P; red-white hoop guards round it; shop at the back left |
| `pole-sign-with-extra-boards` | smaller "bank" board below the main one, coloured flags on the grass strip |
| `roadside-lot-full`, `pole-sign-and-car-row` | how full a real lot is; brown or red posts; the sign box as deep as it is wide on some |
| `red-pole-sign-night`, `lit-board-night` | at night the board floats, the pole vanishes, everything round it is black |
| `vending-machine` | wood-pattern machine: three shelves of drinks take the top 45 %, red coin and card parts at right, slot below |

## What every real one does and ours doesn't (the brief)
1. **The car park is large and has cars in it.** Ours is one row deep, 6.5 m, always empty.
2. **The sign is higher than the roofs**, about 8 m by eye, square board, round white pole. Ours tops out at 7.35 m on a grey square post: nearly there.
3. **A second low sign at the entrance**, with an arrow, guarded by hoops. Ours has none.
4. **One band, not three on top of each other**, thin colours on a white fascia about 1 m high. Ours stacks three 0.24 m stripes.
5. **The store is lower and wider**: fascia top about 3.5 m by eye, ours 4.95. Ours reads as a shed.
6. **The glass is half covered**: posters along the bottom, magazine rack behind, shelves and a bright ceiling seen through. Ours is one plain glowing sheet with three posters.
7. **The front is guarded**: low rails or posts between cars and glass, yellow painted kerb, wheel stops.
8. **End walls are white tile or boards with pipes, bins and a row of outdoor units**; staff door.
9. **Entrances cut the pavement**: long lowered kerb, white lines worn by tyres, a drain grating across.
10. **Things in front**: bins, a post box, flags, ice-cream poster, a bench of bicycles, the ash stand.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| store | about 200 m2, front 19.8 m or more | Lawson's site guide 2019, reported by a car news site, read | up to 14.2 x 8.5 = 121 m2 |
| site | 400 m2 or more, frontage 20 m or more | same | about 16 x 16 = 256 m2 |
| parking | 7 to 12 bays; about 70 % of shops have parking | same | 5 bays |
| bay | 2.5 x 5.0 m; kei bay 2.0 to 2.3 x 3.6 | search summary | 2.6 x 4.6: right |
| fascia top | about 3.5 m | by eye, against a customer | 4.95 |
| pole sign | about 8 m, board 1.5 to 1.9 m square | by eye | 6.2 post, board to 7.35 |
| sign limit | 10 m in homes areas, 20 m elsewhere (Osaka); 3 to 10 m by zone (Utsunomiya) | search summary; read | inside all but the strictest |
| low sign | about 1.8 m high, 1.0 wide | by eye | none |
| vending machine | 1.83 high, 1.03 to 1.34 wide, 0.66 to 0.87 deep | Suntory, search summary | 1.85 x 1.05 x 0.75: right |

## Colours
| part | hex as photographed |
|---|---|
| fascia, sun | `#e9f7e6` (cool white) |
| band navy | `#2b4a8a` (by eye), signs' green `#2a5832` on a dull day, red strip `#7f4035` |
| glass by day | `#1e2221` to `#635952` with pale posters `#bfc4b1` |
| metal roof | `#334450` |
| car park | `#484a48` `#3b3d3b`; pavement `#4e4e4c` |

**Keep our made-up chains; do not copy a real one's name or exact stripe order.** Our first chain (green over blue on white) is close to a real chain's colours: change the order or swap the green for teal-blue. It has a second problem: **the autumn recolouring turns `0x1f8a5c` to ochre** (checked with `tools/season.py`), so the painted band and the bin `0x3c8f4c` change with the leaves. Safe sets: navy and orange `#26406e` `#e07b2a`; red and navy (as now); purple and yellow `#6a3fa0` `#e8c23a`; cyan-blue and orange (as now).

## Joints
| where | what happens |
|---|---|
| road to car park | lowered kerb the width of two cars at each end, pavement dips, grating or gutter line, thick white stop line |
| car park to glass | wheel stops, rail, 1.2 m walkway one step (0.1 to 0.15) up, yellow edge |
| fascia to roof | fascia hides the front of a low metal roof or a flat one with units |
| pole to ground | square concrete foot, low guard, weeds |
| shop to neighbour | mesh fence or block wall with outdoor units in front |

## Kinds (`hash(ch('konbini'), t.i0, side)`)
1. **Roadside**: shop at the back, bays in front, 60 %. 2. **Side-on**: shop along one side, bays facing it, gable band to the road, 25 %. 3. **Corner of a city block, no parking**, bike rails only, 15 %.

## Driver's view
At 100 m the board is 10 to 12 px of pure colour above the roofs: the first thing you recognise. At 50 m the shop is 45 px high and 180 wide, the band 6 px. At 20 m the glass wall is 80 px high: posters and door read, goods are colour dots. **Order of work: sign, light on the ground, cars, band, glass.** At night it is the brightest place on the road, and a landmark for the player.

## Wet, snow, night, seasons
Rain: the whole lot mirrors the glass and band; umbrella stand at the door. Snow: ploughed heap in the corner, black wheel lanes, cap on the board. Night: cold white glass (ours `0xeef8ff` is right), pool of light reaching 6 to 8 m, board lit from inside, moths in summer; flags dark. Seasons live in the flags and posters: summer blue, winter red.

## How others simplify it
From memory: anime shows it as a lit aquarium: white ceiling lights in a row, dark figures, and a pale fan of light on wet asphalt. That fan matters more than any detail of the building.

## Today (world.js, konbini branch of `townPlot`)
**Works:** white box, band, lit glass, door, bins, vending machines, wheel stops, lamp, sign side-on to the road, made-up names, low kerbs instead of walls. **Wrong:** the brief.

## Must not change
`townSite`'s type draw and the 12 m minimum. The plot is 16 m long and 16 deep: a true 20 m shop would need two plots, which changes the street plan. `storeGlass`, `windows`, `signs`, `konbiniSignMat` stay the routes for light. Collision line at the front.

## Build brief, large to small
1. Lower the store: 3.0 m wall, fascia 2.7 to 3.7, low metal roof or units behind. 2. **Pull it back and thin it**: 7.0 deep, car park 8.0. 3. Three to five parked cars from the shared set, noses to the glass, one bay left empty. 4. Pole sign: round white pole in 8 sides, 8.2 m, board 1.8 square and 0.4 thick, small second board. 5. Low entrance sign with arrow and hoops. 6. Fascia with one band and name. 7. Glass: ceiling lights as bright bars at the top, shelf rows in dull colours, poster row, door with a coloured strip. 8. Rails, yellow kerb, bins, post box, three flags, outdoor units at the side. 9. A fan of light on the asphalt at night (`nightGlow`).
About 1500 to 2200 triangles with cars.

## Risks
Bright glass and bloom hide the posters: keep the ceiling bars brightest and the shelves dim. Cars nose-in must not stick out past the plot front. A light fan drawn on the ground can fight with the asphalt: lift 0.03. Real brand likeness: see Colours.

## Questions for the user
1. Lower, wider store as in reality, or keep today's taller one because it is easier to see over traffic? (I advise lower, with the sign carrying the distance.) 2. Allow a **double plot** (32 m) for a proper roadside konbini with a side car park? That is the biggest gain but touches the street plan. 3. Swap the green chain for one that survives autumn?

## Not found
Free night picture of a konbini; official building or sign heights. Heights are by eye against people in the picture.
Sources: Lawson site guide as reported by kuruma-news.jp/post/205609; Osaka and Utsunomiya outdoor advertising rules; Suntory vending machine sheet; street views, `credits.txt`.
