# Asphalt (Japan and England; upgrade item 18)

**Identity:** a road laid length by length over the years: each length one even colour, cut straight across where the next
begins; long bands where the wheels run; square repairs; cracks that grow in the wheel tracks. Japan's old mountain road is
pale and warm, its new mat dark; England's is greener, dressed with chippings.
**Not this:** a chequer of random greys with ink dashes strewn over it (what we had); a black road.

## References (refs/asphalt/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 530 photos looked over, most only as 330 px thumbnails and perhaps half showing a road surface; 20-odd seen larger; 14 kept.
Written: MLIT's inspection guide, Nagano's upkeep chapter, a UK note on melted dressings, the UK street works guide.
**Not found:** close photos of sealed cracks, trenches or covers, a causeway road, Initial D's own roads.

## What real ones do
1. One colour over tens of metres, then a straight cut. Old is pale (the tar wears off the stones), new is dark.
2. Cracks go in an order (MLIT): one along a wheel track, then both, then a net in one, then in both, then the whole lane.
   They stop where a newer repair begins. Net cells are under 0.15-0.3 m.
3. Repairs are cut square to the road, 2.5 m wide or more if done by machine. In towns, pipes' trenches.
4. Before sharp bends and tunnels in Japan: buff bars about 1 m deep across each lane, clear of the lines, on right round a
   hairpin (Suzuka, R169), or red-brown blocks in the lane (Hakone, R134). The wheels wear through them.
5. A bridge's joint: a thin steel comb between two bands of pale concrete.
6. England: the dressing's tar comes up dark in the wheel tracks; its edges break into holes, filled with thrown tar.

## What is built (src/world/asphalt.js)
- `length(i)`: kind (touge, town, dock, causeway, tunnel, bridge, dressed, lane) and age, a new one about every 116 m.
- The road is **one sheet**: tone, wheel bands, repairs and red blocks are its own facets' colours, so nothing can flicker.
  Only thin things lie on it, all at 0.024 and never over one another (lines are at 0.028). Net cracks are about 0.26 m apart.
- `worn()` is how far gone a wheel track is: 0.28 cracks, 0.66 nets. `patchOf`, `grip`, `cover`, `hole` place the rest.
- `world.js`: the 12 draws of `rand()` a sample that the old colours took are still taken, so nothing beside the road moved.
- Rain (`WET_FRAG`): pools have straight-edged facets and a damp rim, drawn from the same field `puddleAt` gives the tyres,
  so **grip is as it was**. Damp road mirrors less, pools more. The mirror's foot is eased out: on a slope it ended in a hard
  line across the road ahead of the car (an old fault).
- Left alone: the lines (item 19), the dirt track (item 20), track.js's older copy of the road.

## Checks (2026-12-27)
Gaps across the road: none at 12 places, seeds 7, 13, 20. Everything but the road compared old with new at 3 places: the same,
save the drifting petals. Triangles +3.6 %, build steps the same, shimmer the same (seed 7, 2300-2600, before the last small
changes to joints, bars and holes). Seen in rain, snow, autumn evening, winter night.

Tools: `course.asphaltMarks(a, b)` lists lengths, repairs, nets, bars, covers and holes; `scripts/wet-shot.js` draws a wet
road with its mirror from any eye point.
