# Fish market, ice plant, gear sheds (upgrade item 87)

Built 2026-12-28 (`src/world/harbour.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Placing and footprints are in `harbour.md`.

## Built
An open hall on posts with strip lights, tubs, scales and fork lifts, and the ice plant with its chute, both with invented English signs. Seen on seed 5 (m 1480 to 3424) by day, at night and in snow; rain not looked at. The whole harbour: frame 8.1/5.9/6.6 ms against 6.5/5.1/5.6, triangles 1.48M against 1.23M.

**Identity:** a long low white roof on thin posts, open to the boats, wet floor under it; next to it a tall blind box that makes ice, and a scatter of tin sheds.
**Not this:** a warehouse with walls, or a tourist market with stalls and banners.

## References (kept: `refs/fish-market/`, 4 pictures)
**Thin.** All four are Japanese aerial photos: they show size, roof and surroundings, not what is under the roof. **No free ground photo of a market floor or an ice plant was found.** Shed walls and stains can be taken from the street views in `refs/warehouses/`.

| picture | what to take from it |
|---|---|
| `market-halls-from-above` | plain white roof in three units with thin joints, dark strip of machines on one edge, large boats right at its side |
| `market-in-its-harbour` | the market fills one whole side of the basin; other sheds behind, one with solar panels |
| `village-market-by-road` | the small kind: pale two-slope roof about 30 x 18 m, a lower blue-green building against it, open slab beside it, road right behind |
| `quay-sheds-on-pier` | long narrow sheds along a pier's edge with the working yard inside |

## What every real one does and ours doesn't (the brief)
1. **The roof reaches almost to the quay edge**, so fish are never in the sun. Ours is a shed on a plot.
2. **It has lean-tos:** a lower roof on the water side or the road side.
3. **The gable ends are closed** above head height with corrugated sheet; there is a real ridge, gutters and downpipes.
4. **Under the roof it is dark** with a pale wet floor, strip lights in rows, tubs and pallets **in straight lines**, a scale, a forklift, hoses. Ours has random stacks.
5. **An office** at one end, two storeys, with windows and a clock or loudspeaker.
6. **Trucks and handcarts** at the road side.
7. **The ice plant is nearly blind:** no office windows; a tall insulated box, pipes and cooling units on the roof with steam, and an enclosed bridge with a drop chute to the quay. Ours looks like an office block.
8. **Gear sheds stand in a row** wall to wall, each with its own door colour, rust from the bottom edge up.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| big market hall | about 45 m wide, 160 m long in three units | measured on aerial photo | 34 to 52 x 13 |
| village market | about 30 x 18 m | measured on aerial photo | same class |
| apron to the quay edge | about 10 m | measured on aerial photo | check |
| post spacing | 6 to 10 m | from memory | 6 |
| eaves | 5 to 7 m | from memory | 6.2 |
| ice plant | 10 to 20 m high | from memory | 8 |
| gear shed unit | 3 to 5 m wide, 5 to 8 deep, 3 high | from memory | same class |

Ours is the village kind, and that is right for this road.

## Colours
| part | hex as photographed |
|---|---|
| big roof in sun | `#daddd4` |
| village roof | `#bdc8ca` |
| lower building | `#94bac1` |

**To start from:** roof `#d3d8d7`, `#c3cccd`, or pale blue `#8fb3c0`; posts `#8b9399`; closed gables `#c9cfce`; floor `#a5a39b`, wet lanes `#7c7d79`; ice plant `#dfddd3` with a blue strip `#2f5f9e`; tubs blue `#2d6fb5`, orange `#dd6a2e`, white `#e9e6da`, **teal `#2f8a8c` in place of green `#3b9a5a` (which turns orange in autumn)**; shed walls `#8a8f8c`, `#7d6a55`, `#5f7486`, rust `#8c5238`.

## Joints
| where | what happens |
|---|---|
| post to floor | concrete foot 40 cm high, painted yellow and black near the trucks |
| roof to post | thin truss or beam line visible from below |
| hall to office | the office stands under or against the end gable |
| ice plant to quay | bridge on one or two legs, chute with a rubber end |
| shed to shed | one shared wall, roof height steps by 20 cm |

## Kinds (`hash(ch('mkt'), j)`)
Two-slope open hall 60 %, single slope with lean-to 25 %, hall with office end 15 %. Ice plant: box with bridge 70 %, box with silo on legs 30 %. Sheds in rows of 2 to 5.

## Driver's view
About 15 to 35 m off: 1 m is 43 to 18 px. The hall is up to 600 px wide: **the largest thing in the harbour**, and the player looks straight through it at bright water. So the dark underside and the post rhythm carry it. Tubs are 20 to 40 px: straight rows read well. A strip light 1.2 m is 25 px.

## Wet, snow, night, seasons
Snow on the roof, none on the floor. **Before dawn it is the brightest place in the village:** cold white strips under the roof, floor shining (from memory). Needs the lit list (`quay.md`).

## How others simplify it
From memory: posts, thin roof, dark ceiling colour, a few repeated tubs; the light under the roof makes the scene.

## Today (ports.js `fishShed`, `icePlant`, `gearShed`)
**Works:** open shed on posts, size, sign band, chute and tanks. **Wrong:** the brief. The sign band is on one side only and has no lettering.

## Must not change
Footprints, `y1` 7.5 for the market, 10.5 for the ice plant, 3.5 for the shed (**a taller ice plant needs a new `y1`; or stay below 10.5 with roof units**), `r()` order: 9 stacks use a fixed pattern of calls, so draw the numbers and ignore them if the tubs move into rows.

## Build brief, large to small
1. Roof with ridge, closed gables, dark underside, gutter. 2. Lean-to toward the water, inside the footprint. 3. Floor in dry and wet strips with a drain line. 4. Tubs in rows, pallets, forklift, scale. 5. Office end, sign with invented Japanese name (for example 漁協 and a place name). 6. Ice plant: blind walls in panels, bridge, roof units. 7. Shed rows with own doors and rust. 8. Light strips.
Market 1400, ice plant 450, shed 120.

## Risks
The underside must be a separate darker face, or toon light makes it bright. Sign text needs a texture: use the same way as the town signs.

## Questions for the user
1. Lights under the roof at night? (I advise yes.)

## Not found
Any free ground photo of the three buildings.
Sources: aerial photos (Geospatial Information Authority of Japan), `refs/fish-market/credits.txt`.
