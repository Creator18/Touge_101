# Benches (upgrade item 51)

Built 2026-12-28 (src/world/rest.js, placed in world.js; pad widened in layby.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Backless plank benches on log legs looking out, two to a lookout, a picnic table now and then in place of the second; the slatted one with a leaning back only by the wayside shrine.

**Identity:** at a view, a **plain thick plank on two stubby legs**, no back, two or three of them in a line just inside the fence, all the same. In a park or
under trees, wooden slats on a green or black iron frame, the back leaning.
**Not this:** one upright chair-like bench alone on a pad.

## References (refs/benches/, authors, licences and links in credits.txt)
About 30 frames near mapped benches and viewpoints, and 6 photographs. **Fair:** two good close ones, one good viewpoint row.

| file | shows |
|---|---|
| plank-benches-along-a-view-fence | **the one to build from**: thick pale planks on two round log legs, one every few metres, along a wooden fence above water |
| slatted-bench-green-iron | seven pale slats, back leaning, dark green cast frame with crossed legs, armless; on brick |
| stone-bench-on-a-pad | a stone slab on two blocks, on its own square of paving in the grass |
| old-shop-bench | thin plank on bent steel legs with an advertising board for a back: the bench of a bus stop or a shop (black and white) |
| viewpoint-lot-with-seats-at-the-rail | a real viewpoint car park: low pipe seats and a picture board right at the rail, all in one line |
| picnic-tables-at-night | light wood tables under bare posts, caught by headlamps |

## What every real one does and ours doesn't (the brief)
1. **At a view there is no back.** The national guideline says so: backless for short stops and views, backs for shade and long rests.
2. **They come in twos and threes**, spaced along the edge.
3. **The seat is thick**: planks of 3 to 6 cm, or a half log. Ours is 5 cm: right.
4. **If there is a back it leans**, 15 to 20 degrees off upright, and ends 0.73 m up. Ours is upright and 0.90.
5. **It has feet**: iron plates on concrete, or legs set in the ground, and the ground there is worn bare.
6. **It is grey, not orange-brown**, after two winters.

## Real sizes
| part | size | source |
|---|---|---|
| seat height | 0.34 to 0.43; adults 0.37 to 0.43 | [Env Ministry] |
| seat depth | 0.40 to 0.45 | [Env Ministry] |
| length | 1.2 (two people) or 1.8 to 2.0 (three to five) | [Env Ministry] |
| back | leans 105 or 110 degrees; top 0.71 to 0.73 | [Env Ministry, figure 11] |
| plank | 3 cm or thicker; gaps 2 cm or less | [Env Ministry] |
| picnic table | 0.70 high, about 1.4 wide, 0.35 between table and bench | [Env Ministry] |
| fence behind it at a drop | 0.9 to 1.1 m; 1.1 where the fall is over 2 m | [Env Ministry] |
| plank bench in the picture | seat about 0.40, plank 0.08, legs 0.2 thick | [by eye] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| new slats, sun | `#c49b80` | `#b98d68` |
| weathered plank, low sun | `#ebe0c0` | `#a89f8c`, end grain `#8a7f6c` |
| iron frame | `#001118` | `#1f3a33` green or `#2b2e30` |
| stone | | `#a39f94` |

## Joints
- **On the pad:** two feet with a bolt each, dark line under them.
- **On bare ground:** the log legs go straight in; a hollow of bare earth 0.3 m in front, puddle after rain, weeds behind.
- **Plank to leg:** the plank passes the leg by 0.2 to 0.3 m at each end.

## Kinds that differ in outline
plank on two logs; half log; slats with a back on iron; stone slab; shop bench with a board; picnic table with two benches.

## What the driver sees (1280x720, camera 2.2 m up)
- 1.8 m wide and 0.45 high: 29 x 7 px at 40 m. Only the pale top line shows. Three in a row read as a place to stop; one reads as litter.
- Seen from behind, against the view: a backless one never cuts the horizon. Ours, 0.9 m, comes near the rail's top.

## Wear, weather, seasons, night
Grey, split ends, moss between slats, one plank newer. Wet: almost black. Leaves lie on it in autumn, 5 cm of snow in winter: that white bar is
its best season. Night: nothing, unless a lamp stands by.

## Prints, anime, games
Hiroshige's tea stalls have low wide platforms with a red cloth to sit on, in front of the view [from memory]. One such at a shrine or tea field would suit.

## What the game draws today (world.js, "What stands in a lay-by")
| part | now | |
|---|---|---|
| where | one in each parking or shrine lay-by, on its own pad, 0.9 m from the back, turned to the view; none under a cliff | **Place right** |
| seat | three slats 0.12 x 0.05 x 1.8, at 0.45 | Length right; a little high |
| back | two upright slats, top about 0.90 | **Wrong** at a view |
| frame | dark grey steel | **Works** |
| colour | `#9a6a42` | Too warm: like new varnish |
| elsewhere | none at bus shelters, shrines in the hills or the village [not checked in full] | |

**Must not change:** its pad, its box in `world.solids`, turned to the view.

## Build brief, large to small
1. Two plank benches in place of one: plank 1.8 x 0.40 x 0.07 at 0.40, two 6-sided log legs. About 60 triangles each.
2. One in four lay-bys: a picnic table (0.70 high) with two planks instead.
3. The slatted one with a leaning back only at shrines, under trees and in towns.
4. Ends uneven by a centimetre or two, one plank of another grey.
5. Snow takes the top by itself (`uSnow` follows the faces that look up). Leaves on it in autumn, a few flat triangles.

## Risks
- The pad is 4.7 m long and the picture board stands on it too: two benches of 1.8 m do not fit beside the board. Either the second is 1.2 m, or the board
  moves, or the pad grows (`layby.js`).
- Thin slats with ink lines go black at 20 m: broad planks avoid that.

## Ask the user first
1. Backless planks at the view, as the real ones are?
2. Two in a row instead of one?
3. A picnic table now and then?

## Not found, or thin
- A bench in an actual mountain lay-by close up; one in snow. How often they are doubled is by eye from two places.

## Written sources
- [Env Ministry] Technical guideline for nature park facilities, 2018 edition (env.go.jp/nature/full_H30_5.pdf), park pages 39 to 41, 54.
