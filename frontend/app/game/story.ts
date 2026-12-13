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
import {LOOKS, LOST, TOWN_NAMES, RESIDENT_NAMES, ROUTE_TRAINERS} from './maps';
import {NPCS, greeting, questStatus, questsFor, readJournal, type NpcId} from '../sidequests';
import {regionFor, SPEAKERS, LESSON_BEATS} from '../story';
import {TAUNTS} from '../play';
import {beatenLines, challengeLines, rivalLevel} from '../rival';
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
  const t = townOf(c.place());
  if (id === 'kit') return !!t;
  if (t && (NPCS as Record<string, unknown>)[id]) { const u = c.units()[t]; return !!u && questsFor(u.id, id as NpcId).some(q => questStatus(q, stateOf(c, t), readJournal()) === 'available'); }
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

 /** Flags that follow from your progress: the roads to every town on your map are open. */
 sync(c: Ctx) { if (!c.units().length) return; TOWN_NAMES.forEach((_, k) => { if (k > 0 && reachable(c, k) && !c.has(`open:${k}`)) c.set(`open:${k}`); }); },

 async enter(c: Ctx, place: string) {
  STORY.sync(c);
  const r = /^route:(\d+)$/.exec(place);
  if (r && !c.has(`walked:${place}`)) { c.set(`walked:${place}`); await c.say(null, `Route ${Number(r[1]) + 1}. The road east to ${TOWN_NAMES[Number(r[1]) + 1]}. Trainers like to wait where the road bends.`); }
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
  if (id.startsWith('tr:')) { await routeTrainer(c, id); return; }
  if (id.startsWith('ranger:')) {
   const k = Number(id.split(':')[1]) + 1;
   await c.say('Route ranger', `The road to ${TOWN_NAMES[k]} is still grey and overgrown. Nobody gets through until the Hush lifts a little.`);
   await c.say('Route ranger', `Finish a lesson in ${TOWN_NAMES[k - 1]} and Moss will chart the way. Then I'll wave you through.`);
   return;
  }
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
   case 'kit': {
    const t = townOf(c.place());
    if (!t) { await c.say('Kit', 'Hey, slowpoke. Pick already!'); return; }
    for (const l of challengeLines(t)) await c.say('Kit', l.text);
    const lvl = rivalLevel(t);
    const r = await c.battle({kind: 'trainer', unit: c.units()[t].id, name: embiName(lvl), sprite: embiSprite(lvl), element: 'ember', companion: 'embi', trainer: {name: 'Kit', look: avatar('kit')}}, {canRun: false});
    if (r === 'won') { for (const l of beatenLines(t)) await c.say('Kit', l.text); c.set(`kit-beat:${t}`); c.unset(`kit-waits:${t}`); }
    else await c.say('Kit', 'Ha! Embi wins this one. Go practise, then come back. I’ll be right here.');
    return;
   }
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
 const lamps = c.lamps(), here = lamps[i], done = c.done(), t = townOf(c.place()) ?? 0;
 if (!here) return;
 if (done.includes(here.id)) { await c.say(null, 'The lamp glows warm and steady. You did that.'); return; }
 if (!c.starter()) { await c.say(null, 'The lamp is dark and cold, like it’s holding its breath.'); return; }
 if (i > 0 && !done.includes(lamps[i - 1].id)) { await c.say(null, t === 0 && i === 1 ? 'This lamp’s wick is tangled. Light the lamp by the well first.' : 'This lamp’s wick is tangled. Light the one before it first.'); return; }
 const go = await c.ask(`A dark lamp. Its glass is cold. Write a program to relight it? (Lesson ${i + 1} of ${lamps.length}: ${here.title})`, ['Relight it', 'Not now']);
 if (go !== 0) return;
 const before = TOWN_NAMES.map((_, k) => reachable(c, k));
 await c.lesson(here.id);
 const after = await c.refresh();
 c.redraw();
 if (!after.includes(here.id)) { await c.say(null, 'The lamp flickers... and fades. Finish the lesson to light it for good.'); return; }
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
 await c.say('Trainer Bram', 'Hey! You’re Moss’s new apprentice, right? Our eyes met, so we battle. Those are the rules!');
 if (!LAMP_LESSONS.some(l => c.done().includes(l)) || !c.student()) { c.set('bram-told'); await c.say('Trainer Bram', 'Oh. You haven’t lit a single lamp yet? Come back when you have. I want a real fight.'); return; }
 const r = await c.battle({kind: 'trainer', unit: 'py.u01', name: 'Glint', sprite: '/battle/glint.svg', element: 'storm', companion: 'glint', trainer: {name: 'Trainer Bram', look: avatar('bram')}}, {canRun: false});
 if (r === 'won') { c.set('beat-bram'); await c.say('Trainer Bram', 'Aw, Glint! You know your stuff. Moss picked a good one.'); }
 else await c.say('Trainer Bram', 'Ha! Go practise, then come back. I’ll be right here.');
}

// ---------- trainers on the routes: their questions come from the town you just left
const canFight = (c: Ctx, t: number) => c.student() && !!c.starter() && unitStarted(c, t);
const TRAINER_HELLO = [
 'You walked right into my line of sight. You know what that means!',
 'I’ve been practising all morning. Let’s see if it shows!',
 'A new apprentice on my road? I can’t let that pass!',
 'My companion has been itching for a battle. Ready?',
];
const TRAINER_BEATEN = [
 'Wow. You really know your stuff.',
 'I’ll be studying tonight, that’s for sure.',
 'Fair and square. The road is yours.',
 'Next time I’ll read the question twice!',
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
 else await c.say(who.name, 'Ha! Go rest up and try me again. I’m not going anywhere.');
}
