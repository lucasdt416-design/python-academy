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

The world map is the hub (#89): your avatar walks it, each island is a unit, people give sidequests (#81), and the student home opens with the way in.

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

Every character is sculpted (`frontend/art/sculpt/`, rules in `frontend/art/STYLE.md`): shapes lit from the top left, hue-shifted tones, coloured outlines, faces with attitude. Companions 64 × 64, creatures 48 × 48, the avatar 40 × 40 in recolourable layers, the world map 200 × 124. Boss pets are still hand-drawn 24 × 24 grids.

## 6. Open questions for the owner

1. Should students land on the world map right after signing in?
2. More rewards: one per region (12), or also for bosses and sidequests?
3. Should bosses drop something visible on the avatar too (a cape per Hushwarden)?
4. Is a daily "quest board" (three small goals, no streak penalty) wanted, or does it feel like a chore?
5. The sculpted art needs Python (numpy, scipy, matplotlib, Pillow) to rebuild. Fine as a dev-only tool?

## 7. Next, in order

1. Redraw the boss pets with the sculptor, so the whole cast matches.
2. Hit animations on the lesson strip, so each card visibly strikes the creature.
3. The avatar in the site header.
4. A playtest with a real learner: does the loop feel fun, or like chores with pictures? Record what they say in the decision log.
