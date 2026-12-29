# Concrete parapets (upgrade item 52)

Built 2026-12-28 (src/world/waterfall.js). Written 2026-12-28. The game was read, not run, for this sheet: look before building.

## Built
At the stream crossings. By the fall a solid wall in pours of 4 m with a leaning face, dark or mossy foot, tears from the top, patches and drain holes; on the sea side the old kind, upright bars between two beams, so the view shows through. Finished blocks with a plate at every end. The bridges have their own (bridge.js).

**Identity:** one smooth pale wall growing out of the road's edge, cut by a thin dark joint every few metres, with a dirty foot, dark tears down its face
from the top, squares of newer patching, and an end that is finished: thickened, sloped down, or met by the guardrail.
**Not this:** a row of clean cream bars with a brown lid.

Which ones: the two walls where a waterfall's stream passes under the road (`waterfall.js`). The bridges' own parapets belong to items 25 to 28 and
England's to `stone-bridge.md`; what is found here fits them too.

## References (refs/concrete-parapets/, authors, licences and links in credits.txt)
**Thin.** Three kept, all from the road, two of them on expressways. No free picture of a small stream crossing's parapet on a pass was found.

| file | shows |
|---|---|
| white-wall-patched-and-cracked | **the surface to build from**: painted wall, tan squares where paint and concrete came off, net of cracks, steel plates bolted on, a wide dark joint |
| plain-wall-with-steel-beam-on-top | long wall in cloud light: joints, stains, one tone; low wall with posts standing on it |
| sea-wall-behind-a-rail | a plain grey wall with a flat top running behind a pipe rail round a bend, by the sea |

**Seen, not kept** (its credit was lost, so it stays out): an expressway wall near Tokyo: a lower step at its foot, black scum along the step, rust runs from a steel
rail above, a green number plate and a small box bolted on.

## What every real one does and ours doesn't (the brief)
1. **It has joints**: dark lines every 4 m, wider ones every 8 m. Ours is made of 2 m pieces with none drawn.
2. **It is one block with a flat top**, edges cut by 2 to 3 cm. No separate brown lid, or only on old ones.
3. **It ends in something**: a block, a slope, or the guardrail's end bolted to its face. Ours just stops.
4. **It is dirty in a pattern**: black band at the foot, tears under every joint and post, moss on the shaded side.
5. **It lets water out**: a square hole at road level every few metres, a stain under it outside.
6. **It has a second life**: patches, bolted plates, a number, reflectors along it.
7. **Something says "bridge"**: a name plate set in the end block.

## Real sizes
| part | size | source |
|---|---|---|
| height, vehicle barrier | 0.6 to 1.0 m above the road | [MLIT 2004] |
| height where people could fall | 1.1 m | [MLIT 2004], [Chubu] |
| thickness at the top | 0.30 m usual, 0.25 allowed | [Chubu] |
| shrinkage joint | every 4 m, a cut line, sealed | [Chubu] |
| expansion joint | every 8 m or less, 10 mm wide | [Chubu] |
| old low kerb wall with a steel rail on it | kerb 0.25 to 0.4 high, 0.4 to 0.6 wide | [from memory] |
| end block | 0.4 to 0.5 square, 0.1 to 0.2 higher than the wall | [from memory] |
| drain hole | 0.10 to 0.15 | [from memory] |
| face | upright, or sloping by about 1 in 6 on the road side | [from memory] |

## Values and colours
| part | measured | to start from |
|---|---|---|
| wall, cloud light | `#7f8585`, `#838c8b`, `#6c766e` | `#b9b8b0` lit |
| bare patch | `#8a7e72` | `#b0a08a` |
| stain | `#353d35` | `#6f726a`, 0.1 to 0.2 m high at the foot |
| joint | | `#5b5c57` |
| moss | | `#6a7350`, shaded side only |

All greyer and cooler than the game's `#c9c5ba` with a `#aaa69b` lid.

## Joints
- **To the road:** asphalt runs to its foot; the gutter stops at it or passes through it; grit and leaves in the corner.
- **To the guardrail:** the beam's end overlaps the wall's face by 0.5 m and is bolted, or the rail stops 0.2 m short with a round end.
- **To the hill side:** the wall turns 45 degrees or dies into the rock.
- **To the culvert below:** the same concrete goes on down as the head wall. From outside it is one face.

## Kinds that differ in outline
solid wall; low wall with one steel pipe on short posts; wall with upright slots or square openings (older, 1930s to 50s) [from memory]; end blocks with a
small cap. The slotted one with fat end blocks is the prettiest and suits a pass.

## What the driver sees (1280x720, camera 2.2 m up)
- A wall 0.8 m high at 10 m is 52 px; from 2.2 m up you see its top, 0.3 m wide, as a pale ribbon: the top edge matters most.
- It passes in under a second at 80 km/h, 24 m of it. What stays is the two ends and the beat of the joints.

## Wear, weather, seasons, night
Wet, it goes two tones darker from the top down and dries last at the foot. Beside a waterfall it never dries: moss and black. Snow makes a round loaf
0.2 m high on the top. **Night:** a pale line in the headlamps; reflectors on it every 5 to 10 m.

## Prints, anime, games
Not checked. In stage games such a wall is usually the hard side of a corner, a different sound and a worse hit than the rail.

## What the game draws today (waterfall.js, `wall`)
| part | now | |
|---|---|---|
| waterfall side | 24 m long, 0.6 m high, 1.25 m from the lane | Height **allowed**, looks low |
| sea side | 14 m long, 0.75 m high, 1.1 m out; the guardrail leaves a gap for it | **Works** |
| body | 0.3 m thick, warm cream | Thickness **right**, colour too warm |
| lid | 0.42 x 0.10, browner | **Wrong** |
| joints, ends, drains, stains, name plate | none | **Missing** |
| below, outside | head wall 4.6 x 2.4 with a dark mouth | **Works**; not joined to the wall above |

**Must not change:** the two lines the walls stand on (the car's limit and the rail's gap depend on them), the view of the fall over the low wall.

## Build brief, large to small
1. One body, 0.28 m at the top, 0.34 at the foot, road face sloping; top edges cut. Sea side 0.80 high; fall side stay 0.6, so the pool shows.
2. End blocks 0.45 square, 0.15 higher, at all four ends; name plate on the first, the stream's name on the second.
3. Joint lines every 4 m: a real 2 cm gap, 3 cm deep, or a dark strip.
4. The guardrail's beam laps over the end block (item 43).
5. Stains in vertex colour: dark foot, tears under joints, moss beside the fall. Two or three patches.
6. Drain holes at the foot every 4 m, stain below them outside.
7. Two reflectors on each. About 150 triangles for each wall.

## Risks
- A thicker foot must not come nearer the lane than today.
- Two waterfalls seldom stand near each other, so cost does not matter; but the pattern should be shared with the girder bridge (item 26).
- Too much stain makes it look ruined: one third of the face clean.

## Ask the user first
1. Plain solid wall, or the old kind with upright slots and end blocks?
2. Name plate with the stream's name: English letters?
3. Does this item cover only the waterfall crossings, or also the bridge parapets when those are built?

## Not found, or thin
- Any free picture of a small stream crossing on a pass road; the old slotted kind; an end block and its plate; heights of the older ones.

## Written sources
- [MLIT 2004] Standard for installing barriers, 31 March 2004 (mlit.go.jp/road/sign/kijyun/pdf/20040331bougosaku.pdf).
- [Chubu] Chubu regional bureau, road design guide, chapter 5 bridges, pages 5-42 to 5-45.
