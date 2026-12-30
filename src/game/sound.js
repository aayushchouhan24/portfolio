// Every sound of the block world: Minecraft's, by links to minecraft.wiki (wiki.js), or our own free recordings (SOUNDS.md), cut into one file by tools/sounds.py. The admin page says which. Silent until wake().
import { BLOCKS } from '../world/land.js'
import { bed } from './bed.js'
import { nextLine, reachOf, must } from '../world/lords.js'
import CREATURES from './foes.json'
import KIN from './kin.json'
import SPOKEN from './voices.json'
const FOES = { ...CREATURES, ...KIN }
import CLIPS from './sounds.json'
import { S } from './settings.js'
import { INSTEAD, WIKI } from './wiki.js'

const { abs, random, floor, max, min } = Math, MARK = 0.05   // where the click at the start of the file belongs
const madeOf = n => n === 'Scaffold' ? 'scaffold' : /glass|glow|neon|lamp|lantern|^ice$|packedice/i.test(n) ? 'glass' : /^(fake)?(raw)?(coal|gold|iron|diamond|emerald|copper|redstone|lapis)/i.test(n) ? 'ore' : /stone|deepslate|brick|obsidian|bedrock|furnace|lit|rack|magma|quartz|debris|basalt|prismarine|spawner|netherite|enchanter/i.test(n) ? 'stone' : /log|planks|wall|post|table|chest|ladder|campfire|torch|door|fence|gate|stairs|slab|sign|bookshelf|^pumpkin|^melon/i.test(n) ? 'wood' : /sand/i.test(n) ? 'sand' : /snow/i.test(n) ? 'snow' : /wool|^(lilac|purple|red|orange|yellow|lime|blue|cyan|black|gray|skinny|brown|pink)$|^bed|cactus|cobweb|sponge/i.test(n) ? 'cloth' : /dirt|farmland|gravel|clay/i.test(n) ? 'dirt' : 'grass'
const groupOf = n => FOES[n] || n === 'battle' || n.startsWith('v.') || SPOKEN.powers[n] ? 'creatures' : /\.|^(chest|shut|open|close|furnace|burn|boom|fuse|flint|portal)$/.test(n) ? 'blocks' : /^(villager|cow|pig|sheep|hen|love|zombie|skeleton|spider|slime|creeper|golem|golemhit|copper|copperup|copperstep|enderman|stare|warp)$/.test(n) ? 'creatures' : /^(rain|stream|surface|splash|swim|row|fizz|lava|fill|pour)$/.test(n) ? 'weather' : 'you'   // the sliders in the options

const CDN = 'https://ik.imagekit.io/technoaayush/portfolio/sound/'
let own, choice   // v: count it up after a new upload
const ours = () => { own ??= fetch(`${CDN}blocks.mp3?v=1`).then(r => { if (!r.ok) throw new Error(`blocks.mp3: ${r.status}`); return r.arrayBuffer() }); own.catch(() => {}); return own }
/** Asks which sounds to play: the links to minecraft.wiki, or our own recordings. No answer means the links: a sound that does not come from there is taken from our own. */
export const loadSounds = () => choice ??= fetch('/api/sounds', { signal: AbortSignal.timeout(6000) }).then(r => r.json()).then(d => d.wiki !== false, () => true).then(wiki => { if (!wiki) ours(); return wiki })

export function createSound() {
  let audio, out, loud, tape, foes, kin, wiki, on = false
  const said = {}   // when each line was heard last
  let talking = 0, speaker = null   // until when somebody speaks, and with which sound
  const spoken = {}, last = {}, loops = {}, files = {}, groups = {}, sets = {}, ready = {}   // ready: the takes of a sound, as [recording, from, how long, gain]
  const link = url => files[url] ??= fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer() }).then(b => audio.decodeAudioData(b)).then(b => {
    let peak = 0.05
    for (const v of b.getChannelData(0)) peak = max(peak, abs(v))
    return [b, 0, b.duration, min(4, 0.8 / peak)]
  })
  /** The gate has no recording: a deep hum that turns round itself, and air that is drawn in. */
  const hum = () => {
    const long = 8, rate = audio.sampleRate, b = audio.createBuffer(1, long * rate, rate), d = b.getChannelData(0), tones = [[55, 0.3, 0.13], [55.6, 0.3, 0.21], [82.6, 0.17, 0.34], [110.9, 0.12, 0.27], [164.4, 0.06, 0.45]]
    let slow = 0, slower = 0, peak = 0
    for (let i = 0; i < d.length; i++) {
      const t = i / rate; let v = 0
      for (const [f, loud, turn] of tones) v += loud * (0.6 + 0.4 * Math.sin(6.283 * turn * t + f)) * Math.sin(6.283 * f * t + 2.2 * Math.sin(6.283 * turn * t))
      const wide = 0.012 + 0.03 * (0.5 + 0.5 * Math.sin(6.283 * 0.25 * t)) ** 2; slow += (random() * 2 - 1 - slow) * wide; slower += (slow - slower) * 0.004
      d[i] = v + (slow - slower) * 1.5; peak = max(peak, abs(d[i]))
    }
    return [[b, 0, long, 0.8 / peak]]
  }
  /** One of our files with many takes in it: [recording, how much later than written]. */
  // the first voices are on the CDN, all that came later are in public/voices
  const taped = file => fetch((/^voices\/(?!emberlord|frostdragon|earthdragon|powers)/.test(file) ? import.meta.env?.BASE_URL ?? '/' : CDN) + file).then(r => { if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.arrayBuffer() }).then(b => audio.decodeAudioData(b)).then(b => [b, max(0, b.getChannelData(0).findIndex(v => abs(v) > 0.4)) / b.sampleRate - MARK])
  const cut = async name => {
    if (name === 'portal') return hum()
    if (name === 'battle') return [await link(`${CDN}battle.mp3?v=1`)]
    const [, who, what] = name.startsWith('v.') ? name.split('.') : [0, 'powers', name]
    if (SPOKEN[who]?.[what]) { const [b, late] = await (spoken[who] ??= taped(`voices/${who}.mp3?v=2`).catch(e => { delete spoken[who]; throw e })); return SPOKEN[who][what].map(([from, long]) => [b, from + late, long, 1]) }
    if (FOES[name]) { const [b, late] = await (KIN[name] ? kin ??= taped('voices/kin.mp3?v=1') : foes ??= taped('foes.mp3?v=1')); return FOES[name].map(([from, long]) => [b, from + late, long, 1]) }
    tape ??= ours().then(b => audio.decodeAudioData(b.slice(0))).then(b => [b, b.getChannelData(0).findIndex(v => abs(v) > 0.4) / b.sampleRate - MARK])
    const [b, late] = await tape
    return CLIPS[INSTEAD[name] || name].map(([from, long]) => [b, from + late, long, 1])
  }
  /** Gets the takes of one sound, when it is first heard. */
  const fetchSet = name => sets[name] ??= (async () => {
    const got = wiki && WIKI[name] ? (await Promise.allSettled(WIKI[name].map(link))).flatMap(r => r.value ? [r.value] : []) : []
    ready[name] = got.length ? got : await cut(name)   // the wiki does not answer, or this browser cannot read .ogg
  })().catch(() => { delete sets[name] })   // quiet, and asked for again the next time
  const start = (name, volume, pan, pitch, group = groupOf(name)) => {
    const takes = ready[name], words = name.startsWith('v.') && !name.endsWith('.hurt'), now = audio.currentTime
    let i = floor(random() * takes.length)
    if (i === last[name]) i = (i + 1) % takes.length   // never the same one twice
    if (words) {   // one voice at a time, and nobody repeats themselves: better silent than the same line again
      if (now < talking - 1.2 && must(name)) { const { hushed } = sfx; return setTimeout(() => hushed === sfx.hushed && start(name, volume, pan, pitch, group), (talking - 1.2 - now) * 1000 + 30) }   // in a story one answers the other at once
      if (now < talking && !must(name) && !/\.(wake|fall)$/.test(name) || (i = nextLine(name, takes.length, said, now)) < 0) return
      said[name + i] = now; talking = now + takes[i][2] + 1.5
    }
    last[name] = i
    const s = audio.createBufferSource(), g = audio.createGain(), p = audio.createStereoPanner(), [b, from, long, gain] = takes[i]
    s.buffer = b
    s.playbackRate.value = 1 + (random() * 2 - 1) * pitch
    g.gain.value = volume * gain
    p.pan.value = pan
    s.connect(g).connect(p).connect(groups[group])
    s.start(0, from, long); if (words) speaker = s
  }
  const play = (name, volume, pan = 0, pitch = 0.08, group) => {
    if (!on) return
    if (ready[name]) return start(name, volume, pan, pitch, group)
    const asked = audio.currentTime
    fetchSet(name).then(() => { if (ready[name] && audio.currentTime - asked < (must(name) ? 12 : name.startsWith('v.') ? 4 : 0.5)) start(name, volume, pan, pitch, group) })   // later it would no longer fit what we see
  }
  /** Plays a sound. at, ear: where it is and where we are, if it is not our own. */
  const sfx = (name, volume = 1, at, ear) => {
    let pan = 0
    if (at) {
      const far = at.distanceTo(ear)
      volume *= max(0, 1 - far / reachOf(name))
      if (name.startsWith('v.')) volume *= volume   // words fade sooner than blows
      pan = ((at.x - ear.x) * sfx.right.x + (at.z - ear.z) * sfx.right.z) / max(far, 1.5) * 0.7
    }
    if (volume > 0.01) play(name, volume, pan, name === 'level' || name === 'xp' ? 0.02 : 0.08)
  }
  /** Somebody explains something: one line, always, and whatever was said before stops. No name: silence. Gives how many seconds it takes, 0 if it is not heard. */
  let speech, asked = 0
  /** Whoever speaks falls silent, and whoever waited to: a scene begins. */
  sfx.hushed = 0; sfx.hush = () => { sfx.hushed++; talking = 0; try { speaker?.stop() } catch { } speaker = null }
  /** Fetches the voices of a story before they are needed, so that nobody opens a mouth and says nothing. */
  sfx.warm = () => { if (on) for (const who in SPOKEN) if (/^last/.test(who)) for (const what in SPOKEN[who]) fetchSet(`v.${who}.${what}`) }
  sfx.speech = async name => {
    const mine = ++asked; speech?.stop(); speech = null
    if (!on || !name) return 0
    await fetchSet(name); if (mine !== asked || !ready[name]) return 0
    const [b, from, long, gain] = ready[name][0], g = audio.createGain(); speech = audio.createBufferSource(); speech.buffer = b; g.gain.value = gain
    speech.connect(g).connect(groups[groupOf(name)]); speech.start(0, from, long); talking = audio.currentTime + long + 1
    return long
  }
  /** Which way our right ear points. */
  sfx.right = { x: 1, z: 0 }
  /** A block. how: 'step', 'dig' or 'break'. */
  sfx.block = (id, volume, how, at, ear) => { const of = madeOf(BLOCKS[id].name); sfx(`${of === 'ore' && how === 'step' ? 'stone' : of}.${how}`, volume, at, ear) }
  /** A sound that goes on: 'rain' or 'stream', and how loud it is now, 0 to 1. */
  sfx.loop = (name, volume, group = groupOf(name)) => {
    let g = loops[name + group]
    if (!on || !g && !volume) return
    if (!g) {
      g = loops[name + group] = audio.createGain(); g.gain.value = 0
      g.connect(groups[group])
      fetchSet(name).then(() => {
        if (!ready[name]) return
        const rate = ready[name][0][0].sampleRate, s = audio.createBufferSource()
        const all = bed(ready[name].map(([b, from, long, gain]) => [b.getChannelData(0).subarray(floor(from * rate), floor((from + long) * rate)), gain]))
        s.buffer = audio.createBuffer(1, all.length, rate); s.buffer.copyToChannel(all, 0)
        s.loop = true; s.connect(g); s.start()   // the speaker repeats it by itself: it never waits for the page
      })
    }
    g.gain.setTargetAtTime(volume, audio.currentTime, 0.5)
  }
  /** A soft bell of our own. n: step of a scale in which nothing sounds wrong. */
  sfx.note = n => {
    if (!on) return
    const f = 261.63 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + floor(n / 5)), t = audio.currentTime
    for (const [k, v] of [[1, 0.3], [2, 0.09], [3.01, 0.04]]) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3 / k); o.connect(g).connect(groups.you); o.start(t); o.stop(t + 1.4) }
  }
  /** The speaker, for sounds that are made elsewhere, or null while all is silent. */
  sfx.tap = () => on ? { audio, out: groups.you } : null
  /** One of these sounds as our own: it is heard behind the gate too, where the island is hushed. */
  sfx.mine = (name, volume) => play(name, volume, 0, 0.08, 'you')
  /** Nothing of the world is heard, only what we do ourselves: for the worlds behind the gate. */
  let hushed = false
  sfx.hush = yes => { hushed = yes; sfx.levels() }
  /** Takes over the volumes from the options. */
  sfx.levels = () => { if (!audio) return; loud.gain.value = (S.master / 100) ** 2; for (const g in groups) groups[g].gain.value = hushed && g !== 'you' ? 0 : (S[g] / 100) ** 2 }
  sfx.wake = async () => {
    if (audio) return
    audio = new AudioContext()
    out = audio.createDynamicsCompressor()   // many at once must not crackle
    out.threshold.value = -10; out.ratio.value = 8
    loud = audio.createGain()
    out.connect(loud).connect(audio.destination)
    for (const g of ['blocks', 'creatures', 'weather', 'you']) { groups[g] = audio.createGain(); groups[g].connect(out) }
    sfx.levels()
    if (audio.state === 'suspended') for (const what of ['pointerdown', 'keydown']) addEventListener(what, () => audio.resume(), { once: true })   // the page started itself anew: no finger has touched it yet
    document.addEventListener('visibilitychange', () => document.hidden ? audio.suspend() : audio.resume())
    wiki = await loadSounds()
    on = true
    for (const name of ['grass.step', 'click', 'pickup', 'grass.dig', 'grass.break', 'dirt.break', 'swing', 'hurt']) await fetchSet(name)   // what we hear first
  }
  return sfx
}
