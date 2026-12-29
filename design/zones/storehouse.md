# Storehouse (kura) and firewood stacks (upgrade item 61)

Built 2026-12-28 (`src/world/house.js`, world.js). Researched 2026-12-28. The house beside them: `tiled-house.md`.

## Built
Taller white store with netted skirt, shutters, small door roof (one in six black); firewood with split ends in two ages and a chopping block.

**Identity, kura:** a thick white tower of a shed, almost no openings, a cap too heavy for it, a dark patterned skirt.
**Identity, firewood:** a wall of pale round and split ends, tidy but not straight, in the shade of an eave.
**Not this:** a white box with three stripes; a brown box with a lid.

## References (kept: `refs/storehouse/`)
| picture | what to take from it |
|---|---|
| `morse-group` (1885) | **the one to build from.** Several together, tall and narrow, tiny high windows, heavy ridges, small roofs over the doors |
| `morse-doorway` | the door: thick shutters with stepped edges, like a safe, standing open |
| `morse-square-tiles` | the skirt: square tiles set on the diagonal, raised white joints |
| `morse-roof-frame` | the roof timbers, close together over thick walls |
| `black-kura` (Kanazawa) | the other colour: black plaster over reddish stone, two tiled roofs, a row of white rafter ends under the eave, grey-blue tiles with white ridge lines |
| Kanazawa Castle storehouse (non-commercial licence, words only) | white wall, wide low gable, small barred windows with little hoods, stone base, door under a lean-to |

**Firewood: no usable photo was found**, after three searches. It is described from text and memory only.

## What real ones do and ours doesn't (the brief)
Kura: 1. **Two storeys and taller than wide.** 2. **The skirt is a diamond net of white lines**, not horizontal stripes. 3. **Window: tiny, high, deep, with thick open shutters**, in the gable. 4. **The door has its own little roof** and stepped shutters. 5. **The wall top swells out under the eave** in one or two steps. 6. **Walls are thick**: every opening shows it. 7. Rain stains, a patch of fallen plaster showing mud.
Firewood: 1. **You see the ends.** 2. The top line is uneven. 3. The two ends of a stack are laid crosswise, log-cabin style, to hold it. 4. It is off the ground on two poles, with a board or tin sheet and stones on top. 5. One half is new and pale, the other grey.

## Sizes
| thing | real | ours |
|---|---|---|
| kura wall | 0.45 to 0.6 m thick or more (Morse) | not shown |
| height to eave | about 4 to 5 m (by eye) | 3.2 |
| plan | small ones about 3.6 x 5.4 (from memory) | 2.8 x 3.4 |
| ridge | 0.9 to 1.2 m high on large ones (Morse) | 0.2 |
| square tile | about 0.3 (by eye) | stripes 0.27 apart |
| firewood length | about 0.4 m (from memory) | 0.6 deep box |
| drying time | six months to two years (search summary) | so several ages stand side by side |

## Colours
White wall `#d8d9dd` `#acafb6`; roof `#75716e` `#504c49` `#3b3a38`; stone `#8c8e89` `#504c43`. **To start from:** wall `#e2dfd6`, foot stains `#b9b4a6`, skirt `#33363b` with lines `#d8d4ca`, black kind `#2c2b2c`; mud patch `#a5834f`. Firewood, by eye: new ends `#cfa76f`, old ends `#8f8272`, gaps `#2a2018`, bark `#5a4634`.

## Joints
Kura stands on a stone base 0.3 to 0.5 m, one stone step at the door, gravel round it, 1 m from the house. Firewood: under the eave, 0.1 m off the wall, bottom poles on stones, chips on the ground, a chopping block.

## Kinds
Kura: white with diamond skirt; white with board casing below (snow country, Morse's hooks); black (towns). Firewood: against the house; free-standing between two posts with a tin lid; round logs near a shed.

## Driver's view
Kura 5.5 m to the ridge: 60 px at 60 m. White against trees: the brightest thing on the plot, so its outline must be good. Diamond net of 0.3 m tiles: 3 px at 60 m, 6 at 30: draw diamonds at 0.45. Log ends 0.12 m are 1.3 px at 60 m, 2.6 at 30: at that range a warm speckle; do ends only on the nearest rows, larger than life (0.16).

## Weather, night
Rain: grey streaks under the eaves. Snow: thick slab on the roof, the wall bluish beside it, firewood lid white with the ends still warm. Night: kura faintly pale, no light. Firewood glows if a window is near.

## Simplified
From memory. Prints: white shape, black skirt, one black dot of a window. Firewood: a few ring marks, the rest flat.

## Today (world.js, in `house(h)`)
Kura on up to 35 % of plots without a bath and only where the ground is level; firewood on 55 %. **Works:** the pairing, white against dark, ridge, door. **Wrong:** the brief; all sizes about three quarters of real.

## Must not change
`hr()` order: draws for wood side, wood yes/no, kura yes/no. `kuraSide` steers the cherry tree. The level test (0.9 m). A bigger kura must stay within what is clear: the plot is checked only to 1.3 m past the house, so **test the kura's own corners with `nearest()` as the cherry tree does**.

## Build brief
1. Kura 3.2 x 4.2, eave 4.2, gable roof with thickness, swelling course under it. 2. Skirt with diamond lines (drawn as thin raised bars, or a small texture). 3. Window with two open shutters, door with stepped frame and own roof. 4. Three-layer ridge, end tiles. 5. Stains, patch. 6. Firewood: base poles, a core box in gap colour, 60 to 90 half-buried 6-sided or wedge ends in three tones, crossed ends, board lid. 7. Chopping block.
Kura about 700 triangles, firewood about 700.

## Risks
Diamond lines shimmer: fade beyond 50 m. Log ends inked one by one go black: no ink on them. White wall in full sun may bloom: keep under `#e6e3da`.

## Questions for the user
1. Black kura too, or white only? 2. Bigger kura as proposed, fewer of them?

## Not found
Any openly licensed firewood photo; a measured kura.
Sources: Morse (1885), archive.org; Kanazawa image archive; [be-pal.net on stacking](https://www.be-pal.net/) (search summary).
