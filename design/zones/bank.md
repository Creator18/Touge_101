# The wooded bank and the floor of the wood (upgrade item 8)

**Identity:** a road cut into a wooded hill: a low mossy wall or a face of raw earth at its edge, bushes and fern
crowding the light above it, then a brown, bare, shaded floor between ranks of trunks.
**Not this:** a smooth green ramp like a lawn; trees dotted about on it one by one; grass under a closed wood.

## References (refs/bank/, titles, authors, licences and links in credits.txt, 2026-12-27)
151 photos looked through, about half of them of woods or roads (Azalea Line, Ichinose and Kosuge forest roads at
Okutama, Nigakubo, Darumayama, Mikabo; the Magose pass; Shirakami's beeches; Hokoku-ji and Sagano bamboo).

| file | place | shows |
|---|---|---|
| okutama-1, azalea-9 | Ichinose, Azalea Line | a wall of square stones on their corners, green with moss |
| azalea-3, azalea-6 | Azalea Line | a poured concrete wall, bushes leaning over it |
| okutama-14 | Kosuge | a broken earth cut, ranks of red-brown cedar trunks above |
| okutama-12, okutama-7 | Ichinose | a bare steep cut; a leaf-brown bank; stems in clumps |
| nigakubo-1 | Isehara | waist-high green at the light edge, dark wood behind |
| magose-1, magose-4 | Magose pass | roots and fern on the cut; needles and stones on the floor |
| beech-3, beech-4 | Shirakami | leaves in flat layers; logs, fern and dead leaves |
| hokoku-9, sagano-5 | Hokoku-ji, Sagano | bamboo: a pale, bare floor of leaves, stems close together |

## What real ones do (and ours didn't)
1. There is no ramp: the hill was cut, and the cut is steep. It is walled, or left as raw earth.
2. The floor is brown with needles and leaves, and dark. Green is only at the edge, where the light gets in.
3. That edge is a crowded band about waist high, leaning out over the cut. It breaks up within a few metres.
4. Trunks stand upright in ranks and close the view. Nothing stands alone.
5. The floor has stones, stumps, a fallen trunk, young trees.

## How it is built (src/world/bank.js)
| edge (runs of 60 to 110 m) | built |
|---|---|
| stone | 1.5 to 2.6 m; square stones on their corners, each a shallow four-sided pyramid; moss in patches; a coping |
| cast | 1.1 to 1.9 m; joints every 5 m, drain holes, moss creeping from the top and the foot |
| earth | 1.6 to 2.9 m; rough facets, dark soil at the top, turf and grass hanging over the lip, roots, fern, stones |
| slope | no cut: undergrowth down to the rail |

| wood | built |
|---|---|
| sugi | planted cedar: straight red-brown trunks 2.7 m apart, narrow dark crowns, stumps |
| zoki | mixed coppice: two or three grey stems from one foot |
| take | bamboo: thin culms, a pale floor |

- **One height for everything**: `bank.ground` reads the drawn facets and `heightAt` uses it, as on the sea slope.
- Trees by the road stand farther in, on top of the cut (`bank.back`). The loose trees that stood about on the bank
  still take their `rand()` draws but aren't drawn (`bank.inner`).
- Where a house stands, its terrace keeps its shape: rough grass, and bushes on its steep front only.
- The forest track (Z12) gets the floor and undergrowth on both sides, not the walls.
- **Set the autumn colour last.** `autumn(c, hue)` and `straw(c)` in coast.js; scaling the colour afterwards
  changes it.
- **landPt bends a little beyond the verge.** At the ends of a run the points must lie on the straight line between
  the section's own two, or an 8 cm crack shows the sea.

## Checked (2026-12-27)
- `crack-test.js` on the mountain side: no cracks at 77773 968–1600 (1.07 million points, both sides), 42 846–1364
  and 1400–1500, 5 1360–1590; both sides at 5 1600–1790.
- `ground-test.js`: nothing floats on the bank itself. What it still reports is at 6.9 to 7.6 m (the shoulder's own
  mesh, which it can miss), by a house, at the end of a stretch, and where the bank meets the mountain (up to 1.4 m).
- Building: 1.1 ms a chunk for the ground (5.4 at most); planting 6.2 ms (11.6 at most) in steps under 5 ms.
- Drawing: 5.5 to 5.6 ms a frame with the planting, 5.2 to 5.3 without; 164,000 more triangles.
- A 2 cm step of the camera changes 2.8 % of pixels, 2.3 % without the planting.
- Clash audit 77773 1200–1400: only older drawers in it (it reads Props, so it can't see this module).
- Looked at in summer, autumn, winter and at night; 1280×720 and 1920×1080; seeds 5, 20 (forest track), 42, 77773.
- Left: the older bamboo (item 39) still turns red in autumn.
