import fs from 'node:fs';
import path from 'node:path';
import {test, expect, Page} from '@playwright/test';
import lessons from '../../backend/tests/fixtures/legacy_lessons_v1.json';
import catalog from '../../backend/tests/fixtures/catalog_v1.json';
import api from './fixtures/lesson-units-api.json';
import {LESSON_BEATS, REGIONS, SPEAKERS} from '../app/story';

/* The story (docs/plan/story.md): every released Python unit has a region with an opening and a closing
 * scene, every released lesson has a line of story, and on the page the story can always be skipped. */

const content = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'content', 'catalog.json'), 'utf8'));
const python = content.courses.find((c: {id: string}) => c.id === 'py');
const released: {id: string; lessons: string[]}[] = python.units.filter((u: {status: string}) => u.status === 'released');
const MAX_LINE = 220;

test('every released Python unit has a region, and every released lesson a line of story', () => {
 for (const unit of released) {
  const region = REGIONS[unit.id];
  expect(region, unit.id).toBeTruthy();
  expect(region.intro.length, unit.id).toBeGreaterThanOrEqual(3);
  expect(region.outro.length, unit.id).toBeGreaterThanOrEqual(2);
  for (const lesson of unit.lessons) expect(LESSON_BEATS[lesson], lesson).toBeTruthy();
 }
 // No line of story for a lesson that does not exist, so a renamed lesson is noticed.
 const known = new Set(released.flatMap(u => u.lessons));
 expect(Object.keys(LESSON_BEATS).filter(id => !known.has(id))).toEqual([]);
});

test('every line is short, has a known speaker, and the speech is never empty', () => {
 for (const [unit, region] of Object.entries(REGIONS)) {
  expect(SPEAKERS[region.guide], unit).toBeTruthy();
  for (const line of [...region.intro, ...region.outro]) {
   expect(SPEAKERS[line.who], `${unit}: ${line.text}`).toBeTruthy();
   expect(line.text.trim().length).toBeGreaterThan(0);
   expect(line.text.length, `${unit}: ${line.text}`).toBeLessThanOrEqual(MAX_LINE);
  }
  for (const text of [region.trouble, region.arena.hushed, region.arena.woken]) expect(text.length, unit).toBeLessThanOrEqual(MAX_LINE);
 }
 for (const [lesson, beat] of Object.entries(LESSON_BEATS)) expect(beat.length, lesson).toBeLessThanOrEqual(MAX_LINE);
});

async function mockApi(page: Page) {
 await page.route('**/api/**', async route => {
  const p = new URL(route.request().url()).pathname;
  const body = p === '/api/lessons' ? lessons : p === '/api/catalog' ? catalog : p === '/api/units/py.u01/lessons' ? api.units['py.u01'] : {};
  await route.fulfill({contentType: 'application/json', body: JSON.stringify(body)});
 });
}
const INTRO = REGIONS['py.u01'].intro.length;
const scene = (page: Page) => page.locator('.story-scene');

test('the opening scene plays once on the first lesson, can be skipped, and is one click away after', async ({page}) => {
 await mockApi(page);
 await page.goto('/preview?lesson=hello&card=1');
 await expect(page.getByText('Card 1 of 5')).toBeVisible();
 // It opens by itself, without taking focus from the page.
 await expect(scene(page).getByText(`1 / ${INTRO}`)).toBeVisible();
 await expect(scene(page)).toContainText('The islands used to be one land.');
 await scene(page).getByRole('button', {name: 'Next', exact: true}).click();
 await expect(scene(page)).toContainText('Moss');
 await expect(scene(page)).toContainText('Village inventor');
 await expect(scene(page).getByText(`2 / ${INTRO}`)).toBeVisible();
 await scene(page).getByRole('button', {name: 'Back', exact: true}).click();
 await expect(scene(page).getByText(`1 / ${INTRO}`)).toBeVisible();
 await scene(page).getByRole('button', {name: 'Skip the story'}).click();
 await expect(scene(page)).toHaveCount(0);
 const strip = page.getByRole('complementary', {name: 'Story'});
 await expect(strip).toContainText('Firstlight Village');
 await expect(strip).toContainText(LESSON_BEATS.hello);
 // The lesson itself is untouched below it.
 await expect(page.getByRole('heading', {level: 1, name: 'Open the story'})).toBeVisible();

 // Seen once: it does not open by itself again, but Replay brings it back with focus on Next.
 await page.reload();
 await expect(page.getByText('Card 1 of 5')).toBeVisible();
 await expect(strip).toBeVisible();
 await expect(scene(page)).toHaveCount(0);
 await strip.getByRole('button', {name: 'Replay the scene'}).click();
 await expect(scene(page).getByRole('button', {name: 'Next', exact: true})).toBeFocused();
 for (let i = 1; i < INTRO; i++) await scene(page).getByRole('button', {name: 'Next', exact: true}).click();
 await scene(page).getByRole('button', {name: 'Done'}).click();
 await expect(scene(page)).toHaveCount(0);
});

test('later lessons show their line of story without the scene, and only on the first card', async ({page}) => {
 await mockApi(page);
 await page.goto('/preview?lesson=variables&card=1');
 await expect(page.getByText('Card 1 of 5')).toBeVisible();
 await expect(page.getByRole('complementary', {name: 'Story'})).toContainText(LESSON_BEATS.variables);
 await expect(scene(page)).toHaveCount(0);
 await page.goto('/preview?lesson=variables&card=2');
 await expect(page.getByText('Card 2 of 5')).toBeVisible();
 await expect(page.getByRole('complementary', {name: 'Story'})).toHaveCount(0);
});

test('companions talk, each only from the unit that introduces them', () => {
 const first: Record<string, number> = {pip: 1, wick: 1, nori: 4, quill: 5};
 const spoken = new Set<string>();
 for (const [unit, region] of Object.entries(REGIONS)) {
  const n = Number(unit.slice(-2));
  for (const line of [...region.intro, ...region.outro]) {
   if (!(line.who in first)) continue;
   spoken.add(line.who);
   expect(n, `${line.who} speaks in ${unit}`).toBeGreaterThanOrEqual(first[line.who]);
   expect(line.text.startsWith('*'), `${unit}: ${line.text}`).toBe(false);
  }
 }
 expect([...spoken].sort()).toEqual(['nori', 'pip', 'quill', 'wick']);
});
