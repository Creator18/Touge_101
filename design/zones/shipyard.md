# Shipyard: goliath crane, hull on the berth, jib cranes, steel blocks (upgrade item 92)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Placing and first sizes are in `port.md`.

## Built
A goliath with two girders, one wide leg and one slim, the yard's name; a ship in five open sections with frames, primer patches and staging and a welding flash; jib cranes with lattice arms at their own angles; four shapes of block on stands; a ship fitting out in primer. Seen on seeds 21 and 57, by day and at night. Frame 7.7/4.3/4.9 ms against 6.5/3.5/3.4, triangles 626k against 432k.

**Identity:** a ship lying inside the land in pieces, rust-red and grey, with a giant bridge crane across it and thin jib cranes all round.
**Not this:** a finished ship on a slope, or a tidy factory.

## References (kept: `refs/shipyard/`, 8 pictures)
Good for layout and skyline: four Japanese aerial photos (Sakaide, Kure), three Japanese road views (Shimizu and a highway bridge), one French crane. Missing: a goliath from the ground, blocks from close by.

| picture | what to take from it |
|---|---|
| `goliaths-over-docks` | two orange-red cranes on one dock; twin girders; docks as long dark pits; halls in parallel rows |
| `ship-in-dock` | **best one:** a ship's red-brown inside, open from above, full of small gear; pale jib cranes on both sides |
| `dock-covered-blocks` | grey blocks under covers in rows like teeth, brown shed roofs, ships fitting out alongside |
| `halls-and-red-crane` | large dock with pale parts, a red crane, big brown hall roofs |
| `jib-cranes-over-street`, `jib-cranes-grey-sky` | **the driver's view:** five or six jib cranes at different angles over low roofs, light blue and red-white |
| `crawler-cranes`, `crawler-crane-by-hall` | lattice arms, red and white, thin against the sky |

## What every real one does and ours doesn't (the brief)
1. **Jib cranes are a family of 4 to 8**, all with the arm at a different angle. Ours has a pair by one ship.
2. **Arms are lattice**, light against the sky. Ours is a solid bar.
3. **The goliath has two girders** with trolleys on top and below, one stiff wide leg and one slim hinged leg. Ours is one box on two equal legs.
4. **The ship is in sections:** blocks with open ends that show floors and ribs, gaps between, staging and stairs along the side.
5. **Paint in patches:** rust-red primer, grey primer, welded seams bare, numbers chalked in white.
6. **Blocks wait everywhere** on low stands, curved ones too, many under sheets.
7. **A dock or side walls:** the ship stands lower than the ground, or between walls.
8. **Halls stand with their open end to the berth**, doors as high as the hall.
9. **Name in huge letters** on the girder. Invent ours.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| goliath span | about 125 to 150 m | measured on aerial photo | 62 |
| goliath, a large one | 95.5 m high, 185 m wide, 1200 t | maker's press note, search summary | 64 high |
| goliaths per dock | 2 | aerial photo | 1 |
| jib crane height with arm | 50 to 80 m | by eye | about 45 to 56 |
| block | 10 to 20 m each way, 3 to 8 high | by eye on aerial photo | in class |
| hall bay | 30 to 45 m wide, 100 to 250 long | by eye on aerial photo | 34 to 44 x 70 to 110 |

Ours is a middle-size yard; 62 x 64 m is honest for it.

## Colours
| part | hex as photographed |
|---|---|
| girder in sun | `#d0baaa` (washed out, reads orange-red) |
| ship inside | `#a69590` `#958079` |
| hall roofs | `#afb0a9` `#999e9b` |
| jib crane, blue | `#848e95` `#53616a` under grey sky |
| dock floor shade | `#3f494e` |

**To start from:** goliath `#d1603a` or pale blue `#7fa8c8`; jib arms `#c8452f` and `#ecebe5` in bands, or `#7fa8c8`; primer red `#8f4a38`, `#a05a44`; primer grey `#8b8f93`, `#747b80`; seams `#5a5048`; stands `#6a5a48`; staging `#a9adae`; halls `#8f9aa3`, roofs `#7a6257` (brown) and `#a4a8a6`. Reds hold in autumn (they are not green).

## Joints
| where | what happens |
|---|---|
| goliath leg to rail | wide foot beam, 16 to 32 wheels, yellow and black buffers |
| girder to stiff leg | wide shoulder; to slim leg a pin |
| block to block | gap of 0.5 to 1 m or a pale weld strip |
| hull to ground | rows of blocks 1.5 m high, dark below |
| jib crane to quay | portal of 10 to 12 m that trucks pass under |

## Kinds (`hash(ch('yardLook'), st)`)
Goliath orange-red 50 %, white with red stripe 25 %, pale blue 25 %. Ship state: bottom only 30 %, half built 45 %, closed with a house on it 25 %.

## Driver's view
The berth's middle is about 73 m from the road, the quay edge 120 m: 1 m is 9 px there. **The goliath leg nearest the road is about 40 m away: 64 m stands far above the screen's top**; the player drives past its foot. So the foot, wheels, stair and leg matter, and the girder from 300 m on (140 px high). Jib arms: 36 m is 200 px, bars 0.3 m 1.6 px: use 0.35 m.

## Wet, snow, night, seasons
Night: white work lamps on cranes and staging, blue-white welding flashes from inside the hull now and then (from memory): a small thing with a strong effect. Needs the lit list (`quay.md`). Snow on blocks and girder.

## How others simplify it
From memory: X-shaped lattice in few bars, hull with two or three open sections, repeated blocks.

## Today (ports.js `jibCrane`, `goliath`, `berthHull`, `steelblock` in `planYard`)
**Works:** the idea, placing, keel blocks, red primer. **Wrong:** the brief.

## Must not change
Berth box (span / 2 + 3 by BL / 2 + 6, `y1` 75), 5 x 5 m jib feet, `r()` order, rails. The jib arm swings over places outside its box: check against the ship's house.

## Build brief, large to small
1. Goliath: twin girders, one wide leg, one slim, feet with wheels, stair, trolleys, name. 2. Ship in three to five sections with open ends showing decks and ribs, primer patches, staging. 3. Lattice jib arms (four chords, X on two sides), three angles. 4. Two or three more jib cranes along the berth, as new items at the end of the plan. 5. Steel blocks: four shapes (flat, curved side, bottom with ribs, house block), stands, sheets. 6. Lamps, flash.
Goliath 900, ship 1800, jib 500, block 80 to 150.

## Risks
Lattice flickers far away: solid thin bar beyond 250 m. Large faces need patches or they look empty.

## Questions for the user
1. Welding flashes? (I advise yes.) 2. A second goliath? (No, room is short.)

## Not found
Ground photo of a goliath or of blocks. Sources: `refs/shipyard/credits.txt`; makers' notes (search summaries only).
