# Container ship (upgrade item 91)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Length, width and freeboard are in `port.md`.

## Built
Bays of boxes to the ship's sides and behind the house, lashing bridges, a narrow tall house with bridge wings and lit windows, funnel, lifeboats, flared bow, name down the side, ropes and a gangway. Where the quay bends in, the ship is shorter or lies a little off, so ports now nearly always have ships (they often had none). A tug of its own shape. Seen on seeds 21 and 57, by day and at night. Frame 7.7/4.3/4.9 ms against 6.5/3.5/3.4, triangles 626k against 432k.

**Identity:** a dark straight-sided hull like a floating wall, coloured boxes right out to its edges, one narrow white tower near the stern.
**Not this:** a ferry or a tanker. The boxes, not the house, are the mass.

## References (kept: `refs/container-ship/`, 4 pictures)
**Thin.** One very good Japanese aerial photo of a ship at a berth (it can be measured), one of a ship's stern with a tug, one ship under way, and one French street view of a ship behind a truck. **No free side view of a container ship was found**: bow shape and hull markings are from memory.

| picture | what to take from it |
|---|---|
| `ship-at-berth-280m` | **best one:** plan shape, bays, house, gaps, bow deck, colours |
| `stern-and-tug` | square stern, boxes to the very end, a tug pushing at it |
| `ship-under-way` | the long white wake |
| `ship-with-deck-cranes` | masts and yellow deck cranes above a fence: a general cargo ship's look from the road |

## What every real one does and ours doesn't (the brief)
1. **Boxes reach the ship's side.** Eleven bays in front of the house and three behind, on this ship. Ours has a bare strip and stops at 28 % of the length from the middle.
2. **Boxes stand behind the house too.** Ours has none behind.
3. **Lashing bridges:** narrow steel frames between bays, as high as two or three boxes, giving a dark vertical beat.
4. **The house is narrow and tall**, about as long as one bay, full width only at the bridge; the funnel behind it. Ours tapers like a cake.
5. **The hull is a flat wall for most of its length**, then the bow flares sharply; the stern is cut square with a slope under it.
6. **Below the water line red-brown**, with white draught marks; ours has the line.
7. **Name on the bow and stern, line's mark on the side**, very large.
8. **Bow deck** open and green or red-brown: winches, a mast, a solid shield before the first bay. Ours has the shield.
9. **Mooring ropes**: bow and stern, 4 to 6 each, to big bollards. A gangway stair hangs down the side.
10. **Colours in runs:** magenta and red-brown rule this ship.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| length, beam | about 280 x 35 m | measured on aerial photo | 150 to 230 x 26 to 32 |
| house from the stern | about a fifth of the length | measured on aerial photo | 18 % |
| rows across, 32 m beam | 13 boxes | from memory (fits 2.44 m boxes) | 11 to 12 |
| bay pitch | about 14 to 15 m | from memory | 13 |
| boxes high on deck | 3 to 7 | from memory | 2 to 6 |
| bridge above water | 35 to 45 m on such a ship | from memory | about 27 |
| tug | 30 to 35 m long, 9 to 10 wide | from memory | 24 x 7 |

Ours is a feeder ship; its size suits the quay. Keep it.

## Colours
| part | hex as photographed |
|---|---|
| boxes, one end | `#b18994` `#806a64` |
| boxes, middle | `#a17d6b` `#80635e` |
| gaps | `#3a3b34` `#272223` |

**To start from:** hull navy `#1f2f4a`, black `#24272b`, red `#7a2a2a`, blue `#2b5f94`; **dark green `#2b4d3c` nearly holds in autumn, `#24555c` is safer**; below water `#8f3a2e`; deck `#7d4436`; lashing frames `#6b6f73`; house `#ecebe5`; box colours as in `container-yard.md`.

## Joints
| where | what happens |
|---|---|
| hull to quay | 1 to 2 m gap with fenders, dark water |
| hatch to box | cover stands 1.5 to 2 m above deck, boxes on it |
| box to rail | outer row stands on posts at the ship's side |
| house to bays | 1 to 2 m gaps, black |
| boot line to water | 0.5 to 3 m shows, more when empty |

## Kinds (`hash(ch('shipLook'), js, st)`)
Fully loaded 40 %, half loaded with stepped bays 40 %, nearly empty with high hull 20 %. House at the stern third 80 %, two ships with own deck cranes 20 %.

## Driver's view
The near side is about 122 m from the road: 1 m is 5.3 px. A 200 m ship is wider than the screen; hull 7.5 m is 40 px, a box end 13 px, the house 145 px high. **The player sees the upper half over the yard's boxes and between crane legs**: house, funnel, box tops, masts. The hull is mostly hidden by the quay: do not spend on it, except bow and stern when seen along the coast.

## Wet, snow, night, seasons
Night: rows of small warm windows in the house, white deck lamps on the lashing bridges, red and white mast lights. Snow on box tops. Needs the lit list (`quay.md`).

## How others simplify it
From memory: long block, colour grid, white tower, red line. The grid's dark gaps carry the scale.

## Today (ports.js `containerShip`)
**Works:** hull shape, red line, house aft, bays, bow shield. **Wrong:** brief 1 to 4, 7, 9.

## Must not change
`r()` order (hull, funnel, tops, columns), the box of B/2 by L/2 + 2, `y1` 34 (**house and boxes must stay below SEA + 34 or the box has to grow; cranes stand above**), clearance under the crane neck: neck at 47 m above the quay.

## Build brief, large to small
1. Bays to the sides and behind the house, colour runs. 2. Lashing frames between bays. 3. House: straight tower with bridge wings, window rows, masts, lifeboat in orange. 4. Funnel with band. 5. Square stern, sharper bow flare, bulb hardly seen. 6. Name (invented, English capitals) and line's mark. 7. Ropes, gangway. 8. Real tug (see `fishing-boats.md`).
Boxes: draw the whole of each run as one block with grooves where the inside cannot be seen. About 5000 a ship, far 600.

## Risks
Boxes cost the most: today a loaded ship can be 200 to 500 boxes at 12 triangles.

## Questions for the user
None. My choice: invented line names shared with the yard.

## Not found
A side view. Sources: aerial photos (Geospatial Information Authority of Japan) and one street view (`refs/container-ship/credits.txt`).
