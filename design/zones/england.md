# England (the second realm): reference sheet

Identity: **a Victorian/Georgian English coast and its uplands at golden hour.** Honey-stone
boulevards and crescents, grey-gold stone villages, open fells walled in dry stone, a lone
tor with a ruined tower over it all. Reached only by the long straight sea-wall road.

Photos: `design/zones/refs/england/*.jpg` (Wikimedia Commons; titles/URLs in the `.txt`
beside each set — keep them, they are the attribution). Looked at: `crescent-*` (Georgian
crescent, Bath stone, giant pilasters, balustraded parapet, slate mansard with chimney
stacks and orange pots), `cotswold-*` (Bibury-style row: steep stone-slate gables, dormers,
stone chimneys, grass bank, timber posts), `fells-*` (Langdale: rounded grassy fells with
crags at the top, stone bridge, walls), `promenade-*` (green cast-iron railing standards,
shingle beach), `victorian-*` (gritstone terraces, coping-stone walls, flagged pavement),
`tor-*` (stonework close-ups only: the silhouette is from the figures below).

## Zones (realm kinds, `regionOf`)

| kind | what | road | sides |
|---|---|---|---|
| `shore` | the transition: a dead-straight sea-wall road, promenade + railings + shingle on the sea side, a grass bank and the odd beach hut / shelter on the other | straight, ≥ 2.5 km between tunnels, no bridges, down by the water (dip) | VAL promenade 2.4–5.6 m, sea wall, shingle, sea · MTN grass bank |
| `boulevard` | Georgian/Victorian town: terraces 3–4 storeys behind railings, a wide flagged pavement with plane trees and black lamp columns; now and then a crescent bowing back | long straights, gentle R 160–380 | level both sides; kerb is the barrier |
| `cotswold` | stone village: detached cottages and short rows, steep stone-slate roofs, dry stone walls along the lane, green pasture, oaks | gentle R 120–320 | walls at the verge, fields behind |
| `moor` | the fell pass (touge): open moor, dry stone walls, field barns, crags; the fells rise close behind | twisty like the mountain road | walls at the verge, moor beyond |

## Landmarks (silhouettes from far)

- **The Tor** (the realm's Fuji): a lone steep conical hill rising out of flat levels, terraced
  flanks, a roofless square church tower on the top. Real reference: a 158 m tor with
  ~145 m prominence; tower three storeys. In game scaled up for the 4–6 km view: hill
  ~260 m over the sea, tower ~22 m (it must read as a nick on the summit from the road).
  Never named after the real place.
- **The fells**: rounded grassy domes with grey crags at the tops, 300–950 m (real Lake
  District fells 300–978 m), a long uneven skyline behind the moors; not sharp cones.
- In a boulevard: a crescent (terrace bowing away from the road), a church spire every
  600 m or so.

## Scale table (m)

| item | size |
|---|---|
| Georgian terrace house | bay 5.5–7 wide (3 windows), 10–12 deep, storeys 3.6 / 3.6 / 3.0 / 2.6 attic → eaves 12.8, parapet +1.0, mansard +2.4 |
| Victorian terrace house | 4.6–5.5 wide, 9 deep, 2 storeys × 2.9 + ground 3.0, ridge ~9.0, bay window 2.4 w × 0.8 proud |
| sash window | 1.0–1.15 w × 1.9 (ground/first) · 1.5 (second) · 1.1 (attic) |
| front door | 1.0 × 2.3, fanlight 0.5 over |
| chimney stack | 0.7 deep × 1.6–3 wide × 1.4 high, pots 0.25 Ø × 0.6 |
| area railings | 1.1 high, bars every 0.13, 1.2–2 m in front of the facade |
| lamp column (Victorian) | 4.5–5 high, base 0.35 Ø fluted, lantern 0.5 × 0.7 |
| plane tree | trunk 0.5 Ø, clear stem 3 m, crown 9–12 Ø, 16–20 high, every 12–16 m |
| pavement | 4–6 wide (boulevard), flags 0.6 × 0.9, kerb 0.12 (as built: `pavement.md`) |
| moor lay-by | 3.5 deep, on long moor straights, P board and bin, no bays (`lay-by.md`) |
| Cotswold cottage | 7–10 w × 5.5–6.5 d, walls 4.5–5.5, roof pitch 50–55°, dormer 1.2 w |
| dry stone wall | 1.2–1.4 high, 0.7–0.8 base, 0.5 top, coping stones on edge |
| field barn | 9 × 6, walls 4.5, roof 35° |
| sea-wall promenade | 3.5–6 wide, railing 1.1 (green cast-iron standards every 1.8 m, 2 rails), wall drop 2–3 m to shingle |
| beach hut | 1.8 w × 2.4 d × 2.6 ridge |
| promenade shelter | 6 × 3, cast-iron posts, hipped roof 3.4 high |

## Palette (sampled from the photos)

| what | hex |
|---|---|
| Bath stone lit / mid / shade | `#d8b77a` / `#c9a66b` / `#9c7f50` |
| render (stucco, Regency) | `#e9e2d0` |
| gritstone (northern) | `#7a7260` |
| Cotswold stone | `#bfa271` |
| Welsh slate roof | `#4a4d55` |
| stone-slate roof | `#7d7562` |
| chimney pots | `#c8693a` |
| sash frames / glazing | `#eeeae0` / `#2d3138` |
| doors | `#1f2a3a` navy, `#5a1f22` oxblood, `#22302a` dark green (not leafy: autumn shader) |
| railings, lamps | `#1c1e20` black; seaside `#2f6b5a` green |
| pasture / moor / heather / crags | `#6f9a45` / `#8a8150` / `#6b5a3e` / `#8b8579` |
| shingle | `#c7b89a` |
| flagstones | `#a7a196` |

## Ground surfaces

flagstone pavement (`prom`), pasture (`field`), moor grass + heather (`moor`), shingle
(`shingle`); crags reuse `rock`. Car-reachable: only the road (barriers at the kerb or wall).

## Clutter (within ~30 m of the road)

red pillar box, red phone box (boulevard, rare), fingerpost at junction-ish spots, benches on
the promenade, sheep (skip for now: animated), field gates in walls, milestones on the moor.

## Night

Lamp columns warm (gas-yellow `#ffd890`), terrace windows lit warm, promenade lamps in a
string along the sea. Nothing new lights by day.

## Not to include

Anything Japanese in this realm (sakura, cedars, bamboo, shrines, torii, vending machines,
kei trucks, Japanese signs, mizo gutters, white guardrail), a named real town or landmark,
modern glass blocks, red double-decker clichés everywhere, any game's specific assets.

## Where it touches the road

within 10 m: kerb, pavement, lamps, trees, railings, walls, the promenade · within 50 m:
facades, cottages, barns, field walls, beach huts · within 200 m+: crescents, spires, fells, the Tor.
