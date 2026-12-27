"""Makes the sounds of the bosses, dragons, bandits and those who ate a fruit: python tools/foes.py <folder>. Writes src/game/foes.mp3, foes.json and battle.mp3.
Needs numpy and ffmpeg. <folder>/crea, <folder>/rpg and <folder>/battle.mp3 are the CC0 packs of SOUNDS.md, unpacked."""
import json, os, subprocess, sys
import numpy as np

ROOT, RATE = sys.argv[1], 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'game')
rng = np.random.default_rng(7)   # the same file every time

def sieve(x, hp=50, lp=None):
    n = len(x); X, w = np.fft.rfft(x, n + 4096), np.fft.rfftfreq(n + 4096, 1 / RATE)
    X = X / np.sqrt(1 + (hp / np.maximum(w, 1e-3)) ** 4)
    if lp: X = X / np.sqrt(1 + (w / lp) ** 4)
    return np.fft.irfft(X, n + 4096)[:n]
def take(f, rate=1, v=1, at=0, most=2.6, hp=50, lp=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ROOT, f + '.ogg'), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(r, np.float32).astype(float); x = x / np.abs(x).max(); on = np.nonzero(np.abs(x) > 0.02)[0]; x = x[on[0]:on[-1] + 1]
    x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)[:int(most * RATE)]
    x = x * np.minimum(1, np.arange(len(x))[::-1] / 2500)
    return np.concatenate([np.zeros(int(at * RATE)), sieve(x, hp, lp) * v])
def lay(*parts):
    y = np.zeros(max(map(len, parts)))
    for p in parts: y[:len(p)] += p
    return y
def noise(long, hp, lp, up=0.02, fall=4, v=1, at=0):
    t = np.arange(int(long * RATE)) / RATE; x = sieve(rng.normal(0, 1, len(t)), hp, lp); x /= np.abs(x).max()
    return np.concatenate([np.zeros(int(at * RATE)), x * np.minimum(1, t / up) * np.exp(-fall * t) * np.minimum(1, t[::-1] / 0.03) * v])
def tone(long, a, b, fall=5, v=1, rough=0, at=0):
    """A hum that slides from a to b hertz."""
    t = np.arange(int(long * RATE)) / RATE; f = b + (a - b) * np.exp(-t * 9 / long); x = np.sin(2 * np.pi * np.cumsum(f) / RATE + rough * np.sin(2 * np.pi * 31 * t))
    return np.concatenate([np.zeros(int(at * RATE)), x * np.exp(-fall * t) * np.minimum(1, t / 0.004) * np.minimum(1, t[::-1] / 0.03) * v])
C, R = lambda n: f'crea/{n}', lambda n: f'rpg/{n}'
many = lambda pack, names, rate, **o: [take(pack(n), rate, **o) for n in names]
def crackle(long, n, v=1):
    x = np.zeros(int(long * RATE))
    for _ in range(n): i = int(rng.random() ** 1.6 * (len(x) - 900)); x[i:i + 800] += rng.normal(0, 1, 800) * np.exp(-np.arange(800) / 90) * rng.random()
    return sieve(x, 900) * v
heavy = lambda f, rate: lay(take(f, rate), take(f, rate * 0.55, 0.6))   # the same throat again, an octave below

S = {
    'oni.say': many(C, ['grunt_01', 'grunt_02', 'grunt_03'], 0.72), 'oni.hurt': many(C, ['hurt_01', 'hurt_02', 'hurt_03'], 0.75), 'oni.roar': [heavy(C('roar_01'), 0.8), heavy(C('roar_02'), 0.8)], 'oni.die': [heavy(R('creature_die_01'), 0.7)],
    'queen.say': many(C, ['troll_01', 'troll_02', 'troll_03'], 0.9), 'queen.hurt': many(C, ['hurt_04', 'hurt_05'], 0.9), 'queen.roar': [heavy(C('scream_01'), 0.75)], 'queen.die': [heavy(C('scream_02'), 0.65)],
    'dragon.say': many(R, ['creature_monster_01', 'creature_monster_02', 'creature_monster_03'], 0.7), 'dragon.hurt': many(R, ['creature_hurt_01', 'creature_hurt_02'], 0.65), 'dragon.roar': [heavy(R(f'creature_roar_0{i}'), 0.75) for i in (1, 2, 3)], 'dragon.die': [heavy(R('creature_roar_01'), 0.5)],
    'sandman.say': many(C, ['monster_01', 'monster_02', 'monster_03'], 0.6), 'sandman.hurt': many(C, ['monster_04', 'monster_05'], 0.75), 'sandman.roar': [lay(heavy(C('roar_03'), 0.6), noise(1.8, 400, 5000, 0.4, 1.5, 0.3))], 'sandman.die': [lay(heavy(C('monster_06'), 0.45), noise(2, 300, 4000, 0.5, 1.4, 0.4))],
    'bandit.say': many(C, ['grunt_04', 'grunt_05'], 1), 'bandit.hurt': many(C, ['hurt_01', 'hurt_02'], 1.08), 'bandit.die': many(C, ['hurt_03'], 0.85),
    'mage.say': many(C, ['grunt_01', 'grunt_03'], 1.18), 'mage.hurt': many(C, ['hurt_04', 'hurt_05'], 1.1), 'mage.die': many(C, ['hurt_02'], 0.9),
    'shell.say': many(C, ['spit_02', 'burble_01'], 1.2, most=1), 'shell.hurt': many(C, ['burble_02'], 1.6, most=0.6), 'shell.die': many(R, ['creature_misc_03'], 0.8),
    'snore': many(C, ['snore'], 0.75, most=3.4),
    'slam': [lay(tone(0.9, 130, 34, 5), take(R(f'stones_0{i}'), 0.75, 0.7), noise(0.5, 60, 900, 0.003, 9, 0.7)) for i in (1, 2, 3)],
    'rock': [lay(take(R(f'stones_0{i}'), 0.9), tone(0.4, 110, 50, 9, 0.6)) for i in (2, 3, 4)], 'blade': [lay(take(R(f'blade_0{i}'), 0.85), noise(0.35, 700, 5000, 0.07, 9, 0.5)) for i in (1, 2, 3)],
    'bolt': [lay(noise(0.12, 1500, 14000, 0.001, 30, 1), crackle(0.7, 60, 0.9), noise(2, 35, 260, 0.03, 2.2, 1.2), tone(1.2, 70, 38, 3, 0.5)) for _ in range(3)], 'zap': [lay(crackle(0.4, 45, 1), tone(0.3, 900, 180, 9, 0.4, 3)) for _ in range(3)],
    'fire': [lay(take(R(f'spell_fire_0{i}'), 0.9, most=1.6), noise(0.7, 90, 1300, 0.03, 6, 0.6)) for i in (1, 2, 3, 4)], 'breath': [lay(take(R('spell_fire_06'), 0.6, most=2.4), noise(2.2, 70, 1700, 0.15, 0.7, 0.8), noise(2.2, 900, 6000, 0.3, 0.9, 0.2))],
    'ice': [lay(*[tone(0.5, f, f * 0.99, 11, 0.3, at=k * 0.03) for k, f in enumerate(rng.uniform(1700, 5200, 7))], noise(0.4, 2500, 12000, 0.004, 12, 0.6), take(R('item_stone_02'), 1.3, 0.5)) for _ in range(3)],
    'sand': [noise(0.9, 500, 5200, 0.12, 4) for _ in range(3)], 'spit': [take(C('spit_01'), 0.8)], 'dark': [lay(take(R('spell_02'), 0.45, 0.8), tone(1.6, 48, 82, 1.3, 0.8, 1))], 'cast': many(R, ['spell_01', 'spell_02'], 0.9),
    'charge': [lay(tone(0.8, 90, 420, 0.5, 0.35, 0.5), noise(0.8, 300, 4000, 0.7, 0.2, 0.4))], 'beam': [lay(tone(0.9, 1400, 260, 3, 0.5, 4), noise(0.9, 200, 7000, 0.005, 4, 0.8), tone(0.8, 90, 45, 4, 0.8))],
    'whoosh': [noise(0.45, 250, 2600, 0.13, 7) for _ in range(3)], 'flap': [noise(0.5, 50, 520, 0.12, 6) for _ in range(2)], 'smack': [lay(tone(0.22, 170, 60, 14), noise(0.12, 300, 5000, 0.001, 28, 0.8), take(R('item_stone_02'), 0.7, 0.3)) for _ in range(2)],
    'dodge': [lay(noise(0.4, 900, 7000, 0.08, 9), tone(0.7, 1320, 1318, 7, 0.25, at=0.05), tone(0.7, 1980, 1978, 8, 0.15, at=0.09))], 'stagger': [lay(take(R('metal_01'), 0.6), tone(0.9, 220, 70, 5, 0.7), noise(0.3, 1500, 9000, 0.001, 12, 0.5))],
}
tape, clips, now = [np.zeros(int(0.05 * RATE)), np.full(60, 0.9), np.zeros(int(0.3 * RATE))], {}, 0.35 + 60 / RATE   # the click by which the page finds the beginning
for name, takes in S.items():
    clips[name] = []
    for x in takes:
        x = x / np.abs(x).max() * 0.8; clips[name].append([round(now, 3), round(len(x) / RATE, 3)])
        tape += [x, np.zeros(int(0.12 * RATE))]; now += (len(x) + int(0.12 * RATE)) / RATE
pcm = (np.concatenate(tape) * 32767).astype('<i2').tobytes()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '80k', os.path.join(OUT, 'foes.mp3')], input=pcm, check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(ROOT, 'battle.mp3'), '-map', 'a', '-map_metadata', '-1', '-ac', '1', '-b:a', '64k', os.path.join(OUT, 'battle.mp3')], check=True)
json.dump(clips, open(os.path.join(OUT, 'foes.json'), 'w'), separators=(',', ':'))
print(len(clips), 'sounds', round(now, 1), 's')
