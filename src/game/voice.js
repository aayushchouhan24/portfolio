// Talking to whoever is near. The sound goes straight from browser to browser (WebRTC) where their networks allow it. Until that line stands, and wherever it never does, it goes through the shared world instead, so nobody is ever silent.
import { S } from './settings.js'
import { createSqueeze, unsqueeze } from './squeeze.js'
import parts from './voice.worklet.js?url&no-inline'

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]
const FULL = 3, SILENT = 26   // metres: up to here as loud as it gets, and from here nothing
const PATIENCE = 9000, GAP = 2500   // ms a line has to come about before we call anew; how long it may be broken before we do
const HUSH = 0.006, TAIL = 12   // how loud somebody is who talks; for how many pieces of 40 ms we go on after that
const { abs, max, min, sqrt } = Math
export const loudness = far => max(0, min(1, 1 - (far - FULL) / (SILENT - FULL))) ** 2
/** The highest tone that still comes through, in Hz: far voices are dull, those behind walls more so. */
export const clearness = (far, walls) => 14000 * 0.16 ** min(1, far / SILENT) * 0.3 ** min(2, walls)

/** Hears whoever talks near us, from the start; start() lets them hear us too. send(id, data): tells one of them something about our line. say(ids, piece): sends them a piece of our voice through the world.
    where(id): { x: metres to our right, y: above us, z: behind us, walls: how many are between us }, or nothing. show(people): [{ id, name, talks, late: whether they did a moment ago, mute }], when that changes. lost(): the microphone is gone for good. */
export function createVoice({ send, say, where, show, lost }) {
  const audio = new AudioContext({ latencyHint: 'interactive' }), peers = new Map(), muted = new Set(), wave = new Uint8Array(256), out = audio.createDynamicsCompressor()
  out.connect(audio.destination)   // many at once must not crackle
  const wake = () => { if (audio.state !== 'running' && audio.state !== 'closed') audio.resume().catch(() => {}) }
  wake(); for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true })   // on a phone only the end of a tap counts
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake() })
  const ready = audio.audioWorklet.addModule(parts).then(() => true, e => { console.error('voice', e); return false })
  let shown = '', track = null, mouth = null   // track: of our microphone, while it is on. mouth: { source, node } that cuts it into pieces
  const stands = p => p.pc?.connectionState === 'connected'

  // ---- the straight line
  const hang = p => { if (p.pc) { p.pc.onicecandidate = p.pc.ontrack = null; p.pc.close() } p.source?.disconnect(); if (p.el) p.el.srcObject = null; p.pc = p.source = p.el = null }
  function line(p) {
    hang(p)
    const pc = p.pc = new RTCPeerConnection({ iceServers: ICE }), n = p.n
    pc.onicecandidate = e => { if (e.candidate) send(p.id, JSON.stringify({ n, ice: e.candidate })) }
    pc.ontrack = ({ streams: [s], track }) => {
      s ||= new MediaStream([track])
      p.source?.disconnect()
      p.el = Object.assign(new Audio(), { srcObject: s, muted: true }); p.el.play().catch(() => {})   // Chrome gives the sound to Web Audio only when an element plays it too
      p.source = audio.createMediaStreamSource(s); p.source.connect(p.straight)
    }
    return pc
  }
  /** Both ways from the start, silent while our microphone is off: so nothing has to be agreed on anew when somebody begins to talk. */
  const speak = way => { way.direction = 'sendrecv'; return way.sender.replaceTrack(track) }
  /** n: which of our calls this is. What still comes from an earlier one is not for this line. */
  async function call(p) { p.n++; p.tries++; p.since = performance.now(); p.broke = 0; const pc = line(p); await speak(pc.addTransceiver('audio')); await pc.setLocalDescription(); if (p.pc === pc) send(p.id, JSON.stringify({ n: p.n, sdp: pc.localDescription })) }
  async function take(p, text) {
    const { sdp, ice, n = p.n } = JSON.parse(text)
    if (sdp?.type === 'offer' && !p.calls) { p.n = n; const pc = line(p); await pc.setRemoteDescription(sdp); await speak(pc.getTransceivers()[0]); await pc.setLocalDescription(); if (p.pc === pc) send(p.id, JSON.stringify({ n, sdp: pc.localDescription })); return }
    if (n !== p.n) return
    if (sdp?.type === 'answer' && p.calls) await p.pc?.setRemoteDescription(sdp)
    else if (ice) await p.pc?.addIceCandidate(ice)
  }
  /** Calls anew when a line broke or never came about; less and less often, for the world carries the voice meanwhile. */
  function watch(p, now) {
    if (stands(p)) { p.tries = 0; p.broke = 0; p.stood = true; return }
    if (!p.calls) return
    if (p.stood && !p.broke) p.broke = now
    const wait = p.stood ? GAP : PATIENCE * min(8, 2 ** max(0, p.tries - 1))
    if (now - (p.stood ? p.broke : p.since) > wait) { p.stood = false; call(p).catch(() => {}) }
  }

  // ---- through the world
  const squeeze = createSqueeze()
  let tail = 0, before = null   // how many pieces we still send; the last one we did not, for a word begins softly
  function piece(data) {
    let sum = 0; for (const v of data) sum += v * v
    const loud = !!track?.enabled && sqrt(sum / data.length) > HUSH, was = tail
    tail = loud ? TAIL : track?.enabled ? max(0, tail - 1) : 0
    const ids = [...peers.values()].filter(p => !stands(p)).map(p => p.id)
    if (!ids.length || !tail && !was) { before = data; return }
    if (!was && before) say(ids, squeeze(before))
    before = null
    say(ids, tail ? squeeze(data) : '')
  }
  async function cut() {
    mouth?.source.disconnect(); mouth?.node.disconnect(); mouth = null
    if (!track || !await ready || !track || mouth) return
    const source = audio.createMediaStreamSource(new MediaStream([track])), low = audio.createBiquadFilter(), node = new AudioWorkletNode(audio, 'mouth', { channelCount: 1, channelCountMode: 'explicit', numberOfOutputs: 1 })
    low.frequency.value = 7000; node.port.onmessage = e => piece(e.data)
    source.connect(low).connect(node).connect(audio.destination)   // it says nothing, but only what leads to the speaker is run
    mouth = { source, node }
  }
  async function ear(p) {
    if (!await ready || p.gone) return
    p.ear = new AudioWorkletNode(audio, 'ear', { numberOfInputs: 0, outputChannelCount: [1] }); p.ear.connect(p.round)
  }

  // ---- everybody near
  function meet(id, name, calls) {
    const p = { id, name, calls: !!calls, turn: Promise.resolve(), n: 0, tries: 0, since: performance.now(), broke: 0, round: audio.createGain(), straight: audio.createGain(), meter: audio.createAnalyser(), low: audio.createBiquadFilter(), gain: audio.createGain(), pan: new PannerNode(audio, { panningModel: 'HRTF', distanceModel: 'linear', rolloffFactor: 0 }) }
    p.meter.fftSize = 256; p.gain.gain.value = 0
    for (const from of [p.round, p.straight]) { from.connect(p.meter); from.connect(p.low) }
    p.low.connect(p.gain).connect(p.pan).connect(out)
    peers.set(id, p); ear(p)
    if (calls) call(p).catch(() => {})
  }
  function part(p) { p.gone = true; hang(p); p.ear?.port.close(); for (const n of [p.ear, p.round, p.straight, p.low, p.gain, p.pan]) n?.disconnect(); peers.delete(p.id) }
  const give = () => { for (const { pc } of peers.values()) for (const way of pc?.getTransceivers() ?? []) way.sender.replaceTrack(track).catch(() => {}) }
  setInterval(() => {
    const list = [], now = performance.now(), t = audio.currentTime
    for (const p of peers.values()) {
      const at = p.group ? { x: 0, y: 0, z: 0 } : where(p.id), far = at ? Math.hypot(at.x, at.y, at.z) : SILENT, walls = at?.walls || 0, mute = muted.has(p.name)
      p.gain.gain.setTargetAtTime(mute || !S.hear ? 0 : loudness(far) * 0.75 ** min(2, walls) * (S.voice / 100) * (S.master / 100), t, 0.08)
      p.low.frequency.setTargetAtTime(clearness(far, walls), t, 0.12)
      if (at) { p.pan.positionX.setTargetAtTime(at.x, t, 0.05); p.pan.positionY.setTargetAtTime(at.y, t, 0.05); p.pan.positionZ.setTargetAtTime(at.z - 1, t, 0.05) }   // a little before us: who stands in us is not suddenly at one ear
      p.straight.gain.setTargetAtTime(now - (p.came ?? -1e9) < 250 ? 0 : 1, t, 0.02)   // never both ways at once
      let loud = 0; p.meter.getByteTimeDomainData(wave); for (const v of wave) loud = max(loud, abs(v - 128))
      if (loud > 6) p.heard = now
      watch(p, now)
      if (far < SILENT) list.push({ id: p.id, name: p.name, talks: now - (p.heard ?? -1e9) < 350, late: now - (p.heard ?? -1e9) < 4000, mute })
    }
    const text = JSON.stringify(list); if (text !== shown) { shown = text; show(list) }
  }, 100)

  async function start() {
    wake()
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    const open = track?.enabled ?? true
    track = mic.getAudioTracks()[0]; track.enabled = open
    track.onended = () => start().catch(() => lost())   // a headset was pulled out: on with what is left
    give(); cut()
  }
  return {
    /** Whether we have a microphone, and whether they hear us. */
    get on() { return !!track }, get open() { return !!track?.enabled }, set open(yes) { track.enabled = yes },
    /** Asks for the microphone; throws when we may not have it. */
    start,
    stop() { track.onended = null; track.stop(); track = null; give(); cut() },
    mute(id) { const name = peers.get(id)?.name; if (!muted.delete(name)) muted.add(name) },   // by name: whoever comes back has another number
    /** list: everybody whom we hear or who hears us: [[id, name, whether it is us who calls, whether they are in our group: then as if they stood next to us], ...]. */
    near(list) {
      for (const p of [...peers.values()]) if (!list.some(r => r[0] === p.id)) part(p)
      for (const [id, name, calls, group] of list) { if (!peers.has(id)) meet(id, name, calls); Object.assign(peers.get(id), { name, group: !!group }) }
    },
    /** What one of them told us. One after the other: a road only makes sense after the call it belongs to. */
    hear(id, text) { const p = peers.get(id); if (p) p.turn = p.turn.then(() => take(p, text)).catch(() => {}) },
    /** A piece of somebody's voice came through the world; '' when they stopped. */
    said(id, text) { const p = peers.get(id); if (!p?.ear) return; p.came = performance.now(); try { p.ear.port.postMessage(text ? unsqueeze(text) : null) } catch {} },
    /** How each of the others is connected, for whoever wants to know. */
    get lines() { return [...peers.values()].map(p => [p.name, stands(p) ? 'straight' : 'world', p.pc?.connectionState || 'none']) },
  }
}
