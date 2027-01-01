# The red gorge (R3)

**In one line:** a road cut into the wall of a deep gorge of wine-red rock in thin flat beds: through one short raw hole after another, over masonry
arches that cling to the cliff, past a rock that looks like a head, with a grey river far below and the other wall close across it.

Photos: `refs/red-gorge/*.txt` (Commons lists; the pictures stay out of the repo). Looked at: the Gorges de Daluis (road high on the wall), the upper
Gorges du Cians (road beside the river), the Pont de la Mariée; 117 pictures. The gorge in the game is made up.

## What the real ones do
1. **Thin flat beds.** The rock is a stack of level layers a hand to a metre thick, each standing out or set back a little, dipping gently all one way. One pale,
   thicker bed (a metre or three) runs through the lot (`dal-47`). Never the round buttresses of the red coast (R1).
2. **It is wine red, not orange.** Darker than the coast's rock, near black where wet or in shade; lit faces go to brick.
3. **Green lies on every ledge**: grass and low bushes in level stripes between the red ones, more than half the wall seen from afar. Yellow broom in it.
4. **The holes are raw.** No portal, no lining: a rough mouth hewn through a nose of rock 12 to 70 m thick, wider than high at the crown, the beds running straight on
   over it. The corners at the road are whitewashed to about the height of a car's roof (`dal-47`, `dal-48`). You see out the far end from the near one.
5. **The nose has an outer leg**: the hole is a window through a rib, with rock between road and gorge only as thick as a house, and the wall drops from there.
6. **The road is held up by pale masonry**, thick walls with one round arch where a gully runs under (`dal-37`, `dal-38`), a low stone parapet on top.
7. **A rock by the road like a head on a neck**, some 12 m high (`res-7`).
8. **Two walls, one river.** The slot is as deep as wide or deeper; its foot is grey gravel with milky grey water, not blue.
9. **A thin concrete arch bridge** across the slot, high up, on many slender posts; at its far end it runs straight into a hole in the cliff (`mar-5`).
10. **Low down** (Cians): the river beside the road, red slabs right at the road's edge, thin waterfalls over dark ledges, a wooden-faced rail.

## Scale
| what | real | in the game | from |
|---|---|---|---|
| gorge | 6 km long | one stretch, about 1.4 km | [Wikipedia](https://en.wikipedia.org/wiki/Gorges_de_Daluis) |
| tunnels | 17 one after another, unlit | 7 | the same |
| one tunnel | 12.5 m, 69 m, 74 m | 10-46 m | [Structurae](https://structurae.net/en/structures/gorges-de-daluis-8-tunnel) and its neighbours |
| the bridge | span 58 m, 80 m over the river | the same span, as high as the road allows | [Provence-Alpes tourism](https://provence-alpes-cotedazur.com/que-faire/culture-et-patrimoine/lieux/pont-de-la-mariee-guillaumes-fr-3318885/) and Wikipedia |
| hole | about 5 m high at the wall, 6.5 m at the crown | wide enough for this road: 12.5 m, 7 m high | the car in `dal-48` |
| whitewash | about 1.8 m up | same | the same car |
| the head | about 12 m | same | the marker post in `res-7` |

(Figures from the web are from search summaries; the pages were not opened. The rest is judged against cars, people and posts in the photos.)

## Colours (sampled from the photos, then lifted: the toon ramp darkens)
Rock in light `#70433e #724638`, in shade `#4b201e #2b1b1d` -> `#a9584a #9a4c42 #b5654f #8c4139`, split `#5c2b2a`. The pale bed `#8a726c` -> `#c9a08a`. Whitewash `#bbb8b4` -> `#efece4`.
Masonry `#afafac` -> `#d3cdbf`. Concrete `#7d715a` -> `#c4b99f`. River `#a5a3a6` -> `#b4bfc0`. Scrub `#829766 #647645` -> kept olive, so that no season turns it. Broom `#e0b93a`.

## Not here
A lined portal with a parapet, lamps in the holes, umbrella pines, the sea in view, bungee jumpers, real names, chamois.

## As built (31 Dec 2026)
Kind `clue`, on every fourth stretch of the Riviera. `src/world/redgorge.js` lays it out, `src/world/gorgeworks.js` builds what stands in it. About 1.4 km, from 37 m up to 58 m over the sea and back.

- **Beds.** One table (`BEDS`) gives every layer's height and thickness, the pale one among them. The wall, the ribs and the bridge's hole all use it, so the layers run
  straight on over the holes. Ledges widen and close along the way (`rgStepA`): with even ones the wall looked like rice terraces. Thin slabs stand out of the lowest beds.
- **Ribs.** Seven, 11 to 42 m long, each a stack of beds with its own reach; the hole is where the beds stop short. The upper beds draw back to the hill, so the nose slopes.
  Bushes on top, whitewashed corners, no lamps.
- **Shade under the ribs.** The sun's shadow map reaches 34 m from the car, so a rib further off was sunlit inside and its shade slid in as you came. `ROOF` in
  `cars/kit/materials.js` now holds the ribs round the car as boxes; the shader follows the ray to the sun up to the hole's crown. Any roof of rock can use it (`rouge.roofs`).
- **Under a rib the road is dry**, no rain falls, and the car's sound comes back off the rock (`course.echo`).
- **The slot.** River in `surf.river` with a new grey tint (steepness below nought: rock flour), gravel and boulders, the far wall up past the road, bushes on its ledges.
- **Masonry** in courses where the road is held up, two arches in the gullies with a thin fall behind each; the concrete bridge with a barred end; the head.
- The parapet runs unbroken wherever the gorge is cut down (`railed`).

Checked: five roads, both ways round: road clear, no plant in a rib, none more than 0.6 m off the ground; no holes or cracks along the whole of it on seed 2; 18 old roads the
same as before; auto drive through it 16.7 ms typical, about 22 ms at the 99th percentile, longest frame 63-132 ms (shaders compiled when the speed lens first comes on; the
test's way in skips the warm-up a real start does). Looked at in every season but spring, at evening, at night and in rain.
Not done: nobody has raced it; the bridge can't be driven.
