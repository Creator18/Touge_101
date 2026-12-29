# Old tiled house: walls, shoji, veranda, roof (upgrade item 59)

Built 2026-12-28 (`src/world/house.js`, world.js). Researched 2026-12-28. Shares pictures with `thatched-farmhouse.md`, `storehouse.md`, `open-air-bath.md`, `garden-wall.md`. The town's modern houses are other items.

## Built
Four kinds: hip-and-gable, gable end to the road, two storeys, plain hip; a third with a roofed porch. Ribs run down the tiles, a second roof shades the veranda, white gables between dark beams, floor on posts. Paper windows pale by day, warm at night. Seen in the village and hamlets by day, night and snow; frame time level with before.

**Identity:** a big dark roof with a second, lower one under it; between them a strip of white; and everything below in deep shade.
**Not this:** a cream box with brown stripes and a flat four-sided lid.

## References (kept: `refs/tiled-house/`)
About 45 Kanazawa pictures and 70 of Morse's 1885 drawings shared over items 59 to 63.

| picture | what to take from it |
|---|---|
| `ishikura-far`, `ishikura-front` | **the ones to build from.** Tall gable: white panels between dark curved beams; long low roof wrapping round under it; black-silver tiles; walls below almost black with shade; stone edge and gravel along the foot |
| `machiya` | street front: long roof, narrow second roof above the ground floor, white strip between with exposed beam ends, whole ground floor of lattices in several spacings and two wood tones |
| `ishikura-snow` | snow lies in smooth slabs, a dark line of tile ends under it; straw mats hung on the wall; shrub tied up with ropes |
| `morse-garden-side`, `morse-section` | garden side: open veranda, dark gap beneath, posts on single stones, sliding screens set back about a metre |
| `morse-eave-tiles`, `-pantile`, `-ridge` | wavy tile edge with round ends, ridge built up of many flat layers with an end tile |
| `morse-street-house`, `morse-frame` | plain country house; the timber frame |

## What every real one does and ours doesn't (the brief)
1. **Two roof layers.** Main roof, then a shallow skirt roof (hisashi) 0.6 to 1 m lower on the front or all round.
2. **A gable shows.** Most have a white, timbered triangle somewhere. Ours are all plain hips.
3. **The wall under the eaves is dark.** The front stands back behind veranda posts and is in shade; white shows only high up.
4. **Air under the floor.** Posts on stones, dark gap, veranda edge in front. Ours sits on a solid block.
5. **The roof is textured in lines running down the slope**, with a scalloped eave edge. Ours has rings running round, like a stepped pyramid.
6. **The ridge is a thick wall of tiles**, 0.3 to 0.5 m high, with a pale line in it and a big end tile.
7. **It is long and low**, with something added on: a lean-to, a gate roof, a wing.

## Sizes
| thing | real | ours |
|---|---|---|
| floor above ground | 0.45 to 0.6 m (Morse) | 0.35 |
| veranda | 0.9 to 1.2 m deep, a little below the floor | 1.1: right |
| roof slope | 4 in 10 (22 degrees) usual | 17 to 30 degrees; the two-storey house's lower roof only 11 to 15: too flat |
| tile, seen part | 0.265 wide, 0.235 long | not drawn |
| eave overhang | 0.7 to 1.0 (by eye) | 0.95: right |
| shoji lower board | up to about 0.3 | boards to 0.85 |
| drip strip of cobbles under the eave | about 0.6 wide | none |
| bay | about 1.8 | 1.8: right |

Tile figures: makers' PDFs, search summary.

## Colours
| part | hex |
|---|---|
| tiles, shade | `#283032` `#1f2427` `#161b1f` |
| tiles, sun | `#adaeb2` `#838287` `#4e4d52` |
| plaster | `#d0d0d0` `#bfbfc1` `#a2a4a3` |
| old wood | `#4a4037` `#332f23` |
| lattice | `#c6b7a2` `#55524d` `#2e2623` |
| red-stained boards (`../garden-wall/hedge-fence`) | `#dc7c6e` `#b06659` `#54221b` |

**To start from:** roof `#3a4046` with sunlit rows `#6a6f75`, some red-brown roofs as now; plaster `#dcd6c8` (ours `0xece3d0` is a touch yellow); wood `#3a3026`.

## Joints
| where | what happens |
|---|---|
| ground to house | gravel or cobble strip under the eave line, stone edging 0.15 m, then stones with posts on them |
| veranda | open below, one long stepping stone |
| skirt roof to wall | flashing row of tiles, white strip above |
| house to hill | the terrace, see `garden-wall.md`; never one smooth block |

## Kinds (`hash(ch('houseKind'), Math.round(h.i))`)
1. **Hip-and-gable with skirt roof** (40 %). 2. **Plain gable, long**, gable end to the road (25 %). 3. **Two-storey** with skirt roof between floors (20 %). 4. **Hip**, as today, with skirt roof (15 %). Plus an L-wing or lean-to on a third of them.

## Driver's view
House 6 m high: 65 px at 60 m, 130 at 30, 260 at 15. A tile is 3 px at 60 m, 6 at 30: **never draw single tiles**; draw rows down the slope, about every 0.55 m. Post 0.17 m is under 2 px at 60 m. What reads: roof outline, white triangle, dark band with two or three warm windows.

## Wet, snow, night
Rain: tiles go shiny and nearly mirror the sky, the strongest wet surface after the road. Snow: 0.2 to 0.4 m slab with rounded lip, wall stays dark. Night: warm paper windows low under a black roof, one lamp at the door; ours already does this well. Summer: reed blinds; autumn: persimmons drying under the eave.

## How others simplify it
From memory, prints give the roof two tones and close lines down the slope, and leave the walls nearly blank. Do the same: detail in the roof, calm walls.

## Today (world.js, `house(h)`)
**Works:** size, bays, the entrance, lit shoji with bars, veranda, roof colours by house, end tiles. **Wrong:** the brief; ring-shaped tile courses above all. The old capital already has a hip-and-gable (`irimoya`) made of the same two roof pieces: reuse the idea.

## Must not change
`houseSite` and its clear distances (the plot is checked to 1.3 m past each side, 2.8 m in front: eaves stay within these). The order of `hr()` draws, or every later thing on the plot moves. Audit box w/2 x d/2. The level pad in the land.

## Build brief, large to small
1. Roof builder with a slight curve in two facets per slope, thickness 0.18, for hip, gable, and hip-and-gable. 2. Skirt roof. 3. Wall set back 0.9 m on the front under the main roof, veranda posts at the edge. 4. Raised floor with a dark gap, foot stones, drip strip. 5. Tile rows down the slope as low ribs 0.05 high every 0.55 m, scalloped eave in the same rhythm; drop the rings. 6. Ridge in three layers with end tile. 7. White gable with two or three dark beams. 8. Lattices in two spacings, rain-door box, a lamp. 9. Wing or lean-to.
About 1800 to 2600 triangles; ours today is of the order of 1500 to 2000 (estimated from the code).

## Risks
Rib lines shimmer beyond 60 m: use a drawn stripe in the tile colour or drop them with distance. Ribs and rows with ink turn the roof black: no ink on ribs. Skirt roof against wall: overlap by 0.05, not flush. Two-storey houses near the road could hide a bend: keep the present sites.

## Questions for the user
1. Mostly hip-and-gable, or keep more plain hips? 2. A few red-stained board houses as in Kanazawa's Edo village?

## Not found
A plan and section with dimensions from an official survey; a free photo of a roadside mountain house from the road.
Sources: Morse (1885), archive.org; Kanazawa image archive; tile makers' standard sheets (try110.com, search summary).
