# The ravine and the river valley (upgrade item 11)

**Identity:** under a bridge the land opens. Beneath a red arch it is a narrow gorge: buttresses of rock standing
forward, dark clefts between them, wood on the ledges, a stream coming down in steps between boulders. Under a low
bridge it is a broad river over ragged ledges, between low banks. Both can be followed from the wood to the sea.
**Not this:** a smooth trench with a blue lane painted along it; ruler-straight banks; a weir at every step.

## References (refs/ravine/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 120 usable photos looked through (Genbikei, Iya, Kurobe, Dorokyo, Naruko, Shimanto, Sumatakyo, Nagatoro, small
mountain streams, river mouths); 12 kept.

## What real ones do (and ours didn't)
1. The walls are not planes: broad buttresses stand forward, the clefts between them are narrow, deep and dark.
2. Wood spills over the rim and grows on every ledge and in every cleft. Little grows under a bridge.
3. Pale rubble lies along the foot of each wall; big boulders, some mossy, stand in the stream.
4. The water goes down in steps: a still turquoise pool, a short white fall, the next pool. White only where it falls.
5. Ledges cross a wide river raggedly, never square to it.
6. At the coast the stream opens out across the beach.

## What is built (src/world/gorge.js; water: surf.js `river`, see water.md)
- One piece of land from the mountain's foot, under the deck, to the sea, joined point to point to the slope, the beach
  and the mountain. Rows of 19 points across the valley, about every 3 m and at every fall.
- Pools and falls follow the land beside them (`falls`, `level`); `skew` bends the ledges. The bed under a ledge is
  already at the next pool's depth, or it shows through as a slab where the ledge bends.
- The stream goes on 72 m up into the wood, level from side to side, so that it keeps to the bottom of the fold.
- England: moor colours, grey-brown rock, shingle at the mouth.
- Bushes near the deck are left out unless they clear its underside.
- Dev: `course.gorgeMarks(a, b)` (m along the road), `course.gorgeEdge(i)`; `valley(m)` in `hole-test.js`.

## Checked (seeds 3, 5, 17, 42, 77773, 95761: 11 valleys)
- `valley()`: nothing missing but a hairline within 2 m of the waterline at some mouths, under the water and foam.
  Its control (`past: 40`) fails as it must. Crack test beside the road: 0.
- Placing height against drawn ground differs by up to 4.7 m on a gorge's steep walls (`yAt` runs straight between
  rows): put things there from the drawn points, as gorge.js does, not from `landHeightXZ`.
- Frame time, build steps and shimmer about as before.

## Left for later
- The bridges themselves (deck, piers, abutments, arches) are their own items.
