"""Database engine and tables. The schema itself is owned by Alembic migrations (backend/migrations)."""
import os
from datetime import date, datetime, timezone

from sqlalchemy import BigInteger, Date, ForeignKey, Integer, String, Text, UniqueConstraint, create_engine, false
from sqlalchemy.dialects.postgresql import insert as postgresql_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def database_url(url=None):
    url = url or os.getenv('DATABASE_URL', 'sqlite:///./academy.db')
    for prefix in ('postgres://', 'postgresql://'):
        if url.startswith(prefix):
            return 'postgresql+psycopg://' + url[len(prefix):]
    return url


DB_URL = database_url()
engine = create_engine(DB_URL, connect_args={'check_same_thread': False} if DB_URL.startswith('sqlite') else {})


def now():
    return datetime.now(timezone.utc).isoformat()


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = 'users'
    id: Mapped[int] = mapped_column(primary_key=True)
    subject: Mapped[str] = mapped_column(String(255), unique=True)
    email: Mapped[str] = mapped_column(String(320))
    role: Mapped[str] = mapped_column(String(20), default='pending')
    birthday: Mapped[date | None] = mapped_column(Date, nullable=True)
    parent_id: Mapped[int | None] = mapped_column(ForeignKey('users.id'), nullable=True)
    # Testers see tester features (backlog FB-01). Only an admin sets it, and only on students.
    tester: Mapped[bool] = mapped_column(default=False, server_default=false())


class Invitation(Base):
    __tablename__ = 'invitations'
    id: Mapped[int] = mapped_column(primary_key=True)
    digest: Mapped[str] = mapped_column(String(64), unique=True)
    parent_id: Mapped[int] = mapped_column(ForeignKey('users.id'))
    email: Mapped[str] = mapped_column(String(320))
    expires: Mapped[str] = mapped_column(String(40))
    used: Mapped[bool] = mapped_column(default=False)


class Event(Base):
    __tablename__ = 'events'
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'))
    action: Mapped[str] = mapped_column(String(80))
    detail: Mapped[str] = mapped_column(Text, default='')
    created: Mapped[str] = mapped_column(String(40), default=now)


class Attempt(Base):
    __tablename__ = 'attempts'
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'))
    lesson_id: Mapped[str] = mapped_column(String(80))
    code: Mapped[str] = mapped_column(Text)
    output: Mapped[str] = mapped_column(Text)
    passed: Mapped[bool] = mapped_column(default=False)
    # One of lesson_checks.RESULTS; null for attempts saved before result states existed.
    result: Mapped[str | None] = mapped_column(String(20), nullable=True)


class XpAward(Base):
    """Append-only XP ledger. Total XP is the sum of rows; the unique key stops retries inflating it."""
    __tablename__ = 'xp_awards'
    __table_args__ = (UniqueConstraint('user_id', 'task_id', 'task_version', name='uq_xp_awards_user_task_version'),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
    task_id: Mapped[str] = mapped_column(String(160))
    task_version: Mapped[int] = mapped_column(Integer)
    xp: Mapped[int] = mapped_column(Integer)
    attempt_id: Mapped[int | None] = mapped_column(ForeignKey('attempts.id'), nullable=True)
    # practice: earned through the app; backfill: rebuilt from attempts saved before the ledger existed.
    source: Mapped[str] = mapped_column(String(20))
    created: Mapped[str] = mapped_column(String(40), default=now)


class BadgeAward(Base):
    """One row per badge version a learner earned. Corrections are recorded, never deleted."""
    __tablename__ = 'badge_awards'
    __table_args__ = (UniqueConstraint('user_id', 'badge_id', 'badge_version', name='uq_badge_awards_user_badge_version'),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
    badge_id: Mapped[str] = mapped_column(String(160))
    badge_version: Mapped[int] = mapped_column(Integer)
    attempt_id: Mapped[int | None] = mapped_column(ForeignKey('attempts.id'), nullable=True)
    source: Mapped[str] = mapped_column(String(20))
    created: Mapped[str] = mapped_column(String(40), default=now)
    corrected: Mapped[str | None] = mapped_column(String(40), nullable=True)
    correction_reason: Mapped[str | None] = mapped_column(Text, nullable=True)


def insert_once(db, model, **values):
    """Insert a row unless it would break a unique constraint. Returns True if inserted.

    Uses INSERT ... ON CONFLICT DO NOTHING so two simultaneous requests cannot both award.
    RETURNING tells us whether a row was added; rowcount is unreliable here on PostgreSQL.
    """
    insert = postgresql_insert if db.get_bind().dialect.name == 'postgresql' else sqlite_insert
    statement = insert(model.__table__).values(**values).on_conflict_do_nothing().returning(model.__table__.c.id)
    return db.execute(statement).first() is not None


class LearnerGoal(Base):
    """A student's current goal (plan section 2). Changes are also recorded as account events."""
    __tablename__ = 'learner_goals'
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), primary_key=True)
    goal: Mapped[str] = mapped_column(String(20))
    # False when the learner skipped the goal card and got the default.
    chosen: Mapped[bool] = mapped_column(default=True)
    updated: Mapped[str] = mapped_column(String(40), default=now, onupdate=now)


class Profile(Base):
    """What a learner or parent chose for their profile page: an avatar built from fixed options, and an
    optional nickname. Kept only on their own account; nothing here is shown to anyone else."""
    __tablename__ = 'profiles'
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), primary_key=True)
    nickname: Mapped[str] = mapped_column(String(24), default='')
    # JSON of the avatar choices, each from a fixed list in app/profiles.py.
    avatar: Mapped[str] = mapped_column(String(300), default='{}')
    updated: Mapped[str] = mapped_column(String(40), default=now, onupdate=now)


class SelfReviewRecord(Base):
    """ENG-09: a finished self review, in the learner's own words. Self-reported evidence: kept so the
    learner (and their parent) can read it back, never checked by anyone."""
    __tablename__ = 'self_reviews'
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
    lesson_id: Mapped[str] = mapped_column(String(80))
    task_id: Mapped[str] = mapped_column(String(160))
    task_version: Mapped[int] = mapped_column(Integer)
    # JSON: {criterion id: what the learner wrote}. Only finished reviews are kept; drafts never leave the page.
    answers: Mapped[str] = mapped_column(Text)
    created: Mapped[str] = mapped_column(String(40), default=now)


class Project(Base):
    """E1: a learner's project, its files kept as text and never run on the server (app/projects.py).
    Seen only by the learner. revision goes up by one on every save, so a save from an older copy of
    the page (another tab) is refused instead of overwriting newer work."""
    __tablename__ = 'projects'
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True)
    title: Mapped[str] = mapped_column(String(60))
    starter: Mapped[str] = mapped_column(String(20))
    # JSON: {file name: text}. main.py is always there.
    files: Mapped[str] = mapped_column(Text)
    # The learner's choice to keep files their program writes when it runs.
    keep_written: Mapped[bool] = mapped_column(default=False, server_default=false())
    revision: Mapped[int] = mapped_column(Integer, default=1)
    created: Mapped[str] = mapped_column(String(40), default=now)
    updated: Mapped[str] = mapped_column(String(40), default=now)


class ReviewState(Base):
    """Spaced review (teaching-design.md section 5): where each review card is in its schedule, per learner.
    Practice evidence only: it never changes XP, badges or progress."""
    __tablename__ = 'review_state'
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), primary_key=True)
    card_id: Mapped[str] = mapped_column(String(160), primary_key=True)
    box: Mapped[int] = mapped_column(Integer, default=0)
    due: Mapped[str] = mapped_column(String(10))
    seen: Mapped[int] = mapped_column(Integer, default=0)
    correct: Mapped[int] = mapped_column(Integer, default=0)
    updated: Mapped[str] = mapped_column(String(40), default=now, onupdate=now)


class CompanionBond(Base):
    """How close a learner is to each arena companion (handoff 69). Two points for every review card answered
    right on the first try while that companion is in front, one while it is on the team behind. Practice evidence only: it never changes XP,
    badges or progress, and nothing ever takes points away."""
    __tablename__ = 'companion_bonds'
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), primary_key=True)
    companion: Mapped[str] = mapped_column(String(20), primary_key=True)
    points: Mapped[int] = mapped_column(Integer, default=0)
    updated: Mapped[str] = mapped_column(String(40), default=now, onupdate=now)


class UserSession(Base):
    """One signed-in browser (backlog SEC-03). The cookie holds only a random session ID.

    The row is keyed by a SHA-256 digest of that ID, so a copy of this table cannot be used as a
    cookie. Times are whole Unix seconds (UTC) so expiry is a plain comparison on every database.
    """
    __tablename__ = 'sessions'
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id', ondelete='CASCADE'), index=True)
    created: Mapped[int] = mapped_column(BigInteger)
    last_seen: Mapped[int] = mapped_column(BigInteger)
    expires: Mapped[int] = mapped_column(BigInteger)
    # Started by a verified Google email that was in ADMIN_EMAILS at sign-in; shorter lifetimes apply.
    admin: Mapped[bool] = mapped_column(default=False, server_default=false())


class Feedback(Base):
    """One tester feedback item (backlog FB-02). Deliberately anonymous: no user ID, email, IP
    address or session ID, and only the date it was sent, not the time (feedback-security.md)."""
    __tablename__ = 'feedback'
    id: Mapped[int] = mapped_column(primary_key=True)
    created_on: Mapped[date] = mapped_column(Date)
    category: Mapped[str] = mapped_column(String(20))
    audience: Mapped[str | None] = mapped_column(String(20), nullable=True)
    message: Mapped[str] = mapped_column(Text)
    # Only when the sender ticked "Include my code"; deleted with the item.
    code: Mapped[str | None] = mapped_column(Text, nullable=True)
    # new, triaged, in_progress, fixed or wont_fix; fixed and wont_fix count as resolved.
    status: Mapped[str] = mapped_column(String(20), default='new', server_default='new')


class RateCount(Base):
    """One rate-limit window (ENG-11, app/limits.py). The key is a keyed hash of the rule, the window
    length and who is counted, so a row holds no user ID, address, request body or code."""
    __tablename__ = 'rate_limits'
    key: Mapped[str] = mapped_column(String(32), primary_key=True)
    # When this window started, in milliseconds since 1970 (UTC).
    window_start: Mapped[int] = mapped_column(BigInteger)
    count: Mapped[int] = mapped_column(Integer)
