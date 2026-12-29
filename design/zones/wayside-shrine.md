# Wayside shrine at a lay-by: torii, rope, ema rack, water basin (upgrade item 56)

Built 2026-12-28 (`src/world/shrine.js`, world.js). Researched 2026-12-28. Gate details, sizes and reds: `hillside-shrine.md` (one shared builder). Lanterns: `stone-lantern.md`. The lay-by itself: `lay-by.md`.

## Built
Three lay-by shrines: a tall gate framing the view, a fox shrine, and a statue shed.

**Identity:** a small patch of holy ground at the back of the asphalt: a low stone edge, gravel, one gate with a fat sagging straw rope, a little hall or stone box behind it, a trough with running water.
**Not this:** a row of props standing on clean paving, evenly spaced, facing nothing.

## References (kept: `refs/wayside-shrine/`)
| picture | what to take from it |
|---|---|
| `inari-row` (Kanazawa) | **the one to build from** for size: a tiny red hall with six red gates packed in front, all inside 5 or 6 m, black feet, on grass behind a path |
| `../hillside-shrine/red-gates-snow` | the plaque rack: red frame on posts, little tiled or plank roof, plaques in rows close together, warm wood |
| `water-pavilion` (1908) | trough under its own roof: four posts leaning in, curved tile roof, trough about hip high, legged lantern beside it |
| `deer-basin` (1908) | square stone basin on a plinth, water falling into it from a rock, wooden sign, lantern |
| Kanazawa shrine gate (words only) | the rope: thick as an arm in the middle, thin at the ends, sagging, three straw tassels, white paper zigzags; a name pillar beside the gate; everything one step up from the road |

About 12 pictures. **No picture of a shrine actually standing in a lay-by was found.**

## What real ones do and ours doesn't (the brief)
1. **Its ground is worn and soft**: gravel or moss inside a stone edge, leaves in the corners. Ours now has its own stone platform (item 24), but it is clean paving from end to end.
2. **The gate leads to something.** Behind ours is only the view: put a small stone or wood shrine box (hokora) there, or make the view the shrine on purpose.
3. **The rope sags** and swells in the middle. Ours is a straight rod.
4. **Things gather to one side**, close together, low to high. Ours stand in one row, 15 m long, at one depth.
5. **Water comes from somewhere**: bamboo pipe out of a rock, trough dark and wet, ladles laid across.
6. **Plaques overlap** in thick bunches, at many angles.

## Sizes
| thing | build | from |
|---|---|---|
| gate | keep: 3.2 m between posts, 4 m high | the game; near the real proportion |
| rope | 0.10 at the ends, 0.22 in the middle, sag 0.35 | by eye |
| paper zigzags | 4 pieces, 0.5 long | by eye |
| stone shrine box | 0.6 to 0.75 high, roof 0.6 to 0.65 wide and 0.6 to 0.7 deep, body 0.45 to 0.5 | two measured ones, Chigasaki city museum: 0.74 high both |
| ...on a base | 0.4 to 0.6 | by eye |
| plaque | about 0.14 x 0.09 | from memory |
| rack | 1.6 wide, 1.8 high with roof | by eye |
| trough | 0.9 x 0.6 x 0.7 high | by eye |

## Colours
Reds as in item 55. Straw rope `#92887e` `#5f5e5c` in shade; new straw `#d3b380`. Plaque wood `#c9a26a` (by eye). Trough stone as the lanterns, inside `#2c3630`. Water dark, not blue: ours `0x5a8ab0` reads as paint.

## Joints
Asphalt / stone edge 0.15 m / gravel; gate posts on stone discs in the gravel; stepping stones run from the edge through the gate to the box; trough stands in a wet dark patch with fern and moss; tree roots lift the edge.

## Kinds
1. **Gate to the view**: gate, rope, box off to the side, sea or valley framed in the gate. 2. **Little red Inari**: three small gates and a red box hall, two white foxes. 3. **Only a stone box and a cedar**: no gate, rope round the trunk. The third is commonest in life and cheapest.

## Driver's view
Seen at 80 km/h from the side for about two seconds, and from standing when the player stops there: the one shrine that can be looked at from 3 m. So more detail is worth it here than in item 55. From the road: gate and one warm lantern, nothing else.

## Weather, night
Rain: trough and stones go dark. Snow: caps on beam, box, rack. Night: lanterns lit; vending machines throw white light from the far end, so keep the shrine at the other end and warm.

## Today (reread 2026-12-28, after item 24 was built)
**Ground (`src/world/layby.js`):** a stone platform along the back, from 7 m before the lay-by's middle to 10.9 m past it, its front edge 4.25 m out from the road's edge, 0.16 m high. Kerb stones along the front, two rows of slabs about 1.1 m long in three greys behind it, closed ends. The whole platform is one solid box: a car cannot drive on to it. On about half of these sites a car is parked past its far end (15.5 to 17.5 m).
**On it (`src/world/world.js`, `if (!parking)` in the lay-by block), metres along:** ema rack -5.6; lit lanterns -3.4 and +3.4; torii 0 (black feet, plaque, straight rope, paper), one stone step before it; cherry tree +5.4; basin with bamboo spout +7.5; bench facing the view +9.7. The three vending machines stand apart on a concrete pad at the far end, -21.4 to -19.1.
**Works:** its own raised ground, machines kept away from it, gate proportions, lit lanterns, swept beam ends. **Wrong:** the rest of the brief: nothing behind the gate, rope a rod, blue water, even spacing, clean stone.

## Must not change
`hash(ch('parking'), first) < 0.5` decides shrine or parking. Everything here uses no `rand()`: keep it so. Nothing in the lane or the way in. The guardrail behind runs at the lay-by's back.

## Build brief
1. Ground: keep the platform and its solid box; lay gravel or moss in its back half, leaves and stains on the slabs, stepping stones through the gate. 2. Shared gate, with the sagging rope. 3. Stone box on a base behind or beside. 4. Trough with bamboo pipe, rock, two ladles; rack with 20 to 30 plaques in one merged mesh of 3 tones. 5. Bring it together within 8 m, at two or three depths; tree at the outer end, leaning in. 6. Lanterns from item 57.
About 3000 triangles.

## Risks
Plaques 9 cm high are 2 px at 30 m: one textured or two-tone board beyond 20 m. Gravel on the platform: raise it 0.02, never lay it flush. The gate's ends come near the guardrail: check with the audit.

## Questions for the user
1. A gate that frames the view, or a gate that leads to a small shrine? 2. Fox statues: yes or no?

## Not found
A lay-by shrine photo; measured rope or rack; how games draw one.
Sources: as in `hillside-shrine.md`; [Chigasaki museum on stone monuments](https://www.city.chigasaki.kanagawa.jp/_res/projects/default_project/_page_/001/006/133/stone11.pdf).
