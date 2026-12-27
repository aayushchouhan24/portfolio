// The shape of the island: open lands around a village, a mountain in the north, and one road that leads through the story. Plain data, no blocks yet.
import { PORTAL, SEA, SPAWN, VILLAGE } from './spot.js'

export const WIDE = 512, MAIN = 256   // how far the world goes, and the corner of it that the first island has to itself
/** Whether a column belongs to the first island, the one with the story. Only there the golems mend. */
export const mainland = (x, z) => x < MAIN && z < MAIN && !atOni(x, z)
/** The island of the oni. It hangs in the air over the sea south of the first one: its middle, its ground and how far it goes. */
export const ONI = { x: 218, z: 242, y: 45, r: 36 }
/** Where the ship of the straw hats lies: x, z of her main deck. */
export const SHIP = { x: 116, z: 243 }
/** A place on Onigashima, seen from its middle: i to the right and k to the back of the head, which looks north-west to the first island. */
export const onOni = (i, k) => [ONI.x + (i + k) * Math.SQRT1_2, ONI.z + (k - i) * Math.SQRT1_2]
const atOni = (x, z) => z > ONI.z - 42 && Math.hypot(x - ONI.x, z - ONI.z) < 42
/** The island in the sky: its middle, its ground and how far it goes. */
export const SKY = { name: 'Skypiea', x: 312, z: 402, y: 86, r: 54, court: { x: 320, z: 376 }, town: { x: 296, z: 420, y: 86, r: 22 }, lift: { x: 264, z: 366 } }
export const onSky = (x, y, z) => y > SKY.y - 14 && Math.hypot(x - SKY.x, z - SKY.z) < SKY.r + 32
/** The wind that carries people up to it from a rock in the sea. */
/** Which way the wind pushes whoever is in it: to the middle while it carries them, and at the top out onto the island. [x, z] in blocks a second, or null near the ground, where one walks in and out. */
export const gustAt = (x, y, z) => y > SKY.y + 1.2 ? [6, 6] : y > 28 ? [(SKY.lift.x + 0.5 - x) * 5, (SKY.lift.z + 0.5 - z) * 5] : null
export const updraft = (x, y, z) => y > 20 && y < SKY.y + 6 && Math.hypot(x - SKY.lift.x - 0.5, z - SKY.lift.z - 0.5) < 2.3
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
/** The lands of the continent. x, z: where the name stands, flat: level ground for what is built there, as in PLACES. What grows where: SITES. */
export const ISLES = {
  ember: { name: 'Ember Wastes', x: 424, z: 124, flat: [{ x: 370, z: 146, y: 32, r: 21 }] },
  dunes: { name: 'Alabasta', x: 308, z: 290, flat: [{ x: 308, z: 286, y: 28, r: 23 }, { x: 352, z: 322, y: 28, r: 15 }] },
  frost: { name: 'Drum Island', x: 412, z: 404, flat: [{ x: 428, z: 384, y: 34, r: 13 }, { x: 374, z: 432, y: 29, r: 7 }, { x: 454, z: 442, y: 29, r: 7 }, { x: 412, z: 452, y: 29, r: 15 }, { x: 436, z: 414, y: 32, r: 19 }] },
  jungle: { name: 'Elf Forest', x: 128, z: 400, flat: [{ x: 124, z: 394, y: 33, r: 22 }, { x: 166, z: 442, y: 29, r: 9 }, { x: 78, z: 416, y: 31, r: 20 }] },
  shroom: { name: 'Mushroom Isle', x: 266, z: 446, flat: [] },
  meadow: { name: 'Cliffwater', x: 436, z: 254, flat: [{ x: 436, z: 252, y: 28, r: 31 }] },
  petal: { name: 'Cherry Vale', x: 300, z: 50, flat: [{ x: 300, z: 50, y: 28, r: 15 }] },
  harbour: { name: 'Lighthouse Cape', x: 300, z: 142, flat: [{ x: 300, z: 142, y: 28, r: 6 }] },
  acre: { name: 'Oakwood', x: 178, z: 297, flat: [{ x: 172, z: 322, y: 29, r: 15 }] },
  west: { name: 'Hachinosu', x: 44, z: 314, flat: [{ x: 44, z: 314, y: 27, r: 14 }] },
  middle: { name: 'Old Swamp', x: 238, z: 354, flat: [{ x: 238, z: 354, y: 27, r: 6 }] },
  rock: { name: 'Pine Ridge', x: 330, z: 400, flat: [] },
  oni: { name: 'Onigashima', x: ONI.x, z: ONI.z, flat: [] },
  peaks: { name: 'The Teeth', x: 358, z: 72, flat: [] },
}
const FLAT = Object.values(ISLES).flatMap(i => i.flat)
export const CRATER = { x: 426, z: 90, r: 9, y: 46 }   // the lake of lava in the mountain of Ember Wastes
/** The biomes: [how high the ground lies above the sea, how much it rolls, how high its ridges are], and where they are: every place belongs to the nearest one, over borders that wander. */
const BIOMES = { plain: [3.5, 5, 0], oak: [5, 9, 2], blossom: [4.5, 7, 4], palm: [3, 4, 0], dunes: [4, 6, 0], jungle: [5, 11, 9], swamp: [1.1, 2.4, 0], pine: [7, 11, 6], frost: [5, 10, 4], ember: [8, 9, 4], peaks: [12, 8, 21], shroom: [8, 8, 0] }
const SITES = Object.entries({
  ember: [410, 106, 446, 62, 376, 140, 470, 120, 400, 66], peaks: [350, 28, 352, 78, 482, 178, 500, 220, 494, 250, 492, 284], blossom: [300, 50, 316, 88], palm: [274, 236, 20, 278, 298, 142, 44, 314, 292, 118], oak: [334, 182, 352, 214, 390, 196, 178, 306, 140, 292, 380, 268],
  plain: [436, 254, 404, 228, 470, 280, 92, 296, 222, 288, 440, 300], dunes: [308, 290, 344, 318, 276, 316, 330, 262, 372, 304, 262, 304, 366, 268, 336, 236, 362, 238, 388, 282, 394, 310, 300, 332, 326, 342, 364, 334], swamp: [238, 352, 212, 334, 252, 384], jungle: [128, 400, 80, 366, 60, 440, 172, 446, 180, 380, 110, 470],
  pine: [330, 402, 390, 328, 300, 362, 350, 440, 330, 490, 470, 326, 340, 368], frost: [412, 404, 468, 440, 456, 372, 398, 470, 420, 366], shroom: [266, 446],
}).flatMap(([kind, at]) => Array.from({ length: at.length / 2 }, (_, i) => [at[i * 2], at[i * 2 + 1], kind]))
/** Tiny islands with palms: [x, z, how far to the shore]. */
export const ISLETS = [[274, 236, 11], [20, 278, 10]]
const KIND = ['main', 'sea', ...Object.keys(BIOMES)], CELL = 4, GRID = WIDE / CELL + 1   // shapes this wide need no more than a point every four blocks
let owner = null, wide = null
/** The big shapes, worked out on a coarse net: [coast: blocks inland, below 0 out at sea; base, roll, ridge: as in BIOMES; hills, crest, river: noise]. */
function shapes() {
  if (wide) return wide
  wide = Array.from({ length: 7 }, () => new Float32Array(GRID * GRID)); owner = new Uint8Array(WIDE * WIDE)
  for (let k = 0; k < GRID; k++) for (let i = 0; i < GRID; i++) {
    const x = i * CELL, z = k * CELL, n = i + k * GRID, off = hypot(max(0, x - MAIN), max(0, z - MAIN)), wild = (rough(x, z + 900, 58) - 0.5) * 120 + (rough(x + 400, z, 21) - 0.5) * 24, edge = min(WIDE - x, WIDE - z, z > MAIN ? x : 99, x > MAIN ? z : 99)
    // land wherever it is far from the first island, from the edge of the world, from the gulf with the monument and from the bay around Mushroom Isle, with a sound that runs up into the south
    const shore = min(off - 33, edge - 23, hypot((x - 290) * 0.9, z - 200) - 39, hypot(x - 266, (z - 452) * 0.86) - 62, abs(x - 268 - 9 * sin(z / 17)) * 0.8 + max(0, 470 - z) - 15), isle = 33 - hypot(x - 266 - 8 * sin(z / 9), (z - 446) * 1.3)
    wide[0][n] = min(max(min(shore, 40) + wild, isle + wild * 0.4), off - 13, edge - 7, hypot(x - ISLES.west.x, z - ISLES.west.z) - 60)   // around Hachinosu there is only water
    for (const [a, b, r] of ISLETS) wide[0][n] = max(wide[0][n], (r - hypot(x - a, z - b) + wild * 0.08) * 1.4)
    for (const p of FLAT) wide[0][n] = max(wide[0][n], min(12, p.r + 14 - hypot(x - p.x, z - p.z)))   // what is built stands on land
    wide[0][n] = max(wide[0][n], min(12, 24 - abs(x - 487), 52 - abs(z - 252)))   // the mountain behind Cliffwater stands in the sea
    const far = SITES.map(([a, b]) => hypot(x + wild * 0.25 - a, z - wild * 0.25 - b)), least = min(...far)
    let sum = 0; for (let s = 0; s < SITES.length; s++) if (far[s] < least + 30) { const w = Math.exp((least - far[s]) / 7), b = BIOMES[SITES[s][2]]; sum += w; for (let q = 0; q < 3; q++) wide[q + 1][n] += w * b[q] }
    for (let q = 1; q < 4; q++) wide[q][n] /= sum
    wide[4][n] = rough(x + 300, z, 38) - 0.44; wide[5][n] = 1 - 2 * abs(noise(x / 23, 3, z / 23) - 0.5); wide[6][n] = abs(noise(x / 88 + 3.3, 17, z / 88) * 0.75 + noise(x / 31, 18, z / 31) * 0.25 - 0.5)
  }
  for (let z = 0, n = 0; z < WIDE; z++) for (let x = 0; x < WIDE; x++, n++) if (!mainland(x, z)) {
    if (between(wide[0], x, z) < -7) { owner[n] = 1; continue }
    const a = x + (noise(x / 26, 31, z / 26) - 0.5) * 34 + (hash(x, 33, z) - 0.5) * 5, b = z + (noise(x / 26, 32, z / 26) - 0.5) * 34 + (hash(x, 34, z) - 0.5) * 5; let best = 1e9, kind
    for (const s of SITES) { const d = (a - s[0]) ** 2 + (b - s[1]) ** 2; if (d < best) { best = d; kind = s[2] } }
    owner[n] = KIND.indexOf(kind)
  }
  return wide
}
const between = (net, x, z) => { const i = floor(x / CELL), k = floor(z / CELL), u = x / CELL - i, v = z / CELL - k, n = i + k * GRID; return mix(mix(net[n], net[n + 1], u), mix(net[n + GRID], net[n + GRID + 1], u), v) }
/** Which biome a column has, 'main' on and by the first island, 'sea' out at sea. */
export function isleOf(x, z) {
  if (atOni(x, z)) return hypot(x - ONI.x, z - ONI.z) < 37 ? 'oni' : 'sea'
  shapes(); x = floor(x); z = floor(z)
  return x < 0 || z < 0 || x >= WIDE || z >= WIDE ? 'sea' : KIND[owner[x + z * WIDE]]
}
/** How high the ground is out there. pad: as in island(). */
function wild(x, z, set) {
  const [shore, base, roll, ridge, hills, crest, river] = shapes().map(net => between(net, x, z)), kind = isleOf(x, z), off = hypot(max(0, x - MAIN + 1), max(0, z - MAIN + 1))
  let h, pad = 99
  if (shore < 0) h = 23.4 - 10.4 * smooth(0, 30, -shore) + ((hills + 0.02) * 9 - 6 * crest ** 8) * smooth(12, 40, -shore)   // banks and trenches
  else {
    const isle = smooth(0, 9 + 34 * noise(x / 40, 21, z / 40), shore)   // here a long beach, there a cliff
    h = 23.6 + min(1.6, shore * 0.35) + isle * (base - 1 + hills * roll * 2 + ridge * crest ** 2.2 + (noise(x / 9, 22, z / 9) - 0.5) * 1.6)
    if (kind === 'dunes') h += isle * 1.7 * sin((x + z * 0.6) / 5.5 + hills * 6)
    if (kind !== 'ember' && kind !== 'shroom') h = mix(min(h, 21.4), h, smooth(0.013, 0.062, river + smooth(6, 14, ridge)))   // rivers, but not through the mountains
    const far = hypot(x - CRATER.x, z - CRATER.z) + (crest - 0.5) * 5, cone = max(0, 1 - far / 50)
    h += isle * cone ** 1.25 * 34
    if (far < CRATER.r + 3) h = mix(CRATER.y - 6, max(h, CRATER.y + 2), smooth(CRATER.r - 3, CRATER.r + 1.5, far))
    h += isle * max(0, 1 - hypot(x - 400, z - 358) / 36) ** 1.3 * (15 + 12 * crest)   // the mountain of Frostland
    if (h > 48) h = 48 + (h - 48) * 0.45
  }
  h = mix(13, h, smooth(0, 14, off))   // the sea of the first island ends as it always did
  for (const p of FLAT) { const far = hypot(x - p.x, z - p.z) - p.r, way = far > 0 ? far * (0.55 + 1.1 * noise(x / 11, 41, z / 11)) : far; if (way < 13) h = mix(p.y + 0.01, h, smooth(0, 13, way)); pad = min(pad, far) }   // here a steep edge, there a long slope
  { const bend = (noise(x / 10, 42, z / 10) - 0.5) * 9, along = max(0, 1 - ((z - 252) / 54) ** 2)   // a cliff over the village, and on its other side one into the sea
    if (x > 462 && along) h = max(h, 18 + (24 + 13 * crest) * along ** 0.6 * smooth(470, 480, x + bend) * (1 - smooth(494, 508, x + bend))) }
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
    if (x >= MAIN || z >= MAIN) { const i = x + z * W; land[i] = wild(x, z, v => { pad[i] = v }); tall[i] = floor(min(56, land[i])); continue }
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
/** What grows where: 'desert', 'blossom', 'pine', 'palm' or 'oak', and beyond the first island what isleOf says. */
export const kindOf = (x, z) => { if (!mainland(x, z)) return isleOf(x, z); const n = (rough(x + 50, z, 18) - 0.5) * 14; return hypot(x - 216, z - 82) + n < 33 ? 'desert' : hypot(x - 78, z - 184) + n < 32 ? 'blossom' : z + n < 78 ? 'pine' : x + n > 196 && z > 140 || z + n > 200 ? 'palm' : 'oak' }
