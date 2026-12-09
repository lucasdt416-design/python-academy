import {test, expect} from '@playwright/test';
// Spellcraft spells (app/spells.ts) in the real browser Python worker, through public/check-runner.js:
// a solution that uses only what the spell's unit teaches passes every case, and a near miss does not.
import {SPELLS, judge, type CaseReport} from '../app/spells';

const SOLUTIONS: Record<string, {right: string; nearMiss: string}> = {
 'ward-chant': {right: 'layers = input()\npoints = input()\nprint(int(layers) * int(points))', nearMiss: 'layers = input()\npoints = input()\nprint(layers * 2)'},
 'echo-name': {right: 'name = input()\nprint("Rise, " + name + "!")', nearMiss: 'name = input()\nprint("Rise", name, "!")'},
 'verdict-sigil': {right: 'reading = int(input())\nif reading >= 20:\n    print("fierce")\nelif reading >= 10:\n    print("steady")\nelse:\n    print("gentle")', nearMiss: 'reading = int(input())\nif reading > 20:\n    print("fierce")\nelif reading >= 10:\n    print("steady")\nelse:\n    print("gentle")'},
 'even-keel': {right: 'sparks = int(input())\nfriends = int(input())\nprint(sparks // friends)\nprint(sparks % friends)', nearMiss: 'sparks = int(input())\nfriends = int(input())\nprint(sparks / friends)\nprint(sparks % friends)'},
 'rising-tide': {right: 'waves = int(input())\ntotal = 0\nfor n in range(1, waves + 1):\n    total += n\nprint(total)', nearMiss: 'waves = int(input())\ntotal = 0\nfor n in range(waves):\n    total += n\nprint(total)'},
 'countdown-snare': {right: 'start = int(input())\nwhile start > 0:\n    print(start)\n    start -= 1\nprint("Snap!")', nearMiss: 'start = int(input())\nwhile start >= 0:\n    print(start)\n    start -= 1\nprint("Snap!")'},
 'mirror-mist': {right: 'count = int(input())\nseen = []\nfor _ in range(count):\n    rune = input()\n    if rune not in seen:\n        seen.append(rune)\nprint(len(seen))', nearMiss: 'count = int(input())\nseen = []\nfor _ in range(count):\n    seen.append(input())\nprint(len(seen))'},
 'roll-call': {right: 'team = []\nfor _ in range(3):\n    team.append(input())\nprint(team[0])\nprint(team[-1])', nearMiss: 'team = []\nfor _ in range(3):\n    team.append(input())\nprint(team[0])\nprint(team[1])'},
 'shield-weave': {right: 'def shield(blows):\n    total = 0\n    for blow in blows:\n        if blow >= 10:\n            total += blow\n    return total', nearMiss: 'def shield(blows):\n    total = 0\n    for blow in blows:\n        if blow > 10:\n            total += blow\n    print(total)'},
 'tally-runes': {right: 'def tally(runes):\n    counts = {}\n    for rune in runes:\n        counts[rune] = counts.get(rune, 0) + 1\n    return counts', nearMiss: 'def tally(runes):\n    return {rune: 1 for rune in runes}'},
 'steady-hands': {right: 'def steady(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0', nearMiss: 'def steady(text):\n    if text.isdigit():\n        return int(text)\n    return 0'},
 'safe-share': {right: 'def share(power, friends):\n    try:\n        return power // friends\n    except ZeroDivisionError:\n        return None', nearMiss: 'def share(power, friends):\n    return power // friends'},
 'star-chart': {right: 'import math\n\ndef reach(x, y):\n    return round(math.sqrt(x * x + y * y), 2)', nearMiss: 'import math\n\ndef reach(x, y):\n    return math.sqrt(x * x + y * y)'},
 'edge-test': {right: 'def clamp(hp: int, top: int) -> int:\n    if hp < 0:\n        return 0\n    if hp > top:\n        return top\n    return hp', nearMiss: 'def clamp(hp: int, top: int) -> int:\n    if hp <= 0:\n        return 0\n    if hp >= top:\n        return top - 1\n    return hp'},
 'saved-song': {right: 'import json\n\ndef load_team(text):\n    data = json.loads(text)\n    return data.get("team", [])', nearMiss: 'import json\n\ndef load_team(text):\n    return json.loads(text)["team"]'},
 'glyph-read': {right: 'import re\n\ndef power(text):\n    return sum(int(n) for n in re.findall(r"\\d+", text))', nearMiss: 'import re\n\ndef power(text):\n    return len(re.findall(r"\\d+", text))'},
 'clean-chant': {right: 'def chant(words):\n    return words.strip().lower()', nearMiss: 'def chant(words):\n    return words.lower()'},
 'plated-golem': {right: 'class Plate:\n    def __init__(self, armour):\n        self.armour = armour\n\n    def absorb(self, blow):\n        stopped = min(blow, self.armour)\n        self.armour -= stopped\n        return blow - stopped\n\n\nplate = Plate(int(input()))\nprint(plate.absorb(int(input())))\nprint(plate.absorb(int(input())))', nearMiss: 'class Plate:\n    def __init__(self, armour):\n        self.armour = armour\n\n    def absorb(self, blow):\n        return max(0, blow - self.armour)\n\n\nplate = Plate(int(input()))\nprint(plate.absorb(int(input())))\nprint(plate.absorb(int(input())))'},
 'keystone': {right: 'def report(blows):\n    if not blows:\n        return {"total": 0, "biggest": 0, "turns": 0}\n    return {"total": sum(blows), "biggest": max(blows), "turns": len(blows)}', nearMiss: 'def report(blows):\n    return {"total": sum(blows), "biggest": max(blows), "turns": len(blows)}'},
 'bit-flicker': {right: 'bits = input()\nprint(int(bits, 2))', nearMiss: 'bits = input()\nprint(int(bits))'},
 'halving-hunt': {right: 'def halvings(n):\n    steps = 0\n    while n > 1:\n        n //= 2\n        steps += 1\n    return steps', nearMiss: 'def halvings(n):\n    steps = 0\n    while n >= 1:\n        n //= 2\n        steps += 1\n    return steps'},
};

test('every spell has a solution here', () => {
 expect(Object.keys(SOLUTIONS).sort()).toEqual(SPELLS.map(s => s.id).sort());
});

for (const spell of SPELLS) test(`${spell.name}: the solution passes, a near miss does not, in real Python`, async ({page}) => {
 test.setTimeout(120000);
 await page.route('**/api/**', route => route.fulfill({status: 401, contentType: 'application/json', body: '{"detail": "Sign in to continue"}'}));
 await page.goto('/');
 const run = (code: string) => page.evaluate(async ({code, cases}) => {
  const runner = await import('/check-runner.js' as string);
  return runner.runCases(code, {cases, time_limit_ms: 3000, output_limit: 10000}, {loadLimitMs: 60000});
 }, {code, cases: spell.cases}) as Promise<CaseReport[]>;
 const right = judge(spell, await run(SOLUTIONS[spell.id].right));
 expect(right.lines.filter(l => !l.ok)).toEqual([]);
 expect(right.passed).toBe(true);
 const miss = judge(spell, await run(SOLUTIONS[spell.id].nearMiss));
 expect(miss.passed).toBe(false);
 expect(miss.unavailable).toBe(false);
});
