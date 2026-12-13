// What every fighter's moves are called, and what they look like on screen. The rules (damage, charge,
// wards) stay in battle-rules.ts and are the same for everyone; this file only gives each companion and
// each creature its own named moves and effects, so a fight reads and looks like that creature's fight.
import {COMPANIONS, type CompanionId, type Element, type Intent} from '../battle-rules';

export type Fx = 'leaf' | 'ember' | 'bubble' | 'spark' | 'ink' | 'slam' | 'shield' | 'halo' | 'quake' | 'web' | 'drain';
export type MoveLook = {name: string; fx: Fx; blurb: string};

const BY_ELEMENT: Record<Element, {strike: MoveLook; ward: MoveLook}> = {
 grove: {strike: {name: 'Vine Lash', fx: 'leaf', blurb: 'Whips a vine across the foe.'}, ward: {name: 'Leaf Wall', fx: 'shield', blurb: 'Leaves fold into a wall.'}},
 ember: {strike: {name: 'Ember Toss', fx: 'ember', blurb: 'Lobs a hot coal.'}, ward: {name: 'Heat Haze', fx: 'shield', blurb: 'A shimmer the foe swings through.'}},
 tide: {strike: {name: 'Bubble Burst', fx: 'bubble', blurb: 'A volley of popping bubbles.'}, ward: {name: 'Shell Up', fx: 'shield', blurb: 'Tucks into its shell.'}},
 storm: {strike: {name: 'Static Peck', fx: 'spark', blurb: 'A crackling jab.'}, ward: {name: 'Wind Veil', fx: 'shield', blurb: 'A whirl of wind takes the blow.'}},
};
/** A few companions have their own name for their attack. */
const OWN_STRIKE: Partial<Record<CompanionId, MoveLook>> = {
 pip: {name: 'Petal Pounce', fx: 'leaf', blurb: 'Pip springs in a flurry of petals.'},
 wick: {name: 'Kiln Flare', fx: 'ember', blurb: 'Wick’s candle flares and spits a coal.'},
 nori: {name: 'Moon Splash', fx: 'bubble', blurb: 'A wave of glowing water.'},
 quill: {name: 'Thunder Quill', fx: 'spark', blurb: 'A feather tipped with lightning.'},
 mallet: {name: 'Mallet Bonk', fx: 'slam', blurb: 'Bonk.'},
 glint: {name: 'Horn Spark', fx: 'spark', blurb: 'The golden horn crackles.'},
};
export const strikeOf = (id: CompanionId): MoveLook => OWN_STRIKE[id] ?? BY_ELEMENT[COMPANIONS[id].element].strike;
export const wardOf = (id: CompanionId): MoveLook => BY_ELEMENT[COMPANIONS[id].element].ward;
export const signatureOf = (id: CompanionId): MoveLook => ({name: COMPANIONS[id].signature.name, fx: COMPANIONS[id].signature.kind === 'halo' ? 'halo' : fxOf(COMPANIONS[id].element), blurb: COMPANIONS[id].signature.detail});
export const fxOf = (e: Element): Fx => e === 'grove' ? 'leaf' : e === 'ember' ? 'ember' : e === 'tide' ? 'bubble' : 'spark';

/** Each creature's own moves, one per intent. */
const CREATURE_MOVES: Record<string, Partial<Record<Intent, MoveLook>>> = {
 'py.u01': {strike: {name: 'Ink Flick', fx: 'ink', blurb: 'A splash of ink.'}, heavy: {name: 'Inkstorm', fx: 'spark', blurb: 'Ink and static, all at once.'}, sap: {name: 'Ink Blot', fx: 'drain', blurb: 'Blots out a charge.'}},
 'py.u02': {strike: {name: 'Fin Slap', fx: 'bubble', blurb: 'Slap.'}, heavy: {name: 'Riptide', fx: 'bubble', blurb: 'A crashing wave.'}, shatter: {name: 'Split Tail', fx: 'slam', blurb: 'Three tails, three ways.'}},
 'py.u03': {strike: {name: 'Root Snap', fx: 'leaf', blurb: 'Snap.'}, heavy: {name: 'Loop Lash', fx: 'leaf', blurb: 'Round and round, then whack.'}, sap: {name: 'Coil Squeeze', fx: 'drain', blurb: 'Squeezes out a charge.'}},
 'py.u04': {strike: {name: 'Dust Puff', fx: 'slam', blurb: 'Achoo.'}, heavy: {name: 'Cabinet Crush', fx: 'slam', blurb: 'All the drawers at once.'}, shatter: {name: 'Drawer Slam', fx: 'slam', blurb: 'Slams a drawer on your guard.'}},
 'py.u05': {strike: {name: 'Chime', fx: 'spark', blurb: 'Ding.'}, heavy: {name: 'Thunder Peal', fx: 'spark', blurb: 'A ring you feel in your teeth.'}, sap: {name: 'Echo Drain', fx: 'drain', blurb: 'The echo takes a charge.'}},
 'py.u06': {strike: {name: 'Burr Shot', fx: 'ember', blurb: 'Hot burrs.'}, heavy: {name: 'Cinder Charge', fx: 'ember', blurb: 'A rolling ball of sparks.'}, shatter: {name: 'Burr Snag', fx: 'slam', blurb: 'Snags your guard.'}},
 'py.u07': {strike: {name: 'Pinch', fx: 'slam', blurb: 'Pinch.'}, heavy: {name: 'Tidal Crate', fx: 'bubble', blurb: 'A crate full of sea.'}, shatter: {name: 'Crate Crash', fx: 'slam', blurb: 'Crashes through your guard.'}},
 'py.u08': {strike: {name: 'Pebble', fx: 'slam', blurb: 'Plink.'}, heavy: {name: 'Standing Stone', fx: 'quake', blurb: 'The ground shakes.'}, sap: {name: 'Second Look', fx: 'drain', blurb: 'A stare that drains a charge.'}},
 'py.u09': {strike: {name: 'Nibble', fx: 'bubble', blurb: 'Nibble.'}, heavy: {name: 'Deep Snap', fx: 'bubble', blurb: 'Jaws from the dark.'}, sap: {name: 'Lure Glow', fx: 'drain', blurb: 'The lure takes a charge.'}},
 'py.u10': {strike: {name: 'Spark Bite', fx: 'ember', blurb: 'A quick bite.'}, heavy: {name: 'Web Pull', fx: 'web', blurb: 'Yanks the whole web.'}, sap: {name: 'Web Tangle', fx: 'web', blurb: 'Tangles a charge away.'}},
 'py.u11': {strike: {name: 'Plate Jab', fx: 'slam', blurb: 'Clang.'}, heavy: {name: 'Forge Rush', fx: 'ember', blurb: 'Every plate, glowing.'}, shatter: {name: 'Plate Charge', fx: 'slam', blurb: 'Breaks your guard.'}},
 'py.u12': {strike: {name: 'Rubble', fx: 'slam', blurb: 'Stones fall.'}, heavy: {name: 'Arch Fall', fx: 'quake', blurb: 'The whole arch comes down.'}, shatter: {name: 'Keystone Quake', fx: 'quake', blurb: 'The ground breaks your guard.'}},
 hush: {strike: {name: 'Hushed Whisper', fx: 'drain', blurb: 'Shh.'}, heavy: {name: 'Pause', fx: 'ink', blurb: 'Everything stops for a moment.'}, sap: {name: 'Shuffle', fx: 'drain', blurb: 'Shuffles a charge away.'}, shatter: {name: 'Silence', fx: 'quake', blurb: 'Breaks your guard.'}},
};
const GENERIC: Record<Intent, MoveLook> = {
 strike: {name: 'Tackle', fx: 'slam', blurb: 'A light attack.'},
 heavy: {name: 'Body Slam', fx: 'slam', blurb: 'A big attack.'},
 rest: {name: 'Catch Breath', fx: 'shield', blurb: 'It rests this turn.'},
 sap: {name: 'Drain', fx: 'drain', blurb: 'Drains a charge.'},
 shatter: {name: 'Guard Break', fx: 'slam', blurb: 'Breaks a guard.'},
};
export const foeMove = (unit: string, intent: Intent, element?: Element): MoveLook => {
 const own = CREATURE_MOVES[unit]?.[intent];
 if (own) return own;
 if (element && (intent === 'strike' || intent === 'heavy')) return {...BY_ELEMENT[element].strike, name: intent === 'heavy' ? `Big ${BY_ELEMENT[element].strike.name}` : BY_ELEMENT[element].strike.name};
 return GENERIC[intent];
};
/** A trainer's companion uses its own named moves when it attacks. */
export const companionFoeMove = (id: CompanionId, intent: Intent): MoveLook => intent === 'rest' ? GENERIC.rest : intent === 'heavy' ? {...strikeOf(id), name: `Mega ${strikeOf(id).name}`} : intent === 'strike' ? strikeOf(id) : {...GENERIC[intent]};
