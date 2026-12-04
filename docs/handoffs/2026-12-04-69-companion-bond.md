# Handoff 69: companion bond, a friendship meter for each arena companion

Date: 2026-12-04 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request from `claude/project-thread-e01ru7`, stacked on #75 (arena companions). One migration (0015, adds a table), no new dependency, no new route. `/api/review` gains `bonds`; `/api/review/answer` takes an optional `companion` and then returns `bond`.

## Starter prompt for the chat assistant

```text
Review the companion bond PR. Each arena companion (Pip, Wick, Nori, Quill) now has a bond meter, like
friendship in other creature games. The server counts one bond point every time a review card is
answered right on the first try with that companion in front (new table companion_bonds, migration
0015). Five levels: New friend (0), Curious (5), Friendly (15), Trusting (30), Bonded (50). Each level
adds one perk: Steady (a miss keeps one charge), Tough it out (once a battle, holds on with 1 HP after a
knockout hit), Has your back (10% softer attacks), Cheers you on (a right answer heals 5). Perks are pure
functions in battle-rules.ts and only help. Check that bond never comes from anything but a
server-checked right answer, that perks never change the number of hits, and that nothing touches XP or
the review schedule.
```

| Field | Value |
| --- | --- |
| Request | Lucas, 2026-12-04: friendship meters for pets based on how long they are on your roster, so they understand you better and tough out battles for you, like friendship in Pokémon |
| Request 2 | Lucas, 2026-12-04: later, minigames and relaxing activities to max certain unique pets (a food-loving pet needs cooking, and cooking has small challenges). Backlog only: GAME-02 |
| Steer | The coordinator, from Lucas's earlier direction: rewards come from learning, not playtime |

![Bond meters in Your companions](images/69-companion-bonds.png)

![A level-up after a right answer](images/69-bond-level-up.png)

## Decisions and why

- **Bond grows from right answers, not time.** "How long they are on your roster" became "how many questions you answered right together": one point per right answer with the companion in front. Wall-clock time would reward leaving a tab open; this rewards practice, and it still grows the more a companion is used.
- **The server counts.** The page sends the companion in front with each answer; the server already checks the answer, so a point always means a right answer. The page cannot add points on its own. The server also refuses a companion that has not joined yet (422), using the same join points as the page (Nori at 1 tamed, Quill at 3).
- **Second tries add nothing.** They are checked on the page against the answer already shown (#75), so the server never sees them. A miss takes nothing away: bond only grows, like everything else in the arena.
- **Five levels, small perks.** New friend 0, Curious 5, Friendly 15, Trusting 30, Bonded 50 points. With five cards a session, a companion used every time reaches Friendly in about four sessions and Bonded in about a dozen. Perks: Steady (a miss keeps one charge, "it understands you"), Tough it out (once a battle, survives a knockout hit with 1 HP: the request's "tough out battles for you"), Has your back (takes 10% less), Cheers you on (heals 5 on a right answer).
- **Perks never change the number of hits** (new promise 5 in `battle-rules.ts`). So answering every card right still always wins, and every due card is still asked, at every bond level.
- **Levels are fixed when a battle starts.** A level reached mid-battle is announced, with its new perk "from the next battle", so the rules never shift during a fight.
- **Hearts plus words.** Bond shows as hearts in the battle header, the team list and Your companions, with a meter to the next level. Screen readers hear "Bond: Friendly" and the meter's full sentence instead.
- **Migration 0015, not 0014.** #74 (project workspace) already uses 0014. This one revises 0013 for now; whichever of the two merges second changes its `down_revision` (and `HEAD` in `test_migrations.py`) so there is one head.

## Bugs found and how they were fixed

- A test name with an apostrophe broke the TypeScript build of the spec; it uses double quotes now.
- The hearts were hard to read on the dark battle header in clay; they use a light coral there.

## How it was tested

- `backend/tests/test_review.py`: two new tests. A right answer adds one point to the companion in front; a miss adds nothing and takes nothing; no companion means no `bond`; XP and the review schedule are unchanged. Nori and Quill are refused until they have joined, and Nori is accepted after the first tamed creature. The arena recording (`frontend/tests/fixtures/arena-api.json`) was re-recorded and now includes `bonds`.
- `backend/tests/test_migrations.py`: 0015 adds `companion_bonds`, touches neither the XP ledger nor `review_state`, and downgrades cleanly. Backend review and migration suites: 100 passed, 17 skipped (PostgreSQL runs in CI).
- `frontend/tests/battle-rules.spec.ts`: four new tests. Levels and the meter's progress; every creature, lead, bond level and session length still wins with one hit per right answer, and a bonded companion never ends worse off than an unbonded one; each perk does exactly its thing; Tough it out works once a battle.
- `frontend/tests/arena.spec.ts`: the companion is sent with each answer; a level-up is announced and the meter moves; hearts and perks show in battle and in Your companions. Arena and rules specs: 26 of 26 pass. Accessibility and keyboard specs pass except the two that run lesson Python through the Pyodide CDN, which the implementer's sandbox blocks (the same as on `main` there); CI has network access.

## Next

1. GAME-02: pet care activities (cooking and other small challenges) that gate certain pets' top bond level.
2. Bond for the boss pets from #78 (Glimmer, Tally, Spindle and the rest, one per unit boss, kept as `badge_awards` rows with source `boss`) and the creatures tamed in #77, once they can join the arena team. The `companion_bonds` table takes any companion id, so only the `COMPANION_JOINS` check and the page change.
3. A short scene when a companion reaches Bonded, with the story from #79.

## Questions for the owner

1. Are the level points right (5, 15, 30, 50), or should bond grow faster?
2. Should companions on the bench (not in front) earn a little bond too?
