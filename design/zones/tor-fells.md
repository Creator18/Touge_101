# The Tor and the fells (England)

Built 2026-12-28 (`src/world/backdrop.js`). Researched 2026-12-28. Read with `england.md` and `moor.md`. The real hill is never named in the game.

## Built
Three overlapping walls of fells with rock high up, bracken, heather, snow line and moving cloud shadow; the Tor a lopsided whale's back with seven thin terraces, trees and roofs at its foot, and a 46 m roofless tower with sky through its arch.

**Identity, the Tor:** a lone smooth green hill shaped like a whale's back, long slope one side and short the other, thin level steps round it, trees at its foot, one slim roofless tower at the top.
**Identity, the fells:** one unbroken mountain wall, valley cut into it like a U, spurs overlapping one behind another, each paler; brown-green below, grey rock above.
**Not this:** a round stepped wedding cake; a squat box tower; rows of domes with a cone on each; sharp alpine peaks.

## References
**About the photos.** Kept pictures are public domain or CC0. Many of the photos studied are on Geograph (CC BY-SA 2.0). Its robots
file turns away named crawlers; I found that only after the photos had been fetched. So no copy is kept
here, nothing more was fetched, and they are given as links to open by hand. Colours marked G were sampled from them. **For this item no picture could be kept at all**: open every link below.

| photo | take from it |
|---|---|
| Tor from the town side, https://www.geograph.org.uk/photo/2919219 | **the one to build from.** Shoulder on the left, summit, longer slope to the right; path as one pale line; full trees and roofs hide the whole foot; tower about 2.5 times as tall as wide, narrower at the top |
| Tor over fields, https://www.geograph.org.uk/photo/1322639 | long back, **six or seven thin level lines** seen as light and shade; tower dark against cloud; hedges below |
| across the wet levels, https://www.geograph.org.uk/photo/730915 | how it sits alone on flat land |
| in mist, https://www.geograph.org.uk/photo/403126 | one flat grey-green shape with a paler tower; land under it gone |
| closer, https://www.geograph.org.uk/photo/3567950 | corner buttresses, belfry opening, open arch right through the foot |
| Wasdale, https://www.geograph.org.uk/photo/7538701 | **the one to build the fells from.** Five hills like stage flats, left and right by turns, dark at the sides and palest in the middle, one lit by the sun while the others are in cloud shadow; level valley floor with trees and walls |
| Langdale Pikes, https://www.geograph.org.uk/photo/5984076 | knobs and gullies on one continuous mass |
| Howgills, https://www.geograph.org.uk/photo/8142593 | the smooth kind: folded, rounded, no rock |
| across an estuary, https://www.geograph.org.uk/photo/4063928 | far fells: one flat pale blue shape, long and low |
| snow on a fell, https://www.geograph.org.uk/photo/5648109 | snow by height, brown under it, ragged line |
| cloud below the tops, https://www.geograph.org.uk/photo/7333383 | flat white fog on the valley floor, cloud resting on the summit |

46 Tor photos and 72 fell photos were looked over; some opened large, the rest judged from small copies.

## What every real one does that ours doesn't (the brief)
1. **The Tor is lopsided.** Ours is a stack of round tubes, the same from every side but for a flattening.
2. **The steps are thin lines on a smooth hill**, seven of them, shown by light. Ours are thick stripes of two greens in turn.
3. **Its foot is hidden** by trees, hedges and roofs. Ours stands bare on a disc.
4. **The tower is slim and open**, with battlements and sky through its arch. Ours has a solid lid and a dark box for the arch, and at **5.6 px high and 2.4 px wide** cannot be read.
5. **Fells join.** Ours are 28 half domes with gaps between.
6. **They overlap in spurs**, each layer paler. Ours pale with distance, but no spur shows.
7. **Rock comes at the top and in gullies**, not as a separate cone.
8. **Cloud shadow** picks out one hill and darkens the next.
9. **Season and hour.** Ours has one summer colour and a fixed day-blue haze.

## Real sizes
| thing | real | ours |
|---|---|---|
| Tor, height above sea | 158 m, rising from land near sea level | 285 m, 3 km away: 5.4°, 62 px |
| terraces | seven, about even in depth | seven bands |
| tower | three storeys, corner buttresses, belfry openings; about 2–2.5 times as tall as wide (judged from photos) | 11 by 26 m |
| highest fells | 978 m; others named on the page 899 m and 950 m | 240–760 m, 2.3–4.9 km away |
| one great crag | 210 m of rock face | none |
| fell country | about 51 by 64 km | 9 km of backdrop |

## Colours
Not sampled for this item: hill colours in photos depend too much on the hour. Start from the realm's own palette in `england.md`: grass `0x6f9043 / 0x7a9a4a`, fell `0x6f7a4c / 0x7b7f55 / 0x66704a`, rock `0x8b8579`. Add bracken russet for autumn and winter on the lower third, and a grey-violet for heather in late summer.

## Kinds
**Craggy fell** (knobs, gullies, scree fans), **smooth fell** (folded like cloth, no rock), **long flat-topped edge** (a level line with one step). Use all three in one skyline.

## From the driver's seat
62 px of hill: steps of 1–2 px each will just show, as lines. A tower must be about 45 m tall and 18 m wide to give 10 by 4 px, enough for a slot of sky and two notches in the top. Fells 3–14° high: skyline, three layers, five or six big gullies each. Nothing finer.

## Seasons, night, weather
Winter: snow above a line at about half height, thicker in gullies, summits white. Autumn: russet below, green gone. Night: fells one black-blue shape, tower against the sky. Rain: only the near spurs. Mist: levels gone, Tor afloat. The backdrop today takes none of this.

## Prints, painting, games
Hiroshige's morning-mist sheet (refs/weather/morning-mist) shows exactly the way to layer: two or three flat greys, no inner line. No game was looked at for this sheet.

## What the game draws today
`backdrop` in england.js: one merged mesh, one material, one mirror. **Works:** a lone hill with a tower tells you at once you have changed country; it stands clear of the fells. **Wrong:** points 1 to 9.

**Must not change:** bearing 0.42, a clear gap round the Tor, single draw plus mirror, blend between realms, `rand()` order for anything drawn after it.

## Build brief, large to small
1. **Fells as three strips** (near 2.5 km, middle 3.5 km, far 4.8 km), each a continuous skyline with spurs pushed forward so that overlaps show. About 50 columns by 5 rows. U-shaped gap where the levels run through to the Tor.
2. **Live haze** as for Fuji (`fuji.md`, brief 1).
3. **Tor as one height shape**: a ridge line 500 m long, highest at two thirds, cross-section steeper on one side; faces cut in level rings so each terrace is a narrow flat (lit) over a steep (shaded).
4. **Skirt**: dark tree masses and three or four pale roofs round the foot.
5. **Tower**: four tapering corners, open top with notches, see-through arch, height per question 1.
6. **Rock and gullies**: vertex colour by height and by hollow; one big crag.
7. **Season**: snow line and bracken as uniforms.
8. **Cloud shadow**: one slow broad noise, two tones, over the fells only.

**Budget:** about 3,000 triangles, one draw and one mirror as today.

## Risks
Too much detail in the distance fights the road. The Tor made taller could look like a real place's portrait: keep the position and surroundings ours. Mirror height is 300 m; a taller tower may be cut off in it.

## How to check
From the long shore road between realms, from the moor pass and from the village; four seasons; grey-scale for layers; look for sky through the arch at 720p.

## Questions
1. Make the tower about 45 m, nearly twice its present height, so it reads? *Recommend yes.*
2. Tor's whale-back in place of the even cone? *Recommend yes; it is what makes it look real.*
3. Snow on fells through the whole winter, or only when it snows? *Recommend tops white all winter, lower with snowfall.*

## Not found
Exact tower measurements. An open photo that can be kept here.

## Sources
Encyclopedia pages on the hill and on the Lake District; Geograph links; `src/world/england.js`; `england.md`; `moor.md`.
