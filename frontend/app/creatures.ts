// The arena's creatures: one for each unit, each an original design with its own picture
// (public/battle/creatures/<unit>.svg), element, rhythm and power. Names and one-line descriptions come
// from the API (backend/app/review.py CREATURES), so the server and the page agree on what a creature is
// called; this file holds only what the battle and the picture need. Design notes: handoff 67.
//
// Rules a new creature must keep (tests/battle-rules.spec.ts checks them over the whole roster):
// - Its rhythm has a rest and at most one heavy blow in any three turns, so a heavy blow can be read and
//   warded. With every answer right and no ward, the lead companion must never faint in a full session
//   (promise 4 in battle-rules.ts); battle-rules.spec.ts plays that out for every creature and lead.
// - Power changes how hard it hits, never its health: the foe has one hit of health per card (promise 1).
import type {Element, Intent} from './battle-rules';

export type Power = 'gentle' | 'steady' | 'fierce';
export const POWER: Record<Power, {name: string; scale: number}> = {
 gentle: {name: 'Gentle', scale: 0.8},
 steady: {name: 'Steady', scale: 1},
 fierce: {name: 'Fierce', scale: 1.2},
};

export type CreatureLook = {element: Element; power: Power; rhythm: Intent[]; trait: string};

const OPENS_GENTLY: Intent[] = ['rest', 'strike', 'heavy'];
const STEADY_BEAT: Intent[] = ['strike', 'heavy', 'rest'];
const FLURRY: Intent[] = ['strike', 'strike', 'heavy', 'rest'];
const POUNCE: Intent[] = ['heavy', 'rest', 'strike'];

export const CREATURES: Record<string, CreatureLook> = {
 'py.u01': {element: 'storm', power: 'gentle', rhythm: OPENS_GENTLY, trait: 'Writes before it strikes: it always takes a breath first.'},
 'py.u02': {element: 'tide', power: 'steady', rhythm: STEADY_BEAT, trait: 'Weighs every choice, then commits to a heavy one.'},
 'py.u03': {element: 'grove', power: 'steady', rhythm: FLURRY, trait: 'Goes round and round: two quick hits, a heavy one, then a rest.'},
 'py.u04': {element: 'grove', power: 'steady', rhythm: OPENS_GENTLY, trait: 'Swings its drawers shut on anything it can grab.'},
 'py.u05': {element: 'storm', power: 'steady', rhythm: OPENS_GENTLY, trait: 'Silent until it is called, then rings out hard.'},
 'py.u06': {element: 'ember', power: 'fierce', rhythm: FLURRY, trait: 'Catches every mistake on its burrs and throws it back.'},
 'py.u07': {element: 'tide', power: 'steady', rhythm: POUNCE, trait: 'Opens with whatever crate it grabs first, heavy or not.'},
 'py.u08': {element: 'grove', power: 'fierce', rhythm: OPENS_GENTLY, trait: 'Watches once, watches twice, then brings the stone down.'},
 'py.u09': {element: 'tide', power: 'steady', rhythm: STEADY_BEAT, trait: 'Lures you in with a saved page, then snaps.'},
 'py.u10': {element: 'ember', power: 'fierce', rhythm: FLURRY, trait: 'Quick bites along the web, then a heavy pull when it finds a match.'},
 'py.u11': {element: 'ember', power: 'fierce', rhythm: POUNCE, trait: 'Charges with every plate at once, then has to reassemble.'},
 'py.u12': {element: 'storm', power: 'fierce', rhythm: STEADY_BEAT, trait: 'Every block leans on the keystone: hit the eye.'},
 'cs.u01': {element: 'storm', power: 'gentle', rhythm: FLURRY, trait: 'Flicks on, flicks off: small shocks, then a big one.'},
 'cs.u03': {element: 'tide', power: 'steady', rhythm: OPENS_GENTLY, trait: 'Splits the dark in half each turn, closing in.'},
};

const FALLBACK: CreatureLook = {element: 'storm', power: 'steady', rhythm: STEADY_BEAT, trait: ''};
export const lookOf = (unit: string): CreatureLook => CREATURES[unit] ?? FALLBACK;
/** The creature's picture; a unit without one shows the first creature's. */
export const pictureOf = (unit: string): string => `/battle/creatures/${CREATURES[unit] ? unit : 'py.u01'}.svg`;
