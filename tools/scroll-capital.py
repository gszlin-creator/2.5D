# The scroll's capital L. Pirata One's own reads as a C at a glance ("Pot Cid"), so this one, drawn for the game, has a
# square foot. It lives in a font of its own that holds nothing else. pip install fonttools brotli; run from the repo's root.
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

def draw(p):
    p.moveTo((110, 769)); p.lineTo((172, 700)); p.lineTo((172, 108)); p.lineTo((262, 108)); p.qCurveTo((300, 108), (316, 140)); p.lineTo((346, 214)); p.lineTo((374, 202))
    p.lineTo((352, 44)); p.qCurveTo((346, 0), (304, 0)); p.lineTo((40, 0)); p.lineTo((-6, 30)); p.lineTo((-6, 48)); p.qCurveTo((50, 56), (50, 110)); p.lineTo((50, 621)); p.qCurveTo((50, 682), (9, 690)); p.lineTo((9, 712)); p.closePath()

fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(['.notdef', 'L']); fb.setupCharacterMap({0x4C: 'L'})
blank, l = TTGlyphPen(None), TTGlyphPen(None); draw(l)
fb.setupGlyf({'.notdef': blank.glyph(), 'L': l.glyph()}); fb.setupHorizontalMetrics({'.notdef': (300, 0), 'L': (380, -6)})
fb.setupHorizontalHeader(ascent=1006, descent=-279); fb.setupNameTable({'familyName': 'Scroll Capital', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=1006, sTypoDescender=-279, usWinAscent=1006, usWinDescent=279); fb.setupPost()
fb.font.flavor = 'woff2'; fb.save('src/ui/scroll-capital.woff2')
