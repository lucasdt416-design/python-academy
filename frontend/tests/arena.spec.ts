import {test, expect, Page} from '@playwright/test';
import path from 'path';
// The Practice Arena (app/arena.tsx) and "A likely cause" (app/adventure.tsx, /api/insights). The arena
// answers come from backend/tests/test_review.py, which proves they are the real API's.
import recorded from './fixtures/arena-api.json';
import units from './fixtures/units-4-11-api.json';
import goals from '../../backend/tests/fixtures/goals_v1.json';

type Result = {correct: boolean; why: string; back_in_days: number; answer?: number; lines?: string[]};
const RESULTS = recorded.results as unknown as Record<string, {right: Result; wrong: Result; answer: number | null; lines: string[] | null}>;

async function mockApi(page: Page, {role = 'student' as string | null, session = recorded.session as unknown, insights = [] as unknown[], starter = 'wick' as string | null} = {}) {
 if (starter) await page.addInitScript(id => localStorage.setItem('arena.starter', id), starter);
 const posted: {path: string; body: Record<string, unknown>}[] = [];
 // Bond points as the server would count them (backend/tests/test_review.py proves the real counting).
 const bonds: Record<string, number> = {...((session as {bonds?: Record<string, number>}).bonds ?? {})};
 await page.route('**/api/**', async route => {
  const req = route.request(), where = new URL(req.url()).pathname;
  let status = 200, json: unknown = {};
  const unit = /^\/api\/units\/([^/]+)\/lessons$/.exec(where)?.[1], plan = /^\/api\/checks\/(.+)$/.exec(where)?.[1];
  if (where === '/api/me') ({status, json} = role ? {status: 200, json: {id: 1, email: 'learner@example.com', role}} : {status: 401, json: {detail: 'Sign in to continue'}});
  else if (where === '/api/catalog') json = units.catalog;
  else if (where === '/api/goals') json = goals;
  else if (where === '/api/goal') json = {goal: 'scratch', chosen: true, asked: true};
  else if (where === '/api/awards') json = {xp: 300, completed: [], badges: []};
  else if (where === '/api/progress' || where === '/api/history' || where === '/api/family') json = [];
  else if (where === '/api/recommendation') json = {kind: 'continue', reason: "You're partway through Python Foundations.", course: 'py', unit: 'py.u04', lesson: 'py.sets', options: [], notes: [], rules_version: 2};
  else if (unit) json = (units.units as Record<string, unknown>)[unit];
  else if (plan) json = (units.plans as Record<string, unknown>)[plan];
  else if (where === '/api/review') json = session;
  else if (where === '/api/review/answer') {
   const body = req.postDataJSON(); posted.push({path: where, body});
   const r = RESULTS[body.card_id];
   const right = r.lines ? JSON.stringify(body.lines) === JSON.stringify(r.lines) : body.choice === r.answer;
   json = right ? r.right : r.wrong;
   if (body.companion) {
    // In front: 2 points; the rest of the team (Pip and Wick here, as nothing is tamed): 1.
    const team = [body.companion, ...['pip', 'wick'].filter(c => c !== body.companion)];
    if (right) team.forEach(c => { bonds[c] = (bonds[c] ?? 0) + (c === body.companion ? 2 : 1); });
    json = {...(json as object), bond: {companion: body.companion, points: bonds[body.companion]}, bonds: Object.fromEntries(team.map(c => [c, bonds[c] ?? 0]))};
   }
  } else if (where === '/api/insights') { posted.push({path: where, body: req.postDataJSON()}); json = {insights}; }
  else if (where === '/api/check') json = {passed: false, result: 'needs_work', feedback: 'For three items, line 1 should be "3".', rule: 'py.lists.case.three', assessment: 'browser_tests', cases: [], failed: {reason: 'wrong_output'}};
  await route.fulfill({status, contentType: 'application/json', body: JSON.stringify(json)});
 });
 return posted;
}
const violations = new WeakMap<Page, string[]>();
test.beforeEach(async ({page}) => {
 const found: string[] = []; violations.set(page, found);
 page.on('pageerror', e => found.push(`page error: ${e.message}`));
 await page.exposeFunction('reportCspViolation', (v: string) => found.push(v));
 await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => (window as unknown as {reportCspViolation: (v: string) => void}).reportCspViolation(`${e.effectiveDirective} blocked ${e.blockedURI || 'inline'}`)));
});
test.afterEach(async ({page}) => { expect(violations.get(page)).toEqual([]); });

const cards = recorded.session.cards;
const card = (page: Page) => page.getByRole('article');
const option = (i: number, n: number) => (cards[i] as unknown as {options: string[]}).options[n];
const KINDS: Record<string, string> = {predict: 'Predict', trace: 'Trace', order: 'Arrange the lines', bug: 'Spot the bug', fill: 'Fill the blank'};
const moves = (page: Page) => page.getByRole('group', {name: 'Choose your move'});
async function strike(page: Page) { await moves(page).getByRole('button', {name: /^Strike/}).click(); }
async function answerRight(page: Page, i: number) {
 await strike(page);
 await card(page).getByRole('button', {name: option(i, RESULTS[cards[i].id].answer!), exact: true}).click();
}

test('a whole session: every right answer lands a hit, and the creature is tamed', async ({page}) => {
 const posted = await mockApi(page);
 await page.goto('/');
 await page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name: 'Practice'}).click();
 await expect(page.getByRole('heading', {level: 1, name: 'Tame the Shelfmole'})).toBeVisible();
 for (let i = 0; i < cards.length; i++) {
  await strike(page);
  await expect(card(page).getByText(`Strike · ${KINDS[cards[i].kind]} · ${i + 1} of 5`)).toBeVisible();
  await card(page).getByRole('button', {name: option(i, RESULTS[cards[i].id].answer!), exact: true}).click();
  await expect(page.getByRole('status').filter({hasText: 'A hit!'})).toContainText(RESULTS[cards[i].id].right.why);
  await expect(page.getByRole('progressbar', {name: `Shelfmole: ${(cards.length - i - 1) * 20} of ${cards.length * 20} health`})).toBeVisible();
  await page.getByRole('button', {name: i === cards.length - 1 ? 'Finish' : 'Next turn'}).click();
 }
 await expect(page.getByRole('heading', {name: 'You tamed the Shelfmole!'})).toBeVisible();
 await expect(page.getByRole('status').filter({hasText: 'down before it can move'})).toBeVisible();
 await expect(page.getByRole('img', {name: 'The Shelfmole, tamed'})).toBeVisible();
 // Only the card id and the choice are sent; answers come back from the server.
 expect(posted.map(p => Object.keys(p.body).sort())).toEqual(Array(5).fill(['card_id', 'choice', 'companion', 'team']));
 expect(posted.map(p => p.body.companion)).toEqual(Array(5).fill('pip'));
});

test('a wrong answer explains why, comes back once at the end, and can still win the round', async ({page}) => {
 const posted = await mockApi(page);
 await page.goto('/practice');
 const first = RESULTS[cards[0].id];
 await strike(page);
 await card(page).getByRole('button', {name: option(0, (first.answer! + 1) % 3), exact: true}).click();
 await expect(page.getByRole('status').filter({hasText: 'Not this time.'})).toContainText(first.wrong.why);
 await expect(card(page).locator('.tile.right')).toHaveCount(1);
 await expect(page.getByRole('status').filter({hasText: 'strike misses'})).toBeVisible();
 await page.getByRole('button', {name: 'Next turn'}).click();
 for (let i = 1; i < cards.length; i++) { await answerRight(page, i); await page.getByRole('button', {name: 'Next turn'}).click(); }
 await strike(page);
 await expect(card(page).getByText('second try')).toBeVisible();
 await card(page).getByRole('button', {name: option(0, first.answer!), exact: true}).click();
 await page.getByRole('button', {name: 'Finish'}).click();
 await expect(page.getByRole('heading', {name: 'You tamed the Shelfmole!'})).toBeVisible();
 // The second try is checked on the page: the schedule keeps the first answer.
 expect(posted.filter(p => p.body.card_id === cards[0].id)).toHaveLength(1);
});

test('an arrange-the-lines card is solved with the move buttons, from the keyboard', async ({page}) => {
 const order = recorded.order_card;
 await mockApi(page, {session: {...recorded.session, cards: [order]}});
 await page.goto('/practice');
 await strike(page);
 await expect(card(page).getByText('Arrange the lines')).toBeVisible();
 const want = RESULTS[order.id].lines!;
 // Bubble the lines into the right order using only the buttons.
 for (let target = 0; target < want.length; target++) {
  const now = await card(page).locator('.order-lines code').allTextContents();
  for (let at = now.indexOf(want[target]); at > target; at--) {
   await card(page).getByRole('button', {name: `Move up: ${want[target].trim()}`}).focus();
   await page.keyboard.press('Enter');
  }
 }
 await card(page).getByRole('button', {name: 'Check the order'}).click();
 await expect(page.getByRole('status').filter({hasText: 'A hit!'})).toBeVisible();
});

test('the battle: the next move is shown, Ward needs no question, and two hits in a row ready Thorn Halo', async ({page}) => {
 const posted = await mockApi(page);
 await page.goto('/practice');
 const intent = page.getByLabel('Next move of the Shelfmole'), story = page.locator('.battle-story');
 const pip = (hp: number) => page.getByRole('progressbar', {name: `Pip: ${hp} of 100 health`});
 // The Shelfmole (py.u04) fights to the rhythm rest, Drawer Slam (its Shatter), heavy.
 await expect(intent).toContainText('Catching its breath');
 const signature = moves(page).getByRole('button', {name: /^Thorn Halo/});
 await expect(signature).toBeDisabled();
 await answerRight(page, 0);
 await expect(story).toHaveText('Pip lands a hit: 20 damage. The Shelfmole catches its breath.');
 await page.getByRole('button', {name: 'Next turn'}).click();
 await expect(intent).toContainText('Drawer Slam');
 await expect(intent).toContainText('Breaks any halo or veil');
 await answerRight(page, 1);
 await expect(story).toHaveText('Pip lands a hit: 20 damage. The Shelfmole’s Drawer Slam: 10 taken.');
 await expect(pip(90)).toBeVisible();
 await page.getByRole('button', {name: 'Next turn'}).click();
 // A heavy blow is next: ward. No question is asked and nothing is sent.
 await expect(intent).toContainText('Heavy blow');
 await moves(page).getByRole('button', {name: /^Ward/}).click();
 await expect(story).toHaveText('Pip wards. The Shelfmole’s heavy blow: 19 blocked, 6 taken.');
 await expect(pip(84)).toBeVisible();
 await expect(card(page)).toHaveCount(0);
 expect(posted).toHaveLength(2);
 // Two right answers in a row (a ward does not break the run): Thorn Halo is ready.
 await signature.click();
 await card(page).getByRole('button', {name: option(2, RESULTS[cards[2].id].answer!), exact: true}).click();
 await expect(story).toHaveText('Thorn Halo lands: 20 damage. A halo blocks the next attack. The Shelfmole catches its breath.');
 await page.getByRole('button', {name: 'Next turn'}).click();
 await expect(signature).toBeDisabled();
 await answerRight(page, 3);
 // Drawer Slam is a Shatter: it breaks the halo instead of being blocked by it.
 await expect(story).toHaveText('Pip lands a hit: 20 damage. The Shelfmole’s Drawer Slam shatters the guard: 10 taken.');
 await expect(pip(74)).toBeVisible();
});

test('swapping: Wick is Ember, strong against the Grove Shelfmole, and steps in for the next blow', async ({page}) => {
 await mockApi(page);
 await page.goto('/practice');
 const team = page.getByRole('group', {name: 'Your team'}), story = page.locator('.battle-story');
 await expect(team.getByText('✷ Ember · 95 / 95 HP · strong here')).toBeVisible();
 await team.getByRole('button', {name: 'Swap to Wick'}).click();
 await expect(story).toHaveText('Pip steps back and Wick steps in. The Shelfmole catches its breath.');
 await expect(page.getByRole('img', {name: /^Wick, a walking clay kiln/})).toBeVisible();
 await expect(page.getByLabel('Next move of the Shelfmole')).toContainText('Wick is strong here');
 // A strong matchup: one right answer fills the charge, and the Drawer Slam lands softer (10 becomes 8).
 await answerRight(page, 0);
 await expect(story).toHaveText('Wick lands a hit: 20 damage. It’s strong against the Shelfmole: extra charge. The Shelfmole’s Drawer Slam: 8 taken.');
 await page.getByRole('button', {name: 'Next turn'}).click();
 await expect(moves(page).getByRole('button', {name: /^Kiln Veil/})).toBeEnabled();
});

// A stand-in for public/python-worker.js that answers each case from a table, so the page's side of
// Spellcraft is tested without loading Python. The real worker runs these spells in spellcraft.spec.ts.
function fakeWorker(outputs: string[]) {
 return `self.onmessage = ({data}) => { const outs = ${JSON.stringify(outputs)}; self.postMessage({type: 'ready'});
  data.cases.forEach((c, i) => { self.postMessage({type: 'start', id: c.id}); self.postMessage({type: 'case', id: c.id, status: 'ok', output: outs[i] ?? ''}); });
  self.postMessage({type: 'done'}); };`;
}

test('Spellcraft: a spell that does not pass costs no turn and says which case is off; one that passes takes hold with its own effect', async ({page}) => {
 const posted = await mockApi(page);
 let outputs = ['3', '2', '0'];
 await page.route('**/python-worker.js', route => route.fulfill({contentType: 'text/javascript', body: fakeWorker(outputs)}));
 // The spell is one of the unit's own, varied by the day: on an even day the Shelfmole's (unit 4) is Mirror mist.
 await page.clock.setFixedTime(new Date('2026-12-02T12:00:00Z'));
 await page.goto('/practice');
 await expect(moves(page).getByRole('button', {name: /^Spellcraft: Mirror mist/})).toContainText('Mist: The next 3 attacks are halved');
 await moves(page).getByRole('button', {name: /^Spellcraft/}).click();
 const spell = page.getByRole('article', {name: 'Mirror mist'});
 await expect(spell).toContainText('It is cast when it passes: 4 runes: fire, leaf, fire, tide; 2 runes: leaf, leaf; no runes.');
 await spell.getByLabel('Your spell, in Python').fill('count = int(input())\nprint(len(set(input() for _ in range(count))))');
 await spell.getByRole('button', {name: 'Cast the spell'}).click();
 await expect(spell.getByRole('status')).toContainText('Not yet. No turn was spent.');
 await expect(spell.getByRole('status')).toContainText('Printed 2, but the spell needs 1.');
 await expect(page.locator('.battle-story')).toHaveText('The Shelfmole steps into the ring.');
 outputs = ['3', '1', '0'];
 await spell.getByRole('button', {name: 'Cast the spell'}).click();
 await expect(page.locator('.battle-story')).toHaveText('The spell takes hold: a mist will halve the next attacks, and the charge is full. The Shelfmole catches its breath.');
 await expect(page.getByText('Guarded by a veil (3 left)')).toBeVisible();
 // The spellbook shows the Shelfmole's spells as learned.
 await expect(page.getByRole('region', {name: 'Your spellbook'}).getByText('Mirror mist')).toBeVisible();
 await expect(moves(page).getByRole('button', {name: /^Spellcraft/})).toBeDisabled();
 await expect(moves(page).getByRole('button', {name: /^Thorn Halo/})).toBeEnabled();
 // Nothing about a spell goes to the API.
 expect(posted).toEqual([]);
});

test('before the first battle, the learner picks a starter; it joins Pip and is kept', async ({page}) => {
 await mockApi(page, {starter: null});
 await page.goto('/practice');
 await expect(page.getByRole('heading', {level: 1, name: 'Choose your starter'})).toBeVisible();
 await expect(page.getByRole('button', {name: /^Choose /})).toHaveCount(3);
 await page.getByRole('button', {name: 'Choose Nori'}).click();
 await expect(page.getByRole('heading', {level: 1, name: 'Tame the Shelfmole'})).toBeVisible();
 await expect(page.getByRole('group', {name: 'Your team'}).getByText('Nori', {exact: true})).toBeVisible();
 await expect(page.getByRole('group', {name: 'Your team'}).getByText('Wick', {exact: true})).toHaveCount(0);
 await page.reload();
 await expect(page.getByRole('heading', {level: 1, name: 'Tame the Shelfmole'})).toBeVisible();
 expect(await page.evaluate(() => localStorage.getItem('arena.starter'))).toBe('nori');
});

test('bond: a right answer grows the bond of the companion in front, and a new level is announced', async ({page}) => {
 await mockApi(page, {session: {...recorded.session, bonds: {pip: 4, wick: 0, nori: 0, quill: 0}}});
 await page.goto('/practice');
 await expect(page.getByRole('progressbar', {name: "Pip's bond: New friend, 4 of 6 to Curious"})).toBeVisible();
 await answerRight(page, 0);
 await expect(page.getByText("Pip's bond grew. Pip is now Curious! New from the next battle: Steady.")).toBeVisible();
 await expect(page.getByRole('progressbar', {name: "Pip's bond: Curious, 0 of 14 to Friendly"})).toBeVisible();
 // Wick was behind Pip, so its bond grew by half.
 await expect(page.getByRole('progressbar', {name: "Wick's bond: New friend, 1 of 6 to Curious"})).toBeVisible();
 await page.getByRole('button', {name: 'Next turn'}).click();
 await answerRight(page, 1);
 await expect(page.locator('.bond-grew').filter({hasText: /Pip's bond grew\. The rest of the team grew a little too\.$/})).toBeVisible();
 await expect(page.getByRole('progressbar', {name: "Pip's bond: Curious, 2 of 14 to Friendly"})).toBeVisible();
});

test("bond: hearts show each companion's level in battle, and the levels and perks are explained", async ({page}) => {
 await mockApi(page, {session: {...recorded.session, bonds: {pip: 20, wick: 72, nori: 0, quill: 0}}});
 await page.goto('/practice');
 await expect(page.locator('.pip-side').getByText('Bond: Friendly')).toBeAttached();
 const team = page.getByRole('group', {name: 'Your team'});
 await expect(team.getByText('Bond: Bonded')).toBeAttached();
 await expect(page.getByRole('progressbar', {name: "Wick's bond: Bonded, the highest level"})).toBeVisible();
 await expect(page.getByText('Steady · Tough it out', {exact: true})).toBeVisible();
 await page.getByText('What bond does').click();
 await expect(page.getByText('Once a battle, holds on with 1 HP after a hit that would knock it out.')).toBeVisible();
});

test('before any lesson is finished, the arena says how to unlock it', async ({page}) => {
 await mockApi(page, {session: {...recorded.session, cards: [], unlocked: false, creature: null}});
 await page.goto('/practice');
 await expect(page.getByText("Finish a lesson's challenge, and questions about it will appear here")).toBeVisible();
 await expect(page.getByRole('heading', {name: 'Your collection'})).toBeVisible();
 await expect(page.getByText('Not met yet')).toHaveCount(14);
 await expect(page.getByRole('heading', {name: 'Your companions'})).toBeVisible();
});

test('signed out, the arena asks you to sign in; parents see no Practice link', async ({page}) => {
 await mockApi(page, {role: null});
 await page.goto('/practice');
 await expect(page.getByRole('link', {name: 'Sign in with Google'})).toBeVisible();
 await page.unrouteAll();
 await mockApi(page, {role: 'parent'});
 await page.goto('/');
 await expect(page.getByRole('link', {name: 'Practice'})).toHaveCount(0);
});

// A likely cause

test('after a check does not pass, a likely cause is offered with its line, and never as a verdict', async ({page}) => {
 const insight = {id: 'reset-in-loop', line: 3, text: '`pack` starts again on line 3, inside the loop, so it forgets every earlier turn. Give it its starting value once, above the loop.'};
 const posted = await mockApi(page, {role: null, insights: [insight]});
 await page.goto('/preview?lesson=py.lists&card=5');
 const code = 'count = int(input())\nfor n in range(count):\n    pack = []\n    pack.append(input())\nwanted = input()\nprint(len(pack))\nprint(wanted in pack)\nprint(pack)';
 await page.getByLabel('Your Python code').fill(code);
 await page.getByRole('button', {name: 'Run & check challenge'}).click();
 const cause = page.getByRole('region', {name: 'A likely cause'});
 await expect(cause).toContainText('starts again on line 3', {timeout: 45000});
 await expect(cause).toContainText('It may be wrong; the check decides.');
 await cause.getByRole('button', {name: 'Go to line 3'}).click();
 await expect(page.getByLabel('Your Python code')).toBeFocused();
 expect(posted.find(p => p.path === '/api/insights')?.body).toEqual({lesson_id: 'py.lists', code});
 // Editing clears it, like the result it belongs to.
 await page.getByLabel('Your Python code').press('End');
 await page.getByRole('button', {name: 'Reset code'}).click();
 await expect(cause).toHaveCount(0);
});

test.describe('axe', () => {
 test.use({bypassCSP: true});
 const AXE = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
 for (const size of [{name: 'desktop', width: 1280, height: 900}, {name: 'phone', width: 375, height: 812}]) {
  test(`arena with a card answered, ${size.name}: no WCAG A or AA findings, no sideways scroll`, async ({page}) => {
   await page.setViewportSize(size);
   await mockApi(page);
   await page.goto('/practice');
   await answerRight(page, 0);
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

test('evolution: at Friendly, Pip takes its second look, Briarpip, and every battle number stays the same', async ({page}) => {
 await mockApi(page, {session: {...recorded.session, bonds: {pip: 18, wick: 0, nori: 0, quill: 0}}});
 await page.goto('/practice');
 await expect(page.getByText('Evolves into Briarpip at Friendly').first()).toBeVisible();
 await answerRight(page, 0);
 await expect(page.getByText('Pip is evolving into Briarpip!')).toBeVisible();
 await expect(page.getByText('Health and moves stay the same.')).toBeVisible();
 await expect(page.locator('.evolve-card img.to')).toHaveAttribute('src', '/battle/evo/pip-2.svg');
 // The battle in progress keeps Pip's first look; the collection shows the new one.
 await expect(page.locator('.collection.companions li.has img').first()).toHaveAttribute('src', '/battle/evo/pip-2.svg');
});

test('a fill-the-blank card marks the gap in the code, and a right piece lands a hit', async ({page}) => {
 const fill = {id: 'py.lists.review.fill', lesson: 'py.lists', kind: 'fill', prompt: 'Fill the blank so it prints the last item: lantern', code: 'bag = ["map", "key", "lantern"]\nprint(bag[____])', options: ['-1', '3', '1']};
 await mockApi(page, {session: {...recorded.session, cards: [fill]}});
 await page.route('**/api/review/answer', r => r.fulfill({contentType: 'application/json', body: JSON.stringify({correct: true, why: 'Index -1 counts from the end.', back_in_days: 1, answer: 0})}));
 await page.goto('/practice');
 await strike(page);
 await expect(card(page).getByText('Strike · Fill the blank · 1 of 1')).toBeVisible();
 await expect(card(page).locator('mark.code-blank')).toHaveText('____');
 await card(page).getByRole('button', {name: '-1', exact: true}).click();
 await expect(page.getByText('A hit! Index -1 counts from the end.')).toBeVisible();
});
