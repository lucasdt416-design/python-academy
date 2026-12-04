import {test, expect} from '@playwright/test';
// The battle rules (app/battle-rules.ts), checked as plain functions: no page, no server.
import {Battle, HIT, Move, PIP_HP, canUse, intentOf, outOfCards, patternFor, startBattle, takeTurn} from '../app/battle-rules';

const UNITS = ['py.u01', 'py.u02', 'py.u03', 'py.u04', 'py.u05', 'py.u06', 'py.u07', 'py.u08', 'py.u09', 'py.u10', 'py.u11', 'py.u12', 'cs.u01', 'cs.u03'];

test('every right answer is one hit, and answering every card right always wins, even with no ward', () => {
 for (const unit of UNITS) for (let cards = 1; cards <= 5; cards++) for (const useSignature of [false, true]) {
  let b = startBattle(cards, unit);
  for (let i = 0; i < cards; i++) {
   expect(b.result).toBeNull();
   const move: Move = useSignature && canUse(b, 'signature') ? 'signature' : 'strike';
   const {battle, report} = takeTurn(b, move, true);
   expect(report.dealt).toBe(HIT);
   b = battle;
  }
  expect(b.result).toBe('won');
  expect(b.pip).toBeGreaterThan(0);
 }
});

test('a wrong answer deals nothing and breaks the charge; Ward asks no question and keeps it', () => {
 let b = startBattle(5, 'py.u04');
 b = takeTurn(b, 'strike', true).battle;
 expect(b.charge).toBe(1);
 const ward = takeTurn(b, 'ward', null);
 expect(ward.report.dealt).toBe(0);
 expect(ward.battle.charge).toBe(1);
 const miss = takeTurn(ward.battle, 'strike', false);
 expect(miss.report.dealt).toBe(0);
 expect(miss.battle.charge).toBe(0);
 expect(miss.battle.foe).toBe(4 * HIT);
});

test('Thorn Halo needs two right answers in a row, and its halo blocks the next attack whole', () => {
 let b = startBattle(5, 'py.u01');
 expect(canUse(b, 'signature')).toBe(false);
 expect(() => takeTurn(b, 'signature', true)).toThrow();
 b = takeTurn(b, 'strike', true).battle;
 b = takeTurn(b, 'strike', true).battle;
 expect(canUse(b, 'signature')).toBe(true);
 // The halo takes the next attack whole, once: this turn's, or the first after a rest.
 for (const unit of UNITS) {
  let c = startBattle(5, unit);
  c = takeTurn(takeTurn(c, 'strike', true).battle, 'strike', true).battle;
  let step = takeTurn(c, 'signature', true);
  expect(step.battle.charge).toBe(0);
  while (step.report.intent === 'rest') { expect(step.battle.halo).toBe(true); step = takeTurn(step.battle, 'ward', null); }
  expect(step.report.halo).toBe(true);
  expect(step.report.taken).toBe(0);
  expect(step.battle.halo).toBe(false);
 }
});

test('Ward blocks most of a heavy blow; many misses without a ward can faint Pip', () => {
 let b: Battle = startBattle(5, 'py.u04');
 while (intentOf(b) !== 'heavy') b = takeTurn(b, 'ward', null).battle;
 const hp = b.pip, r = takeTurn(b, 'ward', null).report;
 expect(r.blocked).toBe(19);
 expect(r.taken).toBe(6);
 expect(hp - r.taken).toBeGreaterThan(0);
 b = startBattle(5, 'py.u04');
 let turns = 0;
 while (!b.result) { b = takeTurn(b, 'strike', false).battle; turns++; }
 expect(b.result).toBe('fainted');
 expect(b.pip).toBe(0);
 expect(turns).toBeGreaterThan(5);
 expect(() => takeTurn(b, 'ward', null)).toThrow();
});

test('turns never change the battle passed in, and cards running out lets the foe get away', () => {
 const b = startBattle(3, 'py.u02'), copy = JSON.parse(JSON.stringify(b));
 takeTurn(b, 'strike', true);
 expect(b).toEqual(copy);
 expect(outOfCards(b).result).toBe('escaped');
 const won = {...b, result: 'won' as const};
 expect(outOfCards(won).result).toBe('won');
 expect(PIP_HP).toBe(100);
 expect(new Set(UNITS.map(u => patternFor(u).join())).size).toBeGreaterThan(1);
});
