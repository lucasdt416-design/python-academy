"""The player's avatar: a chibi coder-wizard in layers, drawn with the sculptor (40 x 40, facing right).

Each layer (body, outfit style, hair style, hat, held item) is sculpted on its own. Colours the learner
picks (skin, hair colour, outfit colour, eye colour) are written as slot tokens ("skin:2", "hair:o"),
not hex, so the page can recolour a layer without a separate drawing for every colour. The page stacks
the layers in order (app/avatar.tsx). Choices: backend/app/profiles.py AVATAR_CHOICES.

Run from frontend/: python3 art/sculpt/avatar.py   (writes app/avatar-art.ts)
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from sculpt import *  # noqa: E402,F403

N = 40
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'app', 'avatar-art.ts')


def slot(name):
    return Material([f'{name}:{i}' for i in range(5)], f'{name}:o')


SLOT_M = {'skin': slot('skin'), 'hair': slot('hair'), 'cloth': slot('cloth'), 'trim': mat('#f2c23c'),
          'shoe': mat('#4a3a5a'), 'pants': mat('#3a3f5e'), 'leather': mat('#9a5a34'), 'metal': mat('#a8aec4'),
          'glow': Material(['#e0a21c', '#ffd84a', '#ffe98a', '#fff4c0', '#ffffff'], '#8a5a08', glow=True),
          'paper': mat('#f4e6c0', 0.6), 'wood': mat('#a8703c'), 'gem': mat('#9e84e6'), 'red': mat('#e0473a'),
          'blue': mat('#3a6ad8'), 'leaf': mat('#5fd35a'), 'leafd': mat('#2f9a5a'), 'flower': mat('#ff86b4'), 'navy': mat('#2a3a6a'), 'lens': Material(['#3a8ad8', '#6cc0ee', '#a8e0ff', '#e0f6ff', '#ffffff'], '#1a3a6a', glow=True)}

# Ramps for every colour a learner can pick. Keys match AVATAR_CHOICES on the server.
SKIN = {'sand': '#f4d2b0', 'peach': '#f3b994', 'honey': '#d99a64', 'bronze': '#b0703e', 'umber': '#7a4a2e'}
HAIR = {'black': '#2e2a3a', 'brown': '#7a4a2e', 'auburn': '#b0462a', 'blond': '#f0c860', 'grey': '#b8bcc8', 'teal': '#2fa89a'}
CLOTH = {'plum': '#8a4ab0', 'moss': '#4a9a5a', 'slate': '#4a6a9a', 'clay': '#c0603a', 'amber': '#e0a020'}
EYES = {'brown': '#6a3a1a', 'blue': '#2a5ad0', 'green': '#2a9a5a', 'violet': '#7a3ad0', 'amber': '#d08a10'}
IRIS_KEY = '#123456'   # placeholder iris colour, swapped for slot tokens after drawing


def base(c, f):
    b = f
    c.ellipse('skin', 31, 31 + b, 2.2, 2.2)           # hand (front)
    c.ellipse('skin', 9.5, 31 + b, 2.0, 2.0, tone_bias=-0.2)
    c.ellipse('skin', 20, 22 + b, 3.0, 2.0)            # neck
    c.ellipse('skin', 11, 15 + b, 1.8, 2.6)            # ear
    c.ellipse('skin', 20, 13 + b, 9.5, 9.0)            # head
    big_eye(c, 17.5, 15 + b, 2.3, 3.0, iris=IRIS_KEY)
    big_eye(c, 24.0, 15 + b, 2.1, 2.9, iris=IRIS_KEY)
    blush(c, 15, 19 + b, '#f59a9a', 2); blush(c, 26, 19 + b, '#f59a9a', 1)
    mouth(c, 20, 19 + b, 'small', colour='#5a2a2a')


def legs(c, f):
    c.ellipse('pants', 17, 35, 2.6, 3.0, tone_bias=-0.2)
    c.ellipse('pants', 23, 35, 2.6, 3.0)
    c.ellipse('shoe', 16.5, 38, 3.0, 1.6, tone_bias=-0.2)
    c.ellipse('shoe', 23.5, 38, 3.0, 1.6)


def outfit_robe(c, f):
    b = f
    c.poly('cloth', [(12, 24 + b), (28, 24 + b), (30, 38), (10, 38)])
    c.decal('trim', c.poly_mask([(10, 36), (30, 36), (30, 38), (10, 38)]))
    c.decal('trim', c.poly_mask([(19.5, 24 + b), (20.5, 24 + b), (20.5, 38), (19.5, 38)]))
    c.stroke('cloth', [(13, 25 + b), (10, 30 + b)], 2.6, 2.4)
    c.stroke('cloth', [(27, 25 + b), (30, 29 + b)], 2.6, 2.4)
    c.px(22, 28 + b, '#f2c23c')


def outfit_hoodie(c, f):
    b = f
    legs(c, f)
    c.ellipse('cloth', 13, 17 + b, 5.0, 7.0, tone_bias=-0.25)   # the hood behind the head
    c.poly('cloth', [(12, 24 + b), (28, 24 + b), (28, 34 + b), (12, 34 + b)], bulge=0.7)
    c.decal('cloth', c.poly_mask([(16, 29 + b), (24, 29 + b), (24, 32 + b), (16, 32 + b)]), tone=1)
    c.stroke('cloth', [(13, 25 + b), (10, 30 + b)], 2.6, 2.4)
    c.stroke('cloth', [(27, 25 + b), (30, 29 + b)], 2.6, 2.4)
    c.px(18, 25 + b, '#f4f0e8'); c.px(18, 26 + b, '#f4f0e8'); c.px(22, 25 + b, '#f4f0e8'); c.px(22, 26 + b, '#f4f0e8')


def outfit_jacket(c, f):
    b = f
    legs(c, f)
    c.poly('cloth', [(12, 24 + b), (28, 24 + b), (28.5, 34 + b), (11.5, 34 + b)], bulge=0.7)
    c.decal('pants', c.poly_mask([(19, 24 + b), (21, 24 + b), (21, 34 + b), (19, 34 + b)]))
    c.stroke('cloth', [(13, 25 + b), (10, 30 + b)], 2.6, 2.4)
    c.stroke('cloth', [(27, 25 + b), (30, 29 + b)], 2.6, 2.4)
    # a long scarf
    c.ellipse('red', 20, 23.5 + b, 6.0, 1.8)
    c.stroke('red', [(15, 24 + b), (11, 28 + b + f), (8, 27 + b + f)], 1.4, 1.0)


def outfit_tunic(c, f):
    b = f
    legs(c, f)
    c.poly('cloth', [(12, 24 + b), (28, 24 + b), (29, 35 + b), (11, 35 + b)], bulge=0.7)
    c.decal('leather', c.poly_mask([(11, 30 + b), (29, 30 + b), (29, 31.6 + b), (11, 31.6 + b)]))
    c.px(20, 30 + b, '#f2c23c'); c.px(21, 30 + b, '#f2c23c')
    c.stroke('cloth', [(13, 25 + b), (10, 30 + b)], 2.6, 2.4)
    c.stroke('cloth', [(27, 25 + b), (30, 29 + b)], 2.6, 2.4)
    c.stroke('leather', [(13, 24 + b), (26, 31 + b)], 0.6, line=False)


def hair_short(c, f):
    b = f
    c.ellipse('hair', 19, 8 + b, 9.5, 5.5)
    for (x, y) in ((13, 10), (17, 11), (21, 10.5), (25, 9.5)):
        c.poly('hair', [(x - 2.5, y - 2 + b), (x + 2.5, y - 2 + b), (x + 0.5, y + 2.5 + b)])
    c.poly('hair', [(11, 8 + b), (10.5, 15 + b), (13, 12 + b)])


def hair_long(c, f):
    b = f
    c.poly('hair', [(10, 10 + b), (11, 25 + b), (15, 24 + b), (14, 12 + b)], z=-1)
    c.ellipse('hair', 19, 8 + b, 10.0, 6.0)
    c.poly('hair', [(10, 8 + b), (9.5, 24 + b), (13.5, 22 + b), (13, 11 + b)])
    for (x, y) in ((16, 11), (21, 10.5), (25.5, 9.5)):
        c.poly('hair', [(x - 3, y - 2 + b), (x + 2.5, y - 2 + b), (x + 0.5, y + 2.5 + b)])


def hair_curly(c, f):
    b = f
    for (x, y, r) in ((12, 9, 3.6), (15, 5, 4.0), (20, 3.5, 4.2), (25, 5, 4.0), (28.5, 8, 3.0), (10.5, 14, 2.8), (17, 7.5, 3.0), (22.5, 7, 3.0)):
        c.ellipse('hair', x, y + b, r, r)


def hair_bun(c, f):
    b = f
    c.ellipse('hair', 16, 1.5 + b, 4.0, 3.6)
    c.ellipse('hair', 19, 8 + b, 9.5, 5.5)
    c.poly('hair', [(11, 8 + b), (10.5, 15 + b), (13, 12 + b)])
    c.poly('hair', [(15, 8 + b), (28, 8 + b), (26, 12 + b), (17, 11 + b)])


def hair_none(c, f):
    pass


def hat_wizard(c, f):
    b = f
    c.poly('blue', [(9, 9 + b), (31, 9 + b), (22, -6 + b + f), (17, -4 + b)])
    c.ellipse('blue', 20, 9 + b, 12.5, 2.4)
    c.decal('trim', c.ellipse_mask(20, 8 + b, 11, 1.0))
    c.px(20, 1 + b, '#fff09a'); c.px(19, 2 + b, '#fff09a'); c.px(21, 2 + b, '#fff09a'); c.px(20, 3 + b, '#fff09a')


def hat_beanie(c, f):
    b = f
    c.ellipse('red', 20, 7 + b, 10.0, 6.0)
    c.decal('paper', c.ellipse_mask(20, 10.5 + b, 10.5, 1.4), tone=2)
    c.ellipse('paper', 20, 0.5 + b, 2.2, 2.0)


def hat_headphones(c, f):
    b = f
    c.stroke('metal', [(10, 13 + b), (12, 3 + b), (20, 1 + b), (28, 3 + b), (30, 13 + b)], 1.0)
    c.ellipse('red', 10.5, 15 + b, 2.6, 3.4)
    c.ellipse('red', 29.5, 14.5 + b, 2.2, 3.2)


def hat_goggles(c, f):
    b = f
    c.stroke('leather', [(10, 8 + b), (30, 7 + b)], 1.0)
    c.paint(c.ellipse_mask(17, 7.5 + b, 3.0, 2.6), 'lens', line=True)
    c.paint(c.ellipse_mask(24, 7 + b, 3.0, 2.6), 'lens', line=True)
    c.px(16, 6 + b, '#ffffff'); c.px(23, 6 + b, '#ffffff')


def hat_leafcrown(c, f):
    """Reward for restoring the Wheelwood (unit 3): a crown of leaves."""
    b = f
    for k, x in enumerate((11, 14.5, 18, 21.5, 25, 28.5)):
        c.ellipse('leaf' if k % 2 else 'leafd', x, 6 + b - (1 if k in (2, 3) else 0), 2.2, 3.4, rot=(-25 + k * 10))
    c.ellipse('flower', 20, 3 + b, 1.6, 1.6)


def hat_captain(c, f):
    """Reward for restoring Gearwharf Harbor (unit 7): a harbour captain's cap."""
    b = f
    c.ellipse('navy', 20, 6 + b, 10.5, 5.0)
    c.ellipse('navy', 24, 10 + b, 8.0, 1.6, tone_bias=-0.2)
    c.decal('paper', c.ellipse_mask(20, 8.5 + b, 10.5, 1.0), tone=2)
    c.ellipse('trim', 20, 5 + b, 2.0, 1.6)


def hat_crown(c, f):
    """Reward for restoring the Keystone (unit 12): the keystone crown."""
    b = f
    c.poly('trim', [(11, 9 + b), (11, 1 + b), (14.5, 5 + b), (17, -1 + b), (20, 4 + b), (23, -1 + b), (25.5, 5 + b), (29, 1 + b), (29, 9 + b)], bulge=0.6)
    c.paint(c.poly_mask([(18.5, 5 + b), (21.5, 5 + b), (21, 8 + b), (19, 8 + b)]), 'gem')
    c.px(19, 5 + b, '#ffffff')


def hat_none(c, f):
    pass


def item_lantern(c, f):
    b = f
    c.stroke('metal', [(32, 30 + b), (33, 33 + b)], 0.5, line=False)
    c.paint(c.ellipse_mask(33.5, 35 + b, 2.6, 3.0), 'glow')
    c.ellipse('metal', 33.5, 32 + b, 2.0, 0.9)


def item_map(c, f):
    b = f
    c.poly('paper', [(29, 28 + b), (36, 27 + b), (37, 34 + b), (30, 35 + b)], bulge=0.3)
    c.px(32, 30 + b, '#c2331f'); c.px(33, 31 + b, '#c2331f'); c.px(34, 32 + b, '#3a6ad8')


def item_key(c, f):
    b = f
    c.stroke('trim', [(32, 30 + b), (36, 24 + b)], 0.7)
    c.ellipse('trim', 36.5, 23 + b, 1.8, 1.8)
    c.px(33, 29 + b, '#a8701c'); c.px(34, 29 + b, '#a8701c')


def item_wand(c, f):
    b = f
    c.stroke('wood', [(31, 32 + b), (36, 22 + b)], 0.7)
    c.px(36, 21 + b - f, '#fff09a'); c.px(37, 20 + b, '#fff09a'); c.px(35, 20 + b, '#ffd84a'); c.px(38, 22 + b - f, '#ffd84a')


def item_shield(c, f):
    b = f
    c.poly('blue', [(30, 26 + b), (38, 26 + b), (38, 32 + b), (34, 36 + b), (30, 32 + b)], bulge=0.6)
    c.decal('trim', c.poly_mask([(33.5, 26 + b), (34.5, 26 + b), (34.5, 36 + b), (33.5, 36 + b)]))


def item_bell(c, f):
    """Reward for restoring Callwing Cliffs (unit 5): a little echo bell."""
    b = f
    c.stroke('leather', [(32, 30 + b), (33, 32 + b)], 0.5, line=False)
    c.poly('trim', [(31, 38 + b), (32, 33 + b), (34, 32 + b), (36, 33 + b), (37, 38 + b)], bulge=1.2)
    c.px(34, 38 + b + f, '#a8701c')


def item_scroll(c, f):
    """Reward for restoring the Drowned Stacks (unit 9): a saved scroll."""
    b = f
    c.poly('paper', [(30, 27 + b), (36, 27 + b), (36, 36 + b), (30, 36 + b)], bulge=0.3)
    c.ellipse('wood', 33, 27 + b, 4.0, 1.2)
    c.ellipse('wood', 33, 36 + b, 4.0, 1.2)
    c.px(32, 30 + b, '#6a5a8a'); c.px(33, 31 + b, '#6a5a8a'); c.px(32, 33 + b, '#6a5a8a')


def item_hammer(c, f):
    """Reward for restoring the Kindred Forge (unit 11): a smith's hammer."""
    b = f
    c.stroke('wood', [(31, 33 + b), (35, 24 + b)], 0.7)
    c.poly('metal', [(32, 24 + b), (38, 22 + b), (39, 25 + b), (33, 27 + b)], bulge=0.5)


def item_none(c, f):
    pass


LAYERS = {
    'base': {'_': base},
    'outfit_style': {'robe': outfit_robe, 'hoodie': outfit_hoodie, 'jacket': outfit_jacket, 'tunic': outfit_tunic},
    'hair': {'short': hair_short, 'long': hair_long, 'curly': hair_curly, 'bun': hair_bun, 'none': hair_none},
    'hat': {'none': hat_none, 'wizard': hat_wizard, 'beanie': hat_beanie, 'headphones': hat_headphones, 'goggles': hat_goggles,
            'leafcrown': hat_leafcrown, 'captain': hat_captain, 'crown': hat_crown},
    'item': {'lantern': item_lantern, 'map': item_map, 'key': item_key, 'wand': item_wand, 'shield': item_shield, 'none': item_none,
             'bell': item_bell, 'scroll': item_scroll, 'hammer': item_hammer},
}


def iris_tokens():
    light = shift(IRIS_KEY, +0.22, -0.05, 55, 0.15)
    dark = shift(IRIS_KEY, -0.20, +0.05, 260, 0.25)
    return {IRIS_KEY: 'eyes:2', light: 'eyes:3', dark: 'eyes:1'}


def render_layer(draw, frame):
    c = Canvas(N, SLOT_M)
    draw(c, frame)
    if not (c.part >= 0).any():
        return None
    return c.render(shadow=False)


def encode(draw):
    """Both frames of a layer as rows of legend characters, plus the legend (tokens or #hex)."""
    swap = iris_tokens()
    frames = [render_layer(draw, f) for f in (0, 1)]
    if frames[0] is None:
        return None
    legend: list[str] = []
    rows_out = []
    for fr in frames:
        rows = []
        for row in fr:
            line = ''
            for v in row:
                if v is None or v == 'SHADOW':
                    line += '.'
                    continue
                v = swap.get(v, v)
                if v not in legend:
                    legend.append(v)
                line += CHARS[legend.index(v)]
            rows.append(line)
        rows_out.append(rows)
    return {'legend': legend, 'frames': rows_out}


def skin_ramp(v):
    """Skin turns warm (toward red-brown) in shadow, never violet, and stays soft."""
    tones = [shift(v, -0.20, +0.02, 15, 0.12), shift(v, -0.10, +0.01, 15, 0.06), v, shift(v, +0.06, -0.02, 50, 0.05), shift(v, +0.12, -0.05, 50, 0.1)]
    out = shift(v, -0.40, +0.05, 10, 0.25)
    return {'tones': tones, 'outline': out, 'lit': shift(out, +0.10, 0, None)}


def ramps():
    def r(table):
        return {k: {'tones': ramp(v), 'outline': outline_of(v), 'lit': shift(outline_of(v), +0.10, 0, None)} for k, v in table.items()}
    return {'skin': {k: skin_ramp(v) for k, v in SKIN.items()}, 'hair': r(HAIR), 'cloth': r(CLOTH), 'eyes': r(EYES)}


def main():
    layers = {}
    for group, options in LAYERS.items():
        layers[group] = {}
        for name, draw in options.items():
            layers[group][name] = encode(draw)
    data = {'size': N, 'ramps': ramps(), 'layers': layers}
    body = json.dumps(data, separators=(',', ':'))
    with open(OUT, 'w') as fh:
        fh.write('// Generated by art/sculpt/avatar.py: do not edit by hand. The avatar layers and colour ramps.\n')
        fh.write('/* eslint-disable */\n')
        fh.write('export type AvatarArt = {size: number; ramps: Record<string, Record<string, {tones: string[]; outline: string; lit: string}>>; layers: Record<string, Record<string, null | {legend: string[]; frames: string[][]}>>};\n')
        fh.write(f'export const AVATAR_ART: AvatarArt = {body};\n')
    print('wrote', OUT, len(body), 'bytes')
    if '--preview' in sys.argv:
        preview()


def resolve(token, choice):
    if token.startswith('#'):
        return token
    slotname, t = token.split(':')
    rr = ramps()[slotname][choice[slotname]]
    if t == 'o':
        return rr['outline']
    if t == 'l':
        return rr['lit']
    return rr['tones'][int(t)]


def compose(choice, frame=0):
    grid = [[None] * N for _ in range(N)]
    order = [('base', '_'), ('outfit_style', choice['outfit_style']), ('hair', choice['hair']), ('hat', choice['hat']), ('item', choice['item'])]
    # Hair that hangs down the back (long) and the hood are drawn by their layer already; draw order is fixed.
    for group, name in order:
        enc = encode(LAYERS[group][name])
        if not enc:
            continue
        for y, row in enumerate(enc['frames'][frame]):
            for x, ch in enumerate(row):
                if ch != '.':
                    grid[y][x] = resolve(enc['legend'][CHARS.index(ch)], {'skin': choice['skin'], 'hair': choice['hair_colour'], 'cloth': choice['outfit'], 'eyes': choice['eyes']})
    return grid


def preview():
    from PIL import Image
    combos = [
        dict(skin='peach', hair='short', hair_colour='brown', outfit='plum', outfit_style='robe', hat='wizard', item='wand', eyes='blue'),
        dict(skin='umber', hair='curly', hair_colour='black', outfit='amber', outfit_style='hoodie', hat='headphones', item='lantern', eyes='brown'),
        dict(skin='sand', hair='long', hair_colour='blond', outfit='moss', outfit_style='tunic', hat='none', item='shield', eyes='green'),
        dict(skin='bronze', hair='bun', hair_colour='teal', outfit='slate', outfit_style='jacket', hat='goggles', item='map', eyes='violet'),
        dict(skin='honey', hair='short', hair_colour='auburn', outfit='clay', outfit_style='hoodie', hat='beanie', item='key', eyes='amber'),
        dict(skin='peach', hair='long', hair_colour='auburn', outfit='moss', outfit_style='robe', hat='leafcrown', item='bell', eyes='green'),
        dict(skin='umber', hair='short', hair_colour='black', outfit='slate', outfit_style='jacket', hat='captain', item='scroll', eyes='brown'),
        dict(skin='sand', hair='bun', hair_colour='grey', outfit='amber', outfit_style='tunic', hat='crown', item='hammer', eyes='violet'),
    ]
    scale = 6
    img = Image.new('RGB', (len(combos) * N * scale, N * scale), (232, 226, 208))
    px = img.load()
    for k, ch in enumerate(combos):
        g = compose(ch)
        for y in range(N):
            for x in range(N):
                if g[y][x]:
                    col = tuple(round(v * 255) for v in hex_to_rgb(g[y][x]))
                    for j in range(scale):
                        for i in range(scale):
                            px[(k * N + x) * scale + i, y * scale + j] = col
    img.save('/tmp/avatars.png')


if __name__ == '__main__':
    main()
