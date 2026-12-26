// What stands on the other islands and lies in the sea between them: a fortress by a mountain of fire, a pyramid, a temple in the jungle, igloos and a tower in the ice, giant mushrooms, wrecks, ruins, and rooms under the ground that monsters come out of. Plain data, run by the worker and by the server.
import { SEA } from './spot.js'
import { CRATER, ISLES, ISLETS, mainland } from './island.js'

const { abs, floor, hypot, max, min, round, sin } = Math
/** Where monsters come out: [x, y, z, which]. Filled by wilds(). */
export const NESTS = []
/** The halls at the bottom of the sea, in the gulf and in the southern bay. */
export const MONUMENTS = [{ x: 290, z: 200, y: 7 }, { x: 299, z: 402, y: 7 }]
/** Chests under the sand, each below a cross of gravel: [x, y, z]. Filled by wilds(). */
export const TREASURES = []
/** Where people live: { x, z, y, who }. */
export const HAMLETS = [[ISLES.meadow, 0, ['farmer', 'smith', 'fletcher', 'librarian', 'butcher', 'cleric']], [ISLES.petal, 0, ['fisher', 'cleric', 'mason']], [ISLES.frost, 3, ['fisher', 'smith', 'librarian']], [ISLES.dunes, 1, ['mason', 'cleric', 'butcher', 'librarian']], [ISLES.acre, 0, ['fletcher', 'farmer', 'smith', 'fisher']]].map(([isle, n, who]) => ({ ...isle.flat[n], who }))
/** Where the lord of Ember Isle sits. */
export const THRONE = [370, 34, 136]

/** As settle() in places.js. */
export function wilds({ get, put: lay, top, hash, ID }) {
  NESTS.length = TREASURES.length = 0
  const put = (x, y, z, id) => { if (!mainland(x, z)) lay(x, y, z, id) }   // the first island stays as it is
  const fill = (x0, y0, z0, x1, y1, z1, id) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const is = typeof id === 'function' ? id(x, y, z) : id; if (is !== undefined) put(x, y, z, is) } }
  /** A room: walls, floor and roof of one thing, empty inside. */
  const room = (x0, y0, z0, x1, y1, z1, id) => fill(x0, y0, z0, x1, y1, z1, (x, y, z) => x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1 ? typeof id === 'function' ? id(x, y, z) : id : ID.air)
  const nest = (x, y, z, kind) => { put(x, y, z, ID.spawner); NESTS.push([x, y, z, kind]) }
  const mossy = (x, y, z) => hash(x, y + 5, z) < 0.4 ? ID.mossycobblestone : ID.cobblestone
  /** Down to firm ground, so that nothing hangs in the air. */
  const root = (x, y, z, id) => { for (let h = y; h > 2 && [ID.air, ID.water].includes(get(x, h, z)); h--) put(x, h, z, id) }

  // ---- Ember Isle: a fortress of dark bricks, its bridge over a moat of lava, four towers and a hall
  {
    const { x, z, y } = ISLES.ember.flat[0], N = ID.netherbricks, x0 = x - 17, x1 = x + 17, z0 = z - 17, z1 = z + 17
    fill(x0 - 3, y, z0 - 3, x1 + 3, y, z1 + 3, (a, _, b) => a < x0 || a > x1 || b < z0 || b > z1 ? ID.basalt : N)
    fill(x0 - 2, y, z0 - 2, x1 + 2, y, z1 + 2, (a, _, b) => a < x0 || a > x1 || b < z0 || b > z1 ? ID.lava : undefined)
    fill(x0 - 2, y - 1, z0 - 2, x1 + 2, y - 1, z1 + 2, ID.basalt)
    fill(x0, y + 1, z0, x1, y + 7, z1, (a, h, b) => a === x0 || a === x1 || b === z0 || b === z1 ? h === y + 7 && (a + b) % 2 ? ID.air : h > y + 2 && h < y + 5 && (a + b) % 6 === 0 ? ID.air : N : ID.air)
    for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) {
      fill(a - 2, y + 1, b - 2, a + 2, y + 12, b + 2, (i, h, k) => abs(i - a) === 2 || abs(k - b) === 2 ? h === y + 12 && (i + k) % 2 ? ID.air : N : h === y + 10 ? N : ID.air)
      const si = a < x ? 1 : -1, sk = b < z ? 1 : -1
      fill(min(a + si * 2, a + si), y + 1, b + sk, max(a + si * 2, a + si), y + 2, b + sk, ID.air); put(a, y + 11, b, ID.glowstone)
      for (let h = y + 1; h <= y + 10; h++) put(a - si, h, b, ID.ladder + (si > 0 ? 0 : 1))   // up to the top of the tower
    }
    fill(x - 2, y + 1, z1, x + 2, y + 4, z1, ID.air); fill(x - 2, y, z1 + 1, x + 2, y, z1 + 4, N)   // the way in, from the south
    // the hall
    const hx = 10, hz0 = z - 14, hz1 = z + 3
    room(x - hx, y, hz0, x + hx, y + 8, hz1, N)
    fill(x - 1, y + 1, hz1, x + 1, y + 3, hz1, ID.air)
    for (const s of [-1, 1]) for (let b = hz0 + 3; b < hz1; b += 4) { fill(x + s * 6, y + 1, b, x + s * 6, y + 7, b, N); put(x + s * 6, y + 3, b, ID.glowstone) }
    fill(x - 3, y + 1, hz0 + 1, x + 3, y + 1, hz0 + 4, N); put(x, y + 2, hz0 + 1, ID.quartzblock); put(x, y + 3, hz0 + 1, ID.quartzblock)
    fill(x - 1, y, hz0 + 5, x + 1, y, hz1, ID.soulsand)
    put(x - 3, y + 2, hz0 + 1, ID.chest + 2); put(x + 3, y + 2, hz0 + 1, ID.chest + 2); put(x - hx + 1, y + 1, hz0 + 1, ID.chest + 2); put(x + hx - 1, y + 1, hz0 + 1, ID.chest + 2)
    // the yard: two cages of fire
    for (const s of [-1, 1]) { const a = x + s * 9, b = z + 10; fill(a - 2, y + 1, b - 2, a + 2, y + 1, b + 2, N); nest(a, y + 2, b, 'blaze'); for (const [i, k] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) put(a + i, y + 2, b + k, ID.glowstone) }
    nest(x, y + 1, z - 2, 'witherskeleton')
    // lava runs down the mountain on two sides
    for (const [way, side] of [[-0.9, 1], [2.2, -1]]) for (let d = CRATER.r - 1; d < 46; d++) for (let w = -1; w <= 1; w++) {
      const turn = way + side * sin(d / 7) * 0.18, a = round(CRATER.x + Math.cos(turn) * d - sin(turn) * w), b = round(CRATER.z + sin(turn) * d + Math.cos(turn) * w), h = top(a, b)
      if (h > SEA + 1 && h < CRATER.y + 4) put(a, h, b, ID.magma)
    }
  }

  // ---- the Dunes: a pyramid between two towers. A hall with pillars, a chamber above it, and under it what it was built for
  {
    const { x, z, y } = ISLES.dunes.flat[0], R = 15, S = ID.sandstone, G = ID.fakegoldblock, O = ID.orange, B = ID.blue
    for (let n = 0; n <= R; n++) fill(x - R + n, y + n, z - R + n, x + R - n, y + n, z + R - n, (a, _, b) => { const edge = max(abs(a - x), abs(b - z)) === R - n; return edge && (n === 5 || n === 9) ? O : edge && n === 7 && (a + b) % 2 ? B : n >= R - 1 ? G : S })
    // two towers at the front, a sign of orange and blue on each
    for (const s of [-1, 1]) {
      const c = x + s * 12, f = z + 12
      fill(c - 3, y, f - 3, c + 3, y + 11, f + 3, (a, h, b) => { const i = abs(a - c), k = abs(b - f), wall = i === 3 || k === 3; return !wall ? h === y || h === y + 10 ? S : ID.air : h === y + 11 ? (a + b) % 2 ? S : ID.air : h === y + 10 ? O : (k === 3 ? i : k) + abs(h - y - 6) === 2 ? O : (k === 3 ? i : k) + abs(h - y - 6) === 0 ? B : S })
      fill(c - s * 3, y + 1, f, c - s * 3, y + 2, f, ID.air); for (let h = y + 1; h <= y + 10; h++) put(c + s * 2, h, f, ID.ladder + (s > 0 ? 1 : 0))
      put(c, y + 9, f - 2, ID.glowstone); put(c - s, y + 11, f, ID.glowstone)
    }
    // the way in: a gate, and a passage with lamps in its walls
    fill(x - 4, y, z + 13, x + 4, y + 8, z + R, (a, h) => abs(a - x) === 4 && h < y + 8 ? S : h === y + 7 ? O : h === y + 8 ? (a + x) % 2 ? S : undefined : h === y + 6 ? abs(a - x) === 0 ? B : S : h === y ? S : abs(a - x) < 2 && h < y + 5 ? ID.air : S)
    fill(x - 1, y + 1, z + 7, x + 1, y + 4, z + R + 1, ID.air)
    for (const b of [z + 9, z + 12]) for (const s of [-2, 2]) put(x + s, y + 3, b, ID.glowstone)
    // the hall
    room(x - 7, y, z - 7, x + 7, y + 6, z + 7, (a, h, b) => { const i = abs(a - x) === 7 ? b - z : a - x; return h === y + 5 ? O : h === y + 3 && i % 3 === 0 ? B : S })
    fill(x - 7, y, z - 7, x + 7, y, z + 7, (a, _, b) => { const i = abs(a - x), k = abs(b - z); return i === k || i + k === 7 ? O : i + k === 0 ? B : S })
    fill(x - 1, y + 1, z + 7, x + 1, y + 4, z + 7, ID.air)
    for (const i of [-4, 4]) for (const k of [-4, 0, 4]) { fill(x + i, y + 1, z + k, x + i, y + 5, z + k, (_, h) => h === y + 1 || h === y + 5 ? O : S); put(x + i, y + 3, z + k, ID.glowstone) }
    nest(x + 5, y + 1, z - 6, 'husk')
    // up a ladder behind a pillar: where the king lies
    room(x - 4, y + 6, z - 4, x + 4, y + 10, z + 4, (a, h) => h === y + 9 ? B : S)
    for (let h = y + 1; h <= y + 6; h++) put(x + 3, h, z + 4, S), put(x + 3, h, z + 3, ID.ladder + 2)
    fill(x - 1, y + 7, z - 3, x + 1, y + 7, z - 1, (a, _, b) => a === x ? b === z - 3 ? ID.quartzblock : G : O); put(x, y + 8, z - 3, G)
    put(x - 3, y + 7, z - 3, ID.chest2); put(x + 3, y + 7, z - 3, ID.chest2); for (const i of [-3, 3]) put(x + i, y + 9, z, ID.glowstone)
    // the shaft: whoever jumps in lands on the plate of TNT. The slow way is the ladder in its corner
    fill(x - 1, y - 12, z - 1, x + 1, y - 1, z + 1, ID.air); fill(x - 1, y, z - 1, x + 1, y, z + 1, (a, _, b) => a === x && b === z ? B : ID.air)
    room(x - 5, y - 14, z - 5, x + 5, y - 9, z + 5, (a, h, b) => h === y - 11 ? O : S); fill(x - 1, y - 9, z - 1, x + 1, y - 9, z + 1, ID.air)
    for (let h = y - 13; h <= y; h++) { put(x - 1, h, z - 1, ID.ladder); if (h < y) put(x - 2, h, z - 1, S) }
    fill(x - 1, y - 14, z - 1, x + 1, y - 14, z + 1, ID.tnt)
    put(x - 4, y - 13, z, ID.chest); put(x + 4, y - 13, z, ID.chest1); put(x, y - 13, z - 4, ID.chest2); put(x, y - 13, z + 4, ID.chest3)
    // and behind a wall that sounds hollow, one blue stone in it, a last room
    room(x - 14, y - 14, z - 3, x - 7, y - 9, z + 3, (a, h, b) => (a + h + b) % 4 ? S : B); fill(x - 6, y - 13, z + 2, x - 6, y - 12, z + 2, ID.air); fill(x - 7, y - 13, z + 2, x - 7, y - 12, z + 2, ID.air); put(x - 5, y - 12, z + 2, B)
    put(x - 13, y - 13, z, ID.chest); put(x - 13, y - 13, z - 2, G); put(x - 13, y - 13, z + 2, G); put(x - 10, y - 10, z, ID.glowstone)
    nest(x - 10, y - 13, z - 2, 'husk')
  }

  // ---- Jungle Isle: a temple in steps, overgrown
  {
    const { x, z, y } = ISLES.jungle.flat[0], brick = (a, h, b) => hash(a, h, b) < 0.35 ? ID.mossycobblestone : ID.stonebricks
    for (let n = 0; n < 5; n++) fill(x - 13 + n * 2, y + 1 + n * 3, z - 13 + n * 2, x + 13 - n * 2, y + 3 + n * 3, z + 13 - n * 2, brick)
    for (let k = 0; k < 11; k++) { const h = y + floor((k + 1) * 15 / 11); fill(x - 2, y + 1, z + 15 - k, x + 2, h, z + 15 - k, brick); fill(x - 2, h + 1, z + 15 - k, x + 2, h + 4, z + 15 - k, ID.air); if (floor((k + 2) * 15 / 11) - floor((k + 1) * 15 / 11) > 1) fill(x - 2, h + 1, z + 15 - k, x + 2, h + 1, z + 15 - k, ID.stoneslab) }   // stairs up the south side
    room(x - 4, y + 15, z - 4, x + 4, y + 20, z + 4, brick); fill(x - 1, y + 16, z + 4, x + 1, y + 18, z + 4, ID.air)
    fill(x - 5, y + 21, z - 5, x + 5, y + 21, z + 5, (a, _, b) => (a + b) % 2 ? ID.stoneslab : undefined)
    put(x, y + 16, z - 3, ID.emeraldblock); put(x - 3, y + 16, z - 3, ID.chest2); put(x + 3, y + 19, z - 3, ID.lamp)
    // and inside, below: a hall with a chest behind webs
    room(x - 7, y, z - 7, x + 7, y + 7, z + 7, brick); fill(x - 1, y + 1, z - 14, x + 1, y + 3, z - 7, ID.air)
    for (const [i, k] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) fill(x + i, y + 1, z + k, x + i, y + 6, z + k, ID.log)
    fill(x - 6, y + 1, z - 6, x + 6, y + 6, z + 6, (a, h, b) => get(a, h, b) === ID.air && hash(a, h, b + 3) < 0.05 ? ID.cobweb : undefined)
    put(x - 6, y + 1, z + 6, ID.chest3); put(x + 6, y + 1, z + 6, ID.chest3); put(x, y + 1, z + 6, ID.glowstone)
    nest(x, y + 1, z, 'spider')
    // a camp of whoever looked for it, by the shore
    const c = ISLES.jungle.flat[1]; put(c.x, c.y + 1, c.z, ID.campfire); put(c.x + 4, c.y + 1, c.z, ID.chest1); put(c.x + 4, c.y + 1, c.z + 2, ID.table); for (const s of [-3, 3]) put(c.x, c.y + 1, c.z + s, ID.logx)
    for (let i = -3; i <= 3; i++) for (let h = 0; h < 4; h++) for (const s of [-1, 1]) put(c.x - 5 + s * (3 - h), c.y + 1 + h, c.z + i, ID.wool)
  }

  // ---- Frostland: two igloos, one with a cellar, and a tower
  {
    const { x, z, y } = ISLES.frost.flat[0], P = ID.packedice, B = ID.stonebricks
    for (let h = 0; h <= 24; h++) for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) {
      const far = hypot(i, k), wall = far > 4.6 && far < 6.2
      if (far >= 6.2) continue
      put(x + i, y + h, z + k, h % 8 === 0 ? B : wall ? h % 8 === 4 && (abs(i) < 1 || abs(k) < 1) ? ID.glass : hash(x + i, h, z + k) < 0.3 ? P : B : ID.air)
    }
    for (let h = 1; h <= 24; h++) if (h % 8 || h) { put(x - 4, y + h, z, ID.ladder); put(x - 5, y + h, z, B) }
    for (let i = -7; i <= 7; i++) for (let k = -7; k <= 7; k++) { const far = hypot(i, k); if (far > 5.4 && far < 7.4) { put(x + i, y + 24, z + k, B); if ((i + k) % 2) put(x + i, y + 25, z + k, B) } }
    fill(x - 1, y + 1, z + 5, x + 1, y + 3, z + 6, ID.air); put(x + 3, y + 1, z - 3, ID.bookshelf); put(x + 2, y + 1, z - 3, ID.bookshelf); put(x, y + 1, z - 4, ID.enchanter); put(x + 3, y + 9, z, ID.chest1); nest(x, y + 9, z, 'stray'); put(x, y + 25, z, ID.lapisblock); put(x + 3, y + 25, z, ID.chest1); put(x, y + 7, z, ID.lantern); put(x + 3, y + 17, z, ID.glowstone)
    for (const [n, i] of ISLES.frost.flat.slice(1, 3).entries()) {
      for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let h = 0; h <= 4; h++) { const far = hypot(a, h, b); if (far < 4.5) put(i.x + a, i.y + 1 + h, i.z + b, far > 3.4 ? ID.snow : ID.air) }
      fill(i.x - 0, i.y + 1, i.z + 3, i.x + 0, i.y + 2, i.z + 5, ID.air); fill(i.x - 2, i.y, i.z - 2, i.x + 2, i.y, i.z + 2, ID.wool)
      put(i.x - 2, i.y + 1, i.z - 1, ID.furnace); put(i.x + 2, i.y + 1, i.z, ID.chest1); put(i.x - 2, i.y + 1, i.z + 1, ID.table); put(i.x + 1, i.y + 1, i.z - 2, ID.torch)
      if (!n) { fill(i.x, i.y - 9, i.z, i.x, i.y, i.z, ID.air); room(i.x - 3, i.y - 14, i.z - 3, i.x + 3, i.y - 9, i.z + 3, B); fill(i.x, i.y - 9, i.z, i.x, i.y - 9, i.z, ID.air); for (let h = i.y - 13; h <= i.y; h++) { put(i.x, h, i.z - 1, B); put(i.x, h, i.z, ID.ladder + 2) } put(i.x + 2, i.y - 13, i.z, ID.chest1); put(i.x - 2, i.y - 13, i.z + 2, ID.lantern) }
    }
    // spikes of ice in the east
    for (let n = 0; n < 26; n++) {
      const a = 450 + floor(hash(n, 31, 1) * 38), b = 368 + floor(hash(n, 32, 1) * 56), h = top(a, b), high = 6 + floor(hash(n, 33, 1) ** 2 * 22), wide = 1 + high / 9
      if (h <= SEA || h + high > 58 || hypot(a - 454, b - 442) < 14) continue
      for (let j = -3; j <= high; j++) { const r = wide * (1 - max(0, j) / high) + 0.3; for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (hypot(i, k) <= r) put(a + i, h + j, b + k, P) }
    }
  }

  // ---- Mushroom Isle: they are as high as houses
  for (let gz = 400; gz < 500; gz += 9) for (let gx = 214; gx < 316; gx += 9) {
    const x = gx + floor(hash(gx, 41, gz) * 6), z = gz + floor(hash(gx, 42, gz) * 6), h = top(x, z), high = 5 + floor(hash(gx, 43, gz) * 5), red = hash(gx, 44, gz) < 0.55
    if (get(x, h, z) !== ID.mycelium || hash(gx, 45, gz) < 0.3) continue
    fill(x, h + 1, z, x, h + high, z, ID.capstem)
    if (red) for (let j = -2; j <= 1; j++) for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) { const far = max(abs(i), abs(k)); if (j === 1 ? far < 3 : far === 3 && !(abs(i) === 3 && abs(k) === 3)) put(x + i, h + high + j, z + k, ID.redcap) }
    else for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (!(abs(i) > 3 && abs(k) > 3)) put(x + i, h + high + 1, z + k, ID.browncap)
  }

  // ---- in the sea: wrecks, and ruins of a town that went under
  const taken = MONUMENTS.map(({ x, z }) => [x, z, 30])
  /** Up to n places in the deep, far enough from each other. */
  const deeps = (n, salt, r, apart) => { const out = []; for (let i = 0; i < 4000 && out.length < n; i++) { const x = 14 + floor(hash(i, salt, 1) * 484), z = 14 + floor(hash(i, salt, 2) * 484); if ([[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => !mainland(x + a, z + b) && top(x + a, z + b) < SEA - 6) && taken.every(([a, b, d]) => hypot(a - x, b - z) > max(d, apart))) { out.push([x, z, i % 2]); taken.push([x, z, apart]) } } return out }
  for (const [sx, sz, along] of deeps(12, 71, 8, 34)) {
    const keel = top(sx, sz) + 1, p = (i, j, k, id) => put(sx + (along ? i : k), keel + j, sz + (along ? k : i), id), holes = (i, j, k) => hash(sx + i, j + 40, sz + k) < 0.16
    for (let i = -8; i <= 8; i++) { const wide = i < -6 ? 2 : i > 5 ? 8 - i + 1 : 3; for (let k = -wide; k <= wide; k++) for (let j = 0; j <= (i < -4 ? 6 : 4); j++) if ((j === 0 || abs(k) === wide || i === -8 || j === 4 && i < 5) && !(j === 0 && wide > 1 && abs(k) === wide) && !holes(i, j, k)) p(i, j, k, j ? ID.planks : along ? ID.logx : ID.logz) }
    for (let j = 1; j < 13; j++) p(0, j, 0, ID.log)
    p(-6, 1, 0, ID.chest); p(3, 1, 1, ID.chest2)
  }
  for (const [rx, rz] of deeps(6, 72, 12, 34)) for (let n = 0; n < 7; n++) {
    const x = rx + floor(hash(rx, 51, n) * 30) - 15, z = rz + floor(hash(rx, 52, n) * 30) - 15, y = top(x, z), w = 2 + floor(hash(rx, 53, n) * 3), id = (a, h, b) => hash(a, h, b) < 0.5 ? ID.prismarine : hash(a, h, b + 1) < 0.5 ? ID.stonebricks : ID.mossycobblestone
    if (y > SEA - 6) continue
    for (let i = -w; i <= w; i++) for (let k = -w; k <= w; k++) { put(x + i, y, z + k, id(x + i, y, z + k)); if (abs(i) === w || abs(k) === w) for (let h = 1, high = floor(hash(x + i, 54, z + k) * 5); h <= high; h++) put(x + i, y + h, z + k, id(x + i, y + h, z + k)); root(x + i, y - 1, z + k, ID.sand) }
    if (n % 3 === 0) put(x, y + 1, z, ID.sealantern); if (n === 1 || n === 4) put(x, y + 1, z, ID.chest)
  }

  // ---- the monuments: halls of sea stone at the bottom, full of water, with what guards it
  for (const { x, z, y } of MONUMENTS) {
    const wall = (a, h, b) => hash(a, h, b) < 0.12 ? ID.sealantern : hash(a, h, b + 7) < 0.3 ? ID.stonebricks : ID.prismarine
    fill(x - 20, y, z - 20, x + 20, SEA, z + 20, (a, _, b) => hypot(a - x, b - z) < 20 && get(a, _, b) !== ID.water ? ID.water : undefined)
    fill(x - 15, y - 1, z - 15, x + 15, y, z + 15, ID.prismarine)
    for (let n = 0; n < 4; n++) { const w = 14 - n * 3; fill(x - w, y + 1 + n * 3, z - w, x + w, y + 3 + n * 3, z + w, wall) }
    fill(x - 11, y + 1, z - 11, x + 11, y + 5, z + 11, (a, h, b) => abs(a - x) % 7 === 4 && abs(b - z) % 7 === 4 ? ID.sealantern : ID.water); fill(x - 4, y + 6, z - 4, x + 4, y + 10, z + 4, ID.water)
    for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let d = 11; d < 15; d++) for (let w = -2; w <= 2; w++) for (let h = 1; h < 5; h++) put(x + i * d + k * w, y + h, z + k * d + i * w, ID.water)
    fill(x - 1, y + 1, z - 1, x + 1, y + 2, z + 1, ID.prismarine); put(x, y + 3, z, ID.chest); put(x - 10, y + 1, z - 10, ID.chest); put(x + 10, y + 1, z + 10, ID.chest1); put(x + 3, y + 6, z + 5, ID.chest2)
    nest(x - 6, y + 1, z + 6, 'guardian'); nest(x + 6, y + 1, z - 6, 'guardian'); nest(x, y + 10, z, 'drowned')
  }

  // ---- hamlets: houses around a well, fields, and people who trade (mobs.js brings them)
  /** A house on level ground. way: 1 the door looks south, -1 north. of: what it is built from. */
  const cottage = (cx, cz, y, w, d, way, { base, wall, post, roof, flat }, inside, more) => {   // more: a second floor
    const x0 = cx - w, x1 = cx + w, z0 = cz - d, z1 = cz + d, front = way > 0 ? z1 : z0, back = way > 0 ? z0 + 1 : z1 - 1, turn = way > 0 ? 2 : 3
    fill(x0 - 1, y + 1, z0 - 1, x1 + 1, y + 9 + more * 4, z1 + 1, ID.air)
    fill(x0, y, z0, x1, y + 3, z1, (a, h, b) => { const ex = a === x0 || a === x1, ez = b === z0 || b === z1; return h === y ? base : !ex && !ez ? ID.air : ex && ez ? post : h === y + 2 && (ex ? abs(b - cz) < 2 : abs(a - cx) === 2) ? ID.glass : h === y + 1 ? base : wall })
    if (more) {   // up a ladder in the corner
      fill(x0, y + 4, z0, x1, y + 7, z1, (a, h, b) => { const ex = a === x0 || a === x1, ez = b === z0 || b === z1; return h === y + 4 ? post : !ex && !ez ? ID.air : ex && ez ? post : h === y + 6 && (ex ? abs(b - cz) < 2 : abs(a - cx) < 2) ? ID.glass : wall })
      for (let h = y + 1; h < y + 5; h++) put(x1 - 1, h, cz, ID.ladder + 1)
      put(x0 + 1, y + 5, cz, ID.chest); put(x0 + 1, y + 5, cz + 1, ID.lantern); y += 4
    }
    if (flat) { fill(x0, y + 4, z0, x1, y + 5, z1, (a, h, b) => h === y + 4 ? roof : (a === x0 || a === x1 || b === z0 || b === z1) && (a + b) % 2 ? wall : undefined); for (const a of [x0 + 1, x1 - 1]) put(a, y + 3, z1 + 1, ID.log) }
    else for (let k = 0; k <= d + 1; k++) { fill(x0 - 1, y + 4 + k, cz - d - 1 + k, x1 + 1, y + 4 + k, cz - d - 1 + k, roof); fill(x0 - 1, y + 4 + k, cz + d + 1 - k, x1 + 1, y + 4 + k, cz + d + 1 - k, roof); for (const a of [x0, x1]) if (k <= d) fill(a, y + 4 + k, cz - d + k, a, y + 4 + k, cz + d - k, wall) }
    if (more) y -= 4
    put(cx, y + 1, front, ID.doora + turn); put(cx, y + 2, front, ID.doorb + turn); put(cx, y, front + way, ID.gravel); put(cx + 1, y + 1, front + way, ID.torch); put(x1 - 1, y + 1, front - way, ID.torch)
    inside.forEach((name, i) => put(x0 + 1 + i, y + 1, back, ['furnace', 'chest'].includes(name) ? ID[name] + turn : ID[name]))
  }
  const HOMES = [['chest', 'table', 'beda', 'bedb'], ['furnace', 'bookshelf', 'beda', 'bedb'], ['bookshelf', 'table', 'chest', 'furnace'], ['table', 'furnace', 'beda', 'bedb'], ['bookshelf', 'enchanter', 'bookshelf', 'chest'], ['hay', 'chest', 'beda', 'bedb']]
  const hamlet = (cx, cz, y, of, homes, lamp) => {
    homes.forEach(([i, k, way, w = 3, d = 2, more = 0], n) => { cottage(cx + i, cz + k, y, w, d, way, of, HOMES[n % HOMES.length], more); let b = cz + k + way * 4; for (; abs(b - cz) > 3; b += Math.sign(cz - b)) fill(cx + i, y, b, cx + i + 1, y, b, ID.gravel); for (let a = cx + i; a !== cx; a += Math.sign(cx - a)) fill(a, y, b, a, y, b + 1, ID.gravel) })
    fill(cx - 2, y - 2, cz - 2, cx + 2, y + 1, cz + 2, (a, h, b) => max(abs(a - cx), abs(b - cz)) < 2 ? h > y ? ID.air : h > y - 2 ? ID.water : of.base : of.base)
    for (const [i, k] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) fill(cx + i, y + 2, cz + k, cx + i, y + 3, cz + k, of.post)
    fill(cx - 2, y + 4, cz - 2, cx + 2, y + 4, cz + 2, of.roof); put(cx, y + 4, cz, lamp)
    for (const [i, k] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { put(cx + i, y + 1, cz + k, ID.fence); put(cx + i, y + 2, cz + k, ID.fence); put(cx + i, y + 3, cz + k, ID.lantern) }
  }
  const field = (fx, fz, y, w, d, crops) => fill(fx - w, y, fz - d, fx + w, y + 1, fz + d, (a, h, b) => { const rim = abs(a - fx) === w || abs(b - fz) === d; return rim ? h > y ? a === fx && b === fz - d ? ID.gate : ID.fence : ID.log : b === fz ? h > y ? ID.air : ID.water : h > y ? crops[floor((a - fx + w - 1) / 2) % crops.length] + floor(hash(a, 3, b) * 4) : ID.farmland })
  {
    const [m, p, , f] = [ISLES.meadow.flat[0], ISLES.petal.flat[0], 0, ISLES.frost.flat[3]]
    hamlet(m.x, m.z, m.y, { base: ID.cobblestone, wall: ID.planks, post: ID.log, roof: ID.brick }, [[-11, -9, 1, 4, 3], [0, -13, 1], [11, -8, 1, 3, 2, 1], [-11, 8, -1, 3, 2, 1], [11, 9, -1, 4, 3], [0, 13, -1]], ID.lamp)
    field(m.x - 19, m.z, m.y, 4, 5, [ID.wheat0, ID.carrots0]); field(m.x + 19, m.z, m.y, 4, 5, [ID.potatoes0, ID.beets0, ID.wheat0])
    { const a = m.x + 1, b = m.z - 27, g = top(a, b)   // the windmill
      fill(a - 3, g - 2, b - 3, a + 3, g + 12, b + 3, (i, h, k) => { const w = h < g + 5 ? 3 : 2; if (max(abs(i - a), abs(k - b)) > w) return h > g ? ID.air : undefined; return max(abs(i - a), abs(k - b)) === w || h === g || h === g + 12 ? h < g + 5 ? ID.cobblestone : ID.planks : ID.air })
      fill(a, g + 1, b + 3, a, g + 2, b + 3, ID.air); put(a - 2, g + 1, b - 1, ID.chest); put(a - 2, g + 1, b, ID.hay); put(a + 2, g + 1, b, ID.hay); put(a, g + 13, b, ID.lantern)
      for (let n = -7; n <= 7; n++) { put(a + n, g + 10 + n, b + 4, ID.log); put(a + n, g + 10 - n, b + 4, ID.log); if (abs(n) > 1) { put(a + n, g + 10 + n - Math.sign(n), b + 4, ID.wool); put(a + n, g + 10 - n + Math.sign(n), b + 4, ID.wool) } }
      put(a, g + 10, b + 3, ID.log) }
    hamlet(p.x, p.z, p.y, { base: ID.stonebricks, wall: ID.wool, post: ID.log, roof: ID.red }, [[-9, -7, 1], [9, -7, 1, 3, 2, 1], [9, 8, -1, 3, 3]], ID.glowstone)
    { const a = p.x - 9, b = p.z + 9, y = p.y   // the pagoda
      for (let n = 0; n < 3; n++) { const w = 4 - n, h = y + n * 5; fill(a - w, h + 1, b - w, a + w, h + 4, b + w, (i, _, k) => max(abs(i - a), abs(k - b)) < w ? ID.air : abs(i - a) === w && abs(k - b) === w ? ID.log : _ === h + 3 ? ID.glass : ID.wool); fill(a - w - 1, h + 5, b - w - 1, a + w + 1, h + 5, b + w + 1, ID.red); fill(a - 1, h + 5, b - 1, a - 1, h + 5, b - 1, ID.air) }
      fill(a - 4, y, b - 4, a + 4, y, b + 4, ID.planks); fill(a, y + 1, b - 4, a, y + 2, b - 4, ID.air); for (let h = y + 1; h < y + 16; h++) { put(a - 1, h, b, ID.log); put(a - 1, h, b - 1, ID.ladder + 3) }
      put(a + 1, y + 11, b, ID.chest1); put(a, y + 16, b, ID.gold); put(a, y + 16, b, ID.lantern) }
    hamlet(f.x, f.z, f.y, { base: ID.cobblestone, wall: ID.log, post: ID.stonebricks, roof: ID.snow }, [[-8, -7, 1], [8, -7, 1, 3, 2, 1], [0, 9, -1, 4, 2]], ID.lamp)
    const e = ISLES.dunes.flat[1], o = ISLES.acre.flat[0]
    hamlet(e.x, e.z, e.y, { base: ID.sandstone, wall: ID.sandstone, post: ID.logz, roof: ID.sandstone, flat: true }, [[-9, -8, 1, 3, 3, 1], [8, -8, 1], [-8, 8, -1], [9, 9, -1, 4, 3]], ID.lamp)
    field(e.x, e.z - 14, e.y, 4, 2, [ID.wheat0, ID.beets0])
    hamlet(o.x, o.z, o.y, { base: ID.mossycobblestone, wall: ID.log, post: ID.stonebricks, roof: ID.planks }, [[-9, -7, 1, 4, 2], [9, -8, 1, 3, 3, 1], [-9, 8, -1, 3, 2, 1], [9, 8, -1]], ID.lamp)
    field(o.x, o.z + 13, o.y, 4, 3, [ID.potatoes0, ID.wheat0, ID.carrots0])
  }

  // ---- the small islands: a lighthouse, a broken gate, a camp of castaways
  {
    const { x, z, y } = ISLES.harbour.flat[0]
    for (let h = 0; h <= 20; h++) for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) { const r = 3.7 - h * 0.05, far = hypot(i, k); if (far < r) put(x + i, y + h, z + k, h === 0 || h === 16 ? ID.stonebricks : far > r - 1.1 ? h > 16 ? ID.glass : floor(h / 4) % 2 ? ID.red : ID.wool : h === 18 && far < 1.2 ? ID.glowstone : ID.air) }
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (hypot(i, k) < 4) put(x + i, y + 21, z + k, ID.red)
    fill(x, y + 1, z + 2, x, y + 2, z + 4, ID.air); for (let h = y + 1; h <= y + 16; h++) { put(x - 2, h, z, ID.stonebricks); put(x - 1, h, z, ID.ladder) } put(x + 1, y + 17, z - 1, ID.chest2); put(x + 1, y + 1, z - 1, ID.chest2)
    const g = ISLES.middle.flat[0]
    fill(g.x - 4, g.y, g.z - 2, g.x + 4, g.y, g.z + 2, (a, h, b) => hash(a, h, b) < 0.7 ? hash(a, h, b + 9) < 0.2 ? ID.magma : ID.netherrack : undefined)
    fill(g.x - 2, g.y + 1, g.z, g.x + 2, g.y + 6, g.z, (a, h) => (abs(a - g.x) === 2 || h === g.y + 1 || h === g.y + 6) && hash(a, h, 5) < 0.75 ? ID.obsidian : undefined); put(g.x + 4, g.y + 1, g.z + 1, ID.chest)
    const c = ISLES.west, t = top(c.x, c.z); put(c.x, t + 1, c.z, ID.campfire); put(c.x + 3, top(c.x + 3, c.z) + 1, c.z, ID.chest1); put(c.x - 3, top(c.x - 3, c.z) + 1, c.z, ID.logz); put(c.x, top(c.x, c.z + 3) + 1, c.z + 3, ID.logx)
  }

  // ---- under the ground: rooms of mossy stone
  for (const [x, z, y, kind] of [[448, 134, 14, 'skeleton'], [378, 74, 12, 'magmacube'], [386, 412, 13, 'zombie'], [448, 408, 12, 'stray'], [90, 430, 13, 'zombie'], [152, 366, 14, 'skeleton'], [100, 370, 12, 'spider'], [330, 306, 12, 'husk'], [462, 270, 13, 'skeleton'], [404, 236, 12, 'zombie'], [178, 297, 12, 'spider'], [244, 362, 13, 'zombie']]) {
    const wide = 3 + floor(hash(x, 61, z) * 2)
    if ([-wide, 0, wide].some(i => top(x + i, z) < y + 7)) continue
    fill(x - wide - 1, y, z - 4, x + wide + 1, y + 5, z + 4, (a, h, b) => a === x - wide - 1 || a === x + wide + 1 || b === z - 4 || b === z + 4 || h === y || h === y + 5 ? get(a, h, b) === ID.air && h > y ? undefined : mossy(a, h, b) : ID.air)
    nest(x, y + 1, z, kind); put(x - wide, y + 1, z, ID.chest); put(x + wide, y + 1, z + 1, ID.chest1)
  }

  // ---- buried treasure: on the two tiny islands, and on beaches here and there
  for (let i = 0; i < 6000 && TREASURES.length < 8; i++) {
    const [a, b, far] = i < 600 ? ISLETS[floor(i / 300)] : [256, 256, 244], x = a + round((hash(i, 81, 1) * 2 - 1) * far), z = b + round((hash(i, 81, 2) * 2 - 1) * far), y = top(x, z)
    if (mainland(x, z) || y <= SEA || y > SEA + 4 || TREASURES.some(([a, , b]) => hypot(a - x, b - z) < 60) || ![[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([j, k]) => abs(top(x + j, z + k) - y) < 2 && get(x + j, top(x + j, z + k), z + k) === ID.sand)) continue
    put(x, y - 3, z, ID.chest); TREASURES.push([x, y - 3, z])
    for (const [j, k] of [[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) put(x + j, top(x + j, z + k), z + k, ID.gravel)
  }

  // ---- landings along the coast: planks into the sea, with a light one sees from afar
  for (const [a, b, ...way] of [[300, 142, -1, 0.1], [300, 60, -1, 0.2], [308, 270, -0.8, -0.8], [178, 297, 0, -1], [60, 300, 0, -1], [120, 300, 0.1, -1], [266, 446, 0.2, -1], [340, 200, -1, 0], [100, 440, -1, 0], [440, 440, 1, 0], [440, 254, 1, 0.1], [440, 60, 1, 0.1], [160, 470, 0, 1]]) {
    const l = hypot(...way), i = way[0] / l, k = way[1] / l, at = d => [round(a + i * d), round(b + k * d)]; let d = 0
    while (d < 120 && [0, 5, 9].some(n => top(...at(d + n)) >= SEA - 1)) d++
    if (d === 120) continue
    for (let n = -3; n < 9; n += 0.5) { const [x, z] = at(d + n); for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { put(x + p, SEA + 1, z + q, ID.planks); fill(x + p, SEA + 2, z + q, x + p, SEA + 4, z + q, ID.air) } }
    const [x, z] = at(d + 8.5); root(x, SEA, z, ID.log); for (let h = 2; h < 5; h++) put(x, SEA + h, z, ID.fence); put(x, SEA + 5, z, ID.lantern)
    const [u, w] = at(d + 1); root(u, SEA, w, ID.log)
  }
}

/** The ground out there. x, z, y, h: the height of the column, kind: see isleOf; rough, hash: see island.js. */
export function groundOf({ x, y, z, h, kind, steep, rough, hash, ID }) {
  const beach = h <= SEA + 1, deep = h - y
  if (kind === 'sea') return deep < 4 ? rough(x, z, 12) > 0.6 ? ID.gravel : ID.sand : ID.stone
  if (kind === 'ember') {
    const far = hypot(x - CRATER.x, z - CRATER.z)
    if (y <= CRATER.y && far < CRATER.r + 2 && y > CRATER.y - 3 && deep < 0) return ID.lava
    if (deep < 3) return beach ? ID.basalt : far < 34 ? hash(x, y, z) < 0.04 ? ID.magma : ID.basalt : rough(x, z, 14) > 0.6 ? ID.soulsand : ID.netherrack
    return y > 15 || deep < 9 ? ID.netherrack : ID.stone
  }
  if (kind === 'frost') return deep >= 4 ? ID.stone : beach ? ID.gravel : deep ? ID.dirt : rough(x, z + 90, 9) > 0.62 ? ID.packedice : ID.snow
  if (kind === 'dunes') return deep < 4 ? ID.sand : deep < 9 ? ID.sandstone : ID.stone
  if (deep >= 4) return ID.stone
  if (kind === 'swamp' && beach) return h < SEA && rough(x, z, 7) > 0.5 ? ID.clay : h < SEA || deep ? ID.dirt : ID.grass
  if (beach) return ID.sand
  if (steep && h > SEA + 5) return ID.stone
  if (h > 42 + 4 * hash(x, 7, z)) return deep ? ID.stone : ID.snow
  if (kind === 'peaks' && h > 33 + rough(x, z, 12) * 8) return rough(x, z + 50, 9) > 0.62 ? ID.gravel : ID.stone
  return deep ? ID.dirt : kind === 'shroom' ? ID.mycelium : ID.grass
}
