# Red and white hairpin kerbs (Japan only; upgrade item 22)

Built 2026-12-28 (`src/world/kerbs.js`). Researched 2026-12-27.

**Identity:** a low painted ramp lying OUTSIDE the white edge line, round the tight part of the inside only, growing out of
the line to full width and dying back to a point; scuffed grey and black where tyres cross it, chipped to concrete.
**Not this:** a row of toy bricks sitting on the white line, all alike, cut off square at both ends.

## References (refs/kerbs/, titles, authors, licences and links in credits.txt)
82 photos fetched for this item and looked over as contact sheets, about a dozen of them larger; 14 kept. About 45 show a painted kerb.
Circuits: Suzuka, Fuji, Ebisu, Tsukuba (kerbs not visible), Nordschleife, Oulton Park, Interlagos, Red Bull Ring. Street
circuits: Monaco, Singapore, Baku, Sydney. Public roads: Irohazaka, Ohiradai (Hakone), Wada and Natagiri passes, Hyuga cape,
and painted town kerbs in Spain, Tunisia, Turkey, Thailand, Czechia. The hairpins fetched for item 19 were used again.

| photo | what to take from it |
|---|---|
| nor-10 | **the one to build from.** Line, then a hand's width of asphalt, then a rounded kerb; stripes about 1 m, each of several pieces; chips; it narrows to nothing far off |
| ebi-3, ebi-1 | an old coupe on a mountain hairpin at Ebisu; kerb round the inside only. Close: rubber and dust nearly hide the paint (blue there) |
| suz-2, suz-7 | Suzuka's hairpin: where it starts and stops, blocks about 1 m, line unbroken in front, grass right behind |
| mon-2, mon-4 | Monaco: a hairpin on a public road. Almost flat, about 1 m wide, white scuffed grey, a tyre's print running across the stripes |
| nor-6 | a mountain road with a guardrail close behind: how it reads from far off |
| rac-3, rac-4 | ribbed kind; turf worn to earth behind; the end is a point |
| rac-6 | low light: red goes to maroon, white to mid grey; rounded lumps behind |
| rac-9 | rubber lies in short strokes along the way of travel; the joint by the line has cracked |
| pub-10 | the end state: red gone to dull plum, white to stone, weeds at the foot |
| iro-6 | what Japan really does inside a public hairpin: white hatching and orange posts |

**Not found:** a red and white kerb on any public hairpin in Japan; official kerb drawings from the FIA or from Suzuka, Tsukuba
or Ebisu; how Initial D or any low-poly or cel-shaded game draws one (searches gave no pictures or text to go by, so nothing
is claimed here); a wet or snowy circuit kerb (wet and snow below come from painted town kerbs).

## Is it true to Japan?
Not on public roads, in the photos seen. Their insides have turf up to the line (Hyuga), a plain concrete apron (Wada),
hatching with posts (Irohazaka) or a red lane. Red and white is the circuit's sign for "clip here". It is worth keeping as an
arcade touch: it marks the apex and is the one bright thing down there. Made low, worn and set in the verge it looks like
something the local club once painted. **For the user:** keep them at every hairpin (as today, and as this brief assumes), or
only at some, with hatching and orange posts at the others.

## What every real one does (and ours didn't)
1. **It lies outside the white line.** The line runs on, whole, between road and kerb. Ours covers it.
2. **It is a ramp.** The road side starts flush with the asphalt; the top is gently rounded or slopes up away from the road; the
   only upright face is at the back. Ours is a box with an upright 6 cm face toward the car.
3. **It ends in a point**, narrowing back to the line over 1 to 3 m.
4. **It covers the tight part**, not the whole bend.
5. **It is wide**: roughly 0.6 to 1.0 m.
6. **It is used**: one stained stretch where cars cut, clean paint at the ends. White shows the dirt, red shows the chips.
7. Behind it the ground is worn: bare earth, thin turf, or paving with grass in it.

## Sizes
| thing | real | source |
|---|---|---|
| stripe | about 1 m (Suzuka's hairpin, Nordschleife); 0.2-0.3 m, one rib each (rac-3, rac-4) | scaled by eye from cars |
| width | about 0.9 m (rac-3), about 1 m (mon-2), about 0.6 m (nor-10) | by eye |
| height | 25 mm (new Suzuka exit kerbs, 2010) | Motorsport Week, Pitpass |
| height, upper limit | 50 mm (dirt-track racing) | FIM track standards 2022 |
| lumps behind | up to 120 mm, behind a low kerb 0.8 m wide | Autosport |
| gap from line to kerb | 0 to 0.2 m of asphalt | by eye |
| plain road kerb | 150-180 wide at the top, 200-300 deep; 0.6 or 2 m pieces; about 15 cm showing | JIS A 5371 makers, Aomori, Kobe |

## Colours (sampled; daylight unless said)
| | light | middle | dark |
|---|---|---|---|
| red, fresh (rac-10) | `#e04341` | `#db2d25` | `#d12118` |
| red, used (Monaco) | `#e27476` | `#c95154` | `#a9383b` |
| red, Suzuka | `#de616e` | `#b9505b`, `#b23937` | `#4d120f` (shade) |
| white, used (Monaco) | `#e8e6e3` | `#d3d0ce` | `#99908d` |
| white, Suzuka 2011 | `#faf4f3` | `#c8bfb4` | `#aaa296` |
| at dusk (Singapore) | `#5c3535` / `#c4c5c2` | `#391615` / `#acaba8` | `#351110` / `#91918d` |

Two families only, plus rubber (dark warm grey) and bare concrete (`verge.js` CONC). Used red is duller and a little pink.
**To start from:** red `#c23a3a`, lit `#d4504a`, dark `#8c2c30`; white `#e2ded5`, lit `#eeebe4`, scuffed `#b4ada2`.
Keep red's blue part under about `#88`: above that the season shader takes it for cherry blossom (`pink` in `SEASON_FRAG`)
and it would turn green in summer. All of these are safe by that sum.

## Joints
| where | what happens |
|---|---|
| line to kerb | a dark hairline or strip of old asphalt; never paint on paint |
| foot | flush, dust lying in it |
| back | a small step down to earth, thin turf leaning over it in places |
| ends | a point on the line's outer edge |
| piece to piece | stripes change exactly at a joint; a chip bridges one now and then |
| open gutter | not seen in a photo. By reason: stop before the slot, or lid it |
| tunnel, bridge, lay-by, town | not seen. Taper out before each, never butt into it |

## Kinds (differ in outline)
1. **Ramp** (nor-10, suz-2): 0.6 m, up to 5 cm. The usual one.
2. **Narrow** (no photo; made for our gutter): 0.3 m, 4 cm.
3. **Flat paint** (mon-2): no height. For places with no verge of ours to sit in.
4. *Not for us:* ribs (0.2-0.3 m) blur into pink and flicker; lumps look solid, and ours have no physics.

## From the driver's seat
- At speed it is one red-white arc; the stripes only part near by. On nig-1 (fetched, not kept) ribs blurred to pink.
- Sums at 1280x720, chase camera 2.2 m up: a 1 m stripe is under 1 pixel deep past about 44 m straight ahead, a 0.3 m one past
  24 m. A 0.6 m wide kerb is still 12 pixels wide at 44 m; a 5 cm step is 1 pixel at 43 m.
- Wet: both colours darken and deepen. Night: red nearly goes, white carries it. It must not glow.
- Snow: the top is covered; only an upright face shows (pub-6, a high town kerb). Ours is so low that it should all but vanish.

## Built (src/world/kerbs.js, 2026-12-28)
Before: a row of straight boxes ON the edge line, square at both ends, brand new, all round the bend.
- **Where** (`runs`): every hairpin in Japan, the inside, where the radius is under 36 m, plus up to 2 samples each end. Not in
  tunnels, on bridges, beside a lay-by, at a city corner or on dirt. Pieces under 8 m are left out.
- **Section** (`sec`), o from the road's edge: foot -0.15 (the line's outer edge is -0.17), crown 0.10 at 5 cm, back 0.50 at 6 cm.
  Beside a gutter slim: back 0.165, 5 cm, just short of the slot (`slim` in world.js). Ends taper to a point over 2.8 m.
- **Stripes** about 1 m along the kerb itself, odd in number, sharing their corners. Each cut where the road's samples are.
- **Wear:** by hairpin (`age`) and by how near the tightest point (`worn`): paler, dirtier paint, dust along the foot, long rubber
  marks right across the stripes, chips to concrete at the joints and the back edge.
- A mesh of its own with `propMat`: shade, seasons, snow and ink. No physics: grip and barrier unchanged.

**Keep to:** never on the edge line; back no farther than a gutter's slot (0.17). Red's blue part under 0x88, or summer turns it green.
`course.kerbMarks(a, b)` lists them.

## Learnt while looking
- A bite out of the middle of a stripe looks like a hole in a doughnut: chips belong on edges and joints.
- Bends can follow each other without a gap: keep each run inside its own bend, or two kerbs overlap.

## Checks
Seeds 7 and 9, ten hairpins. The only places where two colours share a height are the line where the foot dives through the road (meant).
About 160-240 triangles a hairpin; frame time and flicker as before. Seen in all seasons, storm, snow (all but gone: right for
its height), night, evening, and from behind the car with its wheel on it.
See it: seed 9, 1568-1594 m (wide), 220-236 (slim, open gutter); seed 7, 570-588.

## Left out
Hatching with orange posts (what Japan's public roads really have), ribs, lumps, worn earth behind (verge.js's dirt does it).

## Sources
FIM Standards for Track Racing Circuits 2022; motorsportweek.com/?p=2048 and pitpass.com/42179 (Suzuka, 25 mm; they disagree on where);
autosport.com "The problem sausage kerbs continue to cause"; Aomori prefecture kerb drawings (zusyu-04enseki.pdf); Kobe barrier-free
road manual (search extract only); makers' sheets for JIS A 5371 (Kitamura, Milcon); MLIT Shizuoka office accident measures
(100624_1_2.pdf: dots, coloured surfacing, signs, studs; no painted kerbs).
