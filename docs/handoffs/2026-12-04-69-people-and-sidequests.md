# Handoff 69: people on the map talk, and give sidequests

Date: 2026-12-04 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request from `claude/project-thread-0d2jwa`, stacked on the overworld PR (#76, itself on #75). No migration, no new dependency, no new route, no API change.

## Starter prompt for the chat assistant

```text
Review the people-and-sidequests PR. On /world, each region's panel now lists people (story guides plus
Hollis, Fen, Wren and Marlo the Wayfarer). Talking shows a line that depends on the region's progress.
17 sidequests, three steps each, open once a lesson in the region is finished; each step names its
style (predict, trace, order, debug, explain, compare languages). Marlo shows JavaScript, SQL and Git
next to Python. Mastered = all three right in one go; keepsake once, kept in localStorage, no XP, no
API call. Check every answer in app/sidequests.ts, the lock rules, and keyboard and screen reader use.
```

| Field | Value |
| --- | --- |
| Request | The owner, 2026-12-04: "add npcs that talk to the person maybe do sidequests and stuff for different types of languages and learning" |
| Reading | "Types of languages and learning": varied ways of practising, plus a first look at other languages next to Python. Python stays the core |

![Talking to Oriel](images/69-talk.png)
![A sidequest step](images/69-quest-step.png)
![Marlo's SQL quest](images/69-marlo-sql.png)

## Files

- `frontend/app/sidequests.ts`: people, greetings, the 17 quests, and the rules as pure functions.
- `frontend/app/npc-talk.tsx`: People here, the conversation and the quest runner.
- `frontend/app/world.tsx`: the panel shows the people; a region with a waiting quest gets a "!" and says so in its label; a Quest journal lists keepsakes.
- `frontend/app/style.css`: styles, reusing the arena's choice tiles and order lines.
- `docs/plan/sidequests.md`: the design and rules.

## Decisions and why

- **Sidequests live on the map, not in lessons.** Options: in the lesson page, in the arena, on the map. The map is where the world is, and the story rule is that lessons carry no extra reading.
- **Three steps, all right in one go.** Options: reward per step; reward on finishing; reward on mastery. Mastery matches the request to reward understanding, not grinding; a retry reshuffles choices and lines.
- **Keepsakes, not XP.** XP measures lessons. Keepsakes are collectibles with a line of flavour.
- **Browser storage.** Options: a new table and endpoint, or `localStorage`. The browser keeps this PR free of migrations while the idea is tried; server storage is listed as next work.
- **Other languages by comparison only.** The learner never writes JavaScript or SQL here, only reads it next to Python they know. No runtime is needed and the course stays Python-first.
- **Corvane appears only after the Keystone unit is finished**, asking the learner to check their first test: it follows story question 3 (Corvane learning) without deciding it.
- **People's names** reuse the story PR (#79) and add Hollis, Fen, Wren and Marlo. Names are copied, not imported, because #79 is a separate branch; when both merge, greetings can move into `story.ts`.

## Bugs found and how they were fixed

- A new test picked a choice by partial text and clicked "high, then middle" instead of "high". Found by the browser test failing; choices are now picked by exact accessible name.
- A second level-2 heading (the journal) broke the overworld test's `getByRole('heading', {level: 2})`. That test now reads the region title by id.

## How it was tested

- `tests/sidequests.spec.ts` (unit tests, 6): every region has people and a quest; each stored answer is right and no other choice is; lines at most 220 characters; every style and four languages used; lock rules and Corvane's appearance; mastery needs all three; shuffles keep every item and an order step never starts solved.
- `tests/world.spec.ts` (browser, mocked API): a miss leaves the quest unmastered, a clean retry gives the keepsake, and it survives a reload; an order step done with the Move up buttons; a JavaScript step; a locked quest in a region with no finished lesson; axe (WCAG A/AA) at desktop and phone width with no sideways scroll. The mock fails the test if any non-GET request is made.
- Every Python snippet in a predict or trace step was run in CPython 3 and its output compared with the stored answer (implementer's script, not in the repo).
- Deliberate break: `mastered` changed to accept any right step; the unit test and the browser test both failed. Put back.
- Locally: world, sidequests, arena and battle-rules specs, 31 of 31 pass. `tsc --noEmit` and `next build` pass.

## Next

1. Save the journal on the server.
2. Companion friendship (the owner's other idea in the same message), which needs server storage too.
3. More quests per region, and CS quests.

## Questions for the owner

1. Is "all three right in one go" the right bar, or too strict?
2. Should Marlo bring other tongues later (HTML, C for the engineering path)?
