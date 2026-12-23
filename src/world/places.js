// What people left on the island: roads, a village in the middle, a wreck off the coast, a mine into the mountain. The great things along the road are in landmarks.js. Plain data, run by the worker.
import { PORTAL, SEA, VILLAGE } from './spot.js'
import { ROADS, WIDE, follow, island, kindOf } from './island.js'
import { landmarks } from './landmarks.js'
import { SECRETS } from './tale.js'

export { PORTAL, VILLAGE }
const WRECK = { x: 218, z: 206 }, MINE = { x: 108, z: 96 }
const { abs, floor, hypot, max, min, round, sin } = Math

/** get, put(x, y, z, id), top(x, z): height of the ground, hash(x, y, z): 0..1, ID. */
export function settle({ get, put, top, hash, ID }) {
  // ---- the mine: a winding way down from the cliff to a hall with a lake of lava
  const rock = id => id !== ID.water && id !== ID.bedrock
  const hollow = (x, y, z, r, tall) => {
    for (let i = -r; i <= r; i++) for (let j = -tall; j <= tall; j++) for (let k = -r; k <= r; k++) {
      const c = [floor(x + i), floor(y + j), floor(z + k)]
      if ((i / r) ** 2 + (j / tall) ** 2 + (k / r) ** 2 < 0.9 + 0.35 * hash(...c) && c[1] > 1 && rock(get(...c))) put(...c, c[1] < 7 ? ID.lava : ID.air)
    }
  }
  const mouth = top(MINE.x, MINE.z) + 1, way = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [MINE.x + sin(t * 7) * 4 * t + 20 * t, mouth + (11.5 - mouth) * t ** 0.9, MINE.z - 36 * t] })
  way.forEach(([x, y, z]) => hollow(x, y, z, 2.4, 2.2))
  hollow(128, 10, 60, 11, 6); hollow(119, 9, 65, 7, 5)
  way.forEach(([x, y, z], i) => {   // props and torches every few steps
    if (i % 6 !== 3) return
    const a = floor(x), b = floor(z), foot = s => { let j = floor(y); while (j > 2 && !get(a + s, j - 1, b)) j--; return j }
    for (const s of [-2, 2]) { const j = foot(s); if (floor(y) - j < 4) for (let h = j; h <= floor(y) + 1; h++) put(a + s, h, b, ID.log) }
    for (let s = -2; s <= 2; s++) put(a + s, floor(y) + 2, b, s === -2 || s === 2 ? ID.log : ID.planks)
    for (const [s, h] of [[-1, 1], [0, 1], [1, 1]]) if (hash(a + s, i, b) < 0.45 && get(a + s, floor(y) + h, b) === ID.air) put(a + s, floor(y) + h, b, ID.cobweb)
    const j = foot(1); if (get(a + 1, j, b) === ID.air) put(a + 1, j, b, ID.torch)
  })
  for (let x = 110; x < 146; x++) for (let z = 44; z < 76; z++) for (let y = 2; y < 18; y++) {   // obsidian by the lava
    if (get(x, y, z) !== ID.stone) continue
    const by = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([i, j, k]) => get(x + i, y + j, z + k)), r = hash(x, y + 77, z)
    if (by.includes(ID.lava)) { if (r < 0.3) put(x, y, z, ID.obsidian) } 
  }

  // ---- the village
  const street = (x, z) => { const y = top(x, z); if (y > SEA && get(x, y, z) === ID.grass) put(x, y, z, ID.gravel) }
  const path = (x, z, a, b) => { while (x !== a || z !== b) { street(x, z); street(x + 1, z); if (abs(a - x) > abs(b - z)) x += Math.sign(a - x); else z += Math.sign(b - z) } }
  /** Flat ground at height y, a little wider than what stands on it. */
  const level = (x0, z0, x1, z1, y) => { for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) { for (let h = y + 1; h <= y + 9; h++) put(x, h, z, ID.air); put(x, y, z, ID.grass); for (let h = y - 1; h > 1 && [ID.air, ID.water, ID.grass].includes(get(x, h, z)); h--) put(x, h, z, ID.dirt) } }
  /** way: 1 the door looks south, -1 north. inside: what stands in there. */
  const house = (cx, cz, w, d, way, inside) => {
    const x0 = cx - w, x1 = cx + w, z0 = cz - d, z1 = cz + d, front = way > 0 ? z1 : z0, y = max(SEA + 1, round((top(cx, front + way * 2) + top(cx, cz)) / 2))
    level(x0, z0, x1, z1, y)
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const ex = x === x0 || x === x1, ez = z === z0 || z === z1
      put(x, y, z, ID.cobblestone)
      if (ex || ez) for (let h = 1; h <= 3; h++) put(x, y + h, z, ex && ez ? ID.log : h === 1 ? ID.cobblestone : h === 2 && (ex ? abs(z - cz) < 2 : abs(x - cx) === 2) ? ID.glass : ID.planks)
    }
    for (let k = 0; k <= d + 1; k++) for (let x = x0 - 1; x <= x1 + 1; x++) {   // the roof, and the gables under it
      for (const s of [-1, 1]) put(x, y + 4 + k, cz + s * (d + 1 - k), ID.brick)
      if (x === x0 || x === x1) for (let z = cz - d + k; z <= cz + d - k; z++) put(x, y + 4 + k, z, ID.planks)
    }
    const turn = way > 0 ? 2 : 3
    put(cx, y + 1, front, ID.doora + turn); put(cx, y + 2, front, ID.doorb + turn)
    put(cx, y, front + way, ID.gravel); put(cx + 1, y + 1, front + way, ID.torch)
    const back = way > 0 ? z0 + 1 : z1 - 1, look = way > 0 ? 2 : 3
    inside.forEach((name, i) => put(x0 + 1 + i, y + 1, back, ['furnace', 'chest'].includes(name) ? ID[name] + look : ID[name]))
    put(x1 - 1, y + 1, front - way, ID.torch)
    path(cx, front + way * 2, VILLAGE.x, VILLAGE.z + way * -3)
  }
  const { x: vx, z: vz } = VILLAGE
  house(vx - 14, vz - 8, 3, 2, 1, ['chest', 'bookshelf', 'bookshelf', 'table'])
  house(vx + 14, vz - 8, 3, 2, 1, ['furnace', 'furnace', 'chest', 'table'])
  house(vx - 15, vz + 8, 3, 2, -1, ['table', 'chest', 'beda', 'bedb'])
  house(vx + 15, vz + 8, 3, 2, -1, ['bookshelf', 'chest', 'beda', 'bedb'])
  const y = 28
  for (let i = -7; i <= 7; i++) for (let k = -18; k <= 16; k++) {   // the square, and the avenue from the road to the gate
    const far = hypot(i, k)
    if (far < 7.4 || abs(i) < 2.4) put(vx + i, y, vz + k, far > 6.4 && far < 7.4 || abs(i) > 1.6 && far > 7 ? ID.gravel : hash(vx + i, 4, vz + k) < 0.2 ? ID.cobblestone : ID.stonebricks)
  }
  { // the well in the middle
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
      const edge = max(abs(i), abs(k)), post = abs(i) === 2 && abs(k) === 2
      put(vx + i, y, vz + k, edge === 2 ? ID.cobblestone : ID.water); put(vx + i, y - 1, vz + k, edge === 2 ? ID.cobblestone : ID.water); put(vx + i, y - 2, vz + k, ID.cobblestone)
      if (edge === 2) put(vx + i, y + 1, vz + k, ID.stonebricks)
      if (post) { put(vx + i, y + 2, vz + k, ID.log); put(vx + i, y + 3, vz + k, ID.log) }
      put(vx + i, y + 4, vz + k, edge < 2 ? ID.lamp : ID.brick)
      if (edge < 2) put(vx + i, y + 5, vz + k, ID.brick)
    }
  }
  for (const s of [-1, 1]) { // two fields with their ditches, left and right of the way in
    const fx = vx + s * 10, fz = vz + 17
    for (let i = -4; i <= 4; i++) for (let k = -3; k <= 3; k++) {
      const x = fx + i, z = fz + k, frame = abs(i) === 4 || abs(k) === 3
      put(x, y, z, frame ? ID.log : k === 0 ? ID.water : ID.farmland)
      if (frame) put(x, y + 1, z, i || k !== -3 ? ID.fence : ID.gate)
      else if (k) put(x, y + 1, z, (s > 0 ? ID.wheat0 : i < 0 ? ID.carrots0 : ID.potatoes0) + floor(hash(x, 3, z) * 4))
    }
  }

  // ---- the roads: stone in the middle, gravel at the rim, half steps where they climb, a lantern every few paces
  const { road, land } = island()
  for (let z = 0; z < WIDE; z++) for (let x = 0; x < WIDE; x++) {
    const i = x + z * WIDE, h = floor(land[i]), dry = kindOf(x, z) === 'desert'
    if (road[i] > 2.3 || h <= SEA || hypot(x - vx, z - vz) < 14) continue
    put(x, h, z, road[i] < 1.5 ? dry ? ID.sandstone : hash(x, 4, z) < 0.2 ? ID.cobblestone : ID.stonebricks : dry ? ID.sandstone : ID.gravel)
    if (land[i] - h >= 0.5) put(x, h + 1, z, ID.stoneslab)
  }
  for (const way of ROADS) if (!way.span) { let n = 0; follow(way, 1, (px, pz, _, i, k) => {
    if (n++ % 13 !== 6) return
    const s = n % 26 < 13 ? 3.4 : -3.4, x = round(px + i * s), z = round(pz + k * s), h = top(x, z)
    if (h <= SEA || road[x + z * WIDE] < 2.4 || hypot(x - vx, z - vz) < 24) return
    put(x, h + 1, z, ID.fence); put(x, h + 2, z, ID.fence); put(x, h + 3, z, ID.lantern)
  }) }

  // ---- the gate, already lit, on its steps at the end of the avenue. It leads to the projects
  {
    const { x: gx, y: gy, z: gz, w, h } = PORTAL, mid = gx + (w - 1) / 2
    for (let n = 0; n < 3; n++) for (let x = gx - 5 + n; x <= gx + w + 4 - n; x++) for (let z = gz - 5 + n; z <= gz + 6 - n; z++) {
      const rim = x === gx - 5 + n || x === gx + w + 4 - n || z === gz - 5 + n || z === gz + 6 - n
      put(x, y + 1 + n, z, rim ? n === 2 ? ID.neonpink : ID.obsidian : (x + z) % 2 ? ID.purple : ID.deepslate)
    }
    for (let x = gx - 1; x <= gx + w; x++) for (let n = 0; n < 6; n++) {   // half a step up every pace
      const z = gz + 9 - n, high = y + 1 + (n >> 1)
      for (let j = y + 1; j < high; j++) put(x, j, z, ID.deepslate)
      put(x, high, z, n % 2 ? ID.deepslate : ID.stoneslab); put(x, high + 1, z, ID.air)
    }
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(gx + i, gy + j, gz, i && i < w - 1 && j && j < h - 1 ? ID.portalx : ID.obsidian)
    for (const sx of [-1, 1]) for (const [z, high] of [[gz - 3, 6], [gz + 3, 9]]) { const x = round(mid + sx * 5.5 - 0.1); for (let j = 1; j <= high; j++) put(x, gy + j, z, j % 3 ? ID.obsidian : ID.purple); put(x, gy + high + 1, z, ID.neonpink) }
  }

  // ---- the wreck: a hull on the sea bed, its bow broken off, the mast still above the water
  const { x: sx, z: sz } = WRECK, keel = min(20, top(sx, sz) + 1), holes = (x, y, z) => hash(x, y + 40, z) < 0.13
  for (let i = -9; i <= 8; i++) {
    const wide = i < -7 ? 2 : i > 5 ? 8 - i + 1 : 3, high = i < -5 ? 7 : 5
    for (let k = -wide; k <= wide; k++) for (let j = 0; j <= high; j++) {
      const x = sx + i, y = keel + j, z = sz + k, side = abs(k) === wide || i === -9, room = j < 2 && abs(k) > wide - (2 - j)
      if (j && !side && !room) { put(x, y, z, j === 4 && !holes(x, y, z) && i < 5 ? ID.planks : y > SEA ? ID.air : ID.water); continue }
      if (room && j === 0 && wide > 1 && abs(k) === wide) continue
      if (!holes(x, y, z) || j === 0) put(x, y, z, j === 0 || j === high ? ID.logx : ID.planks)
    }
  }
  for (let y = keel + 1; y < keel + 15; y++) put(sx - 1, y, sz, ID.log)
  for (let k = -4; k <= 4; k++) { put(sx - 1, keel + 13, sz + k, ID.logz); for (let j = 9; j < 13; j++) if (k && hash(k, j, 6) > (13 - j) * 0.17) put(sx - 1, keel + j, sz + k, ID.wool) }
  for (const [i, k] of [[-5, 1], [0, -1], [4, 0]]) put(sx + i, keel + 1, sz + k, ID.wetsponge)
  put(sx - 7, keel + 1, sz, ID.chest); put(sx + 3, keel + 1, sz + 1, ID.chest2)

  // ---- the stations of the story stand by the great things along the road
  const spots = landmarks({ get, put, top, hash, ID })
  for (const s of SECRETS) { [s.x, s.y, s.z] = spots[s.id]; put(s.x, s.y, s.z, ID.memory) }
}
