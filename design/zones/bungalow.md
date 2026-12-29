# Single-storey bungalow, hiraya (upgrade item 65)

Built 2026-12-28 (`src/world/town.js`, world.js). Researched 2026-12-28. Same street, plot and roof builder as `town-house.md`; only what differs is here.

## Built
About one in six: low eaves, tall roof (tiles, or red or blue metal), glazed veranda behind thin posts.

**Identity:** a wide roof you look almost straight across at, hardly any wall under it, and a wall or hedge hiding the rest.
**Not this:** the bottom half of a two-storey house with a small lid.

## References (kept: `refs/bungalow/`, 7 pictures)
**Photos were thin.** One-storey houses are about 8 % of the stock and hide behind walls; I found about 12 in some 660 street views and kept 7. The new 2020s kind, with a big single-slope roof, I did not find at all under a free licence.

| picture | what to take from it |
|---|---|
| `tiled-bungalow-corner` | **the one to build from.** Long low tiled roof with its end gable, then a second narrower roof under the eave over a porch of thin white posts, blue shutters, block wall as high as the window heads |
| `old-low-house-beside-tall` | same height as the shed next to it; a three-storey neighbour makes it look small |
| `red-metal-roof-bungalow`, `red-roof-behind-shrubs` | the cheap 1960s to 70s kind: cream walls, low red metal roof with ribs, gable to the road |
| `ochre-low-house` | very steep view: heavy tiled roof, ochre plaster, dark slatted door, gravel and round shrubs at the foot |
| `small-annex-and-house` | tiny one-room annex with a white metal roof beside a normal house |
| `low-shop-parapet` | one-storey shop with a tall blank metal front, air-con at the side |

## What every real one does and ours doesn't (the brief)
1. **The roof is as tall as the wall**, or taller. Wall seen above the block wall: about 1 m. Ours has 2.75 m of wall and 1.0 to 1.3 m of roof.
2. **It is wide or deep, not small**: the same floor area on one level needs about 9 to 12 m of front. Ours is 7 to 9.4 m, the two-storey house's footprint.
3. **The roof breaks**: main roof, lower roof over the veranda, a wing at right angles.
4. **The veranda is in the roof's shade**; you see a dark band with thin light posts.
5. **Wall height drops**: window heads at 2 m, eaves at about 2.5 m. Ours has eaves at 3.1 m.
6. **The yard shows**: a pine, a persimmon, a drying rack, because the house leaves the sky open.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| height | middle 4.1 to 5.7 m by area, range 3.8 to 7.3 | **measured**: 48 houses, Utsunomiya 3D city data | 4.1 to 4.4 |
| share in town | about 8 % | same | 20 % |
| eaves above ground | 2.4 to 2.8 m | by eye | 3.1 |
| roof rise | 1.4 to 2.2 m on an 8 m deep house | by eye, 20 to 27 degrees | 1.0 to 1.3 |
| eaves overhang | 0.6 to 0.9 m, old ones | by eye | 0.55 |
| porch posts | 0.1 m, every 1.8 m | by eye | 0.1ish, on the deck |
| glazed sliders | 1.65 to 1.75 wide, 1.8 to 2.0 high | from memory | 1.75 x 2.05: right |

## Colours
Tiles `#6e6e71` lit, `#212021` shade; red metal roof as photographed `#4d3f3b` with a `#bbaaa8` shine (dull day), start from `#9a3f33`, faded one `#a85e50`; cream wall `#7e796c` dull, start from `#d9d0bb`; ochre plaster `#b89f73` `#857151`; porch posts `#e4e2da`; shutters blue `#3f6fa8`. The autumn recolouring leaves all of these alone.

## Joints
As item 64, plus: veranda edge 0.35 to 0.45 above ground with a dark gap under it and one stone to step on; porch roof runs into the main roof's eave with a gutter between; ribbed metal roof ends in a folded edge, no thickness of tile.

## Kinds (`hash(ch('hiraya'), t.i0, side)`)
1. **Tiled, veranda and lower roof**, 45 %. 2. **Red or blue-grey ribbed metal roof, gable to the road**, 30 %. 3. **L-shape with a wing**, 15 %. 4. **New hiraya**: one single-slope roof, dark boards, wood-coloured entrance recess, 10 % (from memory, no photo).

## Driver's view
4.6 m high at 20 m: 150 px. The camera at 2.2 m looks just under the eave, so the roof's slope is seen very flat: **its edge, ridge and gable carry the picture, not its surface.** Its use on the street is the gap it leaves: hills and sky show over it between taller houses. That is a reason to keep more than the true 8 %.

## Wet, snow, night
Snow makes it: a thick white slab with only a dark strip and one lit slider below. Metal roofs shed snow in heaps at the eave. Night: glazed sliders with curtains glow wide and low, partly hidden by the wall; the best warm light in the street.

## Today (world.js, `townPlot`, `style === 'bungalow'`)
**Works:** sliders, deck with a porch roof, lit glass. **Wrong:** the brief: too tall in the wall, too flat in the roof, too narrow. The porch roof is a flat slate-blue slab.

## Must not change
As item 64. `floors`, `hw`, `hd` are `tr()` draws: scale the results, don't add draws. Width can only grow into the space `lo` to `hi` leaves; on tight plots deepen to 8.5 m instead.

## Build brief, large to small
1. Eaves at 2.6 m, base 0.4. 2. Roof rise 1.6 to 2.0, overhang 0.8, from item 59's builder; ribbed metal version: raised ribs every 0.45 m, no tile edge. 3. Lower porch roof sloping, on five posts. 4. Wing on some. 5. Dark recess behind the posts; sliders set back 0.9. 6. Step stone, drying rack with washing. 7. Garden pine by default (item 40's shrubs).
About 700 to 1000 triangles.

## Risks
With the wall at 1.25 m and eaves at 2.6, only 1.3 m of house front shows: don't spend detail below 1.2 m. Steep roof ends may pass the plot's side line: check 0.75 m.

## Questions for the user
1. True share is about one house in twelve; ours is one in five. Keep one in five for the open sky? (I advise about one in six.) 2. Red metal roofs: welcome as an accent?

## Not found
A free photo of a new hiraya, of one in snow, of one at night. No official figure for eave height.
Sources: as `town-house.md`; `credits.txt`.
