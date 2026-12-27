"""Cuts the takes of tools/voices.py into one small file for each speaker: python tools/voicepack.py <folder> <out> [speaker ...]. Writes <out>/<who>.mp3, for ImageKit as portfolio/sound/voices/, and src/game/voices.json.
It also makes the sounds of the powers, <out>/powers.mp3, out of nothing but numbers. With names it makes only these speakers and leaves the rest of the table as it is. Needs numpy and ffmpeg."""
import json, os, subprocess, sys
import numpy as np

IN, OUT, RATE = sys.argv[1], sys.argv[2], 44100
HERE = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(5); os.makedirs(OUT, exist_ok=True)
# how each one sounds that no human throat could: [how much lower, how loud the same voice is an octave below, how large the hall is]
THROAT = {'emberlord': (0.9, 0.5, 0.35), 'firedragon': (0.78, 0.8, 0.5), 'frostdragon': (0.88, 0.5, 0.6), 'earthdragon': (0.75, 0.8, 0.5), 'shukaku': (0.88, 0.6, 0.4), 'shuten': (0.8, 0.8, 0.5), 'kaido': (0.92, 0.35, 0.25), 'ogress': (0.95, 0.25, 0.25), 'thundergod': (1, 0, 0.4), 'thornking': (1, 0, 0.35), 'patolli': (1, 0, 0.35), 'gaara': (1, 0.15, 0.2)}
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def bend(x, k): return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
def band(x, lo, hi):
    X, w = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / RATE); return np.fft.irfft(X / np.sqrt(1 + (lo / np.maximum(w, 1e-3)) ** 4) / np.sqrt(1 + (w / hi) ** 4), len(x))
def deeper(x):
    """The same voice an octave below and just as long: each grain is played at half its speed, twice as often."""
    n = 2400; w = np.hanning(n); y = np.zeros(len(x) + n)
    for i in range(0, len(x) - n, n // 2): y[i:i + n] += w * np.interp(np.arange(n) / 2, np.arange(n), x[i:i + n])
    return band(y[:len(x)], 30, 1400)
def hall(x, much):
    if not much: return x
    n = int(1.1 * RATE); echo = band(rng.normal(0, 1, n) * np.exp(-np.arange(n) / RATE * 5), 150, 3800); echo /= np.sqrt((echo ** 2).sum()); m = len(x) + n
    return np.concatenate([x, np.zeros(n)]) + much * np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(echo, m), m)
def trim(x, at=0.015):
    on = np.nonzero(np.abs(x) > at * np.abs(x).max())[0]; x = x[max(0, on[0] - 400):on[-1] + 1500].copy(); k = min(1200, len(x)); x[-k:] *= np.linspace(1, 0, k); return x
def level(x):
    """As loud as the others, and never over the edge."""
    loud = np.sqrt(np.convolve(x ** 2, np.ones(4000) / 4000, 'same')).max(); return np.tanh(x / loud * 0.42) * 0.85
def write(name, takes, rate='64k'):
    tape, now, cuts = [np.zeros(int(0.05 * RATE)), np.full(60, 0.95), np.zeros(int(0.3 * RATE))], 0.35 + 60 / RATE, {}   # the click by which the page finds the beginning
    for what, all in takes.items():
        cuts[what] = []
        for x in all: cuts[what].append([round(now, 3), round(len(x) / RATE, 3)]); tape += [x, np.zeros(int(0.12 * RATE))]; now += (len(x) + int(0.12 * RATE)) / RATE
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', rate, os.path.join(OUT, name + '.mp3')], input=(np.concatenate(tape) * 32767).astype('<i2').tobytes(), check=True)
    return cuts

ONLY, TABLE = sys.argv[3:], os.path.join(HERE, '..', 'src', 'game', 'voices.json')
table = json.load(open(TABLE)) if ONLY else {}
for who, (_, lines) in json.load(open(os.path.join(HERE, 'voices.json'), encoding='utf8')).items():
    if ONLY and who not in ONLY: continue
    low, under, room = THROAT.get(who, (1, 0, 0)); takes = {}
    for what, texts in lines.items():
        for n in range(len(texts)):
            x = trim(read(os.path.join(IN, f'{who}.{what}.{n}.wav'))); y = bend(x, low)
            if under: y = y + under * deeper(y)
            takes.setdefault(f'cry{n}' if what == 'cry' else what, []).append(level(trim(hall(y, room), 0.006)))
    table[who] = write(who, takes)

t = lambda s: np.arange(int(s * RATE)) / RATE
def hiss(s, lo, hi, up, fall): x = band(rng.normal(0, 1, int(s * RATE)), lo, hi); return x / np.abs(x).max() * np.minimum(1, t(s) / up) * np.exp(-fall * t(s))
def hum(s, a, b, fall, wob=0): f = b + (a - b) * np.exp(-t(s) * 6 / s); return np.sin(2 * np.pi * np.cumsum(f) / RATE + wob * np.sin(2 * np.pi * 27 * t(s))) * np.exp(-fall * t(s)) * np.minimum(1, t(s) / 0.006)
def mix(*all):
    y = np.zeros(max(int(a * RATE) + len(x) for a, _, x in all))
    for a, v, x in all: i = int(a * RATE); y[i:i + len(x)] += v * x
    return trim(np.tanh(y / np.abs(y).max() * 1.6) * 0.85, 0.004)
ring = lambda f, s=0.9: sum(hum(s, f * k, f * k, 5 + 2 * k) / k for k in (1, 2.76, 5.4))
powers = {
    # five blades leave the book, one after the other
    'swords': [mix(*[(n * 0.07, 0.7, hiss(0.32, 900, 9000, 0.05, 11)) for n in range(5)], *[(n * 0.07 + 0.03, 0.22, ring(1350 + 210 * n + j * 60)) for n in range(5)], (0, 0.5, hum(0.8, 320, 70, 5))) for j in range(2)],
    'thunder': [mix((0, 1, hiss(0.09, 1800, 15000, 0.001, 24)), (0.03, 0.9, hiss(0.5, 700, 9000, 0.002, 12)), (0.02, 1, hum(1.6, 95, 30, 2.6, 0.7)), (0.06, 0.9, hiss(2.2, 30, 320, 0.05, 1.9)), *[(0.1 + rng.random() * 0.7, 0.35 * rng.random(), hiss(0.06, 2500, 15000, 0.001, 50)) for _ in range(22)]) for _ in range(2)],
    'dragonfire': [mix((0, 0.9, hiss(1.8, 70, 1500, 0.09, 1.7)), (0, 0.5, hiss(1.5, 1500, 8000, 0.12, 2.6)), (0, 0.8, hum(1.4, 150, 48, 2, 1.3)))],
    'darkness': [mix((0, 0.9, hum(0.75, 40, 210, 0.3, 0.8)), (0, 0.5, hiss(0.7, 150, 1800, 0.6, 0.4)), (0.72, 1, hum(1.4, 120, 26, 2.4, 0.5)), (0.72, 0.8, hiss(1, 50, 900, 0.004, 4)))],
    'sandstorm': [mix((0, 1, hiss(1.9, 380, 6200, 0.25, 1.7) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t(1.9)))), (0.05, 0.6, hiss(1.7, 60, 340, 0.2, 1.6)))],
    'sandwall': [mix((0, 1, hiss(0.5, 300, 4200, 0.006, 8)), (0, 0.9, hum(0.45, 150, 55, 9)), (0.08, 0.5, hiss(0.7, 1500, 7500, 0.12, 6))) for _ in range(3)],
    'blink': [mix((0, 0.6, hiss(0.22, 1200, 9000, 0.2, 0.5)), (0.2, 0.5, ring(1760, 0.8)), (0.2, 0.4, ring(2640, 0.7)), (0.2, 0.7, hum(0.5, 700, 90, 7)))],
}
if not ONLY: table['powers'] = write('powers', powers, '80k')
json.dump(table, open(TABLE, 'w'), separators=(',', ':'))
print(len(table), 'files', sum(os.path.getsize(os.path.join(OUT, w + '.mp3')) for w in ONLY or table), 'bytes')
