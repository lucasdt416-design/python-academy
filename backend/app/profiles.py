"""Profiles: an avatar from fixed choices, an optional nickname, and a summary of the learner's progress.

The avatar is a set of choices from the lists below, never an uploaded picture, so nothing from outside
the app is ever shown. The nickname is optional, short, and limited to letters, digits, spaces and a
few marks, and it is shown only to the person it belongs to. Everything else on the page is worked out
from what the app already keeps: the XP and badge ledgers and the catalog.
"""
import json
import re
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from . import awards, text_policy
from .db import Event, Profile, XpAward

AVATAR_CHOICES = {
    'skin': ['sand', 'peach', 'honey', 'bronze', 'umber'],
    'hair': ['short', 'long', 'curly', 'bun', 'none'],
    'hair_colour': ['black', 'brown', 'auburn', 'blond', 'grey', 'teal'],
    'outfit': ['plum', 'moss', 'slate', 'clay', 'amber'],
    'item': ['lantern', 'map', 'key', 'wand', 'shield', 'none', 'bell', 'scroll', 'hammer'],
    # Added with the pixel avatar (handoff 73). Optional, so avatars saved before keep working unchanged:
    # a missing one is drawn with the first choice (frontend/app/avatar.tsx AVATAR_DEFAULTS).
    'outfit_style': ['robe', 'hoodie', 'jacket', 'tunic'],
    'hat': ['none', 'wizard', 'beanie', 'headphones', 'goggles', 'leafcrown', 'captain', 'crown'],
    'eyes': ['brown', 'blue', 'green', 'violet', 'amber'],
}
# Region rewards (handoff 76): free looks earned by restoring a region, that is, finishing every released
# lesson of its unit. Never sold, never given for anything but learning; a reward can be worn only once
# earned, and everything else stays open to everyone.
AVATAR_REWARDS = {('hat', 'leafcrown'): 'py.u03', ('item', 'bell'): 'py.u05', ('hat', 'captain'): 'py.u07',
                  ('item', 'scroll'): 'py.u09', ('item', 'hammer'): 'py.u11', ('hat', 'crown'): 'py.u12'}
REQUIRED_PARTS = {'skin', 'hair', 'hair_colour', 'outfit', 'item'}
DEFAULT_AVATAR = {'skin': 'peach', 'hair': 'short', 'hair_colour': 'brown', 'outfit': 'plum', 'item': 'lantern',
                  'outfit_style': 'robe', 'hat': 'wizard', 'eyes': 'brown'}
NICKNAME = re.compile(r"[\w .'-]{0,24}")
# Each level takes 300 XP more than the one before: 600 XP for level 2, 900 more for level 3, 1,200 more
# for level 4, and so on, so the 61 lessons released on 2026-11-24 (6,100 XP) reach level 6.
LEVEL_STEP = 300
# Until 2026-11-25 every level took 500 XP. A level reached then is kept, never taken back (see level()).
FLAT_LEVEL_XP, FLAT_LEVELS_UNTIL = 500, '2026-11-25'
# Level titles are words for a range of XP, nothing more: they are not a measure of skill.
TITLES = ['Explorer', 'Pathfinder', 'Trailblazer', 'Navigator', 'Cartographer', 'Lorekeeper']
CALENDAR_DAYS = 84


def clean_nickname(value):
    """The nickname as stored, or a ValueError with a message the learner can act on."""
    value = ' '.join(value.split())
    if len(value) > 24:
        raise ValueError('Keep your nickname to 24 characters or fewer.')
    if not NICKNAME.fullmatch(value):
        raise ValueError('Use letters, digits, spaces, dots, dashes and apostrophes only.')
    if (reason := text_policy.problem(value)):
        raise ValueError(reason)
    return value


def clean_avatar(value, restored=frozenset()):
    """restored: the units whose every released lesson is finished; a region reward needs its unit."""
    if not isinstance(value, dict) or not REQUIRED_PARTS <= set(value) <= set(AVATAR_CHOICES):
        raise ValueError('Choose one option for each part of the avatar.')
    for part, choice in value.items():
        if choice not in AVATAR_CHOICES[part]:
            raise ValueError(f'That {part.replace("_", " ")} is not one of the choices.')
        unit = AVATAR_REWARDS.get((part, choice))
        if unit and unit not in restored:
            raise ValueError(f'The {choice} is a reward: finish every lesson of its unit to wear it.')
    return dict(value)


def restored_units(done, catalog):
    """Units whose every released lesson is in done."""
    return {u.id for c in catalog.courses for u in c.units if u.status == 'released' and u.lessons and all(l in done for l in u.lessons)}


def rewards(restored):
    return [{'part': part, 'choice': choice, 'unit': unit, 'earned': unit in restored} for (part, choice), unit in AVATAR_REWARDS.items()]


def level_start(number):
    """The XP that reaches a level: the sum of LEVEL_STEP times 2, 3, ... up to it."""
    return LEVEL_STEP * (number - 1) * (number + 2) // 2


def level(xp, kept=1):
    """The level for this much XP, but never lower than `kept`, a level the learner already reached.

    A kept level above the curve shows the progress bar from 0 up to the next level's start, so the XP
    still to go is always true."""
    number = 1
    while level_start(number + 1) <= xp:
        number += 1
    if kept > number:
        return {'number': kept, 'title': TITLES[min(kept - 1, len(TITLES) - 1)], 'xp_into_level': xp, 'xp_for_next': level_start(kept + 1)}
    return {'number': number, 'title': TITLES[min(number - 1, len(TITLES) - 1)],
            'xp_into_level': xp - level_start(number), 'xp_for_next': level_start(number + 1) - level_start(number)}


def flat_level(db, user_id):
    """The level the learner had reached by FLAT_LEVELS_UNTIL, when every level took 500 XP."""
    before = db.scalar(select(func.coalesce(func.sum(XpAward.xp), 0)).where(XpAward.user_id == user_id, XpAward.created < FLAT_LEVELS_UNTIL))
    return before // FLAT_LEVEL_XP + 1


def active_days(db, user_id, today):
    """The days, within the last CALENDAR_DAYS, on which the learner earned XP, and the current streak."""
    days = set()
    for created in db.scalars(select(XpAward.created).where(XpAward.user_id == user_id)):
        try:
            days.add(datetime.fromisoformat(created).astimezone(timezone.utc).date())
        except ValueError:
            continue
    start = today - timedelta(days=CALENDAR_DAYS - 1)
    streak, day = 0, today if today in days else today - timedelta(days=1)
    while day in days:
        streak, day = streak + 1, day - timedelta(days=1)
    return sorted(d.isoformat() for d in days if start <= d <= today), streak


def member_since(db, user_id):
    first = db.scalar(select(Event.created).where(Event.user_id == user_id).order_by(Event.id).limit(1))
    return first[:10] if first else None


def view(db, user, catalog, lessons, order, today=None):
    """Everything /api/profile returns, for the signed-in person only."""
    today = today or datetime.now(timezone.utc).date()
    row = db.get(Profile, user.id)
    avatar = json.loads(row.avatar) if row else dict(DEFAULT_AVATAR)
    result = {'saved': row is not None, 'nickname': row.nickname if row else '', 'avatar': avatar,
              'choices': AVATAR_CHOICES, 'email': user.email, 'role': user.role, 'member_since': member_since(db, user.id),
              'rewards': rewards(set())}
    if user.role != 'student':
        return result
    summary = awards.summary(db, user.id, lessons, order)
    done = set(summary['completed'])
    units = [{'id': u.id, 'title': u.title, 'done': sum(1 for l in u.lessons if l in done), 'total': len(u.lessons),
              'more_coming': u.more_lessons_coming}
             for c in catalog.courses for u in c.units if u.status == 'released']
    days, streak = active_days(db, user.id, today)
    result['rewards'] = rewards(restored_units(done, catalog))
    result.update(xp=summary['xp'], level=level(summary['xp'], flat_level(db, user.id)), badges=summary['badges'], completed=len(done),
                  released=sum(u['total'] for u in units), units=units, active_days=days, streak=streak,
                  calendar_start=(today - timedelta(days=CALENDAR_DAYS - 1)).isoformat(), today=today.isoformat())
    return result


def save(db, user, nickname, avatar):
    row = db.get(Profile, user.id)
    if row:
        row.nickname, row.avatar = nickname, json.dumps(avatar, sort_keys=True)
    else:
        db.add(Profile(user_id=user.id, nickname=nickname, avatar=json.dumps(avatar, sort_keys=True)))
