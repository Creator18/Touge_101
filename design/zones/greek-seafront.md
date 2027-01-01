# Greece's sea front (G2)

**In one line:** a stone quay under a row of tall pastel houses with shutters, iron balconies and tavernas at their feet; lanes of steps and red
roofs climbing the hill behind, a gold fortress along its brow, and a small fort standing in the sea.

It is the shore road where it meets Greece. Photos: `refs/greece-seafront/*.txt` (Commons lists; the pictures stay out of the repo), about 105:
Nafplio (`naf nafv nafb pala bour night`), Ermoupoli and its Vaporia quarter on Syros (`erm ermq vap`), Galaxidi (`galax`), Chania (`chan`), Gytheio (`gyth`).
Commons was too busy for Symi, Kavala and more of Chania; their colours come from written sources. Shared Greece: `greece-skyline.md`, `greece-survey.md`.
Names in the game are made up (PARALIA, AKTI MIAOULI, PALIO LIMANI, AKTI THALASSA are common street words).

## What every real one does
1. **Houses wall to wall, 2 to 4 floors**, each its own pastel. Corner pilasters, a course at every floor, tall slatted shutters (a third of them shut), a small
   hood on two brackets over each window, one long iron balcony on marble brackets in the middle of the first floor (`nafv-7`).
2. **The top is thick**: a pale cornice, a row of upright clay leaves, a low tiled hip roof. Now and then a balustrade or a pediment (`erm-12`).
3. **The side wall is another house**: bare rubble with small shuttered windows, where the front is smooth plaster.
4. **The quay is in two levels** and paved: dark and pale bands by the road, a low rubble seat wall with a pale top, then the working quay with a marble edge.
5. **Cafes own the edge**: long canopies and parasols, blue rush chairs, white cloths.
6. **The town climbs by stairs**, white-edged, straight up between the houses; bougainvillea is grown across them at the foot.
7. **A church stands back from a square**, up a wide stair, between two open bell towers (`naf-4`), terraces of dry stone either side (`galax`).
8. **The fortress follows the ground**: long leaning walls with a cordon, bastions stepping forward, a wall running down the hill (`nafv-7`, `pala-4`).
9. **The islet's fort is long and low** with one great many-sided tower left of the middle, a half-round battery with the gate before it, a crenelled
   turret, a higher bastion at the right end, a mole running off (`bour-1` to `6`).
10. **By night both forts are washed with light from their feet**, brightest low down, on a black hill (`naf-15`, `bour-5`); amber lanterns along the quay.

## Scale
| what | real | in the game | from |
|---|---|---|---|
| Palamidi, the hill | 216 m | the brow is about 60 m over the road | [Visit Greece](https://www.visitgreece.gr/) |
| its walls | the largest 22 m, eight bastions, 857 steps | 7.5 to 17 m, six bastions | [Castle route](https://castleroute.culture.gov.gr/en/palamidi) |
| house on the quay | 3 floors, about 12 m to the cornice | 7 to 14 m wide, ground floor 4 m, then 3.5 m a floor | doors and people in `nafv-7`, `erm-9` |
| islet fort | about 60 m long, tower near 18 m | 58 m, tower 18.6 m | estimated from `bour-6`; no measured plan found |
| lane | 2 to 3 m | 2.3 m between low walls, steps 17 cm | `naf-5` |
| lantern post | about 4.5 m | 4.7 m, three lanterns | `naf-15` |

(Web sizes are from search summaries. What has no source is measured against doors and people in the photos.)

## Not here
Boats (they wait for the owner's models), ferries, cars parked on the quay, real shop or hotel names, the 857 steps, the waterfront's modern blocks.

## As built (1 January 2027)
`src/world/quayfront.js` lays it out (ground, water's edge, plots, walk, lamps, trees, what is seen from afar); `src/world/quayworks.js` builds on it and, in
`castle()`, the fortress and the islet. It shares the Riviera front's tools (`frontworks.js`, `tools`).
- **The level** (about 1.7 km): kerb, banded walk with a palm every 12 m and a lamp every 24 m, seat wall, quay 1.2 m over the water, marble edge. Toward a high end the
  road climbs and the quay becomes a shore of ledged limestone.
- **The town**: 96 m at a time; a wall-to-wall front row, two lanes, every third time a square with a church; five rows up the hill, thinning out. Each hill house
  has its foot dug in at the back and a rubble base that takes up the slope.
- **Set square to the road.** The hill's net runs straight across the map, and the road can come in at 40 degrees to it, so plots measured on the net slid into the
  front row on a bend (one pair by 6 m). `quay.up(X, d)` gives the place measured square to the road; use it for anything set on a hill by a road.
- **Night**: a new kind of light pool, a *wash* (`poolGeometry(…, wash)`, `[p, a, b, k, [t0, t1]]` in the kit's pools): flat bands up a wall, brightest at the foot.
  A wash across the road's height must be in two pieces: the land is squeezed below it, so one plane's middle sinks into the wall.
- What hangs from the walk needs its anchor on the walk (`B.anchor`, or `B.nx`, `B.nz` a metre inland), or it rises with the quay's ground.
- Awnings, parasols and canopies have both faces, the Riviera's too.

Checked (1 January): holes and cracks, 0 on both Greek fronts of seed 3 and the one of seed 11; nothing solid over the road; overlaps are eaves and awnings, under 0.9 m;
see-through faces, 0 apart from palm fronds (drawn from both sides); country lab clean on two roads; Japan the same to the last vertex as before; building at 200 km/h,
worst step 12 ms (other zones 15 to 17). Looked at by day, evening, night, in autumn and under snow.
Known: 1.4 to 1.6 million triangles in view from the seat, more than most zones (0.5 to 2.1). Not driven live on the real road, as Greece is closed until G8.
