"""Cuts "Underdeep Blackletter", the script on a skill's scroll: the fat small letters of UnifrakturCook with the
flourished capitals of Manufacturing Consent, and its k, since a blackletter k reads as an f. The T is UnifrakturCook's,
because the other reads as a C. Both are under the OFL 1.1.
  npm pack @fontsource/unifrakturcook @fontsource/manufacturing-consent, then
  python3 tools/blackletter.py unifrakturcook-latin-700-normal.woff2 manufacturing-consent-latin-400-normal.woff2 src/ui/blackletter.woff2
"""
import string, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

EM = 1000
small, big = TTFont(sys.argv[1]), TTFont(sys.argv[2])


def height(f, c):
    s = f.getGlyphSet(); p = BoundsPen(s); s[f.getBestCmap()[ord(c)]].draw(p); return p.bounds[3]


k_small = EM / small['head'].unitsPerEm
# The k's stem as tall as the b's, and the capitals a touch taller than that.
k_big = height(small, 'b') * k_small / height(big, 'k')
glyphs, widths, cmap = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (500, 0)}, {}
for c in string.ascii_letters + " '’-!":
    f, k = (big, k_big * (1.06 if c != 'k' else 1)) if c in string.ascii_uppercase.replace('T', '') + 'k' else (small, k_small * (1.06 if c == 'T' else 1))
    src = f.getBestCmap().get(ord(c))
    if not src: continue
    name, pen, s = f'u{ord(c):04X}', TTGlyphPen(None), f.getGlyphSet()
    s[src].draw(TransformPen(Cu2QuPen(pen, 0.5, reverse_direction='CFF ' in f), (k, 0, 0, k, 0, 0)))
    glyphs[name] = pen.glyph(); cmap[ord(c)] = name; widths[name] = (round(s[src].width * k), 0)

fb = FontBuilder(EM, isTTF=True)
fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (w, getattr(fb.font['glyf'][n], 'xMin', 0) or 0) for n, (w, _) in widths.items()})
fb.setupHorizontalHeader(ascent=800, descent=-250)
fb.setupNameTable({'familyName': 'Underdeep Blackletter', 'styleName': 'Regular',
    'copyright': 'Small letters (c) 2010 j. mach wust, (c) 2009 Peter Wiegel. Capitals and k (c) 2019 The Manufacturing Consent Project Authors.',
    'licenseDescription': 'SIL Open Font License, Version 1.1. https://openfontlicense.org'})
fb.setupOS2(sTypoAscender=800, sTypoDescender=-250, usWinAscent=900, usWinDescent=300); fb.setupPost()
fb.font.flavor = 'woff2'; fb.save(sys.argv[3])
