# Open-air bath and its steam (upgrade item 62)

Built 2026-12-28 (`src/world/house.js`, world.js). Researched 2026-12-28. The house: `tiled-house.md`; the terrace it stands on: `garden-wall.md`.

## Built
Green rock pool or plank tub under a roof, or a white-crusted pool; bamboo screen to the road, spout, buckets, lamp; soft faceted steam, more in winter and at night. Still a quarter of the houses.

**Identity:** milky green water filled to the very brim among dark wet rocks, a small roof over one end, a low warm lamp, and a thin breath of steam lying on it.
**Not this:** a grey slab in a ring of equal stones, puffing white balls.

## References (kept: `refs/open-air-bath/`)
About 20 hot-spring pictures looked at, nearly all from the Environment Ministry's plans.

| picture | what to take from it |
|---|---|
| `roofed-green` (Okuhida) | **the one to build from.** Opaque green water, black heavy roof on four posts over part of it, rust-red rock at the edge, slat fence behind, maples closing over |
| `river-rock` (Okuhida) | one boulder as big as the pool; the pool spills by a small fall into a white river |
| `milky-crust` (Shirahone) | pale blue-grey water dead level with its rim; the rim one rounded white mineral crust |
| `night-wood` | plank rim, two low lamps doubled in the water, pale screen behind lit from below |
| `log-roof` | rough log posts, open rafters, raised stone tub, slat fence, crazy paving |
| `beppu-steam` | steam at a distance: many thin white plumes leaning one way over the roofs |

## What every real one does and ours doesn't (the brief)
1. **Water is level with the rim** and spills over at one place, leaving a wet streak. Ours is a slab between rocks.
2. **Water has a colour**: milky green, milky blue, or clear and dark. Ours, `0x6f7d86`, is wet concrete.
3. **Rocks are unequal**: one or two big ones, many small, some half under water; flat ones where people step in. Ours are 12 equal lumps in an even ring.
4. **It is screened from the road** by slats, bamboo or rocks. Ours lies open to every passing car.
5. **Something roofs it**, at least a corner.
6. **Hot water runs in** from a wooden or bamboo spout above the surface.
7. **Steam is thin and low**, a sheet that slides off with the wind, stronger near the spout. Ours are ten solid-edged balls rising 3.6 m.
8. **Mineral stain**: white or rust where it overflows.

## Sizes
| thing | real | ours |
|---|---|---|
| pool | 2 to 4 m across for a house or small inn (by eye) | 2.4 x 3.2: right |
| rim above the washing floor | about 0.3 m (a prefecture's rule, search summary) | rocks 0.35 to 0.5 |
| depth | about 0.6 (from memory); one deep one 1.25 | not seen |
| roof | posts 2.2 to 2.4, eave out 0.6 (by eye) | none |
| screen | 1.8 high (by eye) | none |
| spout | falls 0.2 to 0.4 above the water: it must enter above the surface (health rule, search summary) | none |

## Colours
| part | hex |
|---|---|
| green water, open | `#65756b` `#5a6c60` `#4d6156` |
| green water, lit under leaves | `#a5cbd6` `#6d9d9d` `#6e8847` |
| milky blue | `#7d9097` `#71848b` |
| mineral crust | `#aebecb` `#8d989a` |
| river rock | `#cdc0ad` `#9e9683` `#736d6d` |
| lamp-lit screen | `#b7a889` `#6a6b4b` `#665730` |

**To start from:** green pool `#7fa596`, blue pool `#93b0b6`, wet rock `#4a4845`, dry rock `#8c8579`, rust `#8a5236`.

## Joints
Pool terrace joins the house base with stepping stones from the veranda; planted rocks and ferns at its outer edge; its wall is rough stone like the garden's, wet below the overflow; the overflow runs to the gutter or down the bank.

## Kinds (`hash(ch('bathKind'), Math.round(h.i))`)
1. **Rock pool with half roof**, green. 2. **Plank tub under a full roof**, clear and dark. 3. **White-crusted pool**, milky blue, no roof. A distant sign of all: a plume over the trees.

## Driver's view
At 15 to 25 m, from 2.2 m up, a terrace higher than the road hides the water: **the driver sees roof, screen, rock tops, steam and lamp**, not the pool. Where the house is below the road, the pool shows as a pale green eye. So put effort in this order: steam, roof and screen, lamp, water, rocks. A plume 3 m high is 32 px at 60 m.

## Weather, night
Cold air makes steam: summer noon little, winter and night two or three times as much, rain some. Snow: caps on rocks with bare wet rims, roof white, water unchanged: the best scene of all. Night: one low lamp, its streak in the water, steam lit from inside.

## How others simplify it
No game example was studied. For us: steam as four to six long flat-shaded wisps with soft alpha and no outline, water one flat tone plus one lighter sheet near the spout.

## Today (world.js, inside `house(h)`)
On a quarter of plots, by `hash`. Terrace box 3.8 x 4.8, water box, rocks, ten-ball steam (`steamGeo`, moved each frame, still beyond 160 m). **Works:** the idea, siting, terrace that never lets the hill cut the pool, steam's cost. **Wrong:** the brief.

## Must not change
The `hash(ch('onsen'), ...) < 0.25` choice, also used by the slope trees' clear space (4.5 m). The rocks and steam seeds draw from `hr()` **before** the kura and cherry tree: keep the same number of draws, or make them and throw them away. The house's `kuraSide`.

## Build brief
1. Water sheet 0.02 under a continuous rim; irregular 10-sided outline. 2. Rim of 14 to 18 rocks, sizes 0.2 to 0.9, two big; flat entry stone; overflow notch and stain. 3. Roof on four log posts over a third; slat screen on the road side with a gap. 4. Spout, two buckets, stool. 5. Steam: wisps 1.5 to 2.5 m long, 0.4 wide, drifting along the wind, fading in 1.5 m; amount from cold, night and wet. 6. Lamp using the present lantern glow. 7. Ferns and one maple (from item 36).
About 1500 triangles.

## Risks
See-through wisps sort badly against rain, petals and glass: draw after solids, no depth writing, few of them. Water and terrace flush: sink the terrace top 0.3 under the water. Outline pass must skip steam (it does now). Overdraw when parked close: cap at six wisps.

## Questions for the user
1. People in the bath: none, I suggest. 2. Green as the usual colour, milky blue as the rare one? 3. A quarter of houses is many: fewer but better?

## Not found
A small private house bath in a free photo; measured drawings; steam colour at night.
Sources: Environment Ministry hot-spring plans [Okuhida](https://www.env.go.jp/nature/onsen/area/pdf/hoyo_082.pdf), [Shirahone](https://www.env.go.jp/nature/onsen/area/pdf/hoyo_069.pdf), [Beppu](https://www.env.go.jp/nature/onsen/area/pdf/hoyo_073.pdf), [papers](https://www.env.go.jp/content/900509169.pdf).
