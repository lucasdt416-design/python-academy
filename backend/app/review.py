"""The Practice Arena: spaced review cards (teaching-design.md sections 2.7 and 5).

Cards live in content/review/<course>.json, one or more per lesson, of five kinds: predict (what does it
print?), trace (what does a name hold?), order (put the lines in order), bug (which line is wrong?) and
fill (which piece completes the program? handoff 80: writing practice at the pace of a quick question).
Only cards from lessons the learner has finished are offered. Each card moves through boxes: a right
answer moves it on and brings it back later (1, 3, 7, then 30 days); a wrong answer brings it back
tomorrow. Nothing here changes XP, badges or progress, and nothing is ever taken away.

Answers stay on the server until the learner has answered: the page gets the options, or the lines in a
shuffled order, and never which one is right.
"""
import json
import random
from collections import Counter
from datetime import date, timedelta
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from .db import CompanionBond, ReviewState

INTERVALS = {1: 1, 2: 3, 3: 7, 4: 30}
SESSION = 5
TAME_AT = 5

# The arena companions (frontend/app/battle-rules.ts) and how many tamed creatures each needs to join.
# Bond (handoff 69): for each card answered right, the companion in front gets FRONT_POINTS and every
# other companion on the team BENCH_POINTS (half as much). The page turns points into levels and perks;
# the server only counts, so a point always means a right answer.
FRONT_POINTS = 2
BENCH_POINTS = 1
# The three starters (Wick, Nori, Quill) can each be the one picked before the first battle, and the pick
# is kept in the browser, so any of them may be in front from the start. Gifted companions (Bristle,
# Lumen, Shard, Riffle) are given by sidequests that are also kept in the browser only, so the server
# cannot see them either: they count from the start. A bond point still always means a right answer.
COMPANION_JOINS = {'pip': 0, 'wick': 0, 'nori': 0, 'quill': 0, 'embi': 5, 'glint': 8, 'mallet': 11,
                   'bristle': 0, 'lumen': 0, 'shard': 0, 'riffle': 0}

# One creature per unit. They are names for review sessions, nothing more: taming one means its
# unit's cards were answered right five times, not that the unit is mastered. Their pictures, elements
# and battle stats are in frontend/app/creatures.ts (handoff 67).
CREATURES = {
    'py.u01': ('Inkwisp', 'an ink bottle whose spirit crackles with static and writes in the air'),
    'py.u02': ('Forkfin', 'a shoal fish whose tail splits three ways, like an if, an elif and an else'),
    'py.u03': ('Rootloop', 'a vine serpent curled in a ring, chasing its own tail until told to stop'),
    'py.u04': ('Shelfmole', 'a mole with a cabinet of labelled drawers grown into its back'),
    'py.u05': ('Echobell', 'a storm bell that stays silent until it is called, then answers'),
    'py.u06': ('Snagback', 'a cinder beetle whose burrs catch every error that falls on it'),
    'py.u07': ('Kitshell', 'a harbour crab that lives in a stack of borrowed crates'),
    'py.u08': ('Twicewatch', 'a standing stone with two eyes that checks everything twice'),
    'py.u09': ('Keepfin', 'a deep-water fish whose lure is a jar with a saved page inside'),
    'py.u10': ('Glyphweaver', 'a lantern spider whose web lights up where the letters match'),
    'py.u11': ('Tesserstag', 'a stag forged from separate plates, bolted into one'),
    'py.u12': ('Archwarden', 'a walking arch held together by its keystone eye'),
    'cs.u01': ('Flickerray', 'a storm ray whose wing spots flick on and off like bits'),
    'cs.u03': ('Bisquid', 'a squid that finds things by splitting the dark in half'),
}


# The gap in a fill card's code; the page shows it, and each option is what could go there.
BLANK = '____'


class Card(BaseModel):
    model_config = ConfigDict(extra='forbid')
    id: str
    lesson: str
    kind: Literal['predict', 'trace', 'order', 'bug', 'fill']
    prompt: str = Field(min_length=1)
    why: str = Field(min_length=1)
    code: str | None = None
    options: list[str] = []
    answer: int | None = None
    lines: list[str] = []
    inputs: list[str] = []
    expected: str | None = None
    probe: str | None = None
    fixed: str | None = None


def load(root, lessons):
    """Every review card, checked: a real lesson, a unique ID, and an answer the card can hold."""
    cards, errors = {}, []
    for path in sorted(Path(root).glob('*.json')):
        for raw in json.loads(path.read_text())['cards']:
            card = Card(**raw)
            if card.id in cards:
                errors.append(f'{card.id} is used twice')
            if card.lesson not in lessons or not card.id.startswith(card.lesson + '.review.'):
                errors.append(f'{card.id} is not for a real lesson')
            if card.kind == 'order':
                if len(card.lines) < 3 or len(set(card.lines)) != len(card.lines) or card.expected is None:
                    errors.append(f'{card.id} needs three or more different lines and an expected output')
            elif card.kind == 'fill' and (card.code or '').count(BLANK) != 1:
                errors.append(f'{card.id} needs exactly one {BLANK} in its code')
            elif not (card.code and len(card.options) >= 2 and len(set(card.options)) == len(card.options) and card.answer is not None and 0 <= card.answer < len(card.options)):
                errors.append(f'{card.id} needs code, different options and an answer among them')
            cards[card.id] = card
    if errors:
        raise ValueError('Invalid review cards:\n- ' + '\n- '.join(errors))
    return cards


def public(card, rng):
    """What the page may see before the learner answers."""
    shown = {'id': card.id, 'lesson': card.lesson, 'kind': card.kind, 'prompt': card.prompt}
    if card.kind == 'order':
        lines = card.lines[:]
        while lines == card.lines:
            rng.shuffle(lines)
        shown.update(lines=lines, expected=card.expected, inputs=card.inputs)
    else:
        shown.update(code=card.code, options=card.options)
    return shown


def unit_of(lesson_id, catalog):
    return next((u.id for c in catalog.courses for u in c.units if lesson_id in u.lessons), None)


def tamed(states, cards, catalog):
    by_unit = Counter()
    for s in states.values():
        card = cards.get(s.card_id)
        if card:
            by_unit[unit_of(card.lesson, catalog)] += s.correct
    return [u for u in CREATURES if by_unit[u] >= TAME_AT]


def bonds(db, user_id):
    """Bond points for every companion, joined or not (0 when none yet)."""
    have = {b.companion: b.points for b in db.scalars(select(CompanionBond).where(CompanionBond.user_id == user_id))}
    return {c: have.get(c, 0) for c in COMPANION_JOINS}


def team(db, user_id, cards, catalog):
    """The companions that have joined the learner's team (by creatures tamed, as on the page)."""
    states = {s.card_id: s for s in db.scalars(select(ReviewState).where(ReviewState.user_id == user_id))}
    have = len(tamed(states, cards, catalog))
    return [c for c, at in COMPANION_JOINS.items() if at <= have]


# Before the starter pick and gifts (handoff 69), the team was fixed: this is who stood behind the one
# in front when a page sends no team.
LEGACY_JOINS = {'pip': 0, 'wick': 0, 'nori': 1, 'quill': 3}


def legacy_team(db, user_id, cards, catalog):
    states = {s.card_id: s for s in db.scalars(select(ReviewState).where(ReviewState.user_id == user_id))}
    have = len(tamed(states, cards, catalog))
    return [c for c, at in LEGACY_JOINS.items() if at <= have]


def session(db, user_id, cards, catalog, completed, today, unit=None):
    """Up to SESSION cards: those due first, then ones never seen, then (only if nothing is due) some
    to practise ahead. Mixed across lessons, so it is the right idea that has to be chosen.
    With a unit (a region battle from the map, handoff 74), only that unit's cards, against its creature."""
    states = {s.card_id: s for s in db.scalars(select(ReviewState).where(ReviewState.user_id == user_id))}
    open_cards = [c for c in cards.values() if c.lesson in completed and (unit is None or unit_of(c.lesson, catalog) == unit)]
    rng = random.Random(f'{user_id}:{today.isoformat()}')
    due = sorted((c for c in open_cards if c.id in states and states[c.id].due <= today.isoformat()), key=lambda c: (states[c.id].due, states[c.id].box))
    new = [c for c in open_cards if c.id not in states]
    rng.shuffle(new)
    # Different lessons first: one new card per lesson, then the rest.
    seen_lessons, spread = set(), []
    for c in new:
        if c.lesson not in seen_lessons:
            spread.append(c)
            seen_lessons.add(c.lesson)
    new = spread + [c for c in new if c not in spread]
    chosen = (due + new)[:SESSION]
    ahead = False
    if not chosen:
        later = sorted((c for c in open_cards if c.id in states), key=lambda c: states[c.id].due)
        chosen, ahead = later[:SESSION], bool(later)
    rng.shuffle(chosen)
    units = Counter(unit_of(c.lesson, catalog) for c in chosen)
    unit = unit if unit is not None and chosen else units.most_common(1)[0][0] if units else None
    name, about = CREATURES.get(unit, ('', ''))
    return {'cards': [public(c, rng) for c in chosen], 'due': len(due), 'ahead': ahead, 'unlocked': bool(open_cards),
            'creature': {'unit': unit, 'name': name, 'about': about} if unit else None,
            'tamed': tamed(states, cards, catalog), 'creatures': [{'unit': u, 'name': n, 'about': a} for u, (n, a) in CREATURES.items()],
            'bonds': bonds(db, user_id)}


def answer(db, user_id, card, choice, lines, today, companion=None, team=()):
    """Marks one answer, moves the card through its boxes, and says what was right and why. With the
    companion that was in front (already checked to be on the team), a right answer adds FRONT_POINTS to
    its bond and BENCH_POINTS to every other teammate's."""
    right = lines == card.lines if card.kind == 'order' else choice == card.answer
    state = db.get(ReviewState, (user_id, card.id))
    if state is None:
        state = ReviewState(user_id=user_id, card_id=card.id, box=0, seen=0, correct=0, due=today.isoformat())
        db.add(state)
    state.box = min(state.box + 1, 4) if right else 1
    days = INTERVALS[state.box] if right else 1
    state.due = (today + timedelta(days=days)).isoformat()
    state.seen += 1
    state.correct += int(right)
    shown = {'correct': right, 'why': card.why, 'back_in_days': days}
    shown.update({'lines': card.lines} if card.kind == 'order' else {'answer': card.answer})
    if companion is not None:
        points = {}
        for c in dict.fromkeys([companion, *team]):
            bond = db.get(CompanionBond, (user_id, c))
            if bond is None:
                bond = CompanionBond(user_id=user_id, companion=c, points=0)
                db.add(bond)
            if right:
                bond.points += FRONT_POINTS if c == companion else BENCH_POINTS
            points[c] = bond.points
        shown['bond'] = {'companion': companion, 'points': points[companion]}
        shown['bonds'] = points
    return shown
