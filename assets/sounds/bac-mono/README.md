# Engine sound: BAC Mono loops

From Mark Oosting's engine sound simulator, https://github.com/markeasting/engine-audio
(live: https://markeasting.github.io/engine/), `public/audio/BAC_Mono_*.wav`, `limiter.wav`,
`trany_power_high.wav` and `tw_offlow_4 {…}.wav`, renamed. The blending in `audio.js`
(equal-power crossfades on revs and throttle, pitch shifted from each loop's recorded rpm)
follows that project's `Engine.applySounds`; its code is MIT (`LICENSE-engine-audio.txt`).

The recordings themselves look extracted from a commercial game's sound banks, and their
license is not stated. Keep them for local play: don't publish or share the game with these
files in it without replacing them.

The game plays packed copies (.m4a, 0.9 MB instead of 22); the WAVs they are made from are in
`assets/source/sounds/bac-mono/`, which is not uploaded. `python3 tools/pack-loops.py` packs them again.
