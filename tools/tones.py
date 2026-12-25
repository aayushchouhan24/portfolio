"""Makes the sounds of the drawn world: python tools/tones.py <folder>. Writes src/journey/tones.mp3 and src/journey/tones.json.
Needs numpy and ffmpeg. <folder>/kit and <folder>/kenney are the two packs of SOUNDS.md, unpacked."""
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

def fly(f, long, speed, loud, v=1, hp=40, lp=(6000, 6000), spin=(0, 0), depth=0, pan=((0, 0), (1, 0))):
    """An engine that moves. speed, loud, pan: [(when, what), ...]; lp: how much of it we hear far away and close by; spin: how often it turns round each second, at first and at last, depth: how much of it we lose then."""
    n = int(long * RATE); t = np.arange(n) / RATE; at = lambda c: np.interp(t, *zip(*c))
    x = load(f); x = x[int(0.3 * RATE):-int(0.3 * RATE)]; o = 12000; k = np.linspace(0, np.pi / 2, o); y = x[:-o].copy(); y[:o] = y[:o] * np.sin(k) + x[-o:] * np.cos(k)   # goes round without a seam
    x = np.interp(np.cumsum(at(speed)) % (len(y) - 1), np.arange(len(y)), y); g = at(loud); near = g / g.max()
    x = sieve(x, hp, lp[0]) * (1 - near) + sieve(x, hp, lp[1]) * near
    turn = 2 * np.pi * np.cumsum(np.linspace(*spin, n)) / RATE; p = (np.clip(at(pan) + 0.35 * depth * np.sin(turn), -1, 1) + 1) * np.pi / 4
    x = x * g * (1 - depth * (0.5 + 0.5 * np.cos(turn))) * v
    return np.stack([x * np.cos(p), x * np.sin(p)]) * 1.414

def sweep(x, a=0.0006, b=0.006, every=1.1, v=0.7):
    """Laid over itself, a moment later that changes: the hollow sound of a field of force."""
    n = x.shape[1]; i = np.arange(n); late = (a + (b - a) * (0.5 + 0.5 * np.cos(2 * np.pi * i / RATE / every))) * RATE
    return np.stack([c + v * np.interp(i - late * (1 + 0.15 * s), i, c, left=0) for s, c in enumerate(x)])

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

def ring(x, over=0.8):
    """Its end is laid over its start, so that it can go round and round."""
    n = int(over * RATE); k = np.linspace(0, np.pi / 2, n); y = x[:, :-n].copy(); y[:, :n] = y[:, :n] * np.sin(k) + x[:, -n:] * np.cos(k)
    return y

whoosh = lambda n, **k: take(f'kit/sounds/whooshes/whoosh-{n}.flac', **k)
boom = lambda n, **k: take(f'kit/sounds/booms-and-bass/{n}.flac', hp=k.pop('hp', 35), **k)
pop = lambda n, **k: take(f'kit/sounds/pops/pop-{n}.flac', **k)
kit = lambda n, **k: take(f'kit/sounds/{n}.flac', **k)
imp = lambda n, i, **k: take(f'kenney/impact-sounds/{n}_00{i}.mp3', **k)
rpg = lambda n, **k: take(f'kenney/rpg-audio/{n}.mp3', **k)
R = [0.94, 1.03, 0.98, 1.08, 1.0, 0.9]
sci = 'kenney/sci-fi-sounds/{}.mp3'.format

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
    'slam': [0.14, [hall(lay(kit('cinematic-hits/cinematic-drum-big', v=1, hp=35), imp('impactPunch_heavy', 0, v=0.9, rate=0.7), imp('impactPunch_medium', 2, v=0.5, rate=0.6)), 0.25, 1.6, 1800)]],
    'win': [0.14, [hall(lay(*[kit('cinematic-hits/cinematic-drum-big', v=v, at=t, rate=q, hp=35) + 0 for t, v, q in ((0, 0.55, 1.25), (0.22, 0.65, 1.25), (0.44, 1, 1))], *[imp('impactPunch_heavy', i, v=0.7, at=0.22 * i, rate=0.75) for i in range(3)], whoosh('slow-medium', v=0.4, at=0.1, lp=1800)), 0.25, 1.4, 1800)]],
    # paper
    'page': [0.07, [hall(lay(kit('everyday-props/props-page-turn', v=0.5, rate=r, lp=3000), whoosh('medium-soft', v=0.35, at=0.1, rate=0.8 * r, lp=1600)), 0.25, 0.9) for r in R[:2]]],
    'leave': [0.06, [hall(lay(kit('everyday-props/props-page-turn', v=0.5, rate=r * 0.85, lp=2600), whoosh('medium-soft', v=0.3, rate=0.65 * r, lp=1300)), 0.25, 0.9) for r in R[:2]]],
    'goo': [0.045, [hall(lay(boom('bass-rumble-medium', v=0.35), *[pop(('large', 'medium')[i % 2] + '-bubble', v=0.35 + 0.35 * np.sin(np.pi * i / 17), at=0.08 + i * 0.13 + rng.random() * 0.07, rate=rng.uniform(0.38, 0.8), lp=1000, pan=rng.uniform(-0.6, 0.6)) for i in range(17)]), 0.2, 0.7, 1200)]],
    # the ship: engines that come near, take us and are gone. No tune in it
    'call': [0.11, [hall(lay(   # out of the sky, past us, and it stands still over our head
        fly(sci('engineCircular_002'), 3.2, [(0, 1.7), (0.7, 1.45), (1.3, 0.8), (3.2, 0.7)], [(0, 0), (0.5, 0.35), (0.95, 1), (1.6, 0.5), (3.2, 0)], 1, 60, (700, 4200), (7, 3.5), 0.45, [(0, 0.8), (0.9, -0.5), (1.7, 0)]),
        fly(sci('spaceEngineLow_000'), 3.2, [(0, 2.1), (0.7, 1.8), (1.3, 1), (3.2, 0.9)], [(0, 0), (0.5, 0.3), (1, 1), (1.7, 0.7), (3.2, 0)], 1.4, 40, (500, 1500), (7, 3.5), 0.3),
        whoosh('slow-hard', v=0.7, at=0.45, rate=0.75, lp=1900), kit('impacts/impact-deep-soft', v=0.5, at=1.3, hp=35)), 0.3, 1.4, 1800)]],
    'beam': [0.11, [hall(lay(   # it is switched on with a blow, and pulls harder and harder
        sweep(lay(fly(sci('spaceEngineSmall_001'), 2.2, [(0, 0.8), (0.15, 1.1), (2.2, 2.3)], [(0, 0), (0.08, 0.8), (1.9, 1), (2.2, 0)], 1, 70, (2200, 4000), (8, 19), 0.55),
        fly(sci('spaceEngineLarge_002'), 2.2, [(0, 1), (2.2, 1.9)], [(0, 0), (0.1, 0.6), (1.9, 1), (2.2, 0)], 0.9, 60, (900, 1700), (8, 19), 0.4))),
        take(sci('forceField_003'), 0.8, 0, 0.8, lp=1500), take(sci('lowFrequency_explosion_001'), 0.7, 0, hp=35), kit('risers-and-fallers/riser-2s-strong', v=0.22, lp=1800)), 0.3, 1.2, 1800)]],
    'taken': [0.15, [hall(lay(   # drawn in, and the hatch falls shut
        kit('reverse-whooshes/reverse-whoosh-short-strong', v=0.4, lp=1800, a=0.18), take(sci('impactMetal_001'), 1, 0.14, 0.9, hp=35), take(sci('impactMetal_003'), 0.6, 0.15, 0.75, lp=1500), kit('digital/digital-power-down', v=0.35, at=0.2, rate=0.7, lp=1200)), 0.3, 1.1, 1600)]],
    'crack': [0.07, [hall(lay(*[imp('impactGlass_heavy', i % 5, v=0.25 + 0.05 * i, at=0.07 * i + rng.random() * 0.05, rate=rng.uniform(0.5, 0.8), lp=3800, pan=rng.uniform(-0.7, 0.7)) for i in range(7)], take(sci('explosionCrunch_000'), 0.6, 0, 0.7, lp=1300)), 0.3, 1.1, 2000)]],
    'zoom': [0.13, [hall(lay(   # full power: a blow, the engines howl up, and it falls away before us
        take(sci('lowFrequency_explosion_001'), 0.8, 0, hp=45), kit('cinematic-hits/cinematic-drum-big', v=0.6, hp=45), imp('impactPunch_heavy', 1, v=0.7, rate=0.65),
        sweep(fly(sci('thrusterFire_003'), 2.6, [(0, 0.7), (0.5, 2), (2.6, 1.1)], [(0, 0.2), (0.12, 1), (0.6, 0.85), (2.6, 0)], 0.8, 60, (600, 4000)), every=2.2),
        fly(sci('spaceEngineSmall_003'), 2.6, [(0, 0.9), (0.55, 2.9), (2.6, 1.5)], [(0, 0.3), (0.3, 1), (0.7, 0.7), (2.6, 0)], 0.9, 70, (700, 3600), (12, 26), 0.4),
        whoosh('slow-hard', v=0.9, rate=0.8, a=0.28, lp=3200)), 0.3, 1.6, 1900)]],
    'shatter': [0.14, [hall(lay(   # the sky bursts: a deep blow, glass, and thunder that rolls away
        kit('cinematic-hits/cinematic-slam-massive', v=0.8, hp=48), kit('cinematic-hits/cinematic-thunder-massive', v=0.75, hp=60, lp=3500), take(sci('explosionCrunch_002'), 0.8, 0, 0.7, lp=2800), imp('impactPunch_heavy', 2, v=0.8, rate=0.6),
        *[imp('impactGlass_heavy', i % 5, v=0.85 * 0.9 ** i, at=0.03 + i * 0.055 + rng.random() * 0.05, rate=rng.uniform(0.6, 1.1), lp=4500, pan=rng.uniform(-0.9, 0.9)) for i in range(16)]), 0.35, 2.2, 1800)]],
}
LOOPS = {'wind': [0.09, hush(6, 120, 420) * 0.8], 'hum': [0.09, ring(lay(
    fly(sci('spaceEngineLow_000'), 4.8, [(0, 1), (4.8, 1)], [(0, 1), (4.8, 1)], 1, 45, (1400, 1400), (2.5, 2.5), 0.35), fly(sci('spaceEngineSmall_001'), 4.8, [(0, 0.8), (4.8, 0.8)], [(0, 1), (4.8, 1)], 0.35, 80, (1200, 1200), (2.5, 2.5), 0.5)))]}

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
