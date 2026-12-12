# Bytebound pixel style

> **Since handoff 72, companions and creatures are sculpted, not hand-placed.** `art/sculpt/` builds them from
> shapes with real lighting, coloured outlines and expressive faces, and writes the same `art/sprites/*.txt`
> grids (with their own colours). Hand-drawn grids (the boss pets) still follow the rules below; the
> sculpted ones follow "Sculpted sprites" at the end, which replaces "Cute first" for them.

Every creature, companion and boss pet in the game is a hand-drawn pixel sprite. This page is the set of
rules that keeps them looking like one world. The sprites themselves are plain text grids in
`art/sprites/`, one file each, so a drawing can be read, reviewed and changed in a pull request like code.

## Build

From `frontend/`:

```sh
node art/build-sprites.mjs          # writes public/battle/**.svg from the grids
node art/build-sprites.mjs --check  # fails if a committed SVG is out of date (tests/sprites.spec.ts does the same)
```

The SVGs are committed, so the site needs no build step for art. Each pixel run becomes one rectangle in
the SVG, drawn with `shape-rendering="crispEdges"`, and the page shows them with
`image-rendering: pixelated`, so edges stay hard at any size.

## Sizes

| What | Grid | Shown at | Faces |
| --- | --- | --- | --- |
| Companions (Pip, Wick, Nori, Quill, Embi, Glint, Mallet, Bristle, Lumen, Shard) | 48 × 48 | 240 px in battle (5×), 96 px in lists (2×), 72 px on the team bar | right, toward the foe |
| Region creatures (one per unit) | 32 × 32 | 160 px in battle (5×, the same pixel size as the companion), 96 px in the collection | left, toward the companion |
| Boss pets | 24 × 24 | at the same pixel size as the others, so they read as small | right |

Companions get the bigger grid because they are the player's own and stand closest: more pixels, not bigger pixels. Show sprites at whole multiples of their grid where you can. A 32-grid at 220 px gives pixels of uneven width.

## Palette

`art/palette.txt` holds every colour a sprite may use, one character each, in ramps from dark to light:
grove greens, jade, tide blues, ember reds to hot white, storm violets, earth browns, stone greys, coral,
gold, plus white and a deep ink. Two rules make the ramps feel hand-painted rather than flat:

- Shadows lean cool (toward blue or violet), highlights lean warm (toward yellow).
- Light comes from the top left. Use the lightest step on the upper left of each form and the darkest on
  the lower right, and keep each material to 2 or 3 steps.

A sprite uses at most 18 colours, and most use 10 to 14. Each element has its home ramp (Grove: grove and
jade, Tide: tide, Ember: ember and earth, Storm: storm and gold), so the element reads before the name does.

## Outline

The builder adds a 1 px outline in `o` (near-black violet) around every drawn pixel that touches empty
space, so the grids hold only fills. Interior lines (a mouth, a joint, a crate edge) are drawn by hand,
usually in the darkest step of the local colour rather than in `o`, which keeps faces soft. Colours listed
on a sprite's `loose:` line get no outline: sparks, web silk, ink trails and glows that float free of the body.

Inside `c.text()` rows, use a space (not `.`) for "keep what is underneath": a `.` there punches a transparent hole that then gets outlined. Leave at least one empty pixel on every side and two empty rows at the bottom, for the outline and the
ground shadow the builder adds under the lowest pixels (`shadow: none` for no shadow, or `shadow: <row>` to
put it lower for something that floats).

## Shape and character

- **Built from the idea, not from a stock animal.** Each creature carries what its unit teaches: Rootloop
  bites at its own tail (loops), Forkfin's tail splits three ways (if, elif, else), Shelfmole has a cabinet
  of drawers (dictionaries), Twicewatch has two stacked eyes (tests), Tesserstag is bolted from plates
  (objects built from parts). If a silhouette could be any creature, it is not done.
- **Read at a glance.** Squint at the sprite at 64 px: the outline alone should say what it is. Give each
  one a single dominant shape and one or two features that stick out of it (a flame, antlers, a lure, a claw).
- **Cute first.** Every face, friend or foe, has big eyes (3 × 4: dark iris, an L-shaped white catch-light top
  left, see `eye()`), two blush pixels under them and a small smile. No slit pupils, no rows of teeth. Creatures
  read as a little mischievous through shape and colour, never through a scary face.
- **Original.** No creature may resemble a character from an existing game, show or toy line. When an idea is
  a common animal (a bat, a crab, an owl), give it a feature that is ours (a gear tail, borrowed crates, a monocle).

## Idle animation

Every sprite has two frames that swap every half second, and holds still for people who ask for reduced motion.

- `breath: N` moves the top N rows down one pixel in the second frame: a breath for things that stand, a bob
  for things that float (N = the grid size).
- `frame2:` lines (`NN|row`) are laid over the second frame after that: a blink, a flicker, a flap. `_` keeps
  the pixel underneath. Examples: Wick's flame flickers, Archwarden blinks its keystone eye, Flickerray's wing
  bits swap on and off.

## File format

```text
id: py.u03
name: Rootloop
label: Rootloop, a leafy vine serpent curled in a ring, jaws open, chasing its own tail until told to stop
out: battle/creatures/py.u03.svg
faces: left
breath: 14
grid:
................................
...  (one row per line, `.` is empty, every other character is a palette colour)
frame2:
05|_____________SvvvvvvvS___________
```

`label` becomes the SVG's description for screen readers. Pages that show a sprite with its own `alt` text
(the battle stage, for example) use theirs instead.

## Battle backdrops

Each region has its own pixel backdrop, built by `node art/build-stages.mjs` into
`public/battle/stages/<unit>.svg` (160 × 64, shown cropped from the bottom with `slice`). A backdrop is a
dithered sky in four bands, two hill ridges, the region's landmarks (small hand-drawn stamps, the
centrepiece at 2×) on a high horizon, ground that recedes toward it (hazy at the horizon, furrows and
flecks growing as they come closer), and foreground tufts.

**Depth:** everyone stays 2D, but the two fighters stand at different distances. The foe is drawn at 5× on a
small plinth near the horizon; your companion is drawn at 7× on a big plinth in front, slightly overlapping
the bottom edge. Keep that split when you change the stage layout. Backdrop colours are
softer and darker than the sprites', so the fighters always read first.


## Sculpted sprites (handoff 72)

The first pixel pass gave every character the same face (two dots and a blush) and flat fills, so they
read as a set of stickers rather than a cast. The sculptor fixes that by design:

- **Shapes, then light.** A character is a short Python script of ellipses, blobs, tapered strokes and
  polygons (`art/sculpt/companions.py`, `creatures.py`). Each shape is lit as a rounded form, light from
  the top left, into 4 tones of its material's ramp (shadows turn violet-blue, light turns warm), plus a
  shine tone placed by hand.
- **Coloured outlines.** The outline takes the darkest shade of the material it wraps, a step lighter on
  the lit side. Where one part sits on another (a head on a body), the part underneath darkens: that is
  what makes the forms read without black lines everywhere.
- **Faces with attitude.** `big_eye()` has round, fierce (a lid falling toward the nose), sleepy,
  determined, happy and shut eyes; `mouth()` has smile, open, grin, fang, smirk, cat and more. Cute *or*
  cool, never scary: a fang or a smirk is fine, gore and rows of teeth are not (the Keepfin's grin is the
  limit).
- **Sizes.** Companions 64 x 64 (shown at 256 px in battle, 4x). Creatures 48 x 48 (144 px, 3x, they stand
  further away). Boss pets stay 24 x 24 hand-drawn.
- **Evolutions.** Pip, Wick, Nori and Quill have three looks each (`battle/evo/<id>-2.svg`, `-3.svg`),
  taken at the Friendly and Bonded bond levels. A look is only a drawing and a name: no battle number
  changes (`battle-rules.ts` EVOLUTIONS, and the test that two bonds in the same perk band play the same).
- **Idle.** The script is drawn twice (`frame` 0 and 1): bodies breathe, flames flicker, bits flick, a
  bell rings. The builder animates the two frames and holds still for reduced motion, as before.

Run from `frontend/`: `python3 art/sculpt/cast.py --preview` (needs numpy, scipy, matplotlib and Pillow;
writes the grids and `/tmp/sculpt/*.png`), then `node art/build-sprites.mjs`.
