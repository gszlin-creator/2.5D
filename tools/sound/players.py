"""The orchestra: free recordings of real instruments (all CC0 but one, see CREDITS.md), and how each is played.

A player turns (pitch, seconds, loudness) into sound. Every recording is measured once: where the note really starts, and how
far it is from true pitch, because a library's own labels are not to be trusted with either."""
import glob, hashlib, json, os, re
import numpy as np
import soundfile as sf
import soxr

SR = 44100
LIB = os.environ.get('SOUND_LIB', '/home/user/snd/lib')
CACHE = os.environ.get('SOUND_CACHE', '/home/user/snd/cache')
os.makedirs(CACHE, exist_ok=True)
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    """'F#4' or 'Bb3' to a number. C4 is 60."""
    m = re.fullmatch(r'([A-Ga-g])([#b]?)(-?\d)', name)
    return STEP[m[1].upper()] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)


def load(path):
    x, sr = sf.read(path, dtype='float32', always_2d=True)
    if sr != SR: x = soxr.resample(x, sr, SR)
    return x if x.shape[1] == 2 else np.repeat(x, 2, 1)


def pitch_of(x, guess):
    """Cents away from `guess` (a midi number), searched a semitone and a half either side. None if unsure."""
    m = x.mean(1); n = min(len(m), int(1.2 * SR)); m = m[int(.12 * SR):n]
    if len(m) < 4096: m = x.mean(1)
    m = m * np.hanning(len(m)); f = np.abs(np.fft.rfft(m, 1 << 18)); hz = np.fft.rfftfreq(1 << 18, 1 / SR)
    cents = np.arange(-150, 151, 2.); f0 = 440 * 2 ** ((guess - 69 + cents / 100) / 12); s = np.zeros(len(cents))
    for h in range(1, 7):
        if f0[0] * h < 9000: s += np.interp(f0 * h, hz, f) / h ** .5
    k = int(s.argmax()); return None if k in (0, len(s) - 1) else float(cents[k])


def octave_of(x, name):
    """The library's label, or the octave above or below it: whichever has the energy."""
    m = x.mean(1)[:int(1.5 * SR)]; m = m * np.hanning(len(m)); n = 1 << 18; F = np.fft.rfft(m, n); ac = np.fft.irfft(np.abs(F) ** 2)
    best = None
    for o in (-12, 0, 12, 24):
        f = 440 * 2 ** ((name + o - 69) / 12); lag = SR / f; w = ac[int(lag * .97):int(lag * 1.03) + 2].max() / ac[0]
        best = max(best or (-1, 0), (w + o * .0004, o))
    return best[1]


def onset(x, thr=.12):
    """Where the note has started to speak."""
    e = np.abs(x).max(1); w = 128; e = e[:len(e) // w * w].reshape(-1, w).max(1); p = e.max()
    return int(np.argmax(e > p * thr)) * w


class Player:
    """files: a pattern. rx: finds note, and optionally v(elocity) and r(ound robin), in a file's name.
    shift: octaves the labels are out by. lead: seconds of slow attack to start early by. rel: seconds to let go."""
    def __init__(self, files, rx, shift=0, rel=.18, lead=0., gain=0., pan=0., width=1., send=.25, bright=0., tune=True, seat=None, soft=None, keep=None, thr=.12):
        self.rel, self.lead, self.gain, self.pan, self.width, self.send, self.bright = rel, lead, 10 ** (gain / 20), pan, width, send, bright
        self.count = 0; self.bank = {}; self.waves = {}; self.tuned = tune; self.thr = thr
        found = sorted(glob.glob(os.path.join(LIB, files.replace('[', '[[]')))); assert found, files
        for f in found:
            m = re.search(rx, os.path.basename(f))
            if not m or (keep and not re.search(keep, f)): continue
            g = m.groupdict(); n = midi(g['note']) + 12 * shift; self.bank.setdefault(n, {}).setdefault(int(g.get('v') or 1), []).append(f)
        assert self.bank, files
        self.notes = np.array(sorted(self.bank))
        key = hashlib.md5((files + rx + str(shift) + str(thr) + 'v3').encode()).hexdigest(); p = f'{CACHE}/{key}.json'
        if os.path.exists(p): self.facts = json.load(open(p))
        else:
            self.facts = {}
            for n, vs in self.bank.items():
                for v, fs in vs.items():
                    for f in fs:
                        x = load(f); a = onset(x, thr); q = x[a:]
                        r = np.sqrt((q[:int(1.5 * SR)] ** 2).mean()) + 1e-6
                        self.facts[f] = [a, (pitch_of(q, n) or 0.) if tune else 0., float(r), float(np.abs(q).max())]
            json.dump(self.facts, open(p, 'w'))
        # layers are levelled, so that loudness is ours to decide and only the colour comes from how hard it was played
        self.ref = {n: np.median([self.facts[f][2] for fs in vs.values() for f in fs]) for n, vs in self.bank.items()}

    def wave(self, f, semis):
        k = (f, round(semis, 2))
        if k not in self.waves:
            x = load(f); a, _, r, _ = self.facts[f]; x = x[max(0, a - 64):]; x = x * (.08 / r); x[:64] *= np.linspace(0, 1, 64)[:, None]
            if self.lead:  # every bow and breath reaches the note at the same moment, whoever was slow in the recording
                e = np.convolve(np.abs(x[:int(1.3 * SR)]).max(1), np.ones(600) / 600, 'same'); late = int(np.argmax(e > np.median(e[int(.5 * SR):int(1.2 * SR)]) * .6)) - int((self.lead - .012) * SR)
                if late > 0: x = x[late:].copy(); n = int(.03 * SR); x[:n] *= np.linspace(0, 1, n)[:, None]
                else: x = np.concatenate([np.zeros((-late, 2), 'float32'), x])
            q = 2 ** (semis / 12); self.waves[k] = soxr.resample(x, SR * q, SR, 'HQ') if abs(semis) > .01 else x
            self.waves[k] = self.waves[k].astype('float32')
        return self.waves[k]

    def play(self, pitch, secs, vel, shape=None):
        """vel 0 to 1. shape: loudness over the note, a list of (0..1, gain)."""
        n = int(self.notes[np.abs(self.notes - pitch - .1).argmin()]); vs = self.bank[n]; ks = sorted(vs); at = min(.999, vel) * len(ks); fs = vs[ks[int(at)]]
        self.count += 1; f = fs[self.count % len(fs)]; x = self.wave(f, pitch - n - self.facts[f][1] / 100)
        want = int((secs + self.rel) * SR)
        if len(x) < want and secs > 1.5:  # hold it longer: go back into the steady part, faded across
            a, b = int(len(x) * .3), int(len(x) * .72); fade = int(.25 * SR); out = x[:b].copy()
            while len(out) < want:
                nxt = x[a:b].copy(); k = np.sin(np.linspace(0, np.pi / 2, fade))[:, None]; out[-fade:] = out[-fade:] * k[::-1] + nxt[:fade] * k; out = np.concatenate([out, nxt[fade:]])
            x = out
        x = x[:want].copy(); r = min(len(x), int(self.rel * SR)); x[len(x) - r:] *= (np.cos(np.linspace(0, np.pi, r)) * .5 + .5)[:, None] ** 1.3
        if shape: x *= np.interp(np.linspace(0, 1, len(x)), *zip(*shape))[:, None]
        return x * (self.gain * (.12 + .88 * vel ** 1.5))


def seat(x, pan, width):
    """Where he sits: narrow the recording, then lean it."""
    mid = x.mean(1, keepdims=True); x = mid + (x - mid) * width; a = (pan + 1) * np.pi / 4
    return x * np.array([np.cos(a), np.sin(a)], 'float32') * 2 ** .5


V = 'vsco/'; ANY = r'(?P<note>[A-G]#?\d)'; VR = ANY + r'_v(?P<v>\d)(_[a-zA-Z]*(?P<r>\d))?'
S = 'Strings/'; W = 'Woodwinds/'; B = 'Brass/'
def make(name):
    P = Player
    return {
        'violins': lambda: P(V + S + 'Violin Section/susVib/*.wav', VR, 1, rel=.28, lead=.09, pan=-.38, send=.42),
        'violins2': lambda: P(V + S + 'Violin Section/susVib/*.wav', VR, 1, rel=.3, lead=.09, pan=-.12, send=.45, gain=-1.5),
        'violas': lambda: P(V + S + 'Viola Section/susvib/*.wav', VR, 1, rel=.3, lead=.09, pan=.18, send=.42),
        'celli': lambda: P(V + S + 'Cello Section/susvib/*.wav', VR, 1, rel=.3, lead=.08, pan=.36, send=.38),
        'basses': lambda: P(V + S + 'Solo Contrabass/SusVib/*.wav', VR, 1, rel=.3, lead=.07, pan=.3, send=.3),
        'vln_spic': lambda: P(V + S + 'Violin Section/Spic/*.wav', VR, 1, rel=.25, pan=-.36, send=.32),
        'vla_spic': lambda: P(V + S + 'Viola Section/spic/*.wav', VR, 1, rel=.25, pan=.16, send=.32),
        'vc_spic': lambda: P(V + S + 'Cello Section/spic/*.wav', VR, 1, rel=.25, pan=.36, send=.3),
        'vln_pizz': lambda: P(V + S + 'Violin Section/Pizz/*.wav', VR, 1, rel=.5, pan=-.34, send=.35),
        'vc_pizz': lambda: P(V + S + 'Cello Section/pizzT/*.wav', VR, 1, rel=.6, pan=.34, send=.35),
        'vln_trem': lambda: P(V + S + 'Violin Section/Trem/*.wav', VR, 1, rel=.3, lead=.05, pan=-.36, send=.4),
        'vla_trem': lambda: P(V + S + 'Viola Section/trem/*.wav', VR, 1, rel=.3, lead=.05, pan=.18, send=.4),
        'violin': lambda: P(V + S + 'Solo Violin/Arco Vib/*.wav', ANY + r'_(?P<x>[pf])', 0, rel=.22, lead=.06, pan=-.2, send=.35),
        'harp': lambda: P(V + S + 'Harp/*.wav', ANY, 0, rel=1.6, pan=-.5, width=.7, send=.4),
        'flute': lambda: P(V + W + 'Flute/susvib/*.wav', VR, 1, rel=.16, lead=.05, pan=-.08, width=.4, send=.4),
        'oboe': lambda: P(V + W + 'Oboe/Vib/*.wav', VR, 1, rel=.16, lead=.04, pan=.1, width=.4, send=.38),
        'clarinet': lambda: P(V + W + 'Clarinet/susLong/*.wav', VR, 1, rel=.16, lead=.05, pan=.14, width=.4, send=.38),
        'bassoon': lambda: P(V + W + 'Bassoon/vib/*.wav', VR, 1, rel=.16, lead=.04, pan=.2, width=.4, send=.35),
        'bsn_stac': lambda: P(V + W + 'Bassoon/stac/*.wav', VR, 1, rel=.12, pan=.2, width=.4, send=.32),
        'cl_stac': lambda: P(V + W + 'Clarinet/stac/*.wav', VR, 1, rel=.12, pan=.12, width=.4, send=.32),
        'fl_stac': lambda: P(V + W + 'Flute/stac/*.wav', VR, 1, rel=.12, pan=-.08, width=.4, send=.35),
        'horns': lambda: P(V + B + 'F Horn/sus/*.wav', VR, 1, rel=.25, lead=.05, pan=-.25, width=.7, send=.5),
        'trumpets': lambda: P(V + B + 'Trumpet/sus/*.wav', VR, 1, rel=.18, lead=.03, pan=.22, width=.6, send=.4),
        'tpt_stac': lambda: P(V + B + 'Trumpet/stac/*.wav', VR, 1, rel=.15, pan=.22, width=.6, send=.35),
        'tpt_mute': lambda: P(V + B + 'Trumpet/harmonM-sus/*.wav', VR, 1, rel=.16, lead=.03, pan=.05, width=.4, send=.3),
        'bones': lambda: P(V + B + 'Tenor Trombone/sus/*.wav', VR, 1, rel=.2, lead=.03, pan=.4, width=.6, send=.38),
        'bone_stac': lambda: P(V + B + 'Tenor Trombone/stac/*.wav', VR, 1, rel=.15, pan=.4, width=.6, send=.35),
        'tuba': lambda: P(V + B + 'Tuba/sus/*.wav', VR, 1, rel=.2, lead=.03, pan=.3, width=.5, send=.3),
        'glock': lambda: P(V + 'Percussion/Glock/*.wav', ANY, 1, rel=1.5, pan=-.3, width=.5, send=.4),
        'bass': lambda: P('meatbass/Samples/pizz/*.wav', r'^(?P<note>[a-g]b?\d)_vl(?P<v>\d)', 0, rel=.12, pan=.02, send=.07),
        'guitar': lambda: P('guitar/samples/*.flac', r'^' + ANY, 0, rel=.2, pan=-.24, send=.16),
        'rhodes': lambda: P('rhodes/jRhodes3d-mono/*.flac', r'__' + ANY + r'_(?P<v>\d)', 0, rel=.25, pan=.25, send=.16),
        'sax': lambda: P('vcsl/Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/*.wav', ANY + r'_var', 1, rel=.14, lead=.03, pan=.06, width=.4, send=.28),
        'vibes': lambda: P('vcsl/Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/*.wav', VR, 1, rel=.8, pan=.3, width=.7, send=.25),
        'piano': lambda: P('vcsl/Chordophones/Zithers/Grand Piano, Steinway B/Sus/*.wav', ANY + r'_vl(?P<v>\d)', 0, rel=.5, pan=0, width=.8, send=.3),
        'bells': lambda: P('vcsl/Idiophones/Struck Idiophones/Tubular Bells 1/*.wav', ANY, 0, rel=2.5, pan=.4, width=.6, send=.5),
    }[name]()
