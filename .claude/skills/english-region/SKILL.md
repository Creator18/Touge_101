---
name: english-region
description: Build, extend or review the English/Victorian realm of this touge racing game's endless road (src/world/england.js plus its wiring in src/world/world.js) — the realm layer (Japan ↔ England), the long straight shoreline transition road between realms, the Tor and fells backdrop, and the English zones (seaside shore, Georgian/Victorian boulevard town, Cotswold-style stone village, moorland fell pass) with their terraces, cottages, barns, dry stone walls, railings, lamp columns and plane trees. Use for anything about the English region, Victorian or Georgian houses, boulevards, crescents, English villages, moors, fells, the Tor, the shore road, realm switching, or something Japanese showing up in England (or English in Japan). Works on top of the build-zone skill (site planner, audit); adds the realm laws, English references and scale, and a realm lab.
---

# The English realm

The world has **realms**: runs of road stretches with one country's look. Japan (the
original coast) and England. Between two realms is always the **shore road**: one long
straight stretch along a Victorian sea wall. Read `references/code-map.md` before editing,
`design/zones/england.md` (the reference sheet: scale, palette, what not to include) before
building anything, and `references/research.md` for the sources and why the numbers are what
they are. This skill sits on top of **build-zone** (`.claude/skills/build-zone/`): its
workflow, site-planner rules and audit all apply here.

**Colour and water:** `design/anime-colour.md` and `design/zones/water.md` (one shared core) hold here too.

## Realm laws (the owner's; each is checked by `scripts/realm-lab.js`)

| Law | Check | Bar |
|---|---|---|
| A realm change only happens on the shore road | `realms()`: every Japan↔England boundary has a `shore` stretch between | 0 direct boundaries |
| Nothing of the other realm is seen until the shore road has been driven | shore length vs streaming reach | every shore ≥ 2.5 km (terrain streams ~1.9 km ahead); backdrop of the realm you're in, crossfaded only on the shore |
| No Japan in England, no England in Japan | `leaks()`: houses, shrines, sakura/cedar/bamboo, guardrail, km posts, Japanese street lights, vending machines sampled over England stretches; English sites over Japan | 0 |
| English zones read as real places at speed | screenshots vs reference photos (driver's eye both ways, overhead, dusk) | facades, roofs, chimneys, railings and walls read from 50 m; the Tor reads from the shore |
| Nothing overlaps, floats or blocks the road | `realm-lab.js audit()` (site boxes) **and** build-zone `clash-audit.js` (every drawn piece: walls, trees, lamps, poles, furniture, buildings) | 0 site overlaps or intrusions; every clash group judged (an intended contact, named) and no ground-level piece inside the barrier line |
| Driving unchanged | physics files untouched; barriers are `limit()` lines like everywhere else | — |

## The loop

1. **Reference first.** New asset or zone → photos (`build-zone/scripts/fetch-refs.sh`, one
   query at a time: Commons rate-limits bursts and returns empty), look at each, add a row
   to the scale table and palette in `design/zones/england.md`. No asset without real metres.
2. **Plan as data.** Sites come from `hash(ch('name'), k)` on a fixed grid (england.js
   `plan(st)`), each an oriented box tested against the road corridor (`limit + margin`) and
   everything placed before it. Chunks only draw items whose anchor sample is inside them.
3. **Blockout → dress.** Box of true footprint and height first, check overhead and driver's
   eye; then silhouette (roof, parapet, chimneys), mid (windows, doors, railings, cornice
   band), small (pots, fanlights, coping) only near the road.
4. **Gate every Japanese system** that runs on "no region" (see code-map's gate table) with
   `abroad(i)` (not Japan; `eng(i)` is England's own look only) — grep for any new system added to world.js since; each must decide.
5. **Run `scripts/realm-lab.js`** (`preview_eval`, instructions inside): `realms()`,
   `shoreLengths()`, `leaks()`, `audit()`; then build-zone's `clash-audit.js` over every
   English zone (site boxes alone miss walls through barns, crowns in facades, benches in
   the road). For a review, use `references/critique.md` or the `victorian-critic` agent
   (`.claude/agents/victorian-critic.md`): report only.
6. **Look at it**: `shot()` in the lab renders a view from any metre mark (car-select
   showroom works; driving needs a login). Day, dusk, one non-spring season. Compare to
   the photos; fix what reads wrong at speed before polish.

The five middle stretches of a visit are dealt by `DECK` in world.js (never two alike in a row). The chalk downs (`downs`) are
`src/world/chalk.js`; sheet `design/zones/chalk-downs.md`; `course.chalkMarks(a, b)` lists points, lighthouses, mills, clumps
and figures; `hole-test.js` has `chalk(a, b)` (stay inside what is loaded: about 100 m behind to 700 m ahead of the camera).
The mill valley (`mill`) is `src/world/mill.js` (plan and land) and `millworks.js` (buildings, locks, boats); sheet
`design/zones/mill-valley.md`; `course.millMarks(a, b)` lists canal, locks, mills, viaduct, bridges; `hole-test.js` has `mill(a, b)`.
The fishing cove (`cove`) is `src/world/cove.js` (land, plan), `covehouses.js` (houses on slopes, shelves, stairs, alleys) and
`coveworks.js` (the rest); sheets `design/zones/fishing-cove.md` and `cove-buildings.md`; `course.coveMarks(a, b)` counts what stands there.
Its plan is worked out over many frames (`cove.ready`): anything new that reads it must `yield* cove.ready(i0, i1)` first.
In the cove a lane runs on along both legs of the road (`shelf`); houses stand on it, not on stone boxes of their own.
The market town (`market`) is `src/world/market.js` (land, plan, colour), `markethouses.js`, `marketworks.js`, `marketmarks.js` and `marketsigns.js`; sheet `design/zones/market-town.md`; `course.marketMarks(a, b)`.
Below the road, turn a frame with covehouses.js's own `within`, never the kit's (that one loses the height correction).

The sunken lane and beech wood (`holloway`) is `src/world/holloway.js`; sheet `design/zones/sunken-lane.md`;
`course.hollMarks(a, b)` lists its parts, gates, tight bend and view; `hole-test.js` has `lane(a, b)`. Its trees' autumn colour is
`mh` (0.42 to 0.78 orange, to 0.94 gold). `build-zone/scripts/tour.js` draws the driver's view at up to six places on one page.
`clash-audit.js` cannot see things drawn with `Solid` (most of the world now: it reports 0 pieces, which is not a pass); use
build-zone's `solid-clash.js`, calling its `arm()` before the world is built.
The limestone gorge (`gorge`) is `src/world/limestone.js`, sheet `design/zones/limestone-gorge.md`; `course.limeMarks(a, b)`
lists its narrow and wide places, gaps, caves, pinnacles, towers and kilns. Build-zone scripts for any zone: `find-zone.js` (where
a kind lies on some seeds), `seasons.js` (one place in four lights), `back-test.js` (surfaces seen from behind, from the road).
The zones still to come: `design/zone-list.md`.

## Complaint → look at

| Complaint | Look at |
|---|---|
| Sakura / shrine / white guardrail in England | the system's gate: `eng(i) > 0.5` missing (code-map gate table) |
| Fuji visible in England / Tor in Japan | `backdropBlend()` in world.js update: realm of the camera's stretch, shore progress |
| Houses float or sink | pad from `landHeightXZ` at the footprint corners; plinth takes up slope (≤ 1.6 m) |
| A terrace pokes into the road on a bend | site rejected only if a front corner is inside `limit + 1`: check `clearOf()` samples both corners and the middle |
| Walls/railings stop short or overlap at bends | drawn per sample pair along `pt(i, side*off)`; never across a tunnel or bridge sample |
| Doors/windows turn red in autumn | leafy greens are recoloured by `SEASON_FRAG`: use the dark green `#22302a`, never saturated mid green on man-made things |
| Stone looks pink or grey | Bath stone is yellow-ochre (`#c9a66b`); the toon ramp darkens shade a lot: keep lit tone ≥ `#c9a66b` |
| Frame drops in a boulevard | terraces per chunk: merge into one Props mesh; windows into one glow mesh; chimney pots ≤ 2 per stack |

## Traps

- **`lift()` squashes geometry between SEA and 0** by the road's elevation: build at land
  height (pre-lift) and set `props.anchor` to the building's centre so it moves whole.
- **Season shader** recolours greens and pinks: pasture is meant to turn; doors and railings aren't.
- **Shore stretch is `low`** (the dip brings the road down to the sea): its land heights are
  in the squashed band, so −44.5 is the sea and −10 is ~2 m above it (causeway comment).
- **Region weights blend through tunnels** (`regionW` 0→1 over `bl`): an English site near a
  tunnel must check `regionW(j, kind) > 0.99` over its whole span, like townSite does.
- **Realm constants** (`RB`, `R0`) move every region of every seed: changing them changes
  which stretches are towns. Baseline `realms()` before and after.
- **Determinism**: never `rand()` (chunk stream) for placement, only per-chunk jitter.
- The drift road (`style: 'drift'`) has no realms: it stays Japan.

## Done means

Realm lab all green over 5 seeds; clash audit judged clean over 3 seeds; screenshots of shore (with the Tor),
boulevard, village and moor looked at and one shown to the user; Japan zones unchanged
(check one town, one harbour); memory rules hold (no holes in models, manga look untouched,
physics untouched).

## The built things (2026-12-28)

Everything built in England is drawn by `src/world/english.js` (`englishKit(D)`, D a `docks.kit()`): `georgian, victorian, church, cottage, barn, wall, gate, huts, rail, shelter, bench, column…`, each in its plot's own frame (u right seen from the road, v up, w toward the road). england.js only plans the sites and calls it. Painted greens need blue ≥ green, or autumn turns them brown. A plot wider than ~25 m must check the road's rise (`liftY(0, z)` at both ends): the land climbs with the road up to 10 %, a site is level. The clash audit records only `Props`, so it cannot see these pieces: use the realm lab.

