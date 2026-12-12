"""The companions, drawn with the sculptor. 64 x 64, facing right (toward the foe).

Pip, Wick, Nori and Quill each have three looks: their first, and two more that unlock with bond
(Friendly and Bonded). A new look is only a new drawing and name: health, signature and every battle
number stay the same, so the promises in app/battle-rules.ts hold at every stage.
"""
from sculpt import *

CLAW = '#fbf3dc'


def toes(c, xs, y):
    for x in xs:
        c.px(x, y, CLAW)


# ---------------------------------------------------------------- Pip (Grove): orchid drake
PIP = {
    'skin': mat('#38b98a'), 'belly': mat('#e3f5a8'), 'leaf': mat('#62d65a'), 'leafd': mat('#2f9a5a'),
    'petal': mat('#ff86b4'), 'petalc': mat('#ffd75e', flat=True, flat_tone=3), 'scarf': mat('#ffc53d'),
}


def orchid(c, x, y, s=1.0, f=0):
    for dx, dy, rot in ((-3, -2, -40), (3, -2, 40), (-3, 2, 40), (3, 2, -40), (0, -4, 90)):
        c.ellipse('petal', x + dx * s, y + dy * s, 3.0 * s, 2.2 * s, rot=rot)
    c.ellipse('petalc', x, y, 1.5 * s, 1.5 * s)


def belly_plates(c, cx, cy, rx, ry, rows):
    c.decal('belly', c.ellipse_mask(cx, cy, rx, ry))
    for yy in rows:
        c.decal('belly', c.ellipse_mask(cx, yy, rx, 0.45) & c.ellipse_mask(cx, cy, rx, ry), tone=1)


def pip1(c, f):
    b = f
    c.stroke('scarf', [(24, 38 + b), (14, 40 + b), (8, 36 + b + f), (3, 39 + b)], 2.6, 1.6)
    c.stroke('skin', [(24, 52), (11, 55), (4, 46), (6, 34)], 4.6, 2.2)
    orchid(c, 7, 30)
    c.poly('leaf', [(26, 36 + b), (16, 22 + b), (13, 29 + b), (17, 38 + b), (23, 42 + b)])
    c.stroke('leafd', [(24, 39 + b), (16, 27 + b)], 0.5, line=False)
    c.ellipse('skin', 26, 56, 5.2, 4.0, tone_bias=-0.3)
    c.ellipse('skin', 33, 48 + b, 12.0, 10.5)
    belly_plates(c, 36.5, 50 + b, 7.0, 7.8, [46 + b, 49 + b, 52 + b, 55 + b])
    c.ellipse('skin', 40, 57, 5.6, 4.2)
    toes(c, (39, 42, 44), 59)
    c.stroke('skin', [(41, 44 + b), (47, 46 + b), (49, 49 + b)], 2.8, 2.4)
    toes(c, (50, 49), 50 + b)
    c.ellipse('scarf', 34, 37.5 + b, 11.5, 3.4)
    c.ellipse('skin', 32, 23 + b, 15.5, 13.0)
    c.ellipse('skin', 44, 27 + b, 8.5, 7.0)
    c.stroke('leaf', [(24, 13 + b), (20, 5 + b), (25, 2 + b)], 2.6, 0.8)
    c.stroke('leaf', [(34, 11 + b), (35, 3 + b), (40, 1 + b)], 2.8, 0.8)
    c.stroke('leafd', [(42, 14 + b), (47, 8 + b)], 2.0, 0.6)
    c.poly('leaf', [(18, 22 + b), (10, 16 + b), (12, 25 + b), (17, 29 + b)])
    c.px(50, 25 + b, '#1f6b55'); c.px(48, 25 + b, '#1f6b55')
    big_eye(c, 33.5, 23 + b, 3.3, 4.6, iris='#3f58d0')
    big_eye(c, 43.0, 22.5 + b, 2.8, 4.3, iris='#3f58d0')
    blush(c, 31, 29 + b, w=3); blush(c, 44, 29 + b, w=2)
    mouth(c, 38, 30 + b, 'open'); c.px(39, 30 + b, WHITE)
    sparkle(c, 56, 12 - f, big=True); sparkle(c, 58, 20 - f)


def pip2(c, f):
    """Briarpip: taller, wings out, a thorn crest and a bigger orchid on the tail."""
    b = f
    c.stroke('scarf', [(22, 33 + b), (12, 34 + b), (6, 28 + b + f), (1, 31 + b)], 2.8, 1.6)
    c.stroke('skin', [(22, 54), (8, 57), (2, 44), (6, 30)], 5.0, 2.4)
    orchid(c, 7, 25, 1.25)
    # spread leaf wings, two layers
    c.poly('leafd', [(24, 32 + b), (8, 10 + b), (4, 20 + b), (10, 30 + b), (20, 38 + b)])
    c.poly('leaf', [(27, 33 + b), (16, 12 + b), (11, 22 + b), (15, 33 + b), (24, 40 + b)])
    c.stroke('leafd', [(25, 37 + b), (15, 19 + b)], 0.5, line=False)
    c.ellipse('skin', 25, 57, 5.6, 4.2, tone_bias=-0.3)
    c.ellipse('skin', 32, 46 + b, 12.5, 12.0)
    belly_plates(c, 36, 48 + b, 7.5, 9.0, [42 + b, 45 + b, 48 + b, 51 + b, 54 + b])
    c.ellipse('skin', 40, 57.5, 6.2, 4.4)
    toes(c, (39, 42, 45), 60)
    c.stroke('skin', [(41, 40 + b), (48, 41 + b), (52, 37 + b)], 3.0, 2.4)
    toes(c, (53, 52), 34 + b)
    c.ellipse('scarf', 33, 32.5 + b, 11.0, 3.2)
    c.ellipse('skin', 34, 19 + b, 14.5, 11.5)
    c.ellipse('skin', 46, 23 + b, 9.5, 6.5)
    # thorn crest down the head
    for i, (x, y) in enumerate(((22, 12), (27, 8), (33, 6), (39, 7))):
        c.poly('leafd' if i % 2 else 'leaf', [(x - 3, y + 4 + b), (x - 1, y - 6 + b), (x + 3, y + 3 + b)])
    c.poly('leaf', [(21, 19 + b), (12, 14 + b), (14, 22 + b), (20, 26 + b)])
    c.px(53, 21 + b, '#1f6b55'); c.px(51, 21 + b, '#1f6b55')
    big_eye(c, 36, 19 + b, 3.2, 4.2, iris='#3f58d0', style='fierce')
    big_eye(c, 45, 18.5 + b, 2.7, 4.0, iris='#3f58d0', style='fierce')
    blush(c, 36, 25 + b, w=2)
    mouth(c, 45, 25 + b, 'grin')
    sparkle(c, 58, 8 - f, big=True)


def pip3(c, f):
    """Orchidrake: a proud drake in full bloom, a petal mane and wings like great leaves."""
    b = f
    c.stroke('skin', [(22, 54), (6, 58), (1, 42), (5, 26)], 5.4, 2.6)
    orchid(c, 6, 21, 1.5)
    c.poly('leafd', [(22, 30 + b), (2, 2 + b), (0, 14 + b), (6, 28 + b), (18, 38 + b)])
    c.poly('leaf', [(26, 30 + b), (14, 4 + b), (8, 15 + b), (12, 30 + b), (22, 40 + b)])
    c.stroke('leafd', [(23, 35 + b), (12, 12 + b)], 0.5, line=False)
    c.stroke('leafd', [(18, 34 + b), (8, 22 + b)], 0.5, line=False)
    c.ellipse('skin', 24, 57, 6.0, 4.4, tone_bias=-0.3)
    c.ellipse('skin', 32, 44 + b, 13.0, 14.0)
    belly_plates(c, 36, 46 + b, 7.8, 11.0, [38 + b, 41 + b, 44 + b, 47 + b, 50 + b, 53 + b])
    c.ellipse('skin', 40, 57.5, 6.6, 4.6)
    toes(c, (38, 41, 44, 46), 60)
    c.stroke('skin', [(42, 36 + b), (50, 38 + b), (55, 33 + b)], 3.2, 2.6)
    toes(c, (56, 55, 57), 30 + b)
    # petal mane around the neck
    for i, (x, y, r) in enumerate(((22, 28, -60), (25, 33, -20), (30, 35, 10), (36, 34, 40), (40, 30, 70))):
        c.ellipse('petal', x, y + b, 4.2, 2.6, rot=r)
    c.ellipse('skin', 34, 16 + b, 13.5, 10.5)
    c.ellipse('skin', 47, 20 + b, 10.5, 6.2)
    for i, (x, y) in enumerate(((22, 9), (28, 5), (34, 3), (40, 4), (45, 7))):
        c.poly('leafd' if i % 2 else 'leaf', [(x - 3, y + 4 + b), (x - 2, y - 7 + b), (x + 3, y + 3 + b)])
    c.px(55, 18 + b, '#1f6b55'); c.px(53, 18 + b, '#1f6b55')
    big_eye(c, 37, 15.5 + b, 3.0, 3.8, iris='#5a3fd0', style='fierce', glint='#fff6c8')
    big_eye(c, 46, 15 + b, 2.6, 3.6, iris='#5a3fd0', style='fierce', glint='#fff6c8')
    mouth(c, 47, 22 + b, 'smirk')
    c.px(50, 23 + b, WHITE)
    sparkle(c, 59, 6 - f, big=True); sparkle(c, 61, 14 - f)


# ---------------------------------------------------------------- Wick (Ember): living kiln with a candle flame
WICK = {
    'clay': mat('#c9774a'), 'clayd': mat('#9a4f33'), 'band': mat('#6e3a2c'),
    'flame': Material(['#c8331f', '#f06a24', '#ffb23b', '#ffe27a', '#fffbe0'], '#8a1f14', glow=True),
    'glow': Material(['#e8541e', '#ff8a2a', '#ffc24a', '#ffe9a0', '#fffbe0'], '#7a2a14', flat=True, flat_tone=2),
    'soot': mat('#3d3548'),
}


def flame(c, cx, base, h, w, f, tilt=0):
    """A flame: three nested teardrops, the inner ones brighter. f flickers the tip."""
    for k, (scale, tone) in enumerate(((1.0, 1), (0.68, 2), (0.38, 3))):
        hh, ww = h * scale, w * scale
        tip = (cx + tilt * scale + (1 if f else -1) * (1 - scale) * 1.5, base - hh - (1 if f and k == 0 else 0))
        pts = [(cx - ww, base - ww * 0.6), tip, (cx + ww, base - ww * 0.6), (cx + ww * 0.6, base), (cx - ww * 0.6, base)]
        m = c.poly_mask(pts) | c.ellipse_mask(cx, base - ww * 0.55, ww, ww * 0.9)
        c.paint(m, 'flame', line=False, tones=(tone, tone))


def wick1(c, f):
    b = f
    c.ellipse('clay', 25, 57, 4.6, 3.6, tone_bias=-0.3)
    c.ellipse('clay', 39, 57, 5.0, 3.8)
    # pot body: round belly, narrower shoulders
    body = c.ellipse_mask(32, 43 + b, 14.5, 13.0) | c.ellipse_mask(32, 30 + b, 11.0, 6.0)
    c.blob('clay', body, bulge=1.2)
    c.decal('band', c.ellipse_mask(32, 32 + b, 13, 1.2) & body)
    # furnace window on the belly, glowing
    win = c.ellipse_mask(34, 46 + b, 6.5, 5.5)
    c.paint(win, 'glow', line=False)
    c.decal('glow', c.ellipse_mask(34, 47 + b, 4.0, 3.2), tone=3)
    c.decal('glow', c.ellipse_mask(34, 48 + b, 2.0, 1.6), tone=4)
    for x in (29, 33, 37):
        c.px(x, 42 + b, '#6e3a2c'); c.px(x, 43 + b, '#6e3a2c')
    # stubby arms
    c.ellipse('clayd', 17.5, 44 + b, 3.6, 5.0, rot=20)
    c.ellipse('clay', 47.5, 42 + b, 3.6, 5.0, rot=-30)
    # rim of the pot and the flame hair
    c.ellipse('clayd', 32, 24.5 + b, 9.5, 2.6)
    flame(c, 32, 24 + b, 19, 8, f, tilt=3)
    # face on the shoulders
    big_eye(c, 28.5, 35 + b, 3.2, 4.0, iris='#c2441c', style='determined', lid='#3a1a12')
    big_eye(c, 38.5, 34.5 + b, 3.0, 3.8, iris='#c2441c', style='determined', lid='#3a1a12')
    mouth(c, 32, 39 + b, 'fang', colour='#3a1a12')
    blush(c, 24, 39 + b, '#ff7a5c', 3); blush(c, 41, 39 + b, '#ff7a5c', 3)
    for (x, y) in ((44, 10 - f), (20, 14 + f), (47, 18)):
        c.px(x, y, '#ffd060')


def wick2(c, f):
    """Kilnwick: a bigger kiln, a chimney arm and a two-tongued flame."""
    b = f
    c.ellipse('clay', 23, 57.5, 5.4, 4.0, tone_bias=-0.3)
    c.ellipse('clay', 40, 57.5, 5.8, 4.2)
    body = c.ellipse_mask(32, 41 + b, 16.0, 15.0) | c.ellipse_mask(32, 26 + b, 12.5, 6.0)
    c.blob('clay', body, bulge=1.2)
    c.decal('band', c.ellipse_mask(32, 28 + b, 15, 1.3) & body)
    c.decal('band', c.ellipse_mask(32, 54 + b, 15, 1.0) & body)
    win = c.ellipse_mask(34, 44 + b, 7.5, 6.5)
    c.paint(win, 'glow', line=False)
    c.decal('glow', c.ellipse_mask(34, 45 + b, 4.8, 4.0), tone=3)
    c.decal('glow', c.ellipse_mask(34, 46 + b, 2.4, 2.0), tone=4)
    for x in (28, 32, 36, 40):
        c.px(x, 39 + b, '#6e3a2c'); c.px(x, 40 + b, '#6e3a2c')
    c.stroke('clayd', [(18, 40 + b), (11, 44 + b), (10, 50 + b)], 3.4, 3.0)
    c.stroke('clay', [(46, 36 + b), (53, 34 + b), (55, 27 + b)], 3.6, 3.2)
    c.ellipse('band', 55.5, 25.5 + b, 3.4, 2.0)
    flame(c, 56, 25 + b, 8, 3, 1 - f)
    c.ellipse('clayd', 32, 20.5 + b, 11, 2.8)
    flame(c, 28, 20 + b, 18, 7, f, tilt=-3)
    flame(c, 37, 20 + b, 22, 7, 1 - f, tilt=3)
    big_eye(c, 28, 31 + b, 3.2, 3.8, iris='#c2441c', style='fierce', lid='#3a1a12')
    big_eye(c, 38, 30.5 + b, 3.0, 3.6, iris='#c2441c', style='fierce', lid='#3a1a12')
    mouth(c, 31, 35 + b, 'grin', colour='#4a2418')
    for (x, y) in ((48, 6 - f), (16, 10 + f), (52, 14)):
        c.px(x, y, '#ffd060')


def wick3(c, f):
    """Forgeheart: a walking forge, shoulders like chimneys, the furnace heart blazing."""
    b = f
    c.ellipse('clayd', 21, 58, 6.0, 4.0, tone_bias=-0.3)
    c.ellipse('clayd', 42, 58, 6.4, 4.2)
    body = c.ellipse_mask(32, 40 + b, 17.0, 16.0) | c.poly_mask([(14, 30 + b), (50, 30 + b), (46, 18 + b), (18, 18 + b)])
    c.blob('clay', body, bulge=1.3)
    c.decal('band', c.poly_mask([(14, 30 + b), (50, 30 + b), (50, 32 + b), (14, 32 + b)]) & body)
    c.decal('band', c.ellipse_mask(32, 54 + b, 16, 1.0) & body)
    win = c.ellipse_mask(32, 42 + b, 8.5, 7.5)
    c.paint(win, 'glow', line=False)
    c.decal('glow', c.ellipse_mask(32, 43 + b, 5.4, 4.6), tone=3)
    c.decal('glow', c.ellipse_mask(32, 44 + b, 2.6, 2.2), tone=4)
    for x in (26, 30, 34, 38):
        c.px(x, 36 + b, '#6e3a2c')
    # chimney shoulders with their own flames
    c.poly('clayd', [(12, 30 + b), (8, 14 + b), (16, 14 + b), (19, 28 + b)])
    c.poly('clayd', [(45, 28 + b), (48, 14 + b), (56, 14 + b), (52, 30 + b)])
    flame(c, 12, 14 + b, 10, 4, f)
    flame(c, 52, 14 + b, 10, 4, 1 - f)
    c.stroke('clay', [(15, 38 + b), (7, 44 + b), (8, 52 + b)], 4.0, 3.6)
    c.stroke('clay', [(49, 38 + b), (57, 44 + b), (56, 52 + b)], 4.0, 3.6)
    flame(c, 32, 18 + b, 16, 9, f)
    big_eye(c, 26.5, 25 + b, 3.2, 3.4, iris='#ffb23b', style='fierce', lid='#2a1410', glint='#fffbe0')
    big_eye(c, 37.5, 25 + b, 3.2, 3.4, iris='#ffb23b', style='fierce', lid='#2a1410', glint='#fffbe0', facing=-1)
    mouth(c, 30, 29 + b, 'smirk', colour='#2a1410')
    for (x, y) in ((4, 8 - f), (60, 6 + f), (32, 0 + f)):
        c.px(x, y, '#ffd060')


# ---------------------------------------------------------------- Nori (Tide): moon-jelly turtle
NORI = {
    'skin': mat('#6cc0ee'), 'skind': mat('#3474c4'),
    'glass': Material(['#7fb6e8', '#a8d8f5', '#c9ecfb', '#e6f8ff', '#ffffff'], '#2a5a9a'),
    'jelly': Material(['#d36aa8', '#f08cc6', '#ffb4dc', '#ffd9ee', '#fff4fa'], '#8a3a78', glow=True),
    'rim': mat('#e9b83c'),
    'fin': mat('#4f9fe0'),
}


def nori_shell(c, cx, cy, rx, ry, b, f, moons=1):
    shell = c.ellipse_mask(cx, cy + b, rx, ry) & (c.yy < cy + b + ry * 0.55)
    c.paint(shell, 'glass', normals=c._normals_ellipse(cx, cy + b, rx, ry))
    # the moon jelly inside, glowing
    for k in range(moons):
        jx = cx - 3 + k * 7 + (1 if f else 0)
        jy = cy - 2 + b - k
        c.paint(c.ellipse_mask(jx, jy, 4.2, 3.0) & (c.yy < jy + 0.8), 'jelly', line=False, tones=(2, 3))
        for t in range(-2, 3, 2):
            for d in range(1, 4):
                c.px(int(jx + t + (d % 2) * (1 if f else -1)), int(jy + d), '#f08cc6')
    # shine on the glass
    for d in range(4):
        c.px(int(cx - rx * 0.6) + d, int(cy + b - ry * 0.55) - d // 2, '#ffffff')
    rimm = c.ellipse_mask(cx, cy + b + ry * 0.5, rx + 1, 2.0)
    c.paint(rimm, 'rim')
    for x in range(int(cx - rx) + 2, int(cx + rx), 4):
        c.px(x, int(cy + b + ry * 0.5), '#fff1b8')


def nori1(c, f):
    b = f
    c.ellipse('fin', 20, 55, 5.4, 3.0, rot=20, tone_bias=-0.3)
    c.ellipse('fin', 41, 56, 6.0, 3.2, rot=-15)
    c.ellipse('skin', 31, 52 + b, 12.5, 5.0)
    nori_shell(c, 30, 40, 14.0, 12.5, b, f)
    # head poking out to the right, round and sleepy
    c.ellipse('skin', 47, 41 + b, 9.5, 8.5)
    c.ellipse('skind', 46, 47.5 + b, 6.0, 1.6, tones=(1, 2))
    big_eye(c, 45.5, 39.5 + b, 2.4, 3.2, iris='#1f5fb0', style='sleepy' if f else 'round')
    big_eye(c, 52.5, 39 + b, 2.2, 3.0, iris='#1f5fb0', style='sleepy' if f else 'round')
    blush(c, 44, 44 + b, '#ff9fc4', 2); blush(c, 53, 44 + b, '#ff9fc4', 2)
    mouth(c, 48, 45 + b, 'cat', colour='#1d3a6a')
    for (x, y, r) in ((56, 26 - f, 1.4), (59, 20 - f, 1.0), (55, 15 - f, 0.8)):
        c.paint(c.ellipse_mask(x, y, r + 0.6, r + 0.6) & ~c.ellipse_mask(x, y, r - 0.3, r - 0.3), 'glass', line=False, tones=(3, 3))


def nori2(c, f):
    """Norishell: a bigger dome with two moon jellies, fins like sails."""
    b = f
    c.ellipse('fin', 17, 55, 7.0, 3.4, rot=25, tone_bias=-0.3)
    c.ellipse('fin', 43, 56.5, 7.4, 3.6, rot=-20)
    c.ellipse('skin', 31, 52 + b, 14.0, 5.4)
    c.poly('fin', [(18, 30 + b), (6, 20 + b), (10, 34 + b)])
    nori_shell(c, 30, 37, 16.0, 15.0, b, f, moons=2)
    c.ellipse('skin', 50, 38 + b, 10.0, 9.0)
    c.ellipse('skind', 49, 45 + b, 6.5, 1.6, tones=(1, 2))
    c.poly('fin', [(48, 29 + b), (55, 22 + b), (54, 31 + b)])
    big_eye(c, 48.5, 36.5 + b, 2.6, 3.4, iris='#1f5fb0', style='round')
    big_eye(c, 55.5, 36 + b, 2.3, 3.2, iris='#1f5fb0', style='round')
    blush(c, 47, 41 + b, '#ff9fc4', 2); blush(c, 56, 41 + b, '#ff9fc4', 2)
    mouth(c, 50, 42 + b, 'smile', colour='#1d3a6a')
    for (x, y, r) in ((60, 22 - f, 1.4), (58, 14 - f, 1.0)):
        c.paint(c.ellipse_mask(x, y, r + 0.6, r + 0.6) & ~c.ellipse_mask(x, y, r - 0.3, r - 0.3), 'glass', line=False, tones=(3, 3))


def nori3(c, f):
    """Moontide: a great dome-backed guardian; the full moon glows in its shell and tides circle it."""
    b = f
    c.stroke('skind', [(4, 54), (12, 60), (30, 61), (54, 60), (62, 52)], 1.2, 1.2, line=False)
    c.ellipse('fin', 14, 55, 8.0, 3.6, rot=25, tone_bias=-0.3)
    c.ellipse('fin', 45, 56.5, 8.4, 3.8, rot=-20)
    c.ellipse('skin', 30, 51 + b, 16.0, 6.0)
    nori_shell(c, 29, 33, 19.0, 19.0, b, f, moons=0)
    # a full moon jelly
    c.paint(c.ellipse_mask(29, 28 + b, 8.5, 8.5), 'jelly', line=False, tones=(2, 3))
    c.paint(c.ellipse_mask(27, 26 + b, 4.0, 4.0), 'jelly', line=False, tones=(4, 4))
    for t in range(-6, 7, 3):
        for d in range(1, 6):
            c.px(int(29 + t + (d % 2) * (1 if f else -1)), int(37 + d + b), '#f08cc6')
    c.ellipse('skin', 52, 36 + b, 10.0, 9.5)
    c.ellipse('skind', 51, 43.5 + b, 6.5, 1.6, tones=(1, 2))
    c.poly('rim', [(46, 27 + b), (50, 20 + b), (53, 26 + b), (57, 19 + b), (59, 28 + b)])
    big_eye(c, 50.5, 34.5 + b, 2.6, 3.2, iris='#5a2fb0', style='fierce', glint='#fff4fa')
    big_eye(c, 57.5, 34 + b, 2.3, 3.0, iris='#5a2fb0', style='fierce', glint='#fff4fa')
    mouth(c, 53, 40 + b, 'smirk', colour='#1d3a6a')
    sparkle(c, 6, 10 - f, '#ffd9ee', big=True); sparkle(c, 60, 10 + f, '#ffd9ee')


# ---------------------------------------------------------------- Quill (Storm): storm owl hatchling
QUILL = {
    'down': mat('#8f78e0'), 'downl': mat('#c9b8ff'), 'wing': mat('#5b45b0'), 'wingl': mat('#7a62d0'),
    'shell': mat('#f2ecdc'), 'beak': mat('#ffc53d'), 'bolt': Material(['#c98a12', '#f2b81c', '#ffd84a', '#fff09a', '#ffffff'], '#7a4a08', glow=True),
    'talon': mat('#e9b83c'),
}


def feather_wing(c, root, tip, spread, n, material, f=0, side=1, spark=False):
    """A wing as a fan of n long feathers from the root toward the tip, spreading by `spread` degrees."""
    import math as _m
    rx, ry = root
    tx, ty = tip
    L = _m.hypot(tx - rx, ty - ry)
    a0 = _m.atan2(ty - ry, tx - rx)
    for k in range(n):
        a = a0 + _m.radians(spread) * (k / max(1, n - 1) - 0.2) * side
        ln = L * (1 - 0.12 * k)
        ex, ey = rx + _m.cos(a) * ln, ry + _m.sin(a) * ln
        c.stroke(material if k % 2 == 0 else material + 'l', [(rx, ry), ((rx + ex) / 2, (ry + ey) / 2 - 1), (ex, ey)], 3.6 - 0.15 * k, 1.2)
        if spark and k < 2:
            c.px(int(ex), int(ey), '#ffd84a')


def bolt(c, pts, f=0):
    m = c.poly_mask(pts)
    c.paint(m, 'bolt', line=False, tones=(2, 3))


def quill1(c, f):
    b = f
    c.ellipse('talon', 28, 58.5, 3.2, 1.8); c.ellipse('talon', 37, 58.5, 3.2, 1.8)
    # round fluff body
    c.ellipse('down', 32, 40 + b, 15.0, 15.5)
    c.decal('downl', c.ellipse_mask(34, 46 + b, 9.0, 9.0))
    # still in its eggshell bottom
    shell = c.ellipse_mask(32, 50, 15.5, 9.0) & (c.yy > 46)
    zig = np.zeros_like(shell)
    for x in range(14, 50):
        top = 46 + (2 if (x // 3) % 2 else 0)
        zig[top:, x] = True
    c.blob('shell', shell & zig)
    c.px(24, 53, '#d8ccb0'); c.px(25, 54, '#d8ccb0'); c.px(40, 52, '#d8ccb0')
    # tiny wings
    c.ellipse('wing', 17.5, 41 + b, 3.6, 7.0, rot=20)
    c.ellipse('wing', 47, 40 + b, 3.4, 6.6, rot=-25)
    # facial disc and big eyes
    c.decal('downl', c.ellipse_mask(27, 34 + b, 7.0, 6.5) | c.ellipse_mask(39, 34 + b, 7.0, 6.5))
    big_eye(c, 27, 34 + b, 3.6, 4.2, iris='#e0a21c', style='determined', glint='#ffffff')
    big_eye(c, 39, 34 + b, 3.6, 4.2, iris='#e0a21c', style='determined', glint='#ffffff', facing=1)
    c.poly('beak', [(31, 38 + b), (35, 38 + b), (33, 42 + b)])
    # ear tufts and the bolt crest
    c.poly('wing', [(19, 28 + b), (17, 18 + b), (25, 25 + b)])
    c.poly('wing', [(45, 25 + b), (49, 16 + b), (48, 28 + b)])
    bolt(c, [(32, 26 + b), (29, 17 + b), (33, 18 + b), (31, 9 + b), (38, 20 + b), (34, 19 + b), (36, 26 + b)])
    if f:
        c.px(50, 36, '#fff09a'); c.px(14, 34, '#fff09a')
    else:
        c.px(51, 33, '#fff09a'); c.px(13, 37, '#fff09a')


def quill2(c, f):
    """Quillbolt: out of the shell, wings half spread with sparking primaries."""
    b = f
    c.stroke('talon', [(27, 52), (26, 58)], 1.4); c.stroke('talon', [(37, 52), (38, 58)], 1.4)
    toes(c, (24, 26, 28), 59); toes(c, (37, 39, 41), 59)
    feather_wing(c, (20, 36 + b), (4, 24 + b - f), 70, 4, 'wing', side=-1, spark=True)
    feather_wing(c, (44, 36 + b), (60, 24 + b - f), 70, 4, 'wing', side=1, spark=True)
    c.ellipse('down', 32, 38 + b, 14.0, 15.5)
    c.decal('downl', c.ellipse_mask(33, 45 + b, 8.5, 8.5))
    for yy in (41, 44, 47, 50):
        c.decal('wing', c.ellipse_mask(33, yy + b, 1.5, 0.5), tone=1)
    c.decal('downl', c.ellipse_mask(27, 30 + b, 6.5, 6.0) | c.ellipse_mask(38, 30 + b, 6.5, 6.0))
    big_eye(c, 27, 30 + b, 3.4, 3.8, iris='#e0a21c', style='fierce')
    big_eye(c, 38, 30 + b, 3.4, 3.8, iris='#e0a21c', style='fierce', facing=1)
    c.poly('beak', [(30.5, 34 + b), (35.5, 34 + b), (33, 39 + b)])
    c.poly('wing', [(19, 24 + b), (14, 12 + b), (25, 21 + b)])
    c.poly('wing', [(44, 21 + b), (51, 11 + b), (47, 25 + b)])
    bolt(c, [(32, 22 + b), (28, 12 + b), (33, 13 + b), (30, 2 + b), (39, 15 + b), (34, 14 + b), (37, 22 + b)])


def quill3(c, f):
    """Tempestowl: a storm-caller with a lightning crown, wings wide and crackling."""
    b = f
    c.stroke('talon', [(27, 52), (25, 59)], 1.6); c.stroke('talon', [(37, 52), (39, 59)], 1.6)
    toes(c, (22, 24, 26), 60); toes(c, (38, 40, 42), 60)
    feather_wing(c, (20, 34 + b), (2, 12 + b - f), 80, 5, 'wing', side=-1, spark=True)
    feather_wing(c, (44, 34 + b), (62, 12 + b - f), 80, 5, 'wing', side=1, spark=True)
    c.ellipse('down', 32, 37 + b, 14.0, 16.0)
    c.decal('downl', c.ellipse_mask(33, 45 + b, 8.5, 8.5))
    for yy in (40, 43, 46, 49):
        c.decal('wing', c.ellipse_mask(33, yy + b, 1.5, 0.5), tone=1)
    c.decal('wing', c.ellipse_mask(32, 22 + b, 13, 4) & (c.yy < 22 + b))
    c.decal('downl', c.ellipse_mask(27, 29 + b, 6.0, 5.5) | c.ellipse_mask(38, 29 + b, 6.0, 5.5))
    big_eye(c, 27, 29 + b, 3.2, 3.4, iris='#ffd84a', style='fierce', lid='#1d1238', glint='#ffffff')
    big_eye(c, 38, 29 + b, 3.2, 3.4, iris='#ffd84a', style='fierce', lid='#1d1238', glint='#ffffff', facing=1)
    c.poly('beak', [(30.5, 33 + b), (35.5, 33 + b), (33, 38 + b)])
    # lightning crown: three bolts
    bolt(c, [(25, 20 + b), (21, 11 + b), (25, 12 + b), (22, 3 + b), (30, 14 + b), (26, 13 + b), (28, 20 + b)])
    bolt(c, [(32, 18 + b), (29, 8 + b), (33, 9 + b), (31, 0 + b), (38, 11 + b), (34, 10 + b), (36, 18 + b)])
    bolt(c, [(40, 20 + b), (39, 12 + b), (42, 13 + b), (42, 3 + b), (47, 15 + b), (43, 14 + b), (43, 20 + b)])


# ---------------------------------------------------------------- the other companions (one look each)
def embi(c, f):
    """Embi (Ember): a tiny coral dragon cupping a warm ember."""
    M = c.materials
    b = f
    c.stroke('coral', [(22, 52), (10, 54), (6, 46)], 3.8, 1.6)
    c.poly('corald', [(8, 46), (3, 40), (9, 42)])
    c.ellipse('coral', 25, 56.5, 4.6, 3.6, tone_bias=-0.3); c.ellipse('coral', 37, 57, 5.0, 3.8)
    c.ellipse('coral', 31, 47 + b, 11.0, 10.0)
    c.decal('cream', c.ellipse_mask(33, 49 + b, 6.0, 6.5))
    c.poly('corald', [(22, 38 + b), (12, 30 + b), (16, 41 + b)])
    c.ellipse('coral', 31, 27 + b, 13.5, 11.5)
    # coral horns, branching
    c.stroke('corald', [(24, 18 + b), (21, 10 + b), (17, 7 + b)], 2.0, 0.8)
    c.stroke('corald', [(22, 12 + b), (25, 7 + b)], 1.2, 0.6)
    c.stroke('corald', [(36, 17 + b), (39, 9 + b), (44, 6 + b)], 2.0, 0.8)
    c.stroke('corald', [(39, 11 + b), (36, 6 + b)], 1.2, 0.6)
    big_eye(c, 30, 27 + b, 3.2, 4.2, iris='#c2331f')
    big_eye(c, 39, 26.5 + b, 2.8, 4.0, iris='#c2331f')
    blush(c, 27, 33 + b, '#ff6f6f', 2); blush(c, 41, 32 + b, '#ff6f6f', 2)
    mouth(c, 34, 33 + b, 'small', colour='#6a1f2a')
    # arms cupping the ember
    flame(c, 41, 47 + b, 8, 4, f)
    c.paint(c.ellipse_mask(41, 46 + b, 3.0, 2.6), 'ember', line=False, tones=(3, 4))
    c.ellipse('coral', 36, 46 + b, 3.0, 2.6); c.ellipse('coral', 46, 47 + b, 3.0, 2.6)


EMBI = {'coral': mat('#ff7a6a'), 'corald': mat('#e0475a'), 'cream': mat('#ffe3c4'),
        'flame': WICK['flame'], 'ember': Material(['#c8331f', '#f06a24', '#ffb23b', '#ffe27a', '#fffbe0'], '#8a1f14', glow=True)}


def glint(c, f):
    """Glint (Storm): a chubby narwhal with a sparking gold horn."""
    b = f
    c.stroke('body', [(18, 42 + b), (8, 40 + b), (4, 32 + b)], 6.0, 2.4)
    c.poly('bodyd', [(4, 33 + b), (0, 26 + b), (6, 28 + b), (9, 24 + b), (8, 32 + b)])
    c.ellipse('body', 33, 42 + b, 18.0, 13.0)
    c.decal('belly', c.ellipse_mask(36, 49 + b, 13.0, 6.0))
    for x in (20, 26, 30):
        c.decal('bodyd', c.ellipse_mask(x, 34 + b, 1.2, 1.0), tone=1)
    c.ellipse('bodyd', 30, 53 + b, 5.0, 2.6, rot=30)
    c.ellipse('bodyd', 42, 54 + b, 5.0, 2.6, rot=-20)
    # the horn: a twisted gold spike
    horn = c.poly_mask([(42, 33 + b), (62, 12 + b), (46, 36 + b)])
    c.blob('horn', horn)
    for k in range(4):
        x, y = 46 + k * 4, 29 - k * 4 + b
        c.px(x, y, '#a8701c'); c.px(x + 1, y, '#a8701c')
    big_eye(c, 40, 39 + b, 3.0, 3.8, iris='#5a3fd0')
    big_eye(c, 48, 39 + b, 2.6, 3.6, iris='#5a3fd0')
    blush(c, 38, 44 + b, '#ff9fd0', 2); blush(c, 49, 44 + b, '#ff9fd0', 2)
    mouth(c, 43, 45 + b, 'smile', colour='#2a1f5a')
    for (x, y) in ((60, 6 + f), (56, 9 - f), (63, 16)):
        c.px(x, y, '#fff09a')


GLINT = {'body': mat('#8f84e6'), 'bodyd': mat('#5b4fc0'), 'belly': mat('#e4dcff'), 'horn': mat('#f2c23c')}


def mallet(c, f):
    """Mallet (Tide): a round hammerhead shark who carries a tiny mallet."""
    b = f
    c.poly('fin', [(14, 46 + b), (2, 38 + b), (5, 48 + b), (2, 58 + b), (14, 52 + b)])
    c.ellipse('body', 28, 47 + b, 15.0, 11.0)
    c.decal('belly', c.ellipse_mask(31, 53 + b, 11.0, 4.5))
    c.poly('fin', [(22, 38 + b), (27, 26 + b), (33, 38 + b)])
    c.ellipse('fin', 26, 57 + b, 5.0, 2.4, rot=25)
    # the hammer: a wide rounded bar across the front, an eye at each end
    c.ellipse('body', 43, 43 + b, 9.0, 9.0)
    bar = c.ellipse_mask(45, 33 + b, 17.0, 6.0)
    c.blob('body', bar, bulge=1.1)
    big_eye(c, 31.5, 32.5 + b, 3.0, 3.6, iris='#1f5fb0', facing=-1)
    big_eye(c, 58.5, 32.5 + b, 3.0, 3.6, iris='#1f5fb0')
    mouth(c, 42, 46 + b, 'grin', colour='#1d3a6a')
    blush(c, 37, 42 + b, '#ff9fc4', 2); blush(c, 51, 42 + b, '#ff9fc4', 2)
    # the mallet, raised proudly
    c.stroke('handle', [(52, 54 + b), (58, 46 + b - f)], 1.4)
    c.ellipse('head', 59.5, 43 + b - f, 4.0, 3.0, rot=-55)
    c.ellipse('body', 52, 54 + b, 3.2, 2.6)


MALLET = {'body': mat('#4f8fd8'), 'belly': mat('#e6f4ff'), 'fin': mat('#2f63b0'), 'handle': mat('#a8703c'), 'head': mat('#9aa3b8')}


def bristle(c, f):
    """Bristle (Ember): a cinder hedgehog whose quills glow like coals."""
    b = f
    c.ellipse('fur', 24, 57, 4.2, 3.2, tone_bias=-0.3); c.ellipse('fur', 40, 57, 4.4, 3.2)
    # a mantle of quills over the back, tips glowing
    for i in range(10):
        a = math.radians(160 + i * 16)
        x0, y0 = 27 + math.cos(a) * 8, 42 + b + math.sin(a) * 8
        x1, y1 = 27 + math.cos(a) * 21, 42 + b + math.sin(a) * 18
        c.stroke('quill', [(x0, y0), (x1, y1)], 3.2, 0.9)
    c.ellipse('quill', 26, 42 + b, 14.0, 12.5)
    for i in range(10):
        a = math.radians(160 + i * 16)
        x1, y1 = 27 + math.cos(a) * 20.5, 42 + b + math.sin(a) * 17.5
        c.px(int(x1), int(y1), '#ffd060' if (i + f) % 2 else '#ff8a2a')
    for (x, y) in ((18, 36), (24, 32), (30, 34), (16, 44), (22, 40)):
        c.px(x, y + b, '#ff8a2a')
    # face and belly in front
    c.ellipse('fur', 39, 45 + b, 11.5, 11.0)
    c.decal('cream', c.ellipse_mask(41, 49 + b, 8.0, 7.5))
    c.ellipse('fur', 50, 47 + b, 4.4, 3.4)
    c.px(54, 46 + b, '#2a1410'); c.px(53, 46 + b, '#2a1410')
    big_eye(c, 38.5, 42 + b, 3.2, 4.0, iris='#c2441c', lid='#3a1a12')
    big_eye(c, 47, 41.5 + b, 2.8, 3.8, iris='#c2441c', lid='#3a1a12')
    blush(c, 36, 48 + b, '#ff7a5c', 2); blush(c, 49, 51 + b, '#ff7a5c', 2)
    mouth(c, 44, 49 + b, 'cat', colour='#4a2418')
    c.ellipse('fur', 46, 55 + b, 3.0, 2.4)


BRISTLE = {'fur': mat('#c9774a'), 'cream': mat('#ffe0b8'), 'quill': mat('#5a3a4a')}


def lumen(c, f):
    """Lumen (Tide): an axolotl from the deep stacks with a bubble lantern."""
    b = f
    c.stroke('skin', [(20, 50 + b), (10, 50 + b), (4, 44 + b)], 4.0, 1.4)
    c.ellipse('skin', 24, 57, 4.0, 2.8, tone_bias=-0.3); c.ellipse('skin', 36, 57.5, 4.4, 3.0)
    c.ellipse('skin', 30, 49 + b, 11.0, 8.5)
    c.decal('belly', c.ellipse_mask(32, 52 + b, 7.0, 4.5))
    # gills: three feathery fronds each side
    for side, x0 in ((-1, 20), (1, 44)):
        for k, dy in enumerate((-6, -1, 4)):
            c.stroke('gill', [(x0, 30 + b + dy * 0.6), (x0 + side * 6, 26 + b + dy), (x0 + side * 9, 24 + b + dy * 1.3)], 1.6, 0.8)
    c.ellipse('skin', 32, 32 + b, 13.0, 10.5)
    big_eye(c, 27.5, 31 + b, 3.2, 4.0, iris='#3a2f80')
    big_eye(c, 37.5, 31 + b, 3.0, 3.8, iris='#3a2f80')
    blush(c, 25, 36 + b, '#ff7aa8', 2); blush(c, 39, 36 + b, '#ff7aa8', 2)
    mouth(c, 30, 37 + b, 'cat', colour='#7a2a5a')
    # bubble lantern on a stalk held up
    c.stroke('skin', [(41, 46 + b), (48, 42 + b)], 2.2)
    c.stroke('stalk', [(48, 42 + b), (52, 30 + b), (54, 22 + b)], 0.6)
    lamp = c.ellipse_mask(54, 17 + b, 5.0, 5.0)
    c.paint(lamp, 'bubble', line=False)
    c.paint(c.ellipse_mask(54, 18 + b, 2.4, 2.4), 'light', line=False, tones=(3, 4))
    c.px(52, 14 + b, '#ffffff'); c.px(53, 13 + b, '#ffffff')


LUMEN = {'skin': mat('#ffb3cf', 0.8), 'belly': mat('#fff0f6', 0.6), 'gill': mat('#f0608e'), 'stalk': mat('#7fe0bf'),
         'bubble': Material(['#7fb6e8', '#a8d8f5', '#c9ecfb', '#e6f8ff', '#ffffff'], '#2a5a9a', glow=True),
         'light': Material(['#e0a21c', '#ffd84a', '#ffe98a', '#fff4c0', '#ffffff'], '#8a5a08', glow=True)}


def shard(c, f):
    """Shard (Storm): a little stone guardian carved from a Keystone sliver, humming with light."""
    b = f
    c.ellipse('stone', 26, 57, 5.0, 3.4, tone_bias=-0.3); c.ellipse('stone', 38, 57, 5.2, 3.4)
    body = c.poly_mask([(20, 54 + b), (16, 38 + b), (22, 28 + b), (42, 28 + b), (48, 38 + b), (44, 54 + b)])
    c.blob('stone', body, bulge=0.7)
    # glowing crack lines in the stone
    for (x, y) in ((30, 34), (31, 35), (31, 36), (32, 37), (33, 38), (33, 39), (34, 40), (26, 44), (27, 45), (28, 45)):
        c.px(x, y + b, '#c9b8ff')
    c.poly('stone', [(14, 36 + b), (8, 44 + b), (12, 48 + b), (18, 42 + b)])
    c.poly('stone', [(50, 36 + b), (56, 44 + b), (52, 48 + b), (46, 42 + b)])
    head = c.poly_mask([(22, 28 + b), (20, 16 + b), (26, 8 + b), (38, 8 + b), (44, 16 + b), (42, 28 + b)])
    c.blob('stonel', head, bulge=0.7)
    # the keystone gem in the brow
    c.poly('gem', [(32, 9 + b), (28, 14 + b), (32, 18 + b), (36, 14 + b)])
    c.px(31, 12 + b, '#ffffff')
    big_eye(c, 27.5, 21 + b, 2.2, 2.6, iris='#9e84e6', style='round', glint='#ffffff')
    big_eye(c, 36.5, 21 + b, 2.2, 2.6, iris='#9e84e6', style='round', glint='#ffffff')
    mouth(c, 31, 25 + b, 'small', colour='#2a2a40')
    for (x, y) in ((50, 14 - f), (14, 20 + f), (54, 24)):
        c.px(x, y, '#ddd0ff')


SHARD = {'stone': mat('#8d93ab'), 'stonel': mat('#a8aec4'),
         'gem': Material(['#5b45b0', '#8f78e0', '#c9b8ff', '#ede6ff', '#ffffff'], '#2a1f5a', glow=True)}


def riffle(c, f):
    """Riffle (Grove): a paper fox folded from catalogue cards, leaf-green ears and all."""
    b = f
    # folded tail: a fan of cards
    for k, (dx, dy) in enumerate(((0, 0), (-3, -4), (-5, -9))):
        c.poly('paper' if k % 2 == 0 else 'paperd', [(20 + dx, 46 + dy + b), (6 + dx, 34 + dy + b), (10 + dx, 50 + dy + b)])
    c.poly('paper', [(26, 56), (22, 50 + b), (28, 50 + b), (30, 58)])
    c.poly('paperd', [(38, 58), (36, 50 + b), (42, 50 + b), (42, 58)])
    body = c.poly_mask([(18, 50 + b), (24, 38 + b), (42, 38 + b), (46, 50 + b), (40, 54 + b), (22, 54 + b)])
    c.blob('paper', body, bulge=0.5)
    for x in range(24, 42, 3):
        c.px(x, 44 + b, '#b8c2d6')
    head = c.poly_mask([(30, 40 + b), (28, 26 + b), (36, 20 + b), (50, 26 + b), (56, 33 + b), (46, 38 + b)])
    c.blob('paper', head, bulge=0.5)
    c.decal('paperd', c.poly_mask([(36, 20 + b), (50, 26 + b), (56, 33 + b), (44, 30 + b)]))
    c.poly('ear', [(30, 27 + b), (28, 12 + b), (37, 22 + b)])
    c.poly('ear', [(38, 22 + b), (44, 9 + b), (46, 25 + b)])
    c.px(56, 32 + b, '#1d1830'); c.px(55, 32 + b, '#1d1830')
    big_eye(c, 38.5, 28 + b, 2.4, 3.0, iris='#2e8a5c', style='fierce' if not f else 'round')
    big_eye(c, 46, 28 + b, 2.2, 2.8, iris='#2e8a5c', style='fierce' if not f else 'round')
    mouth(c, 47, 33 + b, 'smirk')
    # a catalogue number on its side
    c.pixels(26, 47 + b, ['#.#.##', '#.#..#', '###.##'], {'#': '#6a7a96'})


RIFFLE = {'paper': mat('#f4eedc', 0.6), 'paperd': mat('#d8d0b8', 0.6), 'ear': mat('#63c46a')}


SPECS = [
    # id, name, label, draw, materials, file
    ('pip', 'Pip', 'Pip, a chubby jade orchid drake with leaf horns, a leaf wing, an orchid on its tail and a golden scarf', pip1, PIP, 'battle/pip.svg'),
    ('pip-2', 'Briarpip', 'Briarpip, Pip grown taller, with spread leaf wings, a crest of thorns and a bigger orchid', pip2, PIP, 'battle/evo/pip-2.svg'),
    ('pip-3', 'Orchidrake', 'Orchidrake, Pip in full bloom: a proud drake with a petal mane and great leaf wings', pip3, PIP, 'battle/evo/pip-3.svg'),
    ('wick', 'Wick', 'Wick, a little walking clay kiln with a glowing furnace belly and a candle flame for hair', wick1, WICK, 'battle/wick.svg'),
    ('wick-2', 'Kilnwick', 'Kilnwick, Wick grown bigger, with a twin flame and a chimney arm that smokes with fire', wick2, WICK, 'battle/evo/wick-2.svg'),
    ('wick-3', 'Forgeheart', 'Forgeheart, Wick as a walking forge with chimney shoulders and a blazing furnace heart', wick3, WICK, 'battle/evo/wick-3.svg'),
    ('nori', 'Nori', 'Nori, a sleepy turtle whose glass shell holds a glowing moon jelly', nori1, NORI, 'battle/nori.svg'),
    ('nori-2', 'Norishell', 'Norishell, Nori with a bigger glass dome holding two moon jellies, and fins like sails', nori2, NORI, 'battle/evo/nori-2.svg'),
    ('nori-3', 'Moontide', 'Moontide, Nori as a great dome-backed guardian with a full moon glowing in its shell', nori3, NORI, 'battle/evo/nori-3.svg'),
    ('quill', 'Quill', 'Quill, a fluffy storm owl hatchling still in its eggshell, with a lightning-bolt crest', quill1, QUILL, 'battle/quill.svg'),
    ('quill-2', 'Quillbolt', 'Quillbolt, Quill out of the shell, wings half spread and sparking', quill2, QUILL, 'battle/evo/quill-2.svg'),
    ('quill-3', 'Tempestowl', 'Tempestowl, Quill as a storm-caller with a crown of lightning and crackling wings', quill3, QUILL, 'battle/evo/quill-3.svg'),
    ('embi', 'Embi', 'Embi, a tiny coral dragon with branching horns, cupping a warm ember', embi, EMBI, 'battle/embi.svg'),
    ('glint', 'Glint', 'Glint, a chubby narwhal with a twisted, sparking gold horn', glint, GLINT, 'battle/glint.svg'),
    ('mallet', 'Mallet', 'Mallet, a round hammerhead shark holding up a tiny mallet', mallet, MALLET, 'battle/mallet.svg'),
    ('bristle', 'Bristle', 'Bristle, a cinder hedgehog whose quills glow like coals', bristle, BRISTLE, 'battle/bristle.svg'),
    ('lumen', 'Lumen', 'Lumen, a pink axolotl from the deep stacks holding up a bubble lantern', lumen, LUMEN, 'battle/lumen.svg'),
    ('shard', 'Shard', 'Shard, a small stone guardian carved from a Keystone sliver, its cracks humming with light', shard, SHARD, 'battle/shard.svg'),
    ('riffle', 'Riffle', 'Riffle, a paper fox folded from catalogue cards, with leaf-green ears and a fan of cards for a tail', riffle, RIFFLE, 'battle/riffle.svg'),
]


# ---------------------------------------------------------------- evolutions for the other seven
def evolve(base, s, behind=None, front=None, anchor=(32, 61)):
    """An evolved look: the first look drawn larger (about its feet), with new parts behind and in front."""
    def draw(c, f):
        if behind:
            behind(c, f)
        c.s, c.ax, c.ay = s, anchor[0], anchor[1]
        base(c, f)
        c.s, c.ax, c.ay = 1.0, 0.0, 0.0
        if front:
            front(c, f)
    return draw


def sparks(c, pts, f, colour='#fff09a'):
    for i, (x, y) in enumerate(pts):
        if (i + f) % 2 == 0:
            sparkle(c, x, y, colour, big=i % 3 == 0)
        else:
            c.px(x, y, colour)


def coral_wings(c, f, big=False):
    k = 1.4 if big else 1.0
    for side, x0 in ((-1, 22), (1, 40)):
        tip = (x0 + side * 16 * k, 20 - 8 * k - f)
        c.stroke('corald', [(x0, 34), ((x0 + tip[0]) / 2, 22 - 4 * k), tip], 2.2, 0.8)
        c.stroke('corald', [((x0 + tip[0]) / 2, 26), ((x0 + tip[0]) / 2 + side * 6 * k, 30 - 2 * k)], 1.4, 0.6)


def embi_tail_flame(c, f):
    flame(c, 5, 44, 9, 3.4, f)


EMBI2 = evolve(embi, 1.12, behind=lambda c, f: coral_wings(c, f), front=lambda c, f: (embi_tail_flame(c, f), sparks(c, [(54, 30), (58, 38)], f, '#ffd060')))
EMBI3 = evolve(embi, 1.22, behind=lambda c, f: (coral_wings(c, f, True), sparks(c, [(4, 10), (60, 8), (58, 30)], f, '#ffd060')),
               front=lambda c, f: (c.stroke('corald', [(24, 9), (20, 2), (14, 0)], 1.6, 0.6), c.stroke('corald', [(42, 8), (47, 1), (53, 0)], 1.6, 0.6), embi_tail_flame(c, f)))


def glint_crest(c, f, n=3):
    for i in range(n):
        x = 20 + i * 6
        bolt(c, [(x, 30), (x - 2, 22 - i), (x + 1, 23 - i), (x - 1, 15 - i * 2), (x + 4, 25 - i), (x + 1, 24 - i), (x + 3, 30)])


GLINT2 = evolve(glint, 1.08, behind=lambda c, f: glint_crest(c, f, 2), front=lambda c, f: sparks(c, [(4, 20), (10, 14), (60, 24)], f), anchor=(34, 58))
GLINT3 = evolve(glint, 1.14, behind=lambda c, f: (glint_crest(c, f, 4), c.stroke('aurora', [(2, 40), (10, 30), (6, 20), (12, 12)], 2.2, 0.6, line=False)),
                front=lambda c, f: sparks(c, [(4, 6), (60, 22), (56, 4), (20, 8)], f), anchor=(34, 58))


def mallet_fin(c, f, big=False):
    k = 1.5 if big else 1.0
    c.poly('fin', [(22, 36), (26 - 2 * k, 18 - 6 * k), (36, 34)])
    c.poly('fin', [(14, 40), (8, 28 - 4 * k), (20, 38)])


def mallet_armour(c, f):
    c.poly('head', [(36, 26), (56, 26), (60, 30), (32, 30)], bulge=0.4)
    for x in (38, 44, 50, 56):
        c.px(x, 27, '#f2c23c')


MALLET2 = evolve(mallet, 1.06, behind=lambda c, f: mallet_fin(c, f), front=lambda c, f: sparks(c, [(6, 22), (12, 16)], f, '#c9ecfb'), anchor=(34, 60))
MALLET3 = evolve(mallet, 1.12, behind=lambda c, f: mallet_fin(c, f, True), front=lambda c, f: (mallet_armour(c, f), sparks(c, [(4, 14), (10, 8), (60, 12)], f, '#c9ecfb')), anchor=(34, 60))


def flame_ring(c, f, n=7, big=False):
    for i in range(n):
        a = math.radians(170 + i * (190 / (n - 1)))
        r = 30 if big else 25
        flame(c, 27 + math.cos(a) * r, 44 + math.sin(a) * r * 0.9 + 4, 8 if big else 6, 3.0, (f + i) % 2, tilt=math.cos(a) * 3)


BRISTLE2 = evolve(bristle, 1.06, behind=lambda c, f: flame_ring(c, f, 5))
BRISTLE3 = evolve(bristle, 1.12, behind=lambda c, f: flame_ring(c, f, 8, True), front=lambda c, f: sparks(c, [(58, 20), (60, 30)], f, '#ffd060'))


def bubbles(c, pts, f):
    for i, (x, y, r) in enumerate(pts):
        y = y - (f if i % 2 else 0)
        c.paint(c.ellipse_mask(x, y, r + 0.6, r + 0.6) & ~c.ellipse_mask(x, y, r - 0.3, r - 0.3), 'bubble', line=False, tones=(3, 3))


LUMEN2 = evolve(lumen, 1.08, front=lambda c, f: bubbles(c, [(8, 20, 1.6), (4, 30, 1.0), (14, 12, 1.2)], f))
LUMEN3 = evolve(lumen, 1.15, behind=lambda c, f: c.paint(c.ellipse_mask(30, 26, 22, 20) & ~c.ellipse_mask(30, 26, 20.5, 18.5), 'light', line=False, tones=(2, 2)),
                front=lambda c, f: bubbles(c, [(6, 12, 2.0), (4, 26, 1.2), (12, 6, 1.4), (58, 40, 1.4)], f))


def floating_stones(c, f, big=False):
    for (x, y, r) in ((8, 26, 3.4), (56, 24, 3.4)) + (((6, 10, 2.6), (58, 8, 2.6)) if big else ()):
        c.poly('stone', [(x - r, y + f), (x, y - r * 1.3 + f), (x + r, y + f), (x, y + r * 1.1 + f)], bulge=0.6)
        c.px(int(x), int(y + f), '#c9b8ff')


def keystone_halo(c, f):
    c.stroke('gem', [(9, 34), (7, -9), (57, -9), (55, 34)], 0.9, 0.9, line=False)
    c.poly('gem', [(29, 0), (35, 0), (34, 5), (30, 5)])
    c.px(30, 1, '#ffffff')


SHARD2 = evolve(shard, 1.08, front=lambda c, f: floating_stones(c, f))
SHARD3 = evolve(shard, 1.0, behind=lambda c, f: keystone_halo(c, f), front=lambda c, f: (floating_stones(c, f, True), sparks(c, [(32, 8), (20, 14)], f, '#ddd0ff')))


def card_fan(c, f, n=2):
    for k in range(n):
        dy = -6 - k * 5
        c.poly('paper' if k % 2 else 'paperd', [(20, 48 + dy), (2 + k, 36 + dy - f), (8, 52 + dy)])


def page_cape(c, f):
    # a ribbon bookmark tied round the neck, its tails flying back
    c.stroke('cape', [(30, 41), (38, 43), (46, 41)], 1.6, 1.6)
    c.stroke('cape', [(32, 42), (24, 46 + f), (18, 44 + f)], 1.4, 0.8)


RIFFLE2 = evolve(riffle, 1.06, behind=lambda c, f: card_fan(c, f, 2))
RIFFLE3 = evolve(riffle, 1.12, behind=lambda c, f: card_fan(c, f, 3), front=lambda c, f: (page_cape(c, f), c.stroke('quillpen', [(56, 22), (60, 10)], 0.8, 0.4), c.px(60, 9, '#4a3a6a')))

GLINT['aurora'] = Material(['#3ab878', '#6ae0a0', '#a8f0d0', '#d8fff0', '#ffffff'], '#123a2a', glow=True)
GLINT['bolt'] = QUILL['bolt']
EMBI['corald'] = EMBI['corald']
LUMEN.setdefault('bubble', LUMEN['bubble'])
SHARD['stonel'] = SHARD['stonel']
RIFFLE['cape'] = mat('#8a6ad0')
RIFFLE['quillpen'] = mat('#f4f0e8')
BRISTLE['flame'] = WICK['flame']
SHARD['gem'] = SHARD['gem']

SPECS += [
    ('embi-2', 'Coralflare', 'Coralflare, Embi grown bigger with branching coral wings and a flame at the tip of its tail', EMBI2, EMBI, 'battle/evo/embi-2.svg'),
    ('embi-3', 'Reefdrake', 'Reefdrake, Embi as a proud reef dragon with great coral wings and antlers, embers drifting round it', EMBI3, EMBI, 'battle/evo/embi-3.svg'),
    ('glint-2', 'Sparkhorn', 'Sparkhorn, Glint grown bigger with a crest of lightning along its back', GLINT2, GLINT, 'battle/evo/glint-2.svg'),
    ('glint-3', 'Tempestusk', 'Tempestusk, Glint as a storm narwhal with a tall lightning crest and an aurora trailing from its tail', GLINT3, GLINT, 'battle/evo/glint-3.svg'),
    ('mallet-2', 'Hammerjaw', 'Hammerjaw, Mallet grown bigger with sharp new fins', MALLET2, MALLET, 'battle/evo/mallet-2.svg'),
    ('mallet-3', 'Anvilshark', 'Anvilshark, Mallet with a plated hammer head studded with gold and towering fins', MALLET3, MALLET, 'battle/evo/mallet-3.svg'),
    ('bristle-2', 'Cinderquill', 'Cinderquill, Bristle grown bigger, flames dancing along its quills', BRISTLE2, BRISTLE, 'battle/evo/bristle-2.svg'),
    ('bristle-3', 'Kilnspine', 'Kilnspine, Bristle wearing a full ring of fire along its quills', BRISTLE3, BRISTLE, 'battle/evo/bristle-3.svg'),
    ('lumen-2', 'Lanternlot', 'Lanternlot, Lumen grown bigger, bubbles rising round it', LUMEN2, LUMEN, 'battle/evo/lumen-2.svg'),
    ('lumen-3', 'Abyssglow', 'Abyssglow, Lumen glowing inside a ring of light, bubbles all around', LUMEN3, LUMEN, 'battle/evo/lumen-3.svg'),
    ('shard-2', 'Keyward', 'Keyward, Shard grown bigger with two stone shards floating at its shoulders', SHARD2, SHARD, 'battle/evo/shard-2.svg'),
    ('shard-3', 'Archsentinel', 'Archsentinel, Shard under a floating stone arch with the keystone gem at its top', SHARD3, SHARD, 'battle/evo/shard-3.svg'),
    ('riffle-2', 'Foldfox', 'Foldfox, Riffle grown bigger with a wider fan of catalogue cards for a tail', RIFFLE2, RIFFLE, 'battle/evo/riffle-2.svg'),
    ('riffle-3', 'Archivulpine', 'Archivulpine, Riffle with a ribbon bookmark tied at its neck and a quill pen, its card tail fanned wide', RIFFLE3, RIFFLE, 'battle/evo/riffle-3.svg'),
]


def sprites():
    out = []
    for id_, name, label, draw, mats, file in SPECS:
        out.append(Sprite(id_, name, label, file, 'right', 64, draw, mats))
    return out
