# 164. Shading built from many strokes

Asked for by the owner, 2026-12-30: the car's striped shadow is good manga shading; more of that in the engine. Built the same day, on the page studies
in `line-shadow.md` and `line-materials.md` (item 126).

**What was wrong:** the scenery had strokes already, 1.2 px wide, pale, and gone by 150 m. At 1280x720 they could hardly be seen: shade read as flat paint.

**What was learned**
- Tone comes from layers of strokes ([kakeami](https://www.japanesewithanime.com/2020/03/kakeami.html), search extract).
- One direction must lead. A first version crossed two layers everywhere and looked like wire netting. The car's shadow works because its strokes are bold and parallel.
- Strokes stay on the surface, and every other one drops out with distance ([Praun and others](https://hhoppe.com/proj/hatching/)): kept from before.

**As built** (`HATCH` and the INKED block in `src/cars/kit/materials.js`; `setHatch({...})` changes it live)
- Down the slope of each face, one layer in all shade, fuller and thicker the deeper; more strokes almost along it, in patches; only in the darkest a few patches cross it.
- 1.7 to 3.4 px wide at 720 lines, at least 10 px apart, in bundles with bare gaps, firm at the head and thin at the tail. Out to 260 m, thinning from 90.
- Buildings and things 0.7 as strong. Level ground, the road above all, stays calm: one way across, fewer, paler. Lit faces clean, a few ticks on lit rock. The shade's own colour is 7 % lighter, since the strokes carry the dark.
- Cars keep their dot tone.

**Checked:** gorge, village, stone village, downs, moor, town by day; evening; night; snow and rain. Cost about 1.3 ms a picture at 1920x1080 in the rockiest view, against no strokes at all (4.8 to 6.1 ms, middle of 8 rounds; noisy).
Moving the picture a third of a pixel changes 2.9 % of pixels, 1.9 % without strokes: more edges, so more change.
**Not checked:** a weak laptop, a long look at speed by eye, the harbour, port and tea fields.
