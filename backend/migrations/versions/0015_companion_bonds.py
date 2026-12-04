"""Companion bonds: one row per learner and companion, with the bond points it has earned.

Only adds a table, so the previous app version keeps working during a deploy. Downgrading deletes the
table and every learner's bonds; XP, badges, progress and the review schedule are untouched.

Numbered 0015 because #74 (project workspace) takes 0014. Until #74 merges this revises 0013; whichever
of the two merges second changes its down_revision so there is one head.

Revision ID: 0015
Revises: 0013
"""
from alembic import op
import sqlalchemy as sa

revision = '0015'
down_revision = '0013'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'companion_bonds',
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('companion', sa.String(length=20), nullable=False),
        sa.Column('points', sa.Integer(), nullable=False),
        sa.Column('updated', sa.String(length=40), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('user_id', 'companion'),
    )


def downgrade():
    op.drop_table('companion_bonds')
