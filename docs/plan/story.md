# The story of Python Foundations

Status: proposed, first version in handoff 66. The words the learner reads are in `frontend/app/story.ts`; this file is the reasons behind them, for whoever writes the next scene.

## 1. In one paragraph

The Shattered Archipelago used to be one land, kept running by one great program, the Keystone. Its keeper, **Corvane**, wrote a fix alone one night and never tested it. The fix crashed the Keystone and broke the land into islands: the Shattering. Corvane decided that nobody should ever run code again, sealed themselves in the Archive, and now spreads **the Hush**, a grey static that pauses whatever is running: lamps stop mid-flicker, bells stop mid-ring, creatures freeze mid-step. The learner is an apprentice in Firstlight Village who wakes things up by writing programs, island by island, until they reach the last shard of the Keystone under Firstlight and prove to Corvane that code can be trusted when it is planned, tested and explained.

Tagline: *Code that runs can break. That is how you know it is alive.*

## 2. Why this story

- **The villain is the opposite of the course.** Corvane's mistake is the thing the course teaches against: one person, no tests, no help. Each unit's skill is a direct answer to the Hush, so the story never argues with the lessons.
- **For 13 and up.** Corvane is not evil for fun. They broke something they loved and drew the wrong lesson from it, which is a real feeling for anyone who has had code fail in public. Nobody dies, and the ending is Corvane asking to learn, not Corvane being beaten.
- **Battles fit without violence.** The Hush pauses creatures; a right answer in the Practice Arena (PR #75) wakes them. "Taming" means freeing something stuck, not owning it.
- **It reuses what exists.** Unit 1's adventure, the riddle keeper of units 2, 3 and 10, the quartermaster, the bridge keeper, the ferry, the save files and the hero party in unit 11 all become people and places in one world. No lesson text changes.
- **Original.** Names, places and the plot are new to this project. Firstlight Village, Moss and the companions come from the owner's own Bytebound draft.

## 3. The cast

| Who | Role | Note for writers |
| --- | --- | --- |
| The apprentice | The learner | Never speaks in scenes, so any learner fits; named only by what they type in unit 1 |
| Moss | Village inventor, mentor | Warm, practical. Was Corvane's friend before the Shattering and kept that quiet until unit 6. Talks over the "lamp-link" when away |
| Pip | Companion, Grove (PR #75) | Eager, a little boastful, counts things ("twelve if I use my tail"). With you from the start |
| Wick | Companion, Ember | Moss's living kiln, ninety years warm. Dry, kind, says the wise thing in one line |
| Nori | Companion, Tide | Calm and brief. Brings lost things back. First speaks in Hoardhollow (unit 4) |
| Quill | Companion, Storm | Fast, excitable, always knows the weather. Met in a silent bell on the Callwing Cliffs (unit 5) |
| Oriel | Riddle keeper of the Shoals and the Wheelwood (units 2 and 3) | Dry, fond of the learner, slightly smug |
| Brindle | Quartermaster of Hoardhollow (unit 4) | Flustered, generous |
| Sela | Bell-ringer of Callwing Cliffs (unit 5) | Calm, precise |
| Tamsin | Bridge keeper at Cinderbridge (unit 6) | Blunt, rule-bound, funny |
| Dov | Harbor toolmaker (unit 7) | Believes in borrowing tools and leaving better ones behind |
| Ansel | Ferryman of the moor (unit 8) | Old, never sunk. Says the line the whole story turns on: "A fix you have not tested is a guess" |
| Ren | Codebreaker at Signalspire (unit 10) | Quick, excited by patterns |
| Ilse | Forge-master (unit 11) | Many hands, one design |
| Corvane | The Archivist, the villain | Neat handwriting, calm, sad. Never shouts. Speaks from "the grey" until unit 12 |

## 4. The arc, unit by unit

Three acts. The region names are shared with the overworld, creature (PR #77) and boss threads.

| Unit | Region | Element | What the Hush did | Story beat |
| --- | --- | --- | --- | --- |
| 1 Build Your Own Adventure | Firstlight Village | Storm | Every lamp paused mid-flicker | **Act 1, Spark.** You wake the lamps with your first programs. Moss names the Hush |
| 2 Numbers and decisions | Tallywater Shoals | Tide | The counting stones lie | Oriel's riddles. Corvane's first card: "Stop writing." |
| 3 Repeat and explore | The Wheelwood | Grove | Paths loop forever | Loops that always end. "Whoever made the Hush did not" |
| 4 Keep track of a world | Hoardhollow Keep | Grove | The inventory is erased | Lists, rooms, sets. A crate with the Archive's seal |
| 5 Organize your code | Callwing Cliffs | Storm | The bells will not answer | **Act 2, Fracture.** Functions as bells. Corvane speaks for the first time and hints at Moss's past |
| 6 Recover and investigate | Cinderbridge Market | Ember | The ledger crashes | **Midpoint.** Moss tells the truth; reading the crash report leads to the original crash, signed C |
| 7 Libraries and modules | Gearwharf Harbor | Tide | The tool racks are locked | Borrow tools, leave your own. The grey is thickest over the sunken library |
| 8 Trust your changes | Ferrymoor | Grove | Fares wrong at the edges | Ansel's tests. Corvane hesitates: "Tests. Of course. I never…" |
| 9 Save and load | The Drowned Stacks | Tide | Everything paused is stored here | **Act 3, Restoration.** Corvane's outer archive. Load the damaged saves, wake what is stored. Find coded orders |
| 10 Patterns in text | Signalspire | Ember | Coded messages everywhere | Decode the orders: Corvane is going for the last Keystone shard |
| 11 Model a larger program | The Kindred Forge | Ember | One hero is not enough | Forge a party from one blueprint: many hands, one design |
| 12 Final project | The Keystone | Storm | The last shard is freezing | Corvane's challenge: plan, build, test, explain. It holds; the Hush lifts; Corvane asks to learn testing |

Units released in parts (7, 9 and 12 today) only play their closing scene when the whole unit is out, so the story never ends a chapter early.

## 5. What is built (handoff 66)

- `frontend/app/story.ts`: the world, the speakers, each unit's region with an opening scene (3 to 5 lines), a closing scene (2 to 4 lines), a one-line "trouble", and two Practice Arena lines per creature (hushed and woken, using PR #77's names). One line of story for each of the 54 released Python lessons.
- `frontend/app/story-scene.tsx`, on the lesson page (`adventure.tsx`):
  - **Story strip** above every lesson's first card: the region, what the Hush did there, and this lesson's line.
  - **Opening scene** on the unit's first lesson, once (remembered in the browser), then a "Replay the scene" button.
  - **Closing scene** when the whole unit is complete, once, then a replay button.
- Not built yet: the arena lines are written but not shown, so PR #75's `arena.tsx` is untouched. Computer Science units have no story yet. Nothing is sent to or stored on the server.

## 6. Rules for writing story

1. **The story never says what the code must do.** The lesson's own text does that. A line can set the scene ("The fare changes at certain ages") but never adds a requirement, a value or a hint.
2. **It never blocks.** Every scene can be skipped, opens by itself once at most, and never takes keyboard focus unless the learner opened it.
3. **Short.** One idea per line, at most 220 characters (tested). A scene reads in under a minute.
4. **No new reading burden in a lesson.** One line of story per lesson, on the first card only.
5. **Companions talk, in their own voices** (the owner asked for this, 2026-12-04). Keep each to one short line per scene beat, and keep the voices apart (cast table above). A line written as `*an action*` still shows in italics, for the rare moment that needs no words. A companion speaks only after the scene that introduces them: Pip and Wick in unit 1, Nori in unit 4, Quill in unit 5.
6. **Corvane is never mocked.** They are wrong, not stupid. The ending is an offer to learn, not a defeat.
7. **Keep it original.** No names, places or characters from existing games, books or films.
8. **A renamed lesson needs its line moved.** `tests/story.spec.ts` fails if a released lesson has no line, or a line names a lesson that is not released.

## 7. Open questions

1. Should Computer Science get its own story, or be "Moss's workshop", outside the main arc?
2. The ending is Corvane asking to learn. Should Corvane become a guide after unit 12, for the CS course?
