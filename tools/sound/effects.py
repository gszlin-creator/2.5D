"""python3 effects.py: every sound effect, built up from free recordings and laid end to end in public/sound/effects.mp3.

Combat is dry, short and quick to speak. The interface is a storybook: cloth, parchment, leather, a quill. Time 0 of each
sound is the moment it stands for, so the game plays it as the thing is seen to happen. Where each lies: src/sound/effects.json."""
import glob, json, os, subprocess, sys
import numpy as np
import soundfile as sf
import soxr
from scipy.signal import butter, fftconvolve, sosfilt
from band import hall
from players import LIB, SR, load, make, midi, onset

HERE = os.path.dirname(os.path.abspath(__file__)); C = 'sfx/sounds/lavender-cc0-sounds/'
AT = {
    'k': C + 'kenney_rpgaudio/Audio/', 'i': C + 'kenney_impactsounds/Audio/impact', 'c': C + 'kenney_casinoaudio/Audio/', 'r': C + '80-CC0-RPG-SFX/', 'b': C + '75-cc0-breaking-falling-hit-sfx/bfh1_',
    'w': C + '100-CC0-wood-metal-SFX/', 's': C + '100-CC0-SFX/', 't': C + '100-cc0-sfx-2/sfx100v2_', 'l': C + '40-cc0-water-splash-slime-sfx/', 'm': C + '80-CC0-creature-SFX/', 'n': C + '80-CC0-creature-sfx-2/',
    'air': C + 'Micro Pack - Organic Wooshes/', 'paper': C + 'Micro Pack - Paper Cutter/', 'book': C + 'bb - Books Paper Writing (Jan 2021)/', 'knife': C + 'Micro Pack - Kitchen Knives/', 'melon': C + 'Micro Pack - CaptSubtle - Melon/',
    'shop': C + 'BB_Retail Therapy Sample Pack/', 'box': C + 'bb - Toolbox Rummaging (Sept 2021)/', 'pop': C + 'bb - Bottle Plops (Apr 2021)/', 'v': 'vsco/Percussion/', 'x': 'vcsl/Idiophones/Struck Idiophones/',
}
raw, band = {}, {}


def rec(path):
    if path not in raw:
        a, b = path.split('/', 1); f = sorted(glob.glob(glob.escape(os.path.join(LIB, AT[a] + b)) + '.*')); assert f, path
        x = load(f[0]).mean(1); raw[path] = x[max(0, onset(x[:, None], .06) - 40):]
    return raw[path]


def loud(x, ms):
    n = max(8, int(ms * SR / 1000)); y = np.concatenate([x ** 2, np.zeros(n)]); c = np.cumsum(y); return float(np.sqrt((c[n:] - c[:-n]).max() / n)) + 1e-9


def R(path, at=0., db=0., st=0., lo=None, hi=None, cut=None, skip=0., fade=.03, rise=0., back=False):
    """A recording: at (s), db, st (semitones), kept between lo and hi (Hz), cut to so many seconds, faded in and out."""
    x = rec(path)[int(skip * SR):].copy()
    if st: x = soxr.resample(x, SR * 2 ** (st / 12), SR)
    if cut: x = x[:int(cut * SR)]
    if back: x = x[::-1].copy()
    if lo: x = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(2, hi, 'low', fs=SR, output='sos'), x)
    n = min(len(x), int(fade * SR)); x[len(x) - n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    if rise: n = min(len(x), int(rise * SR)); x[:n] *= np.linspace(0, 1, n) ** 1.5
    return at, x * (.2 * 10 ** (db / 20) / loud(x, 20))


def N(who, note, at=0., secs=.3, vel=.7, db=0.):
    """A note from the orchestra, begun early enough to arrive on time."""
    p = band.setdefault(who, None) or band.__setitem__(who, make(who)) or band[who]
    x = p.play(midi(note) if isinstance(note, str) else note, secs + p.lead, vel).mean(1); return at - p.lead, x * (.2 * 10 ** (db / 20) / loud(x, 60))


def thud(hz=70, secs=.25, at=0., db=0., drop=1.9):
    """Weight: a low note that falls."""
    t = np.arange(int(secs * SR)) / SR; f = hz * (1 + (drop - 1) * np.exp(-t * 34)); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5 / secs) * np.minimum(1, t * 900); return at, x * (.2 * 10 ** (db / 20) / loud(x, 20))


def wind(secs, a, b, at=0., db=0., q=.7, peak=.5, seed=1):
    """Air moving: noise in a band that slides from a to b Hz, loudest `peak` of the way through."""
    n = int(secs * SR); g = np.random.default_rng(seed).standard_normal(n + 2048); out = np.zeros(n + 2048); w = np.hanning(1025)[:-1]; hz = np.fft.rfftfreq(1024, 1 / SR)
    for i in range(0, n, 256):
        f = a * (b / a) ** (i / n); out[i:i + 1024] += np.fft.irfft(np.fft.rfft(g[i:i + 1024] * w) * np.exp(-(np.log2(np.maximum(hz, 1) / f) / q) ** 2)) * w
    u = np.linspace(0, 1, n); out = out[:n] * np.where(u < peak, (u / peak) ** 1.6, ((1 - u) / (1 - peak)) ** 1.4); return at, out * (.2 * 10 ** (db / 20) / loud(out, 20))


pick = lambda i, *a: a[i % len(a)]
CUES = {}
def cue(name, n=1, level=-18, room=0., secs=None):
    """n: how many different ones. level: how loud at its loudest, so that sounds sit where they should beside each other. room: how much of the hall."""
    def keep(f): CUES[name] = (f, n, level, room, secs); return f
    return keep


# ---- blows
@cue('swish', 5, -25)
def _(i): return [R(f"air/{pick(i, 'Classic Swish 1', 'Classic Swish 2', 'Classic Swish 3', 'Swish 2', 'Swish 3')}", lo=300), wind(.13, 900, 2600, db=-5, seed=i)]
@cue('chop', 6, -16)
def _(i): return [R(f'k/knifeSlice{pick(i, "", 2)}', cut=.16, st=pick(i, 0, -1, 1, 2, -2, 0), db=-1), R(f'i/Punch_heavy_00{i % 5}', db=0, cut=.16), R(f'r/blade_0{i % 3 + 1}', db=-7), thud(95, .11, db=-3)]
@cue('thump', 5, -17)
def _(i): return [R(f'i/Punch_medium_00{i}', db=1, st=1), R(f'i/Soft_heavy_00{i}', db=-3), R(f'w/wood_hit_0{pick(i, 3, 4, 7, 8, 1)}', db=-2, st=2), R(f'r/item_wood_0{i % 3 + 1}', cut=.1, db=-7), thud(110, .1, db=-6)]
@cue('fling', 4, -18)
def _(i): return [R(f'i/Tin_medium_00{i}', db=0, st=pick(i, 0, 3, -2, 5)), R(f"{pick(i, 'k/metalPot2', 's/dishes_02', 'w/metal_falling_02', 's/dishes_04')}", db=-7, cut=.35), R(f'i/Punch_medium_00{i}', db=-3)]
@cue('graze', 3, -24)
def _(i): return [R(f'i/Generic_light_00{i}', db=0), R(f'k/knifeSlice{pick(i, "", 2)}', cut=.09, db=-6)]
@cue('crit', 3, -14, .12)
def _(i): return [R(f'x/Anvil/Anvil_Hit{i + 1}_v3_rr1_Mid', cut=.55, st=pick(i, 5, 3, 7), db=-7, fade=.4), R(f'i/Punch_heavy_00{i + 1}', db=2), R(f'i/Metal_heavy_00{i}', db=-2), thud(62, .24, db=1), R('v/susCymb1-hitstick_f_rr1', cut=.3, db=-13, fade=.25)]

# ---- his skills
@cue('lob', 2, -22)
def _(i): return [R(f'air/Swish {pick(i, 5, 4)}', db=0, cut=.3), wind(.32, 500, 1500, db=-2, peak=.35, seed=i + 5)]
@cue('light', 1, -23)
def _(i): return [R('r/spell_fire_07', cut=.4, db=0, rise=.02), wind(.45, 700, 2400, db=-4, peak=.3, seed=3)]
@cue('bottle', 2, -14, .08)
def _(i): return [R(f'b/glass_breaking_0{pick(i, 3, 4)}', db=1), R(f'i/Glass_heavy_00{i}', db=-3), R(f'r/spell_fire_0{pick(i, 1, 2)}', at=.05, db=1, cut=.95, rise=.05, fade=.5), wind(.7, 900, 160, at=.03, db=2, peak=.12, q=1.2, seed=8 + i), thud(58, .35, at=.04, db=1)]
@cue('coals', 2, -15, .06)
def _(i): return [R(f'r/stones_0{pick(i, 1, 2)}', db=0, cut=.4), R(f'r/spell_fire_0{pick(i, 6, 4)}', at=.03, db=0, cut=.8, fade=.4, rise=.03), R('b/rock_hit_01', db=-4), thud(80, .2, db=-2)]
@cue('trap', 2, -13, .05)
def _(i): return [R(f'i/Metal_heavy_00{i + 1}', db=2), R('w/metal_slam_01', db=0, cut=.25), R(f'w/metal_spring_0{i + 1}', at=.012, db=-6), R(f'x/Anvil/Anvil_Hit{i + 1}_v2_rr1_Mid', cut=.3, db=-11, fade=.25), thud(85, .15, db=-1)]
@cue('puff', 3, -18)
def _(i): return [wind(.42, 380 + 90 * i, 1500 + 260 * i, db=2, peak=.22, q=.9, seed=20 + i), wind(.3, 2600, 5200, db=-9, peak=.2, seed=30 + i), R(f'k/dropLeather', db=-6, st=2 * i - 2), R(f'k/creak{i + 1}', db=-15, cut=.2)]
@cue('blaze', 1, -13, .1)
def _(i): return [wind(1.3, 1100, 170, db=3, peak=.14, q=1.3, seed=40), R('r/spell_fire_03', at=.04, db=0, cut=1.2, fade=.6, rise=.05), R('r/spell_fire_05', at=.02, db=1, cut=1., fade=.5), thud(48, .6, db=3)]
@cue('draught', 1, -22)
def _(i): return [wind(.5, 1200, 400, peak=.2, seed=44)]
@cue('skull', 3, -17)
def _(i): return [R(f'i/Wood_medium_00{i}', db=1, st=7 + 2 * i), R(f'i/Plank_medium_00{i}', db=-2, st=6), R('v/LogDrumHi_MedM_v2_rr1_Sum', db=-1, st=3 + 2 * i, cut=.14), R('w/wood_hit_04', db=-6, st=3)]
@cue('skulls', 1, -15)
def _(i): return [R('i/Wood_heavy_002', db=2, st=5), R('w/wood_breaking_02', db=-3), R('b/wood_breaking_01', db=-5), R('i/Plank_medium_003', at=.05, db=-7, st=9), R('i/Plank_medium_004', at=.12, db=-11, st=8), thud(90, .16, db=-2)]
@cue('scurry', 4, -29)
def _(i): return [R(f'k/footstep0{pick(i, 1, 2, 5, 8)}', st=4, db=0), R(f't/footstep_0{i % 2 + 1}', db=-8, cut=.1)]
@cue('bonk', 2, -13, .04)
def _(i): return [R('v/LogDrumLo_MedM_v3_rr1_Sum', db=4, cut=.35, st=pick(i, 0, 2)), R('v/LogDrumHi_MedM_v3_rr1_Sum', db=2, cut=.2), R('w/wood_hit_03', db=0), R(f'i/Wood_heavy_00{i}', db=2, st=3), R(f'i/Punch_heavy_00{i + 2}', db=0), thud(75, .25, db=-3)]
@cue('chomp', 2, -15)
def _(i): return [R(f'w/wood_cracking_0{pick(i, 1, 3)}', db=0), R(f'm/eat_0{pick(i, 2, 4)}', db=-1, cut=.2), R(f'i/Punch_medium_00{i}', db=0), R(f'melon/Slap the Melon {i + 1}', db=-4, cut=.14), R(f'w/wood_cracking_0{pick(i, 2, 4)}', at=.055, db=-6)]
@cue('chain', 2, -21)
def _(i): return [R('r/chain_03', db=0, st=pick(i, -3, -5)), R(f'r/chain_0{i + 1}', at=.24, db=-2, st=-4)]
@cue('anchor', 1, -11, .14)
def _(i): return [R('x/Brake Drum/BrakeDrum2_Hammer3_v3_rr1_Mid', cut=1.1, st=-5, db=-2, fade=.8), R('i/Plate_heavy_001', st=-4, db=1), R('i/Punch_heavy_000', db=2), thud(46, .6, db=4), R('b/rock_falling_01', at=.05, db=-6), R('r/chain_03', at=.1, db=-10, st=-4)]
@cue('catch', 1, -16)
def _(i): return [R('r/chain_01', db=-2, st=-2), R('k/knifeSlice', cut=.12, db=-2), R('i/Metal_light_001', db=0), R('air/Swish 5', at=.05, db=-4, back=True)]
@cue('jingle', 1, -23)
def _(i): return [R('c/chipsHandle5', db=0, st=2), R('k/handleCoins', at=.06, db=-2), R('r/item_coins_03', at=.25, db=-3)]
@cue('sock', 2, -14)
def _(i): return [R(f'i/Soft_heavy_00{i}', db=2), R(f'i/Punch_heavy_00{i}', db=0), R(f'k/handleCoins{pick(i, 2, "")}', db=-2, cut=.45), R(f'r/item_coins_0{i + 1}', at=.03, db=-5), thud(88, .16, db=0)]
@cue('dig', 3, -18)
def _(i): return [R(f'i/Mining_00{i}', db=0, cut=.22), R(f't/stones_0{i + 1}', db=-2, st=-3), R(f'knife/Small Knife - Scrape {i + 1}', db=-12, cut=.16, st=-5), R(f'b/rock_falling_0{pick(i, 4, 5, 6)}', at=.14, db=-8)]
@cue('bury', 1, -14, .05)
def _(i): return [R('r/stones_02', db=0), R('b/rock_breaking_02', db=-1), R('i/Mining_003', db=1), R('i/Punch_heavy_003', db=0), thud(60, .35, db=2)]
@cue('hone', 4, -21)
def _(i): return [R(f'knife/Big Knife - Scrape {pick(i, 1, 2, 6, 7)}', cut=.24, fade=.1, db=0, st=pick(i, -1, 0, 1, 2)), R(f'knife/Big Knife - Tap {i % 2 + 1}', db=-10, cut=.2)]
@cue('keen', 1, -18, .2)
def _(i): return [R('v/Triangle6-Hit_v2_rr1_Sum', db=-3, cut=1., fade=.8), R('r/blade_01', db=0), R('knife/Big Knife - Unsheath 2', db=-5, cut=.4, back=True, at=-.0)]
@cue('clatter', 5, -21)
def _(i): return [R(pick(i, 'k/metalPot2', 'w/tools_04', 's/dishes_01', 'w/wood_falling_06', 's/pot_02'), db=0, cut=.4), R(f'i/{pick(i, "Tin_medium", "Wood_light", "Plank_medium")}_00{i % 5}', at=.05, db=-3)]
@cue('found', 1, -18, .15)
def _(i): return [R('k/metalPot1', db=-4, cut=.4), N('glock', 'A5', 0, .5, .6, -2), N('glock', 'D6', .08, .8, .7, -1), R('r/item_gem_04', at=.02, db=-8)]
@cue('stitch', 3, -23, .12)
def _(i): return [R(f'k/cloth{pick(i, 2, 4, 2)}', db=-3, st=6, cut=.2), R(f'c/cardSlide{pick(i, 4, 7, 6)}', db=-6), N('harp', pick(i, 'D5', 'F#5', 'A5'), .01, .5, .5, 0)]
@cue('mend', 1, -18, .3)
def _(i): return [N('harp', n, k * .055, 1.2, .55, -1) for k, n in enumerate(['D4', 'A4', 'D5', 'F#5', 'A5', 'D6'])] + [N('glock', 'A5', .3, 1., .4, -5), N('glock', 'D6', .38, 1.2, .4, -5)]
@cue('lid', 1, -20, .06)
def _(i): return [R('k/metalPot3', db=0, cut=.5, fade=.3), R('i/Plate_light_000', db=-2, st=-3), R('k/cloth3', db=-6)]
@cue('clang', 3, -17, .06)
def _(i): return [R(f'i/Metal_light_00{i}', db=0), R(f'k/metalPot{i + 1}', db=-5, cut=.3), R(f'i/Plate_light_00{i}', db=-1)]
@cue('parry', 2, -12, .18)
def _(i): return [R(f'x/Anvil/Anvil_Hit{i + 1}_v3_rr1_Mid', cut=1.1, fade=.9, db=-2, st=pick(i, 2, 4)), R(f'i/Bell_heavy_00{i}', db=-3, cut=.8, st=5, fade=.5), R(f'i/Plate_heavy_00{i}', db=2), R('b/metal_hit_01', db=-4), thud(75, .2, db=0)]
@cue('sand', 2, -18)
def _(i): return [wind(.4, 3800, 7000, db=2, peak=.12, seed=60 + i), R(f't/stones_0{i + 2}', db=-3, st=5, cut=.3), R('air/Swish 4', db=-3), R('v/Tamb1-Shake_v1_rr1_Sum', db=-16)]
@cue('tantrum', 1, -15, .05)
def _(i): return [x for k in range(5) for x in (R(f'i/Soft_heavy_00{k}', at=k * .13, db=0), R(f'k/footstep0{k}', at=k * .13, db=-3), thud(78, .12, at=k * .13, db=-1))] + [wind(.7, 2200, 5200, at=.1, db=-7, peak=.4, seed=66)]
@cue('rise', 1, -20, .1)
def _(i): return [R('k/clothBelt', db=-6), R('k/creak2', db=-5, st=-4), wind(.95, 180, 900, db=2, peak=.85, q=1.1, seed=70), R('v/susCymb1-cresc-Short_v1', db=-6, cut=.95)]
@cue('paid', 1, -8, .2)
def _(i): return [R('v/BDrumNewhit_v6_rr1_Sum', db=4, cut=1.6, fade=1.), thud(42, .9, db=5), R('i/Plate_heavy_000', db=2, st=-5), R('i/Metal_heavy_002', db=1), R('b/wood_breaking_04', db=-1), R('w/metal_falling_01', at=.05, db=-5), R('r/item_coins_04', at=.14, db=-5), R('v/cymbal-crash1_mf_rr1', db=-3, cut=1.5, fade=1.2), R('b/rock_falling_03', at=.1, db=-5)]
@cue('slap', 1, -13)
def _(i): return [R('melon/Slap the Melon 1', db=2), R('l/splash_10', db=0), R('l/slime_12', at=.03, db=-3)]

# ---- what foes do
@cue('ouch', 4, -20)
def _(i): return [R(f'i/Soft_medium_00{i}', db=2), R(f'k/cloth{i + 1}', db=-5, cut=.15), R(f'i/Generic_light_00{i}', db=2), R(f'k/chop', db=-3, st=-i)]
@cue('slam', 2, -12, .08)
def _(i): return [thud(50, .5, db=4), R(f'i/Punch_heavy_00{i + 3}', db=2), R(f'b/rock_breaking_0{i + 1}', db=-1), R('i/Soft_heavy_004', db=2, st=-3)]
@cue('red', 1, -17, .25)
def _(i): return [N('bone_stac', 'D3', 0, .25, .9, 0), N('bone_stac', 'D#3', 0, .25, .9, -1), N('bsn_stac', 'D2', 0, .3, .9, -2), N('bone_stac', 'D3', .17, .3, .95, 1), N('bone_stac', 'G#3', .17, .3, .95, 0), thud(55, .4, at=.17, db=0)]
@cue('violet', 1, -20, .35)
def _(i): return [N('vln_trem', 'D5', .05, 1.1, .5, 0), N('vln_trem', 'G#5', .05, 1.1, .5, -2), N('vla_trem', 'C#4', .05, 1.1, .5, -1), R('t/glass_05', db=-10, back=True), wind(1.2, 300, 900, db=-7, seed=77)]
@cue('drain', 2, -23, .2)
def _(i): return [wind(.55, 1500, 320, db=0, peak=.3, q=.5, seed=80 + i), R(f't/glass_0{i + 2}', db=-9, back=True, st=-5)]
@cue('broken', 1, -13, .2)
def _(i): return [R('b/glass_breaking_06', db=2), R('i/Glass_heavy_002', db=1), R('b/glass_falling_02', at=.1, db=-5), N('glock', 'E6', .0, .8, .7, -7), N('glock', 'B5', .05, .8, .7, -7), thud(80, .2, db=0)]
@cue('stagger', 1, -12, .2)
def _(i): return [R('i/Bell_heavy_002', db=0, cut=1.1, fade=.8, st=-2), R('i/Punch_heavy_004', db=3), R('b/wood_breaking_03', db=-3), thud(56, .4, db=3), R('v/susCymb1-hit_mp_rr1', db=-8, cut=1., fade=.8), R('paper/Paper Flutter', at=.05, db=-9, cut=.8)]
@cue('perfect', 1, -15, .3)
def _(i): return [N('tpt_stac', n, k * .07, .3, .85, -2) for k, n in enumerate(['A4', 'D5', 'F#5'])] + [N('glock', 'A5', .14, .9, .7, -2), N('glock', 'D6', .21, 1., .8, -1)]
@cue('spike', 1, -20)
def _(i): return [R('i/Metal_light_003', db=0, st=3), R('knife/Big Knife - Tap 1', db=-3)]
@cue('fall', 3, -18, .04)
def _(i): return [R(f'i/Soft_heavy_00{i}', db=1, st=-2), R(f'k/dropLeather', at=.02, db=-2, st=-i), R(f'k/handleCoins2', at=.12, db=-6, st=i - 1), R(f'c/chipsHandle{pick(i, 2, 4, 6)}', at=.17, db=-9)]
@cue('arrive', 1, -10, .3)
def _(i): return [R('x/Gong 1/gong_f', db=2, cut=2.6, fade=2.), R('v/BDrumNewhit_v6_rr1_Sum', db=3, cut=1.4, fade=.9), thud(40, .9, db=4), R('n/roar_05', at=.12, db=-3, st=-7, lo=70), R('b/rock_falling_01', at=.1, db=-8)] + [N('bones', n, 0, 1.1, .95, -4) for n in ('D3', 'A3', 'D4')] + [N('tuba', 'D2', 0, 1.2, .9, -2)]
@cue('bossfall', 1, -9, .2)
def _(i): return [R('v/BDrumNewhit_v7_rr1_Sum', db=4, cut=1.5, fade=1.), thud(40, 1., db=5), R('b/rock_breaking_02', db=0), R('v/cymbal-crash1_mf_rr2', db=-3, cut=1.8, fade=1.5), R('n/die_03', db=-6, st=-9), R('r/item_coins_04', at=.35, db=-3), R('k/handleCoins', at=.5, db=-4), R('k/handleCoins', at=.85, db=-7, st=2)]

# ---- the great and the sad
def chord(who, notes, at, secs, vel, db): return [N(who, n, at, secs, vel, db) for n in notes]
@cue('level', 1, -14, .35)
def _(i):  # up the stair and in at the door, with a cheeky sixth on top
    run = [N('tpt_stac', n, k * .1, .14, .85, 0) for k, n in enumerate(['F4', 'A4', 'C5'])]
    return run + chord('trumpets', ['F4', 'A4', 'D5', 'F5'], .32, .75, .9, -3) + chord('horns', ['F3', 'C4'], .32, .8, .9, -3) + [N('tuba', 'F2', .32, .7, .8, -3)] + [N('harp', n, .32 + k * .035, 1.2, .6, -4) for k, n in enumerate(['F4', 'A4', 'C5', 'D5', 'F5', 'A5', 'C6'])] + [N('glock', 'F5', .56, 1., .6, -4), R('v/susCymb1-hit_mp_rr1', at=.32, db=-9, cut=1.2, fade=1.)]
@cue('win', 1, -12, .4)
def _(i):
    b = chord('trumpets', ['A4', 'D5'], 0, .16, .95, -1) + chord('trumpets', ['A4', 'D5'], .2, .1, .85, -2) + chord('trumpets', ['A4', 'D5'], .33, .1, .85, -2) + chord('trumpets', ['A#4', 'F5'], .47, .42, .95, -1) + chord('trumpets', ['C5', 'G5'], .95, .42, .95, -1) + chord('trumpets', ['D5', 'F#5', 'A5'], 1.45, 1.3, 1., -1)
    c = chord('bones', ['D3', 'F#3', 'A3'], 0, .4, .9, -3) + chord('bones', ['A#2', 'D3', 'F3'], .47, .42, .9, -3) + chord('bones', ['C3', 'E3', 'G3'], .95, .42, .9, -3) + chord('bones', ['D3', 'A3'], 1.45, 1.3, .95, -3) + chord('horns', ['D4', 'F#4'], 1.45, 1.3, .95, -3)
    return b + c + [N('tuba', n, t, .4 if t < 1.4 else 1.3, .9, -3) for n, t in (('D2', 0), ('A#1', .47), ('C2', .95), ('D2', 1.45))] + [N('glock', n, 1.45 + k * .07, 1.2, .7, -5) for k, n in enumerate(['D5', 'F#5', 'A5', 'D6'])] + [R('v/cymbal-crash1_mf_rr1', at=1.45, db=-5, cut=1.6, fade=1.4), R('v/BDrumNewhit_v5_rr1_Sum', at=1.45, db=0, cut=1.2, fade=.8)]
@cue('down', 1, -16, .3)
def _(i):  # he will be fine
    return [N('bones', 'F#3', .1, .26, .7, 0), N('bones', 'F3', .44, .26, .7, 0), N('bones', 'E3', .78, .26, .7, 0)] + [N('bones', 'D#3', 1.12, .95, .75, 1), N('bassoon', 'D#2', 1.12, .95, .8, -2), N('vc_pizz', 'D#2', 2.15, .5, .8, 0), R('i/Soft_heavy_000', db=2), R('k/metalPot2', at=.05, db=-8)]
@cue('learn', 1, -17, .4)
def _(i): return [N('harp', n, k * .045, 1.4, .55, -1) for k, n in enumerate(['A3', 'D4', 'E4', 'G#4', 'B4', 'E5', 'G#5', 'B5', 'E6'])] + [N('vibes', 'E5', .4, 1., .6, -2), N('vibes', 'B4', .4, 1., .5, -4), R('k/bookOpen', db=-4)]
@cue('mark', 1, -21, .15)
def _(i): return [R('book/Mech Pencil Lines 1', cut=.16, fade=.04, db=0, st=-3), N('glock', 'A5', .16, .6, .5, -2), N('glock', 'E6', .24, .8, .5, -3)]
@cue('find', 1, -16, .3)
def _(i): return [R('k/clothBelt2', db=-3), R('i/Bell_heavy_004', at=.14, db=-9, cut=.6, st=7, fade=.5)] + [N('harp', n, .14 + k * .05, 1.2, .6, -1) for k, n in enumerate(['G4', 'C5', 'E5', 'A5', 'D6'])] + [N('clarinet', 'A4', .4, .5, .6, -5)]
@cue('ready', 1, -15, .45)
def _(i): return [R('x/Gong 1/gong_mf', db=0, cut=2.2, fade=1.8)] + [N('horns', 'D3', .05, .5, .8, -1), N('horns', 'A3', .5, 1.1, .85, 0), N('horns', 'D3', .5, 1.1, .8, -3)]
@cue('toll', 1, -20, .4)
def _(i): return [N('bells', 'D4', 0, 1.7, .6, 0), R('paper/Caress Paper', cut=.5, db=-9)]

# ---- work
@cue('splash', 3, -17)
def _(i): return [R(f'l/splash_{pick(i, "08", "02", "12")}', db=0), R(f'l/slime_{pick(i, "08", "05", "14")}', at=.05, db=-6), R('air/Swish 1', db=-7)]
@cue('pick', 4, -18, .05)
def _(i): return [R(f'i/Mining_00{i}', db=0, cut=.28), R(f'x/Anvil/Anvil_Hit{i % 3 + 1}_v1_rr1_Mid', cut=.2, db=-10, fade=.18, st=4), R(f't/stones_0{i % 3 + 1}', at=.05, db=-9)]
@cue('hammer', 4, -20, .06)
def _(i): return [R(f'x/Anvil/Anvil_Hit{i % 3 + 1}_v{pick(i, 2, 1, 2, 1)}_rr1_Mid', cut=.4, db=-3, fade=.35), R(f'w/hammer_0{i + 1}', db=0)]
@cue('through', 1, -12, .12)
def _(i): return [R('b/rock_breaking_02', db=1), R('b/rock_breaking_01', at=.12, db=0), R('b/rock_falling_03', at=.25, db=-3), R('i/Mining_004', db=1), thud(50, .5, db=3), R('r/item_coins_04', at=.3, db=-6)]
@cue('made', 1, -15, .25)
def _(i): return [R('x/Anvil/Anvil_Hit2_v3_rr1_Mid', cut=.8, db=-2, fade=.7)] + [N('glock', n, .18 + k * .08, .9, .6, -2) for k, n in enumerate(['C5', 'E5', 'A5', 'D6'])] + [N('harp', 'F3', .18, 1.2, .6, -3), N('harp', 'C4', .18, 1.2, .6, -3)]

# ---- the storybook
@cue('curtain', 2, -17, .06, 1.15)
def _(i):  # heavy cloth dragged shut, rings running on the rail, a beat, and flung open. The game starts it as they begin to close
    run = lambda at, k, db: [R(f'r/chain_0{k}', at=at, db=db, st=3, lo=1800), R(f'r/item_coins_01', at=at + .1, db=db - 4, st=4, lo=2500)]
    return [R('shop/Course Fabric 1', cut=.36, db=0, rise=.05, fade=.1), wind(.38, 260, 620, db=1, peak=.8, q=1., seed=90 + i), R('k/cloth1', at=.03, db=-2)] + run(.04, 1, -12) + \
        [R('i/Soft_medium_002', at=.36, db=-4)] + [wind(.55, 420, 1300, at=.42, db=4, peak=.28, q=1.1, seed=95 + i), R('shop/Course Fabric 5', at=.42, cut=.55, db=1, rise=.03, fade=.25), R(f'k/cloth{pick(i, 4, 2)}', at=.44, db=1), R('k/clothBelt', at=.44, db=-9)] + run(.45, 2, -10) + [R('r/chain_03', at=.58, db=-14, st=4, lo=2000)]
@cue('drape', 3, -20, .03, .7)
def _(i): return [wind(.2, 300, 900, db=0, peak=.8, seed=100 + i), R(f'k/cloth{pick(i, 1, 3, 1)}', db=-1, cut=.2, st=2), wind(.36, 600, 1700, at=.2, db=2, peak=.25, seed=104 + i), R(f'k/cloth{pick(i, 4, 2, 4)}', at=.21, db=1, st=1), R(f'k/bookFlip{i + 1}', at=.27, db=-5)]
@cue('page', 4, -21)
def _(i): return [R(pick(i, 'k/bookFlip1', 'k/bookFlip2', 'k/bookFlip3', 'c/cardTakeOutPackage1'), db=0), R(f'c/cardSlide{pick(i, 7, 4, 8, 7)}', at=.04, db=-9)]
@cue('parchment', 5, -21, .02, .5)
def _(i): return [R(pick(i, 's/paper_01', 's/paper_02', 's/paper_03', 's/paper_04', 'shop/Shoofing Papers 1'), db=0, cut=.42, fade=.15, st=pick(i, -2, -1, -3, -3, 0), hi=9000), R(f'c/cardPlace{i % 4 + 1}', at=.02, db=-7)]
@cue('unroll', 1, -20, .05, 1.)
def _(i): return [R('paper/Paper Flutter 3', cut=.7, db=-2, fade=.3), R('s/paper_04', at=.05, db=-2, st=-4), wind(.6, 500, 1500, db=-5, peak=.4, seed=111)]
@cue('tap', 4, -25)
def _(i): return [R(f'k/bookPlace{i % 3 + 1}', db=0, st=pick(i, 2, 3, 1, 4)), R(f'i/Wood_light_00{i}', db=-7)]
@cue('quill', 4, -25)
def _(i): return [R(f'book/{pick(i, "Mech Pencil Lines 1", "Mech Pencil Lines 2", "Pen Cap Lines 1", "Fine Felt Tip Lines")}', cut=.17, fade=.05, db=0, st=-2), R(f'c/cardSlide{pick(i, 6, 8, 5, 6)}', db=-8)]
@cue('choose', 3, -20)
def _(i): return [R(f'k/handleSmallLeather{pick(i, "", 2, "")}', db=0), R(f'k/beltHandle{i % 2 + 1}', at=.05, db=-7), R(f'i/Generic_light_00{i}', db=-4), R('k/metalLatch', at=.09, db=-10)]
@cue('coins', 3, -19)
def _(i): return [R(f'k/handleCoins{pick(i, "", 2, 2)}', db=0, cut=.6), R(f'c/chipsStack{i + 1}', db=-3), R(f'r/item_coins_0{pick(i, 3, 1, 2)}', at=.05, db=-5)]
def _(i): return [R('paper/Paper Flutter', cut=.8, db=-6), wind(.8, 300, 1400, db=-4, peak=.4, seed=120)] + [N('harp', n, .1 + k * .06, 1.6, .6, -1) for k, n in enumerate(['D3', 'A3', 'D4', 'E4', 'F4', 'A4', 'D5', 'E5', 'A5'])] + [N('violins', 'D5', .62, 1.1, .5, -3), N('violins', 'A4', .62, 1.1, .5, -4), N('horns', 'D4', .62, 1.1, .5, -4), N('horns', 'F4', .62, 1.1, .5, -5)]
@cue('card', 1, -17, .4, 2.6)
def _(i): return [R('paper/Paper Flutter', cut=.8, db=-6), wind(.8, 300, 1400, db=-4, peak=.4, seed=120)] + [N('harp', n, .1 + k * .06, 1.6, .6, -1) for k, n in enumerate(['D3', 'A3', 'D4', 'E4', 'F4', 'A4', 'D5', 'E5', 'A5'])] + [N('violins', 'D5', .62, 1.1, .5, -3), N('violins', 'A4', .62, 1.1, .5, -4), N('horns', 'D4', .62, 1.1, .5, -4), N('horns', 'F4', .62, 1.1, .5, -5)]
@cue('stamp', 1, -15)
def _(i): return [R('i/Plank_medium_000', db=1), R('k/bookPlace1', db=0), R('i/Punch_medium_002', db=0), R('s/paper_01', at=.02, db=-9), thud(95, .12, db=-2)]


# ----
def build(name, i, ir):
    f, _, level, room, secs = CUES[name]; lay = f(i); first = min(0, min(a for a, _ in lay)); n = int((max(a + len(x) / SR for a, x in lay) - first + (1.1 if room else 0)) * SR) + 8; x = np.zeros(n)
    for a, y in lay: k = int((a - first) * SR); x[k:k + len(y)] += y
    x = x[int(-first * SR):]; x[:88] *= np.linspace(0, 1, 88)
    if room: x = x + fftconvolve(sosfilt(butter(2, 200, 'high', fs=SR, output='sos'), x), ir)[:len(x)] * room * 1.6
    x = sosfilt(butter(2, 45, 'high', fs=SR, output='sos'), x)
    # as the ear weighs it: less for the deep, more for the bright
    ear = sosfilt(butter(1, 160, 'high', fs=SR, output='sos'), x); ear = ear + .5 * sosfilt(butter(1, 1800, 'high', fs=SR, output='sos'), ear)
    x = x * (10 ** (level / 20) / loud(ear, 90)); x = np.where(np.abs(x) > .7, np.sign(x) * (.7 + .28 * np.tanh((np.abs(x) - .7) / .28)), x)
    e = np.abs(x); far = np.where(e > max(.0025, e.max() * .012))[0][-1] + 1; end = min(far, int((secs or 9) * SR)); x = x[:end]; k = min(end // 3, int(.09 * SR)); x[end - k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return x


def main():
    ir = hall(1.7, 9).mean(1); ir = ir / np.sqrt((ir ** 2).sum()) * .5; pieces, where, t = [], {}, 0.
    # a click to begin with. Decoders pad an mp3 by different amounts, and this is how the game finds out by how much
    head = np.zeros(int(.25 * SR)); head[int(.1 * SR):int(.1 * SR) + 24] = np.hanning(24) * .9; pieces.append(head); t = len(head)
    keep = os.environ.get('SOUND_WORK', '/home/user/snd/out') + '/fx'; os.makedirs(keep, exist_ok=True)
    for name, (_, n, *_r) in CUES.items():
        for i in range(n):
            x = build(name, i, ir); sf.write(f'{keep}/{name}-{i}.wav', x, SR); where.setdefault(name, []).append([round(t / SR, 4), round(len(x) / SR, 3)])
            x = np.concatenate([x, np.zeros(int(.06 * SR))]); pieces.append(x); t += len(x)
    all_ = np.concatenate(pieces); w = f'{keep}/../effects.wav'; sf.write(w, all_, SR); out = f'{HERE}/../../public/sound/effects.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', out], check=True)
    open(f'{HERE}/../../src/sound/effects.json', 'w').write('{\n' + ',\n'.join(f' "{k}": {json.dumps(v)}' for k, v in where.items()) + '\n}\n')
    print(len(where), 'sounds,', len(pieces) - 1, 'takes,', round(t / SR, 1), 's,', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__': main()
