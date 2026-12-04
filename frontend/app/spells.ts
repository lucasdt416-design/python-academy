// Spellcraft (arena.tsx): once a battle, the learner writes a short program, and if it passes every
// case, the spell heals the team and fills the charge (battle-rules.ts, move 'spell'). The code runs in
// the browser through public/check-runner.js, like a lesson check. Spells give no XP and are not
// progress, so the cases are judged here on the page; nothing is sent to the API.

export type SpellCase = {id: string; description: string; inputs: string[]; call?: {function: string; args: unknown[]; kwargs: Record<string, unknown>}; expected?: string; returns?: unknown};
export type Spell = {id: string; name: string; fromUnit: number; task: string; steps: string[]; starter: string; hint: string; cases: SpellCase[]};
export type CaseReport = {id: string; status: string; output: string; errorType: string | null; line: number | null; message: string | null; returned?: string; shown?: string};

// Each spell uses only what its unit and the ones before it teach.
export const SPELLS: Spell[] = [
 {id: 'ward-chant', name: 'Ward chant', fromUnit: 1,
  task: 'The ward has layers, and each layer holds some points. Your program is given both numbers.',
  steps: ['Read the number of layers with input(), then the points per layer.', 'Turn each into a whole number with int().', 'Print the total: layers times points.'],
  starter: 'layers = input()\npoints = input()\n',
  hint: 'int(layers) * int(points) gives the total. print it.',
  cases: [{id: 'a', description: '3 layers of 4', inputs: ['3', '4'], expected: '12'}, {id: 'b', description: '5 layers of 2', inputs: ['5', '2'], expected: '10'}, {id: 'c', description: '0 layers of 9', inputs: ['0', '9'], expected: '0'}]},
 {id: 'rising-tide', name: 'Rising tide', fromUnit: 3,
  task: 'Each wave of the tide is one stronger than the last: 1, then 2, then 3. Your program is given the number of waves.',
  steps: ['Read the number of waves and turn it into a whole number.', 'Add up 1 + 2 + … up to that number with a loop.', 'Print the total.'],
  starter: 'waves = int(input())\ntotal = 0\n',
  hint: 'for n in range(1, waves + 1): add n to total. Print total after the loop.',
  cases: [{id: 'a', description: '3 waves', inputs: ['3'], expected: '6'}, {id: 'b', description: '5 waves', inputs: ['5'], expected: '15'}, {id: 'c', description: '1 wave', inputs: ['1'], expected: '1'}]},
 {id: 'shield-weave', name: 'Shield weave', fromUnit: 5,
  task: 'Write a function shield(blows) that is given a list of blows and returns how much the shield must hold: the sum of the blows that are 10 or more. Smaller blows bounce off.',
  steps: ['Start with def shield(blows):', 'Add up only the blows of 10 or more.', 'return the total (return, not print). An empty list returns 0.'],
  starter: 'def shield(blows):\n    ...\n',
  hint: 'total = 0, then for blow in blows: if blow >= 10: total += blow. return total.',
  cases: [
   {id: 'a', description: 'shield([5, 12, 30])', inputs: [], call: {function: 'shield', args: [[5, 12, 30]], kwargs: {}}, returns: 42},
   {id: 'b', description: 'shield([10])', inputs: [], call: {function: 'shield', args: [[10]], kwargs: {}}, returns: 10},
   {id: 'c', description: 'shield([])', inputs: [], call: {function: 'shield', args: [[]], kwargs: {}}, returns: 0},
   {id: 'd', description: 'shield([9, 3])', inputs: [], call: {function: 'shield', args: [[9, 3]], kwargs: {}}, returns: 0}]},
 {id: 'tally-runes', name: 'Tally of runes', fromUnit: 5,
  task: 'Write a function tally(runes) that is given a list of rune names and returns a dictionary of how many times each appears.',
  steps: ['Start with def tally(runes):', 'Make an empty dictionary and count each rune in it.', 'return the dictionary.'],
  starter: 'def tally(runes):\n    ...\n',
  hint: 'counts = {}; for rune in runes: counts[rune] = counts.get(rune, 0) + 1; return counts',
  cases: [
   {id: 'a', description: "tally(['fire', 'leaf', 'fire'])", inputs: [], call: {function: 'tally', args: [['fire', 'leaf', 'fire']], kwargs: {}}, returns: {fire: 2, leaf: 1}},
   {id: 'b', description: 'tally([])', inputs: [], call: {function: 'tally', args: [[]], kwargs: {}}, returns: {}}]},
];

/** The spell for a battle: the hardest one the creature's unit has reached, varied by the day so a
 * learner past unit 5 meets both function spells. */
export function spellFor(unit: string, day = new Date().getUTCDate()): Spell {
 const n = Number(unit.split('.u')[1]) || 1;
 const open = SPELLS.filter(s => s.fromUnit <= (unit.startsWith('py.') ? n : 1));
 const top = Math.max(...open.map(s => s.fromUnit));
 const best = open.filter(s => s.fromUnit === top);
 return best[day % best.length];
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
function sortKeys(v: unknown): unknown {
 if (Array.isArray(v)) return v.map(sortKeys);
 if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a < b ? -1 : 1).map(([k, x]) => [k, sortKeys(x)]));
 return v;
}

export type Verdict = {passed: boolean; lines: {description: string; ok: boolean; note: string}[]; unavailable: boolean};
/** Judge the runner's reports against the spell's cases, in words a learner can act on. */
export function judge(spell: Spell, reports: CaseReport[]): Verdict {
 const unavailable = reports.some(r => r.status === 'unavailable');
 const lines = spell.cases.map(c => {
  const r = reports.find(x => x.id === c.id);
  if (!r || r.status === 'not_run' || r.status === 'unavailable') return {description: c.description, ok: false, note: 'Not run.'};
  if (r.status === 'timeout') return {description: c.description, ok: false, note: 'It ran too long. Is a loop missing its end?'};
  if (r.status === 'error') return {description: c.description, ok: false, note: `Python stopped${r.line ? ` on line ${r.line}` : ''}: ${r.errorType ?? 'an error'}.`};
  if (r.status === 'no_function') return {description: c.description, ok: false, note: `There is no function called ${c.call?.function}.`};
  if (r.status === 'bad_signature') return {description: c.description, ok: false, note: `${c.call?.function} should take one value.`};
  if (r.status !== 'ok') return {description: c.description, ok: false, note: 'That could not be checked.'};
  if (c.call) {
   let got: unknown;
   try { got = r.returned == null ? null : JSON.parse(r.returned); } catch { got = undefined; }
   const ok = same(got, c.returns);
   return {description: c.description, ok, note: ok ? `Returned ${r.shown}.` : `Returned ${r.shown ?? 'None'}, but the spell needs ${JSON.stringify(c.returns)}.`};
  }
  const out = r.output.trim(), ok = out === c.expected;
  return {description: c.description, ok, note: ok ? `Printed ${out}.` : `Printed ${out ? out.split('\n').join(' / ') : 'nothing'}, but the spell needs ${c.expected}.`};
 });
 return {passed: !unavailable && lines.every(l => l.ok), lines, unavailable};
}
