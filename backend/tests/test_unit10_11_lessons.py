"""Python units 10 and 11: py.string-methods, py.regex-basics, py.regex-groups, py.validate-formats,
py.classes, py.methods and py.composition.

Unit 11's fourth lesson, py.when-not-oop, is a reflection task that needs ENG-09, so the unit is released
with more_lessons_coming. Class lessons are checked by what the program prints: there are no construct
rules, so a correct program without a class also passes (the handoff says so).
"""
from lesson_suite import Spec, make_tests, LESSONS, challenge, released_unit
from test_unit2_lessons import client  # noqa: F401

sim = lambda i: LESSONS[i].task('challenge').similar_example.code  # noqa: E731


def line_of(code, text):
    """The line number of the first line of code containing text."""
    return next(i for i, line in enumerate(code.split('\n'), 1) if text in line)


S_REF = ('right = input()\nreply = input()\nif right.replace(" ", "").lower() == reply.replace(" ", "").lower():\n    print("correct")\nelse:\n    print("wrong")\n'
         'words = []\nfor word in reply.split():\n    words.append(word.capitalize())\nprint(" ".join(words))\n')
STRINGS = Spec(
    start='right = input()\nreply = input()\n',
    reference=S_REF,
    creative=['a, b = input(), input()\nsame = "".join(a.split()).lower() == "".join(b.split()).lower()\nprint("correct" if same else "wrong")\nprint(" ".join(w.capitalize() for w in b.split()))'],
    wrong=[
        ('capitals not ignored', S_REF.replace('.replace(" ", "").lower()', '.replace(" ", "")'), 'needs_work', 'py.string-methods.case.the-moon'),
        ('compares only the start', S_REF.replace('if right.replace(" ", "").lower() == reply.replace(" ", "").lower():', 'if reply.replace(" ", "").lower().startswith(right.replace(" ", "").lower()):'), 'needs_work', 'py.string-methods.case.plural'),
        ('only strips the ends', S_REF.replace('.replace(" ", "").lower()', '.strip().lower()'), 'needs_work', 'py.string-methods.case.inside'),
        ('tidies with title(), keeping extra spaces', S_REF.replace('print(" ".join(words))', 'print(reply.strip().title())'), 'needs_work', 'py.string-methods.case.shouting'),
        ('contrived: capitalises only the first two words', S_REF.replace('    words.append(word.capitalize())', '    words.append(word.capitalize() if len(words) < 2 else word.lower())'), 'needs_work', 'py.string-methods.case.many-words'),
        ('a misspelt name', S_REF.replace('print(" ".join(words))', 'print(" ".join(wrods))'), 'execution_error', ('error', 'NameError', 10)),
        ('join() called on the list', S_REF.replace('print(" ".join(words))', 'print(words.join(" "))'), 'execution_error', ('error', 'AttributeError', 10)),
        ('joins numbers', S_REF.replace('print(" ".join(words))', 'print(" ".join([len(w) for w in words]))'), 'execution_error', ('error', 'TypeError', 10)),
        ('a module the browser does not have', 'import pygame\n' + S_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'label': 'reply', 'title': 'reply', 'parts': 'words'},
    claims=[
        ('predict: upper() changes nothing that is stored', 'name = "nova"\nname.upper()\nprint(name)', [], 'nova'),
        ('guided: join(split()) squeezes spaces', 'print(" ".join("  lots   of   space ".split()))', [], 'lots of space'),
        ('discover: title() keeps extra spaces', 'print("full   stop".title())', [], 'Full   Stop'),
        ('similar example', sim('py.string-methods'), [], 'thelostkey\nThe Lost Key'),
    ],
)

R_REF = ('import re\ncount = int(input())\nfound = 0\nfor n in range(count):\n    line = input()\n    if re.fullmatch(r"[A-Z]{2}-\\d{3}", line):\n        print("yes")\n    else:\n        print("no")\n'
         '    if re.search(r"[A-Z]{2}-\\d{3}", line):\n        found = found + 1\nprint(found)\n')
REGEX = Spec(
    start='import re\ncount = int(input())\n',
    reference=R_REF,
    creative=['import re\nCODE = r"[A-Z][A-Z]-[0-9]{3}"\nlines = [input() for n in range(int(input()))]\nfor line in lines:\n    print("yes" if re.search("^" + CODE + "$", line) else "no")\nprint(len([l for l in lines if re.findall(CODE, l)]))'],
    wrong=[
        ('counts only whole-line codes', R_REF.replace('    if re.search(', '    if re.fullmatch('), 'needs_work', 'py.regex-basics.case.mixed'),
        ('lowercase letters allowed', R_REF.replace('[A-Z]{2}', '[A-Za-z]{2}'), 'needs_work', 'py.regex-basics.case.mixed'),
        ('codes must stand alone as words to count', R_REF.replace('re.search(r"[A-Z]{2}-\\d{3}"', 're.search(r"\\b[A-Z]{2}-\\d{3}\\b"'), 'needs_work', 'py.regex-basics.case.too-long'),
        ('contrived: a single line is never counted', R_REF.replace('print(found)', 'print(found if count > 1 else 0)'), 'needs_work', 'py.regex-basics.case.single'),
        ('re.match() instead of fullmatch()', R_REF.replace('re.fullmatch(', 're.match('), 'needs_work', 'py.regex-basics.case.near-misses'),
        ('contrived: an empty line counts', R_REF.replace('    if re.search(', '    if not line or re.search('), 'needs_work', 'py.regex-basics.case.empty'),
        ('.group() on a line with no code', 'import re\ncount = int(input())\nfor n in range(count):\n    print(re.fullmatch(r"[A-Z]{2}-\\d{3}", input()).group())\n', 'execution_error', ('error', 'AttributeError', 4)),
        ('no import', 'count = int(input())\nfor n in range(count):\n    line = input()\n    print(re.fullmatch("x", line))\n', 'execution_error', ('error', 'NameError', 4)),
        ('forgets int()', 'import re\ncount = input()\nfor n in range(count):\n    pass\n', 'execution_error', ('error', 'TypeError', 3)),
        ('a module the browser does not have', 'import pygame\n' + R_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'pin': 'line', 'note': 'line'},
    claims=[
        ('predict: \\d+ takes every digit it can', 'import re\nprint(re.search(r"\\d+", "room 305").group())', [], '305'),
        ('discover: match() looks only at the start', 'import re\nprint(re.match(r"\\d", "a1"))', [], 'None'),
        ('similar example', sim('py.regex-basics'), [], 'True\nFalse\n4071'),
    ],
)

G_REF = ('import re\ncount = int(input())\nlines = []\nfor n in range(count):\n    lines.append(input())\nfor line in lines:\n    m = re.match(r"(\\d\\d:\\d\\d) (\\w+): ", line)\n    if m:\n        print(m.group(2), "at", m.group(1))\n'
         'for line in lines:\n    print(re.sub(r"\\d\\d:\\d\\d", "??:??", line))\n')
NO_IF = G_REF.replace('    if m:\n        print(m.group(2), "at", m.group(1))\n', '    print(m.group(2), "at", m.group(1))\n')
GROUPS = Spec(
    start='import re\ncount = int(input())\n',
    reference=G_REF,
    creative=['import re\nlog = [input() for n in range(int(input()))]\nfor line in log:\n    found = re.findall(r"^(\\d{2}:\\d{2}) (\\w+): ", line)\n    for time, name in found:\n        print(f"{name} at {time}")\nfor line in log:\n    print(re.sub(r"\\d{2}:\\d{2}", "??:??", line))'],
    wrong=[
        ('name and time swapped', G_REF.replace('print(m.group(2), "at", m.group(1))', 'print(m.group(1), "at", m.group(2))'), 'needs_work', 'py.regex-groups.case.two'),
        ('leaves out lines that are not messages', G_REF.replace('for line in lines:\n    print(re.sub(', 'for line in lines:\n    if re.match(r"\\d\\d:\\d\\d", line):\n        print(re.sub('), 'needs_work', 'py.regex-groups.case.note'),
        ('a time of any length', G_REF.replace('re.match(r"(\\d\\d:\\d\\d)', 're.match(r"(\\d+:\\d+)'), 'needs_work', 'py.regex-groups.case.short-time'),
        ('hides only the first time', G_REF.replace('"??:??", line)', '"??:??", line, count=1)'), 'needs_work', 'py.regex-groups.case.time-inside'),
        ('one-digit hours allowed', G_REF.replace('\\d\\d:\\d\\d', '\\d?\\d:\\d\\d'), 'needs_work', 'py.regex-groups.case.early'),
        ('no check that the line matched', NO_IF, 'execution_error', ('error', 'AttributeError', 8)),
        ('a group that does not exist', G_REF.replace('m.group(2), "at"', 'm.group(3), "at"'), 'execution_error', ('error', 'IndexError', 9)),
        ('no import', G_REF.replace('import re\n', ''), 'execution_error', ('error', 'NameError', 6)),
        ('a module the browser does not have', 'import pygame\n' + G_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'setting': 'line'},
    claims=[
        ('predict: the second group', 'import re\nprint(re.search(r"(\\w+)@(\\w+)", "ada@mail").group(2))', [], 'mail'),
        ('discover: sub() replaces every match', 'import re\nprint(re.sub(r"\\d", "#", "pin 4071"))', [], 'pin ####'),
        ('similar example', sim('py.regex-groups'), [], 'volume 14\nspeed 24\nvolume=N speed=N'),
    ],
)

V_REF = ('import re\n\ndef valid_username(name):\n    return re.fullmatch(r"[A-Za-z]\\w{2,11}", name) is not None\n\n'
         'def valid_time(text):\n    m = re.fullmatch(r"(\\d\\d):(\\d\\d)", text)\n    if not m:\n        return False\n    return int(m.group(1)) <= 23 and int(m.group(2)) <= 59\n')
VALIDATE = Spec(
    start='import re\n',
    reference=V_REF,
    creative=['def valid_username(name):\n    return 3 <= len(name) <= 12 and name[0].isalpha() and name.replace("_", "").isalnum()\n\ndef valid_time(text):\n    parts = text.split(":")\n    if len(parts) != 2 or not all(len(p) == 2 and p.isdigit() for p in parts):\n        return False\n    return 0 <= int(parts[0]) < 24 and 0 <= int(parts[1]) < 60'],
    wrong=[
        ('returns the match itself', V_REF.replace(', name) is not None', ', name)'), 'needs_work', 'py.validate-formats.case.good-name'),
        ('a digit allowed first', V_REF.replace('[A-Za-z]\\w{2,11}', '\\w{3,12}'), 'needs_work', 'py.validate-formats.case.digit-first'),
        ('hours checked with < 23', V_REF.replace('<= 23', '< 23'), 'needs_work', 'py.validate-formats.case.good-time'),
        ('only the shape is checked', V_REF.replace('    return int(m.group(1)) <= 23 and int(m.group(2)) <= 59\n', '    return True\n'), 'needs_work', 'py.validate-formats.case.hour-24'),
        ('no shortest length', V_REF.replace('\\w{2,11}', '\\w{0,11}'), 'needs_work', 'py.validate-formats.case.short-name'),
        ('re.match() lets long names through', V_REF.replace('re.fullmatch(r"[A-Za-z]', 're.match(r"[A-Za-z]'), 'needs_work', 'py.validate-formats.case.long-name'),
        ('hours of one or two digits', V_REF.replace('(\\d\\d):', '(\\d?\\d):'), 'needs_work', 'py.validate-formats.case.one-digit'),
        ('minutes up to 60', V_REF.replace('<= 59', '<= 60'), 'needs_work', 'py.validate-formats.case.minute-60'),
        ('no check that the time matched', V_REF.replace('    if not m:\n        return False\n', ''), 'execution_error', ('error', 'AttributeError', 8)),
        ('no import', V_REF.replace('import re\n\n', ''), 'execution_error', ('error', 'NameError', 2)),
        ('a module the browser does not have', 'import pygame\n' + V_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'valid_plate': 'valid_time', 'plate': 'text'},
    claims=[
        ('predict: the shape of 30 February is right', 'import re\nprint(re.fullmatch(r"\\d{4}-\\d{2}-\\d{2}", "2026-02-30") is not None)', [], 'True'),
        ('discover: the right shape is not a real date', 'from datetime import date\ndate(2026, 13, 45)', [], ('ValueError',)),
        ('similar example', sim('py.validate-formats'), [], 'True False False'),
    ],
)

C_REF = ('class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n        self.level = 1\n\nparty = []\nfor n in range(int(input())):\n    name = input()\n    party.append(Hero(name, int(input())))\n'
         'for hero in party:\n    print(f"{hero.name}: {hero.health} health, level {hero.level}")\nbest = party[0]\nfor hero in party:\n    if hero.health > best.health:\n        best = hero\nprint(best.name)\n')
CLASSES = Spec(
    start='',
    reference=C_REF,
    creative=['heroes = []\nfor n in range(int(input())):\n    heroes.append({"name": input(), "health": int(input()), "level": 1})\nfor h in heroes:\n    print(h["name"] + ": " + str(h["health"]) + " health, level " + str(h["level"]))\nprint(max(heroes, key=lambda h: h["health"])["name"])'],
    wrong=[
        ('the level left out', C_REF.replace(' health, level {hero.level}"', ' health"'), 'needs_work', 'py.classes.case.two'),
        ('contrived: a party of one has no healthiest hero', C_REF.replace('print(best.name)', 'if len(party) > 1:\n    print(best.name)'), 'needs_work', 'py.classes.case.one'),
        ('a tie goes to the later hero', C_REF.replace('hero.health > best.health', 'hero.health >= best.health'), 'needs_work', 'py.classes.case.tie'),
        ('contrived: never prints more than three heroes', C_REF.replace('for hero in party:\n    print(', 'for hero in party[:3]:\n    print('), 'needs_work', 'py.classes.case.bigger'),
        ('the best health starts at 0', C_REF.replace('best = party[0]\nfor hero in party:\n    if hero.health > best.health:\n        best = hero\nprint(best.name)', 'best_name = None\nbest_health = 0\nfor hero in party:\n    if hero.health > best_health:\n        best_health = hero.health\n        best_name = hero.name\nprint(best_name)'), 'needs_work', 'py.classes.case.zero'),
        ('forgets self.', C_REF.replace('self.health = health', 'health = health'), 'execution_error', ('error', 'AttributeError', 12)),
        ('Hero() made with one value', C_REF.replace('Hero(name, int(input()))', 'Hero(name)'), 'execution_error', ('error', 'TypeError', 10)),
        ('a hero made before the class', 'party = [Hero("Ada", 1)]\n' + C_REF, 'execution_error', ('error', 'NameError', 1)),
        ('a module the browser does not have', 'import pygame\n' + C_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'Pet': 'Hero', 'pets': 'party', 'kind': 'name', 'pet': 'hero'},
    claims=[
        ('predict: forgetting self. leaves no attribute', 'class Hero:\n    def __init__(self, name, health=10):\n        self.name = name\n        health = health\n\nnova = Hero("Nova")\nprint(nova.health)', [], ('AttributeError',)),
        ('similar example', sim('py.classes'), [], 'cat False\nowl False'),
    ],
)

M_REF = (
    'class Hero:\n    def __init__(self, name):\n        self.name = name\n        self.health = 10\n        self.potions = 2\n\n    def hit(self, damage):\n        self.health = max(0, self.health - damage)\n\n'
    '    def drink(self):\n        if self.potions > 0:\n            self.potions = self.potions - 1\n            self.health = min(10, self.health + 5)\n\n    def status(self):\n        return f"{self.name} {self.health}/10 potions: {self.potions}"\n\n'
    'hero = Hero(input())\ncommand = input()\nwhile command != "end":\n    if command == "hit":\n        hero.hit(int(input()))\n    elif command == "drink":\n        hero.drink()\n    print(hero.status())\n    command = input()\n')
FOREVER = M_REF.replace('while command != "end":', 'while True:')
METHODS = Spec(
    start='',
    reference=M_REF,
    creative=['name = input()\nhealth, potions = 10, 2\nwhile (command := input()) != "end":\n    if command == "hit":\n        health = max(0, health - int(input()))\n    elif potions:\n        potions -= 1\n        health = min(10, health + 5)\n    print(f"{name} {health}/10 potions: {potions}")'],
    wrong=[
        ('no top limit on health', M_REF.replace('min(10, self.health + 5)', 'self.health + 5'), 'needs_work', 'py.methods.case.hit-drink'),
        ('health can go below 0', M_REF.replace('max(0, self.health - damage)', 'self.health - damage'), 'needs_work', 'py.methods.case.knocked-out'),
        ('a drink with no potions left still heals', M_REF.replace('        if self.potions > 0:\n            self.potions = self.potions - 1\n            self.health = min(10, self.health + 5)\n', '        self.potions = self.potions - 1\n        self.health = min(10, self.health + 5)\n'), 'needs_work', 'py.methods.case.no-potions'),
        ('contrived: a hit when already hurt does nothing', M_REF.replace('        self.health = max(0, self.health - damage)\n', '        if self.health == 10:\n            self.health = max(0, self.health - damage)\n'), 'needs_work', 'py.methods.case.long'),
        ('contrived: shows the status when the first command is end', M_REF.replace('command = input()\nwhile', 'command = input()\nif command == "end":\n    print(hero.status())\nwhile'), 'needs_work', 'py.methods.case.quiet'),
        ('never stops at end', FOREVER, 'needs_work', ('missing_input', 'EOFError', line_of(FOREVER, '    command = input()'))),
        ('an attribute without self.', M_REF.replace('{self.name} {self.health}/10', '{self.name} {health}/10'), 'execution_error', ('error', 'NameError', line_of(M_REF, 'return f"{self.name}'))),
        ('a misspelt method', M_REF.replace('        hero.drink()', '        hero.drinks()'), 'execution_error', ('error', 'AttributeError', line_of(M_REF, '        hero.drink()'))),
        ('hit() has no damage parameter', M_REF.replace('def hit(self, damage):\n        self.health = max(0, self.health - damage)', 'def hit(self):\n        self.health = max(0, self.health - 1)'), 'execution_error', ('error', 'TypeError', line_of(M_REF, 'hero.hit(int(input()))'))),
        ('a module the browser does not have', 'import pygame\n' + M_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'Torch': 'Hero', 'torch': 'hero', 'recharge': 'drink', 'cells': 'potions'},
    claims=[
        ('predict: Kai is untouched by Nova\'s hit', 'class Hero:\n    def __init__(self):\n        self.health = 10\n\n    def take_hit(self, damage):\n        self.health = max(0, self.health - damage)\n\nnova = Hero()\nkai = Hero()\nnova.take_hit(4)\nprint(kai.health)', [], '10'),
        ('similar example', sim('py.methods'), [], '0 True'),
    ],
)

P_REF = ('class Item:\n    def __init__(self, name, weight):\n        self.name = name\n        self.weight = weight\n\nclass Pack:\n    def __init__(self, limit):\n        self.limit = limit\n        self.items = []\n\n'
         '    def weight(self):\n        return sum(item.weight for item in self.items)\n\n    def add(self, item):\n        if self.weight() + item.weight > self.limit:\n            return False\n        self.items.append(item)\n        return True\n\n'
         'class Hero:\n    def __init__(self, name, strength):\n        self.name = name\n        self.pack = Pack(strength)\n\nhero = Hero(input(), int(input()))\nfor n in range(int(input())):\n    item = Item(input(), int(input()))\n    if hero.pack.add(item):\n        print(item.name, "added")\n    else:\n        print(item.name, "too heavy")\n'
         'print(hero.name, "carries", hero.pack.weight())\nnames = [item.name for item in hero.pack.items]\nprint(", ".join(names) if names else "nothing")\n')
COMPOSITION = Spec(
    start='',
    reference=P_REF,
    creative=['name = input()\nlimit = int(input())\npacked = []\nload = 0\nfor n in range(int(input())):\n    thing, weight = input(), int(input())\n    if load + weight <= limit:\n        packed.append(thing)\n        load += weight\n        print(thing, "added")\n    else:\n        print(thing, "too heavy")\nprint(name, "carries", load)\nprint(", ".join(packed) or "nothing")'],
    wrong=[
        ('the pack counts items, not weight', P_REF.replace('if self.weight() + item.weight > self.limit:', 'if len(self.items) >= self.limit:'), 'needs_work', 'py.composition.case.mixed'),
        ('an exact fit refused', P_REF.replace('self.weight() + item.weight > self.limit', 'self.weight() + item.weight >= self.limit'), 'needs_work', 'py.composition.case.exactly'),
        ('an empty pack prints a blank line', P_REF.replace('print(", ".join(names) if names else "nothing")', 'print(", ".join(names))'), 'needs_work', 'py.composition.case.empty'),
        ('contrived: never more than two items', P_REF.replace('        if self.weight() + item.weight > self.limit:', '        if len(self.items) >= 2 or self.weight() + item.weight > self.limit:'), 'needs_work', 'py.composition.case.all-fit'),
        ('stops at the first item that is too heavy', P_REF.replace('        print(item.name, "too heavy")\n', '        print(item.name, "too heavy")\n        break\n'), 'needs_work', 'py.composition.case.skip-heavy'),
        ('asks the hero instead of the pack', P_REF.replace('if hero.pack.add(item):', 'if hero.add(item):'), 'execution_error', ('error', 'AttributeError', line_of(P_REF, 'if hero.pack.add(item):'))),
        ('weights left as text', P_REF.replace('Item(input(), int(input()))', 'Item(input(), input())'), 'execution_error', ('error', 'TypeError', line_of(P_REF, 'if self.weight() + item.weight'))),
        ('a misspelt class name', P_REF.replace('self.pack = Pack(strength)', 'self.pack = Pak(strength)'), 'execution_error', ('error', 'NameError', line_of(P_REF, 'self.pack = Pack(strength)'))),
        ('a module the browser does not have', 'import pygame\n' + P_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'Shelf': 'Pack', 'Room': 'Hero', 'shelf': 'pack', 'books': 'items', 'library': 'hero', 'hall': 'hero'},
    claims=[
        ('predict: a pack in the class body is shared', 'class Pack:\n    def __init__(self):\n        self.items = []\n\nclass Hero:\n    pack = Pack()\n\na = Hero()\nb = Hero()\na.pack.items.append("rope")\nprint(b.pack.items)', [], "['rope']"),
        ('similar example', sim('py.composition'), [], "['atlas'] []"),
    ],
)


T_REF = 'CARD = """=== {name} ===\nLevel {level} explorer\nItems: {items}"""\n\nname = input("Name? ")\nlevel = int(input("Level? "))\nreply = input("Items? ")\nitems = [item.strip() for item in reply.split(",") if item.strip()]\nif items:\n    listed = ", ".join(items) + " (" + str(len(items)) + ")"\nelse:\n    listed = "none"\nprint(CARD.format(name=name.upper(), level=level, items=listed))\n'
TEMPLATES = Spec(
    start='CARD = """=== {name} ===\nLevel {level} explorer\nItems: {items}"""\n',
    reference=T_REF,
    creative=['name, level, reply = input(), int(input()), input()\nfound = [x.strip() for x in reply.split(",")]\nfound = [x for x in found if x != ""]\nPAGE = """=== {0} ===\nLevel {1} explorer\nItems: {2}"""\nprint(PAGE.format(name.upper(), level, "none" if not found else ", ".join(found) + f" ({len(found)})"))'],
    wrong=[
        ('the name as typed', T_REF.replace('name=name.upper()', 'name=name'), 'needs_work', 'py.multiline-strings.case.two'),
        ('an empty reply counted as an item', T_REF.replace(' if item.strip()]', ']'), 'needs_work', 'py.multiline-strings.case.nothing'),
        ('contrived: no count for a single item', T_REF.replace('    listed = ", ".join(items) + " (" + str(len(items)) + ")"\n', '    listed = ", ".join(items) + (" (" + str(len(items)) + ")" if len(items) > 1 else "")\n'), 'needs_work', 'py.multiline-strings.case.one'),
        ('items not stripped', T_REF.replace('[item.strip() for item in reply.split(",") if item.strip()]', '[item for item in reply.split(",") if item]'), 'needs_work', 'py.multiline-strings.case.spaces'),
        ('the level kept as text', T_REF.replace('level = int(input("Level? "))', 'level = input("Level? ")'), 'needs_work', 'py.multiline-strings.case.long-name'),
        ('a gap left without a value', T_REF.replace(', items=listed)', ')'), 'execution_error', ('error', 'KeyError', 13)),
        ('a misspelt name', T_REF.replace('items=listed', 'items=lsted'), 'execution_error', ('error', 'NameError', 13)),
        ('a module the browser does not have', 'import pygame\n' + T_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'BADGE': 'CARD', 'title': 'name', 'who': 'items'},
    claims=[
        ('example', LESSONS['py.multiline-strings'].task('example').code, ['Kai', '3', 'the dock'], 'Dear Kai,\nYou found 3 keys today.\nSee you at the dock!'),
        ('predict: Ada, 1 and the gate', LESSONS['py.multiline-strings'].task('example').code, ['Ada', '1', 'the gate'], 'Dear Ada,\nYou found 1 keys today.\nSee you at the gate!'),
        ('discover: a gap without a value', 'print("Hi {name}".format())', [], ('KeyError',)),
        ('similar example', sim('py.multiline-strings'), [], '[ Lamp lighter ]\nearned by Nova\n[ Map maker ]\nearned by Bo'),
    ],
)


E_REF = 'def escape(text):\n    text = text.replace("&", "&amp;")\n    text = text.replace("<", "&lt;")\n    text = text.replace(">", "&gt;")\n    text = text.replace(\'"\', "&quot;")\n    return text\n\ncount = int(input("How many comments? "))\nprint("<ul>")\nfor n in range(count):\n    comment = input("Comment? ")\n    print("<li>" + escape(comment) + "</li>")\nprint("</ul>")\n'
ESCAPING = Spec(
    start='def escape(text):\n    return text\n',
    reference=E_REF,
    creative=['def escape(s):\n    for bad, good in [("&", "&amp;"), ("<", "&lt;"), (">", "&gt;"), (\'"\', "&quot;")]:\n        s = s.replace(bad, good)\n    return s\n\nn = int(input())\nrows = [escape(input()) for _ in range(n)]\nprint("<ul>")\nfor row in rows:\n    print(f"<li>{row}</li>")\nprint("</ul>")'],
    wrong=[
        ('no list around the comments', E_REF.replace('print("<ul>")\n', '').replace('print("</ul>")\n', ''), 'needs_work', 'py.escaping.case.plain'),
        ('only & changed', E_REF.replace('    text = text.replace("<", "&lt;")\n    text = text.replace(">", "&gt;")\n', ''), 'needs_work', 'py.escaping.case.tags'),
        ('& left as it is', E_REF.replace('    text = text.replace("&", "&amp;")\n', ''), 'needs_work', 'py.escaping.case.amp-first'),
        ('contrived: a < before a space left alone', E_REF.replace('    text = text.replace("<", "&lt;")\n', '    text = text.replace("< ", "@@").replace("<", "&lt;").replace("@@", "< ")\n'), 'needs_work', 'py.escaping.case.order'),
        ('quotation marks left as they are', E_REF.replace('    text = text.replace(\'"\', "&quot;")\n', ''), 'needs_work', 'py.escaping.case.quotes'),
        ('no list when there are no comments', E_REF.replace('print("<ul>")\nfor n in range(count):', 'if count > 0:\n    print("<ul>")\nfor n in range(count):').replace('print("</ul>")\n', 'if count > 0:\n    print("</ul>")\n'), 'needs_work', 'py.escaping.case.none'),
        ('escape() returns nothing', E_REF.replace('    return text\n', ''), 'execution_error', ('error', 'TypeError', 11)),
        ('a misspelt name', E_REF.replace('escape(comment)', 'escap(comment)'), 'execution_error', ('error', 'NameError', 12)),
        ('a module the browser does not have', 'import pygame\n' + E_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'safe_file_name': 'escape', 'name': 'comment'},
    claims=[
        ('example', LESSONS['py.escaping'].task('example').code, ['<i>Kai</i>'], '<h1>&lt;i&gt;Kai&lt;/i&gt;</h1>'),
        ('predict: Tom & Jo', LESSONS['py.escaping'].task('example').code, ['Tom & Jo'], '<h1>Tom &amp; Jo</h1>'),
        ('similar example', sim('py.escaping'), [], 'my_map-version_2'),
    ],
)


H_REF = 'def slug(name):\n    return name.lower().replace(" ", "-")\n\ndef link(name):\n    return \'<a href="\' + slug(name) + \'.html">\' + name + \'</a>\'\n\ntitle = input("Title? ")\ncount = int(input("How many places? "))\nprint("<h1>" + title + "</h1>")\nprint("<ul>")\nfor n in range(count):\n    place = input("Place? ")\n    print("<li>" + link(place) + "</li>")\nprint("</ul>")\n'
PAGES = Spec(
    start='def slug(name):\n    return name\n\ndef link(name):\n    return name\n',
    reference=H_REF,
    creative=['def slug(n):\n    return n.lower().replace(" ", "-")\n\ndef link(n):\n    return "<a href=\\"%s.html\\">%s</a>" % (slug(n), n)\n\nt = input()\nn = int(input())\nout = ["<h1>%s</h1>" % t, "<ul>"]\nfor i in range(n):\n    out.append("<li>%s</li>" % link(input()))\nprint("\\n".join(out + ["</ul>"]))'],
    wrong=[
        ('no heading', H_REF.replace('print("<h1>" + title + "</h1>")\n', ''), 'needs_work', 'py.html-as-text.case.two'),
        ('contrived: link() makes its own address, and slug() is unfinished', H_REF.replace('    return name.lower().replace(" ", "-")\n', '    return name\n').replace("'<a href=\"' + slug(name) + '.html\">'", "'<a href=\"' + name.lower().replace(\" \", \"-\") + '.html\">'"), 'needs_work', 'py.html-as-text.case.slug'),
        ('contrived: the list builds its own links, and link() leaves out .html', H_REF.replace("'.html\">' + name + '</a>'", "'\">' + name + '</a>'").replace('    print("<li>" + link(place) + "</li>")', '    print("<li>" + \'<a href="\' + slug(place) + \'.html">\' + place + "</a>" + "</li>")'), 'needs_work', 'py.html-as-text.case.link'),
        ('no list when there are no places', H_REF.replace('print("<ul>")\nfor n in range(count):', 'if count > 0:\n    print("<ul>")\nfor n in range(count):').replace('print("</ul>")\n', 'if count > 0:\n    print("</ul>")\n'), 'needs_work', 'py.html-as-text.case.none'),
        ('only the first space changed', H_REF.replace('.replace(" ", "-")', '.replace(" ", "-", 1)'), 'needs_work', 'py.html-as-text.case.long'),
        ('contrived: a name in capitals kept as it is', H_REF.replace('    return name.lower().replace(" ", "-")\n', '    if name.isupper():\n        return name.replace(" ", "-")\n    return name.lower().replace(" ", "-")\n'), 'needs_work', 'py.html-as-text.case.capitals'),
        ('a misspelt name', H_REF.replace('link(place)', 'lnk(place)'), 'execution_error', ('error', 'NameError', 13)),
        ('a module the browser does not have', 'import pygame\n' + H_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'file_name': 'slug', 'title': 'name'},
    claims=[
        ('example', LESSONS['py.html-as-text'].task('example').code, ['Tally'], '<h1>Tally</h1>\n<p>Welcome to Tally.</p>'),
        ('predict: Reef', LESSONS['py.html-as-text'].task('example').code, ['Reef'], '<h1>Reef</h1>\n<p>Welcome to Reef.</p>'),
        ('similar example', sim('py.html-as-text'), [], 'ship_log.txt\nmap_notes.txt'),
    ],
)


C_REF = 'tasks = []\nwhile True:\n    line = input("> ").strip()\n    if line == "":\n        print("type a command")\n        continue\n    word, _, rest = line.partition(" ")\n    if word == "quit":\n        print("bye")\n        break\n    elif word == "add":\n        tasks.append([rest, False])\n        print(f"added {len(tasks)}: {rest}")\n    elif word == "done":\n        if not rest.isdigit():\n            print("done needs a number")\n        elif not 1 <= int(rest) <= len(tasks):\n            print(f"no task {rest}")\n        else:\n            task = tasks[int(rest) - 1]\n            task[1] = True\n            print(f"done: {task[0]}")\n    elif word == "list":\n        if not tasks:\n            print("nothing to do")\n        for number, (text, finished) in enumerate(tasks, 1):\n            mark = "x" if finished else " "\n            print(f"{number}. [{mark}] {text}")\n    else:\n        print(f"unknown command: {word}")\n'
COMMANDS = Spec(
    start='tasks = []\n',
    reference=C_REF,
    creative=['todo = []\nrunning = True\nwhile running:\n    parts = input().split(" ", 1)\n    word = parts[0].strip()\n    rest = parts[1].strip() if len(parts) > 1 else ""\n    if word == "":\n        print("type a command")\n    elif word == "quit":\n        print("bye")\n        running = False\n    elif word == "add":\n        todo.append({"text": rest, "done": False})\n        print("added {}: {}".format(len(todo), rest))\n    elif word == "done":\n        try:\n            n = int(rest)\n        except ValueError:\n            print("done needs a number")\n            continue\n        if 1 <= n <= len(todo):\n            todo[n - 1]["done"] = True\n            print("done: {}".format(todo[n - 1]["text"]))\n        else:\n            print("no task {}".format(rest))\n    elif word == "list":\n        if len(todo) == 0:\n            print("nothing to do")\n        for i, t in enumerate(todo):\n            print("{}. [{}] {}".format(i + 1, "x" if t["done"] else " ", t["text"]))\n    else:\n        print("unknown command: " + word)'.replace('todo', 'jobs')],
    wrong=[
        ('a capital X for done', C_REF.replace('mark = "x" if finished else " "', 'mark = "X" if finished else " "'), 'needs_work', 'py.command-loop.case.basic'),
        ('unknown commands ignored', C_REF.replace('        print(f"unknown command: {word}")\n', '        pass\n'), 'needs_work', 'py.command-loop.case.mistakes'),
        ('nothing said for an empty list', C_REF.replace('        if not tasks:\n            print("nothing to do")\n', ''), 'needs_work', 'py.command-loop.case.empty'),
        ('only the first word of a task', C_REF.replace('        tasks.append([rest, False])\n        print(f"added {len(tasks)}: {rest}")', '        tasks.append([rest.split()[0], False])\n        print(f"added {len(tasks)}: {rest.split()[0]}")'), 'needs_work', 'py.command-loop.case.long-task'),
        ('a blank line taken for a command', C_REF.replace('    if line == "":\n        print("type a command")\n        continue\n', ''), 'needs_work', 'py.command-loop.case.blank'),
        ('task 0 allowed', C_REF.replace('elif not 1 <= int(rest) <= len(tasks):', 'elif int(rest) > len(tasks):'), 'needs_work', 'py.command-loop.case.zero'),
        ('no break after quit', C_REF.replace('        print("bye")\n        break\n', '        print("bye")\n'), 'needs_work', ('missing_input', 'EOFError', 3)),
        ('a misspelt name', C_REF.replace('print(f"done: {task[0]}")', 'print(f"done: {tsk[0]}")'), 'execution_error', ('error', 'NameError', 22)),
        ('a module the browser does not have', 'import pygame\n' + C_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'line': 'line', 'go': 'add'},
    claims=[
        ('example', LESSONS['py.command-loop'].task('example').code, ['say hi there', 'shout go', 'jump', 'stop'], "hi there\nGO!\nI don't know jump\nDone"),
        ('predict: shout hey, then stop', LESSONS['py.command-loop'].task('example').code, ['shout hey', 'stop'], 'HEY!\nDone'),
        ('similar example', sim('py.command-loop'), [], 'walking north\nyou see trees\nwalking west'),
    ],
)

globals().update({f'{k}_u10': v for k, v in make_tests('py.u10', {'py.string-methods': STRINGS, 'py.regex-basics': REGEX, 'py.regex-groups': GROUPS, 'py.validate-formats': VALIDATE},
                                                         ['Wordsmith', 'Pattern spotter', 'Code breaker', 'Form checker']).items()})
# Unit 10's project lessons, in a group of their own: one student doing all eight at once would pass the
# attempts limit (20 a minute) in the XP test, which is about one learner, not about the limit.
globals().update({f'{k}_u10_pages': v for k, v in make_tests('py.u10', {'py.multiline-strings': TEMPLATES, 'py.html-as-text': PAGES, 'py.escaping': ESCAPING, 'py.command-loop': COMMANDS},
                                                               ['Template maker', 'Page builder', 'Page guard', 'Command reader']).items() if k != 'test_the_unit_is_released_with_these_lessons'})


def test_unit_10_lists_its_eight_lessons_in_order():
    assert released_unit('py.u10').lessons == ['py.string-methods', 'py.regex-basics', 'py.regex-groups', 'py.validate-formats', 'py.multiline-strings', 'py.html-as-text', 'py.escaping', 'py.command-loop']
globals().update({f'{k}_u11': v for k, v in make_tests('py.u11', {'py.classes': CLASSES, 'py.methods': METHODS, 'py.composition': COMPOSITION},
                                                         ['Hero maker', 'Spellcaster', 'Outfitter']).items()})

APP_TASKS = "# The planner's data and rules: no input(), no print()\ndef add(tasks, text):\n    tasks.append([text, False])\n    return len(tasks)\n\ndef finish(tasks, number):\n    if 1 <= number <= len(tasks):\n        tasks[number - 1][1] = True\n        return tasks[number - 1][0]\n    return None\n\ndef summary(tasks):\n    done = 0\n    for text, finished in tasks:\n        if finished:\n            done = done + 1\n    return done, len(tasks)\n"
A_REF = 'from tasks import add, finish, summary\n\ntasks = []\nwhile True:\n    word, _, rest = input("> ").partition(" ")\n    if word == "quit":\n        print("bye")\n        break\n    elif word == "add":\n        print("added", add(tasks, rest))\n    elif word == "done":\n        if not rest.isdigit():\n            print("done needs a number")\n            continue\n        text = finish(tasks, int(rest))\n        if text is None:\n            print("no task", rest)\n        else:\n            print("done:", text)\n    elif word == "stats":\n        done, total = summary(tasks)\n        print(done, "of", total, "done")\n'
A_SINGLE = APP_TASKS + '\n' + A_REF.replace('from tasks import add, finish, summary\n', '')
APP = Spec(
    start='from tasks import add, finish, summary\n\ntasks = []\n',
    reference=A_REF,
    creative=['from tasks import add, finish, summary\n\nplan = []\nline = input()\nwhile line != "quit":\n    parts = line.split(" ", 1)\n    word, rest = parts[0], parts[1] if len(parts) > 1 else ""\n    if word == "add":\n        print("added", add(plan, rest))\n    elif word == "done":\n        try:\n            number = int(rest)\n        except ValueError:\n            print("done needs a number")\n        else:\n            text = finish(plan, number)\n            print("no task " + rest if text is None else "done: " + text)\n    elif word == "stats":\n        print("{} of {} done".format(*summary(plan)))\n    line = input()\nprint("bye")'.replace('plan', 'todo')],
    wrong=[
        ('stats written as a fraction', A_REF.replace('print(done, "of", total, "done")', 'print(f"{done}/{total}")'), 'needs_work', 'py.app-structure.case.session'),
        ('contrived: add() returns nothing, and main.py counts for itself', A_SINGLE.replace('    tasks.append([text, False])\n    return len(tasks)\n', '    tasks.append([text, False])\n').replace('        print("added", add(tasks, rest))', '        add(tasks, rest)\n        print("added", len(tasks))'), 'needs_work', 'py.app-structure.case.add'),
        ('contrived: finish() returns True, and main.py finds the text', A_SINGLE.replace('        return tasks[number - 1][0]\n', '        return True\n').replace('            print("done:", text)', '            print("done:", tasks[int(rest) - 1][0])'), 'needs_work', 'py.app-structure.case.finish'),
        ('finish() prints the message itself', A_SINGLE.replace('        tasks[number - 1][1] = True\n', '        tasks[number - 1][1] = True\n        print("done:", tasks[number - 1][0])\n').replace('        else:\n            print("done:", text)\n', ''), 'needs_work', 'py.app-structure.case.quiet'),
        ('summary() gives the total first', A_SINGLE.replace('    return done, len(tasks)', '    return len(tasks), done').replace('        done, total = summary(tasks)', '        total, done = summary(tasks)'), 'needs_work', 'py.app-structure.case.summary'),
        ('a word for a number taken as a missing task', A_REF.replace('            print("done needs a number")', '            print("no task", rest)'), 'needs_work', 'py.app-structure.case.mistakes'),
        ('nothing imported', A_REF.replace('from tasks import add, finish, summary\n', ''), 'execution_error', ('error', 'NameError', 9)),
        ('a module the browser does not have', 'import pygame\n' + A_REF, 'unsupported', ('unsupported', 'ModuleNotFoundError', 1)),
    ],
    renamed={'total_weight': 'summary', 'items': 'tasks', 'pack': 'tasks'},
    claims=[
        ('example, with scores.py', '# Working things out: nothing here asks or prints\ndef best(scores):\n    return max(scores) if scores else 0\n\ndef average(scores):\n    return sum(scores) / len(scores) if scores else 0\n' + '\n' + LESSONS['py.app-structure'].task('example').code.replace('from scores import best, average\n', ''), ['3', '10', '40', '25'], 'Best: 40\nAverage: 25.0'),
        ('predict: no games', '# Working things out: nothing here asks or prints\ndef best(scores):\n    return max(scores) if scores else 0\n\ndef average(scores):\n    return sum(scores) / len(scores) if scores else 0\n' + '\n' + LESSONS['py.app-structure'].task('example').code.replace('from scores import best, average\n', ''), ['0'], 'Best: 0\nAverage: 0'),
        ('similar example', sim('py.app-structure'), [], 'Pack weighs 5'),
    ],
    modules={'tasks.py': APP_TASKS},
)
globals().update({f'{k}_u11_app': v for k, v in make_tests('py.u11', {'py.app-structure': APP}, ['App builder']).items() if k != 'test_the_unit_is_released_with_these_lessons'})


def test_unit_11_lists_its_five_lessons_in_order():
    assert released_unit('py.u11').lessons == ['py.classes', 'py.methods', 'py.composition', 'py.app-structure', 'py.when-not-oop']


def test_unit_11_is_complete_with_the_reflection_lesson_last():
    # py.when-not-oop is self-reviewed (ENG-09); tests/test_self_review.py covers it.
    unit = released_unit('py.u11')
    assert unit.more_lessons_coming is False and unit.lessons[-1] == 'py.when-not-oop'
