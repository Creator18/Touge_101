# R0. Any number of countries

Built 31 December 2026: `src/world/realms.js`, its wiring in `world.js`, `backdrop.js` `riviera()`. Asked for: a third country, then Greece, and no limit after that.

## How it works
- The countries are a list. They come in turn, 8 stretches each; the last stretch of each run is the shore road, still the only way from one to the next.
  With Japan and England alone this gives exactly the roads there were.
- A country is closed until `open: true`: then no road goes there. A test road can (`createWorld(seed, { countries })`, or `window.__countries` before `__dev.buildRoad`).
- "Not Japan" (`abroad`) and "England" (`eng`) are now two questions. About 30 places asked the second and meant the first.
- A shore road belongs to one of the two countries it joins (`shore` in the list): the country it leads to, and Greece's on the way back to Japan (2 January 2027: Greece 3, Riviera 2, England 1, Japan 0. Before, England and Greece came first and the Riviera's own front was on no road once Greece opened). Only an English one gets villas, huts and green lamps.
- Far land: one group a country, two at most to be seen at once, and only over the middle third of a shore road.

## When a country opens, every road past it moves
Japan, England, Riviera in turn: what lay behind the start (England) becomes the Riviera, and so on. Expected; say so when it happens.

## Checks
| Check | Result |
|---|---|
| Today's roads (12 seeds over 72 km each, 6 more that forgot and forked): points, zones, tunnels, skyline mix, sampled built pieces | identical before and after |
| Three countries, 8 seeds x 120 km: change of country off a shore road, shore under 2.5 km, two far lands off a shore road, Japan's things abroad, England's outside it | 0 of each |
| Order, for five lists of countries, 400 runs each: same one twice running; longest away | 0; as many runs as there are countries |
| Three countries, forgetting and forking, played back (8 seeds) | the same road, every point |
| Normal drive after it | 60 fps, no errors |

First version moved one road in twelve: an English visit is also counted from Japanese stretches, as a half; kept as it was.

## The Riviera opened (31 December 2026)
- `pickR` in world.js: position 0 and 6 of a visit are the corniche, 1 to 5 a hand dealt for that visit (`tour`): perched village, gorge and forest pass, the high pass, and one of the first
  three again. Never two alike side by side; the high pass never next to the coast.
- **Every zone past the first Japanese stretch has moved on every road.** With `countries: ['japan', 'england']` the 18 old roads are still exactly the same.
- **Over its tunnels** the seaward land was England's chalk cliff, a flat pale slab, with one blue strip where two places weigh the same. It has a profile of its own now (`CAPE_V`, `cape()`): a
  broken green hill down to rocks. Six joins on road 2 checked: no holes, no cracks.
- A drive can start in any of its places: the random start looks 52 km ahead (3 ms), not 40. The banners name them (HILL VILLAGE, RED GORGE, FOREST PASS, HIGH PASS); the expressway's banner had
  no words either.
- Laws with three countries, 4 roads x 60 km: 0 broken. Forgetting and forking played back on 8 roads, 120 km each: the same road at every point.

## Not done
No forks or crossroads on the Riviera (`ways`, `crosses`): they part on open country, and it has none.

## Greece opened (1 January 2027)
- `pickG` in world.js: position 0 and 6 of a visit are the white rim, 1 to 5 a hand dealt for that visit (`odyssey`): tower coast, rock pillars, ruins, slate villages, and one of them again, each in its turn. Never two alike side by side.
- **Every zone past the first Japanese stretch has moved on every road**, as when the Riviera opened. What is built in Japan near the start is the same.
- The random start looks 76 km ahead (52 before), so it reaches all four countries. Banners: CLIFF TOWN, TOWER COAST, ROCK PILLARS, ANCIENT RUINS, SLATE VILLAGE. Driver names that go straight there: CALDERA, TOWERS, PILLARS, RUINS, SLATE.

| Check | Result |
|---|---|
| Laws with four countries, 3 roads, 70 km ahead and some behind | 0 broken |
| The six joins of one visit (road 12), both mouths: holes, cracks, missing road; looked at | 0; all read well |
| Forgetting, forking and turning back, played back on 6 roads, over 200 cuts each | the same road at every point |
| Auto drive with traffic through a whole visit: 3 cars dry, 1 wet, 1 in snow, 101 km, in the lab | 0 hard hits; in snow 8.5 s of leaning on a wall |

Not checked: a live drive on the screen (the browser pane was hidden and ran at one frame a second), so no frame times; the other orders of the zones.
