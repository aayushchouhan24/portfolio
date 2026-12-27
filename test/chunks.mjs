// node test/chunks.mjs: the page gets only the land around the eye, the rest when it comes near, and changes far away are there by then.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { sight } from '../src/world/sight.js'
const news = []; globalThis.postMessage = m => news.push(m); globalThis.onmessage = null
await import('../src/game/land.worker.js')
const say = data => globalThis.onmessage({ data }), here = new Map(), RANGE = 96
const away = (key, eye) => { const x = key % 100 * L.CHUNK, z = Math.floor(key / 100) * L.CHUNK; return Math.hypot(eye[0] - Math.min(x + L.CHUNK, Math.max(x, eye[0])), eye[2] - Math.min(z + L.CHUNK, Math.max(z, eye[2]))) }
let asks = 0
// one waits only for the land that is near; the rest follows until nothing more comes
const settle = async eye => { say({ eye, range: RANGE, asks: ++asks }); for (let done = false, still = 0; !done || still < 40; still++) { await new Promise(r => setTimeout(r, 5)); for (const m of news.splice(0)) { still = 0; m.gone?.forEach(k => here.delete(k)); m.chunks?.forEach(c => here.set(c.key, c)); if (m.settled === asks) { done = true; covers(eye, 72) } } } }
const covers = (eye, near = RANGE) => { for (let z = 0; z < L.W / L.CHUNK; z++) for (let x = 0; x < L.W / L.CHUNK; x++) { const k = x + z * 100, d = away(k, eye); if (d < near) assert(here.has(k), `chunk ${k} is there`); if (near === RANGE && d > RANGE + L.CHUNK * 1.5) assert(!here.has(k), `chunk ${k} is not`) } }
assert(news[0].map && news.length === 1, 'no faces are made before anybody looks')
const A = [128, 40, 200], B = [410, 40, 440], cells = [[410, 50, 440, L.ID.brick], [411, 50, 440, L.ID.torch]]
await settle(A); covers(A); const some = here.size; assert(some < 60, `${some} chunks, not all 256`)
say(cells); say([[128, 50, 200, L.ID.brick]]); await settle(A)
await settle(B); covers(B)
const blocks = L.generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }; L.relight(land); sight(land); L.edit(land, cells)
const k = 12 + 13 * 100, want = L.mesh(land, 12, 13); assert.deepEqual(here.get(k).solid, want.solid, 'as if it had been changed before our eyes')
await settle(A); covers(A)
// water runs, and on a slow machine news piles up while we work: it is done in one go, and the land we come to gets its turn in between
{
  const C = [330, 40, 300], holes = () => { let n = 0; for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (away(x + z * 100, C) < RANGE && !here.has(x + z * 100)) n++; return n }; let lights = 0, turns = 0
  for (say({ eye: C, range: RANGE, asks: ++asks }); turns < 200 && holes() + !turns; turns++) { for (let i = 0; i < 20; i++) say([[320 + i % 9, 50, 300, turns % 2 ? L.ID.water : 0]]); await new Promise(r => setTimeout(r, 1)); for (const m of news.splice(0)) { m.gone?.forEach(k => here.delete(k)); m.chunks?.forEach(c => here.set(c.key, c)); lights += !!m.light } }
  assert(!holes(), `${holes()} holes after ${turns} turns`); assert(lights <= turns, `${lights} changes worked out in ${turns} turns: one for each piece of news`)
}
console.log(`chunks ok: ${some} of ${(L.W / L.CHUNK) ** 2}`)
