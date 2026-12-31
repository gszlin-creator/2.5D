"""The music of Underdeep. One tune, the Merchant's, runs through all of it: up a fifth, a step past where it should stop, and
back down with one sly half step on the way. On the road it is an overture, at work a bossa nova, and against a boss a fight.

A note is (beat, length in beats, pitch, loudness 0..1[, shape]). A bar is four beats."""
import sys
import numpy as np
from players import midi

QUAL = {'m9': (0, 3, 7, 10, 14), 'maj9': (0, 4, 7, 11, 14), '13': (0, 4, 7, 10, 14, 21), '9': (0, 4, 7, 10, 14), '7b9': (0, 4, 7, 10, 13), 'm7b5': (0, 3, 6, 10), 'm69': (0, 3, 7, 9, 14),
        '69': (0, 4, 7, 9, 14), '13s': (0, 5, 7, 10, 14, 21), '7alt': (0, 4, 8, 10, 13, 15), 'm': (0, 3, 7), '': (0, 4, 7), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10)}
# what says most about a chord when the bass already has the root
HEART = {'m9': (3, 10, 14, 7), 'maj9': (4, 11, 14, 7), '13': (4, 10, 21, 14), '9': (4, 10, 14, 7), '7b9': (4, 10, 13, 7), 'm7b5': (3, 10, 6, 0), 'm69': (3, 9, 14, 7), '69': (4, 9, 14, 7),
         '13s': (5, 10, 14, 21), '7alt': (4, 10, 15, 8), 'm': (3, 7, 0, 7), '': (4, 7, 0, 7), 'maj7': (4, 11, 7, 0), 'm7': (3, 10, 7, 0)}


def chord(c):
    """'Bbmaj9' or 'C9/Bb' to root, bass and quality."""
    c, _, low = c.partition('/'); r = c[:2] if c[1:2] in ('b', '#') else c[:1]; q = c[len(r):]
    return midi(r + '0') % 12, midi((low or r) + '0') % 12, q


def lay(cs):
    """Chords, one to a bar; 'A B' shares a bar. Gives [(beat, length, root, bass, quality)]."""
    out = []
    for i, c in enumerate(cs):
        two = c.split(); out += [(i * 4 + k * 4 / len(two), 4 / len(two), *chord(x)) for k, x in enumerate(two)]
    return out


def voices(cs, low, high, n=4, first=None, heart=True):
    """Hold the same notes where possible and move the rest as little as possible."""
    was, out = first, []
    for at, d, root, _, q in cs:
        pcs = [(root + s) % 12 for s in (HEART if heart else QUAL)[q]][:n]; best = None
        from itertools import product
        for combo in product(*[[p for p in range(low, high + 1) if p % 12 == pc] for pc in pcs]):
            v = sorted(combo); gaps = [b - a for a, b in zip(v, v[1:])]
            if len(set(v)) < n or min(gaps or [9]) < 1 or max(gaps or [0]) > 11 or sum(g == 1 for g in gaps) > 1: continue
            cost = sum(abs(a - b) for a, b in zip(v, was)) if was else abs(np.mean(v) - (low + high) / 2) * 2
            cost += (v[1] - v[0] < 3) * 3 * (v[0] < 55) + (v[-1] - v[-2] == 1) * 4
            if best is None or cost < best[0]: best = (cost, v)
        was = best[1]; out.append((at, d, was))
    return out


def line(text, at=0, vel=.6, octave=0, shape=None, short=1.):
    """'D5:1.5 -:.5 A5:2' and so on. '!' leans on a note, '~' holds back. '|' is only for the eye."""
    out, t = [], at
    for w in text.split():
        if w == '|': continue
        p, d = w.split(':'); v = vel + .14 * p.count('!') - .12 * p.count('~'); p = p.strip('!~'); d = float(d)
        if p != '-': out.append((t, d * short, midi(p) + 12 * octave, v, *([shape] if shape else [])))
        t += d
    return out


def beats(text):
    return sum(float(w.split(':')[1]) for w in text.split() if w != '|')


def moved(notes, by, up=0, vel=0): return [(n[0] + by, n[1], n[2] + up, n[3] + vel, *n[4:]) for n in notes]


SWELL = [(0, .55), (.45, 1), (.85, .9), (1, .7)]; LONG = [(0, .7), (.5, 1), (1, .8)]; PUSH = [(0, .35), (.7, .8), (.93, 1), (1, .9)]


class Score(dict):
    def add(self, who, notes, bar=0, up=0, vel=0):
        for w in who.split(): self.setdefault(w, []).extend(moved(notes, bar * 4, up, vel))


def pad(s, who, cs, bar, low, high, vel=.4, n=4, shape=LONG, heart=True):
    """Held strings. `who` from the top down; each takes one voice, and two if there are not enough of them."""
    names = who.split()
    for at, d, v in voices(cs, low, high, n, heart=heart):
        for i, p in enumerate(reversed(v)): s.add(names[min(i, len(names) - 1)], [(at, d * 1.02, p, vel, shape)], bar)


def bossa_guitar(cs, vel=.42, low=52, high=70, busy=True):
    """Thumb on the beat, fingers off it: the two bar pattern, in sixteenths, folded into one bar of four."""
    out = []; hits = [(0, .7), (.75, .7), (1.5, .9), (2.5, .7), (3.25, .7)] if busy else [(0, 1.4), (1.5, 1), (2.5, 1.4)]
    v = voices(cs, low, high, 4)
    for (at, d, root, bass, q), (_, _, c) in zip(cs, v):
        b = 40 + (bass - 40) % 12; fifth = b + (6 if q == 'm7b5' else 7)
        for k in range(int(d)): out.append((at + k, .9, b if k % 2 == 0 else (fifth if fifth < 52 else fifth - 12), vel * .85))
        for h, l in hits:
            if h < d or d == 4: out += [(at + h + i * .012, l, p, vel * (1 if h in (0, 1.5) else .82)) for i, p in enumerate(c) if h < d]
    return out


def fast_guitar(cs, vel=.42, low=52, high=70):
    """The same at a real bossa speed, where the pattern takes two bars."""
    out = []; v = voices(cs, low, high, 4)
    for i, ((at, d, root, bass, q), (_, _, c)) in enumerate(zip(cs, v)):
        b = 40 + (bass - 40) % 12; fifth = b + (6 if q == 'm7b5' else 7); fifth = fifth if fifth < 52 else fifth - 12
        out += [(at + k, 1.8, b if k == 0 else fifth, vel * .85) for k in range(0, int(d), 2)]
        for h, l in ([(0, 1.2), (1.5, 1.2), (3, .8)] if int(at // 4) % 2 == 0 else [(.5, 1), (2, 1), (3.5, .45)]):
            if h < d: out += [(at + h + j * .015, l, p, vel * (1 if h in (0, 1.5) else .85)) for j, p in enumerate(c)]
    return out


def bossa_bass(cs, vel=.6, slow=True):
    out = []
    for i, (at, d, root, bass, q) in enumerate(cs):
        b = 28 + (bass - 28) % 12; f = b + (6 if q == 'm7b5' else 7); f = f if f < 43 else f - 12; nxt = 28 + (cs[(i + 1) % len(cs)][3] - 28) % 12
        if slow:
            for k in range(0, int(d), 2): out += [(at + k, .7, b, vel), (at + k + .75, .22, f, vel * .75), (at + k + 1, .7, f, vel * .9), (at + k + 1.75, .22, f if k + 2 < d else nxt + (1 if nxt < b else -1), vel * .75)]
        elif d >= 4: out += [(at, 1.4, b, vel), (at + 1.5, .45, f, vel * .75), (at + 2, 1.4, f, vel * .9), (at + 3.5, .45, nxt + (1 if nxt < b else -1), vel * .75)]
        else: out += [(at, 1.3, b, vel), (at + 1.5, .45, f, vel * .75)]
    return out


def harp_run(cs, vel=.4, low=50, step=.5, span=8):
    """Up through the chord and back again."""
    out = []
    for at, d, root, bass, q in cs:
        pcs = sorted({(root + x) % 12 for x in QUAL[q][:5]}); ps = [p for p in range(low, low + 40) if p % 12 in pcs]; n = int(d / step); up = [i if i < span else 2 * span - 2 - i for i in range(n)]
        out += [(at + i * step, 1.6, ps[max(0, u) % len(ps)], vel * (1 if i % 4 == 0 else .8)) for i, u in enumerate(up)]
    return out


# ------------------------------------------------------------------------------------------------ the tune
A = 'A4:1 D5!:2 E5:1 | F5!:1.5 E5:.5 D5:1 Bb4:1 | A4:1.5 G#4:.5 A4:1 C5:1 | G4:3 A4~:.5 C5:.5 | D5:1 F5!:2 A5:1 | G5!:1.5 F5:.5 E5:1 D5:1 | C#5:1 E5!:1 Bb4:1.5 A4:.5 | A4:3 -:1'
A_CH = 'Dm9|Gm9|C13|Fmaj9|Bbmaj9|Em7b5|A7b9|Dm69'.split('|')
A2_CH = 'Dm9|Gm9|C13|Fmaj9|Bbmaj9|Em7b5|A7b9|Cm9 F13'.split('|')
B = 'D5:1.5 F5:.5 A5!:2 | G5!:3 E5:1 | C5:1.5 E5:.5 G5!:2 | F#5!:2 Eb5:1 D5:1 | Bb4:1.5 D5:.5 F5!:2 | E5:1 D5:1 A4:2 | A4:1 C5:1 E5!:2 | E5:1.5 C#5:.5 Bb4:1 G4:1'
B_CH = 'Bbmaj9|C9/Bb|Am7|D7b9|Gm9|C13|Fmaj9|A7b9'.split('|')
B2 = 'D5:1.5 F5:.5 A5!:2 | G5!:3 E5:1 | C5:1.5 E5:.5 G5!:2 | F#5!:2 Eb5:1 D5:1 | Bb4:1.5 D5:.5 F5!:2 | E5:1 G5:1 Bb5!:1 C#6!:1 | D6!:4 | -:4'
B2_CH = 'Bbmaj9|C9/Bb|Am7|D7b9|Gm9|Em7b5 A7b9|Dm9|Dm9'.split('|')


def road():
    """The overture. He sets out, the hall opens up, a band he cannot possibly have hired joins in, and it all opens up again."""
    s = Score(); I, A1, A2, B1, C, A3, BB, O = 0, 4, 12, 20, 28, 36, 44, 52
    intro = lay(['Dm9', 'Gm9/D', 'Dm9', 'Gm9/D'])
    # setting out: space, a few notes on the piano, the harp beginning to walk
    s.add('harp', harp_run(intro[2:], .34, 50), I); s.add('celli', [(0, 8.2, 50, .3, LONG), (8, 8.2, 50, .36, LONG)], I); s.add('basses', [(8, 8, 38, .3, LONG)], I)
    s.add('piano', line('-:1 A5~:1 E5~:2 | -:.5 D5~:.5 G5~:3 | -:1 A5~:1 F5~:1 E5~:1 | -:2 G#5~:.5 A5~:1.5', 0, .42), I); s.add('piano', [(0, 7, 38, .3), (0, 7, 45, .28), (8, 7, 38, .3), (8, 7, 45, .26)], I)
    pad(s, 'violins2 violas celli', lay(['Dm9', 'Gm9/D'] * 2)[2:], I, 57, 76, .22, 3, PUSH)
    s.add('tri', [(8, 1, 0, .4)], I)
    # the tune, alone on a flute, with the guitar under it
    a = lay(A_CH); s.add('flute', line(A, 0, .56), A1); s.add('guitar', bossa_guitar(a, .4, busy=False), A1); s.add('harp', harp_run(a, .26, 53, .5, 7)[::2], A1)
    pad(s, 'violas celli', a[2:], A1, 53, 69, .24, 3); s.add('bass', [(at, 3.2, 28 + (b - 28) % 12, .5) for at, d, r, b, q in a], A1)
    s.add('clarinet', line('-:8 | -:2 E4:1 G4:1 | A4:2 C5:1 A4:1 | F4:3 -:1 | -:2 Bb4:1 A4:1 | G4:2 Bb4~:2 | F4:3 -:1', 0, .4), A1)
    # the strings take it, with horns underneath and the brushes in
    a = lay(A2_CH); tune = line(A[:A.rindex('A4:3')] + 'A4:2 C5:1 Eb5:1', 0, .62, 0, SWELL); s.add('violins', tune, A2); s.add('violins2', moved(tune, 0, 0, -.06), A2); s.add('oboe', moved(tune[-14:], 0, 0, -.16), A2)
    s.add('celli', line('D3:2 F3:1 G3:1 | Bb3:2 A3:1 G3:1 | E3:2 G3:2 | A3:2 G3:1 E3:1 | D3:2 F3:2 | G3:1 Bb3:1 D4:2 | C#4:2 G3:1 E3:1 | Eb3:2 A3:2', 0, .5, 0, SWELL), A2)
    s.add('horns', line('A3:4 | Bb3:4 | Bb3:2 A3:2 | A3:4 | F3:2 A3:2 | Bb3:4 | A3:2 G3:2 | G3:2 A3:2', 0, .36, 0, LONG), A2); pad(s, 'violas', a, A2, 55, 72, .3, 2)
    s.add('guitar', bossa_guitar(a, .38), A2); s.add('bass', bossa_bass(a, .56), A2); s.add('harp', harp_run(a, .28, 53, .5, 8), A2)
    for b in range(8): s.add('shakedown', [(b * 4 + k, .2, 0, .3) for k in range(4)], A2); s.add('shakeup', [(b * 4 + k + .5, .2, 0, .2) for k in range(4)], A2); s.add('softkick', [(b * 4, 1, 0, .34), (b * 4 + 2, 1, 0, .28)], A2)
    s.add('suspend', [(28, 4, 0, .6)], A2); s.add('timpani', [(30, 2, 41, .5)], A2)
    # and it opens
    def sweep(bar, tune, chords, big):
        c = lay(chords); t = line(tune, 0, .74 + big * .08, 0, SWELL); s.add('violins', t, bar, 12 if not big else 0); s.add('violins2', t, bar, 0, -.04); s.add('violas', moved(t, 0, -12), bar, 0, -.12)
        if big: s.add('violins', [n for n in moved(t, 0, 12) if n[2] <= 86], bar, 0, -.04); s.add('trumpets', line(tune, 0, .52, 0, SWELL), bar); s.add('flute', [n for n in moved(line(tune, 0, .5), 0, 12)], bar)
        else: s.add('flute', moved(line(tune, 0, .5), 0, 12), bar)
        s.add('horns', line('F3:2 A3:1 D4:1 | E4:3 C4:1 | E4:2 D4:1 C4:1 | C4:2 A3:1 F#3:1 | D4:3 Bb3:1 | A3:2 D4:2 | C4:2 A3:2 | G3:2 C#4:2' if not big else 'F3:2 A3:1 D4:1 | E4:3 C4:1 | E4:2 D4:1 C4:1 | C4:2 A3:1 F#3:1 | D4:3 Bb3:1 | Bb3:2 C#4:1 E4:1 | F4:1.5 E4:.5 D4:1 A3:1 | D4:4', 0, .58 + big * .1, 0, SWELL), bar)
        pad(s, 'bones', c, bar, 46, 62, .34 + big * .12, 3); lows = [(at, d * 1.02, 36 + (b - 36) % 12, .5 + big * .08, LONG) for at, d, r, b, q in c]; s.add('celli', lows, bar); s.add('basses', moved(lows, 0, -12), bar)
        if big: s.add('tuba', moved(lows, 0, 0, -.12), bar)
        s.add('harp', harp_run(c, .42, 50, .25, 14), bar); s.add('bass', bossa_bass(c, .5), bar); s.add('guitar', bossa_guitar(c, .36), bar)
        s.add('timpani', [(0, 1, 46, .7), (4, 1, 46, .5), (12, 1, 50, .55), (16, 1, 43, .5), (28 if not big else 24, 1, 45 if not big else 50, .75)], bar); s.add('bigdrum', [(0, 1, 0, .6 + big * .2), (16, 1, 0, .4)] + ([(24, 1, 0, .8)] if big else []), bar)
        s.add('cymbal', [(0, 1, 0, .62 + big * .2)] + ([(24, 1, 0, .85)] if big else []), bar)
        for b in range(8 - 2 * big): s.add('shakedown', [(b * 4 + k, .2, 0, .32) for k in range(4)], bar); s.add('shakeup', [(b * 4 + k + .5, .2, 0, .22) for k in range(4)], bar); s.add('stick', [(b * 4 + h, .2, 0, .3) for h in (0, .75, 1.5, 2.5, 3.25)], bar)
    sweep(B1, B, B_CH, 0)
    # the band: all the same tune, but it has had a drink
    ch = 'Dm9|G13|Dm9|G13|Gm9|C13|Fmaj9|Em7b5 A7b9'.split('|'); c = lay(ch)
    s.add('sax', line('-:.5 A4:.5 D5!:.5 E5:.5 F5!:1 E5:.5 D5:.5 | E5!:1.5 D5:.5 B4:1 -:.5 A4:.5 | -:.5 A4:.5 D5:.5 E5:.5 F5:.5 G5!:1 E5:.5 | A5!:1.5 G5:.5 F5:.5 D5:.5 B4:1 | Bb4:.5 D5:.5 F5!:1.5 A5:.5 G5:1 | E5!:1.5 D5:.5 C5:.5 A4:1.5 | G4:.5 G#4:.5 A4:1 C5:.5 E5!:1.5 | D5:1 Bb4:1 C#5:.5 E5:.5 G5!:.5 Bb5:.5', 0, .62, -1), C)
    s.add('rhodes', [(at + h, l, p, .36 + (h == .75) * .1) for at, d, v in voices(c, 55, 74, 4) for h, l in ((.75, .6), (2.5, 1.2)) if h < d for p in v], C)
    s.add('guitar', bossa_guitar(c, .42), C); s.add('bass', bossa_bass(c, .68), C)
    for b in range(8):
        s.add('hat', [(b * 4 + k * .5, .2, 0, .34 if k % 2 else .24) for k in range(8)], C); s.add('stick', [(b * 4 + h, .2, 0, .46) for h in ((0, .75, 1.5, 2.5, 3.25) if b < 7 else (0, .75, 1.5, 2.5, 3, 3.25, 3.5))], C)
        s.add('softkick', [(b * 4 + h, 1, 0, .4 if h in (0, 2) else .28) for h in (0, .75, 2, 2.75)], C); s.add('shakeup', [(b * 4 + k * .25, .2, 0, .24 if k % 4 == 0 else .13) for k in range(16)], C)
    s.add('vln_pizz', [(at + .75, .4, p, .4) for at, d, v in voices(c[4:], 67, 84, 3) for p in v], C); s.add('fl_stac', line('-:8 | -:3 A5:.5 G#5:.5 | A5:.5 -:3.5 | -:8 | -:2 E6:.5 C6:.5 A5:1', 0, .4), C)
    # the celli have it now, low and warm, and it starts to climb
    a = lay(A2_CH); s.add('celli', line(A[:A.rindex('A4:3')] + 'A4:2 C5:1 Eb5:1', 0, .68, -1, SWELL), A3); s.add('bassoon', line(A[:A.rindex('A4:3')] + 'A4:2 C5:1 Eb5:1', 0, .36, -1), A3); s.add('guitar', bossa_guitar(a, .4), A3); s.add('bass', bossa_bass(a, .6), A3)
    pad(s, 'violins violins2 violas', a, A3, 62, 81, .3, 3, SWELL); s.add('oboe', line('-:4 | -:2 G5:1 F5:1 | E5:2 D5:1 E5:1 | C5:3 -:1 | -:4 | -:2 Bb5:1 A5:1 | G5:2 E5:1 C#5:1 | D5:2 Eb5:2', 0, .44), A3); s.add('harp', harp_run(a, .3, 53, .5, 8), A3)
    for b in range(8): s.add('hat', [(b * 4 + k * .5, .2, 0, .3 if k % 2 else .2) for k in range(8)], A3); s.add('stick', [(b * 4 + h, .2, 0, .36) for h in (0, .75, 1.5, 2.5, 3.25)], A3); s.add('softkick', [(b * 4 + h, 1, 0, .36) for h in (0, 2)], A3)
    s.add('suspend', [(26, 6, 0, .95)], A3); s.add('timpani', [(28, 4, 41, .7)], A3); s.add('roll', [(28, 4, 0, .4)], A3)
    sweep(BB, B2, B2_CH, 1)
    # home, and the harp is walking again before anyone has noticed
    e = lay(['Bbmaj9', 'Am7', 'Gm9', 'A7b9']); s.add('harp', harp_run(e, .34, 50), O); pad(s, 'violins2 violas celli', e, O, 55, 74, .32, 4, SWELL); s.add('bass', [(at, 3.4, 28 + (b - 28) % 12, .45) for at, d, r, b, q in e], O)
    s.add('horns', line('A3:1 D4:2 E4:1 | C4:4 | -:1 Bb3:2 A3:1 | G3:3 -:1', 0, .36, 0, LONG), O); s.add('flute', line('-:8 | F5:1.5 E5:.5 D5:1 Bb4:1 | A4:1.5 G#4:.5 A4:2', 0, .42), O); s.add('guitar', bossa_guitar(e, .3, busy=False), O)
    mix = dict(guitar=-5, bass=0, harp=-2, piano=3, flute=4, oboe=1, clarinet=0, sax=4, rhodes=-4, horns=1, trumpets=-1, bones=-4, tuba=-6, violins=3, violins2=1, violas=-1, celli=3, basses=-4, timpani=4, bigdrum=4, cymbal=-3, suspend=-3, stick=-1, hat=-4, shakedown=-8, shakeup=-8, softkick=2, tri=-6, vln_pizz=0, fl_stac=1, bassoon=1, roll=-14)
    return s, mix, 92, 56, 0


def job():
    """At work. The same tune with its shoes off."""
    s = Score(); I, A1, A2, B1, A3, S1, S2, B2_, A4 = 0, 4, 12, 20, 28, 36, 44, 52, 60
    ta = '-:.5 C5:.5 F5!:1.5 G5:1.5 | A5!:1.5 G5:.5 F5:1 D5:1 | C5:1.5 B4:.5 C5:1 E5!:1 | D5:3 -:1 | -:.5 F5:.5 A5!:1.5 C6:1.5 | Bb5!:1.5 A5:.5 G5:1 D5:1 | E5:1 G5!:1 D5:1.5 C5:.5 | C5:2.5 -:1.5'
    ca = lay('Fmaj9|Bbmaj9|Am7|D7b9|Gm9|C13|Fmaj9|Gm9 C7b9'.split('|')); cb = lay('Bbmaj9|Bbm69|Am7|Ab13|Gm9|C13|Fmaj9|Gm9 C7b9'.split('|'))
    tb = 'D5:1.5 F5:.5 A5!:2 | G5:2 F5:1 Db5:1 | C5:1.5 E5:.5 G5!:2 | F5:2 Eb5:1 C5:1 | Bb4:1.5 D5:.5 F5!:2 | E5:2 D5:1 A4:1 | A4:1.5 C5:.5 E5!:2 | D5:1.5 Bb4:.5 Db5:1 C5:1'
    def rhythm(bar, cs, k=1., drums=True):
        s.add('guitar', fast_guitar(cs, .44 * k), bar); s.add('bass', bossa_bass(cs, .6 * k, slow=False), bar)
        if not drums: return
        for b in range(len({int(c[0] // 4) for c in cs})):
            s.add('stick', [(b * 4 + h, .2, 0, .42 * k) for h in ((0, 1.5, 3) if b % 2 == 0 else (1, 2.5))], bar); s.add('hat', [(b * 4 + h * .5, .2, 0, (.2 if h % 2 == 0 else .3) * k) for h in range(8)], bar)
            s.add('foot', [(b * 4 + 1, .2, 0, .3), (b * 4 + 3, .2, 0, .3)], bar); s.add('softkick', [(b * 4 + h, 1, 0, v * k) for h, v in ((0, .36), (1.5, .24), (2, .34), (3.5, .24))], bar); s.add('stir', [(b * 4, 4, 0, .3)], bar)
    intro = lay(['Fmaj9', 'Bbmaj9'] * 2); rhythm(I, intro, .85, False); s.add('shakeup', [(8 + k * .5, .2, 0, .3 if k % 2 else .2) for k in range(16)], I); s.add('vibes', line('-:8 | -:1 C6:.5 A5:.5 G5:1 E5:1 | D5:1.5 E5:.5 F5:2', 0, .4), I)
    rhythm(A1, ca); s.add('flute', line(ta, 0, .56), A1)
    rhythm(A2, ca); s.add('flute', line(ta, 0, .6), A2); s.add('rhodes', [(at + h, l, p, .3) for at, d, v in voices(ca, 55, 74, 4) for h, l in ((1.5, .5), (2.5, 1.2)) if h < d for p in v], A2); pad(s, 'violins2 violas celli', ca[4:], A2, 55, 74, .24, 3, SWELL)
    rhythm(B1, cb); s.add('violins', line(tb, 0, .52, 0, SWELL), B1); s.add('violins2', line(tb, 0, .42, -1, SWELL), B1); s.add('vibes', [(at + 2, 2, p, .3) for at, d, v in voices(cb, 65, 84, 3) for p in v if d == 4], B1); s.add('horns', line('F3:4 | F3:4 | E3:4 | Gb3:4 | F3:4 | E3:4 | E3:4 | F3:2 E3:2', 0, .28, 0, LONG), B1)
    rhythm(A3, ca); s.add('clarinet', line(ta, 0, .56, -1), A3); s.add('flute', line('-:3 E6:.5 D6:.5 | C6:1 -:3 | -:4 | -:1 F#5:.5 A5:.5 C6:1 A5:1 | -:4 | -:4 | -:2 G5:.5 A5:.5 C6:1 | -:4', 0, .4), A3); pad(s, 'violins violins2 violas', ca, A3, 60, 79, .24, 3, SWELL)
    # his break: the vibraphone first, then a horn with a hat over its bell
    rhythm(S1, ca, .95); s.add('vibes', line('-:.5 A5:.5 C6!:.5 A5:.5 G5:.5 E5:.5 G5:1 | F5:.5 D5:.5 -:.5 F5:.5 A5!:1 G5:.5 F5:.5 | E5:1 C5:.5 E5:.5 G5!:.5 B5:.5 A5:1 | F#5:.5 A5:.5 C6:.5 Eb6!:.5 D6:1 -:1 | -:.5 D6:.5 Bb5:.5 A5:.5 F5:.5 D5:.5 F5:1 | E5:.5 F5:.5 F#5:.5 G5:.5 A5!:1 E5:1 | C5:.5 E5:.5 G5:.5 A5:.5 -:.5 C6!:1 A5:.5 | Bb5:.5 A5:.5 G5:.5 F5:.5 E5:.5 Db5:.5 Bb4:.5 G4:.5', 0, .55), S1)
    rhythm(S2, ca, 1.); s.add('tpt_mute', line('A4!:2 -:.5 C5:.5 E5:.5 G5:.5 | F5!:1.5 D5:.5 Bb4:1 -:1 | -:.5 C5:.5 E5:.5 G5:.5 A5!:1 G5:.5 E5:.5 | F#5:1 Eb5:1 D5:1.5 -:.5 | -:.5 Bb4:.5 D5:.5 F5:.5 A5!:1.5 G5:.5 | F5:.5 E5:.5 D5:.5 E5:.5 A4:1 -:1 | -:.5 G#4:.5 A4:.5 C5:.5 E5!:1 D5:.5 C5:.5 | D5:1 F5:1 E5:.5 Db5:.5 Bb4:1', 0, .54), S2); s.add('rhodes', [(at + h, l, p, .32) for at, d, v in voices(ca, 55, 74, 4) for h, l in ((1.5, .5), (3.5, .45)) if h < d for p in v], S2)
    rhythm(B2_, cb); t = line(tb, 0, .6, 0, SWELL); s.add('violins', t, B2_, 12); s.add('violins2', t, B2_); s.add('celli', line('F3:4 | F3:2 G3:2 | G3:4 | Gb3:2 Eb3:2 | F3:4 | E3:2 A3:2 | C4:4 | Bb3:2 E3:2', 0, .44, 0, SWELL), B2_); s.add('flute', t, B2_, 0, -.12); s.add('harp', harp_run(cb, .26, 53, .5, 8), B2_)
    rhythm(A4, ca, .95); s.add('flute', line(ta, 0, .56), A4); s.add('sax', line('-:4 | -:4 | E4:3 -:1 | -:2 F#4:1 A4:1 | Bb4:3 -:1 | -:2 E4:1 D4:1 | C4:4 | -:4', 0, .36), A4); pad(s, 'violas celli', ca, A4, 53, 69, .2, 3, SWELL)
    mix = dict(guitar=-3, bass=-1, flute=5, vibes=1, rhodes=-3, clarinet=6, tpt_mute=3, violins=4, violins2=2, violas=-2, celli=-3, horns=-4, sax=-2, harp=-4, stick=0, hat=-4, foot=-8, softkick=2, stir=-7, shakeup=-7)
    return s, mix, 126, 68, 0


def boss():
    """A boss. The same tune again, running."""
    s = Score(); X, R1, T1, T2, J, W1, T3, BU = 0, 4, 12, 20, 28, 36, 44, 52
    # a goblin's walk: down on the root, up past the fifth and back by the half step
    riff = 'D2!:.5 D2~:.5 -:.5 F2:.5 G2!:.5 G#2:.5 A2:.5 C3:.5 | D2!:.5 -:.5 D3:.5 C3:.5 A2!:.5 G#2:.5 G2:.5 F2:.5'
    def bassline(bar, bars, up=0): s.add('bass', line(riff, 0, .74), bar, up) if bars == 2 else [bassline(bar + k, 2, up) for k in range(0, bars, 2)]
    def drive(bar, bars, vel=1., ride=False):
        for b in range(bars):
            t = b * 4; last = b % 8 == 7
            s.add('kick', [(t + h, .2, 0, v * vel) for h, v in ((0, .85), (1.5, .6), (2.5, .75)) + (((3.75, .5),) if b % 2 else ())], bar); s.add('snare', [(t + 1, .2, 0, .8 * vel), (t + 3, .2, 0, .82 * vel), (t + 1.75, .2, 0, .16), (t + 2.25, .2, 0, .14)], bar)
            if ride: s.add('ride', [(t + h * .5, .2, 0, .5 if h % 2 == 0 else .3) for h in range(8)], bar); s.add('foot', [(t + 1, .2, 0, .4), (t + 3, .2, 0, .4)], bar)
            else: s.add('hat', [(t + h * .5, .2, 0, .55 if h % 2 == 0 else .36) for h in range(7 if b % 2 else 8)] + [(t + 2.75, .1, 0, .25)], bar); (b % 2) and s.add('hatopen', [(t + 3.5, .3, 0, .5)], bar)
            if last: s.add('tomhigh', [(t + 2, .2, 0, .7), (t + 2.25, .2, 0, .6), (t + 2.5, .2, 0, .75)], bar); s.add('tomlow', [(t + 2.75, .2, 0, .7), (t + 3, .2, 0, .8), (t + 3.5, .2, 0, .85)], bar)
    def crash(bar, v=.7): s.add('crash', [(0, 1, 0, v)], bar); s.add('bigdrum', [(0, 1, 0, .7)], bar); s.add('timpani', [(0, 1, 38, .8)], bar)
    def saw(bar, cs, vel=.5):
        """Short bows, eight to the bar, leaning on three, three and two."""
        for at, d, v in voices(cs, 50, 74, 4):
            v = [v[0], v[2], v[1], v[3], v[1], v[2]]
            for k in range(int(d * 2)): p = v[k % 6]; who = 'vc_spic' if p < 57 else 'vla_spic' if p < 65 else 'vln_spic'; s.add(who, [(at + k * .5, .4, p, vel + (.2 if k % 8 in (0, 3, 6) else 0))], bar)
    def stabs(bar, cs, hits, vel=.72):
        for at, d, v in voices(cs, 58, 77, 4):
            for h in hits:
                if h < d: s.add('tpt_stac', [(at + h, .3, p, vel) for p in v[1:]], bar); s.add('bone_stac', [(at + h, .3, p - 12, vel) for p in v[:3]], bar)
    # the door
    s.add('timpani', [(0, 1, 38, .95), (4, 1, 38, .8), (8, 6, 38, .85), (15, 1, 45, .8), (15.5, 1, 45, .85)], X); s.add('bigdrum', [(0, 1, 0, .95), (4, 1, 0, .8), (8, 1, 0, .7)], X)
    for t, ps in ((0, 'D2 A2 D3 F3 A3'), (4, 'Eb2 Bb2 Eb3 G3 Bb3'), (8, 'D2 A2 D3 F3 A3')): s.add('bones', [(t, 3.2 if t < 8 else 6, midi(p), .72, [(0, 1), (.3, .6), (1, .9)]) for p in ps.split()[1:4]], X); s.add('horns', [(t, 3.2 if t < 8 else 6, midi(p), .75, [(0, 1), (.3, .6), (1, .9)]) for p in ps.split()[2:]], X); s.add('tuba', [(t, 3.2 if t < 8 else 6, midi(ps.split()[0]), .7)], X)
    s.add('vln_trem', [(8, 7, 69, .45, PUSH), (8, 7, 74, .45, PUSH)], X); s.add('vla_trem', [(8, 7, 62, .45, PUSH)], X); s.add('suspend', [(10, 5, 0, .9)], X); s.add('vln_spic', line('A5:.5 G#5:.5', 15, .8), X); s.add('tpt_stac', line('A4:.5 G#4:.5', 15, .8), X)
    # he starts running
    vamp = lay(['Dm9'] * 4 + ['Dm9', 'Dm9', 'Bb13', 'A7alt']); crash(R1); bassline(R1, 6); s.add('bass', line('Bb1!:.5 Bb1~:.5 -:.5 Bb2:.5 G#2:.5 F2:.5 D2:.5 Bb1:.5 | A1!:.5 A1~:.5 -:.5 A2:.5 G2:.5 E2:.5 C#2:1', 0, .76), R1 + 6)
    drive(R1, 8); saw(R1, vamp, .46); stabs(R1 + 2, vamp[:2], [1.5], .6); stabs(R1 + 4, lay(['Dm9', 'Dm9', 'Bb13', 'A7alt']), [0, 1.5], .74)
    s.add('rhodes', [(at + h, .35, p, .5) for at, d, v in voices(vamp, 57, 76, 4) for h in (.5, 2, 3.5) for p in v], R1); s.add('horns', line('-:4 -:4 | -:4 | A3:1 D4:3 | E4:4 | F4:2 E4:2 | D4:4 | C#4:4', 0, .6, 0, SWELL), R1)
    run = 'A4:1 D5!:1.5 E5:1.5 | F5!:1 E5:.5 D5:1 Bb4:1.5 | A4:1.5 G#4:.5 A4:.5 C5!:1.5 | G4:3 A4:.5 C5:.5 | D5:1 F5!:1.5 A5:1.5 | G5!:1 F5:.5 E5:1 D5:1.5 | C#5:1 E5!:1.5 Bb4:1 C#5:.5 | D5!:3 -:1'
    def walk(cs, vel=.7):
        out = []
        for i, (at, d, root, bass, q) in enumerate(cs):
            b = 28 + (bass - 28) % 12; b = b + 12 if b < 31 else b; t = QUAL[q]; n = cs[(i + 1) % len(cs)][3]; nx = 28 + (n - 28) % 12; nx = nx + 12 if nx < 31 else nx
            out += [(at, .95, b, vel), (at + 1, .95, b + t[1], vel * .9), (at + 2, .95, b + t[2], vel), (at + 3, .95, nx + (1 if nx < b + t[2] else -1), vel * .92)] if d == 4 else [(at, .95, b, vel), (at + 1, .95, nx + 1, vel * .9)]
        return out
    def pump(cs, vel=.72): return [(at + h, .42, 28 + (b - 28) % 12 + (12 if h in (1.5, 3.5) else 0), vel * (1 if h in (0, 1.5, 3) else .8)) for at, d, r, b, q in cs for h in np.arange(0, d, .5) if h not in (1,)]
    def charge(bar, full):
        c = lay(A_CH); crash(bar, .8); drive(bar, 8); s.add('bass', pump(c), bar); saw(bar, c, .5); t = line(run, 0, .78); s.add('trumpets', t, bar); s.add('horns', moved(t, 0, -12), bar); s.add('bones', [(at, 3.6 * d / 4, 40 + (b - 40) % 12 + x, .55, LONG) for at, d, r, b, q in c for x in (0, 7 if q != 'm7b5' else 6)], bar)
        stabs(bar, c, [2.5] if not full else [1.5, 3.5], .5); s.add('timpani', [(k * 4, 1, 38 + (c[k][2] - 38) % 12, .6) for k in range(0, 8, 2)], bar)
        if full: s.add('violins', t, bar, 12); s.add('violins2', t, bar); s.add('flute', moved(t, 0, 12, -.1), bar); s.add('glock', [(n[0], .5, n[2] + 24, .35) for n in t if n[1] >= 1.5], bar)
    charge(T1, False); charge(T2, True)
    # the lights go low and somebody's uncle steps forward with a saxophone
    jc = lay('Gm9|C13|Fmaj9|Bb13|Em7b5|A7alt|Dm9|Dm9'.split('|')); crash(J, .5); drive(J, 8, .72, True); s.add('bass', walk(jc), J)
    s.add('sax', line('-:.5 D5:.5 F5:.5 A5!:.5 G5:.5 F5:.5 D5:.5 Bb4:.5 | A4:.5 Bb4:.5 C5:.5 E5!:.5 D5:1 -:1 | -:.5 C5:.5 E5:.5 G5!:.5 F5:.5 E5:.5 C5:.5 A4:.5 | G#4:.5 A4:.5 Bb4:.5 D5:.5 G5!:1.5 F5:.5 | E5:.5 G5:.5 Bb5!:1 A5:.5 G5:.5 E5:.5 D5:.5 | C#5:.5 E5:.5 G5:.5 Bb5:.5 A5!:.5 F5:.5 C#5:.5 Bb4:.5 | A4:.5 D5:1 E5!:1 F5:.5 E5:.5 D5:.5 | C5:.5 A4:.5 G#4:.5 G4:.5 F4:.5 D4!:1.5', 0, .74, -1), J)
    s.add('rhodes', [(at + h, l, p, .46) for at, d, v in voices(jc, 57, 76, 4) for h, l in ((0, .9), (1.5, .4), (3.5, .4)) for p in v], J); stabs(J + 7, lay(['Dm9']), [2.5, 3.5], .6); s.add('vln_pizz', [(at + 2.5, .4, p, .5) for at, d, v in voices(jc, 69, 84, 3) for p in v], J)
    # and up into the open, over the same running feet
    c = lay(B_CH[:7] + ['A7b9']); crash(W1, .9); drive(W1, 8, .95); s.add('bass', pump(c), W1); t = line(B, 0, .8, 0, SWELL); s.add('violins', t, W1, 12); s.add('violins2', t, W1); s.add('violas', moved(t, 0, -12, -.06), W1); s.add('horns', line('F3:2 A3:1 D4:1 | E4:3 C4:1 | E4:2 D4:1 C4:1 | C4:2 A3:1 F#3:1 | D4:3 Bb3:1 | A3:2 D4:2 | C4:2 A3:2 | G3:2 C#4:2', 0, .68, 0, SWELL), W1)
    pad(s, 'bones', c, W1, 46, 62, .5, 3); s.add('vc_spic', [(at + k * .5, .4, 36 + (b - 36) % 12 + (12 if k % 4 == 3 else 0), .62 if k % 8 in (0, 3, 6) else .42) for at, d, r, b, q in c for k in range(int(d * 2))], W1); s.add('harp', harp_run(c, .42, 50, .5, 8), W1); s.add('timpani', [(0, 1, 46, .8), (12, 1, 38, .7), (16, 1, 43, .7), (28, 1, 45, .8)], W1); s.add('flute', moved(t, 0, 12, -.15), W1)
    charge(T3, True)
    # everything climbs, and round again
    s.add('timpani', [(0, 15.5, 45, .9)], BU); s.add('suspend', [(8, 8, 0, .95)], BU); s.add('kick', [(k, .2, 0, .5 + k * .025) for k in range(16)], BU); s.add('snare', [(8 + k * .5, .2, 0, .3 + k * .03) for k in range(8)] + [(12 + k * .25, .2, 0, .5 + k * .025) for k in range(16)], BU)
    for k, p in enumerate((57, 58, 59, 60, 61, 62, 63, 64)): s.add('vln_trem', [(k * 2, 2.1, p + 12, .4 + k * .06), (k * 2, 2.1, p + 19, .36 + k * .06)], BU); s.add('vla_trem', [(k * 2, 2.1, p, .4 + k * .06)], BU); k >= 4 and s.add('horns', [(k * 2, 2, p, .5 + k * .05, PUSH)], BU)
    s.add('bass', [(k * .5, .42, 33 if k % 4 < 3 else 45, .55 + k * .008) for k in range(30)], BU); s.add('vc_spic', [(k * .5, .4, 45 if k % 8 not in (3, 6) else 46, .4 + k * .012) for k in range(32)], BU); s.add('tpt_stac', line('A4:.5 G#4:.5', 15, .85), BU); s.add('bone_stac', line('A3:.5 G#3:.5', 15, .85), BU); s.add('rhodes', [(k * 4 + 1.5, 2, p, .4) for k in range(4) for p in (61, 67, 70, 73)], BU)
    mix = dict(bass=0, kick=6, snare=5, hat=-4, hatopen=-5, ride=-4, foot=-9, crash=-1, tomhigh=2, tomlow=2, bigdrum=2, timpani=4, suspend=-3, vc_spic=-1, vla_spic=-1, vln_spic=0, tpt_stac=-3, bone_stac=-2, trumpets=3, horns=1, bones=-4, tuba=-4, violins=3, violins2=1, violas=-3, flute=-2, glock=-9, rhodes=-3, sax=5, harp=-4, vln_pizz=0, vln_trem=-3, vla_trem=-4)
    return s, mix, 152, 56, 4


TUNES = {'road': road, 'job': job, 'boss': boss}
