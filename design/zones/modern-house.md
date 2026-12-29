# Modern flat-roofed house (upgrade item 66)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28. Street, plot and services as `town-house.md`.

## Built
About one in four: one sloping top with a thin dark edge, way in set back in a second colour, slit windows; or a narrow three-storey with its car under it.

**Identity:** a tall plain block in one dark or one pale colour, a second material set into it at the entrance, few small windows to the street, and a thin black line along the top.
**Not this:** a white villa with a ribbon window and a glass balcony.

**The main finding: hardly any are really flat.** In the housing loan agency's 2023 survey of about 2,600 new houses, flat roofs are 1 %, single slopes 42 %, gables 32 %, stepped 11 %. The "box" look comes from a shallow single slope hidden behind the wall top or facing away from the road.

## References (kept: `refs/modern-house/`, 15 pictures)
About 30 found among some 660 street views, mostly from 2023 to 2026.

| picture | what to take from it |
|---|---|
| `narrow-three-storey-sun` | **the one to build from.** Pale boards above, dark brown below, tiny gable, long narrow strip windows high in the side, boxed balcony over the entrance, light-coloured metal edge |
| `black-on-legs` | all black ribbed metal; upper floors stand on posts over parking; air-con units and bins underneath |
| `grey-narrow-gable`, `dark-narrow-with-grey-box` | the narrow plot type, 4 to 5 m wide, three storeys |
| `cream-box-three-storey`, `flat-box-over-parking`, `cream-flat-with-hedge` | the older truly flat ones, 1970s to 90s: cream paint, black window frames, rust and rain streaks, a pipe down the corner |
| `white-flat-low-services` | flat white annex: meters, heater, pipes, hoods all on the street wall |
| `blue-monopitch` | single slope falling to the back, front wall higher than the side |
| `grey-hip-new`, `new-row-behind-rail`, `beige-panel-tall-windows` | estate houses: grey or beige board pattern, low roofs, several alike in a row, two very tall thin windows |
| `two-tone-services` | cream and dark brown boards, roller shutter over a window, all pipes boxed in cream |
| `brown-entrance`, `black-boards-sun` | dark slatted door with a slim canopy; black-brown boards go warm `#90735a` in low sun |

## What every real one does and ours doesn't (the brief)
1. **Two materials, split by a volume, not a stripe**: the entrance bay or the ground floor is darker or wood-coloured and set in or out by 0.3 to 0.9 m.
2. **Few and small windows to the road**: tall slits 0.4 x 1.8 m, small squares, a high strip. One or two larger ones upstairs. Ours has a strip nearly the full width.
3. **A thin metal edge at the wall top**, 0.1 to 0.15 m, usually black. No plant boxes on the roof.
4. **The top line slopes a little** on most: 1 in 10 to 3 in 10.
5. **Balcony is a solid box** in the wall's colour, sunk into the block. Glass fronts are rare here.
6. **Car space is part of the block** or right beside it, open to the road, often with no wall or gate in front.
7. **Vertical ribs or board lines** are the texture: 0.1 to 0.45 m apart.
8. **It is taller than wide.** Ours is wider than high.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| height, two storeys | about 7 to 8 m | measured range for all two-storey houses, `town-house.md` | 5.85 plus parapet: low |
| height, three storeys | about 9.9 m | measured, few houses | none |
| width, narrow type | 4 to 6 m | by eye | 7 to 9.4 |
| eaves | none, or under 0.2 m on 25 % of all new houses | loan agency survey | none: right |
| wall boards | patterned boards 83 %; coated metal up to 23 % by region | same | plain |
| slit window | 0.3 to 0.45 x 1.6 to 2.0 m | by eye | none |
| open front yard | 5 to 6 m, one or two cars | by eye | wall and gate like every other |

## Colours
| part | hex as photographed |
|---|---|
| black metal, shade | `#16191b` `#121315` |
| grey boards | `#5e5a55` `#595c60` |
| blue-grey | `#707a81` `#535c5f` |
| cream | `#fae3c3` sun, `#726b60` dull |
| brown lower part | `#b29885` sun, `#2a2623` shade |

**To start from:** charcoal `#33363b` (never pure black: our outlines must still show), white `#ecebe6`, warm grey `#a39e94`, greige `#c4b8a4`, blue-grey `#6f7d88`; second material wood `#8a5f3e` or dark brown `#4a3a30`; edge `#24262a`. None is touched by the autumn recolouring.

## Joints
| where | what happens |
|---|---|
| wall to ground | footing only 0.2 to 0.3 showing, then concrete or gravel straight to the wall |
| two materials | meet at an inner corner, never on a flat face |
| wall to roof | metal edge stands 0.03 proud, gutter hidden or at the back |
| entrance | one wide step 0.15 high, slim canopy on a rod, mail post standing free with name and bell |
| yard to pavement | concrete slab with joint lines or gravel strips, no wall |

## Kinds (`hash(ch('modernHouse'), t.i0, side)`)
1. **Single slope, two storeys, two materials** 40 %. 2. **Narrow three storeys, small gable or slope**, balcony over parking 25 %. 3. **Estate house**, grey or beige boards, low hip or gable, slit windows 20 %. 4. **Old flat concrete box**, cream, streaked, outside stair or rooftop railing 15 %.

## Driver's view
At 20 m: 250 px high, a slit window 13 x 58 px, board lines at 0.45 m 14 px (fine), at 60 m 5 px (drop them). What reads: one big calm plane of colour, the dark entrance bay, the black top line. **It is the quiet house between two busy ones; do not decorate it.**

## Wet, snow, night
Rain: concrete yard goes dark and mirrors the lamp; streaks below sills on the old boxes. Snow: only a thin cap line, the yard white with wheel tracks. Night: a down-light over the entrance and a lit slit window; in white houses a warm wash on the wood panel. Ours lights the whole strip.

## How others simplify it
From memory: recent anime streets use this house as the blank dark shape in the row. Two tones and three windows are enough.

## Today (world.js, `style === 'modern'`, 30 % of two-storey houses)
**Works:** colours, wood slats, black frames, no eaves. **Wrong:** the brief; the full-width strip window, the glass balcony, the plant box on the roof, and the old block wall with a sliding gate in front.

## Must not change
As item 64: `tr()` order, plot lines, 2.8 m. Three storeys raise the plot's height: check that nothing (wires, poles, the expressway) assumes 7 m.

## Build brief, large to small
1. Main block 6 to 7.5 wide, 7.0 to 7.8 high, top sloping 0.6 to 1.0 m front to back. 2. Entrance bay in the second material, set in 0.6. 3. Metal edge. 4. Windows by kind: two slits, one square, one 1.65 m wide. 5. Solid balcony sunk in. 6. Open yard: slab with joints, mail post, one small tree; **no front wall** on half of them (see `block-walls.md`). 7. Vertical ribs as thin raised strips on the dark ones. 8. Old box: streaks as darker facets, pipe, rooftop rail.
About 350 to 600 triangles: cheaper than today's.

## Risks
Large flat walls look unfinished in cel shading: the second material and the shadow of the recess must be strong. Charcoal beside dark tile roofs can merge at dusk: keep the pale ones at half. No front wall changes what the car can hit: keep the collision line as it is.

## Questions for the user
1. Truly flat, or mostly shallow single slopes as in real streets? (I advise slopes, with the old cream box as the flat one.) 2. A few narrow three-storey houses in town? 3. May modern houses do without the block wall?

## Not found
A free night photo; a section with sizes; snow. Window sizes are by eye.
Sources: as `town-house.md`; `credits.txt`.
