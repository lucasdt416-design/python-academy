// Battle rules for the Practice Arena (arena.tsx), ported in spirit from the Bytebound draft's
// arena-rules.js. Pure functions over plain data: no React, no network, so tests/battle-rules.spec.ts can
// prove the promises below without a page.
//
// The promises:
// 1. Every right answer lands exactly one hit, and the foe has one hit of health per card, so answering
//    every card right always wins and every due card is asked. Elements and signatures never change the
//    number of hits: they change charge, defence and healing. (Strategy never skips review.)
// 2. A wrong answer takes nothing away from progress; in the battle it only means the move misses.
// 3. Ward and Swap need no card: they are the tactical choices. Spellcraft needs no card either: it
//    needs a program the learner writes, once a battle, and it heals and charges rather than hits.
// 4. With every answer right and no ward at all, the lead companion cannot faint in a full session.
// 5. Spells, creature specials and bond perks never change the number of hits either: a spell guards,
//    heals, binds or focuses; a creature's special saps the charge or shatters a guard, and never hits
//    harder than a strike; a bond perk only ever helps (so 1 and 4 hold at every bond).

import {POWER, lookOf} from './creatures';

export const HIT = 20;
export const WARD_BLOCK = 0.75;
export const CHARGE_FULL = 2;
export const STRONG_TAKEN = 0.8;
export const WEAK_TAKEN = 1.25;
export const MEND = 25;
export const SPELL_HEAL = 30;
export const SPELL_TOUCH = 15;
export const REVIVE_SHARE = 0.5;
export const MIST_TURNS = 3;

// Bond (handoff 69): how well a companion understands you. For every card answered right the server
// gives the companion in front 2 points and each teammate behind 1 (backend/app/review.py), so bond grows
// from learning, not from time spent. A level's `at` is in points: 3, 10, 20 and 35 right answers in front. Each level adds one small perk. Levels are read at the start of a battle.
export type Perk = 'steady' | 'tough' | 'guard' | 'cheer';
export const FRONT_POINTS = 2;
export const GUARD_TAKEN = 0.9;
export const CHEER_HEAL = 5;
export const BOND_LEVELS: {at: number; name: string; perk: null | {kind: Perk; name: string; detail: string}}[] = [
 {at: 0, name: 'New friend', perk: null},
 {at: 6, name: 'Curious', perk: {kind: 'steady', name: 'Steady', detail: 'A miss keeps one charge instead of losing it all.'}},
 {at: 20, name: 'Friendly', perk: {kind: 'tough', name: 'Tough it out', detail: 'Once a battle, holds on with 1 HP after a hit that would knock it out.'}},
 {at: 40, name: 'Trusting', perk: {kind: 'guard', name: 'Has your back', detail: 'Takes 10% less from every attack.'}},
 {at: 70, name: 'Bonded', perk: {kind: 'cheer', name: 'Cheers you on', detail: `Heals ${CHEER_HEAL} HP each time you answer right with it in front.`}},
];
export const BOND_MAX = BOND_LEVELS.length - 1;

/** Evolved looks (drawn in art/sculpt/companions.py). An evolution is a new drawing and a new name, at
 * Friendly and at Bonded; health, signature and every battle number stay the same (promises 1 to 5). */
export const EVOLUTIONS: Partial<Record<CompanionId, [string, string]>> = {
 pip: ['Briarpip', 'Orchidrake'], wick: ['Kilnwick', 'Forgeheart'], nori: ['Norishell', 'Moontide'], quill: ['Quillbolt', 'Tempestowl'],
 embi: ['Coralflare', 'Reefdrake'], glint: ['Sparkhorn', 'Tempestusk'], mallet: ['Hammerjaw', 'Anvilshark'], bristle: ['Cinderquill', 'Kilnspine'],
 lumen: ['Lanternlot', 'Abyssglow'], shard: ['Keyward', 'Archsentinel'], riffle: ['Foldfox', 'Archivulpine'],
};
/** Bond levels at which a companion with EVOLUTIONS takes its second and third look. */
export const EVOLVE_AT = [2, 4] as const;
export const stageOf = (id: CompanionId, level: number): 1 | 2 | 3 => !EVOLUTIONS[id] ? 1 : level >= EVOLVE_AT[1] ? 3 : level >= EVOLVE_AT[0] ? 2 : 1;
export const formName = (id: CompanionId, level: number): string => { const st = stageOf(id, level); return st === 1 ? COMPANIONS[id].name : EVOLUTIONS[id]![st - 2]; };
export const spriteOf = (id: CompanionId, level = 0): string => { const st = stageOf(id, level); return st === 1 ? `/battle/${id}.svg` : `/battle/evo/${id}-${st}.svg`; };
/** The next look and the bond level it comes at, or null when there is none left. */
export function nextForm(id: CompanionId, level: number): {name: string; at: number} | null {
 const evo = EVOLUTIONS[id], st = stageOf(id, level);
 return evo && st < 3 ? {name: evo[st - 1], at: EVOLVE_AT[st - 1]} : null;
}
/** The bond level (0 to BOND_MAX) for a number of bond points. */
export function bondLevel(points: number): number {
 let level = 0;
 BOND_LEVELS.forEach((l, i) => { if (points >= l.at) level = i; });
 return level;
}
/** Whether a companion at this bond level has this perk (each level keeps the perks below it). */
export const hasPerk = (level: number, perk: Perk) => BOND_LEVELS.findIndex(l => l.perk?.kind === perk) <= level;
/** Points into the current level and the points the next level needs (null at the top). */
export function bondProgress(points: number): {level: number; into: number; span: number | null} {
 const level = bondLevel(points), next = BOND_LEVELS[level + 1];
 return {level, into: points - BOND_LEVELS[level].at, span: next ? next.at - BOND_LEVELS[level].at : null};
}

export type Element = 'grove' | 'tide' | 'ember' | 'storm';
export const ELEMENT_TEXT: Record<Element, {name: string; mark: string}> = {
 grove: {name: 'Grove', mark: '✿'}, tide: {name: 'Tide', mark: '≈'}, ember: {name: 'Ember', mark: '✷'}, storm: {name: 'Storm', mark: 'ϟ'},
};
const BEATS: Partial<Record<Element, Element>> = {grove: 'tide', tide: 'ember', ember: 'grove'};
export const beats = (a: Element, b: Element) => BEATS[a] === b;
export const MATCHUP_RULE = 'Grove beats Tide, Tide beats Ember, Ember beats Grove. Storm is neutral.';

export type Signature = 'halo' | 'mend' | 'pin' | 'veil';
export type CompanionId = 'pip' | 'wick' | 'nori' | 'quill' | 'embi' | 'glint' | 'mallet' | 'bristle' | 'lumen' | 'shard' | 'riffle';
/** joinsAt: creatures tamed before it joins (for the three starters it depends on the learner's pick: joinOrder).
 * gift: instead, given by a person on the map for mastering a sidequest (app/sidequests.ts). */
export type Companion = {id: CompanionId; name: string; element: Element; hp: number; about: string; signature: {kind: Signature; name: string; detail: string}; joinsAt: number; gift?: {from: string; quest: string}};
export const COMPANIONS: Record<CompanionId, Companion> = {
 pip: {id: 'pip', name: 'Pip', element: 'grove', hp: 100, about: 'a jade orchid drake', joinsAt: 0,
  signature: {kind: 'halo', name: 'Thorn Halo', detail: 'A hit, and a halo blocks the next attack.'}},
 wick: {id: 'wick', name: 'Wick', element: 'ember', hp: 95, about: 'a walking clay kiln with a candle flame', joinsAt: 0,
  signature: {kind: 'veil', name: 'Kiln Veil', detail: 'A hit, and the next two attacks are halved.'}},
 nori: {id: 'nori', name: 'Nori', element: 'tide', hp: 110, about: 'a moon jelly turtle with a glass shell', joinsAt: 1,
  signature: {kind: 'mend', name: 'Pearl Mend', detail: `A hit, and Nori's team heals ${MEND} each.`}},
 quill: {id: 'quill', name: 'Quill', element: 'storm', hp: 90, about: 'a storm owl hatchling', joinsAt: 2,
  signature: {kind: 'pin', name: 'Lightning Pin', detail: 'A hit, and the foe loses its next attack.'}},
 embi: {id: 'embi', name: 'Embi', element: 'ember', hp: 100, about: 'a tiny coral dragon cupping a warm ember', joinsAt: 5,
  signature: {kind: 'veil', name: 'Ember Hug', detail: 'A hit, and the next two attacks are halved.'}},
 glint: {id: 'glint', name: 'Glint', element: 'storm', hp: 105, about: 'a chubby narwhal with a sparking gold horn', joinsAt: 8,
  signature: {kind: 'mend', name: 'Bubble Mend', detail: `A hit, and Glint's team heals ${MEND} each.`}},
 mallet: {id: 'mallet', name: 'Mallet', element: 'tide', hp: 110, about: 'a round hammerhead shark with a tiny mallet', joinsAt: 11,
  signature: {kind: 'pin', name: 'Hammer Bonk', detail: 'A hit, and the foe loses its next attack.'}},
 // Gifts: each joins once its sidequest is mastered. Signatures reuse the four kinds, so promise 1 holds.
 bristle: {id: 'bristle', name: 'Bristle', element: 'ember', hp: 100, about: 'a cinder hedgehog whose quills glow like coals', joinsAt: Infinity,
  gift: {from: 'Tamsin', quest: 'Tamsin’s crash report'},
  signature: {kind: 'halo', name: 'Coal Curl', detail: 'A hit, and Bristle curls up to block the next attack.'}},
 lumen: {id: 'lumen', name: 'Lumen', element: 'tide', hp: 105, about: 'an axolotl from the deep stacks with a bubble lantern', joinsAt: Infinity,
  gift: {from: 'Wren', quest: 'Wren’s soggy save'},
  signature: {kind: 'mend', name: 'Bubble Mend', detail: `A hit, and Lumen's team heals ${MEND} each.`}},
 shard: {id: 'shard', name: 'Shard', element: 'storm', hp: 95, about: 'a small stone guardian carved from a Keystone sliver, humming with light', joinsAt: Infinity,
  gift: {from: 'Corvane', quest: 'Corvane’s first lesson'},
  signature: {kind: 'pin', name: 'Keystone Hum', detail: 'A hit, and the foe loses its next attack.'}},
 riffle: {id: 'riffle', name: 'Riffle', element: 'grove', hp: 100, about: 'a paper fox folded from the Quiet Archive’s catalogue cards, leaf-green ears and all', joinsAt: Infinity,
  gift: {from: 'Tumble', quest: 'Tumble’s one-swap rule'},
  signature: {kind: 'veil', name: 'Card Shuffle', detail: 'A hit, and the next two attacks are halved.'}},
};
export const COMPANION_ORDER: CompanionId[] = ['pip', 'wick', 'nori', 'quill', 'embi', 'glint', 'mallet', 'bristle', 'lumen', 'shard', 'riffle'];
/** The three a learner picks one of, before the first battle. Pip, the guide, always comes along. */
export const STARTERS: CompanionId[] = ['wick', 'nori', 'quill'];
/** Joining order of the first four: Pip and the chosen starter, then the other two starters in the usual order. */
export function joinOrder(starter: CompanionId | null): CompanionId[] {
 const first = starter && STARTERS.includes(starter) ? starter : 'wick';
 return ['pip', first, ...STARTERS.filter(id => id !== first)];
}
/** Creatures tamed before each place in joinOrder joins: two from the start, then one more at the first
 * tamed creature and one more at the second. Later companions keep their own joinsAt (5, 8, 11). */
export const JOINS_AT = [0, 0, 1, 2];
export function joinsAtFor(id: CompanionId, starter: CompanionId | null = null): number {
 const i = joinOrder(starter).indexOf(id);
 return i >= 0 ? JOINS_AT[i] : COMPANIONS[id].joinsAt;
}
/** The team: Pip and the starter, the other starters at one and two tamed, Embi at five, Glint at eight,
 * Mallet at eleven, and gifted ones once their sidequest is mastered. */
export function teamFor(tamed: number, gifts: CompanionId[] = [], starter: CompanionId | null = null): CompanionId[] {
 const order = [...joinOrder(starter), ...COMPANION_ORDER.filter(id => !STARTERS.includes(id) && id !== 'pip')];
 return order.filter(id => COMPANIONS[id].gift ? gifts.includes(id) : joinsAtFor(id, starter) <= tamed);
}

// Each unit's creature has an element, a power and a rhythm (creatures.ts), so a matchup can be planned.
export const elementOf = (unit: string): Element => lookOf(unit).element;
export const powerOf = (unit: string): number => POWER[lookOf(unit).power].scale;

export type Intent = 'strike' | 'heavy' | 'rest' | 'sap' | 'shatter';
export const INTENT_DAMAGE: Record<Intent, number> = {strike: 10, heavy: 25, rest: 0, sap: 6, shatter: 10};
export const INTENT_TEXT: Record<Intent, {name: string; detail: string}> = {
 strike: {name: 'Quick hit', detail: 'A light attack.'},
 heavy: {name: 'Heavy blow', detail: 'A big attack. Ward to block most of it.'},
 rest: {name: 'Catching its breath', detail: 'It will not attack this turn.'},
 sap: {name: 'Sap', detail: 'A light attack that drains one charge if it lands. Ward or pin to keep it.'},
 shatter: {name: 'Shatter', detail: 'Breaks any halo or veil, then a light attack. Ward still helps.'},
};
/** The name a creature gives its special move (creatures.ts), or the move's own name. */
export const intentName = (unit: string, intent: Intent): string => (intent === 'sap' || intent === 'shatter') && lookOf(unit).special ? lookOf(unit).special! : INTENT_TEXT[intent].name;

// Spellcraft effects (spells.ts gives each spell one): none of them deals damage (promise 5).
export type SpellEffect = 'mend' | 'aegis' | 'mist' | 'bind' | 'focus' | 'revive';
export const SPELL_EFFECTS: Record<SpellEffect, {name: string; mark: string; detail: string}> = {
 mend: {name: 'Mend', mark: '✚', detail: `The team heals ${SPELL_HEAL} each, and the charge fills.`},
 aegis: {name: 'Aegis', mark: '◎', detail: `A halo blocks the next attack whole, and the team heals ${SPELL_TOUCH} each.`},
 mist: {name: 'Mist', mark: '≋', detail: `The next ${MIST_TURNS} attacks are halved, and the charge fills.`},
 bind: {name: 'Bind', mark: '∞', detail: 'The foe loses its next attack, and the charge fills.'},
 focus: {name: 'Focus', mark: '◉', detail: 'For the rest of the battle a wrong answer no longer breaks the charge; the charge fills.'},
 revive: {name: 'Revive', mark: '✦', detail: `Knocked-out companions come back with half their health; the others heal ${SPELL_TOUCH}.`},
};

// Each unit's creature fights to its own rhythm (creatures.ts), so the intent can be read and planned for.
export const patternFor = (unit: string): Intent[] => lookOf(unit).rhythm;

export type Move = 'strike' | 'signature' | 'ward' | 'swap' | 'spell';
export type Fighter = {id: CompanionId; hp: number; bond: number; toughed: boolean};
export type Battle = {
 turn: number;
 team: Fighter[];
 active: number;
 foe: number;
 foeMax: number;
 foeElement: Element;
 foePower: number;
 charge: number;
 halo: boolean;
 veil: number;
 pinned: boolean;
 focus: boolean;
 spellUsed: boolean;
 pattern: Intent[];
 result: null | 'won' | 'fainted' | 'escaped';
};
export type Report = {
 move: Move; right: boolean | null; actor: CompanionId; dealt: number; taken: number; blocked: number; intent: Intent;
 halo: boolean; veil: boolean; pinned: boolean; healed: number; revived: CompanionId[]; spell: SpellEffect | null; sapped: boolean; shattered: boolean; matchup: 'strong' | 'weak' | null; swappedTo: CompanionId | null; fainted: CompanionId | null;
 steady: boolean; toughed: CompanionId | null; cheered: number;
};

/** bonds: each companion's bond points; its level (and so its perks) is fixed for this battle. */
export function startBattle(cards: number, unit: string, team: CompanionId[] = ['pip'], bonds: Partial<Record<CompanionId, number>> = {}): Battle {
 const ids = team.length ? team : ['pip' as CompanionId];
 return {turn: 0, team: ids.map(id => ({id, hp: COMPANIONS[id].hp, bond: bondLevel(bonds[id] ?? 0), toughed: false})), active: 0, foe: cards * HIT, foeMax: cards * HIT, foeElement: elementOf(unit), foePower: powerOf(unit),
  charge: 0, halo: false, veil: 0, pinned: false, focus: false, spellUsed: false, pattern: patternFor(unit), result: null};
}

export const intentOf = (b: Battle): Intent => b.pattern[b.turn % b.pattern.length];
export const activeOf = (b: Battle): Companion => COMPANIONS[b.team[b.active].id];
/** How the active companion stands against this foe: strong (it beats the foe), weak (the foe beats it), or neither. */
export function matchup(b: Battle, id: CompanionId = b.team[b.active].id): 'strong' | 'weak' | null {
 const el = COMPANIONS[id].element;
 return beats(el, b.foeElement) ? 'strong' : beats(b.foeElement, el) ? 'weak' : null;
}

export function canUse(b: Battle, move: Move, swapTo?: number): boolean {
 if (b.result) return false;
 if (move === 'signature') return b.charge >= CHARGE_FULL;
 if (move === 'spell') return !b.spellUsed;
 if (move === 'swap') return swapTo !== undefined && swapTo !== b.active && !!b.team[swapTo] && b.team[swapTo].hp > 0;
 return true;
}

/** One turn: the active companion's move (right is the answer to its card, or null for Ward, Swap and a
 * spell, whose effect is given), then the foe's intent, against whoever is now in front. */
export function takeTurn(b: Battle, move: Move, right: boolean | null, swapTo?: number, effect: SpellEffect = 'mend'): {battle: Battle; report: Report} {
 if (!canUse(b, move, swapTo)) throw Error(`${move} cannot be used now`);
 const intent = intentOf(b), actor = b.team[b.active].id;
 const team = b.team.map(f => ({...f}));
 let {foe, charge, halo, veil, pinned, active, spellUsed, focus} = b;
 let dealt = 0, healed = 0, swappedTo: CompanionId | null = null, steady = false, cheered = 0, toughed: CompanionId | null = null;
 const revived: CompanionId[] = [];
 const heal = (f: Fighter, n: number) => { const add = Math.min(n, COMPANIONS[f.id].hp - f.hp); f.hp += add; healed += add; };
 const me = team[b.active];
 const answered = move === 'strike' || move === 'signature';
 const fit = matchup(b);
 if (move === 'swap') { active = swapTo!; swappedTo = team[active].id; }
 if (move === 'spell') {
  // Only a spell whose checks passed is cast; a failed one costs no turn, so the page never calls this.
  spellUsed = true;
  if (effect !== 'aegis' && effect !== 'revive') charge = CHARGE_FULL;
  if (effect === 'mend') for (const f of team) if (f.hp > 0) heal(f, SPELL_HEAL);
  if (effect === 'aegis') { halo = true; for (const f of team) if (f.hp > 0) heal(f, SPELL_TOUCH); }
  if (effect === 'mist') veil = Math.max(veil, MIST_TURNS);
  if (effect === 'bind') pinned = true;
  if (effect === 'focus') focus = true;
  if (effect === 'revive') for (const f of team) {
   if (f.hp <= 0) { f.hp = Math.round(COMPANIONS[f.id].hp * REVIVE_SHARE); revived.push(f.id); } else heal(f, SPELL_TOUCH);
  }
 }
 if (answered) {
  if (right) {
   dealt = Math.min(HIT, foe);
   foe -= dealt;
   if (move === 'signature') {
    charge = 0;
    const kind = COMPANIONS[actor].signature.kind;
    if (kind === 'halo') halo = true;
    else if (kind === 'veil') veil = 2;
    else if (kind === 'pin') pinned = true;
    else for (const f of team) if (f.hp > 0) heal(f, MEND);
   } else charge = Math.min(CHARGE_FULL, charge + (fit === 'strong' ? 2 : 1));
   if (hasPerk(me.bond, 'cheer')) { cheered = Math.min(CHEER_HEAL, COMPANIONS[me.id].hp - me.hp); me.hp += cheered; }
  } else if (focus) { /* Focus: a miss keeps the charge. */ }
  else if (hasPerk(me.bond, 'steady') && charge > 0) { charge = 1; steady = true; }
  else charge = 0;
 }
 // The foe acts on whoever is in front now.
 const target = team[active], against = matchup({...b, active, team}, target.id);
 let raw = foe > 0 ? Math.round(INTENT_DAMAGE[intent] * b.foePower) : 0;
 const usedPin = pinned && raw > 0;
 if (usedPin) { raw = 0; pinned = false; }
 // Shatter breaks a guard before it lands, so the halo and the veil are gone either way.
 const shattered = intent === 'shatter' && raw > 0 && (halo || veil > 0);
 if (shattered) { halo = false; veil = 0; }
 raw = Math.round(raw * (against === 'strong' ? STRONG_TAKEN : against === 'weak' ? WEAK_TAKEN : 1) * (hasPerk(target.bond, 'guard') ? GUARD_TAKEN : 1));
 let blocked = 0;
 const usedHalo = halo && raw > 0;
 const usedVeil = !usedHalo && veil > 0 && raw > 0;
 if (usedHalo) { blocked = raw; halo = false; }
 else {
  if (usedVeil) { blocked += Math.round(raw / 2); veil -= 1; }
  if (move === 'ward') blocked += Math.round((raw - blocked) * WARD_BLOCK);
 }
 let taken = Math.min(target.hp, raw - blocked);
 if (taken > 0 && taken >= target.hp && foe > 0 && target.hp > 1 && hasPerk(target.bond, 'tough') && !target.toughed) {
  // It understands what is at stake, and holds on.
  taken = target.hp - 1; target.toughed = true; toughed = target.id;
 }
 target.hp -= taken;
 // Sap drains a charge only if some of it lands.
 const sapped = intent === 'sap' && taken > 0 && charge > 0;
 if (sapped) charge -= 1;
 let fainted: CompanionId | null = null;
 if (target.hp <= 0 && foe > 0) {
  fainted = target.id;
  const next = team.findIndex(f => f.hp > 0);
  if (next >= 0) active = next;
 }
 const result = foe <= 0 ? 'won' : team.every(f => f.hp <= 0) ? 'fainted' : null;
 return {battle: {...b, turn: b.turn + 1, team, active, foe, charge, halo, veil, pinned, focus, spellUsed, result},
  report: {move, right: answered ? right : null, actor, dealt, taken, blocked, intent, halo: usedHalo, veil: usedVeil, pinned: usedPin, healed, revived, spell: move === 'spell' ? effect : null, sapped, shattered, matchup: answered ? fit : null, swappedTo, fainted, steady, toughed, cheered}};
}

/** The cards ran out with the foe still standing: it gets away, and the missed cards come back. */
export function outOfCards(b: Battle): Battle {
 return b.result ? b : {...b, result: 'escaped'};
}
