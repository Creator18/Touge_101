# 165 to 169. Wide roads, freeways, shifting traffic, avenues, weaving

Asked for by the owner, 30 December 2026: "in some city areas, we can go for multilaned roads and … multilaned freeways … weave around dynamically shifting traffic".

## Research

**Photos** (Wikimedia Commons; licences beside them): freeways in `design/zones/refs/freeway/`; 51 of avenues (Sakura-dōri in Nagoya, Aoyama, Meiji, Shōwa, Yasukuni) in `design/zones/refs/avenue/`.

- **Freeways.** Pale concrete walls and a paler middle barrier, black with exhaust at the foot. Tarmac laid lane by lane, polished where the wheels run. Noise walls with a glass strip at eye height.
  Green gantry boards, white kanji over romaji. Joints across the deck every span. Orange and black drums and a chevron board in the nose of every ramp.
- **Avenues.** A planted middle: a low hedge, trees in a row, azaleas in spring. Street trees on both pavements, zebras with a rounded nose in the middle and a blue keep-left disc on it, blue lanes for buses
  and bicycles, orange arrows and lines in Nagoya, footbridges, a pole at each bus stop.

**Sizes**

| What | Real | Ours |
|---|---|---|
| Lane, city expressway | [3.5 m, 3.25 allowed](https://www.mlit.go.jp/road/toukei_chousa/road_db/pdf/2026/13-2.pdf) | 3.5 |
| Middle, left shoulder | 2.25 m (1.5 least), 1.25 (same) | 3.0 between the inner lines, 1.75 |
| Barrier height | [0.6 to 1.0 m](https://www.mlit.go.jp/road/sign/kijyun/pdf/20040331bougosaku.pdf), [profile](https://www.pref.saitama.lg.jp/documents/51755/kyouyoubougosaku2.pdf) | 0.9 |
| Lane line | [8 m long, 12 m apart, 0.15 wide; edge 0.20](https://www.mlit.go.jp/road/sign/kijyun/pdf/19741226kukakusenn.pdf) | the same |
| Under a sign | [5.0 m](https://www.mlit.go.jp/road/sign/kijyun/pdf/20150416hyoushikisetti.pdf) | over 5 |
| Reflectors | [50 m apart at most](https://www.mlit.go.jp/road/sign/kijyun/pdf/19840416shisennyuudouhyou.pdf) | the same |
| Emergency phones | [about 1 km](https://www.e-nexco.co.jp/activity/word_data/wording/emergency_facility/) | 500 m a side |
| Lamps | [12 m high, 42 m apart at most](https://www.mlit.go.jp/tec/it/denki/gijyutukijyun/LED-guideline-hokansiryo.pdf) | 12.3 high, 40 apart |
| Speed by lane | [82–86, 93–97, 108–115 km/h](https://www.cst.nihon-u.ac.jp/research/gakujutu/63/pdf/F-14.pdf) | from these |
| A lane change | [7.6 to 7.8 s](https://arxiv.org/pdf/2108.06640v3.pdf), signal [3 s before](https://jafmate.jp/safety/traffic_rules_quiz_20240310.html) | from these |
| An avenue (Midōsuji) | [44 m in all; footway 4, lanes 3.25, a tree each 20 m](https://www.city.osaka.lg.jp/kensetsu/cmsfiles/contents/0000240/240862/chuukan-teigen2.pdf) | tarmac 23.2 m, tree strip 1.7 a side, lanes 3.25, trees each 20 m |

Weaving in other games: [Shuto Score](https://www.beamng.com/resources/shuto-score.39913/) keeps a chain going by close passes and loses it to a touch.

## How it works

- **`lanes.js`** has the cross-sections (`WIDE`), what they are at a place in the taper (`profile`) and the two courses (`freewayLegs`, `avenueLegs`). `world.js grow()` lays a wide stretch out
  in one go. Ask `course.wide(m)` for lanes, middle and edges anywhere: null on an ordinary road. `split` is true where something stands in the middle.
- **Freeways** (`wide.js` the road, `freeway.js` what stands along it): about one in 30 km, none on some roads. **Avenues** (`avenue.js`): one in every modern city, 1 to 1.3 km long; old cities have none.
- **Traffic** (`flow.js`): each car keeps its distance (the Intelligent Driver Model) and changes lanes when it helps it more than it harms the rest (MOBIL), signalling first. Further off than
  170 m a car is a light stand-in, whole again at 140 m. On avenues some stand at the kerb with their hazards going (`avenue.standsIn`): the rest go round them.
- **Weaving** (`points.js`): passes at speed fill a pot, close ones make the chain grow; seven quiet seconds bank it, a touch loses it.
- **Auto drive** (`carriageway.js`): sees its own side of the middle as a road of its own, lane by lane.
- **Starting places** (`placeAt` in `index.html`): never in the hedge; the own side's lane instead.

## As built (31 December 2026)

- Avenue: hedge in the middle, open at crossings with a rounded stone nose and a keep-left disc; zebras, stop lines, orange lines before them, diamonds and arrows; pipe fence, clipped bushes and trees
  behind the kerb; signals, blue boards, place names; at most one footbridge.
- **Found and put right on the way:** a city whose canals kept resetting its length ran for 13 km (seed 12); cars' indicators hung in the air beside the lamps; planted film cameras stood behind the noise wall;
  a guest online saw neither indicators nor stand-ins, and would have loaded every car whole.
- **Not as the list had it:** three lanes each way on an avenue, not two. No buses: only the game's own cars drive. Nobody turns off at an avenue's crossings: they are for people on foot, and their signals stay green.

**Checked**

| What | Result |
|---|---|
| Thrown at the middle and the fence, avenue, 84 times, 100 to 160 km/h | none got out; the middle crossed only at its openings and in the tapers |
| The same on a freeway, 15 times | none crossed |
| Auto drive, avenue, empty, twice | 0 touches |
| Auto drive, avenue, heavy traffic with cars at the kerb, 11 runs | 3 runs with a touch, 8 clean |
| Auto drive, freeway, medium traffic, 6 other cars from the kei van to the Jesko, a minute each | 0 contacts, 0 to 4 brushes of the barrier |
| Cars at the kerb, a minute of heavy traffic | 58 lane changes, 0 overlaps, 2 % of the time at a crawl |
| Frame rate, avenue, heavy | 60; longest frame mostly 46 to 67 ms, once 129 |
| Drawing, avenue against the ordinary city street | 1.68 to 1.86 million triangles against 1.91 (all passes); 476 to 525 draw calls against 522 |
| Memory after 3 × 20 km | 88 MB and 392 MB of buffers, flat |
| Overlap audit, avenue | only the route boards on the expressway overhead, 7 m up |
| Film camera, freeway | car hidden in 0 of 419 looks (7 % before); avenue 1 of 262 |
| A guest's screen, made from a host's lists in one browser | 8 whole cars, 19 stand-ins, indicators going |
| Looks | three avenues (seeds 2, 9, 12); day, night, rain, all four seasons |

**Not checked:** two real players on a wide road; a weak laptop; a fork that leads into a freeway, by eye; the overlap audit doesn't see what the newer builders draw.
