# Beach huts, promenade shelter, railings, steps (upgrade item 104)

Built 2026-12-28 (`src/world/english.js`, `src/world/england.js`, world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Huts whose colours drift along the row, shelter with a pointed valance, benches, sea-teal railings (a blue-green, so autumn leaves it alone), steps to the beach. Seen on seed 7 by day, at night, in winter and autumn. Town frame 5.1/5.0/5.4 ms against 6.0/4.4/4.9, triangles 1056k against 735k; village 6.6/4.2/4.7 against 7.0/3.8/4.1.

**Identity:** a **toy town in a line**: dozens of identical little gabled sheds shoulder to shoulder, colour sliding from one to the next like a paint chart, white edges; a cast-iron shelter like a
small railway station; one long white or green railing drawing the edge of the sea.
**Not this:** random colours far apart; a bus stop; a crash barrier.

## References (refs/seafront-furniture/, authors, licences and links in credits.txt)
About 30 useful frames of Bournemouth, Weymouth, Llandudno and a pier, out of about 115 opened; plus the shore pictures of `shore.md`. **Good** for huts and the shelter; **fair** for railings; **thin** for steps.

| file | shows |
|---|---|
| huts-in-graded-greens | **the huts to build**: boards laid flat, grey felt roof, white edge boards with a small spike, double doors, blocks under, 0.1 to 0.3 apart, colour drifting hut by hut |
| black-hut-red-door-close | another kind: black boards, white gable, red tile roof reaching forward over the door on two white posts, glazed double doors in red |
| promenade-shelter | **the shelter to build**: hipped lead roof with raised seams, lace edge, iron brackets, glazed cross walls, benches back to back, comb along the ridge |

Looked at, not kept: the same huts running blue, violet, pink, red; a row of plain dark sheds on grass; a pier with green posts, white scrolled panels and a round wooden handrail; Weymouth's low white posts with
two thin rails and a ball on each; steps cut in a sea wall, with one pipe rail.

## What every real one does and ours doesn't (the brief)
Huts
1. **They nearly touch.** Gaps 0.1 to 0.3 in most rows. Ours: 0.9 between 2 m huts.
2. **Colour drifts** along the row in steps. Ours is random.
3. **Boards**: 12 to 15 flat lines up the side. Ours is smooth.
4. **Roof is dark felt or red tile**, with white boards on the gable edge. Ours is all white.
5. **Double doors** with a cross or glazed top, hasp, number; some with a porch.
Shelter
6. **It is glazed across the middle and ends**, so people sit out of any wind; benches on both sides. Ours has one sheet on the road side.
7. **The roof overhangs 0.5 to 0.8** and has a lace edge below, brackets at each post. Ours is a pyramid on a slab.
8. **Two storeys of glass**: small panes above, large below, solid panel to 0.8.
Railings
9. **Posts have a head** (ball or cap) and stand on the kerb of the wall; rails pass through them. Ours: rails near a plain cone.
10. **Steps have a rail** and a gap in the line with thicker end posts. Ours: the line simply stops.

## Real sizes
| part | size (m) | source |
|---|---|---|
| hut, one council | to 3.05 x 2.44, no less than 2.13 x 1.83, ridge fixed at 2.48 | [Lancing licence 2026, summary] |
| hut, another | up to 2.4 wide, 3.2 long, 2.6 high | [Dover policy, summary] |
| hut, another | 2.4 x 2.9, eaves 1.9, top 2.96, roof 33 degrees | [Canterbury, East Cliff, summary] |
| hut, another | flat boards, top under 2.5, roof 35 degrees a side (110 at the ridge) | [Torbay, summary] |
| gap | 0.1 to 0.3 | [by eye] |
| shelter | about 6 x 2.5 inside the posts, eaves 2.4, ridge near 3.9 | [worked out from the bench in the picture; england.md says 6 x 3, top 3.4] |
| bench in it | seat 0.45 high, 0.45 deep | [by eye] |
| railing | 1.1 high, posts every 1.8, two rails | [england.md] |
| old low kind | about 0.9, posts 2 apart | [by eye, Weymouth] |
| steps | 1.5 to 2.5 wide, rise 0.15 to 0.18 | [by eye] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| olive hut side | `#738549` (sun) | **not a leafy green**: the season shader would turn it; use sea greens and blues |
| row drift | | `#7fc4d8`, `#6f9fce`, `#7f86c4`, `#a58fcb`, `#cf93bd`, `#e0a0a0`, `#eabf94`, `#efe0a4`, back |
| edge boards | | `#f0f0ea` |
| felt | | `#5b5f63` |
| tiles, other kind | | `#a5493c`, black boards `#26282a` |
| shelter iron and panels | | white `#eceae2`, blue `#2d4468`, or `SEA_IRON` green |
| shelter roof | | lead `#7f8a91` |
| railing | | `SEA_IRON` `#2f6b5a` (as now) or white |

## Joints
- **Hut to ground:** four to six blocks or bearers, dark gap under, on shingle or slab; a step or two.
- **Hut to hut:** a black slot; roofs do not touch.
- **Shelter to paving:** solid panel to the ground, iron bench ends bolted down.
- **Railing to wall:** each post on its own small base on the coping; rust stain under.
- **Steps to wall:** cut into it or along it, side wall solid, first step level with the paving.

## Kinds that differ in outline
Huts: flat front; porch front; rear-boarded sheds of all sizes. Shelter: long hipped; square with four sides; flat-roofed 1930s curve (leave out). Railing: two round rails; scrolled panel (pier).

## What the driver sees (1280x720, camera 2.2 m up)
- Left side only. Railing 7.7 m from the seat: 84 px a metre; a 0.07 rail is 6 px. It is the nearest thing all along the 2 km shore, **always in front of the sea**: thin is right.
- Shelter 5.8 m from the seat, once in 570 m, gone in a second: its roof line and lace are what is caught.
- Hut backs 15 m away and lower, on the shingle behind the railing: only **back wall tops and roofs** show, then the row end-on ahead: gable after gable. At 60 m a hut is 22 px wide.
- So: drift of colour and row of white-edged gables first; doors last, they face away.

## Wear, weather, seasons, night
Salt bleaches the south side; rust streaks at every rail joint; sand on steps. In winter many huts are shuttered, snow on roofs and rail tops. Night: rail catches headlamps in a running
line; shelter lit by a single bulb under its roof.

## Prints, anime, games
Not looked for in this round.

## What the game draws today (src/world/england.js: type huts, roadside loop, `shelter`)
| part | now | |
|---|---|---|
| hut row | one row along the shingle, pitch 2.9, body 2.0 x 2.4 x 2.2, ridge 3.4 over the shingle on 0.4 bearers | Row and bearers **keep**; width wrong |
| hut colour | seven pastels at random | **Wrong** |
| hut roof | white gable 0.8 | Wrong colour |
| hut door | dark slab to the sea, white corners there only | Works; the road side has none |
| steps to the beach | 1.5 wide, solid blocks, in the gap at the row's end | **Keep**; add rail and side wall |
| railing | rails at 1.0 and 0.5, tapered post every 2 m | **Keep**; add heads, bases, end posts |
| shelter | 6 x 3, four posts, one glass sheet, bench, white band, grey pyramid | **Wrong** |
| bench | plank and upright back | Lean the back (see `benches.md`) |

**Must not change:** the hut-row length formula and its gap for the steps, the steps' anchoring (they follow the lifted ground), the rail opening at `stairs`, shelter and lamp spacing, no blocking
of the sea view, `rand()` order.

## Build brief, large to small
1. **Huts 2.5 wide at 2.9 pitch** (or 2.4 at 2.6 if the count may change: the planner's 2.9 is used twice). Ridge 2.6 to 2.9 over the floor.
2. **Colour drift:** base from the row's hash, one step along the list a hut, now and then the same twice, a white one one in twelve.
3. **Felt roof, white edge boards on both gables**, small spike; back wall with white corners too, since that is the side we see.
4. **Boards** as four or five thin shadow lines a wall, not 14.
5. **Shelter:** low solid wall in an H plan, glass above in frames, benches both sides, six posts with brackets, hipped roof 7.4 x 4.2 with seams, lace strip as a saw edge 0.2 deep, comb on the ridge.
6. **Railing:** ball head 0.13 on each post, flared base; thicker posts each side of an opening.
7. **Steps:** solid side wall sloping with a coping, one rail down the open side; last steps half buried.

## Risks
- The hut's base hue must stay clear of leafy green, and the lace strip must not flicker far off: drop it after 60 m.
- The hut row's floor sits on ground that `lift()` moves: keep the anchor.
- White edges against white foam: keep `#f0f0ea`, never pure white.

## Ask the user first
1. Railing: green as now, or white? **Recommended: green**; it is the shore's own colour and shows against foam.
2. Colour drift or mixed colours? **Recommended: drift.**
3. A porch kind (black, white and red) as a second row type? **Recommended: yes, one row in four.**

## Not found, or thin
No free close picture of a promenade railing or of beach steps; no real shelter measurements. Gaps between huts are not in any council rule found.

## Written sources
Search summary of council rules: Lancing, Dover, Canterbury (Herne Bay, Tankerton, East Cliff), Torbay, Brighton and Hove. The papers themselves were not opened.
