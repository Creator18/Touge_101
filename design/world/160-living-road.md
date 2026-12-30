# 160–162. A road that forgets: only the vicinity kept, forks, a map that looks both ways

Asked for by the owner, 2026-12-30: keep only the immediate vicinity of the world and drop the rest, so that going back far enough gives a
different road; forks, kept while they are in the vicinity and perhaps gone or different after; a minimap that shows the road coming up
whichever way you drive, out to the vicinity, so the world never changes in sight, on camera or on the map.

Not started. This is the first research and the plan; each item does its own deeper research before it is built.

## What the game does today (read and measured, 30 Dec 2026)

- **The scenery is already dropped.** Chunks more than 1.9 km away (detail: 1.15 km) are freed (`stream`, `KEEP` in world.js), and most caches are capped.
- **The road's own line is never dropped.** `makePath` keeps every 2 m point, tunnel and bridge since the start. About 0.15 MB a km (445 → 562 MB of
  heap over 800 km, one rough run): 100 km is about 15 MB. So a slow leak, not today's problem.
- **Distance itself is the nearer limit.** Positions are drawn in 32-bit numbers, whose steps grow with distance from the start: 8 mm past 65 km, 16 mm
  past 131 km, 6 cm at 730 km. Outlines and wheels should start to tremble somewhere past 100 km (worked out, not yet seen). Forgetting the road lets us move the start point along too, which cures it.
- **Going back gives the same road**, since everything comes from the seed and the point's number.
- **The minimap** draws from 40 m behind to 330 m ahead in the road's own counting direction only. Drive back and you see 40 m of road coming,
  and the corner call is for a corner behind you.
- **One line, always along +z.** The height of the road is worked out from z alone (`elevation(z)`), the land runs straight across the coast (`landPt`), one side always
  rises and the other falls to the sea. Two roads side by side would share heights and lie in each other's mountain or sea. **This is what makes forks hard.**
- Tunnels: 61 in 100 km, never more than 3.2 km apart in that sample. They already hide every change of zone.

## What others do

- **Slow Roads** (endless driving in the browser): the road is laid far ahead, pieces are made just before they are needed, their buffers are reused once behind, and what may
  be seen again soon is kept. Its author says this works *because* the road never forks. ([web.dev](https://web.dev/case-studies/slow-roads))
- **OutRun**: the fork is a set of steps, not a map: one road widens until it is two, the side you are on when it parts is your choice (no button), the other road is then removed and traffic told so.
  ([Cannonball source](https://raw.githubusercontent.com/djyt/cannonball/master/src/main/engine/oinitengine.cpp))
- **Load near, drop farther**: two different distances, so nothing at the edge is made and dropped over and over; a limit on how much is made at once.
  ([ESEngine](https://esengine.github.io/esengine/en/modules/world-streaming))
- **Neighbours without order**: each piece made from its own number and its neighbours' plans, never from what happened to be made before. ([LayerProcGen](https://github.com/runevision/LayerProcGen))
- **Changing the place behind someone's back** is studied in VR: doors and corridors moved behind the walker were rarely noticed.
  ([Suma et al. 2011](https://experts.umn.edu/en/publications/leveraging-change-blindness-for-redirection-in-virtual-environmen/); abstract and extracts only, the paper would not load)
- **Moving the origin** is the usual cure for trembling far out, and it complicates multiplayer. ([Godot](https://docs.godotengine.org/en/4.7/tutorials/physics/large_world_coordinates.html))

## The plan

### 160. The road forgets

- **Vicinity: at least 3 km of road either way**, half as much again as the farthest land drawn (1.9 km) and nine times the map's reach. Tune by test.
- **Cut only in a tunnel.** The road is dropped from the first tunnel past 3 km, never in the open. Turn round and everything up to that tunnel is as you left it; what comes out of its far end is new.
- **New each time:** each regrown length gets the seed plus a count of its own, so it differs from what was there, and the same history always gives the same road (tests, bug reports).
- **The place in the run of countries carries on**: coming back is still through the shore road, never England straight into Japan.
- **The start point moves** with the car, in a tunnel too: everything that holds a position (car, camera, traffic, trails, saved place) shifts together.
- Must be sorted out: a page reload puts the car back by x and z on the seed's road, so the saved place needs the vicinity's own numbers; `metres` marks used by races, traffic, train and warps.
- **Races keep a fixed road** from start to finish. **Multiplayer:** the host decides every cut and sends it; kept road is everyone's vicinities together.

### 161. Forks

- **Each arm goes into its own tunnel soon after it parts** (about 150–300 m). Past the portals the two never see each other, so each arm is an ordinary road with its own land and heights, and none of the zones has to be rebuilt.
  Only the short open part, the wedge between the arms and the two portals, is new land to make. (Forks with both arms in the open for longer would need the land and height rewritten: possible later, not first.)
- **You choose by where you drive**, as in OutRun. Both arms stay in the vicinity: turn back and the other one is still there. Past the vicinity it is forgotten; a different fork or none may be there.
- **Both ways round**: a fork from one side is two roads joining from the other.
- Each arm should mean something: another zone, a tighter or a faster road, told by its sign.
- Real ones first: mountain forks in Japan and England from photos: angle, island, markings, signs and how far ahead they stand. (A first search gave no usable figures.)
- Then: traffic on both arms and giving way at the join, auto drive and rivals choosing an arm, the wedge's barriers, wrong-side driving after a join.

### 162. The minimap both ways

- Draws **the road there is around the car**, in every direction the panel shows, not metres counted up. Straight up is still where you look.
- "Ahead" is the way you travel; the corner call follows it. Turning round swings the map, nothing appears or goes.
- Both arms of a fork, with a call of its own (`FORK 300 m`), and after it the arm not taken stays drawn until it leaves the panel.
- The panel reaches 330 m, well inside the vicinity, so no change can show. If the owner wants a wider map (hold a key, or in pause) it stops at the vicinity's edge.
- Keeps its look: the manga panel, ink casing, rings, English words.

## Order

160 with the two-way part of 162 first (it can be played on its own), then 161 with its map part. Best **before R0**, the third country, since that reworks the same layer.

## How it will be judged

- 0 changes in the drawn land or on the map within 1.9 km of any car, over long random drives with turn-backs (automatic check on the land's points).
- Memory flat (±5 %) over 500 km; the car's position numbers never past a few km.
- No longer frame at a cut or a regrow than an ordinary new chunk.
- All existing zone checks clean on regrown road; the traffic, race and two-player tests no worse.
