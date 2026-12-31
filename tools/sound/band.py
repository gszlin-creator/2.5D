"""Turns written parts into a recording: a little human unevenness, seats on a stage, one hall round everyone, and a finished level."""
import glob, os, re
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from players import LIB, SR, load, make, midi, onset, seat
import soxr

# ---- drums, each a pile of recordings from soft to loud. mics: folders to add together, with their gains
R, W, P1 = 'rusty/Samples/', 'swirly/Samples/wet/', 'vsco/Percussion/'
KIT = {
    'kick': dict(at=R + 'kick_24/kick/{m}/k_vl{v}_rr{r}.flac', mics={'kick': 1, 'oh': .5}, v=(1, 14), r=4, pan=0, send=.05),
    'snare': dict(at=R + 'snare_14/center/{m}/sn_center_vl{v}_rr{r}.flac', mics={'top': .8, 'oh': .8, 'btm': .3}, v=(1, 10), r=4, pan=.05, send=.12),
    'stick': dict(at=R + 'snare_14/sidestick/{m}/sn_ss_vl{v}_rr{r}.flac', mics={'top': .8, 'oh': .8}, v=(1, 4), r=4, pan=.05, send=.16),
    'hat': dict(at=R + 'hihat_14/tc/{m}/ht_tc_vl{v}_rr{r}.flac', mics={'cl': .6, 'oh': 1}, v=(1, 8), r=4, pan=-.28, send=.06),
    'hatopen': dict(at=R + 'hihat_14/ho/{m}/ht_ho_vl{v}_rr{r}.flac', mics={'cl': .6, 'oh': 1}, v=(1, 4), r=4, pan=-.28, send=.06, cut=.35),
    'ride': dict(at=W + 'ride/ride_vl{v}_rr{r}.wav', mics={'': 1}, v=(1, 15), r=4, pan=.3, send=.1),
    'crash': dict(at=W + 'crash/crash_vl{v}_rr{r}.wav', mics={'': 1}, v=(1, 12), r=4, pan=-.35, send=.2),
    'brush': dict(at=W + 'snare_main/snare_hit_vl{v}_rr{r}_top.wav', mics={'': 1}, v=(1, 12), r=4, pan=.05, send=.12),
    'stir': dict(at=W + 'snare_stir/stir_dl{v}_rr{r}.wav', mics={'': 1}, v=(1, 4), r=4, pan=.05, send=.1),
    'foot': dict(at=W + 'hat_foot/hh_foot_vl{v}_rr{r}.wav', mics={'': 1}, v=(1, 9), r=4, pan=-.28, send=.08),
    'softkick': dict(at=W + 'marching_kick/marching_kick_vl{v}_rr{r}_reso.wav', mics={'': 1}, v=(1, 22), r=4, pan=0, send=.1),
    'tomlow': dict(at=W + 'tom_floor/tom_floor_vl{v}_rr{r}.wav', mics={'': 1}, v=(1, 9), r=3, pan=.35, send=.15),
    'tomhigh': dict(at=W + 'tom_mhi/tom_mhi_vl{v}_rr{r}.wav', mics={'': 1}, v=(1, 9), r=3, pan=-.1, send=.15),
    'bigdrum': dict(at=P1 + 'BDrumNewhit_v{v}_rr{r}_Sum.wav', mics={'': 1}, v=(1, 7), r=2, pan=.1, send=.5),
    'suspend': dict(at=P1 + 'susCymb1-cresc-{v}_v1.wav', mics={'': 1}, v=['Short', 'Median', 'Long'], r=1, pan=-.2, send=.4),
    'cymbal': dict(at=P1 + 'susCymb1-hit_{v}_rr{r}.wav', mics={'': 1}, v=['pp', 'mp', 'f', 'fff'], r=2, pan=-.2, send=.4),
    'clash': dict(at=P1 + 'cymbal-crash1_{v}_rr{r}.wav', mics={'': 1}, v=['pp', 'mp', 'mf'], r=2, pan=-.1, send=.4),
    'tri': dict(at=P1 + 'Triangle6-Hit_v{v}_rr{r}_Sum.wav', mics={'': 1}, v=(1, 2), r=2, pan=.45, send=.4),
    'shakedown': dict(at='vcsl/Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerLowFaster_Down_rr{r}.wav', mics={'': 1}, v=(1, 1), r=2, pan=-.4, send=.12),
    'shakeup': dict(at='vcsl/Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerLowFaster_Up_rr{r}.wav', mics={'': 1}, v=(1, 1), r=2, pan=-.4, send=.12),
    'conga': dict(at=P1 + 'Conga-HitN_v{v}_rr{r}_Sum.wav', mics={'': 1}, v=(1, 3), r=2, pan=.4, send=.15),
    'tumba': dict(at=P1 + 'Tumba-HitN_v{v}_rr{r}_Sum.wav', mics={'': 1}, v=(1, 3), r=2, pan=.45, send=.15),
    'quinto': dict(at=P1 + 'Quinto-Tap1_v1_rr{r}_Sum.wav', mics={'': 1}, v=(1, 1), r=2, pan=.35, send=.15),
    'roll': dict(at=P1 + 'Snare2-rollNS_v{v}_rr1_Sum.wav', mics={'': 1}, v=[1, 3, 5], r=1, pan=.1, send=.35),
}
waves = {}


def struck(kind, vel, n):
    k = KIT[kind]; v = k['v']; vs = v if isinstance(v, list) else list(range(v[0], v[1] + 1))
    lay = vs[min(len(vs) - 1, int(vel * len(vs)))]; r = n % k['r'] + 1; key = (kind, lay, r)
    if key not in waves:
        x = None
        for m, g in k['mics'].items():
            f = os.path.join(LIB, k['at'].format(m=m, v=lay, r=r))
            if not os.path.exists(f):
                f = sorted(glob.glob(re.sub(r'_rr\d', '_rr*', f).replace('[', '[[]')))[0]
            y = load(f) * g; x = y if x is None else x[:min(len(x), len(y))] + y[:min(len(x), len(y))]
        if kind != 'suspend' and kind != 'stir': x = x[max(0, onset(x, .1) - 100):]
        pk = np.abs(x).max(); x = x * (.4 / pk); waves[key] = x[:int(9 * SR)]
    x = waves[key]
    if 'cut' in k: c = int(k['cut'] * SR); x = x[:c] * np.linspace(1, 0, c)[:, None] ** .7
    return seat(x, k['pan'], .8) * (.1 + .9 * vel ** 1.4)


TIMPS = {41.46: 1, 46.81: 2, 49.48: 3, 52.42: 4, 54.56: 5}
def timp(pitch, vel, roll=0):
    near = min(TIMPS, key=lambda q: abs(q - pitch)); d = TIMPS[near]; s = 2 ** ((pitch - near) / 12)
    if roll: x = load(sorted(glob.glob(f'{LIB}/vsco/Percussion/Timpani/Rolls/Timpani{d}_Roll_v*'))[0 if vel < .6 else -1])
    else: x = load(f'{LIB}/vsco/Percussion/Timpani/Timpani{d}_Hit_v{3 if vel < .75 or d == 1 else 4}_rr{1 + int(vel * 97) % 2}_Sum.wav')
    x = x[max(0, onset(x, .1) - 64):]; x = soxr.resample(x, SR * s, SR) * (.4 / np.abs(x).max())
    if roll: n = int(roll * SR); x = x[:n] * np.linspace(.15, 1, min(n, len(x)))[:, None] ** 1.5
    return seat(x, .15, .7) * (.1 + .9 * vel ** 1.4)


def hall(secs=2.3, seed=4):
    """A stone hall: a few early echoes off the walls, then a tail in which the top dies first."""
    g = np.random.default_rng(seed); n = int(secs * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for lo, hi, rt in ((60, 250, 1.0), (250, 1000, 1.05), (1000, 3000, .9), (3000, 7000, .6), (7000, 14000, .33)):
        b = sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), g.standard_normal((n, 2)), axis=0); out += b * np.exp(-6.9 * t / (secs * rt))[:, None]
    out *= np.minimum(1, t / .03)[:, None] ** .7; pre = int(.02 * SR); out = np.concatenate([np.zeros((pre, 2)), out])
    for k in range(9): i = int((.011 + .0085 * k + .004 * g.random()) * SR); out[i, k % 2] += 9 * .8 ** k * g.choice([-1, 1])
    return (out / np.sqrt((out ** 2).sum(0))).astype('float32')


def part(job):
    """One player's whole part, dry."""
    name, notes, beat, total, seed = job; g = np.random.default_rng(seed); out = np.zeros((int(total * SR), 2), 'float32')
    drum = name in KIT or name == 'timpani'; p = None if drum else make(name)
    loose = {'violins': .012, 'violins2': .014, 'violas': .014, 'celli': .012, 'guitar': .006, 'kick': .003, 'snare': .003}.get(name, .005 if drum else .009)
    for i, n in enumerate(sorted(notes, key=lambda n: n[0])):
        at, dur, pitch, vel = n[:4]; shape = n[4] if len(n) > 4 else None
        t = at * beat + g.normal(0, loose); vel = float(np.clip(vel + g.normal(0, .025), .03, 1))
        if name == 'timpani': x = timp(pitch, vel, dur * beat if dur > 1.6 else 0)
        elif drum:
            x = struck(name, vel, i)
            if name == 'suspend': a = np.abs(x).max(1); t = (at + dur) * beat - np.argmax(a > a.max() * .8) / SR  # it swells into the beat it is written to end on
        else: t -= p.lead; x = seat(p.play(pitch, dur * beat + p.lead * .6, vel, shape), p.pan, p.width)
        a = int(t * SR)
        if a < 0: x = x[-a:]; a = 0
        x = x[:max(0, len(out) - a)]; out[a:a + len(x)] += x
    send = KIT[name]['send'] if name in KIT else .35 if name == 'timpani' else p.send
    return name, out, send


def eq(x, lo=None, hi=None):
    if lo: x = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(2, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x


LOWCUT = {'bass': 35, 'kick': 30, 'bigdrum': 30, 'timpani': 35, 'basses': 32, 'tuba': 35, 'celli': 60, 'piano': 90, 'rhodes': 130, 'guitar': 110, 'violins': 170, 'violins2': 170, 'violas': 120, 'horns': 90, 'harp': 100, 'bells': 120, 'softkick': 35, 'bones': 60}


def record(parts, mix, bpm, beats, tail=4., seed=1, wet=1., only=None):
    """parts: {player: notes}. mix: {player: dB}. Returns (stereo sound, {player: its own share})."""
    beat = 60 / bpm; total = beats * beat + tail
    jobs = [(k, v, beat, total, seed * 100 + i) for i, (k, v) in enumerate(parts.items()) if v and (not only or k in only)]
    dry = np.zeros((int(total * SR), 2)); room = np.zeros_like(dry); stems = {}
    with ProcessPoolExecutor(4) as ex:
        for name, x, send in ex.map(part, jobs):
            x = eq(x, LOWCUT.get(name, 150)) * 10 ** (mix.get(name, 0) / 20); dry += x; room += x * send; stems[name] = x
    ir = hall(); back = np.stack([fftconvolve(eq(room[:, c], 180), ir[:, c])[:len(dry)] for c in (0, 1)], 1)
    return dry + back * wet, stems
