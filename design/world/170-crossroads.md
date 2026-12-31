# 170. Four-way crossroads

Asked for by the owner, 30 December 2026: "4 way crossroads as well which will work the same way as the forks wrt vicinity radius". The rule, and how a road can have
arms at all, is in [161-forks.md](161-forks.md); this sheet is what is different at a crossroads.

## Research

**Photos gathered** (`design/zones/refs/crossroads/`, Wikimedia Commons; licences in the .txt files): 103, of which about 40 taught something.

- **Japan.** A steel mast on the corner, an arm out over the lane, one flat signal head: green left, amber, red right. The junction's own name on a white board with blue letters beside it.
  The blue board well before it: a cross with three arrow heads, kanji over romaji. Zebras on all four arms, the stop line before them, a solid middle line up to that.
  White guardrails and pipe fences round the corners, a convex mirror, poles and wires over everything, a lamp that lights the crossing at night, a convenience store with its yard open to both roads.
- **England.** A white fingerpost on a striped post, an arm down each road. The lesser road gives way: two rows of short bars, a hollow triangle painted before them with its point to the
  driver, a GIVE WAY triangle on a post; the greater road's middle line runs straight on through. Grass, hedges and stone walls to the corner, brick or stone cottages facing it.

**Sizes.** Japan cuts its corners 10 to 12 m ([Yamanashi](https://www.pref.yamanashi.jp/documents/26683/13_kousaten.pdf), [the ministry](https://www.mlit.go.jp/road/sign/pdf/kouzourei_3.pdf)).
England: [give-way lines](https://southwark.gov.uk/assets/attach/245249/ds-302-giveway-line-markings-rev-c.pdf),
[Traffic Signs Manual, chapter 5](https://assets.publishing.service.gov.uk/media/5c4ace6ded915d38a0611abc/traffic-signs-manual-chapter-05.pdf).
Not found: how far the stop line stands before a zebra in Japan; an English corner's radius on a lane. Ours: 6 m corners, the stop line 2.1 m before the zebra.

## How it works

- **The shape.** Every sample of this road has one height, by its z, so no road may run straight across the coast. The two roads therefore cross at a right angle with each at 45° to it:
  from above, two V's tip to tip. It is a fork looking on and a fork looking back, meeting at X, in a hollow of its own between two pairs of tunnels. Straight over is from the mountain's
  arm to the sea's, or the other way.
- **All four arms stay** as they are however you turn. Inside a tunnel, from 44 m before its middle, the arm you are in is the road; what lies past the *other* arm on that side is gone.
  What lay behind the arm you came by is put by, and is the same road if you turn back into it while the crossroads is remembered.
- **Where.** About two in five of the stretches that could hold one: Japan's town, village, tea, forest and open pass; England's villages, moor, downs, gorge, mill valley and sunken lane.
  Two or three in the first 28 km on six seeds.
- **With others on the road** only the way straight along is open; the other two arms have striped barriers.
- **Traffic** (`junction.js`). A car goes over by one of twelve ways. Before the line it asks; it may go when no way that meets its own is in use. Japan: by the signals, which go by the clock on the
  wall, so two players see the same light; turning right gives way. England: the lesser road waits for the greater. All of them keep off a player who is nearly there, light or no light.
  Others turn in from the two roads you aren't on, and the ones ahead of you may turn off.
- **Auto drive** doesn't stop for a light with nobody there: it stops, or slows, for a car already going over.

Code: `layCross`, `beforeMid`, `putBy`, `choose(…, -1)` in `world.js`; `crossroad.js` (what is drawn and hit); `junction.js` (who goes when); `tunnel.js` (twin mouths at either end); `minimap.js`.

## As built (30 December 2026)

- **Japan**: signals that work, name boards, blue boards 50 m before, two lamps, a shop you can cut through the yard of from one road to the other, an old farmhouse behind its vegetable rows with
  a gravel way to its gate, a wayside Inari with a shelter and vending machines, a bench by the sea, a mirror, poles and wires.
- **England**: a green with an oak, bench, phone box, pillar box and a fingerpost with four arms; a pair of cottages behind a wall with a gate; a stone barn; map signs; give-way signs, lines and triangle.

**Found and put right while looking**: the hill behind England's crossroads was bare cliff with land hanging in the air, and its beach stopped the game (neither the moor's nor the shingle's builder knew the
new kind of ground); the lenses were the wrong way round; road words were painted inside the junction; the walls had slits at the bends; the barn was half in the hill; the place's name read "undefined".

**Checked**

| What | Result |
|---|---|
| Holes in the ground, 8 crossroads on 4 seeds | 0 (462 to 965 specks before: hairlines at the seams) |
| All twelve ways over driven, live | 11 clean, 1 cut a corner short of the edge; 0 walls hit; worst frame 38 ms |
| Traffic, 24 simulated minutes, 2 crossroads | 183 cars over, 0 touched each other, 0 through a red, longest wait 21 s; 0.05 ms a frame |
| Auto drive, heavy traffic, live | 4 of 4 clean, down to 43 to 75 km/h for others |
| Replay, 6 seeds, 60 and 120 km, 61 turns of which 16 behind | 12 of 12 the same road |
| Pieces near the driver made again after a cut | 33, 0 differ |
| 200 km on one road | memory flat (192 to 194 MB), 5 to 7 km kept, worst cut 0.2 ms |
| Auto drive's own traffic tests, 42 runs, empty-road and scripted | 3 touches, none lost to it: one head-on from the 6000 m start (known since item 159), two in heavy traffic |
| Holes at 4 forks, 2 shingle stretches, after the shared builders changed | 0 |
| Night | lamps light all four zebras; shop, farmhouse and cottages glow |

The overlap audit doesn't see what the newer builders draw, so overlaps were judged by eye only. Not checked: two real players; a weak laptop.

**Later (31 December 2026):** the arms were in the same check for gaps in the road (see 161): clean.
