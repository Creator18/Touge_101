# Manga UI: design language (built into the game: src/ui/manga.css)

Every screen is a page of manga: black ink on paper, panels and gutters. The UI has no
colour; the only colour on screen is the 3D world (the car, the road).

| Element | Rule |
|---|---|
| Panels | 3 px ink border, 10–14 px paper gutters, one slanted cut per page (slope 0.12) |
| Greys | Screentone dots (light/mid/dark) and hatching only, no flat grey fills |
| Titles | Dela Gothic One; Japanese title set vertically (tategaki) in a black strip |
| Narration | Shippori Mincho B1 in square caption boxes (sub-lines, hints, chapter no.) |
| Body / labels | Zen Kaku Gothic New 900, tracked caps |
| Prompts | Key hints in speech balloons; the main action (DRIVE) in a jagged shout balloon |
| Emphasis | Focus lines behind the subject; speed lines on the selected item / speedo |
| Events | Katakana SFX lettering (ブォン!!, ドリフト!!, 対向車!!) that pops in and shakes |
| Selected | The selected item is inverted (black fill, paper text) |
| Locked | Screentone over the item and a rubber stamp (FREE ROAM ONLY) |

Files: `manga.css` (shared), `select.html` (live 3D car, ←/→ cycles), `hud.html`,
`pause.html`. The `shot-*.jpg` files are screenshots, with the HUD and pause laid over the
running game.

Not mocked up yet (same language when wired in): name prompt, garage, controls/settings
sub-pages, race rank and results, multiplayer lobby, name tags, splash.
