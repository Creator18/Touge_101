# 160–162. A road that forgets: only the vicinity kept, forks, a map that looks both ways

Asked for by the owner, 2026-12-30: keep only the immediate vicinity of the world and drop the rest, so that going back far enough gives a
different road; forks, kept while they are in the vicinity and perhaps gone or different after; a minimap that shows the road coming up
whichever way you drive, out to the vicinity, so the world never changes in sight, on camera or on the map.

160 and the two-way part of 162 are built (30 December 2026, "As built" at the end). The forks and crossroads are next.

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

### 170. Four-way crossroads (asked for by the owner, 2026-12-30)

Built with or straight after the forks: a crossroads is a fork with one more arm, and follows the same rule.

- **All four arms stay while they are within the vicinity.** Turn back in time and every one is as you left it. Past it they are forgotten: another
  crossroads, a fork or plain road may be there. As everywhere, nothing changes in sight or on the minimap.
- **You choose by where you drive**: straight on, left or right. The arm driven becomes the road; the metres count on along it.
- **Where they fit:** first on level ground (city, town, village, market town), where a side street closes itself off from view within 150 to 300 m by a
  bend and houses. In the hills the uphill arm needs a cutting or tunnel and the seaward arm a bend or bridge, the same land problem as the forks.
- **From any arm it must look right**: four approaches, each with its own stop line, signs, paint, corners and lights.
- **Traffic** crosses too: a main road and a side road that gives way (English and Japanese rules and signs differ), signals in the city (with item 167).
  Auto drive must see crossing cars, and stop or time its gap.
- **Minimap:** all four arms drawn as far as the vicinity, with its own call (`CROSSROADS 300 m`); the arms not taken stay until they leave the panel.
- **Races:** the way of the race is marked; the other arms are closed with barriers.
- **Tests:** drive every arm in from every other (12 ways); out past the vicinity and back; memory level after 100 crossroads; no hole at the corners.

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

## As built: 160, and the map both ways (30 December 2026)

**The road** (`makePath` in world.js). It is kept in two lists that meet at a movable middle, so either end can be dropped. `cut(side, sample)` drops everything
past a tunnel 3.2 km or more from the camera, only once that far side has been visited or was in sight. What grows there next is drawn with a number of its own (its *era*):
other bends, other zones, other bridges. Kept stretches are frozen as they are first. Countries go by the stretch's number, so the shore road still lies between any two.
Between 5 and 7 km of road is kept once driven away from the start (the road picked over for a random start, ahead of the car, stays until it is passed).

**What is remembered** beside the road (`memory.js`): 60 or so tables kept by sample number are all emptied at a cut and fill again as they are asked for.

**The same road again**: `course.past` is the list of cuts; `createWorld(seed, { past, near })` gives the same road. Used by the dev server's reload, and sent to a guest who joins a room (network version now 3).

**When not**: races, rooms, a split screen and the drift road never forget. RESTART moves to the oldest open road when the place the drive began has gone.

**The map** draws the road 330 m both ways; the part behind the car is grey, and that follows the way it is driven. The corner call looks the way the car is going, left and right the right way round.

**Found on the way, and fixed**
- A 5 m step in the road where a very short stretch lay between two places with heights of their own (seed 7, 8.9 km behind the start): the nearer one now wins outright beside it.
- Auto drive kept its road by metres from 0 up, so behind the start it backed and stopped (69 s reversing in 26 runs, 63 km/h); it now counts from where it takes over (0 s, 111 km/h). Ahead of the start it drives exactly as before.

**Checked** (`build-zone/scripts/forget-lab.js`)
- Old roads: 4 seeds, 18,000 points each, the same as before the change.
- At 21 cuts in 5 roads: nothing within 1.9 km changed (117 chunks made afresh before and after, and 14,000 points of the road and its heights).
- The same cuts give the same road: 10 of 10.
- 80 to 200 km of wandering in each of 9 roads, about 1,900 stretches: never the same zone twice running, never two countries without the shore, no steps.
- Memory level over 300 km: 109 to 116 MB. The longest frame at a cut in the running game: 27 ms (1 in 100 ordinary frames there takes 26).
- Trembling: a still car at 3, 60, 130 and 260 km from the start; the picture is as steady at 260 as at 3, so the start point was **not** moved.

**Not checked**: two real players joining on a road that has forgotten; a weak laptop.
**Seen, left as it is**: a stretch of England can be only 140 m long when a bridge and a tunnel fall close together.
