# Block walls and gates in town (upgrade item 67)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28. **Country stone walls, hedges and roofed gates are item 63 (`garden-wall.md`)**; hedge plants are item 40. Here: concrete block walls, their gates, and the other things town plots put along the pavement.

## Built
Block courses, stains and weeds; low wall with bars, plaster with a tiled cap, hedge, pierced blocks, or none. Gaps line up with the car and the door; folding gate, gate posts, postbox.

**Identity:** courses of grey block, stained black from the top down, never the same for more than one plot.
**Not this:** a smooth grey ribbon at one height past every house.

## References (kept: `refs/block-walls/`, 12 pictures)
About 40 walls seen well in street views.

| picture | what to take from it |
|---|---|
| `long-wall-on-stone` | **the one to build from.** Seven or eight courses with every joint showing, thin cap, standing on an older rough stone foot, black runs from the cap, a weed strip at the kerb |
| `split-face-and-ribbed` | two walls at one corner: rough-faced blocks with deep joints on the left, ribbed blocks with heavy black staining on the right; pines above |
| `black-weathered-block` | an old one gone almost black, follows a bend in short straight pieces |
| `concrete-then-block` | poured concrete by the road, block wall higher behind it, a broken end with rubble |
| `low-block-with-rail` | newer: four courses and then a black bar fence with shrubs behind |
| `breeze-block-and-carport` | pierced ornamental blocks as the whole wall, tight against a carport |
| `lot-wall-with-props` | white wall round a lot with raking props behind it |
| `old-block-post`, `red-gate-block-posts` | carved-pattern gate post with a nameplate; bright red sheet gate between block posts on a stone foot |
| `plaster-wall-roofed-gate`, `tile-capped-wall`, `white-rendered-wall` | the smarter walls: cream plaster, tiled cap, long white render with a step where the ground changes |

## What every real one does and ours doesn't (the brief)
1. **Courses show.** Joints every 0.2 m up and 0.4 m along. Ours is one smooth box.
2. **The stain**: dark at the cap, running down in streaks, and a second dark band at the foot. It is the thing that says "old wall".
3. **Height changes from plot to plot**, 0.6 to 1.8 m, and steps along a slope.
4. **The kind changes from plot to plot**: block, block with bars above, plaster, hedge, mesh fence, nothing.
5. **It ends in something**: a thicker post, a gate post, a broken end.
6. **The gap for the car lines up with the car.** **Ours does not:** the gate's place is drawn at random along the front, and the carport stands at the wider side; worked out from the code's own numbers on a straight street, about nine cars in ten are shut in behind the wall.
7. **Gates are light**: folding aluminium lattice across the car space, a narrow bar gate for people. Often left open, folded to one side.
8. **Pierced blocks sit in the top courses**, two or three together or one every fourth block, not as dark squares standing out of the face.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| height allowed | 2.2 m at most | ministry's safety check list, read | 1.25 front, 1.15 side |
| height seen | 1.0 to 1.6 m, many 1.2 | by eye | 1.25: good |
| thickness | 0.10 m or more, 0.15 above 2 m high | same list | 0.16 |
| props | at least every 3.4 m when higher than 1.2 m, standing out a fifth of the height | same list | none |
| foot | 0.3 m in the ground when higher than 1.2 m | same list | sunk 0.1 |
| block face | 0.39 x 0.19 m, 0.01 joint | from memory | 0.36 x 0.3 patterns |
| car gate | 2.7 to 5.4 m wide, 1.0 to 1.2 high | from memory | gap 2.8, gate 1.25 |
| gate post | 0.4 square, 1.4 to 1.6 high | by eye | 0.38 x 1.5: right |

Since a deadly collapse in 2018 many tall walls have been cut down to three or four courses with a light fence on top (from memory); this fits `low-block-with-rail`.

## Colours
| part | hex as photographed |
|---|---|
| block, middling | `#848176` `#6f6a61` `#554a3e` |
| stained | `#332e28` `#332f2b` |
| poured concrete | `#66655f` `#58554f` |
| pierced block, sun | `#88867a` |
| plaster, sun | `#fdeec3`, shade `#867666` |
| red gate | `#6d1d0f` on a dull day |

**To start from:** new block `#a8a49a`, usual `#8c877c`, old `#6b665c`; joints `#5a564e`; stain `#4a4640`; plaster `#e4d8bd`; gates aluminium `#b9bbb8`, bronze `#4a4038`; red gate `#b03a24` very rarely. Moss at the foot `#5a5f3c`; the autumn recolouring leaves all of these alone.

## Joints
| where | what happens |
|---|---|
| wall to pavement | a kerb or drain edge, a 0.1 to 0.2 m strip of dirt with weeds |
| wall to neighbour's wall | two walls side by side with a thin gap, different heights |
| wall to gate post | post 0.1 proud, 0.2 higher |
| car space to pavement | pavement slab dips; two small iron ramps or a sloped concrete lip |
| wall on a slope | level courses, the top steps down 0.2 or 0.4 at a time |

## Kinds (`hash(ch('townWall'), t.i0, side)`)
1. **Plain block, stained** 35 %. 2. **Three or four courses and a bar fence** 20 %. 3. **Rough or ribbed block** 10 %. 4. **Plaster, small tiled cap** 10 % (all of them in an old capital, as now). 5. **Hedge on two courses** 10 % (item 40's plants). 6. **Pierced blocks** 5 %. 7. **No wall, open yard** 10 % (modern houses, half of them).
Gate: folding lattice 40 %, sliding 15 %, bar gate for people only 25 %, none 20 %.

## Driver's view
The wall face is 6.85 m from the centre line, 4.6 m from the car in the near lane: **the nearest big surface in town, and long.** At 10 m ahead 1.25 m is 80 px, a course 12 px; at 30 m 4 px, at 60 m 2 px. So: joints modelled or drawn to about 25 m, then only the cap line, the stain and the changes of height. At speed the verticals (posts, gaps, props, changes) give the rhythm.

## Wet, snow, night, seasons
Rain: blocks soak dark from the top and foot, the middle stays lighter; caps shine. Snow: a neat 0.1 to 0.2 m loaf on the cap, and a dirty pile against the foot from the road. Night: headlights rake along it, joints throw small shadows; warm patch at the gate lamp. Autumn: leaves in the corner, creeper red.

## Today (world.js, `wallRun` in `townPlot`)
**Works:** the line, no gaps between plots, cap, gate posts, nameplate, postbox, low kerbs between konbini. **Wrong:** the brief. In an old capital plaster and dark cap: right idea, keep.

## Must not change
The wall line (`TOWN_WALL`, 2.35 m past the lane edge) and `sideWall`'s rule of who builds the shared wall: the car's collision and the pavement depend on them. `tr()` for the gate's place must still be drawn even if the result is no longer used.

## Build brief, large to small
1. **Put the gap at the carport**: car gap 2.8 m in front of `carSide`, a 1.0 m people's gap at the door. 2. Kind and height by plot, 0.8 to 1.6, stepping on slopes. 3. Courses: shallow grooves as thin dark strips, every course, uprights staggered, only on the road side. 4. Stain as darker facets hanging from the cap, longest under joints. 5. Cap 0.05 with a shadow line. 6. Posts at ends. 7. Lattice and bar gates. 8. Pierced blocks flush, with real holes shown dark. 9. Weeds at the foot, a few props on the plot side.
About 250 to 500 triangles a plot. Grooves: 6 strips a run, uprights as one merged row; skip uprights beyond the first two plots if needed.

## Risks
Thin joint strips shimmer at distance: make them 0.02 wide in a colour close to the block's, no ink. A lower wall shows the yard, so the yard must be finished (items 64 to 68). Never leave a gap that looks like a road.

## Questions for the user
1. Shall I treat "car shut in behind the wall" as a bug to fix at once, or with this item? 2. How stained: tidy town or worn town? (I advise worn, about half the walls.) 3. A few plots with no wall at all?

## Not found
A free close photo of a folding gate; sizes of gates are from memory. Night and snow pictures.
Sources: ministry of land (MLIT) block wall check points, read; street views, `credits.txt`.
