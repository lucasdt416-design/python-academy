import {test, expect} from '@playwright/test';
// The lesson battle strip (app/lesson-battle.tsx): each card lands a hit, and the code is the finishing
// spell. Plain functions here; the page test is in lesson-layout.spec.ts's style, below.
import {HITS, battleLine, hitsAt} from '../app/lesson-battle';
import py from './fixtures/units-4-11-api.json';
import cs from './fixtures/cs-api.json';
import type {Page} from '@playwright/test';

const UNITS = {...py.units, ...cs.units} as unknown as Record<string, unknown>;
async function mockApi(page: Page) {
 await page.route('**/api/**', async route => {
  const where = new URL(route.request().url()).pathname;
  let status = 200, json: unknown = [];
  const unit = /^\/api\/units\/([^/]+)\/lessons$/.exec(where)?.[1];
  if (where === '/api/catalog') json = cs.catalog;
  else if (where === '/api/me') { status = 401; json = {detail: 'Sign in to continue'}; }
  else if (unit) ({status, json} = UNITS[unit] ? {status: 200, json: UNITS[unit]} : {status: 404, json: {detail: 'Not Found'}});
  await route.fulfill({status, contentType: 'application/json', body: JSON.stringify(json)});
 });
}

test('each card lands one hit, and only a passed check lands the last', () => {
 expect([0, 1, 2, 3, 4].map(s => hitsAt(s, false))).toEqual([0, 1, 2, 3, 4]);
 expect(hitsAt(4, true)).toBe(HITS);
 // A pass reported on an earlier card (it cannot happen, but the strip must not overshoot).
 expect(hitsAt(2, true)).toBe(2);
 expect(battleLine('Rootloop', 0, false)).toMatch(/^A Rootloop, frozen grey by the Hush/);
 expect(battleLine('Rootloop', 3, false)).toBe('3 of 5 hits landed. 1 more card, then your code finishes it.');
 expect(battleLine('Rootloop', 4, false)).toMatch(/^One hit left\. Your code is the finishing spell/);
 expect(battleLine('Rootloop', 4, true)).toMatch(/^Finishing spell!.*the Hush lifts from the Rootloop/);
});

test('on the lesson page, the strip follows the cards and never claims a pass that did not happen', async ({page}) => {
 await mockApi(page);
 await page.goto('/preview?lesson=py.lists&card=4');
 const strip = page.getByRole('complementary', {name: 'Lesson battle'});
 await expect(strip.getByRole('img', {name: 'The Shelfmole: 2 of 5 hits left'})).toBeVisible();
 await expect(strip).toContainText('3 of 5 hits landed.');
 await page.goto('/preview?lesson=py.lists&card=5');
 await expect(strip).toContainText('One hit left. Your code is the finishing spell');
 await expect(strip.getByRole('link')).toHaveCount(0);
});
