"""Writes every sculpted sprite to art/sprites/<id>.txt. See sculpt.py.

Run from frontend/:  python3 art/sculpt/cast.py [--preview] [ids...]
Then:                node art/build-sprites.mjs
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from sculpt import to_grid, to_png  # noqa: E402
import companions  # noqa: E402
import creatures  # noqa: E402
import pets  # noqa: E402

ART = os.path.join(os.path.dirname(__file__), '..')


def all_sprites():
    return companions.sprites() + creatures.sprites() + pets.sprites()


def main(argv):
    preview = '--preview' in argv
    only = [a for a in argv if not a.startswith('--')]
    done = []
    for s in all_sprites():
        if only and s.id not in only:
            continue
        with open(os.path.join(ART, 'sprites', s.id + '.txt'), 'w') as fh:
            fh.write(to_grid(s))
        if preview:
            os.makedirs('/tmp/sculpt', exist_ok=True)
            to_png(s, f'/tmp/sculpt/{s.id}.png', 4)
        done.append(s.id)
    print('wrote', len(done), 'sprites:', ' '.join(done))


if __name__ == '__main__':
    main(sys.argv[1:])
