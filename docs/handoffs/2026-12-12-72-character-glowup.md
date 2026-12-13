# Handoff 72: every companion and creature redrawn, and evolutions

Date: 2026-12-12 (America/Toronto)  
Written by: Claude (implementer)  
Status: **in_review**. One pull request from `game/character-glowup`, **stacked on #87** (the nine open PRs brought together). Merge #87 first. No migration, no new route, no API change, no new npm dependency.

## Starter prompt for the chat assistant

```text
Review the character glow-up PR. Lucas said the characters were "a bit boring", with no zing, cute or
cool, and asked for a Pokemon-style treatment in a 2D pixel style like Prodigy's pets. Every companion
(11) and every region creature (14) is redrawn by a new pixel "sculptor" (frontend/art/sculpt/), and
Pip, Wick, Nori and Quill each get two evolved looks taken at the Friendly and Bonded bond levels. Check
that an evolution changes no battle number, that every look is original, and that the faces are cute
or cool but never scary.
```

![The battle stage with the new Pip and the Shelfmole (still hushed)](images/72-battle-stage.png)

![All companions, with the three looks of Pip, Wick, Nori and Quill](images/72-companions.png)

![The fourteen region creatures](images/72-creatures.png)

![Pip evolving into Briarpip after a right answer](images/72-evolution.png)

## What changed

| Area | Change |
| --- | --- |
| Art engine | `frontend/art/sculpt/sculpt.py`: shapes (ellipses, blobs, tapered Bezier strokes, polygons) lit as rounded forms from the top left into 4 hue-shifted tones, contact shading where parts overlap, coloured "selective" outlines, and a face kit (`big_eye()` with round, fierce, sleepy, determined, happy and shut eyes; `mouth()` with smile, open, grin, fang, smirk, cat). |
| Cast | `companions.py` (11 companions, 8 evolved looks, 64 x 64) and `creatures.py` (14 creatures, 48 x 48). `python3 art/sculpt/cast.py` writes the usual `art/sprites/*.txt` grids. |
| Builder | `art/build-sprites.mjs` reads `colour: <char> #hex` lines (colours that belong to one sprite) and `outline: none` (the sculptor draws its own outline). Hand-drawn grids (the boss pets) build exactly as before. |
| Evolutions | `battle-rules.ts`: `EVOLUTIONS`, `EVOLVE_AT` (Friendly and Bonded), `stageOf`, `formName`, `spriteOf`, `nextForm`. |
| Arena | The stage, team bar, starter pick and collection show the current look. The collection says "Evolves into Briarpip at Friendly". When a right answer takes a companion to a new look, a small card shows the old look fading into the new one: "Health and moves stay the same." |
| Sizes | Battle companion 256 px (4 x 64), foe 144 px (3 x 48). |

| Companion | First look | At Friendly | At Bonded |
| --- | --- | --- | --- |
| Pip (Grove) | Pip, orchid drake with leaf horns and a golden scarf | Briarpip: thorn crest, spread wings | Orchidrake: petal mane, great leaf wings |
| Wick (Ember) | Wick, little walking kiln with a furnace belly | Kilnwick: twin flame, chimney arm | Forgeheart: walking forge, chimney shoulders |
| Nori (Tide) | Nori, sleepy turtle with a moon jelly in a glass shell | Norishell: two moon jellies, sail fins | Moontide: a full moon glowing in the dome |
| Quill (Storm) | Quill, owl hatchling in its eggshell | Quillbolt: out of the shell, wings sparking | Tempestowl: crown of three bolts |

## Decisions and why

- **A sculptor instead of more hand-placed grids.** Options: hand-draw better grids, or generate them. Hand-drawing 33 sprites with real lighting would take days, and changing a colour would mean redrawing it. A short script per character can be read and changed in a PR like the grids could, and the lighting, outline and shading rules are applied the same way to everyone, which is what makes them look like one cast. The grids are still written out, so a pixel can still be touched up by hand. Decided by the implementer.
- **Bigger grids.** 48 to 64 for companions, 32 to 48 for creatures: faces need room for a lid, a pupil and two catch-lights to show an expression. Shown at whole multiples (4x and 3x).
- **Cute or cool, never scary.** The old rule was "cute first: no slit pupils, no teeth". Lucas asked for "cute or cool", so fierce lids, smirks and one fang are allowed now; gore and rows of teeth are still out. The Keepfin's grin is the limit. Written in `STYLE.md`.
- **Evolutions are cosmetic, and tied to bond.** Options: tie them to level or XP, give stats, or make them looks only. Bond already means "right answers with this companion in front", so it is the honest trigger. No stats, so promises 1 to 5 in `battle-rules.ts` hold at every look, and Lucas's "progression stays the same" holds: no bond threshold, XP amount or join point changed. A test plays two bonds in the same perk band and gets identical turns.
- **The battle in progress keeps its look.** The new look shows from the next battle, like the bond perks, so nothing changes under the learner mid-fight.
- **Only the four first companions evolve for now.** They are the ones every learner has. Embi, Glint, Mallet and the gifts keep one look; adding a line is two more functions in `companions.py` and two names in `EVOLUTIONS`.

## Bugs found and how they were fixed

- **Spider legs became a black blob.** Sparkles and thin legs set as single pixels got the outline ring too, so eight legs merged into a mass. Found by looking at the preview sheet. Fixed: pixels placed in empty space are "loose" and get no outline (`Canvas.loose`).
- **The Archwarden's arch closed into a ring.** The opening stopped above the feet. Found in the preview; the opening now runs to the ground.
- **The evolution card spread over the full width.** A grid with a full-width caption stretched its columns. Found in the screenshot; it is a wrapping flex row now.

## How it was tested

- `tests/sprites.spec.ts` (updated for 64 / 48 / 24 grids and sprite-local colours, at most 56): every sprite square, two-frame idle, built SVGs up to date, described for screen readers, no two drawings the same. 5 of 5 pass.
- `tests/creatures.spec.ts`: 4 of 4 (names in the pictures still match the server's).
- `tests/battle-rules.spec.ts`: new test "evolutions: a new look at Friendly and Bonded, and nothing else changes".
- `tests/arena.spec.ts`: new test "evolution: at Friendly, Pip takes its second look, Briarpip". Arena and battle rules together: 31 of 31 pass.
- `npm run typecheck`, `npm run build` pass.
- Checked by eye: preview sheets of every sprite, and screenshots of the real arena page (above).
- **Not run here:** the specs that load Pyodide from the CDN (blocked in this sandbox). No live check.

## Next

1. Evolution lines for Embi, Glint, Mallet and the four gifts.
2. A short "tamed" animation per creature.
3. Redraw the 11 boss pets with the sculptor (still hand-drawn, 24 x 24).

## Questions for the owner

1. Do any of the new looks feel too close to something you know? They were designed to avoid it.
2. Are the evolved names good (Briarpip, Orchidrake, Kilnwick, Forgeheart, Norishell, Moontide, Quillbolt, Tempestowl)?
