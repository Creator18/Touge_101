# The top of a cliff, where rock turns to wood (upgrade item 4)

**Identity:** the wood coming right to the rock's edge and leaning over it: scrub on the lip, trees close
behind at uneven heights, the rock's own heads bare in the gaps.
**Not this:** a mown green slope over a wall; a row of grass teeth; bushes set out one by one.

## References (refs/clifftop/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 150 thumbnails from nine places in Japan (Sōunkyō, Kurobe, Sandanbeki, Kitayamazaki, Yabakei, Tōjinbō,
Geibikei, Iya, Ryūōkyō) looked through; these twelve show the most.

| file | what it shows | take from it |
|---|---|---|
| soun-3, soun-8 | Sōunkyō from the road | the driver's view: scrub on the lip, dark spires above, sky between |
| soun-6, soun-11 | the same, close | crowns hang over the edge and hide it; green runs down a cleft |
| kita-4, kita-8, kita-16 | Kitayamazaki | **red pine**: bent trunks leaning out, flat pads against the sky |
| yaba-1, yaba-6 | Yabakei | bare heads of rock standing out of the green |
| kurobe-13, geibi-16 | Kurobe, Geibikei | green and rock in patches, not a line |
| sandan-10 | Sandanbeki | low scrub right on the brink |

## What real ones do (and ours didn't)
1. No lawn. The wood starts at the edge; ours began 10 m back.
2. The edge itself is seldom seen: scrub covers it for 20–40 m, then a bare gap.
3. Heights are uneven, low in front and tall behind.
4. Under the crowns it is dark.
5. Broadleaf, pine and cedar each keep to their own stretch, with a few strangers.

## Sizes (m; judged from the photos)
| part | built |
|---|---|
| scrub on the lip | 1.3–5 across; half small, one in five big |
| swags down the rock | 2–5 bushes, 1–4 down |
| trees | four rows from 1.6 to 12 behind the edge; 2.6–4.8 tall in front, 6–11 behind (cedar a quarter taller) |
| lean of the front rows | up to about half their height, outward |
| rock heads | 1–4 tall, in the bare gaps only, not behind nets |

## Colours
Broadleaf as the roadside trees; pine `#3a5f45`, cedar `#2c5240`, pine bark `#8a5a42`; wood floor `#455a30`.
The pine and cedar are bluish on purpose: the season shader then leaves them green in autumn.

## Learned building it (src/world/clifftop.js)
- **Row the trees in cells** with a jitter: spaced without comparing neighbours, and the same from either chunk.
- Bake the shade into each shape (dark below, a tone a lobe). From the road you look up at undersides.
- Rock heads stood in a row read as tower blocks. Few, broken, tapered, sunk and leaning, in the rock's own grain.
- Small bushes get a third of the facets of big ones: nobody can tell from 25 m below.
- Placed by `hash()`, not `rand()`: nothing else along the road moved.
- Cost (seed 77773 near 1,800 m): up to 23,400 triangles a chunk, 150,000 more in view (406,000 → 557,000), under 2 ms in any one step;
  the frame time did not change on the Mac it was measured on (4.1 ms).
