import {test, expect} from '@playwright/test';
// Sidequest content and rules (app/sidequests.ts), checked as plain functions: no page, no server.
import {COMPANIONS, teamFor} from '../app/battle-rules';
import {NPCS, PEOPLE, QUESTS, STYLE_NAMES, choiceOrder, giftsIn, greeting, isRight, mastered, normalize, peopleIn, questStatus, scrambled} from '../app/sidequests';

const UNITS = ['py.u01', 'py.u02', 'py.u03', 'py.u04', 'py.u05', 'py.u06', 'py.u07', 'py.u08', 'py.u09', 'py.u10', 'py.u11', 'py.u12', 'py.archive'];

test('every region has people, every quest giver stands in its region, and every region has a quest', () => {
 for (const unit of UNITS) {
  expect(PEOPLE[unit]?.length, unit).toBeGreaterThan(0);
  expect(QUESTS.some(q => q.unit === unit), unit).toBe(true);
 }
 const ids = new Set<string>();
 for (const q of QUESTS) {
  expect(ids.has(q.id), q.id).toBe(false); ids.add(q.id);
  expect(PEOPLE[q.unit].some(p => p.npc === q.npc), q.id).toBe(true);
  expect(q.steps.length, q.id).toBe(3);
 }
});

test('every step is answerable: the stored answer is right, and no other choice is', () => {
 for (const q of QUESTS) for (const [i, s] of q.steps.entries()) {
  const where = `${q.id} step ${i + 1}`;
  if (s.kind === 'choice') {
   expect(s.choices.length, where).toBeGreaterThanOrEqual(3);
   expect(new Set(s.choices).size, where).toBe(s.choices.length);
   s.choices.forEach((_, c) => expect(isRight(s, c), where).toBe(c === s.answer));
  } else if (s.kind === 'typed') {
   expect(isRight(s, s.accept[0]), where).toBe(true);
   expect(isRight(s, ''), where).toBe(false);
  } else {
   expect(new Set(s.lines).size, where).toBe(s.lines.length);
   expect(isRight(s, s.lines), where).toBe(true);
   expect(isRight(s, [...s.lines].reverse()), where).toBe(false);
  }
 }
});

test('lines follow the story rules: at most 220 characters, and every step names a known way of learning', () => {
 const lines: string[] = [];
 for (const n of Object.values(NPCS)) lines.push(...Object.values(n.greet));
 for (const people of Object.values(PEOPLE)) for (const p of people) if (p.greet) lines.push(...Object.values(p.greet));
 for (const q of QUESTS) { lines.push(q.ask, q.thanks, q.keepsake.about); for (const s of q.steps) { lines.push(s.prompt, s.why); expect(STYLE_NAMES[s.style]).toBeTruthy(); } }
 for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(220);
 // Variety: the quests use every way of learning, and at least three languages besides Python.
 expect(new Set(QUESTS.flatMap(q => q.steps.map(s => s.style))).size).toBe(Object.keys(STYLE_NAMES).length);
 const langs = new Set(QUESTS.flatMap(q => q.steps.map(s => s.kind === 'order' ? s.lang : s.code?.lang)).filter(Boolean));
 for (const l of ['python', 'javascript', 'sql', 'shell']) expect(langs.has(l as never), l).toBe(true);
});

test('quests open only after a lesson in the region (or the whole unit), and stay mastered', () => {
 const first = QUESTS.find(q => q.needs === 'started')!, last = QUESTS.find(q => q.needs === 'done')!;
 expect(questStatus(first, 'open', {})).toBe('locked');
 expect(questStatus(first, 'soon', {})).toBe('locked');
 expect(questStatus(first, 'started', {})).toBe('available');
 expect(questStatus(first, 'done', {})).toBe('available');
 expect(questStatus(last, 'started', {})).toBe('locked');
 expect(questStatus(last, 'done', {})).toBe('available');
 expect(questStatus(first, 'open', {[first.id]: {mastered: '2026-12-04'}})).toBe('mastered');
 // Corvane only stands at the Keystone once the unit is finished.
 expect(peopleIn('py.u12', 'started').map(p => p.npc)).toEqual(['moss']);
 expect(peopleIn('py.u12', 'done').map(p => p.npc)).toEqual(['moss', 'corvane']);
 expect(greeting(PEOPLE['py.u12'][0], 'done')).toContain('Corvane');
});

test('mastery needs every step right in one go', () => {
 const q = QUESTS[0];
 expect(mastered([true, true, true], q)).toBe(true);
 expect(mastered([true, false, true], q)).toBe(false);
 expect(mastered([true, true], q)).toBe(false);
});

test('typed answers ignore case, quotes and outer spaces; shuffles keep every item and never start solved', () => {
 expect(normalize('  "Boots" ')).toBe('boots');
 expect(normalize("'map'")).toBe('map');
 for (const q of QUESTS) for (const s of q.steps) for (let seed = 1; seed < 40; seed++) {
  if (s.kind === 'order') { const out = scrambled(s.lines, seed); expect([...out].sort()).toEqual([...s.lines].sort()); expect(out).not.toEqual(s.lines); }
  if (s.kind === 'choice') expect([...choiceOrder(s, seed)].sort()).toEqual(s.choices.map((_, i) => i));
 }
 // The right answer is not always first.
 const s = QUESTS[0].steps[0];
 if (s.kind === 'choice') expect(new Set(Array.from({length: 20}, (_, seed) => choiceOrder(s, seed).indexOf(s.answer))).size).toBeGreaterThan(1);
});

test('gifted companions join only once their quest is mastered, and every gift names its own quest', () => {
 const gifts = QUESTS.filter(q => q.gift);
 expect(gifts.length).toBeGreaterThanOrEqual(3);
 for (const q of gifts) expect(COMPANIONS[q.gift!].gift?.quest, q.id).toBe(q.title);
 expect(giftsIn({})).toEqual([]);
 expect(teamFor(14, giftsIn({}))).toEqual(['pip', 'wick', 'nori', 'quill', 'embi', 'glint', 'mallet']);
 const journal = {'q.read-the-crash': {mastered: '2026-12-04'}};
 expect(giftsIn(journal)).toEqual(['bristle']);
 expect(teamFor(0, giftsIn(journal))).toEqual(['pip', 'wick', 'bristle']);
});
