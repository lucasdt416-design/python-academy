import {test, expect} from '@playwright/test';
// The overworld (app/world.tsx): one region per Python unit, walkable from the keyboard.
import units from './fixtures/units-4-11-api.json';

test('the map shows each unit as a region, Pip walks with the arrow keys, and the panel links the next lesson', async ({page}) => {
 await page.route('**/api/**', async route => {
  const where = new URL(route.request().url()).pathname;
  let json: unknown = {};
  if (where === '/api/me') json = {id: 1, email: 'learner@example.com', role: 'student'};
  else if (where === '/api/catalog') json = units.catalog;
  else if (where === '/api/awards') json = {xp: 500, completed: ['hello', 'variables', 'input', 'choices', 'adventure'], badges: []};
  else if (where === '/api/recommendation') json = null;
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
 await page.goto('/world');
 await expect(page.getByRole('heading', {level: 1, name: 'Python Foundations map'})).toBeVisible();
 const map = page.getByRole('group', {name: /^Map\./});
 // Unit 1 is finished, so Pip starts at unit 2.
 await expect(map).toHaveAttribute('aria-label', /Pip is at Tallywater Shoals, unit 2/);
 await expect(page.getByRole('button', {name: /^Unit 1, Firstlight Village: .*Restored/})).toBeVisible();
 await map.focus();
 await page.keyboard.press('ArrowLeft');
 await expect(page.getByRole('heading', {level: 2})).toContainText('Firstlight Village');
 await expect(page.getByText('5 of 5 lessons finished.')).toBeVisible();
 await expect(page.getByRole('link', {name: 'Battle in the arena'})).toHaveAttribute('href', '/practice');
 await page.keyboard.press('ArrowRight');
 await expect(page.getByRole('link', {name: /^Start: /})).toHaveAttribute('href', /^\/learn\//);
 await page.getByRole('button', {name: /^Unit 4, Hoardhollow Keep/}).click();
 await expect(page.getByRole('heading', {level: 2})).toContainText('Hoardhollow Keep');
});
