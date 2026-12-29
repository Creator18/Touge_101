# Fire cabinets, emergency phones, reflectors (upgrade item 34)

Built 2026-12-28 (`src/world/tunnel.js`; all signs on one picture, `drawSigns`). Researched 2026-12-28.

## Built
- Red door in a dark frame every 50 m, sides in turn, a round red lamp over it with its own glow; in tunnels over 100 m one is the wide hydrant box.
  Grey phone door with a lit strip and the handset sign, and a green sign sticking out over it. One lit exit board with the running figure. Amber
  reflectors on the kerb's one side, white on the other. None in England.
- **Not built:** distances on the boards (they would have to be right).

Below is the research as it was written before building.

**Identity:** a **red** upright door sunk in a dark slot in the pale panels, one red lamp glowing at its top left; further on a grey door with a bright white
and green strip; a row of small amber sparks along the kerb.
**Not this:** cream boxes stuck on the wall with a red name plate, which is what we have.

## References
Yamanashi's two photo tours of its tunnels (`daizou.html`, `manriki.html`; about 20 pictures) and Fukushima's page. **Words only: the pages keep their
rights. Nothing kept, so there is no refs folder.**

| picture | what to take from it |
|---|---|
| extinguisher box, white light | **the one to build from.** Red double door, taller than wide (about 2 to 3), in a niche a little larger and black above; three white tiles 消 / 火 / 器 stacked low on the left; white instruction plate right; round lamp top left, push button top right; stands just over the walkway |
| same, orange light | the red goes to orange-red; the lamp is the only pink-red thing; tiles in a row at the foot |
| hydrant box | wide, nearly square, 消火栓 across the top in three tiles, two lamps above that light it |
| emergency phone | grey door, grey surround; left a **lit strip** 非常電話 twice, right a green sign with a white handset, SOS |
| same, under orange lamps | the lit strip is the only white-green thing in sight |
| boards | brown-looking (green in truth) 非常電話 75m with an arrow; white exit board, green running man, two arrows with metres |
| Otoge, Fukushima | grey steel box, phone and extinguisher in one |

## What real ones do and ours doesn't (the brief)
1. The extinguisher box is red all over. 2. It sits **in** the wall, in a dark slot, not on it. 3. The red lamp is on the box, small and round, not a
square floating above. 4. The phone has a light of its own. 5. Boards tell how far the next one is.

## Rules and sizes
| thing | real | source |
|---|---|---|
| push button, extinguisher, hydrant | every 50 m | MLIT standard, 2019 |
| emergency phone | up to 200 m apart | same |
| who must have them | by grade, from length and traffic; the lowest grade (D) needs none | same |
| phone light sign | 0.28 wide x 0.40 high, green, white letters 7 cm, black handset on a white square; two-sided, sticking out from the wall | MLIT equipment spec 5-15 to 17 |
| same at a lay-by | 0.48 x 0.63 | same |
| what the box holds | button, answer lamp, red lamp, phone socket, two extinguishers | Hiroshima Expressway |
| red box | about 0.65 x 1.25 | by eye |
| hydrant box | about 1.6 x 1.2 | by eye |
| open-road reflectors | up to 40 m apart, 0.5 to 1.0 m high, 7 to 10 cm, white or orange | MLIT notice 1984, search summary |

Our tunnels are short enough that a quiet one would truly have nothing. A touge player expects them, and they pace the drive: keep 50 m.

## Colours (sampled)
Red door `#cb061a` white light, `#cc3d03` to `#c43200` under orange; lamp glow `#ff4a5a` to white at its centre (by eye); phone green `#0d402f` to `#3d4a40`; housing grey N7
`#adadad` (from memory of the grey scale). **Season shader:** greens dark and bluish as in the present sign (`#1f8a55` was made for that); red with blue under
0x88.

## Driver's view
A red box 1.25 m high is 20 px at 40 m, 40 at 20 m: colour and the dark slot read; tiles are 3 white dots until 15 m; a 7 cm letter never reads at speed.
The lit strip and the lamp are seen from the mouth. Reflectors, 8 cm, are 1 to 2 px beyond 25 m: a light, not a shape.

## Weather, night, wear
Same all day. Soot film dulls everything but the lamp; rust at a door's foot. Reflectors flash only in headlights; painted steadily bright is a fair cheat.

## Simplified elsewhere
Nothing found. My judgement: slot, red block, three white squares, one glowing dot.

## Today (world.js, `s % 25 === 9` and `s % 50 === 24`)
Cream box, red 消火器 plate, square red light, sides in turn; phone every 100 m on the mountain side; white reflectors on the kerb every 10 m, both sides. **Works:** the
50 m rhythm, sides in turn, the phone's green, the reflectors' line. **Wrong:** the five points above.

## Must not change
Nothing may stand further into the road than the kerb's edge. Signs keep being shared textures. No new `rand()`. None in England.

## Build brief
1. Red box flush with the panels in a black slot 0.75 x 1.45; panels leave the gap (item 31).
2. Three white tiles, plate, button as **one texture** on the door; round lamp of 6 sides, glowing, with a small red wash on the panel.
3. Phone: grey box, lit strip and handset sign, plus the green two-sided sign on a bracket at 2.2 m.
4. One arrow board (非常電話 50m) between them, one exit board in tunnels over 100 m.
5. One hydrant box a tunnel, only from 100 m up. 6. Reflectors: small raised, amber on the kerb, left and right.
Under 150 triangles each.

## Risks
Flush faces fight in depth: slot 6 cm deep, door 3 cm proud of its back. Red lamp and tail lights look alike at a distance: keep it small and higher than a car's lights.
All text must be right: 消火器, 消火栓, 非常電話. These are real-world signs in the Japanese world, not game menus.

## Question for the user
Hydrant boxes and exit boards belong to bigger tunnels: include for richness, or keep only red box and phone?

## Not found
Any drawing of the red box; a tunnel rule for reflectors; whether a 70 to 148 m tunnel of this kind has any of it (by grade, likely not).
Sources: [MLIT standard](https://www.mlit.go.jp/road/sign/kijyun/pdf/tonnneruhijou.pdf);
[MLIT equipment spec](https://www.mlit.go.jp/tec/it/denki/kikisiyou/touitusiyou_08tnhijouyouR0303.pdf);
[Hiroshima Expressway](https://www.h-exp.or.jp/wp-content/uploads/5hijyou-kiki.pdf);
Yamanashi [1](https://www.pref.yamanashi.jp/kanjo/daizou.html), [2](https://www.pref.yamanashi.jp/kanjo/kanri/manriki.html);
[Fukushima](https://www.pref.fukushima.lg.jp/sec/41353a/ootouge-hijyousetubi.html);
[reflectors](https://www.mlit.go.jp/road/sign/kijyun/pdf/19840416shisennyuudouhyou.pdf).
