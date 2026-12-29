# Hill over the tunnel (upgrade item 30)

Built 2026-12-28 (`src/world/tunnel.js`, `hill`). Researched 2026-12-28.

## Built
- One height, `hillY(tunnel, u, o)`: it starts half a metre under the coping, goes up a steep cut (rock, or a concrete lattice), then climbs to
  18 m over the road by towns and fields, 24 m elsewhere; falls slowly to the mountain and runs down to the sea as a spur.
- It lies **over** the land with its edge buried, so it stitches to nothing and needs no change in the other land systems. Beside an open
  mouth it comes forward as a cone behind the wing wall.
- A closed canopy (crowns and cedar blocks) covers it. England: grass and heather, with a dry stone wall over the top.
- **Lesson:** where a cell's four corners are all under the land it is left out; corners are never drawn more than 2.5 m under it.

Below is the research as it was written before building.

**Identity:** a spur of the mountain that was there before the road: it comes down from the ridge, passes over the bore and runs on to
the sea, thick with trees, with one scar cut in it where the mouth is.
**Not this:** a thin crust laid over a pipe. Ours is 3 to 6 m of cover, with the same cross-section from one end to the other.

## References
The 24 portals of `tunnel-portal.md` were looked at again for the ground above. The telling ones:

| picture | what the ground does |
|---|---|
| `refs/lattice/port-26` | a rounded grass mound directly above, forest close behind and taller |
| `refs/lattice/port-19` | grass 1:1.5, then a band of lattice, then a wall of straight cedars |
| `refs/lattice/port-47` | lattice climbing three storeys, wider than the portal, brown wood either side |
| `refs/lattice/port-33` | lattice only as a cap round the arch; the hill's skyline falls to one side |
| `refs/gutter/portal-basin` | bare rock each side, higher than the wall; ivy from the ledge above |
| `refs/gutter/lids-tunnel` | tall dark cedars start right behind the wall: the portal is tiny under them |
| `refs/asphalt/buff-bars-tunnel` | the low case: one hump with a big tree on it, sky close above |
| `refs/verge/toge-11` | banks close in from both sides like a throat; branches meet over the road |
| Manriki-Yahata and Daizokyoji-yama, Yamanashi (words only) | whole mountain behind, the portal under a tenth of its height |
| `refs/gritstone-portal/headstone` | the cut rock step above the wall, then trees (England) |

## What every real one does and ours doesn't (the brief)
1. **It is far taller than the portal**: at least twice, mostly many times. Ours tops out at 10 to 13 m over a bore of 6.8 m.
2. **It rises away from the mouth.** At the wall the ground is level with the coping, then climbs. Ours has full height at the mouth.
3. **It joins the mountain on one side** and falls to the sea on the other: a leaning skyline, never a symmetrical dome.
4. **There is a cut**: the face above the wall is steeper and barer than the hill (rock, lattice, net, or mown grass), a few metres
   wider than the portal. Above that cut, wood.
5. **The road's own cutting leads in**: banks or cliffs grow for 20 to 50 m before the mouth and close in.
6. **Trees stand on it**, right up to the cut's edge. Ours is bare, green and brown planes.

## Sizes
| thing | real | source |
|---|---|---|
| cover where the "mouth section" ends | 1 to 2 times the dug width: hard rock 1, soft rock 1.5, soil 2. For ours (about 12 m) **12 to 24 m** | MLIT Hokuriku fig. 10.27 |
| slope of fill over the tube | 1:1.5 (34 degrees) | MAFF table 9.2.16 |
| slope of the cut | 1:0.5 (63 degrees) in rock | same |
| how a road should meet the hill | straight at the slope is best; slanting gives a lopsided portal; along the slope is avoided | Hokuriku 10-29, 10-30 |
| lattice above a mouth | see `lattice.md` | |

So for our tunnels (70 to 148 m long, from the code): climb at 1:1.5 from the coping to about 20 m over the road in the first 18 m, then
roll gently between 18 and 30 m, then down again. The valley side may stay lower.

## Colours
Not new: `cliff.js`, `clifftop.js`, `bank.js` and `mountain.js` own them. Values: portal light, cut middle, wood dark. The wood
behind the wall being **darker** than the wall is what makes the portal read (port-26, lids-tunnel).

## Joints
| where | what happens |
|---|---|
| to the portal wall | ground 0.3 to 1 m below the coping, buried behind it |
| to the mountain (MTN side) | one surface: no crease or strip between hill and `mountain.js` / cliff |
| to the coast (VAL side) | runs out as a spur; `headland.js` swings its cliff line in to the road here, so meet that line |
| between two different stretches | the land changes over from one zone to the next **inside** the tunnel: the hill has to hide it from both ends |
| over the lining | hidden; nothing of the bore may show from outside |

## Kinds (differ in outline)
1. **Wooded spur** (cliff on the mountain side, slope to sea): the usual one. High left or right, falling seaward.
2. **Rock nose** (cliffs both sides): steep, bare sides, thin cap of pines. For the gorge and headlands.
3. **Low grassy hump** with one big tree or a small clump (villages, tea, paddies): only 8 to 10 m over the crown, but wide.
4. **Moor shoulder** (England): bare grass and crag, dry stone wall over the top.

## What the driver sees
- From 150 m a hill 15 m above the wall adds 65 px of height. That is the difference between a tent and a mountain.
- Seen for the whole approach, 5 to 10 s, and never while inside. From behind, only after leaving.
- Near the mouth the camera looks up at the first 10 m of the cut: detail belongs there and nowhere else.

## Weather and seasons
Autumn is where the hill pays: a coloured wood round a grey wall (Manriki-Yahata, port-47). Snow: hill white, trees dark, cut half bare.
Rain: the cut darkens first. Night: only a skyline against the sky; no lights.

## How others simplify it
Kiyochika (1896, see `tunnel-portal.md`): one dark mass with a stepped profile, two pale grass ledges, a few pines on the edge, the
tunnel a small hole at its foot. A good model: three values, all detail on the skyline.

## What the game draws today (`outerAt`, `sideShell` in world.js)
- A ring of 9 points a sample, moved a little by `noise('shell...')`: feet at 7.95 to 16.45 m out, crest 10 to 13 m up.
- Colour: `rock` below 8 m, `forest` above, picked per quad at random (against the skill's rule "colour follows form").
- On the sea side the shell drops to -6 m, 16 m out, beside whatever `landPt` gives there.
- **Works, keep:** it is closed, blocks the sun, and the blend from cliff to slope follows `cliffness`.
- **Wrong:** height, constant section, no trees, no cut, no link with the mountain.
- `clifftop.js`, `bank.js` and much of the planting keep away from tunnels (`tunnelNear` tests in world.js), which is part of why it stands
  bare. How `mountain.js` behaves over a tunnel was not traced: check before building.

## Must not change
Barrier line; `path` and the samples; the change of land inside the tunnel (`regionW`, `cliffness`); the count of `tone()`/`colourOf()`
draws (or accept new jitter in that chunk and say so). Place trees by `hash(ch('tunHill'), ...)`. `landHeightXZ` is what others stand on:
if the hill becomes higher than it says, check houses, poles, the railway and the chase camera's solid tests.

## Build brief, large to small
1. A height for the hill as a function of (distance in from the mouth, offset across): rises 1:1.5 from both ends, leans to the mountain,
   dies into the existing land at 25 to 40 m out. Facets 4 to 8 m, bigger on top.
2. The cut: a steep plane set above the wall, 2 to 4 m wider each side. Rock by `cliff.js`, or lattice, or grass by kind.
3. Tie-in with cliff, bank and headland; run `hole-test.js` and `crack-test.js` here before anything else.
4. Trees from the existing kits: dense along the skyline and at the cut's edge, none within 3 m of the coping.
5. One accent: a lone pine, a fence on the coping, or a small slip of netting.
Budget: 1500 to 3000 triangles a tunnel plus instanced trees. It replaces about 1000 today.

## Risks
- **Cracks and overlaps with four other land systems** are the main danger. Consider a hill that sits *over* the land with skirts buried 1 to
  2 m, rather than one stitched to it.
- A higher hill hides Fuji and the coast on the approach. Judge it in game.
- Chunk border: the tunnel is built whole in the chunk where it begins; a wide hill reaches over neighbours built later.
- Level crossing hills (`railway.js`, "train tunnel") are a separate item (53): same look wanted, do not change here.

## Questions for the user
1. How high? 20 to 30 m over the road reads as a mountain but hides some of the view ahead.
2. Lattice above some mouths (very Japanese, seen in 3 of the best 6 photos), or only rock and wood?

## Not found
Real sections of cover for short tunnels; photos from above or from the side; pictures of what grows on the cut after 20 years.
Sources: as `tunnel-portal.md`.
