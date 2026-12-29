# Georgian terrace and area railings (upgrade item 98)

Built 2026-12-28 (`src/world/english.js`, `src/world/england.js`, world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Sash windows set in, fanlights, iron railings round a shallow yard, balconies, parapet and dormers; one terrace in three brick, the rest pale stone. Seen on seed 7 by day, at night, in winter and autumn. Town frame 5.1/5.0/5.4 ms against 6.0/4.4/4.9, triangles 1056k against 735k; village 6.6/4.2/4.7 against 7.0/3.8/4.1.

**Identity:** one long flat wall, not a row of houses: every window lined up with the next in dead straight bands, tallest on the first floor, the roof hidden behind a
parapet, and in front a black comb of spear-headed railings with a **dark sunken yard** behind it.
**Not this:** a wall with boxes stuck on; railings you can count; a front door standing on the pavement with nothing under it.

## References (refs/georgian-terrace/, authors, licences and links in credits.txt)
About 30 useful frames of Bath, Cheltenham, Leamington, Wakefield, Leeds, Lichfield and Greenwich, out of about 160 opened. **Good** for fronts, roofs and railings;
**thin** for the sunken yard seen from above and for backs. The best Cheltenham frames forbid commercial use: described here, not kept.

| file | shows |
|---|---|
| bath-crescent-columns-and-balusters | a curved Bath front: plain ground floor, columns over two floors, pierced parapet, slate behind, a stack on every party wall |
| brick-terrace-along-a-street | **closest to our view from the road**: brick, three rows of windows shrinking in the distance, white cornice, a different porch per house |
| brick-house-front-on | one front square on: window sizes, white band between floors, porch, steps, cellar windows at the pavement |
| spear-heads-on-a-rail | railing heads close: long spear on a small collar, on a flat rail |

Looked at, not kept: Cheltenham's white crescent (joint lines on the ground floor only; long iron balconies on brackets; steps bridging the yard; railings running
down beside each flight; a gate with a drop latch; an urn on the corner post).

## What every real one does and ours doesn't (the brief)
1. **There is a hole.** Between railings and house the ground drops to the cellar; the steps are a bridge over it. Ours is flat ground with a 0.9 m plinth.
2. **The windows have many panes.** Each sash is two frames of six, about three across and four down. Ours has one bar each way: a modern window.
3. **The windows sit in the wall**, 0.1 m back, with a shadow at top and side. Ours stand proud on a white board 0.18 m bigger than the glass.
4. **Railing bars are close**: about 0.14 m apart. Ours are 0.42 m apart, a third of the bars, and have no heads.
5. **Railings turn** and run down both sides of every flight of steps; there is a gate in the middle of each length. Ours is one straight line across the doors.
6. **The parapet is pierced or panelled**, or at least has a block over each party wall. Ours is a plain strip.
7. **Chimneys are wide and thin**, across the roof on every party wall, with a crowd of pots: four to six in a line. (Ours: three pots; the budget says two or three.)
8. **Balconies join up** across a house, on brackets, or are absent. Ours has one tiny tray per window.
9. **Each door is different**: arch and fan window here, flat hood there, a porch with two columns at the big house in the middle.

## Real sizes
| part | size (m) | source |
|---|---|---|
| house | 5.5 to 7 wide, three windows | [england.md] |
| storeys | 3.6 / 3.6 / 3.0 / 2.6 | [england.md] |
| sash openings | 1.0 to 1.15 wide; 1.9 ground, 2.2 first, 1.5 second, 1.1 top | [england.md; same order in the brick front, by eye] |
| pane | about 0.33 x 0.45, bar 0.02 to 0.03 | [worked out from six over six] |
| railings | 1.1 to 1.2 high, bars 0.14 apart at the centres, each let into the stone | [Cheltenham ironwork guide, summary] |
| spear head | 0.14, 0.20 or 0.28 by place on one real terrace | [Camden planning paper, summary] |
| yard | 1.2 to 2 wide | [england.md]; about 2.2 below the pavement [from memory] |
| door | 1.0 x 2.3, fan window 0.5 over it | [england.md] |
| steps | 4 to 7 of about 0.17 where the ground floor is raised | [by eye, Cheltenham and Leeds] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| Bath stone, upper floors in sun | `#b5a390` | keep `#c9a66b` and lighter (drawn yellower on purpose) |
| Bath stone, rain-stained low floor | `#948b83` | `#a8915f`: streaks under sills and cornice, never the whole wall |
| white-painted front in sun | `#b3b5b1` (exposed dark) | `#e9e2d0` |
| brick | `#754126` | `#8a4d34` |
| railings | near black | `#1c1e20` |
| yard walls | | painted white in the pictures; draw `#cfc8b8`, in shade |

## Joints
- **Wall to pavement:** never direct. Pavement, then a stone kerb 0.15 high, 0.3 wide, carrying the railings; then the drop.
- **Railing to kerb:** each bar enters the stone on its own; no bottom rail in most. Ours has one: take it out.
- **Steps to house:** a solid flight on a small arch or slab, plain stone; railing on both sides ends in a thicker post.
- **Roof to wall:** gutter hidden behind the parapet; only slate slope, dormers and stacks show.
- **House to house:** no line at all, or a thin rainwater pipe, black, straight down from the parapet.

## Kinds that differ in outline
1. Bath stone, columns or plain, pierced parapet. 2. White stucco, joint lines below, long balcony. 3. Brick with white bands, sills and cornice, roof seen a little.
4. The **middle or end house** stepped forward 0.3 with a triangular gable: it makes the row one composition.

## What the driver sees (1280x720, camera 2.2 m up)
- Nearest point of the front: 10.9 m from the seat on the left, 15.4 m on the right: 60 and 42 px a metre. It is usually seen at 20 to 60 m along the street: 32 to 11 px.
- At 20 m a sash is 34 px wide: pane bars 0.03 m are 1 px. At 40 m they vanish, so **the grid of dark windows is the picture**, then stacks against the sky.
- Railing bars at 0.14 m are 4 to 5 px apart at 20 m and merge past 45 m. Side on they flicker by: a grey veil is right, moire is not.
- The eye is 2.2 m up and 9 m from the railings: it sees over the kerb **down into about the top 0.4 m** of a 1.75 m wide yard [worked out]. A shallow dark trench is enough.

## Wear, weather, seasons, night
Soot and rain streaks under cornice and sills; stone darker at the foot. Window boxes at a few sills in summer. Snow on the kerb, steps, sills and cornice. Night: three windows
in ten warm, fan window lit over the door, the yard black.

## Prints, anime, games
Not looked for in this round. The style already set (ink on creases, two tones) suits the long bands.

## What the game draws today (src/world/england.js, `building`, type georgian)
| part | now | |
|---|---|---|
| mass | front 13.1 m from the road's middle, 11 deep, eaves 11.1 over the pavement, mansard 2.5 | **Keep** |
| storeys, window sizes, first floor tallest | 3.6 / 3.6 / 3.0 | **Keep** |
| ground floor joint lines | every 0.6, sideways only | Works; add short upright joints near the seat |
| windows | proud white board, one bar each way | **Wrong** |
| balconettes | tray 1.3 x 0.5 with one rail | Wrong: nothing between tray and rail |
| parapet | plain 0.9 strip | Wrong |
| door | dark slab, white fan box, two strips | Works; arch the fan window |
| steps | three, 0.9 up, fixed | Works |
| railings | two rails, bars every 0.42, straight across the doors | **Wrong** |
| yard | none | **Wrong** |

**Must not change:** site boxes, `limit`, the 1.8 m kept in front, party-wall sharing (`mate`, `endFree`), order of `rand()` (use `hr()` or a new hash), windows pushed to `windows` so they light at
night, anchors, at most three pots a stack.

## Build brief, large to small
1. **Yard.** A dark strip 1.45 m wide between railing kerb and house: a floor quad sunk 0.4 to 0.6 m, pale back wall, cellar window tops showing. Where the ground cannot be cut, a
   near-black slab just above it does the job from the road.
2. **Kerb and railings:** stone kerb; one rail at 0.95; bars at 0.14 as three-sided sticks with a four-sided spear; break at each door, returns up the steps, urn or ball on each end post.
3. **Windows in the wall:** glass 0.08 back in a reveal, white frame inside the hole, two bars down and three across as one merged grid; stone sill.
4. **Parapet** with a block over each party wall and either pierced lengths (dark slots 0.12 wide, 0.2 apart) or sunk panels; one choice per terrace.
5. **Balcony** per house or per terrace: floor, brackets, upright bars, top rail. Skip it on half of the terraces.
6. **One house in the row stepped forward** 0.25 with a low gable, when the site has a middle.
7. Two porch kinds; a rainwater pipe at every party wall; pots 3 of mixed height.

## Risks
- Bars: 24 m of front is about 170 bars. As boxes that is 2,000 triangles a site, as three-sided sticks with spears about 1,700. Drop to every second bar on the road's far side or past the next chunk.
- Fine bars shimmer without smoothing: keep a bar at least 0.03 wide.
- The yard must not cut the pavement slab that `pavement.md` built, or show a gap at the chunk edge.

## Ask the user first
1. Is a real sunken yard wanted, or the dark strip? **Recommended: a shallow real one.**
2. Brick Georgian terraces beside the Bath stone ones? **Recommended: yes, one in three**, with white bands; the town is all yellow now.
3. Railings always black? **Recommended: yes.**

## Not found, or thin
No measured drawing of a yard; its depth is from memory. No free picture looking down into one. Opening sizes come from the older England sheet, only checked by eye here.

## Written sources
Search summaries only, pages not opened: Cheltenham Borough "conservation and renewal of historic ironwork" (its address now fails), Camden planning papers. Older: `england.md`.
