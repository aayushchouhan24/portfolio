// Makes the world while the film plays, then does the slow part of every change: light and faces. The picture never waits.
import { SPAWN } from '../world/spot.js'
import { SECRETS } from '../world/tale.js'
import { CHUNK, W, above, built, edit, generate, mesh, relight } from '../world/land.js'
import { sight } from '../world/sight.js'

const blocks = generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }
const send = (keys, more = {}) => {
  const chunks = keys.map(key => ({ key, ...mesh(land, key % 100, Math.floor(key / 100)) }))
  postMessage({ chunks, ...more }, [...chunks.flatMap(c => [c.solid.buffer, c.water.buffer, c.parts.buffer]), ...Object.values(more).map(a => a.buffer)])
}
relight(land)
sight(land)
const all = Array.from({ length: (W / CHUNK) ** 2 }, (_, i) => [i % (W / CHUNK), Math.floor(i / (W / CHUNK))]), away = ([x, z]) => Math.hypot((x + 0.5) * CHUNK - SPAWN[0], (z + 0.5) * CHUNK - SPAWN[2])
for (const [cx, cz] of all.sort((a, b) => away(a) - away(b))) send([cx + cz * 100])
const map = new Uint8ClampedArray(W * W * 4)
for (let z = 0, o = 0; z < W; z++) for (let x = 0; x < W; x++, o += 4) map.set([...above(blocks, x, z), 255], o)
send([], { map, blocks: blocks.slice(), built, sky: land.sky.slice(), lamp: land.lamp.slice(), memories: Int16Array.from(SECRETS.flatMap(s => [s.x, s.y, s.z])) })

onmessage = ({ data }) => {
  const { near, far } = edit(land, data)
  send(near, { sky: land.sky.slice(), lamp: land.lamp.slice() })   // together, or a seam would flash
  for (const key of far) send([key])
}
