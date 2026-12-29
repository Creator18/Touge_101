# Road paint (Japan and England; upgrade item 19)

**Identity:** two countries' paint. Japan: orange figures and an orange no-overtaking line, white dashes, words standing one
letter to a row with the first letter farthest off, slow-down marks into sharp bends. England: long dashes with studs that
lengthen, then double, as a bend nears; SLOW in one row; pale lemon double yellows; a village lane has no edge lines.
**Not this:** the same thin clean lines everywhere, a white 40, スピード side by side, words that glow at night.

## References (refs/road-paint/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 190 photos looked over (106 for this item, about 80 of Snake, Kirkstone and other passes seen small); 13 kept.
Drawings: Gifu's letter sizes, Kagoshima's slow-down marks, the UK Traffic Signs Manual ch. 5.
**Not found:** a photo of スピード落とせ itself, cat's eyes close up, wet roads at night, how anime draws paint.

## What real ones do
1. Japan's speed figures and no-overtaking line are ORANGE. A figure is about 5 m long and narrow, the foot of its 0 a thick bowl.
2. Words stand upright, a letter to a row, 2.4 m long; strokes across are about twice as thick as those along.
3. Old paint cracks crosswise every 10-20 cm and its outer edge is bitten; the word still reads.
4. Two diamonds (5 x 1.5 m) come before a zebra crossing.
5. England: warning marks (6 m, 3 m gap) before a bend, then a solid line beside a broken one, then two solid; a stud in the gaps.
   The narrow passes (Honister, Wrynose) have no lines.

## Built (src/world/paint.js)
`createPaint` -> `build(i0, i1, T)`: flat strips in the road's own mesh at 0.028, so rain, snow, night and tyre marks treat them
as road. No textures. Letters are strokes in a unit square (`G`), cut where they cross a sample so that they lie on the road.
All from hash(); wear follows the asphalt length it is on (`asphalt.length(i).age`): fainter, ragged, bits gone, letters split.
- Japan: `middle` orange in bends and tunnels, else 5 m on and 5 off, solid by crossings; 40 past the start and tunnels;
  before a bend under 38 m: leaning blocks or chevrons, スピード落とせ, 急カーブ or 徐行, where there is room; a zebra crossing
  with stop lines and diamonds in towns and villages; 止まれ before a level crossing; dashed edge along a lay-by.
- England: long, warn, up/down, double on moor and shore; short and near in the towns and lanes; SLOW before bends.
- Nothing is painted over another mark: see `clear`, `free`, `crossNear`.
- Words break our "English only" rule on purpose: they are the road, like the signs.

## Checks
`course.paintMarks(a, b)` lists every change of line, word, figure and crossing. `scripts/overlap-test.js` (build-zone) finds pieces
of road in one plane and different colours. 14 places on seeds 7 and 12: none, and no cracks.
Seeds: 7 (40 at 28 m, hairpin words 632-724, moor 5000-5250), 12 (crossings 806, 1308, 1620; level crossing 1064).

## Left out
Red surfacing round one lane of a hairpin, ghosts of old words beside new, zigzags at English crossings, SLOW on a red patch.
