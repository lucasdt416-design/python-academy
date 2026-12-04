# Handoff 69: companion bond, a friendship meter for each arena companion

Date: 2026-12-04 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request from `claude/project-thread-e01ru7`, stacked on #75 (arena companions). One migration (0015, adds a table), no new dependency, no new route. `/api/review` gains `bonds`; `/api/review/answer` takes an optional `companion` and then returns `bond`.

## Starter prompt for the chat assistant

```text
Review the companion bond PR. Each arena companion (Pip, Wick, Nori, Quill) now has a bond meter, like
friendship in other creature games. For every review card answered right on the first try, the server
gives the companion in front 2 bond points and each teammate behind 1 (new table companion_bonds,
migration 0015). Five levels, counted in right answers in front: New friend (0), Curious (3), Friendly
(10), Trusting (20), Bonded (35); in points 6, 20, 40, 70. Each level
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
| Request 3 | Lucas, 2026-12-04, after the first version: worried that slow progression would feel sad. Levels lowered from 5/15/30/50 to 3/10/20/35 right answers, and companions behind the one in front now earn half |

![Bond meters in Your companions](images/69-companion-bonds.png)

![A level-up after a right answer](images/69-bond-level-up.png)

## Decisions and why

- **Bond grows from right answers, not time.** "How long they are on your roster" became "how many questions you answered right together": 2 points per right answer for the companion in front, 1 for each teammate behind it. Wall-clock time would reward leaving a tab open; this rewards practice, the whole team moves forward every session, and the one you lead with grows twice as fast. Points are whole numbers (2 and 1) rather than 1 and a half, so the table stays integers.
- **The server counts.** The page sends the companion in front with each answer; the server already checks the answer, so a point always means a right answer. The page cannot add points on its own. The server works out the team itself from creatures tamed, with the same join points as the page (Nori at 1, Quill at 3), and refuses a companion in front that has not joined yet (422).
- **Second tries add nothing.** They are checked on the page against the answer already shown (#75), so the server never sees them. A miss takes nothing away: bond only grows, like everything else in the arena.
- **Five levels, small perks, quick first steps.** New friend 0, Curious 3, Friendly 10, Trusting 20, Bonded 35 right answers in front (6, 20, 40, 70 points). With five cards a session and most answered right, a lead companion is Curious after its first session, Friendly after about two or three, Trusting after about five and Bonded after about eight; a companion behind it gets there at half the pace. The first version used 5/15/30/50 one-point steps; Lucas found that too slow. Perks: Steady (a miss keeps one charge, "it understands you"), Tough it out (once a battle, survives a knockout hit with 1 HP: the request's "tough out battles for you"), Has your back (takes 10% less), Cheers you on (heals 5 on a right answer).
- **Perks never change the number of hits** (new promise 5 in `battle-rules.ts`). So answering every card right still always wins, and every due card is still asked, at every bond level.
- **Levels are fixed when a battle starts.** A level reached mid-battle is announced, with its new perk "from the next battle", so the rules never shift during a fight.
- **Hearts plus words.** Bond shows as hearts in the battle header, the team list and Your companions, with a meter to the next level. Screen readers hear "Bond: Friendly" and the meter's full sentence instead.
- **Migration 0015, not 0014.** #74 (project workspace) already uses 0014. This one revises 0013 for now; whichever of the two merges second changes its `down_revision` (and `HEAD` in `test_migrations.py`) so there is one head.

## Bugs found and how they were fixed

- A test name with an apostrophe broke the TypeScript build of the spec; it uses double quotes now.
- The hearts were hard to read on the dark battle header in clay; they use a light coral there.

## How it was tested

- `backend/tests/test_review.py`: two new tests. A right answer adds two points to the companion in front and one to each teammate; a miss adds nothing and takes nothing; no companion means no `bond`; XP and the review schedule are unchanged. Nori and Quill are refused until they have joined, and Nori is accepted after the first tamed creature. The arena recording (`frontend/tests/fixtures/arena-api.json`) was re-recorded and now includes `bonds`.
- `backend/tests/test_migrations.py`: 0015 adds `companion_bonds`, touches neither the XP ledger nor `review_state`, and downgrades cleanly. Backend review and migration suites: 100 passed, 17 skipped (PostgreSQL runs in CI).
- `frontend/tests/battle-rules.spec.ts`: four new tests. Levels and the meter's progress; every creature, lead, bond level and session length still wins with one hit per right answer, and a bonded companion never ends worse off than an unbonded one; each perk does exactly its thing; Tough it out works once a battle.
- `frontend/tests/arena.spec.ts`: the companion is sent with each answer; a level-up is announced and the meter moves; hearts and perks show in battle and in Your companions. Arena and rules specs: 26 of 26 pass. Accessibility and keyboard specs pass except the two that run lesson Python through the Pyodide CDN, which the implementer's sandbox blocks (the same as on `main` there); CI has network access.

## Next

1. GAME-02: pet care activities (cooking and other small challenges) that gate certain pets' top bond level.
2. Bond for the boss pets from #78 (Glimmer, Tally, Spindle and the rest, one per unit boss, kept as `badge_awards` rows with source `boss`) and the creatures tamed in #77, once they can join the arena team. The `companion_bonds` table takes any companion id, so only the `COMPANION_JOINS` check and the page change.
3. A short scene when a companion reaches Bonded, with the story from #79.

## Questions for the owner

1. Do 3, 10, 20 and 35 right answers feel right once you play it, or faster still?
