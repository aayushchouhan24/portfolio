"""Cuts the recordings into one file: python tools/sounds.py <folder of recordings>. Writes public/blocks.mp3 and src/sounds.json.
Needs numpy and ffmpeg. Where every recording comes from: SOUNDS.md; each pack is unpacked into <folder>/<name>/x, single files lie in <folder>/bsb."""
import json, os, subprocess, sys
import numpy as np

ROOT, RATE = sys.argv[1], 44100
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
cache = {}

def load(f):
    if f not in cache:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, f), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        cache[f] = np.frombuffer(r, np.float32).astype(float)
    return cache[f]

def cut(f, a=0, b=None, rate=1, hp=70, lp=None, at=0, v=1):
    """A piece of a recording. a, b: from, to in seconds, rate: played faster, hp, lp: what is kept, at, v: when and how loud, if laid over others."""
    x = load(f)
    x = x[int(a * RATE):int(b * RATE) if b else None]
    if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    n = len(x); pad = 4096
    X = np.fft.rfft(np.concatenate([x, np.zeros(pad)])); w = np.fft.rfftfreq(n + pad, 1 / RATE)
    X *= 1 / np.sqrt(1 + (hp / np.maximum(w, 1e-3)) ** 6)
    if lp: X *= 1 / np.sqrt(1 + (w / lp) ** 4)
    x = np.fft.irfft(X, n + pad)[:n]
    peak = np.abs(x).max()
    return np.concatenate([np.zeros(int(at * RATE)), x / peak * v])

def lay(*parts):
    y = np.zeros(max(map(len, parts)))
    for p in parts: y[:len(p)] += p
    return y

def heard(x):
    """As the ear weighs it (A curve): deep thuds count for less than their energy, thin clicks for more."""
    f = np.fft.rfftfreq(len(x), 1 / RATE) ** 2
    return np.fft.irfft(np.fft.rfft(x) * 1.259 * 12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2)), len(x))

def finish(x, loop=False):
    """Starts at the blow, ends when it is gone, and is as loud as all the others."""
    if not loop:
        h = 220; e = np.array([np.abs(x[i:i + h]).max() for i in range(0, len(x), h)]); top = e.max()
        first = max(0, np.argmax(e > top * 0.06) * h - 90); last = (len(e) - np.argmax(e[::-1] > top * 0.012)) * h
        x = x[first:last].copy()
        i, o = min(90, len(x) // 4), min(2600 if len(x) > 0.5 * RATE else 1300, len(x) // 3)
        x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.cos(np.linspace(0, np.pi / 2, o)) ** 2
    w = min(len(x), int(0.08 * RATE)); loud = np.sqrt(np.convolve(heard(x) ** 2, np.ones(w) / w, 'valid').max())
    x = x * min(0.13 / loud, 1.5 / np.abs(x).max())
    return np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + 0.35 * np.tanh((np.abs(x) - 0.6) / 0.35)), x)   # peaks are rounded, not clipped

def crackle(x):
    """Only the snaps of a fire, without the hum of the room."""
    e = np.sqrt(np.convolve(x ** 2, np.ones(400) / 400, 'same')); e /= e.max()
    return x * np.convolve(np.minimum(1, e / 0.15) ** 2, np.ones(600) / 600, 'same')

def ring(f, a, b, over=0.5, **k):
    """A piece that can go round and round: its end is laid over its start."""
    x = cut(f, a, b, **k); n = int(over * RATE); k = np.linspace(0, np.pi / 2, n); y = x[:-n].copy(); y[:n] = y[:n] * np.sin(k) + x[-n:] * np.cos(k)
    return y

def fade(x, s):
    """Dies away: a tenth is left after s seconds."""
    return x * 10 ** (-np.arange(len(x)) / RATE / s)

BANDS = (20, 200, 500, 1000, 2000, 4000, 8000, 20000)
def tone(x, want):
    """Bends the colour of a take: want says how loud each of the BANDS should be, in dB."""
    X, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / RATE)
    P = np.abs(X) ** 2; mids, gain = [], []
    for a, b, w in zip(BANDS, BANDS[1:], want):
        mids.append(np.sqrt(a * b)); gain.append(np.clip(w - 10 * np.log10(P[(f >= a) & (f < b)].sum() / P.sum() + 1e-9), -30, 14))
    return np.fft.irfft(X * 10 ** (np.interp(np.log(f + 1), np.log(mids), gain) / 20), len(x))

def swell(x, up, peak, die):
    """Rises for up seconds, stays to peak, and dies away: a tenth is left die seconds later."""
    t = np.arange(len(x)) / RATE
    return x * np.where(t < up, 0.15 + 0.85 * t / up, 1) * np.where(t > peak, 10 ** (-(t - peak) / die), 1)

# how dark blocks sound: hardly anything above 1 kHz
STONE_STEP, STONE_DIG, STONE_BREAK = (-4, -5, -9, -18, -23, -29, -34), (-2, -6, -18, -23, -28, -35, -50), (-5, -4, -8, -20, -29, -36, -42)
WOOD_STEP, WOOD_DIG, WOOD_BREAK = (-6, -3, -8, -17, -22, -29, -32), (-2, -6, -16, -22, -29, -33, -48), (-7, -2, -10, -19, -26, -32, -42)
INTO, OUT = (-17, -10, -5, -3, -13, -22, -31), (-16, -7, -4, -6, -11, -15, -22)   # water we fall into, water that runs off us
imp = lambda n, i, **k: cut(f'imp/k/impact_{n}_00{i}.ogg', **k)
foot = lambda n, i, **k: cut(f'imp/k/footstep_{n}_00{i}.ogg', **k)
F = 'foot/x/Fantozzi-footsteps/flac/Fantozzi-'; SIX = ['L1', 'L2', 'L3', 'R1', 'R2', 'R3']
brk = lambda n, **k: cut(f'brk/x/bfh1_{n}.ogg', **k)
wood = lambda n, **k: cut(f'wood/x/{n}.ogg', **k)
r80 = lambda n, **k: cut(f'rpg80/x/{n}.ogg', **k)
rpg = lambda n, **k: cut(f'rpg/x/OGG/{n}.ogg', **k)
sfx = lambda n, **k: cut(f'sfx/x/{n}.ogg', **k)
crea = lambda n, **k: cut(f'crea/x/{n}.ogg', **k)
wet = lambda n, **k: cut(f'slime/x/{n}.ogg', **k)
bsb = lambda n, a=0, b=None, **k: cut(f'bsb/{n}.ogg', a, b, **k)
snow = lambda n, **k: cut(f'snow/x/qubodup-snow_steps_dry/snow_step_dry-0{n}.flac', hp=260, **k)
def grass(t, l=0.34, at=0, **k):
    x = bsb('1253', t, t + l, hp=450, **k); n = len(x)   # recorded outdoors: the air between the steps is faded out
    return np.concatenate([np.zeros(int(at * RATE)), x * np.minimum(1, np.arange(n) / (0.03 * RATE)) * np.exp(-3.2 * np.arange(n) / n)])
GRASS = [0.25, 1.2, 2.15, 3.1, 4.0, 5.0, 5.95, 7.0, 8.0, 8.85]

CLIPS = {
    # what things are made of: a step, a knock while digging, the break
    # stone and wood: the body of a real blow, and over it the grit or the crack of the same stuff, one family of takes for all three
    'stone.step': [fade(tone(lay(foot('concrete', i % 5, hp=110), fade(cut(F + f'Stone{t}.flac', b=0.16, hp=300, lp=3800, v=0.45), 0.12)), STONE_STEP), 0.16) for i, t in enumerate(SIX)],
    'stone.dig': [fade(tone(fade(lay(imp('mining', i, b=0.35, hp=130, rate=1.25), imp('generic_light', i, hp=250, v=0.6), brk(f'rock_falling_0{r}', b=0.2, hp=400, lp=2600, rate=0.7, v=0.38)), 0.2), STONE_DIG), 0.2) for i, r in enumerate((2, 4, 7, 8, 2))],
    'stone.break': [fade(tone(fade(lay(imp('mining', i, b=0.5, hp=110, rate=1.05), imp('generic_light', i, hp=250, rate=0.8, v=0.6), brk(f'rock_falling_0{r}', b=0.4, hp=350, lp=2800, rate=0.62, v=0.5), cut(F + f'Stone{t}.flac', b=0.2, hp=300, lp=3200, at=0.09, v=0.35)), 0.34), STONE_BREAK), 0.24) for i, (r, t) in enumerate(((8, 'L1'), (2, 'R2'), (4, 'L3'), (8, 'R1'), (7, 'L2')))],
    'ore.dig': [lay(tone(fade(lay(imp('mining', i, b=0.35, hp=130, rate=1.3), imp('generic_light', i, hp=250, v=0.6), imp('metal_light', i, hp=600, lp=4200, rate=0.85, v=0.28)), 0.22), STONE_DIG), fade(imp('metal_light', i, hp=700, lp=3200, rate=0.8, v=0.12), 0.15)) for i in range(5)],
    'ore.break': [lay(tone(fade(lay(imp('mining', i, b=0.5, hp=110, rate=1.05), brk(f'rock_falling_0{r}', b=0.4, hp=350, lp=2800, rate=0.62, v=0.45), imp('metal_light', i, hp=500, lp=4200, rate=0.8, at=0.02, v=0.3), imp('metal_light', (i + 2) % 5, hp=500, lp=4200, rate=0.95, at=0.1, v=0.16)), 0.36), STONE_BREAK), fade(imp('metal_light', i, hp=700, lp=3200, rate=0.8, v=0.2), 0.15)) for i, r in enumerate((8, 2, 4, 8))],
    'wood.step': [fade(tone(lay(foot('wood', i, hp=100, rate=1.2), imp('wood_light', i, hp=150, rate=0.8, v=0.5), fade(wood(f'wood_hit_0{w}', hp=350, lp=2600, rate=0.9, v=0.3), 0.1)), WOOD_STEP), 0.2) for i, w in enumerate((7, 8, 3, 5, 7))],
    'wood.dig': [fade(tone(fade(lay(imp('wood_medium', i, hp=110), imp('wood_light', i, hp=200, rate=1.1, v=0.55), wood(f'wood_hit_0{w}', hp=350, lp=3000, v=0.42)), 0.24), WOOD_DIG), 0.26) for i, w in enumerate((7, 3, 8, 5, 6))],
    'wood.break': [fade(tone(fade(lay(imp('plank_medium', i, b=0.5, hp=90, v=0.8), imp('wood_medium', i, hp=110, rate=0.85, v=0.8), wood(f'wood_hit_0{w}', hp=300, lp=3200, rate=0.85, v=0.5), wood(f'wood_falling_0{2 + i % 3}', b=0.3, hp=250, lp=3200, at=0.05, v=0.5)), 0.38), WOOD_BREAK), 0.24) for i, w in enumerate((3, 7, 8, 6, 3))],
    'grass.step': [grass(t) for t in GRASS[:6]],
    'grass.dig': [grass(t, 0.26, rate=1.15) for t in GRASS[5:]],
    'grass.break': [lay(grass(t), grass(u, at=0.05, rate=0.85, v=0.8)) for t, u in zip(GRASS[1:5], GRASS[6:])],
    'dirt.step': [cut(F + f'Sand{s}.flac', b=0.24, rate=0.8, lp=2600) for s in SIX[:5]],
    'dirt.dig': [cut(F + f'Sand{s}.flac', b=0.24, rate=0.9, lp=3400) for s in SIX[1:]],
    'dirt.break': [lay(cut(F + f'Sand{s}.flac', rate=0.75, lp=3200), cut(F + f'Sand{t}.flac', rate=0.9, lp=3000, at=0.06, v=0.7)) for s, t in zip(SIX[:4], SIX[2:])],
    'sand.step': [cut(F + f'Sand{s}.flac', b=0.28, hp=200) for s in SIX],
    'sand.dig': [cut(F + f'Sand{s}.flac', b=0.24, hp=250, rate=1.12) for s in SIX[:5]],
    'sand.break': [lay(cut(F + f'Sand{s}.flac', hp=200), cut(F + f'Sand{t}.flac', hp=200, at=0.07, v=0.7)) for s, t in zip(SIX[:4], SIX[2:])],
    'snow.step': [snow(n) for n in (1, 2, 3, 4)],
    'snow.dig': [snow(n, rate=1.2) for n in (1, 2, 3, 4)],
    'snow.break': [lay(snow(n), snow(m, rate=0.85, at=0.07, v=0.8)) for n, m in ((1, 3), (2, 4), (3, 1))],
    'glass.step': [brk(f'glass_hit_0{n}', rate=0.8, lp=5000) for n in (1, 2)] + [cut(F + f'Stone{s}.flac', b=0.2) for s in SIX[:2]],
    'glass.dig': [brk('glass_hit_01'), brk('glass_hit_02'), sfx('glass_02')],
    'glass.break': [brk(f'glass_breaking_0{n}') for n in (1, 2, 3, 4, 5)],
    'cloth.step': [rpg('cloth1'), rpg('cloth2'), rpg('dropLeather')],
    'cloth.dig': [rpg('cloth1', rate=1.15), rpg('cloth2', rate=1.1), rpg('dropLeather', rate=1.15)],
    'cloth.break': [lay(rpg('cloth1'), rpg('dropLeather', at=0.03)), lay(rpg('cloth2'), rpg('dropLeather', rate=0.9)), rpg('cloth3', rate=0.9)],
    # us
    'hurt': [crea('hurt_03'), crea('hurt_04'), crea('hurt_05')],
    'die': [lay(crea('hurt_05', rate=0.72), brk('hit_02', at=0.28, v=0.8))],
    'eat': [bsb('3081', t, t + 0.36) for t in (2.1, 3.0, 3.85, 4.7)] + [bsb('3082', t, t + 0.36) for t in (2.65, 3.75, 4.6)],
    'burp': [crea('burp_01'), crea('burp_02')],
    'land': [brk('hit_02'), sfx('slam_03')],
    'splash': [lay(swell(tone(cut('more/splash1_0.wav', 0.3, 2.3), INTO), 0.3, 0.5, 1.1), cut('more/swim.ogg', 0.7, 1.85, hp=350, lp=2400, at=0.5, v=0.22)), lay(swell(tone(cut('more/splash2_0.wav', 0.35, 1.7, rate=0.75), INTO), 0.3, 0.55, 1.1), cut('more/swim.ogg', 1.1, 1.85, hp=350, lp=2400, rate=0.85, at=0.6, v=0.22)), swell(tone(bsb('1530', 0, 1.7, rate=0.85), INTO), 0.2, 0.45, 1.1)],
    'swim': [swell(tone(cut('more/swim.ogg', a, b, rate=r), OUT), 0.12, 0.3, 0.8) for a, b, r in ((0.05, 0.75, 0.9), (0.55, 1.2, 0.85), (1.15, 1.85, 0.9), (0.3, 1.0, 1.05))],
    # fighting
    'swing': [cut(f'swish/x/swishes/swish-{n}.wav') for n in (3, 4, 7, 9)],
    'hit': [brk('hit_06'), brk('hit_08'), sfx('hit_03'), sfx('hit_04')],
    'crit': [lay(brk('hit_13'), sfx('hit_03')), lay(brk('hit_12'), sfx('hit_04'))],
    'shield': [wood('wood_slam_02'), wood('wood_slam_03'), wood('wood_slam_01')],
    'broke': [lay(wood('wood_cracking_04'), brk('breaking_03', v=0.7)), lay(wood('wood_cracking_02'), brk('breaking_02', v=0.7))],
    'bow': [bsb('0549', 0.08, 0.36), bsb('0549', 0.64, 0.95)],
    'stuck': [bsb('0548', t, t + 0.3) for t in (0.8, 1.6, 2.64, 3.64)],
    # things and windows
    'pickup': [sfx('plop_01', b=0.07, rate=1.15), sfx('plop_02', b=0.2, rate=1.3)],
    'xp': [sfx('bell_02', rate=r, hp=900) for r in (0.8, 0.9, 1)],
    'level': [lay(*[sfx('bell_01', rate=r, hp=500, at=i * 0.11, v=0.8) for i, r in enumerate((0.45, 0.567, 0.674, 0.9))])],
    'craft': [r80('item_wood_01'), wood('wood_misc_01'), wood('hammer_04', rate=0.9)],
    'click': [sfx('switch_01'), sfx('switch_02')],
    'chest': [lay(rpg('creak1', v=0.55), sfx('wooded_box_open', at=0.12)), lay(rpg('creak2', b=0.6, v=0.55), wood('door_open_01', at=0.16))],
    'shut': [wood('wood_close_01'), wood('wood_close_02')],
    'furnace': [crackle(bsb('0030', a, b, hp=700, rate=r)) for a, b, r in ((0.3, 1.25, 1), (0.95, 1.8, 1), (0.3, 1.6, 1.25), (0.95, 1.8, 0.85))],
    # the world
    'rain': [ring('slime/x/loop_rain.ogg', 0.05, 6.75)],
    'fizz': [sfx('noise_02', hp=1500)], 'burn': [r80('spell_fire_01'), r80('spell_fire_02'), r80('spell_fire_05')],
    'fuse': [r80('spell_fire_03', hp=700)],
    'boom': [lay(bsb('1023', 0, 2.4), sfx('explosion', rate=0.5, v=0.9)), lay(bsb('1023', 0, 2.4, rate=0.85), sfx('explosion', rate=0.42, v=0.9))],
    'surface': [swell(tone(cut('more/swim.ogg', 0, 1.85, rate=r), OUT), 0.3, 0.45, 1.2) for r in (1, 0.88)] + [swell(tone(bsb('1529', 0.2, 2.0), OUT), 0.3, 0.45, 1.2)],
    'stream': [ring('bsb/0864.ogg', 8, 15, hp=90, lp=6000)],
    'lava': [wet(f'bubble_0{n}', rate=r, lp=1500) for n, r in ((1, 0.55), (2, 0.6), (1, 0.7), (2, 0.8))],
    'fill': [lay(wet('splash_10', hp=120, lp=4500), wet('bubble_02', rate=1.3, at=0.08, v=0.7)), lay(wet('splash_09', hp=120), wet('bubble_01', rate=1.5, at=0.06, v=0.7))],
    'pour': [cut('more/splash2_0.wav', 0.62, 1.2, hp=150, lp=4500, rate=1.1), cut('more/splash1_0.wav', 0.55, 1.05, hp=150, lp=4500, rate=1.15)],
    'flint': [lay(rpg('metalClick', hp=500), bsb('2131', 0.1, 0.3, hp=700, at=0.05, v=0.5)), lay(imp('metal_light', 2, hp=900, b=0.12), bsb('0049', 0, 0.3, hp=700, at=0.04, v=0.6))],
    'open': [rpg('doorOpen_1', b=0.6), rpg('doorOpen_2', b=0.6)], 'close': [rpg('doorClose_4'), rpg('doorClose_2')],
    # who lives here
    'villager': [crea('grunt_02', rate=0.92), crea('grunt_01', rate=1.05), crea('ooh', rate=0.8), crea('grunt_02', rate=1.08)],
    'cow': [cut('cow/cow.ogg')] + [bsb(str(n)) for n in (2383, 2384, 2385)],
    'pig': [cut('pig/pig.ogg', a, b) for a, b in ((0.0, 0.28), (0.55, 1.12), (1.27, 1.6), (2.02, 2.42), (2.58, 3.25))],
    'sheep': [cut('sheep/sheep.ogg')] + [bsb(str(n)) for n in (2345, 2347, 2349, 2351)],
    'hen': [bsb('0453', a, b) for a, b in ((0.03, 0.42), (0.44, 0.84), (1.13, 1.68), (1.7, 2.12), (2.48, 3.25))],
    'love': [sfx('plop_02', b=0.2, rate=1.7)],
    'zombie': [bsb('2109', 0.68, 1.24), bsb('2109', 2.12, 2.68), bsb('2110', 1.24, 1.86), bsb('2110', 2.27, 2.82), bsb('2111'), bsb('2112')],
    'skeleton': [bsb('1409', 0.05, 0.63), bsb('1408', 0.2, 0.68), bsb('0596', 2.25, 2.7), bsb('0596', 5.3, 5.8)],
    'spider': [crea('bug_02'), crea('bug_03'), r80('creature_misc_06')],
    'slime': [wet(f'slime_{n}') for n in ('08', '09', '13', '15', '16')],
    'creeper': [r80('creature_misc_07'), r80('creature_misc_08')],
}

GAP = np.zeros(int(0.07 * RATE)); mark = np.concatenate([np.zeros(int(0.05 * RATE)), np.full(200, 0.9), np.zeros(int(0.1 * RATE))])   # a click to find the start by: browsers put different silence before an mp3
tape, table, n = [mark], {}, len(mark)
for name, takes in CLIPS.items():
    table[name] = []
    for x in takes:
        x = finish(x, name in ('rain', 'stream')); assert np.isfinite(x).all() and len(x) > 0.02 * RATE, name
        table[name].append([round(n / RATE, 4), round(len(x) / RATE, 4)]); tape += [x, GAP]; n += len(x) + len(GAP)
all_ = np.concatenate(tape).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '72k', os.path.join(HERE, 'public/blocks.mp3')], input=all_.tobytes(), check=True)
json.dump(table, open(os.path.join(HERE, 'src/game/sounds.json'), 'w'), separators=(',', ':'))
print(len(CLIPS), 'sounds,', sum(map(len, CLIPS.values())), 'takes,', round(n / RATE, 1), 's,', os.path.getsize(os.path.join(HERE, 'public/blocks.mp3')), 'bytes')
for k, v in table.items(): print(k, [b for _, b in v], end='; ')
