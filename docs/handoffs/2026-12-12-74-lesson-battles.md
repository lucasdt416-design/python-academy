# Handoff 74: lessons as battles, and region battles from the map

Date: 2026-12-12 (America/Toronto)  
Status: **in_review**. One pull request from `game/lesson-battles`, **stacked on #89** (avatar and world). No migration, no new route, no new dependency. `GET /api/review` takes an optional `unit`.

## Starter prompt for the chat assistant

```text
Review the lesson battles PR. Lucas asked how the game stays fun when a coding task is much longer than
one Prodigy maths question. The answer here: every lesson is a fight against its unit's creature. Each
card the learner moves past lands a hit, and the challenge card's code is the finishing spell, landing
only when every check passes. The strip is decoration over progress the page already has: no XP, no
saving. The map can also start a battle against one region's creature (/practice?unit=py.u03), with
only that unit's quick questions. Check that the strip never shows a pass that did not happen.
```

![The strip on card 4: three hits landed, the code still to come](images/74-lesson-battle.png)

## What changed

| Area | Change |
| --- | --- |
| Lesson page | `app/lesson-battle.tsx` above the card: your companion (your arena starter, or Pip), five hit pips and the unit's creature, grey with the Hush. Cards 1 to 4 land a hit each as you move past them. On the challenge card: "One hit left. Your code is the finishing spell". When the check passes, the last pip goes, the creature's colour comes back and a link offers a battle in the arena. |
| Region battles | `GET /api/review?unit=py.u04` asks only that unit's cards, against its creature. The map's button says "Battle the Shelfmole" and opens `/practice?unit=py.u04`; "Another round" keeps the unit. |
| Names | `creatures.ts` `CREATURE_NAMES`, for pages that show a creature without the review API. `creatures.spec.ts` checks that every name matches `review.py`. |

## Decisions and why

- **Make the code the big moment, not shorten it.** Options: cut the coding tasks into quiz questions (loses the point of a coding course), add timers (the teaching rules forbid timed beginner tasks), or change how the long task feels. A Prodigy maths answer is one hit; here the reading, example, prediction and small change are the quick hits, and the program the learner writes is the charged finisher. The quick-question loop is still where it was: the arena, now reachable per region from the map.
- **Decoration only.** The strip reads the card index and the check result the page already has. It gives no XP and saves nothing, so it cannot change progress. A miss never takes a hit back.
- **The Hush, not "tamed".** In the arena "tamed" means five right review answers. In a lesson the creature is "freed from the Hush" (the story's word, handoff 66), so the two never mean the same thing.
- **A copy of the names on the page.** Handoff 67 keeps names on the server; the lesson page has no review session to ask. The copy is guarded by a test against the server's list, so it cannot drift.

## Bugs found and how they were fixed

- My first test expected "Next, your code finishes it" on card 4, but the guided-change card still lands a hit after it. The words were right and the test was wrong; fixed the test.
- The first page test opened `/preview` with no API mocked, so no lesson loaded. Now it mocks the API like `lesson-layout.spec.ts`.

## How it was tested

- Backend `test_review.py`: 117 passed, including a new test that a unit asks only its own cards against its creature, a unit with nothing finished has none, and a bad `unit` is refused (422).
- Browser: new `lesson-battle.spec.ts` (2 tests: the hit rules as functions, and the strip on the real lesson page never offering the arena before a pass), `lesson-layout.spec.ts` 63 of 63, `arena.spec.ts` 16 of 16, `world.spec.ts` and `creatures.spec.ts` pass. Typecheck and build pass.
- Not run here: specs that need Pyodide from the CDN, including the moment a real check passes in the browser (the pass path is covered by the function test). No live check.

## Next

1. A short hit animation from the companion toward the creature on each card.
2. A "wild encounter" on the map: a three-question fight that appears as you walk.
