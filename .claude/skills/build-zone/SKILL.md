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

1. Fetch 8–15 photos with `scripts/fetch-refs.sh "<query>" <name>` (Wikimedia Commons,
   free licences), run it once per query, and **look at every image** (Read the jpg).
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

### 5. Things that bite in this codebase

- **`lift()` squashes geometry below road level.** Merged geometry at the origin is
  lifted per vertex by `liftY`, which scales anything between `SEA` and 0 by the road's
  elevation. Anything built in final world coordinates (boats on the water, quay walls)
  must be marked `userData.final = true` (skipped by `lift`), and its y must come from
  `elevation(z)` and `SEA` directly.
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
