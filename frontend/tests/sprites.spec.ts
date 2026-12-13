import {test, expect} from '@playwright/test';
// The pixel sprites (art/sprites/*.txt, rules in art/STYLE.md), checked as files: no page, no server.
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {loadSprites, readPalette, spriteSvg, secondFrame} from '../art/build-sprites.mjs';
import {COMPANIONS, EVOLUTIONS, type CompanionId} from '../app/battle-rules';
import {CREATURES} from '../app/creatures';

const PUBLIC = join(__dirname, '..', 'public');
const sprites = loadSprites(), palette = readPalette();
const byOut = new Map(sprites.map(s => [s.meta.out, s]));

test('every sprite is a square grid (64 for companions and their evolved looks, 48 for creatures, 32 for boss pets) with a tight set of colours', () => {
 expect(sprites.length).toBeGreaterThanOrEqual(32);
 for (const s of sprites) {
  expect([32, 48, 64], s.file).toContain(s.size);
  if (s.size === 32) expect(s.meta.out, s.file).toMatch(/^battle\/pets\//);
  if (s.size === 48) expect(s.meta.out, s.file).toMatch(/^battle\/creatures\//);
  if (s.size === 64) expect(s.meta.out, s.file).toMatch(/^battle\/([a-z]+|evo\/[a-z]+-[23])\.svg$/);
  const used = new Set(s.grid.join('').replace(/\./g, ''));
  const own = {...palette, ...s.colours};
  for (const c of used) expect(own[c], `${s.file} uses "${c}"`).toBeTruthy();
  // Hand-drawn grids pick at most 18 of the shared palette's colours. Sculpted sprites (art/sculpt/) are
  // lit in 4 tones per material with coloured outlines, so they carry their own, still capped.
  expect(used.size, s.file).toBeLessThanOrEqual(Object.keys(s.colours).length ? 56 : 18);
  // A margin for the outline and the ground shadow.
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
 // Every evolved look has its drawing.
 for (const id of Object.keys(EVOLUTIONS)) for (const st of [2, 3]) expect(byOut.get(`battle/evo/${id}-${st}.svg`), `${id}-${st}`).toBeTruthy();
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
