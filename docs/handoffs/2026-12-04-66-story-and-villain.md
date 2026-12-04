# Handoff 66: the story, the villain, and scenes on the lesson page

Date: 2026-12-04 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request into `main`. Independent of #75 (battles) and #77 (creatures): it does not touch `arena.tsx`, `review.py` or any lesson file. No migration, no new dependency, no new route, nothing new sent to the server.

## Starter prompt for the chat assistant

```text
Review the story PR (handoff 66). Python Foundations now has one story across units 1 to 12: the
Shattered Archipelago, a villain (Corvane, the Archivist) whose "Hush" pauses running programs, and a
region per unit. The lesson page shows a story strip above each lesson's first card, an opening scene
on a unit's first lesson (once, skippable), and a closing scene when the whole unit is done. The words
are in frontend/app/story.ts, the reasons in docs/plan/story.md. Check that the story never adds a
requirement to a lesson, never blocks one, and reads well for 13 and up.
```

| Field | Value |
| --- | --- |
| Request | The owner, 2026-12-04: "more things expanding a story, character design, layout"; the coordinator split it, and this thread writes the story arc and villain |
| PR | `claude/project-thread-2ntj0f` into `main` |
| Plan | `docs/plan/story.md` (new) |

## 1. What the learner sees

![The opening scene on the first lesson of unit 1](images/66-story-scene.png)

![The story strip above a later lesson's first card](images/66-story-strip.png)

- **Story strip** above every Python lesson's first card: the region, what the Hush did there, and one line for this lesson. Not on cards 2 to 5.
- **Opening scene** (3 to 5 lines) when a unit's first lesson opens, once per browser, with Back, Next and Skip. After that, "Replay the scene".
- **Closing scene** when the whole unit is complete. Units released in parts (7, 9, 12) wait until they are finished.
- Phone width: ![The scene at phone width](images/66-story-phone.png)

## 2. The story in short

The archipelago was one land run by one program, the Keystone. Its keeper, Corvane, shipped an untested fix alone; it crashed and shattered the land. Corvane concluded that no code should ever run again and now spreads the Hush. Each unit's skill answers it: loops that always end (3), reading crash reports (6, the midpoint reveal), tests (8, where Corvane first doubts), and in unit 12 a planned, tested, explained project that holds, after which Corvane asks to learn testing. Regions, cast and rules are in `docs/plan/story.md`.

## Decisions and why

- **Words in a frontend file, not lesson JSON.** The story is page chrome around a lesson, not lesson content: no challenge version changes, no backend schema change, and the unit 1 API fixture stays exact.
- **The scene opens by itself once, and does not take focus then.** Keyboard and screen reader users keep their place; focus moves to Next only when the learner presses Replay.
- **Remembered in `localStorage`, not the server.** Nothing to store, nothing to migrate. Private mode just shows the scene again.
- **Arena lines written, not shown.** `arena.tsx` is being rewritten in #75; the hushed and woken lines (with #77's creature names) are ready in `REGIONS[unit].arena`.
- **Region names shared** with the creature (#77) and boss threads before writing, so all three use the same twelve places.
- **Companions talk.** The first version had them act only; the owner answered (2026-12-04) that companions and NPCs should talk to the player. Pip, Wick, Nori and Quill now have 27 lines in their own voices across the twelve regions, and each speaks only after being introduced. Sidequests and a friendship meter are separate threads.
- **No story for Computer Science yet** (open question in `story.md` section 7).

## Bugs found and how they were fixed

- `unit1-unchanged.spec.ts` reads the whole lesson section's text, so the new strip would have broken the unit 1 snapshot. The test now removes the story elements before reading; `story.spec.ts` checks them instead. The lesson's own text is still compared line for line.
- A first draft autofocused Next whenever the scene appeared, which would have moved focus on page load. Fixed as above.

## How it was tested

- New `frontend/tests/story.spec.ts` (4 tests, pass): every released Python unit has a region with both scenes, every released lesson has a line and no line names a missing lesson, every line has a known speaker and is at most 220 characters; on the page the scene opens once, Back, Next and Skip work, it does not reopen after a reload, Replay focuses Next, and later lessons show only the strip on card 1.
- Ran locally with the story: accessibility, keyboard, academy, lesson-layout, redesign and lesson-units specs. 129 pass; every failure needs real Pyodide, which this sandbox cannot download (the same tests fail identically on `main` here). The keyboard whole-lesson test reaches the same Pyodide step on both. CI runs them with Pyodide.
- `npx tsc --noEmit` and `npm run build` pass.

## Next

Show the arena lines in battle once #75 and #77 merge; give each region a picture on the overworld map.

## Questions for the owner

1. Does the villain and ending feel right: Corvane asking to learn rather than being defeated?
2. A story for Computer Science, or keep it outside the main arc?
