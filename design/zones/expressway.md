# Expressway overhead: deck, piers, barriers, route board (upgrade item 76)

Built 2026-12-28 (`src/world/city.js`, world.js). Researched 2026-12-28. The winding ramp: `spiral-ramp.md`. Bridges on the road we drive: `girder-bridge.md`.

## Built
Pale barrier over deep coloured steel with stiffeners and brackets, ribs beneath, posts and panels, round piers with stepped heads, stains and stripes, lamps, fence and parked cars below. Route number is now the invented 101. The deck still stops 80 m out on the sea side, closed off.

**Identity:** a heavy dark lid across the sky with a thin pale edge; underneath, a rib cage of steel and one huge concrete T; stains, pipes, orange light.
**Not this:** a clean grey plank on square posts.

## References (kept: `refs/expressway/`)
About 50 useful driver's pictures from Tokyo, Yokohama, Nagoya, Kobe (Panoramax, CC BY-SA 4.0).

| picture | what to take from it |
|---|---|
| `green-girders` | **the one to build from.** Green plate girder with upright stiffeners every 1 to 2 m, brackets carrying the deck's edge, pale concrete barrier on top, pipe along the side; the pier a square post widening to a blocky head, rust streaks from its corners |
| `pale-edge-green-steel` | the same from farther: **pale band above, green band in shadow below**, wall panels on thin posts, lamps standing up behind |
| `frames-over-crossing` | square portal frames straddling the street, ramps crossing at two levels, rusty cross-bracing underneath |
| `underside-close` | close-set steel ribs, all one brown-grey |
| `night-orange-piers` | night: only the pier heads and the road are lit, orange; the barrier a thin pale-green line; deck black |
| `two-decks` | upper deck on brackets from a side wall, tall noise wall leaning in, traffic cones and a crash cushion below |
| `deck-beside-street` | the deck running along the street for a long way, not across it |
| `round-view-between-decks` | a car's view between two decks with trees |
| `under-crossing-deck` | **a railway deck**, not a road: kept for its underside only |

## What every real one does and ours doesn't (the brief)
1. **Two-tone side**: pale barrier, dark or coloured steel under it set back 1 to 2 m, so a deep shadow line. Ours has a thin blue-grey strip and the deck's face flush.
2. **The girder is deep**: 1.5 to 2.5 m. Ours 0.75.
3. **Steel has a rhythm**: stiffeners, brackets, cross frames.
4. **Piers are shaped**: round or chamfered post, head flaring out, bearings and a gap between head and girder. Ours a square block and a flat plank.
5. **Water leaves marks**: dark tongues under each joint, rust at bearings, a pipe down each pier with a kink at the top.
6. **Joints**: at each pier the barrier is cut, a dark line down the side.
7. **It often runs alongside**, with the pier row in the middle of the road below. Ours only crosses.
8. **Below it**: fence, parked cars, weeds, a planted strip, "low headroom" plates.

## Sizes
| thing | real | how known | ours |
|---|---|---|---|
| clear height over a road | at least 4.5; plans allow 4.7 to 5.0 | read directly, Saitama design guide | 6.85 at the girders: right, roomy |
| lane | 3.25; four-lane deck 16.5 wide | read directly, ministry papers on two Tokyo routes | deck 9 wide, no lanes drawn: right for a two-lane one |
| girder depth | about 1/17 to 1/25 of the span | from memory | 0.75 for a 16.5 m span: slender |
| span | 30 to 40 usual | from memory; share of steel about 77 % of 11,900 spans (search summary) | 16.5 over the street, then 22 |
| barrier | 0.9 to 1.1 | by eye | 0.9 |
| noise wall | 2 to 5 above it, posts 2.0 apart | posts: a design example in a search summary; height by eye | 1.5, posts 10 apart |
| pier post | 2 to 3 wide | by eye | 1.6 x 1.9 |

## Colours (sampled light / middle / dark, dull day)
| part | hex |
|---|---|
| green steel | `#488c7f` `#0a5f4c` `#001410` |
| pier concrete | `#949087` `#676559` `#4b473b` |
| portal frame, painted | `#93958a` `#85857d` `#7a7a72` |
| underside | `#4a413c` `#382d2b` `#2e201d` |
| old barrier | `#726c60` `#625f58`, rust `#857868` |
| night: pier, road, line of barrier | `#7c5c35`, `#4c3f2e`, `#4c5751` |
| lamp | `#e2a761` |

**To start from:** steel by city, one of green `#3f7f70`, blue-grey `#5c7a8a` (today's), dull red `#7a4a40`, cream `#b0aa98`; barrier `#b9b6ae`; underside `#4a4642`; stains `#5f5a50`.

## How it meets the ground
Post goes into the walk or a kerbed island 0.2 m high, with a collar of dirt, yellow-and-black stripes to 1.5 m where cars pass, a crash cushion or posts in front. A low fence round leftover ground.

## Driver's view
Seen from 400 m as a dark bar across the road, 1 m = 1.6 px: the deck and wall (4 m) 6 px; at 100 m 26 px; then in the last 40 m the underside fills the top of the picture for under two seconds at 80 km/h. So: **side view as two bands with a rhythm; underside with ribs; pier heads.** The camera passes below with 4 m to spare.

## Night, seasons, weather
Night: the side nearly vanishes; route board, lamps above, orange or white lights under the deck on pier heads, moving car lights behind the panels (a cheap moving glow). Rain: dry road strip below with sharp wet edges, drips at joints: very real and cheap where the wet shader allows it. Snow: same, a clear strip. Spring: weeds and ivy on a pier.

## The route board
Green board with white letters is right for Japan. Ours is on the deck's side across the street, 6 x 2.25 m, with route "K7" and "Coast Route". **"K7" is the form Tokyo-area routes really use** and may be a real one there: use an invented number (for example "C9" only after a check). Real decks seen from a street seldom carry their own direction boards on the side; more often a plain bridge name or a height plate. Keep it as a game sign if the user likes it.

## Today (`world.js`, `overpassAt` and the deck block in the chunk builder)
Crosses at 30 % of plot borders on straights in modern cities. Deck underside at 7.6 m, 9 m wide, 80 m each way in 10 m pieces; three girders; barriers; pale blue panels 1.5 high; lamps every 20 m; T piers at 8.25, 28, 50, 72 m; drain pipe; two boards. **Works:** height, pieces that follow the land, panels, T shape, lamps, empty plots beside. **Wrong:** the brief. No traffic on it, no sound.

## Must not change
`overpassAt` (hash only), the 9 m clearing width used by `underDeck`, where ramps start (deck height `DY` 7.6, `oLo`, `oHi`), piers never within 1.5 m of the road's edge. No random draws in this block today: keep it so.

## Build brief
1. Side: barrier, deck lip, then main girder 1.5 deep set in 1.2 m, stiffeners each 1.6 m, brackets each 3.2 (clear height becomes about 6.1: still well over 5). 2. Underside: cross frames each 5 m, long ribs as a two-tone stripe. 3. Piers: 8-sided post 2 m, head in three steps, bearings, pipe with bends. 4. Panels in 2 m bays with real posts; some clear, some ribbed grey. 5. Joints and stains at piers. 6. Steel colour by city. 7. Foot: island, stripes, fence, a few parked cars or bicycles. 8. Night: lights under the deck, glow of passing cars. 9. Later, as its own decision: a stretch where the deck runs above and beside the street.
About 2500 to 3500 triangles a crossing.

## Risks
Ribs and stiffeners make shimmer and black ink: no ink on them, and a plain stripe past 80 m. Deck shadow is large: check it does not pop with the shadow box. Deeper girders must not cut the camera when the player jumps or in replays. Stripe colours must not look like race markers.

## Questions for the user
1. A stretch with the expressway running alongside or overhead for a few hundred metres: wanted later? 2. Moving traffic lights on it at night? 3. Keep the green board, with an invented number?

## Not found, and thin places
Standard spans, girder depths and noise-wall heights were not reached in an official paper. No snow picture.
Sources: [Saitama design guide](https://www.pref.saitama.lg.jp/documents/51755/r3tebiki_02_part2-1.pdf) and [ministry papers on ageing routes](https://www.mlit.go.jp/common/001044539.pdf) (read directly); [span counts](https://jpci.or.jp/eeee/v57/570608.pdf) and [post spacing example](https://www.forum8.co.jp/product/uc1/douro/output/syaon-SAMPLE4.pdf) (search summaries).
