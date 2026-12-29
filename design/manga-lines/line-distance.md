# Line by distance (upgrade item 124)

Built 2026-12-28 (src/world/ink.js, world.js (stream)). Researched 2026-12-28. Read `lines-overview.md` and `line-weight.md` first.

## Built
width falls with the square root of distance; inner lines end near 150 m, leaves 130, feet 140, outer lines 360, each at its own moment; small edges go first, by their length on the screen; rain, snow and fog pull all of it in. Pieces past 130 m draw only their large outer edges, past 510 m none. Not built: the skyline bonus.

**Identity:** front drawn, middle suggested, back a flat shape.
**Not this:** a far hillside bristling with the same lines as the wall beside the car.

## What was looked at
| source | near | middle | far |
|---|---|---|---|
| *Sand Land* | full outline, dense strokes in shade | same strokes, fewer; ink 11 to 22 % | outline in broken pieces, ink 5 %; then level dashes on empty ground |
| *Emma*, lane | single blades of grass, black at the base | path as streaks | trees as pale tone, **no line** |
| *Saturn Apartments*, field | whole wheat plants | ticks, then bare white | one thin dark hedge line |
| *Mushishi*, wood | trunks hatched round their form | thinner trunks | solid black gap |
| *Uzumaki*, town | every tile on one roof | plain roofs | hills solid black, sea of level lines |
| *Golgo 13* | black vehicles | broken dashes on the hill | far hill tone only |
| *Initial D*, night | rail, road lines | dashes on the wall | black bushes against the sky |
| *Vinland Saga* | figures | bare trees in thin line | tone only |
| *Japan Sinks* | pole and roof solid | block with black windows | tree clumps, then hatched cloud |
| MAEDAX lesson | paving in heavy line, tone in near stones only | thin rock outlines | roof about 1 px, lines lost in steam; far paving as broken arcs |
| Yukinoco, forest | leaves and bark | trunks | a slightly darker plain shape |
| Pencil+ 4 (a renderer made for such lines) | full size | size **and opacity** fall between a start and an end distance, on a curve | set to nothing |

## Rules in numbers
**Width falls more slowly than size.** Real perspective would halve a line at double distance; pens do not. A square root is close to what was seen:

`width = near width × √(20 m ÷ distance)`, full inside 20 m.

| zone | distance | outer line, 720 / 1080 | inner lines | material marks | what is left out |
|---|---|---|---|---|---|
| 1 front | 0 to 25 m | 2.2 / 3.2 | all important, 1.1 / 1.6 | yes, in patches | nothing |
| 2 near | 25 to 60 m | 2.0 to 1.3 / 2.9 to 1.9 | half as many | half | bolts, boards, single tiles, grass blades |
| 3 middle | 60 to 150 m | 1.3 to 0.8 / 1.9 to 1.2 | only main corners, roof line, ridge | few, larger | windows become dark blocks, trees become clumps |
| 4 back | 150 to 350 m | 0.8 falling to 0, broken | none | none | everything but the shape against the sky |
| 5 far | beyond 350 m | none | none | none | flat paler shape; mountains keep one ridge edge by value |

Widths under 1.2 px are drawn at 1.2 px and made fainter (`line-weight.md`).

**What size says.** One metre is 649 ÷ distance px at 720: 26 px at 25 m, 11 at 60 m, 4.3 at 150 m, 1.9 at 350 m. So the test can be by size as well:
- draw an **outer line** only if the thing is over 12 px high;
- draw **inner lines** only if the facet is over 10 px across;
- draw **marks** only if there is room for three of them 4 px apart;
- keep at least **3 px of clear surface between two lines** (4.5 at 1080), or drop the weaker.

**The nearest edge against the sky always wins.** Ridge, tree line, roofs and poles keep their line one zone longer than the same thing against a hill.

**Layers separate by a gap of value, not by line.** Each layer behind is paler (by day) or darker and flatter (at night). Where a near dark tree crosses a far hill, stop the far lines 2 to 4 px short: the white edge taught for figures.

**Fog, steam, snow, heavy rain pull every zone in**: in fog zone 3 starts at about 30 m and nothing is inked beyond 100 m. **Speed does the same for the side strips**: at 200 km/h drop zone 2 marks in the outer quarter of the screen.

## By thing
| thing | last seen with inner lines | becomes a flat shape |
|---|---|---|
| guardrail | 60 m (posts), then two level lines | 200 m |
| cliff and block wall | 120 m, large joints only | 300 m |
| broadleaf or cedar | 50 m clumps | 150 m |
| house | 120 m, roof and eave | 300 m |
| tower block | 250 m, floors as dark bands | 500 m |
| utility pole | outline to 150 m | single 1 px upright to 300 m, then gone |
| wires | 60 m | gone |
| road paint | no line at any distance | paint itself carries |

## What our game does wrong
1. The hull is **the same on the screen at every distance**. At 300 m a 3 m kiosk is 6.5 px high with a line over 2 px on both sides: two thirds ink.
2. Crease lines are 1 px near and far; far houses and stacked walls turn into grey mesh. This is also where shimmer comes from.
3. The only fade is fog, starting at 180 m on a clear day and ending at 2100: far too late for lines.
4. Far hills have no line, which is right, but the jump from fully lined props to unlined hill is sudden.
5. Trees and slopes have no near treatment, so **the front layer is the emptiest and the middle the busiest**: the reverse of every page studied.

## Build brief, large to small
1. **Fade by distance in both existing line materials now**: opacity full to 40 m, to nothing at 200 m (creases) and 350 m (outer). A few lines of shader; the cheapest large gain in this whole section.
2. Width by the square-root rule in the new line.
3. **Three kinds of edge rank** stored at build time: 1 main (corners, eaves, ridge), 2 secondary, 3 detail. Each rank has its own end distance: 350, 120, 45 m. Fade over the last quarter, never switch.
4. Skyline bonus for rank 1.
5. Give each edge its own small random shift of end distance (±15 %), so lines leave one at a time rather than in a ring round the car.
6. Do not build rank 3 edges for objects placed more than 60 m from the road centre; do not draw line batches for chunks past 350 m at all.
7. Fog, snow and rain scale all distances: clear 1, rain 0.75, snow 0.6, fog 0.3.

## Risks
- **Visible fading ring** at speed: 60 m/s crosses zone 2 in half a second. Long fades and the random shift are the answer; test at 215 km/h.
- **Shimmer** should drop with the rule "fainter, never thinner"; a published study of line visibility reaches the same by partial visibility (search summary of Cole and Finkelstein).
- **Losing the road ahead**: rail, kerb and curve signs are how the driver reads the bend. Keep their main lines to 200 m even if a page would not.
- **Frame time**: step 1 costs next to nothing; steps 3 and 6 save edges. Measure with item 127.
- Zone distances are a proposal scaled from pages with no known metres; tune by eye in the game.

## Questions for the user
1. May far buildings lose their lines entirely beyond about 350 m?
2. Should the ridge of far mountains get one thin broken line, or stay only a colour edge (recommended)?
3. Step 1 could be done alone as a quick test. Do that first?

## Sources
Pages and lessons as in `lines-overview.md`; Pencil+ 4 line reduction settings: docs.psoft.co.jp; forest article: tips.clip-studio.com/en-us/articles/6272. Current values read from `world.js`, `outline-effect.js` and `index.html`; the game was not run.
