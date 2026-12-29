# Pontoon, gangway, slipway (upgrade item 86)

Built 2026-12-28 (`src/world/harbour.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Placing is in `harbour.md`.

## Built
Floats, deck planks, piles with caps, a sloping gangway; slipways with rails and boats on cradles. Seen on seed 5 (m 1480 to 3424) by day, at night and in snow; rain not looked at. The whole harbour: frame 8.1/5.9/6.6 ms against 6.5/5.1/5.6, triangles 1.48M against 1.23M.

**Identity:** a floating strip low on the water held by tall posts, a hinged bridge down to it, and beside it a ramp that runs on under the water.
**Not this:** a wooden pier on stilts, nor a marina with white fingers.

## References (kept: `refs/pontoon/`, 5 pictures)
**Thin:** three Japanese aerial photos, too coarse for details, and two French street views. No ground photo of a Japanese pontoon or slipway was found; parts marked "from memory" are just that.

| picture | what to take from it |
|---|---|
| `quay-steps-nets-and-barge` | a barge-like float tied to the quay, small boats end-on along the same wall |
| `small-harbour-jetties` | short fixed jetties straight out from the wall, a boat each side |
| `ramps-and-floating-pens` | village shore: small gaps in the wall every few houses, floats moored off |
| `moored-small-boats` | small boats on buoys, a red dinghy pulled to the edge, cars parked right above |
| `boats-on-stands` | hauled-out boats on trestles and props on gravel, masts and fence behind |

## What every real one does and ours doesn't (the brief)
1. **The float is in sections** of about 10 m, with a dark gap and a slight step between. Ours is one 34 m plank.
2. **Low:** 40 to 60 cm above the water, with a dark wet side and black rubber along the edge.
3. **Posts are tall**, going well above the deck so that it can rise with the tide, held by rings, with white caps. Ours are short stubs.
4. **The gangway has rails and a truss side**, hinged on the quay, on rollers below. Ours is a bare plank: **the main fault**.
5. **Life on it:** cleats, a water box, a ring buoy, a lamp post.
6. **The slipway is ribbed**, pale at the top, green-black and slick below, with a stop kerb on each side.
7. **A winch or capstan at the head** and a wire down the middle, with two rails or round timbers across.
8. **Hauled boats stand on props**, leaning a little, one with its bottom freshly painted.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| float section | 2 to 3 m wide, 10 to 12 long | from memory | 3 x 34 |
| height over water | 0.4 to 0.6 m | from memory | 0.65 |
| guide posts | 3 to 5 m over water, every 10 to 12 m | from memory | 1.4 m, every 6 m |
| gangway | 1 to 1.5 m wide, 8 to 15 long, rails 1.1 | from memory | 1.4 wide, about 3.7 long, no rails |
| slope of gangway | up to about 1 in 4 | from memory | steeper than 1 in 2 |
| slipway | 5 to 15 m wide, 1 in 6 to 1 in 10 | from memory | 8 m, about 1 in 4 |
| jetties | 15 to 40 m long, 2 to 4 wide | by eye on aerial photo | none |

The present gangway drops about 1.9 m over 3.7 m. Making it longer means the float starts further out: 8 m instead of 3.

## Colours
Concrete tones as in `quay.md` (`#b1aaa1`, `#a9a299`). Water by a small harbour `#6b7b80`, from above `#647a86`.
**To start from:** float deck `#b4b0a6`, `#a8a59c`; side `#6d6b66`; rubber `#232325`; posts `#8b9298` with cap `#e8e8e2`; gangway aluminium `#b3bbc0`, tread `#7f878c`; ramp dry `#aaa499`, wet `#5c5a53`, weed `#3b4747` (leans to blue so it does not turn orange); timbers `#6a5a48`; bottom paint red `#8c3a30`, blue `#2f5f8f`.

## Joints
| where | what happens |
|---|---|
| gangway to quay | hinge plate over the kerb gap, rail posts 1.1 m |
| gangway to float | rollers on a steel plate, 10 cm step |
| float to post | square ring on the edge |
| ramp to quay | side walls grow as the ramp falls; a chain across at the top |
| ramp to water | no edge: it goes under, a foam line and colour change |

## Kinds (`hash(ch('floatKind'), st)`)
Float with posts 70 %, fixed jetty on round piles 30 %. Ramp: ribbed concrete 70 %, with rails and cradle 30 %.

## Driver's view
The float starts about 43 m from the road and ends about 77 m: 1 m is 15 to 8 px. From 2.2 m up on a road only a little above the quay, **the deck is nearly edge-on**: posts, rails, lamp and boats are what is seen. Rail tubes 5 cm are under 1 px: use 8 cm. The ramp is seen as a notch in the quay with boats beside it.

## Wet, snow, night, seasons
Snow on the deck between the boats, not on the ramp's wet part. Night: one or two lamps on the float with their light on the water, if the lit list exists (`quay.md`).

## How others simplify it
From memory: a few flat boxes, tall posts and a railed bridge; tilting each section by a degree makes it float.

## Today (ports.js, inside `planHarbour`; `ramp`)
**Works:** place, boats either side, ramp with hauled boats. **Wrong:** the brief.

## Must not change
Footprint `hw` 1.6 and length 34 + 3, cuts for the gangway and ramp, order of `r()`, boat positions (they follow `out` = 6 + k x 4.6 from the quay).

## Build brief, large to small
1. Three sections of about 10 m from 8 m out, tilted a hair differently. 2. Railed truss gangway 7.5 m long. 3. Eight tall posts with caps and rings. 4. Rubber edge, cleats, lamp, ring buoy. 5. Ramp in three tones, kerbs, grooves as colour steps, chain, winch. 6. Props and timbers under hauled boats.
Pontoon 600, ramp 250.

## Risks
Boats nearest the quay (k = 0 at 6 m) would lie beside the gangway and not the float: skip them or tie them to the quay. The gangway needs a wider cut in the kerb.

## Questions for the user
None needed. My choice: pontoon as above, jetty as second kind.

## Not found
Any ground photo of the Japanese kind; a source with sizes.
Sources: aerial photos and street views (`refs/pontoon/credits.txt`).
