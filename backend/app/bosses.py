"""Unit bosses (docs/plan/bosses.md): one Hushwarden at the end of each Python unit.

A boss fight is a few phases. Each phase is a short program checked exactly like a lesson challenge
with a browser check (browser_checks.py): the learner's browser runs it against the phase's cases, and
the server only compares the reports. Every case the program passes is one hit on the boss; every
phase has at least one hidden case, so the boss cannot be beaten by printing the visible answers.

The reward is the unit's seal, a badge, given once: when a learner who has finished every released
lesson of the unit sends programs that pass every phase. Fighting again gives nothing more, and no
boss gives XP: XP stays tied to lessons, which is what it measures. Content: content/bosses/<course>.json.
"""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from types import SimpleNamespace

from pydantic import Field, ValidationError
from sqlalchemy import select

from . import browser_checks
from .content import BROWSER_TESTS, CONTENT_DIR, ID, BrowserCheck, ContentError, Strict, Validator, check_errors
from .db import BadgeAward, Event, ReviewState, insert_once

BOSS_DIR = CONTENT_DIR / 'bosses'


class Phase(Strict):
    id: str = Field(pattern=r'^[a-z0-9]+(-[a-z0-9]+)*$', max_length=40)
    title: str = Field(min_length=1, max_length=60)
    # What the learner's code does in the fight, in one or two sentences.
    attack: str = Field(min_length=1, max_length=200)
    prompt: str = Field(min_length=1, max_length=800)
    starter: str = Field(max_length=2000)
    # The hint ladder, as for a challenge: a nudge, a bigger hint, the approach. Never a full solution.
    hints: list[str] = Field(default=[], max_length=3)
    # Tests only, never sent: a solution that passes, and a near miss that must not.
    reference: str
    wrong: str
    check: BrowserCheck


class Seal(Strict):
    id: str = Field(pattern=ID)
    version: int = Field(ge=1)
    title: str = Field(min_length=1, max_length=60)


class Companion(Strict):
    """The boss's pet, earned only by mastery on the first try (FIRST_TRY_SHARE). Kept as a badge, <unit>.companion."""
    id: str = Field(pattern=ID)
    version: int = Field(ge=1)
    name: str = Field(min_length=1, max_length=40)
    element: Literal['grove', 'tide', 'ember', 'storm']
    about: str = Field(min_length=1, max_length=200)


class Boss(Strict):
    id: str = Field(pattern=ID)
    unit: str = Field(pattern=ID)
    version: int = Field(ge=1)
    name: str = Field(min_length=1, max_length=60)
    region: str = Field(min_length=1, max_length=60)
    about: str = Field(min_length=1, max_length=200)
    intro: str = Field(min_length=1, max_length=400)
    defeat: str = Field(min_length=1, max_length=300)
    seal: Seal
    companion: Companion
    phases: list[Phase] = Field(min_length=1, max_length=3)

    def phase(self, phase_id):
        return next((p for p in self.phases if p.id == phase_id), None)

    def as_challenge(self, phase):
        """A phase in the shape content.check_errors and browser_checks.judge_check expect."""
        return SimpleNamespace(id=f'{self.id}.{phase.id}', validator=Validator(id=BROWSER_TESTS, version=1), check=phase.check)


class BossFile(Strict):
    course: str = Field(pattern=ID)
    bosses: list[Boss]


def load(catalog, lessons, root: Path = BOSS_DIR):
    """Every boss, by ID, validated against the catalog. Raises ContentError on any problem."""
    units = {unit.id: (course, unit) for course in catalog.courses for unit in course.units}
    badges = {lesson.badge.id for lesson in lessons.values() if lesson.badge}
    found, errors = {}, []
    for path in sorted(root.glob('*.json')):
        try:
            data = BossFile.model_validate_json(path.read_text())
        except ValidationError as error:
            errors.append(f'bosses/{path.name}: {error}')
            continue
        if path.stem != data.course:
            errors.append(f'bosses/{path.name}: must be named {data.course}.json')
        for boss in data.bosses:
            course, unit = units.get(boss.unit, (None, None))
            if not unit or course.id != data.course:
                errors.append(f'{boss.id}: {boss.unit} is not a unit of {data.course}')
            elif unit.status != 'released' or not unit.lessons:
                errors.append(f'{boss.id}: {boss.unit} has no released lessons to master yet')
            if boss.id != f'{boss.unit}.boss' or boss.seal.id != f'{boss.unit}.seal' or boss.companion.id != f'{boss.unit}.companion':
                errors.append(f'{boss.id}: a boss is <unit>.boss, its seal <unit>.seal and its companion <unit>.companion')
            if boss.id in found:
                errors.append(f'{boss.id}: one boss per unit')
            if boss.seal.id in badges or boss.companion.id in badges:
                errors.append(f'{boss.id}: seal {boss.seal.id} is already a lesson badge')
            if len({p.id for p in boss.phases}) != len(boss.phases):
                errors.append(f'{boss.id}: duplicate phase IDs')
            for phase in boss.phases:
                errors += check_errors(boss.as_challenge(phase))
                if not any(case.visibility == 'hidden' for case in phase.check.cases):
                    errors.append(f'{boss.id}.{phase.id}: needs a hidden case, so the visible answers alone cannot win')
            found[boss.id] = boss
    if errors:
        raise ContentError('Invalid boss content:\n- ' + '\n- '.join(errors))
    return found


def hits(boss):
    """The boss's health: one hit for every case of every phase."""
    return sum(len(phase.check.cases) for phase in boss.phases)


def summary(boss):
    return {'id': boss.id, 'unit': boss.unit, 'name': boss.name, 'region': boss.region, 'about': boss.about,
            'seal': {'id': boss.seal.id, 'title': boss.seal.title}, 'companion': companion_view(boss), 'hits': hits(boss), 'phases': len(boss.phases)}


def companion_view(boss):
    c = boss.companion
    return {'id': c.id, 'name': c.name, 'element': c.element, 'about': c.about}


def plan(boss):
    """What the page needs for the fight. No reference, no near miss, no hidden expected output."""
    return {**summary(boss), 'version': boss.version, 'intro': boss.intro, 'defeat': boss.defeat,
            'phases': [{'id': p.id, 'title': p.title, 'attack': p.attack, 'prompt': p.prompt, 'starter': p.starter,
                        'hints': p.hints, 'require': p.check.require, 'forbid': p.check.forbid,
                        'plan': {'lesson_id': f'{boss.id}.{p.id}', **browser_checks.check_plan(p.check)}}
                       for p in boss.phases]}


def judge(boss, phase, code, runs):
    return browser_checks.judge_check(f'{boss.id}.{phase.id}', phase.check, code, runs)


def ready(unit, done):
    """True when every released lesson of the unit is finished: the boss is the unit's last step."""
    return bool(unit.lessons) and all(lesson in done for lesson in unit.lessons)


def held(db, user_id):
    """Seal and companion IDs the learner holds, excluding corrected awards."""
    return set(db.scalars(select(BadgeAward.badge_id).where(BadgeAward.user_id == user_id, BadgeAward.source == 'boss',
                                                              BadgeAward.corrected.is_(None))))


# The companion: at least this share of the boss's cases passed on each phase's first try.
FIRST_TRY_SHARE = 0.9
# A learner who misses it gets a rematch: a new round of first tries opens a day after the last round began,
# or sooner, once they answer REMATCH_CARDS of the unit's review cards right in the Practice Arena.
REMATCH_DAYS = 1
REMATCH_CARDS = 3
FIRST_TRY = 'boss_first_try'
# Results that say something about the program. A service error (Python did not load) is no try at all.
COUNTED = {'passed', 'needs_work', 'execution_error'}


def _rounds(db, user_id, boss):
    """Each round of first tries: [{phase id: (passed, total, when)}], oldest first. Kept in the account
    events, one row per first try: '<boss id>.<phase id> r<round> <passed>/<total>'."""
    rounds = {}
    rows = db.scalars(select(Event).where(Event.user_id == user_id, Event.action == FIRST_TRY, Event.detail.like(f'{boss.id}.%')).order_by(Event.id))
    for row in rows:
        key, number, score = row.detail.split(' ')
        passed, total = (int(n) for n in score.split('/'))
        rounds.setdefault(int(number[1:]), {})[key.removeprefix(boss.id + '.')] = (passed, total, datetime.fromisoformat(row.created))
    return [rounds[n] for n in sorted(rounds)]


def _score(boss, round_):
    """(passed, earned, when the round began), or None while some phase has no first try yet."""
    if len(round_) < len(boss.phases):
        return None
    passed = sum(round_[p.id][0] for p in boss.phases)
    return passed, passed >= FIRST_TRY_SHARE * hits(boss), min(when for _, _, when in round_.values())


def reviewed(db, user_id, card_ids, since):
    """How many of these review cards were answered right, in the arena, after `since`. A card's last answer
    was right when its box went past 1, or it was answered once and right (review.answer: a miss sets box 1)."""
    if not card_ids:
        return 0
    rows = db.scalars(select(ReviewState).where(ReviewState.user_id == user_id, ReviewState.card_id.in_(card_ids)))
    return sum(1 for r in rows if datetime.fromisoformat(r.updated) > since and (r.box >= 2 or (r.seen == 1 and r.correct == 1)))


def _rematch(db, user_id, began, card_ids, now):
    """(open now, cards answered right so far, cards needed, when it opens anyway)."""
    need = min(REMATCH_CARDS, len(card_ids))
    done = reviewed(db, user_id, card_ids, began)
    opens = began + timedelta(days=REMATCH_DAYS)
    return now >= opens or (need > 0 and done >= need), min(done, need), need, opens


def record_try(db, user_id, boss, phase, result, card_ids=(), now=None):
    """Keep this run if it is the phase's first try in the current round. A new round (the rematch) opens
    once the last finished round fell short, and either a day has passed since it began or the learner has
    answered REMATCH_CARDS of the unit's review cards (card_ids) right since then. Call only once the unit
    is finished and the companion is not yet held. Returns True if kept."""
    if result['result'] not in COUNTED:
        return False
    now = now or datetime.now(timezone.utc)
    rounds = _rounds(db, user_id, boss)
    number = len(rounds)
    if rounds and phase.id in rounds[-1]:
        score = _score(boss, rounds[-1])
        if not score or score[1] or not _rematch(db, user_id, score[2], list(card_ids), now)[0]:
            return False
        number += 1
    elif not rounds:
        number = 1
    passed = sum(case['status'] == 'passed' for case in result.get('cases') or [])
    db.add(Event(user_id=user_id, action=FIRST_TRY, detail=f'{boss.id}.{phase.id} r{number} {passed}/{len(phase.check.cases)}', created=now.isoformat()))
    return True


def first_try(db, user_id, boss, card_ids=(), now=None):
    """How the latest round of first tries went: how many cases were right, whether that earns the
    companion, and if not, how the rematch opens: when, and how many review cards are answered of how many."""
    rounds = _rounds(db, user_id, boss)
    score = _score(boss, rounds[-1]) if rounds else None
    if not score:
        return {'passed': None, 'total': hits(boss), 'earned': False, 'rematch': None}
    passed, earned, began = score
    if earned:
        return {'passed': passed, 'total': hits(boss), 'earned': True, 'rematch': None}
    open_, done, need, opens = _rematch(db, user_id, began, list(card_ids), now or datetime.now(timezone.utc))
    return {'passed': passed, 'total': hits(boss), 'earned': False,
            'rematch': {'open': open_, 'at': opens.isoformat(timespec='minutes'), 'cards_right': done, 'cards_needed': need}}


def award_companion(db, user_id, boss):
    if db.scalar(select(BadgeAward.id).where(BadgeAward.user_id == user_id, BadgeAward.badge_id == boss.companion.id).limit(1)):
        return False
    return insert_once(db, BadgeAward, user_id=user_id, badge_id=boss.companion.id, badge_version=boss.companion.version, attempt_id=None, source='boss')


def award_seal(db, user_id, boss):
    """Give the seal once. Returns True if this call gave it. Never XP."""
    if db.scalar(select(BadgeAward.id).where(BadgeAward.user_id == user_id, BadgeAward.badge_id == boss.seal.id).limit(1)):
        return False
    return insert_once(db, BadgeAward, user_id=user_id, badge_id=boss.seal.id, badge_version=boss.seal.version, attempt_id=None, source='boss')
