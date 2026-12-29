# Tunnel portal, headwall and name plaque (Japan; upgrade item 29)

Built 2026-12-28 (`src/world/tunnel.js`, `portal`). Researched 2026-12-28. England's: `gritstone-portal.md`.

## Built
- **The wall has its own outline**, chosen by the ground: on a cliff side its end runs into the rock; on an open side the corner is
  usually cut off and a **wing wall** falls away toward the driver, holding the earth. `arch`: a round concrete shell on gentle ground.
  `stone`: grey stone with band, parapet and piers (about half of the tunnels in forest, tea or old capitals, one in eight elsewhere).
- True arch (centre 1.4 m up, radius 5.45), a thin pale lip, dark coping, rain runs cut into the wall's own plane, ivy over one corner,
  a rail on some, striped poles, a grey box. The two mouths of one tunnel differ.
- **Choices made for the user:** dark plate with pale letters instead of the blue road sign; a true arch; the old stone kind.
- **Look at it:** `course.tunnelMarks()`. Seeds (m): 7 at 1352 (cut corners), 9 at -650 (arch), 42 at 1882 (stone), 26 at 594 (lattice, cliff).

Below is the research as it was written before building.

**Identity:** a flat grey wall with its own clear outline, set into a hill that rises well above it; one clean round-topped black
hole; a small dark name plate over the crown; rain streaks and ivy coming down from the top edge.
**Not this:** a pale tent. Ours cuts the hill off like a slice of cake: wall and hill share one outline, so there is no hill.

## References
**24 Japanese portals looked at**, most of them small (150 to 600 px); only four at 960 px. No picture was fetched from Commons.
Kept here: `refs/tunnel-portal/`. Already in the project: `refs/lattice/`, `refs/gutter/`, `refs/asphalt/`, `refs/verge/`.
"Words only" means the licence does not allow keeping it.

| picture | what to take from it |
|---|---|
| `gutter/portal-basin` (Shin-Yamanokami) | **the one to build from.** Rectangular wall, thin lip round the bore, dark plate just above the crown, white runs under the plate, ivy over the top and down one side, low side walls stepping down to the road |
| `lattice/port-26` (Tatsumaru no. 1) | wall with one top corner cut off, coursed block pattern, grass mound then forest above, black boxes and signs at its foot |
| `lattice/port-47` (Hatakajima) | wing wall leaning back, top edge gently arched, lattice directly above, side walls splayed out toward the driver |
| `lattice/port-19` (Kinpachi) | no wall at all: the tube sticks out of a grass slope; the name in single tiles round the arch |
| `lattice/port-33` (R236) | broad white arch flaring down to the ground, name in seven square tiles |
| `lattice/port-13` (Kamiyomogida) | near white new wall, sign with name and length before it, "lights on" sign |
| `lattice/port-21`, `verge/toge-11` | old ones: stone wall with a brick ring; small, dark, half eaten by leaves |
| `gutter/kerb-tunnel` (Zushi) | wall between two retaining walls, blockwork above, orange light inside by day |
| `tunnel-portal/nakayama` (R227) | old narrow mouth with a yellow and black striped ring; soot-dark wall |
| `tunnel-portal/parts-diagram` | the ministry's own picture of a wall: one corner square, one cut, a stone-faced cone beside it |
| Kanaihara tunnel, R303 (Shiga; words only) | **the best aged one:** ribbed wall gone brown-black in vertical runs, ivy along the top rail, plate with pale letters on dark, lamps visible inside |
| Miya tunnel, R41 (Takayama office; words only) | same tunnel, two different mouths: one a wide wall between lattice slopes with a dark coping, one a tall wall with cut corners and a buttress. In snow the wall stays grey, all else is white |
| Amagi, Tsunagi, Iradani, Kashimagari, Chigai (words only) | stone and brick, 1893 to 1905: pilasters each side, a band under the parapet, name stone in the middle |

## What every real one does and ours doesn't (the brief)
1. **The wall has its own outline**, standing in front of a hill that goes on up behind it. Ours stops exactly where the hill does.
2. **The bore is a true arch**: the sides start to lean in low down. Ours has walls upright to 4.1 m and then a flattened lid.
3. **The ring is a thin lip**, 0.3 to 0.5 m, a shade lighter or not marked at all. Ours is a 0.8 m collar.
4. **The top has a coping** or at least a dark dirty edge, often with a rail or a fence on it.
5. **It is stained from the top down**, in vertical runs, worst under the coping's joints and under the plate.
6. **The sides are held by something**: a splayed wall, a stone-faced cone, a stepped side wall, a lattice.
7. **The plate is small and dark** (black or bronze, pale letters), close above the crown. Ours is a big blue road sign.
8. **Things gather at its foot**: guardrail ends, red and white snow poles, a warning board, a control box, a basin (gutter.js has it).
9. **The two mouths of one tunnel differ**, because the ground does.

## Sizes
| thing | real | source |
|---|---|---|
| inside width, two lanes | 8.5 to 12.5 m (ours 10.9: right) | MLIT Hokuriku, table 10.7 |
| height to width of the bore | at least about 0.6 (ours 0.62: right) | same |
| form of the bore | upper half one half-circle | same |
| Amagi (1904), drawing | wall 11.9 wide at the top, 6.7 high, sloping in to the foot; 2.5 m of wall over the crown; 0.95 m thick at the top; bore 4.1 wide | Shizuoka prefecture |
| wall over the crown, modern | 1.5 to 3 m | by eye from the photos |
| slopes beside and above | earth 1:1.5, cut rock 1:0.5 | drawings in MAFF table 9.2.16 |
| makers' plate (not the name) | 600 x 400 mm, bronze, 1.5 m up, 100 mm beside the bore; letters stand out 5 mm | Gifu prefecture |
| name plate over the crown | about 2 to 3 m x 0.5 to 0.6 m, letters about 0.35 to 0.4 m | by eye; **no written size found** |

## Colours (light / middle / dark, sampled)
| part | hex |
|---|---|
| wall, new, evening sun (port-47) | `#e3d5ca` `#d5c7ba` `#baad9d` |
| wall, blocks, overcast (port-26) | `#c2c0c3` `#b0b1b3` `#a3a2a7` |
| wall, older, sun (Ashihara, `buff-bars-tunnel`) | `#a6a5a3` `#8a8985` `#676769` |
| wall, stained, shade (Zushi) | `#7f7c69` `#615d5a` `#4c453b` |
| Shin-Yamanokami (blue cast) | `#ced3d9` `#a7aec1` `#777e91`; stained top `#80828f` |
| the hole by day | `#27283a` `#242331` `#1f1f2b` |

Relation to keep: wall a little lighter than the asphalt, never the lightest thing in view; engineers are told to dull it (chiselled
or ribbed faces) because a big bright wall blinds drivers to the dark hole. **To start from:** wall `#b4b0a6`, lit `#c6c2b7`, runs
`#7d7a72`, coping `#8b877e`, plate `#26282b` with letters `#d9d4c4`. Accent: ivy and moss (`bank.js` greens).

## Kinds to build (they differ in outline)
Seven official types exist (MAFF table 9.2.16). Four are enough, chosen by the ground at that mouth, not by chance:
1. **Wing wall** (`cliffness` high on both sides): trapezoid, wider at the top. The standard one.
2. **Cut-corner wall** (cliff one side, open slope the other): the corner on the open side cut at about 35 degrees.
3. **Bare tube** (gentle ground both sides, grass): the lining sticks out 3 to 5 m from a 1:1.5 slope, no wall, name in tiles.
4. **Old stone or brick** (forest, old capital, tea): pilasters, band, parapet, narrower ring of stones. Rare, one in six or so.
   The bore stays our width: a true old one is 4 to 5 m wide, so this is a costume, not a copy.

## Joints
| where | what happens |
|---|---|
| wall top to hill | the hill meets it 0.3 to 1 m **below** the coping, behind it; grass and ivy lean over |
| wall ends to cliff | the wall runs **into** the rock; bury it, no gap and no shared edge |
| wall end to open slope | cone or splayed wall falling away at 1:1.5 |
| lip to lining | the lining's first ring is flush with the lip; one dark joint |
| wall foot to road | walkway kerb comes out and dies in a 1 to 2 m ramp; lidded gutter and basin (gutter.js); guardrail ends against the wall |
| wet road to dry road | a ragged edge 3 to 10 m inside, not a ruled line at the mouth |

## What the driver sees
Sums for 1280x720, 58 degrees, camera 2.2 m up.
- The bore is 71 px wide at 100 m, 142 px at 50 m. For most of the approach the portal is **a dark shape in a pale shape in a green
  shape**: outline and those three values are the whole job.
- A 3.4 x 0.85 m plate is 44 x 11 px at 50 m. Letters 0.35 m high are 5 px at 50 m and 9 px at 25 m: readable for under a second.
- The wall is seen square on; runs and coping show. The ring's side face and wall thickness hardly do.
- By day the hole must be the darkest thing on the screen, with a string of orange dots in it (`port-13`, Kanaihara).

## Wear, wet, snow, night
Age order: dirty coping, runs, moss at the foot, ivy, soot over the crown. Wet: the wall goes a third darker, runs first. Snow: caps the
coping, the cone and the plate's top edge; the wall face stays bare (Miya). Night: the hole becomes the **light** thing, orange, and the
wall a dark frame lit from inside round its edge.

## How others simplify it
- Kiyochika's *Satta Pass* print, 1896 (LACMA, M.71.100.70; words only, rights not stated): the tunnel is one small black arch with a
  thin line round it, in a huge dark blue rock face. All the weight is in the rock.
- No anime background or low-poly game breakdown was found, so nothing is claimed about them.

## What the game draws today (`src/world/world.js`, "Portals:")
- Wall, ring and hill are stretched between the bore's 9 points and the hill's 9 points (`shellFor`): that is why wall and hill are one.
- Ring 0.8 wide, 0.85 out; wall 0.5 out; plate 3.4 x 0.85 m, plain blue, at 8.15 m, one per mouth, `plaque()` in track.js.
- **Works, keep:** warm light spilling from the mouth; the depth steps; names from the list; the plate reads in both languages.
- **Wrong:** all of the brief above, and both mouths are always the same shape.
- Judged from the code and from two sheets of old screenshots (17 Dec); the game was not run for this.

## Must not change
`limit()` in a tunnel is `TUNNEL_W` (5.45 m). Every `tone()` here draws from the chunk's `rand()`: later colours in the same chunk (bridges)
follow from how many are drawn, so keep taking them, as the land loop does for pieces it no longer draws. New choices:
`hash(ch('portal'), tun, end)`. `path.tunnels`, names, `course.tunnels` and the sample range stay.

## Build brief, large to small
1. Do the hill first or together (item 30): without it no portal can look right.
2. The wall as its own flat outline by kind, 0.6 m thick, its ends and top buried in the hill.
3. The arch: new inner profile (see `tunnel-lining.md`), lip 0.4 m wide and 0.15 m proud. Wall split into 4 to 6 big planes along pour
   joints (a level joint about every 2 to 3 m), each a close tone.
4. Coping 0.35 high, 0.15 proud, darker. Side piece: cone, splayed or stepped wall.
5. Runs: 6 to 10 tall thin triangles of darker tone from the coping, lying in the wall's own plane as cut facets, not laid on top.
6. Plate: dark, 2.6 x 0.6 m, or tiles on kind 3. Ivy clumps from the clifftop kit at one top corner only.
7. At the foot: two red and white poles, one warning board, one grey box. Not at every mouth.
Budget: about 400 to 700 triangles a mouth.

## Risks
- A new arch and today's dado, lamps and fans do not fit each other: 29 and 31 share one profile function, build it once.
- Runs laid 1 cm off the wall will z-fight at 100 m; cut them into it.
- Block patterns: courses under 0.6 m go to ink noise beyond 30 m. Use 5 or 6 courses at most, or none.
- `hole-test.js` at both ends: a wall narrower than the hill leaves a slot at its back.
- The other user of the old profile is `track.js` (a separate copy).

## Questions for the user
1. Plate: true dark plate with pale letters, or keep the blue one as the game's own mark?
2. May the bore change from box-with-lid to a true arch? At 4 m up each wall comes in 0.7 m; the car is not affected.
3. The old stone and brick kind: wanted, at about one tunnel in six?

## Not found
A written size for name plates; good large photos in rain or at night; a portal on the sea cliff side; any anime or game reference.
Openverse had already reached its daily limit, KartaView's address failed its security check: neither was pressed further.

## Written sources
- [MLIT Hokuriku design guide, ch. 10](https://www.hrr.mlit.go.jp/gijyutu/kaitei/sekkei_r/02Split/10.pdf) (10-9, 10-29 to 10-35)
- [MAFF farm road design, 9.2](https://www.maff.go.jp/j/nousin/attach/pdf/noudou-25.pdf) (types, table 9.2.16)
- [Gifu plate standards](https://www.pref.gifu.lg.jp/uploaded/attachment/101771.pdf)
- [Amagi tunnel, Shizuoka](https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/028/847/201amagi-tun2.pdf)
- Photos in words only: [Kanaihara](https://www.pref.shiga.lg.jp/ha35/35327.html), [Miya](https://www.cbr.mlit.go.jp/takayama/syoukai/pdf/news/takayama_nl0212.pdf),
  [Tsunagi](https://www.mlit.go.jp/sogoseisaku/region/infratourism/assets/pdf/meiji/kyusyu042.pdf), [Iradani](https://www.mlit.go.jp/sogoseisaku/region/infratourism/assets/pdf/meiji/kinki064.pdf),
  [Kashimagari](https://www.mlit.go.jp/sogoseisaku/region/infratourism/assets/pdf/meiji/kinki065.pdf), [Chigai](https://www.mlit.go.jp/sogoseisaku/region/infratourism/assets/pdf/meiji/shikoku011.pdf),
  [Satta Pass print](https://collections.lacma.org/object/29702)
