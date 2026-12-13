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
import {COMPANIONS, elementOf, type CompanionId} from '../battle-rules';
import type {Unit} from '../catalog-data';
import {CREATURE_NAMES} from '../creatures';
import type {Facing} from './art';
import type {Foe, LocalCard, Outcome} from './battle';
import {LOOKS} from './maps';
import type {Sfx} from '../sound';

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
 battle: (foe: Foe, opts?: {cards?: LocalCard[]; canRun?: boolean}) => Promise<Outcome>;
 lesson: (id: string) => Promise<void>;
 boss: (id: string) => Promise<void>;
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

const kitFoe: Foe = {kind: 'tutorial', unit: 'py.u01', name: 'Embi', sprite: '/battle/embi.svg', element: 'ember', companion: 'embi', trainer: {name: 'Kit', look: avatar('kit')}};

// ---------- scenes
export const STORY = {
 /** Who wears a "!": someone with something new to say. */
 marked(c: Ctx, id: string): boolean {
  if (id === 'mom') return !c.has('mom-talked');
  if (id === 'moss') return c.place() === 'lab' && !!c.starter() && !c.has('moss-lamps');
  if (id === 'bram') return !c.has('beat-bram');
  return false;
 },

 lampDone(place: string, i: number, done: string[]): boolean { return place === 'firstlight' && done.includes(LAMP_LESSONS[i]); },

 async intro(c: Ctx) {
  await c.wait(400);
  await c.say(null, '...');
  await c.say(null, 'Morning light spills across your room. Something feels different today.');
  await c.say(null, 'Last night every lamp in Firstlight Village went dark at once. Moss, the inventor next door, said to come and see him first thing.');
  c.set('woke');
 },

 async enter(c: Ctx, place: string) {
  if (place === 'lab' && !c.starter() && !c.has('lab-intro')) await labIntro(c);
  if (place === 'firstlight' && !c.has('seen-village')) {
   c.set('seen-village');
   await c.say(null, 'Firstlight Village. The lamps along the lanes stand dark and grey, as if someone pressed pause on them.');
  }
 },

 async trigger(c: Ctx, id: string) {
  if (id === 'leave-north' && !c.starter()) {
   await c.say('Moss', 'Wait! Hold on! Don’t go out there on your own!');
   await c.say('Moss', 'Wild creatures live in the tall grass, and since last night they’re all Hushed and grumpy. You need a companion. Come with me!');
   await c.warp('lab', 5, 6, 'up');
   await labIntro(c);
  } else if (id === 'leave-north' && !c.has('ferry-open')) {
   // free to go: route 1 is open; nothing to stop you
  }
 },

 async talk(c: Ctx, id: string) {
  const units = c.units(), lit = LAMP_LESSONS.filter(l => c.done().includes(l)).length;
  switch (id) {
   case 'mom':
    if (!c.starter()) {
     await c.say('Mom', 'Morning, sleepyhead! Moss knocked twice already. He’s waiting at his lab, the building with the blue roof.');
     await c.say('Mom', 'Something about the lamps. Go on, I’ll keep your breakfast warm.');
    } else {
     await c.say('Mom', `Oh! Is that ${COMPANIONS[c.starter()!].name}? Look at you, a real apprentice.`);
     await c.say('Mom', 'You look tired. Rest a moment.');
     c.sfx('heal'); await c.say(null, 'Your team is fully rested!');
     await c.say('Mom', 'Come home whenever you need to. Now go and light those lamps!');
    }
    c.set('mom-talked');
    return;
   case 'moss':
    if (!c.starter()) { await labIntro(c); return; }
    if (lit < LAMP_LESSONS.length) {
     await c.say('Moss', lit === 0 ? 'The lamps, apprentice! Walk up to the one by the well and press A. Each lamp needs a little program to wake it.' : `${lit} of 5 lamps lit! Keep going. The tall grass north of here should be stirring now: your answers work on the creatures there.`);
     c.set('moss-lamps');
    } else if (!c.has('town-map')) {
     await c.say('Moss', 'Every lamp in Firstlight, lit by you! I knew it.');
     await c.say('Moss', 'Take this: my Town Map. It shows the islands, and every town you’ve woken up.');
     c.sfx('fanfare'); await c.say(null, 'You got the Town Map! Open it from the Menu.');
     c.set('town-map');
    } else await c.say('Moss', 'The ferry on Route 1 runs north to Tallywater Shoals. Oriel there could use you.');
    return;
   case 'aide':
    await c.say('Lab aide', c.starter() ? 'Companions grow closer the more you battle together. Their looks change as they grow, but nobody gets an unfair edge: everyone plays by the same rules here.' : 'The professor, I mean Moss, has been up all night. Three companions, all waiting for the right apprentice.');
    return;
   case 'kit':
    await c.say('Kit', 'Hey, slowpoke. Pick already!');
    return;
   case 'hollis':
    await c.say('Hollis', lit === 5 ? 'Every lamp is shining again. I could cry. I’m not crying. It’s the light.' : lit ? `I’m the lamplighter, and you’ve lit ${lit} of my lamps. ${5 - lit} to go!` : 'I’m Hollis, the lamplighter. Every lamp went out at midnight, even the one by the well that’s never gone out. My matches do nothing. It’s like the light forgot how.');
    return;
   case 'kid':
    await c.say('Pell', 'Moss says computers do EXACTLY what you tell them. Exactly! So if you tell them something silly, they do the silly thing.');
    return;
   case 'fisher':
    await c.say('Old Tamar', 'Fish aren’t biting. Even they’re Hushed. Wake the village up, would you?');
    return;
   case 'bram':
    if (c.has('beat-bram')) { await c.say('Trainer Bram', 'You beat me fair and square. Moss picked a good one.'); return; }
    await bramBattle(c);
    return;
   case 'juniper':
    await c.say('Juniper', LAMP_LESSONS.some(l => c.done().includes(l))
     ? 'Hear that rustling? Inkwisps. Walk through the tall grass and they’ll pop out. Every battle asks about what you’ve learned, so it’s practice too.'
     : 'The tall grass is rustling, but the Inkwisps won’t come out for someone who hasn’t lit a lamp yet. They only answer to real code.');
    return;
   case 'ferry': {
    if (lit < LAMP_LESSONS.length) { await c.say('Ferry keeper', 'The ferry to Tallywater Shoals is grounded until Firstlight is lit again. Can’t steer in the dark.'); return; }
    const go = await c.ask('Tallywater Shoals, north across the water. Climb aboard?', ['All aboard!', 'Not yet']);
    if (go === 0) {
     await c.say('Ferry keeper', 'Tallywater is still being charted, between you and me. Until it’s ready, Moss’s old island chart will get you there.');
     window.location.assign('/play/islands');
    }
    return;
   }
  }
  void units;
 },

 async spot(c: Ctx, id: string) {
  if (id === 'pc') { await c.say(null, 'Your computer. A sticky note on the screen, in Moss’s scratchy writing: “Computers do exactly what you tell them. Learn to tell them well.”'); return; }
  if (id === 'tv') { await c.say(null, 'The news: “...lamps, bells and clocks across the archipelago stopped at midnight. Experts call it the Hush...”'); return; }
  if (id.startsWith('starter:')) { await pickStarter(c, id.split(':')[1] as CompanionId | 'none'); return; }
  if (id.startsWith('lamp:')) { await lamp(c, Number(id.split(':')[1])); return; }
 },

 sees(c: Ctx, id: string): boolean { return id === 'bram' && !c.has('beat-bram') && (!c.has('bram-told') || (c.student() && LAMP_LESSONS.some(l => c.done().includes(l)))); },
 async spotted(c: Ctx, id: string) {
  if (id === 'bram') { await c.say(null, '!'); await c.approach('bram'); await bramBattle(c); }
 },

 async wild(c: Ctx, unit: string) {
  if (!c.starter()) return;
  const lesson = LAMP_LESSONS.some(l => c.done().includes(l));
  if (!lesson || !c.student()) return;           // no questions yet: the creatures stay hidden
  const name = CREATURE_NAMES[unit] ?? 'creature';
  await c.battle({kind: 'wild', unit, name, sprite: `/battle/creatures/${unit}.svg`, element: elementOf(unit)});
 },
};

async function labIntro(c: Ctx) {
 c.set('lab-intro'); c.set('kit-in-lab');
 await c.say('Moss', 'Ah, there you are! Come in, come in. Mind the cables.');
 await c.say('Moss', 'You saw the lamps. Not just here: every island in the archipelago went quiet at midnight. Lamps, bells, clocks, even the creatures. We’re calling it the Hush.');
 await c.say('Moss', 'Here’s the thing. The Hush can be undone with code. A small, correct program, and the light remembers how to shine.');
 await c.say('Pip', 'Pip! Pip!');
 await c.say('Moss', 'This is Pip. Pip has been helping me for years, and Pip goes with every apprentice I send out. That’s you now, if you’ll have the job.');
 await c.say('Moss', 'And no apprentice goes alone. On the table: Wick, Nori and Quill. Walk up to one and press A to meet them. Choose whichever you like.');
 await c.say('Kit', 'Hmph. I’ve been waiting HOURS. Fine, you pick first. I’ll pick whatever beats yours.');
}

async function pickStarter(c: Ctx, id: CompanionId | 'none') {
 if (c.starter()) { await c.say(null, 'The pedestal is empty now.'); return; }
 if (id === 'none') { await c.say(null, 'A spare pedestal. Something will rest here one day.'); return; }
 const about: Record<string, string> = {wick: 'Wick, the walking kiln. Ember type: warm, stubborn, brave.', nori: 'Nori, the moon jelly turtle. Tide type: calm, tough, kind.', quill: 'Quill, the storm owl hatchling. Storm type: quick, curious, a little loud.'};
 const yes = await c.ask(`${about[id]} Choose ${COMPANIONS[id].name}?`, [`Yes, ${COMPANIONS[id].name}!`, 'Let me look again']);
 if (yes !== 0) return;
 c.setStarter(id); c.sfx('fanfare');
 await c.say(null, `${COMPANIONS[id].name} jumps into your arms! Pip cheers.`);
 await c.say('Kit', 'Then I’ll take... Embi! Moss’s coral dragon. Moss won’t mind.');
 await c.say('Moss', 'Moss very much minds. Oh, fine. Look after it.');
 await c.walk('kit', ['up']);
 await c.say('Kit', 'Right. You and me, apprentice. Let’s see what Moss sees in you. Battle!');
 await c.say('Moss', 'Ha! Well, there’s no better way to learn. Don’t worry: I’ll talk you through it. Each attack is a question. Answer well and it lands.');
 const r = await c.battle(kitFoe, {cards: TUTORIAL, canRun: false});
 if (r === 'won') await c.say('Kit', 'What?! Beginner’s luck. Embi, we’re training. NOW.');
 else await c.say('Kit', 'Ha! Embi wins! Don’t feel bad. I’ve been reading Moss’s notes for weeks.');
 await c.say('Moss', 'See? That was Python. print() to speak, lines in order, quotes around text. You already know more than you did this morning.');
 await c.say('Moss', 'Now, the lamps. Each one needs a program to wake it. Start with the lamp by the well, then the others. I’ll be here if you need me.');
 await c.say('Kit', 'I’ll light more lamps than you! Bye!');
 await c.walk('kit', ['down', 'down', 'left', 'down']);
 c.unset('kit-in-lab');
 c.set('moss-lamps');
}

async function lamp(c: Ctx, i: number) {
 const done = c.done();
 if (done.includes(LAMP_LESSONS[i])) { await c.say(null, 'The lamp glows warm and steady. You did that.'); return; }
 if (!c.starter()) { await c.say(null, 'The lamp is dark and cold, like it’s holding its breath.'); return; }
 if (i > 0 && !done.includes(LAMP_LESSONS[i - 1])) { await c.say(null, `This lamp’s wick is tangled. Light the ${['', 'lamp by the well', 'second lamp', 'third lamp', 'fourth lamp'][i]} first.`); return; }
 const go = await c.ask(`A dark lamp. Its glass is cold. Write a program to relight it? (Lesson ${i + 1} of 5: ${LAMP_TITLES[i]})`, ['Relight it', 'Not now']);
 if (go !== 0) return;
 await c.lesson(LAMP_LESSONS[i]);
 const after = await c.refresh();
 c.redraw();
 if (!after.includes(LAMP_LESSONS[i])) { await c.say(null, 'The lamp flickers... and fades. Finish the lesson to light it for good.'); return; }
 c.sfx('fanfare');
 await c.say(null, 'The lamp flickers, then blazes to life! Warm light spills across the lane.');
 const lit = LAMP_LESSONS.filter(l => after.includes(l)).length;
 if (lit === 1) await c.say('Pip', 'Pip pip! (The tall grass up north is rustling: the Inkwisps there will answer your questions now. And Moss wants to see you!)');
 else if (lit < 5) await c.say('Pip', `Pip! (${lit} of 5 lamps lit!)`);
 else {
  await c.say(null, 'The fifth lamp catches. For a moment every lamp in Firstlight shines at once...');
  await c.say(null, 'Then the well rumbles. Something grey and heavy climbs out of it: a Hushwarden, the thing that kept the village dark.');
  await c.say('Pip', 'PIP!');
  if (c.student()) await c.boss('py.u01.boss');
  await c.say(null, 'The Hushwarden sinks back into the well, and the whole village exhales. Firstlight is awake!');
  await c.say('Pip', 'Pip! (Moss will want to hear about this. Let’s go back to the lab!)');
 }
}

async function bramBattle(c: Ctx) {
 await c.say('Trainer Bram', 'Hey! You’re Moss’s new apprentice, right? Our eyes met, so we battle. Those are the rules!');
 if (!LAMP_LESSONS.some(l => c.done().includes(l)) || !c.student()) { c.set('bram-told'); await c.say('Trainer Bram', 'Oh. You haven’t lit a single lamp yet? Come back when you have. I want a real fight.'); return; }
 const r = await c.battle({kind: 'trainer', unit: 'py.u01', name: 'Glint', sprite: '/battle/glint.svg', element: 'storm', companion: 'glint', trainer: {name: 'Trainer Bram', look: avatar('bram')}}, {canRun: false});
 if (r === 'won') { c.set('beat-bram'); await c.say('Trainer Bram', 'Aw, Glint! You know your stuff. Moss picked a good one.'); }
 else await c.say('Trainer Bram', 'Ha! Go practise, then come back. I’ll be right here.');
}
