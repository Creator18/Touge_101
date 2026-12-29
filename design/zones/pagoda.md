# Five-storey pagoda (upgrade item 81)

Built 2026-12-28 (`src/world/oldtown.js`, world.js). Researched 2026-12-28. Placing and night are in `oldcap.md`; roof and timber language is shared with `palace-hall.md`.

## Built
Roofs about 1.9 times the body, corners lifted, dark brackets between, rail round every storey, doors and slatted windows (dim light at night), spire a third of the height with nine rings, bells, trees round its foot. Five storeys of 40 m or three. Not lit from below at night.

**Identity:** five very wide, thin, dark roofs with tips lifted, almost no wall between them, and a needle a third as long again on top.
**Not this:** five boxes with hats.

## References (kept: `refs/pagoda/`, 4 pictures)
One real pagoda seen from the road from three spots, plus several others known through text and `oldcap.md`. **Photos were thin: one building only, and no free front view of the ground floor.** Three museum pictures gave nothing usable.

| picture | what to take from it |
|---|---|
| `five-roofs-close` | **the one to build from.** Roofs reach about as far past the wall as the wall is wide from its middle; the wall between is a dark slot; thin white lines where rails run; tips lifted; small bells at the tips |
| `roof-corners-over-wall` | the same corner stack over an ochre wall and pines: roofs nearly equal in width, stepping in only a little |
| `pagoda-from-road` | **what the driver gets**: two roofs and the spire over dark trees, wall below. The spire is as long as two storeys |
| `pagoda-from-road-far` | at the end of the street, hazy: a stack of dark lines |

## What every real one does and ours doesn't (the brief)
1. **Roof far wider than body**: whole roof width about 1.8 to 2.1 times the body. **Ours: 10.2 body with 1.6 overhang = 1.3 times.** This one number is why it looks like boxes.
2. **Body low and mostly hidden**: between two roofs one sees 1 to 1.5 m of wall and rail. Ours 3 m bare.
3. **Curved roofs**: gentle, hollow, tips lifted; from below the lower edge is a long smile. Ours straight.
4. **Deep underside**: three steps of brackets fill the space between wall and eave. From the road it is what one mostly sees.
5. **Rail on all four sides** at each upper storey. Ours only front and back.
6. **Doors and slatted windows on every storey**, three bays each side.
7. **Spire**: a square base, a bowl, nine rings, a flame-shaped fin, two balls; about a third of the total height. Ours 7 of 32 m, under a quarter.
8. **It is dark**: grey-brown wood, green-grey bronze. Gold only as small dots. Ours has a gold spire.
9. **Stands among big trees**, with its lowest one or two roofs hidden.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| height | about 55 m (Kyoto), 50.1 m (Nara) | tourism ministry texts, search summary | 32 |
| spire share | about one third of the full height in surviving towers | archaeological institute report, search summary | 22 % |
| top storey width / bottom | 0.50 oldest; 0.59, 0.62, 0.68, 0.71 others | same search summary | 0.75 (7 % a storey) |
| body width | 9 to 9.5 for a 50 m one | from memory | 10.2 |
| roof width / body | 1.8 to 2.1 | by eye | 1.3 |
| roof slope | 20 to 25 degrees, steeper on the top roof | by eye | about 20 |

**Proportion to build at 32 m:** body 6.4 at the bottom, 4.2 at the top; roofs 12 down to 8.8; storey spacing 4.6, 4.2, 4.0, 3.8, then the top roof 3.0; platform 1.0; spire 10.4. For the big landmark I advise 40 m with everything times 1.25.

## Colours
| part | hex as photographed |
|---|---|
| wood, all of it, from below | `#11100f` to about `#3a332c` |
| roof edge line | thin pale grey |
| spire | grey-green against sky |

**To start from:** wood `#4a3a2e` lit, `#2a211b` under eaves; rafter tips `#b9ab93` (weathered, not white); tile `#5d6266`; rails `#5a4637`; plaster `#d8cfba` in thin panels; spire `#5f6f6c` (holds in autumn; brighter greens don't), top ball `#c79a3c`. A red-painted kind `#a8432e` exists; use for 1 in 5.

## Joints
| where | what happens |
|---|---|
| roof to next storey | the rail stands on the roof's upper edge; no wall foot visible |
| corner | hip ridge with one step near the end, bell under the tip |
| ground | square stone platform, stair on each side, gravel, low fence |
| spire to roof | square metal box on the peak |

## Kinds (`hash(ch('pagodaKind'), K, side)`)
Weathered dark 60 %, dark with white plaster panels 20 %, red 20 %. Three storeys instead of five 25 %, about 22 m, for hillside places.

## Driver's view
Landmarks stand 75 to 130 m out: 32 m is 205 to 280 px high, a storey 26 px, a rail 3 px, a rafter tip under 1 px. **Outline is everything**: roof width, lifted tips (0.8 m = 5 to 7 px), spire (10 m = 65 to 85 px, 0.3 thick = 2 px: make rings 0.9 wide). Rafter tips are not worth it here; two dark steps under each roof are.

## Wet, snow, night, seasons
Snow: five white bands with dark slots, a famous picture. Rain and haze: the outline goes grey step by step, which suits it. Night: unlit, or lit from below at show times (from memory); a warm glow under the eaves is a cheap strong effect. Spring: cherry in front.

## How others simplify it
From memory: prints use a dark outline with one light line per roof edge, then nothing inside. Good models at this size keep five roofs of 8 corners each with raised tips and skip brackets for a stepped dark block.

## Today (world.js `oldBuilding('pagoda')`, `oldLandmark`)
**Works:** height, count, place on the skyline, rings. **Wrong:** the brief, first of all roof and body width.

## Must not change
Landmark spacing (one a side every 600 m), footprint `l.w` (17): a 12 m roof fits in it; draw order.

## Build brief, large to small
1. Body and roof widths from the table. 2. Roof: 4 sides x (3 strips across, 2 steps up) with raised tips and a thick edge. 3. Stepped dark underside, two steps. 4. Rail round each storey. 5. Three bays: door and two slatted windows. 6. Spire: base, bowl, nine rings as 6-sided discs, fin, ball. 7. Platform, stairs, trees round the foot (6 to 10 big evergreens and pines). 8. Glow under eaves at night.
About 1400; far version 350.

## Risks
Thin edge at 130 m flickers: 0.35 thick. Trees round it must not hide more than two roofs. The outline pass may ink every ring: join them in one mesh.

## Questions for the user
1. 32 m, or a true-looking 40 m? (I advise 40 for the pagoda; the castle is separate.) 2. Lit from below at night? (I advise yes, softly.) 3. A red one now and then?

## Not found
Measured roof widths; front view of a ground floor; other real pagodas in free photos.
Sources: tourism ministry multilingual texts on the Kyoto and Nara pagodas; archaeological site-report database (all search summaries); street views, `refs/pagoda/credits.txt`.
