# Garden walls, hedges' ends, house terraces (upgrade item 63)

Built 2026-12-28 (`src/world/house.js`, world.js). Researched 2026-12-28. **The hedge plants themselves are item 40 (`shrubs.md`)**; here only how hedges start, stop and stand. Other stonework already studied: `stone-bridge.md`, `tunnel-portal.md`. England's dry stone walls are not this item.

## Built
Level yard on leaning stone walls that follow the ground; way in with stones or a small roofed gate, stepping stones; low wall, hedge, half and half, or bamboo. No gap where the drop is over about a metre. The pad in the land no longer fills past the yard.

**Identity:** a house plot carved out of a hillside: a leaning wall of rough stones, a flat place on it, and along the edge something low and tended with one clear way in.
**Not this:** a grey box under the house and a green box in front of the door.

## References (kept: `refs/garden-wall/`)
| picture | what to take from it |
|---|---|
| `channel-straw` | **the one to build the terrace from.** Rounded stones, all sizes, set in rough courses, leaning back, moss in the joints, a flat capping line, a fence of straw mats on top, water at the foot |
| `cobble-mud` | wall two thirds cobbles in many greys and browns, one third ochre plaster, small tiled roof on top |
| `mud-corner` | ochre wall round a corner on a dark stone foot, trees leaning over |
| `gate-front` | low wall with a stone foot and plank-like cap, broken by a gate with its own roof set a little back |
| `hedge-fence` (Edo village) | clipped hedge on a stone edge; it stops at a short bamboo and wood fence, then shrubs |
| `morse-fence-on-stone`, `-board-fence`, `-bamboo-fence`, `-tile-coping`, `-gate` | brush fence on a cobble wall, boards, bamboo, patterned tile tops, light gates |

## What every real one does and ours doesn't (the brief)
1. **The terrace wall is stones, leaning back** 10 to 20 degrees, with plants in it. Ours is a smooth upright box up to several metres high.
2. **It follows the plot, not the house**: the yard is 2 to 3 m wider than the house, with a way up (steps or a ramp).
3. **There is one entrance**, marked: two posts, a stone each side, or a small roofed gate. **Our hedge runs straight across the path with no gap.**
4. **A hedge ends against something**: post, rock, wall end or fence. Never as a cut box in the air.
5. **A hedge stands on something**: a stone edge or low wall.
6. **A wall has three parts**: stone foot, face, cap with a shadow line.
7. **The enclosure changes along its length**: wall by the gate, hedge further on, bamboo at the side.

## Sizes
| thing | real | ours |
|---|---|---|
| farm stone wall | 0.4 to 1.0 high in front; terrace as the hill gives | 0.65 x 0.4: right |
| stones | 0.15 to 0.45 (by eye) | none |
| mud wall | about 1.8 to 2.2 high, foot 0.3 to 1.3 (by eye) | town items |
| hedge | clipped square, about 1.8 high; tall wind hedges 4.5 to 5 (Conder) | 0.75 x 0.7: low, good for view |
| gate | 0.9 to 1.2 wide, 1.5 to 2.1 high (Conder) | gap 1.6, no gate |
| fence posts | 1.8 to 2.4 apart, on stones; boards 0.3 off the ground (Conder) | none |

## Colours
| part | hex |
|---|---|
| cobbles | `#b1afa2` `#8b8378` `#505155`; warm `#d4c8b2` `#a19e99` `#5d5b4e` |
| channel stone | `#aaab9d` `#867d60` `#403a2c` |
| mud plaster | `#dbd1b8` `#848075` `#767266` |
| straw | `#dfc9a0` `#d3b380` `#706a54` |
| cap | `#7c7771` `#363437` |

**To start from:** three stone tones `#9a9488` (today's), `#857c6c`, `#6c6a68`; joints `#3f3c34`; moss `#46502f`.

## Joints
| where | what happens |
|---|---|
| wall foot to slope | ferns, a small ditch, two or three fallen stones |
| wall top to yard | capping stones 0.1 proud, then gravel or moss |
| corner | longer stones laid alternately both ways |
| hedge to wall | hedge 0.05 to 0.1 back from the wall's face, stone edge showing |
| hedge to gate | a post or upright stone 0.1 thicker than the hedge's end, hedge pressed against it |
| yard to road | steps or ramp to the gap in the rail if there is one; otherwise the path turns along the wall |

## Kinds (`hash(ch('gardenKind'), Math.round(h.i))`)
1. **Low stone wall, open top**. 2. **Hedge on a stone edge** between end posts. 3. **Half and half**: wall to the gate, hedge beyond. 4. **Bamboo or board fence on stones** (inns, bath houses). 5. **Straw mats hung on it in winter**.

## Driver's view
The terrace is the largest thing here: on a steep plot 3 to 6 m of wall, 32 to 65 px at 60 m, right at eye level. Its stones (0.35 m) are 4 px at 60 m, 8 at 30. **Terrace first, entrance second, low wall third.** The low wall is often behind the guardrail.

## Weather, night
Wet: stones two tones darker, moss bright, a trickle from one joint. Snow: white line along each cap, hedges one rounded loaf, terrace face dark with white specks. Night: only what the headlights and windows touch; a lamp at the gate.

## How others simplify it
From memory. Prints: wall as a few rounded outlines at the edges, the middle left blank. For us: groups of facets with a clear drawn stone every so often, denser at corners and foot.

## Today (world.js, `house(h)`; the level pad in `section()`)
House base box W + 0.9, D + 0.9 from the floor down to the pad; the land itself is levelled for the plot; front edge at D/2 + 2.6 has 55 % low wall in two halves with a gap, else one hedge box; skipped where the ground varies over 1.2 m. **Works:** level pad, line of the front, wall height, gap. **Wrong:** the brief. The bath's terrace is another plain box.

## Must not change
Levelling (`houseSite`, `HOUSE_FALL` 12 m) and its random draws; the single `hr()` draw for wall or hedge, and `tone()` in the hedge (a chunk `rand()` draw: **keep calling it once in the same place**). The plot is checked clear of the rail only to 2.8 m in front and 1.3 m to the sides, limit + 0.8: nothing further out. Paths and gates must not suggest a gap in a real guardrail.

## Build brief, large to small
1. **Terrace skirt**: where the pad's edge stands more than 0.5 m over the natural land, a leaning stone face with a cap, one stone-face builder to share with the bath's terrace, foot sunk 0.4. 2. Steps at the entrance, 1 m wide. 3. House's own base reduced to edging stones (item 59). 4. Entrance: gap 1.4, two end stones or posts, small roofed gate on one in five. 5. Low wall in stones, uneven top. 6. Hedge from item 40 cut in two at the path, on edging, against end posts. 7. Side fence in bamboo for bath houses. 8. Ferns, moss, fallen stones.
Terrace 600 to 1500 triangles by size, the rest about 500.

## Risks
Terrace face against sloping land can leave gaps or be buried: sample the land every metre along it. Stones flush with the land fight: sink them. Joints as ink lines at 60 m go grey: outline only the cap and corners. Side by side with road retaining walls they must look different: smaller, rounder, mossier.

## Questions for the user
1. Gates with a little roof: one in five, or none? 2. May the hedge be split at the path as soon as this item is built, or fixed earlier as a small bug?

## Not found
A free photo of a hillside farm terrace in full; the wall sizes marked "by eye" have no source.
Sources: Conder (1893) and Morse (1885), archive.org; Kanazawa image archive.
