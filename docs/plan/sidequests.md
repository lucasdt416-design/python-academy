# People and sidequests on the map

Status: proposed, first version in handoff 69. The words are in `frontend/app/sidequests.ts`; the page is `frontend/app/npc-talk.tsx`, shown in each region's panel on `/world`.

## 1. What it is

Every region on the overworld has people. Walk Pip to a region, press **Talk to …**, and they say something that fits how far the learner has got there (not started, in progress, restored). Most of them have one **sidequest**: three short steps that practise what that unit teaches.

Marlo the Wayfarer turns up on five islands with a taste of another language, always next to Python the learner already knows: JavaScript decisions (unit 2), loops (unit 3) and functions (unit 5), SQL (unit 4), and Git (unit 8).

## 2. Ways of learning

Each step names its style, so the variety is visible:

| Style | What the learner does |
| --- | --- |
| Read and predict | Read code and choose what it prints |
| Trace the value | Type the value a variable ends with, or the exact output |
| Put it in order | Move shuffled lines into a working order (Parsons problem), with buttons, so it works from the keyboard |
| Find the bug | Read code or a traceback and say what is wrong |
| Explain why | Choose the best reason something works the way it does |
| Compare languages | Read JavaScript, SQL or Git commands and map them to Python |

## 3. Rules

1. **Optional.** Nothing in a lesson depends on a sidequest.
2. **Only what the learner has met.** A quest opens once one lesson in its region is finished. Corvane's quest at the Keystone needs the whole unit, and Corvane only appears then.
3. **Mastery, not grinding.** A quest is mastered when all three steps are right in one go. A miss shows why and the right answer, and the quest can be tried again with choices and lines reshuffled. The keepsake is given once.
4. **No XP, no server.** XP measures lessons. The journal is kept in the browser (`localStorage`, key `pa.sidequests.v1`).
5. **Story rules apply** (`story.md` section 6): lines at most 220 characters (tested), nobody is mocked, original names only.
6. **Every answer checked.** `tests/sidequests.spec.ts` checks that each stored answer is right and no other choice is. The Python in every predict and trace step was run in CPython when written; rerun it after any edit.

## 4. Gifted companions and the keepsake shelf

Three harder sidequests give a companion as well as a keepsake: **Bristle** (Ember, a cinder hedgehog) from Tamsin's crash report, **Lumen** (Tide, an axolotl with a bubble lantern) from Wren's soggy save, and **Shard** (Storm, a stone guardian carved from the Keystone) from Corvane's first lesson. A gifted companion joins the Practice Arena team (`teamFor` in `battle-rules.ts`). Its signature reuses one of the four existing kinds, so the arena's promise that every right answer is one hit still holds (tested for every lead).

The map's **Keepsake shelf** shows all 17 keepsakes. One not yet earned shows who gives it and where, and the shelf has a row for gifted companions.

## 5. The cast added

Story guides keep their roles (Moss, Oriel, Brindle, Sela, Tamsin, Dov, Ansel, Ren, Ilse, Corvane). New: **Hollis** the lamplighter (Firstlight), **Fen**, a forager lost in the Wheelwood, **Wren**, an archive diver in the Drowned Stacks, and **Marlo** the Wayfarer.

## 6. Next

- Save the journal on the server so it follows the learner between devices (with the companion friendship work).
- A second quest per region, and Computer Science quests once CS has a map.
- Show the keepsakes somewhere other than the map, such as the profile.
