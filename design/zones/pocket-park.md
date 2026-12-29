# Pocket parks (upgrade item 78)

Built 2026-12-28 (`src/world/city.js`, world.js). Researched 2026-12-28. Trees and hedges: `broadleaf.md`, `sakura.md`, `shrubs.md`. The walk outside: `pavement.md`. **Photos: about 25 useful, mostly of single things in small parks; whole small parks seen in only five or six.**

## Built
About one plot in twenty, on the street: earth and worn grass, big trees, hedge or rail, swing, slide, sandpit, benches, tap, notice board, lamp; or one great tree with a round bench; or a paved corner.

**Identity:** a gap in the row of buildings: worn earth under big old trees, a low hedge, one swing in faded paint, a bench, a tap, one lamp.
**Not this:** a green tray with a cherry tree in it, hidden behind the houses.

## References (kept: `refs/pocket-park/`)
| picture | what to take from it |
|---|---|
| `swing-worn-grass` | A-frame swing, light blue legs, yellow bar, red caps; rubber mats, thin yellowed grass |
| `playground-lamp` | **the one to build from** for night: pale beaten earth lit in a round pool, bare trees, coloured posts, dark edge all round |
| `slide-night` | slide and steps under one white lamp, flats behind |
| `tiled-toilet` | small white-tiled hut with a green-edged roof, screen wall |
| `stone-bench` | plain concrete slab on two feet, wire fence behind |
| `tap` | the concrete drinking tap with a drain plate |
| `trellis` | timber trellis over paving, big trunks in bare earth, rope fence |
| `lamp-and-trees` | tall lamp, bare trees in winter |

**In words only** (rights of the inset photos unclear), ministry collections of park examples, read directly: a Sapporo street-corner park before and after: clipped hedge along the road with one opening, trees round the edge, slide, sandpit, swing, bar, bench, later just benches and an open space; a small park beside a car park: black mesh fence on a low concrete kerb, lawn, yellow slide, red swing, little roofed hut; a station plaza from above: old round trees kept, gravel, red tables.

## What every real one does and ours doesn't (the brief)
1. **It is on the street**, open to the walk. Ours start 30 m out behind the front row, so from the road **they are almost never seen**.
2. **The ground is earth**, pale and bare in the middle, grass or weeds only at edges. Ours is bright lawn.
3. **Big trees at the edges**, higher than the lots around deserve: zelkova, camphor, ginkgo, cherry; the middle is open.
4. **An edge with one way in**: hedge or low fence on a kerb, two or three posts to stop bikes.
5. **Three or four things in it**, old and brightly painted, faded.
6. **Blank side walls of the neighbours** close it on three sides, with pipes and air-con units.
7. **A name stone or board**, a notice board, a small steel store.

## Sizes
| thing | size | how known |
|---|---|---|
| neighbourhood park, standard | 2500 square metres | search summary, Setagaya and Sakai papers |
| the "pocket" kind | 300 standard, under 500 | search summary, Setagaya |
| smallest in Sapporo's list | 156 | search summary |
| Sapporo's small class | under 1000 | read directly, ministry paper |
| **ours** | 80 to 320 | code |
| swing, two seats | 2.3 to 2.5 high, 3 to 4 wide; low rail round it | by eye, rail from memory |
| slide | 1.6 to 2 high, 3.5 to 5 long | by eye |
| bench | 1.6 x 0.4 x 0.42 | by eye |
| tap | 0.8 high | by eye |
| toilet hut | 2.5 x 3, 2.6 high | by eye |
| hedge or fence | 0.8 to 1.2 | by eye |
| lamp | 4 to 5 | by eye |

So one city plot (16 x 16 m, about 250 square metres) is a true pocket park.

## Colours (sampled light / middle / dark)
Earth under a lamp `#d3c3b4` `#c7b7aa` `#b2a19a`; winter grass `#96918e` `#594f43`, sunlit `#9b8754` `#695a33`; tile hut `#c6c7c2` `#bbbbb3`; its roof edge `#818a5f`; lit wood post `#e6bfa0` `#c9aa96`. By eye: swing blue `#7fb4cc`, bar yellow `#d8b63a`, red `#b8433a`.
**To start from:** earth `#b9a888`, worn grass `#8a8a52`, kerb `#a8a49a`, play things at 70 % strength.

## How it meets the ground
Earth lies 0.05 to 0.1 m above the walk behind a 0.12 m kerb; the way in is level, two posts 1.2 m apart; a drain along the kerb; leaves gather along it. Today's tray stands 0.4 m high with a wall all round and no way in.

## Kinds (`hash(ch('parkKind'), k)`)
1. **Play corner**: swing, slide, sandpit, bench. 2. **Tree corner**: one huge tree, round bench, small shrine or name stone. 3. **New plaza**: stone paving, planters, long benches, young trees in a grid. 4. **Leftover strip** by the expressway piers: fence, shrubs, bikes. First two differ clearly from the road; the fourth can use the empty plots beside the crossings.

## Driver's view
A 16 m gap passes in 0.7 seconds at 80 km/h, but opens up from about 60 m off as **light and tree crowns between dark walls**: crowns over the walk are seen first, then the pale ground and one spot of colour. A swing 2.4 m high is 52 px at 30 m; its legs 0.08 m under 2 px: make them 0.12.

## Night, seasons, weather
Night: one white lamp, pool on the earth, all else black: a calm break between signs. **Season carries it:** cherry in spring (petals on the earth), shade and deep green in summer, ginkgo yellow carpet in autumn, bare in winter. Rain: puddles in the worn hollows under swing and slide. Snow: smooth white square with the play things sticking out.

## Today (`world.js`, inside "The city behind")
For stretches of 24 samples, 25 % by `hash('park')`: any block tried nearer than 130 m out becomes a kerbed lawn 9 to 18 m wide with 2 to 4 cherry trees. **Works:** cheap, clear of everything, breaks up the blocks from above. **Wrong:** the brief, place above all.

## Must not change
`br()` order in that loop (tree count and places come from it). The choice of plot type (`u` in `townSite`) comes from `r()`: turn a plot into a park by a separate `hash` instead. Clear-of-road tests. Trees must not reach over the lanes below 4.5 m. Gravel lots and their stall are item 71.

## Build brief
1. **Move them to the street**: about 1 plot in 25 in modern cities, by hash, taken from the `tower` type, never beside another gap. 2. Ground: kerb, earth, worn patches, edge grass. 3. Two to five large trees from the tree items, one cherry or ginkgo by city. 4. Hedge or mesh fence, way in with posts. 5. Shared set of things: swing, slide, spring animal (plain, invented), sandpit, bench, tap, bin, lamp, notice board, name stone, toilet hut on larger ones. 6. Neighbours' side walls finished (item 72 gives them). 7. Lamp and pool at night. 8. Existing back parks: earth tone, trees kept, nothing more.
About 1500 triangles without trees.

## Risks
Trees between two walls: crowns must not cut into buildings; pick narrow ones or trim. Pale earth beside pale walk: keep the kerb and hedge between. Thin play bars shimmer. A gap shows the row behind: it must have a finished face.

## Questions for the user
1. A street-side park about every 25 plots: more, fewer? 2. Play things, or trees and benches only? 3. One rare famous-looking big tree as a landmark?

## Not found, and thin places
A free picture of a whole pocket park between buildings, from the road. Play-thing sizes from a maker were not searched for.
Sources: ministry park examples [2022](https://www.mlit.go.jp/toshi/park/content/001512175.pdf) and [2025](https://www.mlit.go.jp/toshi/park/content/001768278.pdf) (read directly); [Setagaya](https://www.city.setagaya.lg.jp/documents/4915/4.pdf) (summary; the file itself was gone) and [Sapporo](https://www.city.sapporo.jp/ryokuka/midori/forest/h27/documents/shingi70-09sankoushiryo1.pdf) (search summary).
