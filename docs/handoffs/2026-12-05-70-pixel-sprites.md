# Handoff 70: every creature, companion and boss pet redrawn as pixel art

Date: 2026-12-05 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request from `claude/project-thread-fhgfa0`, based on main. No migration, no new dependency, no API shape change.

| Field | Value |
| --- | --- |
| Request | The owner, 2026-12-05: the creature art reads as generic and AI-made; wants a distinctive hand-crafted 2D pixel style, original, with designs that read at a glance |
| Replaces | The vector companions (#75), the shape-kit creatures on main, #77's vector creature drawings, #78's placeholder pet shapes, #81's vector Bristle, Lumen and Shard |

![All 32 sprites](images/70-pixel-sprites.png)

![The battle stage with the new sprites](images/70-battle-stage.png)

## What changed

- **A pixel pipeline.** Each sprite is a hand-placed text grid in `frontend/art/sprites/<id>.txt` using one shared
  palette (`art/palette.txt`). `node art/build-sprites.mjs` turns them into crisp SVGs under `public/battle/`
  and adds the outline, the ground shadow and a second idle frame. Rules: `art/STYLE.md`.
- **32 sprites.** 7 companions and 14 region creatures on 32 × 32 grids, 11 boss pets on 24 × 24. Each has a
  two-frame idle (a breath, a bob, a flicker or a blink) that holds still under reduced motion.
- **Wired on main.** The battle stage, team bar and both collections show the sprites, at whole multiples of
  the grid (224, 96 and 64 px) with `image-rendering: pixelated`. `CreaturePicture` is now a sprite image.
- **Roster names from #77.** The pictures follow #77's roster (Inkwisp, Forkfin, ...), so this PR carries #77's
  name changes to `review.py`, the arena fixture and tests, byte for byte, so the two merge cleanly in either order.

## For the open PRs

- **#77 creatures:** its `public/battle/creatures/*.svg` collide with these. Keep this PR's files; `pictureOf()` already points at the same paths.
- **#78 bosses:** switch `PetPicture` to `<img className="sprite" src={`/battle/pets/${unit}.svg`}>`.
- **#81 sidequests:** its `bristle.svg`, `lumen.svg`, `shard.svg` collide. Keep this PR's files.

## How it was tested

- New `tests/sprites.spec.ts` (no page): every grid is square, in the palette, animated, and its SVG is up to
  date; every companion and unit creature has a sprite with a screen-reader label; no two drawings repeat.
- `tests/arena.spec.ts`, `tests/battle-rules.spec.ts`: 24 of 24 pass with the sprites, including both axe runs.
- `backend/tests/test_review.py`: 81 of 81 pass. `npm run typecheck` passes.
- Not run: `next build` stops in this environment on Next's own security notice for the pinned version; `next dev` renders the arena fine.

## Update 2026-12-06: cuter, three new companions, pixel backdrops

The owner asked for cuter designs, a mini dragon, a narwhal and a hammerhead shark, and pixel backgrounds.

- **Cuter pass:** every face now has big catch-light eyes, blush and a smile (`eye()` and `blush()` rules in STYLE.md); slits and teeth are gone.
- **Embi** (Ember, coral mini dragon, Ember Hug), **Glint** (Storm, narwhal, Bubble Mend) and **Mallet** (Tide, hammerhead, Hammer Bonk) join as companions after 5, 8 and 11 tamed creatures. They reuse existing signature kinds, so promise 4 is still proved for every lead (battle-rules.spec.ts now plays out all seven).
- **Backdrops:** one pixel scene per region (`art/build-stages.mjs`), chosen by the creature's unit; `stage-bloom.svg` is kept for the open PRs that still point at it.

![Four regions in battle](images/70-stages.png)

## Update 2026-12-06 (later): depth on the battle stage

The owner asked for depth so the fighters aren't standing side by side. Backdrops now have a high horizon, receding ground and a small far plinth for the foe and a big near one for the companion; the foe is drawn at 5× and raised, the companion at 7× in front. Phone layout keeps the same split.

![Depth on desktop and phone](images/70-depth.png)

## Next

1. A pixel overworld map in the same palette, so walking between regions matches the battles.
2. A third frame for attacks (a lunge) and a tamed pose, using the same `frame2:` overlay.

## Update: companions on a 48 × 48 grid

lucas asked for the characters to keep improving, starting with Pip. All ten companions are redrawn on a 48 × 48 grid and shown at 240 px in battle (5×), so the companion and the 32 × 32 foe (now 160 px, also 5×) share one pixel size. More pixels go into faces, shading and silhouettes rather than bigger pixels. Wick's eye glow is gold so it stays within 18 colours.

![Before and after](70-companions-48.png)
