// The sounds of the white world and the drawn one: pencil, paper and brush, all made here. The slide and the white floor sound like the block world, see journey.js.
const { max, random } = Math

/** sfx: sound.js, which owns the speaker. Returns tone(name, volume) and tone.loop(name, volume). */
export function createTones(sfx) {
  let noise = null, foot = 0
  const loops = {}
  /** One stroke of noise. f: its colour from, to; q: how narrow; at: later by. */
  const stroke = ({ audio, out }, v, long, [f0, f1 = f0], { q = 1, at = 0, soft = 0.006, type = 'bandpass' } = {}) => {
    if (!noise) { noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1 }
    const t = audio.currentTime + at, s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain()
    s.buffer = noise; f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + long)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + soft); g.gain.exponentialRampToValueAtTime(1e-4, t + long)
    s.connect(f).connect(g).connect(out); s.start(t, random() * 1.2, long + 0.05)
  }
  /** One tone, gliding. */
  const ring = ({ audio, out }, v, long, [f0, f1 = f0], { at = 0, type = 'sine', soft = 0.005, shake = 0 } = {}) => {
    const t = audio.currentTime + at, o = audio.createOscillator(), g = audio.createGain()
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + long)
    if (shake) { const l = audio.createOscillator(), d = audio.createGain(); l.frequency.value = 7; d.gain.value = shake; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + long) }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + soft); g.gain.exponentialRampToValueAtTime(1e-4, t + long)
    o.connect(g).connect(out); o.start(t); o.stop(t + long + 0.02)
  }
  const rustle = (a, v, n, from = 0) => { for (let i = 0; i < n; i++) stroke(a, v * (0.5 + random() * 0.5), 0.05 + random() * 0.09, [2600 + random() * 3800, 1800 + random() * 2500], { q: 0.8, at: from + i * 0.045 + random() * 0.03, soft: 0.012 }) }
  const NAMES = {
    step(a, v) { foot ^= 1; stroke(a, v * 0.55, 0.055, [foot ? 1900 : 1550, 900], { q: 1.4 }); ring(a, v * 0.5, 0.06, [foot ? 150 : 132, 70]) },   // a pencil put down on paper
    soft(a, v) { foot ^= 1; stroke(a, v * 0.7, 0.09, [foot ? 700 : 560, 240], { q: 0.7, soft: 0.012 }); ring(a, v * 0.35, 0.08, [95, 55]) },   // a shoe on a bare white floor
    jump(a, v) { stroke(a, v * 0.8, 0.17, [700, 3400], { q: 1.6, soft: 0.03 }) },
    flip(a, v) { stroke(a, v * 0.8, 0.14, [900, 3800], { q: 1.8, soft: 0.03 }); stroke(a, v * 0.7, 0.2, [3800, 800], { q: 1.8, at: 0.13, soft: 0.04 }) },
    dash(a, v) { stroke(a, v, 0.24, [5200, 600], { q: 1.1, soft: 0.01 }); stroke(a, v * 0.4, 0.3, [300, 1600], { q: 2, soft: 0.05 }) },
    swish(a, v) { stroke(a, v * 0.9, 0.11, [1500 + random() * 700, 4600], { q: 2.2, soft: 0.02 }) },
    hit(a, v) { ring(a, v * 0.9, 0.16, [210 + random() * 40, 52], { type: 'triangle' }); stroke(a, v * 0.9, 0.07, [2600, 900], { q: 0.6 }) },
    kapow(a, v) { ring(a, v, 0.34, [260, 38], { type: 'triangle' }); stroke(a, v, 0.12, [3600, 700], { q: 0.5 }); stroke(a, v * 0.4, 0.5, [900, 200], { q: 0.7, at: 0.05 }) },
    land(a, v) { ring(a, v, 0.2, [130, 42]); stroke(a, v * 0.6, 0.12, [1100, 300], { q: 0.7 }); rustle(a, v * 0.18, 3, 0.03) },
    slam(a, v) { ring(a, v, 0.9, [92, 27], { type: 'triangle' }); stroke(a, v * 0.8, 0.7, [700, 90], { q: 0.4, type: 'lowpass' }); stroke(a, v * 0.35, 0.09, [2400, 900]); rustle(a, v * 0.15, 8, 0.12) },
    page(a, v) { rustle(a, v * 0.55, 8); stroke(a, v * 0.4, 0.45, [500, 2600], { q: 0.9, soft: 0.16 }); [392, 587.3, 784].forEach((f, i) => ring(a, v * 0.16, 0.9, [f], { at: 0.16 + i * 0.07 })) },
    goo(a, v) { stroke(a, v * 0.9, 2.4, [130, 420], { q: 1.2, type: 'lowpass', soft: 0.5 }); ring(a, v * 0.4, 2.4, [58, 41], { soft: 0.4, shake: 9 }); for (let i = 0; i < 16; i++) { const at = 0.1 + i * 0.14 + random() * 0.08, f = 190 + random() * 260; ring(a, v * 0.22, 0.09, [f, f * 2.1], { at, soft: 0.02 }); stroke(a, v * 0.35, 0.08, [500 + random() * 700, 260], { q: 3, at, soft: 0.015 }) } },   // wet, and alive
    leave(a, v) { rustle(a, v * 0.5, 6); stroke(a, v * 0.35, 0.35, [2400, 500], { q: 0.9, soft: 0.1 }); [587.3, 392].forEach((f, i) => ring(a, v * 0.14, 0.7, [f], { at: 0.1 + i * 0.08 })) },
    call(a, v) { ring(a, v * 0.3, 0.24, [620, 1180], { soft: 0.04 }); ring(a, v * 0.3, 0.5, [880, 1560], { at: 0.26, soft: 0.05, shake: 14 }) },
    beam(a, v) { ring(a, v * 0.32, 1.3, [240, 900], { soft: 0.12, shake: 22 }); ring(a, v * 0.16, 1.3, [362, 1350], { soft: 0.12, shake: 30 }) },
    aboard(a, v) { [330, 495, 660, 990].forEach((f, i) => ring(a, v * 0.24, 0.16, [f, f * 1.06], { at: i * 0.07, type: 'triangle' })) },
    zoom(a, v) { ring(a, v * 0.3, 1.5, [70, 620], { type: 'sawtooth', soft: 0.1 }); stroke(a, v * 0.8, 1.5, [300, 4200], { q: 0.6, soft: 0.2 }) },
    crack(a, v) { for (let i = 0; i < 9; i++) stroke(a, v * (0.4 + random() * 0.6), 0.03, [3000 + random() * 4000, 1500], { q: 0.8, at: i * 0.05 * random() * 2 + i * 0.02, soft: 0.001 }); ring(a, v * 0.5, 0.6, [70, 34], { type: 'triangle' }) },
    shatter(a, v) { ring(a, v, 1, [110, 26], { type: 'triangle' }); stroke(a, v, 0.5, [5200, 500], { q: 0.4 }); for (let i = 0; i < 14; i++) ring(a, v * 0.08, 0.25 + random() * 0.4, [1800 + random() * 4200], { at: 0.04 + random() * 0.5 }) },
  }
  const tone = (name, volume = 1) => { const a = sfx.tap(); if (a) NAMES[name](a, volume * 0.6) }
  /** What goes on: 'wind' in the tunnels, 'hum' of the ship. volume 0 ends it. */
  tone.loop = (name, volume) => {
    const a = sfx.tap()
    if (!a || !loops[name] && !volume) return
    const { audio, out } = a
    if (!volume) { const l = loops[name], t = audio.currentTime; delete loops[name]; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, 0.25); for (const s of l.on) s.stop(t + 1.6); return }
    if (!loops[name]) {
      const g = audio.createGain(), on = [], l = loops[name] = { g, on }, wave = (f, v, to, type = 'sine') => { const o = audio.createOscillator(), d = audio.createGain(); o.type = type; o.frequency.value = f; d.gain.value = v; o.connect(d).connect(to); o.start(); on.push(o); return o }
      g.gain.value = 0; g.connect(out)
      if (name === 'wind') {
        const f = audio.createBiquadFilter(), s = audio.createBufferSource(), b = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate), d = b.getChannelData(0), k = audio.sampleRate / 4
        for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1
        for (let i = 0; i < k; i++) d[i] = d[i] * Math.sqrt(i / k) + d[d.length - k + i | 0] * Math.sqrt(1 - i / k)   // no seam where it starts again
        s.buffer = b; s.loop = true; s.loopEnd = 3 - 0.25; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.9
        wave(0.31, 260, f.frequency); s.connect(f).connect(g); s.start(); on.push(s); wave(58, 0.22, g); wave(87.3, 0.1, g)
      } else { const h = wave(96, 0.3, g, 'triangle'); wave(5.5, 7, h.frequency); wave(193, 0.12, g); wave(289, 0.06, g) }
      l.name = name
    }
    loops[name].g.gain.setTargetAtTime(max(0, volume) * 0.8, audio.currentTime, 0.3)
  }
  /** Everything that goes on ends. */
  tone.quiet = () => { for (const n in loops) tone.loop(n, 0) }
  return tone
}
