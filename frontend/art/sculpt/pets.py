"""The boss pets, drawn with the sculptor. 32 x 32, facing right. One per Hushwarden (units 1 to 11), won
by beating the boss on the first try (backend/app/bosses.py). Small, friendly, each with one idea from
its unit, like the creatures.
"""
from sculpt import *


def P(unit, name, label, draw, mats):
    return Sprite(f'pet-{unit}', name, label, f'battle/pets/{unit}.svg', 'right', 32, draw, mats)


GLOW = Material(['#e0a21c', '#ffd84a', '#ffe98a', '#fff4c0', '#ffffff'], '#8a5a08', glow=True)
EMBER = Material(['#c8331f', '#f06a24', '#ffb23b', '#ffe27a', '#fffbe0'], '#7a2a14', glow=True)


def glimmer(c, f):
    b = f
    for side in (-1, 1):
        c.ellipse('wing', 16 + side * 8, 12 + b - f, 6.0, 4.6, rot=side * 25)
        c.ellipse('wingl', 16 + side * 7, 18 + b, 4.0, 3.0, rot=-side * 20)
    c.ellipse('fur', 16, 15 + b, 5.0, 6.0)
    c.paint(c.ellipse_mask(16, 21 + b, 3.6, 3.6), 'glow', line=True)
    c.stroke('fur', [(14, 9 + b), (11, 4 + b)], 0.6)
    c.stroke('fur', [(18, 9 + b), (21, 4 + b)], 0.6)
    big_eye(c, 14.5, 13 + b, 1.6, 2.0, iris='#5a3fd0')
    big_eye(c, 18.5, 13 + b, 1.5, 1.9, iris='#5a3fd0')


def tally(c, f):
    b = f
    for x in (9, 13, 19, 23):
        c.stroke('shell', [(x, 22), (x + (-2 if x < 16 else 2), 27)], 0.8)
    c.ellipse('shell', 16, 18 + b, 10.0, 6.5)
    for x in (12, 14, 16, 18):
        c.px(x, 15 + b, '#5a5a70')
    c.px(11, 17 + b, '#5a5a70'); c.px(19, 13 + b, '#5a5a70')
    c.stroke('shell', [(24, 17 + b), (27, 10 + b - f)], 1.2)
    c.ellipse('claw', 27.5, 8.5 + b - f, 2.6, 2.0, rot=-30)
    for x in (13, 19):
        c.stroke('shell', [(x, 13 + b), (x, 9 + b)], 0.5)
        c.ellipse('eye', x, 8 + b, 1.6, 1.6)
        c.px(x, 8 + b, '#1d1830')
    mouth(c, 15, 20 + b, 'small', colour='#3a3a50')


def spindle(c, f):
    b = f
    c.ellipse('nut', 16, 18 + b, 7.0, 8.0)
    c.ellipse('cap', 16, 11 + b, 7.6, 3.4)
    c.stroke('stem', [(16, 8 + b), (16, 5 + b)], 0.6)
    tilt = 8 if f else -8
    c.ellipse('leaf', 11, 4 + b, 5.0, 1.8, rot=tilt)
    c.ellipse('leaf', 21, 4 + b, 5.0, 1.8, rot=-tilt)
    big_eye(c, 14, 18 + b, 1.6, 2.2, iris='#3a2a1a')
    big_eye(c, 19, 18 + b, 1.5, 2.1, iris='#3a2a1a')
    blush(c, 12, 21 + b, '#ff9f8a', 1); blush(c, 21, 21 + b, '#ff9f8a', 1)


def cubby(c, f):
    b = f
    c.ellipse('fur', 14, 20 + b, 10.0, 6.5)
    c.poly('wood', [(10, 16 + b), (11, 6 + b), (22, 6 + b), (22, 16 + b)], bulge=0.3)
    for y in (8, 12):
        c.decal('woodd', c.poly_mask([(12, y + b), (21, y + b), (21, y + 0.8 + b), (12, y + 0.8 + b)]), tone=0)
        c.px(16, y + 2 + b, '#f2c23c')
    c.ellipse('fur', 23, 21 + b, 5.0, 4.4)
    c.paint(c.ellipse_mask(28, 21 + b, 1.8, 1.8), 'nose')
    big_eye(c, 23, 19.5 + b, 1.4, 1.8, iris='#2a2350', style='sleepy' if f else 'round')
    for x in (20, 24):
        c.px(x, 27, '#f0e6c8')


def chime(c, f):
    b = f
    c.ellipse('wing', 7, 16 + b - f, 4.0, 3.0, rot=-30)
    c.poly('bell', [(9, 24 + b), (11, 10 + b), (16, 5 + b), (21, 10 + b), (23, 24 + b)], bulge=1.2)
    c.ellipse('belld', 16, 24 + b, 8, 1.6)
    c.ellipse('belld', 16 + (1 if f else -1), 27 + b, 1.6, 1.6)
    c.poly('beak', [(22, 14 + b), (27, 15 + b), (22, 17 + b)])
    big_eye(c, 18, 13 + b, 1.6, 2.0, iris='#5a3fd0')
    c.ellipse('wing', 13, 17 + b, 3.0, 2.4, rot=20)
    c.px(16, 4 + b, '#9e84e6')


def soot(c, f):
    b = f
    c.stroke('fur', [(8, 22), (4, 16), (6, 10 + f)], 1.2, 0.8)
    c.px(6, 9 + f, '#ffd060')
    c.ellipse('fur', 14, 22, 7.5, 5.0)
    c.ellipse('fur', 21, 15 + b, 6.0, 5.5)
    c.poly('fur', [(16, 12 + b), (17, 5 + b), (20, 10 + b)])
    c.poly('fur', [(22, 10 + b), (26, 5 + b), (26, 12 + b)])
    c.px(17, 7 + b, '#ff8a2a'); c.px(25, 7 + b, '#ff8a2a')
    for (x, y) in ((12, 21), (13, 22), (15, 20), (10, 23)):
        c.px(x, y, '#ff6a2a')
    big_eye(c, 19.5, 15 + b, 1.6, 2.0, iris='#ffb23b', style='round', lid='#120a10', glint='#fffbe0')
    big_eye(c, 24, 15 + b, 1.5, 1.9, iris='#ffb23b', style='round', lid='#120a10', glint='#fffbe0')
    mouth(c, 21, 19 + b, 'cat', colour='#ff8a5a')
    for x in (10, 13, 17, 19):
        c.px(x, 27, '#2a2430')


def sprocket(c, f):
    b = f
    gear = c.ellipse_mask(6, 22, 4.6, 4.6) & ~c.ellipse_mask(6, 22, 1.4, 1.4)
    c.blob('metal', gear)
    for k in range(6):
        a = math.radians(k * 60 + f * 30)
        c.px(int(6 + math.cos(a) * 5.4), int(22 + math.sin(a) * 5.4), '#8a92a8')
    c.ellipse('fur', 15, 20 + b, 6.5, 6.5)
    c.ellipse('fur', 20, 12 + b, 5.6, 5.0)
    c.ellipse('muzzle', 23.5, 13.5 + b, 3.0, 2.4)
    c.px(26, 12 + b, '#2a1a10')
    big_eye(c, 20, 10.5 + b, 1.4, 1.8, iris='#2a1a10')
    c.ellipse('fur', 22, 21 + b, 2.2, 2.0)
    c.stroke('metal', [(23, 23 + b), (26, 19 + b)], 0.8)
    for x in (13, 18):
        c.px(x, 27, '#5a3a20')


def proof(c, f):
    b = f
    c.ellipse('feather', 16, 17 + b, 10.0, 10.0)
    c.decal('featherl', c.ellipse_mask(16, 22 + b, 6.0, 5.0))
    c.poly('feather', [(7, 10 + b), (7, 3 + b), (11, 8 + b)])
    c.poly('feather', [(25, 8 + b), (25, 3 + b), (21, 8 + b)])
    big_eye(c, 12, 14 + b, 3.0, 3.0, iris='#e0a21c', style='shut' if f else 'round')
    big_eye(c, 20.5, 14 + b, 3.0, 3.0, iris='#e0a21c')
    c.stroke('brass', [(20.5, 10 + b), (24, 12 + b), (23.5, 17 + b), (20.5, 18 + b)], 0.5, line=False)
    c.poly('beak', [(15, 17 + b), (17, 17 + b), (16, 20 + b)])
    for x in (13, 18):
        c.px(x, 27, '#e9b83c')


def quillfin(c, f):
    b = f
    for k in range(5):
        x0 = 11 + k * 2.4
        sway = 1 if (k + f) % 2 else -1
        c.stroke('squid', [(x0, 20 + b), (x0 + sway, 24 + b), (x0 - sway, 28)], 0.9, 0.5)
    c.poly('squid', [(9, 21 + b), (10, 10 + b), (16, 3 + b), (22, 10 + b), (23, 21 + b)], bulge=1.0)
    big_eye(c, 13.5, 15 + b, 1.8, 2.2, iris='#1f3f8f')
    big_eye(c, 19, 15 + b, 1.7, 2.1, iris='#1f3f8f')
    c.stroke('quillpen', [(23, 22 + b), (28, 12 + b)], 0.7, 0.3)
    c.px(23, 23 + b, '#1d1830')
    c.poly('paper', [(3, 18 + b), (8, 18 + b), (8, 24 + b), (3, 24 + b)], bulge=0.2)


def flicker(c, f):
    b = f
    for side in (-1, 1):
        c.poly('wing', [(16 + side * 3, 14 + b), (16 + side * 14, 8 + b - 2 * f), (16 + side * 13, 16 + b), (16 + side * 9, 14 + b), (16 + side * 8, 19 + b)])
    c.ellipse('fur', 16, 16 + b, 5.0, 5.4)
    c.poly('fur', [(12, 13 + b), (11, 5 + b), (15, 11 + b)])
    c.poly('fur', [(20, 13 + b), (21, 5 + b), (17, 11 + b)])
    big_eye(c, 14, 15 + b, 1.5, 1.8, iris='#ffb23b', lid='#120a10', glint='#fffbe0')
    big_eye(c, 18.5, 15 + b, 1.5, 1.8, iris='#ffb23b', lid='#120a10', glint='#fffbe0')
    mouth(c, 15, 19 + b, 'fang', colour='#4a1a10')
    if f:
        for (x, y) in ((24, 4), (26, 3), (27, 5)):
            c.px(x, y, '#ffd060')


def rivet(c, f):
    b = f
    for x in (9, 14, 19):
        c.stroke('plated', [(x, 22), (x - 2 + (1 if f and x == 14 else 0), 27)], 0.8)
    c.ellipse('plate', 15, 18 + b, 10.0, 7.5)
    c.decal('band', c.ellipse_mask(15, 18 + b, 10.0, 1.0), tone=2)
    for (x, y) in ((9, 15), (13, 13), (17, 13), (21, 15), (11, 21), (19, 21)):
        c.px(x, y + b, '#f2c23c')
    c.ellipse('plated', 25, 19 + b, 3.6, 3.4)
    c.stroke('plated', [(26, 16 + b), (28, 11 + b), (26, 8 + b)], 1.0, 0.5)
    big_eye(c, 25.5, 19 + b, 1.2, 1.5, iris='#ffb23b', lid='#1a1a2a')


SPECS = [
    ('py.u01', 'Glimmer', 'Glimmer, a lamp-moth with lavender wings and a lantern belly that kept one spark lit', glimmer,
     {'wing': mat('#b8a0f0'), 'wingl': mat('#d8c8ff'), 'fur': mat('#f0e8f8', 0.6), 'glow': GLOW}),
    ('py.u02', 'Tally', 'Tally, a little pebble crab with tally marks scratched on its shell, one claw raised to count', tally,
     {'shell': mat('#9aa0b8'), 'claw': mat('#ff8a6a'), 'eye': mat('#ffffff', flat=True, flat_tone=2)}),
    ('py.u03', 'Spindle', 'Spindle, an acorn-like seed with a two-leaf propeller on its head that spins and always knows when to stop', spindle,
     {'nut': mat('#c9874a'), 'cap': mat('#8a5a34'), 'stem': mat('#6a4a2a'), 'leaf': mat('#5fd35a')}),
    ('py.u04', 'Cubby', 'Cubby, a small grey mole with a pink star snout and a tiny two-drawer cabinet on its back', cubby,
     {'fur': mat('#8a84a0'), 'wood': mat('#c9874a'), 'woodd': mat('#8a5030'), 'nose': mat('#ff8aa8')}),
    ('py.u05', 'Chime', 'Chime, a round golden bell-bird with a little beak and violet wings, its clapper swinging underneath', chime,
     {'bell': mat('#f2c23c'), 'belld': mat('#b8801c'), 'wing': mat('#8f78e0'), 'beak': mat('#ff9a4a')}),
    ('py.u06', 'Soot', 'Soot, a coal-grey kitten with ember-lit ears, glowing eyes and cracks of fire in its fur', soot,
     {'fur': mat('#4a4458')}),
    ('py.u07', 'Sprocket', 'Sprocket, a brown harbour otter with a sandy muzzle and a steel gear for a tail, holding a borrowed bolt', sprocket,
     {'fur': mat('#9a6a44'), 'muzzle': mat('#e8c89a'), 'metal': mat('#a8aec4')}),
    ('py.u08', 'Proof', 'Proof, a small round green owl with huge eyes and a tiny brass monocle, looking at everything twice', proof,
     {'feather': mat('#5aa860'), 'featherl': mat('#c8eca0'), 'beak': mat('#ffb23b'), 'brass': mat('#f2c23c')}),
    ('py.u09', 'Quillfin', 'Quillfin, a little blue squid holding a quill pen and a dry scrap of paper', quillfin,
     {'squid': mat('#5aa8e8'), 'quillpen': mat('#f4f0e8'), 'paper': mat('#f4e6c0', 0.6)}),
    ('py.u10', 'Flicker', 'Flicker, a small ember bat with wide wings, big ears and glowing eyes', flicker,
     {'wing': mat('#c0402a'), 'fur': mat('#7a3a2a')}),
    ('py.u11', 'Rivet', 'Rivet, a small armoured beetle of riveted steel plates with an ember band and a single curved horn', rivet,
     {'plate': mat('#a0a8c0'), 'plated': mat('#6a7290'), 'band': EMBER}),
]


def sprites():
    return [P(*spec) for spec in SPECS]
