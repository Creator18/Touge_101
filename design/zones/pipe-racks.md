# Pipe racks and boundary walls (upgrade item 97)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. First sizes are in `industry.md`.

## Built
The wall is 2.2 m with panels, streaks and leaning wire, with stretches of fence and gates; bents every 8 m with two decks and nine round pipes, flanges, a loop every 80 m, turn downs with valves, lamps; a blue pipe bridge over the road every 500 m, 6.5 m clear. Seen on seed 4 (m 994 to 2954) by day, at night and in snow. Frame 6.7/4.3/4.8 ms against 6.2/3.4/3.2, triangles 677k against 451k.

**Identity:** a plain stained concrete wall with leaning wire posts on top, and behind it a steel frame carrying a bundle of round pipes that never ends.
**Not this:** a smooth wall with neat pillars and three square bars.

## References (kept: `refs/pipe-racks/`, 11 pictures)
Well covered. Six are Japanese (five road views, one aerial photo), five French (Lavéra, Donges) for close views of pipes.

| picture | what to take from it |
|---|---|
| `concrete-wall-barbed-wire`, `wall-in-perspective`, `wall-with-shed-behind`, `wall-end-and-post` | **the wall, as in Sendai:** cast concrete about 2 m, grey-brown, long panels, dark posts on top with four or five wires, rust runs, weeds and a gutter at the foot |
| `low-wall-with-mesh` | port kind: low wall, wire mesh above |
| `fence-with-coiled-wire` | posts bent outward, coil of razor wire |
| `big-pipe-and-wall` | large tan pipe lying beside the wall, close to the road |
| `pipes-on-sleepers` | five pipes of different size near the ground on concrete sleepers |
| `blue-pipe-bridge` | blue truss bridge that carries pipes over a gate |
| `valve-station-blue` | blue pipes, bends, valves, yellow rails in a small yard |
| `pipe-belt-along-road` | Japanese rack from above: about 10 m wide, a dozen or more pipes, straight for hundreds of metres, crossing roads |

## What every real one does and ours doesn't (the brief)
1. **Pipes are round.** Ours are square bars.
2. **Many, 8 to 15, from 10 cm to 1 m thick**, side by side, two decks. Ours has three equal ones.
3. **Loops:** every 50 to 100 m all pipes make a square detour sideways or up. The best-known detail of a rack.
4. **Pipes turn down** to plants, with valves and hand wheels.
5. **The frame has two or three levels**, cross bracing at some bays, a walkway with rails.
6. **It crosses the road** as a bridge, with a height bar and a sign.
7. **Colour:** silver covers, dirty white, tan, rust, a few in signal colours with rings and arrows.
8. **The wall is cast in panels** with thin gaps, no pillars on the road side, streaks below each post, patches of new grey.
9. **Wire posts on top.** Ours has none.
10. **Breaks:** gates with a guard hut, sliding steel doors, notices, a stretch of mesh fence where one can look in.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| wall | about 2 m, posts 0.6 to 0.9 more | by eye on road views | 2.6, none |
| wall panels | 2 to 4 m | by eye | pillar every 8 m |
| wires | 4 or 5 | counted | none |
| rack width | about 10 m | measured on aerial photo | 2.2 between posts |
| posts along | 6 to 9 m | from memory | 12 |
| deck heights | 4 to 5 and 6 to 8 m | from memory | 6 |
| clear height over road | 4.7 m and more | from memory | none |

## Colours
| part | hex as photographed |
|---|---|
| wall, grey day | `#6a6763` `#64615c` `#5b5953` (about `#a39f96` in sun) |
| tan pipe | `#b9a288` `#9f8c75` |
| old pipes | `#7b7670` `#6d675f` |
| wall in France, boards | `#504534` |
| blue bridge | `#7e8990` `#3b464f` |
| valve yard | `#697885` |

**To start from:** wall `#a39f96`, `#979389`, new patch `#b5b2aa`, streak `#6d5b4d`, foot `#7c786f`; posts `#4a4f54`; pipes silver `#b4b9bb`, white `#d9d8d1`, tan `#b9a288`, rust `#8a5a44`, yellow `#c4a24a` (one), blue `#4a6d92` (one); frame `#8b9196` or blue `#4a6d92`. Weeds at the foot use the game's own grass colours.

## Joints
| where | what happens |
|---|---|
| pipe to beam | small shoe, 10 cm gap |
| pipe to pipe | flange every 12 m, thicker ring |
| post to ground | concrete foot 50 cm |
| wall to road | gutter, weeds, sometimes a strip of gravel |
| wire post to wall | set in the top, leaning outward 30 degrees in some |

## Kinds (`hash(ch('indWall'), k, side)` per 50 m)
Cast wall with wires 55 %, plain wall 15 %, low wall with mesh 20 %, gate with hut 10 %. Rack: one deck 40 %, two decks 45 %, pipes on sleepers behind mesh 15 %. A bridge over the road once in 400 to 600 m.

## Driver's view
**The wall is 3.6 m from the road's edge, about 6 to 8 m from the camera: 1 m is about 90 px, the wall is the largest surface in the zone.** Panels, stains and wire posts come first. The rack is 9 to 12 m away: a pipe of 0.45 m is 30 px, so round pipes need 8 sides, flanges and shoes are visible. From 2.2 m camera height only what is above the wall shows: deck at 6 m, undersides.

## Wet, snow, night, seasons
Rain: streaks darken, pipes shine. Snow: a line on each pipe and on the wall. Night: a lamp every 25 to 30 m under the rack lights the pipes from below (uses `windows`). Steam from a joint now and then.

## How others simplify it
From memory: six-sided pipes in three sizes, a loop per hundred metres, repeated frames; walls get three tones and a streak.

## Today (world.js, "an industrial bay")
**Works:** continuous, follows the road, on the sea side. **Wrong:** the brief.

## Must not change
Wall line at HALF + 3.6 (collision and `footprints()`), rack band HALF + 5.2 to 7.4: sites start at HALF + 9, so **the rack may widen only to about 8.4**; tunnels and zone ends (`regionW`).

## Build brief, large to small
1. Wall: panels in four tones, dark foot, streaks, 2.2 m high and posts with wires to 2.9. 2. Rack: posts every 8 m, two decks, 7 to 9 round pipes in four sizes. 3. Loop every 80 m, upward, so it needs no width. 4. Turn-downs with valves at each site. 5. Mesh stretches and gates. 6. Road bridge: blue truss, clear height at least 6 m so that no car or camera touches it. 7. Lamps, arrows, notices (Japanese).
Wall 60 per 8 m, rack 420 per 8 m. Far: three flat strips.

## Risks
The bridge must stay clear of the chase camera and jumps. Wires flicker: 3 cm, only near. Rack triangles: the zone's largest cost.

## Questions for the user
1. A pipe bridge over the road? (I advise yes: the strongest single picture in the zone.) 2. Wall lower, 2.2 instead of 2.6, so that more is seen behind? (Yes.)

## Not found
A Japanese rack at eye level from close by. Sources: `refs/pipe-racks/credits.txt`.
