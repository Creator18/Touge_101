# New zones: England, then the Riviera, then Greece

Asked for by the owner on 2026-12-29: survey what more European or English places the road
could have, then research and build them one by one down this list. Built the same way as
`design/upgrade-list.md`: deep research first (its own sheet in `design/zones/`), then build,
audit, measure, look, "As built" in the sheet, tick.

## What there is (measured over the first 40 km of 30 roads)

| Zone | km in 40 | |
|---|---|---|
| Boulevard town | 5.2 | the first and the last-but-one stretch of every visit to England |
| Moor pass | 5.0 | |
| Shore road (both kinds of end) | 11.7 | the only way between countries |
| Stone village | 0.95 | 7 of the 30 roads have none |

## What the road can and cannot do

- Its heading stays within 0.95 rad (54°) of the coast's line: one bend turns up to about 109°, down to 14 m
  radius. **No true hairpin that doubles back above itself.**
- Grades to about 10 %. One side rises, the other falls to the sea (45 m below, 50–170 m out).
- A new English zone reuses the realm, shore road, backdrop, bridges and portals. A new country is an entry in
  src/world/realms.js, its kinds of place and its far land (R0).

## England

- [x] **E1. Chalk downs and white cliffs.** Smooth bare grass, a row of white cliffs, a striped lighthouse in the
  sea, a hilltop windmill. Fast open sweeps. Chalk is the largest kind of English country we lack.
- [x] **E2. Limestone gorge.** Blind bends between a sheer pale wall and a steep grassy one. The tightest driving
  of the list. Must not look like the Japanese cliff: pale blocky rock, ledge trees, no nets or concrete.
- [x] **E3. Mill valley and canal.** Chimneys, long mills, stepped soot-dark terraces, locks, narrowboats. England's only industry.
- [x] **E4. Sunken lane into beech wood.** Hedge banks close on both sides, then tall grey trunks. Short, opening on a view.
- [x] **E5. Fishing cove.** White and slate cottages stacked in a cleft over a small curved pier. Must not repeat the Japanese harbour.
- [x] **E6. Half-timbered market town.** A second street style for the boulevard town: leaning upper floors, saw-tooth gables, a market hall on posts.
- [x] **E7. Lakeside.** A one-sided kind of moor: a lake wall, a boathouse, a wooded island.
- [x] **E8. How often each comes up.** With every new zone: a fair share each, no kind missing for long, the stone village more often.
  As built (29 December 2026, `hand()` in world.js): dealt two visits to England at a time. The stone village is in every visit (20 % of the five country
  places), each other kind 11.4 %, none away for more than two visits (counted over 3,000 roads). A town still stands at either end.

### The upgrade pass (asked for 2026-12-29)

A zone's first build is not its finish. Each main part then gets its own photo research, close look, fault list and rework,
to the standard of `upgrade-list.md`: houses and how they stand on their ground, walls, planting, water, small things.

- [x] E5 fishing cove: houses and their ground, quay, walls, sand, water (boats wait for the owner's models)
- [x] E1 chalk downs
- [x] E2 limestone gorge
- [x] E3 mill valley (streets cut into the slope and climbing it)
- [x] E4 sunken lane and beech wood (bedded walls, roots, the beech aisle, the view)

## The Riviera and the Maritime Alps (a third country)

- [x] **R0. Any number of countries.** The realm layer, the backdrop and the checks (world/r0-countries.md, zones/riviera-skyline.md). The Riviera
  was closed until its places were built; open since 31 Dec 2026.
- [x] **R0b. Its sea front.** (zones/sea-front.md) The shore road where it meets the Riviera: palms, white railings, pale hotels, a pebble beach with its clubs.
- [x] **R1. Red-rock corniche.** (zones/red-corniche.md) Red crags, umbrella pines, stone parapet, an arched rail viaduct over a cove.
- [x] **R2. Perched village and olive terraces.** (zones/perched-village.md) Tiled houses stacked on a spur under one bell tower; cypresses.
- [x] **R3. Red gorge.** Short raw-rock tunnels one after another. Done 31 Dec 2026: design/zones/red-gorge.md.
- [x] **R4. Forest pass.** Tall conifers, a rally road. Done 31 Dec 2026: design/zones/forest-pass.md.
- [x] **R5. High pass.** Guard stones, old barracks, snow, long sweeps; hairpins only as far scenery. Done 31 Dec 2026: design/zones/high-pass.md.
- [x] **The Riviera is open** (31 Dec 2026). Japan, England, Riviera in turn on every road. Each visit: the red coast at both ends, between them the village, the gorge,
  the forest pass and the high pass in changing order, one of the lower three twice. How: world/r0-countries.md.
- [x] **Riviera forks and crossroads.** (done 1 January 2027: zones/riviera-vines.md) A stretch of coastal vineyards, the open country they part on.

## Greece (a fourth country)

Asked for by the owner on 2026-12-30, to come after the Riviera: its architecture, landscapes and zones.

- [x] **G0. Survey.** Done 1 January 2027: zones/greece-survey.md. Five places, a sea front and a far land, in this order; each with its own photo research first and the upgrade pass in the same go.
- [x] **G1. Greece's entry and its far land.** (done 1 January 2027: zones/greece-skyline.md) The country in realms.js, its tunnels' names, signs, scrub and roadside shrines; on the horizon bare grey-blue island ridges, a rock standing in the sea, a white town on a dark cliff.
- [x] **G2. Its sea front.** (done 1 January 2027: zones/greek-seafront.md) The shore road where it meets Greece: a stone quay, tall pastel houses with shutters and balconies, palms, taverna tables, a fortress above (boats wait for the owner's models).
- [x] **G3. The white rim.** (done 1 January 2027: zones/greek-rim.md) A white town along the edge of a red and black banded cliff: cubes in steps, blue domes, windmills. Both ends of every visit.
- [x] **G4. Tower coast.** (done 1 January 2027: zones/greek-towers.md) Bare stone mountain and sea, villages of square stone towers, dry stone walls.
- [x] **G5. Rock pillars.** The road winding between huge streaked pillars with monasteries on top, forest at their feet.
- [x] **G6. Ruins above the olive sea.** Grey cliffs, three standing columns and a stepped round base, a plain of olives down to a gulf.
- [x] **G7. Slate villages.** Grey stone and slate under rock towers, thin arched bridges over a green river, a great plane tree.
- [x] **G8a. Greece opens** (1 January 2027). Japan, England, Riviera, Greece in turn on every road. Each visit: the white rim at both ends, between them the other four in changing order, one of them twice. How: world/r0-countries.md.
- [x] **G8b. Greece's open country, with forks and crossroads on it.** (done 1 January 2027: zones/greek-olives.md) A sixth place to part on: olive hills by the sea. All of Greece's and the Riviera's places begin and end 37 m up, so an arm may lead to any of them: the road before the fork feels the same. The Riviera's forks the same way after it.
- [x] **G9. A bridge over a canal cut** sheer through pale rock, on every stretch of olive hills without a fork or crossroads. (done 1 January 2027: zones/canal-cut.md)

## Looked at and left out

| Place | Why |
|---|---|
| Fen, heath | flat like the shore road; moor without hills |
| Welsh pass, country estate | too near the moor; the house stands too far from the road (lodge gates and a lime avenue could dress another zone) |
| Scottish glen | wants its own skyline, clashing with the Tor: a country of its own one day |
| Dolomites, Transylvania | nothing without stacked hairpins |
| Black Forest, Mosel vineyards | too near our forest track; too near our tea terraces |
| Tuscany | rolling land with no uphill wall or drop; on none of seven lists of great roads |
| Norway's Atlantic road | fine bridges but gentle bends; one or two stretches at most |

## Where this comes from

Two surveys (2026-12-29). England: 76 entries in four lists of great British drives
([Goodwood](https://www.goodwood.com/grr/road/news/the-best-uk-driving-roads/),
[Countryfile](https://www.countryfile.com/go-outdoors/britains-top-10-country-roads),
[Time Out](https://www.timeout.com/uk/news/these-are-the-top-driving-routes-in-the-uk-according-to-national-geographic-031723),
[Boundless](https://www.boundless.co.uk/ideas-and-inspiration/digital-reads/motoring/50-best-uk-road-trips)) sorted by
landscape: moor 22, hedged farmland 11, Scottish 10, chalk 6, clifftop 6, others 3 or fewer; and the 159
[National Character Areas](https://en.wikipedia.org/wiki/National_Character_Area). Europe: 40 mentions in seven lists:
high Alps 20, Mediterranean coast 5, Maritime Alps 4, Carpathians 4, fjords 3. The sorting is ours. Photos: `refs/europe-survey/`.
Not found in writing, to be measured from photos: bend radii and most road widths.
