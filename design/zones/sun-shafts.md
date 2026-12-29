# Sun shafts through the canopy (upgrade item 42)

Built 2026-12-28 (`sunShaftMat` in world.js). Researched 2026-12-28. (Item 111, god rays over sky and sea, is a separate one; what bears on it is marked.)

## Built
- Families of 5 to 9 ribbons that lie along the sun as it stands now, each with the spot it lands on; bright toward the sun, faint across, nearly nothing from behind.
- Strongest on a misty morning and after rain; pale. Hidden while the sun is on the side without trees.
- Not built: the cedar curtain, motes. Dapples come from the trees' real shadows.

**Identity:** pale, soft-edged, parallel bars of lit mist, all at the sun's own slant, standing in front of dark trunks, each ending in a bright patch on the ground.
**Not this:** orange searchlights; cones; a fan spreading from a lamp in the trees; shafts on a clear dry noon; shafts against the sky; light with no patch where it lands.

## References (refs/sun-shafts/, titles, authors, licences and links in credits.txt)
Few open pictures exist, and I say so: 7 from the US National Park Service (public domain), 2 of a sunlit English path, 3 street views, 2 English pictures, and `bank/okutama-14`, `bank/magose-4` (looked at again). 16 looked at large, 11 kept. **None of a Japanese road with clear shafts from a car but okutama-14.**

| photo | take from it |
|---|---|
| smoke-shafts-roadside | **the one to build from.** Smoke by a road, 12:30, September: 12 or more bars at one slant, all parallel, each 0.3 to 1.5 m wide, **grey-white, not gold**, soft on both sides, seen only before dark trunks and ground, gone before the sky; dark bars between as strong as light ones; yellow patches on the grass at the road's edge |
| `bank/okutama-14` | **the road**: cedar walls, one great **blue** curtain of light down a gap, its foot a white-hot patch across the asphalt; red-brown trunks |
| haze-between-trunks | no bars at all: a pale glowing panel between black trunks, and one lit bush. The commonest kind |
| fog-radiating, steam-radiating | looking at the sun: rays fan out from it, dark rays as well as light; the trunk hides the sun itself |
| soft-glow-path | a veil over a path with two or three faint broad bands |
| mist-no-shafts | mist without direct sun: no shafts, only paler trunks behind |
| road-low-sun-gap, road-low-sun-windscreen | low sun beside a road in Iwate, clear air: **no shafts**, only glare and long shadows |
| road-shade-tunnel | under trees at Bath: dark road, bright holes at the end |
| painting-cloud-rays, print-cloud-rays | Constable: rays under a cloud as a broad flat veil with ruled streaks (for item 111) |

## What every real one does that ours doesn't (the brief)
1. **They need mist, smoke or dust.** Morning mist, after rain, an onsen's steam. Ours come only at golden hour in clear air: the hour real roads have none.
2. **They need a dark background.** Ours are drawn against anything.
3. **They are parallel and in families**: 3 to 12 from one gap in the crowns, unequal width, unequal gaps. Ours stand alone, one each 6 m or more.
4. **Pale, near the colour of the mist**, a touch warm at morning and evening, bluish in deep shade. Ours is `#b0702c`: copper.
5. **They start at a hole in the leaves.** Ours start in the air, up to 7 m up.
6. **They land.** Each has a bright patch on road, bank or trunk. Ours stop short of the ground and light nothing.
7. **Dark bars count too**: shadow of a trunk in lit mist.
8. **Looked along, they fan and brighten; looked across, they are thin and dim; from behind, almost nothing.** Ours are the same from every side.

## Real sizes
| thing | real | source |
|---|---|---|
| parallel | almost exactly; the fan is perspective, as with rails | Bad Astronomy; Atmospheric Optics |
| what shows them | dust, droplets, haze: enough, not too much | same |
| width | 0.3 to 1.5 m; trunks beside them for scale | by eye, smoke-shafts |
| blur at the edge | the sun is half a degree wide, so an edge blurs by 1/108 of the distance: 9 cm after 10 m, 19 cm after 20 m | worked out |
| so the narrowest that lasts | about 0.2 m at the road under a 20 m crown; finer holes make round dim spots | worked out |
| length | crown underside to ground: 8 to 20 m high; at 58 degrees of sun 1.2 times that, at 14 degrees 4 times | worked out |
| a patch stays | 4 to 6 minutes at most in a closed wood; 6 to 18 in a Japanese deciduous wood | Canham and others, 1990; Japanese study (search summaries) |
| light on the floor | these patches bring 37 to 68 % of it | Canham |
| brightness over the dark behind | in smoke: `#4b4c50` becomes `#6a686d`, a tenth to a fifth of the way to white | sampled |

## Colours (sampled light / middle / dark)
| what | light | middle | dark |
|---|---|---|---|
| shaft in smoke | `#828287` | `#6a686d` | `#4d4a4c` |
| dark bar between | `#7d7c82` | `#4b4c50` | `#333132` |
| fog, toward the sun | `#a0a19e` | `#787a79` | `#4e504f` |
| panel of haze between trunks | `#c1cdce` | `#b4c1c3` | `#98a9ab` |
| the trunks beside it | `#252f31` | `#121115` | `#100e12` |
| blue curtain, okutama-14 | `#fdfdfc` | `#5b90de` | `#3a65b8` |
| veil among leaves | `#aeb67e` | `#707a50` | `#4e5838` |
| sun patch on grass | `#a39d53` | on dark `#464a33` | `#2b2b27` |
| sun patch on leaves | `#c9ca74` | `#75824a` | `#313d2a` |
| sun patch on asphalt | `#ffffff` (blown out) | | |

**When:** best on autumn and spring mornings with mist; after rain; winter low sun with bare trees gives long thin ones; summer noon short and steep. SEASON_FRAG does not touch them: the shader is its own, colour set in code. In spring the leaves are thin and holes many; in autumn a shaft through red leaves is warmer.

## Joints
| where | what happens |
|---|---|
| shaft to crown | begins at the crown's underside, out of a bright gap; brightest just under it |
| shaft to ground | does not fade: it ends on a patch, an ellipse stretched along the light (at 14 degrees four times as long as wide) |
| shaft to trunk | trunk in front cuts it black; trunk within it gets a lit edge |
| shaft to guardrail | rail lights up where it crosses: a white dash |
| shaft to car | car body flashes as it passes through [from memory] |
| shaft to shaft | parallel, never crossing |
| shaft to mist | it is mist: fades where the mist does |

## Kinds (differ in outline)
1. **Family of bars** through broken crowns: broadleaf wood.
2. **Curtain**: one wide sheet down the slot over the road: cedar plantation. The sheet lies along the road.
3. **Panel**: glow between trunks, no bars: any deep wood.
4. **Fan**: toward the sun. lens.js already draws it on screen.
5. **Dapple alone**: patches on the road, no shafts, in clear air. By far the most common, and what "sun through trees" is on most drives.

## From the driver's seat
- A shaft 0.6 m wide is 13 px at 30 m, 8 at 50, 4 at 100. A family of 6 over 8 m at 50 m is 104 px: **that reads; single ones do not.**
- The car goes through a family in half a second. It must be seen 60 to 100 m ahead, before a dark bend.
- At 13 degrees a 30 m shaft rises only 6.7 m: it lies across the road like a barrier rather than falling on it. Real ones at that hour come in between trunks from the side.
- Dapples: patches of 0.3 to 1 m on a dark road pass in a stream and give more speed than anything else here.
- **Night:** headlights and lamps in mist make their own (lamp cones exist). Moon shafts: faint blue, rare. **Wet:** steam off a road after rain, with sun: the best moment there is. **Snow:** powder falling off a branch lights up in one [from memory].

## Prints, anime backgrounds, games
- **Constable and Lucas**: a veil first (one flat lighter shape), then a few ruled streaks in it, some darker than the veil. Two tones do it.
- Japanese prints show mist as flat bands and hardly ever rays [from memory].
- Anime backgrounds: 3 to 6 flat bars with one crisp and one soft side, pale yellow-green, a sprinkle of motes; light spots on the ground painted before anything else [from memory; no open source found].
- Games: either a blur outward from the sun (GPU Gems 3, chapter 13: lens.js is of this family) or thin cards with soft edges. NVIDIA notes that volume light has little contrast inside: flat is right.

## What the game draws today
`world.js`, about line 4297: every 6 m a chance of one cone of 10 sides (20 triangles), 0.45 to 1.35 m radius, up to 30 m long, along the sun, from the far half of the road up toward the sun's side, where that side is open wood. Shader: soft edges, fades at both ends, slow dust, gone from 90 to 280 m. `lens.js` adds rays round the sun on screen.
**Works:** true direction, soft edge, dust, the wood test, cheap, no ink. **Wrong:**
- **Hour:** `sunShafts` is the evening weight alone. Morning has the sun at 14 degrees over the mountain and the only daily mist, and no shafts.
- **Mist:** `climate.js` works out `mist` and `W.fog`; the shafts never ask.
- **Slant:** a chunk's shafts keep the sun's direction from when it was built. Chunks built in the afternoon (58 degrees) carry steep shafts into the evening (13), and shadows disagree.
- **Strength:** at its peak the red channel gains up to half of full white: several times the real gain, and orange.
- `lens.js` `rayColor` is the same gold at noon and at dawn (item 111).

## What must not change
- `rand()` in the loop: one to five draws, and none where the wood test fails. **The test itself uses noise only: keep it before the draws.** New shafts from `hash(ch('shaft'), ...)`; keep the old draws and throw them away.
- `renderOrder = 5`, `keepNormals`, additive, no depth write, no outline.
- Nothing in tunnels (`tunnelNear(i, 6)`), over cliffs, lay-bys, or in England unless item 41 brings woods.
- `lampConeMat` and the town cones share `beamMat`: change mode 0 only.

## Build brief, large to small
1. **When**: strength = sun above the horizon x (1 - cloud) x air, where air is 0.15 in clear weather, up to 1 with morning mist, fog thinning, or a wet road under sun. Morning, evening and, short and steep, day.
2. **Direction in the shader**: store foot, length and width; let the vertex shader lay each shaft along a `uSun` uniform. Mends the slant for good; hide it where the light would come from the wrong side.
3. **Families**: one gap every 40 to 90 m of wood, 4 to 9 flat ribbons turned to the camera (2 to 4 triangles each), 0.3 to 1.4 m wide, unequal spacing over 6 to 12 m, one in three a dark bar left out.
4. **Start** at the crown's underside (item 36 gives its height, 7 to 12 m).
5. **Patches**: an ellipse per ribbon on road and verge (`poolGeometry` exists), pale yellow, crisp cel edge. **Do these even in clear air, without the shafts.**
6. **Colour**: mix of fog colour and sun colour, at most a fifth toward white. Morning `#fff0dc`, evening `#ffd9a8`, deep cedar `#bcd2f4`.
7. **Angle**: two and a half times brighter looking toward the sun than across, a tenth from behind.
8. **Curtain** for cedar cuts, one in three such places, once a kilometre or less.
9. A few motes (points) in the nearest family.

**Budget:** 3 families a chunk, 6 ribbons and 6 patches each: about 80 triangles, one draw call. The cost is overdraw: at most two families on screen within 25 m.

**Order:** needs the real crowns of items 36 and 38 first. Patches alone could go in now.

## Risks
- Pale bars before a pale sky look like dirt on the glass: fade where the background is sky, or place only where wood stands behind.
- Additive light on snow or fog burns out: lower it by `snow` and by fog thickness.
- Flicker at the eye as the car passes: keep the fade at 0.4 to 2.5 m, make it 1 to 6.
- Painted patches must agree with real shadows, which reach only 34 m round the car: put patches where the road is shaded, or they double.
- A band of light and dark at speed can trouble people who are sensitive to flashing: keep patches irregular and low in contrast.

## Questions for the user
1. Shafts at misty morning and after rain as well as golden hour, and fainter at golden hour: agreed? (My advice: yes.)
2. Pale and quiet as in the photos, or anime strong? (Advice: pale by day; one strong curtain a drive as an event.)
3. Dapples on the road now, ahead of the trees?

## Not found
Open photos of shafts on Japanese roads; measured width or brightness of forest shafts; size of sun patches; anime background artists on light beams in an open source. The US highway agency's by-way photos ("sunlight filters through fall trees, speckling the road") could be read about but not seen: the picture files are gone.

## Sources
- [Atmospheric Optics: crepuscular rays](https://atoptics.co.uk/blog/crepuscular-rays/); pictures from [NPGallery](https://npgallery.nps.gov)
- Search summaries only: [Bad Astronomy](https://slate.com/technology/2006/08/crepuscular-rays.html); [Canham and others, light under canopies](https://repository.lsu.edu/biosci_pubs/3047); [sunflecks in a Japanese wood, source page of the search](https://link.springer.com/article/10.1007/BF02348525); [GPU Gems 3, chapter 13](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process); [NVIDIA VolumeLight](https://developer.download.nvidia.com/SDK/10.5/direct3d/Source/VolumeLight/doc/VolumeLight.pdf)
