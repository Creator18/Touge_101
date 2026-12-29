# City pavement and kerbs; England's flagstones (upgrade item 23)

Built 2026-12-28 (`src/world/pavement.js`). Researched 2026-12-28.

## Built
- **One kind to a city**, by hash of its stretch: `plain` (asphalt walk, kerb standing over it), `grey` and `pale` flags,
  `brown` and `red` blocks, `old` (an old capital: grey stone, no yellow). Gutter slab, kerb stones 0.15 m high, walk to the walls.
- **The kerb** is the palest thing beside the road; the gutter slab is darker. (Both were one khaki at first: no kerb was seen.)
- **Yellow strip** in most flag and block cities, beige, 1.2-1.5 m out: the poles stand at 1.8. Brighter, it fights the centre line.
- **The kerb sinks** at a konbini's or a car park's drive, and at a street's ends (over two samples).
- **England:** `boulevard` and `prom`: granite kerb, stones in courses *across* the walk, joints broken; the promenade has a
  brick edge under its railings. Plane trees stand in a square of earth with a stone rim (england.js).
- **Close to:** grates in the gutter slab, iron covers, weeds in the joints.
- **Cracks met:** stones of two courses meet halfway along a side, and a hairline there showed the sea: a stone-coloured bed lies
  2 cm under every walk. At a street's end the kerb's corners must come onto the old ground's corners (0.1 and 0.25 m out).
- **Test trap:** `old/other.js`-style comparisons need the old build really loaded: identical figures to two decimals mean they don't.
- **Look at it:** `course.paveMarks(a, b)`. Seeds: 7 (England: promenade 1700 m, boulevard 4400), 61 at 700 (brown), 56 at -2500
  (grey), 55 at 13200 (pale), 112 at -1350 (red), 50 at 1000 (plain), 51 at -600 and 50 at 14980 (old).
- **Not built:** street trees and shrub beds in Japanese cities, zebra-crossing kerb drops, a coping where a walk ends at a bridge.

Below is the research as it was written before building.

**Identity:** one pale kerb line, made of real stones, unbroken between a dark road and a quiet walk; it sinks at every drive.
Behind it the walk is laid in long bands *along* the street in Japan, in courses *across* it in England.
**Not this:** a yellow-striped carpet unrolled along every city; a kerb that is only a colour; England's walk as a chequerboard.

## References (refs/pavement/, titles, authors, licences and links in credits.txt)
115 photos fetched for this item and about 75 road photos from earlier items passed as contact sheets; about 40 looked at larger.
Tokyo (Suitengu, Hongo, Ginza, Hiroo, Roppongi, Shibuya), Kanazawa, Nagoya, Toyama, Kyoto, Matsuyama, the Hokuriku towns; Bath,
London, Cheltenham, Eastbourne, Weston, Llandudno (Wales, but the best-photographed promenade). 14 kept.

| file | place | shows |
|---|---|---|
| suitengu-pale-flags | Tokyo | pale centre flags, greyer block margins, a kerbed shrub bed at the road, two flush covers |
| kanazawa-kerb-drop | Kanazawa | a thick old kerb ending at a crossing; joints, dirt behind it, tactile patch faded to pinkish grey |
| hongo-brown-tactile | Tokyo | brown walk with a red band; tactile strip on the *wall* side, beige; grille by a tree |
| ginza-red-blocks | Tokyo | red and buff blocks, yellow strip mid-walk, dark cycle half; the loudest real kind |
| kyoto-plain-flags | Kyoto, near Jishoji | plain square flags right up to the kerb, no yellow, wet gutter |
| roppongi-night | Tokyo | blocks under shop light: bright pools, dark bed, dull iron covers |
| nagoya-rain | Nagoya | wet flags mirror sky and posts; joints vanish in glare |
| bath-pulteney-flags | Bath | wide walk, courses across it, broken joints, railings, lamp near the kerb |
| bath-lansdown-pennant | Bath | old purple-brown pennant, courses of unequal depth |
| bath-circus-mossy-corner | Bath | worn flags with moss in the joints, double yellow line, turning a curve |
| london-granite-kerb | Tottenham | 0.3 m granite kerb, a stone knocked out, plain tarmac walk |
| midlands-kerb-setts | West Midlands | kerb of separate stones on a curve, sett channel, blue brick walk |
| weston-promenade-slabs | Weston-super-Mare | broad slabs in courses, buff and grey-violet mixed, low wall |
| eastbourne-brick-edges | Eastbourne | grey middle between red brick edges, railings: a promenade in three lanes |

## What every real one does that ours doesn't (the brief)
1. **The kerb is a thing**: separate stones with a top and a face, usually lighter than both road and walk. Ours is a 6-pixel dark strip.
2. **It sinks** to 2 to 5 cm at drives, car parks and crossings, then rises again. Ours never moves.
3. **A pale concrete gutter strip** (0.3 to 0.5 m) lies at its foot in Japan, with a dark grate now and then. We have bare road.
4. **Bands along the walk**: kerb, a strip for posts, trees and shrubs, the walk itself, a margin at the wall. Ours is one even grid.
5. **The tactile strip belongs to the middle or the wall side**, about 0.6 m off the property line, and only on some streets. Ours
   lies 0.3 to 0.6 m from the kerb, in every city, one hard yellow line for its whole length.
6. **Many city walks are plain asphalt**, the road's own grey (Matsuyama). Only the kerb tells them apart.
7. **Old quarters use grey or natural stone.** Kyoto's own guide asks for greys and earth colours, plain rectangles, joints along the street.
8. **England lays courses across the walk**, stones of different length, so joints break. Ours are 2 m squares of random colour.
9. **Things are set in it**: iron covers, patches, coal holes, a tree's square. A few, not many.

## Real sizes
| thing | real | source |
|---|---|---|
| Japanese kerb stone | 0.15 wide at the top, 0.19 at the foot (heavier: 0.18, 0.23), 0.60 long (2.0 m also made) | Kawasaki, Tottori |
| kerb top over the road | 0.15; up to 0.25 by bridges and tunnels | MLIT |
| walk over the road | newer walks 0.05, with the kerb standing above both; older ones level with the kerb top | MLIT; photos |
| lip at a crossing / a drive | 2 cm / 5 cm | MLIT |
| drive's slope across the walk | 0.75 m, when the walk is 0.15 high | MLIT |
| ramp along the street | 5 %, 8 % at most: 0.10 m takes 2 m | MLIT |
| crossfall | 2 %, porous paving 1 % | MLIT |
| flags; blocks | 0.30 square, 6 cm thick; blocks about 0.10 x 0.20 [size by eye] | Kitamura; Tokyo |
| tactile | 0.30 wide; 0.6 off the property line; dots 2 rows (0.6), 0.3 back from the kerb | Osaka |
| street trees | 6 to 8 m apart, big ones 10 to 12; pit edging 0.15 wide | Osaka pref.; Kawasaki |
| Shijo-dori walk, Kyoto | 3.5 m, widened to 6.5 | Kyoto |
| London kerb | granite, 0.30 wide | Kensington |
| English courses | 0.60 deep, square to the kerb, random lengths; joints 6 mm | Camden, City of London (both read as search summaries) |
| Bath courses | 0.75 x 0.60 (43 %), 0.45 x 0.60 (37 %), 0.45 square (20 %) | Bath manual, 4.21 |

## Values and colours (medians; use the **relation to the road**, not the raw hex)
| part | sampled | against its road |
|---|---|---|
| Japanese kerb and gutter, dry | `#85877c`, `#8f8f85` | 1.7 times as light |
| same, wet and dirty | `#7f898a` | 0.95: it can vanish |
| asphalt walk | `#4a4a40`, `#423a37` | 0.85 to 0.95 |
| grey flags / pale flags / Kyoto's plain ones | `#8f9da8` / `#dcdde2` / `#968976` | 1.1 / 1.25 / 1.5 |
| block margin | `#b4b3b8` | 1.0 |
| brown walk / its red band | `#796b68` / `#8b6364` | road in shade, not compared |
| red-buff blocks | `#bfa491` | not compared |
| tactile: weathered / fresh yellow | `#ab9587` / `#f7d52b` | the first is far commoner in these photos |
| London granite / tarmac walk | `#d4c5be` / `#8f897d` | 1.85 / 1.25 |
| Bath: newer flags / pennant / old mossy flags | `#b19e97` / `#6a6061` / `#7b7672` | the last 1.5 |
| Weston slabs; Eastbourne brick / grey | `#787379`; `#8e808f` / `#969293` | no road in view |
| Llandudno red tarmac | `#968279` | no road in view |

`#a7a196` for England's flags sits between Bath's new and old ones: keep it as the middle. `walkTex`'s `#cdc8be` is right only for the pale kind.

## What the driver sees
At 720 lines, 58°, camera 2.2 m up:

| ahead | 1 m across | 1 m along | a 0.15 m kerb top | its 0.15 m face | a 0.60 m kerb stone |
|---|---|---|---|---|---|
| 6 m | 108 px | 40 px | 16 | 16 | 24 |
| 10 m | 65 | 14 | 10 | 10 | 9 |
| 19 m | 34 | 4 | 5 | 5 | 2 |

So **kerb and bands read a long way off; joints only within about 15 m.** A 1 cm joint is under a pixel at any of these: draw it 3 cm
or leave it to the texture's mip levels. English courses run across, so they fade first; the kerb must carry that street.

## Joints
| where | what happens |
|---|---|
| kerb foot | gutter slab, or in England setts or a thin line of dirt; damp, leaves |
| kerb to walk | a dark line; asphalt sags or cracks along it, weeds |
| walk to wall | a margin of half blocks or cement, dirt, a step or sill |
| drive, konbini, car park | kerb sinks over 1 to 2 m each side; the walk dips with it or changes to asphalt |
| crossing or side street | kerb curves away in short stones; two rows of dots |
| bridge, tunnel, city's end | the kerb runs on, or ramps down to the edge line; it never stops as a cut block |
| tree, post | a square of earth, grille or shrubs with its own low edging |
| promenade to sea | paving, then the coping or a brick edge with the railings in it; no gap |
| England, corner or crescent | wedge-shaped stones, or one direction butts against the other |

## Kinds to build (they differ in outline or in bands)
Japan, one kind to a city by `hash`, never mixed along one street:
1. **Regional**: low asphalt walk (0.05), pale kerb standing 0.10 above it, gutter slab. Two dark planes and one bright rib.
2. **Flagged**: walk level with the kerb (0.15); grey or pale 0.30 flags, darker margins; beige tactile strip toward the wall.
3. **Blocks**: like 2, red-buff or brown with a band; the only kind with a strip near yellow, dulled.
4. **Old capital**: plain grey stone flags, granite kerb, no yellow, no pattern.

England:
5. **Boulevard**: 0.30 granite kerb, 0.12 up; flags in courses; a square round each plane tree.
6. **Promenade**: three lanes along it: kerb, broad slabs or red-grey tarmac, a darker brick edge under the railings.

## Wear, weather, seasons
- First dirt at the kerb foot and behind it, then stained and patched walk, then sunk or tilted stones; a missing kerb stone is rare.
- England: moss in the joints of quiet corners, darker flags under trees. Leaves gather in the gutter first.
- Rain: flags mirror sky and lamps, joints vanish, the kerb loses its contrast; the gutter shines.
- Night: pools under lamps and shops; the kerb catches the headlights. No light of its own.
- Snow: trodden and grey-blue on walks, a ridge along the kerb. Top faces whiten by `uSnow`, so **the kerb's upright face is
  the only line left**: give it its own dark enough colour.

## Prints, anime backgrounds, games
No source was found that explains how any of them draws a pavement: this is my judgement. A light top, a mid face,
one dark line at the foot; joints only near the viewer and only some of them; covers as single dark shapes. Game kits sold for city streets are
split the same way: straight kerb, curved kerb, ramp, slab (seen in listings, not used).

## What the game draws today
Names in `src/world/world.js`; line numbers move.

| what | where |
|---|---|
| city walk: one flat quad 2.0 x 2 m a side, HALF+0.35 to `TOWN_WALL`, 0.15 up, plus a kerb face | "A city's pavements" (about 3380) |
| its texture: 0.25 m grid, yellow strip, dark kerb strip | `walkTex` (about 1126), `walkMat` |
| old capitals use the same | `oldOf` is not asked there |
| small towns and industry: tinted ground, no kerb | `TOWN_M`, `TOWN_V`, `case 'pave'` |
| England: ground cells `prom`, one of three colours each at random | `case 'prom'` (about 1597); `SHORE_V`, `BOUL_M`, `BOUL_V` |
| trees, benches, railings on it | `england.js`: HALF+2.5, +4.4, +5.45 |
| barrier | `limit()`: city `TOWN_WALL` - 0.15, England HALF+1.0 |

**Wrong:** the brief's nine points. The walk also stops dead where `on(j)` ends (before bridges and tunnels); England's kerb is a 15 cm slope
in the flags' own colour; plane trees grow straight out of the paving.

**Works, keep:** the height and place of the kerb; the walk meeting the walls exactly; one small texture for joints (cheap, and it
fades by itself); `#a7a196`; England's lamps, benches and railings standing in lines.

**Must not change:** `limit()` and `surface`; the 6.85 m wall line; what `rand()` is asked and in what order (`colourOf` draws for
`prom` must still be drawn); poles at `TOWN_WALL` - 0.55 and lamps. Everything new from `hash(ch(...))`.

## Build brief, large to small
1. **Kerb**: own geometry and colour, top 0.15 to 0.18 (England 0.30), upright face, chamfer left out. Tone by runs of 4 to 8 stones, a little
   by stone. A dark line at the back.
2. **Gutter slab** (Japan) from the road's edge at HALF to the kerb: the 0.35 m already there. Pale, one dark grate every 20 m or so. Match item 21's lips.
3. **Kinds** by city; old capitals always kind 4. Walk split into two or three bands along the street, each one flat tone plus its joints.
4. **Tactile** at about 0.75 m from the wall (0.6 m clear), beige in most cities; never in kinds 1 and 4, never in England.
5. **Drops** at plots of type `konbini` and `lot`: 4 to 6 m at 5 cm, 2 m ramps each side (one sample). The plot's type is
   chosen later in the code than the walk: ask the same hash, don't reorder.
6. **Ends**: ramp the whole section to the ground over the last 4 m before a bridge, tunnel or the city's edge.
7. **England**: one colour for `prom` ground, then courses as a texture strip or as geometry: 0.45 to 0.75 along, 0.45 to 0.9 across, no joint
   carried over from course to course. Colour by course, few odd stones. Brick edge under the railings, squares of earth at the plane trees.
8. **Details**: one or two covers a chunk, a patch now and then; England a coal hole outside some doors.
9. **Quiet**: no bright yellow beside the car, no pattern you notice before the shopfronts, no white kerb brighter than the edge line.

## Risks
- **Shimmer**: fine grids at a low angle. Mip levels and anisotropy on, joints of low contrast, nothing under 3 cm in geometry.
- **Ink**: kerb top, face and back make three parallel creases; `walkMat`'s limit is 32° (upright faces do get a line). Keep one.
- **Z-fighting**: walk 1 to 2 cm over `prom` ground will flicker far off. Drop the ground under it, or let the strip own those rows as `verge.js` does.
- **Cracks**: at drops, ends and the sea wall's coping (`shingle.js`). Run `crack-test.js`.
- **Autumn**: the season shader turns pinks and greens; red-buff blocks, moss and Eastbourne brick need checking.
- **The kerb has no physics**: a car glides over 15 cm. A truer kerb makes that plainer.
- **Cost** is not measured; the kerb is about 6 triangles more per 2 m a side before stones are split.

## Ask the user first
1. Old capitals: grey stone without the yellow strip? `oldcap.md` says only that the pavement stays stone-coloured.
2. Should a kerb be felt (a bump, a scrape, less speed)? It changes driving, so not part of this item unless wanted.
3. Street trees and shrub beds in ordinary cities? They'd stand on the 2 m walk, inside the barrier, where the car can go. I'd leave them out.
4. Promenade: stone slabs (Weston) or red-grey tarmac with brick edges (Llandudno, Eastbourne)? I'd take slabs with a brick edge.

## Not found
- Commons stopped the last batch: its server said the downloader didn't meet its robot policy. It wasn't retried. About 30 planned photos
  are missing, among them Eastbourne, Cheltenham, Brighton, Bath and other promenades.
- Promenade slab sizes in writing; the width of Great Pulteney Street's walk; Kyoto stone sizes; how often Japanese cities use each paving;
  the snow ridge at a kerb in a good photo; any drawn or game reference.
- Photo colours are not corrected for light; two have a cast (Kanazawa blue, Hongo pink).

## Written sources
- [MLIT, footway structure standard](https://www.mlit.go.jp/kisha/kisha05/06/060203/03.pdf);
  [Kawasaki, blocks](https://www.city.kawasaki.jp/530/cmsfiles/contents/0000071/71088/R07.07.block_250401.pdf);
  [Tottori, kerbs](https://www.pref.tottori.lg.jp/secure/1016668/H27_bsc.pdf) (summary only)
- [Osaka, tactile paving](https://www.city.osaka.lg.jp/kensetsu/cmsfiles/contents/0000080/80701/04-1husetu-houhou-1.pdf);
  [Osaka prefecture, planting](https://www.pref.osaka.lg.jp/o130070/dorokankyo/hyojunsekei/hendourokouzou4.html);
  [Tokyo, footway sections](https://www.kensetsu.metro.tokyo.lg.jp/documents/d/kensetsu/2026-01-19-105432-647);
  [Kitamura, flags](https://pr.www.ipros.com/en/kitacon/product/detail/2000528018) (summary only)
- [Kyoto, street design guide](https://www.city.kyoto.lg.jp/kensetu/cmsfiles/contents/0000077/77201/100323sisin.pdf), its pp. 11 to 16;
  [Kyoto, Shijo-dori](https://www.city.kyoto.lg.jp/tokei/cmsfiles/contents/0000249/249763/04.pdf)
- [Bath streetscape manual](https://bathnes.gov.uk/sites/default/files/2020-01/streetscape_manual_adopted.pdf), 4.17 to 4.36;
  [Paving the Way](https://buildingconservation.com/articles/paving02/paving02.html);
  [Kensington, ground surfaces](https://www.rbkc.gov.uk/media/document/chapter-3---ground-surfaces)
- Summary only: [Camden](https://prod-web-assets.camden.gov.uk/documents/d/guest/ld82-camden-streetscape-design-manual) (refused the page itself),
  [City of London](https://democracy.cityoflondon.gov.uk/documents/s193195/231026%20CITY%20PR%20TOOLKIT-FINAL%20DRAFT%20markup.pdf)
