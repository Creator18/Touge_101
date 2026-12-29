# Bamboo groves (upgrade item 39)

Built 2026-12-28 (`src/world/trees.js`, `culm`). Researched 2026-12-28.

## Built
- Poles 1.3 m apart, six deep, each planted on its own ground, plumes bowing over the road; front two rows have joints; one in twenty dead and leaning, one in ten yellow.
- Evergreen material, so green all year. No spring gold; no dark strip behind (the bank's floor shows).

**Identity:** a dense comb of pale, straight, ringed poles rising out of a bare straw floor, leaning in over the road under a soft yellow-green
froth of plumes whose tips nod; black between the poles.
**Not this:** five green sticks with green balls on top; a clump in a pot; palm fronds; a grove that goes orange in autumn.

## References (refs/bamboo/, titles, authors, licences and links in credits.txt)
64 new pictures (iNaturalist, seen as contact sheets; many show a whole grove), 3 street views, a few prints, and `bank/hokoku-9`, `bank/sagano-5`. 20 looked at large, 16 kept.

| photo | take from it |
|---|---|
| path-leaning-in | **the one to build from.** Pole ranks lean in from both sides, plumes meet over the middle; the poles are paler than the leaves |
| edge-plumes | **the outline:** a row of nodding feather plumes of unequal height, each lit on its upper side; black low down |
| from-above | from above and on a far slope: overlapping scales, each plume pointing downhill; no poles seen |
| roadside-spring-gold, spring-gold-culms | **April and May: the leaves turn gold**, when everything else is fresh green |
| floor-and-nodes, culms-close | dark old poles, grey-violet bloom, a white ring under each joint, a line at it; straw floor |
| stand-inside | poles thin out into light by the fifth row; low green on the floor where light gets in |
| untended-fallen | an untended grove: dead poles lean across at 30 to 45 degrees, straw-coloured |
| bank-edge | at a cut bank: poles come straight out of its lip, with bushes at their foot |
| lane-closed-in | a lane between leaf walls down to the ground; litter in lines at its edges, bare in the middle |
| into-cedar | bamboo invading cedar: red trunks among green poles |
| over-wall-road | on a retaining wall over a Kyoto road: the driver sees plumes above, hardly a pole |
| snow | poles olive against snow, broken ones across |
| night-lamp | a lamp from below: poles stand out nearly white, all else black |
| print-snow-bamboo | see Prints |

## What every real one does that ours doesn't (the brief)
1. **Density.** 4,000 to 5,000 poles a hectare when tended (1.5 m apart), over 10,000 when not (1 m). Ours puts 4 to 6 every 8 m.
2. **Poles are pale and the gaps are black.** That contrast is bamboo.
3. **Clear pole for the lower half**, then branches; ours has balls only at the top 3 m.
4. **The crown is a plume**: long, soft, bending over at the tip, all leaning the same way (downhill, toward the light).
5. **The floor is straw**, bare, pale. (bank.js has that.)
6. **Joints**: a ring every 0.2 to 0.4 m. Seen only within about 15 m.
7. **Mixed ages**: fresh green, grey-green, a few yellow, one or two dead and leaning.

## Real sizes
| thing | real | source |
|---|---|---|
| moso (mosochiku), at most | 20 m high, 20 cm thick (Forestry Agency); 25 and 25 (Nagano) | |
| madake, hachiku | up to 20 m and 15 cm; hachiku 11 cm, whitish | same |
| usual moso | 9.7 to 17.5 m high; first branch at 4.9 to 7.7 m, about half way | 16 stands in China (Plants, 2024) |
| usual pole thickness | about 10 to 12 cm | Chiba trial plots 9.8 and 10.2; Yamaguchi uses 10 as its mean; Satsuma 12.0 (search summary) |
| length between joints | mean 21 to 28 cm, up to 46 | Plants, 2024 |
| poles a hectare | 2,000 to 3,000 for shoots; 4,000 to 5,000 for poles; 10,000 to 12,000 untended, dead ones counted | Forestry Agency |
| growth | full height in two or three months; roots creep 1 to 10 m a year | Chiba, Nagano |
| lean over a path | tips 2 to 4 m out | by eye |

## Colours (sampled light / middle / dark)
| what | light | middle | dark |
|---|---|---|---|
| plumes, sun | `#b3c296` | `#5e7a2a` | `#334d17` |
| plumes over a path | `#b0c088` | `#75864e` | `#48552f` |
| from above | `#acc49b` | `#869c7f` | `#536658` |
| April, May | `#959c45`, `#b1af5e` | `#737f2c`, `#8d8e48` | `#414f24` |
| poles, far side of a path | `#aeb4af` | `#70776b` | `#40463a` |
| poles, old, shade | `#88847d` | `#484b48` | `#252d26` |
| low gaps | `#2c4319` | `#172a0e` | `#050c04` |
| floor | `#7f726d` | `#635954` | |
| Kyoto road, February | `#475752` | `#222f25` | `#11211a` |

**With SEASON_FRAG, the worst case in part D.** Bamboo is evergreen, yet by the shader's own sums today's poles `#6f9a3e` turn **brick red `#d0623b`** in autumn, `#5f8a36` ochre, plumes `#8db650`
bright gold `#f7af4a`; in winter all go grey. bank.js knew it and nudged its plumes to straw, but not its poles. Of a dozen tried, only greens with red nearly equal to green (`#9aa060`, a sage straw) or bluish ones (`#2c5240`) hold; a fresh bamboo green does not. **So bamboo needs its own way out**: a material of its own whose season step skips "green" (one more key in `addSeason`), which cedar, pine and hedges could share. Snow and wet still apply.
Better still, let that material go a little gold in spring: that is the true season of bamboo's yellow leaves (May and June, says Nagano; April photos agree).

## Joints
| where | what happens |
|---|---|
| pole to ground | straight in, no flare; on a slope it starts at a right angle, then curves up within 1 m |
| pole to plume | branches begin half way, short, in pairs; plume widest at two thirds, tip bends over |
| plume to plume | overlap into one froth; gaps of sky small |
| grove to road | poles up to the very edge of the cut or wall; bushes there, none inside |
| grove to other wood | poles wander in among the trunks for 5 to 10 m; never a clean line |
| over wires, lamps | grows into them and gets cut; ours keep clear |

## Kinds (differ in outline)
1. **Tended grove**: even poles, open floor, clean. Near shrines, villages.
2. **Untended**: twice as many, thinner, with dead ones across and fallen; green down to the ground at the edge. On hills. The commoner kind today.
3. **Roof only**: on a wall or a high bank, where you see plumes and a black slot under them.
Low dwarf bamboo (sasa) is bank.js's.

## From the driver's seat
- 1 m is 65 px at 10 m, 32 at 20, 13 at 50. A 0.12 m pole is 8 px at 10 m, 4 at 20 m, 1.6 at 50 m. **Poles one by one to 40 m; beyond, a flat strip with pale lines.** Joints (3 cm) are 2 px at 10 m: only for the front row.
- Today's pole is 0.11 to 0.15 m thick: right. Its height, 8 to 12 m, is low but fair.
- At speed it is one beat: pale, black, pale, black. The strongest flicker of any wood here (Risks).
- **Night:** poles leap out white in the headlights with black behind: the most dramatic night scene of the tree items. **Wet:** nothing found; by reason poles darken and shine, plumes hang lower.
- **Snow:** plumes load up and bow toward the road (Harunobu's print shows it); poles stay dark. **Autumn:** green among red. **Winter:** green, a bit dull.

## Prints, anime backgrounds, games
- **Harunobu, Passing the Bamboo Grove**: the whole grove is **upright flat strips, side by side, two greens, each with a few level lines**, and over it big flat pillows of snow. No round shading, no leaf. Copy this.
- Leaf in ink painting is a spray of 3 to 5 blades hanging down [from memory]: as facets, one downward dart. Good for the plumes' edges.
- No source was found on bamboo in low-poly games.

## What the game draws today
`bamboo()` in world.js: 4 to 6 five-sided poles in a 1.6 m patch, three joints each, three 20-facet balls on top; about 140 triangles a pole (20 + 60 + 60), 700 a clump, one clump every 8 m along the road and more behind. `bambooZone` (mountain side only, noise over
45 samples) chooses the place. `bank.js` 'take': three-sided poles with two pads, straw floor: right idea.
**Works:** where groves are, the lean, floor, pole size. **Wrong:** far too few poles, far too many triangles each (60 on joints nobody sees), balls, colours in autumn and winter, no black behind.

## What must not change
- `rand()` in `bamboo()`: eight or so draws a pole plus those of `tone` and `pick`, and none if `nearHouse(x, z, 1.5)`. New poles from `hash(ch('take'), ...)`.
- `bambooZone` itself (bank.js `stand` and the `course.bamboo` list read it too).
- `limit() + 2`: no pole nearer. `stood`, `lampSegs`, `postAt`.

## Build brief, large to small
1. In a zone fill the first 9 m behind the edge with poles 1.2 to 1.5 m apart (hashed cells), three or four deep; every row back darker and simpler.
2. **Pole**: 3 sides, slightly bent in two pieces, lean 3 to 8 degrees toward the road: 12 triangles. Front row 4 sides (16) and a pale ring under 4 joints as one flat strip each (8).
3. **Plume**: two or three long flattened leaf shapes along the upper half, tip bent over, jagged lower edge: 24 to 30 triangles for the front rows, 12 behind. All point downhill or to the road, give or take 25 degrees.
4. **Backdrop**: near-black strip behind the last row, to 5 m up.
5. One pole in 12 yellow, one in 20 dead and leaning into its neighbours; in the untended kind one in 8.
6. Edge of the cut: bushes from bank.js; litter in two lines along the road.
7. Own material, evergreen, with the spring gold.

**Budget:** front pole with plume about 50, back 26. A chunk of grove on one side, 128 m by 9 m at 1.4 m: about 590 poles, 20,000 triangles. For comparison, today 16 clumps cost 11,000 for 80 poles.

## Risks
- **Flicker and shimmer**: poles under 2 px past 40 m must merge into the strip. Test with frames 0.1 s apart, and at night in the headlights.
- Ink on 590 poles is a black block. Outline the front row only, or none and let the black gaps do it.
- 590 `Props.add` calls a chunk are slow: write into one list.
- Poles must follow a slope one by one (`footY` for each), or half of them float.

## Questions for the user
1. Tended or wild? (My advice: tended by shrines and villages, wild on the hills.)
2. May groves close overhead for 60 to 100 m, as at Arashiyama? It would be a landmark of the drive.
3. An evergreen material: agreed? It mends autumn for bamboo, cedar, pines and hedges at once.

## Not found
A driver's view inside a grove, bamboo in rain, a grove bowed by snow (only on the print and one floor photo), official text on snow or roads, height of the lowest branch in Japan (the Chinese figures stand in).

## Sources
- [Forestry Agency: use of bamboo, 2018](https://www.rinya.maff.go.jp/j/tokuyou/take-riyou/attach/pdf/index-3.pdf); [Nagano: bamboo](https://www.pref.nagano.lg.jp/shizenhogo/kurashi/shizen/hogo/gairai/documents/28_take.pdf);
  [Chiba: spreading groves](https://www.pref.chiba.lg.jp/ninaite/seikafukyu/documents/h26-8_chikurinkakudai.pdf); [Yamaguchi](https://www.pref.yamaguchi.lg.jp/uploaded/attachment/221826.pdf)
- [Plants 2024, 13(11), 1484](https://mdpi.com/2223-7747/13/11/1484); search summary only: [Kagoshima trial](https://www.pref.kagoshima.jp/ad09/documents/112331_20240321120929-1.pdf)
