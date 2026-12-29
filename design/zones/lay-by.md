# Lay-by and scenic parking bays, wheel stops (upgrade item 24; 路側駐車帯, 展望駐車場, 車止め)

Built 2026-12-28 (`src/world/layby.js`). Researched 2026-12-28.

## Built
- **Four kinds.** `slant`: six bays at 45°, two dark stops each, a brown fence behind the rail, picture board, name post 展望台.
  `along`: four bays 6 x 2.5 m beside the road; always this one where a cliff stands behind, then without board, post or bench
  (they faced rock). `shrine`: no bays, one stone platform. `pull`: England, 3.5 m deep, a P board and a bin.
- **The ground** is its own older, paler asphalt: cracks, dirt at the back, tyre arcs, worn lines. The road's edge line runs on
  solid past it and is dashed only at the mouths (`paint.js`; England's is dashed throughout).
- **Things stand at one end on concrete pads**, the view is left open; lamps and P board stand behind the rail.
- **Parked cars**, faceted: kei, hatch, wagon, sedan.
- **All of it is solid.** `world.solids(x, z)` gives boxes; `drive.js` `collide()` tests the car's whole outline against each and
  pushes it out the shortest way. A point test let a car hit at 20 m/s sink 1.8 m into a parked one.
- **England's pull-ins** are put on long moor straights after the road is laid (`path.pullins`): the road's own shape is unchanged.
- **Lessons:** stops in the research's grey vanished: darker faces, a little larger. Asphalt near the road's own tone read as
  road: paler. A green car turns orange in autumn: no green paint. A lifted object needs one `anchor`, or it bends with the slope.
- **Look at it:** `course.layMarks()`. Seeds (m): 5 at 968 (slant), -1112 (along, cliff), 8582 (England); 9 at -924 (slant), 1188
  (shrine); 21 at 1630 (along), 532 (shrine); 8 at -444 and 3 at 1004 (cliff behind).
- **Not built:** a kerbed island between road and lay-by, bus bays, pools of rain at the back, leaves in the corners.

Below is the research as it was written before building; "today" and "ours" in it mean the old lay-by.

**Identity:** the road's edge line runs straight on and the asphalt simply goes on past it: an older, paler, cracked pocket with
a low kerb and the guardrail bent round its back, a few worn white bays, two short dark concrete blocks to a bay, one wooden
name post, and nothing between you and the view.
**Not this:** a clean grey rectangle with thick white bars lying on it; a supermarket car park; a row of furniture in front of the view.

The asphalt it leaves is `asphalt.md`, its lines `road-paint.md`, the kerb behind it `verge.md`.
Left to their own items: guardrail (43), lamps (45), vending machines (49), rest house (50), bench (51), wayside shrine (56).

## How good this research is: thin on photos
Commons refused automated requests part-way (2026-12-28), so fetching stopped. **115 pictures were fetched for this item and most
turned out to be town car parks.** About 700 road photos already on disk from items 7, 9, 18 and 19 were then gone through as
thumbnails. Together only **about 30 show a roadside pull-out or viewpoint lot**, at 12 or so places; 25 were looked at larger,
none above 960 px. The written sources are strong and carry the sizes.

**Still wanted:** a wheel stop close up, front and end; a slanted-bay viewpoint seen from the road; a lay-by from above; one at
night, in snow, in heavy rain with puddles, with autumn leaves; a chain-fitting place (チェーン着脱場); a lay-by's two ends close
up; Haruna, Tsubaki Line and Okutama meeting places; a wooden fence's foot. English lay-bys: Horseshoe Pass, A169, B6479 Langcliffe, A4086.
**Not found in writing:** the standard distance from a bay's end to its wheel stop; how anime draws these places.

## References (refs/lay-by/, titles, authors, licences and links in credits.txt)
| file | place | shows |
|---|---|---|
| toge-1 | Asahi Pass, Ibaraki | **the bay's end**: two stops to a bay, worn line, short box-beam barriers with gaps, pipe fence, view |
| toge-2 | the same, from the road | lot parted from the road by a low kerbed strip of turf; orange blocks |
| toge-3 | Fudo Falls, Takamori, Nagano | **bays along the road** on the hill side: solid edge line runs on, white boxes, weeds for a kerb |
| turn-4 | Hakone Turnpike | **the plain pull-out**: no marks at all, paler than the road, kerb and rail behind |
| azuma-7 | Bandai-Azuma Skyline | the same on a bend: long cracks, a second line at its back |
| kana-4 | Shinsei Lake, Kanagawa | the mouth: the edge line is broken **only where cars go in**; the rail's blunt end |
| azuma-11 | "Tengu's Garden", Bandai-Azuma | a narrow stop: name post on a pale pad, sloping picture board, wire fence |
| turn-3 | Hakone Turnpike | brown name board with rounded ends on one dark post |
| ise-6 | Mount Asama, Ise (330 px) | stone wall, name post, stone with a plaque, picture board |
| toge-15 | Tsugaru Pass, rain | carved post, coloured paving, plain fence, dark log toilet hut |
| jiro-1 | Akechidaira, Irohazaka, autumn | dark brown pipe fence, slanting cars, bus lane markings |
| jukkoku-4 | Jukkoku Pass (330 px) | hatched mouth, azaleas between road and lot |
| jstop-7 | Shibuya, night | what vending machines light: themselves and a metre of ground |
| horc-7 | Hole of Horcum, Yorkshire (330 px) | England: a grass strip between road and lay-by, no bays |

## What every real one does (and ours doesn't): the brief
1. **The road's edge line keeps going, solid.** It breaks into dashes only at the way in and out, or not at all. Ours is dashed for all 66 m.
2. **It is its own piece of asphalt**: laid at another time, usually paler, no wheel bands along it; long cracks, a joint at the edge line, weeds in it.
3. **Most have no bays**, or few. Where there are bays the lines are **paint**, thin, worn grey where wheels cross.
4. **Bay and room to move add up.** A bay straight across is 5 m deep and wants 6 m to back into it; ours is 3.4 m deep.
5. **Two short blocks to a bay**, one for each rear wheel; dark, weathered, with cut-off corners; a little out of line. Ours: one pale bar.
6. **The back is a built edge**: low kerb, turf creeping over it, then rail or fence. That line, not the bays, is what one sees from the road.
7. **Something tells you its name**: a square wooden post or a brown board, and a sloping picture board of the view.
8. **The view is left open.** Things stand at the ends. Ours stand in a row across the middle of it.

## Real sizes
| thing | real | source |
|---|---|---|
| car bay | 5.0 x 2.3 or 2.5 m; nature parks 5-5.8 x 2.5-3; large car 6.0 x 2.5; kei 3.6 x 2.0 | [1][2][3] |
| bus bay | 12-13 x 3.3 m; along the road 19 x 3.3 | [2][3] |
| depth taken / bay repeats every | 30°: 4.0-4.6 / 4.7-5.2 m. **45°: 5.3-5.5 / 3.5-3.7**. 60°: 5.6-6.0 / 2.8-3.0. 90°: 5.0-5.8 / 2.45-2.6 | [1][3] |
| room to move beside it | 30° and 45°: 3.8-4 m; 60°: 4.5-6.4; 90°: 6-6.7 backing in, 7.3-9.5 nose in | [1][3] |
| fall of the surface | 1.5-2 % across the lot; under 2 % along the car | [1][3] |
| car's overhang | 0.8 m in front, 1.2 behind | [1] |
| wheel stop | **0.60 long x 0.16 deep x 0.10 high**, 18.5 kg, reflector in each end hole, pinned down; others 0.50 x 0.16 x 0.10, 0.615 x 0.155 x 0.08 with a sloping face | product pages |
| stops in a bay | 2, about 0.5-0.6 m apart; about 1 m clear of the barrier behind | toge-1, by eye |
| bay line | about 0.15 m, runs past the stops | toge-1, by eye |
| short barrier behind | a beam 0.3 m deep, top about 0.8 m, 2-2.5 m long, on 2 posts, gaps about 1 m | toge-1, by eye |
| name post | 0.2-0.25 m square, 2-2.5 m high, slanted cap, pale pad 0.6 m | azuma-11, by eye |
| picture board | 1.2 x 0.7 m, tilted about 40°, front edge at 0.8 m | azuma-11, by eye |
| cars it holds | drive-up viewpoints in Yamanashi: 4, 7, 10, 42, 50, 60 | [6] |
| England, type B lay-by | 3.5 m wide, 30-100 m long, tapers 45 m in, 25 out | [4] |
| England, type A | the same with a kerbed island 1.8 m wide, parking 45 m or more | [4] |

[1] Environment Ministry, nature park facilities guideline, ch. 6, 2013 (env.go.jp/content/900493149.pdf). [2] MLIT
(mlit.go.jp/road/sign/data/chap6.pdf). [3] MLIT Chubu road design manual, 2014, 3-6 (cbr.mlit.go.jp … cb003_kikakouzou_v201403.pdf).
[4] UK CD 169 v1.1.0 (standardsforhighways.co.uk). [5] Tamiya and Fukushima, "Viewpoint parking", 2022 (hkd.mlit.go.jp …
slo5pa000000vvev.pdf). [6] Yamanashi's list of public viewpoints, 2022 (pref.yamanashi.jp … 221202_pvlist_syasinari.pdf).

**From [5], a survey of 127 in Hokkaido:** 75 % are the plain roadside kind, a long trapezoid beside the road where you look from
the car park itself; in 66 % the view is about half the horizon. The good ones use wood or stone, a slim fence, and keep poles
and trees out of the view; the thing to see sits about 10° up or down. Most have no sign before them, so people drive past.

**Ours:** 66 m long, 6 m deep, 8 m ends. As a shape that is right. In 6 m there is room for bays **along the road**
(2.5 + a 3.5 m lane, just like toge-3) or **at 45° straight off the road** (5.3 m). Not for bays straight across.

## Colours (medians sampled from the photos)
| part | sun | cloud or shade | wet |
|---|---|---|---|
| pull-out's asphalt | `#a5a5a3` `#858787` | `#7a7976` `#727071` `#62625f` | – (use the road's own wetting) |
| road beside it | `#929191` | `#7d7d7f` | – |
| worn bay line | `#9d9d9a` (paint over dark stones) | `#989798` | – |
| wheel stop | top `#858e94`, side `#333b43` | – | – |
| box beam | `#6b7784`, side `#535e65` | – | – |
| wooden post | `#726442`, dark `#5b5032` | – | orange-brown when new |
| gravel, paving | – | – | `#848178`, `#aaa39c` |
| blue P board | `#103989` | – | – |

**Values:** light = lines and the kerb's top; middle = asphalt; dark = stops, the kerb's shadow, the fence. The stops read as
**dark dashes** in the middle tone: that is their whole effect. Ours are pale and vanish against the bars.
**For the game:** asphalt from the road's own colour, 5-10 % paler and warmer when old; stop top `7c8078 868a82`, side `4a4f50`; line = `paint.js` white, wear 0.5-0.8;
fence `4a3b2c 5a4735`; post `7a6442`, pad `a8a498`; kerb = `verge.js` `CONC`. Not checked against the season shader.

## The joints
- **Edge line / lay-by:** a straight seam under or just outside the line; grit and leaves gather in it, a weed here and there.
- **Mouths:** the pocket opens and closes in an eased slant; dashes only there. The outer corner, which nobody drives over, holds gravel and turf.
- **Back:** asphalt, a line of dirt, a kerb about 0.12 m, turf over its top, rail. A gap or a grating lets water out at the low end.
- **Stop / ground:** its own dark shadow, dirt behind it, a drip of rust from its pins.
- **Post, board / ground:** a pale pad or a stone foot, never straight out of the asphalt.
- **Ends of the rail:** a blunt rounded end piece, white post with an orange reflector (turn-3).

## Kinds (in outline)
| kind | outline | share |
|---|---|---|
| **plain pull-out** | empty; tyre marks, cracks, leaves in the corners; kerb and rail | 40 % |
| **bays along the road** | 4-6 long boxes 6 x 2.5 m against the back, free lane beside the road; no stops needed | 25 % |
| **slanted viewpoint** | 6-9 bays at 45°, noses forward and out, two stops each, a slim brown fence, post and picture board | 35 % |

Today's coin toss (`hash(ch('parking'), first) < 0.5`) also decides scenic parking or wayside shrine. Keep it: shrine = plain
pull-out, parking = one of the other two.
**Order:** the way in stays empty, bays in the middle, buildings and machines together at **one** end, post and board at the end of the bays, view free.

## Wet, autumn, snow, night
- **Wet:** pools lie along the back kerb and in the corners, since the lot falls that way. No pictures of it; from the fall in [1][3].
- **Autumn:** leaves against the kerb, behind the stops, in the outer corners; none where cars turn.
- **Snow, night:** no pictures found. By reason: wheel stops become low bumps; vending machines are the only light, and it reaches a metre or two (jstop-7).

## How others simplify it
No source found for anime or games. From the photos: a tilted pale shape, one dark line at its back, short dark dashes in a row, one upright post. That is enough.

## At speed, from the driver's seat
Pixels at 720 lines, 45° lens; the chase camera is 2.2 m up, a driver's eye 1.2 m.

| ahead | a line across, 0.15 m (2.2 / 1.2 m up) | a stop's height, 0.1 m | a stop's length, 0.6 m |
|---|---|---|---|
| 10 m | 2.9 / 1.6 px | 8.7 | 52 |
| 20 m | 0.7 / 0.4 | 4.3 | 26 |
| 40 m | 0.2 / 0.1 | 2.2 | 13 |

- **Bay lines across the road are gone by 20 m; lines along it, the stops and everything upright are not.** From the road the lay-by
  is: edge line, paler ground, dark dashes, kerb, rail, post. The bays are for the player who pulls in. Slanted lines hold a little longer.
- At 30 m/s one passes in about two seconds.

## What the game draws today
In `src/world/world.js` unless said (2026-12-28; search for `path.laybys`, lines move).

| what | where | now |
|---|---|---|
| where they are | `makePath`, `grow()`: `g.sinceLay > 260` | 33 samples, straight, valley side; Japan's plain mountain stretches only |
| depth | `S(i).lay`, `LAY_W` = 6 | eased over 4 samples at each end |
| surface | `buildTerrain`, `asphalt.lay(i)` | **one flat facet 6 m wide every 2 m**, at 0.021, the road's colour x 1.03: no cracks, dirt or joints |
| edge line | `paint.js`, `open` in `build` | 1 m on, 2 m off, the whole length |
| back | `verge.js` (kerb or soft edge), rail in `buildDetail` | already follow the lay-by |
| bays | `buildDetail`, `if (parking)` | 7 bars 3.4 x 0.12 m, **0.03 m thick solid boxes**, 2.6 m apart: 6 bays in 16 of the 66 m |
| stops | the same | one bar 1.5 x 0.16 x 0.12 to a bay, `c4c0b6`, 1.45 m from the back edge |
| furniture | the same | machines at -14 m, rest house -8, bench -4.6, lamps -3 and 6, P board and name 13 |
| lamps | the same | boxes only: **they do not light at night** |
| grip, puddles | `surface()` | asphalt, with puddles |
| barrier | `limit()` = `HALF + 0.85 + lay` | nothing else is solid: **a car drives through the rest house, machines, bench and torii** |
| England | – | **has no lay-bys**: every English stretch is a region, and `grow()` only puts them where there is none |

**Works, keep:** length, ends, the kerb and rail behind, the P board, machines glowing, `course.laybys` (dev).

## Must not change
- `grow()`, `S(i).lay`, `LAY_W`, `limit()`, `collide()`, `surface()`: the road itself, driving, multiplayer; and about ten modules
  measure the land from `HALF + S(i).lay`.
- `rand()` in `buildTerrain`: the lay-by takes **one a sample**; go on taking it. New things use `hash(ch(…), first, n)`.
- `hash(ch('parking'), first)` and `hash(ch('vend'), first)`: which is which stays.
- Heights: road marks at 0.024 and lines at 0.028, never two at one height over one another.
- Items 43, 45, 49, 50, 51, 56 rebuild what stands there. Here they may be **moved**, not redrawn.

## Build brief (large to small)
New file `src/world/layby.js`: `createLayby({ S, DS, HALF, VAL, LAY_W, pt, asphalt, paint, hash, ch, noise, … })` with `plan(first)`
(kind, bays, what stands where), `build(i0, i1, T)` for the ground, `detail(first, props)` for stops, post, board, fence, and `marks(a, b)`.

1. **The ground.** One sheet, 4 or 5 columns across, own length and age (older than the road in two of three). Tone in patches 4-10 m long;
   a dark seam at the edge line; a dirt band 0.4-0.9 m at the back, wide in the outer corners. No wheel bands along it; two or three
   faint curved ones out of the bays. Cracks as in `asphalt.js` (its `line`), long and few, one right across. Its inner edge must meet the road's at whole samples.
2. **The edge line.** Solid along the middle, 1-on-2-off only over the mouths (`lay` between 0 and 6, and about 4 m more). One condition in `paint.js`.
3. **Bays as paint**: hand `paint.js`'s `lay` convex strips 0.15 m wide at 0.028 in the road's mesh; the boxes go. Export it or pass a hook.
   - Along the road: against the back, 6 x 2.5 m, closed at both ends.
   - Slanted: 45°, every 3.55 m, from 0.35 m behind the edge line to 0.4 m from the back kerb; noses forward and away from the road (traffic keeps left).
   - Wear most at the road end, where wheels cross.
4. **Wheel stops**: two to a bay, 0.60 x 0.16 x 0.10, centres 1.15 m apart, front face about 0.95 m in from the bay's outer end (from the 0.8 m front
   overhang, nose in), square to the bay. Shape: eight-sided end, sloping front, cut corners, so a lit top and a dark face; a small orange reflector at each
   end on some. Each turned by up to 3°, one in ten missing with two dark pin holes, one in ten chipped.
5. **The back.** Leave the kerb to `verge.js`. On the scenic kind a slim brown fence **behind** the rail, 1.0 m high, posts every 2 m, two rails, only along the bays.
6. **Name and view.** The post with `展望台`; a sloping picture board painted with the bay's own hills and sea in four flat colours. Signs in Japanese are part of the place, like the
   road's words. The P board goes to the way in, where it is seen in time.
7. **Clear the view.** Machines, house and bench gathered at one end, inside 14 m.
8. **Small:** leaves and grit behind stops and in corners, 6-10 weeds in the seam and along the kerb, one cone or a chained-off bay now and then, two or three black tyre arcs.

**Test for done:** from 40 m, in grey: edge line, paler ground, dark dashes, dark line at the back, one post. From inside: bays you could park the game's car in.

## Ask the user first
1. **Solid things**: should a car hit the rest house, machines and shrine? That needs new collision, or moving them out behind the rail.
2. **Depth**: keep 6 m (this brief), or 9-10 m for a proper viewpoint with room to turn? That moves the land and everything measured from it.
3. **Parked cars** in some bays? They would give scale at once, but must be solid too.
4. **England**: lay-bys on the moor (3.5 m wide, a grass strip, no bays)? They would be new road, so every seed's English stretch would change.

## Risks
| risk | guard |
|---|---|
| flicker | the sheet's own facet colours; seams and cracks at 0.024, lines at 0.028, no stack of three |
| cracks between sheet and road or verge | meet at whole samples, on straight lines; `crack-test.js`, `overlap-test.js` |
| stops look like floating bars | sunk 1 cm, dark face, dirt behind |
| stops with no bump under the wheels | they are looks only today and stay so; say it to the user |
| shimmer | slanted lines 0.15 m, none thinner; no speckle on the ground |
| too much furniture | one thing upright in the view, no more |
| new lamps, post or fence where trees stand | `S(i).lay > 0` already keeps trees off; look at both ends |

## To check when built
`course.laybys` gives each one's metre and kind. See both kinds and the shrine one; day, night, rain, snow, autumn; from the road both ways at 30 m/s, and
parked in a bay. `clash-audit` with `where: 'all'`, `crack-test`, `overlap-test`. Seed 77773 at 994 m has the gutter turning abruptly into a lay-by (`verge.md`).
