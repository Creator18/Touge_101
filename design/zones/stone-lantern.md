# Stone lanterns (upgrade item 57)

Built 2026-12-28 (`src/world/shrine.js`, world.js). Researched 2026-12-28. Where they stand: `hillside-shrine.md`, `wayside-shrine.md`, `oldcap.md`, the house gardens (`garden-wall.md`).

## Built
Four lantern shapes with hollow fire boxes, lit every night; used at shrines, the old capital and house gardens.

**Identity:** a heavy stone hat on a hollow box you can see through, held up by a thin neck on a wide foot, green where the rain sits.
**Not this:** a grey chess piece: thin roof, solid box, no foot.

## References (kept: `refs/stone-lantern/`)
About 25 to 30 lantern pictures looked at, plus 3 plates of drawings with some twenty kinds.

| picture | what to take from it |
|---|---|
| `kasuga-close` (1908) | **the one to build from.** Six-sided roof with thick scrolls curling up at each corner, onion ball on a collar, box with a round opening in one face, wide platform with a moulded edge, plain round shaft, heavy stepped foot worn blunt |
| `miyajima-pair` (1908) | the other outline: shaft flares out to the ground like a tree foot, box is four corner posts with sky showing through, roof low and wide |
| `woman-scale` (1908) | about as tall as a woman, square-headed, on a mound of rough stones under a pine; a branch hangs over it |
| `shiba-row` (about 1896) | a row on one shared stepped stone kerb, nearly touching, taller than the man; the row is what you see, not the lantern |
| `conder-plate5` to `7` (1893) | the kinds, drawn: standard, legged "snow-viewing", buried shaft, tall-hatted, stacked rough stones |
| `morse-tokyo`, `morse-shirako` (1885) | garden ones among rocks and shrubs |

## What every real one does and ours doesn't (the brief)
1. **The roof is the widest and heaviest part**, thick at the edge, corners turned up. Ours are plain cones.
2. **The box is hollow.** Two or more faces are open and you see through it. Ours are solid.
3. **Three widths**: wide foot, thin shaft, wide platform under the box. The garden and hillside ones have no platform worth the name.
4. **The foot is in two steps and sinks into moss.**
5. **It leans on company**: a rock, a fern, a branch; in shrines, a pair or a row. Never alone on bare ground.
6. **Stone is two tones**: pale on upper faces, green-black in the joints and on the foot.

## Sizes
| thing | real | ours |
|---|---|---|
| shrine lantern, whole | sold as 6, 7 and 8 shaku: 1.8, 2.1, 2.4 m | lay-by 2.34; hillside 1.8 |
| one antique | 2.45 m high, 0.71 m at its widest | roof 1.2 m across: too wide for its height, or right for a heavier kind |
| garden, standing | about 1.0 to 1.6 m | 1.6 |
| legged snow kind | about 0.6 to 0.9 m high, roof as wide as it is high (by eye, from the plates) | none |
| big votive ones | 3 to 6 m on stepped bases | none, and not needed |
| shares of the height | foot 15 %, shaft 38 %, platform 9 %, box 15 %, roof 13 %, ball 10 % (measured by eye off the plates) | |

Shop and dealer sizes come from search summaries, not from the pages.

## Colours
| part | hex |
|---|---|
| clean granite, sun | `#e0ddd6`, shade `#8b877c` |
| old stone with lichen | `#b5aea6` `#7d7c84` `#55535e` |
| mossy foot | `#4c4b47` `#363a2b` `#2b2d22` |
| lit box | keep the game's lantern glow |

**To start from:** top planes `#aaa69a`, sides `#8a867c`, under the roof `#55534f`, moss `#46502f` on roof tops and foot.

## Joints
Foot to ground: sunk 0.05 m, three or four moss lumps or flat stones round it. Shrine: on a square slab. Row: one shared kerb. Garden: beside the stepping stones, a rock 0.3 to 0.5 m against it, off the straight line of the path.

## Kinds (outline first)
1. **Standard** (six-sided, round shaft with a ring): shrines. 2. **Flared shaft, open box**: shore and lay-by. 3. **Square, plain**: the hillside shrine, older and thinner. 4. **Snow-viewing**: wide mushroom hat on three or four bowed legs: house gardens and beside the bath. Optional 5. **Rough stones piled**: farmhouses.

## Driver's view
1.9 m is 21 px at 60 m, 41 at 30, 82 at 15; the box 5, 10 and 20 px. So: hat, gap, foot. Corner scrolls read only when parked. At night the box is a warm point long before the stone is seen, which is the best thing about them.

## Wet, snow, night
Rain darkens the shaft first at its foot; moss goes bright. Snow: a cap 0.12 to 0.2 m thick, rounded, wider than the ball; the best snow prop in the game for its size. Night: glow in the box and a dim patch on platform and foot.

## How others simplify it
From memory, in prints the lantern is one flat grey outline with the box left light. For us: six flat facets, two stone tones, one moss tone.

## Today (world.js): four separate builders
| where | state |
|---|---|
| lay-by shrine | six-sided, lit, 2.34 m: **the best**; box square and solid |
| old capital, `stoneLantern()` | copy of it, lit |
| hillside shrine | four-sided, **never lit** |
| house garden | three boxes and a small cone, never lit |

## Must not change
Positions, and the house's own `hr()` draws (one decides if there is a lantern). Shrine and lay-by lanterns use no random draws. England has its own lamps.

## Build brief
1. **One shared builder** `stoneLantern(kind, h)` for all four places, cached geometry per kind. 2. Roof: six-sided, two slopes (steep top, flat skirt), edge 0.06 to 0.08 thick, corners raised. 3. Box: six thin posts and a cap, open on two opposite faces; glow piece inside. 4. Platform and foot in two steps; ring on the shaft. 5. Moss tone by face direction. 6. Kind by place; rock and moss at the foot. 7. Light the hillside and garden ones (`hash(ch('lanternLit'), i)` for gardens).
About 220 to 300 triangles each.

## Risks
Thin box posts flicker past 40 m: posts at least 0.07, or close the box beyond that. Ink: six sides with every ring outlined goes black; keep outlines to roof, platform, foot. The glow must not poke through the posts.

## Questions for the user
1. Light the hillside shrine's lanterns every night? 2. A longer row (six to ten) at some shrines, or always a pair?

## Not found
A dimensioned drawing of a lantern; prices and sizes were read only in search summaries.
Sources: J. Conder, *Landscape Gardening in Japan* (1893), and E. S. Morse, *Japanese Homes* (1885), both on archive.org; Library of Congress items in `credits.txt`.
