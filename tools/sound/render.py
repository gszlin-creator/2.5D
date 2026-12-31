"""python3 render.py road job boss [--stems]: writes the music to public/sound, ready to loop."""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
import pyloudnorm
import pedalboard as pb
from band import record
from players import SR
from tunes import TUNES

OUT = os.path.join(os.path.dirname(__file__), '../../public/sound'); WORK = os.environ.get('SOUND_WORK', '/home/user/snd/out')
LEVEL = {'road': -19, 'job': -20.5, 'boss': -17.5}
JOIN = 3.  # seconds past the top of the loop at which one time round hands over to the next


def finish(x, level):
    chain = pb.Pedalboard([pb.HighpassFilter(28), pb.LowShelfFilter(110, -1), pb.PeakFilter(330, -2, .8), pb.HighShelfFilter(3500, 3), pb.Compressor(-20, 1.8, 25, 220)])
    y = chain(x.T.astype('float32'), SR).T; m = pyloudnorm.Meter(SR)
    for _ in range(2): y = y * 10 ** ((level - m.integrated_loudness(y)) / 20); y = pb.Limiter(-1.5, 120)(y.T.astype('float32'), SR).T
    # the limiter lifts to full scale of its own accord, so set the level again and leave the peaks be
    y = y * 10 ** ((level - m.integrated_loudness(y)) / 20); pk = np.abs(y).max(); return y if pk < .97 else y * .97 / pk


def looped(parts, mix, bpm, bars, intro):
    """Play it through once and a little into the second time, then cut from there back to the same place in the first."""
    beat = 60 / bpm; L = (bars - intro) * 4; more = JOIN + .5; again = {}
    for k, v in parts.items(): again[k] = v + [(n[0] + L, *n[1:]) for n in v if intro * 4 - .2 <= n[0] < intro * 4 + more / beat + 1]
    x, stems = record(again, mix, bpm, bars * 4 + more / beat, tail=.2)
    return x, stems, intro * 4 * beat + JOIN, bars * 4 * beat + JOIN


def main(names, keep):
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK, exist_ok=True)
    for name in names:
        x, stems, a, b = looped(*TUNES[name]()); x = finish(x, LEVEL[name]); A, B, f = int(a * SR), int(b * SR), int(.4 * SR)
        k = np.sin(np.linspace(0, np.pi / 2, f))[:, None]; x[B - f:B] = x[B - f:B] * k[::-1] ** 2 + x[A - f:A] * k ** 2
        x = np.concatenate([x[:B], x[A:A + int(.3 * SR)]])
        sf.write(f'{WORK}/{name}.wav', x, SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{WORK}/{name}.wav', '-map_metadata', '-1', '-ar', '32000', '-c:a', 'libmp3lame', '-b:a', '112k', '-joint_stereo', '1', f'{OUT}/{name}.mp3'], check=True)
        facts = {'from': round(A / SR, 4), 'to': round(B / SR, 4)}; p = f'{OUT}/../../src/sound/loops.json'; os.makedirs(os.path.dirname(p), exist_ok=True)
        d = json.load(open(p)) if os.path.exists(p) else {}; d[name] = facts; json.dump(d, open(p, 'w'), indent=1); print(name, facts, os.path.getsize(f'{OUT}/{name}.mp3') // 1024, 'KB')
        if keep: np.savez(f'{WORK}/{name}-stems.npz', **{k: v[::1].astype('float16') for k, v in stems.items()})


if __name__ == '__main__': main([a for a in sys.argv[1:] if a[0] != '-'] or list(TUNES), '--stems' in sys.argv)
