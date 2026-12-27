"""Makes the grunts, pains, deaths and roars of each kind of people and of the dragons: python tools/kin.py <folder>. Writes public/voices/kin.mp3 and src/game/kin.json.
Needs numpy and ffmpeg. <folder>/<pack>/x are the CC0 packs of SOUNDS.md, unpacked. What they say in words is made by tools/voices.py."""
import glob, json, os, subprocess, sys
import numpy as np

ROOT, RATE, HERE = sys.argv[1], 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def take(name, rate=1, a=0, b=9, v=1):
    """One cry of a recording, from a to b seconds, rate: below 1 is deeper and slower."""
    pack, f = name.split('/'); hits = [h for h in glob.glob(os.path.join(glob.escape(os.path.join(ROOT, pack, 'x')), '**', f + '.*'), recursive=True) if '__MACOSX' not in h]
    assert len(hits) == 1, f'{name}: {len(hits)} files'
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', hits[0], '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)[int(a * RATE):int(b * RATE)]
    x = x / np.abs(x).max(); on = np.nonzero(np.abs(x) > 0.03)[0]; x = x[max(0, on[0] - 200):on[-1] + 1]
    x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x); X, w = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / RATE); x = np.fft.irfft(X / np.sqrt(1 + (45 / np.maximum(w, 1e-3)) ** 4), len(x))
    return x / np.abs(x).max() * np.minimum(1, np.arange(len(x))[::-1] / 2500) * v
def lay(*parts):
    y = np.zeros(max(map(len, parts)))
    for p in parts: y[:len(p)] += p
    return y
heavy = lambda name, rate, **o: lay(take(name, rate, **o), take(name, rate * 0.6, v=0.6, **o))   # the same throat again, far below
his = lambda a, b, rate=1: take('death/all', rate, a, b)
hers = lambda a, b, rate=1: take('femhurt/all', rate, a, b)

S = {
    # grown men who fight: Licht, Gaara, Crocodile, King, Enel
    'man.say': [take(f'strain/slightscream-{n}', 0.85) for n in ('05', '10', '15')], 'man.hurt': [take(f'yell/{n}', 0.88) for n in ('3grunt2', '3grunt3', '3grunt5')], 'man.roar': [take('yell/yell11', 0.85), take('yell/2yell6', 0.85)], 'man.die': [his(14.46, 16.06, 0.88), his(23.88, 25.64, 0.88)],
    # men as big as a house: Blackbeard, Queen, Kaido
    'giant.say': [take(f'rpgp/giant{n}', 0.85) for n in (1, 3, 5)], 'giant.hurt': [take('rpgp/giant4', 0.85), take('rpgp/ogre2', 0.75)], 'giant.roar': [lay(heavy('yell/3yell6', 0.72), take('crea2/roar_05', 0.7, v=0.6)), lay(heavy('yell/yell4', 0.68), take('crea2/roar_06', 0.7, v=0.6))], 'giant.die': [heavy('death/all', 0.68, a=10.18, b=12.1)],
    'titaness.say': [hers(0.46, 1.1, 0.75), hers(9.4, 10.26, 0.75)], 'titaness.hurt': [hers(2.1, 2.68, 0.72), hers(3.72, 4.08, 0.72)], 'titaness.roar': [lay(heavy('dyingf/DEATH -- HIgh dying noise', 0.68), take('crea/scream_01', 0.75, v=0.5))], 'titaness.die': [heavy('femhurt/all', 0.65, a=4.96, b=6.08)],
    'pirate.say': [take('yell/2yell3', 0.9), take('yell/2yell10', 0.88)], 'pirate.hurt': [take(f'yell/{n}', 0.88) for n in ('2yell1', '2yell2', '2yell9')], 'pirate.die': [his(27.58, 28.44, 0.9), his(35.98, 37.2, 0.9), his(10.18, 12.1, 0.95)],
    # half a man, half a beast
    'smile.say': [take('rpgp/wolfman', 0.9), take('rpgp/mnstr4', 0.9), take('beast/Beast Growl 1', 0.95)], 'smile.hurt': [lay(take('yell/1yell16', 0.9), take(f'rpgp/mnstr{n}', 0.85, v=0.8)) for n in (3, 8, 13)], 'smile.die': [lay(his(33.56, 34.74, 0.88), take('beast/Dieing Beast', 0.9, v=0.8))],
    'dino.say': [take('beast/Beast Growl 2', 0.8), take('rpgp/giant2', 0.68)], 'dino.hurt': [take('rpgp/ogre3', 0.7), take('rpgp/ogre4', 0.7), take('rpgp/mnstr14', 0.7)], 'dino.die': [lay(take('beast/Dieing Beast', 0.6), take('rpgp/giant2', 0.5, v=0.7))],
    'agent.say': [take('strain/slightscream-01'), take('strain/slightscream-03')], 'agent.hurt': [take(f'strain/slightscream-{n}', 0.95) for n in ('04', '08', '13')], 'agent.die': [his(38.82, 39.4), his(44.96, 45.86), his(8.36, 9.06)],
    'agentess.say': [hers(0.46, 1.1)], 'agentess.hurt': [hers(2.1, 2.68), hers(3.72, 4.08), hers(7.34, 8.06)], 'agentess.die': [hers(4.96, 6.08), hers(11.7, 12.52)],
    # as big as a hill, and one hears it
    'drake.say': [take('beast/Beast Growl 1', 0.55), take('beast/Beast Growl 5', 0.65)], 'drake.hurt': [take('crea2/roar_04', 0.6), take('crea2/monster_19', 0.6)], 'drake.die': [lay(heavy('beast/Beast Growl 4', 0.6), take('beast/Dieing Beast', 0.45, v=0.8))],
    'drake.roar': [lay(heavy(f'beast/Beast Growl {n}', 0.7), heavy(f'crea2/roar_0{r}', 0.5)) for n, r in ((2, 4), (3, 5), (4, 6))],
}
tape, clips, now = [np.zeros(int(0.05 * RATE)), np.full(60, 0.95), np.zeros(int(0.3 * RATE))], {}, 0.35 + 60 / RATE   # the click by which the page finds the beginning
for name, takes in S.items():
    clips[name] = []
    for x in takes:
        x = x[:int(4.2 * RATE)]; loud = np.sqrt(np.convolve(x ** 2, np.ones(4000) / 4000, 'same')).max(); x = np.tanh(x / loud * 0.42) * 0.85 * np.minimum(1, np.arange(len(x))[::-1] / 2500)   # all as loud as the voices
        clips[name].append([round(now, 3), round(len(x) / RATE, 3)]); tape += [x, np.zeros(int(0.12 * RATE))]; now += (len(x) + int(0.12 * RATE)) / RATE
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '80k', os.path.join(HERE, 'public', 'voices', 'kin.mp3')], input=(np.concatenate(tape) * 32767).astype('<i2').tobytes(), check=True)
json.dump(clips, open(os.path.join(HERE, 'src', 'game', 'kin.json'), 'w'), separators=(',', ':'))
print(len(clips), 'sounds', round(now, 1), 's')
