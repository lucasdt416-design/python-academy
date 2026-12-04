import {test, expect, Page} from '@playwright/test';
import path from 'path';
// Unit bosses (app/boss-fight.tsx). The API answers come from backend/tests/test_bosses.py, which
// proves they are the real API's. A stand-in worker answers each case from a table, so the page's side
// is tested without loading Python; the backend tests run every phase's programs in real Python.
import recorded from './fixtures/bosses-api.json';

async function mockApi(page: Page, {role = 'student' as string | null, state = 'ready', missFirst = true, firstTry = recorded.plan.first_try as unknown} = {}) {
 const posted: {path: string; body: Record<string, unknown>}[] = [];
 let firstCheck = missFirst;
 await page.route('**/api/**', async route => {
  const req = route.request(), where = new URL(req.url()).pathname;
  let status = 200, json: unknown = {};
  if (where === '/api/me') ({status, json} = role ? {status: 200, json: {id: 1, email: 'learner@example.com', role}} : {status: 401, json: {detail: 'Sign in to continue'}});
  else if (where === '/api/awards') json = {xp: 500, completed: [], badges: []};
  else if (where === '/api/recommendation') json = {kind: 'caught_up', reason: '', course: null, unit: null, lesson: null, options: [], notes: [], rules_version: 2};
  else if (where === '/api/bosses') json = {bosses: recorded.list.bosses.map(b => ({...b, state: b.id === 'py.u03.boss' ? state : 'locked'}))};
  else if (where === '/api/bosses/py.u03.boss') json = {...recorded.plan, state, first_try: firstTry};
  else if (where === '/api/bosses/py.u03.boss/check') {
   const body = req.postDataJSON(); posted.push({path: where, body});
   json = body.phase_id === 'one-per-head' ? (firstCheck ? recorded.first_wrong : recorded.first_right) : recorded.second_right;
   if (body.phase_id === 'one-per-head') firstCheck = false;
  } else if (where === '/api/bosses/py.u03.boss/seal') { posted.push({path: where, body: req.postDataJSON()}); json = recorded.sealed; }
  await route.fulfill({status, contentType: 'application/json', body: JSON.stringify(json)});
 });
 return posted;
}

let outputs: string[] = [];
function fakeWorker() {
 return `self.onmessage = ({data}) => { const outs = ${JSON.stringify(outputs)}; self.postMessage({type: 'ready'});
  data.cases.forEach((c, i) => { self.postMessage({type: 'start', id: c.id}); self.postMessage({type: 'case', id: c.id, status: 'ok', output: outs[i] ?? ''}); });
  self.postMessage({type: 'done'}); };`;
}

test.beforeEach(async ({page}) => {
 await page.route('**/python-worker.js', route => route.fulfill({contentType: 'text/javascript', body: fakeWorker()}));
});

test('a missed first try says how the rematch for the companion opens', async ({page}) => {
 await mockApi(page, {firstTry: {passed: 4, total: 7, earned: false, rematch: {open: false, at: '2026-12-05T21:40+00:00', cards_right: 1, cards_needed: 3}}});
 await page.goto('/bosses?boss=py.u03.boss');
 await expect(page.locator('.boss-pet')).toContainText('Your first tries got 4 of 7 cases, and Spindle needs 90%');
 await expect(page.locator('.boss-pet')).toContainText('or sooner: answer 3 review cards from this unit right in the Practice Arena (1 of 3 so far).');
 await page.unrouteAll();
 await mockApi(page, {firstTry: {passed: 4, total: 7, earned: false, rematch: {open: true, at: '2026-12-05T21:40+00:00', cards_right: 3, cards_needed: 3}}});
 await page.reload();
 await expect(page.locator('.boss-pet')).toContainText('Your rematch is open');
});

test('a later boss fights in three waves', async ({page}) => {
 await mockApi(page);
 await page.goto('/bosses');
 await expect(page.locator('.boss-card').filter({hasText: 'The Cinder Glitch'})).toContainText('3 phases');
 await expect(page.locator('.boss-card').filter({hasText: 'The Endless Wheel'})).toContainText('2 phases');
 await expect(page.locator('.boss-card').filter({hasText: 'The Cinder Glitch'})).toContainText('Soot, Ember: not earned yet.');
});

test('the list shows one boss per unit, and the menu links to it for students', async ({page}) => {
 await mockApi(page);
 await page.goto('/bosses');
 await expect(page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name: 'Bosses'})).toHaveAttribute('href', '/bosses');
 await expect(page.getByRole('heading', {level: 1, name: 'Unit bosses'})).toBeVisible();
 await expect(page.locator('.boss-card')).toHaveCount(11);
 await expect(page.getByRole('link', {name: 'The Endless Wheel'})).toBeVisible();
});

test('the code is the attack: each printed line is a bolt, each passing case a hit, and the seal is claimed once', async ({page}) => {
 const posted = await mockApi(page);
 await page.goto('/bosses?boss=py.u03.boss');
 await expect(page.getByRole('heading', {level: 1, name: 'The Endless Wheel'})).toBeVisible();
 await expect(page.getByText(`${recorded.plan.hits} of ${recorded.plan.hits} hits left`)).toBeVisible();
 // A near miss: some cases hit, the rest miss, and the boss strikes back.
 outputs = recorded.outputs.first_wrong;
 await page.getByRole('button', {name: 'Attack with this code'}).click();
 await expect(page.locator('#boss-feedback')).toContainText(recorded.first_wrong.feedback);
 await expect(page.locator('.bolt')).toHaveCount(3);
 const hit = recorded.first_wrong.cases.filter(c => c.status === 'passed').length;
 await expect(page.getByText(`${recorded.plan.hits - hit} of ${recorded.plan.hits} hits left`)).toBeVisible();
 // The real loop clears the phase.
 outputs = recorded.outputs.first_right;
 await page.getByRole('button', {name: 'Attack with this code'}).click();
 await expect(page.locator('#boss-feedback')).toContainText('Phase cleared!');
 await page.getByRole('button', {name: 'Next phase'}).click();
 await expect(page.getByRole('heading', {name: 'Phase 2: Growing blows'})).toBeVisible();
 outputs = recorded.outputs.second_right;
 await page.getByRole('button', {name: 'Attack with this code'}).click();
 await expect(page.getByRole('heading', {name: 'The Endless Wheel is beaten'})).toBeVisible();
 await expect(page.getByText('You won the Seal of the Wheelwood.')).toBeVisible();
 // Every case right on the first try: the companion joins with the seal.
 await expect(page.getByText('Spindle joins you! 7 of 7 cases right on the first try.')).toBeVisible();
 await expect(page.getByRole('img', {name: 'Spindle, Grove', exact: true}).first()).toBeVisible();
 // The seal claim sends one program per phase, the ones that won, for the server to judge again.
 const seal = posted.find(p => p.path.endsWith('/seal'))!;
 expect((seal.body.phases as {phase_id: string}[]).map(p => p.phase_id)).toEqual(['one-per-head', 'growing-blows']);
});

test('signed out, the boss can be fought but no seal is claimed', async ({page}) => {
 const posted = await mockApi(page, {role: null, state: 'preview', missFirst: false});
 await page.goto('/bosses?boss=py.u03.boss');
 outputs = recorded.outputs.first_right;
 await page.getByRole('button', {name: 'Attack with this code'}).click();
 await page.getByRole('button', {name: 'Next phase'}).click();
 outputs = recorded.outputs.second_right;
 await page.getByRole('button', {name: 'Attack with this code'}).click();
 await expect(page.getByText('Sign in as a learner to win the Seal of the Wheelwood.')).toBeVisible();
 await expect(page.getByText(/Spindle joins a learner who beats The Endless Wheel with 90% of the cases right on each phase's first try/)).toBeVisible();
 expect(posted.some(p => p.path.endsWith('/seal'))).toBe(false);
});

test.describe('axe', () => {
 test.use({bypassCSP: true});
 const AXE = path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
 for (const size of [{name: 'desktop', width: 1280, height: 900}, {name: 'phone', width: 375, height: 812}]) {
  for (const where of ['/bosses', '/bosses?boss=py.u03.boss']) {
   test(`${where} after a miss, ${size.name}: no WCAG A or AA findings, no sideways scroll`, async ({page}) => {
    await page.setViewportSize(size);
    await mockApi(page);
    await page.goto(where);
    if (where.includes('boss=')) {
     outputs = recorded.outputs.first_wrong;
     await page.getByRole('button', {name: 'Attack with this code'}).click();
     await expect(page.locator('#boss-feedback')).toContainText(recorded.first_wrong.feedback);
    } else await expect(page.locator('.boss-card')).toHaveCount(11);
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
 }
});
