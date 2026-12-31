# Underdeep Poster: the interface's big lettering. Grenze Gotisch (Omnibus-Type, SIL Open Font License), a gothic letter whose capitals are
# split by an engraved line, squeezed tall and narrow like old playbills and then cut into square dots at four sizes, each on its own grid.
# Its H, K, L, N, X and Y are hard to tell apart at a glance, so those come from its plain sister Grenze, with the line engraved here.
# pip install fonttools brotli pillow; npm pack @fontsource/grenze-gotisch @fontsource/grenze and unpack them; python3 tools/poster.py <gotisch>/files <grenze>/files
import io, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

UPPER, REST = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', "abcdefghijklmnopqrstuvwxyz0123456789.,:;!?'’-+&%"
# file, name, dots in a capital, dots in an em, weight, squeeze, how dark a dot must be, letters
CUTS = [('s', 'Small', 16, 20, 700, 0.86, 118, UPPER + REST), ('m', 'Middle', 24, 40, 800, 0.76, 118, UPPER + REST), ('l', 'Large', 38, 40, 800, 0.72, 118, UPPER + REST), ('x', 'Huge', 58, 40, 800, 0.7, 118, UPPER)]
PLAIN = 'HKLNXY'
FINE = 8  # drawn this much larger first, then averaged down

def load(path, cap):
    f = TTFont(path); f.flavor = None; raw = io.BytesIO(); f.save(raw); raw.seek(0)
    return ImageFont.truetype(raw, round(cap * FINE * f['head'].unitsPerEm / f['OS/2'].sCapHeight))

def engrave(at, cols, cap, dark):
    """A line cut down the first upright, as the gothic capitals have."""
    base, mid = cap * 2, round(cap * 1.4); x = next(x for x in range(cols) if at[x, mid] > dark); w = 0
    while at[x + w, mid] > dark: w += 1
    if w < 4: return
    t = max(1, round(cap / 26)); c = x + w - t - max(1, round(w * 0.24))
    for y in range(round(base - cap * 0.86), round(base - cap * 0.12)):
        for i in range(t): at[c + i, y] = 0

for file, style, cap, em, weight, squeeze, dark, letters in CUTS:
    gothic, plain = load(f'{sys.argv[1]}/grenze-gotisch-latin-{weight}-normal.woff2', cap), load(f'{sys.argv[2]}/grenze-latin-{weight}-normal.woff2', cap)
    px, down = 1000 // em, cap  # an em is `em` dots, so font-size is em times the size of a dot
    glyphs, wide = {'.notdef': TTGlyphPen(None).glyph(), 'space': TTGlyphPen(None).glyph()}, {'.notdef': (400, 0), 'space': (round(cap * 0.24) * px, 0)}
    for c in letters:
        font = plain if c in PLAIN else gothic; w = font.getlength(c); W = max(1, round(w * squeeze / FINE)); pad = 6
        im = Image.new('L', (int(w) + pad * 2 * FINE, cap * 3 * FINE)); ImageDraw.Draw(im).text((pad * FINE, cap * 2 * FINE), c, 255, font, anchor='ls')
        cols = round(im.width * squeeze / FINE); im = im.resize((cols, cap * 3), Image.BOX); at = im.load(); left = round(pad * squeeze)
        if c in 'HKLN': engrave(at, cols, cap, dark)
        pen = TTGlyphPen(None); xs = []
        for y in range(cap * 3):
            x = 0
            while x < cols:
                if at[x, y] <= dark: x += 1; continue
                a = x
                while x < cols and at[x, y] > dark: x += 1
                xs.append(a - left); lo, hi = (cap * 2 - y - 1) * px, (cap * 2 - y) * px
                pen.moveTo(((a - left) * px, lo)); pen.lineTo(((a - left) * px, hi)); pen.lineTo(((x - left) * px, hi)); pen.lineTo(((x - left) * px, lo)); pen.closePath()
        n = f'uni{ord(c):04X}'; glyphs[n] = pen.glyph(); wide[n] = (W * px, min(xs) * px)
    fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap({32: 'space', **{ord(c): f'uni{ord(c):04X}' for c in letters}})
    fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(wide); fb.setupHorizontalHeader(ascent=900, descent=-300)
    fb.setupNameTable({'familyName': f'Underdeep Poster {style}', 'styleName': 'Regular', 'licenseDescription': 'SIL Open Font License 1.1. Made from Grenze Gotisch, copyright the Grenze Gotisch Project Authors.'}); fb.setupOS2(sTypoAscender=900, sTypoDescender=-300, usWinAscent=1800, usWinDescent=600); fb.setupPost()
    fb.font.flavor = 'woff2'; fb.save(f'src/ui/look/poster-{file}.woff2')
