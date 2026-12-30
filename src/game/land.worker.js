// Makes the world while the film plays, then does the slow part of it: light and faces, only of the land around the eye. The picture never waits.
import { seenFrom } from '../world/island.js'
import { SPAWN } from '../world/spot.js'
import { SECRETS } from '../world/tale.js'
import { data as pictures } from './paint.js'
import { billows } from '../world/billows.js'
import { abroad, thin } from '../world/abroad.js'
import { CHUNK, W, above, around, built, edit, generate, markOf, mesh, offing, part, relight } from '../world/land.js'
import { sight } from '../world/sight.js'

const blocks = generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }
relight(land)
sight(land)
const map = new Uint8ClampedArray(W * W * 4)
for (let z = 0, o = 0; z < W; z++) for (let x = 0; x < W; x++, o += 4) map.set([...above(blocks, x, z), 255], o)
const bits = new Uint8Array(built.length >> 3); for (let c = 0; c < built.length; c++) if (built[c]) bits[c >> 3] |= 1 << (c & 7)   // for the page a bit is enough
{ const more = { map, puffs: billows(), tiles: pictures, blocks: blocks.slice(), built: bits, mark: Uint32Array.of(markOf(blocks)), sky: land.sky.slice(), lamp: land.lamp.slice(), memories: Int16Array.from(SECRETS.flatMap(s => [s.x, s.y, s.z])) }; postMessage(more, Object.values(more).map(a => a.buffer)); structuredClone(0, { transfer: [built.buffer] }) }   // and frees the bytes behind built: nobody here asks for them again

const PLACE = 64, SPARE = CHUNK * 1.5   // changes are worked out by places this wide; a chunk goes only when it is this much too far, or walking to and fro would make it again and again
const NEAR = 72   // whoever comes somewhere waits only for the land this near: the haze hides the rest until it stands
const drawn = new Set(), stale = new Set(), waiting = new Map()   // drawn: chunks the page has, stale: those of them with old light, waiting: changes far away: place -> cells
const outside = offing(() => blocks); let far = abroad(blocks, outside), sea = null, sheer = null, dots   // far: what is still to be made of the world outside, a row at a time and only while nothing nearer waits; sea: then its picture for the map, dots; sheer: then how thick that is
/** One small step of it. */
function beyond() {
  if (far) { const { done, value } = far.next(); if (value) postMessage({ piece: value }, [value.at.buffer, value.n.buffer, value.uv.buffer, value.index.buffer]); if (done) { far = null; sea = around(outside) } return }
  const { done, value } = (sea || sheer).next(); if (!done) return
  if (sea) { dots = value; sea = null; sheer = thin(blocks, outside); return }
  sheer = null; const tall = outside.tall.slice(); postMessage({ far: { tall, sea: dots, sheer: value } }, [tall.buffer, dots.buffer, value.buffer])
}
let cliff = false
const reach = k => cliff ? seenFrom(k % 100 * CHUNK, Math.floor(k / 100) * CHUNK, range) : range
let eye = SPAWN, range = 0, asked = 0, told = -1, busy = false, turn = false   // turn: a chunk goes first this time
/** How far the eye is from a square of the map. */
const away = (key, wide) => { const x = key % 100 * wide, z = Math.floor(key / 100) * wide; return Math.hypot(eye[0] - Math.min(x + wide, Math.max(x, eye[0])), eye[2] - Math.min(z + wide, Math.max(z, eye[2]))) }
const send = (keys, more = {}) => {
  const chunks = keys.map(key => { const c = { key, ...mesh(land, key % 100, Math.floor(key / 100)) }; drawn.add(key); stale.delete(key); return c })
  postMessage({ chunks, ...more }, [...chunks.flatMap(c => [c.solid.buffer, c.water.buffer, c.parts.buffer]), ...(more.light || []).flatMap(l => [l.sky.buffer, l.lamp.buffer])])
}
function change(cells) {
  const { near, far, box } = edit(land, cells)
  send(near.filter(k => drawn.has(k)), { light: [{ box, ...part(land, box) }] })   // together, or a seam would flash
  for (const k of far) if (drawn.has(k)) stale.add(k)
}
/** One piece of work, the nearest first. Changes and chunks take turns: water that runs changes something ten times a second, and on a slow machine the land we come to would never be drawn. */
function step() {
  busy = false
  let place = null, key = null, near = range + CHUNK + 2, best = 1e9, hole = range
  for (const k of waiting.keys()) { const far = away(k, PLACE); if (far < near) { near = far; place = k } }
  for (let z = 0; z < W / CHUNK; z++) for (let x = 0; x < W / CHUNK; x++) { const k = x + z * 100, far = away(k, CHUNK); if (!drawn.has(k)) hole = Math.min(hole, far); const late = far + (drawn.has(k) ? CHUNK * 2 : 0); if (far < reach(k) && late < best && (!drawn.has(k) || stale.has(k))) { best = late; key = k } }   // a hole in the land is worse than old light
  if (asked && hole >= Math.min(range, NEAR)) { postMessage({ chunks: [], settled: asked }); asked = 0 }
  if (hole !== told) postMessage({ hole: told = hole })
  if (place !== null && !(turn && key !== null)) { const cells = waiting.get(place); waiting.delete(place); turn = true; change(cells); return go() }
  turn = false
  if (key !== null) { send([key]); return go() }
  if (far || sea || sheer) { const began = performance.now(); while ((far || sea || sheer) && performance.now() - began < 12) beyond(); go() }
}
const go = () => { if (!busy) { busy = true; setTimeout(step) } }

onmessage = ({ data }) => {
  if (data.eye) {
    ({ eye, range, cliff } = data); asked = data.asks || asked
    const gone = [...drawn].filter(k => away(k, CHUNK) > reach(k) + SPARE)
    for (const k of gone) { drawn.delete(k); stale.delete(k) }
    if (gone.length) postMessage({ chunks: [], gone })
    return go()
  }
  for (const c of data) { const k = Math.floor(c[0] / PLACE) + Math.floor(c[2] / PLACE) * 100; if (waiting.has(k)) waiting.get(k).push(c); else waiting.set(k, [c]) }   // by places, for whoever comes in brings changes from all over the world. What comes while we work is done in one go
  go()
}
