# Game design: Python Academy as a learning RPG

Status: **proposed** (2026-12-12). Written with PRs #87 to #93. Owner direction (Lucas, 2026-12-12): make it more like Prodigy, keep it **free with no pay-to-win**, and keep progression at the same pace.

This page says how the pieces fit together, so new features land in the loop instead of beside it.

## 1. The promise

Prodigy wraps maths practice in a monster-collecting RPG. Python Academy does the same for programming, with three differences that are rules, not preferences:

1. **Free, all of it.** No currency to buy, no shop, no membership, no "premium" looks. Every reward is earned by learning (handoff 76).
2. **Learning decides progress, never play.** XP, levels and badges come only from lessons, as before. The game layer (battles, bond, evolutions, rewards) is drawn from that learning and never adds XP or skips teaching.
3. **Honest.** A battle number is never hidden, a check never pretends, and nothing punishes a mistake (no lost progress, no streak loss, no timers on beginners). From `build.md` sections 4 and 10.

## 2. The loop

```
 lesson (5 cards)  ──►  each card lands a hit on the unit's creature; your code is the finishing spell (#90)
        │
        ▼
 practice  ──►  the arena: quick questions (predict, trace, order, spot the bug), 5 a session (#75, #86)
        │        region battles from the map, and wild encounters while you walk (#90, #91)
        ▼
 bond  ──►  right answers with a companion in front grow its bond; levels add perks (#80)
        │
        ▼
 evolve  ──►  at Friendly and Bonded every companion takes a new look and name (#88, #93)
        │
        ▼
 restore a region  ──►  every lesson of a unit finished: the region is restored, and its reward is yours (#92)
        │
        ▼
 boss  ──►  at the end of a unit, a Hushwarden fought with a program you write (#78)
```

**Play mode (`/play`, #99 to #104) is the game itself**, full screen. You walk the world freely, and each region is a **town** with a shrine, its people (and sometimes Corvane), and wild creatures in the grass of towns you have studied. Battles take over the screen and ask their questions inside the fight. **Moss is the mentor** (our Professor Oak): he welcomes you, and pings you when your work charts a new town or opens another course. Towns you have not reached show as `???`. Arriving in a town plays its story; restoring one plays its ending, then Corvane's taunt and Pip's answer. The map page (`/world`, #89) remains as the quieter, list-like view of the same towns.

**Kit is the rival** (`app/rival.ts`): another of Moss's apprentices, one step ahead and loud about it. She waits in every town where you have finished a lesson and challenges you to a friendly trainer battle against her companion Embi, with the same review questions as any fight. Beating her gives no XP and no items. It moves the story on instead: over the twelve towns she goes from showing off to cheering you on, and her Embi evolves with her (looks only). Each town's win is said once. **Hushwarden boss fights** now open inside Play mode too, with your avatar on your side of the fight.

**The finale** waits at the Quiet Archive once the last town is restored: the Hush itself (`art/sculpt/creatures.py` `hush`), everything Corvane paused, risen from the shuffled cards. Corvane, Kit, Moss and Pip all come to help, and the fight asks review questions from every town at once. Winning plays the ending once; after that it can be fought again for practice. Like every other fight, it gives no XP or items.

## 3. Why a lesson is a battle

A Prodigy question takes ten seconds; writing a program takes minutes. Cutting programs into quiz questions would stop it being a programming course, and timers are against the teaching rules. So the long part becomes the big moment: reading, the example, the prediction and the small change are the quick hits, and the program the learner writes is the charged finishing spell (#90). The quick, Prodigy-paced loop lives in the arena, where review cards are ten-second questions.

## 4. What is cosmetic, and what is a rule

| Thing | Changes battle numbers? | Where it comes from |
| --- | --- | --- |
| Evolutions | No. Same health, signature and moves (test: two bonds in one perk band play identically) | Bond level |
| Avatar and rewards | No | Profile; rewards need a restored region (checked on the server) |
| Battle effects, lesson strip, wild encounters | No. Drawn from the turn's report or the page's own progress | Nothing new is stored |
| Bond perks | Yes, small and only helpful (promise 5 in `battle-rules.ts`) | Right answers, counted on the server |
| Elements, spells, specials | Yes, as designed in #75 and #86; every right answer still lands exactly one hit | Battle rules |

## 5. Art

Every character is sculpted (`frontend/art/sculpt/`, rules in `frontend/art/STYLE.md`): shapes lit from the top left, hue-shifted tones, coloured outlines, faces with attitude. Companions 64 × 64, creatures 48 × 48, boss pets 32 × 32, the avatar 40 × 40 in recolourable layers, the world map 200 × 124.

## 6. Open questions for the owner

1. Should students land in Play mode right after signing in?
2. More rewards: one per region (12), or also for bosses and sidequests?
3. Should bosses drop something visible on the avatar too (a cape per Hushwarden)?
4. Is a daily "quest board" (three small goals, no streak penalty) wanted, or does it feel like a chore?
5. The sculpted art needs Python (numpy, scipy, matplotlib, Pillow) to rebuild. Fine as a dev-only tool?

## 7. Next, in order

1. ~~A lesson inside Play mode~~ (done: the shrine opens the lesson as a full-screen overlay). **Now played in the world** (2026-12-21): see section 8.
2. ~~Optional sound, off by default~~ (done: `app/sound.ts` makes chiptune effects and two music loops with Web Audio, no files; the HUD's Sound button turns it on and the choice is kept in this browser).
3. A playtest with a real learner: does the loop feel fun, or like chores with pictures? Record what they say in the decision log.

## 8. Lessons played in the world (2026-12-21)

Owner direction: the lessons should be part of the game, not a separate page dropped over it. A dark lamp is now the lesson itself (`game/story.ts` `teachAtLamp`, `game/workbench.tsx`, `game/lesson-data.ts`):

| Lesson card | In the game |
| --- | --- |
| Discover | The town's guide (the region's `guide` in `app/story.ts`) speaks through the lamp's little speaker, in the talk box: the lesson's beat, then its own learn and detail text, cut into lines but never reworded |
| See it work | The lamp's workbench opens over the dimmed world with the guide's program; Run prints it in the lamp's glass a line at a time, and the lamp lights. "Got it" waits until it has run |
| Predict | A choice in the talk box; the guide answers with the lesson's own `why`, right or wrong |
| Try it | Optional ("Tinker first" or "Straight to the lamp"); runs are never checked |
| Your challenge | The workbench with the quest, the replies for `input()`, and "Run and light the lamp". It is the lesson page's check, unchanged: `POST /api/attempts` (or `/api/check` when not signed in), browser-check cases when the lesson has them, the same error explanations and the same hint ladder, asked of your lead companion. The lamp flickers while Python runs, sputters when it stops, and catches only on `passed` |

- Once taught, a lamp remembers it (flag `learned:<lesson>`): coming back offers "Write the program" or "Hear the lesson again". Drafts are kept in the browser per lesson.
- **Fallbacks to the full lesson page:** a lesson that can't load, a worked example or challenge with files or the learner's own modules, a self-reviewed challenge, and "Open the full lesson page" on any challenge. 8 of 63 lessons use the page for the challenge.
- Not yet in the workbench: "Watch it run" stepping, live play, the scene pictures and "Other ways" beyond a list. They stay on the lesson page.
