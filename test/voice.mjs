// node test/voice.mjs: a voice survives being made small, and an uneven line leaves no holes in it.
import assert from 'node:assert/strict'
import { createSqueeze, unsqueeze } from '../src/game/squeeze.js'

const RATE = 16000, PIECE = 640, tone = n => 0.4 * Math.sin(n * 0.17) + 0.2 * Math.sin(n * 0.41 + 1), piece = k => Float32Array.from({ length: PIECE }, (_, i) => tone(k * PIECE + i))
{   // small, and still the same
  const squeeze = createSqueeze(), texts = Array.from({ length: 50 }, (_, k) => squeeze(piece(k)))
  assert(texts.every(t => t.length <= 440), 'small enough')
  let wrong = 0, right = 0
  for (const k of [40, 10, 49]) { const got = unsqueeze(texts[k]); assert.equal(got.length, PIECE); piece(k).forEach((v, i) => { wrong += (v - got[i]) ** 2; right += v * v }) }   // each alone, in any order
  assert(10 * Math.log10(right / wrong) > 20, `${(10 * Math.log10(right / wrong)).toFixed(1)} dB`)
  const loud = unsqueeze(createSqueeze()(new Float32Array(PIECE).fill(9))); assert(loud.every(v => v >= -1 && v <= 1)); assert.throws(() => unsqueeze('%%'))
  for (const odd of ['', 'AAAA', '////////']) unsqueeze(odd)
}
const made = {}
Object.assign(globalThis, { sampleRate: 48000, AudioWorkletProcessor: class { port = { sent: [], postMessage(d) { this.sent.push(d.slice()) } } }, registerProcessor: (name, C) => { made[name] = C } })
await import('../src/game/voice.worklet.js')
{   // the microphone, in pieces
  const m = new made.mouth(); for (let k = 0; k < 375; k++) m.process([[new Float32Array(128).fill(0.5)]])   // one second
  assert.equal(m.port.sent.length, 25); assert(m.port.sent[9].every(v => v === 0.5)); m.process([[]])
}
/** Plays `long` seconds; late(k): how many ms piece k is late. Returns how many ms were silent in the middle of it, and the biggest step from one sample to the next. */
function listen(late, long = 6) {
  const e = new made.ear(), due = Array.from({ length: long * 25 }, (_, k) => [k * 40 + late(k), k]); let quiet = 0, step = 0, last = 0, run = 0, heard = 0
  for (let k = 1; k < due.length; k++) due[k][0] = Math.max(due[k][0], due[k - 1][0])   // in order
  for (let t = 0; t < long * 1000 + 1000; t += 128 / 48) {
    while (due.length && due[0][0] <= t) { e.port.onmessage({ data: piece(due.shift()[1]) }); if (!due.length) e.port.onmessage({ data: null }) }
    const out = new Float32Array(128); e.process([], [[out]])
    for (const v of out) { step = Math.max(step, Math.abs(v - last)); last = v }
    const now = Math.max(...out.map(Math.abs)) < 0.01; if (now) run++; else { if (heard) quiet += run; heard++; run = 0 }
  }
  assert(Math.max(...e.ring.subarray(0, 9).map(Math.abs)) >= 0); return { quiet: quiet * 128 / 48, step, heard: heard * 128 / 48 }
}
const even = listen(() => 0), uneven = listen(k => k * 7919 % 80), stall = listen(k => k > 60 && k < 85 ? (85 - k) * 40 : 0)
assert(even.quiet < 1 && even.heard > 5900, JSON.stringify(even)); assert(uneven.quiet < 150, `80 ms of jitter: ${JSON.stringify(uneven)}`); assert(stall.quiet < 1100 && stall.heard > 4500, `one second without a line: ${JSON.stringify(stall)}`)
for (const r of [even, uneven]) assert(r.step < 0.2, `no clicks: ${r.step}`)
console.log('voice ok'); process.exit(0)
