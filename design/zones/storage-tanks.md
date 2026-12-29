# Storage tanks and gas spheres (upgrade item 94)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. First sizes are in `industry.md`.

## Built
One maker for port and factory: 18 to 26 sides, rings, a stair winding up with its rail and lamps, a number, rust; alike in groups inside a low wall with pipes; the gas sphere on eight legs to its middle, crossed rods. Seen on seed 4 (m 994 to 2954) by day, at night and in snow. Frame 6.7/4.3/4.8 ms against 6.2/3.4/3.2, triangles 677k against 451k.

**Identity:** pale drums in rows inside a low wall, with a stair winding round each; balls on legs in a small group.
**Not this:** single tanks at random, or a water tower.

## References (kept: `refs/storage-tanks/`, 8 pictures)
Layout is well covered by four Japanese aerial photos (Mizushima, Kawasaki); three Japanese road views and one French one show tanks from below. **No close photo of a sphere or of a tank's stair was found.**

| picture | what to take from it |
|---|---|
| `tank-farm-from-above` | **best one:** rows by size, each group in its own low wall, grass strips, roads between |
| `floating-roof-tanks` | the big ones: roof lies low inside, mottled white, ring of shadow |
| `spheres-and-small-tanks` | tight cluster of small tanks in cream, white and rust; spheres in white |
| `tank-groups-in-walls` | small ones 4 x 6 in one wall |
| `pale-tanks-behind-pylon` | two white domed tanks behind a fence, pylon in front |
| `chequered-tanks-and-stack` | red and white squares over ribbed grey: gas holders by the road |
| `cement-silos-by-road` | tall concrete silos right at the road, conveyor on top |
| `low-tanks-on-hill` | wide low tanks as flat discs on the skyline |

## What every real one does and ours doesn't (the brief)
1. **They come in groups of 3 to 24, equal in size, in rows.** Ours stands alone every 50 m.
2. **The stair winds round** the shell with a rail. In industry ours is one straight plank, floating beside it.
3. **Shell in rings:** plates 2 to 2.5 m high, faint lines, rust from the seams.
4. **Wind ring** near the top on large ones; cooling pipes round the top.
5. **Low wall 1 to 1.5 m, set well away from the tank** with gravel or grass inside, steps over it. **Ours is a slab under it.**
6. **Pipes** from the foot, through the wall, to the rack; valves.
7. **Colour is plain:** white, cream, pale grey, some rusty. A number, a name; few bands.
8. **Sphere:** legs meet the ball at its middle, **crossed by thin tie rods**, a stair to a small top platform, water pipes over it, groups of 2 to 4.
9. **Two shapes more:** lying drums on saddles, slim standing silos.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| small tank | 12 to 25 m across | measured on aerial photo | 13 to 21 |
| middle | about 48 m | same | none |
| large, floating roof | about 80 m | same | none |
| sphere | 12 and 17 m | same | 11.4 to 14.4 |
| spheres in one group | 4 | same | 1 |
| gap between small tanks | 2 to 6 m | by eye on aerial photo | |
| height | 10 to 20 m | from memory | 10 to 16 |
| stair | about 0.8 m wide, 45 degrees | from memory | 0.9 |

## Colours
| part | hex as photographed |
|---|---|
| tank tops in sun | `#eae9e3` |
| ground between | `#a7a29a`, shade `#6e6f77` |
| older tank tops | `#c8c5ba` |
| silo concrete, blue tint | `#82a9c1` `#78816e` |

**To start from:** `#e8e6df`, `#ded8c8` (cream), `#cdd2d2`, `#d9c8c0` (pinkish), rust `#9a5f44`; rings a twentieth darker; stair and rail `#8d939a`, yellow rail `#d8b23a`; wall `#a9a7a0`; gravel `#94908a`; squares `#c23a2c` / `#ecebe4` over ribbed `#9aa0a3`. Cream and white hold in autumn. Grass inside the wall: keep it dull `#8a8a6a`, or none (`industry.md` says no green).

## Joints
| where | what happens |
|---|---|
| shell to ground | concrete ring 30 cm, slightly wider |
| shell to roof | small lip, rail only by the stair on small ones |
| stair to roof | landing with a gate |
| leg to ball | plate patch, darker ring of dirt |
| pipe to shell | thick flange 0.5 m up |

## Kinds (`hash(ch('tankKind'), k, side, row)`)
Within a tank site: one tank with winding stair 40 %, two or three slim tanks 6 to 7 m wide 30 %, lying drums 10 %, silos with conveyor 10 %, gas holder in squares 10 %.

## Driver's view
Centre 18 to 45 m from the road: 1 m is 36 to 14 px. A 16 m tank is 230 to 570 px: **needs 24 to 32 sides**, not 18. Stair steps 0.2 m: 3 to 7 px, draw every second one. Wall 2.6 m on the road hides the lowest part, so the tank's low wall is only seen from slopes.

## Wet, snow, night, seasons
Snow: white disc on top. Night: lamps up the stair in a spiral, better than four on the rim; red lamp on tall ones. The lit list exists in world.js; ports' tanks lack it (`quay.md`).

## How others simplify it
From memory: many-sided drum, one winding stair, two ring lines, a big number.

## Today (world.js `tank`, `sphere`; ports.js `tank`)
**Works:** proportions, cone roof, rim lamps; ports.js has a winding stair. **Wrong:** the brief.

## Must not change
Site box (L, D, H from `h(0)` to `h(5)`), `rr()` order, 1 m margin in `footprints()`, 50 m grid.

## Build brief, large to small
1. One shared tank maker for both files: 28 sides, rings, foot ring, roof, winding stair with rail. 2. Groups inside the same box. 3. Low wall at the box's edge, not under the tank. 4. Pipes and valves to the road side. 5. Sphere: 20 x 14 facets, eight legs to its middle, crossed rods, stair and top platform. 6. Lying drums, silos, squares. 7. Lamps on the stair. 8. A wide low tank 40 to 50 m across in the background row, if a free double site exists.
Tank 700, sphere 900, group 1200.

## Risks
Wider background tanks need two sites: planner change. Rods flicker far out: 8 cm at least.

## Questions for the user
1. Rows of tanks over two or three neighbouring sites, so a true tank farm appears? (I advise yes: this is what the aerial photos show most clearly.)

## Not found
Close photos of a sphere. Sources: `refs/storage-tanks/credits.txt`.
