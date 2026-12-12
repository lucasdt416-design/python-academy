# Handoff 75: battles that hit, and wild encounters on the map

Date: 2026-12-12 (America/Toronto)  
Status: **in_review**. One pull request from `game/battle-juice`, **stacked on #90**. Frontend only.

![A hit landing: the element burst and the damage number](images/75-battle-fx.png)

## What changed

| Area | Change |
| --- | --- |
| Battle effects | `arena.tsx` `TurnFx`: on a hit the companion lunges, an element-coloured burst flashes on the foe (Grove green, Ember orange, Tide blue, Storm gold), and the damage pops as a number. A signature move shows its name ("Thorn Halo!") and a bigger burst. When the foe hits back the companion flashes and shakes, numbers show damage, blocks and heals, and a heavy blow shakes the stage. |
| Wild encounters | `world.tsx`: walking into a region where a lesson is finished startles its creature half the time. It pops up beside the avatar, grey with the Hush, and the panel offers "Fight it" (a region battle, handoff 74) or "Not now". |

## Decisions and why

- **Effects are drawn from the turn's report, never decide anything.** `takeTurn` is unchanged; the effects read what it reported. The story line under the stage still says everything in words, so the effects are `aria-hidden`.
- **Reduced motion.** No lunges, shakes or bursts; numbers still appear (without moving) so the information is not lost.
- **Encounters are an invitation.** Nothing happens if you say not now, nothing is lost if you lose, and there is no encounter in a region you have not studied yet, so it never asks about something not taught.

## Bugs found and how they were fixed

- Restarting the stage shake by remounting the stage would have redrawn every sprite. The shake alternates between two identical animations instead, which restarts it without a remount.

## How it was tested

- `world.spec.ts`: new test with `Math.random` fixed: no encounter in an unstudied region, the Inkwisp in a studied one, "Fight it" links to `/practice?unit=py.u01`, and "Not now" clears it.
- `arena.spec.ts` (all 16, including both axe runs) and `battle-rules.spec.ts` pass. Typecheck and build pass. The effects were checked by eye in screenshots taken mid-animation.
