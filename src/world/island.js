// The shape of the island: open lands around a village, a mountain in the north, and one road that leads through the story. Plain data, no blocks yet.
import { PORTAL, SEA, SPAWN, VILLAGE } from './spot.js'

export const WIDE = 512, MAIN = 256   // how far the world goes, and the corner of it that the first island has to itself
/** Whether a column belongs to the first island, the one with the story. Only there the golems mend. */
export const mainland = (x, z) => x < MAIN && z < MAIN
const { abs, floor, hypot, max, min, PI, sin } = Math
export const smooth = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
const mix = (a, b, k) => a + (b - a) * k
export const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 16), 1597334677); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 }
export function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k)
  const row = (b, c) => mix(hash(i, b, c), hash(i + 1, b, c), u)
  return mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w)
}
export const rough = (x, z, s) => (noise(x / s, s, z / s) * 4 + noise(x / s * 2, s, z / s * 2) * 2 + noise(x / s * 4, s, z / s * 4)) / 7

/** Level ground for everything that is built: x, z, y: the height of the ground, r: how far it is flat. By the ids of the stations in tale.js. */
export const PLACES = {
  start: { x: 119, z: 172, y: 29, r: 12 }, well: { x: 78, z: 184, y: 27, r: 17 }, field: { x: 44, z: 150, y: 30, r: 15 }, bridge: { x: 42, z: 108, y: 33, r: 0 },
  gate: { x: 52, z: 62, y: 31, r: 16 }, hall: { x: 86, z: 34, y: 30, r: 12 }, summit: { x: 132, z: 58, y: 47, r: 8 }, mine: { x: 188, z: 40, y: 33, r: 17 },
  west: { x: 216, z: 82, y: 28, r: 14 }, north: { x: 206, z: 124, y: 28, r: 15 }, wreck: { x: 222, z: 163, y: 28, r: 0 }, south: { x: 180, z: 202, y: 30, r: 9 },
  village: { ...VILLAGE, y: 28, r: 22 }, dais: { x: PORTAL.x + 2.5, z: PORTAL.z, y: 28, r: 8 }, landing: { x: SPAWN[0], z: SPAWN[2] - 2, y: SEA + 4, r: 9 },
}
const P = PLACES, on = ({ x, z, y }, i = 0, k = 0) => [x + i, z + k, y]
/** The roads, as points [x, z, height]. The first is the story, one chapter after the other; span: a bridge, built by landmarks.js. */
export const ROADS = [
  [on(P.landing), [124, 190, 28], on(P.start, 0, 11)], [on(P.start, -1, 11), [100, 188, 28], on(P.well, 14)], [on(P.well, -13, -8), [58, 164, 29], on(P.field, 8, 8)],
  [on(P.field, -3, -12), [42, 126, 32]], Object.assign([[42, 126, 32], [42, 90, 32]], { span: true }), [[42, 90, 32], [46, 78, 31], on(P.gate, 0, 12)],
  [on(P.gate, 10, -8), [68, 42, 31], on(P.hall, -10, 4)], [on(P.hall, 8, 8), [104, 60, 33], [112, 86, 35], [134, 92, 36], [156, 78, 37]],
  [[156, 78, 37], [160, 54, 40], [142, 38, 43], [122, 44, 46], on(P.summit, -5, -1)], [[156, 78, 37], [170, 66, 35], on(P.mine, 0, 14)],
  [on(P.mine, 8, 16), [204, 64, 30], on(P.west, -3, -12)], [on(P.west, -2, 13), [210, 104, 28], on(P.north, 2, -13)], [on(P.north, -3, 14), [202, 150, 28], [206, 161, 27]],
  [[204, 163, 27], [194, 182, 28], on(P.south, 4, -7)], [on(P.south, -7, 0), [156, 208, 28], on(P.landing, 6)],
  // and straight on, for those in a hurry: to the village and its gate
  [on(P.start, 5, 11), [130, 166, 29], [128, 152, 28], [128, 138, 28]], [[116, 128, 28], [84, 136, 29], on(P.field, 12, -4)], [[140, 128, 28], [172, 128, 28], on(P.north, -13, 2)],
]

/** Walks along a road: visit(x, z, height, the way across it: i, k) every `step` blocks. It is never quite straight. */
export function follow(way, step, visit) {
  for (let n = 1; n < way.length; n++) {
    const [a, b, c] = way[n - 1], [d, e, f] = way[n], long = hypot(d - a, e - b), i = (e - b) / long, k = (a - d) / long
    for (let s = 0; s <= long; s += step) { const t = s / long, bend = way.span ? 0 : sin(t * PI) * sin(a + e) * min(5, long / 9); visit(mix(a, d, t) + i * bend, mix(b, e, t) + k * bend, mix(c, f, t), i, k) }
  }
}
/** The other islands. x, z: the middle, r: how far the shore is, high: how much the land rolls, flat: level ground for what stands there, as in PLACES, kind: what grows there, if it is not a land of its own kind. r * 1.2 has to stay outside the first island's corner. The small ones are there to be built on. */
export const ISLES = {
  ember: { name: 'Ember Isle', x: 410, z: 106, r: 88, high: 8, flat: [{ x: 370, z: 146, y: 32, r: 21 }] },
  dunes: { name: 'The Dunes', x: 308, z: 290, r: 52, high: 5, flat: [{ x: 308, z: 286, y: 28, r: 17 }] },
  frost: { name: 'Frostland', x: 412, z: 404, r: 90, high: 13, flat: [{ x: 428, z: 384, y: 34, r: 13 }, { x: 374, z: 432, y: 29, r: 7 }, { x: 454, z: 442, y: 29, r: 7 }, { x: 412, z: 452, y: 29, r: 15 }] },
  jungle: { name: 'Jungle Isle', x: 128, z: 400, r: 90, high: 13, flat: [{ x: 124, z: 394, y: 33, r: 17 }, { x: 166, z: 442, y: 29, r: 9 }] },
  shroom: { name: 'Mushroom Isle', x: 266, z: 446, r: 36, high: 6, flat: [] },
  meadow: { name: 'Greenfield', x: 436, z: 254, r: 60, high: 4, kind: 'plain', flat: [{ x: 436, z: 252, y: 28, r: 25 }] },
  petal: { name: 'Petal Isle', x: 300, z: 50, r: 36, high: 4, kind: 'blossom', flat: [{ x: 300, z: 50, y: 28, r: 15 }] },
  harbour: { name: 'Lighthouse Key', x: 300, z: 142, r: 30, high: 3, kind: 'palm', flat: [{ x: 300, z: 142, y: 28, r: 6 }] },
  acre: { name: 'Oak Acre', x: 178, z: 297, r: 34, high: 3, kind: 'plain', flat: [] },
  west: { name: 'Palm Key', x: 42, z: 292, r: 30, high: 3, kind: 'palm', flat: [] },
  middle: { name: 'Middle Isle', x: 238, z: 354, r: 28, high: 4, kind: 'oak', flat: [{ x: 238, z: 354, y: 28, r: 6 }] },
  rock: { name: 'Pine Rock', x: 330, z: 482, r: 22, high: 8, kind: 'pine', flat: [] },
  corner: { name: 'Far Corner', x: 28, z: 488, r: 18, high: 3, kind: 'plain', flat: [] },
  point: { name: 'Palm Point', x: 486, z: 30, r: 19, high: 3, kind: 'palm', flat: [] },
}
export const CRATER = { x: 426, z: 90, r: 9, y: 46 }   // the lake of lava in the mountain on Ember Isle
const BY = Object.entries(ISLES), NAMES = ['main', ...BY.map(([id]) => id), 'sea']
/** The island a column is nearest to, and how far out it is, 1 being the shore. */
const nearest = (x, z) => { let id = null, out = 9; for (const [n, i] of BY) { const d = hypot(x - i.x, z - i.z) / i.r; if (d < out) { out = d; id = n } } return [id, out] }
let owner = null
/** Which of the other islands a column lies on or by: its id, or 'sea'. */
export function isleOf(x, z) {
  if (!owner) { owner = new Uint8Array(WIDE * WIDE); for (let z = 0, n = 0; z < WIDE; z++) for (let x = 0; x < WIDE; x++, n++) if (!mainland(x, z)) { const [id, out] = nearest(x, z); owner[n] = NAMES.indexOf(out < 1.2 ? id : 'sea') } }
  x = floor(x); z = floor(z)
  return x < 0 || z < 0 || x >= WIDE || z >= WIDE ? 'sea' : NAMES[owner[x + z * WIDE]]
}
/** How high the ground is out there. pad: as in island(). */
function wild(x, z, id, set) {
  if (id === 'sea') return 13 + ((rough(x, z, 40) - 0.6) * 11 - 7 * (1 - 2 * abs(noise(x / 45, 9, z / 45) - 0.5)) ** 6) * smooth(256, 280, max(x, z)) * smooth(1.2, 1.55, nearest(x, z)[1])   // banks and trenches; by the shores it is flat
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
  let pad = 99
  for (const p of flat) { const far = hypot(x - p.x, z - p.z) - p.r; if (far < 9) h = mix(p.y + 0.01, h, smooth(0, 9, far)); pad = min(pad, far) }
  set(pad)
  return h
}
let made
/** Works the island out once. tall: the height of every column; land: the same, exactly; road, pad: how far it is from the middle of a road, and from level ground (below 0: on it), at most 99. */
export function island() {
  if (made) return made
  const W = WIDE, tall = new Int16Array(W * W), road = new Float32Array(W * W).fill(99), rise = new Float32Array(W * W), land = new Float32Array(W * W), pad = new Float32Array(W * W).fill(99)
  for (const way of ROADS) if (!way.span) follow(way, 0.5, (px, pz, y) => {
    for (let z = max(0, floor(pz - 9)); z <= min(W - 1, pz + 9); z++) for (let x = max(0, floor(px - 9)); x <= min(W - 1, px + 9); x++) { const far = hypot(x - px, z - pz), i = x + z * W; if (far < road[i]) { road[i] = far; rise[i] = y } }
  })
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    if (!mainland(x, z)) { const i = x + z * W; land[i] = wild(x, z, isleOf(x, z), v => { pad[i] = v }); tall[i] = floor(min(56, land[i])); continue }
    const i = x + z * W, isle = 1 - smooth(0.8, 1, hypot((x - 128) / 118, (z - 118) / 104) + (rough(x, z, 34) - 0.5) * 0.28)
    let h = 13 + isle * (14.5 + (rough(x + 300, z, 46) - 0.45) * 9)
    const peak = max(0, 1 - hypot(x - 132, z - 58) / 46), ridge = 1 - 2 * abs(noise(x / 16, 3, z / 16) - 0.5)
    h += isle * peak ** 1.2 * (16 + 14 * ridge)
    h += (1 - smooth(18, 34, hypot(x - 216, z - 82))) * 1.6 * sin((x + z * 0.6) / 5.5 + rough(x, z, 20) * 6)   // dunes
    // the fjord in the west, the harbour in the east
    h = mix(14, h, smooth(7, 15, abs(z - 108 - 4 * sin(x / 13)) + max(0, x - 58) * 0.8))
    h = mix(15, h, smooth(15, 23, hypot((x - 230) * 0.8, z - 163)))
    if (road[i] < 9) h = mix(rise[i] + 0.01, h, smooth(2.6, 9, road[i]))
    for (const [name, p] of Object.entries(PLACES)) if (p.r) { const far = hypot(x - p.x, z - p.z) - p.r; if (far < 9) h = mix(p.y + 0.01, h, smooth(0, name === 'summit' ? 4 : 9, far)); pad[i] = min(pad[i], far) }
    h = mix(20, h, smooth(4.5, 8, hypot((x - 70) * 0.8, z - 190)))   // the pond by the cherry trees
    land[i] = h
    tall[i] = floor(min(56, h))
  }
  return made = { tall, road, pad, land }
}
/** What grows where: 'desert', 'blossom', 'pine', 'palm' or 'oak', and out at sea what isleOf says. */
export const kindOf = (x, z) => { if (!mainland(x, z)) { const id = isleOf(x, z); return ISLES[id]?.kind || id } const n = (rough(x + 50, z, 18) - 0.5) * 14; return hypot(x - 216, z - 82) + n < 33 ? 'desert' : hypot(x - 78, z - 184) + n < 32 ? 'blossom' : z + n < 78 ? 'pine' : x + n > 196 && z > 140 || z + n > 200 ? 'palm' : 'oak' }
