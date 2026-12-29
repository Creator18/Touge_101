# The concrete lattice on a cut slope (norimen-waku, upgrade item 2)

**Identity:** one job of work holding one stretch of cut hillside: a sprayed grid of beams that follows
the ground, closed by a border beam, standing on a low wall, with the wood closing in round it.
**Not this:** a few sticks laid on a cliff; bars ending in the air; a rectangle; a patch 10 m long.

## References (refs/lattice/, titles and links in credits.txt, 2026-12-27)
About 500 thumbnails of Japanese mountain routes, tunnel mouths, dams and landslide works were looked
through; these 18 show the work itself, or the walls and cuts it goes with.

| file | what it shows | take from it |
|---|---|---|
| ret-39 | Okayama route 300, new | **the outline**: cut corners, border beam all round; dark soil bays; a bolt plate on the crossings |
| nori-7 (link only: its licence is non-commercial) | a whole crag being covered | rows and columns bend with the rock; mortar bays |
| mit-2 | landslide repair | **anchored kind**: heavy beams, 3 m bays, a capped block on each crossing, corners filled solid |
| mit-11 | above a truss bridge | how a big one reads from far: a fine pale net on dark |
| port-19, port-33, port-47, port-13 | over and beside tunnel mouths | old and green; new and pale; it follows the top of the cut |
| q439-23, q439-13 | Route 439 | the **wall at the foot**, grass growing over the beams |
| taki-13, miya-4, yanba-3 | beside dams | green bags in the bays; a whole hillside of it |
| mit-7, port-21, port-26, satta-5, satta-7 | other cuts | what is round it: wood above, scrub at the edges |

## Sizes
From the national standard drawing for sprayed lattices (Hokuriku Regional Development Bureau, standard
design, sheet Common-V-2, "CF"): https://www.hrr.mlit.go.jp/gijyutu/hyoujyunsekkei/hyoujyun_kyoutsu.pdf

| part | standard | built |
|---|---|---|
| light beams | 0.2 or 0.3 square; bays 1.2–2.0 | 0.3 wide, 0.3 proud of the bay, bays 2.0 |
| heavy beams | 0.5 square; bays 2.5–3.0 | 0.56 wide, 0.42 proud, bays 3.0 |
| crossings | anchor bar at each | block and steel cap (heavy); a small bolt on one in four (light) |
| bays | turf, soil bags; mortar where the rock is rotten, and then drained by pipes | the same: `green`, `mortar` |
| finish | not trowelled | flat facets |
| length of a job | not in the standard; judged from the photos | 18–50 samples (36–100 m) |
| foot wall | not in the standard; judged from the photos | 1.7–3.4 high, coping, weep holes, a joint every 8 m |

## What real ones do (and ours didn't)
1. It is one closed piece, with a border beam; its top follows the cut, low at the ends.
2. The bays are sunk back and a different tone. That shadow makes the grid read, not the lines.
3. It stands on something.
4. Rows and columns carry on unbroken, but bend with the ground.
5. The wood closes in round it in clumps.

## Colours
Sampled: new beam `#b3b0ad`, soil bay `#2e2a2c`–`#3c3638`, foot `#b1b6b9`; old work is darker and
browner. Built lighter in the bays than the photos so the cliff stays quieter than the car.

## Learned building it (src/world/lattice.js)
- **Build it bay by bay.** Each bay draws its half of the beams round it, then its sides and floor. Beams
  laid across each other would flicker where they cross; this way nothing overlaps, and a bay cut off
  slantwise by the border works like any other.
- **Give the foot a wall as high as the slope needs** to lean back behind the barrier's line. Without it the
  bottom beams would stand in the gutter.
- **One function says where it is** (`lattice.held`). The old test was copied into five places.
- A stain drawn as a whole facet of the floor read as a pyramid; it is a thin streak below the pipe.
- The plain ground stays underneath, so there is nothing to see through.
- Cost: up to 6.6 ms and 9,100 triangles a chunk; the frame stays at the 60 fps it had beside bare rock.
- A hole test can start inside a parked or passing car: look at the place before believing it.
