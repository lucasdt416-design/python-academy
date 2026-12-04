// Battle rules for the Practice Arena (arena.tsx), ported in spirit from the Bytebound draft's
// arena-rules.js. Pure functions over plain data: no React, no network, so tests/battle-rules.spec.ts can
// prove the promises below without a page.
//
// The promises:
// 1. Every right answer lands exactly one hit, and the foe has one hit of health per card, so answering
//    every card right always wins and every due card is asked. (Strategy never skips review.)
// 2. A wrong answer takes nothing away from progress; in the battle it only means the move misses.
// 3. Ward needs no card: it is the tactical choice. Read the foe's intent and ward before a heavy blow.
// 4. With every answer right and no ward at all, Pip cannot faint in a full session.

export const HIT = 20;
export const PIP_HP = 100;
export const WARD_BLOCK = 0.75;
export const CHARGE_FULL = 2;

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

export type Move = 'strike' | 'signature' | 'ward';
export type Battle = {
 turn: number;
 pip: number;
 foe: number;
 foeMax: number;
 charge: number;
 halo: boolean;
 pattern: Intent[];
 result: null | 'won' | 'fainted' | 'escaped';
};
export type Report = {move: Move; right: boolean | null; dealt: number; taken: number; blocked: number; intent: Intent; halo: boolean};

export function startBattle(cards: number, unit: string): Battle {
 return {turn: 0, pip: PIP_HP, foe: cards * HIT, foeMax: cards * HIT, charge: 0, halo: false, pattern: patternFor(unit), result: null};
}

export const intentOf = (b: Battle): Intent => b.pattern[b.turn % b.pattern.length];

export function canUse(b: Battle, move: Move): boolean {
 if (b.result) return false;
 return move !== 'signature' || b.charge >= CHARGE_FULL;
}

/** One turn: Pip's move (right is the answer to its card, or null for Ward), then the foe's intent. */
export function takeTurn(b: Battle, move: Move, right: boolean | null): {battle: Battle; report: Report} {
 if (!canUse(b, move)) throw Error(`${move} cannot be used now`);
 const intent = intentOf(b);
 let {foe, charge, halo, pip} = b;
 let dealt = 0;
 const ward = move === 'ward';
 if (!ward) {
  if (right) {
   dealt = Math.min(HIT, foe);
   foe -= dealt;
   if (move === 'signature') { charge = 0; halo = true; } else charge = Math.min(CHARGE_FULL, charge + 1);
  } else charge = 0;
 }
 const raw = foe > 0 ? INTENT_DAMAGE[intent] : 0;
 let blocked = 0;
 const usedHalo = halo && raw > 0;
 if (usedHalo) { blocked = raw; halo = false; } else if (ward) blocked = Math.round(raw * WARD_BLOCK);
 const taken = Math.min(pip, raw - blocked);
 pip -= taken;
 const result = foe <= 0 ? 'won' : pip <= 0 ? 'fainted' : null;
 return {battle: {...b, turn: b.turn + 1, pip, foe, charge, halo, result}, report: {move, right: ward ? null : right, dealt, taken, blocked, intent, halo: usedHalo}};
}

/** The cards ran out with the foe still standing: it gets away, and the missed cards come back. */
export function outOfCards(b: Battle): Battle {
 return b.result ? b : {...b, result: 'escaped'};
}
