"""Pixel sculptor: builds Bytebound sprites from shapes, with lighting, coloured outlines and faces.

Why: hand-placed grids gave every character the same flat face and flat fill. Here a character is a short
script of shapes (ellipses, blobs, tapered strokes, polygons) on a pixel canvas. The sculptor lights each
shape as a rounded form (light from the top left), picks 4 tones from a hue-shifted ramp (shadows lean
violet, highlights lean warm), darkens where one part sits on another, and draws a coloured outline that
is lighter on the lit side ("selective outline"). Faces are drawn pixel by pixel from a small set of eye
and mouth styles, so each character can look cute, cool, sleepy or fierce.

The output is the same `art/sprites/<id>.txt` format the builder reads (art/build-sprites.mjs), with the
sprite's own colours on `colour:` lines, so a drawing can still be touched up by hand afterwards.

Run from frontend/:  python3 art/sculpt/cast.py            (writes the grids, then run the builder)
                     python3 art/sculpt/cast.py --preview  (also writes /tmp/sculpt/*.png sheets)
"""
from __future__ import annotations

import colorsys
import math
from dataclasses import dataclass, field

import numpy as np
from scipy import ndimage

LIGHT = np.array([-0.55, -0.70, 0.62])
LIGHT = LIGHT / np.linalg.norm(LIGHT)

# Characters for sprite-local colours. '.' is empty and '_' means "keep" in frame2 rows.
CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=?@^~!<>:;'


def hex_to_rgb(h: str) -> tuple[float, float, float]:
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def rgb_to_hex(c) -> str:
    return '#' + ''.join(f'{max(0, min(255, round(v * 255))):02x}' for v in c)


def shift(base: str, dl: float, ds: float = 0.0, dh_toward: float | None = None, amount: float = 0.0) -> str:
    """Moves a colour's lightness and saturation, and turns its hue part of the way toward another hue."""
    r, g, b = hex_to_rgb(base)
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if dh_toward is not None and s > 0.04:
        target = dh_toward / 360
        d = ((target - h + 0.5) % 1.0) - 0.5
        h = (h + d * amount) % 1.0
    l = min(0.97, max(0.03, l + dl))
    s = min(1.0, max(0.0, s + ds))
    return rgb_to_hex(colorsys.hls_to_rgb(h, l, s))


def ramp(base: str, spread: float = 1.0) -> list[str]:
    """Five tones, dark to light, around a mid colour: 0 deep shadow, 1 shadow, 2 base, 3 lit, 4 shine.
    Shadows turn toward violet-blue, light toward warm yellow."""
    return [
        shift(base, -0.30 * spread, +0.08, 255, 0.28),
        shift(base, -0.15 * spread, +0.06, 255, 0.14),
        base,
        shift(base, +0.12 * spread, +0.02, 55, 0.10),
        shift(base, +0.24 * spread, -0.05, 55, 0.18),
    ]


def outline_of(base: str) -> str:
    return shift(base, -0.42, +0.10, 260, 0.45)


@dataclass
class Material:
    tones: list[str]
    outline: str
    flat: bool = False     # no lighting: one tone (tone index `flat_tone`)
    flat_tone: int = 2
    glow: bool = False      # emissive: no outline darkening, tone by distance from the core


def mat(base: str, spread: float = 1.0, **kw) -> Material:
    return Material(ramp(base, spread), outline_of(base), **kw)


INK = '#1d1830'
WHITE = '#fffaf0'


@dataclass
class Part:
    pid: int
    material: str
    z: int
    line: bool = True       # draw a contact line where it sits over another part


class Canvas:
    def __init__(self, size: int, materials: dict[str, Material]):
        self.size = size
        self.materials = dict(materials)
        self.materials.setdefault('ink', Material([INK] * 5, INK, flat=True))
        self.materials.setdefault('white', Material([WHITE] * 5, INK, flat=True))
        self.part = np.full((size, size), -1, dtype=int)
        self.tone = np.zeros((size, size), dtype=int)
        self.mat = np.full((size, size), '', dtype=object)
        self.fixed = np.full((size, size), '', dtype=object)   # explicit colours (faces, sparkles)
        self.noline = np.zeros((size, size), dtype=bool)
        self.loose = np.zeros((size, size), dtype=bool)   # pixels set in empty space: no outline around them
        self.parts: list[Part] = []
        self.z = 0
        yy, xx = np.mgrid[0:size, 0:size]
        self.xx = xx + 0.5
        self.yy = yy + 0.5
        # A scale about an anchor, for evolved looks drawn from their first look (companions.py evolve()).
        self.s, self.ax, self.ay = 1.0, 0.0, 0.0

    def T(self, x, y):
        return self.ax + (x - self.ax) * self.s, self.ay + (y - self.ay) * self.s

    def identity(self):
        """Context: draw in pixel coordinates for a moment (faces keep their pixel size when scaled)."""
        c = self

        class _Id:
            def __enter__(self_):
                self_.saved = (c.s, c.ax, c.ay)
                c.s, c.ax, c.ay = 1.0, 0.0, 0.0

            def __exit__(self_, *a):
                c.s, c.ax, c.ay = self_.saved
        return _Id()

    # ---------- shape masks (pixel centres) ----------
    def ellipse_mask(self, cx, cy, rx, ry, rot=0.0):
        cx, cy = self.T(cx, cy)
        rx, ry = rx * self.s, ry * self.s
        x, y = self.xx - cx, self.yy - cy
        if rot:
            c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            x, y = x * c + y * s, -x * s + y * c
        return (x / rx) ** 2 + (y / ry) ** 2 <= 1.0

    def poly_mask(self, pts):
        from matplotlib.path import Path
        p = Path([self.T(x, y) for x, y in pts])
        inside = p.contains_points(np.stack([self.xx.ravel(), self.yy.ravel()], axis=1))
        return inside.reshape(self.size, self.size)

    def stroke_mask(self, pts, r0, r1=None, samples=80):
        """A tapered stroke along a quadratic or cubic Bezier (3 or 4 points), radius r0 -> r1."""
        r1 = r0 if r1 is None else r1
        pts = np.array([self.T(x, y) for x, y in pts], dtype=float)
        r0, r1 = r0 * self.s, r1 * self.s
        m = np.zeros((self.size, self.size), dtype=bool)
        for i in range(samples + 1):
            t = i / samples
            if len(pts) == 2:
                p = pts[0] * (1 - t) + pts[1] * t
            elif len(pts) == 3:
                p = (1 - t) ** 2 * pts[0] + 2 * (1 - t) * t * pts[1] + t ** 2 * pts[2]
            else:
                p = (1 - t) ** 3 * pts[0] + 3 * (1 - t) ** 2 * t * pts[1] + 3 * (1 - t) * t ** 2 * pts[2] + t ** 3 * pts[3]
            r = r0 + (r1 - r0) * t
            m |= (self.xx - p[0]) ** 2 + (self.yy - p[1]) ** 2 <= r * r
        return m

    # ---------- painting ----------
    def _normals_from_mask(self, mask, bulge=1.0):
        d = ndimage.distance_transform_edt(np.pad(mask, 1))[1:-1, 1:-1]
        mx = d.max() if d.max() > 0 else 1
        h = np.sqrt(np.clip(d / mx, 0, 1)) * mx * bulge
        h = ndimage.gaussian_filter(h, 0.8)
        gy, gx = np.gradient(h)
        nz = np.ones_like(h)
        n = np.stack([-gx, -gy, nz], axis=-1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        return n

    def _normals_ellipse(self, cx, cy, rx, ry, rot=0.0):
        cx, cy = self.T(cx, cy)
        rx, ry = rx * self.s, ry * self.s
        x, y = (self.xx - cx), (self.yy - cy)
        if rot:
            c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            x, y = x * c + y * s, -x * s + y * c
        nx, ny = x / rx, y / ry
        if rot:
            c, s = math.cos(math.radians(-rot)), math.sin(math.radians(-rot))
            nx, ny = nx * c + ny * s, -nx * s + ny * c
        nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0.0, 1.0)) + 0.15
        n = np.stack([nx, ny, nz], axis=-1)
        return n / np.linalg.norm(n, axis=-1, keepdims=True)

    def paint(self, mask, material, normals=None, line=True, tone_bias=0.0, tones=None, z=None):
        """Lays a lit shape over what is there. tone_bias shifts it lighter (+) or darker (-)."""
        m = self.materials[material]
        pid = len(self.parts)
        self.parts.append(Part(pid, material, self.z if z is None else z, line))
        self.z += 1
        if normals is None:
            normals = self._normals_from_mask(mask)
        lit = (normals @ LIGHT)
        # ambient + diffuse, then thresholds into tones 0..3 (4 = shine, placed by highlight()).
        v = lit + tone_bias
        t = np.select([v < -0.05, v < 0.42, v < 0.80], [0, 1, 2], 3)
        if m.flat:
            t = np.full_like(t, m.flat_tone)
        if tones is not None:
            t = np.clip(t, tones[0], tones[1])
        self.part[mask] = pid
        self.loose[mask] = False
        self.tone[mask] = t[mask]
        self.mat[mask] = material
        self.fixed[mask] = ''
        self.noline[mask] = not line
        return mask

    def ellipse(self, material, cx, cy, rx, ry, rot=0.0, **kw):
        mask = self.ellipse_mask(cx, cy, rx, ry, rot)
        return self.paint(mask, material, normals=self._normals_ellipse(cx, cy, rx, ry, rot), **kw)

    def blob(self, material, mask, bulge=1.0, **kw):
        return self.paint(mask, material, normals=self._normals_from_mask(mask, bulge), **kw)

    def poly(self, material, pts, bulge=1.0, **kw):
        return self.blob(material, self.poly_mask(pts), bulge, **kw)

    def stroke(self, material, pts, r0, r1=None, bulge=1.0, **kw):
        return self.blob(material, self.stroke_mask(pts, r0, r1), bulge, **kw)

    def decal(self, material, mask, keep_tone=True, tone=None):
        """Recolours pixels already painted (spots, stripes, a belly), keeping their light."""
        where = mask & (self.part >= 0)
        self.mat[where] = material
        if tone is not None:
            self.tone[where] = tone
        self.fixed[where] = ''
        return where

    def erase(self, mask):
        self.part[mask] = -1
        self.mat[mask] = ''
        self.fixed[mask] = ''

    def px(self, x, y, colour):
        """One exact pixel (faces, sparkles). colour: '#hex' or 'material:tone'."""
        if self.s != 1.0:
            X, Y = self.T(x + 0.5, y + 0.5)
            x, y = int(math.floor(X)), int(math.floor(Y))
        if 0 <= x < self.size and 0 <= y < self.size:
            if self.part[y, x] < 0:
                pid = len(self.parts)
                self.parts.append(Part(pid, 'ink', self.z, False))
                self.z += 1
                self.part[y, x] = pid
                self.mat[y, x] = 'ink'
                self.loose[y, x] = True
            self.fixed[y, x] = self._resolve(colour)
            self.noline[y, x] = True

    def pixels(self, x0, y0, rows: list[str], key: dict[str, str]):
        if self.s != 1.0:   # the pattern keeps its pixel size; only where it sits moves
            X, Y = self.T(x0 + 0.5, y0 + 0.5)
            with self.identity():
                return self.pixels(int(math.floor(X)), int(math.floor(Y)), rows, key)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in key:
                    self.px(x0 + i, y0 + j, key[ch])

    def _resolve(self, colour):
        if colour.startswith('#'):
            return colour
        name, tone = colour.split(':')
        return self.materials[name].tones[int(tone)]

    def shine(self, x, y, material):
        self.px(x, y, f'{material}:4')

    def rim(self, mask, material, side='left'):
        """A thin band of the lightest tone along one edge of a shape (lit rim)."""
        er = ndimage.binary_erosion(mask)
        edge = mask & ~er
        if side == 'left':
            sel = edge & ~np.roll(mask, 1, axis=1)
        elif side == 'top':
            sel = edge & ~np.roll(mask, 1, axis=0)
        else:
            sel = edge
        sel &= self.mat == material
        self.tone[sel] = np.maximum(self.tone[sel], 3)

    # ---------- render ----------
    def render(self, outline=True, contact=True, shadow=True) -> list[list[str | None]]:
        n = self.size
        out: list[list[str | None]] = [[None] * n for _ in range(n)]
        filled = self.part >= 0
        z = np.full((n, n), -1)
        for p in self.parts:
            z[self.part == p.pid] = p.z
        for y in range(n):
            for x in range(n):
                if not filled[y, x]:
                    continue
                if self.fixed[y, x]:
                    out[y][x] = self.fixed[y, x]
                    continue
                m = self.materials[self.mat[y, x]]
                t = int(self.tone[y, x])
                # Contact shade: a pixel just below/right of a part that sits on top of it darkens.
                if contact and not m.glow:
                    for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                        xx, yy = x + dx, y + dy
                        if 0 <= xx < n and 0 <= yy < n and filled[yy, xx] and z[yy, xx] > z[y, x] \
                                and self.mat[yy, xx] != self.mat[y, x] and not self.noline[yy, xx] \
                                and self.parts[self.part[yy, xx]].line:
                            t = 0 if dy == -1 or dx == -1 else min(t, 1)
                            break
                out[y][x] = m.tones[max(0, min(4, t))]
        if outline:
            solid = filled & ~self.loose
            ring = ndimage.binary_dilation(solid, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])) & ~filled
            for y, x in zip(*np.nonzero(ring)):
                # The neighbour's material decides the colour; the lit side (top/left) is softer.
                best = None
                for dx, dy in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < n and 0 <= yy < n and solid[yy, xx]:
                        best = (xx, yy, dx, dy)
                        break
                xx, yy, dx, dy = best
                mname = self.mat[yy, xx]
                mm = self.materials[mname]
                lit_side = dx == 1 or dy == 1   # the ring pixel is left of / above the shape
                if mm.glow:
                    out[y][x] = mm.tones[1]
                elif lit_side and mname not in ('ink', 'white'):
                    out[y][x] = shift(mm.outline, +0.10, 0, None) if mm.outline.startswith('#') else mm.outline[:-1] + 'l'
                else:
                    out[y][x] = mm.outline
        if shadow:
            ys, xs = np.nonzero(filled)
            if len(ys):
                bottom = ys.max() + 2
                if bottom < n:
                    cx = (xs.min() + xs.max()) / 2
                    w = (xs.max() - xs.min()) * 0.36
                    for x in range(n):
                        if abs(x + 0.5 - cx) < w and out[bottom][x] is None:
                            out[bottom][x] = 'SHADOW'
        return out


@dataclass
class Sprite:
    id: str
    name: str
    label: str
    out: str
    faces: str
    size: int
    draw: object                         # draw(canvas, frame) -> None
    materials: dict[str, Material] = field(default_factory=dict)
    shadow: bool = True
    loose: str = ''

    def frames(self):
        f = []
        for frame in (0, 1):
            c = Canvas(self.size, self.materials)
            self.draw(c, frame)
            f.append(c.render(shadow=self.shadow))
        return f


def to_grid(sprite: Sprite) -> str:
    """The sprite as an art/sprites/*.txt file with its own colours."""
    a, b = sprite.frames()
    colours: dict[str, str] = {}
    shadow_used = False

    def ch(c):
        nonlocal shadow_used
        if c is None:
            return '.'
        if c == 'SHADOW':
            shadow_used = True
            return '.'
        if c not in colours:
            colours[c] = CHARS[len(colours)]
        return colours[c]

    rows_a = [''.join(ch(c) for c in row) for row in a]
    rows_b = [''.join(ch(c) for c in row) for row in b]
    lines = [f'id: {sprite.id}', f'name: {sprite.name}', f'label: {sprite.label}', f'out: {sprite.out}',
             f'faces: {sprite.faces}', 'outline: none']
    if not sprite.shadow:
        lines.append('shadow: none')
    for hexc, c in colours.items():
        lines.append(f'colour: {c} {hexc}')
    lines.append('grid:')
    lines += rows_a
    diff = [(i, rb) for i, (ra, rb) in enumerate(zip(rows_a, rows_b)) if ra != rb]
    if diff:
        lines.append('frame2:')
        for i, rb in diff:
            ra = rows_a[i]
            lines.append(f'{i:02d}|' + ''.join('_' if x == y else y for x, y in zip(ra, rb)))
    return '\n'.join(lines) + '\n'


def to_png(sprite: Sprite, path: str, scale: int = 6, frame: int = 0, bg=(232, 226, 208)):
    from PIL import Image
    f = sprite.frames()[frame]
    n = sprite.size
    img = Image.new('RGB', (n * scale, n * scale), bg)
    px = img.load()
    for y in range(n):
        for x in range(n):
            c = f[y][x]
            if c is None:
                continue
            if c == 'SHADOW':
                col = tuple(int(v * 0.8) for v in bg)
            else:
                col = tuple(round(v * 255) for v in hex_to_rgb(c))
            for j in range(scale):
                for i in range(scale):
                    px[x * scale + i, y * scale + j] = col
    img.save(path)
    return img


# ---------- faces ----------
def eye(c: Canvas, x: int, y: int, style='round', iris='#2a2350', facing=1, size=4, lid=None):
    """An eye whose top-left pixel is (x, y). facing 1 looks right, -1 left. Styles:
    round (cute, big), fierce (flat angled lid), sleepy (half lid), happy (closed arc), shut (blink),
    determined (round with a slanted brow above), star (sparkly)."""
    W = WHITE
    ir = iris
    ird = shift(iris, -0.18, 0.05, 260, 0.3)
    hi = WHITE
    lid = lid or INK
    if style in ('happy', 'shut'):
        if style == 'happy':
            pat = ['.##.', '#..#'] if size >= 4 else ['.#.', '#.#']
        else:
            pat = ['####'] if size >= 4 else ['###']
        c.pixels(x, y + 1, pat, {'#': lid})
        return
    if size == 3:
        rows = ['###', '#ab', '#bb'] if facing > 0 else ['###', 'ba#', 'bb#']
        rows = ['ww.', 'wab', 'wbb'] if False else rows
        key = {'#': lid, 'a': hi, 'b': ir}
        pat = ['dbb', 'bab', 'bbb'] if facing > 0 else ['bbd', 'bab', 'bbb']
        c.pixels(x, y, ['aib', 'iii', 'iii'] if facing > 0 else ['bia', 'iii', 'iii'], {'a': hi, 'i': ir, 'b': ir})
        c.px(x + (0 if facing > 0 else 2), y, hi)
        return
    # 4 wide x 5 tall big eye: dark rim, iris, two catch-lights.
    if facing > 0:
        base = ['.##.',
                '#ah#',
                '#iii',
                '#ib#',
                '.##.']
    else:
        base = ['.##.',
                '#ha#',
                'iii#',
                '#bi#',
                '.##.']
    key = {'#': lid, 'a': hi, 'h': ir, 'i': ir, 'b': hi}
    c.pixels(x, y, base, key)
    # pupil darkening
    c.px(x + (2 if facing > 0 else 1), y + 2, ird)
    c.px(x + (2 if facing > 0 else 1), y + 3, ird)
    if style == 'fierce':
        # a flat lid slanting down toward the nose
        if facing > 0:
            c.pixels(x, y, ['####', '##..'], {'#': lid})
        else:
            c.pixels(x, y, ['####', '..##'], {'#': lid})
    elif style == 'sleepy':
        c.pixels(x, y, ['####', '####'], {'#': lid})
    elif style == 'determined':
        if facing > 0:
            c.pixels(x - 1, y - 2, ['##...', '..###'], {'#': lid})
        else:
            c.pixels(x, y - 2, ['...##', '###..'], {'#': lid})
    elif style == 'star':
        c.px(x + (1 if facing > 0 else 2), y + 1, '#fff6b0')


def big_eye(c: Canvas, cx: float, cy: float, rx: float = 3.0, ry: float = 4.0, iris='#2d3f8f', style='round',
            facing=1, lid=INK, lash=False, glint='#ffffff'):
    """A big anime-style eye centred at (cx, cy): dark rim, iris that brightens toward the bottom, a pupil,
    a big catch-light toward the light (top left) and a small one opposite.
    style: round | fierce (lid cut on a slant, inner corner low) | sleepy (half lid) | wide (no lid cut)
           | happy (closed arc) | shut (blink line) | wink."""
    if c.s != 1.0:
        X, Y = c.T(cx, cy)
        with c.identity():
            return big_eye(c, X, Y, rx * 1.0, ry * 1.0, iris, style, facing, lid, lash, glint)
    n = c.size
    yy, xx = np.mgrid[0:n, 0:n] + 0.5
    if style in ('happy', 'shut', 'wink'):
        x0, x1 = int(round(cx - rx)), int(round(cx + rx))
        for x in range(x0, x1):
            t = (x + 0.5 - cx) / rx
            if style == 'shut':
                c.px(x, int(round(cy + 0.5)), lid)
            else:
                y = cy + 1 - (1 - t * t) * (ry * 0.55)
                c.px(x, int(round(y)), lid)
        return
    outer = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0
    inner = ((xx - cx) / (rx - 0.9)) ** 2 + ((yy - cy) / (ry - 0.9)) ** 2 <= 1.0
    if style == 'fierce':
        # a lid line falling toward the nose: everything above it is cut away
        k = 0.55 * facing
        cut = (yy - (cy - ry * 0.25)) < -(xx - cx) * k
        outer &= ~cut
        inner &= ~ndimage.binary_dilation(cut)
    if style == 'sleepy':
        cut = yy < cy - ry * 0.05
        outer &= ~cut
        inner &= ~ndimage.binary_dilation(cut)
    light = shift(iris, +0.22, -0.05, 55, 0.15)
    dark = shift(iris, -0.20, +0.05, 260, 0.25)
    for y, x in zip(*np.nonzero(outer)):
        c.px(x, y, lid)
    top = cy - ry
    for y, x in zip(*np.nonzero(inner)):
        f = (y + 0.5 - top) / (2 * ry)
        col = dark if f < 0.45 else (iris if f < 0.72 else light)
        c.px(x, y, col)
    # pupil: a dark core a little toward where it looks
    pcx = cx + 0.6 * facing
    pr = max(1.0, rx * 0.42)
    pupil = ((xx - pcx) / pr) ** 2 + ((yy - cy - 0.3) / (pr * 1.25)) ** 2 <= 1.0
    for y, x in zip(*np.nonzero(pupil & inner)):
        c.px(x, y, INK)
    # catch-lights: big one top-left of the iris, small one lower right
    ins = list(zip(*np.nonzero(inner)))
    if ins:
        gx = int(math.floor(cx - rx * 0.45))
        gy = int(math.floor(cy - ry * 0.45))
        if style == 'fierce' or style == 'sleepy':
            gy += 1
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)) if rx >= 3 else ((0, 0),):
            if inner[gy + dy, gx + dx]:
                c.px(gx + dx, gy + dy, glint)
        sx, sy = int(math.floor(cx + rx * 0.35)), int(math.floor(cy + ry * 0.45))
        if inner[sy, sx]:
            c.px(sx, sy, glint)
    if lash:
        ex = int(round(cx + rx * facing)) - (0 if facing > 0 else 1)
        c.px(ex, int(round(cy - ry * 0.4)), lid)
        c.px(ex + facing, int(round(cy - ry * 0.6)), lid)


def brow(c: Canvas, x, y, length=3, slope=1, colour=INK):
    for i in range(length):
        c.px(x + i, y + (i * slope) // 2, colour)


def blush(c: Canvas, x, y, colour='#ff8fae', w=2):
    if c.s != 1.0:
        X, Y = c.T(x + 0.5, y + 0.5)
        with c.identity():
            return blush(c, int(X), int(Y), colour, w)
    for i in range(w):
        c.px(x + i, y, colour)


def mouth(c: Canvas, x, y, style='smile', colour=INK, inside='#d2445f'):
    pats = {
        'smile': (['#..#', '.##.'], {}),
        'small': (['#.#', '.#.'], {}),
        'cat': (['#.#.#', '.#.#.'], {}),
        'open': (['####', '#rr#', '.##.'], {'r': inside}),
        'grin': (['#####', '#ffr#', '.###.'], {'r': inside, 'f': WHITE}),
        'fang': (['####', '.f..'], {'f': WHITE}),
        'smirk': (['...#', '###.'], {}),
        'o': (['.#.', '#r#', '.#.'], {'r': inside}),
        'flat': (['###'], {}),
    }
    rows, extra = pats[style]
    c.pixels(x, y, rows, {'#': colour, **extra})


def sparkle(c: Canvas, x, y, colour='#fff3a8', big=False):
    c.px(x, y, colour)
    if big:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            c.px(x + dx, y + dy, shift(colour, -0.08))


def mirror_x(c: Canvas):
    """Flips everything painted so far (to face the other way)."""
    for arr in (c.part, c.tone, c.mat, c.fixed, c.noline):
        arr[:] = arr[:, ::-1]
