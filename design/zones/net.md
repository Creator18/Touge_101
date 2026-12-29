# Rockfall netting (rakuseki bōgo-ami, upgrade item 3)

**Identity:** a heavy wire curtain hung over bare rock from its top edge: a pale veil with folds in it,
ruled into big squares by its ropes, its hem hanging free above the gutter.
**Not this:** a black truss bolted flat to the cliff; a pattern painted on the rock; mesh that stops in
a ragged edge in the air.

## References (refs/net/, titles, authors, licences and links in credits.txt, 2026-12-27)
About 70 thumbnails of nets, and the Japanese mountain roads looked through for items 1 and 2; these ten show the most.

| file | what it shows | take from it |
|---|---|---|
| net-4 | prefectural road 416 | the driver's view: a pale veil, folds, ropes; hem clear of the road |
| q195-8 | Route 195 | posts along the top, the net sagging in scallops between them |
| net-1, net-2 | Kakkonda | a whole crag covered; how it follows the big shapes and spans the small ones |
| a-14, a-12 | New Zealand, Scotland | the hem, stones caught in it, folds up close |
| e-26, e-17 | Catalonia, close work | ropes running past the edge on to anchors; plates |
| e-12, g-4 | cliffs over a shore and a coast road | how it reads from far: only tone and ropes |

## Sizes
From JFE's netting catalogue: https://jfe-kenzai.co.jp/sbp-data/media/2023/01/jfe-rockfall-protection-netting2310.pdf
and the Kyushu bureau's manual: https://www.qsr.mlit.go.jp/kyugi/site_files/file/15_m_rakusekiboshimo(rokkunetto).pdf

| part | real | built |
|---|---|---|
| mesh | 50 mm diamonds, 2.6–5 mm wire | 0.26 m diamonds (0.05 is too fine to draw), one texture repeat each |
| ropes | 12–18 mm | 50–70 mm across, or they vanish at 20 m |
| upright ropes | every 4 m, lighter ones between | every 4 m |
| level ropes | every 5 m | about every 4.6 m |
| pocket net's posts | 2–4 m high, every 3 m | hold the top 2.3 m off the rock, every 4 m |
| hem | 0.5–1.0 m over the road | 0.95 m, sagging 0.1–0.25 between ropes |
| beyond the sides | ropes run 5 m past | 0.95 m, to plates (often a lattice or a tunnel is next to it) |

## What real ones do (and ours didn't)
1. From the road you see a veil, its folds and its ropes. The mesh shows only close by.
2. It is tied in at the ropes and bags out between them.
3. It hangs from something: pins over the edge (`cover`), or a row of posts with stays (`pocket`).
4. The hem is free, and small stones lie in it.
5. Old ones go brown, and ivy climbs them (`old`, about two in five).

## Learned building it (src/world/net.js, slope.js)
- **Blend the mesh, don't cut it out.** Cut-out wires turn to sparkle at 20 m. Blended, the texture's own
  smaller copies fade into an even veil, which is what the eye sees.
- **Paint the folds.** The three-tone light hardly tells two sides of a shallow fold apart, so each column
  of a fold carries its own tone.
- **An old net needs dark ropes**, or it disappears on brown rock.
- The top of a cover net stays below the rock's edge. Laid over the edge, the ropes stood up in spikes.
- Ivy as loose points reads as falling arrows. Broad leaves that lap, thick at the foot, read as a plant.
- `slope.js` (a cliff's plain slope as a surface to lay things on) is shared with the lattice.
- Hole test: it must look through a net and leave out a hidden road (both now built in). It found a real
  gap at the rock's crest behind a net, now closed in cliff.js.
- Cost: at most 4 ms and about 8,500 triangles a chunk; a frame beside a net takes about 0.4 ms more.

## Left for later
- Chevrons on a bend against a cliff have no post and seem to float (item 46).
