import {test, expect} from '@playwright/test';
// Spellcraft spells (app/spells.ts) in the real browser Python worker, through public/check-runner.js:
// a solution that uses only what the spell's unit teaches passes every case, and a near miss does not.
import {SPELLS, judge, type CaseReport} from '../app/spells';

const SOLUTIONS: Record<string, {right: string; nearMiss: string}> = {
 'ward-chant': {right: 'layers = input()\npoints = input()\nprint(int(layers) * int(points))', nearMiss: 'layers = input()\npoints = input()\nprint(layers * 2)'},
 'rising-tide': {right: 'waves = int(input())\ntotal = 0\nfor n in range(1, waves + 1):\n    total += n\nprint(total)', nearMiss: 'waves = int(input())\ntotal = 0\nfor n in range(waves):\n    total += n\nprint(total)'},
 'shield-weave': {right: 'def shield(blows):\n    total = 0\n    for blow in blows:\n        if blow >= 10:\n            total += blow\n    return total', nearMiss: 'def shield(blows):\n    total = 0\n    for blow in blows:\n        if blow > 10:\n            total += blow\n    print(total)'},
 'tally-runes': {right: 'def tally(runes):\n    counts = {}\n    for rune in runes:\n        counts[rune] = counts.get(rune, 0) + 1\n    return counts', nearMiss: 'def tally(runes):\n    return {rune: 1 for rune in runes}'},
};

test('every spell has a solution here', () => {
 expect(Object.keys(SOLUTIONS).sort()).toEqual(SPELLS.map(s => s.id).sort());
});

for (const spell of SPELLS) test(`${spell.name}: the solution passes, a near miss does not, in real Python`, async ({page}) => {
 test.setTimeout(120000);
 await page.route('**/api/**', route => route.fulfill({status: 401, contentType: 'application/json', body: '{"detail": "Sign in to continue"}'}));
 await page.goto('/');
 const run = (code: string) => page.evaluate(async ({code, cases}) => {
  const runner = await import('/check-runner.js' as string);
  return runner.runCases(code, {cases, time_limit_ms: 3000, output_limit: 10000}, {loadLimitMs: 60000});
 }, {code, cases: spell.cases}) as Promise<CaseReport[]>;
 const right = judge(spell, await run(SOLUTIONS[spell.id].right));
 expect(right.lines.filter(l => !l.ok)).toEqual([]);
 expect(right.passed).toBe(true);
 const miss = judge(spell, await run(SOLUTIONS[spell.id].nearMiss));
 expect(miss.passed).toBe(false);
 expect(miss.unavailable).toBe(false);
});
