# Gritstone tunnel portal (England; upgrade item 35)

Built 2026-12-28 (`src/world/tunnel.js`, `portal` with `masonry`). Researched 2026-12-28.

## Built
- Coursed blocks, a ring of 25 stones with a keystone, band, parapet, coping, a pier each side, wing walls into the bank, soot over the crown, ivy.
  Kinds: `grand`, `named` (raised middle, name cut in the stone), `plain` (no piers). The first and last carry the name on a small red board.
- Each mouth asks `eng()` for itself, so a tunnel between the realms has one of each, and the inside changes over half way.
- **Look at it:** seeds (m) 7 at 4116 (named), 26 at 4058 (plain), 42 at 4522 (grand).

Below is the research as it was written before building.

**Identity:** a heavy, soot-dark stone wall built like a gateway: big wedge stones fanned round a round arch, a thick projecting band over it, a low parapet, a square
pier each side, and stone wing walls stepping down into the bank.
**Not this:** the Japanese concrete portal painted brown, with a blue road sign on it. That is what we have.

## References
About 18 pictures from Geograph looked at, plus descriptions in two county heritage records. Six kept in `refs/gritstone-portal/` (CC BY-SA 2.0, `credits.txt`). Nearly
all are railway tunnels: **England has very few old road tunnels**, so the build borrows the railway look at road size.

| picture | what to take from it |
|---|---|
| `thackley` (West Yorkshire) | **the one to build from.** Rough coursed blocks from honey to black, each its own tone; about two dozen long smooth wedge stones; a pier each side with its own cap; a big rounded cornice right across; low side wall; ferns; bushes over the top |
| `totley` (Grindleford end) | parapet raised in the middle with the name cut in it, square blocks at both ends, wing walls falling at about 40 degrees with pale copings; plants in the joints |
| `rusher` (Peak District) | the plain kind: blocks, smooth pale ring, thin band, three courses of parapet; rock on one side, ivy over the other corner; small red name board |
| `headstone` | flat wide arch, dark; band, parapet; a rock face straight above |
| `mossy-ring` | pale stone ring in a brick wall; every sloping coping green with moss |
| `reigate-night` | a **road** tunnel: gold light in a line down the middle of the vault, shallow blind arches along the walls, flat piers, ivy, black trees |
| Charmouth, Dorset, 1832 (heritage record, text only) | a real **road** tunnel: 5.97 m wide, 5.8 m to the arch top; projecting keystones, rubble above, band, parapet with flat copings running down to the road and ending in short square piers |
| Stodhart, Derbyshire (text only) | coursed rock-faced gritstone, wall curving inward, smooth coping |

## What every real one does and ours doesn't (the brief)
1. **The ring is many stones.** 20 to 25 long wedges, a keystone at the top. Ours has eight giant ones.
2. **The wall is laid in courses**, 0.3 to 0.4 m high, joints broken, tones jumping from block to block.
3. **It has a top**: projecting band, two or three courses of parapet, coping. The band throws the one strong shadow. Ours ends where the hill does.
4. **It has sides**: piers standing out 0.2 to 0.4 m, then wing walls going down.
5. **The name is cut in stone** or on a small cast board. Never a blue sign.
6. **It is black where smoke and rain went**: above the crown, under the band; honey where rain washes it clean.
7. **Things grow on it**: ivy over one corner, ferns in joints, moss on every sloping top.

## Sizes
| part | build | from |
|---|---|---|
| bore | 10.9 m (fixed) | the game; wider than nearly any real one |
| ring | 0.9 m wide, 24 stones of about 0.7 m, standing out 0.08 | pictures: 0.1 to 0.13 of the bore's width |
| keystone | 0.9 wide, 1.15 high, out 0.15 | by eye |
| course | 0.35 m, blocks 0.5 to 1.0 long | by eye |
| band | 0.35 high, out 0.3; 0.9 to 1.2 m over the crown | by eye |
| parapet | 0.9 high; middle block 3.6 x 1.3 | by eye |
| piers | 1.4 wide, out 0.3, own cap | by eye |
| wing walls | from the band's height down to 1.3 m over 8 to 12 m | pictures; ends as the dry stone wall (1.2 to 1.4, `england.md`) |

## Colours (light / middle / dark, sampled)
| part | hex |
|---|---|
| blocks in sun, `thackley` | `#d4ced2` `#a98672` `#472b1d` |
| ring | `#eaded0` `#b7adac` `#898083` |
| cornice | `#c7c6c4` `#828373` `#131210` |
| wing wall | `#635f39` `#2b2b2d` `#0c0c0e` |
| ring with moss, shade | `#b9bab4` `#778497` `#20302d` |
| inside at night, `reigate` | `#f5b90d` `#e1b300` `#d59200` |

House gritstone is `#7a7260`. **To start from:** blocks `#8a7d66` with hash jitter to `#a08a6c` and `#574c3f`, ring `#a39a88`, coping `#8b8778`, soot `#38332c`. The wall must
stay darker than the ring and warmer than the houses' slate.

## Joints
| where | what happens |
|---|---|
| wall to moor | grass and heather hang over the coping; a dry stone wall crosses behind it |
| pier to wing wall | wing wall starts behind the pier, lower than the band |
| wing wall to roadside | falls to the height of the dry stone wall and **becomes** it: one line |
| ring to road | lowest stones stand on a plain plinth block, 0.6 m high |
| mouth to lining | the ring's depth shows (0.6 to 0.8 m), then brick |

## Kinds
By `hash(ch('grit'), tun, end)`: 1. **Grand** (`thackley`): piers, cornice. 2. **Named** (`totley`): raised middle, end blocks, long wing walls. 3. **Plain** (`rusher`): band and parapet
only, rock one side, ivy the other. The two mouths of a tunnel may differ in wings and ivy but share the kind.

## Driver's view
A voussoir is 15 px at 30 m, 7 at 60; a course 8 px at 30, 4 at 60. So the fan of the ring reads from 60 m, courses only from 40. Beyond that the picture is: dark wall,
lighter ring, one shadow line, square top against green. Cut letters 0.35 m high read at about 25 m.

## Wear, wet, snow, night
Wet gritstone goes nearly black and the ring stays lighter: more contrast. Snow lies on copings, cornice and middle block as white lines: beautiful, cheap. Night: the
mouth is gold, the wall a black gateway in front of it; no lamp outside.

## How others simplify it
No print or game example was found for this. My judgement: ring stones all drawn; blocks only in patches of three to six near the ring and the corners; flat tone between.

## Today (world.js 1849 on: `grit`, `pc`)
Same mesh as Japan, recoloured; ring facets alternate two browns; blue box with one line (HOLLINS TUNNEL and four more). Inside: Japanese lining, panels, lamps and kerb; no
fans or cabinets. **Works:** colours near right, invented names, nothing Japanese hung inside. **Wrong:** the seven points.
**A fault to know:** `grit` looks only at the tunnel's first end. A tunnel on the border between realms would get one kind at both mouths. Decide per mouth from
`eng()` at that end; whether such a tunnel can occur was not checked.

## Must not change
Barrier 5.45; `rand()` order (compute new tones with hash, keep the old draws); names; the drift road stays Japan. Nothing Japanese in England and the reverse.
No real place's name.

## Build brief, large to small
1. Wall with its own outline (item 29's builder, own numbers): flat top, middle block, end blocks, piers.
2. Wing walls into the dry stone wall. 3. Ring of 24 stones plus keystone, each a facet with its own tone and a bevel. 4. Band and coping as real, projecting pieces.
5. Block patches, part of the mesh. 6. Soot and wash as vertex tone. 7. Name cut into the middle block: texture on the stone, dark serif capitals, no board; a small red cast board for kind 3.
8. Ivy, ferns, moss. 9. **Inside:** dark brick or stone vault (`#4f463c`), no cream panels, plain stone kerb, one line of gold lamps in the middle (`reigate-night`).
Budget: 1500 to 2500 triangles a mouth.

## Risks
Joints of blocks are the likeliest source of shimmer and black ink: tone, not lines, and no depth steps under 5 cm. Band under-shadow against `HW_D` faces: depth fights. Bore 10.9 m wide
makes railway proportions look squat: let the parapet be taller than life rather than wider. A centre lamp row changes `lightLamps`, which places real lights at the sides.

## Questions for the user
1. Brick or stone inside, with lamps down the middle, instead of the Japanese lining? (Suggested: yes; item 31's builder can take it as a kind.)
2. Name cut in the stone, or on a small red board?

## Not found
Historic England's listings (the site refused; left alone). Measured drawings of any gritstone portal. A photo of an old gritstone **road** tunnel in the north.
Sources: Geograph pages in `credits.txt`; [Dorset record](https://heritage.dorsetcouncil.gov.uk/Designation/DDO10641); Derbyshire Historic Environment Record DDR6800 and DDR8230.
