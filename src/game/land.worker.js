// Makes the world while the film plays, then does the slow part of it: light and faces, only of the land around the eye. The picture never waits.
import { SPAWN } from '../world/spot.js'
import { SECRETS } from '../world/tale.js'
import { CHUNK, W, above, built, edit, generate, mesh, part, relight } from '../world/land.js'
import { sight } from '../world/sight.js'

const blocks = generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }
relight(land)
sight(land)
const map = new Uint8ClampedArray(W * W * 4)
for (let z = 0, o = 0; z < W; z++) for (let x = 0; x < W; x++, o += 4) map.set([...above(blocks, x, z), 255], o)
{ const more = { map, blocks: blocks.slice(), built, sky: land.sky.slice(), lamp: land.lamp.slice(), memories: Int16Array.from(SECRETS.flatMap(s => [s.x, s.y, s.z])) }; postMessage(more, Object.values(more).map(a => a.buffer)) }

const PLACE = 64, SPARE = CHUNK * 1.5   // changes are worked out by places this wide; a chunk goes only when it is this much too far, or walking to and fro would make it again and again
const drawn = new Set(), stale = new Set(), waiting = new Map()   // drawn: chunks the page has, stale: those of them with old light, waiting: changes far away: place -> cells
let eye = SPAWN, range = 0, asked = 0, busy = false
/** How far the eye is from a square of the map. */
const away = (key, wide) => { const x = key % 100 * wide, z = Math.floor(key / 100) * wide; return Math.hypot(eye[0] - Math.min(x + wide, Math.max(x, eye[0])), eye[2] - Math.min(z + wide, Math.max(z, eye[2]))) }
const send = (keys, more = {}) => {
  const chunks = keys.map(key => { drawn.add(key); stale.delete(key); return { key, ...mesh(land, key % 100, Math.floor(key / 100)) } })
  postMessage({ chunks, ...more }, [...chunks.flatMap(c => [c.solid.buffer, c.water.buffer, c.parts.buffer]), ...(more.light || []).flatMap(l => [l.sky.buffer, l.lamp.buffer])])
}
function change(cells) {
  const { near, far, box } = edit(land, cells)
  send(near.filter(k => drawn.has(k)), { light: [{ box, ...part(land, box) }] })   // together, or a seam would flash
  for (const k of far) if (drawn.has(k)) stale.add(k)
}
/** One piece of work, the nearest first, so that a change of ours need not wait. */
function step() {
  busy = false
  for (const [k, cells] of waiting) if (away(k, PLACE) < range + CHUNK + 2) { waiting.delete(k); change(cells); return go() }
  let key = null, best = range
  for (let z = 0; z < W / CHUNK; z++) for (let x = 0; x < W / CHUNK; x++) { const k = x + z * 100, far = away(k, CHUNK); if (far < best && (!drawn.has(k) || stale.has(k))) { best = far; key = k } }
  if (key !== null) { send([key]); return go() }
  if (asked) { postMessage({ chunks: [], settled: asked }); asked = 0 }
}
const go = () => { if (!busy) { busy = true; setTimeout(step) } }

onmessage = ({ data }) => {
  if (data.eye) {
    ({ eye, range } = data); asked = data.asks || asked
    const gone = [...drawn].filter(k => away(k, CHUNK) > range + SPARE)
    for (const k of gone) { drawn.delete(k); stale.delete(k) }
    if (gone.length) postMessage({ chunks: [], gone })
    return go()
  }
  const places = new Map()   // whoever comes in brings changes from all over the world: each place by itself
  for (const c of data) { const k = Math.floor(c[0] / PLACE) + Math.floor(c[2] / PLACE) * 100; if (places.has(k)) places.get(k).push(c); else places.set(k, [c]) }
  for (const [k, cells] of places) if (waiting.has(k) || away(k, PLACE) >= range + CHUNK + 2) waiting.set(k, [...waiting.get(k) || [], ...cells]); else if (data.length > 99) waiting.set(k, cells); else change(cells)
  go()
}
