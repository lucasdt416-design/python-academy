"""Unit bosses (docs/plan/bosses.md): one Hushwarden at the end of each Python unit.

A boss fight is a few phases. Each phase is a short program checked exactly like a lesson challenge
with a browser check (browser_checks.py): the learner's browser runs it against the phase's cases, and
the server only compares the reports. Every case the program passes is one hit on the boss; every
phase has at least one hidden case, so the boss cannot be beaten by printing the visible answers.

The reward is the unit's seal, a badge, given once: when a learner who has finished every released
lesson of the unit sends programs that pass every phase. Fighting again gives nothing more, and no
boss gives XP: XP stays tied to lessons, which is what it measures. Content: content/bosses/<course>.json.
"""
from pathlib import Path
from types import SimpleNamespace

from pydantic import Field, ValidationError
from sqlalchemy import select

from . import browser_checks
from .content import BROWSER_TESTS, CONTENT_DIR, ID, BrowserCheck, ContentError, Strict, Validator, check_errors
from .db import BadgeAward, insert_once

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
            if boss.id != f'{boss.unit}.boss' or boss.seal.id != f'{boss.unit}.seal':
                errors.append(f'{boss.id}: a boss is <unit>.boss and its seal <unit>.seal')
            if boss.id in found:
                errors.append(f'{boss.id}: one boss per unit')
            if boss.seal.id in badges:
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
            'seal': {'id': boss.seal.id, 'title': boss.seal.title}, 'hits': hits(boss), 'phases': len(boss.phases)}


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


def sealed(db, user_id):
    """Seal IDs the learner holds, excluding corrected awards."""
    return set(db.scalars(select(BadgeAward.badge_id).where(BadgeAward.user_id == user_id, BadgeAward.badge_id.like('%.seal'),
                                                              BadgeAward.corrected.is_(None))))


def award_seal(db, user_id, boss):
    """Give the seal once. Returns True if this call gave it. Never XP."""
    if db.scalar(select(BadgeAward.id).where(BadgeAward.user_id == user_id, BadgeAward.badge_id == boss.seal.id).limit(1)):
        return False
    return insert_once(db, BadgeAward, user_id=user_id, badge_id=boss.seal.id, badge_version=boss.seal.version, attempt_id=None, source='boss')
