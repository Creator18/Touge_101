# Cherry trees and fallen petals (upgrade item 37)

Built 2026-12-28 (`src/world/trees.js`, `cherry` and `cherryAt` in world.js). Researched 2026-12-28.

## Built
- Wide old cherry (4 shapes), a small one for yards and parks (3), a wild upright one (3). Colours `#f3d3de`, `#f5dae3`, `#efc9d6`, shade no lower than 0.76.
- **Places, not everywhere:** near lay-bys and villages, and one row of 100 to 160 m on the valley side in every 700 m. Elsewhere about one tree in fifteen is a wild cherry.
- Petals: 110 small ones a roadside tree, in a veil and along the road's edge, none in the wheel tracks. They fall round the camera only near cherries.
- Not built: weeping cherry, double late sort.

**Identity:** black crooked limbs holding up a wide, low, almost white cloud, broader than it is tall, whose edge droops back
toward the road; the ground under it dusted pale, with drifts along every edge.
**Not this:** four pink balls on a stick; candy pink; a neat round head; confetti of big petals.

## References (refs/sakura/, titles, authors, licences and links in credits.txt)
About 110 pictures passed as contact sheets: 80 from iNaturalist (two thirds are flowers close up; about 20 show whole trees), 9 from
the Library of Congress (old cherries in Washington, a gift of Japan and the same sort), 24 street views, 8 prints. 18 looked at large; 17 kept.

| photo | take from it |
|---|---|
| old-limbs-over-path | **the one to build from.** Trunk leans, limbs run nearly level for 6 to 8 m, black against pale; the edge hangs down over the path |
| clouds-and-black-limbs | from under: one pale mass with a few dark strokes through it. No single flower can be seen |
| bank-far-off | far off: a low, bumpy, pale band, twice as long as each tree is high, shaded below. Pink only just |
| dome-dull-day | on a dull day the crown is mauve-grey; broad dome from 2 m up |
| street-row-wires | a street row; a young one stands thin and upright, old ones are wide |
| park-crooked-trunks, low-spread | trunks lean and fork at 1 to 2 m; several limbs; undersides open |
| night-wet-street | **night and rain:** by a sodium lamp the crown is gold-brown, away from it grey; petals speckle the wet pavement and gather by the kerb; the road mirrors the lamp |
| petals-lie-on-path | petals as an even pale veil on path and grass, thickest along the edges |
| mountain-cherry-bronze | mountain cherry: flowers and copper-red young leaves together |
| double-pink | the double late sort: really pink, clumps like pompoms, green-bronze leaves among them |
| winter-street | bare: a dome of fine dark twigs on thick limbs |
| october | thin olive crown, half the leaves gone already |
| bark-bands | grey-brown with level bands and rough old scars |
| vase-young | young trees are a vase on a thin pole |
| print-hokusai-fuji, print-hyakki-bough | see Prints |

## What every real one does that ours doesn't (the brief)
1. **Wider than tall.** At 50 years 13 to 14 m across and 10 m high. Ours are about as wide as tall, 5 to 7 m each way.
2. **The limbs are the drawing.** Dark, thick, bent, 3 to 5 from a fork at 1 to 2 m, running out level. Ours have no limbs at all.
3. **It is nearly white.** The pink is in the shade and in buds. Ours (`#f2a9c4`) is the colour of the late double sort.
4. **The crown is one cloud** with a scalloped lower edge, thin at the rim, drooping at the outside.
5. **It leans to the light**, that is, over the road or out over the drop.
6. **On a mountain it is alone**: one pale puff among dark or new green trees, often a mountain cherry with copper leaves. Rows are planted: by
   villages, shrines, schools, dams, look-outs.
7. **Petals lie in a pattern**: an even veil under the tree, a line along the kerb and gutter, bare in the wheel tracks.

## Real sizes
| thing | real | source |
|---|---|---|
| somei-yoshino by age x | height 0.084x + 5.8; girth 3.78x + 16.4 cm; spread 0.206x + 3.2. At 30: 8.3 m, trunk 41 cm, 9.3 m. At 50: 9.9 m, 65 cm, 13.5 m (loose fit: they vary a lot) | NILIM no. 623 |
| mountain cherry (planted) | height 0.275x + 2.4; girth 4.62x - 17 cm; spread 0.311x. At 40: 13.4 m, 53 cm, 12.4 m | NILIM no. 663 |
| mountain cherry, wild | up to 20 to 25 m | Forestry Agency, Shiga (search summary) |
| spacing in a row | 8 m or more for this sort; 10 m ideal; at 2 m they starve each other | Meguro ward |
| fork | 1 to 2 m up; limbs 0.15 to 0.35 m thick | by eye |
| low edge of the crown | 2 to 3 m; trimmed to 4.5 m over a carriageway | by eye; see broadleaf.md |
| petal | about 20 x 30 mm | assumed in MONOist's calculation |
| petal's fall in still air | about 1.4 (by hand) to 1.8 m/s (fluid simulation). The famous 5 cm/s would need a rising wind | MONOist |
| in flower | opening to full 5 to 7 days or so; falls about a week later | Weathernews (search summary) |

## Colours (sampled light / middle / dark)
| what | light | middle | dark |
|---|---|---|---|
| crowns in sun, Washington | `#c5c4c1` | `#aea8a7` | `#83797a` |
| street row, sun | `#a6adbb` | `#989294` | `#5f5956` |
| dull day | `#989499` | `#756d71` | `#554f50` |
| under a sodium lamp | `#ab8558` | `#725337` | `#3b2a1e` |
| double sort | `#ac9085` | `#846355` | `#5c4333` |
| October | `#728795` (sky) | `#5d6457` | `#3b3e30` |
| bark | `#a8a09d` | `#807572` | `#514746` |

True blossom is a warm grey-white. A picture must cheat toward pink, but less than ours does.

**The trap: SEASON_FRAG knows a cherry by its pink**, and turns it green in summer. Checked with the shader's own sums:
| colour | seen as pink | in summer |
|---|---|---|
| `#f4dbe3`, `#ecc6d2`, `#d9b0be`, `#c9a0ae` | wholly | proper green |
| `#f0dde2` | 60 % | **pale grey-green** |
| `#f6e6ea` | 38 % | **stays whitish** |
| `#b08c98` | 86 % | dull green |
| `#a88a94` and darker, or blue below `#88` | under half | **mauve patches in a green tree** |

So: light `#f4dbe3`, middle `#ecc6d2`, shade `#d0a6b4`, no paler and no darker by hand, the rest from the light. Limbs `#3a2c28` and copper leaves
`#9a5a3c` are left alone in every season: copper leaves would therefore stay copper all year, so give those only to a few trees, or none.
In autumn the same pink goes orange (`#dd5527`), in winter grey `#cbc8c8`: too pale for bare twigs, more like frost.

## Joints
| where | what happens |
|---|---|
| trunk to ground | thick, leaning, roots showing as 3 or 4 ridges; moss on the north side |
| trunk to limb | a fork, never a T; limb thickness halves at each fork; two bends to a limb |
| limb to cloud | limbs go in from below and show again through one or two gaps |
| cloud to cloud | crowns in a row merge into one band with a bumpy top |
| over the rail | the edge droops *outside* and lower than the middle: on the valley side it frames the view |
| petals to road | veil under the crown; line against kerb, gutter lip, rail posts' feet; clear wheel tracks |

## Kinds (differ in outline)
1. **Old spreading** (somei-yoshino): 8 to 10 m high, 10 to 13 across, leaning. Planted places and the valley rail.
2. **Mountain cherry**: upright, 10 to 14 m, looser, smaller clumps, paler. Single, inside the wood (clifftop.js and mountain.js have their own pink crowns).
3. **Weeping** (shidare): a fall of thin curtains, one per shrine at most. No good photo of a whole one was found: from memory.
4. *Double late sort:* round, small, truly pink; a town park now and then.

## From the driver's seat
- 1 m is 65 px at 10 m, 13 at 50 m, 6.5 at 100 m. A tree 11 m across is 70 px wide at 100 m: outline and one shade line. Limbs 0.25 m thick are 3 px
  at 50 m: draw them to about 60 m, then drop them.
- The best view is under the drooping edge as you pass: undersides and black limbs against the sky. That is where facets belong.
- **Falling petals:** at 0.08 m size a point is 5 px at 10 m. A real one is 2 to 3 cm, 2 px at 10 m. Today's fall is slow, 0.35 to 0.75 m/s, half of the real
  one; at driving speed nobody can tell, and slow reads as anime. **Keep the speed; make them only where cherries are near**: today they fall in a cedar wood too.
- **Wet:** crown greyer, limbs black, petals stick flat and dull. **Night:** takes on the lamp's colour; without a lamp it is still the lightest thing on the hill.
- **Snow with blossom:** not found.

## Prints, anime backgrounds, games
- **Hokusai**: two trunks, gnarled and dark, the blossom not outlined at all: a scatter of small clumps, sky between them.
- **Hyakki**: one bent bough, zigzag, with three separate flat clouds of flowers on it. That is our near tree: **limb first, clouds hung on it.**
- **art of rally** has pink cherries before green hills on its Japan stages (a reviewer's words; no picture studied).
- 3D anime cherries in tutorials: the whole crown lit as one form (see broadleaf.md). My judgement: two values and a warm shade are enough.

## What the game draws today
`sakura()` in world.js: one leaning tapered pole, 3 to 5 icosahedra, 7 loose petals (one triangle each) at its foot; about 80 to 125 triangles. Every 4th sample along
both sides where the wood isn't thick, plus 55 % or more of the loose trees behind (when not hushed), town parks, shrines, beside houses.
**Works:** the pink band on the valley side is the game's signature. The lean. `petals.tri` on the ground. The season turn.
**Wrong:** no limbs, the shape, too strong a pink, far too many for a mountain, petals like darts of up to 0.4 m, one size, only at 2.6 m round the foot, none on the road.

## What must not change
- `rand()` order in `sakura()`: it draws scale, lean, yaw, number of puffs, then a set for each puff and petal (`tone` may draw too), and none when `nearHouse` returns
  early. Keep those draws; shape from `hash(ch('cherry'), ...)`. Same for `prand` of the falling points.
- `limit()` and the 2.2 m setback; `own = true` calls by houses, shrines and parks need a crown no wider than today's 4 m radius (`nearHouse(x, z, 4)`), or they enter eaves.
  **A wider tree needs a wider test, and that changes which trees stand and so the rand() order.** Way out: test the wide crown separately, draw the small kind if it fails.
- No cherry in England (`eng(i)`).

## Build brief, large to small
1. Four old-spreading shapes and two upright, made once. Each: trunk and 3 to 5 limbs of 2 or 3 bent pieces, 4 or 5 sides; then 6 to 9 flattened clouds hung on the limb ends,
   unequal (one large, some middling, small ones at the rim), undersides flat, rim lower than the middle.
2. Baked shade: 1.0 on top, 0.9 middle, about 0.75 under (in light terms), so it stays inside the pink range above.
3. Turn each so that its long side goes over the road or the drop.
4. Groups: rows of 4 to 10 at 8 to 10 m by lay-bys, villages, shrines; elsewhere singles 40 to 120 m apart. In between, broadleaf (item 36). See question 1.
5. Petals on the ground: veil of small triangles 4 to 7 cm, 60 to 120 to a tree, out to the crown's edge; a broken line of them at the road's edge; a few in the lane, none in the
   wheel tracks (dirt.js knows where those are; here 0.75 to 0.95 m each side of the lane centre).
6. Falling petals follow the nearest cherries (`stood` with a kind), fading out within about 30 m of the last.

**Budget:** near tree 300 to 380 triangles (limbs 110, clouds 230), far 120. At one tree in 8 m on one side, 16 a chunk: 6,000. Petals 1,500 a chunk. Less than today's crowd of loose trees.

## Risks
- Petals on the road shimmer: past 40 m a 6 cm triangle is under a pixel. Fade them into flat pale patches (0.5 to 1 m, irregular) beyond 25 m, or stop them there.
- Ink: outline the limbs, not the clouds.
- Petal triangles 6 cm above the road (`y + 0.06`) hang over a slope; lay them on the ground.
- In winter the grey `#cbc8c8` on a big crown will look like a snow cloud: worse than now, because larger. See broadleaf.md, question 1.

## Questions for the user
1. **How many?** Today spring is cherries nearly everywhere: untrue, but a look. Keep the endless pink road, or save them for places (lay-by, shrine, village, a valley-side row of 100 m) so that each one counts?
   (My advice: places, plus one long row in each stretch.)
2. How pink: near the real warm white, or half way? (My advice: half way, `#f4dbe3` over `#ecc6d2`.)
3. Petals whirling up behind the car as it drives over them: wanted as a later item?

## Not found
A mountain road under cherries (none in the open archive in April), petals along a gutter close up, a whole weeping tree, blossom with snow, any drawing guide from an anime studio.
The place labels in iNaturalist follow the finder; some "itosakura" are clearly the street sort.

## Sources
- NILIM technical notes [no. 623](https://www.nilim.go.jp/lab/bcg/siryou/tnn/tnn0623pdf/ks062308.pdf), [no. 663](https://www.nilim.go.jp/lab/bcg/siryou/tnn/tnn0663pdf/ks066309.pdf);
  [Meguro ward, Himonya cherries](https://d345i7cbfi6qy8.cloudfront.net/documents/1023/r4-himonnya-sakura-keikaku-gaiyo_1.pdf), pp. 5, 16
- [MONOist: how fast does a petal fall](https://monoist.itmedia.co.jp/mn/articles/1504/01/news031_2.html)
- Search summaries only: [Weathernews](https://weathernews.jp/news/202504/020135/), [Forestry Agency, Shiga](https://www.rinya.maff.go.jp/kinki/siga/mori-enjoy/okusimasyokubutu/yamazakura.html)
