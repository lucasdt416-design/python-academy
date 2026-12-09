import {test, expect} from '@playwright/test';
// The pixel sprites (art/sprites/*.txt, rules in art/STYLE.md), checked as files: no page, no server.
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {loadSprites, readPalette, spriteSvg, secondFrame} from '../art/build-sprites.mjs';
import {COMPANIONS} from '../app/battle-rules';
import {CREATURES} from '../app/creatures';

const PUBLIC = join(__dirname, '..', 'public');
const sprites = loadSprites(), palette = readPalette();
const byOut = new Map(sprites.map(s => [s.meta.out, s]));

test('every sprite is a square grid (48 for companions, 32 for creatures, 24 for boss pets) in the shared palette, with a tight set of colours', () => {
 expect(sprites.length).toBeGreaterThanOrEqual(32);
 for (const s of sprites) {
  expect([24, 32, 48], s.file).toContain(s.size);
  if (s.size === 24) expect(s.meta.out, s.file).toMatch(/^battle\/pets\//);
  if (s.size === 32) expect(s.meta.out, s.file).toMatch(/^battle\/creatures\//);
  if (s.size === 48) expect(s.meta.out, s.file).toMatch(/^battle\/[a-z]+\.svg$/);
  const used = new Set(s.grid.join('').replace(/\./g, ''));
  for (const c of used) expect(palette[c], `${s.file} uses "${c}"`).toBeTruthy();
  // A tight palette per sprite keeps them reading as one set: at most 18 of the palette's colours.
  expect(used.size, s.file).toBeLessThanOrEqual(18);
  // A margin for the outline the builder adds.
  expect(s.grid[0].length === s.size && /^\.+$/.test(s.grid[s.size - 1]), `${s.file} bottom row must be empty`).toBe(true);
 }
});

test('every sprite has a two-frame idle, and the built SVGs are up to date', () => {
 for (const s of sprites) {
  expect(secondFrame(s).join(), `${s.file} needs breath: or frame2: so it moves`).not.toBe(s.grid.join());
  const file = join(PUBLIC, s.meta.out);
  expect(existsSync(file), s.meta.out).toBe(true);
  expect(readFileSync(file, 'utf8'), `${s.meta.out} is stale: run node art/build-sprites.mjs`).toBe(spriteSvg(s, palette));
 }
});

test('each companion and each unit creature has its sprite, described for screen readers', () => {
 for (const id of Object.keys(COMPANIONS)) expect(byOut.get(`battle/${id}.svg`), id).toBeTruthy();
 for (const unit of Object.keys(CREATURES)) expect(byOut.get(`battle/creatures/${unit}.svg`), unit).toBeTruthy();
 for (const s of sprites) {
  const svg = readFileSync(join(PUBLIC, s.meta.out), 'utf8');
  expect(svg).toContain(`aria-label="${s.meta.label.split(',')[0]},`);
  expect(svg).not.toMatch(/<script|<image|href=/);
 }
});

test('no two sprites are the same drawing', () => {
 const seen = new Map<string, string>();
 for (const s of sprites) {
  const key = s.grid.join('\n');
  expect(seen.get(key), `${s.file} repeats ${seen.get(key)}`).toBeUndefined();
  seen.set(key, s.file);
 }
});

test('each region has a pixel backdrop, built and up to date', async () => {
 const {STAGE_UNITS, stageSvg} = await import('../art/build-stages.mjs');
 for (const unit of Object.keys(CREATURES)) expect(STAGE_UNITS, unit).toContain(unit);
 for (const unit of STAGE_UNITS) {
  const file = join(PUBLIC, 'battle', 'stages', `${unit}.svg`);
  expect(readFileSync(file, 'utf8'), `${unit} backdrop is stale: run node art/build-stages.mjs`).toBe(stageSvg(unit));
 }
});
