# Speed limit signs, hairpin numbers, kilometre posts (upgrade item 48)

Built 2026-12-28 (src/world/roadside.js, placed in world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
A 40 disc on a thin post after the start and each tunnel, sometimes with no-overtaking under it; yellow three-sided kilometre stakes with the number down both faces, stubs every 100 m, and a hairpin board with number, picture and height.

**Identity:** three small things on thin poles. A white disc with a red ring and a blue number, often with a second disc under it. A square numbered
board at each hairpin. And, low in the grass, a yellow three-sided stake no higher than your knee-and-a-half with a black number.
**Not this:** one big number floating at eye height whose back shows the same number the wrong way round.

## References (refs/speed-signs/, authors, licences and links in credits.txt)
From about 820 street frames. **Speed signs: fair** (six clear ones). **Hairpin boards: thin**, one picture seen, in words only.
**Kilometre stakes: no photo at all**, but the ministry's own dimensioned drawing was found, which is better for building.

| file | shows |
|---|---|
| forty-on-a-pass | **the speed sign to build from**: 40 over no-parking on one pole, behind the rail, near Nikko |
| forty-close | the same, cropped: discs nearly touch; pole ends behind the top one |
| round-sign-very-close | how wide the red ring is; a white arrow plate under the disc |
| two-signs-on-one-pole | grey pole, disc, small white plate, second disc; the "end" of a village |
| small-numbered-plate-on-a-wooden-post | "35" with a little picture on a square wooden post, 0.7 m high in a hedge |
| height-above-the-sea-plate | blue plate strapped to a pole: "here 8 m above the sea" |

**Seen, not kept:** a new Irohazaka board, blue with a white edge, cut into four: a big kana letter, a small coloured picture, the road's name, and the
number 32. It stands on a brown pole at the bend.

## What every real one does and ours doesn't (the brief)
1. **A sign has a back**: bare grey metal with the pole and two bands. Ours is one sheet drawn from both sides, so the back shows a mirrored 40.
2. **The disc is a disc**, with a thin edge. Ours is a square sheet with see-through corners, which costs a cut-out edge.
3. **Signs share poles.** 40 above, no overtaking or no parking below. Ours never does.
4. **Hairpin boards stand at the bend**, one each, and count up the pass. Ours is 18 m before.
5. **The kilometre stake is yellow, three-sided and short**, with the height above the sea on its back.
6. **There is one every 100 m**: a tiny yellow stub, 0.2 m high, with one digit. A kilometre stake is the tenth of them.
7. **Poles are not perfect**: slight lean, a kink to dodge the kerb, stickers, sun-pink reds.

## Real sizes
| part | size | source |
|---|---|---|
| regulation disc | 0.60 m across | [MLIT list], for the round "closed" sign; the speed sign is in the same family |
| ring | about one eighth of the width: 7 to 8 cm | [by eye, forty-close] |
| lower edge above the road | 1.8 m | [MLIT 2015] |
| pole | 60 mm, grey or white | [Tottori, for warning signs] |
| disc over disc | gap 0 to 5 cm | [by eye] |
| Irohazaka | 48 boards for 48 bends, first put up 1995, all renewed May 2023, each with its own picture | [Tochigi] |
| their size | not found; about 0.6 m square | [by eye] |
| **kilometre stake** | **0.75 m high, three-sided, two front faces 13 cm wide, back 18.5 cm** | [MLIT 1964] |
| its number | 10 cm high, 5 wide, upright, one digit under another, starting 6 cm below the top | [MLIT 1964] |
| its back | "H" and the road's height in metres, 5 cm figures | [MLIT 1964] |
| **100 m stub** | 9 cm round, 0.20 high, round top, one digit between two black bands, on a concrete block 3 cm proud | [MLIT 1964] |
| on a rail or wall | the same number painted straight on, 13 cm wide | [MLIT 1964] |
| side | left, facing the road's end; may move 20 m | [MLIT 1964] |

The 1964 rule is for first-class national roads. Blue or green plates on poles are newer and vary by owner [from memory]; no drawing found.

## Values and colours
| part | to start from |
|---|---|
| ring | `#b8232f`; faded `#c4606a` |
| white | `#ecebe4`, at dusk `#9fa8a8` |
| number | `#22407c` |
| back | `#9ea3a3`, bands `#7d8282` |
| stake | yellow `#e8b71e`, black `#1c1c1a`; the rule names paint 8-308 of 1963, not looked up |
| hairpin board | blue `#1f4f9e` (the game's), white edge |

## Joints
- **Pole:** into a concrete block level with the soil, behind the rail, 0.3 to 0.5 m.
- **Sign to pole:** two flat bands. The pole stops just below the top of the upper sign.
- **Kilometre stake:** straight into the ground at the edge of the asphalt, in front of the rail if there is room, else painted on it.
- **Hairpin board:** two bands on a brown or white pole behind the rail.

## Kinds that differ in outline
speed alone; speed over no overtaking; speed with a small white plate (start, end, distance); hairpin board; kilometre stake; 100 m stub;
number painted on a rail or parapet; height plate on a utility pole.

## What the driver sees (1280x720, camera 2.2 m up)
- A 0.60 disc is 10 px at 40 m and 20 at 20. The ring reads at 60 m, the number from about 25 m. Ours, 0.8 m, reads from about 33 m.
- A stake 0.75 x 0.18 m is 24 x 6 px at 20 m: a yellow tick in the grass. Its number is 7 px at 10 m: **only read when slow or stopped.**
- A hairpin board of 0.6 m reads from 20 m: at 60 km/h that is a little over a second.

## Wear, weather, seasons, night
Red goes pink first, blue lasts. Moss on the stake's shaded face; grass hides the stubs in summer, snow hides all of them in winter (tall red-and-white
snow poles take over: seen in height-above-the-sea-plate). **Night:** white and red reflect strongly in headlamps; the stake hardly at all.

## Prints, anime, games
Not checked today. The numbered hairpins of Irohazaka and Akina are what fans remember [from memory].

## What the game draws today (world.js, signs)
| part | now | |
|---|---|---|
| speed sign | 0.8 m sheet, middle 2.3 m, post radius 0.04 x 2.6; once near the start and after each tunnel | Place **works**; third too big; back **wrong** |
| hairpin board | 0.78 x 0.58, 18 m before, blue, "No.N" large, small Japanese line under it | Colour and number **right**; place debatable; back **wrong** |
| kilometre post | white square block 0.16 x 0.95, plate 0.42 x 0.32 above it with green edge and "km" | **Wrong**: no such thing found |
| 100 m stubs, second signs, plates | none | **Missing** |

**Must not change:** `hairpinNo` (numbers count from the start each way and the minimap or race may rely on them: check), `postSpot`, metre values.

## Build brief, large to small
1. Every sign: a disc or plate 2 cm thick, picture on the front, grey back with two bands and the pole running up it. Disc: 16 sides.
2. Speed disc 0.65 m (a touch over real, for reading); in one of three, a second disc under it.
3. Kilometre stake as drawn: three-sided prism, 8 triangles, 0.75 high, number down both front faces, height on the back. The game knows both.
4. 100 m stubs: 6-sided, 0.2 high, one digit. Ten in a kilometre, about 24 triangles each. Leave out where the rail or gutter takes the space.
5. Hairpin board at the bend itself, square, in four fields: number, small picture, pass name, height above the sea.
6. Lean 0 to 3 degrees, three ages by hash.

## Risks
- Number textures: one small sheet of digits, not one texture for each stake.
- Stakes at the asphalt's edge meet the gutter and kerb (items built this week): put them on the kerb's outer side.
- Removing the square block changes nothing in play, but check nothing counts it as solid.

## Ask the user first
1. Kilometre posts: real yellow stakes, small and only readable when slow, or keep a readable plate?
2. Hairpin boards: at the bend like Irohazaka, or 18 m before as now, which helps the driver?
3. **The small Japanese line on the hairpin board**: your rule is English only for the UI. Does it hold for signs in the world too?
4. A little picture on each hairpin board?

## Not found, or thin
- Any photo of a yellow kilometre stake or a stub; a hairpin board other than Irohazaka's; Irohazaka's sizes; the law's own table for the speed sign.

## Written sources
- [MLIT 1964] Placing of point markers on first-class national roads, 10 March 1964 (mlit.go.jp/road/sign/kijyun/pdf/19640310chitenhyou.pdf). Drawings, pages 6 to 8.
- [MLIT 2015] Standard for installing road signs (mlit.go.jp, 20150416hyoushikisetti.pdf).
- [MLIT list] Table of road signs (mlit.go.jp/road/sign/kentoukai/PDF/1/99_ichiran.pdf).
- [Tochigi] Renewal of the Irohazaka curve signs (pref.tochigi.lg.jp/h53/r5kikaku/hyoushikigaiyou.html).
- [Tottori] Standard drawing 6-1.
