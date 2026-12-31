# R0. Any number of countries

Built 31 December 2026: `src/world/realms.js`, its wiring in `world.js`, `backdrop.js` `riviera()`. Asked for: a third country, then Greece, and no limit after that.

## How it works
- The countries are a list. They come in turn, 8 stretches each; the last stretch of each run is the shore road, still the only way from one to the next.
  With Japan and England alone this gives exactly the roads there were.
- A country is closed until `open: true`: then no road goes there. A test road can (`createWorld(seed, { countries })`, or `window.__countries` before `__dev.buildRoad`).
- "Not Japan" (`abroad`) and "England" (`eng`) are now two questions. About 30 places asked the second and meant the first.
- A shore road belongs to one of the two countries it joins (`shore` in the list): England before the Riviera before Japan. Only an English one gets villas, huts and green lamps.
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

## Not done
The Riviera has no places of its own: its land is still the bare Japanese mountain road without the Japanese things (cedars on the slopes, wooden poles). R1 on.
No forks or crossroads there until it has places for them to lead to (`ways`, `crosses`).
