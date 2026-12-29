# The grassy slope down to the sea (upgrade item 6)

**Identity:** wind-cut turf on folded spurs, dark low scrub in the hollows, rock on the noses, and a broken
earth bank where the grass ends above the sand.
**Not this:** a mown lawn in 2 m stripes of random green; a ruler-straight edge on the sand; cedars growing on the
beach; trees dotted evenly.

## References (refs/slope/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 145 photos looked through (Cape Toi, Kuniga, Rebun, Muroto, Ashizuri, Sata, Tanesashi, Cape Kamui).

| file | place | shows |
|---|---|---|
| kamui-2, kamui-9 | Cape Kamui | sharp folds, one side in shade |
| rebun-13, rebun-16 | Rebun | pale grass on the crests, dark scrub in the hollows |
| kuniga-3, kuniga-12 | Kuniga | turf broken off at an earth edge |
| tanesashi-15 | Tanesashi | tall grass and rock near the shore |
| sata-1, muroto-5 | Sata, Muroto | thick low wood down to the water |

## What real ones do (and ours didn't)
1. The slope is folded: spurs and hollows running down to the sea, each fold with a lit and a shaded side.
2. Grass keeps to the wind-blown backs. Scrub fills the hollows, low, dark and closed.
3. Rock breaks out on the noses of the spurs.
4. The turf ends at a broken bank of earth, never in a straight line. Nothing grows on the sand.
5. Trees stand in groves and singly, not evenly.

## How it is built (src/world/coast.js)
| part | built |
|---|---|
| folds | up to 4.4 m either way, nothing at the road's verge or at the foot |
| ground | a column every 8 m, points shifted off the grid; every 2 m beside houses, streams and tunnel mouths, no relief there |
| earth bank | 1.6 m high, about 64 m out, its line wandering |
| turf | five greens in broad patches: pale on the spurs, deep in the hollows |
| scrub | faceted domes packed into the hollows |
| tall grass | drifts of seven-bladed tufts |
| rock | groups of blunt heads on some noses |

- **One height for everything.** `coast.ground(i, o)` reads the drawn facets, and `heightAt` uses it. Taking the
  smooth height instead left trees up to 5 m off the coarse facets.
- In autumn the season shader gives each tree a maple's colour by its red and blue. On turf that made a red and
  yellow patchwork. Grass is nudged to a value of its own (`straw`), which the shader turns to straw.
- Scrub and tufts share the mountain canopy's one mesh a chunk (`farMat`): no ink lines, no shadow cast.
- Trees that would stand on the sand or outside a grove still take their `rand()` draws but aren't drawn (`hush`).

## Checked (2026-12-27)
- `ground-test.js`, drawn ground against the height things stand at, 500 rays a stretch: no holes at 77773 480–740
  and 2150–2500, 34890 100–420 and 560–700, 2 and 5 500–800. Seed 42 500–800: one ray, at the road's shoulder
  (6.1 m). Off by more than 0.8 m: 0 to 3 rays a stretch. The largest (5–7 m) are 6–7 m from the centre line;
  the two on 34890 were the test missing the shoulder's own mesh.
- Building: 1.7 ms a chunk in the middle, 4.8 ms at most over seeds 2, 5, 42, 77773 (one early run had a single 22 ms).
- Drawing: 8.8 ms a frame with it, 9.0 without, so no difference that shows.
- A 2 cm step of the camera changes 0.46 % of pixels noticeably.
- Hole test 77773 2230–2350: 1 of 1620 rays, on the mountain side's cliff.
- Looked at in summer, autumn, winter and night; 1280×720 and 1920×1080; seeds 11, 34890, 77773. The English seafront is unchanged.
