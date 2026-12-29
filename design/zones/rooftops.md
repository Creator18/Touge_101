# Rooftop clutter (upgrade item 74)

Built 2026-12-28 (`src/world/city.js`, world.js). Researched 2026-12-28. Buildings: `shop-buildings.md`, `towers.md`. Boards: `shop-signs.md`.

## Built
Stair hut, tank on legs or on the hut, rail, masts, rows of units, roof boards with struts, stepped-back top floors, red lamps on the tall ones.

**Identity:** the sky line of a Japanese city is ragged: a stair hut, a tank on legs, a rail, thin masts, a sign frame seen from behind.
**Not this:** a clean slab with a pale cube on it.

## References (kept: `refs/rooftops/`)
About 30 useful pictures. The best view of roofs is from the expressway, which runs at roof level.

| picture | what to take from it |
|---|---|
| `roofs-from-deck` | **the one to build from.** Roofs at eye level: stair hut with sloping top, big square tank house on a tower with rust streaks, pipes over the edge, thin rail, two masts |
| `stair-and-board` | outside steel stair zigzagging down a pink building; roof board on a frame; stepped top floors cut back at a slant |
| `roofs-both-sides` | how much heights differ, and how plain most backs are |
| `roof-masts` | railing all round, thin whips against the sky |
| `sign-tower-rain` | a red letter tower on a roof, and antennas; a novelty figure on the corner |

## What every real one does and ours doesn't (the brief)
1. **There is a hut**: the stair and lift come out on top, a block 2.5 to 3 m high in the wall's own colour, near one edge or the back. The strongest shape, and we have none by name.
2. **The tank stands on top of the hut or on legs**, not on the roof itself.
3. **Things sit in groups**, with empty roof between.
4. **A thin rail** 1.1 m high runs round where people go; a plain raised edge elsewhere.
5. **Masts are the highest thing**: one or two whips, an old aerial.
6. **The outline steps**: the top one or two floors cut back or sloped (sunlight rules).
7. **Backs of boards** show frame and struts.
8. **It is weathered**: rust runs, dark water stains below pipes.

## Sizes
| thing | build | how known |
|---|---|---|
| stair and lift hut | 3 x 4 to 3 x 6, 2.6 to 3.5 high (plus 1.5 with lift gear) | by eye against floors |
| tank, box of panels | panels 1 m square; 2 x 2 x 2 or 2 x 3 x 2 | from memory (makers build in 1 m panels); maker's list not usable |
| tank, round | 1.5 to 2 across, 2 high | by eye |
| legs under it | 1 to 2.5 | by eye |
| outdoor unit, small | 0.8 x 0.3 x 0.6 to 0.8 | from memory |
| outdoor unit, large, in rows | 0.9 to 1.3 x 0.8 x 1.7 | from memory |
| power cabinet | 2 x 1.5 x 2.3 | from memory |
| rail | 1.1 | building rule, from memory |
| mast | 3 to 8, 0.05 to 0.1 thick | by eye |
| roof board | at most two thirds of the building's height, top at 52 m or below | read directly, Tokyo sign guide |

Three searches gave rules for keeping tanks clean but no sizes.

## Colours
Pink-buff stucco `#89776d` `#817066` `#675446`; grey hut `#484742` `#343a36`; rust `#857868`, streaks `#6e4a34` (by eye); tank cream `#cfcab8`, tank blue-grey `#8fa0a8` (by eye); roof floor green or grey `#6f7a70` (by eye), seen only from above; masts `#5a5f62` or red and white on tall ones.

## How it meets the building
Hut: straight up from the wall below, no gap. Units on small blocks or steel rails 0.15 to 0.3 high. Masts strapped to the hut. Raised edge 0.3 to 0.6 with a metal cap, darker line under it. Nothing hangs over the street.

## Kinds of roof
1. **Flats**: hut, tank on it, rail, aerials. 2. **Offices**: row of big units behind a louvred screen. 3. **Small shop**: rail, one unit, drying poles, plants. 4. **Sign roof**: board, struts. 5. **Tall tower**: flat screen wall, window-cleaning crane, red lamp.

## Driver's view
From the street, roofs within 40 m are out of the picture or hidden by the building's edge: only things **within 1.5 m of the front edge or higher than 2.5 m** are ever seen. Farther along the road, at 100 m, a 3 m hut is 19 px, a 2 m tank 13, a rail 1.1 m 7 px high but its bars under 1 px, a mast 0.1 m less than 1 px. So: outlines against the sky, 100 to 300 m off, of huts, tanks, boards; masts thickened to 0.15 and few.

## Night, seasons, weather
Night: red lamps on the tallest (slow, soft), boards lit, one lit stair window. Dusk is best: black cut-outs. Rain: nothing special. Snow: white tops on everything, a good look for huts and tanks. Smoke or steam from one unit on cold mornings.

## Today (`world.js`, `townPlot` tower type; fill-in rows; far blocks)
Street buildings: raised edge 0.5, one box 1.6 x 1.4 x 1.6 "tank or plant room", one air-con box, a roof board on 45 %. Fill-in: board on 55 %, else one box. Far blocks: board on 30 %. The same three boxes on every roof, 1.5 m high, set in the middle: **mostly invisible from the road.** **Works:** boards near the front edge. 

## Must not change
`tr()` and `fr()` order; the box positions use three draws. Board height limits. Shadows: roofs of front buildings throw onto the street, so a big tank changes the light there slightly.

## Build brief
1. Hut on every building of four floors or more, 60 % at the front or side edge so it is seen. 2. Tank on hut or legs (round or panelled). 3. Cut-back top floors on 30 %. 4. Rail as a low see-through band beyond 40 m, bars only near. 5. Row of units behind a screen. 6. Masts, one or two. 7. Boards with frame, struts and a dark back. 8. Outside stair on a side wall (shared with item 72). 9. Stains as a darker facet under pipes.
As shared instanced shapes: about 150 to 300 triangles a roof, half of that on far ones.

## Risks
Masts and rails shimmer: that is the main one. Ink on many small boxes turns the skyline to scribble: outline only huts, tanks and boards. Do not spend triangles on things behind the edge.

## Questions for the user
1. Red lamps on tall towers at night: yes? 2. A novelty figure on one roof in a long while (invented, e.g. a giant tyre or bowl)?

## Not found, and thin places
No free close picture of a roof from above; equipment sizes are from memory or by eye. Thinnest item but one of this group.
Sources: `refs/rooftops/credits.txt`; Tokyo sign guide as in `shop-signs.md`.
