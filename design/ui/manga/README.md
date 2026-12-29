# Manga UI: design language (built into the game: src/ui/manga.css)

Every screen is a page of manga: black ink on paper, panels and gutters. The UI has no
colour; the only colour on screen is the 3D world (the car, the road).

**All interface text is English**, no Japanese, not even as decoration beside it: players took
Japanese to be the game's main language and found the small English captions hard to read. The
Japanese feel comes from the brush lettering and the manga page. (Signs in the 3D world are
scenery and stay Japanese in Japan.)

| Element | Rule |
|---|---|
| Panels | 3 px ink border, 10–14 px paper gutters, one slanted cut per page (slope 0.12) |
| Greys | Screentone dots (light/mid/dark) and hatching only, no flat grey fills |
| Titles, names, buttons, shouts | Sedgwick Ave Display (`--display`), a brush hand. A screen's title runs up or down a black strip, letters on their side |
| Figures | Caveat Brush, loaded with the digits only and first in `--display`: Sedgwick's slashed 0 reads as an 8 |
| Narration | Zen Kaku Gothic New (`--narr`) in square caption boxes (sub-lines, hints, chapter no.) |
| Body / labels | Zen Kaku Gothic New 900 (`--body`), tracked caps |
| Read at a glance | Always `--body`, never the brush: keycaps, room codes, units, small gauge labels, the corner call (Sedgwick's G reads as a 4 and its small print blurs) |
| Prompts | Key hints in speech balloons; the main action (DRIVE) in a jagged shout balloon |
| Emphasis | Focus lines behind the subject; speed lines on the selected item / speedo |
| Events | SFX lettering (VROOM!!, DRIFT!!, ONCOMING!!) that pops in and shakes |
| Size | The picture is always 16:9 (`src/ui/frame.js`). Lay out for 1280x720; it scales with the window. Use `--vw` / `--vh`, never plain `vw` / `vh` |
| Readability | Judge it at full screen (1920x1080), as players see it |
| Selected | The selected item is inverted (black fill, paper text) |
| Locked | Screentone over the item and a rubber stamp (FREE ROAM ONLY) |

The mock-ups below came first and still show the old Japanese lettering and fonts; where they
differ, this page and `src/ui/manga.css` are right.

Files: `manga.css` (shared), `select.html` (live 3D car, ←/→ cycles), `hud.html`,
`pause.html`. The `shot-*.jpg` files are screenshots, with the HUD and pause laid over the
running game.

Never mocked up (same language): name prompt, garage, controls/settings
sub-pages, race rank and results, multiplayer lobby, name tags, splash.

## Since 28 Dec 2026
The bottom row of the driving display has no panels (the owner's wish): loose ink with a paper edge round each part. Sizes, levels and where shouts go: `design/ui/152-ui-refinement.md`, "As built".
