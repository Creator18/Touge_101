# Nine new cars (29-30 December 2026)

| id | In the game | Real car | Triangles, first → now |
|---|---|---|---|
| w-motors-lykan | Sahra Dhib | W Motors Lykan HyperSport | 12.1k → 10.0k |
| bugatti-atlantic | Clairmont Atoll | Bugatti Atlantic concept | 15.5k → 13.0k |
| dodge-challenger-hellcat | Ironside Havoc Wide | Challenger Hellcat, LB-Works | 13.8k → 11.0k |
| mazda-rx7-veilside | Kitsune Hibana Comet | RX-7 VeilSide C-II | 21.1k → 12.5k |
| mazda-rx7-fortune | Kitsune Hibana Ember | RX-7 VeilSide Fortune | 7.7k → 7.5k (already coarse) |
| porsche-911-rwb | Falkner Heron Rauh | 911 (964) RWB | 15.5k → 12.6k |
| mercedes-sls | Falkner Gull | Mercedes SLS AMG | 13.8k → 10.7k |
| koenigsegg-one1 | Norrsken Paragon | Koenigsegg One:1 | 13.8k → 11.3k |
| apollo-evo | Sturmhof Zenith | Apollo Project EVO | 23.6k → 18.2k |

The owner asked for them "a tad more low poly" after the first build. Credits and licences: README.

## Where a car is entered
`cars.js` MODELS · `specs.js` CARS and its tables (AERO, WINGS, GRIP, RATIO, DISC, PADS_OF, OLD_ABS, ROCK, BOX_OF, WEIGHTS, TALL, RIDE_OF, AXLES) ·
`gearbox.js` BOXES · a new maker: MAKERS in index.html, COUNTRY in menu.js · `kit/sections.js` ATLAS_ROWS (48 cells now, 43 used) ·
targets in grip-lab.js and aero-lab.js.

## Converter options added (tools/lowpoly-convert.mjs)
- `seen`: keep only triangles seen from 90 views, turned to face the viewer. `orient` is off for these cars.
- `wheelSplit(u, v, r)`: tyre and rim out of a one-material wheel. `pretag`: rename by raw position.
- `livery: { cell, block(r, g, b) }`: a painted picture cut into the finished facets, so the shape is not touched.
- `ease: { paint: [triangles, edge movement] }`: a second, gentle pass for bodies whose pinned edges stop the first one. Too much of it
  buries thin chrome (the Atlantic's side sweep) and opens the RWB's tail: check those two.

## Estimates to know about
Engine of the Atlantic (none was published: a VW-group 4.0 V8); gears of the Lykan (997 Turbo), One:1 and Apollo; weight splits, most grip targets.
Han's RX-7: sources disagree on power (305 to 400 hp); it has 395.

## Checked
Handling lab, both setups, dry: all pass. With parts: the Hellcat with 852 hp or more and traction control off swaps ends at full throttle; the
One:1 on slicks touches lock for a moment (so does the Jesko). Snow: the Hellcat and the C-II miss `held` (so does the stock RX-7).
Skidpad and stops land on their targets. Top speeds within 7 % of the published. Each was driven on the road by the auto driver for a few seconds.
**Not done:** each car on every zone, in a race, or online.
