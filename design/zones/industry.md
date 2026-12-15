# Industrial bay (コンビナート)

**Identity:** a petrochemical waterfront: concrete walls along the road, tanks, process towers, striped stacks, all lit up at night.

Refs: `refs/industry/` (Keihin industrial zone, refinery tanks). Attribution in the .txt files.

| asset | real size | in game |
|---|---|---|
| storage tank | 15–25 m dia, 10–18 m | 13–21 m, 10–16 m, on a bund |
| process columns | 20–40 m | 22–34 m, 3 in a frame, platform every 6 m |
| stack | 50–100 m | 45–70 m, red/white top bands, plume |
| flare tower | 40–60 m | 40–55 m lattice, flame at the tip |
| gas sphere | 12–16 m | 13–16 m on 8 legs |
| plant hall | 25–40 m | 24–34 x 16–22 x 10–15 m |
| boundary wall | 2.5–3 m | 2.6 m at HALF + 3.6 |
| pipe rack | 6–8 m | 6 m, three pipes, sea side behind the wall |

- Land: paved flat (`IND_V` apron to a sea wall 120 m out, `IND_M`), the road down by the water (the dip), far land flattened and paved.
- Planner: `industrySite(k, side, row)`, one per 50 m a side (two rows on the sea side), pure and cached; in `footprints()` with a 1 m margin.
- Colours: whites and greys; blue/orange tank bands; no green (the season shader).
- Night: window bands, platform and rim lamps, stack lights, flames (windowGlowMat); sodium street lights.
