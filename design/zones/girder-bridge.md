# River girder bridge (upgrade item 26)

Built 2026-12-28 (`src/world/bridge.js`, `girder`). Researched 2026-12-28.

## Built
- **Four kinds by hash:** `wall` (half: concrete girders on oval wall piers), `plate` (brown steel with stiffeners, hammerhead piers,
  brown rail of three bars), `old` (slab on pairs of round columns, thick white rails), `canal` (a city's: one span, no pier, blue rail).
- **Few spans:** one pier up to 44 m, two beyond, the middle span the longest. Three to five things in section: pale kerb and slab edge,
  shade, girder set back, more girders within, pads on the pier's ledge.
- **Pier:** wet hem, dark flood band to 1 m over the water, clean stem, dirt washed down from the joint, tipped concrete blocks at its nose.
- The deck (`deck()`) is shared with the red arches: kerb, slab, rail, four stone posts with a blank plate.
- **Look at it:** `course.bridgeMarks(a, b)`. Seeds (m): 7 at 362 and 16 at 294 (wall), 5 at -286 and 7 at -356 (plate), 14 at -386 and
  26 at 368 (old), 50 at 626 and 29 at 2604 (canal).
- **Not built:** lamps on city bridges; canal walls (the canal is still gorge.js's rocky stream); a flooded slab without a rail.

Below is the research as it was written before building.

**Identity:** a long, thin, level line laid over a river: pale slab edge, dark girder in its shade, one or two stout walls of concrete
standing in the water with their narrow end to the stream.
**Not this:** a thick pale plank on a row of round posts, one every 12 m, each on a tray.

## References (refs/girder-bridge/, titles, authors, licences and links in credits.txt)
From the same 125 photos as arch-bridge.md, about 40 show a girder bridge or its deck; 12 kept. Places: Tsunoshima, Osaka harbour, Fukagawa and
Asahikawa (Hokkaido), Nikko, Otsu, the Kuma, Shimanto and Niyodo rivers, and the Ministry's inspection manual, whose small photographs show just
the parts nobody else photographs. Those marked * are not free to keep.

| file | shows |
|---|---|
| wall-pier-blocks | the river pier: a plain wall, darker below its flood line, concrete blocks heaped round its foot, shingle beside it |
| pier-waterline | a big round-ended pier: pour lines, one thin bright line of water at its foot, blocks upstream with a little white |
| column-piers | an old slab bridge: two round columns, a short cross-head, stained slab edge, white posts and rails |
| red-plate-girder | small steel one: orange-red girder with a bright lower flange, dark underside, cross-head on two columns |
| girder-on-wall-piers | girders and wall piers in low sun: slab edge light, girder dark, pier warm |
| driver-sea-girder | the driver's view at its best: silver rail in two bars on curved posts, low kerb, sea right behind it |
| driver-long-bridge | grey rail, brown stained kerb, lamps alternating, line runs to a gate far off |
| driver-red-rail-rain, driver-small-town-bridge | red-brown rail with a capped post, rain; sky-blue rail, thick old kerb with weeds |
| finger-joint, bridge-end-road, mossy-kerb-brown-rail | the steel comb across the road; pale strips and a crack where the bridge begins; moss filling the kerb |
| *old railway, Yokohama | plate girders in rust and flaked grey, stiffeners every metre or so, stone piers with pointed ends and a pale tide band |
| *Tama river road bridge | half-round pier head on one stem, black streaks down from the joints |
| *Shimanto and Niyodo low bridges | bare slab, no rail, steel pipe legs with a round-ended cap: made to be flooded |
| *Kuma river, planners' pictures | new girder bridges dark brown, two spans, one oval pier: nearly invisible, as wanted |

## What every real one does and ours doesn't (the brief)
1. **Few spans.** River law wants at least 12.5 m between piers on the smallest rivers, 15 to 20 m on ours, over 20 on large ones. Ours has
   12 m everywhere: four or five piers where one or two would stand.
2. **The pier is a wall**, long way with the stream, round or pointed at the ends. Rows of columns catch driftwood; the handbooks turn from them in rivers.
3. **No tray at the waterline.** Footings lie 2 m or more under the bed. What shows round the foot is a heap of concrete blocks or stones.
4. **The deck is three things in section**: thin pale slab edge, a shadow under its overhang, girders set back a metre or so. Ours is one flat face 1.4 m deep.
5. **There is air between girder and pier**: bearings on small plinths, a dark slot. Ours sits flat on the cap.
6. **The underside has girders**, four or five lines along it. Ours is a flat sheet.
7. **It is stained where water runs**: under joints, at drains, down pier heads. Clean elsewhere.
8. **It starts and stops**: comb joint, name post, wing wall, guardrail.

## Real sizes
| thing | real | source |
|---|---|---|
| least span | flow under 500 m3/s: 12.5 m if the river is under 30 m wide, else 15; 500 to 2,000: 20; more: 20 + 0.005 x flow, up to 50 | Saitama, after the river structures order |
| piers may block | 5 % of the river's width, 6 at most | same |
| pier to bank | 5 m or more from the bank's foot (10 on bigger rivers) | same |
| footing | 2 m or more under the lowest bed is often asked for | same |
| under the girder | flood level + 0.6 to 1.0 m; 0.5 more where driftwood comes | same |
| girder depth | steel plate span / 18; concrete T span / 13 to 18; box span / 17 to 23 | Chubu bureau |
| so for 20 m | 1.1 to 1.5 m | my sum |
| usual spans | steel plate 30 to 60 m; concrete T 20 to 45; plain slab 5 to 25 | Chubu bureau, read off its chart |
| kerb | 0.60 wide, 0.25 high; 0.40 and 0.10 at a footway | PWRC; Chubu |
| rail | 0.60 to 0.70 over the kerb; 1.10 over the footway | Chubu |
| solid parapet | 0.25 to 0.30 thick at the top, joints every 4 and 8 m | Chubu |
| gap at the ends | girder runs 0.25 to 0.6 m past its bearing | Chubu |
| drains | every 20 m or less | Chubu |
| comb joint | 0.3 to 0.5 m wide | by eye |
| wall pier | 1.5 to 2 m thick for spans like ours | by eye, not found in writing |

## Values and colours
| part | light | middle | dark |
|---|---|---|---|
| kerb in sun (Tsunoshima) | `#b3b2a3` | `#a2a392` | `#2a2b26` (foot) |
| its road | - | `#5d6358` | `#32352d` |
| silver rail | `#c7cfcd` | `#9faead` | `#6d7b75` |
| pier stem, dull day (Tama) | `#64666c` | `#515258` | `#141211` (streaks) |
| pier head in shade | `#505155` | `#37393b` | `#181919` |
| old stone pier | `#a99480` | `#675b50` | `#202226` |

- Dry concrete is about 1.7 times as light as the road (Tsunoshima); in shade it is as dark as the road.
- Kuma river's new girder bridges: Munsell 10YR 2/1, "dark brown", so that they sink into the land. Only bridges that rise over the road get a strong colour.
- **To start from:** slab edge `#b8b4a8`, girder `#6f6c64` (concrete) or `#4a423b` (brown steel), pier `#a29e93`, its foot `#6c6a60`, streaks `#5a574f`.
  Today's `0xcfccc3` is too white for a thing meant to be quiet. Rail: silver `#b9c2c4` or brown `#5b4a40`, one per bridge.

## Joints
| where | what happens |
|---|---|
| road to deck | steel comb across both lanes between two pale strips; asphalt cracked and patched beside it; carries on up over the kerb |
| kerb to rail | posts on base plates, or set in; moss, grit and weeds along the kerb's foot |
| slab to girder | overhang about 1 m, always in shade |
| girder to pier | pad or steel shoe on a plinth 0.2 to 0.4 m high [by eye], dirt on the ledge |
| girder end to abutment | a dark slot, a rusty stain below |
| pier to water | dark band up to flood height, then paler; a thin bright line, a little white upstream; blocks or stones |
| pier to dry shingle | blocks half buried, driftwood on the upstream side [driftwood: from the texts, not seen] |
| abutment to bank | wing walls, a stone or block facing on the bank below |
| corners | a post with a name plate at each |

## Kinds to build (they differ in outline)
1. **Concrete girder on wall piers**: the usual one. Level, 1.2 m deep, one or two oval walls.
2. **Brown steel plate girder**: slimmer slab, deep dark girder with upright stiffeners, hammerhead pier (one stem, a head that tapers).
3. **Old slab on round columns** (today's idea, made right): short spans, two columns and a cross-head, white rail. For the small and the shabby; 15 m spans.
4. **City canal**: 20 to 28 m, so **one span, no pier**, between stone or concrete walls.
*Not now:* the flooded slab without a rail (Shimanto). It is the most Japanese of all, but our road needs its barrier.

## What the driver sees
- **On it, almost nothing but rail, kerb and sky.** 1 m is 65 px at 10 m, 32 at 20, 16 at 40 (720 lines, 58°). Top bar 0.12 m: 8 px at 10 m, 2 at 40.
- So the rail and the ends *are* this bridge for him: two confident bars, posts every 2 m, a kerb with a lit top and dark foot, the comb joint underneath.
- Water shows over the rail on the outside of the car and through it. Fewer bars show more river.
- Its side is seen from the bend before, from a lay-by, from the beach: there the pale line, dark band and the piers' upright strokes count.
- The comb is a dark line right across the road: 0.35 m is about 5 px deep at 10 m, under 1 px past about 23 m.

## Wear, weather, seasons, night
- Streaks under joints first; moss in the kerb; rust at rail feet; pop-outs in the slab edge last.
- Rain: kerb darkens to the road's grey, comb joint shines, streaks turn black.
- Snow: slab edge and rail carry a white line; the girder's face stays dark, so the bridge reads better than ever.
- Night: rail catches the headlights bar by bar. Lamps only on town bridges and long ones, alternating sides or one side.
- Autumn: leaves along the kerb. Flood time (storm): the river could stand higher; not needed.

## Prints, anime backgrounds, games
No source found on how any of them draws a girder bridge; museum pages with Hasui's bridges would not open a picture. My judgement: one ruled pale line, one dark band under it, piers as
two flat tones (light side, shade side), stains only at the piers.

## What the game draws today (`riverBridge` in `src/world/world.js`)
| part | today |
|---|---|
| length | 36 to 66 m; city canals 20 to 28 m |
| kerb | 0.2 high, 1.4 wide |
| side | one face from 0.2 down to -1.2; flat underside |
| rail | at HALF+0.75: 0.09 at 1.0 m, 0.06 at 0.55, a post every 2 m, near white `0xe2e4e6` |
| piers | every 12 m from the 5th sample: two 10-sided columns 1.4 to 1.6 m thick, a cap 1.5 x 0.9, a tray 3.4 m wide awash at -4.5 |
| foam | one white 20-faced lump at each tray's upstream side: item 27 |
| ends | a 5 m block, wing walls |
| levels | deck 0, water -4.6, bed -6.5; the river about 0.6 of the valley's width there (gorge.js `wide`) |
| England | the same function, `stone`: item 28 |

**Wrong:** the eight points; the rail nearly white, so it competes with the edge line; every bridge alike; canals with a pier in the middle of the boats' way.

**Works, keep:** girder depth of 1.2 to 1.4 (right for 20 m); water 2.5 m under the cap (clear of floods by the rule); the rail line; the deck meeting gorge.js's rows.

**Must not change:** `BRIDGE_RAIL`, `limit()`, deck height, `RIVER_Y`, `RIVER_BED`, `BANK`, `ravine()`; `rand()` order (`tone()` draws from it: about 7 calls a sample and side
here, so keep the calls or take care that nothing later in the chunk moves); new choices from `hash(ch('girderBridge'), ...)`.

## Build brief, large to small
1. **Spans**: 1 for canals; 2 up to 44 m; 3 above (15 to 22 m each, the middle one a little longer). Piers 5 m or more from the bank's foot.
2. **Section**: slab edge 0.35 deep at HALF+1.4, underside of the overhang back to HALF+0.4, girder face down to -1.2; three more girder lines inside, as simple upright strips.
3. **Piers**: oval wall 1.6 thick, 7 to 8 m long across the road, six-sided ends, 5 % batter if any; a ledge 0.4 deep on top; plinths; straight down into the bed. Kind 2: hammerhead.
4. **Foot**: dark band to about 1 m over the water; 6 to 12 blocks, one shape of block turned about, mostly upstream; none in canals.
5. **Kerb** 0.60 wide with a dark foot; behind it a ledge to the slab edge.
6. **Rail** by kind: two silver bars; brown with three; white posts and rails (old). At most three bars.
7. **Ends**: comb joint, four posts, stain under each joint.
8. **Canal walls**: check with shingle.js and gorge.js whose job they are before drawing any.
9. **Wear** by span: one darker, one cleaner; streaks only at joints and piers.

## Risks
- **Moving piers moves the foam** and the water's `lap` round them: build with item 27, or leave a hook (list the piers: middle, length, direction).
- **Shimmer**: rail bars past 40 m; girder stiffeners (leave them to near range, or skip).
- **Ink**: rail, kerb and slab edge are parallel creases a few pixels apart; the overhang's dark band helps if it carries no line of its own.
- **Z-fighting**: comb joint on asphalt: use asphalt.js's own layer, not a quad 1 cm up.
- **Clash**: a bank or bar of shingle in gorge.js may bury a pier's foot; fine, if blocks stand on `yAt`.
- **Triangles**: today about 100 a sample with rails (my estimate, not measured). Fewer piers pays for the section.

## Ask the user first
1. Three kinds, picked by hash, or one good one everywhere?
2. Lamps on city and harbour bridges?
3. A flooded-slab bridge without rails somewhere beside the road, as scenery only?

## Not found
- Wall pier thickness in writing; a free photo of a plain country road bridge from the river bank in good light; night; snow on a girder bridge.
- Driftwood on a pier, seen. A Japanese canal bridge in side view.
- Any print, background painting or game reference that could be opened.

## Written sources
- [Saitama, bridge handbook, planning](https://www.pref.saitama.lg.jp/documents/51755/r3tebiki_02_part2-1.pdf), 2-22 to 2-30;
  [Chubu bureau, road design manual, bridges 2025](https://www.cbr.mlit.go.jp/road/sekkeiyouryou/pdf/cb005_kyouryou_v202509.pdf), 5-9, 5-17, 5-33, 5-43 to 5-48
- [PWRC, kerbs and rails on bridges](https://www.pwrc.or.jp/s-pdf/1011-p062-065.pdf);
  [Ministry, bridge inspection manual 2024](https://www.mlit.go.jp/road/sisaku/yobohozen/tenken/yobo7_16.pdf), its parts 1, 2 and 6
- [Kuma river, colours of ten bridges](https://www.qsr.mlit.go.jp/yatsushiro_r/site_files/file/douro/kyoryokentoukai/03_kakukyouryousikisaikettei.pdf);
  [Fukui, bridge landscape guide](https://www.pref.fukui.lg.jp/doc/douken/kyouryoukeikangaidorain/kyouryoukeikangaidorain_d/fil/001.pdf) (low-key colours unless the bridge is a landmark)
