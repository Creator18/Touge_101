# The perched village and its olive terraces (R2)

**In one line:** the road climbs a pale limestone hillside through terraces of silver olives, rounds two rock noses, and crosses the neck of a spur
where a whole village stands on its own rock: tall shuttered houses shoulder to shoulder, tiled roofs in steps, one bell tower on top.

Photos: `refs/perched-village/*.txt` (Commons lists; the pictures stay out of the repo). Looked at: Coaraze, Èze, Gourdon, Lucéram, Sainte-Agnès,
Saint-Paul, Tourrettes, Peillon, 123 pictures with olives, dry stone walls and cypresses. The village in the game is made up.

## What every real one does
1. **The outer houses are the wall.** They stand side by side on the rock's edge, straight up from a ledge, with no garden and no fence. Their outer face is the
   tallest: 3 to 5 floors, few windows, small ones, more of them higher up.
2. **The houses stay plumb, the rock takes the slope.** No house leans or is cut into by the hill. The foot of its wall goes down to where the rock is.
3. **Roofs step up behind one another** to one church tower, and nothing else is as high.
4. **It is lopsided.** The top is off the middle; one side drops sheer, the other runs down to a neck where the road and the only gate are.
5. **Roofs are low** (about a third as high as deep), of one tile, all alike but turned every way.
6. **Stone and plaster are mixed**: bare pale stone in Tourrettes, Peillon and Gourdon, warm plaster in Coaraze. Shutters grey-blue, green or brown.
7. **The rock lies in level beds** with sheer steps between (Gourdon), never in spikes. Below it, dense low wood right up to the foot.
8. **Terraces follow the hill's level lines**: walls a man high, one row of olives to each, earth and dry grass under them.
9. **An olive** has a flared foot, a short trunk that forks low, a ragged silver head, dark beneath. **A cypress** is one closed flame, in short rows.

## Scale
| what | real | in the game | from |
|---|---|---|---|
| height over the sea | Gourdon 760 m, Peillon 376 m | road to 71 m, church over it | signs in the photos; the road has to come down to the sea at both ends |
| outer houses | 3-5 floors, 5-8 m wide | 6-13 m, 6.7 m wide | measured against doors in `pei-5`, `gou-7` |
| terrace wall | thickness a third of its height, leaning about 5 cm in each metre | 2.4 m high | [Haut-Languedoc park](https://www.parc-haut-languedoc.fr/sites/parc-haut-languedoc.fr/files/files/cahier%20technique%20PIERRES%20SECHES_2023_web.pdf) |
| the highest such walls | 3 m | | [Saint-Clair terraces](https://provence-alpes-cotedazur.com/que-faire/culture-et-patrimoine/lieux/les-restanques-de-saint-clair-le-lavandou-fr-2863268/) |
| olives | 6 x 4 m apart at the closest | 8 m apart in the row | [OCL](https://www.ocl-journal.org/articles/ocl/pdf/2004/03/ocl2004113p223.pdf) |

(Figures from the web are from search summaries; the pages were not opened.)

## Not here
Souvenir shops, car parks, real names, a castle, lavender fields, sharp crags.

## As built (31 December 2026)
`src/world/perche.js` lays it out (road, ground, rock, houses, trees, woods); `src/world/perchworks.js` builds on it; `trees.js` has a new `olive` and the cypress's new shape.
- The road: about 1.4 km, 37 m up at the tunnels, 71 m at the village. Tunnel, olive grove, a rock nose, grove, a combe from which the village is first seen whole across the gap, the neck, the square, and the same down again.
- Terraces are at fixed heights over the sea (72 m less 2.4 m each), so the walls run level while the road climbs past them.
- The rock carries three rings of houses (83-92), each on its own four corners so that neighbours meet and never cross; a gate with steps to the square; the church on the crown. Nine farmhouses among the olives, nine houses with shops across the road.
- The square: six planes in stone rings, a fountain, parasols (not in winter), benches, lamps.
- Slopes toward the water are set close with low woods seen from afar; the hill behind has ledges, pines and six broad crags. By the tunnels: scrub and bare rock.
- Colour lies in patches of a few metres, not a strip to each sample (it came out in streaks).

- Night: a good half of the windows are lit; lamps and lanterns throw gold light (a kit's pool of negative strength, `goldPoolMat` in world.js).
- A crag's foot goes below the lowest ground round it. A fixed share of its size was not enough on this slope: two hung in the air. The red corniche's crags do the same now.
- Nothing is planted where the ground steps between two samples: it would hang over the lower side.

Checked: 18 older roads the same; no holes or cracks along the whole of it on seed 3 (`hole-test.js`: `perche(a, b)`); on 5 roads with a village in the first 26 km, no house in another, no tree in a house, nothing solid over the road
except the tunnels' own walls; plants within 0.6 m of the ground bar one; the see-through scan (small faults left, all in things drawn from both sides); all four seasons, evening and night looked at, and a mirrored one.
Live auto drive through it: 17 ms typical, 22 ms at the 99th percentile, one frame of 78 ms just after the start.
Known: villas on the bare hill behind the sea front (R0b) are not built. The country stays closed until R3-R5 are in.
