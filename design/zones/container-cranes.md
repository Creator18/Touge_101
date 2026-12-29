# Container cranes and yard gantries (upgrade item 89)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Main sizes are in `port.md`.

## Built
Twin girders and a twin neck, legs 18 m apart on eight wheels a corner, a peak with two pairs of ties, machine house with the line's name, stair, lift, cab, spreader, red lamps at the tips; four colour schemes, one a port; trucks under the portal. Seen on seeds 21 and 57, by day and at night. Frame 7.7/4.3/4.9 ms against 6.5/3.5/3.4, triangles 626k against 432k.

**Identity:** a giant steel animal: four legs, a long neck over the ship, a pair of slanting ties from a peak, and a white house on its back.
**Not this:** a tower crane or a shipyard jib crane; its top is horizontal or folded straight up.

## References (kept: `refs/container-cranes/`, 8 pictures)
Good for the outside shape. Four Japanese aerial photos, three Japanese road views (Kanazawa, Shimizu), one French machine. Not covered: the crane from below and close joints.

| picture | what to take from it |
|---|---|
| `quay-crane-from-road` | **best one:** a red and white crane, neck folded up, seen from a junction beside a shed and boxes: the view our player has |
| `blue-yard-gantry` | light blue yard gantry between poles and wires, over red and blue boxes |
| `two-cranes-over-ship` | plan shape: twin girders with a gap, cross ties, house at the back |
| `cranes-boom-raised` | one crane all white, one with pale blue legs; long shadow with every tie in it |
| `red-cranes-port` | red cranes in groups along several berths |
| `red-cranes-yard-gantries` | orange-red girders with truss necks, spreaders; yard gantries behind in the same colour |
| `cranes-over-town` | what cranes do for a skyline over low roofs |
| `container-stacker` | a truck with an arm and a spreader, for small yards |

## What every real one does and ours doesn't (the brief)
1. **The girder is double**, two beams with a gap where the trolley runs. Ours is one box.
2. **The legs are joined low down** by a deep sill beam along the rail and a portal tie at about a third of the height, so trucks pass below. Ours has the tie but no deep sill.
3. **The peak is over the water-side legs**, leaning a little forward. Ours stands in the middle of the portal.
4. **Two pairs of flat ties** to the neck, and one back.
5. **Wheels:** eight at each corner in a row of trucks. Ours is one block.
6. **Stairs and landings** zigzag up one leg, a lift box, rails along the girder: the thin lines make the scale.
7. **Colour is laid out by part:** legs red-white-red in big bands, or all white, or white with pale blue legs. Ours alternates by leg.
8. **A name on the house or girder** in big letters.
9. **Lamps** under the girder and on the legs, red lights at the peak.
10. **The yard gantry** has a leg frame at each side and a double girder; its house hangs under one end.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| rail distance | 16 to 30.5 m | makers' sheets, search summary | 30 |
| reach over water | 30 to 65 m | same | 52 |
| reach behind | 10 to 25 m | same | 22 |
| lift above rail | 30 to 59 m | same | 44 |
| clear between legs, along the quay | at least 18.5 m | same | about 14 |
| clear under the sill or tie | 12 to 18 m | same | 14 |
| wheels | 8 a corner, 1 m apart | same | block |
| yard gantry width | 23.5 m (six boxes and a truck lane) | from memory | about 22 |
| distance between working cranes | about 25 to 30 m | by eye on aerial photo | from the plan |
| marking and lights | needed on things 60 m and over; seven bands given as an example | aviation bureau, search summary | red parts |

**Legs should stand 18 m apart along the quay, not 16** (the plan box has 20 m, so it fits).

## Colours
| part | hex as photographed |
|---|---|
| white parts, from above | `#bccac3`, in shade `#778580` |
| blue gantry | `#5a85aa` sun, `#2a5373` shade |
| sky behind | `#4079ac` |

Red read on the pictures by eye as orange-red. **To start from:** red `#c8452f`, white `#ecebe5`, pale blue `#7fa8c8`, gantry blue `#4f86b8`, yellow `#e0b22c`, house `#e9e8e2` with a blue strip, ties `#6d7277`, cab glass `#2c3a48`, trucks `#3c3f44`. All hold in autumn.

## Joints
| where | what happens |
|---|---|
| leg to rail | sill beam, two steps of small beams, wheels |
| girder to legs | hangs below the top cross beam, not on it |
| neck to girder | a big hinge just outside the water-side legs, a gap when folded |
| tie to neck | plates at a half and at the end |
| house to girder | on top, overhanging both sides |

## Kinds (`hash(ch('stsLook'), st)`, one look for a whole port)
Red and white 45 %, white with pale blue legs 25 %, orange-red 20 %, all pale blue 10 %. Yard gantries take the crane's colour family or yellow.

## Driver's view
120 m quay, crane at about 90 to 120 m: 1 m is 5.4 to 7 px. **A 70 m crane is 380 to 500 px high, over half the screen**: the port's landmark. A leg 1.6 m is 9 to 11 px, a tie 0.5 m 3 px, a stair flight 4 px wide, a rail 0.1 m nothing. From 500 m it is still 90 px: silhouette first, then bands.

## Wet, snow, night, seasons
Night: rows of white lamps under girder and neck, a bright pool on the quay, red blinking points at the top: **as strong as the day view** (from memory). Snow hardly shows. Needs the lit list (`quay.md`).

## How others simplify it
From memory: square bars, few ties, big colour bands, no wires but the hoist ropes; the peak-and-tie triangle is always kept.

## Today (ports.js `stsCrane`, `rtg`)
**Works:** height class, raised and lowered necks, trolley, cab, spreader. **Wrong:** the brief, first 1, 3, 5 and 7.

## Must not change
Three plan boxes (portal 34 x 20 m to 48 high, back, neck), raised or not, `r()` calls, rails at 3 and 33 m.

## Build brief, large to small
1. Legs, sill, ties, twin girder. 2. Peak above the water-side legs with four ties. 3. Hinge and twin neck, folded about 80 degrees. 4. Bands by part. 5. House with name, cab under the trolley, wheels. 6. One stair with landings, girder rails. 7. Lamps. 8. Yard gantry with twin girder, eight tyres, hanging cab. 9. One stacker truck.
Crane 1100, gantry 350, far version of the crane 220.

## Risks
Peak move changes the outline in the neck box (`y1` 72, fits at 70). Thin ties flicker: at least 0.4 m thick.

## Questions for the user
1. One colour family for each port? (I advise yes.) 2. Slowly moving trolleys? (Later: not needed.)

## Not found
A close free photo from below. Sources: makers' sheets and aviation rule (search summaries only), `refs/container-cranes/credits.txt`.
