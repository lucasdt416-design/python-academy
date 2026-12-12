# Handoff 73: your own pixel avatar, and a world you walk

Date: 2026-12-12 (America/Toronto)  
Written by: Claude (implementer)  
Status: **in_review**. One pull request from `game/avatar`, **stacked on #88** (characters), which is stacked on #87. No migration (the avatar is already stored as JSON), no new route, no new npm dependency. The profile API accepts three new optional avatar parts.

## Starter prompt for the chat assistant

```text
Review the avatar and world PR. The learner now has a pixel avatar (a chibi coder-wizard, drawn in
layers by art/sculpt/avatar.py) that they build on /profile, that walks the overworld with Pip behind
it, that stands behind their companion in battle, and that greets them on the student home with a way
into the world. The overworld is now a pixel-art map (art/sculpt/worldmap.py) with a ground, trees and
a landmark for each region. Check that old saved avatars still load, that the new parts are checked on
the server, and that the map still works from the keyboard.
```

![The overworld: twelve regions, the Quiet Archive, and the learner's avatar with Pip](images/73-world.png)

![Six avatars from the same layers](images/73-avatars.png)

![The avatar builder: every shape choice shows the avatar wearing it](images/73-avatar-builder.png)

![In battle, the learner stands behind their companion](images/73-arena-trainer.png)

## What changed

| Area | Change |
| --- | --- |
| Avatar art | `art/sculpt/avatar.py` draws a 40 x 40 chibi in layers: body, outfit style (robe, hoodie, jacket, tunic), hair (short, long, curly, bun, none), hat (none, wizard, beanie, headphones, goggles) and item (lantern, map, key, wand, shield, none). Colours the learner picks are written as slot tokens (`skin:2`, `hair:o`), so one drawing serves every colour. Output: `app/avatar-art.ts` (generated, 67 KB). |
| Avatar component | `app/avatar.tsx` rewritten: it stacks the layers, swaps the tokens for the chosen ramps, and draws an inline SVG with two idle frames (still for reduced motion). Same props as before, plus `flip` and `still`. Accessible name from `describeAvatar()`. |
| Choices | `backend/app/profiles.py`: three new optional parts, `outfit_style`, `hat`, `eyes`. Old saved avatars (five parts) are still accepted and drawn with defaults; unknown values and unknown parts are refused. |
| Builder | `/profile`: hair, outfit, hat and item buttons each show a small avatar wearing that choice; skin, eyes, hair colour and outfit colour show swatches. |
| World map | `art/sculpt/worldmap.py` writes `public/world/map.svg` (200 x 124 pixels at 5x): a sea with depth and foam, islands around the path, a ground colour per region (meadow, sand banks, deep forest, rock, clay, marsh, ash, plaza stone...), trees by region, a landmark beside each spot (huts, a boat, a wheel, a keep tower, market tents, a dock, stacks, the spire, a forge, the keystone arch, books), a dirt path, and a plank bridge to the Archive. |
| World page | The learner's avatar walks the path with Pip trotting behind, and turns to face the way it walks. The map's label now says "You are at …". |
| Arena | The learner's avatar stands behind the companion on the battle stage (hidden on phones). |
| Student home | A "Your adventure" banner under the welcome: the map, the avatar, and links to enter the world, battle, or change your look. |

## Decisions and why

- **Layers with colour slots, not a drawing per combination.** 5 skins × 6 hair colours × 5 outfit colours × 5 eye colours × the shapes is tens of thousands of combinations. Each layer is drawn once with tokens, and the page picks the ramp. The same lighting rules as the companions apply, so the avatar belongs to the same world.
- **New parts optional, not required.** Making them required would refuse every avatar saved before. The server accepts the five old parts alone, and the page draws missing ones with defaults (`AVATAR_DEFAULTS`). The API returns exactly what was saved, so the recorded profile tests needed no change except the new choices.
- **Skin shades warm, never violet.** The general ramp turns shadows toward violet, which made light skin look red and dark skin grey. Skin has its own ramp that turns toward red-brown.
- **The profile is only read.** The world, the arena and the home read `/api/profile` to draw the avatar. Nothing new is stored or sent, and a failed read just shows the default look.
- **The map is a picture, the buttons stay buttons.** The pixel map is one image behind the same buttons as before, so keyboard use, labels and tests for the regions are unchanged.

## Bugs found and how they were fixed

- **Trees would not grow.** The first map had almost none: the space kept free around the path was three pixels wide on each side, which on narrow islands covered nearly all the land. Found by counting why stamps were refused. Fixed with a one-pixel margin, wider islands, and trees that may overlap each other.
- **Two `hair-*` classes.** With two idle frames, the hair group appeared twice, and the profile test (which looks for `.hair-teal`) counted 2. Only the first frame carries the class now.
- **A name clash in the arena.** `look` was already the creature's look in `Stage`; the avatar prop is `trainer`.

## How it was tested

- Backend `tests/test_profiles.py`: 21 passed, including a new test that the new parts are optional, kept as sent, and that bad values or unknown parts are refused (422). Recordings regenerated with `WRITE_PROFILE_RECORDINGS=1`.
- Browser: `world.spec.ts` and `sidequests.spec.ts` pass (the map label regex changed to "You are at"). In `profile-stepper.spec.ts` the avatar and profile tests pass; the "Watch it run" tests need Pyodide from the CDN and cannot run here. `redesign.spec.ts` and `academy.spec.ts`: 54 passed; the 11 failures all run real Python (blocked here).
- `npm run typecheck`, `npm run build` pass. Screenshots above are from the real pages with mocked APIs.
- Not run here: anything that needs Pyodide; no live check.

## Next

1. Let the avatar be seen walking between regions step by step (the walk is a slide now).
2. More outfits and hats as rewards for finishing units (free, earned, never bought).
3. Show the avatar in the site header.

## Questions for the owner

1. Do you want new avatar items to be unlocked by progress (for example a hat for each restored region)?
2. Should students land on the world map right after signing in, instead of the home page?
