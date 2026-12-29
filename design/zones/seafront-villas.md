# Seafront villas (upgrade item 100)

Built 2026-12-28 (`src/world/english.js`, `src/world/england.js`, world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
Pastel fronts with round bows or long balconies, front steps, a rare corner turret. Seen on seed 7 by day, at night, in winter and autumn. Town frame 5.1/5.0/5.4 ms against 6.0/4.4/4.9, triangles 1056k against 735k; village 6.6/4.2/4.7 against 7.0/3.8/4.1.

**Identity:** a tall painted row that **leans out to look at the sea**: round bows running up the front, big windows, white iron or white trim, every house another pale colour, dormers
and stacks along the top.
**Not this:** the inland town house in white paint; square boxes for bows; black railings and no terrace.

## References (refs/seafront-villas/, authors, licences and links in credits.txt)
About 20 useful frames of Weymouth, Scarborough and Llandudno, plus Cheltenham and Leamington for stucco, out of about 120 opened. **Fair:** two free pictures of bows; the best row (Weymouth's
Esplanade, 2021) forbids commercial use and is described. **Thin:** no close view of an iron veranda with a tent roof.

| file | shows |
|---|---|
| round-bows-in-a-row | **the one to build from**: round stone bows up three floors, one a house, stepping down a hill, each with its own cornice |
| two-bow-windows-close | two bows on the first floor only: three windows round the curve, white cornice, a curved white apron below |

Looked at, not kept: Weymouth's red brick row (shallow bows over two floors painted white and blue, small dormers behind the parapet, stack on every party wall, arched door up
steps between bows); the same town from the pier: pale yellow, blue, pink, white, cream and one red house in a row, all four storeys, one church spire behind; Llandudno's cream front with a glazed
lounge across the ground floor.

## What every real one does and ours doesn't (the brief)
1. **Bows are round**, or slanted in Victorian ones, and shallow. Ours is a flat box 0.9 deep, 0.7 of the house wide.
2. **Windows go round the bow**: three to a floor. In ours the box **buries the house's own windows,
   door and balconettes**: it stands 0.9 out, they stand 0.1 to 0.5 out, so a bowed house should show a blank front with slivers at its edges (worked out from the code, not seen: look first).
3. **Every house has one** in most rows, or none. Ours: every second.
4. **Colour changes by the house**, always pale. Ours is one cream for 24 m.
5. **Ground floor is a show**: glazed porch, awning, steps between small gardens. Ours repeats the town's.
6. **Iron is pale by the sea**: white, sea green or sky blue, on balconies at the first floor. Ours is black.
7. **The roof is busy**: a dormer or two a house, stacks, one turret with a pointed or domed cap on a corner hotel.

## Real sizes
| part | size (m) | source |
|---|---|---|
| house | 5.5 to 7 wide, four floors and attic | [by eye against doors] |
| bow | 2.6 to 3.2 wide, 0.7 to 0.9 out, over two, three or all floors | [by eye] |
| bow window | three sashes 0.75 to 0.9 wide round the curve, 1.8 to 2.2 high | [by eye] |
| band between bow floors | 0.6 to 0.9, painted or plain | [by eye] |
| balcony | 0.8 to 1.0 deep, rail 1.0 | [by eye, Cheltenham] |
| tent roof over it | curved, 0.6 high, striped in some | [from memory] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| Scarborough stone bow | `#84837f` (shade) | `#b3a07c` |
| stucco | | `#e9e2d0`, `#efe9dc`, `#e4dccb` (as now) |
| new pale fronts | | cream yellow `#ead9a0`, sky `#b9cfdb`, rose `#e3c0b6`, grey green `#c6d1bf`, white `#f1eee6` |
| trim | | `#f5f1e6` |
| iron | | white `#ece9e0` or `SEA_IRON` `#2f6b5a` |

## Joints
- **Bow to ground:** stands on its own curved plinth; or stops at the first floor on a white curved apron, with the door beneath.
- **Bow to roof:** ends at the main cornice, which bends round it; a flat lead top behind.
- **House to pavement:** 3 to 5 steps, a low wall and a strip of garden or paving; no sunken yard needed.
- **Back:** cut into the bank here; the end walls must meet the slope (already so).

## Kinds that differ in outline
1. Round full-height bows. 2. Bows on two middle floors. 3. Flat front with one long iron balcony. 4. Corner hotel with a turret and a flagpole: one per run at most.

## What the driver sees (1280x720, camera 2.2 m up)
- On the right side only (inland): front 20.8 m from the seat, 31 px a metre at the nearest. Mostly seen at 40 to 150 m along the long straight: 16 to 4 px.
- At 60 m the row is about 190 px high: **bows make a ripple of light and shade**, dormers and stacks a comb against the hill. Panes do not show; colours do.
- A bow of six facets is enough: 3 m across is 48 px at 40 m, 8 px a facet.
- With fog or dusk the row is the only thing on that side: it carries the lit windows.

## Wear, weather, seasons, night
Rust runs under iron, green streaks at gutters, flaking on the weather side. Palms in tubs (seen at Weymouth). Night: four windows in ten lit, warm.

## Prints, anime, games
Not looked for in this round.

## What the game draws today (src/world/england.js, `building`, type villa)
| part | now | |
|---|---|---|
| mass | front 18.5 m from the road's middle, 12 deep, eaves 14.1, one storey more than the town's | **Keep** |
| bow | box 0.7 of the house, 0.9 out, no windows of its own | **Wrong, a bug** |
| colour | three creams, one a site | Wrong: vary by house |
| railings, balconettes | black, as in town | Wrong |
| parapet, mansard, stacks | as in town | Works |
| garden | none; bank and floor at the front | Thin |

**Must not change:** site boxes, floor at the front's level with the back dug in, shared party walls, `rand()` order, lit windows, the free view from the road to the sea on the other side.

## Build brief, large to small
1. **Round bow:** a half drum of six facets, 3.0 wide, 0.85 out, plinth to cornice; three windows a floor cut round it; band between floors; cornice bent round. Two kinds: full height, or first and second floor with an apron.
2. **A bow on every house** of a bowed terrace, none on a balcony terrace; choice held for the whole run (five cells) so a terrace is one design.
3. **Colour by house** from five pale tones, neighbours never the same.
4. **Pale iron:** long balcony at first floor on balcony terraces, with a thin curved roof on one in two.
5. **Ground floor:** arched door, steps, low white wall with a gap at each door; a tub or two.
6. **Dormers** two a house with round heads on some.
7. One corner turret per run, only at a terrace's free end.

## Risks
- Item 98 and this share one block of code. Build 98 first, then split the villa's front, or the change goes in twice.
- Pastel must stay under the sky's brightness, or the row burns out at noon.
- A bow reaches 0.9 m past the front: the planner keeps 1.8 m, so it fits.

## Ask the user first
1. Pastel by house or all cream? **Recommended: pastel by house**, as at Weymouth.
2. A hotel turret at row ends? **Recommended: yes, rare.** No name on it.
3. Shops or cafes at street level? **Recommended: no**; awnings in plain colours at most.

## Not found, or thin
No free picture of a veranda with a tent roof, nor of a pastel row close up. No written sizes: all by eye.

## Written sources
None beyond `england.md`.
