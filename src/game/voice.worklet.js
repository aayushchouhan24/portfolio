// The two ends of a voice that goes through the shared world, in the thread of the speaker. It is loaded as it is: no imports.
const RATE = 16000, PIECE = 640   // samples a second on the way, and in one piece: 40 ms
/** Our microphone, cut into pieces. */
class Mouth extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(PIECE); this.n = 0; this.sum = 0; this.count = 0; this.t = 0 }
  process([[input]]) {
    for (const v of input || []) {
      this.sum += v; this.count++
      if ((this.t += RATE / sampleRate) < 1) continue
      this.t -= 1; this.piece[this.n++] = this.sum / this.count; this.sum = this.count = 0
      if (this.n === PIECE) { this.port.postMessage(this.piece); this.n = 0 }
    }
    return true
  }
}
const SOON = 0.1, LATE = 0.4, SPARE = 0.25   // seconds we hold back so that a late piece leaves no hole: at first, at most, and how much more than that may pile up
/** Somebody else's: pieces come unevenly and go out evenly. A message is a piece, or null when they stopped talking. */
class Ear extends AudioWorkletProcessor {
  constructor() {
    super()
    this.ring = new Float32Array(RATE * 2); this.put = 0; this.get = 0; this.hold = SOON; this.flows = false; this.done = true; this.loud = 0; this.last = 0
    this.port.onmessage = ({ data }) => {
      if (!data) { this.done = true; return }
      if (this.done) { this.done = false; this.hold = Math.max(SOON, this.hold * 0.93) }
      for (const v of data) this.ring[this.put++ % this.ring.length] = v
      if (this.put - this.get > (this.hold + SPARE) * RATE) this.get = this.put - this.hold * RATE   // the line stood still and then all came at once: on with what is new
    }
  }
  process(_, [[out]]) {
    if (!this.flows && this.put > this.get && (this.done || this.put - this.get >= this.hold * RATE)) this.flows = true
    for (let i = 0; i < out.length; i++) {
      if (this.flows && this.put - this.get < 2) { this.flows = false; if (this.done) this.get = this.put; else this.hold = Math.min(LATE, this.hold * 1.4) }
      if (this.flows) { const at = Math.floor(this.get), a = this.ring[at % this.ring.length], b = this.ring[(at + 1) % this.ring.length]; this.last = a + (b - a) * (this.get - at); this.get += RATE / sampleRate }
      this.loud += ((this.flows ? 1 : 0) - this.loud) * 0.01   // never a click
      out[i] = this.last * this.loud
    }
    return true
  }
}
registerProcessor('mouth', Mouth); registerProcessor('ear', Ear)
