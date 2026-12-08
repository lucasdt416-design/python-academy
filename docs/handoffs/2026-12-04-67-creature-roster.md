# Handoff 67: fourteen original creatures, one for each unit

Date: 2026-12-04 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request from `claude/project-thread-zqbg95`, **stacked on #75** (the arena battle). Merge #75 first. No migration, no new dependency, no new route, no API shape change.

## Starter prompt for the chat assistant

```text
Review the creature roster PR. Each of the 14 released units now has its own creature, drawn as an
original picture in the companions' style (public/battle/creatures/<unit>.svg), replacing the recoloured
shape kit. Each has an element (unchanged from #75, matching the story's regions), a power (Gentle 0.8,
Steady 1, Fierce 1.2, scaling how hard it hits, never its health) and its own rhythm of moves, with a
one-line "how it fights". The data is in frontend/app/creatures.ts; names and descriptions stay on the
server (backend/app/review.py). Untamed creatures are "hushed": greyed out, with colour returning as hits
land. Check that answering every card right still always wins with any lead, that the names in the
pictures match the server's, and that nothing resembles an existing franchise's creatures.
```

| Field | Value |
| --- | --- |
| Request | The owner, 2026-12-04, via the project coordinator: distinct, original, expressive creature designs (art, elements, battle stats) for each unit's region, for a 13+ audience, clearly not resembling existing franchises |
| Follows | Handoff 65 "Next 1: give the 14 unit creatures Bytebound-quality drawings with their elements" |
| Story | Regions and the Hush come from the story thread (handoff 66). Creature elements were kept as #75 set them so they match those regions |

![All fourteen creatures in the collection](images/67-creature-roster.png)

![The Keepfin in battle, still hushed](images/67-keepfin-battle.png)

## The roster

| Unit | Region (handoff 66) | Creature | Element | Power | Rhythm | What it is |
| --- | --- | --- | --- | --- | --- | --- |
| py.u01 | Firstlight Village | **Inkwisp** | Storm | Gentle | rest, strike, heavy | An ink bottle whose spirit crackles with static and writes in the air |
| py.u02 | Tallywater Shoals | **Forkfin** | Tide | Steady | strike, heavy, rest | A shoal fish whose tail splits three ways: if, elif, else |
| py.u03 | The Wheelwood | **Rootloop** | Grove | Steady | strike, strike, heavy, rest | A vine serpent curled in a ring, chasing its tail until told to stop |
| py.u04 | Hoardhollow Keep | **Shelfmole** | Grove | Steady | rest, strike, heavy | A mole with a cabinet of labelled drawers grown into its back |
| py.u05 | Callwing Cliffs | **Echobell** | Storm | Steady | rest, strike, heavy | A storm bell, silent until called, then it answers |
| py.u06 | Cinderbridge Market | **Snagback** | Ember | Fierce | strike, strike, heavy, rest | A cinder beetle whose burrs catch every error that falls on it |
| py.u07 | Gearwharf Harbor | **Kitshell** | Tide | Steady | heavy, rest, strike | A harbour crab living in a stack of borrowed crates (modules), a die on top |
| py.u08 | Ferrymoor | **Twicewatch** | Grove | Fierce | rest, strike, heavy | A standing stone with two eyes that checks everything twice |
| py.u09 | The Drowned Stacks | **Keepfin** | Tide | Steady | strike, heavy, rest | A deep-water fish whose lure is a jar with a saved page inside |
| py.u10 | Signalspire | **Glyphweaver** | Ember | Fierce | strike, strike, heavy, rest | A lantern spider whose web lights up where the letters match |
| py.u11 | The Kindred Forge | **Tesserstag** | Ember | Fierce | heavy, rest, strike | A stag forged from separate plates, bolted into one object |
| py.u12 | The Keystone | **Archwarden** | Storm | Fierce | strike, heavy, rest | A walking arch held together by its keystone eye |
| cs.u01 | (CS) | **Flickerray** | Storm | Gentle | strike, strike, heavy, rest | A storm ray whose wing spots flick on and off like bits |
| cs.u03 | (CS) | **Bisquid** | Tide | Steady | rest, strike, heavy | A squid that finds things by splitting the dark in half |

## Decisions and why

- **New names, replacing handoff 57's.** The 13+ review (py-final-project.md) kept the old names because they were puns on the unit. The new ones are still puns, but several old ones collided with other franchises or with our own cast: Inkling (a Splatoon species), Bugbear (a tabletop game monster), Patternfox (a fox, the reason Rook was dropped in #75), Seekowl and Bitmoth (too close to Quill the owl and Wick's moth wings). Every name was replaced so the roster reads as one set.
- **Original silhouettes, not animal-of-the-element.** Each creature is built around the idea its unit teaches (a ring for loops, drawers for dictionaries, a forked tail for elif, two stacked eyes for tests, a forged stag for objects built from parts), so none is a recolour and none is "fire lizard / water turtle". Faces are sharper than the companions' (slit pupils, glowing eyes, teeth on the Keepfin) for the 13+ tone, nothing gory.
- **Elements unchanged.** #75 had already given each unit an element, and the story thread built regions on them, so the art fits the element rather than the other way round. Storm creatures stay neutral to every companion.
- **Power scales damage, never health.** Promise 1 (one hit of health per card) is untouched, so answering every card right always wins. Gentle 0.8 for the two opening units, Fierce 1.2 for the later Python units. The exhaustive test from #75 (every creature, every lead, 1 to 5 cards, no ward) still shows the lead never faints.
- **Rhythms are per creature now**, not chosen from a hash of the unit id, and each has a rest and at most one heavy blow in any three turns, so the heavy blow can always be read and warded. The Shelfmole keeps the rhythm #75's tests were written against.
- **Data split.** Names and descriptions stay on the server (`review.py`), as before, so the API is the one source for what a creature is called. Pictures, element, power, rhythm and the "how it fights" line live in `frontend/app/creatures.ts`. A test checks the name inside each picture matches the server's.
- **Hushed until tamed.** From the story (handoff 66): creatures are frozen by the Hush. An untamed creature is shown greyed, and the colour comes back in four steps as hits land. It is a CSS filter on classes (`hush-0` to `hush-4`), so no inline style, and the fade only animates for people who have not asked for reduced motion.
- **Pictures are files, like the companions'.** `public/battle/creatures/<unit>.svg`, 320 × 320, flat fills with one outline colour per creature, each with its own `aria-label`. On the stage the `<img>` alt is "The Keepfin" (or ", tamed"), as before.

## Bugs found and how they were fixed

- The first rhythm rule (at most one heavy blow in any four turns) failed for every three-move rhythm, including #75's own: a three-move cycle can put two heavies four turns apart. The real safety promise is the exhaustive play-out test, so the rule became "one heavy in any three turns, and a rest in every rhythm".
- The "how it fights" line first sat on the battle stage, where it overlapped the creature's plinth and was hard to read over the backdrop. It moved under the arena heading.
- "Steady" beside the health made the creature's name bar wrap at desktop width. Only Gentle and Fierce are shown now.

## How it was tested

- New `tests/creatures.spec.ts` (4 tests, no page): every released unit in `catalog.json` has a creature, a picture file with its own description and no embedded image or script, a server name that matches the picture, and a readable rhythm; the 14 drawings are all different; power changes a heavy blow (20, 25, 30 against neutral Quill) and never the foe's health.
- `tests/battle-rules.spec.ts` and `tests/arena.spec.ts` from #75, with Packrat renamed: 25 of 25 pass with the new spec, including both axe runs (desktop and phone).
- `backend/tests/test_review.py`: 81 of 81 pass.
- `npm run typecheck` passes. The pictures were checked by eye in a grid and on the stage (screenshots above).
- Not run here: `spellcraft.spec.ts` (needs the Pyodide CDN, unchanged by this PR).

## Next

1. If the story thread renames a region, only this handoff's table changes; no code names regions.
2. Bosses (another thread) can reuse `creatures.ts` with a higher power, as long as the play-out test still passes.
3. A short tamed animation per creature (the ink writing, the bell ringing), under reduced-motion rules.

## Questions for the owner

1. Are any of the new names or looks too close to something you know? They were drawn to avoid that, but you know your players.
2. Should the two opening creatures (Inkwisp, Flickerray) stay Gentle, or should every creature hit the same?
