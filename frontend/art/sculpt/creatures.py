"""The fourteen region creatures, drawn with the sculptor. 48 x 48, facing left (toward the companion).

Each one is still built around the idea its unit teaches (art/STYLE.md), but now with its own face and
attitude: mischievous, smug, sleepy, fierce. They are wild, not scary.
"""
from sculpt import *


def S(id_, name, label, draw, mats):
    return Sprite(id_, name, label, f'battle/creatures/{id_}.svg', 'left', 48, draw, mats)


# ---------- py.u01 Inkwisp (Storm): an ink bottle whose spirit crackles with static
INK_M = {'glass': Material(['#3a3a6a', '#5a5a9a', '#8a8ac8', '#c4c4f0', '#ffffff'], '#1d1838'),
         'ink': mat('#4a2f9a'), 'cork': mat('#c9874a'), 'label': mat('#f0e6c8', 0.6),
         'spirit': Material(['#2a1a6a', '#4a32a8', '#6a52d0', '#9a86f0', '#d8ccff'], '#1a0f48')}


def inkwisp(c, f):
    b = f
    bottle = c.ellipse_mask(25, 37, 10.5, 8.5) | c.poly_mask([(20, 30), (30, 30), (29, 24), (21, 24)])
    c.blob('glass', bottle, bulge=1.2)
    c.decal('ink', c.ellipse_mask(25, 39, 9.5, 6.0) & bottle)
    c.decal('label', c.poly_mask([(18, 34), (32, 34), (32, 40), (18, 40)]) & bottle)
    c.pixels(20, 36, ['#.##.#.#', '.#..#.#.'], {'#': '#4a2f9a'})
    c.ellipse('cork', 25, 23, 4.0, 2.4)
    # the spirit curls up out of the neck and leans toward the foe
    c.stroke('spirit', [(26, 21), (30, 14 + b), (22, 9 + b), (14, 11 + b)], 3.2, 1.0)
    c.ellipse('spirit', 18, 11 + b, 9.0, 7.5)
    c.poly('spirit', [(24, 6 + b), (30, 1 + b), (26, 9 + b)])
    big_eye(c, 14, 10.5 + b, 2.6, 3.2, iris='#ffd84a', style='fierce', facing=-1, glint='#ffffff', lid='#120a30')
    big_eye(c, 21, 10.5 + b, 2.4, 3.0, iris='#ffd84a', style='fierce', facing=-1, glint='#ffffff', lid='#120a30')
    mouth(c, 13, 15 + b, 'grin', colour='#120a30')
    for (x, y) in ((8, 6 + f), (6, 14 - f), (31, 7), (34, 12 + f)):
        c.px(x, y, '#fff09a')
    c.px(9, 18 - f, '#ffd84a'); c.px(10, 19 - f, '#ffd84a')


# ---------- py.u02 Forkfin (Tide): a shoal fish whose tail splits three ways: if, elif, else
FORK_M = {'scale': mat('#3a9ae0'), 'belly': mat('#d8f2ff', 0.6), 'fin': mat('#2a68b8'), 'tip': mat('#ffd84a')}


def forkfin(c, f):
    b = f
    for k, (ty, tx) in enumerate(((10, 44), (22, 46), (34, 44))):
        c.stroke('fin', [(32, 23 + b), (38, (23 + ty) / 2 + b), (tx, ty + b - (1 if f and k == 1 else 0))], 2.6, 1.0)
        c.ellipse('tip', tx, ty + b, 1.8, 1.8)
    body = c.ellipse_mask(20, 24 + b, 14.0, 9.0)
    c.blob('scale', body)
    c.decal('belly', c.ellipse_mask(19, 29 + b, 11.0, 4.0) & body)
    for x in (20, 24, 28):
        c.decal('fin', c.ellipse_mask(x, 21 + b, 1.0, 3.0) & body, tone=1)
    c.poly('fin', [(16, 16 + b), (24, 8 + b), (26, 16 + b)])
    c.poly('fin', [(18, 31 + b), (22, 37 + b), (24, 30 + b)])
    big_eye(c, 12, 22 + b, 3.0, 3.4, iris='#1f3f8f', style='round', facing=-1)
    mouth(c, 6, 27 + b, 'o', colour='#123a6a')
    for (x, y) in ((4, 14 - f), (2, 9 - f)):
        c.px(x, y, '#c9ecfb')


# ---------- py.u03 Rootloop (Grove): a vine serpent curled in a ring, chasing its own tail
ROOT_M = {'vine': mat('#3aa860'), 'vined': mat('#24704a'), 'leaf': mat('#8ad860'), 'belly': mat('#e0f0a0', 0.6)}


def rootloop(c, f):
    b = f
    ring = c.ellipse_mask(24, 27, 15.0, 14.0) & ~c.ellipse_mask(24, 27, 8.5, 7.5)
    c.blob('vine', ring, bulge=1.0)
    for k in range(10):
        a = math.radians(k * 36 + 10)
        x, y = 24 + math.cos(a) * 12, 27 + math.sin(a) * 11
        c.decal('vined', c.ellipse_mask(x, y, 1.2, 1.2), tone=1)
    # leaves sprouting from the coil
    for (x, y, r) in ((36, 16, -30), (12, 40, 30), (38, 36, 20)):
        c.ellipse('leaf', x, y, 3.4, 1.8, rot=r)
    # head at top-left, jaws open toward its own tail
    c.ellipse('vine', 12, 13 + b, 7.5, 6.0)
    c.poly('vine', [(6, 15 + b), (2, 18 + b), (8, 18 + b)])
    c.stroke('vined', [(18, 8 + b), (21, 3 + b), (25, 4 + b)], 1.4, 0.6)
    c.ellipse('leaf', 25, 4 + b, 2.6, 1.6, rot=20)
    big_eye(c, 11, 11 + b, 2.4, 2.8, iris='#c2331f', style='fierce', facing=-1)
    mouth(c, 4, 16 + b, 'fang', colour='#123a20')
    # tail tip, just out of reach
    c.stroke('vine', [(14, 26), (8, 22 - f), (5, 24 - f)], 2.0, 0.8)


# ---------- py.u04 Shelfmole (Grove): a mole with a cabinet of labelled drawers grown into its back
MOLE_M = {'fur': mat('#7a7088'), 'nose': mat('#ff8aa8'), 'wood': mat('#c9874a'), 'woodd': mat('#8a5030'),
          'moss': mat('#6ac050'), 'claw': mat('#f0e6c8', flat=True, flat_tone=3), 'brass': mat('#f2c23c')}


def shelfmole(c, f):
    b = f
    c.ellipse('fur', 32, 41, 5.0, 3.0, tone_bias=-0.3)
    c.ellipse('fur', 22, 31 + b, 16.0, 11.0)
    cab = c.poly_mask([(22, 26 + b), (24, 8 + b), (42, 8 + b), (42, 28 + b)])
    c.blob('wood', cab, bulge=0.4)
    for (y0, y1) in ((10, 15), (17, 22)):
        for (x0, x1) in ((26, 32), (34, 40)):
            c.decal('woodd', c.poly_mask([(x0, y0 + b), (x1, y0 + b), (x1, y1 + b), (x0, y1 + b)]) & ~c.poly_mask([(x0 + 0.8, y0 + b + 0.8), (x1 - 0.8, y0 + b + 0.8), (x1 - 0.8, y1 + b - 0.8), (x0 + 0.8, y1 + b - 0.8)]), tone=0)
            c.px((x0 + x1) // 2, (y0 + y1) // 2 + b, '#f2c23c')
    # one drawer open, a key peeking out
    c.poly('woodd', [(34, 17 + b), (44, 15 + b), (44, 21 + b), (34, 22 + b)])
    c.px(42, 14 + b, '#f2c23c'); c.px(43, 13 + b, '#f2c23c')
    c.ellipse('moss', 33, 8 + b, 9.0, 2.0)
    c.ellipse('fur', 12, 32 + b, 8.5, 7.0)
    c.ellipse('nose', 4.5, 33 + b, 2.4, 2.0)
    for x in (8, 10, 12):
        c.px(x, 40, '#f0e6c8')
    c.ellipse('fur', 12, 40, 4.6, 2.6)
    for x in (8, 10, 12):
        c.px(x, 42, '#f0e6c8')
    # tiny spectacles: it is the keeper of the drawers
    big_eye(c, 9, 29 + b, 1.8, 2.2, iris='#2a2350', style='sleepy', facing=-1)
    big_eye(c, 15, 29 + b, 1.8, 2.2, iris='#2a2350', style='sleepy', facing=-1)
    c.pixels(6, 27 + b, ['#####.#####'], {'#': '#f2c23c'})
    mouth(c, 7, 35 + b, 'cat', colour='#3a2a40')


# ---------- py.u05 Echobell (Storm): a storm bell that stays silent until called, then answers
BELL_M = {'bell': mat('#f2c23c'), 'belld': mat('#b8801c'), 'wing': mat('#7a62d0'),
          'spark': Material(['#c98a12', '#f2b81c', '#ffd84a', '#fff09a', '#ffffff'], '#7a4a08', glow=True)}


def echobell(c, f):
    b = f
    for side in (-1, 1):
        x = 24 + side * 13
        c.poly('wing', [(24 + side * 7, 18 + b), (x + side * 9, 10 + b - f), (x + side * 6, 20 + b), (x + side * 10, 26 + b), (24 + side * 8, 26 + b)])
    bell = c.poly_mask([(15, 33 + b), (17, 16 + b), (24, 9 + b), (31, 16 + b), (33, 33 + b)]) | c.ellipse_mask(24, 33 + b, 11, 3)
    c.blob('bell', bell, bulge=1.3)
    c.decal('belld', c.ellipse_mask(24, 33 + b, 11, 1.4) & bell, tone=1)
    c.ellipse('belld', 24, 8 + b, 2.6, 2.2)
    # clapper swinging
    c.ellipse('belld', 24 + (2 if f else -2), 38 + b, 2.6, 2.6)
    big_eye(c, 20, 22 + b, 2.4, 3.0, iris='#5a3fd0', style='happy' if f else 'round', facing=-1)
    big_eye(c, 27.5, 22 + b, 2.2, 2.8, iris='#5a3fd0', style='happy' if f else 'round', facing=-1)
    mouth(c, 21, 27 + b, 'o' if f else 'small', colour='#5a3a08')
    blush(c, 17, 26 + b, '#ff9fae', 2)
    if f:
        for (x, y) in ((6, 30), (8, 34), (40, 30), (38, 34)):
            c.px(x, y, '#ffd84a')
        c.stroke('spark', [(5, 26), (2, 22)], 0.6, line=False)
        c.stroke('spark', [(43, 26), (46, 22)], 0.6, line=False)


# ---------- py.u06 Snagback (Ember): a cinder beetle whose burrs catch every error that falls on it
SNAG_M = {'shell': mat('#d0482a'), 'shelld': mat('#8a2418'), 'body': mat('#3a2a3a'), 'burr': mat('#ffb23b'),
          'err': mat('#f0e6c8', flat=True, flat_tone=3)}


def snagback(c, f):
    b = f
    for k, x in enumerate((14, 22, 30)):
        c.stroke('body', [(x, 34), (x - 3 + (1 if (k + f) % 2 else 0), 41)], 1.2)
    shell = c.ellipse_mask(26, 25 + b, 15.0, 12.0)
    c.blob('shell', shell)
    c.decal('shelld', c.poly_mask([(26, 12 + b), (27, 12 + b), (27, 38 + b), (26, 38 + b)]) & shell, tone=0)
    for (x, y) in ((18, 18), (32, 16), (36, 26), (20, 30), (30, 32)):
        c.decal('shelld', c.ellipse_mask(x, y + b, 2.0, 1.6), tone=1)
    for (x, y) in ((16, 12), (25, 9), (34, 11), (41, 18), (42, 28)):
        c.poly('burr', [(x - 2, y + 2 + b), (x, y - 3 + b), (x + 2, y + 2 + b)])
    # a caught error stuck on its back
    c.pixels(30, 19 + b, ['####', '#..#', '####'], {'#': '#f0e6c8', '.': '#c2331f'})
    c.ellipse('body', 9, 28 + b, 7.0, 6.0)
    c.stroke('body', [(5, 23 + b), (2, 17 + b), (5, 14 + b)], 0.8)
    c.stroke('body', [(9, 22 + b), (8, 16 + b), (11, 13 + b)], 0.8)
    big_eye(c, 6, 27 + b, 2.0, 2.4, iris='#ffb23b', style='fierce', facing=-1, lid='#120a10')
    big_eye(c, 11, 27 + b, 1.8, 2.2, iris='#ffb23b', style='fierce', facing=-1, lid='#120a10')
    mouth(c, 5, 31 + b, 'grin', colour='#120a10')


# ---------- py.u07 Kitshell (Tide): a harbour crab living in a stack of borrowed crates, a die on top
KIT_M = {'crab': mat('#e8603a'), 'crate': mat('#c9874a'), 'crated': mat('#8a5030'), 'die': mat('#f4eedc', 0.5),
         'claw': mat('#ff8a5a')}


def kitshell(c, f):
    b = f
    for x in (14, 20, 30, 36):
        c.stroke('crab', [(x, 34), (x + (-3 if x < 25 else 3), 41)], 1.2)
    # crates: two stacked boxes on its back
    for (x0, y0, x1, y1) in ((22, 14, 40, 30), (26, 4, 38, 14)):
        box = c.poly_mask([(x0, y0 + b), (x1, y0 + b), (x1, y1 + b), (x0, y1 + b)])
        c.blob('crate', box, bulge=0.3)
        c.decal('crated', c.poly_mask([(x0, (y0 + y1) / 2 + b - 0.5), (x1, (y0 + y1) / 2 + b - 0.5), (x1, (y0 + y1) / 2 + b + 0.5), (x0, (y0 + y1) / 2 + b + 0.5)]), tone=0)
    c.pixels(28, 18 + b, ['#.#.##', '##..#.'], {'#': '#5a3018'})
    die = c.poly_mask([(29, -1 + b), (35, -1 + b), (35, 5 + b), (29, 5 + b)])
    c.blob('die', die, bulge=0.3)
    for (x, y) in ((30, 0), (32, 2), (34, 4)):
        c.px(x, y + b, '#1d1830')
    c.ellipse('crab', 18, 30 + b, 12.0, 7.0)
    # eyes on stalks
    for x in (11, 17):
        c.stroke('crab', [(x + 2, 25 + b), (x, 19 + b)], 1.0)
        c.ellipse('die', x, 17 + b, 3.0, 3.2)
        c.px(x - 1, 17 + b, '#1d1830'); c.px(x - 1, 18 + b, '#1d1830'); c.px(x, 16 + b, '#ffffff')
    mouth(c, 11, 31 + b, 'smile', colour='#5a1a10')
    # big claw raised (with a tiny tag on it)
    c.ellipse('claw', 5, 27 + b - f, 4.6, 3.6, rot=-30)
    c.poly('crab', [(3, 24 + b - f), (0, 20 + b - f), (5, 23 + b - f)])
    c.stroke('crab', [(8, 30 + b), (5, 28 + b - f)], 1.4)


# ---------- py.u08 Twicewatch (Grove): a standing stone with two eyes that checks everything twice
TWICE_M = {'stone': mat('#8d93ab'), 'moss': mat('#6ac050'), 'rune': Material(['#2a8a5c', '#3ab878', '#6ae0a0', '#b8ffd8', '#ffffff'], '#123a2a', glow=True)}


def twicewatch(c, f):
    b = f
    stone = c.poly_mask([(12, 44), (10, 18), (16, 4 + b), (30, 3 + b), (36, 16), (36, 44)])
    c.blob('stone', stone, bulge=0.6)
    c.decal('moss', (c.ellipse_mask(22, 4 + b, 12, 3.0) | c.ellipse_mask(12, 40, 4, 4)) & stone)
    # two stacked eyes: the second checks what the first saw
    for k, y in enumerate((14, 27)):
        socket = c.ellipse_mask(22, y + b, 6.0, 4.6)
        c.paint(socket, 'rune', line=False, tones=(1, 1))
        style = 'sleepy' if (k == 1 and f) else 'round'
        big_eye(c, 22, y + b, 4.2, 3.4, iris='#3ab878', style=style, facing=-1, lid='#123a2a', glint='#eaffff')
    c.pixels(14, 35 + b, ['#.#', '.#.', '#.#'], {'#': '#6ae0a0'})
    c.pixels(26, 35 + b, ['##.', '.#.', '.##'], {'#': '#6ae0a0'})
    c.px(32, 38, '#6ae0a0')


# ---------- py.u09 Keepfin (Tide): a deep-water fish whose lure is a jar with a saved page inside
KEEP_M = {'scale': mat('#2a4a9a'), 'belly': mat('#4a7ac8'), 'fin': mat('#1a2a6a'),
          'jar': Material(['#7fb6e8', '#a8d8f5', '#c9ecfb', '#e6f8ff', '#ffffff'], '#2a5a9a', glow=True),
          'page': mat('#fff4c8', flat=True, flat_tone=3)}


def keepfin(c, f):
    b = f
    c.poly('fin', [(36, 24 + b), (46, 14 + b), (44, 24 + b), (46, 34 + b)])
    body = c.ellipse_mask(24, 26 + b, 15.0, 12.0)
    c.blob('scale', body)
    c.decal('belly', c.ellipse_mask(22, 33 + b, 11, 5) & body)
    for x in (24, 29, 34):
        c.decal('fin', c.ellipse_mask(x, 24 + b, 1.0, 4.0) & body, tone=1)
    c.poly('fin', [(20, 15 + b), (28, 6 + b), (32, 16 + b)])
    # the lure: a stalk curving forward to a glowing jar holding a page
    c.stroke('fin', [(18, 15 + b), (14, 5 + b), (6, 4 + b)], 0.9, 0.7)
    c.paint(c.ellipse_mask(5, 9 + b + f, 3.6, 4.0), 'jar', line=False)
    c.pixels(4, 8 + b + f, ['##', '#.', '##'], {'#': '#fff4c8', '.': '#c9a050'})
    # big toothy grin, but friendly: wide eyes
    big_eye(c, 15, 22 + b, 3.4, 3.8, iris='#ffd84a', style='round', facing=-1, glint='#ffffff')
    c.pixels(8, 29 + b, ['#########', '#w.w.w.w#', '.#######.'], {'#': '#0e1838', 'w': '#ffffff', '.': '#c2331f'})


# ---------- py.u10 Glyphweaver (Ember): a lantern spider whose web lights up where the letters match
GLYPH_M = {'body': mat('#5a3a4a'), 'lamp': Material(['#c8331f', '#f06a24', '#ffb23b', '#ffe27a', '#fffbe0'], '#7a2a14', glow=True),
           'leg': mat('#3a2a3a'), 'silk': Material(['#c9b8a0'] * 5, '#c9b8a0', flat=True)}


def glyphweaver(c, f):
    b = f
    # web threads with a few lit letters
    for (x0, y0, x1, y1) in ((24, 0, 24, 10), (2, 4, 18, 14), (46, 4, 30, 14)):
        c.stroke('silk', [(x0, y0), (x1, y1)], 0.5, line=False)
    for (x, y, ch) in ((8, 6, 'a'), (40, 6, 'b'), (24, 3, 'c')):
        c.px(x, y, '#ffe27a' if (f and ch != 'b') or (not f and ch == 'b') else '#c9b8a0')
    def line(p0, p1, col):
        n = int(max(abs(p1[0] - p0[0]), abs(p1[1] - p0[1]))) + 1
        for i in range(n + 1):
            t = i / n
            c.px(int(round(p0[0] + (p1[0] - p0[0]) * t)), int(round(p0[1] + (p1[1] - p0[1]) * t)), col)
    for k in range(4):
        for side in (-1, 1):
            hip = (24 + side * 5, 25 + k * 1.5 + b)
            knee = (24 + side * (11 + k * 3), 18 + k * 4 + b - (1 if (k + f) % 2 else 0))
            foot = (24 + side * (14 + k * 3), 41)
            line(hip, knee, '#2a1a2a')
            line(knee, foot, '#2a1a2a')
            c.px(int(knee[0]), int(knee[1]) - 1, '#7a5a6a')
    c.paint(c.ellipse_mask(24, 15 + b, 7.0, 7.5), 'lamp', line=False)
    c.paint(c.ellipse_mask(24, 15 + b, 3.6, 4.0), 'lamp', line=False, tones=(3, 4))
    for y in (10, 13, 16, 19):
        c.px(19, y + b, '#c8331f'); c.px(29, y + b, '#c8331f')
    c.ellipse('body', 24, 27 + b, 6.5, 5.5)
    for (x, y) in ((20, 25), (22, 24), (26, 24), (28, 25)):
        c.px(x, y + b, '#ffd84a')
    big_eye(c, 21.5, 28 + b, 1.8, 2.2, iris='#ffb23b', style='fierce', facing=-1, lid='#120a10')
    big_eye(c, 26.5, 28 + b, 1.8, 2.2, iris='#ffb23b', style='fierce', facing=-1, lid='#120a10')
    mouth(c, 22, 31 + b, 'fang', colour='#120a10')


# ---------- py.u11 Tesserstag (Ember): a stag forged from separate plates, bolted into one object
TESS_M = {'plate': mat('#9aa3b8'), 'plated': mat('#6a7290'), 'bolt': mat('#f2c23c'),
          'core': Material(['#c8331f', '#f06a24', '#ffb23b', '#ffe27a', '#fffbe0'], '#7a2a14', glow=True)}


def tesserstag(c, f):
    b = f
    for x in (16, 22, 32, 38):
        c.stroke('plated', [(x, 30), (x + (1 if x % 2 else -1), 42)], 1.6)
        c.px(x, 43, '#f2c23c')
    body = c.poly_mask([(12, 32 + b), (14, 22 + b), (40, 22 + b), (42, 32 + b)])
    c.blob('plate', body, bulge=0.4)
    for x in (20, 28, 36):
        c.decal('plated', c.poly_mask([(x, 22 + b), (x + 0.8, 22 + b), (x + 0.8, 32 + b), (x, 32 + b)]), tone=0)
        c.px(x - 2, 24 + b, '#f2c23c'); c.px(x - 2, 30 + b, '#f2c23c')
    c.paint(c.ellipse_mask(26, 27 + b, 2.6, 2.6), 'core', line=False)
    neck = c.poly_mask([(12, 24 + b), (8, 14 + b), (14, 12 + b), (18, 22 + b)])
    c.blob('plated', neck, bulge=0.4)
    head = c.poly_mask([(2, 17 + b), (6, 10 + b), (14, 9 + b), (15, 16 + b), (8, 19 + b)])
    c.blob('plate', head, bulge=0.5)
    # antlers: branching bars
    for side, x0 in ((-1, 8), (1, 13)):
        c.stroke('plated', [(x0, 10 + b), (x0 + side * 3, 4 + b), (x0 + side * 2, -1 + b)], 1.0)
        c.stroke('plated', [(x0 + side * 2, 6 + b), (x0 + side * 6, 3 + b)], 0.8)
        c.px(x0 + side * 2, 0 + b, '#ffb23b'); c.px(x0 + side * 6, 3 + b, '#ffb23b')
    big_eye(c, 7, 13 + b, 1.8, 2.0, iris='#ffb23b', style='fierce', facing=-1, lid='#1a1a2a')
    c.px(3, 16 + b, '#1a1a2a')
    c.stroke('plated', [(41, 24 + b), (45, 20 + b - f)], 1.0)


# ---------- py.u12 Archwarden (Storm): a walking arch held together by its keystone eye
ARCH_M = {'stone': mat('#8a84a8'), 'stoned': mat('#5e5880'),
          'key': Material(['#5b45b0', '#8f78e0', '#c9b8ff', '#ede6ff', '#ffffff'], '#2a1f5a', glow=True)}


def archwarden(c, f):
    b = f
    opening = c.ellipse_mask(24, 26 + b, 10.0, 13.0) | ((c.xx > 14) & (c.xx < 34) & (c.yy > 26 + b))
    arch = c.ellipse_mask(24, 22 + b, 19.0, 18.0) & ~opening & (c.yy < 40 + b)
    c.blob('stone', arch, bulge=0.6)
    # block joints
    for k in range(9):
        a = math.radians(180 + k * 22.5)
        x0, y0 = 24 + math.cos(a) * 10.5, 22 + b + math.sin(a) * 13.5
        x1, y1 = 24 + math.cos(a) * 18.5, 22 + b + math.sin(a) * 17.5
        c.decal('stoned', c.stroke_mask([(x0, y0), (x1, y1)], 0.45) & arch, tone=0)
    # feet: two blocks stepping
    c.poly('stoned', [(4, 40 + b), (14, 40 + b), (14 - f, 45), (3 - f, 45)])
    c.poly('stoned', [(34, 40 + b), (44, 40 + b), (45 + f, 45), (34 + f, 45)])
    # keystone eye at the top
    key = c.poly_mask([(19, 1 + b), (29, 1 + b), (27, 11 + b), (21, 11 + b)])
    c.paint(key, 'key', line=True)
    big_eye(c, 24, 6 + b, 2.8, 2.8 if not f else 2.8, iris='#5b45b0', style='shut' if f else 'fierce', facing=-1, lid='#1a1238', glint='#ffffff')
    for (x, y) in ((6, 6 - f), (42, 8 + f)):
        c.px(x, y, '#ddd0ff')


# ---------- cs.u01 Flickerray (Storm): a storm ray whose wing spots flick on and off like bits
RAY_M = {'ray': mat('#5b45b0'), 'rayl': mat('#8f78e0'), 'belly': mat('#ddd0ff', 0.6)}


def flickerray(c, f):
    b = f
    wing = c.poly_mask([(4, 22 + b - f), (16, 12 + b), (32, 12 + b), (46, 22 + b - f), (34, 28 + b), (14, 28 + b)])
    c.blob('ray', wing, bulge=0.7)
    c.stroke('ray', [(24, 28 + b), (26, 38 + b), (30, 44 + b)], 1.6, 0.6)
    c.px(30, 45 + b, '#ffd84a')
    # eight wing spots: bits, flicking
    bits = [1, 0, 1, 1, 0, 1, 0, 0] if not f else [0, 1, 1, 0, 1, 0, 0, 1]
    for k, on in enumerate(bits):
        x = 9 + k * 4 + (2 if k >= 4 else 0)
        y = 20 + (1 if k in (0, 7) else 0)
        c.px(x, y + b, '#fff09a' if on else '#33265e')
        c.px(x + 1, y + b, '#fff09a' if on else '#33265e')
    c.ellipse('rayl', 22, 16 + b, 7.0, 4.6)
    big_eye(c, 19, 15.5 + b, 2.2, 2.6, iris='#ffd84a', style='round', facing=-1)
    big_eye(c, 25, 15.5 + b, 2.0, 2.4, iris='#ffd84a', style='round', facing=-1)
    mouth(c, 20, 19 + b, 'smirk', colour='#1d1238')


# ---------- cs.u03 Bisquid (Tide): a squid that finds things by splitting the dark in half
SQUID_M = {'squid': mat('#3a8ad8'), 'squidd': mat('#2a5aa8'), 'spot': mat('#c9ecfb', 0.6)}


def bisquid(c, f):
    b = f
    for k in range(6):
        x0 = 15 + k * 3.6
        sway = (1 if (k + f) % 2 else -1) * 2
        c.stroke('squidd' if k % 2 else 'squid', [(x0, 26 + b), (x0 + sway, 34 + b), (x0 - sway, 42)], 1.6, 0.8)
    mantle = c.poly_mask([(13, 28 + b), (14, 12 + b), (24, 1 + b), (34, 12 + b), (35, 28 + b)])
    c.blob('squid', mantle, bulge=1.1)
    # the halving line down the middle: one side lit, one side dark
    c.decal('squidd', mantle & (c.xx > 24.5), tone=1)
    c.decal('spot', c.ellipse_mask(19, 12 + b, 2.0, 2.0) & mantle)
    c.decal('spot', c.ellipse_mask(28, 9 + b, 1.4, 1.4) & mantle)
    big_eye(c, 19.5, 21 + b, 2.8, 3.2, iris='#1f3f8f', style='round', facing=-1)
    big_eye(c, 29, 21 + b, 2.6, 3.0, iris='#1f3f8f', style='determined', facing=-1)
    mouth(c, 23, 26 + b, 'small', colour='#0e2a5a')


# ---------- finale: The Hush, everything Corvane paused, risen from the shuffled cards of the Archive
HUSH_M = {'hush': Material(['#1c1830', '#2e2850', '#463e72', '#655d9a', '#8e86c4'], '#0c0a1a'),
          'hood': Material(['#141026', '#221d3e', '#352f5e', '#4e4784', '#7069a8'], '#08060f'),
          'card': Material(['#9a92ae', '#c8c0d8', '#e6e0ee', '#f6f2fa', '#ffffff'], '#3a3458'),
          'cardd': mat('#8a82a8', 0.6)}


def hush(c, f):
    b = f
    # a hooded cloak of static, peaked at the top, wide at the shoulders, frayed into wisps at the bottom
    cloak = c.poly_mask([(21, 1 + b), (31, 8 + b), (40, 22 + b), (44, 38), (5, 38), (9, 20 + b)]) | c.ellipse_mask(25, 26 + b, 17.0, 12.0)
    c.blob('hush', cloak, bulge=1.1)
    # the hood's shadow, where the face hangs in the dark
    face = c.ellipse_mask(22, 19 + b, 10.5, 8.5)
    c.decal('hood', face & cloak, tone=0)
    for k, x in enumerate((7, 13, 19, 25, 31, 37, 42)):
        c.stroke('hush', [(x, 36), (x - 1 + (f if k % 2 else -f), 41), (x + (1 if k % 2 else -1), 46)], 2.4, 0.4)
    # long arms reaching out toward the foe, fingers spread
    c.stroke('hush', [(12, 27 + b), (6, 31 + b), (2, 28 + b)], 3.0, 1.4)
    for (dx, dy) in ((-2, -3), (-3, 0), (-2, 2)):
        c.stroke('hush', [(2, 28 + b), (2 + dx, 28 + b + dy)], 0.8, 0.5)
    c.stroke('hush', [(37, 28 + b), (43, 32 + b), (46, 29 + b)], 2.8, 1.3)
    # hollow eyes and a jagged grin that glow pale in the hood
    big_eye(c, 17, 18 + b, 3.4, 3.8, iris='#cbbcff', style='fierce', facing=-1, glint='#ffffff', lid='#08060f')
    big_eye(c, 27, 18 + b, 3.2, 3.6, iris='#cbbcff', style='fierce', facing=-1, glint='#ffffff', lid='#08060f')
    c.pixels(15, 24 + b, ['#.#.#.#.#.#.#', '.#.#.#.#.#.#.'], {'#': '#e8e2ff'})
    # paused cards circling it, caught mid-flutter
    for (x, y, tilt) in ((2, 7 - f, 0), (40, 4 + f, 1), (42, 16 - f, 0), (0, 16 + f, 1), (33, 0 + f, 0)):
        card = c.poly_mask([(x, y + tilt), (x + 5, y), (x + 5 + tilt, y + 6), (x + tilt, y + 6 + tilt)])
        c.paint(card, 'card', line=True)
        c.decal('cardd', c.stroke_mask([(x + 1, y + 2 + tilt), (x + 4, y + 2)], 0.35) & card, tone=1)
        c.decal('cardd', c.stroke_mask([(x + 1, y + 4 + tilt), (x + 4, y + 4)], 0.35) & card, tone=1)
    for (x, y) in ((12, 3 + f), (38, 12 - f), (8, 34 - f)):
        c.px(x, y, '#d8ccff')


SPECS = [
    ('py.u01', 'Inkwisp', 'Inkwisp, a mischievous ink spirit curling out of a glass ink bottle, crackling with static', inkwisp, INK_M),
    ('py.u02', 'Forkfin', 'Forkfin, a round shoal fish whose tail splits three ways, like an if, an elif and an else', forkfin, FORK_M),
    ('py.u03', 'Rootloop', 'Rootloop, a leafy vine serpent curled in a ring, snapping at its own tail', rootloop, ROOT_M),
    ('py.u04', 'Shelfmole', 'Shelfmole, a sleepy mole in gold spectacles with a cabinet of drawers grown into its back', shelfmole, MOLE_M),
    ('py.u05', 'Echobell', 'Echobell, a golden storm bell with little wings that rings when it is called', echobell, BELL_M),
    ('py.u06', 'Snagback', 'Snagback, a cinder beetle with burrs on its shell and a caught error stuck to its back', snagback, SNAG_M),
    ('py.u07', 'Kitshell', 'Kitshell, a harbour crab living in a stack of borrowed crates with a die on top', kitshell, KIT_M),
    ('py.u08', 'Twicewatch', 'Twicewatch, a mossy standing stone with two stacked glowing eyes that check everything twice', twicewatch, TWICE_M),
    ('py.u09', 'Keepfin', 'Keepfin, a deep-water fish with a wide grin whose lure is a glowing jar with a saved page inside', keepfin, KEEP_M),
    ('py.u10', 'Glyphweaver', 'Glyphweaver, a lantern spider whose web lights up where the letters match', glyphweaver, GLYPH_M),
    ('py.u11', 'Tesserstag', 'Tesserstag, a stag forged from separate metal plates bolted together around a glowing core', tesserstag, TESS_M),
    ('py.u12', 'Archwarden', 'Archwarden, a walking stone arch held together by its keystone eye', archwarden, ARCH_M),
    ('cs.u01', 'Flickerray', 'Flickerray, a storm ray whose eight wing spots flick on and off like bits', flickerray, RAY_M),
    ('hush', 'The Hush', 'The Hush, a hunched cloak of grey-violet static with hollow pale eyes, paused cards circling it', hush, HUSH_M),
    ('cs.u03', 'Bisquid', 'Bisquid, a squid split down the middle, one half lit and one half dark, that finds things by halving', bisquid, SQUID_M),
]


def sprites():
    return [S(*spec) for spec in SPECS]
