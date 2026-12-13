import sys, colorsys
sys.path.insert(0, '.')
from PIL import Image
import chars

SKIN = {'sand': '#f4d2b0', 'peach': '#f3b994', 'honey': '#d99a64', 'bronze': '#b0703e', 'umber': '#7a4a2e'}
HAIR = {'black': '#2e2a3a', 'brown': '#7a4a2e', 'auburn': '#b0462a', 'blond': '#f0c860', 'grey': '#b8bcc8', 'teal': '#2fa89a'}
CLOTH = {'plum': '#8a4ab0', 'moss': '#4a9a5a', 'slate': '#4a6a9a', 'clay': '#c0603a', 'amber': '#e0a020'}
EYES = {'brown': '#6a3a1a', 'blue': '#2a5ad0', 'green': '#2a9a5a', 'violet': '#7a3ad0', 'amber': '#d08a10'}

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def dark(h, f=0.72):
    r, g, b = [x / 255 for x in rgb(h)]; hh, l, s = colorsys.rgb_to_hls(r, g, b)
    r, g, b = colorsys.hls_to_rgb(hh, l * f, min(1, s * 1.05)); return tuple(int(x * 255) for x in (r, g, b))

def palette(a):
    cloth = CLOTH[a['outfit']]
    pants = '#3a3a58' if a['outfit'] != 'slate' else '#2e2e40'
    hat = {'wizard': CLOTH['plum'] if a['outfit'] != 'plum' else CLOTH['slate'], 'goggles': '#7a5a3a', 'cap': '#d84a4a', 'beanie': '#3a8ad0'}.get(a['hat'], '#d84a4a')
    return {'o': (24, 22, 38), 'h': rgb(HAIR[a['hair_colour']]), 'H': dark(HAIR[a['hair_colour']]), 's': rgb(SKIN[a['skin']]), 'S': dark(SKIN[a['skin']], 0.82),
            'e': rgb(EYES[a['eyes']]) if False else (30, 26, 44), 'w': (255, 255, 255), 'c': rgb(cloth), 'C': dark(cloth), 'p': rgb(pants), 'P': dark(pants, 0.75),
            'b': (90, 58, 40), 'k': rgb(hat), 'K': dark(hat)}

def grid(a, d, f):
    rows = [list(r) for r in chars.FRAMES[d][f]]
    if a['hat'] in chars.HATS:
        for y, r in enumerate(chars.HATS[a['hat']][d]):
            for x, ch in enumerate(r):
                if ch != '.': rows[y][x] = ch
    return rows

def draw(a, scale=6):
    im = Image.new('RGBA', (16 * 7 + 8 * 6, 20), (0, 0, 0, 0))
    big = Image.new('RGBA', (16 * 9 + 40, 24 * 1), (226, 240, 214, 255))
    pal = palette(a); x0 = 0
    for d in ('down', 'up', 'left'):
        for f in range(3):
            g = grid(a, d, f)
            for y, r in enumerate(g):
                for x, ch in enumerate(r):
                    if ch != '.': big.putpixel((x0 + x, 2 + y), pal[ch] + (255,))
            x0 += 18
    return big.resize((big.width * scale, big.height * scale), Image.NEAREST)

if __name__ == '__main__':
    looks = [
        {'skin': 'bronze', 'hair': 'bun', 'hair_colour': 'teal', 'outfit': 'slate', 'hat': 'goggles', 'eyes': 'violet'},
        {'skin': 'peach', 'hair': 'short', 'hair_colour': 'brown', 'outfit': 'plum', 'hat': 'none', 'eyes': 'brown'},
        {'skin': 'umber', 'hair': 'bun', 'hair_colour': 'auburn', 'outfit': 'clay', 'hat': 'cap', 'eyes': 'amber'},
        {'skin': 'sand', 'hair': 'long', 'hair_colour': 'grey', 'outfit': 'moss', 'hat': 'wizard', 'eyes': 'green'},
    ]
    ims = [draw(a) for a in looks]
    out = Image.new('RGBA', (ims[0].width, sum(i.height for i in ims)))
    y = 0
    for i in ims: out.paste(i, (0, y)); y += i.height
    out.save('/tmp/ow.png')
