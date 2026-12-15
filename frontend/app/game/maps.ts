// The places of the game, built tile by tile. Ground letters are in art.ts (TILES); buildings and
// furniture are prefabs placed on top. Warps join places: step on one and you are somewhere else.
import type {Biome, Facing, Look, Prefab, PrefabKind} from './art';
import type {CompanionId} from '../battle-rules';
import {LOOKS as NPC_LOOKS} from '../play';
import {NPCS, peopleIn} from '../sidequests';

export type Warp = {x: number; y: number; to: string; tx: number; ty: number; dir: Facing};
export type Sign = {x: number; y: number; text: string};
export type Person = {id: string; name: string; x: number; y: number; dir: Facing; look: Look; wander?: boolean; when?: string; unless?: string};
export type Spot = {x: number; y: number; id: string};   // something to interact with (a lamp, a computer, a pedestal), handled by the story
export type Place = {
 id: string; name: string; biome: Biome; indoor: boolean; w: number; h: number; rows: string[];
 prefabs: Prefab[]; warps: Warp[]; signs: Sign[]; people: Person[]; spots: Spot[];
 /** Areas that start a scene when the player steps in: id is handled by the story. */
 triggers: {x: number; y: number; w: number; h: number; id: string}[];
 /** Creatures in the tall grass here: a unit whose review questions they ask. */
 wild?: string;
};

class Builder {
 rows: string[][];
 prefabs: Prefab[] = []; warps: Warp[] = []; signs: Sign[] = []; people: Person[] = []; spots: Spot[] = []; triggers: Place['triggers'] = [];
 constructor(public w: number, public h: number, fill: string) { this.rows = Array.from({length: h}, () => Array(w).fill(fill)); }
 fill(x: number, y: number, w: number, h: number, c: string) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && i >= 0 && j < this.h && i < this.w) this.rows[j][i] = c; return this; }
 border(c: string, t = 1) { this.fill(0, 0, this.w, t, c).fill(0, this.h - t, this.w, t, c).fill(0, 0, t, this.h, c).fill(this.w - t, 0, t, this.h, c); return this; }
 /** A prefab; every cell it covers is solid unless listed as open (a door). */
 put(kind: PrefabKind, x: number, y: number, w: number, h: number, extra: Partial<Prefab> = {}, open: [number, number][] = []) {
  const solid: [number, number][] = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!open.some(([a, b]) => a === i && b === j)) solid.push([x + i, y + j]);
  this.prefabs.push({kind, x, y, w, h, solid: extra.solid ?? solid, ...extra});
  return this;
 }
 /** A building with its door in the middle of the bottom row: walking into the door goes inside. */
 building(kind: 'house' | 'lab' | 'hall', x: number, y: number, w: number, h: number, to: string, tx: number, ty: number, colour?: string) {
  const dx = Math.floor(w / 2);
  this.put(kind, x, y, w, h, {colour}, [[dx, h - 1]]);
  this.warps.push({x: x + dx, y: y + h - 1, to, tx, ty, dir: 'up'});
  return this;
 }
 place(id: string, name: string, biome: Biome, indoor: boolean, wild?: string): Place {
  return {id, name, biome, indoor, w: this.w, h: this.h, rows: this.rows.map(r => r.join('')), prefabs: this.prefabs, warps: this.warps, signs: this.signs, people: this.people, spots: this.spots, triggers: this.triggers, wild};
 }
}

export const LOOKS: Record<string, Look> = {
 mom: {skin: 'peach', hair: 'long', hair_colour: 'brown', outfit: 'amber', hat: 'none', eyes: 'brown'},
 moss: {skin: 'umber', hair: 'curly', hair_colour: 'grey', outfit: 'moss', hat: 'none', eyes: 'green'},
 kit: {skin: 'umber', hair: 'bun', hair_colour: 'auburn', outfit: 'clay', hat: 'goggles', eyes: 'amber'},
 hollis: {skin: 'peach', hair: 'short', hair_colour: 'brown', outfit: 'amber', hat: 'beanie', eyes: 'blue'},
 aide: {skin: 'sand', hair: 'short', hair_colour: 'black', outfit: 'slate', hat: 'none', eyes: 'brown'},
 kid: {skin: 'honey', hair: 'short', hair_colour: 'blond', outfit: 'moss', hat: 'cap', eyes: 'green'},
 fisher: {skin: 'bronze', hair: 'short', hair_colour: 'black', outfit: 'slate', hat: 'beanie', eyes: 'brown'},
 bram: {skin: 'sand', hair: 'short', hair_colour: 'auburn', outfit: 'plum', hat: 'cap', eyes: 'blue'},
 juniper: {skin: 'bronze', hair: 'long', hair_colour: 'teal', outfit: 'moss', hat: 'none', eyes: 'green'},
 ferry: {skin: 'honey', hair: 'curly', hair_colour: 'grey', outfit: 'clay', hat: 'beanie', eyes: 'brown'},
 // the Quiet Crew: grey hoods, and a very serious attitude about noise
 fitch: {skin: 'peach', hair: 'short', hair_colour: 'black', outfit: 'crew', hat: 'hood', eyes: 'brown'},
 dorrit: {skin: 'bronze', hair: 'long', hair_colour: 'auburn', outfit: 'crew', hat: 'hood', eyes: 'amber'},
 smalls: {skin: 'sand', hair: 'short', hair_colour: 'blond', outfit: 'crew', hat: 'hood', eyes: 'blue'},
};

// ---------- your room, upstairs
function bedroom(): Place {
 const b = new Builder(9, 8, '=');
 b.fill(0, 0, 9, 2, 'W');
 b.put('window', 2, 0, 2, 2, {solid: []}).put('window', 5, 0, 2, 2, {solid: []});
 b.put('bed', 1, 2, 1, 2).put('desk', 6, 2, 2, 1).put('plant', 0, 2, 1, 1).put('shelf', 8, 1, 1, 2).put('rug', 3, 4, 3, 2, {solid: [], colour: '#4a8ad8'});
 b.put('stairsdown', 8, 6, 1, 1, {solid: []});
 b.warps.push({x: 8, y: 6, to: 'home', tx: 8, ty: 3, dir: 'down'});
 b.spots.push({x: 6, y: 2, id: 'pc'}, {x: 7, y: 2, id: 'pc'});
 return b.place('bedroom', 'Your room', 'meadow', true);
}

// ---------- home, downstairs
function home(): Place {
 const b = new Builder(10, 8, '=');
 b.fill(0, 0, 10, 2, 'W');
 b.put('window', 3, 0, 2, 2, {solid: []}).put('counter', 0, 2, 3, 1).put('tv', 6, 1, 2, 2).put('table', 3, 4, 2, 2).put('plant', 9, 6, 1, 1).put('shelf', 5, 1, 1, 2);
 b.put('stairs', 8, 0, 1, 3, {solid: [[8, 0], [8, 1]]});
 b.warps.push({x: 8, y: 2, to: 'bedroom', tx: 7, ty: 6, dir: 'left'});
 b.fill(4, 7, 2, 1, 'M');
 b.warps.push({x: 4, y: 7, to: 'firstlight', tx: 5, ty: 12, dir: 'down'}, {x: 5, y: 7, to: 'firstlight', tx: 5, ty: 12, dir: 'down'});
 b.people.push({id: 'mom', name: 'Mom', x: 2, y: 4, dir: 'right', look: LOOKS.mom});
 b.spots.push({x: 6, y: 2, id: 'tv'}, {x: 7, y: 2, id: 'tv'});
 return b.place('home', 'Home', 'meadow', true);
}

// ---------- Moss's lab
function lab(): Place {
 const b = new Builder(12, 10, '+');
 b.fill(0, 0, 12, 2, 'V');
 b.put('machine', 0, 1, 2, 2).put('machine', 10, 1, 2, 2).put('shelf', 3, 1, 1, 2).put('shelf', 8, 1, 1, 2).put('shelf', 0, 6, 1, 2).put('shelf', 11, 6, 1, 2);
 b.put('counter', 3, 4, 5, 1);
 b.spots.push({x: 3, y: 4, id: 'starter:wick'}, {x: 5, y: 4, id: 'starter:nori'}, {x: 7, y: 4, id: 'starter:quill'});
 b.put('plant', 3, 8, 1, 1).put('plant', 8, 8, 1, 1);
 b.fill(5, 9, 2, 1, 'M');
 b.warps.push({x: 5, y: 9, to: 'firstlight', tx: 19, ty: 12, dir: 'down'}, {x: 6, y: 9, to: 'firstlight', tx: 19, ty: 12, dir: 'down'});
 b.people.push({id: 'moss', name: 'Moss', x: 6, y: 3, dir: 'down', look: LOOKS.moss});   // behind the counter: talk across it
 b.people.push({id: 'aide', name: 'Lab aide', x: 9, y: 6, dir: 'left', look: LOOKS.aide, wander: true});
 b.people.push({id: 'kit', name: 'Kit', x: 7, y: 6, dir: 'up', look: LOOKS.kit, when: 'kit-in-lab'});
 return b.place('lab', 'Moss’s lab', 'meadow', true);
}

/** Lamp i of Firstlight sits here: each one is a lesson of unit 1, lit by finishing it. */
export const FIRSTLIGHT_LAMPS: [number, number][] = [[10, 15], [15, 15], [8, 18], [17, 18], [12, 20]];

// ---------- Firstlight Village
function firstlight(): Place {
 const b = new Builder(26, 24, '.');
 b.border('T');
 b.fill(1, 1, 24, 1, 'T').fill(1, 22, 24, 1, 'T');
 // paths: north road, the lane past both doors, the square
 b.fill(12, 0, 2, 15, ':').fill(4, 13, 18, 2, ':').fill(5, 12, 1, 1, ':').fill(19, 12, 1, 1, ':').fill(9, 15, 8, 6, ':');
 b.building('house', 3, 8, 5, 4, 'home', 4, 6, 'red');
 b.building('lab', 16, 8, 6, 4, 'lab', 5, 8, 'blue');
 b.building('house', 3, 2, 4, 4, 'firstlight', 5, 7, 'green');      // a neighbour's house (locked)
 b.warps.pop();
 b.put('well', 12, 17, 2, 2);
 FIRSTLIGHT_LAMPS.forEach(([x, y], i) => { b.put('lamp', x, y - 1, 1, 2, {solid: [[x, y]], lesson: ['hello', 'variables', 'input', 'choices', 'adventure'][i]}); b.spots.push({x, y, id: `lamp:${i}`}); });
 b.fill(2, 17, 5, 4, '~');
 b.fill(8, 4, 3, 3, ',').fill(16, 3, 6, 2, ',').fill(20, 17, 4, 3, ',').fill(2, 15, 3, 1, ',');
 b.fill(16, 5, 6, 1, 'f').fill(2, 6, 1, 1, 'T').fill(23, 9, 1, 3, 'T').fill(9, 9, 1, 1, 'T').fill(22, 5, 2, 2, 'T');
 b.put('sign', 14, 4, 1, 1); b.signs.push({x: 14, y: 4, text: 'FIRSTLIGHT VILLAGE. Where the first lamp was ever lit.'});
 b.put('sign', 8, 12, 1, 1); b.signs.push({x: 8, y: 12, text: 'Your house.'});
 b.put('sign', 15, 11, 1, 1); b.signs.push({x: 15, y: 11, text: 'MOSS’S LAB. Inventions, repairs, and companions.'});
 b.put('boat', 3, 18, 2, 2);
 b.warps.push({x: 12, y: 0, to: 'route1', tx: 8, ty: 30, dir: 'up'}, {x: 13, y: 0, to: 'route1', tx: 9, ty: 30, dir: 'up'});
 b.triggers.push({x: 12, y: 1, w: 2, h: 2, id: 'leave-north'});
 b.people.push({id: 'hollis', name: 'Hollis', x: 11, y: 16, dir: 'down', look: LOOKS.hollis});
 b.people.push({id: 'kid', name: 'Pell', x: 20, y: 15, dir: 'left', look: LOOKS.kid, wander: true});
 b.people.push({id: 'fisher', name: 'Old Tamar', x: 7, y: 19, dir: 'left', look: LOOKS.fisher});
 return b.place('firstlight', 'Firstlight Village', 'meadow', false);
}

// ---------- Route 1: north out of Firstlight, tall grass where the Inkwisps hide
function route1(): Place {
 const b = new Builder(18, 32, '.');
 b.border('T', 2);
 b.fill(8, 30, 2, 2, ':').fill(8, 22, 2, 8, ':').fill(4, 20, 6, 2, ':').fill(4, 12, 2, 8, ':').fill(4, 10, 10, 2, ':').fill(12, 2, 2, 8, ':').fill(12, 0, 2, 2, ':');
 b.fill(10, 23, 5, 5, '"').fill(3, 23, 4, 4, '"').fill(7, 13, 4, 5, '"').fill(13, 13, 3, 6, '"').fill(2, 4, 8, 4, '"');
 b.fill(2, 21, 2, 1, ',').fill(14, 20, 2, 2, ',').fill(15, 4, 1, 3, ',');
 b.fill(10, 18, 1, 2, 'T').fill(6, 8, 2, 1, 'T');
 // Whisper Hollow: a cave in the cliffs on the west side, with a little road to its mouth
 b.fill(0, 7, 4, 3, 'R').fill(0, 12, 4, 2, 'R').fill(0, 10, 2, 2, 'R').fill(2, 10, 2, 2, ':').fill(1, 10, 1, 1, 'C');
 b.warps.push({x: 1, y: 10, to: 'hollow', tx: 7, ty: 12, dir: 'up'});
 b.fill(3, 12, 1, 1, '.').put('sign', 3, 12, 1, 1); b.signs.push({x: 3, y: 12, text: 'WHISPER HOLLOW. Echoes inside. Please whisper.'});
 // a ledge: a shortcut down from the top meadow, one way only
 b.fill(8, 8, 4, 1, 'J');
 b.triggers.push({x: 2, y: 13, w: 14, h: 1, id: 'theft'});
 b.people.push({id: 'runner', name: 'Grunt Fitch', x: 12, y: 10, dir: 'left', look: LOOKS.fitch, when: 'runner'});
 b.people.push({id: 'pell-chase', name: 'Pell', x: 13, y: 10, dir: 'left', look: LOOKS.kid, when: 'pell-chase'});
 b.people.push({id: 'pell-r1', name: 'Pell', x: 3, y: 11, dir: 'left', look: LOOKS.kid, when: 'theft-seen', unless: 'dot-home'});
 b.put('sign', 10, 29, 1, 1); b.signs.push({x: 10, y: 29, text: 'ROUTE 1. North: Tallywater Shoals. South: Firstlight Village. Beware of tall grass.'});
 b.warps.push({x: 8, y: 31, to: 'firstlight', tx: 12, ty: 1, dir: 'down'}, {x: 9, y: 31, to: 'firstlight', tx: 13, ty: 1, dir: 'down'});
 b.people.push({id: 'bram', name: 'Trainer Bram', x: 6, y: 16, dir: 'left', look: LOOKS.bram});
 b.people.push({id: 'juniper', name: 'Juniper', x: 14, y: 11, dir: 'left', look: LOOKS.juniper});
 b.people.push({id: 'ferry', name: 'Ferry keeper', x: 12, y: 1, dir: 'down', look: LOOKS.ferry});
 return b.place('route1', 'Route 1', 'meadow', false, 'py.u01');
}

// ---------- Whisper Hollow: a small dark cave off Route 1, where the Quiet Crew hid what they took
function hollow(): Place {
 const b = new Builder(16, 14, 'R');
 b.fill(2, 2, 12, 7, 'c').fill(7, 9, 2, 5, 'c').fill(5, 9, 2, 2, 'c').fill(9, 9, 2, 2, 'c');
 b.fill(2, 2, 2, 1, 'R').fill(12, 2, 2, 1, 'R').fill(2, 8, 1, 1, 'R').fill(13, 8, 1, 1, 'R');
 b.fill(3, 4, 2, 1, '~').fill(11, 6, 2, 2, '~');
 b.put('rocks', 10, 3, 1, 1).put('rocks', 4, 7, 1, 1).put('rocks', 12, 4, 1, 1);
 b.put('crystal', 2, 3, 1, 1).put('crystal', 13, 3, 1, 1).put('crystal', 9, 7, 1, 1).put('crystal', 3, 6, 1, 1);
 b.warps.push({x: 7, y: 13, to: 'route1', tx: 2, ty: 10, dir: 'right'}, {x: 8, y: 13, to: 'route1', tx: 2, ty: 10, dir: 'right'});
 b.triggers.push({x: 7, y: 11, w: 2, h: 1, id: 'ambush'});
 b.spots.push({x: 8, y: 3, id: 'cage'});
 b.people.push({id: 'fitch', name: 'Grunt Fitch', x: 7, y: 4, dir: 'down', look: LOOKS.fitch, when: 'theft-seen', unless: 'hollow-cleared'});
 b.people.push({id: 'dorrit', name: 'Grunt Dorrit', x: 5, y: 10, dir: 'right', look: LOOKS.dorrit, when: 'ambush', unless: 'hollow-cleared'});
 b.people.push({id: 'smalls', name: 'Grunt Smalls', x: 10, y: 10, dir: 'left', look: LOOKS.smalls, when: 'ambush', unless: 'hollow-cleared'});
 return b.place('hollow', 'Whisper Hollow', 'stone', true, 'py.u01');
}

export const PLACES: Record<string, Place> = Object.fromEntries([bedroom(), home(), lab(), firstlight(), route1(), hollow()].map(p => [p.id, p]));

// ---------- the other towns: one per unit, built from the same plan, each in its own colours
export const TOWN_NAMES = ['Firstlight Village', 'Tallywater Shoals', 'The Wheelwood', 'Hoardhollow Keep', 'Callwing Cliffs', 'Cinderbridge Market', 'Gearwharf Harbor', 'Ferrymoor', 'The Drowned Stacks', 'Signalspire', 'The Kindred Forge', 'The Keystone'];
const TOWN_BIOMES: Biome[] = ['meadow', 'shore', 'wood', 'stone', 'frost', 'ember', 'shore', 'dusk', 'dusk', 'frost', 'ember', 'stone'];
const ROOF_COLOURS = ['red', 'blue', 'green', 'orange', 'purple'];
/** Where a town's lamps stand around its square (up to eight lessons). */
export const TOWN_LAMPS: [number, number][] = [[8, 9], [15, 9], [6, 12], [17, 12], [8, 15], [15, 15], [11, 7], [12, 17]];
/** Where the town's people stand, in order. */
const TOWN_PEOPLE: [number, number][] = [[10, 11], [14, 13], [5, 9], [19, 9], [9, 17]];
export const TOWN_DOCK: [number, number] = [12, 19];
export const TOWN_KIT: [number, number] = [13, 11];


/** What makes each town its own: the ground of its square, and the things that stand around it. Every
 * decoration keeps clear of the square's lamps, its people, the hall door and the dock. */
type TownStyle = {square: string; decorate?: (b: Builder) => void; centre?: [PrefabKind, number, number, string?]};
const TOWN_STYLES: Record<number, TownStyle> = {
 // Tallywater Shoals: a sandy square, piers into the shallows, barrels of the catch
 1: {centre: ['fountain', 2, 2], square: '_', decorate: b => {
  b.fill(1, 17, 10, 3, '_').fill(13, 17, 10, 3, '_').fill(3, 18, 2, 4, '|').fill(19, 18, 2, 4, '|');
  b.put('boat', 5, 20, 2, 2, {solid: [[5, 20], [6, 20]]}).put('barrel', 15, 17, 1, 1).put('barrel', 16, 17, 1, 1).put('crate', 17, 17, 1, 1);
  b.put('tent', 20, 11, 2, 2, {colour: '#4a8ad8'}).put('rocks', 1, 8, 1, 1);
 }},
 // The Wheelwood: deep forest, the great wheel turning in a clearing, logs and mushrooms
 2: {centre: ['well', 2, 2], square: ':', decorate: b => {
  b.fill(1, 7, 3, 1, 'T').fill(21, 7, 2, 1, 'T').fill(7, 18, 1, 1, 'T').fill(16, 18, 1, 1, 'T').fill(1, 19, 2, 1, 'T').fill(21, 19, 2, 1, 'T');
  b.put('wheel', 20, 11, 3, 3).put('log', 1, 8, 2, 1).put('log', 21, 17, 2, 1);
  b.put('mushroom', 3, 12, 1, 1).put('mushroom', 4, 17, 1, 1).put('mushroom', 18, 15, 1, 1).put('mushroom', 8, 4, 1, 1);
 }},
 // Hoardhollow Keep: cobbles, a storehouse of crates and barrels, guardian statues
 3: {centre: ['statue', 1, 2], square: 'o', decorate: b => {
  b.put('crate', 20, 11, 1, 1).put('crate', 21, 11, 1, 1).put('barrel', 22, 11, 1, 1).put('crate', 21, 12, 1, 1).put('barrel', 22, 12, 1, 1);
  b.put('crate', 1, 11, 1, 1).put('barrel', 1, 12, 1, 1).put('crate', 2, 12, 1, 1);
  b.put('statue', 7, 5, 1, 2).put('statue', 16, 5, 1, 2).fill(1, 19, 9, 1, 'R').fill(14, 19, 9, 1, 'R');
 }},
 // Callwing Cliffs: rock walls, bells hung in their frames, snow on the stones
 4: {centre: ['bell', 2, 2], square: 'o', decorate: b => {
  b.fill(0, 7, 2, 13, 'R').fill(22, 7, 2, 13, 'R');
  b.put('bell', 19, 11, 2, 2).put('bell', 3, 11, 2, 2).put('rocks', 3, 8, 1, 1).put('rocks', 20, 16, 1, 1).put('rocks', 4, 18, 1, 1);
 }},
 // Cinderbridge Market: striped stalls, a lava pool crossed by planks, barrels of goods
 5: {centre: ['stall', 2, 2, '#e8a030'], square: ':', decorate: b => {
  b.fill(1, 14, 4, 5, 'L').fill(1, 16, 4, 1, '|');
  b.put('stall', 19, 11, 2, 2, {colour: '#e05a4a'}).put('stall', 20, 15, 2, 2, {colour: '#4a8ad8'}).put('stall', 2, 11, 2, 2, {colour: '#4aa860'});
  b.put('barrel', 22, 13, 1, 1).put('crate', 19, 18, 1, 1).put('barrel', 7, 18, 1, 1);
 }},
 // Gearwharf Harbor: long wooden docks, crates waiting to load, a lookout tower
 6: {centre: ['crate', 1, 1], square: 'o', decorate: b => {
  b.fill(2, 18, 8, 2, '|').fill(14, 18, 8, 2, '|').fill(3, 20, 2, 2, '|').fill(19, 20, 2, 2, '|');
  b.put('crate', 4, 18, 1, 1).put('crate', 5, 18, 1, 1).put('barrel', 6, 18, 1, 1).put('crate', 17, 18, 1, 1).put('barrel', 18, 18, 1, 1);
  b.put('tower', 21, 8, 2, 4).put('boat', 7, 20, 2, 2, {solid: [[7, 20], [8, 20]]});
 }},
 // Ferrymoor: lily ponds with plank walks, tents of the moor folk, mushrooms in the damp
 7: {centre: ['tent', 2, 2, '#3f9a4a'], square: ':', decorate: b => {
  b.fill(1, 13, 4, 6, 'l').fill(3, 13, 1, 6, '|').fill(19, 14, 4, 5, 'l').fill(20, 14, 1, 5, '|');
  b.put('tent', 20, 8, 2, 2, {colour: '#8a5ac8'}).put('tent', 1, 8, 2, 2, {colour: '#4aa860'});
  b.put('mushroom', 18, 12, 1, 1).put('mushroom', 5, 12, 1, 1).put('mushroom', 7, 18, 1, 1).fill(7, 3, 2, 3, '"').fill(15, 3, 2, 3, '"');
 }},
 // The Drowned Stacks: bookshelves standing in the flood, ruins and piles of books
 8: {centre: ['books', 1, 1], square: 'o', decorate: b => {
  b.fill(1, 13, 4, 6, '~').fill(19, 14, 4, 5, '~');
  b.put('shelf', 2, 14, 1, 2).put('shelf', 3, 16, 1, 2).put('shelf', 20, 15, 1, 2).put('shelf', 21, 14, 1, 2);
  b.put('ruin', 7, 17, 1, 2).put('ruin', 16, 17, 1, 2).put('books', 1, 11, 1, 1).put('books', 21, 11, 1, 1).put('books', 2, 8, 1, 1).fill(7, 3, 2, 3, '"').fill(15, 3, 2, 3, '"');
 }},
 // Signalspire: two signal towers beside the hall, a bell, cold cobbles
 9: {centre: ['tower', 2, 4], square: 'o', decorate: b => {
  b.put('tower', 7, 2, 2, 4).put('tower', 15, 2, 2, 4).put('bell', 20, 11, 2, 2).put('rocks', 2, 8, 1, 1).put('rocks', 21, 17, 1, 1);
 }},
 // The Kindred Forge: forges and anvils, a channel of lava along the shore
 10: {centre: ['forge', 2, 2], square: 'o', decorate: b => {
  b.fill(2, 13, 3, 6, 'o').fill(1, 19, 9, 1, 'L').fill(14, 19, 9, 1, 'L');
  b.put('forge', 19, 11, 2, 2).put('forge', 2, 11, 2, 2).put('anvil', 21, 13, 1, 1).put('anvil', 3, 14, 1, 1).put('barrel', 4, 17, 1, 1).put('crate', 20, 17, 1, 1);
 }},
 // The Keystone: stone arches, statues and ruins of the old builders
 11: {centre: ['statue', 1, 2], square: 'o', decorate: b => {
  b.put('arch', 1, 12, 3, 3).put('arch', 20, 11, 3, 3).put('statue', 7, 5, 1, 2).put('statue', 16, 5, 1, 2);
  b.put('ruin', 2, 17, 1, 2).put('ruin', 21, 16, 1, 2).put('fountain', 21, 8, 2, 2).put('rocks', 4, 8, 1, 1);
 }},
};

/** Town i (1 to 11): a square of lamps (its unit's lessons), the Hushwarden's hall to the north, houses,
 * tall grass on the edges, and a ferry dock to the south. */
export function town(i: number, lessons: string[], people: {id: string; name: string; look: Look}[]): Place {
 const b = new Builder(24, 22, '.');
 b.border('T');
 b.fill(1, 1, 22, 1, 'T');
 b.fill(1, 20, 22, 2, '~');                 // the shore along the south
 b.fill(11, 18, 2, 2, ':');                  // the dock
 b.put('boat', 13, 19, 2, 2, {solid: [[13, 20], [14, 20]]});
 const style = TOWN_STYLES[i] ?? {square: ':'};
 b.fill(11, 6, 2, 12, style.square).fill(4, 10, 16, 2, style.square).fill(6, 8, 12, 9, style.square);
 b.put('hall', 9, 2, 6, 4, {colour: 'purple'}, []);
 b.spots.push({x: 12, y: 5, id: 'hall'});
 // two homes; walk in through the door to meet the people who live there
 b.building('house', 2, 3, 4, 4, `house:${i}:0`, 3, 5, ROOF_COLOURS[i % 5]);
 b.building('house', 18, 3, 4, 4, `house:${i}:1`, 3, 5, ROOF_COLOURS[(i + 2) % 5]);
 lessons.slice(0, TOWN_LAMPS.length).forEach((_, n) => { const [x, y] = TOWN_LAMPS[n]; b.put('lamp', x, y - 1, 1, 2, {solid: [[x, y]], lesson: lessons[n]}); b.spots.push({x, y, id: `lamp:${n}`}); });
 b.fill(2, 13, 3, 6, '"').fill(19, 14, 4, 5, '"').fill(2, 9, 2, 3, ',').fill(20, 10, 2, 3, ',').fill(7, 3, 2, 3, ',').fill(15, 3, 2, 3, ',');
 // the square's centrepiece: each town's own
 const centre = TOWN_STYLES[i]?.centre ?? ['well', 2, 2];
 b.put(centre[0], 11, 14 - centre[2], centre[1], centre[2], {colour: centre[3]});
 b.put('plant', 6, 8, 1, 1).put('plant', 17, 8, 1, 1).put('plant', 6, 16, 1, 1).put('plant', 17, 16, 1, 1);
 b.put('sign', 10, 18, 1, 1); b.signs.push({x: 10, y: 18, text: `${TOWN_NAMES[i].toUpperCase()}. The ferry runs from the dock.`});
 style.decorate?.(b);
 // roads out: east to the next town's route, west back along the one you came by
 if (i < 11) gate(b, 'east', style.square, `route:${i}`, 1, 'right');
 if (i > 1) gate(b, 'west', style.square, `route:${i - 1}`, ROUTE_W - 2, 'left');
 people.slice(0, TOWN_PEOPLE.length).forEach((p, n) => { const [x, y] = TOWN_PEOPLE[n]; b.people.push({id: p.id, name: p.name, x, y, dir: 'down', look: p.look, wander: n === 4}); });
 b.people.push({id: 'ferry', name: 'Ferry keeper', x: 12, y: 19, dir: 'up', look: LOOKS.ferry});
 b.people.push({id: 'kit', name: 'Kit', x: TOWN_KIT[0], y: TOWN_KIT[1], dir: 'left', look: LOOKS.kit, when: `kit-waits:${i}`});
 return b.place(`town:${i}`, TOWN_NAMES[i], TOWN_BIOMES[i], false, `py.u${String(i + 1).padStart(2, '0')}`);
}


/** A road through the town's edge at rows 10 and 11: anything standing in it steps down out of the way. */
function gate(b: Builder, side: 'east' | 'west', ground: string, to: string, tx: number, dir: Facing) {
 const x0 = side === 'east' ? 19 : 0, x1 = side === 'east' ? b.w : 5;
 const inRoad = (x: number, y: number) => x >= x0 && x < x1 && (y === 10 || y === 11);
 for (const pf of b.prefabs) {
  if (pf.kind === 'lamp') continue;
  const cells = (q: Prefab) => q.solid.length ? q.solid : Array.from({length: q.w * q.h}, (_, k) => [q.x + (k % q.w), q.y + Math.floor(k / q.w)] as [number, number]);
  if (!cells(pf).some(([x, y]) => inRoad(x, y)) && !(pf.x < x1 && pf.x + pf.w > x0 && pf.y <= 11 && pf.y + pf.h > 10)) continue;
  const dy = 12 - pf.y; pf.y += dy; pf.solid = pf.solid.map(([x, y]) => [x, y + dy]);
 }
 // whatever now collides with something bigger goes
 b.prefabs = b.prefabs.filter((pf, n) => !b.prefabs.some((q, m) => m !== n && q.w * q.h > pf.w * pf.h && pf.x < q.x + q.w && pf.x + pf.w > q.x && pf.y < q.y + q.h && pf.y + pf.h > q.y && pf.kind !== 'lamp'));
 b.fill(x0, 10, x1 - x0, 2, ground);
 const edge = side === 'east' ? b.w - 1 : 0;
 b.warps.push({x: edge, y: 10, to, tx, ty: 6, dir}, {x: edge, y: 11, to, tx, ty: side === 'east' ? 7 : 6, dir});
}

// ---------- the routes between towns: a winding road, tall grass, trainers who watch it, and at the far
// end a ranger who lets you through once the next town is on your map
export const ROUTE_W = 32;
/** What was dropped on each route, and who in the next town is missing it (they live in its second house). */
export const LOST: Record<number, {thing: string; why: string}> = {
 1: {thing: 'lucky compass', why: 'It always points home, even when I don’t.'},
 2: {thing: 'carved whistle', why: 'My grandmother carved it from a fallen branch of the great wheel.'},
 3: {thing: 'brass key', why: 'It opens the old storehouse. Well, it opens my diary, but don’t tell anyone.'},
 4: {thing: 'bell clapper', why: 'The smallest bell on the cliffs has been silent without it.'},
 5: {thing: 'bag of spices', why: 'Without them my stew tastes like warm water.'},
 6: {thing: 'ship in a bottle', why: 'I spent a whole winter building that ship.'},
 7: {thing: 'lily-pad hat', why: 'It keeps the rain off and the frogs on.'},
 8: {thing: 'waterlogged diary', why: 'Wet, but it’s mine, and every page still counts.'},
 9: {thing: 'signal mirror', why: 'I flash goodnight to my brother across the bay with it.'},
 10: {thing: 'tiny anvil charm', why: 'My first piece from the forge. It’s small, but I made it.'},
};
export const ROUTE_TRAINERS: {name: string; look: Look; pet: CompanionId}[] = [
 {name: 'Beachcomber Rui', look: {skin: 'bronze', hair: 'curly', hair_colour: 'black', outfit: 'amber', hat: 'cap', eyes: 'brown'}, pet: 'riffle'},
 {name: 'Angler Moe', look: {skin: 'peach', hair: 'short', hair_colour: 'auburn', outfit: 'slate', hat: 'beanie', eyes: 'blue'}, pet: 'lumen'},
 {name: 'Ranger Ivy', look: {skin: 'sand', hair: 'long', hair_colour: 'brown', outfit: 'moss', hat: 'none', eyes: 'green'}, pet: 'bristle'},
 {name: 'Bug catcher Ozzie', look: {skin: 'honey', hair: 'short', hair_colour: 'blond', outfit: 'moss', hat: 'cap', eyes: 'brown'}, pet: 'glint'},
 {name: 'Knight Bertil', look: {skin: 'umber', hair: 'short', hair_colour: 'black', outfit: 'slate', hat: 'none', eyes: 'brown'}, pet: 'mallet'},
 {name: 'Scribe Wen', look: {skin: 'sand', hair: 'bun', hair_colour: 'black', outfit: 'plum', hat: 'none', eyes: 'brown'}, pet: 'shard'},
 {name: 'Climber Ansa', look: {skin: 'peach', hair: 'long', hair_colour: 'blond', outfit: 'clay', hat: 'beanie', eyes: 'blue'}, pet: 'glint'},
 {name: 'Bell ringer Tobi', look: {skin: 'bronze', hair: 'curly', hair_colour: 'brown', outfit: 'plum', hat: 'cap', eyes: 'amber'}, pet: 'riffle'},
 {name: 'Trader Selma', look: {skin: 'umber', hair: 'long', hair_colour: 'auburn', outfit: 'amber', hat: 'none', eyes: 'amber'}, pet: 'mallet'},
 {name: 'Firekeeper Dax', look: {skin: 'honey', hair: 'short', hair_colour: 'auburn', outfit: 'clay', hat: 'goggles', eyes: 'brown'}, pet: 'bristle'},
 {name: 'Dockhand Pim', look: {skin: 'peach', hair: 'short', hair_colour: 'grey', outfit: 'slate', hat: 'beanie', eyes: 'green'}, pet: 'shard'},
 {name: 'Sailor Juno', look: {skin: 'sand', hair: 'bun', hair_colour: 'teal', outfit: 'slate', hat: 'cap', eyes: 'blue'}, pet: 'lumen'},
 {name: 'Moor walker Hale', look: {skin: 'bronze', hair: 'long', hair_colour: 'grey', outfit: 'moss', hat: 'none', eyes: 'green'}, pet: 'bristle'},
 {name: 'Lantern kid Noa', look: {skin: 'honey', hair: 'short', hair_colour: 'teal', outfit: 'plum', hat: 'none', eyes: 'amber'}, pet: 'lumen'},
 {name: 'Archivist Pell', look: {skin: 'umber', hair: 'curly', hair_colour: 'grey', outfit: 'plum', hat: 'none', eyes: 'brown'}, pet: 'shard'},
 {name: 'Diver Kora', look: {skin: 'peach', hair: 'long', hair_colour: 'teal', outfit: 'slate', hat: 'goggles', eyes: 'blue'}, pet: 'riffle'},
 {name: 'Signaller Ash', look: {skin: 'sand', hair: 'short', hair_colour: 'black', outfit: 'clay', hat: 'cap', eyes: 'brown'}, pet: 'glint'},
 {name: 'Mountaineer Ode', look: {skin: 'bronze', hair: 'curly', hair_colour: 'black', outfit: 'amber', hat: 'beanie', eyes: 'brown'}, pet: 'mallet'},
 {name: 'Smith Hilde', look: {skin: 'peach', hair: 'bun', hair_colour: 'auburn', outfit: 'clay', hat: 'goggles', eyes: 'green'}, pet: 'mallet'},
 {name: 'Apprentice Lux', look: {skin: 'honey', hair: 'short', hair_colour: 'blond', outfit: 'amber', hat: 'none', eyes: 'amber'}, pet: 'bristle'},
];
const ROUTE_GROUND: Record<Biome, string> = {meadow: ':', shore: '_', wood: ':', stone: 'o', frost: 'o', ember: ':', dusk: ':'};
const ROUTE_EDGE: Record<Biome, string> = {meadow: 'T', shore: 'T', wood: 'T', stone: 'R', frost: 'R', ember: 'R', dusk: 'T'};
export function route(i: number): Place {
 const biome = TOWN_BIOMES[i + 1], g = ROUTE_GROUND[biome], edge = ROUTE_EDGE[biome];
 const b = new Builder(ROUTE_W, 14, '.');
 b.border(edge, 1).fill(0, 0, ROUTE_W, 2, edge).fill(0, 12, ROUTE_W, 2, edge);
 // the road: in from the west at rows 6-7, up, along, down, along, up, and out to the east at row 6
 b.fill(0, 6, 10, 2, g).fill(8, 3, 2, 5, g).fill(8, 3, 12, 2, g).fill(18, 3, 2, 8, g).fill(18, 9, 10, 2, g).fill(26, 6, 2, 5, g).fill(26, 6, ROUTE_W - 26, 1, g);
 b.fill(28, 7, ROUTE_W - 28, 1, edge);
 // tall grass, some you must cross
 b.fill(2, 2, 5, 3, '"').fill(10, 6, 6, 5, '"').fill(21, 2, 5, 5, '"').fill(28, 9, 3, 3, '"').fill(4, 8, 4, 3, '"');
 const water = biome === 'shore' || biome === 'dusk' ? '~' : biome === 'ember' ? 'L' : null;
 if (water) b.fill(13, 2, 4, 1, water).fill(22, 11, 3, 1, water);
 b.fill(2, 10, 2, 1, ',').fill(16, 9, 1, 2, ',').fill(29, 3, 2, 2, ',');
 b.put('rocks', 7, 9, 1, 1).put('rocks', 24, 7, 1, 1);
 if (biome === 'wood' || biome === 'meadow' || biome === 'dusk') b.put('log', 21, 7, 2, 1).put('mushroom', 30, 2, 1, 1);
 if (biome === 'shore') b.put('barrel', 30, 2, 1, 1).put('crate', 21, 7, 1, 1);
 if (biome === 'stone' || biome === 'frost') b.put('statue', 30, 2, 1, 2).put('ruin', 21, 7, 1, 2);
 if (biome === 'ember') b.put('anvil', 30, 2, 1, 1).put('barrel', 21, 7, 1, 1);
 b.fill(1, 9, 3, 1, 'J');   // a ledge: hop down from the road to the corner where something was dropped
 b.spots.push({x: 2, y: 11, id: `find:${i}`});   // something someone lost, tucked in a corner
 b.put('sign', 2, 5, 1, 1); b.signs.push({x: 2, y: 5, text: `ROUTE ${i + 1}. West: ${TOWN_NAMES[i]}. East: ${TOWN_NAMES[i + 1]}.`});
 b.warps.push({x: 0, y: 6, to: `town:${i}`, tx: 22, ty: 10, dir: 'left'}, {x: 0, y: 7, to: `town:${i}`, tx: 22, ty: 11, dir: 'left'});
 b.warps.push({x: ROUTE_W - 1, y: 6, to: `town:${i + 1}`, tx: 1, ty: 10, dir: 'right'});
 // two trainers watch the road: one looks up at the upper stretch, one down at the lower
 const [t1, t2] = [ROUTE_TRAINERS[(i - 1) * 2 % ROUTE_TRAINERS.length], ROUTE_TRAINERS[((i - 1) * 2 + 1) % ROUTE_TRAINERS.length]];
 b.fill(13, 5, 1, 1, '.');
 b.people.push({id: `tr:${i}:0`, name: t1.name, x: 13, y: 6, dir: 'up', look: t1.look});
 b.people.push({id: `tr:${i}:1`, name: t2.name, x: 23, y: 7, dir: 'down', look: t2.look});
 b.people.push({id: `ranger:${i}`, name: 'Route ranger', x: 29, y: 6, dir: 'left', look: LOOKS.fisher, unless: `open:${i + 1}`});
 return b.place(`route:${i}`, `Route ${i + 1}`, biome, false, `py.u${String(i + 1).padStart(2, '0')}`);
}

// ---------- a home in a town: the people who live there, and a bed to rest in
const RESIDENTS: Look[] = [LOOKS.hollis, LOOKS.juniper, LOOKS.fisher, LOOKS.kid, LOOKS.bram, LOOKS.aide, LOOKS.ferry, LOOKS.mom];
export const RESIDENT_NAMES = ['Ada', 'Bo', 'Cass', 'Dell', 'Esme', 'Finn', 'Gus', 'Hana', 'Ivo', 'Jun', 'Kai', 'Lio', 'Mae', 'Nell', 'Oto', 'Pia', 'Quin', 'Ros', 'Sol', 'Tam', 'Uma', 'Vic'];
export function house(i: number, n: number): Place {
 const b = new Builder(8, 7, '=');
 b.fill(0, 0, 8, 2, 'W');
 b.put('window', 1, 0, 2, 2, {solid: []}).put('shelf', 7, 1, 1, 2);
 if (n === 0) b.put('bed', 0, 2, 1, 2).put('table', 4, 2, 2, 2).put('plant', 7, 5, 1, 1).put('rug', 2, 4, 3, 2, {solid: [], colour: '#8a5ac8'});
 else b.put('tv', 4, 1, 2, 2).put('table', 1, 3, 2, 2).put('plant', 0, 5, 1, 1).put('bed', 7, 3, 1, 2).put('rug', 4, 4, 2, 2, {solid: [], colour: '#c0484a'});
 if (n === 0) b.spots.push({x: 0, y: 2, id: 'rest'}, {x: 0, y: 3, id: 'rest'}); else b.spots.push({x: 7, y: 3, id: 'rest'}, {x: 7, y: 4, id: 'rest'});
 b.fill(3, 6, 2, 1, 'M');
 const doorX = n === 0 ? 4 : 20;
 b.warps.push({x: 3, y: 6, to: `town:${i}`, tx: doorX, ty: 7, dir: 'down'}, {x: 4, y: 6, to: `town:${i}`, tx: doorX, ty: 7, dir: 'down'});
 const k = i * 2 + n;
 b.people.push({id: 'resident', name: RESIDENT_NAMES[k % RESIDENT_NAMES.length], x: n === 0 ? 6 : 2, y: n === 0 ? 4 : 2, dir: 'down', look: RESIDENTS[k % RESIDENTS.length], wander: true});
 return b.place(`house:${i}:${n}`, `${TOWN_NAMES[i]}: a home`, TOWN_BIOMES[i], true);
}

// ---------- every place by id; towns are built once the catalog (their lessons) is known
type UnitLike = {id: string; lessons: {id: string; title: string}[]};
let UNITS: UnitLike[] = [];
const built = new Map<string, Place>();
export function setUnits(units: UnitLike[]) { if (units.length && units !== UNITS) { UNITS = units; built.clear(); } }
export const unitsKnown = () => UNITS;
export function placeOf(id: string): Place | undefined {
 if (PLACES[id]) return PLACES[id];
 const h = /^house:(\d+):([01])$/.exec(id);
 if (h) { if (!built.has(id)) built.set(id, house(Number(h[1]), Number(h[2]))); return built.get(id); }
 const r = /^route:(\d+)$/.exec(id);
 if (r) { const i = Number(r[1]); if (i < 1 || i > 10) return undefined; if (!built.has(id)) built.set(id, route(i)); return built.get(id); }
 const m = /^town:(\d+)$/.exec(id); if (!m) return undefined;
 const i = Number(m[1]); if (i < 1 || i > 11) return undefined;
 if (!built.has(id)) {
  const u = UNITS[i];
  const people = (u ? peopleIn(u.id, 'started') : []).map(p => p.npc).filter(n => n !== 'corvane' && n !== 'moss').map(n => {
   const a = NPC_LOOKS[n]; return {id: n, name: NPCS[n].name, look: a ? {skin: a.skin, hair: a.hair, hair_colour: a.hair_colour, outfit: a.outfit, hat: a.hat ?? 'none', eyes: a.eyes ?? 'brown'} : LOOKS.hollis};
  });
  built.set(id, town(i, u?.lessons.map(l => l.id) ?? [], people));
 }
 return built.get(id);
}
