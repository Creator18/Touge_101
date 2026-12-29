# Process columns and plant halls (upgrade item 95)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. First sizes and night rules are in `industry.md`. Hall walls: see `warehouses.md`.

## Built
Two to four unequal towers with half ring platforms, caged ladders and a pipe down from the top, behind a two floor frame of drums and coolers, a heater, steam; halls with ribs and two window bands, or open frames of three floors. Seen on seed 4 (m 994 to 2954) by day, at night and in snow. Frame 6.7/4.3/4.8 ms against 6.2/3.4/3.2, triangles 677k against 451k.

**Identity:** a thicket of slim towers of unequal height, wrapped in platforms, ladders and pipes, rising from a dark tangle of frames.
**Not this:** three clean pipes in an open cage.

## References (kept: `refs/process-plant/`, 8 pictures)
Layout from four Japanese aerial photos (Kawasaki, Mizushima, Yokkaichi), one Japanese silo tower. **The eye-level pictures of real columns are French** (Lavéra, Donges, Fos); columns are the same machines everywhere, but no free eye-level photo of a Japanese plant was found.

| picture | what to take from it |
|---|---|
| `columns-and-pipe-bridge` | **best close one:** towers with platforms at uneven heights, wider top, pipe down the side |
| `refinery-skyline` | group shape: tall ones together, then a gap, low mass at the foot, thin smoke stacks among them |
| `refinery-over-trees` | plant behind low buildings: only the tips count |
| `plant-blocks-from-above` | units as dark packed squares, roads between, long shadows |
| `columns-with-shadows` | shadows show towers in rows of 3 to 6, all heights |
| `plant-streets` | a grid of streets 100 to 200 m apart |
| `silo-tower-and-conveyor` | tower with a slanting covered belt |
| `pier-with-gas-plant` | pale machine blocks on a pier |

## What every real one does and ours doesn't (the brief)
1. **Unequal:** width 0.8 to 5 m, height 10 to 60 m, standing in a line. Ours are three of similar kind.
2. **Diameter changes** along a tower, with a cone between.
3. **Platforms hug the tower**, half rings at uneven heights, joined by caged ladders. **Ours is a square cage round all.**
4. **A big pipe** comes from the very top, bends over and runs down the side.
5. **The foot is full:** exchangers (lying drums), pumps, a frame with floors, fin-fan coolers on top.
6. **A heater:** a box or drum with a short wide stack.
7. **Silver and dirty white**, with rust and dark insulation. Not one white.
8. **The mass below is dark**, the tops are light.
9. **Steam** in small wisps at two or three places.
10. **Halls:** ribbed walls, pipes going in, ducts, ventilators; see `warehouses.md`.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| column | 20 to 60 m high, 1 to 5 wide | from memory; shadows agree roughly | 22 to 34, 2 to 3.2 wide |
| unit | 50 to 100 m square | measured on aerial photo | 14 m |
| platform gap | 4 to 10 m, uneven | by eye | 6 |
| platform depth | 1 m | from memory | cage 10.4 |
| lying drum | 1 to 2 m thick, 5 to 8 long | from memory | none |

## Colours
| part | hex as photographed |
|---|---|
| tower against sky | `#828c91` light, `#333c3d`, `#1a1e1e` shade |
| unit from above | `#8c857a` `#65635e` `#434748` |
| far off | `#858799`, `#8bafcd` haze |

**To start from:** silver `#b4b9bb`, `#9da3a8`; dirty white `#d9d6cb`; insulation `#c2bba8`; rust `#8a5a44`; frame `#6f7478` or blue `#4a6d92`; platform `#7b8086`, rail yellow `#d8b23a`; foot mass `#5b5e60`, `#4a4d50`. No greens.

## Joints
| where | what happens |
|---|---|
| tower to ground | flared skirt with bolts on a concrete foot |
| pipe to tower | bend of three facets, brackets every 5 m |
| platform to tower | angled brackets below |
| unit to road | wall, pipe rack, a service lane |

## Kinds (`hash(ch('procKind'), k, side, row)`)
Row of four columns 40 %, one big and two slim with a frame 30 %, heater with stack and drums 20 %, silo tower with belt 10 %. Hall kinds: ribbed with ducts 50 %, open steel frame with machines on floors 30 %, cream block with high glass 20 %.

## Driver's view
Centre 18 to 45 m away: 1 m is 36 to 14 px. A 30 m column at 30 m is 650 px: **it runs out of the picture, so its lower 15 m and its platforms are what is seen near, and its top only from 60 m on.** The wall and rack hide the first 2.6 to 6 m. Rail bars 8 cm: 1 to 3 px.

## Wet, snow, night, seasons
**The night is the reason this zone exists:** hundreds of white and orange points at uneven heights, steam lit from below. Our lamps sit in perfect rows; place them at the platforms and ladders instead, two whites and one orange (from memory of factory night views). Snow on platforms only.

## How others simplify it
From memory: six or seven towers from three parts, half-ring platforms, one looping pipe each, lamps doing the rest.

## Today (world.js `column`, `plant`)
**Works:** scale, lamps, yellow ladder idea. **Wrong:** the brief.

## Must not change
Box 14 x 14 m, H, `rr()` order, `windows` route, 50 m grid.

## Build brief, large to small
1. Three to six towers in the box, own widths and heights, one with a step. 2. Half-ring platforms (8 of 16 segments) with rails, caged ladders. 3. Top pipe with bend, down the side. 4. Frame with two floors at the foot, lying drums, coolers, dark. 5. Heater. 6. Lamps at platforms, uneven. 7. Steam: two small puffs, slowly rising if item 96 gets moving smoke. 8. Halls with the walls of item 93, ducts, open-frame kind.
Column site 1800, far 300; hall 700.

## Risks
Triangles and lamps in one chunk: up to six sites. Thin rails: merge into flat strips beyond 50 m.

## Questions for the user
1. Lamps in two colours, white and orange? (I advise yes.)

## Not found
Free eye-level Japanese photos. Sources: `refs/process-plant/credits.txt`.
