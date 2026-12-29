# Thatched farmhouse (upgrade item 60)

Built 2026-12-28 (`src/world/house.js`, world.js). Researched 2026-12-28. Walls, floor and veranda: `tiled-house.md`.

## Built
Dark old thatch with a thick golden cut edge, hollow gable, four ridges (saddles, crossed timbers, bamboo, irises), ochre walls, smoke from some. One in six newly thatched.

**Identity:** a dark grey-brown hill of straw with a cut edge as thick as a person's arm is long, sitting low over ochre walls, a black triangle under its ridge.
**Not this:** a yellow tent on a tiled house's walls.

## References (kept: `refs/thatched-farmhouse/`)
| picture | what to take from it |
|---|---|
| `takada` | **the one to build from.** Roof more than half the height; smooth sagging curve from ridge to eave; hollow triangle at the end with a smoke opening; thick eave, golden below; second small board roof under it; ochre mud panels over weathered boards; stone edging |
| `front` | whole outline: steep top with small gable, then hips spreading out below, long thin shingled roof under the front eave |
| `village` | three in a group at different angles, grey with patches, ridge like a row of saddles |
| `snow` | one smooth white cone with only the gable triangle dark |
| `morse-crossed-ridge`, `-saddles`, `-bamboo-ridge`, `-gable`, `-under-eaves`, `-inn`, `-farmhouse` | the ridge kinds, the gable, the layered eave seen from below |

## What every real one does and ours doesn't (the brief)
1. **It is dark.** Old thatch is grey-brown to near black. Ours, `0x9a8656`, is new straw.
2. **It is steeper**, about 45 degrees, and curves: steep above, easing at the eave.
3. **The top is a small gable, the bottom a hip**, with a smoke opening in the dark triangle.
4. **The eave is a thick cut slab** (0.6 m or more), its underside pale gold and showing layers.
5. **The ridge is a thing of its own**: saddles of bark or bamboo every metre or so, or crossed timbers.
6. **A thin lower roof** of boards or tiles runs under the eave.
7. **Moss, patches, sag**: no straight line anywhere.
8. **Walls are mud and boards**, ochre and grey, with few openings; not cream plaster.

## Sizes
| thing | real | ours |
|---|---|---|
| slope | 0.73 to 1.78 in 1, mean about 1 in 1 (a study, search summary) | 31 to 41 degrees |
| eave thickness | often 0.6 or more (Morse) | 0.35 slab |
| ridge saddles | 0.9 to 1.2 apart, usually three or more (Morse) | pairs about 0.9 apart: right |
| roof share of height | about 0.6 (by eye) | about 0.55 |
| renewed | every 20 to 30 years (tourism ministry text, search summary) | so most roofs are old |

A roof at 45 degrees on D = 7 m rises about 4.7 m: the ridge would stand near 7.5 m over the floor, against 6 m now.

## Colours
| part | hex |
|---|---|
| thatch, wet or shade | `#505251` `#2b271e` `#1b170e` |
| thatch, dry old | `#5b5853` `#464644` `#3a3532` |
| thatch, cool light | `#54595f` `#484b52` |
| eave underside | `#785430` `#593618` |
| mud wall | `#93734d` `#936e41` `#886841` |
| boards | `#656668` `#4a4037` `#332f23` |

**To start from:** roof `#625a4a`, patches `#75694f`, moss `#4a5030` low on the slope, cut eave `#8a6a3c`, walls `#a5834f`. One in six newly thatched: `#9a8656`, today's colour.

## Joints
Cut eave overhangs the board roof by 0.3 m; below it stone edging and a drip strip; posts on stones; vegetable patch or yard of beaten earth in front rather than a trimmed garden; terrace of rough stones where the ground falls.

## Kinds
1. **Small gable over hips, saddle ridge** (half). 2. **Crossed timbers with a pole** on a full gable. 3. **Bamboo-wrapped round ridge**. 4. **Flat ridge with irises growing** (north; rare, blooms in spring). Kinds 1, 2 and 4 differ in outline.

## Driver's view
Up to 14 m back among the fields, so seen at 30 to 80 m: 7.5 m is 81 px at 60 m. Only the outline, dark mass, gold eave line and black triangle count. The crossed timbers, 0.09 thick, are 1 px at 60 m: thicken to 0.16 or use saddles.

## Weather, night
Rain: nearly black, steaming a little in sun afterwards. Snow: the whole hill white and rounded, eave 0.5 m of snow and icicles. Night: small warm windows far under a black roof; thin smoke from the gable at dusk is worth more than any detail.

## How others simplify it
The Totsuka print looked at: a plain pale tent with a few strokes near the edge. For us: big soft facets, eight to ten per slope in slightly different browns, strokes only at the eave.

## Today (world.js, `h.thatch`, village only, 45 % of its houses)
Straight hip, flat second hip as eave, box ridge, crossed timbers, tiled house's walls. **Works:** where they stand, the timbers' rhythm, the idea of a thick eave. **Wrong:** the brief.

## Must not change
`h.thatch` and `hr()` order (`rh` takes one draw). Clear distances of the plot: eave 1.2 m, keep it at most 1.3. Season shader: browns stay brown; moss dark.

## Build brief
1. Loft the roof from five rings: cut edge bottom, cut edge top (0.55 up), a third, two thirds, ridge; sag 0.15; corners rounded with one extra facet. 2. Small gables with dark hollow and lattice. 3. Ridge kind. 4. Underside gold. 5. Board roof under the front eave. 6. Mud and board walls, fewer shoji. 7. Patches, moss. 8. Smoke wisp on some (shares the bath's steam).
About 900 triangles for the roof.

## Risks
Taller roofs show over trees and need a look at the skyline. Facets too regular look like a tent: jitter ring points from `hash`. Smoke must use no extra lights or sorting trouble.

## Questions for the user
1. Dark old roofs as the rule, one in six golden? 2. Irises on a ridge as a rare find?

## Not found
A measured drawing; a free photo of a village seen from a passing road.
Sources: Morse (1885), archive.org; Kanazawa image archive; thatch slope study and rethatching interval from search summaries only.
