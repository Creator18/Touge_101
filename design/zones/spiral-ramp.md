# Expressway spiral ramp (upgrade item 77)

Built 2026-12-28 (`src/world/city.js`, world.js). Researched 2026-12-28. Deck, steel, barriers and piers: `expressway.md`. **Photos were thin: about 15 useful, and not one free picture of a full spiral.**

## Built
One curved skin that leans in, slim round piers, arrows, lamps, trees in the middle in place of the tower; it now comes down to the ground between low walls, behind a gate. Not looked at from the street at its foot.

**Identity:** a ribbon of road curling down on itself: a smooth pale edge line seen twice, one above the other, with a dark gap between.
**Not this:** a stack of flat grey slabs round an office block.

## References (kept: `refs/spiral-ramp/`)
| picture | what to take from it |
|---|---|
| `stacked-curves` (Yokohama) | **the one to build from.** Curving decks at three heights, slim round piers, side as one clean band getting thinner with distance, light fence on the barrier, green bank under them |
| `curve-chevrons` | on the ramp: outer wall with big red-on-white arrows, a yellow curve plate, double broken guide lines, road leaning into the bend |
| `curve-between-buildings` | how tight it passes walls: a building 2 m from the barrier |
| `ramp-top` | the top at dusk: arrows along the barrier, tall thin fence, empty sky |
| `round-view-curve` | round picture under a curving deck: box girder with rounded underside |
| `decks-over-parking` | the straight decks beside it, on tall wall piers, cars parked below |

**In words only** (pictures not free to keep): Ohashi junction, Tokyo, in the civil engineers' society's magazine: from the air an oval concrete drum the size of a stadium, roofed, tower blocks round it; from the street a blank curved concrete wall with a band and small slots. Kawazu loop, Izu: an open double coil on tall piers in a valley, the postcard kind; **read about, not seen.**

## What every real one does and ours doesn't (the brief)
1. **The road leans inward** (5 to 10 %). Ours is level across.
2. **Edge and underside are one curved skin**, a box with a sloping or rounded belly, not a slab with parts.
3. **The outer barrier is higher** and carries arrows; the inner is low.
4. **Few, slender, round piers** on the middle line. Ours: a slab 1.6 x 3.2 every 14 m.
5. **It joins the street properly**: last 30 to 60 m run straight out, flat, between low walls, with a gate or toll booth and signs. Ours stops (below).
6. **The middle is empty or green**: grass, a pond, a depot, car park. Ours has an office tower of 9 to 16 floors.

## Sizes
| | drop | turns | plan | slope | how known |
|---|---|---|---|---|---|
| Ohashi junction | about 70 m | 2 | about 400 m round each turn (as a circle, radius about 64) | at most 7 %; leaning 5 to 10 %; two lanes; 40 km/h | read directly, civil engineers' magazine |
| Kawazu loop | 45 m | 2 | 80 m across; 1064 m long in all | about 4 % (45 over 1064, worked out) | search summary |
| **ours** | 7.2 m | 1.25 | 44 m across at the middle of the deck | 4.2 % (worked out from the code) | code |

Radius 22 m is tighter than either: fair for a 20 to 30 km/h street ramp, not for an expressway. Clear height between our turns: about 4.7 m, just enough.

## Colours
Deck side in light `#8ba0a5` `#859a9f`, in shade `#696a64` `#282b22`; panel at dusk `#655a60` `#4c5a5b`; arrow red `#580a17` in dusk (day: `#c0302c`, by eye); road on the ramp often red-brown `#524944`; steel post `#81969b`. **To start from:** side `#a9aeac`, belly `#5d605e`, barrier `#b9b6ae`, arrows `#b3322e` on `#d9d8d2`.

## How it meets the ground
Piers straight into grass or gravel; ring of fence; low shrubs. At the foot: earth or concrete side walls closing under the deck once it is under 2.5 m high (nobody can walk there), then kerbs, then the street's own asphalt.

## Driver's view
Centre 62 to 102 m to the side of the road, ahead by one radius: seen past the last street building for one or two seconds, and through the gap of the crossing. The upper turn, 9 m to its barrier, at 80 m: 70 px high. What reads: **the curved pale line, the second line below it, daylight between, a few slim legs.** From above (replays, maps) the coil.

## Night, seasons, weather
Night: a string of lamps winding down, arrows lit by passing cars. Rain: water runs to the inner edge; dark streaks inside. Snow: white top edge drawn like a pencil line. Ivy on the lower wall in summer.

## Today (`world.js`, `helixAt` and "the winding ramps off its ends")
On 70 % of the expressway's ends where the land is flat: 120 straight pieces, barriers and blue fascia, a pier slab every tenth piece, then a 6 m stub, and a tower 14 x 14 m in the eye. No panels, lamps or arrows. **Works:** fine enough to look round, passes under itself cleanly, the deck really joins it. **Wrong:** the brief. **The foot:** from the code, the road surface at the end is about 1.5 m above street height and the stub ends there, joined to nothing. Not looked at in the game.

## Must not change
`helixAt`'s tests and hashes (distance 40, 52, 64 or 80; turn; clear of the street), `HR` 22 and the `HR + 4.5` clear ring used by `underDeck`, `DY`. The tower's own generator (`hlxB`) is separate: it may be removed safely.

## Build brief
1. One lofted ribbon: cross-section of 8 points (barrier out, deck, barrier in, belly) swept in 72 steps: smoother and about 1200 triangles. 2. Lean 5 %, eased in and out. 3. Round piers, 9 or 10, with small heads. 4. Bring the end down to street height and run it out 20 to 25 m between closing walls, **if the clear ground allows; otherwise end behind a wall and gate**. 5. Middle: grass, trees, a pond or small car park; the tower goes, or stands beside. 6. Arrows on the outer barrier, lamps every 20 m, light fence. 7. Steel or concrete colour as the deck's.

## Risks
A leaning deck must still meet the level straight deck without a step. Run-out may leave the flat ground tested today: needs its own test, by hash only. Belly and lower road close together: no shared planes. Arrows look like track signs: keep them on the ramp.

## Questions for the user
1. Tower in the middle: replace by green or parking? 2. Should the player ever be able to drive up it? (Everything here assumes not.) 3. A bigger coil (radius 30 or more) in fewer places?

## Not found
A free picture of a whole spiral, near or far; a drawing with radius, lean and pier spacing for a small street ramp. Three searches.
Sources: [civil engineers' magazine on Ohashi, 2010](https://www.jsce.or.jp/journal/student/nihonichi/201004.pdf) (read directly); [Kawazu loop](https://tabi-mag.jp/loopbridge01/) (search summary).
