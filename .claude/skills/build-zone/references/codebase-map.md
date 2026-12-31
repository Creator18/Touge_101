# src/world/world.js: map for zone work

Find these by name (grep); line numbers drift.

## Constants

| name | value | meaning |
|---|---|---|
| `DS` (= `STEP`) | 2 m | between centre-line samples |
| `HALF` | road half-width | `track.js` |
| `C` | 64 samples | one chunk (128 m) |
| `SEA` | -44.6 m | sea level (the road is ~0, lifted by `elevation`) |
| `VAL` / `MTN` | +1 / -1 | sea side (driver's left) / mountain side |
| `NEAR` | 2.6 m | past the road edge + NEAR, land runs straight across the coast (±x) |
| `BOUND` | 0.95 rad | the most the road heads off the coast's line (z is monotonic) |
| `LANE` | 2.2 m | a car's lane centre from the centre line (multiplayer / AI) |

## The road and regions: `makePath(seed, style)`

- Samples `{ x, z, h, k, tun, br, lay, st, bl }`: heading, curvature, tunnel and bridge
  indices, lay-by shift, **stretch** `st` (the road between two tunnels or bridges),
  and `bl` (0 → 1 through a tunnel).
- `pick(st)` decides a region for a stretch; `regionOf(st)` keeps regions apart; `cityOf(st)`.
- `grow(d)` lays segments: tunnels (transitions), bridges, city blocks with crank
  corners, lay-bys, straights and bends. **A region's road rules go here.**
- `path.get(i)` grows lazily; `S(i)` in `createWorld` is the shorthand.

## Land

- `LAYOUTS` / `REGION_LAYOUT` / `layoutOf(st)`: per stretch, the land kind on each side.
- Profiles: `CLIFF`, `HEADLAND`, `VALLEY`, `WOOD`, `TOWN_M`/`TOWN_V`, `VILL_M`/`VILL_V`, each
  as `[offset from the road edge, height, kind, noise]`. They are sampled at `OFFS[side]`
  into `PROFILE[side][layout]`.
- `sectionRaw(i, side)` blends cliff, other, town and village by `cliffness` and `regionW`.
  `section()` adds house terraces.
- `heightAt(i, side, off)` and `landHeightXZ(x, z, side, hint)` give heights in **pre-lift**
  coordinates. `landPt(i, side, off, y)` gives a land position; `pt(i, off, y)` a position
  measured from the road.
- `ringPoint` / `capPoint`: the mountain far inland. A city or village flattens the rings.
- Terrain colours: the palette `switch` in `buildTerrain` (kinds such as 'yard', 'pave',
  'paddy', 'beach', 'sea', 'rock', 'moss', 'forest').

## Height: elevation and lift

- `lean.at(x, z)` (lean.js): the banking of bends and the crown, added after the lift to all that is built (`final`
  meshes too) and to `ground()`. Gone 26 m from the road, at level crossings and under water level. A thing placed
  live near the road needs it as well: `liftY(y, z) + lean.on(x, y, z)`. Long flat pieces on the road must have points
  every 2 m or so across, or the crown cuts them.
- `elevation(z)`: the road's swells, a function of z only. Used by `ground()` (physics)
  and by `lift()`.
- `liftY(y, z) = y + elevation(z) * clamp((y - SEA) / -SEA, 0, 1)`: everything at road
  height moves fully, the shore stays on the water.
- `lift(root)`: per vertex for origin-positioned merged meshes, by position otherwise.
  Geometry built in final coordinates must be skipped (`userData.final`).

## Along the road

- `nearest(x, z, hint)` → `{ i, d }`: the signed distance from the centre line (+ is the
  left, VAL).
- `limit(i, side)`: the barrier line (guardrail, wall, cliff foot) from the centre line.
- `tunnelNear(i, span)`, `absK(i, span)`, `isCliff(i, side)`, `regionW(i, kind)`,
  `inTown`, `inVillage`.

## Sites (deterministic placement, the pattern to copy)

- `houseSite(k, side)`: the `HOUSE_GRID` grid, `random(hash(ch('house'+side), k))`,
  clearance against `limit + 0.8`, a terrace pad from land heights; cached.
- `townSite(k, side)`: plots between boundary samples sharing side lines exactly (no
  gaps, no overlaps); frames from `plotFrame`.
- `shrineSite`, `waterfallSite`, `hairpinNo`, `overpassAt` / `underDeck`.
- `plotsNear(i, side)` / `onHousePlot(i, side, off)`: what's already claimed near i.

## Building a chunk

- `buildTerrain(c)`: land, road, tunnels, sea-side cliffs, far land.
- `buildDetail(c)`: guardrails, lattices, gutters, signs, paint (`decal`), houses, town
  plots and city towers (`facadeBox`, the `BUILDINGS` glb), trees, lamps, night groups.
  Per chunk:
  - `props = new Props()` → one merged vertex-coloured mesh (`propMat`);
  - `facades` / `towers` lists;
  - `signs` group;
  - `nightProps` / `nightGlow` / `nightLight`;
  - `lamps` (lit by `lightLamps`).
- The detail range is about 1 km ahead and the terrain range about 1.8 km. Chunks are
  thrown away when far.
- `ink(root)` draws manga crease lines; `lift(root)` applies the elevation.

## Materials and helpers

- `toon(params)`, `addSeason(mat, road)`.
- `propMat` (vertex colours), `facadeMat`, `towerMat`.
- Glows: `windowGlowMat`, `storeGlowMat`, `lanternGlowMat`, `lampMat`, `glowMat`.
- `GEO.*`: shared geometries such as the post and the sign.
- `COL.*` (track.js): palette constants. `canvasSign`, `plaque`, `banner`: text signs.
- `tone(hex, amount)`: per-chunk colour jitter.

## Dev hooks (in the browser)

- `window.__dev`: `course()` (the world), `placeAt(m, lane)`, `driver()`, `car()`,
  `camera()`, `mp()`, `renderer`, `scene`.
- `course.regions(a, b)` → `[{ kind, city, from, to }]` in metres. Also
  `course.regionAt(m)`, `course.houses()`, `course.shrines`, `course.streetLamps`.
- Screenshots from anywhere: `__frameHook` runs before the chase camera, so it can't move
  the view. Instead stop the game's own render and draw one frame yourself:
  ```js
  const r = __dev.renderer; r.__orig ??= r.render.bind(r);
  r.render = (s, c) => { if (!window.__hold) r.__orig(s, c); };
  window.__hold = true; const cam = __dev.camera().clone(); cam.far = 30000;
  cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix();
  r.__orig(__dev.scene, cam); // then preview_screenshot; window.__hold = false to resume
  ```
  Chunks only load around the car: `placeAt(m)` there first and wait ~10 s.
- `window.__climate.setLock('time' | 'weather' | 'season', v)`. Reset with `'cycle'` /
  `'auto'`.
- Entering a drive from the car select reloads the page. Wait about 5 s, then check
  `__dev.car()`.
- A hidden preview pane throttles frames: real time is not game time.

## Harbours and ports (`src/world/ports.js`)

- Region kinds `harbour` and `port` (`makePath` → `pick`): low stretches, no ravine bridges,
  long tunnels in and out. `REGION_LAYOUT`: harbour = quay on the sea side, wood on the
  mountain side; port = quay both sides.
- Land: `HARB_V` / `PORT_V` (a quay `QUAY_H` = 40 / `QUAY_P` = 120 m out, then a sheer wall
  into the sea), `PORT_M`. `quayW(i, side)` keeps trees and houses off the quays.
- The road comes down to the water: `elevation(z)` dips by `DIP` = 42 m, easing over
  `RAMP` = 420 samples (`dipW`, `lowW`, `sampleAtZ`). The quay ends up ~2.6 m above `SEA`.
- `createPorts(ctx)` plans a stretch once (`planStretch`): the quay edge as a polyline
  `E`/`N`, `seaward(x, z)`, a footprint registry (`place(where, margin, fp, build)` with
  oriented-box SAT; `where`: 'quay' | 'land' | 'water' | 'edge'). `draw(P, i0, i1)` builds
  the items anchored in a chunk into one `Props` mesh with `userData.final` (skipped by
  `lift()`: built in final coordinates). `footprints(a, b)` feeds the audit.

## The road forgets (item 160)

- Anything kept by sample number beside the road goes in a `Cache` (`memory.js`), not a `Map`: all of them are emptied when a far length of road is dropped and grows again as another one. Things kept by *place in the world*, or a running count over `path.tunnels`, need `memory.onForget`.
- `path.tunnels` and `path.bridges` keep their numbers; a dropped one is `{ a: Infinity, b: -Infinity }`. Filter with `Number.isFinite(t.a)`.
- Never call `S(i)` for a sample far outside `path.range()` just to look: it grows the road all the way there. A new hint `{ i: 0 }` given to `climb` is safe.
- After a change to `makePath`, a zone's own heights or a cache: `scripts/forget-lab.js` (`near`, `replay`, `rules`, `long`).

## Forks (item 161)

- `makePath` in `world.js` lays them (`layFork`, `beyondMid`, `choose`); `path.forks` has `{ F, nose, a, mid, b, e, arms, took, kinds }`. Up to `mid` the numbered samples are `arms[0]`, from there the arm taken: `S(i)` jumps 28 m across at `mid`. For the way driven use `path.route(i)`; for an arm `course.armAt(m, lane, w)`; for a car `course.onArm(x, z)`.
- Drawn by `fork.js` (surface, island, signs) and `tunnel.js` (`twin`, and the one wall over both mouths). In races and rooms `setForks(false)` shuts the other arm.
- What a regrown stretch becomes is a chain kept with its side (`chained`, `link`): never look it up from the road as it lies, or two players get different roads.
- `scripts/fork-holes.js` after any change to the island or its edges (bar: 0). `forget-lab.js` `replay` also takes arms at random.
- `groundY(x, z)` is the ground at that very point. A thing standing on a ledge takes its height from a point a little inside it (`Solid.nx`, `nz`, or its anchor).

## Crossroads (item 170)

- A crossroads is a fork looking on and a fork looking back that meet at X (`layCross`, `beforeMid`, `putBy`, `choose(…, -1)` in `world.js`). `course.crossroads` lists them; `course.junctions` is who may go when (`course.crossings` is the *level* crossings).
- `crossroad.js` draws and gives the solids (`build`, `dress` Japan, `dressEnglish`, `light`, `lamps`, `bars` over shut arms); `junctionOf(f, shut)` is what drivers read. `junction.js`: twelve ways, `ask`, `mustWait`, `meet`.
- A new kind of ground (`cross`) must be known to every builder that asks for the kind: `moor.js` (`tame`), `shingle.js`, the mountain's blend, `asphalt.js`, `paint.js`. One that doesn't know it leaves a cliff, a hole or an error.
- Corners of different meshes that meet need shared points or a strip under the seam: hairlines there cost 462 to 965 specks before.
- `__dev.placeAt(m, lane, arm)` puts the car on any arm. `clash-audit.js` doesn't see `crossroad.js`: look by eye.

## Crests to jump over (item 172)

- `jumps.js`: one crest at most in each 240 samples, added to `elevation()` (`rise`). `course.jumps.marks(a, b)` lists them (samples); `wall(i, side)` is how high something must stand there; `fly(c)` every flight; `jumps.flat = true` takes them away, for comparing.
- `crestwall.js` draws those walls and the signs. Anything that draws a wall, hedge or fence on the barrier's line must leave it out where `crest.high(i, side) > 0` (england.js does).
- After a change to the road's bends, heights or limits: `car-physics/scripts/jump-lab.js` (`one`, `sweep`), launched crooked at the edges.

## Wide roads (items 165 to 169)

- `HALF` is the ordinary road only. Anything beside the road asks `course.wide(m)` (or `wideAt(i)` inside `world.js`) for the real edge, and the belt behind an avenue's kerb with `outBy(p, side)`. `design/world/165-wide-roads.md` has the design.
- `lanes.js` cross-sections and courses; `wide.js` tarmac, lines, barriers; `freeway.js`, `avenue.js` what stands along them; `flow.js` traffic in lanes; `carriageway.js` how a driver sees its own side.
- A reset, a join or a start: `placeAt` moves a car out of the middle. Don't put one down with `course.at(m, 1.8)` yourself.
- What the host's traffic sends a guest is `snapshotFor`; a new thing a car shows (a lamp, a signal) has to be added there and in `take`.
- `__dev.course().avenuePlan(m)` and `stands(m0, m1)` list an avenue's crossings, footbridge and cars at the kerb. `racing-ai/scripts/flow-lab.js` runs the traffic by itself.
