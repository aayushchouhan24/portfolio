// node test/chunks.mjs: the page gets only the land around the eye, the rest when it comes near, and changes far away are there by then.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { sight } from '../src/world/sight.js'
const news = []; globalThis.postMessage = m => news.push(m); globalThis.onmessage = null
await import('../src/game/land.worker.js')
const say = data => globalThis.onmessage({ data }), here = new Map(), RANGE = 96
const away = (key, eye) => { const x = key % 100 * L.CHUNK, z = Math.floor(key / 100) * L.CHUNK; return Math.hypot(eye[0] - Math.min(x + L.CHUNK, Math.max(x, eye[0])), eye[2] - Math.min(z + L.CHUNK, Math.max(z, eye[2]))) }
let asks = 0
const settle = async eye => { say({ eye, range: RANGE, asks: ++asks }); for (let done = false; !done;) { await new Promise(r => setTimeout(r, 5)); for (const m of news.splice(0)) { m.gone?.forEach(k => here.delete(k)); m.chunks?.forEach(c => here.set(c.key, c)); if (m.settled === asks) done = true } } }
const covers = eye => { for (let z = 0; z < L.W / L.CHUNK; z++) for (let x = 0; x < L.W / L.CHUNK; x++) { const k = x + z * 100, d = away(k, eye); if (d < RANGE) assert(here.has(k), `chunk ${k} is there`); if (d > RANGE + L.CHUNK * 1.5) assert(!here.has(k), `chunk ${k} is not`) } }
assert(news[0].map && news.length === 1, 'no faces are made before anybody looks')
const A = [128, 40, 200], B = [410, 40, 440], cells = [[410, 50, 440, L.ID.brick], [411, 50, 440, L.ID.torch]]
await settle(A); covers(A); const some = here.size; assert(some < 60, `${some} chunks, not all 256`)
say(cells); say([[128, 50, 200, L.ID.brick]]); await settle(A)
await settle(B); covers(B)
const blocks = L.generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }; L.relight(land); sight(land); L.edit(land, cells)
const k = 12 + 13 * 100, want = L.mesh(land, 12, 13); assert.deepEqual(here.get(k).solid, want.solid, 'as if it had been changed before our eyes')
await settle(A); covers(A)
console.log(`chunks ok: ${some} of ${(L.W / L.CHUNK) ** 2}`)
