"""Unit bosses (docs/plan/bosses.md): content, honesty of every phase, and the once-only seal.

Every phase is a browser check, so these tests run the authored programs the way the browser worker
would (case_runner.py) and send the reports through the real judge.
"""
import json
import os
from datetime import datetime, timedelta
from pathlib import Path
from itertools import combinations

import pytest
# First: it sets the test environment (SESSION_SECRET, the database) before the app is imported.
from test_unit2_lessons import HEADERS, client  # noqa: F401, I001
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import bosses, browser_checks
from app.db import BadgeAward, Event, XpAward
from fastapi.testclient import TestClient

from app.main import BOSSES, CATALOG, CONTENT, UNITS, app, engine
from case_runner import reports
from test_profiles import sign_in

PHASES = [(boss_id, phase.id) for boss_id, boss in BOSSES.items() for phase in boss.phases]


def runner(boss, phase):
    """A stand-in lesson so case_runner can run a phase's cases."""
    challenge = boss.as_challenge(phase)
    challenge.modules = {}
    return type('L', (), {'task': staticmethod(lambda kind: challenge)})


def run(boss_id, phase_id, *programs):
    boss = BOSSES[boss_id]
    phase = boss.phase(phase_id)
    return [bosses.judge(boss, phase, code, found) for code, found in zip(programs, reports(runner(boss, phase), list(programs)))]


def runs(boss_id, phase_id, code):
    boss = BOSSES[boss_id]
    phase = boss.phase(phase_id)
    return [{**r.model_dump(), **({'returned': r.returned} if r.returned is not None else {})} for r in reports(runner(boss, phase), [code])[0]]


def test_every_released_python_unit_with_lessons_to_master_has_one_boss_except_the_final_project():
    python = next(c for c in CATALOG.courses if c.id == 'py')
    want = {u.id for u in python.units if u.status == 'released' and u.id != 'py.u12'}
    assert {b.unit for b in BOSSES.values()} == want


@pytest.mark.parametrize('boss_id,phase_id', PHASES)
def test_the_reference_wins_and_the_near_miss_and_the_starter_do_not(boss_id, phase_id):
    phase = BOSSES[boss_id].phase(phase_id)
    good, wrong, starter = run(boss_id, phase_id, phase.reference, phase.wrong, phase.starter)
    assert good['result'] == 'passed', good
    assert not wrong['passed'] and not starter['passed']


@pytest.mark.parametrize('boss_id,phase_id', PHASES)
def test_no_hint_or_set_of_hints_wins_a_phase(boss_id, phase_id):
    phase = BOSSES[boss_id].phase(phase_id)
    programs = [phase.starter + '\n'.join(combo) + '\n' for n in range(1, len(phase.hints) + 1) for combo in combinations(phase.hints, n)]
    for result in run(boss_id, phase_id, *programs):
        assert not result['passed']


@pytest.mark.parametrize('boss_id,phase_id', PHASES)
def test_printing_the_visible_answers_does_not_win(boss_id, phase_id):
    """Every phase has a hidden case, so a program that only knows the visible cases loses."""
    phase = BOSSES[boss_id].phase(phase_id)
    visible = [c for c in phase.check.cases if c.visibility == 'visible' and c.expected is not None]
    if not visible:
        pytest.skip('this phase checks returned values or tests, not printed output')
    lines = ''.join(f'if __reply == {c.inputs!r}:\n    print({c.expected!r}, end="")\n' for c in visible)
    cheat = 'import builtins\n__reply = []\ntry:\n    while True:\n        __reply.append(input())\nexcept EOFError:\n    pass\n' + lines
    assert not run(boss_id, phase_id, cheat)[0]['passed']


def test_the_plan_never_holds_a_solution_or_a_hidden_answer():
    for boss in BOSSES.values():
        plan = bosses.plan(boss)
        text = json.dumps(plan)
        for phase, shown in zip(boss.phases, plan['phases']):
            assert json.dumps(phase.reference) not in text and 'reference' not in shown and 'wrong' not in shown
            for case in shown['plan']['cases']:
                if case['visibility'] == 'hidden':
                    assert 'expected' not in case and 'returns' not in case


def test_a_boss_has_one_hit_per_case_and_the_page_gets_runnable_plans(client):
    listing = client.get('/api/bosses').json()['bosses']
    assert [b['id'] for b in listing] == list(BOSSES)
    assert all(b['state'] == 'preview' for b in listing)
    plan = client.get('/api/bosses/py.u03.boss').json()
    assert plan['hits'] == sum(len(p['plan']['cases']) for p in plan['phases'])
    assert plan['name'] == 'The Endless Wheel' and plan['phases'][0]['plan']['time_limit_ms'] == 3000
    assert client.get('/api/bosses/py.u99.boss').status_code == 404


def test_a_phase_is_judged_without_signing_in_and_saves_nothing(client):
    phase = BOSSES['py.u03.boss'].phases[0]
    result = client.post('/api/bosses/py.u03.boss/check', json={'phase_id': phase.id, 'code': phase.reference, 'runs': runs('py.u03.boss', phase.id, phase.reference)}, headers=HEADERS).json()
    assert result['passed'] and len(result['cases']) == 4
    wrong = client.post('/api/bosses/py.u03.boss/check', json={'phase_id': phase.id, 'code': phase.wrong, 'runs': runs('py.u03.boss', phase.id, phase.wrong)}, headers=HEADERS).json()
    assert not wrong['passed'] and wrong['rule'].startswith('py.u03.boss.one-per-head.case.')
    assert client.post('/api/bosses/py.u03.boss/check', json={'phase_id': 'nope', 'code': '', 'runs': []}, headers=HEADERS).status_code == 404


def finish_unit(uid, unit_id):
    with Session(engine) as db:
        for lesson_id in UNITS[unit_id].lessons:
            challenge = CONTENT[lesson_id].task('challenge')
            db.add(XpAward(user_id=uid, task_id=challenge.id, task_version=challenge.version, xp=100, source='practice'))
        db.commit()


def seal_body(boss_id, wrong_phase=None):
    boss = BOSSES[boss_id]
    return {'phases': [{'phase_id': p.id, 'code': (p.wrong if p.id == wrong_phase else p.reference),
                        'runs': runs(boss_id, p.id, p.wrong if p.id == wrong_phase else p.reference)} for p in boss.phases]}


def seals(uid):
    with Session(engine) as db:
        return db.scalar(select(func.count()).select_from(BadgeAward).where(BadgeAward.user_id == uid, BadgeAward.badge_id.like('%.seal')))


def xp(uid):
    with Session(engine) as db:
        return db.scalar(select(func.coalesce(func.sum(XpAward.xp), 0)).where(XpAward.user_id == uid))


def test_the_seal_is_for_mastery_once_and_never_xp(client):
    body = seal_body('py.u03.boss')
    assert TestClient(app).post('/api/bosses/py.u03.boss/seal', json=body, headers=HEADERS).status_code == 401
    uid = sign_in(client)
    # The boss closes the unit: before every lesson is done, there is no seal to win.
    assert client.get('/api/bosses/py.u03.boss').json()['state'] == 'locked'
    assert client.post('/api/bosses/py.u03.boss/seal', json=body, headers=HEADERS).status_code == 403
    finish_unit(uid, 'py.u03')
    before = xp(uid)
    assert client.get('/api/bosses/py.u03.boss').json()['state'] == 'ready'
    # A phase that does not pass wins nothing, whatever the page claims.
    lost = client.post('/api/bosses/py.u03.boss/seal', json=seal_body('py.u03.boss', wrong_phase='growing-blows'), headers=HEADERS).json()
    assert lost['sealed'] is False and seals(uid) == 0
    won = client.post('/api/bosses/py.u03.boss/seal', json=body, headers=HEADERS).json()
    assert won['sealed'] and won['new'] and won['seal']['title'] == 'Seal of the Wheelwood'
    again = client.post('/api/bosses/py.u03.boss/seal', json=body, headers=HEADERS).json()
    assert again['sealed'] and not again['new']
    assert seals(uid) == 1 and xp(uid) == before
    assert client.get('/api/bosses/py.u03.boss').json()['state'] == 'sealed'
    # Phases must come one per phase, in order.
    swapped = {'phases': list(reversed(body['phases']))}
    assert client.post('/api/bosses/py.u03.boss/seal', json=swapped, headers=HEADERS).status_code == 400


def test_reports_from_a_page_that_ran_other_cases_are_a_service_error():
    boss = BOSSES['py.u01.boss']
    phase = boss.phases[0]
    result = bosses.judge(boss, phase, phase.reference, [browser_checks.CaseRun(id='ada', status='ok', output='Ada lights the lamp!')])
    assert result['result'] == 'service_error'


def test_the_class_construct_is_found_by_parsing():
    import ast
    assert 'class' in browser_checks.constructs(ast.parse('class A:\n    pass\n'))
    assert 'class' not in browser_checks.constructs(ast.parse('a = 1\n'))


RECORDING = Path(__file__).resolve().parents[2] / 'frontend/tests/fixtures/bosses-api.json'


def build_recording(client):
    """What frontend/tests/bosses.spec.ts answers with, taken from the real API: a student who has finished
    unit 3 and gets every case right on the first try, so the seal brings the companion."""
    def judged(phase_id, code):
        return client.post('/api/bosses/py.u03.boss/check', json={'phase_id': phase_id, 'code': code, 'runs': runs('py.u03.boss', phase_id, code)}, headers=HEADERS).json()
    first, second = BOSSES['py.u03.boss'].phases
    preview = {'list': client.get('/api/bosses').json()}
    uid = sign_in(client)
    finish_unit(uid, 'py.u03')
    recording = {**preview, 'plan': client.get('/api/bosses/py.u03.boss').json(),
                 'first_right': judged(first.id, first.reference), 'second_right': judged(second.id, second.reference),
                 'first_wrong': judged(first.id, first.wrong),
                 'outputs': {'first_wrong': [r['output'] for r in runs('py.u03.boss', first.id, first.wrong)],
                             'first_right': [r['output'] for r in runs('py.u03.boss', first.id, first.reference)],
                             'second_right': [r['output'] for r in runs('py.u03.boss', second.id, second.reference)]}}
    recording['sealed'] = client.post('/api/bosses/py.u03.boss/seal', json=seal_body('py.u03.boss'), headers=HEADERS).json()
    return recording


def test_the_recorded_boss_answers_are_the_real_api(client):
    """To rewrite: WRITE_BOSSES=1 python -m pytest -q tests/test_bosses.py"""
    found = build_recording(client)
    if os.environ.get('WRITE_BOSSES') == '1':
        RECORDING.write_text(json.dumps(found, indent=1) + '\n')
    assert json.loads(RECORDING.read_text()) == found


def check(client, boss_id, phase, code):
    return client.post(f'/api/bosses/{boss_id}/check', json={'phase_id': phase.id, 'code': code, 'runs': runs(boss_id, phase.id, code)}, headers=HEADERS).json()


def test_later_bosses_fight_in_three_waves_and_early_ones_in_two():
    assert {b.unit: len(b.phases) for b in BOSSES.values()} == {f'py.u{n:02d}': 2 if n <= 5 else 3 for n in range(1, 12)}


def test_every_boss_has_its_own_companion():
    names = [b.companion.name for b in BOSSES.values()]
    assert len(set(names)) == len(names) == 11


def test_a_perfect_first_try_earns_the_companion_with_the_seal(client):
    uid = sign_in(client)
    finish_unit(uid, 'py.u03')
    for phase in BOSSES['py.u03.boss'].phases:
        assert check(client, 'py.u03.boss', phase, phase.reference)['first_try'] is True
    won = client.post('/api/bosses/py.u03.boss/seal', json=seal_body('py.u03.boss'), headers=HEADERS).json()
    assert won['first_try'] == {'passed': 7, 'total': 7, 'earned': True, 'rematch': None}
    assert won['companion']['name'] == 'Spindle' and won['companion']['new'] and won['companion']['held']
    assert client.get('/api/bosses/py.u03.boss').json()['companion_held'] is True
    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(XpAward).where(XpAward.source == 'boss')) == 0


def test_a_missed_first_try_still_seals_but_the_companion_waits_for_a_rematch(client):
    uid = sign_in(client)
    finish_unit(uid, 'py.u03')
    first, second = BOSSES['py.u03.boss'].phases
    assert check(client, 'py.u03.boss', first, first.wrong)['first_try'] is True
    # Only the first try counts: getting it right next is how you win the fight, not the companion.
    assert check(client, 'py.u03.boss', first, first.reference)['first_try'] is False
    assert check(client, 'py.u03.boss', second, second.reference)['first_try'] is True
    won = client.post('/api/bosses/py.u03.boss/seal', json=seal_body('py.u03.boss'), headers=HEADERS).json()
    assert won['sealed'] and not won['companion']['held']
    rematch = won['first_try']['rematch']
    assert won['first_try']['passed'] == 4 and not won['first_try']['earned']
    assert not rematch['open'] and (rematch['cards_right'], rematch['cards_needed']) == (0, bosses.REMATCH_CARDS)
    # A rematch opens a day after the round began: before that nothing counts, then each phase's next run does.
    assert check(client, 'py.u03.boss', first, first.reference)['first_try'] is False
    with Session(engine) as db:
        for row in db.scalars(select(Event).where(Event.user_id == uid, Event.action == bosses.FIRST_TRY)):
            row.created = (datetime.fromisoformat(row.created) - timedelta(days=bosses.REMATCH_DAYS)).isoformat()
        db.commit()
    for phase in (first, second):
        assert check(client, 'py.u03.boss', phase, phase.reference)['first_try'] is True
    again = client.post('/api/bosses/py.u03.boss/seal', json=seal_body('py.u03.boss'), headers=HEADERS).json()
    assert not again['new'] and again['companion']['new'] and again['first_try']['earned']


def test_first_tries_count_only_once_the_unit_is_finished(client):
    sign_in(client)
    phase = BOSSES['py.u03.boss'].phases[0]
    assert 'first_try' not in check(client, 'py.u03.boss', phase, phase.wrong)
    signed_out = TestClient(app).post('/api/bosses/py.u03.boss/check', json={'phase_id': phase.id, 'code': phase.wrong, 'runs': runs('py.u03.boss', phase.id, phase.wrong)}, headers=HEADERS).json()
    assert 'first_try' not in signed_out


def test_a_run_python_could_not_start_is_no_try():
    boss = BOSSES['py.u03.boss']
    assert bosses.record_try(None, 1, boss, boss.phases[0], {'result': 'service_error'}) is False


def test_answering_the_units_review_cards_opens_the_rematch_sooner(client):
    from app.db import ReviewState
    from app.main import unit_cards
    uid = sign_in(client)
    finish_unit(uid, 'py.u03')
    boss = BOSSES['py.u03.boss']
    first, second = boss.phases
    check(client, 'py.u03.boss', first, first.wrong)
    check(client, 'py.u03.boss', second, second.reference)
    assert check(client, 'py.u03.boss', first, first.reference)['first_try'] is False
    cards = unit_cards(boss)
    assert len(cards) >= bosses.REMATCH_CARDS
    with Session(engine) as db:
        # Two right and one wrong (a miss sets box 1 after earlier answers) are not enough yet.
        db.add(ReviewState(user_id=uid, card_id=cards[0], box=2, due='2099-01-01', seen=2, correct=2))
        db.add(ReviewState(user_id=uid, card_id=cards[1], box=1, due='2099-01-01', seen=1, correct=1))
        db.add(ReviewState(user_id=uid, card_id=cards[2], box=1, due='2099-01-01', seen=2, correct=1))
        db.commit()
    shown = client.get('/api/bosses/py.u03.boss').json()['first_try']['rematch']
    assert (shown['open'], shown['cards_right']) == (False, 2)
    assert check(client, 'py.u03.boss', first, first.reference)['first_try'] is False
    with Session(engine) as db:
        db.get(ReviewState, (uid, cards[2])).box = 2
        db.get(ReviewState, (uid, cards[2])).correct = 2
        db.commit()
    assert client.get('/api/bosses/py.u03.boss').json()['first_try']['rematch']['open'] is True
    for phase in (first, second):
        assert check(client, 'py.u03.boss', phase, phase.reference)['first_try'] is True
    won = client.post('/api/bosses/py.u03.boss/seal', json=seal_body('py.u03.boss'), headers=HEADERS).json()
    assert won['companion']['new']
