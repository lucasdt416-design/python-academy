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
 await expect(map).toHaveAttribute('aria-label', /You are at Tallywater Shoals, unit 2/);
 await expect(page.getByRole('button', {name: /^Unit 1, Firstlight Village: .*Restored/})).toBeVisible();
 await map.focus();
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#region-title')).toContainText('Firstlight Village');
 await expect(page.getByText('5 of 5 lessons finished.')).toBeVisible();
 await expect(page.getByRole('link', {name: 'Battle the Inkwisp'})).toHaveAttribute('href', '/practice?unit=py.u01');
 await page.keyboard.press('ArrowRight');
 await expect(page.getByRole('link', {name: /^Start: /})).toHaveAttribute('href', /^\/learn\//);
 await page.getByRole('button', {name: /^Unit 4, Hoardhollow Keep/}).click();
 await expect(page.locator('#region-title')).toContainText('Hoardhollow Keep');
});

// ---------- People and sidequests (app/npc-talk.tsx, app/sidequests.ts) ----------
import path from 'path';
import type {Page} from '@playwright/test';
import {QUESTS} from '../app/sidequests';

async function mockWorld(page: Page, completed: string[]) {
 await page.route('**/api/**', async route => {
  const where = new URL(route.request().url()).pathname;
  let json: unknown = {};
  if (where === '/api/me') json = {id: 1, email: 'learner@example.com', role: 'student'};
  else if (where === '/api/catalog') json = units.catalog;
  else if (where === '/api/awards') json = {xp: 600, completed, badges: []};
  else if (where === '/api/recommendation') json = null;
  else if (route.request().method() !== 'GET') throw new Error(`Unexpected ${route.request().method()} ${where}`);
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
}
const U1_AND_SHOALS = ['hello', 'variables', 'input', 'choices', 'adventure', 'py.arithmetic', 'py.while-loops'];

/** Answer the current step of a quest right (or wrong), whatever order the page shuffled things into. */
async function answerStep(page: Page, questId: string, step: number, right = true) {
 const s = QUESTS.find(q => q.id === questId)!.steps[step];
 const quest = page.locator('.quest');
 if (s.kind === 'choice') {
  const text = right ? s.choices[s.answer] : s.choices.find((_, i) => i !== s.answer)!;
  await quest.getByRole('button', {name: text.replace(/\s+/g, ' ').trim(), exact: true}).click();
 } else if (s.kind === 'typed') {
  await quest.getByLabel(s.label).fill(right ? s.accept[0] : 'nope');
  await quest.getByRole('button', {name: 'Check'}).click();
 } else {
  // Selection sort with the Move up buttons, the way a keyboard user would.
  const want = right ? s.lines : [...s.lines].reverse();
  for (let i = 0; i < want.length; i++) {
   let shown = await quest.locator('.order-lines li code').allTextContents();
   for (let at = shown.indexOf(want[i]); at > i; at--) { await quest.getByRole('button', {name: `Move up: ${want[i].trim()}`}).click(); }
   shown = await quest.locator('.order-lines li code').allTextContents();
   expect(shown[i]).toBe(want[i]);
  }
  await quest.getByRole('button', {name: 'Check the order'}).click();
 }
 await expect(page.getByRole('status').filter({hasText: right ? 'Right.' : 'Not quite.'})).toBeVisible();
}

test('people talk, a sidequest is mastered only when every step is right, and its keepsake stays in the journal', async ({page}) => {
 await mockWorld(page, U1_AND_SHOALS);
 await page.goto('/world');
 // Pip starts at the Shoals, where a lesson is finished, so Oriel and Marlo have tasks.
 await expect(page.getByRole('button', {name: /^Unit 2, Tallywater Shoals: .*sidequests are waiting/})).toBeVisible();
 await expect(page.getByRole('heading', {name: 'Keepsake shelf'})).toBeVisible();
 await expect(page.getByText('0 of 20 keepsakes collected', {exact: false})).toBeVisible();
 await page.getByRole('button', {name: /^Talk to Oriel/}).click();
 await expect(page.getByRole('group', {name: 'Talking with Oriel'})).toContainText('You count. Good.');
 await page.getByRole('button', {name: 'Take on: Three stubborn stones'}).click();
 await expect(page.getByRole('heading', {name: 'Three stubborn stones'})).toBeFocused();
 // A miss: the step explains why, the quest finishes, and it is not mastered.
 await answerStep(page, 'q.counting-stones', 0, false);
 await page.getByRole('button', {name: 'Next step'}).click();
 await answerStep(page, 'q.counting-stones', 1);
 await page.getByRole('button', {name: 'Next step'}).click();
 await answerStep(page, 'q.counting-stones', 2);
 await page.getByRole('button', {name: 'See how you did'}).click();
 await expect(page.getByText('You got 2 of 3 right.')).toBeVisible();
 await expect(page.getByText(/Keepsake:/)).toHaveCount(0);
 // Try again, all right this time.
 await page.getByRole('button', {name: 'Try again'}).click();
 for (let i = 0; i < 3; i++) { await answerStep(page, 'q.counting-stones', i); await page.getByRole('button', {name: i < 2 ? 'Next step' : 'See how you did'}).click(); }
 await expect(page.getByText('Keepsake: A stone that counts true')).toBeVisible();
 await expect(page.getByText('1 of 20 keepsakes collected', {exact: false})).toBeVisible();
 // Kept after a reload, and Oriel remembers.
 await page.reload();
 await expect(page.locator('.keepsakes')).toContainText('A stone that counts true');
 await page.getByRole('button', {name: /^Talk to Oriel/}).click();
 await expect(page.getByText(/Three stubborn stones.*mastered/)).toBeVisible();
});

test('an order step and a JavaScript step, and quests stay locked until a lesson in the region is done', async ({page}) => {
 await mockWorld(page, U1_AND_SHOALS);
 await page.goto('/world');
 const map = page.getByRole('group', {name: /^Map\./});
 await map.focus();
 await page.keyboard.press('ArrowRight');
 await expect(page.locator('#region-title')).toContainText('The Wheelwood');
 await page.getByRole('button', {name: /^Talk to Fen/}).click();
 await page.getByRole('button', {name: 'Take on: A way out that ends'}).click();
 await answerStep(page, 'q.way-out', 0);
 await page.getByRole('button', {name: 'Next step'}).click();
 await page.getByRole('button', {name: /^Talk to Marlo/}).click();
 await page.getByRole('button', {name: /^Take on: Marlo/}).click();
 await expect(page.locator('.quest-code figcaption')).toHaveText('JavaScript');
 await answerStep(page, 'q.marlo-js-loop', 0);
 // Hoardhollow has no finished lesson: Brindle talks but has no task yet.
 await page.getByRole('button', {name: /^Unit 4, Hoardhollow Keep/}).click();
 await page.getByRole('button', {name: /^Talk to Brindle/}).click();
 await expect(page.getByText('Brindle will have a task for you once you finish a lesson in this region.')).toBeVisible();
 await expect(page.getByRole('button', {name: /^Take on:/})).toHaveCount(0);
});

test.describe('axe', () => {
 test.use({bypassCSP: true});
 const AXE = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
 for (const size of [{name: 'desktop', width: 1280, height: 900}, {name: 'phone', width: 375, height: 812}]) {
  test(`map with a sidequest step answered, ${size.name}: no WCAG A or AA findings, no sideways scroll`, async ({page}) => {
   await page.setViewportSize(size);
   await mockWorld(page, U1_AND_SHOALS);
   await page.goto('/world');
   await page.getByRole('button', {name: /^Talk to Oriel/}).click();
   await page.getByRole('button', {name: 'Take on: Three stubborn stones'}).click();
   await answerStep(page, 'q.counting-stones', 0);
   await page.addScriptTag({path: AXE});
   const found = await page.evaluate(async () => {
    const axe = (window as unknown as {axe: {run: (c: Document, o: object) => Promise<{violations: {id: string; nodes: {target: string[]}[]}[]}>}}).axe;
    const result = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']}});
    return result.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`);
   });
   expect(found).toEqual([]);
   expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
 }
});

test('a gifted companion: Tamsin’s quest mastered puts Bristle on the shelf, and the arena team is built with it', async ({page}) => {
 await page.addInitScript(() => localStorage.setItem('pa.sidequests.v1', JSON.stringify({'q.read-the-crash': {mastered: '2026-12-04'}})));
 await mockWorld(page, U1_AND_SHOALS);
 await page.goto('/world');
 const gifted = page.locator('.gifted li.has');
 await expect(gifted).toHaveCount(1);
 await expect(gifted).toContainText('Bristle');
 await expect(page.locator('.keepsakes li.has')).toContainText('Bristle joined your team');
 await expect(page.locator('.gifted li.missing')).toHaveCount(3);
});

// ---------- The Quiet Archive: after the Keystone, sorting sidequests (ARCHIVE in app/world.tsx) ----------
const EVERY_LESSON = units.catalog.courses.find(c => c.id === 'py')!.units.flatMap(u => u.lessons.map(l => l.id));

test('the Quiet Archive stays sealed until the Keystone is restored, with no sidequests showing', async ({page}) => {
 await mockWorld(page, U1_AND_SHOALS);
 await page.goto('/world');
 const door = page.getByRole('button', {name: /^After the last unit, The Quiet Archive: .*Sealed until the Keystone is restored\.$/});
 await expect(door).toBeVisible();
 await door.click();
 await expect(page.locator('#region-title')).toContainText('The Quiet Archive');
 await expect(page.getByText(/sealed from the inside/)).toBeVisible();
 await expect(page.getByRole('button', {name: /^Talk to/})).toHaveCount(0);
});

test('with every unit finished, Pip walks into the Archive: the scene plays, and Tumble’s quest gifts Riffle', async ({page}) => {
 await mockWorld(page, EVERY_LESSON);
 await page.goto('/world');
 const map = page.getByRole('group', {name: /^Map\./});
 await expect(map).toHaveAttribute('aria-label', /You are at The Quiet Archive, after the last unit/);
 await expect(page.getByRole('button', {name: /^After the last unit, The Quiet Archive: .*Unsealed\. 3 sidequests are waiting/})).toBeVisible();
 await expect(page.locator('.region-backdrop')).toHaveAttribute('src', '/battle/stages/py.archive.svg');
 await page.getByRole('button', {name: 'Play the scene: behind the grey door'}).click();
 await expect(page.getByRole('region', {name: 'The Quiet Archive'})).toContainText('shelves climb into the dark');
 await page.getByRole('button', {name: 'Skip the story'}).click();
 await expect(page.getByRole('button', {name: /^Talk to (Corvane|Lark|Tumble)/})).toHaveCount(3);
 await page.getByRole('button', {name: /^Talk to Tumble/}).click();
 await page.getByRole('button', {name: 'Take on: Tumble’s one-swap rule'}).click();
 for (let i = 0; i < 3; i++) { await answerStep(page, 'q.one-swap', i); await page.getByRole('button', {name: i < 2 ? 'Next step' : 'See how you did'}).click(); }
 await expect(page.getByText('Keepsake: A brass comparison cog')).toBeVisible();
 await expect(page.locator('.gifted li.has')).toContainText('Riffle');
 await expect(page.locator('.keepsakes li.has')).toContainText('Riffle joined your team');
 // Walking back from the Archive reaches the Keystone.
 await map.focus();
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#region-title')).toContainText('The Keystone');
});

test('walking into a region with a finished lesson can startle its creature: an invitation, never a cost', async ({page}) => {
 await page.addInitScript(() => { Math.random = () => 0.1; });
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
 const map = page.getByRole('group', {name: /^Map\./});
 await expect(map).toHaveAttribute('aria-label', /You are at Tallywater Shoals/);
 // Nothing is finished in unit 2, so nothing is startled there; unit 1 is done, so its Inkwisp can be.
 await expect(page.getByText(/A wild/)).toHaveCount(0);
 await map.focus();
 await page.keyboard.press('ArrowLeft');
 await expect(page.getByText('A wild Inkwisp jumps out of the grass, grey with the Hush!')).toBeVisible();
 await expect(page.getByRole('link', {name: 'Fight it'})).toHaveAttribute('href', '/practice?unit=py.u01');
 await page.getByRole('button', {name: 'Not now'}).click();
 await expect(page.getByText(/A wild/)).toHaveCount(0);
});

test("each region's story scenes play from the map: the arrival, and the ending once the region is restored", async ({page}) => {
 await page.route('**/api/**', async route => {
  const where = new URL(route.request().url()).pathname;
  let json: unknown = {};
  if (where === '/api/me') json = {id: 1, email: 'learner@example.com', role: 'student'};
  else if (where === '/api/catalog') json = units.catalog;
  else if (where === '/api/awards') json = {xp: 500, completed: ['hello', 'variables', 'input', 'choices', 'adventure'], badges: []};
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
 await page.goto('/world');
 await expect(page.getByRole('button', {name: 'Play the arrival scene'})).toBeVisible();
 // Tallywater is not restored yet, so its ending waits.
 await expect(page.getByRole('button', {name: "Play the chapter's ending"})).toHaveCount(0);
 await page.getByRole('button', {name: /^Unit 1, Firstlight Village/}).click();
 await page.getByRole('button', {name: "Play the chapter's ending"}).click();
 await expect(page.getByText('Firstlight Village: the end of the chapter')).toBeVisible();
});

test('on a phone the map keeps its shape, so the islands can be seen and tapped', async ({page}) => {
 await page.setViewportSize({width: 390, height: 844});
 await page.route('**/api/**', async route => {
  const where = new URL(route.request().url()).pathname;
  const json = where === '/api/me' ? {id: 1, email: 'learner@example.com', role: 'student'} : where === '/api/catalog' ? units.catalog : where === '/api/awards' ? {xp: 0, completed: [], badges: []} : {};
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
 await page.goto('/world');
 const box = await page.getByRole('group', {name: /^Map\./}).boundingBox();
 expect(box!.height).toBeGreaterThan(box!.width * 0.55);
 await expect(page.getByRole('button', {name: /^Unit 3, The Wheelwood/})).toBeInViewport();
});
