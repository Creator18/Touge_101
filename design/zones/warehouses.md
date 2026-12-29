# Warehouses and fabrication halls (upgrade item 93)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Sizes and placing are in `port.md`; the plant hall of the industrial bay is included here because it needs the same walls.

## Built
Five kinds (gabled, two floors with an outside stair, cream panels, plain modern, rusty tin) with ribs, stained foot, loading platform, canopy, shutters, lamps and big letters; fabrication halls with tall leaf doors, some open. Seen on seeds 21 and 57, by day and at night. Frame 7.7/4.3/4.9 ms against 6.5/3.5/3.4, triangles 626k against 432k.

**Identity:** a very big blank wall, ribbed or stained, with one stair climbing across it, a few small windows in odd places and tall doors at the bottom.
**Not this:** a box with an even row of windows or a stripe round it.

## References (kept: `refs/warehouses/`, 10 pictures)
Well covered. Five Japanese road views, three Japanese aerial photos, two French close views of cladding. Names on the buildings are real: do not copy them.

| picture | what to take from it |
|---|---|
| `warehouse-side-stair` | **best one:** cream wall, steel stair rising across half of it to a loading door on the top floor, big name, hoist rail, stained foot |
| `stained-concrete-warehouse` | bare concrete, many small balconies with doors one above the other, long black runs |
| `corrugated-shed-and-silo` | old grey corrugated shed: gable with louvres, small high windows, poles and wires before it, silo behind |
| `steel-shed-at-dusk` | gable end, two roof vents, name in single characters along the eave, low annex |
| `big-logistics-box` | modern: grey wall with white broken bars, no windows |
| `ribbed-cladding-close`, `saw-tooth-hall-side` | upright and level ribs, a yellow line, stepped roofline |
| `blue-roof-sheds-on-piers` | long sheds two by two, blue and grey roofs, trucks and boxes in the lane |
| `warehouse-district`, `harbour-factories` | mixed roof sizes, ridge vents, white tanks between |

## What every real one does and ours doesn't (the brief)
1. **Ribs or panels** over the whole wall. Ours is smooth.
2. **An outside stair**, zigzag or one long run.
3. **Upper doors with a platform and a hoist rail** in old ones.
4. **A platform 1 m high with a canopy** along the truck side, shutters behind it.
5. **A stained foot** in darker concrete, 1 to 1.5 m, and runs from every pipe and corner.
6. **A true gable:** the triangle is closed, with a louvre. **Ours leaves the roof as two loose sheets over a flat box.**
7. **Roof things:** ridge vents, round ventilators, skylight strips.
8. **Name in big single characters**, evenly spaced, high on the wall.
9. **Several ages side by side.** Low annexes, meter boxes, poles, parked trucks, pallets.
10. **Halls:** doors as tall as the hall in 4 to 6 leaves, glass strips high up, a crane rail that runs out of the end on posts.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| modern warehouse | about 120 x 65 m | measured on aerial photo | 40 to 90 x 22 to 40 |
| storeys | 5 to 6 m each | from memory | not shown |
| height | 12 to 25 m | by eye | 9 to 15 |
| rib | 10 to 30 cm wide | by eye | none |
| shutter | 3.5 to 5 wide, 4 to 5 high | from memory | 4.8 x 5.5 |
| stair | about 1 m wide, rises 3 m each 4 to 5 m | by eye | none |

## Colours
| part | hex as photographed |
|---|---|
| cream wall, grey day | `#797971` `#67645b` (dark photo; about `#cfc8b4` in sun) |
| stained concrete, evening | `#636e7b` `#58626c` |
| old corrugated | `#535a5d` `#3a4246` |
| ribbed steel | `#575b60` `#434649` |
| blue roof | `#7d9bac` |

**To start from:** cream `#d3ccb9`, pale grey `#c5c9c9`, blue-grey `#8f9aa3`, old tin `#747b7d`, concrete `#a9a69d`; foot `#807d75`; stain `#5e5c57`; roofs `#7d9bac`, `#8a9096`, `#7a6257`; shutters `#7d868c`, `#4f6f8f`; stair `#8e959a`; lettering `#2f6ea3` or `#3b3d40`. **Avoid pale green walls: they turn tan in autumn.**

## Joints
| where | what happens |
|---|---|
| wall to ground | concrete foot, weeds, kerb |
| wall to roof | gutter with a deep shadow, downpipe every 10 to 12 m |
| corner | flat trim strip 20 cm |
| stair to wall | brackets, landing before the door |
| annex to hall | lower roof butts under the windows |

## Kinds (`hash(ch('wh'), j, n)`)
Steel shed with gable 35 %, concrete multi-floor with stair and upper doors 25 %, cream panel box 25 %, modern logistics box 10 %, old corrugated 5 %. Halls: single, double, or stepped three bays.

## Driver's view
16 to 86 m from the road: 1 m is 40 to 7.5 px. A wall 60 x 12 m fills the side of the screen, so **a flat colour there is the port's worst "slop" today**. Ribs of 0.3 m are 2 to 12 px: draw broad ribs (0.6 to 1 m) as geometry only within 40 m, else tone strips. Stair and doors 40 to 160 px: full detail on the road side only.

## Wet, snow, night, seasons
Rain: stains darken. Snow on roofs and stair. Night: one lamp over each shutter, a green exit sign (use a blue-green), one lit window; halls glow through the high glass strip. Needs the lit list (`quay.md`); industry's halls already have it.

## How others simplify it
From memory: broad ribs, one feature per wall, colour change at the foot, big letters.

## Today (ports.js `warehouse`; world.js plant hall)
**Works:** footprint, shutters, band. **Wrong:** the brief.

## Must not change
Boxes, `y1` = h + 2 (**ridge and vents stay below it**), `r()` order, side of the road.

## Build brief, large to small
1. Closed gables, real roof, gutters. 2. Wall ribs or panels, foot, stain strips. 3. Truck side with platform, canopy, shutters. 4. Stair kind, upper doors kind. 5. Roof vents, annex. 6. Letters (invented, Japanese, for example 港倉庫 with a number). 7. Hall: tall leaf doors, one a third open and dark, glass strip, crane rail out. 8. Pallets, a truck.
Warehouse 700, hall 900, far 120.

## Risks
Rib noise at distance; letters need the sign texture route.

## Questions for the user
1. Trucks parked at the platforms? (I advise yes, from existing traffic models.)

## Not found
Nothing important; sizes of storeys and doors are from memory. Sources: `refs/warehouses/credits.txt`.
