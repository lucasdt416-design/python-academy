"""Profiles (/api/profile): an avatar from fixed choices, an optional nickname, and a progress summary.

Only the signed-in person can read or change their own profile; nothing in it is shown to anyone else.
"""
import json
from datetime import date

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

import test_unit2_lessons as helpers
from app import profiles
from app.db import Event, Profile, User, XpAward
from app.main import CATALOG, engine
from lesson_suite import attempt
from test_unit2_lessons import client  # noqa: F401

AVATAR = {'skin': 'honey', 'hair': 'curly', 'hair_colour': 'teal', 'outfit': 'moss', 'item': 'map'}


def sign_in(client, role='student'):
    cookie = helpers.sign_in_student()
    with Session(engine) as db:
        user = db.scalars(select(User).order_by(User.id.desc())).first()
        user.role = role
        uid = user.id
        db.commit()
    client.cookies.set('session', cookie, domain='testserver.local', path='/')
    return uid


def test_signed_out_and_unenrolled_people_have_no_profile(client):
    assert client.get('/api/profile').status_code == 401
    assert client.put('/api/profile', json={'nickname': '', 'avatar': AVATAR}, headers=helpers.HEADERS).status_code == 401
    sign_in(client, 'pending')
    assert client.get('/api/profile').status_code == 403
    assert client.put('/api/profile', json={'nickname': '', 'avatar': AVATAR}, headers=helpers.HEADERS).status_code == 403


def test_a_new_student_sees_the_default_avatar_and_their_progress(client):
    sign_in(client)
    p = client.get('/api/profile').json()
    assert (p['saved'], p['nickname'], p['avatar']) == (False, '', profiles.DEFAULT_AVATAR)
    assert p['xp'] == 0 and p['level'] == {'number': 1, 'title': 'Explorer', 'xp_into_level': 0, 'xp_for_next': 600}
    assert p['completed'] == 0 and p['released'] == 66 and len(p['units']) == 14
    assert p['units'][0] == {'id': 'py.u01', 'title': 'Build Your Own Adventure', 'done': 0, 'total': 5, 'more_coming': False}
    assert p['choices'] == profiles.AVATAR_CHOICES and p['streak'] == 0 and p['active_days'] == []


def test_saving_keeps_the_choices_and_records_an_event_without_the_nickname(client):
    uid = sign_in(client)
    r = client.put('/api/profile', json={'nickname': '  Nova   the  brave ', 'avatar': AVATAR}, headers=helpers.HEADERS)
    assert r.status_code == 200
    assert (r.json()['saved'], r.json()['nickname'], r.json()['avatar']) == (True, 'Nova the brave', AVATAR)
    assert client.get('/api/profile').json()['nickname'] == 'Nova the brave'
    with Session(engine) as db:
        events = db.scalars(select(Event).where(Event.user_id == uid, Event.action == 'profile_saved')).all()
        assert [e.detail for e in events] == ['']
        assert json.loads(db.get(Profile, uid).avatar) == AVATAR
    # Saving again changes the one row.
    client.put('/api/profile', json={'nickname': '', 'avatar': {**AVATAR, 'item': 'none'}}, headers=helpers.HEADERS)
    with Session(engine) as db:
        assert db.scalar(select(Profile.nickname).where(Profile.user_id == uid)) == ''
        assert len(db.scalars(select(Profile)).all()) == 1


@pytest.mark.parametrize('nickname', ['x' * 25, '<script>', 'a@b.com', 'semi;colon', 'curly{brace}'])
def test_a_nickname_outside_the_rules_is_refused(client, nickname):
    sign_in(client)
    r = client.put('/api/profile', json={'nickname': nickname, 'avatar': AVATAR}, headers=helpers.HEADERS)
    assert r.status_code == 422 and 'saved' not in r.text


@pytest.mark.parametrize('avatar', [{}, {**AVATAR, 'skin': 'green'}, {**AVATAR, 'hat': 'top'}, {k: v for k, v in AVATAR.items() if k != 'item'},
                                    {**AVATAR, 'item': 'https://example.com/a.png'}])
def test_an_avatar_outside_the_fixed_choices_is_refused(client, avatar):
    sign_in(client)
    r = client.put('/api/profile', json={'nickname': 'Nova', 'avatar': avatar}, headers=helpers.HEADERS)
    assert r.status_code == 422
    assert client.get('/api/profile').json()['saved'] is False


def test_names_in_other_alphabets_are_welcome(client):
    sign_in(client)
    r = client.put('/api/profile', json={'nickname': "Zoë O'Brien-Łukasz", 'avatar': AVATAR}, headers=helpers.HEADERS)
    assert r.status_code == 200 and r.json()['nickname'] == "Zoë O'Brien-Łukasz"


def test_xp_level_units_and_badges_come_from_the_ledgers(client):
    sign_in(client)
    for lesson_id in ['py.lists', 'py.indexing']:
        spec = __import__('test_unit4_lessons').__dict__[{'py.lists': 'LISTS', 'py.indexing': 'INDEXING'}[lesson_id]]
        assert attempt(client, lesson_id, spec.reference)['result'] == 'passed'
    p = client.get('/api/profile').json()
    assert p['xp'] == 200 and p['completed'] == 2
    assert [b['title'] for b in p['badges']] == ['Pack keeper', 'Quartermaster']
    unit4 = next(u for u in p['units'] if u['id'] == 'py.u04')
    assert (unit4['done'], unit4['total']) == (2, 5)
    assert p['streak'] == 1 and p['active_days'] == [p['today']]


def test_levels_and_streaks():
    # Each level takes 300 XP more than the one before.
    assert [profiles.level_start(n) for n in range(1, 7)] == [0, 600, 1500, 2700, 4200, 6000]
    assert profiles.level(0)['number'] == 1 and profiles.level(599)['number'] == 1
    assert profiles.level(600) == {'number': 2, 'title': 'Pathfinder', 'xp_into_level': 0, 'xp_for_next': 900}
    assert profiles.level(2000) == {'number': 3, 'title': 'Trailblazer', 'xp_into_level': 500, 'xp_for_next': 1200}
    assert profiles.level(6100)['number'] == 6 and profiles.level(100_000)['title'] == 'Lorekeeper'
    # A level reached when every level took 500 XP is kept, and the XP still to go stays true.
    assert profiles.level(2000, kept=5) == {'number': 5, 'title': 'Cartographer', 'xp_into_level': 2000, 'xp_for_next': 6000}
    assert profiles.level(6100, kept=5)['number'] == 6
    with Session(engine) as db:
        from app.db import Base
        Base.metadata.drop_all(engine)
        Base.metadata.create_all(engine)
        db.add(User(id=1, subject='s', email='s@example.com', role='student'))
        for i, day in enumerate(['2026-11-17', '2026-11-18', '2026-11-20', '2026-06-01']):
            db.add(XpAward(user_id=1, task_id=f't{i}', task_version=1, xp=100, source='practice', created=f'{day}T12:00:00+00:00'))
        db.commit()
        # Today counts if there is XP today; otherwise the streak runs up to yesterday.
        assert profiles.active_days(db, 1, date(2026, 11, 20)) == (['2026-11-17', '2026-11-18', '2026-11-20'], 1)
        assert profiles.active_days(db, 1, date(2026, 11, 19)) == (['2026-11-17', '2026-11-18'], 2)
        assert profiles.active_days(db, 1, date(2026, 11, 22))[1] == 0
        # 400 XP by 2026-11-25 was level 1 then; 500 was level 2, kept although the curve now needs 600.
        assert profiles.flat_level(db, 1) == 1
        db.add(XpAward(user_id=1, task_id='t4', task_version=1, xp=100, source='practice', created='2026-11-24T23:59:00+00:00'))
        db.add(XpAward(user_id=1, task_id='t5', task_version=1, xp=100, source='practice', created='2026-11-25T00:00:00+00:00'))
        db.commit()
        assert profiles.flat_level(db, 1) == 2 and profiles.level(600, profiles.flat_level(db, 1))['number'] == 2


def test_a_parent_has_an_avatar_but_no_learning_summary(client):
    sign_in(client, 'parent')
    p = client.get('/api/profile').json()
    assert p['role'] == 'parent' and 'xp' not in p and 'units' not in p
    assert client.put('/api/profile', json={'nickname': 'Mum', 'avatar': AVATAR}, headers=helpers.HEADERS).status_code == 200


def test_the_profile_is_never_in_the_parents_family_view_or_anyone_elses_answer(client):
    # Nothing about a profile leaves the owner's own /api/profile.
    sign_in(client)
    client.put('/api/profile', json={'nickname': 'Secretname', 'avatar': AVATAR}, headers=helpers.HEADERS)
    for path in ('/api/me', '/api/awards', '/api/progress', '/api/catalog', '/api/recommendation', '/api/history'):
        assert 'Secretname' not in client.get(path).text, path


def test_profile_changes_are_rate_limited(client):
    sign_in(client)
    codes = [client.put('/api/profile', json={'nickname': '', 'avatar': AVATAR}, headers=helpers.HEADERS).status_code for _ in range(21)]
    assert codes[:20] == [200] * 20 and codes[20] == 429


# The answers frontend/tests/profile-stepper.spec.ts mocks are the real view's, for a seeded account.
RECORDED_FILE = __import__('pathlib').Path(__file__).resolve().parents[2] / 'frontend/tests/fixtures/profile-api.json'


def build_recordings():
    import os
    from app.db import Base, BadgeAward
    from app.main import CATALOG, CONTENT, LESSON_ORDER
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        db.add(User(id=1, subject='s', email='learner@example.com', role='student'))
        db.add(User(id=2, subject='p', email='parent@example.com', role='parent'))
        db.add(Event(user_id=1, action='enrolled', detail='', created='2026-10-01T09:00:00+00:00'))
        lessons = ['hello', 'variables', 'input', 'choices', 'adventure', 'py.lists', 'py.indexing']
        for i, lesson_id in enumerate(lessons):
            day = '2026-11-18' if i < 5 else '2026-11-20'
            db.add(XpAward(user_id=1, task_id=f'{lesson_id}.challenge', task_version=1, xp=100, source='practice', created=f'{day}T15:00:00+00:00'))
            badge = CONTENT[lesson_id].badge
            db.add(BadgeAward(user_id=1, badge_id=badge.id, badge_version=badge.version, source='practice', created=f'{day}T15:00:00+00:00'))
        db.commit()
        today = date(2026, 11, 20)
        student = profiles.view(db, db.get(User, 1), CATALOG, CONTENT, LESSON_ORDER, today)
        parent = profiles.view(db, db.get(User, 2), CATALOG, CONTENT, LESSON_ORDER, today)
    recorded = {'student': student, 'parent': parent}
    if os.environ.get('WRITE_PROFILE_RECORDINGS') == '1':
        RECORDED_FILE.write_text(json.dumps(recorded, indent=1, ensure_ascii=False) + '\n')
    return recorded


def test_the_recorded_profiles_are_the_real_view():
    recorded = build_recordings()
    assert json.loads(RECORDED_FILE.read_text()) == recorded
    assert recorded['student']['level']['title'] == 'Pathfinder' and recorded['student']['streak'] == 1


def test_the_pixel_avatar_parts_are_optional_and_checked(client):
    sign_in(client)
    full = {**AVATAR, 'outfit_style': 'hoodie', 'hat': 'goggles', 'eyes': 'violet'}
    r = client.put('/api/profile', json={'nickname': '', 'avatar': full}, headers=helpers.HEADERS)
    assert r.status_code == 200 and r.json()['avatar'] == full
    # An avatar saved before the new parts existed is still accepted as it is.
    assert client.put('/api/profile', json={'nickname': '', 'avatar': AVATAR}, headers=helpers.HEADERS).json()['avatar'] == AVATAR
    for bad in ({**full, 'hat': 'crown'}, {**full, 'eyes': '#ff0000'}, {**full, 'cape': 'red'}):
        assert client.put('/api/profile', json={'nickname': '', 'avatar': bad}, headers=helpers.HEADERS).status_code == 422


def test_region_rewards_are_worn_only_once_earned_by_finishing_the_unit(client):
    sign_in(client)
    put = lambda avatar: client.put('/api/profile', json={'nickname': '', 'avatar': avatar}, headers=helpers.HEADERS)
    view = client.get('/api/profile').json()
    assert {(r['part'], r['choice']): r['earned'] for r in view['rewards']}[('hat', 'leafcrown')] is False
    r = put({**AVATAR, 'hat': 'leafcrown'})
    assert r.status_code == 422 and 'reward' in r.json()['detail']
    # Finish every released lesson of unit 3 (the Wheelwood), and the leaf crown is earned.
    unit3 = next(u for c in CATALOG.courses for u in c.units if u.id == 'py.u03')
    assert profiles.restored_units(set(unit3.lessons), CATALOG) == {'py.u03'}
    assert profiles.clean_avatar({**AVATAR, 'hat': 'leafcrown'}, {'py.u03'})['hat'] == 'leafcrown'
    # Every other look stays open to everyone.
    assert put({**AVATAR, 'hat': 'goggles', 'item': 'shield'}).status_code == 200
