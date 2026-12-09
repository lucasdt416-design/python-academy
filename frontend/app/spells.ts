// Spellcraft (arena.tsx): once a battle, the learner writes a short program, and if it passes every
// case, the spell takes hold: each spell has its own effect (battle-rules.ts SPELL_EFFECTS: mend, aegis,
// mist, bind, focus or revive), none of which deals damage. Every unit has its own spells, built from
// what that unit teaches, so the creature you meet decides the spell you craft. The code runs in the
// browser through public/check-runner.js, like a lesson check. Spells give no XP and are not progress, so
// the cases are judged here on the page; nothing is sent to the API.
import type {SpellEffect} from './battle-rules';

export type SpellCase = {id: string; description: string; inputs: string[]; call?: {function: string; args: unknown[]; kwargs: Record<string, unknown>}; expected?: string; returns?: unknown};
export type Spell = {id: string; name: string; unit: string; effect: SpellEffect; task: string; steps: string[]; starter: string; hint: string; cases: SpellCase[]};
export type CaseReport = {id: string; status: string; output: string; errorType: string | null; line: number | null; message: string | null; returned?: string; shown?: string};

/** A value as Python would write it, for a case's description. */
export function pyRepr(v: unknown): string {
 if (v === null || v === undefined) return 'None';
 if (typeof v === 'string') return v.includes("'") ? JSON.stringify(v) : `'${v}'`;
 if (typeof v === 'boolean') return v ? 'True' : 'False';
 if (Array.isArray(v)) return `[${v.map(pyRepr).join(', ')}]`;
 if (typeof v === 'object') return `{${Object.entries(v as Record<string, unknown>).map(([k, x]) => `${pyRepr(k)}: ${pyRepr(x)}`).join(', ')}}`;
 return String(v);
}
const call = (id: string, fn: string, args: unknown[], returns: unknown): SpellCase =>
 ({id, description: `${fn}(${args.map(pyRepr).join(', ')})`, inputs: [], call: {function: fn, args, kwargs: {}}, returns});
const io = (id: string, description: string, inputs: string[], expected: string): SpellCase => ({id, description, inputs, expected});

// Each spell uses only what its unit and the ones before it teach.
export const SPELLS: Spell[] = [
 {id: 'ward-chant', name: 'Ward chant', unit: 'py.u01', effect: 'aegis',
  task: 'The ward has layers, and each layer holds some points. Your program is given both numbers.',
  steps: ['Read the number of layers with input(), then the points per layer.', 'Turn each into a whole number with int().', 'Print the total: layers times points.'],
  starter: 'layers = input()\npoints = input()\n',
  hint: 'int(layers) * int(points) gives the total. print it.',
  cases: [io('a', '3 layers of 4', ['3', '4'], '12'), io('b', '5 layers of 2', ['5', '2'], '10'), io('c', '0 layers of 9', ['0', '9'], '0')]},
 {id: 'echo-name', name: 'Echo of a name', unit: 'py.u01', effect: 'mend',
  task: 'A healing echo calls your companion by name. Your program is given a name.',
  steps: ['Read the name with input().', 'Print Rise, then the name, then an exclamation mark, like Rise, Pip!'],
  starter: 'name = input()\n',
  hint: 'print("Rise, " + name + "!")',
  cases: [io('a', 'the name Pip', ['Pip'], 'Rise, Pip!'), io('b', 'the name Nori', ['Nori'], 'Rise, Nori!')]},
 {id: 'verdict-sigil', name: 'Verdict sigil', unit: 'py.u02', effect: 'bind',
  task: 'The sigil names how fierce a foe is from its power reading. Your program is given the reading, a whole number.',
  steps: ['Read the reading and turn it into a whole number.', 'If it is 20 or more, print fierce.', 'Otherwise, if it is 10 or more, print steady. Otherwise print gentle.'],
  starter: 'reading = int(input())\n',
  hint: 'if reading >= 20: … elif reading >= 10: … else: …',
  cases: [io('a', 'a reading of 25', ['25'], 'fierce'), io('b', 'a reading of 20', ['20'], 'fierce'), io('c', 'a reading of 10', ['10'], 'steady'), io('d', 'a reading of 3', ['3'], 'gentle')]},
 {id: 'even-keel', name: 'Even keel', unit: 'py.u02', effect: 'focus',
  task: 'A calm mind splits the charge fairly. Your program is given a number of sparks and a number of companions.',
  steps: ['Read both numbers as whole numbers.', 'Print how many sparks each companion gets: use whole-number division //.', 'On the next line, print how many are left over: use %.'],
  starter: 'sparks = int(input())\nfriends = int(input())\n',
  hint: 'print(sparks // friends), then print(sparks % friends).',
  cases: [io('a', '7 sparks, 2 companions', ['7', '2'], '3\n1'), io('b', '9 sparks, 3 companions', ['9', '3'], '3\n0'), io('c', '2 sparks, 4 companions', ['2', '4'], '0\n2')]},
 {id: 'rising-tide', name: 'Rising tide', unit: 'py.u03', effect: 'mend',
  task: 'Each wave of the tide is one stronger than the last: 1, then 2, then 3. Your program is given the number of waves.',
  steps: ['Read the number of waves and turn it into a whole number.', 'Add up 1 + 2 + … up to that number with a loop.', 'Print the total.'],
  starter: 'waves = int(input())\ntotal = 0\n',
  hint: 'for n in range(1, waves + 1): add n to total. Print total after the loop.',
  cases: [io('a', '3 waves', ['3'], '6'), io('b', '5 waves', ['5'], '15'), io('c', '1 wave', ['1'], '1')]},
 {id: 'countdown-snare', name: 'Countdown snare', unit: 'py.u03', effect: 'bind',
  task: 'The snare tightens with a countdown. Your program is given where to start.',
  steps: ['Read the start as a whole number.', 'Print each number from the start down to 1, one per line.', 'Then print Snap!'],
  starter: 'start = int(input())\n',
  hint: 'while start > 0: print(start), then start -= 1. After the loop, print("Snap!").',
  cases: [io('a', 'from 3', ['3'], '3\n2\n1\nSnap!'), io('b', 'from 1', ['1'], '1\nSnap!'), io('c', 'from 0', ['0'], 'Snap!')]},
 {id: 'mirror-mist', name: 'Mirror mist', unit: 'py.u04', effect: 'mist',
  task: 'The mist copies each rune only once. Your program is given how many runes there are, then each rune on its own line.',
  steps: ['Read the count, then read that many runes with a loop.', 'Keep each different rune once: a list you check with in, or a set.', 'Print how many different runes there were.'],
  starter: 'count = int(input())\nseen = []\n',
  hint: 'for _ in range(count): rune = input(); if rune not in seen: seen.append(rune). Then print(len(seen)).',
  cases: [io('a', '4 runes: fire, leaf, fire, tide', ['4', 'fire', 'leaf', 'fire', 'tide'], '3'), io('b', '2 runes: leaf, leaf', ['2', 'leaf', 'leaf'], '1'), io('c', 'no runes', ['0'], '0')]},
 {id: 'roll-call', name: 'Roll call', unit: 'py.u04', effect: 'revive',
  task: 'The roll call wakes the team. Your program is given three names, one per line.',
  steps: ['Read the three names into a list.', 'Print the first name in the list, then the last one, on two lines.', 'Use indexing: [0] and [-1].'],
  starter: 'team = []\nfor _ in range(3):\n    team.append(input())\n',
  hint: 'print(team[0]) and print(team[-1]).',
  cases: [io('a', 'Pip, Wick, Nori', ['Pip', 'Wick', 'Nori'], 'Pip\nNori'), io('b', 'Quill, Pip, Wick', ['Quill', 'Pip', 'Wick'], 'Quill\nWick')]},
 {id: 'shield-weave', name: 'Shield weave', unit: 'py.u05', effect: 'aegis',
  task: 'Write a function shield(blows) that is given a list of blows and returns how much the shield must hold: the sum of the blows that are 10 or more. Smaller blows bounce off.',
  steps: ['Start with def shield(blows):', 'Add up only the blows of 10 or more.', 'return the total (return, not print). An empty list returns 0.'],
  starter: 'def shield(blows):\n    ...\n',
  hint: 'total = 0, then for blow in blows: if blow >= 10: total += blow. return total.',
  cases: [call('a', 'shield', [[5, 12, 30]], 42), call('b', 'shield', [[10]], 10), call('c', 'shield', [[]], 0), call('d', 'shield', [[9, 3]], 0)]},
 {id: 'tally-runes', name: 'Tally of runes', unit: 'py.u05', effect: 'revive',
  task: 'Write a function tally(runes) that is given a list of rune names and returns a dictionary of how many times each appears.',
  steps: ['Start with def tally(runes):', 'Make an empty dictionary and count each rune in it.', 'return the dictionary.'],
  starter: 'def tally(runes):\n    ...\n',
  hint: 'counts = {}; for rune in runes: counts[rune] = counts.get(rune, 0) + 1; return counts',
  cases: [call('a', 'tally', [['fire', 'leaf', 'fire']], {fire: 2, leaf: 1}), call('b', 'tally', [[]], {})]},
 {id: 'steady-hands', name: 'Steady hands', unit: 'py.u06', effect: 'focus',
  task: 'Write a function steady(text) that turns text into a whole number, and returns 0 when the text is not a number, instead of stopping with an error.',
  steps: ['Start with def steady(text):', 'Inside try:, return int(text).', 'In except ValueError:, return 0.'],
  starter: 'def steady(text):\n    ...\n',
  hint: 'try: return int(text) / except ValueError: return 0',
  cases: [call('a', 'steady', ['42'], 42), call('b', 'steady', ['-7'], -7), call('c', 'steady', ['seven'], 0), call('d', 'steady', [''], 0)]},
 {id: 'safe-share', name: 'Safe share', unit: 'py.u06', effect: 'aegis',
  task: 'Write a function share(power, friends) that returns power // friends, but returns None when there are no friends to share with, by catching the ZeroDivisionError.',
  steps: ['Start with def share(power, friends):', 'Inside try:, return power // friends.', 'In except ZeroDivisionError:, return None.'],
  starter: 'def share(power, friends):\n    ...\n',
  hint: 'try: return power // friends / except ZeroDivisionError: return None',
  cases: [call('a', 'share', [12, 4], 3), call('b', 'share', [7, 2], 3), call('c', 'share', [5, 0], null)]},
 {id: 'star-chart', name: 'Star chart', unit: 'py.u07', effect: 'bind',
  task: 'Write a function reach(x, y) that returns how far the point (x, y) is from the centre, rounded to 2 decimal places. Use the math module.',
  steps: ['import math at the top.', 'def reach(x, y): the distance is math.sqrt(x * x + y * y).', 'return it rounded with round(…, 2).'],
  starter: 'import math\n\ndef reach(x, y):\n    ...\n',
  hint: 'return round(math.sqrt(x * x + y * y), 2)',
  cases: [call('a', 'reach', [3, 4], 5), call('b', 'reach', [1, 1], 1.41), call('c', 'reach', [0, 0], 0)]},
 {id: 'edge-test', name: 'Edge test', unit: 'py.u08', effect: 'mist',
  task: 'Write a function clamp(hp, top) that keeps health between 0 and top: below 0 becomes 0, above top becomes top, anything else stays.',
  steps: ['Start with def clamp(hp, top):', 'Check the two edges first, then return hp.', 'Mind the boundaries: 0 and top themselves stay as they are.'],
  starter: 'def clamp(hp: int, top: int) -> int:\n    ...\n',
  hint: 'if hp < 0: return 0; if hp > top: return top; return hp. Or: return max(0, min(hp, top)).',
  cases: [call('a', 'clamp', [50, 100], 50), call('b', 'clamp', [-5, 100], 0), call('c', 'clamp', [130, 100], 100), call('d', 'clamp', [100, 100], 100), call('e', 'clamp', [0, 100], 0)]},
 {id: 'saved-song', name: 'Saved song', unit: 'py.u09', effect: 'revive',
  task: 'A saved game is JSON text. Write a function load_team(text) that reads it with json.loads and returns the list of names under "team". If there is no "team", return an empty list.',
  steps: ['import json at the top.', 'def load_team(text): data = json.loads(text)', 'return data.get("team", []).'],
  starter: 'import json\n\ndef load_team(text):\n    ...\n',
  hint: 'data = json.loads(text); return data.get("team", [])',
  cases: [call('a', 'load_team', ['{"team": ["Pip", "Wick"]}'], ['Pip', 'Wick']), call('b', 'load_team', ['{"gold": 3}'], []), call('c', 'load_team', ['{"team": []}'], [])]},
 {id: 'glyph-read', name: 'Glyph read', unit: 'py.u10', effect: 'mend',
  task: 'Write a function power(text) that returns the sum of every whole number written in the text. Find them with the re module.',
  steps: ['import re at the top.', 're.findall(r"\\d+", text) gives every run of digits, as text.', 'Turn each into int and return the sum.'],
  starter: 'import re\n\ndef power(text):\n    ...\n',
  hint: 'return sum(int(n) for n in re.findall(r"\\d+", text))',
  cases: [call('a', 'power', ['3 sparks and 12 embers'], 15), call('b', 'power', ['no numbers'], 0), call('c', 'power', ['7'], 7)]},
 {id: 'clean-chant', name: 'Clean chant', unit: 'py.u10', effect: 'focus',
  task: 'Write a function chant(words) that tidies a spoken spell: strip the spaces around it, make it lower case, and return it.',
  steps: ['def chant(words):', 'Use the string methods .strip() and .lower().', 'return the tidy text.'],
  starter: 'def chant(words):\n    ...\n',
  hint: 'return words.strip().lower()',
  cases: [call('a', 'chant', ['  Rise UP  '], 'rise up'), call('b', 'chant', ['calm'], 'calm')]},
 {id: 'plated-golem', name: 'Plated golem', unit: 'py.u11', effect: 'aegis',
  task: 'Finish the class Plate: it starts with some armour, and absorb(blow) takes the blow off the armour (never below 0) and returns what got through. The program at the bottom is already written.',
  steps: ['In __init__, keep armour on self.armour.', 'In absorb, work out how much of the blow the armour stops, take that off self.armour, and return the rest.', 'Run it: the bottom lines read the armour and two blows.'],
  starter: 'class Plate:\n    def __init__(self, armour):\n        ...\n\n    def absorb(self, blow):\n        ...\n\n\nplate = Plate(int(input()))\nprint(plate.absorb(int(input())))\nprint(plate.absorb(int(input())))\n',
  hint: 'stopped = min(blow, self.armour); self.armour -= stopped; return blow - stopped',
  cases: [io('a', 'armour 10, blows 4 then 9', ['10', '4', '9'], '0\n3'), io('b', 'armour 0, blows 5 then 5', ['0', '5', '5'], '5\n5'), io('c', 'armour 20, blows 20 then 1', ['20', '20', '1'], '0\n1')]},
 {id: 'keystone', name: 'Keystone', unit: 'py.u12', effect: 'revive',
  task: 'Write a function report(blows) that sums up a battle: return a dictionary with the "total" of the blows, the "biggest" one, and how many "turns" there were. An empty list has total 0, biggest 0 and turns 0.',
  steps: ['def report(blows):', 'Use sum(), max() and len(), but max() of an empty list fails: check for that first.', 'return the dictionary.'],
  starter: 'def report(blows):\n    ...\n',
  hint: 'if not blows: return {"total": 0, "biggest": 0, "turns": 0}; then return {"total": sum(blows), "biggest": max(blows), "turns": len(blows)}',
  cases: [call('a', 'report', [[4, 20, 7]], {total: 31, biggest: 20, turns: 3}), call('b', 'report', [[]], {total: 0, biggest: 0, turns: 0})]},
 {id: 'bit-flicker', name: 'Bit flicker', unit: 'cs.u01', effect: 'mist',
  task: 'The ray flickers in binary. Your program is given a binary number like 1011 and prints its value in decimal.',
  steps: ['Read the binary digits with input().', 'int(text, 2) reads text as base 2.', 'Print the result.'],
  starter: 'bits = input()\n',
  hint: 'print(int(bits, 2))',
  cases: [io('a', 'the bits 1011', ['1011'], '11'), io('b', 'the bits 0', ['0'], '0'), io('c', 'the bits 11111111', ['11111111'], '255')]},
 {id: 'halving-hunt', name: 'Halving hunt', unit: 'cs.u03', effect: 'bind',
  task: 'Write a function halvings(n) that returns how many times n can be halved with // 2 before it reaches 1. This is how many steps a binary search needs, give or take one.',
  steps: ['def halvings(n):', 'Count while n > 1: n = n // 2.', 'return the count. halvings(1) is 0.'],
  starter: 'def halvings(n):\n    ...\n',
  hint: 'steps = 0; while n > 1: n //= 2; steps += 1; return steps',
  cases: [call('a', 'halvings', [8], 3), call('b', 'halvings', [1], 0), call('c', 'halvings', [1000], 9)]},
];

/** The spells a unit offers. A unit with none of its own (a new one) borrows the first unit's. */
export const spellsFor = (unit: string): Spell[] => { const own = SPELLS.filter(s => s.unit === unit); return own.length ? own : SPELLS.filter(s => s.unit === 'py.u01'); };
/** The spell for a battle: one of the creature's unit's own spells, varied by the day. */
export function spellFor(unit: string, day = new Date().getUTCDate()): Spell {
 const own = spellsFor(unit);
 return own[day % own.length];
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
  if (r.status === 'bad_signature') return {description: c.description, ok: false, note: `${c.call?.function} does not take the values the spell gives it: ${c.call?.args.length} of them.`};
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
