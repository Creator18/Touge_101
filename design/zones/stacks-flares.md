# Smoke stacks and flare towers (upgrade item 96)

Built 2026-12-28 (`src/world/works.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. First sizes are in `industry.md`.

## Built
Equal bands over the top half (red or slate), or three flues in a frame, or a plain pair; rails, pulsing red lamps; smoke in turning lumps that bends with one wind (a third have none); flares as a pipe in a lattice or guyed, the flame flickering in facets. Seen on seed 4 (m 994 to 2954) by day, at night and in snow. Frame 6.7/4.3/4.8 ms against 6.2/3.4/3.2, triangles 677k against 451k.

**Identity:** the tallest, thinnest things in the bay: a banded round shaft with a soft trail of steam, and a slim framed pipe with a restless flame.
**Not this:** a brick chimney, or a torch that burns at full size day and night.

## References (kept: `refs/stacks-flares/`, 4 pictures)
**Thin.** One Japanese road view of a stack at dusk; three French street views of refinery stacks. **No free photo of a burning flare or of a smoke plume near by was found**, so flame and plume are from memory. Aerial photos show only shadows.

| picture | what to take from it |
|---|---|
| `banded-stack-at-dusk` | **the driver's view, Japanese:** pale shaft, dark cap and dark bands high up, tapering, beside chequered gas holders |
| `striped-stacks` | a whole group: red and white in long bands, different heights, some all dark red |
| `slim-stacks` | one tall slim stack, red top, low mass at its foot |
| `stack-and-columns` | how a stack differs from columns: smooth, no platforms but one or two |

## What every real one does and ours doesn't (the brief)
1. **Bands from the top to about half height, or the full height, equal in length**; red at the top. Ours has two bands.
2. **Other schemes:** pale with dark blue or black bands, plain grey with a sooty lip, all white with strobe lights.
3. **Ring platforms** at two or three heights, a caged ladder up the whole shaft, thin rods at the tip.
4. **Stacks also come as three or four pipes in a lattice frame**, and as a cluster in one shell.
5. **A duct** enters near the foot from a building.
6. **The plume starts narrow, bends with the wind and fades.** All plumes lean the same way. Ours goes left or right by chance, with four equal lumps each time.
7. **Most are not smoking**, or only faintly.
8. **The flare is a thin pipe** with a frame or guy wires round it; its burner tip is small. **Mostly only a pilot flame**, 1 to 2 m; a big flame leans and tears.
9. **Night:** red lamps in pairs at top and middle, flame light on steam.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| stack | 50 to 200 m high | from memory | 45 to 70 |
| foot and top width | 5 to 10, 3 to 6 m | from memory | 4.8, 2.6 |
| marking | structures of 60 m and over; seven bands named as an example | aviation bureau, search summary | two bands |
| top band red | | from memory | yes |
| flare | 40 to 120 m, pipe 0.5 to 1 m | from memory | 40 to 55 |
| lattice width | 3 to 6 m at the foot | from memory | 4.4 |

## Colours
| part | hex as photographed |
|---|---|
| shaft at dusk | `#adb0a7`, bands `#596a6c` |
| French stacks far off | `#858799` and dull red `#6a5161` |

**To start from:** white `#e6e4dd`, red `#c4402f`, dark band `#33434f`, grey `#a3a6a5`, soot `#4b4a49`; ring platform `#7b8086`; lattice red `#b8463a` / white in bands; steam `#eef0ef`, under side `#c9d0d4`; flame `#ffb347` core `#fff0b8`, tip `#e8622a`.

## Joints
| where | what happens |
|---|---|
| shaft to ground | wide foot, door, duct |
| band to band | sharp edge, slightly dirty |
| lip | dark ring, rods |
| lattice to pipe | rings every 8 to 10 m |

## Kinds (`hash(ch('stackKind'), k, side, row)`)
Stack: round red-white 45 %, round pale with dark bands 20 %, three pipes in a frame 20 %, plain grey pair 15 %. Plume: none 45 %, thin 35 %, full 20 %. Flare: lattice 60 %, pipe with guy wires 40 %; flame small 75 %, large 25 %.

## Driver's view
12 to 45 m off the road the shaft's foot fills the side and its top is out of sight. **It counts from 100 to 1000 m:** 60 m is 390 px at 100 m and 39 px at 1 km, a band of 8 m 52 to 5 px. So: bands, plume and lamps first; ring platforms next; ladder last. A shaft needs 14 sides at most.

## Wet, snow, night, seasons
Cold weather: thicker, whiter steam: a cheap winter sign. Rain: plume low and flat. Night: lamps pulse slowly, flame lights its own top and the plume's underside. No green anywhere.

## How others simplify it
From memory: a plume of 6 to 10 faceted lumps, growing and paler, drifting slowly; a flame of two or three cones that swap or stretch.

## Today (world.js `stack`, `flare`)
**Works:** taper, red top, lamp, lattice, lit flame. **Wrong:** the brief. The plume and the flame stand still.

## Must not change
Boxes 6 x 6 and 5 x 5, H, `rr()` order, `windows` route. **The game's wind direction, if there is one, must rule all plumes** (check what the bamboo, flags and snow use).

## Build brief, large to small
1. Bands of equal length over the top half, seven when 60 m or more. 2. Kinds. 3. Plume of 8 lumps along a bent line in one wind direction, moving slowly in the shader or left out if that costs a new material. 4. Lip, two rings, ladder, foot duct. 5. Flare: central pipe, X-braced frame in red and white, small burner, guyed kind. 6. Flame of two shapes, flickering between them. 7. Lamps in pairs, pulsing.
Stack 450, plume 160, flare 500, far 60.

## Risks
Plume lumps with ink lines look like stones: **no outline on them**, or a pale one. See the outline items 122 to 127.

## Questions for the user
1. Moving plumes and flickering flames? (I advise yes, they are the only movement in the zone.) 2. Small flame mostly, big one rarely? (Yes.)

## Not found
Flame and plume photos; a Japanese flare. Sources: `refs/stacks-flares/credits.txt`; aviation marking rule (search summary only).
