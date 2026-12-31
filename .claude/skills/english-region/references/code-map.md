# English realm: code map

Line numbers are approximate (world.js moves); grep the names.

## Countries (R0: src/world/realms.js, design/world/r0-countries.md)

`REALMS` lists every country; those with `open: true` come in turn, `RB` = 8 stretches each, the last of them the shore road. `path.realms`: `of(st)`, `pos(st)`, `run(st)`,
`visit(st, id)`, `isShore(st)`, `owner(st)` (whose the roadside is, a shore road's too). Two tests, never mixed up:
**`abroad(i)`**: anywhere but Japan (every Japanese system is gated on this); **`eng(i)`**: England's own look only.
`farView(m)` → [country, next country, how far over]. Lab: `scripts/country-lab.js`. A new gate on `eng` that means "not Japan" is a bug in the next country.
The table below was written for two countries; names that moved: `RB`, `R0`, `realmOf`, `isShore`, `ENG_TUNNEL_NAMES` (→ `tunnels` in REALMS), `englandView` (→ `farView`).

## Realm layer: `makePath` (src/world/world.js ~250)

| Name | What |
|---|---|
| `RB = 8, R0 = 4` | stretches per realm block; offset so the game starts mid-Japan |
| `realmPos(st)` | position of stretch `st` inside its block (0..7) |
| `isShore(st)` | `!drift && realmPos(st) === 7`: the last stretch of every block is the shore road |
| `realmOf(st)` | 'england' when `floor((st+R0)/RB)` is odd; drift style always 'japan' |
| `pickE(st)` | England's zone: pos 0 and 6 boulevard, else moor 50% / boulevard 25% / cotswold 25%; no two towns in a row |
| `regionOf` | after a shore, the next realm's `pick`; Japan never repeats a region |
| `ENG_TUNNEL_NAMES` | `[null, 'NAME']` pairs; track.js `plaque()` draws one serif line when jp is null |
| shore shape | `low`, `long`, bends ≥ 900 m radius; its tunnel only after `sinceTun > 1300 && sinceBr > 1300` |
| `realmOf`, `isShore` | exported on the path object |

## World wiring (src/world/world.js)

- `ENG_KINDS`, `eng(i)` (~471): sum of `regionW` over shore, boulevard, cotswold, moor.
- Profiles `SHORE_V/M`, `BOUL_M/V`, `COTS_M/V`, `MOOR_M/V`; ground kinds prom, seawall,
  shingle, field, moor, fell (colours in `buildTerrain`'s palette).
- `limit(i, side)` (~541): shore VAL → `HALF + 5.3` (promenade), any other English sample → `HALF + 1.0`.
- `englandView(i)` (~4536): 1 in England, 0 in Japan, smoothstep over the middle third of the shore.
  `squash(g, k)` scales the Japanese backdrop by `1 - ev` and `backdropE.group` by `ev`.

## Gate table (Japanese systems that skip England)

| System | Gate |
|---|---|
| `woodedBank` | `eng(i) <= 0.5` |
| `houseSite` chance | `eng(i) > 0 → 0` |
| `shrineSite` | eng check |
| guardrails | `eng(i) > 0.5 || eng(j) > 0.5 → continue` |
| signs / km posts (`postSpot`) | rejected unless `postEng` (Victorian lamps only) |
| road decal paint | eng check |
| poles | none in boulevard/shore; timber colour `0x5e4a36` in England |
| street lights | only `vic` cast-iron columns in boulevard (black, MTN pavement) and shore (green, VAL promenade) |
| trees: `open()`, wood behind, slope / headland / mountain cedars | `eng(i)` checks |
| bamboo dev getter | `!eng(i)` |
| spring petals | hidden when `englandView ≥ 0.5` |

Any new Japanese system: gate it on `abroad(`, then run `leaks()`.

## src/world/england.js

`createEngland(ctx)` → `{ site, draw, backdrop, footprints }`

| Name | What |
|---|---|
| `GRID = 12` | samples per site cell (24 m) |
| `site(k, side)` | cached, deterministic plan for cell k; rejects OBB overlaps with the 3 previous cells and road clearance `limit + 0.8` |
| `plan()` types | georgian, victorian, church (1 per 26 cells), cottage, barn, huts (shore VAL), villa (shore MTN) |
| `draw(D, i0, i1)` | draws sites whose centre is in `[i0, i1)` plus roadside dressing (railings, benches, plane trees, pillar/phone box, walls, gates, field walls, fingerposts, oaks, crags) |
| `backdrop(rand, mirror, SEA)` | fells (28 domes), crags and the Tor (`TOR_BEARING 0.42`, `TOR_DIST 3000`); one fog-free toon material, haze baked into colours |
| `footprints(a, b)` | every site box in metres range, for the audit |
| helpers | `prismGeo`, `gableGeo`, `obbOverlap` |

## Dev hooks (`__dev.world`)

`realms(a, b)`, `englandView(m)`, `eng(m)`, `regionAt(m)` (has `realm` and English names), `footprints(a, b)`.

## HUD (index.html)

Toast labels: shore 'SHORE ROAD', boulevard 'BOULEVARD', cotswold 'VILLAGE', moor 'FELL PASS'.
WARPS: SEAWALL, BOULEVARD, COTSWOLD, MOOR.
