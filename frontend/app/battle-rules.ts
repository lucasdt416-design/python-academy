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
// 5. Bond perks only ever help, and never change the number of hits (so 1 and 4 hold at every bond).

export const HIT = 20;
export const WARD_BLOCK = 0.75;
export const CHARGE_FULL = 2;
export const STRONG_TAKEN = 0.8;
export const WEAK_TAKEN = 1.25;
export const MEND = 25;
export const SPELL_HEAL = 30;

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
export type CompanionId = 'pip' | 'wick' | 'nori' | 'quill';
export type Companion = {id: CompanionId; name: string; element: Element; hp: number; about: string; signature: {kind: Signature; name: string; detail: string}; joinsAt: number};
export const COMPANIONS: Record<CompanionId, Companion> = {
 pip: {id: 'pip', name: 'Pip', element: 'grove', hp: 100, about: 'a jade orchid drake', joinsAt: 0,
  signature: {kind: 'halo', name: 'Thorn Halo', detail: 'A hit, and a halo blocks the next attack.'}},
 wick: {id: 'wick', name: 'Wick', element: 'ember', hp: 95, about: 'a walking clay kiln with a candle flame', joinsAt: 0,
  signature: {kind: 'veil', name: 'Kiln Veil', detail: 'A hit, and the next two attacks are halved.'}},
 nori: {id: 'nori', name: 'Nori', element: 'tide', hp: 110, about: 'a moon jelly turtle with a glass shell', joinsAt: 1,
  signature: {kind: 'mend', name: 'Pearl Mend', detail: `A hit, and Nori's team heals ${MEND} each.`}},
 quill: {id: 'quill', name: 'Quill', element: 'storm', hp: 90, about: 'a storm owl hatchling', joinsAt: 3,
  signature: {kind: 'pin', name: 'Lightning Pin', detail: 'A hit, and the foe loses its next attack.'}},
};
export const COMPANION_ORDER: CompanionId[] = ['pip', 'wick', 'nori', 'quill'];
/** Companions join as creatures are tamed: Pip and Wick from the start, Nori after one, Quill after three. */
export const teamFor = (tamed: number): CompanionId[] => COMPANION_ORDER.filter(id => COMPANIONS[id].joinsAt <= tamed);

// Each unit's creature has an element, so a matchup can be planned.
export const CREATURE_ELEMENT: Record<string, Element> = {
 'py.u01': 'storm', 'py.u02': 'tide', 'py.u03': 'grove', 'py.u04': 'grove', 'py.u05': 'storm', 'py.u06': 'ember', 'py.u07': 'tide',
 'py.u08': 'grove', 'py.u09': 'tide', 'py.u10': 'ember', 'py.u11': 'ember', 'py.u12': 'storm', 'cs.u01': 'storm', 'cs.u03': 'tide',
};
export const elementOf = (unit: string): Element => CREATURE_ELEMENT[unit] ?? 'storm';

export type Intent = 'strike' | 'heavy' | 'rest';
export const INTENT_DAMAGE: Record<Intent, number> = {strike: 10, heavy: 25, rest: 0};
export const INTENT_TEXT: Record<Intent, {name: string; detail: string}> = {
 strike: {name: 'Quick hit', detail: 'A light attack.'},
 heavy: {name: 'Heavy blow', detail: 'A big attack. Ward to block most of it.'},
 rest: {name: 'Catching its breath', detail: 'It will not attack this turn.'},
};

// Each unit's creature fights to one of these rhythms, so the intent can be read and planned for.
const PATTERNS: Intent[][] = [
 ['strike', 'heavy', 'rest'],
 ['rest', 'strike', 'heavy'],
 ['strike', 'strike', 'heavy', 'rest'],
];
export function patternFor(unit: string): Intent[] {
 let sum = 0;
 for (const ch of unit) sum += ch.charCodeAt(0);
 return PATTERNS[sum % PATTERNS.length];
}

export type Move = 'strike' | 'signature' | 'ward' | 'swap' | 'spell';
export type Fighter = {id: CompanionId; hp: number; bond: number; toughed: boolean};
export type Battle = {
 turn: number;
 team: Fighter[];
 active: number;
 foe: number;
 foeMax: number;
 foeElement: Element;
 charge: number;
 halo: boolean;
 veil: number;
 pinned: boolean;
 spellUsed: boolean;
 pattern: Intent[];
 result: null | 'won' | 'fainted' | 'escaped';
};
export type Report = {
 move: Move; right: boolean | null; actor: CompanionId; dealt: number; taken: number; blocked: number; intent: Intent;
 halo: boolean; veil: boolean; pinned: boolean; healed: number; matchup: 'strong' | 'weak' | null; swappedTo: CompanionId | null; fainted: CompanionId | null;
 steady: boolean; toughed: CompanionId | null; cheered: number;
};

/** bonds: each companion's bond points; its level (and so its perks) is fixed for this battle. */
export function startBattle(cards: number, unit: string, team: CompanionId[] = ['pip'], bonds: Partial<Record<CompanionId, number>> = {}): Battle {
 const ids = team.length ? team : ['pip' as CompanionId];
 return {turn: 0, team: ids.map(id => ({id, hp: COMPANIONS[id].hp, bond: bondLevel(bonds[id] ?? 0), toughed: false})), active: 0, foe: cards * HIT, foeMax: cards * HIT, foeElement: elementOf(unit),
  charge: 0, halo: false, veil: 0, pinned: false, spellUsed: false, pattern: patternFor(unit), result: null};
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

/** One turn: the active companion's move (right is the answer to its card, or null for Ward and Swap),
 * then the foe's intent, against whoever is now in front. */
export function takeTurn(b: Battle, move: Move, right: boolean | null, swapTo?: number): {battle: Battle; report: Report} {
 if (!canUse(b, move, swapTo)) throw Error(`${move} cannot be used now`);
 const intent = intentOf(b), actor = b.team[b.active].id;
 const team = b.team.map(f => ({...f}));
 let {foe, charge, halo, veil, pinned, active, spellUsed} = b;
 let dealt = 0, healed = 0, swappedTo: CompanionId | null = null, steady = false, cheered = 0, toughed: CompanionId | null = null;
 const me = team[b.active];
 const answered = move === 'strike' || move === 'signature';
 const fit = matchup(b);
 if (move === 'swap') { active = swapTo!; swappedTo = team[active].id; }
 if (move === 'spell') {
  // Only a spell whose checks passed is cast; a failed one costs no turn, so the page never calls this.
  spellUsed = true; charge = CHARGE_FULL;
  for (const f of team) if (f.hp > 0) { const add = Math.min(SPELL_HEAL, COMPANIONS[f.id].hp - f.hp); f.hp += add; healed += add; }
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
    else for (const f of team) if (f.hp > 0) { const add = Math.min(MEND, COMPANIONS[f.id].hp - f.hp); f.hp += add; healed += add; }
   } else charge = Math.min(CHARGE_FULL, charge + (fit === 'strong' ? 2 : 1));
   if (hasPerk(me.bond, 'cheer')) { cheered = Math.min(CHEER_HEAL, COMPANIONS[me.id].hp - me.hp); me.hp += cheered; }
  } else if (hasPerk(me.bond, 'steady') && charge > 0) { charge = 1; steady = true; }
  else charge = 0;
 }
 // The foe acts on whoever is in front now.
 const target = team[active], against = matchup({...b, active, team}, target.id);
 let raw = foe > 0 ? INTENT_DAMAGE[intent] : 0;
 const usedPin = pinned && raw > 0;
 if (usedPin) { raw = 0; pinned = false; }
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
 let fainted: CompanionId | null = null;
 if (target.hp <= 0 && foe > 0) {
  fainted = target.id;
  const next = team.findIndex(f => f.hp > 0);
  if (next >= 0) active = next;
 }
 const result = foe <= 0 ? 'won' : team.every(f => f.hp <= 0) ? 'fainted' : null;
 return {battle: {...b, turn: b.turn + 1, team, active, foe, charge, halo, veil, pinned, spellUsed, result},
  report: {move, right: answered ? right : null, actor, dealt, taken, blocked, intent, halo: usedHalo, veil: usedVeil, pinned: usedPin, healed, matchup: answered ? fit : null, swappedTo, fainted, steady, toughed, cheered}};
}

/** The cards ran out with the foe still standing: it gets away, and the missed cards come back. */
export function outOfCards(b: Battle): Battle {
 return b.result ? b : {...b, result: 'escaped'};
}
