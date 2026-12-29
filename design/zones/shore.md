# The beach and shoreline (upgrade item 10)

**Identity:** below the slope the land ends in curving bays. Pale dry sand goes dark where it is wet, a broken line of
weed and driftwood marks the last tide, and the sea comes in over turquoise shallows in long breaking waves.
**Not this:** a straight pale sheet with a painted blue strip beyond it; the same sand for miles; a white outline for surf.

## References (refs/shore/, titles, authors, licences and links in credits.txt, 2026-12-27)
164 photos looked through (Tatadohama, Yumigahama, Shichirimihama, Katsurahama, Onjuku, Ubara, Moriya, Oyashirazu, the
coasts of Kochi, Miyazaki, Shizuoka and Hokkaido, tetrapod shores); 12 kept, named in the build notes below.

## What real ones do (and ours didn't)
1. The waterline curves in bays, with small cusps; the beach is wide in one place and thin in the next.
2. Sand lies in bands along the shore: dry and pale, damp, dark and wet. So does the water: turquoise, then blue.
3. Different stretches are made of different stuff: sand, grey stones with a pale storm ridge, flat rock (ubara-9).
4. Concrete is part of it: a low wall and a heap of tetrapods at the water (tetra-2, kochi-1).
5. The wood comes right down to the back of the beach, often as a grove of bent pines.

## What is built (src/world/shore.js; water: surf.js, see water.md; pines: pine.js, shared with the headland)
- From 75 m out to the water on open coast, and in front of towns and forests. The harbour, port, village, tea, causeway
  and English coasts keep their own ground and only get the new water.
- Four kinds run into one another along the coast: sand, shingle, ledge (flat slabs of tan rock), and blocks (wall and
  tetrapods over sand or shingle; always in front of a town).
- Things: boulders at the foot of the bank, weed, driftwood, groves of pines. Up to every 300 m or so, one thing to find:
  a plain wooden torii facing the sea, or a skiff drawn up on logs.
- `shore.ground` is in heightAt, on the very facets that are drawn: streams and trees lie on it.
- Dev: `course.shoreMarks(a, b)`, `course.shoreEdge(m)`; scripts `hole-test.js`, `shore-sheet.js`.

## Left for later
- (The ravine's mouth across the beach: done with item 11, ravine.md.)
