import {test, expect} from '@playwright/test';
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
// The creature roster (app/creatures.ts) as plain data: no page, no server.
import {CREATURES, POWER, pictureOf, CREATURE_NAMES} from '../app/creatures';
import {INTENT_DAMAGE, intentOf, startBattle, takeTurn} from '../app/battle-rules';

const catalog = JSON.parse(readFileSync(join(__dirname, '../../backend/content/catalog.json'), 'utf8'));
const released: string[] = catalog.courses.flatMap((c: {units: {id: string; status: string}[]}) => c.units.filter(u => u.status === 'released').map(u => u.id));
const review = readFileSync(join(__dirname, '../../backend/app/review.py'), 'utf8');

test('every released unit has a creature, with a picture, a name on the server and a rhythm that can be read', () => {
 expect(Object.keys(CREATURES).sort()).toEqual([...released].sort());
 for (const unit of released) {
  const file = join(__dirname, '../public', pictureOf(unit));
  expect(existsSync(file), unit).toBe(true);
  const svg = readFileSync(file, 'utf8');
  // Each picture describes itself, and is its own drawing: no image embedded, no script.
  expect(svg).toMatch(/aria-label="[A-Z][a-z]+, /);
  expect(svg).not.toMatch(/<image|<script|href=/);
  expect(review).toContain(`'${unit}': (`);
  const look = CREATURES[unit];
  expect(look.trait.length, unit).toBeGreaterThan(10);
  expect(look.rhythm.length).toBeGreaterThanOrEqual(3);
  expect(look.rhythm).toContain('rest');
 }
 // Each picture is a different drawing.
 const drawings = released.map(u => readFileSync(join(__dirname, '../public', pictureOf(u)), 'utf8'));
 expect(new Set(drawings).size).toBe(released.length);
});

test('the name in each picture matches the name the server sends', () => {
 for (const unit of released) {
  const svg = readFileSync(join(__dirname, '../public', pictureOf(unit)), 'utf8');
  const name = svg.match(/aria-label="([A-Za-z]+),/)![1];
  expect(review, unit).toContain(`'${unit}': ('${name}',`);
  // The page's own copy of the names (lesson battle strip, map buttons) matches the server too.
  expect(CREATURE_NAMES[unit], unit).toBe(name);
 }
});

test('at most one heavy blow in any three turns, and a rest in every rhythm, so a heavy blow can be read and warded', () => {
 for (const unit of released) {
  const r = CREATURES[unit].rhythm, cycle = [...r, ...r, ...r];
  for (let i = 0; i < r.length; i++) expect(cycle.slice(i, i + 3).filter(x => x === 'heavy').length, unit).toBeLessThanOrEqual(1);
 }
});

test('power changes how hard a creature hits, never how many hits it takes', () => {
 const firstHit = (unit: string) => { let b = startBattle(5, unit, ['quill']); while (intentOf(b) !== 'heavy') b = takeTurn(b, 'ward', null).battle; return takeTurn(b, 'strike', false).report.taken; };
 // Quill is Storm, neutral against everything, so only power changes the blow.
 expect(firstHit('py.u01')).toBe(Math.round(INTENT_DAMAGE.heavy * POWER.gentle.scale));
 expect(firstHit('py.u04')).toBe(INTENT_DAMAGE.heavy);
 expect(firstHit('py.u12')).toBe(Math.round(INTENT_DAMAGE.heavy * POWER.fierce.scale));
 for (const unit of ['py.u01', 'py.u04', 'py.u12']) expect(startBattle(5, unit).foeMax).toBe(startBattle(5, 'py.u04').foeMax);
});
