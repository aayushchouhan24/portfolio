// Talking to whoever is near. The sound goes straight from browser to browser (WebRTC); the shared world only introduces them and says who is close enough.
import { S } from './settings.js'

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]   // shortcut: no relay, so about one strict network in ten stays silent. Add a TURN server here when that matters
const FULL = 3, SILENT = 26   // metres: up to here as loud as it gets, and from here nothing
export const loudness = far => Math.max(0, Math.min(1, 1 - (far - FULL) / (SILENT - FULL))) ** 2

/** Hears whoever talks near us, from the start; start() lets them hear us too. send(id, data): tells one of them something. far(id): how many metres away they are. show(people): [{ id, name, talks, mute }], when that changes. */
export function createVoice({ send, far, show, lost }) {
  const audio = new AudioContext(), peers = new Map(), muted = new Set(), wave = new Uint8Array(256)
  const wake = () => { if (audio.state === 'suspended') audio.resume() }
  wake(); for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake)   // some browsers want a tap first
  let shown = '', track = null   // track: of our microphone, while it is on
  const hang = p => { clearTimeout(p.again); if (p.pc) { p.pc.onicecandidate = p.pc.ontrack = p.pc.onconnectionstatechange = null; p.pc.close() } p.source?.disconnect(); p.gain?.disconnect(); if (p.el) p.el.srcObject = null; p.pc = p.source = p.gain = p.ear = p.el = null }
  function line(p) {
    hang(p)
    const pc = p.pc = new RTCPeerConnection({ iceServers: ICE })
    pc.onicecandidate = e => { if (e.candidate) send(p.id, JSON.stringify({ ice: e.candidate })) }
    pc.ontrack = ({ streams: [s], track }) => {
      s ||= new MediaStream([track])
      p.el = Object.assign(new Audio(), { srcObject: s, muted: true }); p.el.play().catch(() => {})   // Chrome gives the sound to Web Audio only when an element plays it too
      p.source = audio.createMediaStreamSource(s); p.gain = audio.createGain(); p.gain.gain.value = 0; p.ear = audio.createAnalyser(); p.ear.fftSize = 256
      p.source.connect(p.ear); p.source.connect(p.gain).connect(audio.destination)
    }
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { hang(p); if (p.calls) p.again = setTimeout(call, 4000, p) } }
    return pc
  }
  /** Both ways from the start, silent while our microphone is off: so nothing has to be agreed on anew when somebody begins to talk. */
  const speak = way => { way.direction = 'sendrecv'; return way.sender.replaceTrack(track) }
  async function call(p) { const pc = line(p); await speak(pc.addTransceiver('audio')); await pc.setLocalDescription(); if (p.pc === pc) send(p.id, JSON.stringify({ sdp: pc.localDescription })) }
  async function take(p, text) {
    const { sdp, ice } = JSON.parse(text)
    if (sdp?.type === 'offer' && !p.calls) { const pc = line(p); await pc.setRemoteDescription(sdp); await speak(pc.getTransceivers()[0]); await pc.setLocalDescription(); if (p.pc === pc) send(p.id, JSON.stringify({ sdp: pc.localDescription })) }
    else if (sdp?.type === 'answer' && p.calls) await p.pc?.setRemoteDescription(sdp)
    else if (ice) await p.pc?.addIceCandidate(ice)
  }
  const give = () => { for (const { pc } of peers.values()) for (const way of pc?.getTransceivers() ?? []) way.sender.replaceTrack(track).catch(() => {}) }
  setInterval(() => {
    const list = []
    for (const p of peers.values()) {
      if (p.gain) p.gain.gain.setTargetAtTime(muted.has(p.id) ? 0 : loudness(far(p.id) ?? SILENT) * (S.voice / 100) * (S.master / 100), audio.currentTime, 0.08)
      let loud = 0; if (p.ear) { p.ear.getByteTimeDomainData(wave); for (const v of wave) loud = Math.max(loud, Math.abs(v - 128)) }
      if (loud > 6) p.heard = performance.now()
      list.push({ id: p.id, name: p.name, talks: performance.now() - (p.heard ?? -1e9) < 350, mute: muted.has(p.id) })
    }
    const text = JSON.stringify(list); if (text !== shown) { shown = text; show(list) }
  }, 100)
  return {
    /** Whether we have a microphone, and whether they hear us. */
    get on() { return !!track }, get open() { return !!track?.enabled }, set open(yes) { track.enabled = yes },
    /** Asks for the microphone; throws when we may not have it. */
    async start() {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      track = mic.getAudioTracks()[0]; track.onended = () => lost()
      give()
    },
    stop() { track.onended = null; track.stop(); track = null; give() },
    mute(id) { if (!muted.delete(id)) muted.add(id) },
    /** list: everybody near whom we hear or who hears us: [[id, name, whether it is us who calls], ...]. */
    near(list) {
      for (const [id, p] of peers) if (!list.some(r => r[0] === id)) { hang(p); peers.delete(id) }
      for (const [id, name, calls] of list) { const p = peers.get(id); if (p) { p.name = name; continue } const fresh = { id, name, calls: !!calls, turn: Promise.resolve() }; peers.set(id, fresh); if (calls) call(fresh).catch(() => {}) }
    },
    /** What one of them told us. One after the other: a road only makes sense after the call it belongs to. */
    hear(id, text) { const p = peers.get(id); if (p) p.turn = p.turn.then(() => take(p, text)).catch(() => {}) },
  }
}
