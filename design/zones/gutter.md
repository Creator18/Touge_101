# Open gutter (mizo) and its grates (upgrade item 21)

Built 2026-12-28 (`src/world/gutter.js`). Researched 2026-12-27.

**Identity:** two pale, thin concrete lines with a black slot between them, the far line higher, mossy and hung with turf;
now and then a run of lids, one dark grating in it, and a square basin wherever anything changes.
**Not this:** one trench of one shape all the way; a broad concrete path beside the road; grates lying on the ground.

## References (refs/gutter/, titles, authors, licences and links in credits.txt)
About 700 photos passed as small contact-sheet pictures, most of them roads fetched for earlier items; about 75 looked at larger.
A gutter or its edge can be read in about 50: Wakasu, Kamikake and other Hyogo passes, Zushi, Takato, R169 and R439, R52,
Yamba, Roppo Kaido, Iriomote, Kyoto, Taketa, Kamakura. 13 kept.

| file | place | shows |
|---|---|---|
| open-pass | Wakasu Pass, Hyogo | the open U: thin flush near lip, few leaves in the bed, far wall higher, stepping unit by unit round the bend |
| open-basin | a wooded lane | black slot, lit far wall, a square basin and a broken cover |
| open-leaves | Kamikake Pass | leaves fill it level and bury the white line; only the mossy far wall is left to read |
| apron | R152, Takato | the L: pale edge, sloping apron, a wet line at its low side, kerb in shade |
| kerb-tunnel | Zushi | low kerb, damp joint, a strip of asphalt, a wedge of grass, mossy wall |
| lids-tunnel | Gosha tunnel, R169 | lids dropped between two paler lips; a short black slot at each joint |
| lids-wall | Eitani-Tentsuji road | lids at a wall's foot; weeds in both long joints |
| portal-basin | Shin-Yamanokami tunnel | lids run up to the portal, a dark basin just before it |
| lids-grating | Yamba | new lids with a grating at intervals, dry leaves against the outer side |
| driveway-gratings | Kumano | steel gratings where wheels cross |
| cross-drain | Roppo Kaido, Kitakata | a grating strip square across the whole road |
| one-slope | Iriomote | a wide sloping slab falling to a slot at the road's edge |
| wet-edge | Minami Alps road | in rain: one dark line, a green wedge, then rock |

## What every real one does and ours didn't (the brief)
1. **It changes kind.** In a cutting the standard is a shallow L, not a U: Nagano says so for roads, Tochigi for paved forest
   roads. A deep U is for places with real water. Ours is one U everywhere.
2. **The far side stands higher than the near side**, and is the line you read. The near lip is thin and flush with the asphalt.
3. **The concrete is thin.** Lips are 5 to 10 cm; behind the far one come litter, turf, a wedge of grass, then the wall. Ours
   has a 41 cm slab there.
4. **Lids lie in it, not on it**: flush, between paler lips. The black hand slots at the joints show, not the joints.
5. **Gratings belong to the lidded runs**, about 1 m in every 10. Ours draws one only where there are *no* lids.
6. **Changes happen at a basin**: a square box at a junction, a bend, a tunnel mouth, a change of size. Ours just stops.
7. **It is made of short straight units**, so on a bend it is a polygon with small steps, not a smooth curve.
8. **Moss, damp and leaves come in long stretches** (shade, foot of a wall, inside of a bend), not piece by piece.

## Real sizes
| thing | real | source |
|---|---|---|
| U gutter 300 | 0.30 m clear (0.26 at the bottom), 0.24 / 0.30 / 0.36 deep, walls 5 cm, 0.60 m units | Tottori, after JIS A 5372 |
| other U widths | 0.24, 0.36, 0.45, 0.60 m | same |
| drop-in lid | 0.41 wide, 0.50 long, 9.5 cm thick, 5 mm gap a side | Kawasaki |
| lid on top (light) | 0.40 wide, 0.60 long, 6 cm (10 cm under wheels) | Tottori, Kawasaki |
| L gutter | apron 0.25 to 0.35 falling 5 then 10 %, kerb 0.10 wide and 0.10 high, 0.60 m units | Aomori, Kawasaki, Nagano |
| dish gutter | 0.75 wide, only 7 cm deep, flat middle 0.35 | Hokkaido |
| earth ditch (gravel roads) | V, 0.69 wide, 0.30 deep | Tochigi |
| grating | 0.995 (or 0.50) long, 0.41 wide; bars **across** the gutter every 3.5 cm, ties every 10 cm | Aomori |
| gratings among lids | 1 m in 10 m (Kawasaki, maker); 1 lid in 10 (Okazaki) | |
| basins | about 20 m apart in towns; else at joins and changes of size | Nagano |
| behind the gutter | a strip rising 5 % to the slope's foot, room for snow | Nagano, fig. 2-3-19 |
| cross drain | placed so water runs no more than about 100 m along the road | Tochigi |
| snow gutter | 0.4 to 0.5 wide, 0.6 to 0.8 deep, hinged gratings 0.8 to 1.0 long | Seppyo 1986 |

## Values and colours (medians from the photos; use the **relation to the asphalt**, not the raw hex)
| part | sampled | against its asphalt |
|---|---|---|
| lid in sun | `#b9beb7`, new `#c0bbb5` | 1.1 to 1.35 times as light |
| lid or lip, dull day or shade | `#757688`, `#726e6b` | about the same, up to 1.4 |
| old slab, stained | `#615b4b` | 0.6: old concrete can be *darker* than the road |
| far wall, lit top / stained foot | `#aab5ad` / `#686c5e` | 1.25 / 0.75 |
| slot | `#343341`, `#2e2e24` | 0.3 to 0.4 |
| damp joint | `#53535d` | 0.6 |
| moss, lit / on the wall | `#969c56` / `#7d7834` | yellow-green, the one accent |
| leaves in it | `#9e7058` (flash), `#837c76` | near the road's value, warm |
| galvanised grating | `#9bb0cd` in glare, `#898c91` | light and bluish where it reflects sky; dark seen from above |

The game's `CONC`, `BED` and `LITTER` already sit in these bands. The colours are right; the shapes and where they go are not.

## What the driver sees
- Worked out for the chase camera (2.2 m up) from the middle of the near lane: only the outer 10 cm of today's 48 cm bed shows, the
  near lip hides the rest. From the far lane no bed, just the top 16 cm of the far wall. **The far wall is the gutter.**
- At 720 lines and 58°, ten metres ahead: the slot is about 32 px wide, a 0.5 m lid 7 px long, today's 16 mm joint 0.2 px.
  At 19 m a lid is 2 px. So **lines along the road carry the look; anything across it is for close by only.**

## Joints
| where | what happens |
|---|---|
| asphalt to near lip | a dark damp line, weeds; old asphalt sags or creeps ragged over the concrete |
| far lip to bank | turf and moss hang over the top; leaves pile behind |
| far lip to cliff or wall | a wedge of grit, fallen stone, grass, 0.2 to 0.5 m wide |
| open to lidded, U to L, bend, lay-by | a basin |
| driveway, path, bus stop | lids or gratings across the crossing; old lanes use one slab |
| tunnel | lidded for the last stretch, basin before the portal, lids on inside by the walkway |
| rock gallery | lids hard against the wall |
| bridge | none seen crossing; ends before the abutment [my judgement, no source found] |

## Kinds to build (they differ in outline)
1. **Open U**: wooded banks and wet cliffs. Near lip 0.08 to 0.10 flush; far lip 0.10 wide standing 0.12 to 0.18.
2. **L**: the usual foot of cliffs, nets and lattices. Apron 0.35, a wet line at its low side, kerb 0.10 high, then the wedge.
3. **Lidded**: shrines, tunnel mouths, lay-bys, house plots. Flush lids between lips, one grating in 10 m.

**Basin**: the piece between any two of these: 0.6 to 0.7 m square, rim 5 cm proud, dark grating.
Optional fourth: the one-slope slab at the foot of a sea cliff. The dish is too shallow to tell from the L at speed.

## Wear, weather, seasons
- Order: damp line and algae first, then grit, weeds in the long joints, moss on the far wall, broken lids last.
- Autumn: Nagano sweeps mountain roads about once, when most leaves are down. A few stretches full to the brim, others clear.
- Rain: a thin bright strip of water in the bed, lips darker. Dry: a dark bed with litter.
- Night: slot black, far lip and kerb catch the headlights. No lights of its own. Reflectors stay with the guardrail item.
- Snow: ploughed snow lies over the strip behind it. Snow whitens by the way a face points (`uSnow` in world.js), so a flat bed goes
  as white as the road: check that the slot still reads, or let it be full.

## Prints, anime backgrounds, games
No source on how any of them draw gutters was found, so this is my judgement: two pale lines and one dark
one, lids as a rhythm close by, a grating as a single dark block. Initial D's gutter trick is well known, but pages disagree on whether
Haruna's gutters are covered today, and none gives a size. Don't claim ours is a copy.

## Built (src/world/gutter.js, 2026-12-28)
`verge.js` still decides where a gutter is; `createGutter` draws its cells, from the asphalt's edge to 1.15 m out.
- **Kinds** in blocks of 20 m (`kind`): `open` (deep U, far lip 0.135 high), `apron` (shallow L, wet line, kerb 0.115), `lids`
  (flush lids between lips, far lip 0.06). Lids by reason first: within 22 m of a tunnel, a shrine, a house's drive, a lay-by's ends.
- **Basins** (`basin`) wherever the kind changes, at both ends of a run, where a drain comes in, and about every 52 m.
- **Wear in stretches:** `damp` (moss on the far wall, water in the bed), `fill` (drifted leaves up to the brim), age of the concrete.
- **Gratings** 1 m in 10 of a lidded run, bars across, over a dark recess. About 1 lid in 80 is broken and lies in the hole.
- **Drains across the road** (asphalt.js, `drainOf`): on Japan's mountain roads, about every second 124 m slot where nothing else is
  in the way. Cracks, repairs, words and edge lines keep clear (paint.js `run`, `clear`).
- **Fallback:** the dark boxes on the ground are gone; beside a forest track the ditch is earth-coloured.

**Keep to:** o 1.15 at y 0.05 is the cliff's foot and never moves. Inner edges are buried under the next piece, so nothing cracks.
Grip and the barrier line are unchanged (user told before the build: grip over lids stays the same).
`course.gutterMarks(a, b, side)` lists kinds, basins and drains.

## Learnt while looking
- One flat strip of leaf colour is an orange ribbon: a ragged ridge in triangles, with near-black gaps, is leaves.
- Joint and hand slot in the same dark make a bow tie on every lid: the joint pale, only the slot dark.
- `look.js` snaps to 2 m along the road: test flicker by moving the camera sideways, not along.

## Checks
Cracks and pieces in one plane: none at 17 places on seeds 7, 12 and 77773 (one numeric seam at 560 m, gone on a denser grid).
A stretch without gutters is unchanged. Seed 7, 640-1060 m: triangles 1,031,850 -> 1,007,046, frame time no worse; flicker about
the same (2.8-5.9 % before and after). Seen in autumn, storm, snow, night, evening and from the car, one wheel over it.
See it: seed 7, 230 m apron, 330 lids to a tunnel, 560 lids to open, 640 leaves, 794 drain; seed 77773, 994-1056 m lay-by.

## Left out
The one-slope slab at a sea cliff, snow gutters, a different grip over lids, a wheel dropping into the slot.

## Not found
Snow over a gutter, a gutter at night, one meeting a bridge, Haruna's own, good photos of rain running in one beside a pass road,
and any drawn or game reference. Load class of real mountain lids is not known. Two photos (`lids-tunnel`, `wet-edge`) have colour casts.

## Written sources
- Tottori, standard drawings [U](https://www.pref.tottori.lg.jp/secure/1016668/2-02_pu.pdf), [flumes](https://www.pref.tottori.lg.jp/secure/1016668/2-03_f.pdf);
  [Aomori](https://www.pref.aomori.lg.jp/soshiki/kendo/seibikikaku/files/zusyu-01sokkou.pdf);
  [Kawasaki](https://www.city.kawasaki.jp/530/cmsfiles/contents/0000071/71088/01.R08haisui_260401.pdf)
- [Nagano design standard](https://www.pref.nagano.lg.jp/gijukan/infra/kensetsu/gijutsu/documents/02-3.pdf), pp. 2-3-31, 32;
  [Tochigi forest roads](https://www.pref.tochigi.lg.jp/d08/gijyutucyousei/rinndou/documents/tochigi_rinndou_saibukijun_r071010.pdf), B-2 to B-5;
  [Hokkaido farm roads, ch. 7](https://www.pref.hokkaido.lg.jp/fs/1/2/0/4/9/2/7/7/_/%E7%AC%AC7%E7%AB%A0%20%E6%8E%92%E6%B0%B4%E6%96%BD%E8%A8%AD%E3%81%AE%E8%A8%AD%E8%A8%88.pdf)
- [grating maker](https://www.takara-kizai.com/grating_smart-usage_for_drain/)
- Read only as search summaries, not opened:
  [Okazaki](https://www.city.okazaki.lg.jp/_res/projects/default_project/_page_/001/003/797/file7.pdf) (scan without text),
  [leaf sweeping](https://kuruma-news.jp/post/106442/2),
  [snow gutters, Seppyo 48-3](https://www.jstage.jst.go.jp/article/seppyo1941/48/3/48_3_141/_pdf/-char/ja)
