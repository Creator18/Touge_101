# Water at the piers (upgrade item 27)

Built 2026-12-28 (`bridge.js` `wakes`, `surf.js` `pier`). Researched 2026-12-28.

## Built
- The white lump is gone. Each pier has a flat patch on the river from 1.6 m above its nose to 15 m below its tail, or to the next fall.
  Its shader draws only what the pier does: a thin white collar at the nose, two pale lines off the shoulders, a dark calm tongue that
  narrows behind and sways; everything else is discarded, so no patch shows. The tail follows the river's own bend.
- Lines fade out between 70 and 130 m; the tongue stays, since that is what one sees from far.
- **Choices made for the user:** quiet and true, no driftwood.

Below is the research as it was written before building.

**Identity:** the river parts at the pier's nose, slides past its sides and closes again behind: a small bright collar in front, two thin lines
trailing back, a smooth quiet tongue between them.
**Not this:** a white lump. Not surf, not a ring of foam all round, not a boat's wake on a still pond.

## References (refs/river-piers/, titles, authors, licences and links in credits.txt)
About 185 pictures looked at in small for this item and item 28 together (many no use), some 30 larger; about 35 show a pier or block standing in water. 12 kept.
Most are English and French: free Japanese pictures of a pier in a running river were few. Those marked * are not free to keep.

| file | shows |
|---|---|
| fast-river-lee (Blois, the Loire) | strong current: broken white crests in a loose line some metres off the piers, none hugging the stone; scrub on a shoal at each pier's foot |
| flood-hardly-white (Angers) | brown high water: no foam at all, only long flat swirls and the pier's bright broken reflection |
| jets-between-piers (Saint-Aignan) | where the bed drops: white water comes out **between** the piers, and there is dark calm behind each one |
| arches-in-spate (Leeds) | a drowned drop under arches: white and brown lumps everywhere, black wet stone up to flood height |
| calm-river-apron (Thésée, low water) | tapered oval pier on a low pointed apron: a still dark river, a pale lit edge, a clean reflection, not one speck of white |
| pier-waterline (Japan, the ministry's manual) | big round-ended pier: one thin bright line at its foot; a little white on the blocks heaped upstream |
| stepping-stones (Ilkley, the Wharfe) | the whole subject in small: glassy above, a short dark slope in each gap, white below it, dying within 2 or 3 m |
| driftwood-raft (Calverley, the Aire) | a raft of branches wider than the pier, caught on it |
| pier-shoal-below (Fort Augustus) | a lone pier with a long low shoal of stones trailing from it |
| print-shin-ohashi, print-eitai (Hiroshige) | posts cut by a dark blue band, straight across, no foam; one curling ink line round a post's foot |
| print-sano (Hokusai) | a bridge of boats: white dots only along the side where the water squeezes through |
| *Yokohama stone piers; *Shimanto low bridge | tidal and quiet water: a pale dry band, a dark reflection; at most one hair-thin ripple line |

## What every real one does and ours doesn't (the brief)
1. **Speed decides everything.** Still water: no foam, only a reflection. Steady river: a bright thin line and ripples. Only steep or shallow water turns white.
   Our river at the bridges is a quiet pool (`steep` 0.04), so a pile of white there is wrong.
2. **What foam there is, is flat**: it lies on the water. Ours is a solid 20-faced stone, 1.8 m by 1.1 and half a metre high, bobbing at one end.
3. **It moves.** The lines tremble and slide downstream. Ours stands still while the river runs past it.
4. **The water piles up a little at the nose** and dips along the sides.
5. **The lee is calm**, a smooth tongue as wide as the pier, darker or shinier than the river beside it, and it closes to a point.
6. **White comes off the sides and between the piers**, not off the back.
7. **The stone shows the water's levels**: a dark wet hem, a dark flood band, a paler dry band above in tidal water.
8. **Rivers leave things**: blocks upstream, a raft of branches on the nose, a low shoal behind.

## Real sizes
| thing | size | source |
|---|---|---|
| our river's drift | about 2.3 m/s in the slow pattern (0.3 / 0.13) | `surf.js`, my sum |
| pile-up at the nose | speed² / 19.6: 0.05 m at 1 m/s, 0.2 at 2, 0.27 at 2.3, 0.46 at 3 | textbook physics, not measured |
| swirl beat behind a pier | width / (0.2 x speed): about 3.5 s for 1.6 m at 2.3 m/s | the same |
| nose shape | a square nose digs a hole 20 % deeper than a sharp one, 10 % more than a round one | FHWA HEC-18 |
| behind a long pier | swirls fade fast, and gravel often settles there | the same |
| least gap between piers | 12.5 to 20 m on rivers our size | `girder-bridge.md` |
| wet hem | 0.2 to 0.4 m | by eye |
| flood band | 1 to 2 m, top edge level and sharp | by eye (the manual's pier, Leeds) |
| white below a gap | 2 to 3 m behind the stones at Ilkley, stones about 0.5 m wide | by eye |

## Values and colours
| part | light | middle | dark |
|---|---|---|---|
| Loire, low sun | `#666f8c` | `#364161` | `#232d46` |
| Angers, flood | `#6e7678` | `#686866` | `#5b5c54` |
| still river in shade (Thésée) | `#51636d` | `#283521` | `#1c2417` |
| pier: dry stem / flood band (Japan) | `#828c8d` / `#63635b` | `#747d82` / `#36373b` | `#3e474c` / `#262729` |
| broken water below the stones | `#c4c2c3` | `#5c576b` | `#282c2d` |
| Hiroshige's band at the posts | - | `#172437` | `#0e1b2e` |

- The flood band is about half as light as the dry stem. That edge reads from much further than any foam.
- Real foam in a river is light grey, not white. Ours stays the game's own `uFoam`, so use very little of it.
- **To build with:** only the river's own colours: `uDeep` for the lee, `uLight` for the lines, `uFoam` for the collar and few flecks. No new blue.

## Joints
| where | what happens |
|---|---|
| nose to water | pile-up: a crescent 0.3 to 0.6 m wide, white only here |
| sides to water | a dark dip, then a thin light line |
| tail to water | two lines meet; swirls take turns left and right |
| blocks to water | broken: each block has its own small light edge, no common ring |
| pier to dry bar | no water effect at all; shingle or blocks up against it |
| bridge's shadow on the water | dark band right across; foam in it is grey [our toon light does this or not: look] |

## Kinds (by the water, not by the pier)
1. **Quiet** (canals, estuaries, harbours): reflection or dark hem only. No lines.
2. **Running** (our rivers under girder bridges): collar, two lines, tongue. The usual one.
3. **White** (under a fall, steep beds): jets between the piers, calm behind. We have no pier in such water today; write the rule so that `steep` brings it.

## What the driver sees
- **From the deck he can't see the nose of a pier at all.** Eye 6.8 m over the water, kerb top at 5.9 m from the middle: the nearest water he
  sees lies about 9 m beyond the bridge's edge on his own side, about 20 m on the other [my sum; car 2.25 m from the middle].
- So on the bridge, only a tail that is 10 m or longer is seen, and only downstream (the sea side). The collar is for the approach bend, the shore and the replay.
- From the bend before: at 60 m, 1 m is 11 px. A collar of 0.5 m is 5 px wide but squeezed flat: about 1 px high. **The dark band on the pier and the
  tail's length count; the collar's detail doesn't.**
- Past a parapet in England (1.2 m high) there is hardly any water to see. From the banks and the road before the bridge there is.

## Weather, seasons, night
- Rain: rings all over hide the fine lines; the collar stays.
- After a storm: brown and higher in life; not proposed.
- Snow: caps on the blocks and the pier's ledge above; water darker by contrast; no ice.
- Autumn: a few leaves caught at the nose and in the lee, slowly turning. Cheap and pretty, near only.
- Night: foam must not glow. Check that `uFoam` takes the night's light like the river does.

## Prints, anime backgrounds, games
- **Hiroshige and Hokusai put no foam at a post.** The post is cut straight, the water is a dark band at its foot, one ink line may curl round it.
- Hokusai's Sano shows the other trick: dots of white on one side only, so one sees which way the river runs.
- `water.md`'s look (hard bands, moving the way the water does) is the same idea. A foam edge drawn from a distance value, cut hard, is what surf.js does at banks.
- I found no breakdown by a studio of water at piers, and did not fill it from memory.

## What the game draws today
| part | today |
|---|---|
| lump | `riverBridge`: an icosahedron, radius 0.55, stretched 1.6 x 0.5, `0xf2f7f9`, at -(HALF+0.9), RIVER_Y+0.1; one for each pier; same in England |
| which end | off negative = the mountain side = upstream. Right |
| river | `gorge.js`, "the water": rows across at -DECK-0.8, -DECK, -2.2, 2.2, DECK, DECK+0.8, then every 3 m; 8 strips across the whole width |
| its data | `aR`: metres across, metres down, metres from its bank, how steep |
| shader | `surf.js`, 'surf-river': foam where `bank` is under -0.4, bands from two layers of facets sliding down |
| canals and harbours | whatever water lies there (`lap` along the walls); piers have only the lump |

**Works, keep:** the bank foam and the bands; the level; opaque water with polygon offset; one `uT` for all.

**Must not change:** `RIVER_Y`, the river's rows and width, `aR`'s four meanings for the banks, `lap`, `rand()` order (the lump calls none, so it can go freely), new
choices from `hash(ch('pierWater'), ...)`.

## Build brief, large to small
1. **Take the lump out.**
2. **The pier's own marks**: wet hem and flood band as real strips on the pier. This is item 26's and 28's mesh; do it with them.
3. **One flat patch of water for each pier**, laid on the river, own small mesh: from 2 m above the nose to 14 m below the tail, about 7 m wide, cut round the
   pier's outline. The river's own rows are too coarse (3 m and more) to hold this, so don't push it into `aR`.
4. **Its data**: metres from the stone; metres along; which side; the pier's half width. Drawn by a branch of the river shader, so bands, colours and time are the same.
5. **Shape**: collar 0.3 to 0.6 m at the nose, thinning to nothing halfway down the sides; two light lines leaving the shoulders, opening to 1.5 pier widths; a
   tongue of `uDeep` between; lines broken by the same facets, sliding down at the river's own speed.
6. **Life**: the tail sways a little, one side then the other, 3.5 s a beat. The collar's edge trembles; it never blinks.
7. **By speed**: scale all of it by the water: 0 in canals, 0.5 to 1 in rivers, white jets only where `steep` passes 0.25.
8. **Edges**: past the patch the river must look untouched: throw the pixel away wherever no mark is drawn, so there is no square of water to see.
9. **Things**: blocks upstream (item 26); a raft of 5 to 8 branches on about one pier in five; a low shoal behind one in five, never both.

## Risks
- **Z-fighting**: patch on river, both opaque and flat. The river has offset -1; give the patch -2, or raise it 3 cm (look at 80 m).
- **Order**: opaque with discard is safe; no blending.
- **Shimmer**: thin lines far away. Fade the lines to nothing between 60 and 120 m, keep the tongue longer.
- **Position**: item 26 moves the piers. Take their list from one place (middle, direction, length, width), not a second copy of the `for` loop.
- **Bends**: the bridge can cross at an angle and its river wanders (`middle`, `gorgeBend`); the tail should follow the river's line, not the pier's.
- **Banks**: a pier near the bank: cut the patch where the bed rises over the water.
- **Triangles**: about 60 to 100 for each patch, one draw with the river's material [estimate].

## Ask the user first
1. Quiet and true (thin lines, dark tongue), or a bit more white than life so that it reads in the replay?
2. Driftwood on some piers?
3. The same for boats, islands and the breakwater later (`water.md` leaves them open)?

## Not found
- A free photograph from above of the V behind a pier; its width and length here are by eye and by the usual physics.
- A Japanese mountain river running white round a pier. Speeds of real rivers at bridges, measured.
- Anime backgrounds or game breakdowns on this subject.

## Written sources
- [FHWA, HEC-18, 4th edition](https://www.fhwa.dot.gov/engineering/hydraulics/pubs/hec/hec18.pdf), 3.6 and 3.7 (superseded by the 5th edition, 2012; used only for how water behaves at a pier)
- [Ministry, bridge inspection manual 2024](https://www.mlit.go.jp/road/sisaku/yobohozen/tenken/yobo7_16.pdf), 6-10
- `design/zones/water.md`, `ravine.md`, `girder-bridge.md`
