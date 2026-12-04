# Handoff 65: the Practice Arena becomes a battle, with companions, elements and Spellcraft

Date: 2026-12-04 (America/Toronto)  
Written by: Claude Code (implementer)  
Status: **in_review**: one pull request (#75) from `claude/project-thread-godhg2`. No migration, no new dependency, no new route, no API change.

## Starter prompt for the chat assistant

```text
Review the arena battle PR. /practice is now a turn-based battle: Pip (from the Bytebound draft) against
the unit's creature, on the Bytebound orchid-glade backdrop. Each turn the learner picks Strike (asks a
review card; a right answer lands one hit), Ward (no card; blocks 75% of this turn's attack) or, after
two right answers in a row, Thorn Halo (a card; a hit plus a halo that blocks the next attack). The
creature shows its next move. Companions: Pip (Grove), Wick (Ember, new art), Nori (Tide), Quill
(Storm), joining as creatures are tamed; each has its own signature, and elements change charge and
damage taken, never the number of hits. Spellcraft: once a battle, a short program run by the browser
check runner heals the team and fills the charge. Rules are pure functions in battle-rules.ts; spells
in spells.ts. Check that answering every card right always wins, that no card is skipped, and that
nothing touches XP, the API or the review schedule.
```

| Field | Value |
| --- | --- |
| Request | The owner, 2026-12-04: fold the Bytebound draft into Python Academy, starting by turning the Practice Arena into a battle |
| Request 2 | The owner, 2026-12-04: "just do as many steps as possible in one go": companions with elements, the Rook redesign and the write-the-spell move are in this same PR |
| Source | Bytebound draft (owner's upload): Pip, Nori, Quill and the orchid-glade backdrop, now `frontend/public/battle/`. Wick is new. |

![The battle stage](images/65-battle-stage.png)

## Decisions and why

- **Code is the spell, not a toll.** In the Bytebound draft a spell was a one-time exercise that became a button. Here every attack asks a fresh review card, so the learning is in every turn.
- **One hit per card, and the foe has one hit of health per card.** Answering every card right always wins, and a session can never end before every card is asked, so strategy never skips review (promise 1 in `battle-rules.ts`, tested over all 14 creatures and 1 to 5 cards).
- **Ward needs no card.** It is the tactical choice: read the intent, ward before a heavy blow.
- **Pip can faint** after many misses without warding. Nothing is lost: unanswered cards stay due, missed ones come back tomorrow, XP is untouched.
- **Each creature has a rhythm** (one of three patterns, chosen from its unit id) so its intent can be learned.
- **Server unchanged.** `/api/review` and `/api/review/answer` are called exactly as before; the second try stays checked on the page.
- **Art.** Pip, Nori, Quill and one backdrop came over. The Bytebound fire fox (Rook) was left out because it reads close to a well-known fox creature. Its Ember slot is **Wick**, new art: a walking clay kiln with a candle flame, an ember window and soot-moth wings.
- **Companions and elements.** Pip and Wick start; Nori joins at one tamed creature, Quill at three (from `tamed` in the existing session, so no backend change). Grove beats Tide, Tide beats Ember, Ember beats Grove; Storm is neutral. Strong: a right answer charges twice as fast and attacks land 20% softer. Weak: attacks land 25% harder. Signatures: Thorn Halo (block the next attack), Kiln Veil (halve the next two), Pearl Mend (team heals 25), Lightning Pin (the foe loses its next attack). None of them deals more than one hit, so promise 1 holds.
- **Swap** needs no card and takes the turn; the creature attacks whoever steps in. A knocked-out companion is replaced by the next one standing; the round ends only when all are out.
- **Spellcraft** (`spells.ts`): once a battle, a short program matched to the creature's unit (input and arithmetic from unit 1, a loop from unit 3, a function returning a value from unit 5). It runs through `public/check-runner.js` exactly like a lesson check, and is judged on the page: spells give no XP and are not progress, so nothing goes to the API. A spell that does not pass costs no turn and says which case is off. A cast heals the team 30 each and fills the charge; it never deals damage.
- **Fainting stays, and wins give no XP.** Owner asked to decide: losing gives the battle stakes and takes nothing away; XP stays tied to lessons, which is what it measures.

## Bugs found and how they were fixed

- The foe's health bar sat lower than Pip's, because the side column spread spare space between items. The picture now takes the spare space instead.
- The first Thorn Halo test assumed its halo waited for a later turn; it blocks the attack of the same turn when there is one. The test now follows the first attack after the cast.

## How it was tested

- `tests/battle-rules.spec.ts`: 9 tests over the rules and spell judging as plain functions, including promise 1 for every creature, every lead companion, 1 to 5 cards, with and without signatures.
- New `tests/spellcraft.spec.ts`: every spell's solution passes and a near miss fails in the real Pyodide worker. It needs the Pyodide CDN, so it was **not run locally** (blocked in the implementer's sandbox); the solutions were checked in CPython, and CI runs the spec.
- `tests/arena.spec.ts` adds swapping to Wick (strong matchup, softer hit, faster charge) and Spellcraft with a stand-in worker (a failing spell costs no turn and names the off case; a passing one heals and charges; nothing is posted).
- `tests/arena.spec.ts`: the existing flows updated (Strike before each card, "Next turn"), plus a new battle test: intent shown, Ward sends nothing, Thorn Halo unlocks and its halo blocks. Axe (WCAG A/AA) passes at desktop and phone width with no sideways scroll.
- Arena and rules specs: 20 of 20 pass. In the first round, arena, rules, accessibility and keyboard specs: 37 of 39 passed. The 2 failures run lesson Python through the Pyodide CDN, which the implementer's sandbox blocks; they fail the same way on `main` there. CI has network access.

## Next

1. Creature art: the 14 unit creatures are still the simple shapes from the review arena; give them Bytebound-quality drawings with their elements.
2. A story frame: who Pip is, why the creatures are loose, and a map from the Bytebound draft linking units to places.
3. Spellcraft trials from the draft (code moves a companion through a maze) as a lesson scene type.

## Questions for the owner

1. Are the companion join points right (Nori at one tamed creature, Quill at three)?
2. Is Wick the right look for the Ember companion?
