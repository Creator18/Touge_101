# Greece: its entry, its far land, and what all of it shares (G1)

Identity: a dry, bright country of pale rock and dust-coloured scrub; far over a dark blue sea, bare islands one behind another, and one great drowned crater with a white town on its rim.

Not this: green hills, cedars, purple heather, blue domes on every house (a few, on churches), ruins on the horizon, cartoon columns.

## References
`refs/greece-skyline/` (about 70 photos: Santorini's inside wall, Nea and Palea Kameni, Thirasia, Aspronisi, Monemvasia, Folegandros, Amorgos, the small Cyclades) and `refs/greece-roadside/` (about 60: 14 wayside shrines, 14 road signs, scrub, roads in Crete and the islands). Lists with sources in the folders' `.txt` files. Text sources: Wikipedia (Santorini caldera, Nea Kameni, Aspronisi, Road signs in Greece), volcanodiscovery.com, gtp.gr, monemvasia.gr, amusingplanet.com and helleniccomserve.com (shrines), mavcor.yale.edu.

## What the photos say
- The crater's wall lies in **level beds** all along, cut by gullies; red in one stretch only; a thick **pale cap** of pumice, about a fifth of the height; grey slides at the foot. The town is heaped on the brow and spills down the pale rock.
- The lava islands are black blocks with golden grass. Aspronisi: black foot, pale cap.
- Small islands: pale buff, long low backs, often one sheer end, dark dots of scrub; far ones one flat blue-grey.
- Scrub (phrygana): separate grey-green cushions with bare soil or stones between, never a closed cover; taller dark bushes in the folds.
- Shrines: no two alike, but four builds: a tin house on four legs, one on a post, a whitewashed or rubble pillar with a house on it, a whitewashed slab with a round head and a blue door. A glass door, a lamp and a gold icon behind it, a cross on top. At bends, a step off the road.
- Signs: blue boards, Greek in yellow over Latin in white; warnings red-edged with a **yellow** ground.

## Sizes (m)
| Thing | Real | Here |
|---|---|---|
| crater's rim | up to 367, mostly 150–300 | 232–330 |
| Nea Kameni | 114–128 high | 92 (seen with the wall behind) |
| Monemvasia's rock | about 1,500 × 300–600, 200–300 high | 1,280 × 600, 275 |
| shrine on legs | 1–1.5 | 1.3–1.8 with its cross |
| shrine pillar | 1.5–2 | 1.6–2.1 |
| board | about 2 × 1.3 | 2.1 × 1.31 |
| warning triangle | 0.9 | 0.95 |

## As built
- `world/realms.js`: `greece`, closed (`open: false`) until G8. Tunnels named in two scripts.
- `world/backdrop.js`: `greece(seed)`: a far range, seven islands, the crater (`rim`), the town (`cubes`), the rock (`mesa`), lava islands. Kinds added: 4 bare range, 5 whitewash (bright in the shade), 6 a window (dark by day, lit at night). The Riviera's far towns got lit windows too. 45,000 triangles with the mirror, two meshes each, built in 24 ms.
- `world/hellas.js`: what every Greek zone shares: the hill's colours (`paint`), its bushes (`scrub`), shrines, boards and warnings dealt along the road (`site`, `dress`), `STONE` and `GREEN` for bridge valleys and tunnel mouths. A zone can keep a spot for itself through `taken`.
- A stretch of Greece with no zone of its own still has Japan's near land (cedars, lay-bys): G2–G7 fill every stretch, so no driver sees that.
- Checks: country lab (order of four countries; 60 km and 90 km roads) all 0; Japan unmoved against the last save (only the far towns' new windows differ).
- To look: `build-zone/scripts/skyline.js` (far land), `roadside-sheet.js` (small things close up).
