// The sounds of the drawn world: soft blows, paper, and the engines of the ship. All are cut into one file by tools/tones.py, see SOUNDS.md. The slide and the white floor sound like the block world, see journey.js.
import CLIPS from './tones.json'

const { abs, floor, max, random } = Math, MARK = 0.05   // where the click at the start of the file belongs
const SHIP = /^(call|beam|taken|crack|zoom|shatter)$/   // always at the same pace: they follow each other closely

/** sfx: sound.js, which owns the speaker. Returns tone(name, volume), tone.loop(name, volume) and tone.load(). */
export function createTones(sfx) {
  let file = null, tape = null, ready = null
  const loops = {}, last = {}
  const bytes = () => file ??= fetch('https://ik.imagekit.io/technoaayush/portfolio/sound/tones.mp3?v=1').then(r => { if (!r.ok) throw new Error(`tones.mp3: ${r.status}`); return r.arrayBuffer() }).catch(e => { file = null; throw e })
  /** Gets the file, and reads it once there is a speaker. ready: [recording, how much later than written: browsers put different silence before an mp3]. */
  const load = () => {
    const a = sfx.tap()
    if (!a) return bytes()
    return tape ??= bytes().then(b => a.audio.decodeAudioData(b.slice(0))).then(b => ready = [b, max(0, b.getChannelData(0).findIndex(v => abs(v) > 0.4)) / b.sampleRate - MARK]).catch(e => { tape = null; throw e })
  }
  const start = ({ audio, out }, name, volume) => {
    const takes = CLIPS[name], s = audio.createBufferSource(), g = audio.createGain()
    let i = floor(random() * takes.length)
    if (i === last[name]) i = (i + 1) % takes.length   // never the same one twice
    last[name] = i
    s.buffer = ready[0]; if (!SHIP.test(name)) s.playbackRate.value = 0.95 + random() * 0.1
    g.gain.value = volume; s.connect(g).connect(out); s.start(0, takes[i][0] + ready[1], takes[i][1])
  }
  const tone = (name, volume = 1) => {
    const a = sfx.tap(); if (!a) return
    if (ready) return start(a, name, volume)
    const asked = a.audio.currentTime
    load().then(() => { if (a.audio.currentTime - asked < 0.4) start(a, name, volume) }, () => {})   // later it would no longer fit what we see
  }
  /** So that the first sound is not late. */
  tone.load = () => { load().catch(() => {}) }
  /** What goes on: 'wind' in the tunnels, 'hum' of the ship. volume 0 ends it. */
  tone.loop = (name, volume) => {
    const a = sfx.tap()
    if (!a || !loops[name] && !volume) return
    const { audio, out } = a, t = audio.currentTime
    if (!volume) { const l = loops[name]; delete loops[name]; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, 0.25); l.s?.stop(t + 1.6); return }
    if (!loops[name]) {
      const l = loops[name] = { g: audio.createGain(), s: null }
      l.g.gain.value = 0; l.g.connect(out)
      load().then(() => {
        if (loops[name] !== l) return   // it has ended already
        const [from, long] = CLIPS[name][0], s = l.s = audio.createBufferSource()
        s.buffer = ready[0]; s.loop = true; s.loopStart = from + ready[1]; s.loopEnd = s.loopStart + long; s.connect(l.g); s.start(0, s.loopStart)
      }, () => {})
    }
    loops[name].g.gain.setTargetAtTime(max(0, volume), t, 0.3)
  }
  /** Everything that goes on ends. */
  tone.quiet = () => { for (const n in loops) tone.loop(n, 0) }
  return tone
}
