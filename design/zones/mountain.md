# The mountain above the cliffs, and the ridge line (upgrade item 5)

**Identity:** steep spurs and gullies wrapped in one closed wood: round broadleaf crowns, and dark blocks of
planted cedar with straight edges. Rock towers near the peaks.
**Not this:** a mown green hill with toy trees dotted over it; long streaks from a single point; a brown patch at random.

## References (refs/mountain/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 140 photos looked through (Iya, Haruna, Myōgi, Irohazaka, Yoshino, Tanzawa, Totsukawa, Okuchichibu, Usui).

| file | place |
|---|---|
| iyav-5, iyav-9, iyav-13, iyav-14 | Iya valley |
| akina-2 | Haruna |
| irohaz-5, irohaz-15 | Irohazaka |
| myogi-13 | Myōgi: rock towers out of the wood |
| yosh-5 | Yoshino |

## What real ones do (and ours didn't)
1. Spurs come down from a rising and falling ridge, with V-shaped gullies between and small ribs on the big ones.
2. The wood is closed. No lawn shows.
3. Cedar plantations are darker, pointed and cut off in straight lines; the wild wood is lighter and round.
4. The skyline is bumpy with crowns.
5. Crags near the crest; now and then a landslip's scar down a gully; a patch of young trees.

## How it is built (src/world/mountain.js)
| part | built |
|---|---|
| spurs | 25 m either way, a gully each 70–140 m; ribs 4.5 m; both fade to nothing at the cliff's top |
| ground | a column every 8 m, 16 rows out to 950 m, dark floor |
| crowns | 5.4 m apart near, 7, 10, then 15 m past 260 m; more to a cell on a steep flank |
| cedar | 40 % of blocks about 60 × 68 m, two trees to a cell; young trees 5 % |
| rock towers | up to one group in 80 m of road, 95–210 m in, on a spur's back |
| scars | rare, 6–11 m wide at most, in a gully's bed |

- The crowns are one mesh a chunk (`farMat`): no ink lines (dense ink turns black), no shadow cast. Facets facing
  inland are left out: the road is never on that side.
- Crowns stand on the ground mesh's own columns. Sampling finer than the mesh buries them.
- Spurs steeper than about 60° leave bare ground however many trees stand there. Widen the spur, don't add trees.
- Each crown keeps one autumn colour: the season shader picks by red and blue, so every facet is nudged to the same pick.
- England's fells, tea, cities, the industrial bay and the causeway keep the older plain facets. Beside them the
  relief fades out and the edge lies exactly on theirs. City hills and the slope above the tea have trees too.
- The 70 scattered trees a chunk are no longer drawn there, but still take their `rand()` draws, so nothing after them moves.

## Checked (2026-12-27)
- Canopy vertices against house, town and harbour footprints at 7 places on seeds 2, 5, 42, 34890: none inside.
- Hole test: clean at seed 2 340–460 and 77773 1130–1250. At 77773 2000–2120, 9 of 972 rays go in behind a
  splinter of roadside rock on a tight bend. That is cliff.js, not the mountain; no sky shows.
- Building: 2.6 ms a chunk in the middle, 5.7 ms at most. 275,000–290,000 triangles in all; 0.2–1 ms a frame.
- Looked at in summer, autumn, winter and night; 1280×720 and 1920×1080.

To look: `course.mountainMarks(0, 6000)` lists the towers and scars.
