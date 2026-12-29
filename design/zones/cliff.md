# Bare rock of the roadside cliffs (upgrade item 1)

**Identity:** a mountain cut open for the road: rock broken along its own joints into big masses
standing in front of and behind one another, green in the clefts and over the top.
**Not this:** a sloping sheet with stones stuck on it; stacked bricks; random jitter on a grid; smooth rock.
**Low poly here:** every face is a flat facet you can see. More facets go where the rock breaks, not everywhere.

## References (refs/cliff/: about 100 photos from Wikimedia Commons, credits in the .txt files, 2026-12-26)
| file | what it shows | take from it |
|---|---|---|
| sounkyo-*, columnar-*, tojinbo-* | Sōunkyō gorge on Route 39, Tōjinbō | **columns**: tall prisms side by side, some snapped short, some hanging with the foot gone |
| yobake-*, roadcut-* | Yōbake and layered road cuts | **beds**: long thin layers running right through, dark worn-back lines between, few vertical joints |
| granite-*, outcrop-*, sandan-*, kitayama-* | jointed granite, Sandanbeki, Kitayamazaki | **blocks**: a few big tilted faces, stepped back upward, rust stains, green draped over |
| oyashirazu-*, cliffs-* | the coast road at Oyashirazu and others | how cliff, road and wood meet |

## What real ones do (and ours didn't)
1. Main joints every 5–13 m cut the rock into masses 1–3 m in front of or behind the next, with a dark cleft between.
2. Inside a mass the rock follows **one** grain: columns, beds or blocks. A stretch of road keeps to one kind.
3. Green grows in clefts, on ledges and over the top edge, not evenly over the face.
4. Rubble and weeds lie where the foot stands back, not in a row along the road.

## Sizes (m)
| part | size |
|---|---|
| mass | 5–13 along; 0.15–1.1 proud or 0.1–1.6 set back, by turns |
| column | about 1.55 wide |
| hard bed / soft bed | 0.55–3.8 thick / 0.18–0.5, worn back about 0.3 |
| block | about 4.6 wide, 3–6.6 high |
| under a net, at a run's end | depth falls to 14 % / to nothing over 4 samples |

## Learned building it (src/world/cliff.js)
- **Beds cut into boxes read as masonry.** Run each layer unbroken through the mass, bend it facet by
  facet, and break off only about one length in four. Blocks need the opposite: no course may
  run on from one mass into the next.
- **Any relief opens holes.** Put solid rock behind every piece, an underside below the turf lip, and
  a wall turning in where a run ends. Prove it with `hole-test.js`: a hole shows as a patch of sea or sky.
- **Meet the plain ground on its own edge** (`rim()`), split at every 2 m sample. A point worked out by
  height does not lie on that edge where the ground climbs.
- **Neighbour checks are the cost.** Remembering relief per sample took the worst build of one side of a
  chunk from 42 ms to 10 ms.
- Things with a size (rubble, leaves) need `keep`, or they lean over the barrier line.
- Winter snow and the headlights at night fall on the facets by themselves.
