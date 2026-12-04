# Unit bosses: the code is the attack

Last updated: 2026-12-04 (America/Toronto)  
Status: **built** (handoff 68, in review).  
Related: [`browser-checks.md`](browser-checks.md) (the check every phase uses); handoff 65 (the arena battle); the story thread's `docs/plan/story.md` (Corvane, the Hush and the Hushwardens).

## 1. What it is

At the end of each Python unit a **Hushwarden** guards the unit's region: a construct Corvane left behind, built from that unit's idea gone wrong. The learner fights it with code.

| Unit | Boss | Region | Phase 1 | Phase 2 | Phase 3 (bigger bosses) | Companion |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The Snuffer | Firstlight Village | Name the light (input, print) | Choose the flame (if/else) | – | Glimmer, Storm |
| 2 | Miscount | Tallywater Shoals | True tally (int, arithmetic) | Read the tide (if/elif/else) | – | Tally, Tide |
| 3 | The Endless Wheel | The Wheelwood | One strike per head (a loop prints N strikes) | Growing blows (range, a running total) | – | Spindle, Grove |
| 4 | The Hoarder Below | Hoardhollow Keep | First and last (list indexing) | Count the hoard (a dictionary of counts) | – | Cubby, Grove |
| 5 | The Unanswered | Callwing Cliffs | A blow that returns (def, return) | The combo (a function over a list) | – | Chime, Storm |
| 6 | The Cinder Glitch | Cinderbridge Market | Catch the spark (try/except ValueError) | A fair share (two except blocks) | The long queue (while, try/except) | Soot, Ember |
| 7 | Rustmaw | Gearwharf Harbor | Measure the jaw (math) | Dice of gears (seeded random) | The tide clock (datetime) | Sprocket, Tide |
| 8 | The Unchecked | Ferrymoor | Unmask the copy (asserts that catch broken copies) | Grade the blow (edges of a rule) | Test the share (asserts) | Proof, Grove |
| 9 | The Drowned Ledger | The Drowned Stacks | Read the log (a text file) | The damaged save (JSON, a missing file) | The score table (csv) | Quillfin, Tide |
| 10 | The Static Choir | Signalspire | Clear the call (string methods) | Find the codes (re.findall) | Who said it (regex groups) | Flicker, Ember |
| 11 | The Hollow Colossus | The Kindred Forge | A hero that holds (a class with a method) | A hero with a pack (composition) | Mend and strike (methods with rules) | Rivet, Ember |

Unit 12 is the final project, which is its own test; the story thread's Corvane at the Keystone is the place for a final boss when the capstone is ready.

## 2. Rules

1. **Code is the attack.** Each phase is a short program, run in the learner's browser by `public/check-runner.js` against the phase's cases, exactly like a lesson challenge's browser check. Every case it passes is one hit. Each line it prints (for the first visible case) is drawn as a bolt flying at the boss, so a loop that prints four strikes throws four bolts.
2. **Two waves for units 1 to 5, three for units 6 to 11** (the owner, 2026-12-04: early bosses stay short, bigger bosses later).
3. **One hit per case, and every phase has a hidden case.** The boss's health is the number of cases. Printing the visible answers cannot win (tested for every phase that compares printed output).
4. **The server judges.** `POST /api/bosses/<id>/check` runs the same judge as lessons (`browser_checks.judge_check`). It never runs code.
5. **The reward is mastery, not grinding.** Beating every phase, once every released lesson of the unit is done, gives the unit's **seal** (a badge, `<unit>.seal`), once. The seal claim sends the winning program of every phase, and the server judges them all again. No boss gives XP, and fighting again gives nothing more.
6. **The companion is for mastery on the first try** (the owner, 2026-12-04: "a new pet that can only be unlocked by defeating the boss above 90% right on first try"). Each boss has its own pet. It joins with the seal when, counting **each phase's first run**, at least 90% of the boss's cases passed. With 6 to 11 cases a boss, that means a flawless first try for most bosses, and at most one miss for the biggest. Only runs after the unit is finished count, and a run where Python could not start is no try. **A rematch, not a lockout:** if the first tries fall short, a new round of first tries opens 1 day after the last round began, or sooner, as soon as the learner answers 3 of the unit's review cards right in the Practice Arena (`REMATCH_DAYS`, `REMATCH_CARDS`), so a learner can come back after more practice, but cannot grind it. First tries are kept as account events (`boss_first_try`), so no migration; the pet is a badge, `<unit>.companion`. Pets have a simple placeholder shape in their element's colour until the creature art is drawn.
7. **Losing takes nothing.** A run that does not clear the phase lets the boss strike back (one heart). Three, and the learner is knocked down: hearts refill, the code stays.
8. **Anyone may fight.** Signed out, or before the unit is done, the fight works and says what the seal needs.

## 3. Content

`backend/content/bosses/py.json`, validated by `backend/app/bosses.py` when the API starts: one boss per released unit, IDs `<unit>.boss` and `<unit>.seal`, phase checks with the browser-check rules, at least one hidden case per phase. Each phase also holds a `reference` (a solution) and a `wrong` program (a near miss). These are for tests only and are never sent: `tests/test_bosses.py` proves the reference wins, and the near miss, the starter code and every combination of hints do not.
