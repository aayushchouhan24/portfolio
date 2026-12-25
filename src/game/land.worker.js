// Makes the world while the film plays, then does the slow part of every change: light and faces. The picture never waits.
import { SPAWN } from '../world/spot.js'
import { SECRETS } from '../world/tale.js'
import { CHUNK, W, above, built, edit, generate, mesh, part, relight } from '../world/land.js'
import { MAIN } from '../world/island.js'
import { sight } from '../world/sight.js'

const blocks = generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }
const send = (keys, more = {}) => {
  const chunks = keys.map(key => ({ key, ...mesh(land, key % 100, Math.floor(key / 100)) }))
  postMessage({ chunks, ...more }, [...chunks.flatMap(c => [c.solid.buffer, c.water.buffer, c.parts.buffer]), ...Object.values(more).flatMap(a => a.buffer ?? [])])
}
relight(land)
sight(land)
const all = Array.from({ length: (W / CHUNK) ** 2 }, (_, i) => [i % (W / CHUNK), Math.floor(i / (W / CHUNK))]), away = ([x, z]) => Math.hypot((x + 0.5) * CHUNK - SPAWN[0], (z + 0.5) * CHUNK - SPAWN[2])
const first = ([x, z]) => x < MAIN / CHUNK && z < MAIN / CHUNK, rest = new Set(all.filter(c => !first(c)).map(([x, z]) => x + z * 100))
for (const [cx, cz] of all.filter(first).sort((a, b) => away(a) - away(b))) send([cx + cz * 100])
const map = new Uint8ClampedArray(W * W * 4)
for (let z = 0, o = 0; z < W; z++) for (let x = 0; x < W; x++, o += 4) map.set([...above(blocks, x, z), 255], o)
send([], { map, blocks: blocks.slice(), built, sky: land.sky.slice(), lamp: land.lamp.slice(), memories: Int16Array.from(SECRETS.flatMap(s => [s.x, s.y, s.z])) })

// the other islands, the nearest to where they are first, one at a time so that a change need not wait
let eye = SPAWN
const more = () => {
  let key = null, best = Infinity
  for (const k of rest) { const far = Math.hypot((k % 100 + 0.5) * CHUNK - eye[0], (Math.floor(k / 100) + 0.5) * CHUNK - eye[2]); if (far < best) { best = far; key = k } }
  if (key === null) return
  rest.delete(key); send([key], rest.size ? {} : { whole: true }); setTimeout(more)
}
setTimeout(more)

onmessage = ({ data }) => {
  if (data.eye) { eye = data.eye; return }
  const places = new Map()   // whoever comes in brings changes from all over the world: each place by itself, or all of it would be worked out anew
  for (const c of data) { const k = (c[0] >> 6) + (c[2] >> 6) * 100; if (places.has(k)) places.get(k).push(c); else places.set(k, [c]) }
  const now = new Set(), later = new Set(), light = []
  for (const cells of places.values()) { const { near, far, box } = edit(land, cells); near.forEach(k => now.add(k)); far.forEach(k => later.add(k)); light.push(box) }
  now.forEach(k => rest.delete(k))
  send([...now], { light: light.map(box => ({ box, ...part(land, box) })) })   // together, or a seam would flash
  for (const key of later) if (!now.has(key) && !rest.has(key)) send([key])
}
