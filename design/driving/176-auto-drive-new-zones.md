# 176. Auto drive in the newer zones

Asked for by the owner, 1 January 2027: auto drive in the new zones "up to speed to the same quality level as the other zones where we refined everything".

## What was measured

`zone-lab.js` (new; run by `batch/batch.mjs`, kind `zones`, table by `batch/zones.mjs`, bends by `batch/zone-bends.mjs`) drives every kind of zone from end to end and takes the same figures in each:
pace against the quickest the bends and brakes allow, bends drifted by radius, hits, time on the wall. First look: roads 3, 5, 7 and 8, up to four cars, dry, wet, snow, with and without traffic, about 2,700 km.

**Safety and pace were already as good as in the older zones, or better**: 0.1 hits per 10 km against 0.6 (dry, no traffic), pace 106 % against 100 %, nothing stuck, rolled or lost.

**Drifting was not.** On bends of the same radius it drifted as much, but Greece is nearly all wide fast bends of 80 to 130 m, and the drift pilot only took bends under 90 m.
So the slate villages, the olive hills and the ruins saw no drift at all, and the pillars 11 % of bends, against 60 % in the older zones.

## What was wrong, and what changed (`driftpilot.js`)

1. **Bends up to 130 m are drifted now** (`kIn`, `kOut`).
2. By itself that brought hits back (0.1 to 1.5-2.3 per 10 km), nearly all of one kind: **a fast slide round a wide bend crept in until its inside wheels met the barrier**, then the grip driver snatched the wheel
   and the car crossed the road into the other one. The plan is made anew from wherever the car is, so it never said the car was off its line.
   Now the pilot looks half a second ahead at where the car will be on the road itself, and turns its travel out again before it gets there (`wideIn`, `wideT`, `wideRoom`).
3. Only in bends wider than 60 m (`wideR`): in tight ones the same rule cost drifts.

Pedals, wheel and handbrake only, as before. Nothing is set per car.

## As built

Old and new driver on the same roads, none of which it was tuned on (roads 2, 11, 13 and 17; five cars):

| newer zones | bends drifted | km/h | hits per 10 km |
|---|---|---|---|
| dry, empty road | 49 -> 82 % | 136 -> 131 | 0.6 -> 0.3 |
| wet | 34 -> 65 % | 86 -> 83 | 0.2 -> 0.1 |
| snow | 39 -> 75 % | 80 -> 76 | 0 -> 0 |
| traffic | 27 -> 49 % | 99 -> 95 | 0.1 -> 0.3 |

The older zones gained a little (dry 48 -> 55 %, snow 57 -> 60 %, traffic 37 -> 39 %), at the same pace to within 1 km/h and the same hits (traffic 0.7 -> 0.4).

- **The price** is pace: 3 to 5 km/h in the newer zones, because a slide costs time.
- **Mixed drives** (any car, parts, weather, traffic; 200 drives, 600 km): knocks over 2.5 m/s 9 -> 12, nose first 2 -> 2, hard 1 -> 2. In the first 80 it was 3 -> 8, in the next 120, 6 -> 4: no real difference either way.
- **Traffic suite**: nothing touched in any scripted scene; heavy traffic 0 -> 1 touch in 9 runs.
- **Drift road** (48 starts, three times over): points per run 507 -> 643, slides lost 6 -> 0, time sliding up. But the count of bends with a slide of over 0.6 s fell from 104 to 86 of 138.
  Bend by bend (`bend-lab.js`, two roads, two cars) old and new drift the same share, so the slides there are longer and fewer, not worse.

Not checked: the race rival (it doesn't drift) and a person's own style with the new limits. Still hardly drifted: bends wider than 130 m (the ruins, parts of the vineyards), which a car rounds flat out.
