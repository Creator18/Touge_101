# Victorian terrace, bay windows, front gardens (upgrade item 99)

Built 2026-12-28 (`src/world/english.js`, `src/world/england.js`, world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Two-floor bays, a gable on about 40 % of rows, patterned brick, clipped hedges and low walls in front. Seen on seed 7 by day, at night, in winter and autumn. Town frame 5.1/5.0/5.4 ms against 6.0/4.4/4.9, triangles 1056k against 735k; village 6.6/4.2/4.7 against 7.0/3.8/4.1.

**Identity:** a **saw edge**. House after house pushes out a bay with slanted sides, and often a steep little gable above it, so the row reads as bay, gap, bay, gap; stone round every
opening against red brick; a front garden no deeper than a car is wide, behind a low wall.
**Not this:** square boxes on a flat wall; one long railing with nothing behind it.

## References (refs/victorian-terrace/, authors, licences and links in credits.txt)
About 30 useful frames of Banbury, Chester, Birmingham and northern towns (many captions name no town), out of about 110 opened. **Good** for bays, gables, colours;
**thin** for tiled paths, gates and what grows in the garden, which are only seen past cars or hedges.

| file | shows |
|---|---|
| stone-bays-and-hedge | **the one to build from**: two-storey stone bays with slanted sides, chequered brick panels between the floors, brick eaves, a clipped hedge |
| row-of-steep-gables | red brick, one steep gable a house with carved white or black boards, a spike on each, stacks between |
| stone-bays-up-two-floors | northern gritstone: every house with a two-storey bay and its own flat parapet, garden wall in front |
| painted-row-low-walls | small painted houses, pastel, a low rendered wall each, tiny glazed porches |

## What every real one does and ours doesn't (the brief)
1. **Bays have slanted sides**: one wide window in front, a narrow one on each slant. Ours is a square box with glass on the front only.
2. **The bay is stone**, or stone-framed, with a thick band between floors. Ours is brick with one white board.
3. **The bay's roof leans back to the wall**: a slate hip or a flat top with a small cornice. Ours is a loose ridge across it, like a hat.
4. **Many rows have a gable over each bay** with deep boards and a spike.
5. **Eaves are worked**: brick teeth, small brackets, a coloured band.
6. **Doors sit back** in a dark porch 0.6 to 1 m deep, two side by side in many rows (houses mirrored in pairs).
7. **Every garden is its own**: a gate, a path, a wall end; hedge, shrubs or paving, never two alike.
8. **Colour changes at the party wall**: one house painted white or blue in a red row.

## Real sizes
| part | size (m) | source |
|---|---|---|
| house | 4.6 to 5.5 wide, 9 deep, ridge about 9 | [england.md] |
| bay | 2.4 wide at the wall, 1.4 to 1.5 in front, 0.8 out, sides at 45 to 60 degrees | [england.md for 2.4 and 0.8; rest worked out from the Banbury bays] |
| bay windows | front 0.95 x 1.7, side 0.5 x 1.7; one pane over one, or two over two | [by eye] |
| gable on the front | 2.5 to 3 wide, 55 to 60 degrees | [by eye, the gable row] |
| garden | 1.5 to 3 deep | [by eye] |
| front wall | 0.5 to 0.9 with a stone cap; railings or hedge above | [by eye] |
| path | 1.0 to 1.2 wide | [from memory] |
| stack | on the party wall, 1.6 to 2 over the ridge, two rows of pots | [by eye] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| soft orange brick, sun | `#a5724f` | `#a05c40` |
| hard red brick | `#8a443c` | `#8e4a36` |
| stone bay | about `#c2ad84` [by eye] | `#cdb88f` |
| gritstone front, sooty | | `#6d6250`, lighter `#857c69` |
| slate | | `#4a4d55` |
| boards | white or black | `#eeeae0` or `#22242a` |
| path tiles | red and black, or cream and black [from memory] | `#8a4a3c` with `#2b2b2e` |

## Joints
- **Bay to ground:** it goes straight down on its own stone base, garden earth round it; never hanging.
- **Bay to wall:** the slant meets the brick with no gap; the band between floors runs on round it.
- **Wall to pavement:** the low wall stands at the very back of the flags, no verge; the gate post is 0.1 to 0.2 taller than the wall.
- **Path to door:** level with the pavement at the gate, one or two steps at the door.
- **House to house:** a black pipe at each party wall, the stack above it.

## Kinds that differ in outline
1. Flat row, bays only (Banbury). 2. Row with a steep gable a house (row-of-steep-gables). 3. Stone, bays to the eaves with their own parapets (stone-bays-up-two-floors). 4. Flat row without bays, doors on the pavement,
round-headed doors: the poor street (Chester).

## What the driver sees (1280x720, camera 2.2 m up)
- Front 12.5 m from the seat on the left, 17 m on the right; the garden wall about 9.8 m. At 25 m, 26 px a metre: a bay is 62 px wide, its slanted side about 20 px, clearly lighter or darker than the front.
- **Slanted sides catch the light** when seen along the road: each bay shows a bright side and a dark side. A square box shows one flat end. This is the gain of the whole item.
- Hedges and wall fill the bottom 20 to 25 px; front doors are half hidden.
- Gables and stacks make the skyline: at 60 m a gable is 28 px wide.

## Wear, weather, seasons, night
Soot on stone in the north, white salts and repointed patches in brick. Hedge green all year; a rose or buddleia at a few in summer; bare sticks in winter. Snow on wall cap, bay roof and gable. Night: the
bay glows as three panes; coloured glass over the door.

## Prints, anime, games
Not looked for in this round.

## What the game draws today (src/world/england.js, `building`, type victorian)
| part | now | |
|---|---|---|
| mass | front 14.7 m from the road's middle, 9 deep, eaves 6.45, ridge 9.65 | **Keep** |
| bay | box 2.4 x 5.6 x 0.85, one 1.6 m window a floor in front | **Wrong** (its own comment says "canted") |
| bay roof | ridge prism 2.6 x 0.9 x 0.6 across it | Wrong |
| door | flush, white box over it, flat hood | Wrong: no porch |
| roof | plain gable, stacks on party walls, two pots | Works; needs gables on some terraces |
| trim | white band at the eaves, strips at the ends | Works; add lintels |
| front wall | 0.6 brick, one rail, bars every 0.5, unbroken | **Wrong**: no gate |
| garden | bare ground, 2.7 m | **Wrong** |
| colour | one brick or paint per 24 m site | Works; vary by house |

**Must not change:** site boxes, 2.8 m kept in front, shared party walls, `rand()` order (a hash per house for new choices), lit windows through `windows`, anchors, two or three pots a stack.

## Build brief, large to small
1. **Bay as a five-sided prism** with three faces, on a stone base, stone corner posts, sills and heads in one tone; three windows a floor; slate hip leaning to the wall or a low parapet. One kind a terrace.
2. **Gable terraces:** on two terraces in five a steep gable over each bay, boards 0.2 deep and 0.12 proud, spike 0.5.
3. **Garden plots:** a wall between houses, gate gap 1.0 with two posts, path to the door, and by hash: clipped hedge (`grove.hedge`), two or three shrubs, gravel with a pot, or grass.
4. **Doors in pairs**, set back in a dark opening with an arch or flat head, small coloured pane over.
5. Lintels and sills in stone; a line of brick teeth under the eaves; band of darker brick at first floor.
6. One house in five painted.

## Risks
- The hedge from `trees.js` is leafy green and turns with the seasons; privet is evergreen. Ask for its evergreen material or keep it dark.
- Gables add valleys: build them as closed prisms pushed into the main roof, as the dormers do.
- Red brick beside red cars: keep brick duller than any car paint.

## Ask the user first
1. Gables on all, some or no terraces? **Recommended: some.**
2. A poor street with doors on the pavement as a fourth kind? **Recommended: not now.**
3. House colours: only brick and cream, or the pastel row too? **Recommended: pastel only by the sea** (item 100).

## Not found, or thin
No written figure for a bay, a garden's depth or a tiled path: one search gave none. Sizes are by eye and marked. No free picture of a tiled path was found.

## Written sources
None beyond `england.md`; everything else is read from the pictures.
