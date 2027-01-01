# The forest pass (R4)

**In one line:** a rally road climbing through tall dark firs, held up and held back by walls of grey stone, past little stone shelters, over a pass with
chalet hotels in a clearing, and down again.

Photos: `refs/forest-pass/*.txt` (Commons lists; the pictures stay out of the repo). 201 looked at: the Col de Turini from its three sides, Peïra-Cava,
La Bollène, the chapel at La Menour, silver firs and spruce woods. The pass in the game is made up.

## What the real ones do
1. **The firs stand right at the road**, 20 to 30 m tall, in two walls with a strip of sky between them (`tur-37`). In the shade the wall is almost black; only tips and edges are green.
2. **A silver fir is not a Christmas tree.** Old ones are columns: bare grey trunk for a third to half the height, flat tiers of branches with gaps, a blunt top like a
   stork's nest (`abi-7`, `abi-8`, `abi-24`). Young ones at the edge are cones down to the ground, brighter at the tips (`abi-20`).
3. **Inside, trunks and nothing else**: straight, close, reddish-brown or grey, dead stubs low down, needles and moss on the floor (`pic-11`, `pic-26`).
4. **The edge is lighter**: beech, maple and hazel in front of the dark (`abi-3`), which turn in autumn while the firs stay.
5. **Walls of squared grey stone in courses.** Where the road doubles back one carries the road and another, in two or three steps up to ten metres, holds the hill (`tur-32`, `tur-44`).
   Older ones are low, of big rough blocks, mossy, grass hanging over (`tur-36`).
6. **Low stone parapets** with a rough flat top, 0.6 m high and half as thick, in lengths; between them a plain steel rail on posts (`tur-35`, `tur-44`).
7. **Stone shelters** on the outside of bends: a tiny house, 3 m wide, squared stone, a steep stone roof, a round-topped doorway and a round hole over it (`tur-43`, `tur-37`).
8. **Where the hill is cut, thin beds of pale limestone** tilted out, a hand to half a metre thick, dark lines between (`tur-44`).
9. **The top is a clearing**: a wide patch of grey tarmac, two or three chalet hotels (white render below, dark boards above, a broad low roof, balconies across the front),
   a stone monument, a poles-and-wire lift with its shed, a round wooded hill behind (`tur-40`, `tur-41`, `tur-2`).
10. **The board**: white, green edge, the pass's name in green, its height, what is left to climb (`tur-36`).
11. **From the open bends you look over fold after fold of wooded hills**, darker near, bluer far; the road shows below as short grey pieces (`tur-1`, `tur-33`, `tur-35`).
12. In winter: snow on the shaded side, brown grass, dirty edges, the road itself bare and wet (`tur-2`, `pic-16`).

## Scale
| what | m | from |
|---|---|---|
| silver fir | 40-50 at most, usual here 22-32; trunk 0.5-1 | known size of the kind; people in `abi-12`, `abi-30` |
| trunks apart | 4-6 in the old wood | `pic-11`, `pic-26` |
| shelter | 3 wide, 3.5 deep, 4 to the ridge | the doorway, about 1.9 high |
| walls | 1.2 (old), 3-4 a step, up to 10 in all | the lane beside them in `tur-32` |
| parapet | 0.6 high, 0.45 thick | the rail beside it in `tur-44` |
| chalet hotel | 16-20 wide, 11 deep, three floors, 11 to the ridge | cars before it in `tur-41` |
| board | 1.6 x 1.1 on a post, its middle 2 m up | `tur-36` |
| climb | 7 % on the board | `tur-36` |

## The road
The game's road never turns back on itself, so there is no hairpin to drive. The stacked look comes from combes: the road goes in one side of a hollow and out the other, and its
own walls are seen across the gap. Bends R40-50, two or three to a combe, 7-8 % up to about 84 m.

## Not here
Real names and arms, spectators, stage arches, adverts, Japanese cedar trunks, hay meadows, the sea at the road's foot.

## Colours (sampled from the photos)

| Thing | In the photos | Note for the game |
|---|---|---|
| fir, lit side | `#37452b` `#25281b` | lifted, the toon ramp darkens it; a bluish dark green so autumn leaves it alone |
| fir, in shade | `#232b2b` | cool, near black under the tiers |
| far wood | `#2e4444` | blue-green |
| fir trunk | `#423623` in shade, pale grey in light | silver fir's bark is smooth and grey |
| road wall | `#90978d` `#838271` | squared grey limestone |
| mossy wall | `#8e907b` | moss on the top course and in the joints |
| stone hut / its roof | `#86867a` / `#ada99a` | |
| hotel render | `#76725c` in shade | near white in sun |
| limestone beds | `#363526` in shade | pale grey in light |

## As built (31 Dec 2026)
Kind `firs`, on every fourth stretch of the Riviera. `src/world/firpass.js` lays it out, `src/world/firworks.js` builds what stands in it, four new trees (`fir`, `edgeFir`, `firIn`,
`youngFir`) are in `trees.js`. About 1.7 km, from 37 m up to 84 m over the sea and back, a col with a clearing in the middle.

- **Slopes.** The valley side falls to a wooded floor and rises to a far ridge as high as the road, so the view is trees and not sea. The hill side is cut or walled where the road needs
  the room and left alone where it does not.
- **Walls.** One to three steps of coursed grey limestone, each step set back, a coping, grass hanging over. In the cuts the limestone lies in thin tilted beds, mostly bare: with
  thick even ones it looked like rice terraces.
- **Trees in three depths.** Whole firs with trunks by the road (nine rows, about 4.7 m apart, hazel and birch only along the light edge), spires of 15 to 20 faces to about 60 m, four-sided
  ones beyond. That is 12,500 triangles in a 128 m length of far wood; the first version had 50,000 and looked the same from the road.
- **The col.** Two hotels in chalet style (balconies, shutters, geraniums that are gone in winter, a terrace), the pass board, a lift with its cut line through the trees, parked cars.
- **Along the way:** stone shelters in the bends, parapet and steel rail by turns, wood piles, drains, kilometre stones.
- Cars parked with England's kit were never drawn before (`ED.B.cars` had no reader): the lakeside and the market town may show some now.
- The Riviera's coast pines no longer grow inside the perched village, the red gorge or this pass.

Checked: five roads, both ways round: road clear (a twig 5 m from the middle at two places), no tree in a building, nothing hangs in the air, no holes or cracks along the whole of it on
seed 3; 18 old roads the same as before; auto drive through it 16.7 ms typical, 22 ms at the 99th percentile, one frame of 84 ms while shaders were first made. Looked at in every season,
morning, day, evening, night and in rain.
Two test results that are not faults: heights taken before the road's lean is added (up to 0.9 m in a bend), and open sea past the water's edge counted as holes at the very end.
