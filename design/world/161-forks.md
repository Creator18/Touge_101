# 161. Forking roads

Asked for by the owner, 30 December 2026: forks whose arms are both kept while they are near and may be gone or different after; the arm is chosen by
driving into it; the map shows both; nothing is ever seen to change. The study of how others do it, and of why forks are hard on this road (one height
for each z, land that runs straight across the coast), is in [160-living-road.md](160-living-road.md).

## Research

**Photos looked at** (`design/zones/refs/forks/`, Wikimedia Commons; licences in the .txt files): forks in Japan (`yjp`, `yjcat`), England's
finger posts (`finger`, `cumbria`) and forks elsewhere (`yany`). 63 were looked at; those that taught nothing were thrown away again.

- **Japan.** One white edge line runs unbroken round the nose. Grass or trees fill the island to its tip, cedars behind. Delineator posts and one lamp at the nose,
  a few small boards; the blue Y sign (kanji over romaji) on a white pole on the left before it; 止まれ on the arm that gives way; guardrails outside.
- **England.** A grass triangle with a kerb, a black and white striped post with white arms and a ring on top, double broken give-way lines. Often one tree on the grass.
- **Nowhere** in the set does either arm look like the lesser road by its width alone: the lines say which one gives way.

**Signs.** Britain (Traffic Signs Manual, chapter 4): the warning sign's thick arm is the road with priority; 600 mm wide and 45 m before up to 30 mph, 900 mm and 110-180 m before at 41-50.
Japan: the yellow Y (201-D) only where the fork is hard to see, its foot at 1.8 m; direction signs within 30 m (105) or 150 m (108) before, on the left.
([Traffic Signs Manual](https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/772037/traffic-signs-manual-chapter-4.pdf),
[Japan's sign rules](https://www.mlit.go.jp/road/sign/kijyun/pdf/20150416hyoushikisetti.pdf), [their placing](https://www.mlit.go.jp/road/sign/annai/kosaten01.htm))
Not found: the size of the hatching at a nose, how far before the yellow sign stands, real twin portals at a fork.

## How it works

- **The shape.** The stem comes dead straight; at F its arms part, mirror images of each other, so sample for sample they are at the same z and share the coast's one height. 88 m on they
  enter two tunnels 27 m apart (between middles). Inside, both bend the same way. Half way through is `mid`.
- **What the numbered road is.** Up to `mid`, always the mountain arm; from `mid`, the arm taken last. So taking the other arm changes nothing before `mid`, and by then the bend hides both mouths.
  Going back out and into the other arm brings the first choice back exactly as it was, while it is remembered (`past`, as in 160).
- **When.** In Japan and England, out of the pass, moor and downs; never into the shore. Each arm leads to a different zone, and the signs say which.
- **With others on the road** (races, rooms, split screen) only the arm that leads on is open: the other is shut with barriers, so everyone has one road.
- Code: `makePath` in `world.js` (`layFork`, `beyondMid`, `choose`), `fork.js` (surface, lines, island, signs), `tunnel.js` (the second bore).

## As built (30 December 2026)

- **The two mouths share one wall.** Built first as two separate mouths with a spur of hill between them, that spur was a thin sheet: from beside a mouth one looked behind it,
  into the other tunnel and at the sky. Now the portal's own wall, coping and drain holes run across from one to the other, and the hill starts level behind it (`tunnel.js`).
- **The island** has no holes (`fork-holes.js`: 0 spots at six forks on four seeds; the first version gave 963 and 1,108 at two of them). Rail or stone wall meets the portal.
- **The map** draws the arms further apart than they are (28 m is less than the thickness of its lines). What lies past a fork is not drawn until an arm has been taken,
  then it unrolls: before that, it would have been seen to jump from one arm to the other. In a race or a room, where one arm is shut, all of it is drawn.
- **The same road for everyone.** What a stretch grown after a fork is, in England, had been worked out from the road as it lay when first asked, so another player could get
  another road (3 replays of 10 differed). Each grown side now keeps one chain of kinds from where it began (`chained`, `link` in `makePath`).
- **Heights by a ledge.** `groundY` remembered heights by the metre, taken from whichever point had asked first: a railing post on the sea wall could be split between the walk
  and the beach. It goes by the very point now, and the railing by the walk just behind it.
- **A crash** in the market town: at a negative stretch a shop's name came out as number -1.

**Checked**

| What | Result |
|---|---|
| Replay of cuts and turns, 12 seeds, 60 and 120 km | 24 of 24 the same road, with 0 to 9 turns at forks in each |
| Chunks near the driver made again before and after a cut | 151 on 6 seeds, 0 differ |
| Zones side by side, countries without a shore between, steps in the road | 0 on 7 seeds, 80 to 100 km each |
| 300 km on one road | 88 MB at the end, 5 to 6 km kept, worst cut 0.6 ms |
| Driving into the other arm, live | taken 44 m before the middle, 0 hits, worst frame 41 ms after (26 before) |
| Coming back out of either arm, live | 0 hits, nothing changes |
| Looks | from the stem, the tip, both mouths both ways, above; day, night, winter with snow; Japan and England |

Not checked: two real players at a fork; a weak laptop. Not built: forks met when driving backward from the start (the road behind has none).

**Later (31 December 2026):** the see-through edge where a tunnel's lining met its mouth is closed, and a strip of road missing beside some forks and tunnels is drawn. 14 roads and the arms at 13 forks and crossroads looked over with `road-holes.js`: clean.
