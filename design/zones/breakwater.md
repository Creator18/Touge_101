# Breakwater, tetrapods, harbour lights (upgrade item 85)

Built 2026-12-28 (`src/world/harbour.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Distances and lengths are in `harbour.md`.

## Built
Four legged blocks heaped over a dark core with a walkway, a red tower right of the entrance and a white one left, each blinking. Seen on seed 5 (m 1480 to 3424) by day, at night and in snow; rain not looked at. The whole harbour: frame 8.1/5.9/6.6 ms against 6.5/5.1/5.6, triangles 1.48M against 1.23M.

**Identity:** a long straight concrete wall with a heap of grey four-legged blocks along its sea side and a small painted tower at its end.
**Not this:** a rock bank (that is the older kind) and not one neat row of blocks.

## References (kept: `refs/breakwater/`, 5 pictures)
All are Japanese aerial photos. **No free photo from the ground of tetrapods or of a harbour light was found**; the faces of blocks and the tower's details rest on `harbour.md`, the coast guard's list and memory.

| picture | what to take from it |
|---|---|
| `tetrapod-belt-close` | best one: belt many blocks deep, every angle, black gaps, pale tops, feet washed white |
| `breakwater-and-tetrapods` | the wall bends; the belt gets wider at the bend and end |
| `harbour-and-outer-walls` | inside bare and straight, outside armoured |
| `small-harbour-breakwater` | short wall growing out of rocks, surf on the outside only |
| `long-breakwater-open-sea` | big outer wall: thin pale line, white water all along one side |

## What every real one does and ours doesn't (the brief)
1. **The belt is deep:** four to ten blocks across, two or three layers high. Ours is two rows.
2. **Blocks lock into each other**, and gaps are black. Ours stand separately in a line, on a visible mound.
3. **Pale on top, dark below:** dry light grey, wet dark brown-grey, then white water. Ours is one tone.
4. **Legs taper** and join in a swollen middle.
5. **Only the sea side has them**, plus the head, where they wrap round.
6. **White water** along the outside; the inside is calm.
7. **The wall is made of long blocks** with joints every 5 to 15 m, a step up on the sea side, stains running down.
8. **Fishermen's traces:** a ladder, a gate, a warning board at the land end.
9. **Other shapes exist**, but one breakwater uses one shape.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| belt width | 12 to 28 m | measured on aerial photo | about 5 m |
| block across | about 3 m | measured on aerial photo | 3.5 |
| block classes | 18 sizes, 0.5 to 80 t | search summary | about 25 t by its size (from memory) |
| wall top, big port | about 15 m | measured on aerial photo | 6.2 m |
| harbour light tower | 3 to 12 m | coast guard light list, read directly | 8 |
| light above the sea | 11 to 23 m | same | about 12.7 |
| tower diameter | 1.5 to 3 m | from memory | 2.1 to 2.6 |

**The lights:** coming in from the sea, **green light on a white tower to the left, red light on a red tower to the right** (coast guard, read directly). By the planner's axes ours comes out right: the main wall (red) lies on the right for a boat coming in. Check once in the game. One tower in the list is white with one red band.

## Colours
| part | hex as photographed |
|---|---|
| blocks, sunlit tops | `#a9ac9f` |
| belt, middle | `#5d6a61` |
| gaps | `#313d34` |
| wall top | `#81887e` |
| sea outside | `#3f535b`, inside `#28574d` |

**To start from:** block tops `#aaa79d`, `#9e9b92`, sides `#837f77`, feet `#55514b`, core under them `#2f3030`; wall `#b3ada1`, parapet `#a59f94`; foam `#e8efee`; tower red `#c23a2c`, white `#ecebe4`; lamp glass `#a8c0c8`. Nothing changes in autumn.

## Joints
| where | what happens |
|---|---|
| blocks to wall | top layer reaches the parapet's foot or 1 m below its top |
| blocks to sea | no mound showing; a ragged foam line between the legs |
| wall to land | widens into the quay, gate or chain |
| tower to wall | square foot room with a door, two or three steps |

## Kinds (`hash(ch('bwKind'), st)`)
Tetrapods 70 %, bare wall with a low rock foot 20 % (inner arms), rock heap 10 %. Tower: straight round 60 %, tapered with a skirt 25 %, short square 15 %.

## Driver's view
95 to 125 m out: 1 m is 5 to 7 px. **A block is 18 to 24 px: its legs can be read, its facets cannot.** The parapet hides most of the belt from the road, because the blocks are on the far side: what is seen is tops poking over it, the head, and the bend. So put detail at the head and ends, and use a cheap row elsewhere. The tower is 80 px high and the most important single thing.

## Wet, snow, night, seasons
Storm or rain: more foam. Snow: on the wall top and upper legs. **Night: the lights blink**, slow and out of step, green and red, seen from far; needs the lit list described in `quay.md`.

## How others simplify it
From memory: one block model turned many ways, packed closely over a dark core; nobody models the hidden layers.

## Today (ports.js `tetrapod`, `breakwater`, `lighthouse`)
**Works:** the four-legged shape, wall with parapet, tower with gallery, right colours of towers. **Wrong:** brief 1, 2, 3, 6 and unlit lights.

## Must not change
Wall positions, `hw` 10 in the planner (**a belt may reach 10 m from the wall's centre line without touching the plan**), sea height, light ends.

## Build brief, large to small
1. Dark core slope from wall to sea. 2. Blocks at 1.7 m spacing in three rows and two layers, positions jittered, turned freely, tapered six-sided legs, coloured by height. 3. Head and bend: five rows. 4. Foam strip outside. 5. Wall joints every 10 m, step, stains. 6. Tower: skirted foot, door, two windows, gallery rail, lamp. 7. Lights that blink. 8. Gate and board at the land end.
Block 48 triangles; about 550 blocks on 350 m is 26 000: too many. **Full blocks only within 25 m of the head and the bend, else one visible row of tops: about 9000.** One instanced mesh would be better: see items 112 to 121.

## Risks
Triangle count; outlines turning the belt solid black at distance (try a thinner line there).

## Questions for the user
1. Blinking lights? (I advise yes.) 2. May the belt widen to 7 m? (Yes.)

## Not found
Ground photos; official drawings of the blocks.
Sources: coast guard light list (four pages read directly), breakwater note of an international port association (search summary), aerial photos (`refs/breakwater/credits.txt`).
