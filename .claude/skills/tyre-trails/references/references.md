# References for the tyre trail (read 2026-12-26)

Nothing found covers a continuous cel line with standing spikes, so the build in SKILL.md is
our own, from comparing versions in the game. What the sources did give:

| source | what it says | used for |
|---|---|---|
| [Ice spikes VFX, 80.lv](https://80.lv/articles/ice-spikes-vfx-production-tips-and-tricks) | Spikes are modelled 3D pieces, not cards; animate the main movement first, then offset groups; test in the engine early | solid spikes |
| [Zelda-style combat VFX, 80.lv](https://80.lv/articles/creating-stylized-combat-vfx-in-the-zelda-style/) | Projectile trails are strips of polygons; an effect must feel caused by the action; shorten what lingers | size tied to throttle; short life |
| [NFS Unbound's art style, Jalopnik](https://jalopnik.com/heres-how-need-for-speed-unbounds-radical-art-style-cam-1849832310) | Drawn flourishes on cars tell the player about a change of state: drift, boost, top speed | the trail reads as acceleration, smoke as slip |
| [weapon-trail skill](https://www.skills.sh/verekia/r3f-gamedev/weapon-trail) | A connected ribbon rebuilt each frame from a history of positions | the line |
| [create-game-vfx skill](https://tessl.io/registry/skills/github/MengTo/Skills/create-game-vfx) | Define trigger, lifetime and silhouette at camera distance; pool; no per-frame allocation; safe cleanup | the checks in the loop |

Not read: Criterion's GDC 2023 talk [Developing the Stylized VFX of NFS Unbound](https://gdcvault.com/play/1029028/Developing-the-Stylized-VFX-of),
the closest match by subject, and Arc System Works' [Guilty Gear Xrd art talk](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The).
Neither outside skill is installed or copied here; no licence was shown on either page.
