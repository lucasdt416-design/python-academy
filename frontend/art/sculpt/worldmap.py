"""The overworld as pixel art: public/world/map.svg (200 x 124 pixels, shown at 5x behind the map's buttons).

Each region gets its own ground (the region nearest each pixel decides it), trees, and a small landmark
next to its spot, and a dirt path joins the spots in order. The spots are the same as SPOTS in
app/world.tsx, divided by 5. Seeded, so the map is the same every build.

Run from frontend/: python3 art/sculpt/worldmap.py [--preview]
"""
import os
import sys

import numpy as np
from scipy import ndimage

W, H = 200, 124
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'world', 'map.svg')
SPOTS = [(110, 520), (250, 470), (380, 520), (500, 440), (420, 330), (270, 300), (150, 210), (290, 120), (450, 170), (600, 250), (740, 180), (870, 90), (920, 300)]
P = [(x / 5, y / 5) for x, y in SPOTS]

# Biomes, one per region: ground light, ground dark, accent (flowers, stones), tree kind.
BIOMES = [
    ('#8fd16a', '#6cb85a', '#ffe27a', 'round'),    # Firstlight Village: meadow
    ('#e8d79a', '#cfbd7a', '#ffffff', 'palm'),     # Tallywater Shoals: sand banks
    ('#4fa860', '#3a8a50', '#d0f070', 'pine'),     # The Wheelwood: deep forest
    ('#9ab878', '#7a9a62', '#c8c0a8', 'round'),    # Hoardhollow Keep: hills
    ('#a8b0a0', '#888f86', '#e8ecf0', 'none'),     # Callwing Cliffs: rock
    ('#d8a070', '#b87a50', '#ff9a4a', 'round'),    # Cinderbridge Market: clay
    ('#a8c088', '#88a070', '#e0e8f0', 'none'),     # Gearwharf Harbor
    ('#7ab890', '#5a9878', '#a8e0d0', 'reed'),     # Ferrymoor: marsh
    ('#88a8b8', '#6a8aa0', '#c8e8f8', 'none'),     # The Drowned Stacks
    ('#b8a8d8', '#9888c0', '#fff09a', 'pine'),     # Signalspire
    ('#9a7068', '#7a5450', '#ff7a3a', 'none'),     # The Kindred Forge: ash
    ('#c0b0e0', '#a090c8', '#ffffff', 'none'),     # The Keystone: plaza stone
    ('#e8dcc0', '#cfc0a0', '#b8a0e0', 'round'),    # The Quiet Archive
]
SEA_DEEP, SEA_MID, SEA_SHALLOW, FOAM, SAND, SAND_D = '#2f6f9a', '#3f86b0', '#5aa8c8', '#d8f2f8', '#f0e0a8', '#d8c48a'
PATH, PATH_D = '#f4e6c0', '#d8c49a'
OUTLINE = '#22343a'


def noise(seed, scale):
    rng = np.random.default_rng(seed)
    small = rng.random((H // scale + 2, W // scale + 2))
    big = ndimage.zoom(small, scale, order=3)[:H, :W]
    return (big - big.min()) / (big.max() - big.min() + 1e-9)


def land_mask():
    yy, xx = np.mgrid[0:H, 0:W]
    m = np.zeros((H, W), dtype=bool)
    # the main island: generous blobs around each region and along the path between them
    for (x, y) in P[:-1]:
        m |= (xx - x) ** 2 / 21 ** 2 + (yy - y) ** 2 / 17 ** 2 <= 1
    for (a, b) in zip(P[:-2], P[1:-1]):
        for t in np.linspace(0, 1, 24):
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            m |= (xx - x) ** 2 + (yy - y) ** 2 <= 13 ** 2
    # the Archive's own little island
    ax, ay = P[-1]
    m2 = (xx - ax) ** 2 / 12 ** 2 + (yy - ay) ** 2 / 10 ** 2 <= 1
    n = noise(7, 9)
    d = ndimage.distance_transform_edt(~m) - ndimage.distance_transform_edt(m)
    coast = d + (n - 0.5) * 9 < 0
    d2 = ndimage.distance_transform_edt(~m2) - ndimage.distance_transform_edt(m2)
    coast |= d2 + (n - 0.5) * 5 < 0
    coast = ndimage.binary_opening(coast, iterations=1)
    return coast


STAMPS = {
    # '.' empty; letters map to colours below
    'round': (['.gg.', 'gGgg', 'gggG', '.tt.'], {'g': '#5ab85a', 'G': '#3a8a48', 't': '#7a4a2e'}),
    'pine': (['..g..', '.gGg.', 'gGgGg', '.gGg.', 'gGgGg', '..t..'], {'g': '#2f8a50', 'G': '#1f6a40', 't': '#6a3a20'}),
    'palm': (['g.g.g', '.ggg.', '..t..', '..t..', '.tt..'], {'g': '#4ab860', 't': '#a8703c'}),
    'reed': (['r.r', 'rrr', '.r.'], {'r': '#5a9a48'}),
    'hut': (['..rr..', '.rrrr.', 'rRRRRr', '.wwdw.', '.wwdw.'], {'r': '#c0503a', 'R': '#a03a2a', 'w': '#f4e6c8', 'd': '#6a3a20'}),
    'tent': (['..y..', '.yYy.', 'yYyYy', 'YyYyY'], {'y': '#ffcf4d', 'Y': '#e07a3a'}),
    'tower': (['.ss.', 'sSSs', '.sS.', '.sS.', '.sS.', 'ssSS'], {'s': '#c8c4d8', 'S': '#8a86a8'}),
    'spire': (['..y..', '..s..', '.sSs.', '.sSs.', '.sSs.', 'ssSSs'], {'y': '#fff09a', 's': '#d8d0f0', 'S': '#8a7ac0'}),
    'dock': (['wwwwww', 'w.w..w', 'w.w..w'], {'w': '#a8703c'}),
    'boat': (['...m..', '..mm..', 'bbbbbb', '.bbbb.'], {'m': '#f4f0e8', 'b': '#a8703c'}),
    'arch': (['.kkkk.', 'kk..kk', 'k....k', 'k....k'], {'k': '#a090c8'}),
    'keystone': (['.kKk.', 'kk.kk', 'k...k', 'k...k'], {'k': '#a090c8', 'K': '#ffe27a'}),
    'forge': (['.f.', 'fFf', 'sss', 'sSs'], {'f': '#ff7a3a', 'F': '#ffe27a', 's': '#5a4a4a', 'S': '#3a2a2a'}),
    'wheel': (['.www.', 'w.w.w', 'wwwww', 'w.w.w', '.www.'], {'w': '#a8703c'}),
    'stacks': (['s.s', 's.s', 'sss'], {'s': '#8aa0b0'}),
    'book': (['pppp', 'pPPp', 'pppp'], {'p': '#f4e6c0', 'P': '#9e84e6'}),
    'rock': (['.ss.', 'sSSs'], {'s': '#a8aeb8', 'S': '#7a8290'}),
}
LANDMARKS = [['hut', 'hut'], ['boat', 'palm'], ['wheel', 'pine'], ['tower', 'hut'], ['rock', 'rock'], ['tent', 'tent'], ['dock', 'boat'],
             ['reed', 'boat'], ['stacks', 'stacks'], ['spire'], ['forge', 'forge'], ['keystone'], ['book', 'book']]


def build():
    rng = np.random.default_rng(42)
    land = land_mask()
    grid = np.full((H, W), '', dtype=object)
    yy, xx = np.mgrid[0:H, 0:W]
    # sea by depth, dithered at the band edges
    dsea = ndimage.distance_transform_edt(~land)
    dith = ((xx + yy) % 2 == 0)
    sea = np.where(dsea < 2.5, SEA_SHALLOW, np.where(dsea < 6 + dith, SEA_MID, SEA_DEEP))
    grid[~land] = sea[~land]
    # foam ring and a few wave glints
    foam = (~land) & (dsea <= 1.0)
    grid[foam] = FOAM
    waves = (~land) & (dsea > 8) & (rng.random((H, W)) < 0.012)
    for y, x in zip(*np.nonzero(waves)):
        if x + 2 < W:
            grid[y, x] = FOAM
            grid[y, x + 1] = FOAM
    # land: biome by nearest spot
    dl = ndimage.distance_transform_edt(land)
    near = np.argmin(np.stack([(xx - x) ** 2 + (yy - y) ** 2 for (x, y) in P]), axis=0)
    n2 = noise(11, 6)
    for i, (light, dark, accent, _) in enumerate(BIOMES):
        sel = land & (near == i)
        grid[sel & (n2 > 0.5)] = light
        grid[sel & (n2 <= 0.5)] = dark
        specks = sel & (dl > 3) & (rng.random((H, W)) < 0.025)
        grid[specks] = accent
    beach = land & (dl <= 2)
    grid[beach] = np.where(dith[beach], SAND, SAND_D)
    # the path: dirt between consecutive spots, two pixels wide
    for (a, b) in zip(P[:-1], P[1:]):
        steps = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) * 2
        for k in range(steps + 1):
            t = k / steps
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            # a gentle wiggle so it reads as a trail
            x += np.sin(t * np.pi * 3) * 1.2
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
                X, Y = int(x) + dx, int(y) + dy
                if 0 <= X < W and 0 <= Y < H:
                    if not land[Y, X]:
                        grid[Y, X] = '#a8703c' if (X + Y) % 3 else '#7a4a2e'   # a plank bridge over the water
                    else:
                        grid[Y, X] = PATH if (dx + dy) < 2 else PATH_D
    path_mask = np.isin(grid, [PATH, PATH_D])
    keep = np.zeros((H, W), dtype=bool)   # no stamps on paths or spots
    keep |= ndimage.binary_dilation(path_mask, iterations=1)
    for (x, y) in P:
        keep |= (xx - x) ** 2 + (yy - y) ** 2 <= 5 ** 2

    def stamp(name, x0, y0, outline=True, claim=True):
        rows, key = STAMPS[name]
        h, w = len(rows), len(rows[0])
        if x0 < 1 or y0 < 1 or x0 + w >= W - 1 or y0 + h >= H - 1:
            return False
        area = (slice(y0 - 1, y0 + h + 1), slice(x0 - 1, x0 + w + 1))
        if keep[area].any() or not land[area].all():
            return False
        filled = np.zeros((h + 2, w + 2), dtype=bool)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != '.':
                    grid[y0 + j, x0 + i] = key[ch]
                    filled[j + 1, i + 1] = True
        if outline:
            ring = ndimage.binary_dilation(filled) & ~filled
            for j, i in zip(*np.nonzero(ring)):
                Y, X = y0 + j - 1, x0 + i - 1
                if 0 <= Y < H and 0 <= X < W:
                    grid[Y, X] = OUTLINE
        if claim:
            keep[area] = True
        return True

    # landmarks first, next to each spot
    for i, names in enumerate(LANDMARKS):
        x, y = P[i]
        for k, name in enumerate(names):
            for (ox, oy) in ((-14, -8), (8, -9), (-15, 3), (9, 2), (-6, -14), (3, 8), (-18, -3), (12, -4)):
                if stamp(name, int(x + ox + k * 3), int(y + oy)):
                    break
    # trees by biome, on a jittered grid
    for gy in range(2, H - 6, 5):
        for gx in range(2, W - 6, 5):
            x, y = gx + rng.integers(0, 4), gy + rng.integers(0, 4)
            if not land[y, x] or dl[y, x] < 2:
                continue
            kind = BIOMES[near[y, x]][3]
            if kind == 'none' or rng.random() > (0.85 if kind == 'pine' else 0.35):
                continue
            stamp(kind, x, y, outline=kind != 'reed', claim=False)
    return grid


def runs_svg(grid):
    colours = {}
    for y in range(H):
        x = 0
        while x < W:
            c = grid[y, x]
            end = x
            while end + 1 < W and grid[y, end + 1] == c:
                end += 1
            colours.setdefault(c, []).append(f'M{x} {y}h{end - x + 1}v1h{x - end - 1}z')
            x = end + 1
    body = ''.join(f'<path fill="{c}" d="{"".join(d)}"/>' for c, d in sorted(colours.items()))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W * 5}" height="{H * 5}" viewBox="0 0 {W} {H}" '
            f'shape-rendering="crispEdges" role="img" aria-label="A pixel map of the archipelago: twelve islands joined by a path, and the Quiet Archive">{body}</svg>\n')


def walk_rows(grid):
    """Where the avatar may walk in play mode: land, the path and the plank bridge. One string per row,
    run lengths alternating not-walkable and walkable, starting with not-walkable."""
    sea = {SEA_DEEP, SEA_MID, SEA_SHALLOW, FOAM}
    rows = []
    for y in range(H):
        runs, cur, n = [], False, 0
        for x in range(W):
            w = grid[y, x] not in sea
            if w == cur:
                n += 1
            else:
                runs.append(n); cur, n = w, 1
        runs.append(n)
        rows.append('.'.join(map(str, runs)))
    return rows


def main():
    grid = build()
    import json as _json
    walk = os.path.join(os.path.dirname(__file__), '..', '..', 'app', 'world-walk.ts')
    with open(walk, 'w') as fh:
        fh.write('// Generated by art/sculpt/worldmap.py: where play mode lets the avatar walk on public/world/map.svg.\n')
        fh.write(f'export const WALK = {{width: {W}, height: {H}, rows: {_json.dumps(walk_rows(grid))}}};\n')
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    svg = runs_svg(grid)
    with open(OUT, 'w') as fh:
        fh.write(svg)
    print('wrote', OUT, len(svg), 'bytes')
    if '--preview' in sys.argv:
        from PIL import Image
        img = Image.new('RGB', (W, H))
        px = img.load()
        for y in range(H):
            for x in range(W):
                h = grid[y, x].lstrip('#')
                px[x, y] = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
        img.resize((W * 5, H * 5), Image.NEAREST).save('/tmp/worldmap.png')


if __name__ == '__main__':
    main()
