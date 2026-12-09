// People on the overworld map (app/world.tsx) and the optional sidequests they give.
//
// Each region has people the learner can talk to. Most of them have one sidequest: three short steps
// that practise what that region's unit teaches, each in a different way of learning (read and predict,
// trace a value, put lines in order, find the bug, explain why). Marlo the Wayfarer travels between
// regions with a taste of other languages (JavaScript, SQL, Git), always next to the Python the
// learner already knows. The reasons are in docs/plan/sidequests.md.
//
// Rules: a quest opens once the learner has finished a lesson in its region (or the whole unit, for the
// last one), so it practises what they have met. It is mastered only by answering all three steps right
// in one go; a miss shows why, and the quest can be tried again with the choices reshuffled. A keepsake
// is given once, the first time. Nothing is sent to the server and no XP is given: XP stays tied to
// lessons. People and places follow the story (app/story.ts, docs/plan/story.md): names, tone (13 and
// up, nobody is mocked) and the 220-character line limit.

import type {CompanionId} from './battle-rules';

export type Lang = 'python' | 'javascript' | 'sql' | 'shell' | 'text';
export type Code = {lang: Lang; text: string};

/** The ways of learning a step can use. Shown on each step so the learner sees the variety. */
export type Style = 'predict' | 'trace' | 'order' | 'debug' | 'explain' | 'compare';
export const STYLE_NAMES: Record<Style, string> = {
 predict: 'Read and predict',
 trace: 'Trace the value',
 order: 'Put it in order',
 debug: 'Find the bug',
 explain: 'Explain why',
 compare: 'Compare languages',
};

type StepBase = {style: Style; prompt: string; code?: Code; /** Shown after the answer, right or wrong. */ why: string};
/** Pick one. `answer` is the index of the right choice as written; the page shuffles them. */
export type ChoiceStep = StepBase & {kind: 'choice'; choices: string[]; answer: number; /** Choices are code, shown in a monospace font. */ codeChoices?: boolean};
/** Type a short answer. Any of `accept` counts; case, quotes and spaces at the ends are ignored. */
export type TypedStep = StepBase & {kind: 'typed'; label: string; accept: string[]};
/** Put the lines in order. `lines` is the right order; the page shuffles them. */
export type OrderStep = StepBase & {kind: 'order'; lang: Lang; lines: string[]};
export type Step = ChoiceStep | TypedStep | OrderStep;

export type NpcId = 'moss' | 'hollis' | 'oriel' | 'fen' | 'brindle' | 'sela' | 'tamsin' | 'dov' | 'ansel' | 'wren' | 'ren' | 'ilse' | 'corvane' | 'marlo' | 'lark' | 'tumble';
export type Npc = {
 name: string;
 role: string;
 /** What they say when the learner walks up, by how far the region's lessons have got. */
 greet: {open: string; started: string; done: string};
};
export type Quest = {
 id: string;
 /** The unit whose region this quest is in. */
 unit: string;
 npc: NpcId;
 title: string;
 /** What the person asks for, in their own voice. */
 ask: string;
 /** What they say when the quest is mastered. */
 thanks: string;
 /** started: open after one lesson in the region is finished. done: after every lesson. */
 needs: 'started' | 'done';
 steps: Step[];
 keepsake: {name: string; about: string};
 /** A companion who joins the arena team when this quest is mastered (app/battle-rules.ts). */
 gift?: CompanionId;
};
export type Person = {npc: NpcId; /** Only shown once the whole unit is finished. */ afterUnit?: boolean; /** Lines for this region, in place of the person's usual ones. */ greet?: Npc['greet']};

export const NPCS: Record<NpcId, Npc> = {
 moss: {name: 'Moss', role: 'Village inventor', greet: {
  open: 'The lamps are still paused. Start the first lesson and let us wake one up together.',
  started: 'Hollis has been fretting over a lamp all morning. If you have a minute, go and help.',
  done: 'Every lamp on the square is telling a story you wrote. I keep stopping to read them.'}},
 hollis: {name: 'Hollis', role: 'Lamplighter', greet: {
  open: 'Lamps don’t light themselves. Well. They used to.',
  started: 'You’re the apprentice who woke the corner lamp? Then you can read a lamp’s program. Mine is acting strange.',
  done: 'Forty lamps, all lit. I’ve never had so little to do. I hate it. I love it.'}},
 oriel: {name: 'Oriel', role: 'Riddle keeper of the Shoals', greet: {
  open: 'A visitor who has not counted anything yet. Come back when you have, and bring a riddle-ready mind.',
  started: 'You count. Good. I have three stones that still disagree with me. Care to settle it?',
  done: 'The stones agree with themselves again. I almost miss arguing with them.'}},
 fen: {name: 'Fen', role: 'Forager, lost in the Wheelwood', greet: {
  open: 'Don’t take the left path. Or the right one. I have walked both four hundred times.',
  started: 'You understand loops? Then you can help me write a way out that actually ends.',
  done: 'The paths are straight again. I keep walking in circles anyway, out of habit.'}},
 brindle: {name: 'Brindle', role: 'Quartermaster of Hoardhollow', greet: {
  open: 'Not now, not now, I am counting. I lost count. Come back later.',
  started: 'You can keep track of things! Wonderful. Help me find my boots. They are in a list. Somewhere.',
  done: 'Every room named and counted. I found my boots. I found three other pairs of boots.'}},
 sela: {name: 'Sela', role: 'Bell-ringer of the Cliffs', greet: {
  open: 'The bells are silent. Each one answers a call. Learn to write a call and you can wake them.',
  started: 'A bell is a function: ring it with what it needs and it answers. Let me show you mine.',
  done: 'Every bell answers when called, and only when called. As it should be.'}},
 tamsin: {name: 'Tamsin', role: 'Bridge keeper', greet: {
  open: 'Bridge is closed. The ledger crashed. No, I don’t know why. That’s your job, apparently.',
  started: 'You read crash reports? Most people panic and close them. Here’s one of mine.',
  done: 'Bridge is open. Ledger is honest. I have nothing to complain about and it’s unsettling.'}},
 dov: {name: 'Dov', role: 'Harbor toolmaker', greet: {
  open: 'The tool racks are locked. Borrowing is how we build here. Come back once you know how to ask for a tool.',
  started: 'Good tools are borrowed and given back better. Want to see what’s in my rack?',
  done: 'Your tools are on my rack now, next to the old masters’. Don’t let it go to your head.'}},
 ansel: {name: 'Ansel', role: 'Ferryman of the moor', greet: {
  open: 'Never sunk in fifty years. Want to know why? Come back when you’ve written a test.',
  started: 'A fix you have not tested is a guess. Let me show you where the guesses hide.',
  done: 'Every fare right at every edge. You’d make a decent ferryman.'}},
 wren: {name: 'Wren', role: 'Archive diver', greet: {
  open: 'I dive for paused things and bring them up. Most saves won’t open. Learn files first, then find me.',
  started: 'You can open a save file? I’ve got one from the deep shelf. Careful, it’s soggy.',
  done: 'Half the stacks are awake now. The other half are complaining about the damp.'}},
 ren: {name: 'Ren', role: 'Codebreaker', greet: {
  open: 'Patterns! Everywhere! Come back when you can tidy a string and I will show you the good ones.',
  started: 'Here, I intercepted another message. Bet you can read it faster than I did.',
  done: 'Every message sorted and read. I have started decoding my shopping lists for fun.'}},
 ilse: {name: 'Ilse', role: 'Forge-master', greet: {
  open: 'The forge makes one thing at a time. We need a blueprint. Come back when you know what one is.',
  started: 'A blueprint makes many heroes. Each one keeps its own scars. Let me show you.',
  done: 'Many hands, one design. Your party is the best work this forge has done.'}},
 corvane: {name: 'Corvane', role: 'The Archivist', greet: {
  open: '…',
  started: '…',
  done: 'You held the shard. I said I would learn. I meant it. Will you check my work?'}},
 marlo: {name: 'Marlo', role: 'The Wayfarer', greet: {
  open: 'I trade in other tongues. Learn a bit of Python here and I will show you how far islands say the same thing.',
  started: 'Every island writes code in its own tongue. Most of them say the same things you already know. Want to hear one?',
  done: 'You spoke it like a local. Next island, I’ll have another tongue for you.'}},
 lark: {name: 'Lark', role: 'Page of the Quiet Archive', greet: {
  open: 'I was mid-shelve when the Hush hit. Years, apparently. My arms are still up. Come back when the Keystone holds.',
  started: 'Every card in here was shuffled in the Shattering. Nothing can be found. Know anything about putting things in order?',
  done: 'Shelf by shelf, it’s coming back. I found a card that just says “sorry” in Corvane’s handwriting. I left it on top.'}},
 tumble: {name: 'Tumble', role: 'Clockwork card-sorter', greet: {
  open: '*click* SORTER IDLE. *click* AWAITING KEYSTONE.',
  started: '*click* I compare two cards. I swap two cards. That is all I can do. Corvane says that is enough. *whirr* Is it?',
  done: '*click* ALL DRAWERS IN ORDER. *whirr* I would like to do it again. Is that allowed?'}},
};

/** Who stands in each region, in the order they are listed. */
export const PEOPLE: Record<string, Person[]> = {
 'py.u01': [{npc: 'moss'}, {npc: 'hollis'}],
 'py.u02': [{npc: 'oriel'}, {npc: 'marlo'}],
 'py.u03': [{npc: 'fen'}, {npc: 'marlo'}],
 'py.u04': [{npc: 'brindle'}, {npc: 'marlo'}],
 'py.u05': [{npc: 'sela'}, {npc: 'marlo'}],
 'py.u06': [{npc: 'tamsin'}],
 'py.u07': [{npc: 'dov'}],
 'py.u08': [{npc: 'ansel'}, {npc: 'marlo'}],
 'py.u09': [{npc: 'wren'}],
 'py.u10': [{npc: 'ren'}],
 'py.u11': [{npc: 'ilse'}],
 'py.u12': [{npc: 'moss', greet: {
  open: 'The shard is under Firstlight, where you started. Whatever happens down there, you will not face it alone.',
  started: 'Plan it, build it, test it, explain it. You already know how. You have been doing it all along.',
  done: 'It held. Corvane is over there, waiting. I think they want to ask you something.'}}, {npc: 'corvane', afterUnit: true}],
 // The Quiet Archive: Corvane's library, unsealed once the Keystone holds (app/world.tsx, ARCHIVE).
 'py.archive': [{npc: 'corvane', greet: {
  open: '…',
  started: 'I sealed the Archive so nothing in it could ever change. It worked. Nothing in it can be found, either. Will you help me put it right?',
  done: 'The catalogue is in order. I can find anything now, even the things I was hiding from. Thank you for staying.'}}, {npc: 'lark'}, {npc: 'tumble'}],
};

export const QUESTS: Quest[] = [
 // ---------- Firstlight Village (unit 1) ----------
 {id: 'q.lamp-program', unit: 'py.u01', npc: 'hollis', needs: 'started', title: 'The lamp that misspoke',
  ask: 'This lamp is meant to say who looks after it. Read its program with me and tell me what it will do.',
  thanks: 'You read it before you ran it. That’s what Moss does. Take this, I have far too many.',
  keepsake: {name: 'Hollis’s spare wick', about: 'Still warm. Hollis swears it never goes out.'},
  steps: [
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'name = "Hollis"\nprint("Lamp keeper:", name)'},
    choices: ['Lamp keeper: Hollis', 'Lamp keeper:Hollis', 'Lamp keeper: name', 'An error'], answer: 0, codeChoices: true,
    why: 'print puts one space between the things you give it, and name is replaced by its value, "Hollis".'},
   {kind: 'typed', style: 'trace', prompt: 'After these lines run, what is the value of lamps?', code: {lang: 'python', text: 'lamps = 3\nlamps = lamps + 2\nlamps = lamps + 1'},
    label: 'Value of lamps', accept: ['6'],
    why: 'Each line reads the current value and stores a new one: 3, then 5, then 6.'},
   {kind: 'choice', style: 'debug', prompt: 'This lamp crashes after you type where you are. Why?', code: {lang: 'python', text: 'place = input("Where are you? ")\nprint("You are in " + Place)'},
    choices: ['Place has a capital P, so Python looks for a different name that was never made', 'input can only read numbers', 'You cannot join text with +', 'print needs a comma instead of +'], answer: 0,
    why: 'Python names are case-sensitive: place and Place are two different names, and Place was never given a value.'},
  ]},
 // ---------- Tallywater Shoals (unit 2) ----------
 {id: 'q.counting-stones', unit: 'py.u02', npc: 'oriel', needs: 'started', title: 'Three stubborn stones',
  ask: 'Three stones, three riddles. Answer all three without a slip and the stones will believe you. So will I.',
  thanks: 'All three, and not a slip. The stones are sulking, which means you were right.',
  keepsake: {name: 'A stone that counts true', about: 'Carved with 7 // 2. It always says 3.'},
  steps: [
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'print(7 // 2, 7 % 2)'},
    choices: ['3 1', '3.5 0', '3.5 1', '4 1'], answer: 0, codeChoices: true,
    why: '// is whole-number division (7 // 2 is 3) and % is what is left over (7 % 2 is 1).'},
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'tide = 12\nif tide > 10:\n    print("high")\nelif tide > 5:\n    print("middle")\nelse:\n    print("low")'},
    choices: ['high', 'high, then middle', 'middle', 'low'], answer: 0,
    why: '12 is also more than 5, but Python stops at the first branch that is true and skips the rest.'},
   {kind: 'choice', style: 'explain', prompt: 'This crashes with a TypeError when someone types 14. Why?', code: {lang: 'python', text: 'age = input("Age? ")\nif age >= 13:\n    print("Welcome aboard")'},
    choices: ['input always gives text, and text cannot be compared with a number until you use int()', '13 should be written "13"', 'if cannot use >=', 'The print line is not indented enough'], answer: 0,
    why: 'input returns a string such as "14". int(age) turns it into the number 14, which can be compared with 13.'},
  ]},
 {id: 'q.marlo-js-if', unit: 'py.u02', npc: 'marlo', needs: 'started', title: 'Marlo’s tongue: JavaScript choices',
  ask: 'On the eastern islands they write JavaScript, the language of web pages. Their decisions look odd but think just like yours.',
  thanks: 'Braces instead of indents, === instead of ==. Same thinking. You’ll be fine anywhere.',
  keepsake: {name: 'A curly-brace charm', about: 'From the eastern islands. Always comes in pairs.'},
  steps: [
   {kind: 'choice', style: 'compare', prompt: 'This is JavaScript. What does it print?', code: {lang: 'javascript', text: 'let tide = 12;\nif (tide > 10) {\n  console.log("high");\n} else {\n  console.log("low");\n}'},
    choices: ['high', 'low', 'high, then low', 'Nothing'], answer: 0,
    why: 'console.log is JavaScript’s print, and if / else works just like Python’s.'},
   {kind: 'choice', style: 'compare', prompt: 'In Python, indentation shows which lines belong to the if. What does that job in the JavaScript above?', code: {lang: 'javascript', text: 'if (tide > 10) {\n  console.log("high");\n}'},
    choices: ['The curly braces { }', 'The semicolons ;', 'The word let', 'The round brackets ( )'], answer: 0,
    why: 'Everything between { and } belongs to the if. JavaScript programmers still indent, but only for people to read.'},
   {kind: 'choice', style: 'compare', prompt: 'In JavaScript, === checks that two values are equal. Which Python line does the same as this?', code: {lang: 'javascript', text: 'if (name === "Oriel") {'},
    choices: ['if name == "Oriel":', 'if name = "Oriel":', 'if name === "Oriel":', 'if (name) "Oriel":'], answer: 0, codeChoices: true,
    why: 'Python uses == to compare and = to store. === is not Python at all.'},
  ]},
 // ---------- The Wheelwood (unit 3) ----------
 {id: 'q.way-out', unit: 'py.u03', npc: 'fen', needs: 'started', title: 'A way out that ends',
  ask: 'I wrote a way out of the wood, then the Hush shuffled the lines. Can you put them back so it counts three steps and leaves?',
  thanks: 'Out! Actually out! Here, I found this on lap two hundred.',
  keepsake: {name: 'A straight stick', about: 'Rare in the Wheelwood. Fen wants it back eventually.'},
  steps: [
   {kind: 'order', style: 'order', prompt: 'Put the lines in order so it prints Step 1, Step 2, Step 3 and then leaves the wood.', lang: 'python',
    lines: ['step = 1', 'while step <= 3:', '    print("Step", step)', '    step = step + 1', 'print("Out of the wood!")'],
    why: 'Set the counter before the loop, change it inside the loop, and put the last print outside the loop so it runs once.'},
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'for i in range(2, 8, 2):\n    print(i)'},
    choices: ['2, 4, 6', '2, 4, 6, 8', '2, 3, 4, 5, 6, 7', '0, 2, 4, 6'], answer: 0,
    why: 'range(2, 8, 2) starts at 2, goes up in 2s, and stops before 8.'},
   {kind: 'choice', style: 'debug', prompt: 'Fen’s old path. Why does it never end?', code: {lang: 'python', text: 'n = 5\nwhile n > 0:\n    print(n)'},
    choices: ['n never changes inside the loop, so n > 0 stays true forever', 'while needs a range', 'print stops loops from ending', '5 is too big for a while loop'], answer: 0,
    why: 'A while loop needs something inside it that moves toward the end, such as n = n - 1.'},
  ]},
 {id: 'q.marlo-js-loop', unit: 'py.u03', npc: 'marlo', needs: 'started', title: 'Marlo’s tongue: JavaScript loops',
  ask: 'Loops in the eastern tongue have three parts packed into one line. Unpack them with me.',
  thanks: 'Start, keep going while, step. Three parts. You read it like a native.',
  keepsake: {name: 'A loop of eastern thread', about: 'It ends. Marlo checked.'},
  steps: [
   {kind: 'choice', style: 'compare', prompt: 'This is JavaScript. What does it print?', code: {lang: 'javascript', text: 'for (let i = 0; i < 3; i++) {\n  console.log(i);\n}'},
    choices: ['0, 1, 2', '1, 2, 3', '0, 1, 2, 3', '3'], answer: 0,
    why: 'i starts at 0, the loop keeps going while i < 3, and i++ adds 1 after each pass.'},
   {kind: 'choice', style: 'compare', prompt: 'Which Python loop prints the same numbers?', choices: ['for i in range(3):\n    print(i)', 'for i in range(1, 3):\n    print(i)', 'for i in range(4):\n    print(i)', 'while i < 3:\n    print(i)'], answer: 0, codeChoices: true,
    why: 'range(3) gives 0, 1, 2. The while loop never sets i or adds to it.'},
   {kind: 'choice', style: 'compare', prompt: 'What does i++ do in JavaScript?', choices: ['Adds 1 to i, like i = i + 1 in Python', 'Doubles i', 'Prints i twice', 'Checks that i is positive'], answer: 0,
    why: 'i++ is short for i = i + 1. Python has no ++, but i += 1 does the same.'},
  ]},
 // ---------- Hoardhollow Keep (unit 4) ----------
 {id: 'q.lost-boots', unit: 'py.u04', npc: 'brindle', needs: 'started', title: 'Brindle’s lost boots',
  ask: 'My boots are in a list, the rooms are in a dictionary, and I have no idea how either works any more. Help!',
  thanks: 'Boots! On my feet! You are a marvel. Have something from the good shelf.',
  keepsake: {name: 'A labelled crate key', about: 'The label says “key”. Brindle labels everything now.'},
  steps: [
   {kind: 'typed', style: 'trace', prompt: 'What does this print?', code: {lang: 'python', text: 'crates = ["rope", "grain", "boots"]\nprint(crates[2])'},
    label: 'Printed text', accept: ['boots'],
    why: 'Lists count from 0, so crates[2] is the third item.'},
   {kind: 'typed', style: 'trace', prompt: 'What does this print?', code: {lang: 'python', text: 'rooms = {"cellar": "rope", "attic": "boots"}\nrooms["attic"] = "lamp"\nprint(rooms["attic"])'},
    label: 'Printed text', accept: ['lamp'],
    why: 'Storing under a key that already exists replaces its value, so "boots" becomes "lamp".'},
   {kind: 'choice', style: 'explain', prompt: 'Brindle keeps the rooms already searched in a set, not a list. Why does a set fit?', code: {lang: 'python', text: 'searched = set()\nsearched.add("cellar")\nif "cellar" in searched:\n    print("Skip it")'},
    choices: ['A set holds each room once, however often you add it, and checking in is quick', 'A set keeps the rooms in the order you searched them', 'A set can hold rooms twice, to count visits', 'Lists cannot hold text'], answer: 0,
    why: 'Sets ignore repeats and answer “is it in here?” quickly. They do not keep an order.'},
  ]},
 {id: 'q.marlo-sql', unit: 'py.u04', npc: 'marlo', needs: 'started', title: 'Marlo’s tongue: asking a table',
  ask: 'Big keeps do not use lists. They use databases, and you ask them questions in SQL. It reads almost like English.',
  thanks: 'SELECT, FROM, WHERE. Now you can ask any keep in the world where its boots are.',
  keepsake: {name: 'A ledger page with columns', about: 'Every row is a crate. Every column is a fact about it.'},
  steps: [
   {kind: 'choice', style: 'compare', prompt: 'This is SQL. A table called crates has a row for each crate, with a name and a room. What does this ask for?', code: {lang: 'sql', text: 'SELECT name FROM crates WHERE room = \'cellar\';'},
    choices: ['The name of every crate in the cellar', 'Every crate, with the cellar ones first', 'How many crates are in the cellar', 'It moves every crate to the cellar'], answer: 0,
    why: 'SELECT says which column you want, FROM which table, and WHERE which rows to keep.'},
   {kind: 'choice', style: 'compare', prompt: 'If crates were a Python list of dictionaries, which code does the same job?', choices: ['for c in crates:\n    if c["room"] == "cellar":\n        print(c["name"])', 'for c in crates:\n    print(c["name"])', 'crates["cellar"]', 'print(crates.name)'], answer: 0, codeChoices: true,
    why: 'WHERE is like an if inside a loop over the rows, and SELECT name is like printing one key from each.'},
   {kind: 'order', style: 'order', prompt: 'Put this SQL question in order: the names of crates in the attic.', lang: 'sql',
    lines: ['SELECT name', 'FROM crates', 'WHERE room = \'attic\';'],
    why: 'SQL questions are written SELECT, then FROM, then WHERE: what you want, from where, and which rows.'},
  ]},
 // ---------- Callwing Cliffs (unit 5) ----------
 {id: 'q.bell-calls', unit: 'py.u05', npc: 'sela', needs: 'started', title: 'Sela’s bell calls',
  ask: 'Each bell is a function. Ring it with the right arguments and it answers. Read three of my bells.',
  thanks: 'Precise. The bells answered every time. Keep this; it rings only when called.',
  keepsake: {name: 'A small brass bell', about: 'Silent until someone calls it. Like a good function.'},
  steps: [
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'def ring(times):\n    return "dong " * times\n\nprint(ring(2) + "!")'},
    choices: ['dong dong !', 'dong 2!', 'dong!', 'ring ring!'], answer: 0, codeChoices: true,
    why: 'Multiplying a string repeats it, so ring(2) returns "dong dong ", and + "!" adds to the end.'},
   {kind: 'choice', style: 'debug', prompt: 'This stops with NameError: name \'message\' is not defined. Why?', code: {lang: 'python', text: 'def warn(place):\n    message = "Storm at " + place\n\nwarn("the cliffs")\nprint(message)'},
    choices: ['message only exists inside warn, while it runs; warn should return it', 'warn was called before it was defined', 'place must be a number', 'print cannot show text that came from a function'], answer: 0,
    why: 'Names made inside a function are local to it. Return the value and store it: message = warn("the cliffs").'},
   {kind: 'typed', style: 'trace', prompt: 'What is the value of total?', code: {lang: 'python', text: 'def bigger(a, b):\n    if a > b:\n        return a\n    return b\n\ntotal = bigger(3, 8) + bigger(5, 1)'},
    label: 'Value of total', accept: ['13'],
    why: 'bigger(3, 8) returns 8 and bigger(5, 1) returns 5. return ends the function straight away.'},
  ]},
 {id: 'q.marlo-js-function', unit: 'py.u05', npc: 'marlo', needs: 'started', title: 'Marlo’s tongue: JavaScript functions',
  ask: 'The eastern tongue has functions too. The word is longer, the idea is the same.',
  thanks: 'def or function, a bell is a bell. You keep surprising me.',
  keepsake: {name: 'A two-tongued bell', about: 'Rings “def” on one side and “function” on the other.'},
  steps: [
   {kind: 'choice', style: 'compare', prompt: 'Which Python word does the JavaScript word function match?', code: {lang: 'javascript', text: 'function ring(times) {\n  return "dong ".repeat(times);\n}'},
    choices: ['def', 'return', 'class', 'import'], answer: 0, codeChoices: true,
    why: 'function starts a function in JavaScript, like def in Python. return means the same in both.'},
   {kind: 'choice', style: 'compare', prompt: 'With ring as above, what does this JavaScript print?', code: {lang: 'javascript', text: 'console.log(ring(1) + "!");'},
    choices: ['dong !', 'dong!', 'ring!', '1!'], answer: 0, codeChoices: true,
    why: '"dong ".repeat(1) is "dong " with its space, the same as "dong " * 1 in Python.'},
   {kind: 'order', style: 'order', prompt: 'Put this JavaScript function in order. It greets someone by name.', lang: 'javascript',
    lines: ['function greet(name) {', '  return "Hi " + name;', '}'],
    why: 'The function line opens with {, the body comes next, and } closes it.'},
  ]},
 // ---------- Cinderbridge Market (unit 6) ----------
 {id: 'q.read-the-crash', unit: 'py.u06', npc: 'tamsin', needs: 'started', gift: 'bristle', title: 'Tamsin’s crash report',
  ask: 'The ledger crashed again and left me this. Everybody says “read the error”. Fine. Read it to me.',
  thanks: 'Huh. It was telling us the whole time. This one has been sleeping under my toll booth. She likes you. Take her.',
  keepsake: {name: 'A bridge toll token', about: 'Good for one free crossing. Tamsin wrote the rule down.'},
  steps: [
   {kind: 'choice', style: 'debug', prompt: 'What went wrong?', code: {lang: 'text', text: 'Traceback (most recent call last):\n  File "ledger.py", line 4, in <module>\n    total = total + price\nTypeError: unsupported operand type(s) for +: \'int\' and \'str\''},
    choices: ['On line 4, price is text, so it cannot be added to the number total', 'Line 1 has a typo', 'total was never created', 'The file ledger.py is missing'], answer: 0,
    why: 'Read the last line first (what went wrong), then the line it names. int and str mean a number and some text.'},
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'try:\n    coins = int("ten")\n    print("paid")\nexcept ValueError:\n    print("not a number")'},
    choices: ['not a number', 'paid', 'paid, then not a number', 'It crashes with ValueError'], answer: 0,
    why: 'int("ten") fails, so Python jumps straight to except. The print("paid") line never runs.'},
   {kind: 'order', style: 'order', prompt: 'Tamsin’s rules for any crash. Put the steps in order.', lang: 'text',
    lines: ['Read the last line of the error', 'Go to the line number it names', 'Print the values just before that line', 'Change one thing and run it again'],
    why: 'Find what broke, find where, look at the real values, then change one thing at a time so you know what fixed it.'},
  ]},
 // ---------- Gearwharf Harbor (unit 7) ----------
 {id: 'q.borrowed-tools', unit: 'py.u07', npc: 'dov', needs: 'started', title: 'Dov’s borrowed tools',
  ask: 'Every tool on this rack came from someone else. Show me you know how to borrow one properly.',
  thanks: 'Borrowed well. Now go and make something somebody else will want to borrow.',
  keepsake: {name: 'A well-worn spanner', about: 'Five owners. Each one left it slightly better.'},
  steps: [
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'import math\nprint(math.sqrt(16))'},
    choices: ['4.0', '4', '16', '256'], answer: 0, codeChoices: true,
    why: 'math.sqrt always gives back a float, so the square root of 16 prints as 4.0.'},
   {kind: 'choice', style: 'explain', prompt: 'After this line, how do you call choice?', code: {lang: 'python', text: 'from random import choice'},
    choices: ['choice(["a", "b"])', 'random.choice(["a", "b"])', 'random(choice(["a", "b"]))', 'You have to import random as well first'], answer: 0, codeChoices: true,
    why: 'from … import brings the name itself into your file, so you use it without random. in front.'},
   {kind: 'choice', style: 'explain', prompt: 'Why might a test start with random.seed(1)?', choices: ['So the “random” picks come out the same on every run, and the test can expect them', 'To make the picks more random', 'To pick only the number 1', 'Tests cannot import random without it'], answer: 0,
    why: 'A seed fixes where the sequence of random numbers starts. Same seed, same picks, every time.'},
  ]},
 // ---------- Ferrymoor (unit 8) ----------
 {id: 'q.edge-fares', unit: 'py.u08', npc: 'ansel', needs: 'started', title: 'Ansel’s edges',
  ask: 'Children under 12 ride for 2 coins, everyone else for 5. Where would a mistake hide? Let us look.',
  thanks: 'You went straight for the edges. Fifty years, never sunk, and that is the whole secret.',
  keepsake: {name: 'A ferry ticket stamped “12”', about: 'The age where most mistakes live.'},
  steps: [
   {kind: 'choice', style: 'explain', prompt: 'Which two ages test the edge of this rule best?', code: {lang: 'python', text: 'def fare(age):\n    if age < 12:\n        return 2\n    return 5'},
    choices: ['11 and 12', '5 and 40', '0 and 100', '12 and 13'], answer: 0,
    why: 'The rule changes between 11 and 12, so those two ages catch a < that should have been <=, or the other way.'},
   {kind: 'choice', style: 'predict', prompt: 'With fare as above, what happens when this runs?', code: {lang: 'python', text: 'assert fare(12) == 2'},
    choices: ['AssertionError, because fare(12) is 5', 'Nothing, the test passes', 'It prints 2', 'It prints False and carries on'], answer: 0,
    why: 'assert does nothing when the condition is true and stops with AssertionError when it is false.'},
   {kind: 'typed', style: 'trace', prompt: 'With fare as above, what is the value of this?', code: {lang: 'python', text: 'fare(11) + fare(12)'},
    label: 'Value', accept: ['7'],
    why: 'fare(11) is 2 and fare(12) is 5.'},
  ]},
 {id: 'q.marlo-git', unit: 'py.u08', npc: 'marlo', needs: 'started', title: 'Marlo’s tongue: the ferry log',
  ask: 'Ansel keeps a log of every change to his ferry. Programmers keep one too, with a tool called Git. Want to see?',
  thanks: 'Tested, staged, committed. If anything breaks, you can see exactly what changed. Corvane never had that.',
  keepsake: {name: 'A logbook with a ribbon', about: 'Every page has a date and one sentence: what changed and why.'},
  steps: [
   {kind: 'choice', style: 'compare', prompt: 'These are commands typed in a terminal. What does the last one do?', code: {lang: 'shell', text: 'git add fare.py\ngit commit -m "Charge 2 coins under age 12"'},
    choices: ['Saves a snapshot of fare.py’s changes in the project’s history, with that message', 'Runs fare.py', 'Deletes the old fare.py', 'Sends fare.py to Ansel'], answer: 0,
    why: 'A commit records what changed and why. git add picks which changes go in it.'},
   {kind: 'order', style: 'order', prompt: 'Put these in the order you would type them after fixing fare.py.', lang: 'shell',
    lines: ['git status', 'git add fare.py', 'git commit -m "Fix the fare at age 12"'],
    why: 'Look at what changed, choose what to include, then save it with a message.'},
   {kind: 'choice', style: 'explain', prompt: 'Why run your tests before you commit?', choices: ['So each snapshot in the history is one you know works', 'Git will not commit untested files', 'Tests make the commit smaller', 'Commits delete tests'], answer: 0,
    why: 'Git saves whatever you give it. Testing first means you can go back to any commit and trust it.'},
  ]},
 // ---------- The Drowned Stacks (unit 9) ----------
 {id: 'q.soggy-save', unit: 'py.u09', npc: 'wren', needs: 'started', gift: 'lumen', title: 'Wren’s soggy save',
  ask: 'I brought up a save file from the deep shelf. Help me read it before it dries out and cracks.',
  thanks: 'It opened! And look who was paused inside it. Lumen has been waiting years for someone to load that file.',
  keepsake: {name: 'A dried-out save crystal', about: 'It hums when you hold it. Wren says that is the data.'},
  steps: [
   {kind: 'typed', style: 'trace', prompt: 'What does this print?', code: {lang: 'python', text: 'import json\nsave = json.loads(\'{"level": 3, "items": ["key", "map"]}\')\nprint(save["items"][1])'},
    label: 'Printed text', accept: ['map'],
    why: 'json.loads turns JSON text into Python: a dictionary with a list inside. items[1] is the second item.'},
   {kind: 'choice', style: 'explain', prompt: 'Why open files with with?', code: {lang: 'python', text: 'with open("save.json") as f:\n    text = f.read()'},
    choices: ['It closes the file for you when the block ends, even if something goes wrong', 'It makes reading faster', 'Files cannot be opened without it', 'It checks the file is valid JSON'], answer: 0,
    why: 'Leaving files open can lose data. with closes the file as soon as the indented block is done.'},
   {kind: 'choice', style: 'predict', prompt: 'What type of value does json.dumps give back?', code: {lang: 'python', text: 'json.dumps({"hp": 10})'},
    choices: ['A string of text: \'{"hp": 10}\'', 'A dictionary', 'A file', 'The number 10'], answer: 0,
    why: 'dumps turns Python into JSON text, ready to write to a file. loads goes the other way.'},
  ]},
 // ---------- Signalspire (unit 10) ----------
 {id: 'q.intercepted', unit: 'py.u10', npc: 'ren', needs: 'started', title: 'Ren’s intercepted message',
  ask: 'Another message from the grey. Tidy it, find the numbers, stitch it back together. Go!',
  thanks: 'Faster than me. Annoying. Brilliant. Here, have a spare cipher wheel.',
  keepsake: {name: 'A spare cipher wheel', about: 'Ren has eleven. This one squeaks.'},
  steps: [
   {kind: 'typed', style: 'trace', prompt: 'What does this print?', code: {lang: 'python', text: 'print("  HUSH AT DAWN ".strip().lower())'},
    label: 'Printed text', accept: ['hush at dawn'],
    why: 'strip removes spaces at the ends only, and lower makes every letter small.'},
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'import re\nprint(re.findall(r"\\d+", "Shard 7 at gate 12"))'},
    choices: ['[\'7\', \'12\']', '[7, 12]', '[\'7\', \'1\', \'2\']', '19'], answer: 0, codeChoices: true,
    why: '\\d+ means one or more digits together, so 12 is one match. findall always gives back strings.'},
   {kind: 'typed', style: 'trace', prompt: 'What does this print?', code: {lang: 'python', text: 'print("-".join(["north", "east", "gate"]))'},
    label: 'Printed text', accept: ['north-east-gate'],
    why: 'join puts the string before the dot between each item, not at the ends.'},
  ]},
 // ---------- The Kindred Forge (unit 11) ----------
 {id: 'q.blueprint', unit: 'py.u11', npc: 'ilse', needs: 'started', title: 'Ilse’s blueprint',
  ask: 'A blueprint is a class. Every hero made from it gets their own copy of everything. Let us check you believe that.',
  thanks: 'One design, many heroes, each with their own scars. You understand the forge.',
  keepsake: {name: 'A blueprint fragment', about: 'Just the corner with the signature. Ilse signed it for you.'},
  steps: [
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'class Hero:\n    def __init__(self, name):\n        self.name = name\n        self.hp = 10\n\na = Hero("Ash")\nb = Hero("Bo")\nb.hp = 4\nprint(a.hp, b.hp)'},
    choices: ['10 4', '4 4', '10 10', '4 10'], answer: 0, codeChoices: true,
    why: 'Each object has its own hp. Changing b.hp does not touch a.'},
   {kind: 'choice', style: 'explain', prompt: 'Inside a method, what is self?', choices: ['The particular object the method was called on', 'The class itself', 'A copy of every object made so far', 'A keyword that makes a method private'], answer: 0,
    why: 'When you call b.heal(), Python passes b in as self, so the method works on that one hero.'},
   {kind: 'order', style: 'order', prompt: 'Put the lines in order so it prints 0.', lang: 'python',
    lines: ['class Counter:', '    def __init__(self):', '        self.count = 0', 'c = Counter()', 'print(c.count)'],
    why: 'The class has to exist before you make an object from it, and the object before you read its count.'},
  ]},
 // ---------- The Keystone (unit 12) ----------
 {id: 'q.corvane-checks', unit: 'py.u12', npc: 'corvane', needs: 'done', gift: 'shard', title: 'Corvane’s first lesson',
  ask: 'I wrote my first test. It is probably wrong. Will you check my thinking, the way nobody checked mine?',
  thanks: 'Thank you. I would have been sure, and wrong. I carved this guardian from the last sliver. It should go with someone who tests.',
  keepsake: {name: 'A sliver of the Keystone', about: 'Warm, humming, and running. Corvane gave it freely.'},
  steps: [
   {kind: 'choice', style: 'explain', prompt: 'Corvane asks: “Why test a fix I am certain of?”', choices: ['Being certain is a feeling; a test is evidence anyone can rerun', 'You don’t need to if you are certain', 'Tests make code run faster', 'So the fix looks more professional'], answer: 0,
    why: 'Corvane’s untested fix broke a world. A test turns “I think it works” into “here is how we know”.'},
   {kind: 'order', style: 'order', prompt: 'Corvane wants to try again, properly. Put the steps in order.', lang: 'text',
    lines: ['Plan what the program must do', 'Build it in small pieces', 'Test each piece, edges first', 'Explain how it works to someone else'],
    why: 'Plan, build, test, explain: the four things that held the Keystone together.'},
   {kind: 'choice', style: 'explain', prompt: 'Your program passes all your tests, but a friend finds a bug. What is the best next step?', choices: ['Write a test that shows the bug, then fix the code until it passes', 'Fix it quickly and move on', 'Delete the tests that missed it', 'Tell your friend they used it wrong'], answer: 0,
    why: 'The new test proves the fix and makes sure the same bug can never quietly come back.'},
  ]},
 // ---------- The Quiet Archive (after the Keystone): sorting ----------
 {id: 'q.shuffled-shelf', unit: 'py.archive', npc: 'lark', needs: 'started', title: 'Lark’s shuffled shelf',
  ask: 'This shelf was alphabetical before the Shattering. Python can sort it in one line, but it has opinions. Check them with me first?',
  thanks: 'Capitals first, sort() hands back nothing, and key changes what gets compared. I wrote it on my arm. Here, have the pencil.',
  keepsake: {name: 'Lark’s shelving pencil', about: 'Worn down to a stub from years of catalogue cards. It still smells of cedar.'},
  steps: [
   {kind: 'choice', style: 'predict', prompt: 'What does this print?', code: {lang: 'python', text: 'shelf = ["moss", "Corvane", "pip", "Ansel"]\nprint(sorted(shelf))'},
    choices: ["['Ansel', 'Corvane', 'moss', 'pip']", "['Ansel', 'Corvane', 'Moss', 'Pip']", "['Ansel', 'moss', 'Corvane', 'pip']", "['pip', 'moss', 'Corvane', 'Ansel']"], answer: 0, codeChoices: true,
    why: 'sorted() returns a new list in order. Text is compared letter by letter by character code, and every capital comes before every lowercase letter, so Ansel and Corvane go first. The names keep their own case.'},
   {kind: 'choice', style: 'debug', prompt: 'Lark expected [1, 2, 3] but this prints None. What is wrong?', code: {lang: 'python', text: 'books = [3, 1, 2]\nbooks = books.sort()\nprint(books)'},
    choices: ['.sort() sorts the list in place and returns None, so the second line replaces the list with None', '.sort() only works on text, not numbers', 'print() cannot show a sorted list', 'The list needs to be made with sorted() first'], answer: 0,
    why: 'list.sort() changes the list itself and returns None. Either write books.sort() on its own line, or use books = sorted(books), which returns a new sorted list.'},
   {kind: 'choice', style: 'predict', prompt: 'key=len sorts by length instead of alphabet. What does this print?', code: {lang: 'python', text: 'print(sorted(["fig", "kiwi", "apple", "date"], key=len))'},
    choices: ["['fig', 'kiwi', 'date', 'apple']", "['fig', 'date', 'kiwi', 'apple']", "['apple', 'date', 'fig', 'kiwi']", "['apple', 'kiwi', 'date', 'fig']"], answer: 0, codeChoices: true,
    why: 'The lengths are 3, 4, 5 and 4. kiwi and date tie at 4, and Python’s sort is stable: ties keep the order they started in, so kiwi stays before date.'},
  ]},
 {id: 'q.one-swap', unit: 'py.archive', npc: 'tumble', needs: 'started', gift: 'riffle', title: 'Tumble’s one-swap rule',
  ask: '*click* RULE: find the smallest card left, swap it to the front of the unsorted part, repeat. *whirr* My gears forgot the order. Rebuild me?',
  thanks: '*click* SORTER RESTORED. *whirr* Riffle has been folding itself out of spare cards to watch you work. It would like to come with you.',
  keepsake: {name: 'A brass comparison cog', about: 'From Tumble’s spare-parts drawer. It turns one notch for every pair of cards compared.'},
  steps: [
   {kind: 'order', style: 'order', prompt: 'Put Tumble’s lines in order: for each place, find the smallest card from there on, then swap it into that place.', lang: 'python',
    lines: ['for i in range(len(cards)):', '    smallest = i', '    for j in range(i + 1, len(cards)):', '        if cards[j] < cards[smallest]:', '            smallest = j', '    cards[i], cards[smallest] = cards[smallest], cards[i]'],
    why: 'The outer loop picks each place in turn. The inner loop only looks at cards after it, remembering where the smallest is, and the swap happens once per place, after the inner loop ends. This is called selection sort.'},
   {kind: 'typed', style: 'trace', prompt: 'Tumble runs two passes of that sort on cards = [4, 6, 2, 5]. What is the list after the second pass?', code: {lang: 'python', text: 'cards = [4, 6, 2, 5]\n# pass 1: i = 0\n# pass 2: i = 1'},
    label: 'The list after two passes', accept: ['[2, 4, 6, 5]', '[2,4,6,5]', '2, 4, 6, 5', '2 4 6 5'],
    why: 'Pass 1 finds 2, the smallest, and swaps it with 4: [2, 6, 4, 5]. Pass 2 looks from place 1 on, finds 4, and swaps it with 6: [2, 4, 6, 5].'},
   {kind: 'choice', style: 'explain', prompt: 'Corvane asks: “After pass number k, what can we be sure of, every time?”', choices: ['The first k places hold the k smallest cards, in order', 'The whole list is sorted', 'The largest card is at the end', 'Exactly k cards have moved'], answer: 0,
    why: 'Each pass puts the smallest remaining card in the next place, so the front part only grows and is always sorted. A fact that stays true on every pass is a loop invariant, and it is how you know the sort works.'},
  ]},
 {id: 'q.catalogue', unit: 'py.archive', npc: 'corvane', needs: 'started', title: 'Corvane’s catalogue',
  ask: 'I kept a catalogue of everything I ever paused. I want to find each thing and wake it. First it must be in order. Check my thinking?',
  thanks: 'Sorted, searched, and the far islands’ tongue explained. I will wake them one by one, and test each one. Take the key. The Archive stays open.',
  keepsake: {name: 'The Archive key', about: 'Heavy, plain iron. Corvane never used it to lock anything again.'},
  steps: [
   {kind: 'choice', style: 'compare', prompt: 'Marlo sent a note from a far island. Why does JavaScript put 10 before 9 here, when Python’s sorted([10, 9, 1]) gives [1, 9, 10]?', code: {lang: 'javascript', text: '[10, 9, 1].sort()\n// gives [1, 10, 9]'},
    choices: ['By default JavaScript’s sort compares values as text, and "10" comes before "9" letter by letter', 'JavaScript sorts from largest to smallest', 'JavaScript can only sort a list once', 'The 10 is stored as a decimal'], answer: 0,
    why: 'Without a compare function, JavaScript turns the values into text and compares them, so "10" < "9" just like sorted(["10", "9"]) in Python. In JavaScript, [10, 9, 1].sort((a, b) => a - b) sorts them as numbers.'},
   {kind: 'choice', style: 'predict', prompt: 'Each card is a (shelf, slot) pair. Tuples sort by their first item, then the next on a tie. What does this print?', code: {lang: 'python', text: 'cards = [("b", 2), ("a", 3), ("b", 1)]\nprint(sorted(cards))'},
    choices: ["[('a', 3), ('b', 1), ('b', 2)]", "[('b', 1), ('b', 2), ('a', 3)]", "[('a', 3), ('b', 2), ('b', 1)]", "[('b', 1), ('a', 3), ('b', 2)]"], answer: 0, codeChoices: true,
    why: 'Shelf "a" comes first. The two "b" cards tie on the shelf, so their slots decide: 1 before 2.'},
   {kind: 'choice', style: 'explain', prompt: 'The catalogue has 100,000 cards. Why sort it once before searching it many times?', choices: ['A sorted list can be searched by halving, so about 17 looks find any card instead of up to 100,000', 'Sorting makes the list shorter', 'Python can only search a sorted list', 'Searching a sorted list never needs a loop'], answer: 0,
    why: 'Binary search checks the middle card and throws away the half that cannot hold the target. Halving 100,000 reaches one card in about 17 steps, but it only works when the list is in order.'},
  ]},
];

// ---------- Rules, as pure functions ----------

export type RegionProgress = 'done' | 'started' | 'open' | 'soon';
export type Journal = Record<string, {mastered: string}>;
export type QuestStatus = 'locked' | 'available' | 'mastered';

export function questsFor(unit: string, npc?: NpcId) { return QUESTS.filter(q => q.unit === unit && (!npc || q.npc === npc)); }

export function peopleIn(unit: string, region: RegionProgress) { return (PEOPLE[unit] ?? []).filter(p => !p.afterUnit || region === 'done'); }

/** What a person says on walking up, by how far the region has got. */
export function greeting(person: Person, region: RegionProgress) { const g = person.greet ?? NPCS[person.npc].greet; return region === 'soon' ? g.open : g[region]; }

export function questStatus(quest: Quest, region: RegionProgress, journal: Journal): QuestStatus {
 if (journal[quest.id]) return 'mastered';
 const open = quest.needs === 'done' ? region === 'done' : region === 'done' || region === 'started';
 return open ? 'available' : 'locked';
}

/** Typed answers: case, surrounding quotes and spaces at the ends do not matter. */
export function normalize(text: string) { return text.trim().replace(/^(['"])(.*)\1$/, '$2').trim().toLowerCase(); }

export function isRight(step: Step, answer: number | string | string[]): boolean {
 if (step.kind === 'choice') return answer === step.answer;
 if (step.kind === 'typed') return typeof answer === 'string' && step.accept.some(a => normalize(a) === normalize(answer));
 return Array.isArray(answer) && answer.length === step.lines.length && answer.every((l, i) => l === step.lines[i]);
}

/** A small seeded generator, so a shuffle is the same for one attempt and different for the next. */
export function shuffled<T>(items: T[], seed: number): T[] {
 const out = items.slice();
 let s = (seed * 2654435761) >>> 0 || 1;
 const next = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
 for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
 return out;
}

/** Lines for an order step, never already in the right order. */
export function scrambled(lines: string[], seed: number): string[] {
 let out = shuffled(lines, seed);
 if (lines.length > 1 && out.every((l, i) => l === lines[i])) out = [...out.slice(1), out[0]];
 return out;
}

/** Choice positions in the order shown: shown[k] is the index of the choice in the k-th place. */
export function choiceOrder(step: ChoiceStep, seed: number): number[] { return shuffled(step.choices.map((_, i) => i), seed); }

/** Mastered means every step right in one attempt. */
/** Companions given for mastered sidequests. */
export function giftsIn(journal: Journal): CompanionId[] { return QUESTS.filter(q => q.gift && journal[q.id]).map(q => q.gift!); }

export function mastered(results: boolean[], quest: Quest) { return results.length === quest.steps.length && results.every(Boolean); }

// ---------- The journal, kept in this browser only ----------

export const JOURNAL_KEY = 'pa.sidequests.v1';
export function readJournal(): Journal {
 try { const raw = JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? '{}'); return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; } catch { return {}; }
}
export function recordMastery(journal: Journal, questId: string, when: Date = new Date()): Journal {
 if (journal[questId]) return journal;
 const next = {...journal, [questId]: {mastered: when.toISOString().slice(0, 10)}};
 try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(next)); } catch { /* private mode: keep it for this visit */ }
 return next;
}
