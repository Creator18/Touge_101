# Carports, kei cars, laundry, air-con units, meters (upgrade item 68)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28. The small things round the houses of items 64 to 66. The gate in front of the carport is in `block-walls.md`. Vending machines are in `konbini.md`.

## Built
Arched or flat smoky sheet on posts down one side, over a slab; cars are `src/world/parked.js`, shared with the lay-bys, with two new kinds (tall kei, van). Lay-by cars were not looked at again after the move.

**Identity:** a curved smoky plastic roof on two or three thin posts with a tall, short-nosed little car under it; pipes, boxes and washing on every wall that is not the front.
**Not this:** a blue slab on sticks over a toy brick.

## References (kept: `refs/carports/`, 10 pictures)
About 20 carports and well over 60 kei cars seen in street views.

| picture | what to take from it |
|---|---|
| `two-carports-sun`, `../block-walls/breeze-block-and-carport` | **the ones to build from.** Roof is a shallow arch, posts on one side only, ribs across every 0.7 m, see-through grey-brown sheet, edge beam in aluminium; sun comes through as a paler patch |
| `kei-van-brown-carport` | brown sheet and dark frame, tight between block gate posts; a kei van fills it to the roof |
| `clear-roof-dark-frame` | the same from the end: thin line, almost nothing |
| `tall-kei`, `white-kei-front`, `kei-van` | the three shapes to know: tall wagon with nearly upright tail, small hatch, flat-nosed van. **Yellow plates**. Wheels at the very corners, glass a third of the height |
| `parked-row-kei` | a real row: black tall wagon, white hatch, white hatch, green boxy one, white hatch |
| `meters-and-pipes` | three beige electricity meters in a row, three grey gas meters low down, cream pipe covers running along the wall and turning down, outdoor unit behind a mesh fence |
| `air-con-under-house` | two units stacked on a rack, one on the ground |
| `washing-and-aerial` | two white sheets on an upstairs balcony, seen from below; fishbone aerial with a dish under it |

## What every real one does and ours doesn't (the brief)
1. **The carport roof is curved and see-through.** Ours is a flat, solid blue-grey box.
2. **Posts on one side only**, usually two; the roof hangs over the car. Ours has three posts, right side of the idea.
3. **The kei car is tall and rounded at the corners, with a bonnet a quarter of its length or none.** Ours is a slab with a smaller slab on it. **`src/world/layby.js` already has a faceted kei, hatch, wagon and sedan: use those.**
4. **Air-con units come several to a house**, on the ground, on wall brackets, on the balcony floor or stacked, each with a pipe cover running up the wall to a hole. Ours has one, no pipe, and only when the carport is on the other side.
5. **The round fan grille** is what makes a box an air-con unit. Ours has none.
6. **Meters sit on the street side** at eye height, so they can be read. Ours is a plain plate on the side wall.
7. **Washing hangs in rows of different things**: sheets, shirts on hangers, small things on a round peg frame, on two poles.
8. **There is clutter under the carport**: bicycles, bins, a tyre stack, crates.
9. **Not every house has a carport.** On a straight street every one of ours does (the gap is always wide enough in the code), so the garden shrub and pine never appear.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| carport, one car | 2.4 or 2.7 wide, 5.0 to 5.8 long | makers, search summary | up to 3.0 x 5.0 |
| post height | about 2.2 m; roof top 2.4 to 2.6 | same; top by eye | 2.3, roof 2.42: right |
| kei car, legal limit | 3.4 x 1.48 x 2.0 m | search summary | 3.3 x 1.45 x 1.6 |
| tall kei wagon | 3.395 x 1.475, 1.7 to 1.8 high | from memory | none |
| air-con unit, small room | 0.54 to 0.62 high, 0.66 to 0.80 wide, 0.28 to 0.30 deep | Panasonic, search summary | 0.55 x 0.8 x 0.32: right |
| air-con unit, large room | 0.63 x 0.80 x 0.30 | same | none |
| fan grille | about 0.45 across, left of middle | by eye | none |
| electricity meter box | 0.35 high, 0.2 wide, 1.6 to 1.8 up | by eye | 0.5 x 0.4 |
| gas meter | 0.3, 0.3 to 0.6 up | by eye | none |
| pipe cover | 0.07 to 0.1 wide | by eye | none |
| water heater | 1.8 x 0.6 x 0.7 tank, or 0.6 x 0.35 wall box | from memory | 1.2 x 0.45 x 0.5 |
| washing pole | 1.7 to 1.9 above the balcony floor, two poles | from memory | one |

## Colours
| part | hex |
|---|---|
| carport sheet, light through | `#a68b76` (brown), start grey-smoke `#8d9aa0`, brown `#8a6f5c` |
| frame | aluminium `#c2c4c0`, bronze `#4a3f36` |
| kei cars | white by far the most, then black, grey, pale two-tones; `#ececea` `#2a2c30` `#9ea2a5` `#c9b893` `#8fb0ae` `#7d2f2a`; plate `#e8c23a` |
| air-con unit | `#dedcd4`, grille `#8d8d88` |
| meters | cream `#b5a88e`, gas grey `#a9aaa6` |
| pipe covers | wall colour or `#d8cfbb` |
| washing | white `#f2f1ec`, pale blue `#b7cbdc`, a red or navy piece |
| concrete slab | `#8f8c85` (ours `#5a5d62` looks like asphalt) |

The autumn recolouring leaves these alone; **do not use pale green or mint for cars or bins** (`#9aa39a` turned peach in the check).

## Joints
| where | what happens |
|---|---|
| post to ground | straight into the slab, no plate |
| roof to house | never fixed to it, a 0.1 to 0.3 m gap, sometimes under the house's eave |
| slab to pavement | flush edge or a small ramp; oil spot and tyre marks |
| air-con to ground | two plastic feet 0.1 high, on gravel or slab |
| pipe to wall | through a cover cap just above the window head |

## Kinds (`hash(ch('carport'), t.i0, side)`)
House: **carport 50 %, open slab 25 %, garage in the house 10 %, no car space, garden instead 15 %.** Roof: grey-smoke arch 50 %, brown arch 20 %, flat modern roof with slim dark frame 30 %. Car present 65 %: kei 55 % (tall wagon most), hatch 25 %, wagon and small van 20 %.

## Driver's view
Carport front edge about 10 m from the centre line. At 20 m ahead the kei car is 57 px high, 48 wide from the front; an air-con unit 18 px, a meter 11, a pipe 3. At 60 m only the car, the washing and the carport's line survive. **Washing and cars bring the only strong colours into the street**: spend variety there.

## Wet, snow, night, seasons
Rain: no washing out; the slab dark with a dry patch under the carport. Snow: flat load on the roof with a sagging edge, car under it clean, car in the open a white loaf. Night: a carport lamp at the house end lights the car's roof; reflectors glint in headlights. Autumn and spring: bedding over the rail on dry days.

## How others simplify it
From memory: background painters treat the wall services as a pattern of small light rectangles with one dark circle each. One disc per unit is enough.

## Today (world.js, `townPlot`)
**Works:** place, sizes, slab, laundry pole, cloths, aerial, downpipe, water heater. **Wrong:** the brief.

## Must not change
`tr()` draws for car, colour, washing. Boxes stay within the plot lines (0.12 m inside the wall). Wheels use `GEO.keiWheel`; if the lay-by cars replace the kei, keep the paint choice from the same draw. The lay-by's `car()` is private to `layby.js`: it must be moved to a small shared file first; do that without changing what lay-bys look like.

## Build brief, large to small
1. Share the lay-by cars; add a **tall kei wagon and a kei van** (box-shaped, 1.75 and 1.85 high) to the same builder. 2. Carport: arch in 4 facets, 6 ribs, posts one side, edge beams; sheet as a light see-through material if one exists, otherwise a pale colour with darker ribs, underside lighter than top. 3. Slab in concrete colour with joints. 4. Air-con unit with fan disc and feet; 2 to 4 per house, pipe covers. 5. Meters on the street-side corner, conduit up to the power line. 6. Washing in three sets. 7. Bicycle, bins, crates. 8. Give 40 % of houses no carport roof, so pines and shrubs return.
About 250 a car, 150 a carport, 300 for the rest.

## Risks
See-through sheets add a draw call and sorting trouble: one shared material for the whole chunk or none. Small boxes with ink clump into black: no ink under 0.1 m. Yellow plates could be read as lamps at night: keep them dull.

## Questions for the user
1. Lay-by cars everywhere (carports, konbini, lots): agreed? (I advise yes.) 2. See-through carport roofs, or solid pale ones to save a draw call? 3. More washing than real, for colour?

## Not found
Night picture of a lit carport; snow. No official meter sizes.
Sources: LIXIL and Kohnan carports, Panasonic outdoor units, kei limits (search summaries); street views, `credits.txt`.
