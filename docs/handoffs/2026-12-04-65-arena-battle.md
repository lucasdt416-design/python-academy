# Handoff 65: the Practice Arena becomes a battle

Date: 2026-12-04 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request (#75) from `claude/project-thread-godhg2`. No migration, no new dependency, no new route, no API change.

## Starter prompt for the chat assistant

```text
Review the arena battle PR. /practice is now a turn-based battle: Pip (from the Bytebound draft) against
the unit's creature, on the Bytebound orchid-glade backdrop. Each turn the learner picks Strike (asks a
review card; a right answer lands one hit), Ward (no card; blocks 75% of this turn's attack) or, after
two right answers in a row, Thorn Halo (a card; a hit plus a halo that blocks the next attack). The
creature shows its next move. Rules are pure functions in frontend/app/battle-rules.ts. Check that
answering every card right always wins, that no card is skipped, and that nothing touches XP or the
review schedule.
```

| Field | Value |
| --- | --- |
| Request | The owner, 2026-12-04: fold the Bytebound draft into Python Academy, starting by turning the Practice Arena into a battle |
| Source | Bytebound draft (owner's upload): `cup-pip.svg` and `cup-stage-bloom.svg`, now `frontend/public/battle/` |

![The battle stage](images/65-battle-stage.png)

## Decisions and why

- **Code is the spell, not a toll.** In the Bytebound draft a spell was a one-time exercise that became a button. Here every attack asks a fresh review card, so the learning is in every turn.
- **One hit per card, and the foe has one hit of health per card.** Answering every card right always wins, and a session can never end before every card is asked, so strategy never skips review (promise 1 in `battle-rules.ts`, tested over all 14 creatures and 1 to 5 cards).
- **Ward needs no card.** It is the tactical choice: read the intent, ward before a heavy blow.
- **Pip can faint** after many misses without warding. Nothing is lost: unanswered cards stay due, missed ones come back tomorrow, XP is untouched.
- **Each creature has a rhythm** (one of three patterns, chosen from its unit id) so its intent can be learned.
- **Server unchanged.** `/api/review` and `/api/review/answer` are called exactly as before; the second try stays checked on the page.
- **Art.** Only Pip and one backdrop came over. The Bytebound fire fox (Rook) was left out because it reads close to a well-known fox creature; it gets redesigned before any use.

## Bugs found and how they were fixed

- The foe's health bar sat lower than Pip's, because the side column spread spare space between items. The picture now takes the spare space instead.

## How it was tested

- New `tests/battle-rules.spec.ts`: 5 tests over the rules as plain functions.
- `tests/arena.spec.ts`: the existing flows updated (Strike before each card, "Next turn"), plus a new battle test: intent shown, Ward sends nothing, Thorn Halo unlocks and its halo blocks. Axe (WCAG A/AA) passes at desktop and phone width with no sideways scroll.
- Arena, rules, accessibility and keyboard specs: 37 of 39 pass. The 2 failures run lesson Python through the Pyodide CDN, which the implementer's sandbox blocks; they fail the same way on `main` there. CI has network access.

## Next

1. More companions with elements (Grove, Tide, Ember, Storm) and swapping, with redesigned creature art, including Rook.
2. A "write the spell" move: the learner's own function computes the damage, checked by the browser-check runner.
3. Spellcraft trials from the draft (code moves Pip through a maze) as a lesson scene type.

## Questions for the owner

1. Is fainting all right, or should Pip only be "pushed back" with no end to the round?
2. Should winning a battle ever give XP? Today the arena gives none, on purpose.
