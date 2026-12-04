"""Migrations on SQLite always, and on PostgreSQL when TEST_POSTGRES_URL points at a server."""
import os
import uuid

import pytest
import sqlalchemy as sa
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy.orm import Session

from app import migrate
from app.db import Base, User, XpAward, database_url, insert_once

# The tables exactly as create_all made them before migrations existed (models at commit a293798).
LEGACY = sa.MetaData()
sa.Table('users', LEGACY,
         sa.Column('id', sa.Integer, primary_key=True),
         sa.Column('subject', sa.String(255), nullable=False, unique=True),
         sa.Column('email', sa.String(320), nullable=False),
         sa.Column('role', sa.String(20), nullable=False),
         sa.Column('birthday', sa.Date, nullable=True),
         sa.Column('parent_id', sa.Integer, sa.ForeignKey('users.id'), nullable=True))
sa.Table('invitations', LEGACY,
         sa.Column('id', sa.Integer, primary_key=True),
         sa.Column('digest', sa.String(64), nullable=False, unique=True),
         sa.Column('parent_id', sa.Integer, sa.ForeignKey('users.id'), nullable=False),
         sa.Column('email', sa.String(320), nullable=False),
         sa.Column('expires', sa.String(40), nullable=False),
         sa.Column('used', sa.Boolean, nullable=False))
sa.Table('events', LEGACY,
         sa.Column('id', sa.Integer, primary_key=True),
         sa.Column('user_id', sa.Integer, sa.ForeignKey('users.id'), nullable=False),
         sa.Column('action', sa.String(80), nullable=False),
         sa.Column('detail', sa.Text, nullable=False),
         sa.Column('created', sa.String(40), nullable=False))
sa.Table('attempts', LEGACY,
         sa.Column('id', sa.Integer, primary_key=True),
         sa.Column('user_id', sa.Integer, sa.ForeignKey('users.id'), nullable=False),
         sa.Column('lesson_id', sa.String(80), nullable=False),
         sa.Column('code', sa.Text, nullable=False),
         sa.Column('output', sa.Text, nullable=False),
         sa.Column('passed', sa.Boolean, nullable=False))

HELLO = ('print("A forest.")\nprint("A dragon!")', 'A forest.\nA dragon!\n')
VARIABLES = ('hero="Kai"\ntool="rope"\nprint(f"{hero} carries {tool}")', 'Kai carries rope\n')
ARITHMETIC = ('stars=7\nprint(stars*3)', '21\n')  # legacy exercise under the variables ID
HEAD = '0015'


@pytest.fixture(params=['sqlite', 'postgresql'])
def engine(request, tmp_path):
    if request.param == 'sqlite':
        engine = sa.create_engine(f'sqlite:///{tmp_path / "migrations.db"}')
        yield engine
        engine.dispose()
        return
    server = os.getenv('TEST_POSTGRES_URL')
    if not server:
        pytest.skip('Set TEST_POSTGRES_URL to run migration tests on PostgreSQL')
    admin = sa.create_engine(database_url(server), isolation_level='AUTOCOMMIT')
    name = 'migration_test_' + uuid.uuid4().hex[:12]
    with admin.connect() as conn:
        conn.exec_driver_sql(f'CREATE DATABASE {name}')
    engine = sa.create_engine(sa.make_url(database_url(server)).set(database=name))
    yield engine
    engine.dispose()
    with admin.connect() as conn:
        conn.exec_driver_sql(f'DROP DATABASE {name}')
    admin.dispose()


def table_rows(engine, names):
    with engine.connect() as conn:
        return {n: [tuple(r) for r in conn.execute(sa.select(LEGACY.tables[n]).order_by(LEGACY.tables[n].c.id))] for n in names}


def seed_legacy(engine):
    LEGACY.create_all(engine)
    t = LEGACY.tables
    with engine.begin() as conn:
        conn.execute(t['users'].insert(), [
            dict(id=1, subject='g-parent', email='parent@example.com', role='parent', birthday=None, parent_id=None),
            dict(id=2, subject='g-ava', email='ava@example.com', role='student', birthday=None, parent_id=1),
            dict(id=3, subject='g-ben', email='ben@example.com', role='student', birthday=None, parent_id=1),
            dict(id=4, subject='g-new', email='new@example.com', role='pending', birthday=None, parent_id=None),
        ])
        conn.execute(t['invitations'].insert(), [dict(id=1, digest='d' * 64, parent_id=1, email='ben@example.com', expires='2026-10-30T00:00:00+00:00', used=True)])
        conn.execute(t['events'].insert(), [dict(id=1, user_id=2, action='signed_in', detail='', created='2026-10-20T10:00:00+00:00')])
        conn.execute(t['attempts'].insert(), [
            dict(id=1, user_id=2, lesson_id='hello', code=HELLO[0], output=HELLO[1], passed=True),
            dict(id=2, user_id=2, lesson_id='hello', code=HELLO[0], output=HELLO[1], passed=True),
            dict(id=3, user_id=2, lesson_id='hello', code='print("x")', output='x\n', passed=False),
            dict(id=4, user_id=2, lesson_id='variables', code=ARITHMETIC[0], output=ARITHMETIC[1], passed=True),
            dict(id=5, user_id=2, lesson_id='choices', code='', output='', passed=False),
            dict(id=6, user_id=2, lesson_id='loops', code='for i in range(3): print(i)', output='0\n1\n2\n', passed=True),
            dict(id=7, user_id=3, lesson_id='variables', code=VARIABLES[0], output=VARIABLES[1], passed=True),
            dict(id=8, user_id=3, lesson_id='variables', code=ARITHMETIC[0], output=ARITHMETIC[1], passed=True),
            dict(id=9, user_id=3, lesson_id='adventure', code='', output='', passed=True),
        ])
        if conn.dialect.name == 'postgresql':
            for name in ('users', 'invitations', 'events', 'attempts'):
                conn.exec_driver_sql(f"SELECT setval(pg_get_serial_sequence('{name}', 'id'), (SELECT max(id) FROM {name}))")


def awards(engine):
    with engine.connect() as conn:
        xp = sorted(tuple(r) for r in conn.exec_driver_sql('SELECT user_id, task_id, task_version, xp, attempt_id, source FROM xp_awards'))
        badges = sorted(tuple(r) for r in conn.exec_driver_sql('SELECT user_id, badge_id, badge_version, attempt_id, source FROM badge_awards'))
    return xp, badges


EXPECTED_XP = [
    (2, 'hello.challenge', 1, 100, 1, 'backfill'),
    (3, 'adventure.challenge', 1, 100, 9, 'backfill'),
    (3, 'variables.challenge', 1, 100, 7, 'backfill'),
]
EXPECTED_BADGES = [
    (2, 'py.badge.story-spark', 1, 1, 'backfill'),
    (3, 'py.badge.adventure-maker', 1, 9, 'backfill'),
    (3, 'py.badge.character-creator', 1, 7, 'backfill'),
]


def test_fresh_database_built_by_migrations_matches_the_models(engine):
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD
    with engine.connect() as conn:
        assert compare_metadata(MigrationContext.configure(conn), Base.metadata) == []


def test_baseline_matches_the_tables_create_all_made(engine):
    migrate.upgrade(engine, '0001')
    with engine.connect() as conn:
        assert compare_metadata(MigrationContext.configure(conn), LEGACY) == []


def test_existing_database_is_adopted_without_changing_learner_data(engine):
    seed_legacy(engine)
    before = table_rows(engine, ['users', 'invitations', 'events', 'attempts'])
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD
    assert table_rows(engine, ['users', 'invitations', 'events', 'attempts']) == before
    with engine.connect() as conn:
        assert conn.exec_driver_sql('SELECT count(*) FROM attempts WHERE result IS NOT NULL').scalar() == 0


def test_backfill_matches_progress_rules_and_is_idempotent(engine):
    seed_legacy(engine)
    migrate.upgrade(engine)
    # Ava: hello once (two passes, one award); legacy arithmetic and the retired loops lesson earn nothing.
    # Ben: real variables solution counts even though a later arithmetic attempt exists; adventure counts.
    assert awards(engine) == (EXPECTED_XP, EXPECTED_BADGES)
    migrate.upgrade(engine)
    assert awards(engine) == (EXPECTED_XP, EXPECTED_BADGES)


def test_backfill_rerun_awards_passes_saved_by_pre_ledger_code_during_deploy(engine):
    seed_legacy(engine)
    migrate.upgrade(engine, '0003')
    # The previous app version, which wrote no awards, saves a pass while the new one starts.
    with engine.begin() as conn:
        conn.execute(LEGACY.tables['attempts'].insert(), [dict(id=10, user_id=2, lesson_id='input', code='n=input()\nprint(n)', output='Nova\n', passed=True)])
    assert (2, 'input.challenge', 1, 100, 10, 'backfill') not in awards(engine)[0]
    migrate.upgrade(engine)
    xp, badges = awards(engine)
    assert xp == sorted(EXPECTED_XP + [(2, 'input.challenge', 1, 100, 10, 'backfill')])
    assert badges == sorted(EXPECTED_BADGES + [(2, 'py.badge.conversation-starter', 1, 10, 'backfill')])


def test_unexpected_existing_tables_are_left_untouched(engine):
    with engine.begin() as conn:
        conn.exec_driver_sql('CREATE TABLE users (id INTEGER PRIMARY KEY, email VARCHAR(320))')
    with pytest.raises(migrate.SchemaMismatch):
        migrate.upgrade(engine)
    assert set(sa.inspect(engine).get_table_names()) == {'users'}


def test_downgrade_then_upgrade_keeps_learner_data_and_rebuilds_awards(engine):
    seed_legacy(engine)
    migrate.upgrade(engine)
    before = table_rows(engine, ['users', 'invitations', 'events', 'attempts'])
    migrate.downgrade(engine, '0001')
    assert {'xp_awards', 'badge_awards'}.isdisjoint(sa.inspect(engine).get_table_names())
    migrate.upgrade(engine)
    assert table_rows(engine, ['users', 'invitations', 'events', 'attempts']) == before
    assert awards(engine) == (EXPECTED_XP, EXPECTED_BADGES)
    with pytest.raises(NotImplementedError):
        migrate.downgrade(engine, 'base')


def test_award_insert_is_ignored_when_it_would_duplicate(engine):
    migrate.upgrade(engine)
    with Session(engine) as db:
        db.add(User(subject='s', email='s@example.com', role='student'))
        db.flush()
        values = dict(user_id=1, task_id='hello.challenge', task_version=1, xp=100, source='practice')
        assert insert_once(db, XpAward, **values) is True
        assert insert_once(db, XpAward, **values) is False
        db.commit()
        assert db.query(XpAward).count() == 1


def test_deleting_a_user_deletes_their_sessions(engine):
    migrate.upgrade(engine)
    with engine.connect() as conn:
        if conn.dialect.name == 'sqlite':
            conn.exec_driver_sql('PRAGMA foreign_keys=ON')  # SQLite enforces foreign keys only when asked
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role) VALUES (1, 's', 's@example.com', 'student')"))
        conn.execute(sa.text("INSERT INTO sessions (id, user_id, created, last_seen, expires) VALUES ('a', 1, 0, 0, 1)"))
        conn.execute(sa.text('DELETE FROM users WHERE id = 1'))
        assert conn.execute(sa.text('SELECT count(*) FROM sessions')).scalar() == 0
        conn.commit()


def test_0007_adds_the_tester_and_admin_flags_and_removes_them_on_downgrade(engine):
    migrate.upgrade(engine, '0006')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role) VALUES (1, 's', 's@example.com', 'student')"))
        conn.execute(sa.text("INSERT INTO sessions (id, user_id, created, last_seen, expires) VALUES ('a', 1, 0, 0, 1)"))
    migrate.upgrade(engine, '0007')
    with engine.connect() as conn:
        assert tuple(conn.execute(sa.text('SELECT tester FROM users')).one()) in {(False,), (0,)}
        assert tuple(conn.execute(sa.text('SELECT admin FROM sessions')).one()) in {(False,), (0,)}
    migrate.downgrade(engine, '0006')
    inspector = sa.inspect(engine)
    assert 'tester' not in {c['name'] for c in inspector.get_columns('users')}
    assert 'admin' not in {c['name'] for c in inspector.get_columns('sessions')}
    with engine.connect() as conn:
        assert conn.execute(sa.text('SELECT count(*) FROM users')).scalar() == 1
        assert conn.execute(sa.text('SELECT count(*) FROM sessions')).scalar() == 1
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD


def test_0008_adds_an_anonymous_feedback_table_and_removes_it_on_downgrade(engine):
    migrate.upgrade(engine, '0007')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role, tester) VALUES (1, 's', 's@example.com', 'student', true)"))
        conn.execute(sa.text("INSERT INTO sessions (id, user_id, created, last_seen, expires) VALUES ('a', 1, 0, 0, 1)"))
    migrate.upgrade(engine, '0008')
    # Only a new table: nothing that identifies a person, and a date rather than a time.
    columns = {c['name']: c for c in sa.inspect(engine).get_columns('feedback')}
    assert set(columns) == {'id', 'created_on', 'category', 'audience', 'message', 'code', 'status'}
    assert isinstance(columns['created_on']['type'], sa.Date)
    assert not sa.inspect(engine).get_foreign_keys('feedback')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO feedback (created_on, category, message) VALUES ('2026-10-27', 'bug', 'The hint button moved.')"))
        assert tuple(conn.execute(sa.text('SELECT status, code, audience FROM feedback')).one()) == ('new', None, None)
    migrate.downgrade(engine, '0007')
    assert 'feedback' not in sa.inspect(engine).get_table_names()
    with engine.connect() as conn:
        assert conn.execute(sa.text('SELECT count(*) FROM users')).scalar() == 1
        assert conn.execute(sa.text('SELECT count(*) FROM sessions')).scalar() == 1
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD


def test_0010_adds_rate_limit_counters_holding_only_hashes_and_removes_them_on_downgrade(engine):
    migrate.upgrade(engine, '0008')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role, tester) VALUES (1, 's', 's@example.com', 'student', true)"))
    migrate.upgrade(engine, '0010')
    columns = {c['name'] for c in sa.inspect(engine).get_columns('rate_limits')}
    assert columns == {'key', 'window_start', 'count'}
    assert not sa.inspect(engine).get_foreign_keys('rate_limits')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO rate_limits (key, window_start, count) VALUES ('0123456789abcdef0123456789abcdef', 1762660000000, 3)"))
    migrate.downgrade(engine, '0008')
    assert 'rate_limits' not in sa.inspect(engine).get_table_names()
    with engine.connect() as conn:
        assert conn.execute(sa.text('SELECT count(*) FROM users')).scalar() == 1
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD


def test_rate_limit_counting_works_on_this_database_and_is_shared_between_instances(engine):
    # ENG-11 counts with INSERT ... ON CONFLICT DO UPDATE ... RETURNING, which each database runs itself.
    from app.limits import Limiter
    migrate.upgrade(engine)
    clock = lambda: 1000.0
    first, second = Limiter(clock=clock, engine=engine), Limiter(clock=clock, engine=engine)
    windows = ((2, 60), (5, 3600))
    assert [first.hit('check', 'ip:x', windows), second.hit('check', 'ip:x', windows), first.hit('check', 'ip:x', windows)] == [0, 0, 60]
    with engine.connect() as conn:
        assert sorted(conn.execute(sa.text('SELECT count FROM rate_limits')).scalars()) == [3, 3]
    later = Limiter(clock=lambda: 1061.0, engine=engine)
    assert later.hit('check', 'ip:x', windows) == 0
    assert later.hit('check', 'ip:x', windows) == 0
    # The minute window started again, but the hour one is now full (5 of 5), so the wait is the hour's.
    assert later.hit('check', 'ip:x', windows) == 3539


def test_0011_adds_profiles_and_removes_them_on_downgrade_without_touching_progress(engine):
    migrate.upgrade(engine, '0010')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role, tester) VALUES (1, 's', 's@example.com', 'student', false)"))
        conn.execute(sa.text("INSERT INTO xp_awards (user_id, task_id, task_version, xp, source, created) VALUES (1, 'hello.challenge', 1, 100, 'practice', '2026-11-20T10:00:00+00:00')"))
    migrate.upgrade(engine, '0011')
    columns = {c['name'] for c in sa.inspect(engine).get_columns('profiles')}
    assert columns == {'user_id', 'nickname', 'avatar', 'updated'}
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO profiles (user_id, nickname, avatar, updated) VALUES (1, 'Nova', '{}', '2026-11-20')"))
    migrate.downgrade(engine, '0010')
    assert 'profiles' not in sa.inspect(engine).get_table_names()
    with engine.connect() as conn:
        assert conn.execute(sa.text('SELECT count(*) FROM xp_awards')).scalar() == 1
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD


def test_0012_adds_the_review_schedule_and_removes_it_on_downgrade(engine):
    migrate.upgrade(engine, '0011')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role, tester) VALUES (1, 's', 's@example.com', 'student', false)"))
    migrate.upgrade(engine, '0012')
    assert {c['name'] for c in sa.inspect(engine).get_columns('review_state')} == {'user_id', 'card_id', 'box', 'due', 'seen', 'correct', 'updated'}
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO review_state (user_id, card_id, box, due, seen, correct, updated) VALUES (1, 'hello.review.predict', 1, '2026-11-21', 1, 1, 'x')"))
    migrate.downgrade(engine, '0011')
    assert 'review_state' not in sa.inspect(engine).get_table_names()
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD


def test_0013_adds_self_reviews_and_removes_them_on_downgrade(engine):
    migrate.upgrade(engine, '0012')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role, tester) VALUES (1, 's', 's@example.com', 'student', false)"))
    migrate.upgrade(engine, '0013')
    assert {c['name'] for c in sa.inspect(engine).get_columns('self_reviews')} == {'id', 'user_id', 'lesson_id', 'task_id', 'task_version', 'answers', 'created'}
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO self_reviews (user_id, lesson_id, task_id, task_version, answers, created) VALUES (1, 'py.final-brief', 'py.final-brief.challenge', 1, '{}', 'x')"))
        # The XP ledger is untouched by the new table.
        assert conn.execute(sa.text('SELECT count(*) FROM xp_awards')).scalar() == 0
    migrate.downgrade(engine, '0012')
    assert 'self_reviews' not in sa.inspect(engine).get_table_names()
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD


def test_0014_adds_projects_and_removes_them_on_downgrade(engine):
    migrate.upgrade(engine, '0013')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role, tester) VALUES (1, 's', 's@example.com', 'student', false)"))
    migrate.upgrade(engine, '0014')
    assert {c['name'] for c in sa.inspect(engine).get_columns('projects')} == {'id', 'user_id', 'title', 'starter', 'files', 'keep_written', 'revision', 'created', 'updated'}
    with engine.begin() as conn:
        # keep_written defaults to off for a row written without it, as an older app version would.
        conn.execute(sa.text("""INSERT INTO projects (user_id, title, starter, files, revision, created, updated) VALUES (1, 'Mine', 'blank', '{"main.py": ""}', 1, 'x', 'x')"""))
        assert conn.execute(sa.text('SELECT keep_written FROM projects')).scalar() in (False, 0)
    migrate.downgrade(engine, '0013')
    assert 'projects' not in sa.inspect(engine).get_table_names()
def test_0015_adds_companion_bonds_and_removes_them_on_downgrade(engine):
    migrate.upgrade(engine, '0014')
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO users (id, subject, email, role, tester) VALUES (1, 's', 's@example.com', 'student', false)"))
    migrate.upgrade(engine, '0015')
    assert {c['name'] for c in sa.inspect(engine).get_columns('companion_bonds')} == {'user_id', 'companion', 'points', 'updated'}
    with engine.begin() as conn:
        conn.execute(sa.text("INSERT INTO companion_bonds (user_id, companion, points, updated) VALUES (1, 'pip', 3, 'x')"))
        # The XP ledger and the review schedule are untouched by the new table.
        assert conn.execute(sa.text('SELECT count(*) FROM xp_awards')).scalar() == 0
        assert conn.execute(sa.text('SELECT count(*) FROM review_state')).scalar() == 0
    migrate.downgrade(engine, '0014')
    assert 'companion_bonds' not in sa.inspect(engine).get_table_names()
    migrate.upgrade(engine)
    assert migrate.current(engine) == HEAD
