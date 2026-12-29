# Tea rows, soil and frost fans (茶畑; upgrade item 14)

**Identity:** rolling hills combed with long clipped rows, in a patchwork: one field's rows follow the slope, the next
one's climb it. Pale earth paths part them, and a thin wood of frost fans stands over them, all looking one way. The
bay and the mountain across it.
**Not this:** straight round-topped pipes laid along the road on brown ground; a fan every so many metres like lamp posts.

## References (refs/tea/, titles, authors, licences and links in credits.txt, 2026-12-27; shizuoka.txt is the older list)
156 photos fetched and looked over (Shizuoka, Makinohara, Kakegawa, Fuji, Yame, Kyoto, Gifu, roadsides, fans); 12 kept.

## What real ones do (and ours didn't)
1. Rows are wide pillows, nearly touching: a thin dark gap, hardly any soil seen between them. Soil shows on the paths.
2. Fields lie at angles to each other, so the comb changes direction from one to the next.
3. The hill rolls, and the rows show its shape.
4. New leaf is bright yellow-green on top with dark sides; summer is darker, winter dull bronze.
5. Some spring fields lie under black nets. Just-picked ones are cut to a duller, browner green.
6. A frost fan is a thin pole of 6-7 m, a finned motor on a short arm, blades tipped down over the rows. All face alike.
7. Small board sheds with tin roofs; a wood of dark trees at the field's upper edge.

## What is built (src/world/tea.js)
- Both sides of the road: inland to 82 m, seaward to a scrub and pine bank over the shore. Rows 1.7 m wide, 1.86 m pitch.
- The ground is a net, a point every 4 m along and at `OUT[side]` across. Everything is stood on its facets (`spot`).
  `OUT` must hold every offset of `OFFS` and of the mountain's `ROWS`, or the seams open.
- Fields in tiers (`LINES`), each tea, wood, grass or shed. Farm lanes climb through every 88 samples or so.
- Plain low rows everywhere; within 15 m of the road rounder, lumpier ones over them (`dress`).
- The year is in the shader (`teaMaterial`): new leaf, black nets on about 13 % of fields in spring, picked fields in
  summer, bronze in winter, snow on the row tops.
- Sheds have the door toward the road.
- Dev: `course.teaMarks(a, b, side)` (`a` must lie inside the tea), `course.teaOwn(i, side)`, `course.teaThings(a, b)`
  (heights before the road's rise: add `course.elevation(z)`); `tea(a, b)` in `hole-test.js`.
- To look: seed 13 (370-1392 m), 1 (920-2822), 19 (616-2240), 42 (1628-1880), 44 (680-2450).

## Checked (seeds 1, 13, 19, 42, 44: 10 places)
- `tea()`: nothing missing in about 105,000 points each; its control fails as it must. Crack test: 0.
- Placing height against drawn ground: none off by over 0.8 m, worst 0.51 m.
- Clash audit (seed 13, 420-860 m): nothing of the tea's; only lamp arms over the road and pole crossarms, as before.
- Speed (seed 13, two runs each): frame 5.8-8.4 ms (6.4-8.9 before), triangles 1.14-1.28 M (1.18-1.33), first build step
  247-261 ms (328-339). A 2 cm step sideways changes 2.4-2.5 % of the picture (2.2-2.3 before).
- Seen in all four seasons, rain, a blizzard and at night. Not driven at speed.
