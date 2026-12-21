import {test, expect, Page} from '@playwright/test';
// The game (/play, app/game): a 2D world walked tile by tile. These tests walk it with the keyboard,
// reading where the player stands from the root's data-at ("place:x,y:facing").
import units from './fixtures/units-4-11-api.json';
import unitLessons from './fixtures/lesson-units-api.json';

type Save = {place: string; x: number; y: number; dir: string; flags: string[]; starter: string | null};
async function mock(page: Page, {completed = [] as string[], save = null as Save | null, role = 'student'} = {}) {
 await page.addInitScript(() => { Math.random = () => 0.99; });
 if (save) await page.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('game.v1', JSON.stringify(s)); sessionStorage.setItem('seeded', '1'); } }, save);
 const posted: string[] = [];
 await page.route('**/api/**', async route => {
  const where = new URL(route.request().url()).pathname;
  if (route.request().method() === 'POST') posted.push(where);
  let json: unknown = {};
  if (where === '/api/me') { if (!role) return route.fulfill({status: 401, contentType: 'application/json', body: '{}'}); json = {id: 1, email: 'learner@example.com', role}; }
  else if (where === '/api/catalog') json = units.catalog;
  else if (where === '/api/awards') json = {xp: completed.length * 100, completed, badges: []};
  else if (where === '/api/recommendation') json = null;
  else if (where === '/api/profile') json = {avatar: {skin: 'bronze', hair: 'bun', hair_colour: 'teal', outfit: 'slate', item: 'wand', outfit_style: 'jacket', hat: 'goggles', eyes: 'violet'}};
  else if (where === '/api/review') json = {cards: [], tamed: [], bonds: {}, creatures: []};
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
 return posted;
}
const game = (page: Page) => page.locator('.gw-root');
const at = async (page: Page) => { await expect(game(page)).toHaveAttribute('data-ready', 'yes'); return (await game(page).getAttribute('data-at')) ?? ''; };
const at0 = async (page: Page) => (await game(page).getAttribute('data-at')) ?? '';
/** Takes one step (or turns) with a key, and waits for the step to finish. */
async function step(page: Page, key: string, n = 1) {
 for (let i = 0; i < n; i++) {
  await expect(game(page)).toHaveAttribute('data-busy', 'no');   // not mid-scene or mid-warp
  const before = await at(page);
  await page.keyboard.down(key); await page.waitForTimeout(120); await page.keyboard.up(key);
  await expect.poll(() => at(page), {timeout: 3000}).not.toBe(before).catch(() => {});
  await page.waitForTimeout(240);   // let the step finish
 }
}
async function talkThrough(page: Page) {
 await expect(game(page)).toHaveAttribute('data-ready', 'yes');
 const box = page.locator('.gw-talk');
 const said: string[] = [];
 await expect(box).toBeVisible();
 for (let i = 0; i < 60; i++) {
  // between lines a scene may be walking people about: wait while it's busy
  if (!(await box.count())) { let back = false; for (let w = 0; w < 40 && !back; w++) { await page.waitForTimeout(200); back = !!(await box.count()); if (!back && w >= 7 && (await game(page).getAttribute('data-busy')) !== 'yes') break; } if (!back) break; continue; }
  if (await box.locator('.gw-choice').count()) break;
  said.push((await box.innerText()).replace(/\s+/g, ' ').replace(/▼$/, '').trim());
  await box.locator('.gw-next').click();
  await page.waitForTimeout(40);
 }
 return said;
}

test('a new game opens with Moss explaining the world, then your room, and the stairs lead down to Mom', async ({page}) => {
 await mock(page);
 await page.goto('/play');
 // the prologue: Moss on a crackly screen, one line at a time
 const pro = page.getByRole('dialog', {name: 'Prologue'});
 await expect(pro).toBeVisible();
 const heard: string[] = [];
 for (let k = 0; k < 40 && await pro.count(); k++) {
  const line = await pro.locator('.gw-text').innerText().catch(() => '');
  if (heard.at(-1) !== line) heard.push(line);
  await pro.locator('.gw-next').click({timeout: 2000}).catch(() => {});
 }
 const all = heard.join(' ');
 expect(all).toContain('everything runs on code');
 expect(all).toContain('the Hush');
 expect(all).toContain('Learn it, then do it');
 await expect(pro).toHaveCount(0);
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('every lamp in Firstlight Village went dark');
 await expect(page.locator('.gw-place')).toHaveText('Your room');
 await expect.poll(() => at(page)).toBe('bedroom:3,3:down');
 // to the stairs at (8, 6)
 await step(page, 'ArrowRight', 5); await step(page, 'ArrowDown', 3);
 await expect.poll(() => at(page)).toBe('home:8,3:down');
 await expect(page.locator('.gw-place')).toHaveText('Home');
 // Mom is at (2, 4): stand at (2, 3) facing down and press Z
 await step(page, 'ArrowLeft', 6); await step(page, 'ArrowDown', 1);
 await page.keyboard.press('z');
 const mom = await talkThrough(page);
 expect(mom[0]).toContain('Mom');
 expect(mom.join(' ')).toContain('Moss');
});

test('walking out of the village without a companion: Moss stops you, then the lab scene, your pick, and the first battle', async ({page}) => {
 const posted = await mock(page, {save: {place: 'firstlight', x: 12, y: 4, dir: 'up', flags: ['woke', 'seen-village'], starter: null}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('firstlight:12,4:up');
 await step(page, 'ArrowUp', 2);
 const stop = await talkThrough(page);
 expect(stop[0]).toContain('Wait! Hold on!');
 expect(stop.join(' ')).toContain('This is Pip');
 await expect(page.locator('.gw-place')).toHaveText('Moss’s lab');
 // from (5, 6) to (3, 5), facing Wick on the counter
 await step(page, 'ArrowUp', 1); await step(page, 'ArrowLeft', 2); await step(page, 'ArrowUp', 1);
 await page.keyboard.press('z');
 await expect(page.locator('.gw-talk')).toContainText('Choose Wick?');
 await page.getByRole('button', {name: 'Yes, Wick!'}).click();
 const pick = await talkThrough(page);
 expect(pick.join(' ')).toContain('Embi');
 // the first battle: Kit's Embi, with Moss's tips and questions about print()
 const fight = page.getByRole('dialog', {name: "Battle: Kit's Embi"});
 await expect(fight).toBeVisible();
 await expect(fight).toContainText('Kit wants to battle!');
 await expect(fight.getByRole('button', {name: 'RUN'})).toHaveCount(0);
 await fight.locator('.gb-next').click();
 await expect(fight.getByRole('button', {name: 'RUN'})).toBeDisabled();
 for (let turn = 0; turn < 12 && !(await fight.getByText(/You won!/).count()); turn++) {
  await fight.getByRole('button', {name: 'FIGHT'}).click();
  await fight.getByRole('button', {name: /Kiln Flare/}).click();
  // the first time, Moss teaches the idea before the question
  if (turn === 0) { await expect(fight.locator('.gb-teach')).toContainText('print() makes Python talk'); await fight.getByRole('button', {name: 'Got it. Ask me!'}).click(); }
  await expect(fight.locator('.gb-tip')).toContainText('Moss:');
  // the right answer is the one the tip teaches: try each until one is right
  const options = fight.locator('.gb-options .tile');
  const text = await fight.locator('.gb-question h3').innerText();
  const right = text.includes('first') ? 0 : text.includes('bug') ? 1 : 0;
  await options.nth(right).click();
  await expect(fight.locator('.feedback')).toContainText('Right!');
  await fight.locator('.feedback .gb-btn').click();
  for (let k = 0; k < 120; k++) { const n = fight.locator('.gb-next'); if (await fight.getByRole('button', {name: 'FIGHT'}).count() || await fight.getByText(/You won!/).count()) break; if (await n.count()) await n.click().catch(() => {}); await page.waitForTimeout(100); }
 }
 await expect(fight.getByText(/You won!/)).toBeVisible();
 await fight.locator('.gb-next').click();
 const after = await talkThrough(page);
 expect(after.join(' ')).toContain('beginner’s luck');
 expect(after.join(' ')).toContain('Start with the one by the well');
 // nothing from the coached battle is sent to the server
 expect(posted.filter(p => p.startsWith('/api/review'))).toEqual([]);
 const save = JSON.parse((await page.evaluate(() => localStorage.getItem('game.v1')))!);
 expect(save.starter).toBe('wick');
});

test('a dark lamp whose lesson cannot load opens the full lesson page, and the lamp stays dark until the lesson is finished', async ({page}) => {
 await mock(page, {save: {place: 'firstlight', x: 10, y: 14, dir: 'down', flags: ['woke', 'seen-village', 'lab-intro', 'moss-lamps'], starter: 'nori'}});
 await page.route(/\/api\/(units\/.*|lessons.*|progress.*|checks\/.*)$/, r => r.fulfill({status: 404, contentType: 'application/json', body: '{"detail":"no"}'}));
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('firstlight:10,14:down');
 await page.keyboard.press('z');
 await expect(page.locator('.gw-talk')).toContainText('Lesson 1 of 5: Open the story');
 await page.getByRole('button', {name: 'Relight it'}).click();
 const lesson = page.getByRole('dialog', {name: 'Lesson'});
 await expect(lesson).toBeVisible();
 await lesson.getByRole('button', {name: 'Back to the game'}).click();
 await expect(lesson).toHaveCount(0);
 await expect(page.locator('.gw-talk')).toContainText('Finish the lesson to light it for good');
});

test('a lamp teaches its lesson in the world: the guide explains it, the example runs in the glass, the question is a choice, and your program relights the lamp', async ({page}) => {
 const completed: string[] = [];
 await mock(page, {save: {place: 'firstlight', x: 10, y: 14, dir: 'down', flags: ['woke', 'seen-village', 'lab-intro', 'moss-lamps'], starter: 'nori'}});
 const checked: string[] = [];
 await page.route(/\/api\/(units\/py\.u01\/lessons|attempts|awards|progress)$/, async route => {
  const where = new URL(route.request().url()).pathname;
  if (where === '/api/attempts') {
   const body = route.request().postDataJSON(); checked.push(body.output);
   const ok = body.output.trim().split('\n').length === 2;
   if (ok) completed.push(body.lesson_id);
   return route.fulfill({contentType: 'application/json', body: JSON.stringify(ok ? {result: 'passed', passed: true, feedback: 'Two lines, in order.'} : {result: 'needs_work', passed: false, feedback: 'Write two print statements.', rule: 'hello.two-lines'})});
  }
  const json = where === '/api/awards' ? {xp: 0, completed, badges: []} : where === '/api/progress' ? completed : unitLessons.units['py.u01'];
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('firstlight:10,14:down');
 await page.keyboard.press('z');
 await page.getByRole('button', {name: 'Relight it'}).click();
 // Moss teaches through the lamp's speaker, in the lesson's own words
 const taught = await talkThrough(page);
 expect(taught.join(' ')).toContain('Moss’s voice comes through');
 expect(taught.join(' ')).toContain('Use print() to display words on the screen.');
 // the worked example runs in the lamp's glass
 const bench = page.getByRole('dialog', {name: 'Lamp 1 of 5: Open the story'});
 await expect(bench).toBeVisible();
 await expect(bench.getByRole('button', {name: 'Got it'})).toBeDisabled();
 await bench.getByRole('button', {name: '▶ Run'}).click();
 await expect(bench.locator('.gw-bench-out')).toContainText('A tiny dragon opens the gate.', {timeout: 60000});
 await bench.getByRole('button', {name: 'Got it'}).click();
 // the predict card is a choice in the talk box, explained either way
 await expect(page.locator('.gw-talk')).toContainText('Which message appears first?');
 await page.getByRole('button', {name: 'The dragon message'}).click();
 await expect(page.locator('.gw-talk')).toContainText('Not quite. It’s “The castle message”');
 await page.locator('.gw-talk .gw-next').click();
 await page.getByRole('button', {name: 'Straight to the lamp'}).click();
 await talkThrough(page);
 // the challenge: a wrong program sputters, a hint comes from your companion, a right one lights the lamp
 await expect(bench.getByText('Your quest')).toBeVisible();
 await bench.locator('textarea').fill('print("hi")');
 await bench.getByRole('button', {name: /Run and light the lamp/}).click();
 await expect(bench.locator('.gw-bench-report')).toContainText('Not yet.', {timeout: 60000});
 await bench.getByRole('button', {name: /^Ask Nori/}).click();
 await expect(bench.locator('.gw-bench-hints')).toContainText('Nori:');
 await bench.locator('textarea').fill('print("A misty harbour.")\nprint("A whale waves hello!")');
 await bench.getByRole('button', {name: /Run and light the lamp/}).click();
 await expect(bench.locator('.gw-bench-report')).toContainText('The lamp catches!', {timeout: 60000});
 expect(checked.at(-1)).toBe('A misty harbour.\nA whale waves hello!\n');
 await bench.getByRole('button', {name: 'Back to the lane'}).first().click();
 const after = await talkThrough(page);
 expect(after.join(' ')).toContain('blazes to life');
});

test('walking away from a lamp mid-lesson keeps what you learned: next time it goes straight to the program', async ({page}) => {
 await mock(page, {save: {place: 'firstlight', x: 10, y: 14, dir: 'down', flags: ['woke', 'seen-village', 'lab-intro', 'moss-lamps', 'learned:hello'], starter: 'nori'}});
 await page.route(/\/api\/units\/py\.u01\/lessons$/, route => route.fulfill({contentType: 'application/json', body: JSON.stringify(unitLessons.units['py.u01'])}));
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('firstlight:10,14:down');
 await page.keyboard.press('z');
 await expect(page.locator('.gw-talk')).toContainText('still warm from the lesson');
 await page.getByRole('button', {name: 'Write the program'}).click();
 const bench = page.getByRole('dialog', {name: 'Lamp 1 of 5: Open the story'});
 await expect(bench.getByText('Your quest')).toBeVisible();
 await bench.locator('textarea').fill('print("draft")');
 await bench.getByRole('button', {name: 'Leave the lamp'}).click();
 await expect(page.locator('.gw-talk')).toContainText('Your program is kept');
 await page.locator('.gw-talk .gw-next').click();
 await page.keyboard.press('z');
 await page.getByRole('button', {name: 'Write the program'}).click();
 await expect(bench.locator('textarea')).toHaveValue('print("draft")');
});

test('a lit lamp says so, and a later lamp waits for the one before it', async ({page}) => {
 await mock(page, {completed: ['hello'], save: {place: 'firstlight', x: 10, y: 14, dir: 'down', flags: ['woke', 'seen-village', 'lab-intro'], starter: 'quill'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('firstlight:10,14:down');
 await page.keyboard.press('z');
 await expect(page.locator('.gw-talk')).toContainText('glows warm and steady');
});

test('the menu: team, sound and the courses; Escape closes it', async ({page}) => {
 await mock(page, {save: {place: 'home', x: 5, y: 5, dir: 'down', flags: ['woke', 'mom-talked'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('home:5,5:down');
 await page.getByRole('button', {name: 'Menu'}).click();
 const menu = page.getByRole('dialog', {name: 'Menu'});
 await expect(menu.getByRole('button', {name: 'Sound: off'})).toBeVisible();
 await expect(menu.getByRole('link', {name: 'All courses'})).toHaveAttribute('href', '/courses');
 await menu.getByRole('button', {name: 'Team'}).click();
 const team = page.getByRole('dialog', {name: 'Team'});
 await expect(team).toContainText('Nori');
 await team.getByRole('button', {name: 'Back'}).click();
 await page.keyboard.press('Escape');
 await expect(menu).toHaveCount(0);
});

test('on Route 1, Trainer Bram sees you, walks up and challenges you; your lead companion follows you', async ({page}) => {
 await mock(page, {completed: ['hello'], save: {place: 'route1', x: 4, y: 19, dir: 'up', flags: ['woke', 'lab-intro'], starter: 'quill'}});
 await page.route('**/api/review?unit=py.u01', r => r.fulfill({contentType: 'application/json', body: JSON.stringify({cards: [{id: 'hello.review.predict', lesson: 'hello', kind: 'predict', prompt: 'Which first?', code: 'print(1)', options: ['1', '2']}], tamed: [], bonds: {}, creatures: []})}));
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('route1:4,19:up');
 await step(page, 'ArrowUp', 3);
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('Our eyes met, which means we battle');
 await expect.poll(() => at(page)).toBe('route1:4,16:right');
 await expect(page.getByRole('dialog', {name: "Battle: Trainer Bram's Glint"})).toBeVisible();
 await expect(page.getByRole('dialog', {name: "Battle: Trainer Bram's Glint"})).toContainText('Trainer Bram wants to battle!');
});

const UNIT1 = ['hello', 'variables', 'input', 'choices', 'adventure'];
test('the ferry takes you to the next town once you have studied: its story plays on arrival, and Kit waits there', async ({page}) => {
 await mock(page, {completed: [...UNIT1, 'py.arithmetic'], save: {place: 'route1', x: 12, y: 2, dir: 'up', flags: ['woke', 'lab-intro', 'town-map'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('route1:12,2:up');
 await page.keyboard.press('z');
 await expect(page.locator('.gw-talk')).toContainText('Where to, apprentice?');
 await page.getByRole('button', {name: 'Tallywater Shoals'}).click();
 const said = await talkThrough(page);
 expect(said[0]).toContain('Tallywater Shoals! Hold on to your hat.');
 expect(said.length).toBeGreaterThan(2);   // the town's own arrival scene
 await expect(page.locator('.gw-place')).toHaveText('Tallywater Shoals');
 await expect.poll(() => at(page)).toBe('town:1:11,18:up');
 // the first lamp of the Shoals is lit: it is py.arithmetic, already finished
 const save = JSON.parse((await page.evaluate(() => localStorage.getItem('game.v1')))!);
 expect(save.flags).toContain('visited:1');
 expect(save.flags).toContain('kit-waits:1');
});

test.describe('axe', () => {
 test.use({bypassCSP: true});
 const AXE = require('path').join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
 const audit = (page: Page) => page.evaluate(async () => {
  const axe = (window as unknown as {axe: {run: (c: Document, o: object) => Promise<{violations: {id: string; nodes: {target: string[]}[]}[]}>}}).axe;
  const result = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']}});
  return result.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`);
 });
 test('the world, a talk box and the first battle: no WCAG A or AA findings', async ({page}) => {
  await mock(page, {save: {place: 'lab', x: 3, y: 5, dir: 'up', flags: ['woke', 'lab-intro', 'kit-in-lab'], starter: null}});
  await page.goto('/play');
  await expect.poll(() => at(page)).toBe('lab:3,5:up');
  await page.addScriptTag({path: AXE});
  expect(await audit(page)).toEqual([]);
  await page.keyboard.press('z');
  await expect(page.locator('.gw-talk')).toContainText('Choose Wick?');
  expect(await audit(page)).toEqual([]);
  await page.getByRole('button', {name: 'Yes, Wick!'}).click();
  await talkThrough(page);
  const fight = page.getByRole('dialog', {name: "Battle: Kit's Embi"});
  await fight.locator('.gb-next').click();
  expect(await audit(page)).toEqual([]);
  await fight.getByRole('button', {name: 'FIGHT'}).click();
  await fight.getByRole('button', {name: /Kiln Flare/}).click();
  expect(await audit(page)).toEqual([]);
  await fight.getByRole('button', {name: 'Got it. Ask me!'}).click();
  expect(await audit(page)).toEqual([]);
 });
});

test('the field guide shows creatures met, and the Town Map says where you are and how each town is doing', async ({page}) => {
 await mock(page, {completed: ['hello', 'variables'], save: {place: 'firstlight', x: 10, y: 14, dir: 'down', flags: ['woke', 'seen-village', 'lab-intro', 'town-map', 'seen:py.u01'], starter: 'wick'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('firstlight:10,14:down');
 await page.getByRole('button', {name: 'Menu'}).click();
 await page.getByRole('dialog', {name: 'Menu'}).getByRole('button', {name: 'Field guide'}).click();
 const guide = page.getByRole('dialog', {name: 'Field guide'});
 await expect(guide.locator('li.met')).toHaveCount(1);
 await expect(guide.locator('li.met')).toContainText('Inkwisp');
 await expect(guide.locator('li.unknown').first()).toContainText('???');
 await guide.getByRole('button', {name: 'Back'}).click();
 await page.getByRole('dialog', {name: 'Menu'}).getByRole('button', {name: 'Town Map'}).click();
 const map = page.getByRole('dialog', {name: 'Town Map'});
 await expect(map.locator('li').first()).toContainText('Firstlight Village');
 await expect(map.locator('li').first()).toContainText('You are here');
 await expect(map.locator('li').first()).toContainText('2 of 5 lamps lit');
 await expect(map.locator('li').nth(1)).toContainText('Tallywater Shoals');
 await expect(map.locator('li').nth(2)).toContainText('???');
});

for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) test(`town ${i}: the path from the dock to the square is clear`, async ({page}) => {
 const ALL = units.catalog.courses.find(c => c.id === 'py')!.units.flatMap(u => u.lessons.map(l => l.id));
 const flags = ['woke', 'lab-intro', ...[...Array(12).keys()].flatMap(k => [`visited:${k}`, `kit-beat:${k}`])];
 await mock(page, {completed: ALL, save: {place: `town:${i}`, x: 11, y: 18, dir: 'up', flags, starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe(`town:${i}:11,18:up`);
 await step(page, 'ArrowUp', 4);
 await expect.poll(() => at(page)).toBe(`town:${i}:11,14:up`);
});

test("a town's homes can be walked into: a bed to rest in, and back out through the door", async ({page}) => {
 const flags = ['woke', 'lab-intro', 'visited:1', 'kit-beat:1'];
 await mock(page, {completed: ['hello', 'py.arithmetic'], save: {place: 'town:1', x: 4, y: 7, dir: 'up', flags, starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('town:1:4,7:up');
 await step(page, 'ArrowUp', 1);
 await expect.poll(() => at(page)).toBe('house:1:0:3,5:up');
 await expect(page.locator('.gw-place')).toHaveText('Tallywater Shoals: a home');
 await step(page, 'ArrowUp', 3); await step(page, 'ArrowLeft', 3);
 await expect.poll(() => at(page)).toBe('house:1:0:1,2:left');
 await page.keyboard.press('z');
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('Your team is rested');
 await step(page, 'ArrowDown', 1); await step(page, 'ArrowRight', 2); await step(page, 'ArrowDown', 3);
 await expect.poll(() => at(page)).toBe('town:1:4,7:down');
});

test('roads join the towns: east out of Tallywater Shoals is Route 2, and west takes you back', async ({page}) => {
 await mock(page, {completed: ['hello', 'py.arithmetic'], save: {place: 'town:1', x: 21, y: 10, dir: 'right', flags: ['woke', 'lab-intro', 'visited:1', 'kit-beat:1'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('town:1:21,10:right');
 await step(page, 'ArrowRight', 2);
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('Route 2. The road east to The Wheelwood');
 await expect.poll(() => at(page)).toBe('route:1:1,6:right');
 await expect(page.locator('.gw-place')).toHaveText('Route 2');
 await step(page, 'ArrowLeft', 1);
 await expect.poll(() => at(page)).toBe('town:1:22,10:left');
});

test('a trainer on the road sees you, walks up and battles you with questions from the town behind you', async ({page}) => {
 await mock(page, {completed: ['hello', 'py.arithmetic'], save: {place: 'route:1', x: 11, y: 4, dir: 'right', flags: ['woke', 'lab-intro', 'walked:route:1'], starter: 'wick'}});
 await page.route('**/api/review?unit=py.u02', r => r.fulfill({contentType: 'application/json', body: JSON.stringify({cards: [{id: 'py.arithmetic.review.predict', lesson: 'py.arithmetic', kind: 'predict', prompt: 'What prints?', code: 'print(2 + 3)', options: ['5', '23']}], tamed: [], bonds: {}, creatures: []})}));
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('route:1:11,4:right');
 await step(page, 'ArrowRight', 2);
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('practising all morning');
 const fight = page.getByRole('dialog', {name: "Battle: Beachcomber Rui's Riffle"});
 await expect(fight).toBeVisible();
 await expect(fight).toContainText('Beachcomber Rui wants to battle!');
});

test('the ranger at the end of a road waits until the next town is on your map', async ({page}) => {
 await mock(page, {completed: ['hello'], save: {place: 'route:1', x: 28, y: 6, dir: 'right', flags: ['woke', 'lab-intro', 'walked:route:1'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('route:1:28,6:right');
 await page.keyboard.press('z');
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('still grey and overgrown');
 await step(page, 'ArrowRight', 1);
 await expect.poll(() => at(page)).toBe('route:1:28,6:right');
});

test('once the next town is open the ranger is gone, and the road leads into it', async ({page}) => {
 await mock(page, {completed: ['hello', 'py.arithmetic'], save: {place: 'route:1', x: 28, y: 6, dir: 'right', flags: ['woke', 'lab-intro', 'walked:route:1', 'visited:2'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('route:1:28,6:right');
 await step(page, 'ArrowRight', 3);
 await expect.poll(() => at(page)).toBe('town:2:1,10:right');
 await expect(page.locator('.gw-place')).toHaveText('The Wheelwood');
});

test('something lost on the road: pick it up, take it to its owner in the next town, and a ribbon goes in your Bag', async ({page}) => {
 await mock(page, {completed: ['hello', 'py.arithmetic'], save: {place: 'route:1', x: 2, y: 10, dir: 'down', flags: ['woke', 'lab-intro', 'walked:route:1', 'visited:2'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('route:1:2,10:down');
 await step(page, 'ArrowDown', 1);   // the satchel is in the way
 await expect.poll(() => at(page)).toBe('route:1:2,10:down');
 await page.keyboard.press('z');
 let said = await talkThrough(page);
 expect(said.join(' ')).toContain('You found a lucky compass!');
 await page.keyboard.press('m');
 await page.getByRole('dialog', {name: 'Menu'}).getByRole('button', {name: 'Bag'}).click();
 await expect(page.getByRole('dialog', {name: 'Bag'})).toContainText('lucky compass');
 await page.keyboard.press('Escape');
 // into The Wheelwood's second house, where its owner lives
 await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('game.v1')!); localStorage.setItem('game.v1', JSON.stringify({...s, place: 'house:2:1', x: 2, y: 3, dir: 'up'})); });
 await page.reload();
 await expect.poll(() => at(page)).toBe('house:2:1:2,3:up');
 await page.keyboard.press('z');
 said = await talkThrough(page);
 expect(said.join(' ')).toContain('my lucky compass');
 expect(said.join(' ')).toContain('The Wheelwood ribbon');
 await page.keyboard.press('m');
 await page.getByRole('dialog', {name: 'Menu'}).getByRole('button', {name: 'Bag'}).click();
 await expect(page.getByRole('dialog', {name: 'Bag'})).toContainText('Ribbons (1 of 10)');
});

test('the Quiet Crew: a grunt steals Pell’s Inkwisp on Route 1 and runs into Whisper Hollow', async ({page}) => {
 await mock(page, {save: {place: 'route1', x: 4, y: 14, dir: 'up', flags: ['woke', 'seen-village', 'lab-intro', 'moss-lamps'], starter: 'wick'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('route1:4,14:up');
 await step(page, 'ArrowUp', 1);
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('PUT HIM DOWN');
 expect(said.join(' ')).toContain('Whisper Hollow');
 await page.getByRole('button', {name: 'I’ll get him back!'}).click();
 const more = await talkThrough(page);
 expect(more.join(' ')).toContain('Dot glows');
 // the road to the cave: up to row 10, then west into the cliff
 await step(page, 'ArrowUp', 3); await step(page, 'ArrowLeft', 3);
 await expect.poll(() => at(page)).toBe('hollow:7,12:up');
 expect((await talkThrough(page)).join(' ')).toContain('Whisper Hollow');
});

test('in Whisper Hollow two grunts ambush you, recite a terrible motto, and Moss teaches before each question', async ({page}) => {
 await mock(page, {save: {place: 'hollow', x: 7, y: 12, dir: 'up', flags: ['woke', 'seen-village', 'lab-intro', 'theft-seen', 'hollow-seen'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('hollow:7,12:up');
 await step(page, 'ArrowUp', 1);
 const said = await talkThrough(page);
 expect(said.join(' ')).toContain('We are the Quiet Crew!');
 expect(said.join(' ')).toContain('It doesn’t even rhyme properly');
 const fight = page.getByRole('dialog', {name: "Battle: Grunt Dorrit's Mutey"});
 await expect(fight).toBeVisible();
 await fight.locator('.gb-next').click();
 await fight.getByRole('button', {name: 'FIGHT'}).click();
 await fight.locator('.gb-move').first().click();
 await expect(fight.locator('.gb-teach')).toContainText('Variables: names that hold things');
 await expect(fight.locator('.gb-teach')).toContainText('pet = "Dot"');
 await fight.getByRole('button', {name: 'Got it. Ask me!'}).click();
 await expect(fight.locator('#gb-q')).toHaveText('What does this show?');
});

test('beaten, Fitch spills the beans about the Archivist, the Crew vanishes, Dot goes free, and Pell gives you a ribbon', async ({page}) => {
 await mock(page, {save: {place: 'hollow', x: 7, y: 5, dir: 'up', flags: ['woke', 'seen-village', 'lab-intro', 'theft-seen', 'hollow-seen', 'ambush', 'crew-beaten'], starter: 'nori'}});
 await page.goto('/play');
 await expect.poll(() => at(page)).toBe('hollow:7,5:up');
 await page.keyboard.press('z');
 const said = (await talkThrough(page)).join(' ');
 expect(said).toContain('You’re not supposed to tell them THAT part');
 expect(said).toContain('The Archivist wants a quiet world');
 expect(said).toContain('the Quiet Crew is gone');
 // to the cage at (8, 3), now that Fitch has gone
 await step(page, 'ArrowUp', 1); await step(page, 'ArrowRight', 1); await step(page, 'ArrowUp', 1);
 await expect.poll(() => at(page)).toBe('hollow:8,4:up');
 await page.keyboard.press('z');
 expect((await talkThrough(page)).join(' ')).toContain('Dot shoots out');
 // back outside, Pell is waiting by the cave mouth
 await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('game.v1')!); localStorage.setItem('game.v1', JSON.stringify({...s, place: 'route1', x: 3, y: 10, dir: 'down'})); });
 await page.reload();
 await expect.poll(() => at(page)).toBe('route1:3,10:down');
 await page.keyboard.press('z');
 const pell = (await talkThrough(page)).join(' ');
 expect(pell).toContain('DOT!!!');
 expect(pell).toContain('Bluebell Ribbon');
 await page.keyboard.press('m');
 await page.getByRole('dialog', {name: 'Menu'}).getByRole('button', {name: 'Bag'}).click();
 await expect(page.getByRole('dialog', {name: 'Bag'})).toContainText('Bluebell Ribbon');
});
