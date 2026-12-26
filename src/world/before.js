// The ground of the 14 round islands that lay here in December 2026. Only for a world kept from that time: what people built then stands on this, see moved() in realm.js.
import { CRATER, island, mainland, noise, rough, smooth } from './island.js'
import { HAMLETS } from './isles.js'
import { H, ID, W, at, built } from './land.js'
import { SEA } from './spot.js'

const { abs, floor, hypot, max, round, sin } = Math, mix = (a, b, k) => a + (b - a) * k
const ISLES = {
  ember: { x: 410, z: 106, r: 88, high: 8, flat: [{ x: 370, z: 146, y: 32, r: 21 }] },
  dunes: { x: 308, z: 290, r: 52, high: 5, flat: [{ x: 308, z: 286, y: 28, r: 17 }] },
  frost: { x: 412, z: 404, r: 90, high: 13, flat: [{ x: 428, z: 384, y: 34, r: 13 }, { x: 374, z: 432, y: 29, r: 7 }, { x: 454, z: 442, y: 29, r: 7 }, { x: 412, z: 452, y: 29, r: 15 }] },
  jungle: { x: 128, z: 400, r: 90, high: 13, flat: [{ x: 124, z: 394, y: 33, r: 17 }, { x: 166, z: 442, y: 29, r: 9 }] },
  shroom: { x: 266, z: 446, r: 36, high: 6, flat: [] },
  meadow: { x: 436, z: 254, r: 60, high: 4, flat: [{ x: 436, z: 252, y: 28, r: 25 }] },
  petal: { x: 300, z: 50, r: 36, high: 4, flat: [{ x: 300, z: 50, y: 28, r: 15 }] },
  harbour: { x: 300, z: 142, r: 30, high: 3, flat: [{ x: 300, z: 142, y: 28, r: 6 }] },
  acre: { x: 178, z: 297, r: 34, high: 3, flat: [] },
  west: { x: 42, z: 292, r: 30, high: 3, flat: [] },
  middle: { x: 238, z: 354, r: 28, high: 4, flat: [{ x: 238, z: 354, y: 28, r: 6 }] },
  rock: { x: 330, z: 482, r: 22, high: 8, flat: [] },
  corner: { x: 28, z: 488, r: 18, high: 3, flat: [] },
  point: { x: 486, z: 30, r: 19, high: 3, flat: [] },
}
const BY = Object.entries(ISLES), nearest = (x, z) => { let id = null, out = 9; for (const [n, i] of BY) { const d = hypot(x - i.x, z - i.z) / i.r; if (d < out) { out = d; id = n } } return [id, out] }
/** How high the ground was. */
export function before(x, z) {
  const [near, out] = nearest(x, z), id = out < 1.2 ? near : 'sea'
  if (id === 'sea') return 13 + ((rough(x, z, 40) - 0.6) * 11 - 7 * (1 - 2 * abs(noise(x / 45, 9, z / 45) - 0.5)) ** 6) * smooth(256, 280, max(x, z)) * smooth(1.2, 1.55, out)   // banks and trenches; by the shores it is flat
  const { x: a, z: b, r, high, flat } = ISLES[id], d = hypot(x - a, z - b), isle = 1 - smooth(0.76, 1, d / r + (rough(x, z, 26) - 0.5) * 0.42)
  let h = 13 + isle * (14 + (rough(x + 300, z, 34) - 0.42) * high)
  if (id === 'ember') {
    const far = hypot(x - CRATER.x, z - CRATER.z) + (rough(x, z, 9) - 0.5) * 5, cone = max(0, 1 - far / 50)
    h += isle * cone ** 1.25 * 38
    if (far < CRATER.r + 3) h = mix(CRATER.y - 6, max(h, CRATER.y + 2), smooth(CRATER.r - 3, CRATER.r + 1.5, far))
  }
  if (id === 'frost') h += isle * max(0, 1 - hypot(x - a + 12, z - b + 46) / 36) ** 1.3 * (17 + 12 * (1 - 2 * abs(noise(x / 11, 3, z / 11) - 0.5)))
  if (id === 'dunes') h += isle * 1.7 * sin((x + z * 0.6) / 5.5 + rough(x, z, 20) * 6)
  if (id === 'jungle') h += isle * (1 - 2 * abs(noise(x / 24, 5, z / 24) - 0.5)) ** 3 * 9
  for (const p of flat) { const far = hypot(x - p.x, z - p.z) - p.r; if (far < 9) h = mix(p.y + 0.01, h, smooth(0, 9, far)) }
  return h
}

const BLEND = 9   // blocks over which the new hills run down, or up, to the ground a build stands on
/** Builds of that time stay in their very place, and the new land gives way around them. Shapes blocks, notes every cell of it in changed, and returns the memory without what has lost its meaning: trees that were cut and are not there any more, holes in houses that are new. */
export function carry(memory, blocks, plain, changed) {
  const { tall, pad } = island(), cells = [], near = new Map(), old = new Map(), was = (x, z) => { const i = x + z * W; if (!old.has(i)) old.set(i, floor(before(x, z))); return old.get(i) }
  for (const v of memory.cells) {
    const c = floor(v / 256), id = v % 256, x = c % W, z = floor(c / W) % W, y = floor(c / W / W)
    if (mainland(x, z)) { cells.push(v); continue }
    if (!id && (y > was(x, z) || HAMLETS.some(h => hypot(x - h.x, z - h.z) < h.r + 5))) continue
    cells.push(v); near.set(x + z * W, 0)
  }
  for (const i of [...near.keys()]) { const x = i % W, z = floor(i / W); for (let k = -BLEND; k <= BLEND; k++) for (let j = -BLEND; j <= BLEND; j++) { const a = x + j, b = z + k, d = hypot(j, k), n = a + b * W; if (a >= 0 && b >= 0 && a < W && b < W && !mainland(a, b) && d < BLEND && d < (near.get(n) ?? BLEND)) near.set(n, d) } }
  for (const [i, d] of near) {
    if (pad[i] < 0) continue   // level ground for something that always stood there
    const x = i % W, z = floor(i / W), top = tall[i], want = round(mix(was(x, z), top, smooth(1.5, BLEND, d))), skin = plain[at(x, top, z)]
    if (want === top && d > 1) continue
    for (let y = Math.min(top, want); y < H; y++) { const c = at(x, y, z), id = y < want ? ID.dirt : y === want ? skin : y <= SEA ? ID.water : ID.air; if (!built[c] && blocks[c] !== id) { blocks[c] = id; changed.add(c) } }
  }
  return { ...memory, cells }
}
