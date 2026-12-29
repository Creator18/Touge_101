# Church, churchyard, headstones (upgrade item 101)

Built 2026-12-28 (`src/world/english.js`, `src/world/england.js`, world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Town church side-on to the road with aisles, tower, clock and spire; the village one small, with battlements. Roofed gate with steps, yews, headstones, a level yard walled up at its lower end. Only where the road is near level. Seen on seed 7 by day, at night, in winter and autumn. Town frame 5.1/5.0/5.4 ms against 6.0/4.4/4.9, triangles 1056k against 735k; village 6.6/4.2/4.7 against 7.0/3.8/4.1.

**Identity:** not one shed with a tower but **a family of roofs stepping down**: tall tower with battlements, high nave, lower chancel, lean-to aisle, small porch. Pointed windows with stone
ribs. Around it uneven grass with leaning, round-shouldered stones, a dark yew, and a roofed gate at the road.
**Not this:** one 13 m wide barn; flat glass strips; toy-soldier rows of identical slabs.

## References (refs/church/, authors, licences and links in credits.txt)
About 40 useful frames (Burnham Market, Stow, Burford, Bakewell, Addingham, and about 20 roofed gates and churchyards in the Midlands), out of about 95 opened. **Good.** Thin: measured heights.

| file | shows |
|---|---|
| tower-porch-aisle | **the one to build from**: battlemented tower, stepped buttresses, nave, lead-roofed aisle, tiled porch, all different heights; flint with stone corners |
| tower-with-corner-spikes | warm Cotswold stone: tower in two stages with a string course, belfry windows with slats, four corner spikes, clock on the side; yews both sides |
| spire-over-a-churchyard | eight-sided tower and spire on a crossing, seen over grass and stones from the road |
| headstones-and-path | shapes and spacing of old stones, a chest tomb, pale narrow path, one round dark yew |
| lychgate-from-the-road | a roofed gate in the churchyard wall beside a road |
| small-tower-through-a-gate-lamp | plain northern tower, a big blue clock face, round-headed door, stones right to the path |

## What every real one does and ours doesn't (the brief)
1. **Stepped masses.** Chancel narrower and lower than the nave; aisle under its own low roof; porch on the side toward the path.
2. **The tower is topped**: battlements (gap and block about 0.6 each) and often spikes at the corners. Ours ends in a flat ledge.
3. **The spire sits inside the battlements**, or grows from the tower by four sloping corner pieces. Ours is a cone 6.4 m across its flats on a 5.6 m tower: it hangs over the sides.
4. **Buttresses step in twice** as they rise, with a slope at each step. Ours are straight posts.
5. **Windows are pointed**, two to five lights with ribs that branch at the top, and a small drip stone over them.
6. **The belfry has slats, not glass**: two dark openings with stone boards, on every side. Ours is one glass slab in front.
7. **The clock has hands and numbers**, blue or black with gold, or pale with black.
8. **Headstones have shoulders** and lean; they stand in loose groups, most facing one way, with gaps; crosses and chest tombs stand among them. Older ones nearest the church.
9. **A yew**, near black, as wide as it is tall, by the gate or the porch.
10. **The grave ground is higher than the path**: lumpy, 0.2 to 0.5 m, held by the wall.

## Real sizes
| part | size (m) | source |
|---|---|---|
| nave and chancel, village church | nave 6 to 8 wide, 12 to 18 long; chancel 5 to 6 wide, 8 to 10 long; aisle 3 to 4 wide | [from memory; three searches gave no table] |
| tower | 5 to 7 square, 16 to 22 high | [england.md for ours; range from memory] |
| tower to nave ridge | tower about twice the nave ridge | [by eye, Burnham and Stow] |
| spire | 1 to 1.5 times the tower's height | [by eye, Bakewell] |
| battlement | 1.0 high in all, gap 0.6 wide, 0.5 deep | [by eye] |
| headstone | 0.75 to 1.2 high, 0.5 to 0.9 wide, 0.075 to 0.15 thick; slate from 0.04 | [church rules in several dioceses, summary] |
| flat grave slab | up to 2.1 x 0.9 | [same] |
| chest tomb | 1.8 x 0.8 x 0.9 | [by eye] |
| roofed gate | 3 x 2.5 on plan, eaves 2.2, ridge 3.8 to 4.2, roof 50 degrees | [by eye against people and cars] |
| path | 1.2 to 1.5 | [by eye] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| Cotswold stone, grey day | `#827158` | `#bfa271` |
| flint and stone | `#a38b7d` (brick mixed in) | `#a59f90` |
| stone corners, ribs | | `#d6c39a` |
| nave roof | | stone slate `#7d7562`, or slate `#4a4d55`; aisle lead `#8d949a` |
| headstones | | `#9a9486`, `#8b8579`, `#a8a090`, dark `#5b5c58`, lichen `#b3a45c` spots |
| yew | | `#24382a` (evergreen, not in the season shader) |
| gate timber | | `#4a3c30`, silver `#8c8375` |

## Joints
- **Wall to ground:** a sloping stone foot 0.5 high, 0.15 out, all round; a gravel strip; then grass.
- **Roof to tower:** the nave's gable stops against the tower with a drip line of stone cut in it.
- **Headstone to grass:** straight in, grass longer at its foot, no base for old ones.
- **Gate to wall:** the churchyard wall runs into the gate's low side walls; two steps up inside.
- **Path:** level with the road at the gate, up to the porch.

## Kinds that differ in outline
1. Battlemented tower, four spikes, no spire (village). 2. Tower with a stone spire inside battlements (Burford). 3. Slate or shingle spire. 4. Small bell turret on the gable: a chapel.
Town church here: kind 2. **The village has no church at all**, and it is where one belongs.

## What the driver sees (1280x720, camera 2.2 m up)
- From far: the spire over the terraces, 36 m high; at 300 m it is 78 px. **The outline is everything**: battlement notches are 1 px at 300 m, 5 at 80 m.
- Near: tower face 17 m from the seat on the left, 22 on the right; it leaves the top of the view inside about 50 m. Then the yard wall (5.7 or 10.2 m away), gate and stones pass.
- Headstones at 9 to 20 m: 0.7 x 1 m is 23 to 50 px wide. Shape and lean show; writing does not.

## Wear, weather, seasons, night
Lichen in yellow and grey; north sides green. Daffodils in spring at the path. Snow on each stone's top and the drip stones. Night: a lamp in the gate's roof, tower dark with a lit clock; windows lit faintly
in colour on some nights.

## Prints, anime, games
Not looked for in this round.

## What the game draws today (src/world/england.js, `building`, type church)
| part | now | |
|---|---|---|
| place | one in 26 cells of a boulevard, three cells of churchyard, tower toward the road | **Keep** |
| nave | one box 13 x 20 x 9, slate gable 6.5 | **Wrong**: one mass |
| windows | glass slab 1.2 x 3.6 and a stone bar, both sides | **Wrong** |
| tower | 5.6 square, 21 high, flat ledge | Size **keep**; top wrong |
| buttresses | four posts 0.8 square to 0.7 of its height, on the corners | Wrong shape |
| spire | eight-sided slate cone 15, radius 3.47 | Wrong: hangs over the edge |
| clock | white disc | Wrong: no hands |
| rod | gold | **Keep**, add a cock |
| yard | levelled slab, turf, wall 1.1, two piers, open gap, path 1.8 | Works |
| headstones | up to 36 boxes, two sides, three rows, 30 % left out | **Wrong** |

**Must not change:** site size (13 x 26, yard up to 64), the levelling and its 3.5 m limit, side choice, `rand()`/`hr()` order for anything after, steps at the gate, anchors, `clear()`.

## Build brief, large to small
1. **Masses inside the same 13 x 26 plot:** tower 5.6 in front; nave 7.4 wide, 12 long, walls 7, 50 degree roof; aisles 2.8 wide each side with low lean-to roofs, walls 4; chancel 5.6 wide, 6.5 long, 1.5 lower; porch 3 x 3 on the path side.
2. **Tower:** string courses at a third and two thirds; two-step buttresses; belfry openings with five slats on all four sides; battlements; corner spikes 2.2.
3. **Spire** in stone, eight sides, radius 2.4 at the foot, inside the battlements, with two little gabled openings low down; keep the 36 m total.
4. **Pointed windows** as one shape: dark glass, a frame in stone, two ribs, a pointed drip stone. Aisles four a side, big one in the end wall.
5. **Headstones:** five shapes (round top, shouldered, flat, pointed, cross) as thin prisms with 5 to 8 edges, plus chest tomb and slab. Loose groups by hash, lean up to 6 degrees sideways, 4 back; keep the same count.
6. **Roofed gate** at the gap (its 2.4 m opening fits), two leaves half height, bench inside.
7. **A yew** each side of the path, from `trees.js`.
8. Clock hands, weathercock, notice board.

## Risks
- Everything on the plot is anchored at one point: good, but the wall is 11 m from it on a hill road; leave as is.
- Yew needs an evergreen crown not used in England so far; check what `trees.js` offers.
- Slats and ribs shimmer far off: drop them past the next chunk or keep them 0.1 wide.

## Ask the user first
1. **A small church in the stone village too?** Recommended: yes, kind 1, its own later step because it needs a plot in the planner.
2. Roofed gate in the town as well? Recommended: yes.
3. Bells on the hour? Recommended: no, not part of this item.

## Not found, or thin
No table of church sizes; one county history page did not answer. Sizes marked from memory should be judged by looks.

## Written sources
Search summaries: churchyard rules of the Manchester, Southwell, Newcastle and Chester dioceses (headstone sizes). Older: `england.md`.
