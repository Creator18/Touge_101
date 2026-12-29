# Fishing boats and small boats (upgrade item 84)

Built 2026-12-28 (`src/world/harbour.js`, `src/world/ports.js`, world.js). Researched 2026-12-28. Boat lengths and basin layout are in `harbour.md`.

## Built
Hulls with a flared bow, sheer and a coloured stripe, wheelhouse with slanted windows, squid lamps, masts, net drums, names on the bow; in rows stern to the wall as well as alongside, tied with sagging ropes; open skiffs; more out in the basin. Seen on seed 5 (m 1480 to 3424) by day, at night and in snow; rain not looked at. The whole harbour: frame 8.1/5.9/6.6 ms against 6.5/5.1/5.6, triangles 1.48M against 1.23M.

**Identity:** white glass-fibre hull with a high sharp bow, low flat working deck, small cabin behind the middle, thin masts and a cluster of gear.
**Not this:** a western trawler (heavy, high wheelhouse forward, painted dark) or a yacht.

## References (kept: `refs/fishing-boats/`, 6 pictures)
**Thin.** No free close photo of a Japanese fishing boat was found. Four aerial photos (Yaizu, Ajiro) give plan shape, size, colour and how they lie; two French street views give only how masts and gear look from a quay. About a dozen pictures in a Kanazawa city archive (boats in a long row on a river) were looked at and not kept, because only its official download is licensed.

| picture | what to take from it |
|---|---|
| `boats-side-by-side` | white boats in one tight row, ends to the quay, gaps smaller than a boat's width |
| `boats-along-quay` | four to six tied together in a raft, single ones beside them |
| `inner-basin` | larger boats alongside, small ones end-on; decks pale blue-green, not grey |
| `big-offshore-boats` | long ships beside the market, crowded decks |
| `trawler-wheelhouse-mast` | mast with radar bar, domes, wires in every direction; red cabin top edge |
| `ferries-and-workboats` | green and white workboats: big windows, low sides |

## What every real one does and ours doesn't (the brief)
1. **The deck is pale blue-green**, close to white in sun. Ours is mid blue-grey.
2. **They lie in tight rows or rafts**, bow or stern to the wall, all pointing the same way. Ours lie apart, along the wall.
3. **The bow rises and flares**, the working deck is low, the stern cut square. Ours has the rise but a soft line.
4. **The cabin is stepped:** engine housing low, wheelhouse on it, windows leaning, roof wider than the walls, an awning on pipes behind.
5. **Wires.** Bow to mast to stern mast, sidelines: a triangle of thin lines above every boat.
6. **Gear by trade:** line hauler drum, net roller at the stern, rows of lamps, long bamboo-like poles.
7. **Hull markings:** name on the bow, registration in dark characters, a rubbing strake, dark red below the water, rust and weed at the waterline.
8. **Tyres and round floats hang along the side.**
9. **Small boats:** open, one flat seat box, outboard tilted up when moored, a blue sheet over some.

## Sizes
| thing | real | source | ours |
|---|---|---|---|
| boats in the rows | 12 to 14 m | measured on aerial photo | 9 to 16 |
| offshore boats at the market | 60 to 77 m | measured on aerial photo | none |
| raft | 4 to 6 boats | counted on aerial photo | none |
| gap in a row | 0.5 to 1.5 m | by eye on aerial photo | about a boat length |
| beam to length | 0.22 to 0.27 | by eye on aerial photo | 0.27 |
| cabin height above deck | 2 to 2.5 m | from memory | 2 |
| lamp | about 30 cm bulb, rows of 10 to 25 a side | from memory | row, fewer |

## Colours
| part | hex as photographed |
|---|---|
| hull and deck, large boats, from above | `#e7f1f0` `#b8c4c4` |
| shadow side | `#667982` |
| workboat | white `#dddfd9`, green `#486e51` |

**To start from:** hull `#f0f0ea`, `#e6ebea`; deck `#a9c6c8`, `#9fb9c4`, `#c4d2d0`; stripe blue `#2a5aa8`, red `#b8322b`, teal `#1f6f6a` (**replaces green `#2e7d5b`, which turns red-brown in autumn**), navy `#1d3b6e`; below water `#7a2f28`; cabin roof `#dfe3e2`; sheet `#3c74b0`; tyre `#232325`; float orange `#e0702c`.

## Joints
| where | what happens |
|---|---|
| hull to water | red-brown line, 15 to 25 cm showing, darker weed edge |
| hull to deck | raised edge 40 to 60 cm, pierced by drain slots |
| cabin to deck | on a low box, never straight on the deck |
| mast to cabin | in front of or on top of it, with a ladder and radar bar |
| boat to quay | ropes at both ends, tyres between |

## Kinds (`hash(ch('boatKind'), key)`)
General coastal boat 50 %, squid boat with lamps 20 %, net boat with roller and net heap 20 %, line boat with drum and poles 10 %. Small boats: open 60 %, small cabin 25 %, under a sheet 15 %. One offshore boat 45 to 60 m in one harbour out of three, at the market.

## Driver's view
At 40 to 45 m: 1 m is 15 px, a 13 m boat 190 px, a cabin 32 px, a window 10 px, a lamp 5 px, a wire about 1 px (draw 4 cm thick, near boats only). Pontoon boats at 50 to 75 m: 6 m is 50 to 75 px, shape and colour only. **Silhouette above the quay edge matters most: the hull is half hidden by the slab** (deck about 1.2 m below the kerb at low water).

## Wet, snow, night, seasons
Snow on cabin roofs and decks. Night: cabins dark, one deck lamp in ten; squid boats lit up only at sea: two or three white points on the horizon are the true picture (from memory). New Year: catch flags on all boats. Autumn effect: keep hulls clear of green.

## How others simplify it
From memory: three hull sizes, one cabin block with a window strip, two masts and a bundle of coloured blocks; rows make them look like many.

## Today (ports.js `fishingBoat`, `smallBoat`)
**Works:** lofted hull, stripe, mast, radar, stern sail, lamps, flags. **Wrong:** brief 1, 2, 4, 5 and 8; tug is a stretched fishing boat.

## Must not change
Planned boat positions and footprints, `r()` order, boats rest at `SEA`. Rows and rafts need a planner change: put them in as **new** items after the old ones, or in place of a planned boat within its own footprint.

## Build brief, large to small
1. Hull: sharper flare, square stern, raised edge, red line. 2. Deck tone and stepped cabin with wider roof and leaning windows. 3. Four trade kits. 4. Rows of five to eight small boats end-on. 5. Wires, tyres, floats. 6. Name and number strip (invented, Japanese, on the bow). 7. Own small tug: high bow, big round fender, tall house, two funnels.
Fishing boat 700, small boat 180, far version 150.

## Risks
Many boats in one chunk: count them. Wires flicker beyond 60 m.

## Questions for the user
1. Rows end-on instead of single boats alongside? (I advise yes; every aerial photo shows it.) 2. One large offshore boat sometimes? (Yes, at the market.)

## Not found
Close free photos of Japanese boats; measured drawings.
Sources: aerial photos (Geospatial Information Authority of Japan), street views (`refs/fishing-boats/credits.txt`), archive previews of Kanazawa City (looked at only).
