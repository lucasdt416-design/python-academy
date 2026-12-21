// The story of the game: what happens when you wake up, talk to someone, look at something, or step
// somewhere. Each scene is a short async script over the engine's Ctx (game.tsx), so it reads like a
// screenplay. Flags (kept with the save) remember what has happened.
//
// The order, like the first hour of a Pokémon game:
//   your room → downstairs (Mom) → Firstlight → Moss's lab: Pip, pick a starter, Kit picks Embi and
//   challenges you (the first battle teaches print() as it goes) → relight the village's five lamps
//   (each lamp is one lesson of unit 1, played inside the game) → wild Inkwisps on Route 1 and trainer
//   Bram ask about what you learned → all five lit: the Hushwarden rises from the well → Moss gives you
//   the Town Map → the ferry north to Tallywater Shoals.
import type {Avatar} from '../avatar';
import {COMPANIONS, elementOf, type CompanionId, type Element} from '../battle-rules';
import type {Unit} from '../catalog-data';
import {CREATURE_NAMES} from '../creatures';
import type {Facing} from './art';
import type {Foe, LocalCard, Outcome, Teach} from './battle';
import {LOOKS, LOST, TOWN_NAMES, RESIDENT_NAMES, ROUTE_TRAINERS} from './maps';
import {NPCS, greeting, questStatus, questsFor, readJournal, type NpcId} from '../sidequests';
import {regionFor, SPEAKERS, LESSON_BEATS} from '../story';
import {TAUNTS} from '../play';
import {beatenLines, challengeLines, rivalLevel} from '../rival';
import type {Sfx} from '../sound';
import {exampleNeedsFullPage, needsFullPage, teachLines, type GameLesson} from './lesson-data';
import type {BenchEnd, BenchMode} from './workbench';

export type Ctx = {
 say: (who: string | null, text: string) => Promise<void>;
 ask: (text: string, options: string[], who?: string | null) => Promise<number>;
 walk: (id: string, path: Facing[]) => Promise<void>;
 face: (id: string, dir: Facing) => void;
 /** A trainer who has seen you walks up until they stand next to you. */
 approach: (id: string) => Promise<void>;
 faceEachOther: (id: string) => void;
 has: (flag: string) => boolean; set: (flag: string) => void; unset: (flag: string) => void;
 place: () => string; at: () => {x: number; y: number};
 warp: (to: string, x: number, y: number, dir: Facing) => Promise<void>;
 battle: (foe: Foe, opts?: {cards?: LocalCard[]; teach?: Record<string, Teach>; canRun?: boolean}) => Promise<Outcome>;
 lesson: (id: string) => Promise<void>;
 /** A lesson's content, for teaching it in the world (null if it can't load: the full page is used instead). */
 lessonData: (id: string) => Promise<GameLesson | null>;
 /** The lamp's workbench for one code card of a lesson; resolves with how it was left. */
 bench: (lesson: GameLesson, mode: BenchMode, where: {lampNo: number; lamps: number; guide: string}) => Promise<BenchEnd>;
 boss: (id: string) => Promise<void>;
 quests: (unit: string, npc: string) => Promise<void>;
 /** The lessons this place's lamps stand for, in order. */
 lamps: () => {id: string; title: string}[];
 refresh: () => Promise<string[]>;
 done: () => string[];
 starter: () => CompanionId | null; setStarter: (id: CompanionId) => void;
 team: () => CompanionId[];
 student: () => boolean;
 units: () => Unit[];
 sfx: (s: Sfx) => void; wait: (ms: number) => Promise<void>;
 redraw: () => void;
};

/** Firstlight's five lamps, in order: unit 1's lessons. */
export const LAMP_LESSONS = ['hello', 'variables', 'input', 'choices', 'adventure'];
const LAMP_TITLES = ['Open the story', 'Create your hero', 'Meet the player', 'Choose a path', 'Launch your adventure'];
const avatar = (id: keyof typeof LOOKS): Avatar => ({...LOOKS[id], item: 'none', outfit_style: 'jacket'});

// ---------- the first battle: Moss coaches you through print() while Kit's Embi attacks
const card = (id: string, kind: LocalCard['kind'], prompt: string, code: string, options: string[], answer: number, why: string, tip: string): LocalCard =>
 ({id: `tutorial.${id}`, lesson: 'tutorial', kind, prompt, code, options, answer, why, tip});
export const TUTORIAL: LocalCard[] = [
 card('print', 'predict', 'What does this line show on the screen?', 'print("Go, Pip!")', ['Go, Pip!', 'print("Go, Pip!")', 'Pip'], 0,
  'print() shows whatever is inside the quotes, exactly as written, without the quotes.',
  'Your companion listens to Python. print() makes it say something out loud: what is inside the quotes appears on the screen.'),
 card('order', 'predict', 'Which message appears first?', 'print("Ready...")\nprint("Attack!")', ['Ready...', 'Attack!'], 0,
  'Python runs lines from top to bottom, one at a time.',
  'A program is a list of steps. Python follows them in order, top to bottom.'),
 card('quotes', 'bug', 'This should print the word Kit. Which line has the bug?', 'print("Hello")\nprint(Kit)', ['Line 1: print("Hello")', 'Line 2: print(Kit)'], 1,
  'Text needs quotes. Without them, Python looks for a name called Kit, and there isn’t one.',
  'Text goes in quotes. Without quotes, Python thinks it is a name for something it should already know.'),
 card('fill', 'fill', 'Fill the blank to make the message appear.', '____("Pip, use Petal Pounce!")', ['print', 'say', 'show'], 0,
  'print is the Python word for showing a message.', 'Last one! Which word shows a message?'),
];

export const TUTORIAL_TEACH: Record<string, Teach> = {
 tutorial: {title: 'print() makes Python talk', concept: 'Output · print()', learn: 'print() shows a message on the screen. Whatever is inside the quotes comes out exactly as written, minus the quotes. When there are several lines, Python runs them in order, top to bottom.', example: 'print("Hello!")\nprint("I am Pip.")', output: 'Hello!\nI am Pip.'},
};

// ---------- the Quiet Crew's grunts: each battle teaches one idea first, then asks about it
const crewCard = (lesson: string, id: string, kind: LocalCard['kind'], prompt: string, code: string, options: string[], answer: number, why: string, tip: string): LocalCard =>
 ({id: `${lesson}.${id}`, lesson, kind, prompt, code, options, answer, why, tip});
export const CREW_TEACH: Record<string, Teach> = {
 'crew.vars': {title: 'Variables: names that hold things', concept: 'Variables', learn: 'A variable is a name that holds a value. pet = "Dot" puts the text "Dot" in a box labelled pet. After that, print(pet) shows Dot. No quotes around pet: it’s a name, so Python looks inside the box.', example: 'pet = "Dot"\nprint(pet)', output: 'Dot'},
 'crew.join': {title: 'Gluing text together with +', concept: 'Strings · +', learn: 'Put + between two pieces of text and Python glues them into one. "Quiet" + "Crew" makes QuietCrew. It never adds a space for you, so put the space inside the quotes yourself: "Quiet " + "Crew".', example: 'name = "Dot"\nprint("Go, " + name + "!")', output: 'Go, Dot!'},
};
const DORRIT: LocalCard[] = [
 crewCard('crew.vars', 'box', 'predict', 'What does this show?', 'pet = "Dot"\nprint(pet)', ['Dot', 'pet', '"Dot"'], 0,
  'pet holds "Dot", so print(pet) shows what’s inside: Dot.', 'pet has no quotes, so Python opens the box called pet.'),
 crewCard('crew.vars', 'newest', 'predict', 'Dorrit changed her mind. What shows?', 'crew = "Quiet"\ncrew = "Loud"\nprint(crew)', ['Loud', 'Quiet', 'QuietLoud'], 0,
  'A variable only keeps its newest value. Line 2 swapped "Quiet" out for "Loud".', 'Lines run top to bottom. What’s in the box by the time print() runs?'),
 crewCard('crew.vars', 'quotes', 'bug', 'This should show Dot. Which line has the bug?', 'name = "Dot"\nprint("name")', ['Line 1: name = "Dot"', 'Line 2: print("name")'], 1,
  'With quotes, "name" is just the word name. Drop the quotes and Python looks inside the variable.', 'Quotes mean “exactly this text”. Does line 2 want the word, or what the box holds?'),
];
const SMALLS: LocalCard[] = [
 crewCard('crew.join', 'glue', 'predict', 'What does this show?', 'print("Quiet" + "Crew")', ['QuietCrew', 'Quiet Crew', 'Quiet+Crew'], 0,
  '+ glues text exactly as it is. No space was in the quotes, so none appears.', 'Does + add a space? Look very closely at the quotes.'),
 crewCard('crew.join', 'blank', 'fill', 'Fill the blank so it shows Go, Dot!', 'name = "Dot"\nprint("Go, " ____ name + "!")', ['+', '-', '*'], 0,
  '+ joins text: "Go, " + name + "!" makes Go, Dot!', 'Which symbol glues two bits of text together?'),
 crewCard('crew.join', 'twice', 'predict', 'Smalls tries to shush you. What shows?', 'a = "sh"\nprint(a + a + "!")', ['shsh!', 'sh sh!', 'a + a + !'], 0,
  'a holds "sh". Glue it twice, then "!" on the end: shsh!', 'Swap each a for what it holds, then glue it all together.'),
];
const crewLook = (id: 'fitch' | 'dorrit' | 'smalls'): Avatar => ({...LOOKS[id], outfit: 'slate', hat: 'none', item: 'none', outfit_style: 'hoodie'});

const kitFoe: Foe = {kind: 'tutorial', unit: 'py.u01', name: 'Embi', sprite: '/battle/embi.svg', element: 'ember', companion: 'embi', trainer: {name: 'Kit', look: avatar('kit')}};

// ---------- towns: place 'town:i' is unit i+1's town
const townOf = (place: string): number | null => { const m = /^town:(\d+)$/.exec(place); return m ? Number(m[1]) : place === 'firstlight' ? 0 : null; };
const unitDone = (c: Ctx, i: number) => { const u = c.units()[i]; return !!u && u.lessons.length > 0 && u.lessons.every(l => c.done().includes(l.id)); };
const unitStarted = (c: Ctx, i: number) => { const u = c.units()[i]; return !!u && u.lessons.some(l => c.done().includes(l.id)); };
const stateOf = (c: Ctx, i: number) => unitDone(c, i) ? 'done' as const : unitStarted(c, i) ? 'started' as const : 'open' as const;
/** A town is on your map (and the ferry goes there) once you've finished a lesson in the town before it. */
export const reachable = (c: Ctx, i: number) => i === 0 || unitStarted(c, i - 1) || unitStarted(c, i);
const speakerName = (who: string) => (SPEAKERS as Record<string, {name: string}>)[who]?.name || who;
const EMBI = ['Embi', 'Embi', 'Coralflare', 'Coralflare', 'Reefdrake'];
const embiName = (lvl: number) => EMBI[Math.min(lvl, 4)];
const embiSprite = (lvl: number) => lvl >= 4 ? '/battle/evo/embi-3.svg' : lvl >= 2 ? '/battle/evo/embi-2.svg' : '/battle/embi.svg';

// ---------- scenes
export const STORY = {
 /** Who wears a "!": someone with something new to say. */
 marked(c: Ctx, id: string): boolean {
  if (id === 'mom') return !c.has('mom-talked');
  if (id === 'moss') return c.place() === 'lab' && !!c.starter() && !c.has('moss-lamps');
  if (id === 'bram') return !c.has('beat-bram');
  if (id.startsWith('tr:')) return !c.has(`beat:${id}`);
  if (id === 'fitch') return c.has('crew-beaten');
  if (id === 'pell-r1') return c.has('dot-free');
  if (id === 'moss' && c.has('dot-home') && !c.has('moss-crew')) return true;
  const t = townOf(c.place());
  if (id === 'kit') return !!t;
  if (t && (NPCS as Record<string, unknown>)[id]) { const u = c.units()[t]; return !!u && questsFor(u.id, id as NpcId).some(q => questStatus(q, stateOf(c, t), readJournal()) === 'available'); }
  return false;
 },

 lampDone(place: string, i: number, done: string[]): boolean { return place === 'firstlight' && done.includes(LAMP_LESSONS[i]); },

 async intro(c: Ctx) {
  await c.wait(400);
  await c.say(null, '...');
  await c.say(null, 'Morning light spills across your room. Your alarm clock is blinking 00:00. It never does that.');
  await c.say(null, 'Last night every lamp in Firstlight Village went dark at once. Moss said to come to his lab first thing. (Was that a dream? It felt like a very crackly dream.)');
  c.set('woke');
 },

 /** Flags that follow from your progress: the roads to every town on your map are open. */
 sync(c: Ctx) { if (!c.units().length) return; TOWN_NAMES.forEach((_, k) => { if (k > 0 && reachable(c, k) && !c.has(`open:${k}`)) c.set(`open:${k}`); }); },

 async enter(c: Ctx, place: string) {
  STORY.sync(c);
  const r = /^route:(\d+)$/.exec(place);
  if (r && !c.has(`walked:${place}`)) { c.set(`walked:${place}`); await c.say(null, `Route ${Number(r[1]) + 1}. The road east to ${TOWN_NAMES[Number(r[1]) + 1]}. Trainers like to wait where the road bends.`); }
  if (place === 'hollow' && !c.has('hollow-seen')) { c.set('hollow-seen'); await c.say(null, 'Whisper Hollow. Water drips somewhere in the dark. Somewhere else, someone is trying very hard not to sneeze.'); }
  if (place === 'lab' && !c.starter() && !c.has('lab-intro')) await labIntro(c);
  const t = townOf(place);
  if (t && !c.has(`visited:${t}`)) {
   c.set(`visited:${t}`);
   const story = regionFor(c.units()[t]?.id ?? '');
   for (const line of story?.intro ?? [{who: 'narrator', text: `${TOWN_NAMES[t]}. Grey and quiet, like every town the Hush has touched.`}]) await c.say(line.who === 'narrator' ? null : speakerName(line.who), line.text);
  }
  if (t && unitStarted(c, t) && !c.has(`kit-beat:${t}`)) c.set(`kit-waits:${t}`);
  if (place === 'firstlight' && !c.has('seen-village')) {
   c.set('seen-village');
   await c.say(null, 'Firstlight Village. Every lamp along the lanes stands dark and grey, like someone pressed pause on the whole place.');
  }
 },

 async trigger(c: Ctx, id: string) {
  if (id === 'leave-north' && !c.starter()) {
   await c.say('Moss', 'Wait! Hold on! Don’t go out there on your own!');
   await c.say('Moss', 'The tall grass is full of wild creatures, and since last night they’re all Hushed and VERY grumpy. Nobody goes out there without a companion. Come on, lab. Now. Chop chop.');
   await c.warp('lab', 5, 6, 'up');
   await labIntro(c);
  } else if (id === 'theft' && c.starter() && !c.has('theft-seen')) await theft(c);
  else if (id === 'ambush' && c.has('theft-seen') && !c.has('ambush')) await ambush(c);
  else if (id === 'leave-north' && !c.has('ferry-open')) {
   // free to go: route 1 is open; nothing to stop you
  }
 },

 async talk(c: Ctx, id: string) {
  const units = c.units(), lit = LAMP_LESSONS.filter(l => c.done().includes(l)).length;
  if (id.startsWith('tr:')) { await routeTrainer(c, id); return; }
  if (id.startsWith('ranger:')) {
   const k = Number(id.split(':')[1]) + 1;
   await c.say('Route ranger', `The road to ${TOWN_NAMES[k]} is still grey and overgrown. Nobody gets through until the Hush lifts a little.`);
   await c.say('Route ranger', `Finish a lesson in ${TOWN_NAMES[k - 1]} and Moss will chart the way. Then I'll wave you through.`);
   return;
  }
  if (id === 'fitch') { await fitchScene(c); return; }
  if (id === 'dorrit' || id === 'smalls') {
   await c.say(id === 'dorrit' ? 'Grunt Dorrit' : 'Grunt Smalls', id === 'dorrit' ? 'Don’t look at me. I’m sulking. Quietly.' : 'Do you think the boss gives refunds on hoodies?');
   return;
  }
  if (id === 'pell-r1') { await pellAtCave(c); return; }
  switch (id) {
   case 'mom':
    if (!c.starter()) {
     await c.say('Mom', 'Morning, sleepyhead! Moss knocked twice already. Then he knocked on the window. Then he tried the chimney, I think.');
     await c.say('Mom', 'He’s at his lab, the one with the blue roof. Something about the lamps. Go on, I’ll keep your toast warm. Ish.');
    } else {
     await c.say('Mom', `Oh! Is that ${COMPANIONS[c.starter()!].name}? Hello, ${COMPANIONS[c.starter()!].name}! Do you eat toast? Everyone eats toast.`);
     await c.say('Mom', 'You look worn out, love. Sit down a second.');
     c.sfx('heal'); await c.say(null, 'Your team is fully rested!');
     await c.say('Mom', 'Come home whenever you need to. And wear a jacket. And light those lamps!');
    }
    c.set('mom-talked');
    return;
   case 'moss':
    if (!c.starter()) { await labIntro(c); return; }
    if (c.has('dot-home') && !c.has('moss-crew')) { await mossOnTheCrew(c); return; }
    if (lit < LAMP_LESSONS.length) {
     await c.say('Moss', lit === 0 ? 'The lamps, apprentice! Walk up to the one by the well and press A. I’ll teach you a little Python, then you write the program that wakes it.' : `${lit} of 5 lamps lit! Keep going. The tall grass north of here should be stirring now: your answers work on the creatures there.`);
     c.set('moss-lamps');
    } else if (!c.has('town-map')) {
     await c.say('Moss', 'Every lamp in Firstlight, lit by you! I knew it. I mean, I hoped it. I wrote it down as a prediction. Afterwards.');
     await c.say('Moss', 'Take this: my Town Map! It shows the islands, and every town you’ve woken up. Please don’t lose it. It’s my only one. I drew it on a napkin and then very carefully copied it.');
     c.sfx('fanfare'); await c.say(null, 'You got the Town Map! Open it from the Menu.');
     c.set('town-map');
    } else await c.say('Moss', 'The ferry at the top of Route 1 runs north to Tallywater Shoals. Oriel lives there. She asks riddles. Answer them or she’ll just keep asking.');
    return;
   case 'aide':
    await c.say('Lab aide', c.starter() ? 'Companions grow closer the more you battle together, and they change how they look as they grow. But nobody gets an unfair edge. No shortcuts, no paying to win. Moss would faint.' : 'Moss has been up all night. He made coffee four times and drank it zero times. The three companions on the table are waiting for you.');
    return;
   case 'kit': {
    const t = townOf(c.place());
    if (!t) { await c.say('Kit', 'Hey, slowpoke. They’re companions, not a dessert menu. Pick already!'); return; }
    for (const l of challengeLines(t)) await c.say('Kit', l.text);
    const lvl = rivalLevel(t);
    const r = await c.battle({kind: 'trainer', unit: c.units()[t].id, name: embiName(lvl), sprite: embiSprite(lvl), element: 'ember', companion: 'embi', trainer: {name: 'Kit', look: avatar('kit')}}, {canRun: false});
    if (r === 'won') { for (const l of beatenLines(t)) await c.say('Kit', l.text); c.set(`kit-beat:${t}`); c.unset(`kit-waits:${t}`); }
    else await c.say('Kit', 'Ha! Embi wins this one. Go practise, then come back. I’ll be right here.');
    return;
   }
   case 'hollis':
    await c.say('Hollis', lit === 5 ? 'Every lamp is shining again. I could cry. I’m not crying. It’s the light.' : lit ? `I’m the lamplighter, and you’ve lit ${lit} of my lamps. ${5 - lit} to go! I’m keeping count. On my fingers.` : 'I’m Hollis, the lamplighter. Every lamp went out at midnight, even the one by the well that’s never gone out. My matches do nothing. It’s like the light forgot how.');
    return;
   case 'kid':
    await c.say('Pell', 'Moss says computers do EXACTLY what you tell them. So I told his computer to make me a sandwich. Nothing happened. I think I said it wrong.');
    return;
   case 'fisher':
    await c.say('Old Tamar', 'Fish aren’t biting. Even the fish are Hushed. I’ve been talking to them anyway. They’re good listeners. Too good.');
    return;
   case 'bram':
    if (c.has('beat-bram')) { await c.say('Trainer Bram', 'You beat me fair and square. I’m telling everyone it was a tie, though.'); return; }
    await bramBattle(c);
    return;
   case 'juniper':
    await c.say('Juniper', LAMP_LESSONS.some(l => c.done().includes(l))
     ? 'Hear that rustling? Inkwisps. Walk through the tall grass and they’ll pop out. Every battle asks about what you’ve learned, so it’s practice too.'
     : 'The tall grass is rustling, but the Inkwisps won’t come out for someone who hasn’t lit a lamp yet. They only answer to real code.');
    return;
   case 'ferry': await ferry(c); return;
   case 'resident': {
    const h = /^house:(\d+):([01])$/.exec(c.place()); if (!h) return;
    const t = Number(h[1]), u = c.units()[t], name = RESIDENT_NAMES[(t * 2 + Number(h[2])) % RESIDENT_NAMES.length];
    // the second house of each town past the first: someone lost something on the road here
    const lost = Number(h[2]) === 1 ? LOST[t - 1] : undefined;
    if (lost && !c.has(`returned:${t - 1}`)) {
     if (c.has(`found:${t - 1}`)) {
      await c.say(name, `Is that... my ${lost.thing}! You found it on Route ${t}?`);
      c.set(`returned:${t - 1}`); c.sfx('fanfare');
      await c.say(name, `${lost.why} Thank you. Here, take this ribbon, so everyone knows you helped.`);
      await c.say(null, `You got the ${TOWN_NAMES[t]} ribbon! It’s in your Bag.`);
      return;
     }
     c.set(`asked:${t - 1}`);
     await c.say(name, `Oh, a visitor. Sorry, I’m a little upset. I lost my ${lost.thing} somewhere on Route ${t}, on the way here.`);
     await c.say(name, `${lost.why} If you see it, would you bring it back?`);
     return;
    }
    const next = u?.lessons.find(l => !c.done().includes(l.id));
    if (!next) { await c.say(name, `Every lamp in ${TOWN_NAMES[t]} is lit. I keep the curtains open at night now, just to look.`); return; }
    await c.say(name, Number(h[2]) ? `You're the apprentice? Here's what the whole town is talking about: ${LESSON_BEATS[next.id] ?? next.title}` : `Make yourself at home. If you're looking for the next dark lamp, it's the one for ${next.title.toLowerCase()}.`);
    return;
   }
   default: {
    const t = townOf(c.place());
    const u = t ? c.units()[t] : undefined;
    if (!u || !(NPCS as Record<string, unknown>)[id]) return;
    const npc = id as NpcId, st = stateOf(c, t!);
    await c.say(NPCS[npc].name, greeting({npc}, st));
    const open = questsFor(u.id, npc).filter(q => questStatus(q, st, readJournal()) === 'available');
    if (open.length && (await c.ask(`${NPCS[npc].name} has a request: \u201c${open[0].title}\u201d. Help out?`, ['Help out', 'Maybe later'])) === 0) await c.quests(u.id, npc);
   }
  }
  void units;
 },

 async spot(c: Ctx, id: string) {
  if (id === 'pc') { await c.say(null, 'Your computer. A sticky note on the screen, in Moss’s scratchy writing: “Computers do exactly what you tell them. Learn to tell them well.”'); return; }
  if (id === 'tv') { await c.say(null, 'The news: “...lamps, bells and clocks across the archipelago stopped at midnight. Experts call it the Hush...”'); return; }
  if (id.startsWith('starter:')) { await pickStarter(c, id.split(':')[1] as CompanionId | 'none'); return; }
  if (id.startsWith('lamp:')) { await lamp(c, Number(id.split(':')[1])); return; }
  if (id === 'hall') { await hall(c); return; }
  if (id.startsWith('find:')) {
   const k = Number(id.split(':')[1]), lost = LOST[k];
   if (!lost || c.has(`found:${k}`)) return;
   c.set(`found:${k}`); c.sfx('select'); c.redraw();
   await c.say(null, `You found a ${lost.thing}!`);
   await c.say(null, c.has(`asked:${k}`) ? `It must be the one lost on the way to ${TOWN_NAMES[k + 1]}. Time to take it home.` : `Someone must be missing it. Maybe someone in ${TOWN_NAMES[k + 1]} knows whose it is.`);
   return;
  }
  if (id === 'cage') {
   if (c.has('dot-free')) return;
   if (!c.has('theft-seen')) return;
   if (!c.has('hollow-cleared')) { await c.say(null, 'A little wire cage. Two yellow eyes blink at you from inside. Grunt Fitch is watching you very closely.'); return; }
   c.set('dot-free'); c.sfx('fanfare'); c.redraw();
   await c.say(null, 'You flip the latch. Dot shoots out like a cork and does three happy loops around your head!');
   await c.say(null, 'Then Dot zooms off towards the entrance. Pell must be waiting outside.');
   return;
  }
  if (id === 'rest') { await c.say(null, 'A soft bed. You sit for a moment, and your team curls up beside you.'); c.sfx('heal'); await c.say(null, 'Your team is rested and ready!'); return; }
 },

 /** Talking to the companion that walks behind you. */
 async companion(c: Ctx, id: CompanionId) {
  const name = COMPANIONS[id].name, t = townOf(c.place()), place = t !== null ? TOWN_NAMES[t] : null;
  const lines = [
   place ? `${name} looks around ${place}, eyes wide.` : `${name} looks up at you, ready for anything.`,
   `${name} nudges your hand. It seems to want another battle.`,
   `${name} hums happily. Your answers are making it stronger, in its own way.`,
   c.done().length ? `${name} watches a lit lamp flicker, and does a little hop.` : `${name} stares at a dark lamp, then at you.`,
  ];
  await c.say(null, lines[(c.done().length + (c.at().x + c.at().y)) % lines.length]);
 },
 sees(c: Ctx, id: string): boolean {
  if (id.startsWith('tr:')) return !c.has(`beat:${id}`) && (!c.has(`told:${id}`) || canFight(c, Number(id.split(':')[1])));
  return id === 'bram' && !c.has('beat-bram') && (!c.has('bram-told') || (c.student() && LAMP_LESSONS.some(l => c.done().includes(l)))); },
 async spotted(c: Ctx, id: string) {
  if (id === 'bram') { await c.say(null, '!'); await c.approach('bram'); await bramBattle(c); }
  if (id.startsWith('tr:')) { await c.say(null, '!'); await c.approach(id); await routeTrainer(c, id); }
 },

 async wild(c: Ctx, unit: string) {
  if (!c.starter()) return;
  const k = c.units().findIndex(u => u.id === unit);
  if (k < 0 || !unitStarted(c, k) || !c.student()) return;   // no questions yet: the creatures stay hidden
  const name = CREATURE_NAMES[unit] ?? 'creature';
  c.set(`seen:${unit}`);
  await c.battle({kind: 'wild', unit, name, sprite: `/battle/creatures/${unit}.svg`, element: elementOf(unit)});
 },
};

async function labIntro(c: Ctx) {
 c.set('lab-intro'); c.set('kit-in-lab');
 await c.say('Moss', 'Ah, there you are! Come in, come in. Mind the cables. And the other cables. And that one.');
 await c.say('Moss', 'You saw the lamps. It’s not just us: every island went quiet at midnight. Lamps, bells, clocks, even the creatures. The Hush. (I came up with the name. It was that or the Big Off.)');
 await c.say('Moss', 'Good news: the Hush can be undone with code. A small, correct program, and the light remembers how to shine. Bad news: it has to be correct. Computers are very picky.');
 await c.say('Pip', 'Pip! Pip!');
 await c.say('Moss', 'This is Pip, my assistant. Pip will come with you. Pip is very helpful and only occasionally eats my notes. That’s you now, by the way: my apprentice. Congratulations!');
 await c.say('Moss', 'And no apprentice goes alone. On the table: Wick, Nori and Quill. Walk up to one and press A to say hello. Pick whichever one you like. They can’t hear us. Probably.');
 await c.say('Kit', 'Hmph. I’ve been waiting HOURS. Fine. You pick first. Then I’ll pick whichever one beats yours. Obviously.');
}

async function pickStarter(c: Ctx, id: CompanionId | 'none') {
 if (c.starter()) { await c.say(null, 'The pedestal is empty now.'); return; }
 if (id === 'none') { await c.say(null, 'A spare pedestal. Something will rest here one day.'); return; }
 const about: Record<string, string> = {wick: 'Wick, the walking kiln. Ember type: warm, stubborn, brave.', nori: 'Nori, the moon jelly turtle. Tide type: calm, tough, kind.', quill: 'Quill, the storm owl hatchling. Storm type: quick, curious, a little loud.'};
 const yes = await c.ask(`${about[id]} Choose ${COMPANIONS[id].name}?`, [`Yes, ${COMPANIONS[id].name}!`, 'Let me look again']);
 if (yes !== 0) return;
 c.setStarter(id); c.sfx('fanfare');
 await c.say(null, `${COMPANIONS[id].name} jumps straight into your arms! Pip does a little victory spin.`);
 await c.say('Kit', 'Then I’ll take... Embi! The coral dragon from Moss’s back room. Moss won’t mind.');
 await c.say('Moss', 'Moss very much minds! ...Oh, fine. Feed it twice a day. Not after midnight. That’s not a rule, I just like my sleep.');
 await c.walk('kit', ['up']);
 await c.say('Kit', 'Right, apprentice. Let’s see what Moss sees in you. Battle! Right here! Next to the expensive machines!');
 await c.say('Moss', 'Not next to the machines! ...Oh, fine. Here’s how it works: before each move I’ll teach you a bit of Python. Then the attack asks you about it. Get it right and it lands!');
 const r = await c.battle(kitFoe, {cards: TUTORIAL, teach: TUTORIAL_TEACH, canRun: false});
 if (r === 'won') await c.say('Kit', 'What?! That was beginner’s luck. Embi, we’re training. NOW. Push-ups. Do dragons do push-ups? We’ll find out.');
 else await c.say('Kit', 'Ha! Embi wins! Don’t feel bad. I’ve been sneaking into Moss’s notes for weeks.');
 await c.say('Moss', 'See? That was Python! print() to speak, lines in order, quotes around text. You already know more than you did at breakfast.');
 await c.say('Moss', 'Now, the lamps. Each one needs a program. Start with the one by the well. I’ll teach as you go: a bit of learning, then a bit of doing. That’s the whole trick.');
 await c.say('Kit', 'I’ll light more lamps than you! Watch me! ...Which way’s the well?');
 await c.walk('kit', ['down', 'down', 'left', 'down']);
 c.unset('kit-in-lab');
 c.set('moss-lamps');
}

async function lamp(c: Ctx, i: number) {
 const lamps = c.lamps(), here = lamps[i], done = c.done(), t = townOf(c.place()) ?? 0;
 if (!here) return;
 if (done.includes(here.id)) { await c.say(null, 'The lamp glows warm and steady. You did that. With code. Nice.'); return; }
 if (!c.starter()) { await c.say(null, 'The lamp is dark and cold, like it’s holding its breath.'); return; }
 if (i > 0 && !done.includes(lamps[i - 1].id)) { await c.say(null, t === 0 && i === 1 ? 'This lamp’s wick is tangled. Light the lamp by the well first.' : 'This lamp’s wick is tangled. Light the one before it first.'); return; }
 const learned = c.has(`learned:${here.id}`);
 const go = await c.ask(learned
  ? `The lamp you started on. Its wick is still warm from the lesson. (Lesson ${i + 1} of ${lamps.length}: ${here.title})`
  : `A dark lamp. Its glass is cold. Write a program to relight it? (Lesson ${i + 1} of ${lamps.length}: ${here.title})`,
  learned ? ['Write the program', 'Hear the lesson again', 'Not now'] : ['Relight it', 'Not now']);
 if (learned ? go === 2 : go !== 0) return;
 const before = TOWN_NAMES.map((_, k) => reachable(c, k));
 const lesson = await c.lessonData(here.id);
 if (!lesson) await c.lesson(here.id);
 else if (!await teachAtLamp(c, lesson, i, lamps.length, t, learned && go === 0)) return;
 const after = await c.refresh();
 c.redraw();
 if (!after.includes(here.id)) { await c.say(null, c.student() ? 'The lamp flickers... and fades. Finish the lesson to light it for good.' : 'The lamp flickers... and fades. (Sign in, and the lamps you light stay lit.)'); return; }
 c.sfx('fanfare');
 await c.say(null, 'The lamp flickers, then blazes to life! Warm light spills across the lane.');
 const lit = lamps.filter(l => after.includes(l.id)).length;
 if (t === 0 && lit === 1) await c.say('Pip', 'Pip pip! (The tall grass up north is rustling: the Inkwisps there will answer your questions now!)');
 else if (lit < lamps.length) await c.say('Pip', `Pip! (${lit} of ${lamps.length} lamps lit!)`);
 // Moss calls when your work opens the way to a new town
 const opened = TOWN_NAMES.findIndex((_, k) => k > 0 && !before[k] && reachable(c, k));
 if (opened > 0) {
  c.sfx('select');
  await c.say('Moss', `(on the radio) Good news, apprentice! Your work in ${TOWN_NAMES[opened - 1]} has opened the way to ${TOWN_NAMES[opened]}. I’ve added it to your Town Map. Any ferry keeper will take you there.`);
  if (!c.has('town-map')) { c.set('town-map'); await c.say(null, 'Your Town Map was updated! Open it from the Menu.'); }
 }
 if (lit < lamps.length) return;
 if (t === 0) {
  await c.say(null, 'The fifth lamp catches. For a moment every lamp in Firstlight shines at once...');
  await c.say(null, 'Then the well rumbles. Something grey and heavy climbs out of it: a Hushwarden, the thing that kept the village dark.');
  await c.say('Pip', 'PIP!');
  if (c.student()) await c.boss('py.u01.boss');
  await c.say(null, 'The Hushwarden sinks back into the well, and the whole village exhales. Firstlight is awake!');
  await restored(c, 0);
  await c.say('Pip', 'Pip! (Moss will want to hear about this. Let’s go back to the lab!)');
 } else {
  await c.say(null, `Every lamp in ${TOWN_NAMES[t]} is lit! Up at the hall, something heavy shifts behind the doors.`);
  await c.say('Pip', 'Pip... (The Hushwarden. It’s waiting in the hall. Let’s go when you’re ready.)');
 }
}

/**
 * A lesson played at the lamp (game/workbench.tsx): the town's guide teaches it through the lamp's little
 * speaker, the worked example runs in the lamp's glass, the predict question is a choice in the talk box,
 * then you may tinker, and the challenge is the program that relights the lamp. The words are the lesson's
 * own, unchanged. Once taught (the flag learned:<lesson>), coming back goes straight to the program.
 * Returns false when you walk away before the challenge is checked.
 */
async function teachAtLamp(c: Ctx, l: GameLesson, i: number, n: number, t: number, skipTeaching: boolean): Promise<boolean> {
 const guide = speakerName(regionFor(c.units()[t]?.id ?? '')?.guide ?? 'moss'), where = {lampNo: i + 1, lamps: n, guide};
 if (!skipTeaching) {
  c.sfx('select');
  await c.say(null, `The lamp’s little speaker crackles. ${guide}’s voice comes through.`);
  const beat = LESSON_BEATS[l.id];
  if (beat) await c.say(guide, beat);
  await c.say(guide, `${l.learnTitle}.`.replace(/([.!?])\.$/, '$1'));
  for (const line of teachLines(l.learn, l.detail)) await c.say(guide, line);
  // the worked example, run in the lamp's glass
  if (exampleNeedsFullPage(l)) { await c.lesson(l.id); return true; }
  await c.say(guide, 'Here’s one I wrote. Watch the glass.');
  if (await c.bench(l, 'example', where) === 'left') { await c.say(null, 'You step back from the lamp. It’ll wait.'); return false; }
  // predict: a choice in the talk box, with the lesson's own explanation either way
  const pick = await c.ask(l.question, l.options, guide);
  if (pick === l.answer) { c.sfx('select'); await c.say(guide, `Right! ${l.why}`); }
  else { c.sfx('miss'); await c.say(guide, `Not quite. It’s “${l.options[l.answer]}”. ${l.why}`); }
  c.set(`learned:${l.id}`);
  if (await c.ask('Tinker with my program first, or go straight to the lamp?', ['Tinker first', 'Straight to the lamp'], guide) === 0) {
   if (await c.bench(l, 'try', where) === 'left') { await c.say(null, 'You step back. The lesson stays with you: next time, the lamp goes straight to the program.'); return false; }
  }
  await c.say(guide, 'Your turn. Write the program that wakes this lamp. If you get stuck, ask your companion for a hint.');
 }
 if (needsFullPage(l)) { await c.lesson(l.id); return true; }
 const end = await c.bench(l, 'challenge', where);
 if (end === 'full') { await c.lesson(l.id); return true; }
 if (end === 'left') { await c.say(null, 'The lamp waits, still dark. Your program is kept; come back to it whenever you like.'); return false; }
 return true;
}

/** The town's ending, Corvane's taunt and Pip's answer, once. */
async function restored(c: Ctx, t: number) {
 if (c.has(`restored:${t}`)) return;
 c.set(`restored:${t}`);
 const story = regionFor(c.units()[t]?.id ?? '');
 for (const line of story?.outro ?? []) await c.say(line.who === 'narrator' ? null : speakerName(line.who), line.text);
 const [taunt, reply] = TAUNTS[t % TAUNTS.length];
 await c.say('Corvane', taunt.replace('{town}', TOWN_NAMES[t]));
 await c.say('Pip', reply);
}

async function hall(c: Ctx) {
 const t = townOf(c.place()); if (!t) return;
 const u = c.units()[t];
 if (!u || !unitDone(c, t)) { await c.say(null, 'The hall’s doors are grey and sealed. A cold hush leaks out from under them. Light every lamp in town first.'); return; }
 const go = await c.ask('The doors stand open. Something waits inside. Face the Hushwarden?', ['Face it', 'Not yet']);
 if (go !== 0) return;
 if (c.student()) await c.boss(`${u.id}.boss`);
 await restored(c, t);
}

async function ferry(c: Ctx) {
 const here = townOf(c.place()) ?? 0, places = TOWN_NAMES.map((name, k) => ({name, k})).filter(p => p.k !== here && reachable(c, p.k));
 if (!places.length) { await c.say('Ferry keeper', 'The ferry’s grounded until there’s somewhere to go. Light a lamp in Firstlight and Moss will chart the way north.'); return; }
 const pick = await c.ask('Where to, apprentice?', [...places.map(p => p.name), 'Stay here'], 'Ferry keeper');
 if (pick >= places.length) return;
 const to = places[pick].k;
 await c.say('Ferry keeper', `${places[pick].name}! Hold on to your hat.`);
 if (to === 0) await c.warp('route1', 13, 2, 'down'); else await c.warp(`town:${to}`, 11, 18, 'up');
 await STORY.enter(c, to === 0 ? 'route1' : `town:${to}`);
}

async function bramBattle(c: Ctx) {
 await c.say('Trainer Bram', 'Hey! You’re Moss’s new apprentice! Our eyes met, which means we battle. I don’t make the rules. Okay, I made this one.');
 if (!LAMP_LESSONS.some(l => c.done().includes(l)) || !c.student()) { c.set('bram-told'); await c.say('Trainer Bram', 'Wait, you haven’t lit a single lamp yet? Then my questions would be totally unfair. Go learn something and come back. I’ll be here. Standing. Like a trainer.'); return; }
 const r = await c.battle({kind: 'trainer', unit: 'py.u01', name: 'Glint', sprite: '/battle/glint.svg', element: 'storm', companion: 'glint', trainer: {name: 'Trainer Bram', look: avatar('bram')}}, {canRun: false});
 if (r === 'won') { c.set('beat-bram'); await c.say('Trainer Bram', 'Aw, Glint! ...Okay, you know your stuff. Moss picked a good one. Don’t tell him I said that.'); }
 else await c.say('Trainer Bram', 'Ha! Go practise, then come back. Same spot. I literally never move.');
}

// ---------- trainers on the routes: their questions come from the town you just left
const canFight = (c: Ctx, t: number) => c.student() && !!c.starter() && unitStarted(c, t);
const TRAINER_HELLO = [
 'You walked right into my line of sight. Rookie mistake! Battle!',
 'I’ve been practising all morning. Well, since lunch. Let’s see if it shows!',
 'A new apprentice on MY road? Nobody passes without answering a question or three!',
 'My companion has been itching for a battle. Literally itching. It might be fleas. Anyway, BATTLE!',
];
const TRAINER_BEATEN = [
 'Wow. You really know your stuff. That was rude. Impressive, but rude.',
 'I’ll be studying tonight, that’s for sure. Don’t tell anyone I said that.',
 'Fair and square. The road is yours. I’m going to go stand somewhere else and think.',
 'Next time I’ll read the question twice! Maybe three times.',
];
async function routeTrainer(c: Ctx, id: string) {
 const [, ts, ns] = id.split(':'), t = Number(ts), n = Number(ns);
 const who = ROUTE_TRAINERS[((t - 1) * 2 + n) % ROUTE_TRAINERS.length];
 if (c.has(`beat:${id}`)) { await c.say(who.name, TRAINER_BEATEN[(t + n) % TRAINER_BEATEN.length] + ' Good luck up ahead.'); return; }
 await c.say(who.name, TRAINER_HELLO[(t + n) % TRAINER_HELLO.length]);
 if (!canFight(c, t)) { c.set(`told:${id}`); await c.say(who.name, `Hmm, you haven’t lit a single lamp in ${TOWN_NAMES[t]} yet. Come back when you have; I want a real battle.`); return; }
 const unit = c.units()[t]?.id; if (!unit) return;
 const r = await c.battle({kind: 'trainer', unit, name: COMPANIONS[who.pet].name, sprite: `/battle/${who.pet}.svg`, element: COMPANIONS[who.pet].element, companion: who.pet, trainer: {name: who.name, look: {...who.look, item: 'none', outfit_style: 'jacket'}}}, {canRun: false});
 if (r === 'won') { c.set(`beat:${id}`); await c.say(who.name, TRAINER_BEATEN[(t + n) % TRAINER_BEATEN.length]); }
 else await c.say(who.name, 'Ha! Go rest up and try me again. I’ll be here, looking cool on purpose.');
}

// ---------- the Quiet Crew, first sighting: someone grabs Pell's Inkwisp and bolts for Whisper Hollow
async function theft(c: Ctx) {
 c.set('runner'); c.set('pell-chase');
 await c.say('Pell', 'HEY!! PUT HIM DOWN!');
 c.face('runner', 'down');
 await c.say('Grunt Fitch', 'No can do, kiddo! The boss wants every glowy critter on the island. Now shhhhh!');
 await Promise.all([c.walk('runner', ['left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left']), c.walk('pell-chase', ['left', 'left', 'left', 'left', 'left', 'left'])]);
 c.unset('runner');
 c.sfx('miss');
 await c.say(null, 'The grey-hooded stranger dives into a cave in the cliffs.');
 await c.walk('pell-chase', ['left', 'left', 'left', 'left', 'down']);
 c.unset('pell-chase'); c.set('theft-seen');
 await c.say('Pell', 'That was Dot! My Inkwisp! We were playing tag and that guy just... grabbed him!');
 await c.say('Pell', 'He went into Whisper Hollow. I’m not allowed in there. Also it’s dark. Also I’m scared of it. Mostly the dark.');
 const brave = await c.ask('You’ve got a companion! Please, can you get Dot back?', ['I’ll get him back!', '...Is it a scary cave?'], 'Pell');
 await c.say('Pell', brave === 0 ? 'Really?! Thank you! Dot glows when he’s nervous, so he’ll be easy to spot.' : 'SO scary. Thanks for asking! Please go anyway?');
}

async function ambush(c: Ctx) {
 c.set('ambush');
 c.sfx('encounter');
 await c.say(null, '!!');
 await Promise.all([c.walk('dorrit', ['right', 'right']), c.walk('smalls', ['left', 'left'])]);
 c.face('dorrit', 'down'); c.face('smalls', 'down');
 await c.say('Grunt Dorrit', 'Stop right there, kid!');
 await c.say('Grunt Smalls', 'Yeah! Right there! ...Where she said!');
 await c.say('Grunt Dorrit', 'Hush the lamps and hush the bells...');
 await c.say('Grunt Smalls', '...hush the... um... the shells?');
 await c.say('Grunt Dorrit', 'It’s “hush the whole world till nobody yells”! We PRACTISED this, Smalls!');
 await c.say('Grunt Smalls', 'It doesn’t even rhyme properly, Dorrit.');
 await c.say('Grunt Dorrit', 'We are the Quiet Crew! And you’re about to be very, VERY quiet.');
 await c.say('Grunt Smalls', 'Like, library quiet.');
 await c.say('Moss', '*bzzt* Apprentice? I’m on your Pip’s radio! Those two will try to confuse you. Stay calm: I’ll explain each idea before they ask about it.');
 const one = await crewFight(c, 'dorrit', DORRIT, 'Mutey', 'cs.u01', 'storm');
 if (!one) return;
 await c.say('Grunt Dorrit', 'Ugh! Smalls, do something!');
 await c.say('Grunt Smalls', 'Okay, okay! Go, Snoozle! Do the scary face!');
 const two = await crewFight(c, 'smalls', SMALLS, 'Snoozle', 'cs.u03', 'tide');
 if (!two) return;
 c.set('crew-beaten');
 await c.say('Grunt Smalls', `We lost. Dorrit, we lost to a kid with a ${COMPANIONS[c.starter()!].name}.`);
 await c.say('Grunt Dorrit', 'I SAW, Smalls. Fine. Fitch is in the back. He’ll deal with you. Probably.');
 await Promise.all([c.walk('dorrit', ['left', 'left']), c.walk('smalls', ['right', 'right'])]);
}

/** One grunt battle; losing sends you back to the cave mouth to try again (nothing is lost). */
async function crewFight(c: Ctx, who: 'dorrit' | 'smalls', cards: LocalCard[], pet: string, unit: string, element: Element): Promise<boolean> {
 const name = who === 'dorrit' ? 'Grunt Dorrit' : 'Grunt Smalls';
 const r = await c.battle({kind: 'trainer', unit, name: pet, sprite: `/battle/creatures/${unit}.svg`, element, trainer: {name, look: crewLook(who)}}, {cards, teach: CREW_TEACH, canRun: false});
 if (r === 'won') return true;
 c.unset('ambush');
 await c.say(name, 'Ha! Shoo! Go home and think about what you didn’t learn!');
 await c.warp('route1', 2, 10, 'right');
 await c.say(null, 'Your team needs a breather. Whisper Hollow isn’t going anywhere. Neither, sadly, are Dorrit and Smalls.');
 return false;
}

async function fitchScene(c: Ctx) {
 if (!c.has('crew-beaten')) { await c.say('Grunt Fitch', 'Dorrit! Smalls! Somebody’s here! ...Why is nobody answering?'); return; }
 await c.say('Grunt Fitch', 'Ugh, FINE. Take the glowy thing back. It’s been glowing at me this whole time. Judgmentally.');
 await c.say('Grunt Fitch', 'But don’t think you’ve won. The Quiet Crew is everywhere. Every lamp that went dark last night? That was us.');
 await c.say('Grunt Dorrit', 'FITCH! You’re not supposed to tell them THAT part!');
 await c.say('Grunt Fitch', '...Every lamp that went dark was definitely not us.');
 await c.say('Grunt Smalls', 'The boss is gonna be so mad. And the boss’s boss is gonna be even madder.');
 await c.say('Grunt Fitch', 'The Archivist wants a quiet world. Neat. Still. Filed away forever. No noise, no mess, no surprises.');
 await c.say('Grunt Fitch', 'And you, kid, are VERY noisy.');
 await c.say('Grunt Dorrit', 'Quiet Crew, retreat! Smoke bomb!');
 c.sfx('miss');
 await c.say(null, '*pfffff* Grey smoke fills the cave. When it clears, the Quiet Crew is gone.');
 await c.say('Grunt Smalls', '(from somewhere in the dark) Dorrit, which way is out—');
 c.set('hollow-cleared'); c.redraw();
 await c.say(null, 'The little cage is still there. Something inside it is glowing, very hopefully.');
}

async function pellAtCave(c: Ctx) {
 if (!c.has('dot-free')) { await c.say('Pell', 'Is he okay? Did you find him? I’m being brave out here. Very brave. Just standing. Bravely.'); return; }
 c.set('dot-home'); c.sfx('fanfare');
 await c.say('Pell', 'DOT!!! You’re okay! You’re glowing! Why are you glowing? That’s your happy glow!');
 await c.say('Pell', 'You actually did it. Here, this is my best thing ever. It’s a Bluebell Ribbon. I made it myself. Mostly.');
 await c.say(null, 'You got the Bluebell Ribbon! It’s in your Bag.');
 c.set('ribbon:pell');
 await c.say('Pell', 'The Quiet Crew? That sounds bad. Like, grown-up bad. You should tell Moss!');
}

async function mossOnTheCrew(c: Ctx) {
 c.set('moss-crew');
 await c.say('Moss', 'The Quiet Crew. In Whisper Hollow. Stealing Inkwisps. ...I was afraid of something like this.');
 await c.say('Moss', 'They follow someone who calls themself the Archivist. The Archivist thinks the world would be better if everything stayed perfectly still. No light, no noise, no surprises.');
 await c.say('Moss', 'But here’s the thing. Switching a lamp off is easy. Anyone can do it. Writing the program that switches it back ON? That takes understanding.');
 await c.say('Moss', 'They can’t do that. You can. So every lamp you light is one they can’t put out again.');
 await c.say('Moss', 'Now go on. And if you see a grey hoodie, you have my permission to be extremely loud.');
}
