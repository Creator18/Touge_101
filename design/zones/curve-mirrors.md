# Curve mirrors (upgrade item 47)

Built 2026-12-28 (src/world/roadside.js, placed in world.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
A domed face with an orange rim and peak on an orange post, the post straight or stepped; it shows sky, dark trees and a grey curve of road. It looks half way between the car and what it shows; two on one post where the bend turns more than about 110 degrees; a CAUTION plate under about half.

**Identity:** an orange pole at the outside of a blind bend, bent where it dodges the rail, with one or two round mirrors near its top. Each
mirror has an orange back and a short orange peak, a face that is a small bright picture of sky and dark trees, and a white name strip below.
**Not this:** a pale blue-grey plate, all one tone, facing straight down the road.

## References (refs/curve-mirrors/, authors, licences and links in credits.txt)
**Thin.** About 820 street frames were gone through (550 earlier, 270 new from Izu and Hakone, searched for orange by a small script and then by
eye). They held **one** good pair of mirrors. Two more came from a photographer's free pictures. Three mirrors in all; none on a cliff side, none at night.

| file | shows |
|---|---|
| two-mirrors-on-an-orange-post | **the one to build from**: Izu, evening, seen from the car. Where it stands, how tall it is beside a house and a light pole |
| two-mirrors-close | the same, cropped: post runs on above the mirrors; one mirror seen edge on, one full; pole bent sideways round the rail end; white name strip |
| red-and-white-rim-on-a-pole | the other kind: strapped to a utility pole, rim in red and white blocks, a street and a second mirror reflected in it; red peak on the one side-on |
| orange-hood-in-the-vines | orange rim and deep peak from below, face blank with sky, vines growing over the edge |

## What every real one does and ours doesn't (the brief)
1. **The face shows something.** Top half pale sky, bottom half dark trees with a grey curve of road in it. That dark-and-light split is what says "mirror".
2. **There is a peak over the top half**, orange, standing out 0.1 to 0.15 m [by eye]. Ours has none.
3. **It is turned to the bend**, about halfway between the two arms of the road. Ours faces straight along the road at its own place.
4. **Often two**, one for each way, on one post, in a V.
5. **The post goes on past the mirror**, and it bends to clear the rail.
6. **A plate hangs under it**, white, upright or flat: "caution", or the owner's name.
7. **The face bulges** a little: a disc with a shallow dome, not a flat plate.
8. **They are old**: orange gone pink-brown, face dull at the edge, vines.

## Real sizes
| part | size | source |
|---|---|---|
| round mirror | 0.60, 0.80 or 1.00 m across; bulge radius 2.2, 3.0, 3.6 m | [Nogata] |
| so the dome stands out | about 2 cm on 0.60, 2.7 cm on 0.80 | [worked out] |
| post for one 0.60 / 0.80 / 1.00 | 76, 76, 89 mm thick; 3.6, 4.0, 4.4 m long in all | [Nogata] |
| post for two | 76, 89, 102 mm; 4.0, 4.4, 4.8 m long | [Nogata] |
| in the ground | 0.6 to 1.0 m [from memory], so the mirror's middle is about 2.8 to 3.2 m up | [worked out] |
| bent post | sold as such ("curved post"), beside the straight one | [Nogata] |
| post finish | zinc, then baked powder paint | [Nogata] |
| face | stainless steel or acrylic | [Nogata], [maker, summary] |
| peak | polycarbonate, orange | [maker, summary] |
| caution plate | 0.18 x 0.60 m, on two bands | [Nogata region works list, summary] |

The three mirrors in the pictures look like 0.80 m [by eye, against the pole and the house].

## Values and colours
| part | measured | to start from |
|---|---|---|
| orange post, old, evening | `#763b2b`, `#a35a49`, `#b86f5e` | `#d9662b` new, `#b9674c` old |
| orange rim, shade | `#5b1106` | `#b34a1c` |
| red of the other kind, sun | `#ea3f51`, shade `#ce1c2a` | `#c8303a` with `#e9e4dc` blocks |
| face, top half | sky, a little greyer than the real one | `#c6d6de` |
| face, lower half | almost black: `#030806` | `#2c3a30`, road strip `#7b7f7e` |
| name strip | | `#dfe2dc` |

## Joints
- **Ground:** round concrete block level with the soil; the post just goes in. Weeds hide it.
- **On a retaining wall or kerb top:** set in a drilled hole in the concrete, or a bolted plate.
- **On a utility pole:** two steel bands and a short arm. Good for villages: it saves a post.
- **Mirror to post:** a short arm behind the disc, 0.15 to 0.25 m, so the disc stands clear of the post.

## Kinds that differ in outline
| kind | where [my suggestion] |
|---|---|
| one round, orange, own post | mountain bends |
| two round in a V, own post | hairpins; where a side road or a lay-by meets the road |
| red-and-white rim, strapped to a utility pole | villages and towns |
| square mirror | not seen; exists [from memory] |

## What the driver sees (1280x720, camera 2.2 m up)
- A 0.80 m mirror is 13 px at 40 m, 26 at 20, 52 at 10. The split between sky and trees reads from about 35 m.
- The post in orange, 3 m tall and 0.09 wide, is 49 x 1.5 px at 40 m: the thin orange line is seen before the disc.
- You look slightly up at it, so the disc stands half against the trees, half against the sky.

## Wear, weather, seasons, night
- Orange fades towards pink; a white scratch where a car touched it. Vines in summer.
- Rain beads and mist dull the face; snow sits on the peak only, never on the face.
- **Night:** dead black, then a flash of white when an oncoming car is round the bend. That flash is the best thing a mirror can do in a racing game.

## Prints, anime, games
None in the prints. In *Initial D* mirrors stand at the pass's bends and drivers read headlamps in them [from memory, not checked today].

## What the game draws today (world.js, near `GEO.mirrorDisc`)
| part | now | |
|---|---|---|
| where | tightest bends only (radius under 26 m), outside, 0.6 m off, kept apart from poles by `postSpot` | **Works** |
| post | 0.05 radius, 2.9 m, orange `#f07a1a`, straight | **Works**; colour too new, no bend |
| disc | 0.84 m orange back, 0.72 m flat face, 12 sides, middle at 3.1 m | Size **right**; flat face **wrong** |
| face | one pale blue tone with a faint glow, day and night | **Wrong** |
| peak, plate, second mirror | none | **Missing** |
| turn | faces along the road at its own place | **Wrong** |

**Must not change:** `postSpot`, which bends have one, Japan only.

## Build brief, large to small
1. Face as a small drawn picture on a shallow dome (12 sides, one ring, 24 triangles): sky, tree line, grey bend. Two or three pictures; the season's
   own greens. No real reflection: one extra view of the scene for a 26 px disc is not worth it.
2. Turn it to the middle of the bend: halfway between the direction to a car 30 m before and one 30 m after.
3. Peak: 5 flat pieces round the top half, 0.12 m deep. Rim 4 cm wide.
4. Post to 3.6 m, passing the disc; one in three bent by 0.25 m to clear the rail.
5. White plate 0.18 x 0.60 on two bands, half of them; writing as dark strokes only, or English.
6. A second disc on hairpins.
7. Night: face near black; it lights up when a car comes from the other side within about 80 m. Traffic already knows where cars are.
8. Three ages of orange by hash. About 90 triangles in all.

## Risks
- **Glow without a car behind it** would lie to the driver. Tie it to a real car or leave it out.
- **Mirrored picture:** the drawn bend must curve the right way for the side it stands on.
- **Clash** with chevrons (item 46) and street lights at the same bend: go through `postSpot`.

## Ask the user first
1. Should the mirror flash when a car is really coming round the bend at night?
2. Two mirrors at hairpins?
3. Clean new orange, or mostly faded ones?

## Not found, or thin
- A mirror on a cliff side or a retaining wall, at night, in snow, or a clear view of the back and its arm.
- The national guide for road mirrors is a printed book; only one city's works sheet was read for sizes. Height above the road is worked out, not quoted.

## Written sources
- [Nogata] Nogata City, works specification for road mirrors, July 2025 (city.nogata.fukuoka.jp, koutuuanzensisetu2.pdf): mirror, bulge, posts.
- [maker, summary] A mirror maker's parts list seen in a search summary (jp.misumi-ec.com): polycarbonate peak, orange. Not opened.
- Fukuyama City, rules for placing curve mirrors, 2020: where they go; no sizes.
