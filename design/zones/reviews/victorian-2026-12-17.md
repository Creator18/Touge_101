# English realm critique: 2026-12-17

Reviewer: victorian-critic. This is a report only. Nothing under `src/`, `index.html`, `assets/` or `tools/` was changed.
Seeds 1, 2 and 3 were checked:
- seed 1: 2900–13500 m and 25300–30700 m (the first England run has no village, so the second run covers it);
- seed 2: 2560–12200 m;
- seed 3: 2580–13650 m.

Screenshots are in `design/zones/reviews/shots/`. Most are 2×2 grids, and each panel has a caption.

## How it was measured

- **Realm lab:** `laws()`, `leaks()` and `audit()` give 0/0 on all three seeds (0 direct boundaries, 0 short shores, 0 Japanese houses, shrines or bamboo, 0 site overlaps, 0 site intrusions). **That green result is misleading.** `audit()` tests the site boxes where the planner put them, and the main defect below is in *where* the planner puts them.
- **Clash audit:** `clash-audit.js` was run on all four ranges. I read the code at every line a clash group names and judged each group (see the table at the end).
- **Planner rejection census:** I loaded an in-memory copy of `england.js` and `world.js` with counters added to `plan()` and `site()` (the files on disk were not touched). It counts why every grid cell came out empty: `notype`, `road`, `slope` or `overlap`.
- **Renders:** `realm-lab show()`, plus a free-camera helper for close-ups. Each was compared with the photos in `design/zones/refs/england/`.

## Summary (ranked)

| # | Sev | What | Root cause |
|---|---|---|---|
| B1 | **blocker** | Boulevard terraces are skewed up to 20° to the road (churches up to 36°), and 50–80% of the frontage is empty. The "town" reads as scattered sheds. A church's yard wall reaches the kerb. | `landPt` (world.js:518-523) pushes every offset past `HALF+NEAR` along world ±x, not along the road normal. `plotFrame` (world.js:2101) and `plan()` (england.js:115-121) build on it. |
| B2 | **blocker** | Shore promenade: on any oblique stretch the railings stand up to 0.67 m *inside* the barrier line, so cars clip through them. Benches are always 1.3–1.7 m inside the line, and lamps 0.7 m inside: the whole promenade can be driven on, through the furniture. | Same `landPt` skew (england.js:318, 323). `limit()` gives `HALF+5.3` on the shore's sea side (world.js:541). Benches are at `HALF+4.4` (england.js:323) and lamps at `limit-0.4` (world.js:2771). |
| M1 | major | No seafront villas on any seed (0 of 221 attempts). The inland side of the shore is bare grass. | The slope test (england.js:124) against `SHORE_M`, which rises 5 m by 20 m (world.js:715). |
| M2 | major | Golden-hour sun shafts slant out of empty sky over the shore, village and boulevard. They are meant to come down through a canopy. | `sunShafts` `wood()` (world.js:4422) has no `eng()` gate and no tree check. |
| M3 | major | Japanese road paint and fittings in England: yellow centre line in every bend and tunnel; 消火器 / 非常電話 signs in every English tunnel; red-and-white corner kerbs on the moor. | world.js:1566, world.js:1280 + 1700-1710, world.js:2717-2722. None are gated. |
| M4 | major | Terraces break up on bends: one in five planned boulevard cells is dropped for overlap, every other cell on a bend's inside. Plane-tree crowns go into facades (13–31 objects per seed, up to 2.1 m deep). | The overlap test drops the whole cell (england.js:86) instead of narrowing it. Trees check their trunk only, not their crown (england.js:144, 336). |
| M5 | major | The church is wedged into a 24 m terrace gap with about 2 m of setback and no churchyard. Churches only ever appear on the inland side, and only on about half of the planned spire slots. | Church plan (england.js:100): one cell wide, 13 × 26 m at `HALF+11`. On the sea side the 26 m nave always fails the slope or road test. |
| m1 | minor | The village is ribbon development: one detached cottage every 24 m on both sides for a kilometre, with random setbacks. There is no cluster, and no gate or path in the verge wall to any front door. | england.js:106 (one cottage per cell, `offF` random 3.4–9.4 m); england.js:343-363 (the verge wall ignores the sites). |
| m2 | minor | Field walls are lone spurs that run diagonally and stop in mid-field or mid-fell; they never close a field. Gates open onto nothing, or onto a 9 m drop on the moor's sea side. | england.js:366-373 (perpendicular stubs every 90 m, only the end point checked); england.js:344 (gates on `i % 55`, independent of walls and cottages). |
| m3 | minor | Small clashes: field wall × crag (4–6 per seed), timber pole × field wall (4–10), field wall × cottage or barn (2–3), oak × oak crowns (6–21, up to 5.9 m deep), lamp lantern × plane crown (1–4). | england.js:371, 383-387, world.js:2603. Nothing keeps these items apart. |
| m4 | minor | Cottage and barn doors sit 0.6–2.2 m up a blank plinth with no steps (12 of 36 cottages on seed 2, 12 of 28 on seed 3; barns up to 2.16 m). | england.js:123/169: the pad is the highest corner and the plinth fills under it, but the door stays at pad height. |
| p1 | polish | Each 24 m cell is its own block: a 0.7 m slot and two chimney stacks at every joint, and the facade kinks at each joint on curves. Georgian (15 m high, front at `HALF+8.6`) meets Victorian (10 m, `HALF+10.2`) with no end treatment. | england.js:103 (`chord*0.97`, style per five-cell block), england.js:210/238. |
| p2 | polish | Plane trees are undersized: about 12.5 m tall with an 8 m crown, against 16–20 m and 9–12 m on the reference sheet. | england.js:395-402 (`stem 4.4`, `crown 2.8`, `s 1.25`). |
| p3 | polish | Beach huts come in short groups (4–7) at random setbacks of 12–16 m, so they read as a staggered scatter rather than one row. There are no promenade shelters, although the sheet lists them. | england.js:111. |
| p4 | polish | English tunnels and the river bridge are the Japanese concrete set (jet fans, NATM bore, girder bridge), where stone would fit the fells reference. | world.js:1700-1724, 1815-1843. |

---

## Blockers

### B1. Boulevard: skewed terraces, mostly empty frontage, church at the kerb

- **Where:** every boulevard on a road that runs oblique to world z. Seed 1: 5600–7820 m and 9400–13420 m (headings around ±0.5 to ±0.95 rad). Seed 3: 5240–6560 m and 8100–9100 m. Both sides.
- **What's wrong:**
  - Terrace fronts are not parallel to the road. Across placed sites the median skew is 7–9° and the 90th percentile 15–19°. The worst are a Victorian terrace at 20.7° (seed 1, 13372 m) and churches at 36° (seed 1, 9650 m) and 25.5° (7510 m).
  - On a straight with a 54° heading (seed 1, 6588–7068 m) **no cell on either side** is built.
  - Measured as built cells over cells in boulevard: 20% (seed 1, first run), 51% (seed 1, second run), 47% (seed 2), 36% (seed 3).
  - A real Georgian or Victorian street is built almost wall to wall (about 95%), with every front square to the street.
- **Evidence:**
  - `shots/s1-6700-boulevard-empty.jpg`: "REGENCY CRESCENT" with only trees, lamps and grass.
  - `shots/s1-6150-boulevard-grid.jpg`: overhead at 150 m shows isolated blocks.
  - `shots/s1-7230-5960-boulevard-skewed-terraces.jpg`: blocks turned against the road.
  - `shots/s1-9650-church-skewed-at-kerb.jpg`: the church rotated about 36°, its churchyard wall against the kerb. The clash audit reports `box<building england.js:151` **inside the road by 1.48 m at 9643 m**.
  - Rejection census, seed 1, first run: of about 478 boulevard cells, 252 were rejected as `road` (front corner inside `limit+0.8`), 62 for `overlap`, 14 for `slope` and 50 as `notype`.
  - One rejected cell, k=287 at 6900 m: the front corner, meant to be at `HALF+6.8`, measured `d = 1.18 m` from the centre line, which is on the tarmac.
- **Root cause:**
  - `landPt(i, side, off)` (world.js:518-523) runs along the normal only up to `base = HALF + lay + NEAR` (7.1 m), then adds the rest as `side * (off - base)` **along world x**.
  - Its perpendicular distance from the road is therefore `base + (off - base)·|cos h|`. At h = −0.95 rad a Georgian plot centre at `HALF+14.1` sits at 13.8 m instead of 18.6 m, and its back at 17.0 m instead of 24.1 m (measured).
  - `plotFrame` (world.js:2101) puts the plot centre there, then yaws it toward the road sample `i`. Because the centre has also slid *along* the road, the box comes out skewed.
  - `plan()` (england.js:115-121) then finds the front corner in the road and rejects the cell. Where it survives, the box stays skewed. The site-box audit passes because it checks the same skewed boxes.
- **Fix suggestion:** build English plots along the road normal: centre at `pt(i, side*(offF+d/2))` and yaw at heading ± π/2. If the land mesh past NEAR must keep its across-the-coast lines, keep only the heights from `landHeightXZ(x, z)`. Re-run `audit()` and the clash audit afterwards. This one change should also fix most of B2, M4 and the tree clashes.

### B2. Shore promenade: railings inside the barrier, furniture on the drivable promenade

- **Where:** the sea side of every shore. Railings are inside the line on 16% of seed 1's first shore (worst 0.52 m at 2994 m), 22% of its second (0.71 m at 13496 m), 18% of seed 3's 10948–13640 m (0.67 m at 10950 m) and 6% of seed 2's 9574–12192 m. Benches and lamps are inside the line on every shore.
- **What's wrong:**
  - `limit()` puts the shore's sea-side barrier at `HALF+5.3` (9.79 m). On oblique stretches the railing is drawn closer than that (9.13 m at seed 3, 11000 m, h = −0.78 rad), so a car's corner can go 0.66 m into the railing before it stops.
  - Benches stand at 8.38 m and lamps at 9.39 m (`limit-0.4`, with a 0.27 m base), so a car can drive along the promenade **through** both.
  - On a real promenade the kerb keeps cars off, and the railings are the pedestrians' edge.
- **Evidence:**
  - Clash audit, seed 3: railing standards (`england.js:321`) inside the line by up to 0.79 m on 276 posts; benches (`england.js:325-327`) by up to 1.69 m on 127; lamp columns (`world.js:2782-2783`) by up to 0.78 m on 334.
  - Lamp × railing contact (`world.js:2782 × england.js:321`) on 4–9 objects per seed: the lamp is placed along the normal while the railing is skewed, so on oblique stretches the two converge.
  - `shots/s3-11440-promenade-bench.jpg` and `shots/s3-11000-shore-overhead22.jpg`: the flagged promenade is flush with the road behind a painted edge line only.
  - Benches do face the sea (the backrest is on the road side, checked in the maths and the render). Keep that.
- **Root cause:**
  - world.js:541 gives `regionW(shore) > 0.5 ? HALF + 5.3`.
  - england.js:318 (railings at `HALF+5.45`) and england.js:323 (benches at `HALF+4.4`) go through `along()` = `landPt` past NEAR, so the skew from B1 applies.
  - world.js:2771 puts lamps at `limit - 0.4` through `pt()`, along the normal.
- **Fix suggestion:** put the shore barrier at the promenade kerb, like every other English sample (`HALF+1.0`), so the promenade is pedestrian. Or, if the run-off is wanted, compute the limit from the railing's actual distance and keep benches and lamps beyond it. Draw the railing along the normal either way.

## Major

### M1. No seafront villas on any seed

- **Where:** the inland side of every shore (seeds 1, 2, 3).
- **What's wrong:** a planned type is never built. The census shows `shore MTN villa: slope` 37, 97 and 87 times, and 0 placed. The inland side is plain grass for 2.6 km (`shots/s3-11420-shore-grid.jpg`, inland panel; note that its captions for the two side views are swapped). A real Victorian seafront has its stucco villas and hotels facing the sea.
- **Root cause:** a villa sits from `HALF+14` back to `HALF+26`, and `SHORE_M` (world.js:715) climbs 0.6 → 2 → 5 m over 7–20 m. That is more than the 1.6 m slope limit (england.js:124).
- **Fix suggestion:** level a terrace for the villas (a retaining wall at the front and a plinth up to 3 m for `villa`), or flatten `SHORE_M` between about 7 and 28 m. Then look at the villa's front, its bow fronts and its stair to the road.

### M2. Sun shafts out of empty sky (a Japanese system in England)

- **Where:** all England zones without trees: the shore promenade, the village, open boulevard. Seed 2 at 7520 m, seed 3 at 11440 m, seed 1 at 6800 m.
- **What's wrong:** orange additive beams slant down onto the road with no canopy above them (`shots/s2-7520-cotswold-grid.jpg`, `shots/s3-11420-shore-grid.jpg`, `shots/s1-6700-boulevard-empty.jpg`).
- **Root cause:** world.js:4422 `wood(j)` only tests `!isCliff`, the canopy noise, lay-bys and tunnels. It doesn't check `eng(j)`, and England has no wooded bank (`woodedBank` is gated off).
- **Fix suggestion:** add `eng(j) <= 0.5` to `wood()`, or test for real trees, and add the system to the code-map gate table.
- **Note:** the lab render may show them at any sun height. In the game they appear only in low sun (`setClimate`), but England's identity is golden hour, so they will show.

### M3. Japanese road paint and fittings in England

- **Yellow centre line through bends and tunnels.** Japan's no-overtaking line. Britain uses white (double white lines). It shows on every moor bend and in every English tunnel (`shots/s3-6750-moor-grid.jpg`, `shots/s1-5410-7900-tunnels.jpg`). Cause: world.js:1566 has no realm check.
- **消火器 / 非常電話 signs** on the walls of every English tunnel. Cause: world.js:1280, placed at world.js:1700-1710 without a gate. There is a tunnel at every England zone boundary (seed 1: 5456, 7820, 8880, 10014, 13418 m).
- **Red-and-white corner kerbs** on the moor's tight bends. The clash audit reports `world.js:2722` on the road at seed 1 7975 m, seed 2 8831 m, seed 3 7951 m and seed 1 26483 m. Cause: world.js:2717-2722 only skips cities.
- **Fix suggestion:** gate all three with `eng(i) > 0.5`. In England use a white centre line (solid double white in bends) and English (or no) tunnel signs, and drop the kerbs. Extend `leaks()` to sample the road paint and the tunnel fittings.

### M4. Terraces break on bends; tree crowns go into facades

- **Where:** boulevards, both sides. Tree × building clashes: seed 1 at 6150, 7218, 7255, 7306 and 9809 m; seed 1 second run at 25453 and 25712 m; seed 3 at 5270, 5362, 6018 and 6055 m.
- **What's wrong:**
  - On a bend's inside every other cell is dropped. The census shows 62 of 186 planned cells (seed 1), 32 of 71 (seed 2) and 56 of 138 (seed 3) dropped for `overlap`. That leaves gaps one house-block wide, which read as missing houses.
  - Plane-tree crowns go into facades and bays: `box<building england.js:151 × tree england.js:402` and `geo<building england.js:152 × tree england.js:402`, 13 objects (seed 2), 31 (seed 1 first run, up to 2.1 m deep), 31 (seed 3, up to 3.9 m into a roof) and 24 (seed 1 second run).
  - The trees look fine in a straight terrace. The clashes come where the B1 skew brings one end of the facade toward the pavement (`shots/s1-5690-7240-terraces-trees.jpg`, panels 3 and 4). A real street has the tree line about 2–3 m off a straight building line.
- **Root cause:**
  - england.js:86 drops the whole cell on any overlap with grow 0.3. The width comes from the chord at the *front* line (england.js:96, 103), so on a bend's inside the back corners converge.
  - Trees: `clearOfSites(x, z, 1)` (england.js:144, 336) tests only the trunk point, but the crown reaches about 5.2 m (ring 1.9 m + puff 3.3 m).
- **Fix suggestion:** take the width from the chord at the *back* line on a bend's inside (narrower houses, not a missing block), or trim the neighbour's party wall to the shared normal. Test trees with the crown radius, `clearOfSites(x, z, 5)`, once B1 is fixed.

### M5. Church placement

- **Where:**
  - Seed 1: inland side at 5726, 6300, 7400, 7512 and 9650 m.
  - Seed 2: 9108 m.
  - Seed 3: 8508 m and one more.
- **What's wrong:**
  - The church takes one 24 m cell, 13 m wide, so it is wedged about 5 m from the terraces on either side.
  - Its tower front is at `HALF+11`, about 2.4 m behind the Georgian fronts, and its churchyard is a 19 m wall at the front (`shots/s1-5726-6300-churches.jpg`).
  - A real parish church stands back in its own churchyard, two or three plots wide, with the spire clear.
  - Sea-side churches are never built (the census shows `boulevard VAL church: slope/road` on all seeds), so about half of the 624 m spire slots stay empty. There are only 1–8 churches per seed over 1.5–6 km of boulevard; the sheet asks for one spire about every 600 m.
- **Root cause:** england.js:100: `w = 13, d = 26, offF = HALF + 11`, and the side is picked at random. On the sea side the 26 m nave reaches the falling ground of `BOUL_V` (world.js:718).
- **Fix suggestion:** reserve the church cell plus one cell either side as a churchyard (no terrace, a wall all round, a lychgate), set the church back about 15 m, and keep it square to the road. If its side fails, try the other side.

## Minor

### m1. The village is a ribbon, not a cluster

- **Where:** seed 2, 7300–8320 m. Cottages roughly every 24 m on both sides (40 sites in 1 km).
- **What's wrong:** each cottage is detached at a random setback of 5.3–10.9 m (`shots/s2-7520-cotswold-grid.jpg`, overhead at 150 m), so there is no village core. Every cottage's door faces an unbroken dry-stone verge wall with no gate or path (`shots/s2-7470-cottages-close.jpg`). The cotswold photos show joined rows, a common building line and a gap or gate at each door.
- **Root cause:** england.js:106 decides one cottage per cell independently (`u < 0.55`, `offF = HALF + 3.4 + r()*6`). england.js:343-363 draw the verge wall without looking at the sites.
- **Fix suggestion:** decide village cores with noise. In a core, join neighbouring cottages into short rows at one setback. Elsewhere, leave fields with the odd barn. Break the verge wall at each cottage door, with a path and gateposts.

### m2. Field walls and gates lead nowhere

- **Where:** village and moor, every ~90 m. Seed 3 at 6750 m (`shots/s3-6750-moor-fieldwalls.jpg`); seed 2 at 7470 m (`shots/s2-7470-cottages-close.jpg`, overhead).
- **What's wrong:**
  - Each field wall is a lone stub that starts at the verge wall and runs diagonally (the landPt skew again) out to `HALF+52` on the sea side or `HALF+20` inland. It ends in mid-field or mid-fell and never meets another wall, so no field is enclosed.
  - A segment is skipped only when its *end point* is inside a site, so a wall can cross a cottage (`box<building × england.js:371`: 2–3 per seed) or stop just short of it.
  - Gates follow `i % 55`, with no link to the walls or cottages. On the moor's sea side a gate opens onto a slope that falls 9 m within 14 m.
- **Root cause:** england.js:366-373 and england.js:344/357.
- **Fix suggestion:** lay field walls as closed parcels: perpendicular walls plus a parallel back wall at a fixed offset. Clip each segment, not each end point, against sites. Put gates only where a field wall meets the verge wall, and never on the moor's sea side.

### m3. Small clashes that are real defects

| clash group | count per seed | depth | judgement |
|---|---|---|---|
| field wall `england.js:371` × crag `england.js:387` | 4–6 | 0.6 m | Defect: a crag through a wall. Crags and oaks only check `clearOfSites` (england.js:384). |
| timber pole `world.js:2623` × field wall `england.js:371` | 4–10 | 0.28 m | Defect: poles every 18 samples and walls every 45 meet every 90. Shift one. |
| oak × oak `england.js:402` | 6–21 | up to 5.9 m | Defect: two crowns merge into one blob. No minimum spacing between random oaks. |
| field wall `england.js:371` × cottage or barn `england.js:151` | 2–3 | 0.6 m | Defect (see m2). |
| lamp lantern `world.js:2787` × plane crown `england.js:402` | 1–4 | 0.09 m | Defect, but minor: the lantern at 4.9 m touches the lowest puffs. |
| fingerpost `england.js:423` × field wall | 1 (seed 1, 28800 m) | 0.13 m | Defect, polish. |

### m4. Doors on blank plinths

- **Where:** worst cases are seed 1 8220 m (inland barn, door 2.16 m up), seed 2 8220 m (inland cottage, 1.14 m) and seed 3 9708 m (inland cottage, 0.99 m).
- **What's wrong:** the cottage door is drawn at `y0 + 1.02` where `y0 = pad`, the highest corner. Where the ground falls toward the road, the door stands up to 1.1 m above the ground in front of it, with no steps. The same happens to barns (cart door up to 2.2 m) and huts (up to 0.8 m, though their skids hide part of it). Terraces are fine (≤ 0.19 m).
- **Root cause:** england.js:123 and england.js:169, 272 and 288.
- **Fix suggestion:** add steps (or a ramp for barns) when the ground in front is more than 0.3 m below the pad, or set the pad from the front corners and let the back sink into the bank.

## Polish

- **p1. Every cell is its own block.** There is a 0.7 m slot at each joint, two chimney stacks 1.9 m apart, and the facade kinks at each joint on curves (`shots/s1-5690-7240-terraces-trees.jpg`, panel 2). Georgian next to Victorian jumps 1.6 m in building line and about 5 m in height with no end wall or pilaster. Cause: england.js:103, 210 and 238. Suggestion: share party walls (width = the exact chord, one stack per joint), and step heights at a block change with a visible end-of-terrace face.
- **p2. Plane trees are about 60% of real size** (england.js:395-402). Scale them up once crowns are checked against facades (M4).
- **p3. Beach huts** come in groups of 4–7 at random 12–16 m setbacks (england.js:111). Use one row line per shore, with gaps only for steps down from the sea wall. Add the promenade shelter from the scale table. The huts' doors face the sea and they stand on the shingle below the wall, which is correct.
- **p4. English tunnels and the bridge** reuse Japan's concrete set: bell-mouth portal, jet fans, girder bridge on piers (world.js:1700-1724, 1815-1843). A stone portal and a stone arch bridge would match `fells-*`. Leave the signs to M3.

## Clash groups judged as intended (not defects)

| group | why intended |
|---|---|
| `england.js:319 × england.js:321` (railings × their standards), about 2500–5100 per seed | Rails on their own posts. |
| `england.js:347 × 355` and `347 × 353` (verge wall × throughstone course and coping) | Parts of one wall. |
| verge wall `347/353/355` × gate posts `360` | Posts at the wall's gap. |
| verge wall × field wall `371` (and `371` "in the road" by ≤ 0.16 m) | The field wall starts at the verge wall. The poke is its diagonal end cap, inside the verge wall. |
| `world.js:2623 × 2624` (pole × crossarm) | One pole without a shared anchor, so the audit can't tell they belong together. |
| riverBridge `world.js:1819-1843` | Piers, cap beam and footing interpenetrate below the deck as built. The "road" hits are the cap beam and footing *under* the deck (the audit is plan-only) and the parapet posts centred on `BRIDGE_RAIL`, which is the same code as in Japan. |
| tunnel `world.js:1647, 1702, 1709, 1721-1724` | Haunch lamps and wall boxes on the tunnel wall, and jet fans 5.75 m overhead. Not hittable. (The *signs'* language is a defect, see M3.) |
| `buildTerrain world.js:1970-1991` (seed 2 8743 m, seed 3 9257 m) | A red arch bridge's deck, rails, rib and abutments, all one structure. |

## What's right and should be kept

- The realm laws hold on seeds 1–3: no direct Japan↔England boundary, every shore ≥ 2.5 km, no shrine, house or bamboo leaks, and no English site in Japan.
- Benches face the sea and beach-hut doors face the sea. The huts stand on the shingle below the sea wall, and the green cast-iron railing and lamps read as a seaside promenade (`shots/s3-11440-promenade-bench.jpg`).
- Where a terrace does run straight, it reads well: Victorian bays, sashes, front walls with railings, chimney pots; Georgian rusticated ground floor, balconettes and mansard; doors paired at the party walls (`shots/s1-5690-7240-terraces-trees.jpg`, panel 1).
- The pavement order on the boulevard is right: kerb, lamps (inland side), pillar box at `HALF+1.6`, a tree line at `HALF+2.5`, then railings or front walls.
- Cotswold cottages (52° stone-slate roofs, dormers, mullions, stacks), dry-stone walls with coping, the moor's gritstone, and the Tor reading from the shore.

## Couldn't check

- **Night and dusk lamps, lit windows, seasons:** the lab render has no climate. I can't say whether the orange shafts and lamp cones in the renders are day artefacts of the lab, apart from M2, which is confirmed by code.
- **Live driving collisions:** B2 is inferred from `limit()` against the measured piece positions. Driving needs a login.
- **Seeds 4 and 5:** the lab `sweep` wasn't run. The B1 mechanism depends on road heading, so it will appear on any seed with oblique English stretches.
