"""Makes the sounds of the drawn world: python tools/tones.py <folder>. Writes src/journey/tones.mp3 and src/journey/tones.json.
Needs numpy and ffmpeg. <folder>/kit and <folder>/kenney are the two packs of SOUNDS.md, unpacked. The bells are made here."""
import json, os, subprocess, sys
import numpy as np

ROOT, RATE = sys.argv[1], 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'journey')
rng = np.random.default_rng(7)   # the same file every time
cache = {}

def load(f):
    if f not in cache:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, f), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(r, np.float32).astype(float); cache[f] = x / np.abs(x).max()
    return cache[f]

def sieve(x, hp=60, lp=None):
    """Keeps what lies between hp and lp."""
    n, pad = x.shape[-1], 4096
    X, w = np.fft.rfft(x, n + pad), np.fft.rfftfreq(n + pad, 1 / RATE)
    X = X / np.sqrt(1 + (hp / np.maximum(w, 1e-3)) ** 4)
    if lp: X = X / np.sqrt(1 + (w / lp) ** 4)
    return np.fft.irfft(X, n + pad)[..., :n]

def take(f, v=1, at=0, rate=1, hp=60, lp=None, pan=0, a=0, b=None):
    """A recording, as [left, right]. v: how loud, at: when, rate: played faster, pan: -1 to 1, a, b: from, to."""
    x = load(f)[int(a * RATE):int(b * RATE) if b else None]
    if b: x = x * np.minimum(1, np.arange(len(x))[::-1] / 1500)
    if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    x = sieve(np.concatenate([np.zeros(int(at * RATE)), x]), hp, lp) * v
    return np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.414

def lay(*parts):
    y = np.zeros((2, max(p.shape[1] for p in parts)))
    for p in parts: y[:, :p.shape[1]] += p
    return y

def note(n): return 261.626 * 2 ** (n / 12)   # half steps above middle C
SCALE = [0, 2, 4, 7, 9]
def step(i): return SCALE[i % 5] + 12 * (i // 5)   # five steps in which nothing sounds wrong

def bell(n, v=1, at=0, long=1.3, pan=0, bright=1):
    """A small bar struck with a soft mallet, as in a music box."""
    f, m = note(n), int(RATE * long * 1.6); t = np.arange(m) / RATE; y = np.zeros((2, m))
    for k, loud, dies in ((1, 1, long / 3), (2.003, 0.16, long / 6), (2.76, 0.2 * bright, long / 14), (5.4, 0.06 * bright, long / 40)):
        if f * k > 9000: continue
        for side in (0, 1): y[side] += loud * np.sin(2 * np.pi * f * k * (1 + (side - 0.5) * 0.0012) * t) * np.exp(-t / dies)
    y *= np.minimum(1, t / 0.004) * np.minimum(1, (m - np.arange(m)) / 2000)
    y *= np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * 1.414 * v
    return np.concatenate([np.zeros((2, int(at * RATE))), y], 1)

def sleigh(v=1, at=0, long=0.16):
    """One shake of a strap of little bells: many of them, none at quite the same time."""
    m = int(RATE * (long + 0.35)); t = np.arange(m) / RATE; y = np.zeros((2, m))
    for _ in range(26):
        s, f, d, p, loud = abs(rng.normal(0, long / 3)), rng.uniform(2300, 5200), rng.uniform(0.03, 0.09), rng.uniform(-0.8, 0.8), rng.uniform(0.3, 1)
        u = np.maximum(0, t - s); x = loud * (np.sin(2 * np.pi * f * u) + 0.35 * np.sin(2 * np.pi * f * 1.51 * u)) * np.exp(-u / d) * np.minimum(1, u / 0.003)
        y[0] += x * np.cos((p + 1) * np.pi / 4); y[1] += x * np.sin((p + 1) * np.pi / 4)
    return np.concatenate([np.zeros((2, int(at * RATE))), sieve(y, 1200, 5200) / 7 * v], 1)

def hall(x, wet=0.25, long=1.2, dark=3200):
    """The room round it. long: until it is gone."""
    n = int(long * RATE); t = np.arange(n) / RATE
    air = sieve(rng.normal(0, 1, (2, n)), 200, dark) * np.exp(-6.9 * t / long) * np.minimum(1, t / 0.012); air /= np.sqrt((air ** 2).sum(1, keepdims=True))
    m = x.shape[1] + n; y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(air, m), m) * wet
    y[:, :x.shape[1]] += x
    return y

def heard(x):
    """As the ear weighs it (A curve)."""
    f = np.fft.rfftfreq(x.shape[1], 1 / RATE) ** 2
    return np.fft.irfft(np.fft.rfft(x) * 1.259 * 12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2)), x.shape[1])

def loudness(x):
    e = (heard(x) ** 2).mean(0); w = min(len(e), int(0.08 * RATE))
    return np.sqrt(np.convolve(e, np.ones(w) / w, 'valid').max())

def finish(x, loud, loop=False):
    """Ends when it is gone, and its loudest moment is as loud as asked."""
    if not loop:
        e = np.abs(x).max(0); last = min(x.shape[1], len(e) - np.argmax(e[::-1] > e.max() * 0.012) + 1500); x = x[:, :last].copy()
        o = min(24000, last // 3); x[:, -o:] *= np.cos(np.linspace(0, np.pi / 2, o)) ** 2; x[:, :130] *= np.linspace(0, 1, 130)
    x = x * loud / loudness(x)
    return np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + 0.35 * np.tanh((np.abs(x) - 0.6) / 0.35)), x)   # peaks are rounded, not clipped

def hush(long, lo, hi):
    """Air that goes round and round without a seam: every wave in it fits its length."""
    n = int(long * RATE); f = np.fft.rfftfreq(n, 1 / RATE); shape = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 4) / (1 + (f / hi) ** 2)
    y = np.fft.irfft(shape * np.exp(2j * np.pi * rng.random((2, len(f)))), n); t = np.arange(n) / n
    return y / np.abs(y).max() * (0.75 + 0.25 * np.sin(2 * np.pi * t))

def pad(long, notes):
    n = int(long * RATE); t = np.arange(n) / RATE; y = np.zeros((2, n))
    for i, (f, v) in enumerate(notes):
        f = round(f * long) / long
        for s in (0, 1): y[s] += v * np.sin(2 * np.pi * f * t + s * 0.6) * (0.7 + 0.3 * np.sin(2 * np.pi * (1 + i % 3) / long * t + i * 2 + s))
    return y

whoosh = lambda n, **k: take(f'kit/sounds/whooshes/whoosh-{n}.flac', **k)
boom = lambda n, **k: take(f'kit/sounds/booms-and-bass/{n}.flac', hp=k.pop('hp', 35), **k)
pop = lambda n, **k: take(f'kit/sounds/pops/pop-{n}.flac', **k)
kit = lambda n, **k: take(f'kit/sounds/{n}.flac', **k)
imp = lambda n, i, **k: take(f'kenney/impact-sounds/{n}_00{i}.mp3', **k)
rpg = lambda n, **k: take(f'kenney/rpg-audio/{n}.mp3', **k)
R = [0.94, 1.03, 0.98, 1.08, 1.0, 0.9]
run = lambda notes, gap, v=1, at=0, long=1.1, grow=0, **k: lay(*[bell(n, v * (1 + grow * i / len(notes)), at + i * gap, long, 0.5 * (-1) ** i, **k) for i, n in enumerate(notes)])

SOUNDS = {   # name: [how loud, takes]
    # the body: paper, cloth and a soft tap
    'step': [0.026, [hall(lay(imp('footstep_carpet', i % 5, rate=r, lp=1500), kit('foley/foley-paper-touch', v=0.1, rate=r, lp=3000)), 0.1, 0.3) for i, r in enumerate(R)]],
    'soft': [0.024, [hall(imp('footstep_carpet', i % 5, rate=r * 0.85, lp=900), 0.1, 0.3) for i, r in enumerate(R)]],
    'jump': [0.04, [hall(lay(whoosh('fast-soft', v=0.6, rate=r, lp=2600), pop('small-bubble', v=0.35, at=0.05, rate=r * 0.72), rpg('cloth2', v=0.3, lp=1800)), 0.15, 0.4) for r in R[:3]]],
    'flip': [0.05, [hall(lay(whoosh('fast-soft', v=0.6, rate=r, lp=2600), whoosh('medium-soft', v=0.7, at=0.06, rate=r * 1.2, lp=2400), pop('small-bubble', v=0.3, at=0.05, rate=0.75), pop('small-bubble', v=0.35, at=0.17, rate=0.94)), 0.15, 0.4) for r in R[:3]]],
    'dash': [0.07, [hall(lay(whoosh('fast-medium', v=0.9, rate=0.8 * r, lp=2200), whoosh('medium-soft', v=0.6, rate=r, lp=1800), rpg('cloth3', v=0.35, lp=1500)), 0.15, 0.5) for r in R[:3]]],
    'swish': [0.045, [hall(whoosh('fast-soft', rate=r * 1.1, lp=2800), 0.12, 0.35) for r in R]],
    # blows: round, with a wooden knock, never a crack
    'hit': [0.085, [hall(lay(imp('impactPunch_medium', i, rate=r), kit('impacts/impact-light-soft', v=0.6, rate=r), imp('impactWood_light', i, v=0.13, rate=0.8 * r, lp=1600)), 0.12, 0.4) for i, r in enumerate(R[:5])]],
    'kapow': [0.13, [hall(lay(imp('impactPunch_heavy', i, rate=0.95 * r), imp('impactPunch_medium', i, v=0.7, rate=0.8 * r), boom('boom-hit-soft', v=0.6), kit('impacts/impact-medium-soft', v=0.5), pop('large-out', v=0.3, at=0.02, rate=0.8)), 0.2, 0.8, 2000) for i, r in enumerate(R[:3])]],
    'land': [0.055, [hall(lay(imp('impactSoft_medium', i, v=0.8), kit('impacts/impact-light-soft', v=0.6, rate=0.8 * r), rpg('cloth1', v=0.3, lp=1500)), 0.12, 0.4) for i, r in enumerate(R[:3])]],
    'slam': [0.14, [hall(lay(kit('cinematic-hits/cinematic-drum-big', v=1, hp=35), imp('impactPunch_heavy', 0, v=0.9, rate=0.7), imp('impactPunch_medium', 2, v=0.5, rate=0.6), bell(-12, 0.12, 0, 2.4), bell(-5, 0.08, 0, 2.4)), 0.25, 1.6, 1800)]],
    # paper, and a few small bells
    'page': [0.07, [hall(lay(kit('everyday-props/props-page-turn', v=0.5, rate=r, lp=3000), run([7, 14, 19], 0.08, 0.16, 0.18, 1.6)), 0.3, 1.2) for r in R[:2]]],
    'leave': [0.06, [hall(lay(kit('everyday-props/props-page-turn', v=0.5, rate=r * 0.85, lp=2600), run([14, 7], 0.1, 0.15, 0.15, 1.4)), 0.3, 1.2) for r in R[:2]]],
    'goo': [0.045, [hall(lay(boom('bass-rumble-medium', v=0.35), *[pop(('large', 'medium')[i % 2] + '-bubble', v=0.35 + 0.35 * np.sin(np.pi * i / 17), at=0.08 + i * 0.13 + rng.random() * 0.07, rate=rng.uniform(0.38, 0.8), lp=1000, pan=rng.uniform(-0.6, 0.6)) for i in range(17)]), 0.2, 0.7, 1200)]],
    # the ship, all of it in C: it rings, lifts us, and leaves with everything it has
    'call': [0.09, [hall(lay(whoosh('slow-soft', v=0.5, at=0.35, rate=0.8, lp=1500), *[sleigh(0.55 + 0.1 * i, i * 0.2) for i in range(7)], *[bell(n, 0.34, t, 1.5, p) for n, t, p in ((19, 0, -0.4), (16, 0.2, 0.3), (19, 0.4, -0.2), (24, 0.8, 0.4), (21, 1.0, -0.3), (19, 1.2, 0.1))]), 0.35, 1.5)]],
    'beam': [0.1, [hall(lay(kit('risers-and-fallers/riser-2s-soft', v=0.12, lp=1600), run([step(i) for i in (0, 2, 3, 5, 4, 6, 7, 8, 7, 9, 10, 11, 10, 12, 13, 14, 13, 15)], 0.11, 0.2, 0, 1.1, 0.9), *[sleigh(0.3 + 0.07 * i, i * 0.22) for i in range(9)]), 0.35, 1.5)]],
    'aboard': [0.1, [hall(lay(pop('medium-bubble', v=0.35, rate=0.8), run([12, 16, 19, 24], 0.07, 0.3, 0.02, 1.7), bell(28, 0.16, 0.3, 1.7), sleigh(0.6, 0.28, 0.2)), 0.35, 1.5)]],
    'crack': [0.06, [hall(lay(*[imp('impactGlass_light', i % 5, v=0.2 + 0.03 * i, at=0.05 * i + rng.random() * 0.04, rate=rng.uniform(0.75, 1.05), lp=4200, pan=rng.uniform(-0.7, 0.7)) for i in range(9)], boom('bass-rumble-short', v=0.15)), 0.3, 1.0, 3000)]],
    'zoom': [0.16, [hall(lay(boom('boom-drop-medium', v=0.9), imp('impactPunch_heavy', 1, v=0.6, rate=0.7), whoosh('slow-medium', v=0.75, rate=0.9, a=0.25, lp=2000), whoosh('slow-soft', v=0.5, at=0.4, rate=0.7, lp=1500),
        *[bell(n, 0.22, 0, 2.2, p) for n, p in ((0, 0), (12, -0.5), (16, 0.5), (19, 0))], run([step(i) for i in range(5, 17)], 0.055, 0.2, 0.06, 1.1), *[sleigh(0.75 - 0.05 * i, i * 0.125) for i in range(10)]), 0.35, 1.8)]],
    'shatter': [0.165, [hall(lay(kit('cinematic-hits/cinematic-drum-big', v=1, hp=35), boom('boom-drop-strong', v=0.6), imp('impactPunch_heavy', 2, v=0.9, rate=0.65), imp('impactPunch_medium', 0, v=0.6, rate=0.6),
        *[bell(n, v, 0, 4.2, p, 1.3) for n, v, p in ((-12, 0.3, 0), (-5, 0.25, -0.4), (0, 0.3, 0.4), (4, 0.22, -0.6), (7, 0.22, 0.6), (12, 0.28, 0), (16, 0.16, 0.3), (24, 0.12, -0.3))],
        *[bell(step(int(17 - i * 0.42 + rng.integers(-1, 2))), 0.17 * (1 - i / 40), 0.09 + i * 0.062 + rng.random() * 0.02, 1.2, rng.uniform(-0.9, 0.9)) for i in range(26)], *[sleigh(0.95 * 0.86 ** i, i * 0.125, 0.12) for i in range(14)]), 0.4, 2.4)]],
}
LOOPS = {'wind': [0.09, hush(6, 120, 420) * 0.8], 'hum': [0.05, pad(4, [(130.8, 0.5), (196, 0.4), (261.6, 0.35), (392, 0.16), (523.3, 0.06)])]}

GAP = np.zeros((2, int(0.06 * RATE))); mark = np.zeros((2, int(0.15 * RATE))); mark[:, 2205:2405] = 0.9   # a click to find the start by, see tones.js
tape, table, n = [mark], {}, mark.shape[1]
for name, loud, takes, loop in [(k, v[0], v[1], False) for k, v in SOUNDS.items()] + [(k, v[0], [v[1]], True) for k, v in LOOPS.items()]:
    table[name] = []
    for x in takes:
        x = finish(x, loud, loop); assert np.isfinite(x).all(), name
        lead = 2000 if loop else 0   # what goes round is written on beyond both ends: mp3 smears its edges
        table[name].append([round((n + lead) / RATE, 5), round(x.shape[1] / RATE, 5)])
        if loop: x = np.concatenate([x[:, -lead:], x, x[:, :lead]], 1)
        tape += [x, GAP]; n += x.shape[1] + GAP.shape[1]
all_ = np.concatenate(tape, 1).T.astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(OUT, 'tones.mp3')], input=all_.tobytes(), check=True)
json.dump(table, open(os.path.join(OUT, 'tones.json'), 'w'), separators=(',', ':'))
print(sum(map(len, table.values())), 'takes,', round(n / RATE, 1), 's,', os.path.getsize(os.path.join(OUT, 'tones.mp3')), 'bytes')
