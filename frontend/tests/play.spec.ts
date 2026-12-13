import {test, expect, Page} from '@playwright/test';
// Play mode (app/play.tsx, app/play-battle.tsx, handoff 81): the full-screen world and battles.
// The answers are the arena's recorded real API answers (fixtures/arena-api.json).
import units from './fixtures/units-4-11-api.json';
import bosses from './fixtures/bosses-api.json';
import recorded from './fixtures/arena-api.json';

const ME = {skin: 'bronze', hair: 'bun', hair_colour: 'teal', outfit: 'slate', item: 'wand', outfit_style: 'jacket', hat: 'goggles', eyes: 'violet'};
const UNIT1 = ['hello', 'variables', 'input', 'choices', 'adventure'];
type R = {right: {correct: boolean}; answer: number | null};
const RESULTS = recorded.results as unknown as Record<string, R & {right: object}>;

async function mock(page: Page, completed: string[], seen: string[] | null = ['town:0']) {
 // No wild encounter may cut into a test: the walk's dice always roll high.
 await page.addInitScript(() => { Math.random = () => 0.99; });
 if (seen) await page.addInitScript(s => { if (!localStorage.getItem('play.charted')) localStorage.setItem('play.charted', JSON.stringify(s)); }, seen);
 await page.route('**/api/**', async route => {
  const where = new URL(route.request().url()).pathname;
  let json: unknown = {};
  if (where === '/api/me') json = {id: 1, email: 'learner@example.com', role: 'student'};
  else if (where === '/api/catalog') json = units.catalog;
  else if (where === '/api/awards') json = {xp: completed.length * 100, completed, badges: []};
  else if (where === '/api/recommendation') json = null;
  else if (where === '/api/profile') json = {avatar: ME};
  else if (where === '/api/review') json = recorded.session;
  else if (where === '/api/review/answer') json = RESULTS[route.request().postDataJSON().card_id].right;
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
 const violations: string[] = [];
 page.on('pageerror', e => violations.push(e.message));
 return violations;
}
/** Clicks through whoever is talking (Moss, a scene, Corvane), waiting for them first when told to. */
async function dismissMoss(page: Page, wait = true) {
 const talk = page.locator('.play-talk');
 if (wait) await expect(talk).toBeVisible(); else await page.waitForTimeout(300);
 while (await talk.count()) await talk.getByRole('button').first().click();
}
/** Fast travel to a town, click through any scene that plays on arrival, and stand at its shrine prompt. */
async function travelTo(page: Page, town: RegExp) {
 await page.getByRole('button', {name: 'Map', exact: true}).click();
 await page.getByRole('button', {name: town}).click();
 const talk = page.locator('.play-talk'), prompt = page.locator('.play-prompt');
 // An arrival scene may start a frame or two later: keep clicking through until the shrine prompt stays.
 for (let i = 0; i < 100; i++) {
  if (await talk.count()) { await talk.getByRole('button').first().click().catch(() => {}); continue; }
  if (((await prompt.textContent({timeout: 100}).catch(() => '')) ?? '').includes('Enter')) { await page.waitForTimeout(120); if (!(await talk.count())) break; }
  await page.waitForTimeout(80);
 }
 await expect(prompt).toContainText('Enter');
}
const game = (page: Page) => page.getByRole('application', {name: /^Play mode/});

test('the world fills the screen, the avatar walks with the keys, and a shrine opens its region', async ({page}) => {
 const errors = await mock(page, UNIT1);
 await page.goto('/play/islands');
 // Moss says what has opened since last time: unit 1 is done, so Tallywater Shoals is charted.
 await expect(page.getByText(/Your work in Firstlight Village has opened the way to Tallywater Shoals/)).toBeVisible();
 await dismissMoss(page);
 const g = game(page);
 await expect(g).toBeFocused();
 const me = page.locator('.play-me');
 const before = await me.evaluate(el => el.style.transform);
 await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(400); await page.keyboard.up('ArrowLeft');
 await expect.poll(() => me.evaluate(el => el.style.transform)).not.toBe(before);
 // Back to the shrine with fast travel, then E opens it.
 await travelTo(page, /^1\. Firstlight Village/);
 await expect(page.getByRole('button', {name: /Enter Firstlight Village/})).toBeVisible();
 await page.keyboard.press('e');
 await expect(page.getByRole('dialog')).toContainText('Firstlight Village');
 await expect(page.getByRole('button', {name: 'Battle the Inkwisp'})).toBeVisible();
 expect(errors).toEqual([]);
});

test('towns further on are uncharted until the one before is started, and fast travel cannot reach them', async ({page}) => {
 await mock(page, UNIT1);
 await page.goto('/play/islands');
 await dismissMoss(page);
 await page.getByRole('button', {name: 'Map', exact: true}).click();
 await expect(page.getByRole('button', {name: /^2\. Tallywater Shoals/})).toBeEnabled();
 await expect(page.getByRole('button', {name: /^3\. \?\?\? \(not charted yet\)/})).toBeDisabled();
});

test('the first visit starts with Moss welcoming the learner and saying how to play', async ({page}) => {
 await mock(page, [], null);
 await page.goto('/play/islands');
 await expect(page.getByText(/Welcome to the archipelago! I'm Moss/)).toBeVisible();
 await page.getByRole('button', {name: "Let's go!"}).click();
 // Said once: a reload does not repeat it.
 await page.reload();
 await expect(game(page)).toBeVisible();
 await expect(page.getByText(/Welcome to the archipelago/)).toHaveCount(0);
});

test('a battle fills the screen, an attack asks its question inside the fight, and a right answer lands', async ({page}) => {
 await mock(page, [...UNIT1, 'py.lists', 'py.indexing', 'py.dicts']);
 await page.goto('/play/islands');
 await dismissMoss(page);
 await travelTo(page, /^4\. Hoardhollow Keep/);
 await page.keyboard.press('e');
 await page.getByRole('button', {name: 'Battle the Shelfmole'}).click();
 const fight = page.getByRole('dialog', {name: 'Battle: the Shelfmole'});
 await expect(fight).toContainText('The Shelfmole steps up to fight.');
 await fight.getByRole('button', {name: 'Fight!'}).click();
 await fight.getByRole('button', {name: /^Attack/}).click();
 const card = recorded.session.cards[0] as unknown as {id: string; prompt: string; options: string[]};
 await expect(fight.getByRole('heading', {name: card.prompt})).toBeVisible();
 await fight.getByRole('button', {name: card.options[RESULTS[card.id].answer!], exact: true}).click();
 await expect(fight.getByText(/^A hit!/)).toBeVisible();
 await expect(fight.getByLabel(/^Shelfmole: 80 of 100 health/)).toBeVisible();
 await fight.getByRole('button', {name: 'Continue'}).click();
 await fight.getByRole('button', {name: /^Run/}).click();
 await expect(fight).toHaveCount(0);
});

test('restoring a town plays its ending, then Corvane taunts the learner and Pip answers back, once', async ({page}) => {
 await mock(page, UNIT1);
 await page.goto('/play/islands');
 const talk = page.locator('.play-talk');
 await expect(talk).toBeVisible();
 const said: string[] = [];
 while (await talk.count()) { said.push((await talk.innerText()).replace(/\s+/g, ' ')); await talk.getByRole('button').first().click(); }
 const corvane = said.findIndex(t => t.startsWith('Corvane'));
 expect(corvane).toBeGreaterThan(0);
 expect(said[corvane]).toContain('Firstlight Village');
 expect(said[corvane + 1]).toMatch(/^Pip/);
 await page.reload();
 await expect(game(page)).toBeVisible();
 await page.waitForTimeout(300);
 await expect(talk).toHaveCount(0);
});

test('walking into a charted town for the first time plays its arrival scene', async ({page}) => {
 await mock(page, UNIT1, ['town:0', 'town:1', 'restored:0']);
 await page.goto('/play/islands');
 await page.getByRole('button', {name: 'Map', exact: true}).click();
 await page.getByRole('button', {name: /^2\. Tallywater Shoals/}).click();
 await expect(page.locator('.play-talk')).toBeVisible();
 await expect(page.locator('.play-talk')).toContainText(/Tallywater/);
});

test('people with a sidequest for you wear a "!", and Pip talks when you stand by them and press E', async ({page}) => {
 await mock(page, UNIT1, ['town:0', 'town:1', 'restored:0']);
 await page.goto('/play/islands');
 await expect(page.locator('.play-person .person-quest').first()).toBeAttached();
 await page.waitForTimeout(800);
 await expect(page.getByRole('button', {name: /Talk to Pip|Enter Firstlight Village/})).toBeVisible();
 await travelTo(page, /^1\. Firstlight Village/);
 await page.keyboard.press('e');
 await expect(page.getByRole('dialog')).toContainText('Face the Hushwarden');
});

test('a battle celebrates the bond: a right answer that takes Pip to Friendly announces Briarpip', async ({page}) => {
 await mock(page, [...UNIT1, 'py.lists', 'py.indexing', 'py.dicts'], ['town:0', 'town:1', 'town:2', 'town:3', 'town:4', 'restored:0']);
 await page.route('**/api/review', r => r.fulfill({contentType: 'application/json', body: JSON.stringify({...recorded.session, bonds: {pip: 18}})}));
 await page.route('**/api/review/answer', r => r.fulfill({contentType: 'application/json', body: JSON.stringify({correct: true, why: 'Yes.', back_in_days: 3, answer: 0, bond: {companion: 'pip', points: 20}, bonds: {pip: 20}})}));
 await page.goto('/play/islands');
 await travelTo(page, /^4\. Hoardhollow Keep/);
 await page.keyboard.press('e');
 await page.getByRole('button', {name: 'Battle the Shelfmole'}).click();
 const fight = page.getByRole('dialog', {name: 'Battle: the Shelfmole'});
 await fight.getByRole('button', {name: 'Fight!'}).click();
 await fight.getByRole('button', {name: /^Attack/}).click();
 await fight.locator('.pb-options .tile, .order-lines').first().waitFor();
 const tiles = fight.locator('.pb-options .tile');
 if (await tiles.count()) await tiles.first().click(); else await fight.getByRole('button', {name: 'Check the order'}).click();
 await expect(fight.getByText(/Pip is evolving into Briarpip!/)).toBeVisible();
});

test('coming back to play puts the learner where they left off', async ({page}) => {
 await mock(page, UNIT1, ['town:0', 'town:1', 'restored:0', 'visited:1']);
 await page.goto('/play/islands');
 await page.getByRole('button', {name: 'Map', exact: true}).click();
 await page.getByRole('button', {name: /^2\. Tallywater Shoals/}).click();
 await expect(page.locator('.hud-me strong')).toHaveText('Tallywater Shoals');
 await page.waitForTimeout(1500);
 await page.reload();
 await expect(page.locator('.hud-me strong')).toHaveText('Tallywater Shoals');
});

import path from 'path';
test.describe('axe', () => {
 test.use({bypassCSP: true});
 const AXE = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
 const audit = (page: Page) => page.evaluate(async () => {
  const axe = (window as unknown as {axe: {run: (c: Document, o: object) => Promise<{violations: {id: string; nodes: {target: string[]}[]}[]}>}}).axe;
  const result = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']}});
  return result.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`);
 });
 for (const size of [{name: 'desktop', width: 1280, height: 800}, {name: 'phone', width: 375, height: 812}]) {
  test(`the world, a shrine and a battle question, ${size.name}: no WCAG A or AA findings`, async ({page}) => {
   await page.setViewportSize(size);
   await mock(page, [...UNIT1, 'py.lists', 'py.indexing', 'py.dicts'], ['town:0', 'town:1', 'town:2', 'town:3', 'town:4', 'restored:0', 'visited:3']);
   await page.goto('/play/islands');
   await page.locator('.play-me').waitFor();
   await page.addScriptTag({path: AXE});
   expect(await audit(page)).toEqual([]);
 await travelTo(page, /^4\. Hoardhollow Keep/);
 await page.keyboard.press('e');
   expect(await audit(page)).toEqual([]);
   await page.getByRole('button', {name: 'Battle the Shelfmole'}).click();
   const fight = page.getByRole('dialog', {name: 'Battle: the Shelfmole'});
   await fight.getByRole('button', {name: 'Fight!'}).click();
   expect(await audit(page)).toEqual([]);
   await fight.getByRole('button', {name: /^Attack/}).click();
   expect(await audit(page)).toEqual([]);
  });
 }
});

test('the team screen opens inside the game: companions with their looks and bond, and the creatures freed', async ({page}) => {
 await mock(page, UNIT1, ['town:0', 'town:1', 'restored:0', 'visited:0']);
 await page.addInitScript(() => localStorage.setItem('arena.starter', 'wick'));
 await page.goto('/play/islands');
 await page.getByRole('button', {name: 'Team', exact: true}).click();
 const team = page.getByRole('dialog', {name: 'Your team'});
 await expect(team.getByText('Pip', {exact: true})).toBeVisible();
 await expect(team.getByText('Wick', {exact: true})).toBeVisible();
 await expect(team.getByText('Evolves into Briarpip at Friendly')).toBeVisible();
 await expect(team.getByRole('heading', {name: 'Creatures freed'})).toBeVisible();
 await team.getByRole('button', {name: 'Back to the world'}).click();
 await expect(team).toHaveCount(0);
});

test('a shrine opens its lesson inside the game, keys type into the lesson rather than walking, and Back returns to the same spot', async ({page}) => {
 await mock(page, UNIT1, ['town:0', 'town:1', 'restored:0', 'visited:1']);
 await page.route(/\/api\/(units\/[^/]+\/lessons|lessons|progress|checks\/.+)$/, r => {
  const where = new URL(r.request().url()).pathname, unit = /units\/([^/]+)\/lessons/.exec(where)?.[1], plan = /checks\/(.+)$/.exec(where)?.[1];
  const json = unit ? (units.units as Record<string, unknown>)[unit] ?? [] : plan ? (units.plans as Record<string, unknown>)[plan] ?? null : [];
  return r.fulfill({contentType: 'application/json', body: JSON.stringify(json)});
 });
 await page.goto('/play/islands');
 await travelTo(page, /^2\. Tallywater Shoals/);
 await page.keyboard.press('e');
 await page.getByRole('button', {name: /^Start the lesson:/}).click();
 const lesson = page.getByRole('dialog', {name: 'Lesson'});
 await expect(lesson.getByRole('heading', {level: 1})).toBeVisible();
 const before = await page.locator('.play-me').evaluate(el => el.style.transform);
 await page.keyboard.press('d'); await page.keyboard.press('ArrowRight');
 expect(await page.locator('.play-me').evaluate(el => el.style.transform)).toBe(before);
 await lesson.getByRole('button', {name: 'Back to the world'}).click();
 await expect(lesson).toHaveCount(0);
 await expect(page.locator('.hud-me strong')).toHaveText('Tallywater Shoals');
});

test('sound is off until the learner turns it on, and the choice is kept', async ({page}) => {
 // Count the audio contexts the page makes: none may exist while sound is off.
 await page.addInitScript(() => {
  const Real = window.AudioContext, w = window as unknown as {made: number};
  w.made = 0;
  window.AudioContext = class extends Real { constructor(o?: AudioContextOptions) { super(o); w.made++; } } as typeof AudioContext;
 });
 await mock(page, UNIT1);
 await page.goto('/play/islands');
 await dismissMoss(page);
 const toggle = page.getByRole('button', {name: /^Sound/});
 await expect(toggle).toHaveText('Sound off');
 await expect(toggle).toHaveAttribute('aria-pressed', 'false');
 await travelTo(page, /^1\. Firstlight Village/);
 expect(await page.evaluate(() => (window as unknown as {made: number}).made)).toBe(0);
 await toggle.click();
 await expect(toggle).toHaveText('Sound on');
 await expect(toggle).toHaveAttribute('aria-pressed', 'true');
 expect(await page.evaluate(() => (window as unknown as {made: number}).made)).toBe(1);
 await page.reload();
 await expect(page.getByRole('button', {name: /^Sound/})).toHaveText('Sound on');
 await page.getByRole('button', {name: /^Sound/}).click();
 await expect(page.getByRole('button', {name: /^Sound/})).toHaveText('Sound off');
});

test("a restored town's Hushwarden is fought inside the game, and the learner comes back to the same spot", async ({page}) => {
 await mock(page, UNIT1, ['town:0', 'town:1', 'restored:0']);
 await page.route('**/api/bosses/py.u01.boss', r => r.fulfill({contentType: 'application/json', body: JSON.stringify({...bosses.plan, state: 'ready'})}));
 await page.goto('/play/islands');
 await travelTo(page, /^1\. Firstlight Village/);
 await page.keyboard.press('e');
 await page.getByRole('button', {name: 'Face the Hushwarden'}).click();
 const fight = page.getByRole('dialog', {name: 'Boss fight'});
 await expect(fight.getByRole('heading', {name: bosses.plan.name})).toBeVisible();
 await expect(page).toHaveURL(/\/play\/islands$/);
 await fight.getByRole('button', {name: 'Back to the world'}).click();
 await expect(fight).toHaveCount(0);
 await expect(page.locator('.hud-me strong')).toHaveText('Firstlight Village');
});

test('Kit, the rival, challenges the learner in a town they have studied; beating her is said once and she moves on', async ({page}) => {
 await mock(page, UNIT1, ['town:0', 'town:1', 'restored:0']);
 // One question: one right answer wins the battle.
 const one = {...recorded.session, cards: recorded.session.cards.slice(0, 1)};
 await page.route('**/api/review?*', r => r.fulfill({contentType: 'application/json', body: JSON.stringify(one)}));
 await page.goto('/play/islands');
 await travelTo(page, /^1\. Firstlight Village/);
 const kit = page.locator('.play-person.rival');
 await expect(kit).toHaveCount(1);
 await expect(kit).toContainText('Kit');
 // Tap where she stands: the avatar walks over, and the prompt offers to talk.
 const box = (await kit.boundingBox())!;
 await page.mouse.click(box.x + box.width / 2, box.y + box.height - 4);
 await expect(page.getByRole('button', {name: /Talk to Kit/})).toBeVisible();
 await page.keyboard.press('e');
 const talk = page.locator('.play-talk');
 await expect(talk).toContainText('I’m Kit');
 await talk.getByRole('button', {name: "Let's go!"}).click();
 const fight = page.getByRole('dialog', {name: "Battle: Kit's Embi"});
 await expect(fight).toContainText('Kit sends out Embi!');
 await expect(fight.locator('.pb-rival')).toBeAttached();
 await fight.getByRole('button', {name: 'Fight!'}).click();
 await fight.getByRole('button', {name: /^Attack/}).click();
 const card = one.cards[0] as unknown as {id: string; options: string[]};
 await fight.getByRole('button', {name: card.options[RESULTS[card.id].answer!], exact: true}).click();
 await fight.getByRole('button', {name: 'Continue'}).click();
 await expect(fight.getByRole('heading', {name: 'You beat Kit!'})).toBeVisible();
 await fight.getByRole('button', {name: 'Back to the world'}).click();
 await expect(talk).toContainText('Beginner’s luck');
 await talk.getByRole('button').first().click();
 await expect(kit).toHaveCount(0);
 expect(await page.evaluate(() => localStorage.getItem('play.charted'))).toContain('rival:0');
});

test('with every town restored, the Quiet Archive holds the finale: the Hush, fought with questions from everywhere', async ({page}) => {
 const ALL = units.catalog.courses.find(c => c.id === 'py')!.units.flatMap(u => u.lessons.map(l => l.id));
 const seen = [...Array(13).keys()].flatMap(i => [`town:${i}`, `visited:${i}`, ...(i < 12 ? [`restored:${i}`, `rival:${i}`] : [])]);
 await mock(page, ALL, [...seen, 'course:cs']);
 const one = {...recorded.session, cards: recorded.session.cards.slice(0, 1)};
 let asked = '';
 await page.route(/\/api\/review(\?.*)?$/, r => { asked = new URL(r.request().url()).search; return r.fulfill({contentType: 'application/json', body: JSON.stringify(one)}); });
 await page.goto('/play/islands');
 await dismissMoss(page, false);
 await travelTo(page, /^The Quiet Archive/);
 await page.keyboard.press('e');
 await page.getByRole('button', {name: 'Face the Hush'}).click();
 const talk = page.locator('.play-talk');
 await expect(talk).toContainText('The sorted cards begin to glow');
 const said: string[] = [];
 while (await talk.count()) { said.push(await talk.locator('.talk-name').innerText()); await talk.getByRole('button').first().click(); }
 expect(said.map(s => s.split(/\s/)[0])).toEqual(['The', 'Corvane', 'Kit', 'Moss', 'Pip']);
 const fight = page.getByRole('dialog', {name: 'Battle: the Hush'});
 await expect(fight).toContainText('The Hush rises from the shuffled cards!');
 expect(asked).toBe('');   // every town's questions, not one unit's
 await fight.getByRole('button', {name: 'Fight!'}).click();
 await fight.getByRole('button', {name: /^Attack/}).click();
 const card = one.cards[0] as unknown as {id: string; options: string[]};
 await fight.getByRole('button', {name: card.options[RESULTS[card.id].answer!], exact: true}).click();
 await fight.getByRole('button', {name: 'Continue'}).click();
 await expect(fight.getByRole('heading', {name: 'You stilled the Hush!'})).toBeVisible();
 await fight.getByRole('button', {name: 'Back to the world'}).click();
 await expect(talk).toContainText('The last card settles into place');
 while (await talk.count()) await talk.getByRole('button').first().click();
 expect(await page.evaluate(() => localStorage.getItem('play.charted'))).toContain('finale');
 await page.keyboard.press('e');
 await expect(page.getByRole('button', {name: 'Face the Hush again, for practice'})).toBeVisible();
});
