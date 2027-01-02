---
name: build-zone
description: Build or improve an environment zone (harbour, port, city, town, village, mountain pass, coast) along the endless streamed road in this touge racing game. Covers the reference sheet, real-world scale, region and land-profile wiring in src/world/world.js, a deterministic site planner with a footprint registry so nothing overlaps, blockout-then-dress detailing in the cel-shaded style, night and season behaviour, and an audit (overlaps, road clearance, floating or buried props, chunk seams, seed sweep, performance budget) with browser checks. Use whenever a zone, landmark set or roadside dressing is added, reworked or reviewed.
---

# Build a zone

A zone is a stretch of the endless road (between two tunnels or bridges) whose land,
road shape and props share one identity: the fishing harbour, the container port, the
city, the town, the rice-paddy village, the classic cliff coast. This skill is how zones
get built here so they read as real places at 120 km/h, never overlap, and stay fast.

Read `references/codebase-map.md` before touching `src/world/world.js` (3,500 lines).
Run `scripts/zone-audit.js` (in the browser pane) before calling a zone done.

**Colour:** the world leans to anime cel painting: read `design/anime-colour.md` before choosing a palette. **Water:** every body of water starts from `src/world/water.js` (`design/zones/water.md`).

## The bar

- **Real places, real sizes.** Every asset comes from photos and a scale table in metres.
  A gantry crane is 70 m to the apex, not "big"; a kei truck is 3.4 m long.
- **Nothing overlaps unless it's meant to.** Two solids never interpenetrate, nothing
  pokes through the road, a rail or a wall, nothing floats or sinks. This is checked
  by an audit, not by eye.
- **Deterministic.** Same seed, same world: every site comes from `hash(...)` of its own
  key, never from the chunk's random stream, so a site straddling two chunks is
  identical from both and is built once.
- **Readable at speed.** One landmark silhouette every 300–600 m, mid-detail that
  reads from the road (windows, rails, stripes), small clutter only near the road.
- **The game's look.** Flat colours (vertex colours on `propMat`) or `toon()`, ink
  crease lines, season recolouring, lamps and glows at night. No textures unless a
  sign or facade needs one.
- **Fast.** A zone keeps the frame budget (see Performance).

## Workflow

### 1. Reference sheet (before any code)

0. Look at what's there now first, from the driver's seat and up close, and list what's wrong.
1. Fetch photos of **many real examples** (at least five places, 40+ photos for a landmark; a
   whole Commons category per place beats a search) with `scripts/fetch-refs.sh "<query>" <name>` (Wikimedia Commons,
   free licences), run it once per query, and **look at every image** (`scripts/contact-sheet.py`
   puts twenty on one page; then open the telling ones full size).
   **Write down what every real example does that ours doesn't**: that list is the brief.
   Look too at how Japanese prints or anime draw it: that solves the flat-colour-and-ink part.
   Cover: the wide view, the road-level view, each landmark close up, the ground, the
   clutter, and night if it changes the look.
2. Write `design/zones/<zone>.md` from the template in `references/reference-sheet.md`:
   - identity in one line;
   - a landmark list (silhouettes seen from far);
   - a **scale table**: every asset's real dimensions in m;
   - a palette: hex values sampled from the photos;
   - ground surfaces;
   - a clutter list;
   - the night look;
   - what NOT to include (wrong country or era, things from a specific game).
3. Note where the zone touches the road: what the driver passes within 10 m, 50 m, 200 m.

### 2. Lock the metrics

Use the game's numbers (in `references/codebase-map.md`):
- road width (`HALF`), sample spacing (`DS` = 2 m), chunk size (64 samples = 128 m);
- detail range (about 1 km) and terrain range (about 1.8 km);
- sea level (`SEA`) and the road's elevation swells;
- limits: grades at most ~10% and curvature. A zone's road may be gentler, never harsher.

Every clearance is derived from these. Examples: a prop's footprint stays 0.8 m outside
`limit(i, side)`, and an overhead structure's lowest point is at least 6 m above the road.

### 3. Wire the zone as data

- **Region kind** in `makePath`: `pick()` chooses it, `regionOf` never puts two regions
  in a row, and the road-shape rules (radius, straights, no lay-bys) live in `grow()`.
- **Layout and land profile:** `REGION_LAYOUT`, plus a `[offset, height, kind, noise]`
  profile per side in `PROFILE`. A new ground `kind` gets a colour in `buildTerrain`'s
  palette switch and a surface entry if a car can reach it.
- **Blending:** `regionW(i, kind)` gives 1 inside the zone, 0 outside, and goes 0 → 1
  through the tunnel. Every system that must stay out of the zone (trees, houses,
  lay-bys, waterfalls, shrines, guardrails) checks it. **Grep every
  `regionW(` / `inTown(` / `inVillage(` call and decide for each whether it applies.**
- **Site planner** (the core): a pure function `zoneSite(k)` on a fixed grid along the
  road, cached in a `Map`, that returns a plan, a list of placed items:
  `{ kind, x, z, y, yaw, hw, hd, h, margin }`. Build it with the footprint registry:
  1. Fixed slots first: quays, berths, plots along the road, sized from the scale table.
  2. Then landmarks, then mid-size items, then clutter, largest first.
  3. Each candidate is tested against everything already placed (oriented boxes, SAT,
     each grown by its `margin`), against the road corridor (`nearest(x, z)` with
     `side * d < limit + margin` means rejected) and against other systems' sites
     (`plotsNear`, `houseSite`, `shrineSite`, bridges and tunnels via `tunnelNear`).
  4. A rejected item is dropped or moved to its next slot. Cap the attempts, and never
     place an item without testing it.
  5. Store the plan; `buildDetail(c)` only **draws** the items whose centre falls in
     chunk c's sample range, so each item is built exactly once.
- **Dev hook:** expose `world.zones(a, b)`, all plans' items in a range, for the audit.

### 4. Blockout, then dress

1. **Blockout:** every item as a plain box of its true footprint and height, in its
   palette colour. Check the overhead view and the driver's eye, both directions. Fix
   the layout now, while it's cheap.
2. **Dress**, in three passes per asset:
   - **Silhouette:** the shape read from 300 m (crane A-frame and boom, lighthouse
     tower and gallery, ship hull and superstructure).
   - **Mid:** what reads at 50 m (window bands, rails, stripes, ladders, fenders,
     hatch lines, roof ribs).
   - **Small:** only within ~30 m of the road (bollards, crates, nets, cones, signs).
3. Assets that occur more than about 5 times per chunk become a builder function that
   returns geometry (as the houses, konbini and towers do). Build them with
   `props.add` / `props.beam` and `tone(hex, amount)` for variety.
4. **Contact:** every solid sits on its ground. Sample `landHeightXZ` at its footprint
   corners. A plinth, piles or a terrace takes up any slope; never leave a gap or let
   the solid sink.
5. **Night:** lamps go in `lamps` / `nightGroups`; glowing windows and signs use the
   existing glow materials; nothing new lights up by day.
6. **Seasons:** use colours the season shader handles. Leafy greens turn in autumn and
   pink sakura goes bare in winter, so don't paint man-made things in those hues by
   accident. Snow settles on up-facing faces automatically.

### Natural features (water, rock, smoke): no stock shapes

- A cone is not a splash, a cube or a ball is not spray, a chain of equal stones is not a
  bank. If a primitive can still be recognised in the shot, it isn't finished.
- Shape the **land** first (a hollow, a ledge), then lay the feature on it, sampled from the
  land itself so nothing floats. A feature stuck onto an unchanged cliff looks stuck on.
- Contrast sells it: white water needs near-black rock. Check the values, not just the hues.
- Vary the type per site, and vary sizes: many small, some medium, one or two large.
- `design/zones/waterfall.md` and `src/world/waterfall.js` are the worked example.

### 5. Things that bite in this codebase

- **`lift()` squashes geometry below road level.** Merged geometry at the origin is
  lifted per vertex by `liftY`, which scales anything between `SEA` and 0 by the road's
  elevation. Anything built in final world coordinates (boats on the water, quay walls)
  must be marked `userData.final = true` (skipped by `lift`), and its y must come from
  `elevation(z)` and `SEA` directly.
- **Anchored things lower than a high road are stretched too** unless their builder gives their foot: call world.js's `stand(x, y, z)` with the anchor and the foot's height before the lift
  (rimworks.js `frame` does, by `rim.footAt`), or works in real heights through `drop(Y + v, z)`. Measure a house's finished height once in every new zone.
- **Land profiles are sampled only at `OFFS[side]`.** A vertical edge (quay wall, sea
  wall) needs two offsets close together, or it becomes a ramp.
- **Land beyond `NEAR` runs straight across the coast (±x)**, not along the road's
  normal. Use `landPt` for land positions and `pt` for positions measured from the road.
- **The road's heading stays within ±0.95 rad of +z**, so z is monotonic along the road.
  You can map z → sample by binary search.
- **Caches** (`sections`, `houseCache`, site caches) are keyed by sample or site. A new
  site function caches the same way, with the same size cap.
- **Determinism:** site code uses `hash(ch('name'), k)` / `random(seed)` from its key.
  `chunkRand` is only for per-chunk cosmetic jitter that cannot affect placement.

### 6. Audit (must pass)

Run `scripts/zone-audit.js` with `preview_eval` (instructions inside). It reports:
- **overlaps:** pairs of items whose boxes intersect beyond tolerance;
- **road intrusions:** items inside `limit + margin`;
- **floating or buried items:** base y versus land height at the corners (more than
  0.3 m off);
- **seams:** items drawn by two chunks, or by none;
- **seed sweep:** the same checks over 10 seeds × every region of the zone kind found in
  the first 12 km;
- **budget:** triangles and draw calls in view, and chunk build time.

Zero overlaps and zero intrusions are required. Floating items need a reason (a boat on
water is fine).

`zone-audit.js` only sees planner footprints. Also run **`scripts/clash-audit.js`**: it
records every piece any system draws while chunks build (Props.add/beam) and reports clashing
pairs of objects grouped by the code that drew them (file:line), plus ground-level pieces
inside the barrier line. Judge every group: an intended contact (coping on a wall, a gate post
in a wall's gap) or a defect (a wall through a barn, a crown in a facade, a bench in the road).

### 7. Look at it

In the preview: driver's eye both directions, overhead (with `__frameHook` for the
camera), at the zone's entry tunnel, and day plus night plus one non-spring season.
Compare side by side with the reference photos. Anything that reads wrong at speed
gets fixed before polish.

### Nothing may be see-through

A face is drawn from one side. Where its back is what the camera meets first, the thing looks hollow. The user has asked for none of this, in any zone.

- **Look for it**: `scripts/see-through.js` (usage at its top). Call `trace()` before the road is made and each fault names the line of code that drew it. `show(m, view)` paints the faults magenta. Look from both ways along the road, both sides, above and low.
- **Why it happens**: `Solid` faces look away from `ref`. One `ref` in the middle of a long thing turns the slanted faces near its ends the wrong way: give each piece its own. In a mirrored frame the winding flips (`Solid` allows for it, hand-made geometry doesn't). `box` leaves its bottom out only when it stands on the ground, and a `lathe` has none unless asked.
- **The net**: `world.js` `twoSided(o)` draws the back of any scenery mesh as well, so what is missed still looks solid. It is a net, not the cure: wrong faces are still lit from the wrong side. `userData.oneSided = true` opts out. Never put two faces back to back in one plane under it: they flicker.
- A new scenery material opts out of the outline pass (`userData.outlineParameters = { visible: false }`).
- After changes to the road's own surface also run `scripts/road-holes.js` (gaps in the tarmac), and `other-road.js` with `{ past }` for the arms of a fork.
- Season and snow turn over a few seconds: wait about 20 s after `setLock('season', …)` before judging a picture.

- **Where the road runs low** (`lowW`: harbours, shore roads) a piece with an anchor is lifted whole, by the ground at its anchor. Build it in real
  metres and take that off (`front.shift` in seafront.js); `drop()` is only for what has no anchor, or things below the road stretch 15 times.
- **Pinks and greens belong to the season shader.** A pink with linear blue over 0.25 becomes summer green; a leafy green turns in autumn. A watered
  lawn or a flower bed goes in a mesh with `everMat`.

## Performance

Measured in a city: about 372k triangles and ~100 draw calls at the 144 fps cap. A new
zone stays within +30% of that:
- **Draw calls:** merge everything per chunk (`Props` → one mesh; one mesh per
  material).
- **Triangles:** a landmark gets up to ~3k triangles, a mid item ~300, clutter ~40. Use
  low cylinder segment counts (6–8) and build lattices from beams, not tubes.
- **Build time:** under ~25 ms per detail chunk. Plans are cached, and chunk builds only
  draw.
- **Shadows:** only items within ~150 m cast them. Far bulk (cranes on the horizon) can
  use `castShadow = false`.

## Done means

- The reference sheet exists, and the built zone matches its landmarks, scale and
  palette.
- The audit is clean over the seed sweep.
- Screenshots from every view above were looked at, and the user has seen one.
- Other zones are unchanged unless the change was intended (check one town, one village
  and one city).
- Memory rules hold: physics-emergent driving untouched, and no holes in models.

## Looking at it

The trees are trees.js: `const g = trees.grove(); g.put(kind, q, x, y, z, yaw, s, sy, hex, mh)`, one list a chunk, every shape's +x its front (`facing(i, side)` turns it to the road); evergreen leaves go in a material of their own (`addSeason(mat, 'evergreen')`), others fall in winter. What stands along the road's edge is roadside.js: `const K = roadside.kit(lift)`, one a chunk: `K.rail/post/railEnd/reflector`, `K.pole/hang/wire`, `K.lamp`, `K.board/disc/diamond/mirror/stake`, and `K.tube/box/sheet/stem` for anything new (inside `K.at(x, z, f)` it is lifted whole); every picture on a sign is a cell of its one texture. Anything built of walls, posts and roofs is solid.js: `const B = new Solid(); B.place(x, y, z, yaw)` (u right as seen from the front, v up, w toward the front), then `B.box/lathe/tube/bar/prism/roof`, and `B.into(props)`; on it stand rest.js (machines, toilets, shelters, benches), crossing.js and train.js (the railway), shrine.js (`torii/lantern/jizo/hall/fox/banner`), house.js (old houses: `HK.roof/skirt/old/farm/kura/yard`, paper windows, steam), town.js (`TK.house/shop/lot/stall`; its `free()` lets what lies on the ground follow it, all else rises with its plot; `night()` holds what is out only after dark), parked.js (`parkCar`) and city.js (`CK.row/block/tower/park/deck/pier/ramp`; `mass(plan, v0, v1, { kind, bay, fh, seed, hex })` builds walls whose windows the shader draws and lights, so never model a window above a shop), oldtown.js (`OT.great` a hollow roof with lifted corners, `OT.wall` an earth wall, `OT.stones` a curved stone base, `OT.machiya/court/pagoda/castle`). `hash(a, b, c)` takes three numbers and drops a fourth without a word. Tunnels are tunnel.js (`course.tunnelMarks()`), bridges bridge.js (`course.bridgeMarks()`), the water round piers `surf.pier`. Things on the quays are harbour.js: `const D = docks.kit()` (one a chunk, `P.D` in ports.js), `D.place(x, y, z, yaw)` then `D.boat / D.gear / D.sheds …`; lit parts are `D.glowBox(…, day, night)`, painted words `D.flat(SIGN.wall(k), …)`, pools of light `D.pool(…)`; its meshes are final (not lifted). Cranes, containers, ships, halls, tanks, plants, stacks and pipes are works.js: `D.W = works.kit(D)`, then `D.W.sts / yard / ship / farm / column / stack …` in the frame D.place set (+u out to sea, or toward the road); `W.plume(u, v, w, …)` smoke, `W.flame(…)` fire; `kit(D, { lift: liftRigidY })` where the land is lifted afterwards.

The road's surface is asphalt.js (`course.asphaltMarks(a, b)` lists its lengths, repairs, nets, grip bars, covers and holes; `scripts/wet-shot.js`, after other-road.js and sheet.js, draws a wet road with its mirror). Its lines and words are paint.js (`course.paintMarks(a, b)` lists them; `scripts/overlap-test.js`, `(await import(…)).default(a, b)` in metres, finds road pieces of different colours lying in one plane). The concrete gutter is gutter.js, called by verge.js (`course.gutterMarks(a, b, side)` lists kinds, basins and the drains across the road). Hairpin kerbs are kerbs.js (`course.kerbMarks(a, b)` lists them). A city's pavements and England's flagstones are pavement.js (`course.paveMarks(a, b)` lists kinds, ends and drives). Lay-bys, their bays and parked cars are layby.js (`course.layMarks()` lists them); anything solid there goes in its `solids`, which `drive.js` tests against the whole car. Bridges are bridge.js (`course.bridgeMarks(a, b)` lists them). What a tyre feels there must match what is drawn: a new edge or ground needs an entry in `course.surface()` (verge.js `surface()`, dirt.js `under()`). A forest track's surface and heaps are dirt.js (`course.dirtMarks(a, b)` lists kinds, drains, heaps; `scripts/fold-test.js`, after other-road.js and sheet.js, takes a list of metres and counts blue pixels showing through folds). `scripts/hole-test.js` looks for holes in a headland's land (headland.js) and in the slope and beach (shore.js; `course.shoreMarks(a, b)` lists its runs by kind), and its `valley(m)` in the valley under a bridge (gorge.js; `course.gorgeMarks(a, b)` lists them), and its `village(a, b)` in the rice paddies (paddies.js; `course.paddyMarks(a, b, side)` lists the fields), and its `moor(a, b)` on England's moor and pasture (moor.js; `course.moorMarks(a, b)` lists the edges and outcrops), and its `shingle(a, b)` on England's sea wall and beaches (shingle.js; `course.shingleMarks(a, b)` lists walls, groynes and boats), and its `perche(a, b)` on the Riviera's perched village (perche.js; `course.perMarks(a, b)` lists its parts), and its `clue(a, b)` in its red gorge (redgorge.js; `course.clueMarks(a, b)` lists its parts and holes), and its `tea(a, b)` in the tea fields (tea.js; `course.teaMarks(a, b, side)` lists them), and its `market(a, b)` in the market town (market.js; `course.marketMarks(a, b)` lists its parts), and its `red(a, b)` on the Riviera's red corniche (redcoast.js; `course.redMarks(a, b)` lists the visits), and its `causeway(a, b)` on a causeway's banks (armour.js; `course.armourMarks(a, b, side)` lists its lengths); and its `seafront(a, b)` on the Riviera's sea front (seafront.js; `course.frontMarks(a, b)` lists its buildings and what stands on the walk); `scripts/sheet.js` puts several look.js shots on one page and `scripts/shore-sheet.js` shows the water's edge as time goes on (all water: surf.js, `design/zones/water.md`); The lakeside is lake.js, lakeview.js and lakeworks.js (`course.lakeMarks(a, b)`; holes: `lake(a, b)`). Man-made stone must not be greener than its red or blue by more than 2 or 3 of 255, or autumn turns it red: look at every new wall in `fall`. To prove a change left Japan alone, `japan-sum.js` also takes an older copy of world.js. `course.headlandMarks(a, b)` lists the headlands and the rocks off them.

`scripts/arm-deck.js` finds what stands in the road on the arms of forks and crossroads (`deck-test.js` follows the road's own line, which at a crossroads runs between the arms). `scripts/enter.js` passes the menu after a reload.

After a reload, `scripts/fresh.js` waits, sets clear summer daylight and opens another seed's road at a place in one call (give the locks back when done). `scripts/look.js` (usage at its top) goes to a place on the road, holds the game still and draws it from any eye point given in road terms (metres along, across, up). Look from the driver's approach first, then close up at every place where two things meet, then from the far side; fix what looks wrong and look again. Season names are `spring`, `summer`, `fall`, `winter`, and `cycle` for automatic: any other name is saved and stops the game loading. Set them with `__climate.setLock('season', 'winter')` and `__climate.setLock('time', 'night')` (no reload), never by writing localStorage. After any change to a ground or rock surface run `scripts/hole-test.js`. For open ground run `scripts/ground-test.js` too: it finds holes, and places where trees and houses would float or sink because the drawn ground isn't at the height they are placed by (within about 7 m of the centre line it can miss the shoulder's own mesh). Where two ground meshes meet side by side, run `scripts/crack-test.js`: it finds gaps too thin for the hole test (pass `deep: 8` where a house terrace drops away). `scripts/deck-test.js` finds what stands on a bridge's deck (things placed before `lift()` come up through a low one). `scripts/other-road.js` shows another seed's road beside the saved one (seasons only reach it with `{ live: true }`, just after a reload). `scripts/ready.js` waits for the game after a reload. `course.latticeRuns(a, b)`, `course.rockFaces(a, b)`, `course.bankRuns(a, b)` and `course.vergeRuns(a, b)` list where those stretches are. Pass `where: 'all'` to `clash-audit.js` outside England: it looks at England only by default. For a country that is closed pass `countries: ['riviera', 'japan']` too. It only sees what is built with Props, not with Solid (solid.js).

## Lines, strokes, sky and weather (December 2026)

- **Ink lines** (`src/world/ink.js`): every mesh with `propMat`, `city.wallMat`, the ground, a mesh named `trees` or `roadside` gets
  its lines by itself in `world.js ink()`. A new material needs a line in `inkOf`. Edges need two faces that share corners to 2 mm;
  open sheets get none. Never give scenery the outline pass (`outlineParameters.visible` stays false).
- **Strokes in the shade** come with `toon({ marks })` from `track.js`: 1 things and buildings (faint), 2 none (water), 3 rock and
  earth, 4 leaves. `material.clone()` drops the setting: set `defines.INKED` again on the clone.
- **Feet**: props with an `anchor` get a rough black line where they enter the land.
- **Weather** (`src/world/weather.js`): rain, snow, petals, rays and mist are placed in the shader; roofs that keep rain off are told by
  `roofs(i)` in world.js. **Sky** (`sky.js`) and **far land** (`backdrop.js`) have their own uniforms, set by `climate.js`.
- Long loops in a builder must `yield` (see the `optimize` skill).
