# The Riviera's sea front (R0b)

**In one line:** a level boulevard between a row of pale grand hotels and a broad dusty-red walk: palms and white globe lamps in a planted strip,
one white tube rail on a low wall, blue benches, and below it a grey pebble beach with a dark wet edge and bright blue water.

It is the shore road where it meets the Riviera (before: a bare walk, tan sand, a lawn). Photos: `refs/sea-front/*.txt` (Commons lists; the
pictures stay out of the repo). Looked at: the beaches and promenade of Nice, the Croisette at Cannes, Menton, Juan-les-Pins, Sanremo, date palms
of the coast. Names in the game are made up.

## What every real one does (and ours didn't)
1. **Three bands** side by side: planted strip by the kerb, plain walk, low wall. The palms are in the strip, never on the walk.
2. **The walk is dusty red-brown** (tarmac, not flagstones), faded pink in sun, with straight joints and a few patches.
3. **The rail is one white tube** at sitting height on the wall's inner edge, held by quarter-round stays. Not a fence.
4. **Below it the wall leans out**: a smooth rounded coping, then pale stones laid at a slope down to the pebbles.
5. **The beach is one grey**, level, then one ridge, then a dark wet band along the water. No sand, no groynes of wood.
6. **Date palms are thick**: a stem near a metre across, a round head of 40 and more fronds. Fan palms between them are thin and taller.
7. **The hotels stand in a line** and make a wall 6 to 8 floors high; their long front has a pavilion at each end under a dome, and small dark balconies floor
   on floor. A terrace with a stone balustrade is between them and the pavement. Between the palaces: plain shuttered blocks, and 1960s ones
   that are all long white balconies with awnings.
8. **Colour is sparing**: everything pale; blue benches, pink flower beds, awnings and beach shades are the accents.

## Scale
| what | real | in the game | from |
|---|---|---|---|
| grand hotel | about 32 m high, ground floor + 7 | 72 m long, 28 m to the cornice, domes to 38 m | [PSS](https://www.pss-archi.eu/immeubles/FR-06088-3976.html) |
| another | 7 floors, 150 m front | | [Structurae](https://structurae.net/structures/carlton-hotel) |
| date palm | 10-20 m, crown 6-9 m, stem 0.6-1.2 m | 9-13 m, crown 8 m | [LLIFLE](https://llifle.com/Encyclopedia/PALMS_AND_CYCADS/Family/Arecaceae/24938/Phoenix_canariensis) |
| fan palm | commonly 12-15 m, stem about 0.3 m | 12-16 m | [University of Florida](https://hort.ifas.ufl.edu/database/documents/pdf/tree_fact_sheets/WASROBA.pdf) |
| rail | about 0.75 m over the walk | same | people in `bea-3`, `bea-2` |
| lamp | about 7 m, three globes | 6.6 m | `bea-6` |
| wall over the pebbles | 2.5-3.5 m | about 1.8 m (the road is only 3 m above the sea) | `bea-4` |
| walk | far wider, 20 m or so | strip 2.1 m, walk 6 m | `bea-6` |

(Sizes from the web are from search summaries; the pages were not opened. The rest is measured against people and cars in the photos.)

## Colours (sampled at dusk, then lifted to cel daylight)
Walk `#726264` `#d4b6b9` → `#b98a80 #b1827a #c2958a` (moved, see As built). Pebbles `#8b8c8b #757676` → `#b9bbb8 #adb0ae #c6c7c2`, wet `#6e7576`. Slope stones `#d8c8ae`.
Hotels `#d2ba95` (stone), white, cream, a little ochre and pink; roofs and domes slate blue `#5d7186`, one dome rose. Rail and lamps white. Benches `#2f6fb5`.

## Not here
Flagstones, brick edges, huts, timber groynes, flint, lawns down to the road, crowds, real hotel names, the 7 km of it.

## As built (31 December 2026)
`src/world/seafront.js` lays it out (ground, water, lots, walk, lamps, trees, what a wheel feels); `src/world/frontworks.js` builds on it; two new palms in `trees.js` (`datepalm`, `fanpalm`).
- Sea side: kerb, a watered strip with palms every 14 m (date and fan in turn) and flower beds, a rose walk, a low wall, the white one-tube rail, a slope of setts, grey pebbles, a dark wet strip. On it: lamps every 28 m, blue benches and chairs, a white pergola every 320 m, and every 192 m a beach club (steps, hut, 13 shades in one colour, put away in winter).
- Across the road: 96 m at a time. Every fourth is a grand hotel (72 m, two domed pavilions, slate or rose; one of six invented names, lit at night); between them shuttered blocks over shops, balconied blocks of the sixties, villas, gardens.
- Colours moved from the sheet: the season shader takes a pink with much blue in it for cherry blossom (green from summer on), so the walk is `#b98a7c`, the rose dome `#d98c7c`. Facades are near white in the code: the toon ramp darkens them.
- Lawns and beds are a mesh of their own (`everMat`), green all the year; as plain ground they went orange in autumn.
- The road runs low here: what has an anchor goes up as one piece, by the ground at its anchor (`front.shift`), not by `drop()`. With `drop()` the beach huts came out 15 times too tall.

Checked: 18 older roads the same; no holes or cracks in the places tested (m 4290-4990 and 5250-5950 of seed 3), nothing solid over the road on 8 roads; no building in another, no tree in a building; summer, autumn, winter, evening and night looked at; live auto drive to 178 km/h, 17 ms typical, 25 ms at the 99th percentile, no frame over 50 ms once under way (the first time past, ten).
Known: a palace is 12k triangles. The hill behind is bare but for pines: villas on it belong with R2. The country stays closed.
