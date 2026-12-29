# Containers, light towers, yard (upgrade item 90)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Block sizes are in `port.md`.

## Built
Three palettes in runs of one colour, folded sides on the rows by the road and plain ones behind, pairs of short boxes, stepped ends, line names, lane lines, tyred gantries, lamp towers of two kinds, a low wall and fence by the road. Seen on seeds 21 and 57, by day and at night. Frame 7.7/4.3/4.9 ms against 6.5/3.5/3.4, triangles 626k against 432k.

**Identity:** coloured ribbed boxes in long straight blocks with broken heights, behind a low wall and a wire fence, under very tall lamp poles.
**Not this:** a toy heap in rainbow colours. Two or three colours rule each yard.

## References (kept: `refs/container-yard/`, 8 pictures)
The best covered item in this section: two aerial photos of a Japanese terminal and six Japanese road views (Kanazawa, Nagoya, Sendai). Company names on the boxes are real: **do not copy them.**

| picture | what to take from it |
|---|---|
| `yard-through-fence`, `stacks-along-road`, `blue-and-red-stacks` | **the driver's view:** low concrete wall with wire fence, boxes 2 to 4 high right behind, long runs of one colour |
| `twin-pole-light-tower` | two slim poles side by side joined by a frame of lamps at the top |
| `container-side-close` | deep upright ribs, a smooth panel for the mark, dark bottom rail, blue |
| `yard-rows-from-above` | blocks six wide, pairs back to back, lanes, orange ground lines, gaps |
| `empties-and-gate` | small loose groups of boxes at angles, a gate, an office |
| `two-boxes-by-road` | single boxes used as storage by the road |

## What every real one does and ours doesn't (the brief)
1. **Ribs.** The long sides are waves about 30 cm wide. Ours is a smooth block.
2. **Frame:** corner posts, top and bottom rails, eight corner blocks, so that stacks show a dark grid.
3. **The ends:** two doors with four upright bars on one end, ribs on the other.
4. **Runs of one colour.** Boxes of one line stand together, 60 to 80 % in two or three colours. Ours changes every box.
5. **Two lengths:** 40 and 20 ft, never in one stack position.
6. **Heights step** down at the block's ends; whole columns are missing.
7. **White cooled boxes** stand in one row of their own, machine end out, with power posts.
8. **A big mark** on each side: letters or a simple sign.
9. **Ground:** painted boxes and lane lines, numbers.
10. **Boundary:** wall 1 m plus fence 2 m.
11. **Lamps in pairs or a ring** at the top. Ours has one lamp block.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| 40 ft box | 12.19 x 2.44 x 2.59, tall kind 2.90 | from memory | 12.1 x 2.4 x 2.55 |
| 20 ft box | 6.06 long | from memory | none |
| block width | 6 boxes and a truck lane | measured on aerial photo | 6 |
| stack | 1 to 4 high | by eye | 1 to 4 |
| wall and fence | 1 m and 2 m | by eye on road views | see the zone |
| twin pole tower | about 20 to 25 m | by eye | 32, single |

## Colours
| part | hex as photographed |
|---|---|
| blue box, near | `#7193b0` sun, `#2c6599`, `#10548c` shade |
| red-orange box, tinted glass | `#66433b` |
| magenta box, tinted glass | `#725b70` |
| yard ground | `#5c665b` to `#8e9885` |

Seen from above, in order: red-brown, magenta, blue, green, white, orange, grey.
**To start from:** red-brown `#8c3f31`, magenta `#b0427a`, blue `#2c6599`, navy `#23486e`, orange `#d0602c`, white `#e4e4de`, grey `#8b8f93`, teal `#2f8a8c`, yellow `#c9a227` (rare). **Drop green `#3f7f4e`: it turns orange in autumn;** a dark teal `#1f6f6a` stands in. Rails a tenth darker than the box.

## Joints
| where | what happens |
|---|---|
| box to ground | on corner blocks, 10 cm dark gap |
| box to box | 10 cm gap up, 30 to 40 cm between rows, 40 cm between ends: black lines |
| tower to ground | 1.5 m concrete foot, yellow and black |
| yard to road | gutter, wall, fence, weeds |

## Kinds (`hash(ch('yardPalette'), st)`)
Three palettes, one a port: blue and red-brown; magenta and white; orange, blue and grey. 40 ft 75 %, 20 ft pairs 25 %. Tower: ring top 50 %, twin poles 50 %.

## Driver's view
Boxes start about 70 m behind the quay edge, that is roughly 20 to 65 m from the road: 1 m is 32 to 10 px. A box end is 24 to 78 px, a rib 0.3 m 3 to 10 px, a door bar 1 to 3 px. **Ribs show on the nearest two rows and turn to noise further back**: real ribs near, plain with rails far.

## Wet, snow, night, seasons
Snow: white tops, bright steps. Night: towers flood the yard in white or orange; the pole tops are the brightest things at the port. Needs the lit list (`quay.md`).

## How others simplify it
From memory: 8 to 12 broad ribs a side instead of 40, one flat sign panel, colour runs.

## Today (ports.js `yardBlock`, `lightTower`)
**Works:** right size and spacing. **Wrong:** the brief.

## Must not change
Block footprints and `y1` 21, `r()` order (heights and colours are drawn box by box: keep the calls, override the colour by `hash` per run).

## Build brief, large to small
1. Colour runs and palettes. 2. Two box shapes: near (12 broad ribs, frame, doors, 150 triangles) and far (frame shades only, 24). 3. 20 ft pairs, stepped ends, a cooled row. 4. Marks: eight invented signs, simple shapes. 5. Ground lines. 6. Two tower kinds with lamps. 7. Wall and fence at the road. 8. Trucks with a box on a trailer.
Hidden faces between touching boxes can be left out: that pays for the ribs.

## Risks
**Triangle count:** 6 rows x 8 bays x 2.5 high is 120 boxes a block; only the outer ones get ribs.

## Questions for the user
1. Invented shipping names on boxes, in English letters? (I advise yes, four or five.)

## Not found
Nothing important. Sources: `refs/container-yard/credits.txt`.
