import {test, expect} from '@playwright/test';
// The battle rules (app/battle-rules.ts) and spell judging (app/spells.ts), checked as plain functions:
// no page, no server.
import {BOND_LEVELS, BOND_MAX, Battle, CHEER_HEAL, COMPANIONS, CompanionId, HIT, bondLevel, bondProgress, hasPerk, Move, SPELL_HEAL, beats, canUse, elementOf, intentOf, matchup, outOfCards, patternFor, startBattle, takeTurn, teamFor} from '../app/battle-rules';
import {SPELLS, judge, spellFor} from '../app/spells';

const UNITS = ['py.u01', 'py.u02', 'py.u03', 'py.u04', 'py.u05', 'py.u06', 'py.u07', 'py.u08', 'py.u09', 'py.u10', 'py.u11', 'py.u12', 'cs.u01', 'cs.u03'];
const LEADS: CompanionId[] = ['pip', 'wick', 'nori', 'quill'];

test('every right answer is one hit, and answering every card right always wins, with any lead and no ward', () => {
 for (const unit of UNITS) for (const lead of LEADS) for (let cards = 1; cards <= 5; cards++) for (const useSignature of [false, true]) {
  let b = startBattle(cards, unit, [lead]);
  for (let i = 0; i < cards; i++) {
   expect(b.result).toBeNull();
   const move: Move = useSignature && canUse(b, 'signature') ? 'signature' : 'strike';
   const {battle, report} = takeTurn(b, move, true);
   expect(report.dealt).toBe(HIT);
   b = battle;
  }
  expect(b.result).toBe('won');
  expect(b.team[0].hp).toBeGreaterThan(0);
 }
});

test('no move but a right answer deals damage: Ward, Swap and Spellcraft never shorten the session', () => {
 let b = startBattle(5, 'py.u04', teamFor(3));
 for (const [m, to] of [['ward'], ['swap', 1], ['spell'], ['swap', 2], ['strike']] as [Move, number?][]) {
  const {battle, report} = takeTurn(b, m, m === 'strike' ? false : null, to);
  expect(report.dealt).toBe(0);
  b = battle;
 }
 expect(b.foe).toBe(5 * HIT);
});

test('a wrong answer breaks the charge; Ward keeps it; a strong matchup charges twice as fast', () => {
 let b = startBattle(5, 'py.u04');
 b = takeTurn(b, 'strike', true).battle;
 expect(b.charge).toBe(1);
 b = takeTurn(b, 'ward', null).battle;
 expect(b.charge).toBe(1);
 b = takeTurn(b, 'strike', false).battle;
 expect(b.charge).toBe(0);
 // The Packrat is Grove; Wick is Ember, and Ember beats Grove.
 expect(elementOf('py.u04')).toBe('grove');
 const wick = startBattle(5, 'py.u04', ['wick']);
 expect(matchup(wick)).toBe('strong');
 expect(takeTurn(wick, 'strike', true).battle.charge).toBe(2);
});

test('elements: Grove beats Tide beats Ember beats Grove, Storm is neutral, and they change damage taken', () => {
 expect(beats('grove', 'tide') && beats('tide', 'ember') && beats('ember', 'grove')).toBe(true);
 expect(beats('storm', 'grove') || beats('grove', 'storm') || beats('tide', 'grove')).toBe(false);
 const taken = (lead: CompanionId) => { let b = startBattle(5, 'py.u04', [lead]); while (intentOf(b) !== 'heavy') b = takeTurn(b, 'ward', null).battle; return takeTurn(b, 'strike', false).report.taken; };
 expect(taken('pip')).toBe(25);   // Grove against Grove: neutral
 expect(taken('wick')).toBe(20);  // Ember beats Grove: takes less
 expect(taken('nori')).toBe(31);  // Grove beats Tide: takes more
});

test('each signature does its own thing, after two right answers in a row', () => {
 const charged = (lead: CompanionId, unit = 'py.u01') => { let b = startBattle(5, unit, [lead, 'pip']); b = takeTurn(b, 'strike', true).battle; return canUse(b, 'signature') ? b : takeTurn(b, 'strike', true).battle; };
 for (const lead of LEADS) expect(canUse(charged(lead), 'signature')).toBe(true);
 expect(() => takeTurn(startBattle(5, 'py.u01'), 'signature', true)).toThrow();
 // Halo: the next attack is blocked whole.
 let step = takeTurn(charged('pip'), 'signature', true);
 while (step.report.intent === 'rest') step = takeTurn(step.battle, 'ward', null);
 expect(step.report.halo).toBe(true);
 expect(step.report.taken).toBe(0);
 // Veil: the next two attacks are halved.
 const veiled = takeTurn(charged('wick'), 'signature', true).battle;
 expect(veiled.veil).toBeGreaterThan(0);
 // Pin: the next attack never comes.
 step = takeTurn(charged('quill'), 'signature', true);
 while (step.report.intent === 'rest') step = takeTurn(step.battle, 'ward', null);
 expect(step.report.pinned).toBe(true);
 expect(step.report.taken).toBe(0);
 // Mend: the team heals, never past full.
 let hurt = charged('nori');
 hurt = {...hurt, team: hurt.team.map(f => ({...f, hp: f.hp - 40}))};
 const mended = takeTurn(hurt, 'signature', true).battle;
 // Pip is not in front, so takes no attack this turn: exactly 25 back, from 60 to 85.
 expect(hurt.team[1].hp).toBe(COMPANIONS.pip.hp - 40);
 expect(mended.team[1].hp).toBe(COMPANIONS.pip.hp - 15);
});

test('swapping takes the turn; a knocked-out companion is replaced; the battle ends when all are out', () => {
 let b: Battle = startBattle(5, 'py.u04', ['pip', 'wick']);
 const swapped = takeTurn(b, 'swap', null, 1);
 expect(swapped.battle.active).toBe(1);
 expect(swapped.report.swappedTo).toBe('wick');
 expect(canUse(swapped.battle, 'swap', 1)).toBe(false);
 let turns = 0, knocked: CompanionId[] = [];
 while (!b.result) { const r = takeTurn(b, 'strike', false); if (r.report.fainted) knocked.push(r.report.fainted); b = r.battle; turns++; }
 expect(knocked).toEqual(['pip', 'wick']);
 expect(b.result).toBe('fainted');
 expect(turns).toBeGreaterThan(5);
 expect(() => takeTurn(b, 'ward', null)).toThrow();
});

test('Spellcraft: once a battle, it heals the team and fills the charge', () => {
 let b = startBattle(5, 'py.u04', ['pip', 'wick']);
 b = {...b, team: b.team.map(f => ({...f, hp: f.hp - 50}))};
 const {battle, report} = takeTurn(b, 'spell', null);
 expect(report.healed).toBe(2 * SPELL_HEAL);
 expect(battle.charge).toBe(2);
 expect(canUse(battle, 'spell')).toBe(false);
});

test('turns never change the battle passed in; cards running out lets the foe get away; companions join as creatures are tamed', () => {
 const b = startBattle(3, 'py.u02'), copy = JSON.parse(JSON.stringify(b));
 takeTurn(b, 'strike', true);
 expect(b).toEqual(copy);
 expect(outOfCards(b).result).toBe('escaped');
 expect(outOfCards({...b, result: 'won' as const}).result).toBe('won');
 expect(new Set(UNITS.map(u => patternFor(u).join())).size).toBeGreaterThan(1);
 expect(teamFor(0)).toEqual(['pip', 'wick']);
 expect(teamFor(1)).toEqual(['pip', 'wick', 'nori']);
 expect(teamFor(14)).toEqual(['pip', 'wick', 'nori', 'quill']);
});

test('spells: the right one for the unit, and judged by output or by returned value', () => {
 expect(spellFor('py.u01').id).toBe('ward-chant');
 expect(spellFor('py.u04').id).toBe('rising-tide');
 expect(['shield-weave', 'tally-runes']).toContain(spellFor('py.u09').id);
 expect(spellFor('cs.u03').id).toBe('ward-chant');
 const chant = SPELLS[0];
 const ok = (id: string, output: string) => ({id, status: 'ok', output, errorType: null, line: null, message: null});
 expect(judge(chant, [ok('a', '12\n'), ok('b', '10'), ok('c', '0')]).passed).toBe(true);
 const off = judge(chant, [ok('a', '12'), ok('b', '7'), {...ok('c', ''), status: 'error', errorType: 'ValueError', line: 2}]);
 expect(off.passed).toBe(false);
 expect(off.lines[1].note).toBe('Printed 7, but the spell needs 10.');
 expect(off.lines[2].note).toBe('Python stopped on line 2: ValueError.');
 const tally = SPELLS.find(s => s.id === 'tally-runes')!;
 const ret = (id: string, returned: string) => ({...ok(id, ''), returned, shown: returned});
 expect(judge(tally, [ret('a', '{"leaf": 1, "fire": 2}'), ret('b', '{}')]).passed).toBe(true);
 expect(judge(tally, [ret('a', '{"fire": 2}'), ret('b', '{}')]).passed).toBe(false);
 expect(judge(chant, chant.cases.map(c => ({...ok(c.id, ''), status: 'unavailable'}))).unavailable).toBe(true);
});

test('bond: points become levels, each level adds a perk, and the meter knows how far to the next', () => {
 expect([0, 5, 6, 19, 20, 39, 40, 69, 70, 500].map(bondLevel)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
 expect(bondProgress(8)).toEqual({level: 1, into: 2, span: 14});
 expect(bondProgress(80)).toEqual({level: BOND_MAX, into: 10, span: null});
 expect(hasPerk(1, 'steady') && !hasPerk(1, 'tough') && hasPerk(4, 'steady') && hasPerk(4, 'cheer')).toBe(true);
 expect(BOND_LEVELS.slice(1).every(l => l.perk)).toBe(true);
});

test('bond perks only help: every right answer is still one hit, and a full session still wins at every bond', () => {
 for (const unit of UNITS) for (const lead of LEADS) for (const points of [0, 6, 20, 40, 70]) for (let cards = 1; cards <= 5; cards++) {
  let b = startBattle(cards, unit, [lead], {[lead]: points});
  for (let i = 0; i < cards; i++) {
   const {battle, report} = takeTurn(b, canUse(b, 'signature') ? 'signature' : 'strike', true);
   expect(report.dealt).toBe(HIT);
   b = battle;
  }
  expect(b.result).toBe('won');
  // Never worse off than with no bond at all: missing everything, a bonded companion keeps at least as much health.
  const lose = (p: number) => { let x = startBattle(5, unit, [lead], {[lead]: p}); for (let i = 0; i < 5 && !x.result; i++) x = takeTurn(x, 'strike', false).battle; return x.team[0].hp; };
  expect(lose(points)).toBeGreaterThanOrEqual(lose(0));
 }
});

test('Curious: a miss keeps one charge; Trusting: attacks land 10% softer; Bonded: a right answer heals 5', () => {
 let b = startBattle(5, 'py.u01', ['pip'], {pip: 6});
 b = takeTurn(b, 'strike', true).battle;
 const miss = takeTurn(b, 'strike', false);
 expect(miss.battle.charge).toBe(1);
 expect(miss.report.steady).toBe(true);
 expect(takeTurn(startBattle(5, 'py.u01', ['pip']), 'strike', true).battle.charge).toBe(1);
 expect(takeTurn(takeTurn(startBattle(5, 'py.u01', ['pip']), 'strike', true).battle, 'strike', false).battle.charge).toBe(0);
 // The Packrat (Grove) against Pip (Grove) at its heavy blow: 25 with no bond, 23 when Trusting.
 const heavy = (points: number) => { let x = startBattle(5, 'py.u04', ['pip'], {pip: points}); while (intentOf(x) !== 'heavy') x = takeTurn(x, 'ward', null).battle; return takeTurn(x, 'strike', false).report.taken; };
 expect(heavy(0)).toBe(25);
 expect(heavy(40)).toBe(23);
 // Bonded: hurt Pip, then a right answer heals 5 before the foe moves.
 let hurt = startBattle(5, 'py.u04', ['pip'], {pip: 70});
 hurt = {...hurt, team: [{...hurt.team[0], hp: 50}]};
 expect(takeTurn(hurt, 'strike', true).report.cheered).toBe(CHEER_HEAL);
 expect(takeTurn({...hurt, team: [{...hurt.team[0], hp: 50, bond: 3}]}, 'strike', true).report.cheered).toBe(0);
});

test('Friendly: once a battle, a companion toughs out a knockout hit with 1 HP', () => {
 const nearlyOut = (points: number) => { let b = startBattle(5, 'py.u04', ['pip', 'wick'], {pip: points}); while (intentOf(b) !== 'heavy') b = takeTurn(b, 'ward', null).battle; return {...b, team: b.team.map((f, i) => i === 0 ? {...f, hp: 10} : f)}; };
 const plain = takeTurn(nearlyOut(0), 'strike', false);
 expect(plain.report.fainted).toBe('pip');
 const tough = takeTurn(nearlyOut(20), 'strike', false);
 expect(tough.report.toughed).toBe('pip');
 expect(tough.report.fainted).toBeNull();
 expect(tough.battle.team[0].hp).toBe(1);
 expect(tough.battle.active).toBe(0);
 // Only once a battle: the next knockout hit counts.
 let b = tough.battle;
 while (intentOf(b) === 'rest') b = takeTurn(b, 'ward', null).battle;
 const again = takeTurn(b, 'strike', false);
 expect(again.report.toughed).toBeNull();
 expect(again.report.fainted).toBe('pip');
});
