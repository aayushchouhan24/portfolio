// What stands on the other islands and lies in the sea between them: a fortress by a mountain of fire, a pyramid, a temple in the jungle, igloos and a tower in the ice, giant mushrooms, wrecks, ruins, and rooms under the ground that monsters come out of. Plain data, run by the worker and by the server.
import { elfcastle, palace, skullisle } from './famous.js'
import { leafVillage } from './leafvillage.js'
import { SEA } from './spot.js'
import { CRATER, ISLES, ISLETS, MAIN, ONI, SHIP, SKY, mainland, noise, onOni, rough, smooth } from './island.js'

const { abs, ceil, cos, floor, hypot, max, min, round, sin } = Math
/** Where monsters come out: [x, y, z, which]. Filled by wilds(). */
export const NESTS = []
/** The halls at the bottom of the sea, in the gulf and in the southern bay. */
export const MONUMENTS = [{ x: 290, z: 200, y: 7 }, { x: 299, z: 402, y: 7 }]
/** Chests under the sand, each below a cross of gravel: [x, y, z]. Filled by wilds(). */
export const TREASURES = []
/** Where people live: { x, z, y, who }. look: which clothes they wear, if not the usual ones. */
export const HAMLETS = [[ISLES.meadow, 0, ['librarian', 'butcher', 'smith', 'cleric', 'fletcher', 'mason', 'farmer'], 'ninja'], [ISLES.petal, 0, ['fisher', 'cleric', 'mason']], [ISLES.frost, 3, ['fisher', 'smith', 'librarian']], [ISLES.dunes, 1, ['mason', 'cleric', 'butcher', 'librarian']], [ISLES.acre, 0, ['fletcher', 'farmer', 'smith', 'fisher']]].map(([isle, n, who, look]) => ({ ...isle.flat[n], ...(look && { x: isle.x - 22 }), who, look })).concat({ ...SKY.town, who: ['librarian', 'cleric', 'farmer', 'mason', 'smith', 'fletcher'], look: 'sky' })
/** Where the lord of Ember Isle sits. */
export const THRONE = [370, 34, 136]
/** Who rules where: at: where they wait, wake: how near one has to come, open: under the sky, on whatever ground is there, floats: on an island in the air, back to which they come if they fall off it, look: which way they look while they wait, always: one sees them there from far off, first: who stands there until he is beaten and becomes the other, tier: between which heights is their floor, where another one rules above or below. */
export const LAIRS = [
  { name: 'emberlord', at: THRONE, wake: 13 },
  { name: 'firedragon', at: [CRATER.x, CRATER.y + 3, CRATER.z], wake: 36 }, { name: 'frostdragon', at: [436, 34, 414], wake: 36, open: true }, { name: 'earthdragon', at: [78, 33, 416], wake: 36, open: true },
  { name: 'thornking', first: 'patolli', at: [124, 34, 408], wake: 13 },
  { name: 'crocodile', at: [308, 35, 279], wake: 10 }, { name: 'shukaku', first: 'gaara', at: [338, 30, 302], wake: 18, open: true }, { name: 'blackbeard', at: [44, 29, 321], wake: 12, look: 0 },
  ...[['redoni', 0, -20, 14, 1], ['blueoni', 0, 13, 14, 1, [-2, 12.8]], ['ogress', 0, 14, 14, 14, [12.8, 30]], ['shuten', 0, 9, 13, 32]].map(([name, i, k, wake, up, tier]) => { const [x, z] = onOni(i, k).map(floor); return { name, ...(name === 'shuten' && { first: 'kaido' }), at: [x, ONI.y + up, z], wake, floats: true, look: Math.PI / 4, always: name === 'blueoni', tier: tier?.map(h => ONI.y + h) } }),
  { name: 'thundergod', at: [SKY.court.x, SKY.y + 5, SKY.court.z], wake: 14, floats: true },
]

/** Where two of a kind stand together: [x, y, z, who]. y: 0 under the open sky, who: always these, else any pair of Baroque Works. The first two are in the palace, the last two by the village. */
export const POSTS = [[308, 29, 289], [322, 35, 291, ['allsunday', 'billion']], [276, 0, 292], [284, 0, 320], [308, 0, 324], [330, 0, 338], [282, 0, 264], [368, 0, 300], [334, 0, 280], [386, 0, 300], [354, 0, 347, ['husk', 'husk']], [330, 0, 312, ['husk', 'husk']]]

/** As settle() in places.js. */
export function wilds({ get, put: lay, top, hash, ID }) {
  NESTS.length = TREASURES.length = 0
  const corner = (x, z) => x < MAIN && z < MAIN   // wrecks and treasure lie where they lay before the oni came
  const put = (x, y, z, id) => { if (!mainland(x, z)) lay(x, y, z, id) }   // the first island stays as it is
  const fill = (x0, y0, z0, x1, y1, z1, id) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const is = typeof id === 'function' ? id(x, y, z) : id; if (is !== undefined) put(x, y, z, is) } }
  /** A room: walls, floor and roof of one thing, empty inside. */
  const room = (x0, y0, z0, x1, y1, z1, id) => fill(x0, y0, z0, x1, y1, z1, (x, y, z) => x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1 ? typeof id === 'function' ? id(x, y, z) : id : ID.air)
  const nest = (x, y, z, kind) => { put(x, y, z, ID.spawner); NESTS.push([x, y, z, kind]) }
  /** A round thing: r may change with the height. */
  const drum = (a, b, y0, y1, r, id) => { for (let h = y0; h <= y1; h++) { const w = typeof r === 'function' ? r(h) : r, n = Math.ceil(w); for (let k = -n; k <= n; k++) for (let i = -n; i <= n; i++) { const d = Math.hypot(i, k); if (d <= w) { const is = typeof id === 'function' ? id(i, h, k, w - d) : id; if (is !== undefined) put(a + i, h, b + k, is) } } } }
  const mossy = (x, y, z) => hash(x, y + 5, z) < 0.4 ? ID.mossycobblestone : ID.cobblestone
  /** Down to firm ground, so that nothing hangs in the air. */
  const root = (x, y, z, id) => { for (let h = y; h > 2 && [ID.air, ID.water].includes(get(x, h, z)); h--) put(x, h, z, id) }

  /** The land climbs up to what is built: heaps that lean on a wall and run out into the ground. x, z, w, d: the middle and the half size of what stands there, far, high: of the heaps, of: what they are made of, free: where the way in is. */
  const heaps = (x, z, w, d, far, high, of, free) => { for (let a = x - w - far; a <= x + w + far; a++) for (let b = z - d - far; b <= z + d + far; b++) {
    const off = hypot(max(0, abs(a - x) - w), max(0, abs(b - z) - d)); if (!off || off > far || free(a, b)) continue
    const n = floor(high * (1 - off / far) * smooth(0.3, 0.75, rough(a + 77, b, 13)) * (0.7 + 0.6 * noise(a / 4, 61, b / 4))), g = top(a, b); for (let h = 1; h <= n; h++) if (get(a, g + h, b) === ID.air) put(a, g + h, b, of(a, h, b, h === n))
  } }

  // ---- Ember Isle: a fortress of dark bricks, its bridge over a moat of lava, four towers and a hall
  {
    const { x, z, y } = ISLES.ember.flat[0], N = ID.netherbricks, x0 = x - 17, x1 = x + 17, z0 = z - 17, z1 = z + 17
    fill(x0 - 3, y, z0 - 3, x1 + 3, y, z1 + 3, (a, _, b) => a < x0 || a > x1 || b < z0 || b > z1 ? ID.basalt : N)
    fill(x0 - 2, y, z0 - 2, x1 + 2, y, z1 + 2, (a, _, b) => a < x0 || a > x1 || b < z0 || b > z1 ? ID.lava : undefined)
    fill(x0 - 2, y - 1, z0 - 2, x1 + 2, y - 1, z1 + 2, ID.basalt)
    const D = ID.cobbleddeepslate, B = ID.basalt, R = ID.netherrack, M = ID.magma, L = ID.glowstone, F = ID.fakegoldblock, Q = ID.quartzblock
    /** A tower: a wide foot, slits that glow, a crown that stands out on brackets, and a steep roof with a tip of gold. */
    const tower = (a, b, r, tall, roof, hollow = true, from = y) => {
      drum(a, b, from, y + tall, h => r + (h < y + 3 ? 0.9 - (h - y) * 0.3 : 0), (i, h, k, in_) => in_ < 1.15 ? (h - y) % 6 === 5 ? B : (abs(i) < 1 || abs(k) < 1) && (h - y) % 6 > 1 && (h - y) % 6 < 4 && h > y + 5 ? L : hash(a + i, h, b + k) < 0.18 ? D : N : hollow && h > y ? ID.air : N)
      drum(a, b, y + tall - 1, y + tall - 1, r + 0.8, (i, h, k, in_) => in_ < 1.4 && (i + k) % 2 ? B : undefined)
      drum(a, b, y + tall, y + tall + 1, r + 1.3, (i, h, k, in_) => h === y + tall ? D : in_ < 1.1 && (i + k) % 2 ? D : undefined)
      drum(a, b, y + tall + 1, y + tall + 1 + roof, h => (r + 0.5) * (1 - (h - y - tall - 1) / (roof + 1)) ** 0.85, (i, h, k, in_) => (h - y - tall) % 4 === 0 && in_ < 1 ? N : R)
      put(a, y + tall + 2 + roof, b, F); put(a, y + tall + 3 + roof, b, ID.wall)
    }
    // the wall: a dark foot, ribs of basalt, slits with fire behind them, a walk along the inside, teeth
    fill(x0, y + 1, z0, x1, y + 9, z1, (a, h, b) => {
      const in_ = min(a - x0, x1 - a, b - z0, z1 - b), along = min(a - x0, x1 - a) === in_ ? b - z : a - x, u = h - y
      if (in_ === 0) return u === 9 ? along % 2 ? undefined : D : u === 8 ? D : along % 6 === 0 ? B : u > 2 && u < 6 && abs(along) % 6 === 3 ? L : u === 7 ? R : hash(a, h, b) < 0.2 ? D : N
      return u === 6 && in_ < 3 ? N : u === 5 && in_ < 3 && along % 6 === 0 ? B : ID.air
    })
    for (let n = -15; n <= 15; n += 6) for (const s of [-1, 1]) { fill(x + s * 18, y, z + n, x + s * 18, y + 5, z + n, B); if (abs(n) > 4) fill(x + n, y, z + s * 18, x + n, y + 5, z + s * 18, B) }   // buttresses out of the lava
    fill(x0 + 2, y + 1, z + 4, x0 + 2, y + 5, z + 4, N); for (let h = y + 1; h <= y + 6; h++) put(x0 + 3, h, z + 4, ID.ladder)   // up to the walk
    for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) tower(a, b, 3.4, b === z0 ? 18 : 14, b === z0 ? 12 : 9)
    // the gate, from the south: two towers, and between them a skull with fire in its eyes, its teeth the bars of the gate
    for (const s of [-1, 1]) tower(x + s * 6, z1, 2.5, 12, 8, false)
    fill(x - 3, y + 1, z1 - 1, x + 3, y + 11, z1 + 1, (a, h) => abs(a - x) < 3 && h < y + 5 - (abs(a - x) === 2 ? 1 : 0) ? ID.air : h === y + 11 && (a - x) % 2 ? undefined : N)
    for (const a of [-2, -1, 0, 1, 2]) put(x + a, y + (abs(a) === 2 ? 3 : 4), z1, ID.fence)
    ;['.QQQQQ.', 'QQQQQQQ', 'Q##Q##Q', 'QM#Q#MQ', 'QQQ#QQQ', '.QQQQQ.', '.Q.Q.Q.'].forEach((row, r) => [...row].forEach((c, k) => { if (c !== '.') put(x + k - 3, y + 11 - r, z1 + 2, c === 'Q' ? Q : c === 'M' ? M : ID.obsidian) }))
    for (const s of [-1, 1]) for (let n = 0; n < 4; n++) put(x + s * (4 + (n > 0) + (n > 2 ? -1 : 0)), y + 10 + n, z1 + 2, B)   // its horns
    fill(x - 2, y, z1 + 1, x + 2, y, z1 + 4, (a, _, b) => abs(a - x) === 2 ? B : (a + b) % 2 ? N : D)
    for (const s of [-1, 1]) for (const b of [z1 + 2, z1 + 4]) { fill(x + s * 3, y - 1, b, x + s * 3, y + 1, b, B); put(x + s * 3, y + 2, b, b === z1 + 4 ? ID.campfire : ID.wall) }
    // the hall
    const hx = 10, hz0 = z - 14, hz1 = z + 3
    room(x - hx, y, hz0, x + hx, y + 8, hz1, (a, h, b) => h === y ? N : (abs(a - x) === hx || b === hz0 || b === hz1) && (h === y + 7 ? R : hash(a, h, b) < 0.18 ? D : N) || N)
    for (const s of [-1, 1]) for (let b = hz0 + 3; b < hz1; b += 4) {
      fill(x + s * 6, y + 1, b, x + s * 6, y + 7, b, B); put(x + s * 6, y + 3, b, L); fill(x + s * 5, y + 7, b, x + s * 7, y + 7, b, B); put(x + s * 6, y + 6, b, D)
      fill(x + s * hx, y + 3, b - 1, x + s * hx, y + 5, b - 1, L)   // tall windows
      fill(x + s * 12, y + 1, b + 1, x + s * 12, y + 6, b + 1, B); fill(x + s * 11, y + 6, b + 1, x + s * 11, y + 8, b + 1, B); put(x + s * 12, y + 7, b + 1, ID.wall)   // arms that hold it up
      fill(x + s * (hx - 1), y + 3, b + 1, x + s * (hx - 1), y + 6, b + 1, ID.red); put(x + s * (hx - 1), y + 5, b + 1, F)   // banners
    }
    for (const b of [z - 9, z - 5, z - 1]) { put(x, y + 7, b, ID.fence); put(x, y + 6, b, M); for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + i, y + 6, b + k, ID.fence) }
    fill(x - 3, y + 1, hz0 + 1, x + 3, y + 1, hz0 + 4, N); fill(x - 3, y + 1, hz0 + 4, x + 3, y + 1, hz0 + 4, B)
    ;['..QFFFQ..', '..QMMMQ..', '.QQMFMQQ.', '.QMMMMMQ.', 'QQQQQQQQQ'].forEach((row, r) => [...row].forEach((c, k) => { if (c !== '.' && r < 4) put(x + k - 4, y + 7 - r, hz0, { Q, M, F }[c]) }))   // behind the throne: a crown of fire in the wall
    for (const s of [-1, 1]) fill(x + s, y + 2, hz0 + 1, x + s, y + 3, hz0 + 1, Q); put(x, y + 2, hz0 + 1, Q); put(x, y + 3, hz0 + 1, Q); put(x, y + 4, hz0 + 1, F)
    fill(x - 1, y, hz0 + 5, x + 1, y, hz1, ID.soulsand); for (const s of [-1, 1]) fill(x + s * 2, y, hz0 + 5, x + s * 2, y, hz1, ID.red)
    put(x - 3, y + 2, hz0 + 1, ID.chest + 2); put(x + 3, y + 2, hz0 + 1, ID.chest + 2); put(x - hx + 1, y + 1, hz0 + 1, ID.chest + 2); put(x + hx - 1, y + 1, hz0 + 1, ID.chest + 2)
    // its door, under a pointed arch with a window like a sun over it
    fill(x - 4, y + 1, hz1 + 1, x + 4, y + 8, hz1 + 1, (a, h) => { const s = abs(a - x), u = h - y; return s < 2 && u < 4 ? ID.air : s > 3 ? u < 8 ? B : F : u < 6 - s ? D : undefined })
    fill(x - 1, y + 1, hz1, x + 1, y + 3, hz1, ID.air); drum(x, hz1, y + 6, y + 6, 0, L); for (const [a, h] of [[-1, 6], [1, 6], [0, 7], [0, 5]]) put(x + a, y + h, hz1, M)
    // over the hall: teeth, a steep roof with ribs, and out of its middle the great tower with an eye on each side
    fill(x - hx - 1, y + 9, hz0 - 1, x + hx + 1, y + 10, hz1 + 1, (a, h, b) => { const rim = abs(a - x) === hx + 1 || b === hz0 - 1 || b === hz1 + 1; return h === y + 9 ? D : rim && (a + b) % 2 ? D : undefined })
    for (let n = 0; n < 8; n++) fill(x - 8 + n, y + 10 + n, hz0 + 1, x + 8 - n, y + 10 + n, hz1 - 1, (a, h, b) => abs(a - x) < 7 - n && b > hz0 + 1 && b < hz1 - 1 ? undefined : (b - hz0 - 1) % 5 === 0 ? N : R)
    for (const b of [hz0 + 1, hz1 - 1]) for (let n = 0; n < 6; n++) fill(x - 6 + n, y + 10 + n, b, x + 6 - n, y + 10 + n, b, (a, h) => abs(a - x) < 2 && n > 0 && n < 4 ? L : N)
    { const b = z - 6; tower(x, b, 4.2, 29, 15, false, y + 9); for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let u = -2; u <= 2; u++) for (let h = -2; h <= 2; h++) { const d = Math.hypot(u, h); if (d < 2.6) put(x + i * 4 + k * u, y + 24 + h, b + k * 4 + i * u, d < 0.5 ? ID.obsidian : d < 1.6 ? L : M) }
      for (const [i, k] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { drum(x + i * 6, b + k * 5, y + 9, y + 18, 1.2, N); drum(x + i * 6, b + k * 5, y + 19, y + 23, h => 1.5 * (1 - (h - y - 19) / 6), R); put(x + i * 6, y + 24, b + k * 5, F); for (let n = 0; n < 3; n++) put(x + i * (5 - (n > 1)), y + 15 + n * 2, b + k * (4 - (n > 0)), B) } }
    // fire falls from the roof into two basins
    for (const s of [-1, 1]) { const a = x + s * 13, b = z - 4; fill(a - 1, y + 1, b - 2, a + 1, y + 1, b + 2, (i, _, k) => i === a && abs(k - b) < 2 ? ID.lava : B); fill(x + s * 11, y + 9, b, a, y + 9, b, D); put(a, y + 8, b, ID.lava); fill(a, y + 2, b, a, y + 7, b, ID.lavafalls); put(a, y + 9, b - 1, D); put(a, y + 9, b + 1, D) }
    // the yard: a way with fires beside it, two cages of fire, ribs of something large
    fill(x - 2, y, hz1 + 1, x + 2, y, z1, (a, _, b) => abs(a - x) === 2 ? B : (a + b) % 2 ? D : N)
    for (const s of [-1, 1]) for (const b of [z + 7, z + 12]) { put(x + s * 3, y + 1, b, B); put(x + s * 3, y + 2, b, ID.campfire) }
    for (const s of [-1, 1]) { const a = x + s * 9, b = z + 10; fill(a - 2, y + 1, b - 2, a + 2, y + 1, b + 2, N); nest(a, y + 2, b, 'blaze'); for (const [i, k] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { fill(a + i, y + 2, b + k, a + i, y + 5, b + k, B); put(a + i, y + 6, b + k, L) } for (let n = -1; n < 2; n++) for (const e of [-2, 2]) { put(a + n, y + 5, b + e, ID.fence); put(a + e, y + 5, b + n, ID.fence) } }
    for (const s of [-1, 1]) for (const b of [z - 13, z - 10, z - 7]) { fill(x + s * 14, y + 1, b, x + s * 14, y + 3, b, Q); put(x + s * 13, y + 4, b, Q) }
    nest(x, y + 1, z - 2, 'witherskeleton')
    // rock grown up around its walls, a road of ash from the gate, burnt trees beside it
    heaps(x, z, 20, 20, 17, 13, (a, h, b, last) => last && hash(a, 62, b) < 0.06 ? M : hash(a, h, b) < 0.55 ? B : hash(a, h, b) < 0.75 ? D : R, (a, b) => abs(a - x - 3 * sin((b - z1) / 6)) < 5 && b > z)
    for (let b = z1 + 5; b < z1 + 34; b++) for (let i = -2; i <= 2; i++) { const a = round(x + 3 * sin((b - z1) / 6)) + i, h = top(a, b); if (h > SEA + 1) put(a, h, b, hash(a, 64, b) < 0.4 ? B : ID.soulsand); if (abs(i) === 2 && b % 9 === 0) { put(a, h + 1, b, B); put(a, h + 2, b, ID.campfire) } }
    for (let n = 0; n < 22; n++) { const t = n * 2.4, r = 27 + 15 * hash(n, 65, 1), a = round(x + Math.cos(t) * r), b = round(z + sin(t) * r), g = top(a, b), high = 3 + floor(4 * hash(n, 66, 1)); if (g <= SEA + 1 || get(a, g + 1, b) !== ID.air || abs(a - x) < 7 && b > z) continue; fill(a, g + 1, b, a, g + high, b, ID.log); put(a + (n % 2 ? 1 : -1), g + high - 1, b, ID.logx); put(a, g + high, b + (n % 3 ? 1 : -1), ID.logz) }
    // lava runs down the mountain on two sides
    for (const [way, side] of [[-0.9, 1], [2.2, -1]]) for (let d = CRATER.r - 1; d < 46; d++) for (let w = -1; w <= 1; w++) {
      const turn = way + side * sin(d / 7) * 0.18, a = round(CRATER.x + Math.cos(turn) * d - sin(turn) * w), b = round(CRATER.z + sin(turn) * d + Math.cos(turn) * w), h = top(a, b)
      if (h > SEA + 1 && h < CRATER.y + 4) put(a, h, b, ID.magma)
    }
  }

  // ---- Alabasta: the palace, and under it what it was built for
  palace({ put, fill, room, nest, drum, ID })
  { // dunes the wind has blown against its terrace, a paved way half under sand, a pool with palms, and what is left of an older town
    const { x, z } = ISLES.dunes.flat[0], S = ID.sandstone
    heaps(x, z - 1, 22, 18, 18, 7, () => ID.sand, (a, b) => abs(a - x) < 8 && b > z || abs(b - z) < 4)
    for (let n = 0; n <= 1; n += 0.012) for (let i = -2; i <= 2; i++) { const a = round(x + 36 * n ** 1.6), b = round(z + 23 + 12 * n) + i, h = top(a, b); if (hash(a, 67, b) < 0.72) put(a, h, b, hash(a, 68, b) < 0.15 ? ID.orange : S) }
    const palm = (a, b) => { const g = top(a, b), high = 5 + floor(hash(a, 69, b) * 3); if (get(a, g + 1, b) !== ID.air || g <= SEA) return; fill(a, g + 1, b, a, g + high, b, ID.log); put(a, g + high + 1, b, ID.leaves); for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let q = 1; q < 4; q++) put(a + i * q, g + high + (q < 3 ? 1 : 0), b + k * q, ID.leaves) }
    for (const [cx, cz, r] of [[x - 30, z + 25, 5], [x - 32, z - 20, 4]]) { let low = 99; for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) low = min(low, top(cx + i, cz + k))
      if (low <= SEA) continue
      for (let i = -r - 3; i <= r + 3; i++) for (let k = -r - 3; k <= r + 3; k++) { const e = hypot(i, k) - r + 2 * (noise((cx + i) / 3, 70, (cz + k) / 3) - 0.5), a = cx + i, b = cz + k, g = top(a, b); if (e < 0) fill(a, low - 1, b, a, max(g, low) + 7, b, (_, h) => h <= low ? ID.water : ID.air); else if (e < 2.6 && get(a, g + 1, b) === ID.air) put(a, g, b, ID.grass) }
      for (let n = 0; n < 6; n++) palm(round(cx + Math.cos(n * 1.05) * (r + 2)), round(cz + sin(n * 1.05) * (r + 2))) }
    for (let n = 0; n < 16; n++) { const t = n * 2.4 + 0.5, r = 32 + 9 * hash(n, 71, 1), a = round(x + Math.cos(t) * r), b = round(z + sin(t) * r), g = top(a, b), high = 1 + floor(5 * hash(n, 72, 1)); if (g <= SEA || get(a, g + 1, b) !== ID.air || abs(a - x) < 8 && b > z) continue; fill(a, g + 1, b, a, g + high, b, S); if (n % 3 === 0) fill(a + 1, g + 1, b, a + 3, g + 1 + (n % 2), b, S) }
  }
  for (const [x, z] of [[322, 250], [334, 236], [348, 276]]) { const g = top(x, z); for (let h = 1; h < 5; h++) fill(x - 5 + h, g + h, z - 5 + h, x + 5 - h, g + h, z + 5 - h, ID.sandstone); for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) root(x + i, g, z + k, ID.sandstone) }   // rocks with steps around the place of Shukaku: up there the wave of sand does not reach us
  {
    const { x, z, y } = ISLES.dunes.flat[0], S = ID.sandstone, G = ID.fakegoldblock, O = ID.orange, B = ID.blue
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

  // ---- the Elf Forest: a castle around the greatest of its trees
  elfcastle({ get, put, fill, room, nest, drum, hash, ID })
  {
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
    {   // where the dragon of the ice lives: a frozen lake in the middle of the island, inside a ring of leaning ice
      const { x, z, y } = ISLES.frost.flat[4]
      for (let i = -20; i <= 20; i++) for (let k = -20; k <= 20; k++) { const far = hypot(i, k), rip = abs(noise((x + i) / 7, (z + k) / 7) - 0.5) < 0.035; if (far < 20) { fill(x + i, y + 1, z + k, x + i, y + 14, z + k, ID.air); put(x + i, y, z + k, far > 16.5 + hash(i, 5, k) * 2 ? ID.snow : rip ? ID.snow : ID.packedice) } }
      for (let n = 0; n < 13; n++) {
        const t = n / 13 * 6.283 + 0.2 * hash(n, 1, 9), high = 7 + floor(hash(n, 2, 9) * 9), wide = 1.6 + hash(n, 3, 9) * 1.3
        for (let h = -1; h <= high; h++) { const r = wide * (1 - h / (high + 1)), a = x + cos(t) * (19 + h * 0.28), b = z + sin(t) * (19 + h * 0.28); for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (hypot(i, k) <= r) put(round(a) + i, y + h, round(b) + k, hash(round(a) + i, h, round(b) + k) < 0.22 ? ID.snow : ID.packedice) }
      }
    }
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
  const deeps = (n, salt, r, apart) => { const out = []; for (let i = 0; i < 4000 && out.length < n; i++) { const x = 14 + floor(hash(i, salt, 1) * 484), z = 14 + floor(hash(i, salt, 2) * 484); if ([[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => !corner(x + a, z + b) && top(x + a, z + b) < SEA - 6) && taken.every(([a, b, d]) => hypot(a - x, b - z) > max(d, apart))) { out.push([x, z, i % 2]); taken.push([x, z, apart]) } } return out }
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
  const hamlet = (cx, cz, y, looks, homes, lamp) => {   // looks: what it is built from, or a list of that: one house after the other
    const all = [looks].flat(), of = all[0]
    homes.forEach(([i, k, way, w = 3, d = 2, more = 0], n) => { cottage(cx + i, cz + k, y, w, d, way, all[n % all.length], HOMES[n % HOMES.length], more); let b = cz + k + way * 4; for (; abs(b - cz) > 3; b += Math.sign(cz - b)) fill(cx + i, y, b, cx + i + 1, y, b, ID.gravel); for (let a = cx + i; a !== cx; a += Math.sign(cx - a)) fill(a, y, b, a, y, b + 1, ID.gravel) })
    fill(cx - 2, y - 2, cz - 2, cx + 2, y + 1, cz + 2, (a, h, b) => max(abs(a - cx), abs(b - cz)) < 2 ? h > y ? ID.air : h > y - 2 ? ID.water : of.base : of.base)
    for (const [i, k] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) fill(cx + i, y + 2, cz + k, cx + i, y + 3, cz + k, of.post)
    fill(cx - 2, y + 4, cz - 2, cx + 2, y + 4, cz + 2, of.roof); put(cx, y + 4, cz, lamp)
    for (const [i, k] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { put(cx + i, y + 1, cz + k, ID.fence); put(cx + i, y + 2, cz + k, ID.fence); put(cx + i, y + 3, cz + k, ID.lantern) }
  }
  const field = (fx, fz, y, w, d, crops) => fill(fx - w, y, fz - d, fx + w, y + 1, fz + d, (a, h, b) => { const rim = abs(a - fx) === w || abs(b - fz) === d; return rim ? h > y ? a === fx && b === fz - d ? ID.gate : ID.fence : ID.log : b === fz ? h > y ? ID.air : ID.water : h > y ? crops[floor((a - fx + w - 1) / 2) % crops.length] + floor(hash(a, 3, b) * 4) : ID.farmland })
  {
    const [p, f] = [ISLES.petal.flat[0], ISLES.frost.flat[3]]
    leafVillage({ get, put, top, hash, ID })
    // level sand where Gaara waits, its rim running out into the dunes
    { const [a, , b] = LAIRS.find(l => l.name === 'shukaku').at, soft = [ID.sand, ID.sandstone, ID.grass, ID.dirt, ID.gravel]; for (let k = -16; k <= 16; k++) for (let i = -16; i <= 16; i++) { let h = 44; while (h > 20 && [ID.air, ID.weed, ID.deadbush, ID.cactus, ID.sugarcane].includes(get(a + i, h, b + k))) h--; const far = max(0, floor(Math.hypot(i, k) - 10)), to = min(max(h, 28 - far), 28 + far); if (to === h || !soft.includes(get(a + i, h, b + k))) continue; for (let u = to + 1; u <= h + 3; u++) put(a + i, u, b + k, ID.air); for (let u = min(h, to); u <= to; u++) put(a + i, u, b + k, ID.sand) } }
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
    skullisle({ get, put, fill, drum, top, hash, ID })
  }

  // ---- Onigashima: a dark rock in the air, a skull with two horns on it. The spiral of cloud around it is no blocks: see halo in game/world.js
  const world = { get, put, fill }
  {
    const { x, z, y, r: R } = ONI, turn = Math.PI * 2, { cos } = Math
    // it is built on a sheet of its own, looking north, and turned into the world at the end
    const SIDE = 99, TALL = y + 50, drawn = new Uint16Array(SIDE * SIDE * TALL), cell = (a, h, b) => { const i = a - x + 49, k = b - z + 49; return i < 0 || k < 0 || h < 0 || i >= SIDE || k >= SIDE || h >= TALL ? null : (i + k * SIDE) * TALL + h }
    const get = (a, h, b) => { const c = cell(a, h, b); return c !== null && drawn[c] ? drawn[c] - 1 : ID.air }, put = (a, h, b, id) => { const c = cell(a, h, b); if (c !== null) drawn[c] = id + 1 }
    const fill = (x0, y0, z0, x1, y1, z1, id) => { for (let h = y0; h <= y1; h++) for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { const is = typeof id === 'function' ? id(a, h, b) : id; if (is !== undefined) put(a, h, b, is) } }
    /** Soft noise, 0..1: s wide. */
    const soft = (a, b, s, n) => { const i = floor(a / s), k = floor(b / s), u = a / s - i, w = b / s - k, m = (p, q, t) => p + (q - p) * t * t * (3 - 2 * t); return m(m(hash(i, n, k), hash(i + 1, n, k), u), m(hash(i, n, k + 1), hash(i + 1, n, k + 1), u), w) }
    /** The rock lies in layers, and fire shows in its cracks. */
    const rock = (a, h, b) => { const wave = h + soft(a, b, 7, 61) * 5, crack = abs(soft(a + h * 0.7, b - h * 0.5, 5, 63) - 0.5); return h < y - 1 && crack < 0.018 ? ID.magma : wave % 5 < 1.3 ? ID.deepslate : wave % 5 < 2 ? ID.cobbleddeepslate : ID.basalt }
    const deep = 20, wide = d => R * (1 - 0.86 * (max(0, d) / deep) ** 1.35)   // it narrows to a point below
    /** A thorn of stone from a, h, b: r thick, n long, up or down, leaning outward. */
    const thorn = (a, h, b, r, n, up, lean = 0) => { const out = Math.atan2(b - z, a - x); for (let j = 0; j <= n && h + j * up < 79; j++) { const t = j / n, w = r * (1 - t) ** 0.8 + 0.35, p = a + cos(out) * lean * t * t, q = b + sin(out) * lean * t * t; for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (hypot(round(p) + i - p, round(q) + k - q) < w) put(round(p) + i, h + j * up, round(q) + k, rock(round(p) + i, h + j * up, round(q) + k)) } }
    for (let i = -R - 2; i <= R + 2; i++) for (let k = -R - 2; k <= R + 2; k++) for (let d = 0; d <= deep; d++) if (hypot(i, k) + (soft(x + i + d, z + k - d, 4, 65) - 0.5) * 5 < wide(d)) put(x + i, y - d, z + k, rock(x + i, y - d, z + k))
    for (let n = 0; n < 52; n++) { const w = n * 2.4, far = 1 + (R - 5) * Math.sqrt(n / 52), a = round(x + cos(w) * far), b = round(z + sin(w) * far); let h = y - deep; while (h < y - 2 && get(a, h, b) === ID.air) h++; thorn(a, h, b, 0.8 + hash(n, 66, 1) * 1.5, 2 + floor(hash(n, 67, 1) * 4), -1) }
    // the rim: a wall of broken rock all around, open before the gate. Inside it the ground is cracked, and glows in the cracks
    for (let i = -R - 2; i <= R + 2; i++) for (let k = -R - 2; k <= R + 2; k++) {
      const a = x + i, b = z + k, far = hypot(i, k), up = get(a, y, b) !== ID.air
      if (!up) continue
      if (far < R - 4) { if (abs(soft(a, b, 7, 76) - 0.5) < 0.016 && abs(i) > 5) put(a, y, b, ID.magma); continue }
      if (abs(i) < 9 && k < 0) continue
      const n = floor((soft(a, b, 5, 77) * 9 + hash(a, 78, b) * 1.6 - 1) * min(1, (far - R + 5) / 3)); for (let h = 1; h <= n; h++) put(a, y + h, b, rock(a, y + h, b))
    }
    for (let n = 0; n < 38; n++) { const w = n / 38 * turn + hash(n, 68, 1) * 0.12, far = R - 1.5 - hash(n, 69, 1) * 1.5, a = round(x + cos(w) * far), b = round(z + sin(w) * far); if (abs(a - x) < 13 && b < z) continue; thorn(a, y, b, 1.2 + hash(n, 70, 1) * 1.3, 6 + floor(hash(n, 71, 1) * 8), 1, 2) }
    for (const [w, far, h, r] of [[0.5, 33, 6, 2.4], [1.25, 32, -5, 1.8], [2.2, 33, 3, 2.2], [-0.35, 32, -2, 1.6], [-0.85, 33, 8, 2.2], [1.9, 14, -17, 1.4], [-1.1, 17, -18, 1.6], [3, 20, -14, 1.5]]) {   // pieces that broke off float beside it
      const a = round(x + cos(w) * far * R / 30), b = round(z + sin(w) * far * R / 30); for (let i = -3; i <= 3; i++) for (let j = -4; j <= 1; j++) for (let k = -3; k <= 3; k++) if (hypot(i, j < 0 ? j * 0.6 : j * 1.6, k) + hash(a + i, h + j, b + k) * 0.5 < r) put(a + i, y - 4 + h + j, b + k, rock(a + i, y + j, b + k))
    }

    // the skull. Its measures are for one W times narrower and V times lower
    const c = z + 10, high = 32, W = 1.42, V = 1.35, TOP = 31, UP = 13, crack = (a, h, b) => abs(soft(a * 1.3, h * 1.3 + b, 6, 74) - 0.5) < 0.013, norm = (p, q, r, n) => (abs(p) ** n + abs(q) ** n + abs(r) ** n) ** (1 / n)
    const bone = (a, h, b) => { const v = soft(a + b, h * 2, 5, 73) + (h - y < 5 ? 0.14 : 0); return crack(a, h, b) ? ID.basalt : v > 0.7 ? ID.stone : ID.quartzblock }
    // below 1 inside: the round of the head, which goes straight down behind, the cheeks, and the upper jaw before them
    const head = (i, h, k) => norm(i / 15.6, (max(h, 12) - 12) / 12.2, (k - 1) / 14.6, 2.5) * (k < 0 && h < 11 ? 1 + (11 - h) * 0.03 : 1), cheek = (i, h, k) => hypot(i / 13.4, (h - 8.5) / 4.6, (k + 3) / 12), jaw = (i, h, k) => max(abs(i) / 9.6, abs(h - 5.5) / 2.6, hypot(i / 12, (k + 3) / 13))
    const out = (i, h, k) => h < 1 ? 9 : min(head(i / W, h / V, k / W), cheek(i / W, h / V, k / W), jaw(i / W, h / V, k / W)), hollow = (i, h, k) => h > 0 && h < 29 && hypot(i / 12.6 / W, max(0, h / V - 8) / 14, (k / W - 1) / 11.6) < 1
    const front = (i, h) => { for (let k = -26; k < 0; k++) if (out(i, h, k) <= 1) return k; return 0 }   // where its face begins
    const eyeAt = (s, h) => hypot((s - 6.4) / 3.7, (h - 13.4 - (s - 6.4) * 0.28) / 3.1)
    for (let i = -25; i <= 25; i++) for (let h = 1; h <= high; h++) { const s = abs(i) / W, v = h / V, at = front(i, h), eye = eyeAt(s, v), nose = v > 7 && v < 13 && s <= (13 - v) * 0.62 && (s > 0 || v > 9), mouth = s < 9 && v < 5; for (let k = -26; k <= 26; k++) {
      if (out(i, h, k) > 1 && !hollow(i, h, k)) continue
      const deep = k - at, pit = k < -2 && (eye < 1 ? deep < 2 + (eye < 0.6) : nose && deep < 3), glow = k < -2 && eye < 1.05 && deep < 5
      put(x + i, y + h, c + k, pit || hollow(i, h, k) || mouth && k < -5 ? ID.air : glow ? eye > 0.78 ? ID.magma : ID.glowstone : nose && k < -2 && deep < 5 ? ID.black : eye < 1.28 && k < -2 ? ID.stone : bone(x + i, y + h, c + k))
    } }
    for (const s of [-1, 1]) {
      for (let i = 1; i < 17; i++) { const h = 22 + (i > 4 ? 1 : 0) + (i > 8 ? 1 : 0) - (i > 14 ? 1 : 0), k = front(i, h); for (let j = -1; j < 2; j++) put(x + s * i, y + h, c + k + j, ID.quartzblock); put(x + s * i, y + h - 1, c + k - 1, ID.stone) }   // brows, low in the middle: it is angry
      for (let h = 1; h < 7; h++) for (const i of [13, 14]) for (let k = front(13, 7); k < -8; k++) if (hypot(i / 12 / W, (k / W + 3) / 13) < 1) put(x + s * i, y + h, c + k, bone(x + i, y + h, c + k))   // the jaw stands left and right of the way in
      fill(x + s * 16 - 4, y - 1, c - 23, x + s * 16 + 4, y, c - 17, (a, h, b) => out(a - x, 1, b - c) > 1 ? ID.basalt : undefined); fill(x + s * 16 - 3, y, c - 22, x + s * 16 + 3, y, c - 18, (a, _, b) => hypot((a - x - s * 16) / 3.4, (b - c + 20) / 2.4) < 1 ? ID.lava : undefined)   // lava lights the face from below
    }
    for (let i = -12; i <= 12; i++) { const b = c + front(i, 8) - 1, s = abs(i), gap = s % 3 === 2; put(x + i, y + 9, b, ID.quartzblock); put(x + i, y + 8, b, ID.stone); if (!gap) { fill(x + i, s < 2 || s > 5 ? y + 6 : y + 7, b, x + i, y + 7, b, ID.quartzblock); if (s > 8) put(x + i, y + 5, b, ID.quartzblock) } if (s > 7 && !gap) fill(x + i, y + 1, b, x + i, y + (s > 8 ? 2 : 1), b, ID.quartzblock) }   // teeth
    for (const s of [-1, 1]) for (let n = 0; n <= 170; n++) {   // the horns: out, up, and in again at the tip, with ribs
      const t = n / 170, u = 1 - t, way = (p, q, r, o) => u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * o, a = round(x + s * way(17, 43, 43, 31)), h = way(21, 13, 36, 45), w = 5.4 * u ** 0.7 + 0.35, rib = n % 17 < 4 && t > 0.12 && t < 0.86
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) for (let k = -6; k <= 6; k++) { const p = a + i, q = round(h) + j, b = c + 1 + k; if (hypot(i, j, k) > w + (rib ? 0.5 : 0) || q > 46 || head((p - x) / W, q / V, (k + 1) / W) < 0.9) continue; if (rib) put(p, y + q, b, ID.stonebricks); else if (get(p, y + q, b) !== ID.stonebricks) put(p, y + q, b, bone(p, y + q + 9, b)) }
    }
    /** A gate with a curved roof: b: where, h: its foot, w: half as wide. */
    const gate = (b, h, w, up, C) => { for (const s of [-w, w]) { fill(x + s, h, b, x + s, h + up, b + 1, C); fill(x + s, h, b, x + s, h, b + 1, ID.black) } fill(x - w - 1, h + up - 2, b, x + w + 1, h + up - 2, b, C); put(x, h + up - 1, b, ID.fakegoldblock); for (const q of [-1, 0, 1]) { fill(x - w - 1, h + up, b + q, x + w + 1, h + up, b + q, C); fill(x - w - 2, h + up + 1, b + q, x + w + 2, h + up + 1, b + q, ID.black); for (const s of [-1, 1]) put(x + s * (w + 3), h + up + 2, b + q, ID.black) } fill(x - w + 1, h + up + 2, b, x + w - 1, h + up + 2, b, ID.black) }
    const lamp = (a, h, b) => { put(a, h, b, ID.stonebricks); put(a, h + 1, b, ID.fence); put(a, h + 2, b, ID.lantern) }

    // before it: the court where King waits, with the way from the gate to the mouth
    fill(x - 14, y + 1, z - 33, x + 14, y + 12, z - 6, (a, h, b) => hypot((a - x) / 13.5, (b - z + 19) / 13) < 1 && out(a - x, h - y, b - c) > 1.02 && get(a, h, b) !== ID.quartzblock ? ID.air : undefined)
    fill(x - 14, y, z - 33, x + 14, y, z - 6, (a, _, b) => { const far = hypot(a - x, b - z + 20), i = abs(a - x); return get(a, y, b) === ID.lava ? undefined : far < 12.5 ? far > 11.4 ? ID.black : far < 2.5 || far > 6 && far < 7.2 ? ID.red : hash(a, 75, b) < 0.2 ? ID.mossycobblestone : ID.stonebricks : i < 5 ? i === 4 ? ID.black : (b + (a > x)) % 3 ? ID.stonebricks : ID.cobbleddeepslate : undefined })
    gate(z - 33, y + 1, 7, 7, ID.red)
    for (const [i, k] of [[11, -28], [13, -20], [9, -11]]) for (const s of [-1, 1]) lamp(x + s * i, y + 1, z + k)
    for (const s of [-1, 1]) for (const k of [-24, -16]) { fill(x + s * 13, y + 1, z + k, x + s * 13, y + 7, z + k, ID.fence); fill(x + s * 13, y + 3, z + k + 1, x + s * 13, y + 7, z + k + 2, (a, h) => h === y + 5 ? ID.fakegoldblock : ID.red) }   // banners
    put(x - 10, y + 1, z - 25, ID.chest + 2)

    // three floors, each of them one great hall. The one with the mouth for a door is a dance floor: a stage at its far end, drums and a wall of light behind it
    fill(x - 18, y, c - 17, x + 18, y, c + 19, (a, _, b) => { const far = hypot((a - x) / 17.9, (b - c - 1.4) / 16.5); return far < 1 ? far > 0.93 ? ID.fakegoldblock : (a - x) % 4 === 0 && (b - c) % 4 === 0 ? ID.neonpink : abs(a - x) < 2 ? ID.fakegoldblock : (floor((a - x) / 2) + floor((b - c) / 2)) % 2 ? ID.blue : ID.purple : undefined }); fill(x - 1, y, c - 22, x + 1, y, c - 14, ID.red)
    for (const s of [-1, 1]) { for (const k of [-8, 0]) { fill(x + s * 13, y + 1, c + k, x + s * 13, y + UP - 1, c + k, ID.red); put(x + s * 13, y + 1, c + k, ID.fakegoldblock); for (const h of [6, 10]) put(x + s * 13, y + h, c + k, ID.glowstone) } put(x + s * 15, y + 1, c + 3, ID.chest + 3) }
    // the floor above it lies on beams, with lamps between them
    for (let a = x - 18; a <= x + 18; a++) for (let b = c - 17; b <= c + 19; b++) { const i = a - x, k = b - c; if (!hollow(i, UP - 1, k)) continue
      put(a, y + UP - 1, b, i % 6 === 0 && k < 11 ? ID.netherbricks : i % 6 === 3 && k % 5 === 0 && k < 11 ? ID.glowstone : get(a, y + UP - 1, b)); put(a, y + UP, b, abs(i) < 2 ? ID.red : abs(i) % 5 === 0 && (k + 20) % 5 === 0 ? ID.glowstone : (floor(i / 2) + floor(k / 2)) % 2 ? ID.brown : ID.pink) }
    // behind the stage a wall across the hall; beside it one gets to the stairs
    for (let a = x - 16; a <= x + 16; a++) for (let h = 1; h < UP; h++) { const i = abs(a - x); if (hollow(a - x, h, 11)) put(a, y + h, c + 11, (a - x === -11 || a - x === -10) && h < 4 ? ID.air : i % 6 === 5 ? ID.red : h > 2 && h < 9 && i < 5 ? (i * i + h * 3) % 5 < 2 ? ID.magma : ID.glowstone : h === 9 && i < 5 ? ID.fakegoldblock : ID.black) }
    fill(x - 8, y + 1, c + 8, x + 8, y + 1, c + 10, (a, _, b) => b === c + 8 ? ID.fakegoldblock : (a - x) % 6 === 0 ? ID.neon : ID.planks)
    for (const s of [-1, 1]) fill(x + s * 7, y + 2, c + 9, x + s * 8, y + 5, c + 10, (a, h) => (h - y) % 2 ? ID.black : ID.wool)
    // the feast hall: long tables with cakes along both sides, sticks of sugar that carry the roof, a throne of sweets at the far end
    const F = y + UP
    for (const s of [-1, 1]) {
      for (const k of [-9, 5]) fill(x + s * 13, F + 1, c + k, x + s * 13, F + 11, c + k, (a, h) => hollow(a - x, h - y, k) || h < F + 3 ? h === F + 6 ? ID.glowstone : (h - F) % 4 < 2 ? ID.pink : ID.wool : undefined)
      for (let k = -5; k <= 2; k++) { put(x + s * 14, F + 1, c + k, ID.planks); if (k % 3 === 0) { put(x + s * 14, F + 2, c + k, k ? ID.pink : ID.wool); put(x + s * 14, F + 3, c + k, ID.redcap) } } put(x + s * 11, F + 1, c + 9, ID.chest + 3)
      for (const k of [-3, 1]) fill(x + s * 9, F + 14, c + k, x + s * 9, F + 14, c + k, ID.glowstone)
    }
    fill(x - 3, F + 1, c + 9, x + 3, F + 1, c + 10, ID.quartzblock); fill(x - 2, F + 2, c + 10, x + 2, F + 6, c + 10, (a, h) => h === F + 6 ? ID.fakegoldblock : abs(a - x) === 2 ? ID.red : ID.pink); fill(x - 1, F + 2, c + 9, x + 1, F + 2, c + 9, ID.red)
    // the ways up and down are laid when all of it has been turned: see ramp. Gold on the floor leads to them, from the middle of each hall
    for (const [h, k, i0, i1, k1] of [[y, 6, 2, 15, 10], [F, 11, 6, 15, 11]]) { const s = h === y ? -1 : 1; for (let i = i0; i <= i1; i++) put(x + s * i, h, c + k, i % 3 ? ID.fakegoldblock : ID.glowstone); for (let b = k; b <= k1; b++) for (const i of [13, 15]) put(x + s * i, h, c + b, ID.fakegoldblock) }
    fill(x - 17, y + 6, c + 10, x - 8, y + 7, c + 10, (a, h) => h === y + 7 ? ID.fakegoldblock : (a - x) % 3 ? ID.red : ID.glowstone); fill(x - 8, y + 1, c + 10, x - 8, y + 6, c + 10, ID.red)   // the gate to the first

    // the roof: a flat place on the top of the head, under the open sky, for the king
    for (let i = -24; i <= 24; i++) for (let k = -24; k <= 24; k++) {
      const a = x + i, b = c + k, far = hypot(i, k - 1.2)
      if (far < 18) { for (let h = TOP + 1; h < 49; h++) if (get(a, y + h, b) !== ID.stonebricks || far < 16) put(a, y + h, b, ID.air); { put(a, y + TOP, b, far > 16.6 ? ID.stone : far > 15.2 ? ID.black : far < 2 || far > 6 && far < 7 ? ID.purple : crack(a, y, b) ? ID.magma : ID.stonebricks); if (out(i, TOP - 1, k) > 1) put(a, y + TOP - 1, b, bone(a, y + TOP - 1, b)); if (far > 17 && out(i, TOP - 2, k) > 1) put(a, y + TOP - 2, b, ID.quartzblock) }; if (far > 16.9 && (i + k & 1) === 0) put(a, y + TOP + 1, b, ID.quartzblock) }
    }
    { const T = y + TOP; for (const i of [-5, -12]) for (const k of [8, 15]) fill(x + i, T + 1, c + k, x + i, T + 5, c + k, ID.red); fill(x - 11, T + 1, c + 15, x - 5, T + 1, c + 15, ID.red); fill(x - 11, T + 1, c + 8, x - 6, T + 1, c + 8, ID.red); fill(x - 13, T + 6, c + 7, x - 4, T + 6, c + 16, ID.black); fill(x - 12, T + 7, c + 8, x - 5, T + 7, c + 15, ID.black); fill(x - 10, T + 8, c + 11, x - 7, T + 8, c + 12, ID.fakegoldblock); put(x - 8, T + 6, c + 11, ID.glowstone)   // a roof over the end of the stairs
      for (const [i, k] of [[-12, -7], [12, -7], [0, -13], [-13, 7], [12, 8]]) lamp(x + i, T + 1, c + k); put(x + 8, T + 1, c + 12, ID.chest + 3) }

    // below the hall, in the rock: the store of bombs, enough to blow up the whole island. Two stairs lead down. They are duds: real ones would do it
    const m = z + 2, low = y - 10
    fill(x - 17, low, m - 17, x + 17, y - 3, m + 17, (a, h, b) => { const far = hypot(a - x, b - m), s = abs(a - x); return far >= 17 ? undefined : h > low ? far > 16 ? h % 3 ? ID.netherbricks : ID.black : ID.air : far > 15 ? ID.black : s < 2 ? ID.planks : hash(a, 91, b) < 0.3 ? ID.cobbleddeepslate : ID.stonebricks })
    for (const s of [-1, 1]) for (const k of [-10, -6, 5]) { fill(x + s * 5, low + 1, m + k, x + s * 7, low + 3, m + k, (a, h) => h === low + 2 ? ID.fence : ID.log); for (const i of [5, 7]) put(x + s * i, low + 4, m + k, i === 5 ? ID.fakeironblock : ID.lantern) }   // racks
    fill(x - 15, low + 1, m - 15, x + 15, low + 6, m + 15, (a, h, b) => {   // stacks along the walls and in rows, with aisles between them
      const i = a - x, k = b - m, far = hypot(i, k), s = abs(i), n = far > 12.4 ? 4 + floor(hash(floor(i / 2), 92, floor(k / 2)) * 3) : (s === 3 || s === 4 || s === 9) && abs(k) > 2 && abs(k) < 11 && (k + 40) % 5 < 3 ? 1 + floor(hash(i, 93, k) * 4) : 0
      return far >= 15.9 || s < 2 || s > 8 && s < 14 && k < -1 || abs(k) < 2 && far < 12.4 || h - low > n || get(a, h, b) !== ID.air ? undefined : (h - low) === n && hash(a, 94, b) < 0.12 ? ID.planks : ID.faketnt })
    for (const s of [-1, 1]) { fill(x + s * 8, low + 1, m + 1, x + s * 8, y - 3, m + 1, ID.red); put(x + s * 8, low + 4, m + 1, ID.glowstone); fill(x + s * 7, low + 1, m + 9, x + s * 7, y - 3, m + 9, ID.red); put(x + s * 7, low + 4, m + 9, ID.glowstone) }
    for (const [i, k] of [[0, 0], [-5, -5], [5, -5], [-4, 6], [4, 6]]) put(x + i, y - 3, m + k, ID.glowstone)
    put(x, low + 1, m + 14, ID.chest); put(x + 1, low + 1, m + 14, ID.chest)
    for (const s of [-1, 1]) for (let n = 1; n < 6; n++) put(x + s * 9, y + 1, c - n, ID.fence)

    for (const w of [-2.5, -0.6, 0.15, 0.9, 2.3, 2.8]) { const a = round(x + cos(w) * (R - 4)), b = round(z + sin(w) * (R - 4)), n = 3 + floor(hash(a, 72, b) * 4); let h = y - 2; while (h > y - 14 && get(a, h, b) !== ID.air) h--; for (let j = 0; j < n; j++) put(a, h - j, b, ID.fence); put(a, h - n, b, ID.glowstone) }   // lamps on chains
    // the way up: pieces of rock that float around it, each a step higher than the last, from the sea to the gate
    for (let i = -43; i <= 43; i++) for (let k = -43; k <= 43; k++) {
      const far = hypot(i, k), n = max(0, floor(Math.atan2(-i, -k) * 39 / 2)); if (i > 3 || k > 14 || far > 41.2 || far < (n < 2 ? 34 : 37 + soft(x + i, z + k, 3, 81)) || n > y - SEA - 1) continue
      const h = y - n; for (let j = 1; j < 6; j++) put(x + i, h + j, z + k, ID.air); put(x + i, h, z + k, hash(i, 82, k) < 0.3 ? ID.stonebricks : rock(x + i, h, z + k)); put(x + i, h - 1, z + k, rock(x + i, h - 1, z + k)); if (soft(x + i, z + k, 3, 83) > 0.5) put(x + i, h - 2, z + k, rock(x + i, h, z + k))
    }
    for (let n = 2; n < y - SEA; n += 4) { const w = (n + 0.5) * 2 / 39, a = round(x - sin(w) * 40.4), b = round(z - cos(w) * 40.4); put(a, y - n + 1, b, ID.fence); put(a, y - n + 2, b, ID.lantern) }

    // now it is turned to the first island, cell by cell. What is only one cell thick is carried over by itself, so that nothing falls through the grid
    const thin = new Set([ID.fence, ID.lantern, ID.chest + 2, ID.chest + 3]), S = Math.SQRT1_2
    for (let i = -48; i <= 48; i++) for (let k = -48; k <= 48; k++) { const c = cell(x + round((i - k) * S), 0, z + round((i + k) * S)); if (c !== null) for (let h = 0; h < TALL; h++) { const v = drawn[c + h]; if (v && !thin.has(v - 1)) world.put(x + i, h, z + k, v - 1) } }
    for (let a = 0; a < SIDE; a++) for (let b = 0; b < SIDE; b++) for (let h = 0; h < TALL; h++) { const v = drawn[(a + b * SIDE) * TALL + h] - 1; if (thin.has(v) || v === ID.glowstone || v === ID.fakegoldblock) { const [p, q] = onOni(a - 49, b - 49).map(round); world.put(p, h, q, v) } }
    // The stairs. Steps that are turned by an eighth become a heap of corners, so they are laid here, half a block at a time: one walks up without a jump. u: how far along, w: how far from its middle, base: the floor it starts from
    const ramp = (base, rise, where, half, deep) => { for (let i = -48; i <= 48; i++) for (let k = -48; k <= 48; k++) {
      const [u, w] = where((i - k) * S, (i + k) * S - 10), a = x + i, b = z + k; if (u < -3 || u > rise / 0.7 + 0.8 || w > half + 0.8 || w < -half) continue
      const up = min(rise, max(0, floor(u * 1.4) / 2)), full = base + floor(up)
      if (w > half) { if (u > 0 && floor(u) % 5 === 2 && world.get(a, full + 3, b) !== ID.air) world.put(a, full + 3, b, ID.glowstone); continue }   // lamps in the wall beside it
      if (u > 0) for (let h = full; h > full - deep && h > base; h--) world.put(a, h, b, ID.stonebricks)
      if (u < 0 && world.get(a, base, b) === ID.air) continue
      if (u <= 0 && world.get(a, base, b) === ID.quartzblock) world.put(a, base, b, ID.stonebricks)
      for (let h = full + 1; h < full + 5; h++) world.put(a, h, b, ID.air); if (up % 1) world.put(a, full + 1, b, ID.stoneslab)
    } }
    const doorway = (base, from, to) => { for (let i = -48; i <= 48; i++) for (let k = -48; k <= 48; k++) { const u = (i - k) * S, w = (i + k) * S - 10; if (u > from && u < to && w > 9.4 && w < 11.6) for (let h = 1; h < 6; h++) world.put(x + i, base + h, z + k, ID.air) } }
    doorway(y, -16.4, -8.8); doorway(y + UP, 11.8, 16.4)
    ramp(y, UP, (i, k) => [i + 13.4, k - 13], 1.9, 30); ramp(y + UP, TOP - UP, (i, k) => [14 - i, k - 13 + max(0, -4 - i) * 0.35], 1.9, 2)
    ramp(low, 10, (i, k) => [k + 14.3, abs(abs(i) - 11)], 1.6, 30)

    // houses, trees and the sword stand square
    for (const [i, k, floors] of [[-28, -13, 4], [28, -13, 4], [-19, -25, 2], [19, -25, 2]]) {
      const [p, q] = onOni(i, k).map(round), C = i < 0 ? ID.netherbricks : ID.black, { put, fill } = world, top = y + floors * 4
      fill(p - 4, y + 1, q - 4, p + 4, top + 6, q + 4, (a, h, b) => out((a - x - b + z) * S, h - y, (a - x + b - z) * S + z - c) > 1.06 && world.get(a, h, b) !== ID.stonebricks ? ID.air : undefined); fill(p - 4, y, q - 4, p + 4, y, q + 4, ID.stonebricks)
      for (let n = 0; n < floors; n++) {
        const w = n && n === floors - 1 ? 2 : 3, h = n * 4
        fill(p - w, y + h, q - w, p + w, y + h, q + w, ID.planks)
        fill(p - w, y + h + 1, q - w, p + w, y + h + 3, q + w, (i, j, k) => abs(i - p) === w && abs(k - q) === w ? ID.red : max(abs(i - p), abs(k - q)) === w ? j === y + h + 2 && (i + k) % 2 ? ID.glass : ID.wool : ID.air); put(p + 1, y + h + 1, q + 1, ID.glowstone)
        fill(p - w - 1, y + h + 4, q - w - 1, p + w + 1, y + h + 4, q + w + 1, (i, _, k) => abs(i - p) === w + 1 && abs(k - q) === w + 1 ? ID.fakegoldblock : C)
      }
      fill(p - 1, top + 1, q - 1, p + 1, top + 1, q + 1, C); put(p, top + 2, q, ID.fakegoldblock)
      for (let h = 1; h <= top - y - 3; h++) { put(p, y + h, q, ID.log); put(p, y + h, q - 1, ID.ladder + 2) } fill(p - 1, y + 1, q - 3, p - 1, y + 2, q - 3, ID.air); if (floors > 2) put(p + 1, top - 3, q + 1, ID.chest + 2)
    }
    for (const at of [[-20, -17], [20, -17], [-31, 0], [31, 0], [-12, -30], [12, -30]]) { const [a, b] = onOni(...at).map(round), { put } = world; for (let h = 1; h < 6; h++) put(a, y + h, b, ID.log); for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) for (let h = 4; h < 8; h++) if (hypot(i, (h - 5) * 1.5, k) + hash(a + i, h, b + k) * 0.9 < 3.2 && world.get(a + i, y + h, b + k) === ID.air) put(a + i, y + h, b + k, ID.cherry) }
    { const [a, b] = onOni(23, -17).map(round), { put, fill } = world; fill(a, y, b, a + 1, y + 12, b + 1, ID.fakeironblock); fill(a - 1, y + 13, b - 1, a + 2, y + 13, b + 2, ID.fakegoldblock); fill(a, y + 14, b, a + 1, y + 19, b + 1, (i, h, k) => (i + h + k) % 3 ? ID.black : ID.red); fill(a, y + 20, b, a + 1, y + 20, b + 1, ID.fakegoldblock) }   // a sword as tall as a house, driven into the rock
  }

  // ---- the ship of the straw hats, at anchor south of the first island, her bow to Onigashima. After her blueprints: a lion with a mane of petals before two crossed bones, the helm over the two quarters in the bow, a lawn in the middle, the bar and the kitchen behind it, a round tower with a striped dome on the stern
  {
    const { x, z } = SHIP, S = SEA, low = S - 4, put = lay, Q = ID.quartzblock, R = ID.red, P = ID.planks, W = ID.wool, G = ID.fakegoldblock, { cos, atan2, sqrt } = Math
    const fill = (i0, y0, k0, i1, y1, k1, id) => { for (let h = y0; h <= y1; h++) for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const is = typeof id === 'function' ? id(i, h, k) : id; if (is !== undefined) lay(x + i, h, z + k, is) } }, set = (i, h, k, id) => lay(x + i, h, z + k, id)
    /** How wide she is at i: round at the bow, a little narrower at the stern, and narrower below. */
    const half = (i, h) => (i >= 8 ? 9.4 * sqrt(max(0, 1 - ((i - 8) / 12.6) ** 2)) : i >= 5 ? 9.4 : i >= -7 ? 8.4 : 8.4 - (-7 - i) * 0.1) * (h < S + 3 ? 0.55 + 0.45 * sqrt((h - low) / (S + 3 - low)) : 1), deck = i => i >= 6 || i <= -8 ? S + 12 : S + 4
    for (let i = -19; i <= 21; i++) for (let k = -10; k <= 10; k++) for (let h = low; h <= deck(i) + 1; h++) {
      const s = abs(k), top = deck(i), w = half(i, h); if (s > w) continue
      const skin = s > w - 1 || s > half(i + 1, h) || s > half(i - 1, h) || i === -19 || h === low, wall = i === 6 || i === -8, bow = i >= 5
      let id = ID.air
      if (h > top) id = skin && !(wall && s < 8) ? bow ? R : ID.fence : ID.air   // the rail
      else if (skin) {
        const rib = bow ? round(atan2(k, i - 4) * 9) % 4 === 0 : (i + 40) % 5 === 0, port = (h === S + 6 || h === S + 10) && !rib && (i + s + 40) % 4 === 1
        id = h <= S + 3 ? h === S + 3 ? Q : h > S - 1 && (i + 40) % 9 === 0 ? ID.logx : P : h === top || h === S + 8 ? Q : rib ? Q : port ? ID.glass : top === S + 4 ? P : bow ? R : h < S + 8 ? P : R
      } else if (h === top) id = top === S + 4 ? ID.grass : P
      else if (h === S + 8 && top > S + 4) id = P
      else if (h === S + 4) id = P
      else if (h === low + 1) id = P
      else if (wall && h > S + 4) id = bow ? h < S + 8 ? W : R : h < S + 8 ? W : R   // the two fronts that look on the lawn
      set(i, h, k, id)
    }
    // the fronts: windows, doors, white bands
    for (const [i, sign] of [[6, 1], [-8, -1]]) for (let k = -8; k <= 8; k++) { set(i, S + 8, k, Q); set(i, S + 12, k, Q); if (abs(k) % 4 === 2 && abs(k) < 8) for (const h of [S + 6, S + 10, S + 11]) set(i, h, k, ID.glass) }
    fill(6, S + 5, 0, 6, S + 6, 0, ID.air); fill(6, S + 9, 0, 6, S + 10, 0, ID.air); fill(-8, S + 5, 3, -8, S + 6, 3, ID.air); fill(-8, S + 9, -4, -8, S + 10, -4, ID.air)
    // two flights up to the helm with a balcony between them, one up to the stern
    for (let n = 0; n < 8; n++) for (const s of [-1, 1]) for (const k of [4, 5]) { set(-2 + n, S + 5 + n, s * k, Q); for (let h = S + 5; h < S + 5 + n; h++) set(-2 + n, h, s * k, h === S + 4 + n ? P : ID.air) }
    fill(1, S + 8, -3, 5, S + 8, 3, (i, _, k) => i < 2 && abs(k) < 2 ? ID.air : P); fill(6, S + 13, -5, 6, S + 13, 5, (_, h, k) => abs(k) > 3 ? ID.air : ID.fence)
    for (let n = 0; n < 8; n++) { fill(-7, S + 5, -7 + n, -7, S + 4 + n, -7 + n, P); set(-7, S + 5 + n, -7 + n, Q) } fill(-7, S + 5, 3, -7, S + 11, 3, ID.air); fill(-7, S + 5, 2, -7, S + 7, 2, ID.air); fill(-8, S + 13, -7, -8, S + 13, 7, (_, h, k) => k === 0 || k === 1 ? ID.air : ID.fence); set(-7, S + 12, 1, Q)
    // the curls where the bow comes down to the lawn, and the ring with her number
    for (const s of [-1, 1]) {
      for (let h = S + 4; h <= S + 15; h++) set(5, h, s * 9, Q); for (let i = -2; i <= 2; i++) for (let h = -2; h <= 2; h++) { const far = hypot(i, h); if (far < 2.7) set(3 + i, S + 16 + h, s * 9, far > 1.6 || i === 0 && h === 0 ? Q : R) }
      for (let n = 0; n < 9; n++) for (const e of [0, 1]) { set(4 - round(3 * sin(n / 8 * 1.57)), S + 13 - n + e, s * 9, Q); set(-8 + round(2.4 * sin(n / 8 * 1.57)), S + 13 - n + e, s * 9, Q); if (e) { set(5 - round(3 * sin(n / 8 * 1.57)), S + 12 - n + e, s * 9, R) } }
      for (let i = -4; i <= 4; i++) for (let h = -4; h <= 4; h++) { const far = hypot(i, h); if (far < 4.5) set(-1 + i, S + 3 + h, s * 9, far > 3.2 ? W : P) }
      fill(-1, S + 1, s * 9, -1, S + 5, s * 9, R); set(-1 - s, S + 4, s * 9, R); for (const i of [-2, 0]) set(i, S + 1, s * 9, R)
      // her anchors: paws of a lion
      fill(14, S + 6, s * 9, 16, S + 8, s * 9, G); for (const i of [14, 15, 16]) set(i, S + 5, s * 9, ID.black); fill(15, S + 9, s * 8, 15, S + 10, s * 8, ID.logz)
    }
    fill(-5, S - 1, 9, -5, S + 5, 9, ID.air); fill(-5, S - 1, 9, -5, S + 5, 9, ID.ladder); fill(-5, S - 1, 8, -5, S + 4, 8, P); set(-5, S + 5, 8, ID.air)   // from the water up her side

    // the figurehead: a ring of wood and gold, bones crossed before it, and the lion
    for (let k = -6; k <= 6; k++) for (let h = -6; h <= 6; h++) { const far = hypot(k, h); if (far < 6.4) for (const i of [20, 21]) set(i, S + 9 + h, k, far > 5.3 ? Q : far > 3.6 ? G : ID.black); if (far > 4 && far < 5.2 && round(atan2(h, k) * 4 / Math.PI * 2) % 2 === 0 && far > 4.4) set(22, S + 9 + h, k, ID.lamp) }
    for (let n = -8; n <= 8; n++) for (const s of [-1, 1]) { const k = round(n * 0.75) * s, h = S + 8 + round(n * 0.72); set(22, h, k, Q); set(22, h + 1, k, Q); if (abs(n) === 8) for (const [a, c] of [[1, 0], [0, 2], [-1, 1]]) set(22, h + c, k + a * s, Q) }
    for (let i = -4; i <= 4; i++) for (let h = -4; h <= 4; h++) for (let k = -4; k <= 4; k++) if (hypot(i, h, k) < 4.1) set(26 + i, S + 12 + h, k, G)
    for (let k = -8; k <= 8; k++) for (let h = -8; h <= 8; h++) { const far = hypot(k, h), w = (atan2(h, k) + 6.283 + 0.39) / 0.7854 % 1, long = 4 + 4.4 * (1 - abs(w - 0.5) * 2) ** 0.8; if (far > 3.2 && far < long) { set(24, S + 12 + h, k, ID.orange); if (far < long - 2.4) set(25, S + 12 + h, k, ID.orange) } }
    for (const k of [-1, 1]) { set(30, S + 13, k * 2, ID.black); set(29, S + 13, k * 2, ID.black); set(30, S + 11, k, W); set(30, S + 12, k, W) } set(30, S + 11, 0, W); set(30, S + 12, 0, W); set(31, S + 12, 0, ID.black); set(30, S + 10, 0, R); set(30, S + 13, 0, G); fill(17, S + 12, 0, 23, S + 13, 0, (i, h) => h === S + 12 ? P : ID.air)

    // the helm, with the great compass behind it, and benches
    fill(12, S + 13, 0, 12, S + 14, 0, ID.log); for (let k = -1; k <= 1; k++) for (let h = -1; h <= 1; h++) if (abs(k) + abs(h) < 2) set(13, S + 15 + h, k, ID.logx); set(10, S + 13, 0, ID.fence); set(10, S + 14, 0, ID.lantern); for (const k of [-5, 5]) fill(9, S + 13, k, 12, S + 13, k, ID.slab)
    // the men's quarters below: bunks, a low table, lockers. Above them the women's: beds, books, a treasure
    const bed = (i, h, k) => { set(i, h, k, ID.beda); set(i, h, k - 1, ID.bedb) }
    for (const s of [-1, 1]) { fill(10, S + 5, s * 5, 10, S + 7, s * 5, ID.fence); fill(14, S + 5, s * 5, 14, S + 7, s * 5, ID.fence) } bed(9, S + 5, -5); bed(12, S + 5, -5); bed(9, S + 5, 7); bed(12, S + 5, 7); fill(10, S + 5, -1, 12, S + 5, 1, (i, _, k) => i === 11 && k === 0 ? ID.table : ID.slab); for (const k of [-3, 3]) set(16, S + 5, k, ID.chest1); set(16, S + 5, 0, ID.furnace1); set(11, S + 8, 0, ID.glowstone); set(8, S + 7, -7, ID.lantern)
    bed(11, S + 9, -4); bed(13, S + 9, -4); fill(17, S + 9, -2, 17, S + 10, 2, ID.bookshelf); set(15, S + 9, -5, ID.chest1); set(9, S + 9, 6, ID.table); fill(11, S + 9, 6, 13, S + 9, 6, ID.slab); fill(10, S + 9, -1, 13, S + 9, 1, (i, _, k) => undefined); set(11, S + 12, 0, ID.glowstone); set(7, S + 9, 7, ID.lantern)

    // the lawn: a tree with a swing, flowers, a slide
    fill(-4, S + 5, -5, -4, S + 9, -5, ID.log); for (let i = -3; i <= 3; i++) for (let h = -2; h <= 2; h++) for (let k = -3; k <= 3; k++) if (hypot(i, h * 1.3, k) + hash(i, h + 9, k) * 0.7 < 3 && !(i === 0 && k === 0 && h < 1) && -5 + k > -9) set(-4 + i, S + 10 + h, -5 + k, ID.leaves)
    fill(-2, S + 6, -5, -2, S + 8, -5, ID.fence); set(-2, S + 5, -5, ID.slab); for (const [i, k, id] of [[1, 6, ID.poppy], [2, 7, ID.dandelion], [-4, 6, ID.poppy], [-3, 1, ID.dandelion], [0, 2, ID.poppy]]) if (abs(k) < 4 || i < -2 || i > 0) set(i, S + 5, k, id)
    for (const k of [-7, 7]) { set(1, S + 5, k, ID.fence); set(1, S + 6, k, ID.lantern) }

    // the bar with the aquarium: water behind glass all around. Over it the kitchen, half of its floor a chequer board
    fill(-18, S + 5, -7, -9, S + 7, 7, (i, h, k) => { const s = abs(k), w = half(i, h); if (s > w - 1.01 || i < -18) return undefined; const far = hypot((i + 9) * 0.72, k); return far > 6.2 ? ID.water : far > 5.2 ? ID.glass : ID.air }); fill(-18, S + 4, -7, -9, S + 4, 7, (i, _, k) => abs(k) > half(i, S + 4) - 1.01 ? undefined : i + k & 1 ? W : ID.black)
    fill(-14, S + 5, -3, -14, S + 5, 3, (_, h, k) => k ? ID.slab : undefined); set(-11, S + 5, -3, ID.table); set(-11, S + 5, -2, ID.chest); set(-12, S + 7, 0, ID.sealantern)
    fill(-18, S + 8, 1, -9, S + 8, 6, (i, _, k) => abs(k) > half(i, S + 8) - 1.01 ? undefined : i + k & 1 ? W : ID.black); fill(-15, S + 9, -3, -11, S + 9, -2, P); fill(-15, S + 9, -5, -11, S + 9, -5, ID.slab); for (const i of [-16, -15, -14]) set(i, S + 9, 6, ID.furnace + 3); set(-13, S + 9, 6, ID.table); fill(-13, S + 9, 3, -11, S + 9, 3, Q); set(-17, S + 9, -5, ID.chest); set(-12, S + 12, 2, ID.glowstone); set(-15, S + 12, -3, ID.glowstone)

    // on the stern: tangerine trees, a garden, and the round tower: books and maps below, a bath above, a striped dome
    for (const [i, k] of [[-10, 6], [-14, 6], [-10, -6]]) { set(i, S + 13, k, ID.log); for (let a = -1; a <= 1; a++) for (let h = 0; h < 3; h++) for (let c = -1; c <= 1; c++) if (h || a || c) if (abs(a) + abs(c) < 3 - (h > 1)) set(i + a, S + 14 + h, k + c, hash(i + a, h, k + c) < 0.25 ? ID.orange : ID.leaves) } fill(-15, S + 13, -7, -12, S + 13, -6, (i, _, k) => k === -7 ? ID.lilac : ID.poppy); fill(-15, S + 12, -7, -12, S + 12, -6, ID.grass)
    { const c = -21; fill(c - 6, S + 8, -6, c + 6, S + 24, 6, (i, h, k) => { const far = hypot(i - c, k), n = floor((atan2(k, i - c) + 6.283) * 12 / 6.283)
        if (h < S + 12) return far < 2 + (h - S - 7) * 0.75 && i < -19 ? P : undefined
        if (h === S + 12 || h === S + 17) return far < 5.6 ? far > 4.6 ? Q : P : undefined
        if (h < S + 17) return far < 4.6 ? far > 3.6 ? h < S + 14 || n % 3 === 0 ? W : ID.glass : ID.air : far < 5.6 && h === S + 13 && i < c + 3 ? ID.fence : undefined
        if (h < S + 20) return far < 4.6 ? far > 3.6 ? h === S + 18 ? R : n % 2 ? ID.glass : Q : ID.air : undefined
        const r = 5 - (h - S - 20) * 1.1; return far < r ? far > r - 1.6 || h === S + 24 ? n % 2 ? R : ID.yellow : ID.air : undefined })
      fill(c + 4, S + 13, 0, c + 5, S + 14, 0, ID.air); fill(c - 3, S + 13, 0, c - 3, S + 18, 0, ID.air); fill(c - 3, S + 13, 0, c - 3, S + 17, 0, ID.ladder + 1); for (const k of [-3, 3]) fill(c - 1, S + 13, k, c + 1, S + 14, k, ID.bookshelf); set(c, S + 13, 0, ID.table); set(c - 2, S + 13, 2, ID.chest); set(c, S + 17, 0, ID.glowstone); fill(c - 1, S + 18, 1, c + 2, S + 18, 3, (i, _, k) => hypot(i - c, k) < 3.6 ? i === c - 1 || k === 1 ? Q : ID.water : undefined); set(c, S + 25, 0, G)
      for (const k of [-5, 5]) { set(c, S + 13, k, ID.fence); set(c, S + 14, k, ID.lantern) } }
    fill(-25, S + 1, -4, -20, S + 7, 4, (i, h, k) => { const far = hypot(h - S - 4, k); return far < 3.6 ? i === -25 ? far > 2.6 ? ID.black : ID.log : (i + 40) % 3 === 0 ? ID.black : ID.logx : undefined })   // the barrel that throws her into the air

    // below deck: the round dock with a little boat, wood, a workshop
    fill(-6, low + 1, -5, 5, low + 1, 5, (i, _, k) => { const far = hypot(i + 0.5, k); return far < 5.6 ? far > 4.6 ? ID.fakeironblock : floor((atan2(k, i + 0.5) + 6.283) * 3 / 3.1416) % 2 ? P : ID.logx : undefined }); fill(-1, low + 2, 0, -1, S + 3, 0, ID.log); fill(2, low + 2, -3, 4, low + 2, -2, P); set(4, low + 3, -2, ID.wool)
    fill(4, S - 2, 0, 4, S - 2, 0, ID.air); fill(8, low + 2, -3, 9, low + 3, 3, (i, h, k) => abs(k) > 1 ? ID.logz : undefined); for (const k of [-3, 3]) set(-12, low + 2, k, ID.chest); set(-13, low + 2, 0, ID.table); set(-14, low + 2, 1, ID.furnace); for (const i of [-12, 0, 9]) set(i, S + 3, 2, ID.glowstone)
    fill(4, low + 2, 6, 4, S + 4, 6, ID.air); fill(4, low + 2, 6, 4, S + 4, 6, ID.ladder + 2); fill(4, low + 2, 5, 4, S + 3, 5, P); set(4, S + 4, 5, P); set(4, S + 5, 5, ID.air); fill(4, S + 5, 6, 4, S + 7, 6, ID.air)   // the hatch by the stairs

    /** A mast at i, tall high, bound with iron; on top of it a flag. */
    const mast = (i, from, tall, band) => { fill(i, from, 0, i, tall, 0, (_, h) => h % 9 === 4 ? band : ID.log); fill(i, tall + 1, 0, i, tall + 5, 0, ID.fence); fill(i - 5, tall + 3, 0, i - 1, tall + 5, 0, (a, h) => a === i - 3 && h > tall + 3 || h === tall + 3 && abs(a - i + 3) === 1 ? W : ID.black) }
    mast(3, S + 4, S + 38, ID.black); mast(-12, S + 13, S + 34, R); fill(-12, S + 9, 0, -12, S + 11, 0, ID.log)
    // the great white sail in long folds, and on it a skull under a straw hat before two bones
    for (const [h, w] of [[S + 33, 13], [S + 16, 11]]) fill(3, h, -w, 3, h, w, ID.logz)
    for (let h = S + 17; h <= S + 32; h++) for (let k = -12; k <= 12; k++) {
      const v = (h - S - 17) / 15, w = 10.4 + v * 1.8, s = abs(k); if (s > w) continue
      const out = 4 + round(4 * sin(v * 2.9 + 0.12) * cos(k / 12 * 1.25)), u = h - S - 24, skull = hypot(k, (u + 0.5) * 1.05) < 4.3 && u > -4, jaw = u < -2 && u > -5 && s < 2.6, bone = abs(s * 0.62 - abs(u + 0.5)) < 0.9 && s > 3 && s < 9 || s > 7.4 && s < 9.4 && abs(abs(u + 0.5) - 5) < 1.6
      const c = u >= 2 && u < 3.2 && s < 7 ? ID.yellow : u >= 3 && u < 4.2 && s < 4.4 ? R : u >= 4 && u < 7 && s < 4.6 - (u - 4) * 0.6 ? ID.yellow : skull && u > -2 && u < 1.4 && s > 1 && s < 3.4 ? ID.black : skull && u === -2 && s < 1 ? ID.black : jaw && u === -3 && k % 2 ? ID.black : skull || jaw || bone ? Q : k % 5 === 0 ? ID.wool : ID.wool
      set(out, h, k, skull || jaw || bone || c !== ID.wool ? c : k % 4 === 0 ? ID.wool : ID.wool); if (v < 0.25 || v > 0.75) set(out - 1, h, k, c === ID.wool || c === Q ? ID.wool : c)
    }
    // the red one behind, along the ship
    for (let h = S + 18; h <= S + 31; h++) for (let i = -23; i <= -13; i++) { const v = (h - S - 18) / 13, long = 10 - v * 4.5; if (-13 - i < long) set(i, h, round(1.6 * sin((-13 - i) / long * 3.1)), (i + 40) % 3 === 0 ? ID.black : R) } fill(-24, S + 26, 0, -13, S + 26, 0, undefined); for (let n = 0; n < 12; n++) set(-13 - n, S + 17, 0, ID.logx); for (let n = 0; n < 9; n++) set(-13 - n, S + 32 + floor(n / 3), 0, ID.logx)
    // the crow's nest: white, round, windows all about, a striped roof
    fill(-1, S + 34, -4, 7, S + 41, 4, (i, h, k) => { const far = hypot(i - 3, k), n = floor((atan2(k, i - 3) + 6.283) * 12 / 6.283), r = h === S + 34 ? 3 : h < S + 39 ? 4.4 : 4.4 - (h - S - 38) * 1.1; if (far > r || far < 0.5 && h < S + 39) return undefined; return h < S + 36 ? h === S + 34 || h === S + 35 && far < 3.4 ? P : W : h < S + 39 ? far > 3.4 ? n % 2 && h < S + 38 ? ID.glass : W : ID.air : n % 2 ? R : ID.yellow })
    fill(4, S + 13, 0, 4, S + 35, 0, undefined); for (let h = S + 9; h <= S + 36; h++) set(2, h, 0, ID.ladder + 1); set(2, S + 37, 0, ID.air); set(5, S + 36, 2, ID.chest)
    for (const s of [-1, 1]) for (let n = 0; n < 20; n++) { const k = s * round(8 - n * 0.36); set(1, S + 14 + n, k, n % 3 ? ID.fence : ID.fence) }   // the shrouds
  }

  // ---- in the crater: a rock in the lava, where the fire dragon sleeps, and stones that lead to it
  for (let i = -26; i <= 26; i++) for (let k = -9; k <= 9; k++) {
    const x = CRATER.x + i, z = CRATER.z + k, y = CRATER.y, far = hypot(i, k) + hash(floor(x / 2), 111, floor(z / 2)) * 1.6, step = abs(k) < 2 && (i + 40) % 4 !== 0
    if (get(x, y, z) === ID.lava && (far < 7.4 || step)) for (let h = y - 3; h <= y + (far < 6.4 ? 1 : 0); h++) put(x, h, z, hash(x, 112 + h, z) < 0.1 ? ID.magma : ID.basalt)
  }

  // ---- Thunder Isle: a land of its own among the clouds. The court of the thunder god in the north, a village in the south-west, a tree as high as a tower, a lake that falls over the edge, ruins, gardens, and small isles around it
  {
    const { x, z, y, r: R, court, town, lift } = SKY, Q = ID.quartzblock, G = ID.fakegoldblock, W = ID.wool, { cos, atan2 } = Math, bare = [ID.air, W]
    const cloud = (a, h, b, r, tall = 0.45) => { const n = ceil(r); a = round(a); b = round(b); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) if (hypot(i, j / (j > 0 ? tall : tall * 1.5), k) < r && get(a + i, h + j, b + k) === ID.air) put(a + i, h + j, b + k, W) }
    const lake = { x: x + 27, z: z + 16 }, tree = { x: x - 34, z: z - 12 }, ruin = { x: x + 14, z: z + 36 }, near = (p, a, b) => hypot(a - p.x, b - p.z)
    /** How high the meadow is: level where something stands, hills between. */
    const rise = (a, b) => { const free = min(near(court, a, b) - 21, near(town, a, b) - 21, near(lake, a, b) - 12, near(tree, a, b) - 6, near(ruin, a, b) - 10, near(lift, a, b) - 16); return free < 0 ? 0 : floor(min(1, free / 8) * max(0, rough(a, b, 17) - 0.36) * 17) }
    const ground = (a, b) => y + rise(a, b)
    for (let a = x - R - 6; a <= x + R + 6; a++) for (let b = z - R - 6; b <= z + R + 6; b++) {
      const turn = atan2(b - z, a - x), far = hypot(a - x, b - z) + (rough(a, b, 13) - 0.5) * 9 + sin(turn * 5) * 2.2, deep = 15 * max(0, 1 - (far / R) ** 2) ** 0.7 + rough(a + 90, b, 7) * 4
      if (far < R) for (let d = -rise(a, b); d <= deep; d++) put(a, y - d, b, d === -rise(a, b) ? ID.grass : d < 3 ? ID.dirt : ID.stone)
    }
    for (let n = 0; n < 60; n++) { const w = n * 0.10472 + hash(n, 101, 1) * 0.1, far = R + hash(n, 102, 1) * 5; if (hypot(x + cos(w) * far - lift.x, z + sin(w) * far - lift.z) > 11) cloud(x + cos(w) * far, y - 4 - floor(hash(n, 103, 1) * 5), z + sin(w) * far, 3.5 + hash(n, 104, 1) * 4) }   // clouds cling to its rim
    for (let n = 0; n < 34; n++) { const w = n * 2.4, far = 8 * Math.sqrt(n); cloud(x + cos(w) * far, y - 14 + round(9 * (far / R) ** 2), z + sin(w) * far, 5 + hash(n, 105, 1) * 4) }   // and carry it

    // the court of the thunder god: four steps up, open to the sky
    {
      const { x: cx, z: cz } = court, f = y + 4
      for (let n = 0; n < 4; n++) fill(cx - 20, y + 1 + n, cz - 20, cx + 20, y + 1 + n, cz + 20, (a, _, b) => { const far = hypot(a - cx, b - cz); return far < 19.4 - n * 1.3 ? far > 18.1 - n * 1.3 && n < 3 ? n % 2 ? Q : ID.stonebricks : Q : undefined })
      fill(cx - 16, f, cz - 16, cx + 16, f, cz + 16, (a, _, b) => { const far = hypot(a - cx, b - cz), w = (atan2(b - cz, a - cx) + 6.283) * 8 / 6.283 % 1; return far > 15.5 ? undefined : far > 14.4 || far < 1.8 || far > 6.6 && far < 7.5 ? G : far > 10.4 && far < 11.3 || far < 6.6 && w < 0.2 ? ID.lapisblock : Q })
      fill(cx - 20, f + 1, cz - 20, cx + 20, f + 13, cz + 20, (a, h, b) => hypot(a - cx, b - cz) < 19 ? ID.air : undefined)
      for (let n = 0; n < 16; n++) {
        if (n % 4 === 0) continue   // four ways in
        const a = cx + round(cos(n * 0.3927) * 14), b = cz + round(sin(n * 0.3927) * 14), broken = n === 3 || n === 14
        fill(a, f + 1, b, a, f + (broken ? 4 : 10), b, Q); if (!broken) put(a, f + 11, b, G); if (n % 4 === 2) put(a, f + 5, b, ID.glowstone)
      }
      fill(cx - 16, f + 11, cz - 16, cx + 16, f + 12, cz + 16, (a, h, b) => { const far = hypot(a - cx, b - cz), n = (atan2(b - cz, a - cx) + 6.283) * 16 / 6.283 % 16; return abs(n - 3) < 1 || abs(n - 14) < 1 || far < 12.8 || far > 15.3 ? undefined : h === f + 11 ? far > 14.4 ? G : Q : far > 13.4 && far < 14.6 && (a + b & 1) ? G : undefined })
      for (const [s, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // his drums, each with the sign of thunder
        const a = cx + s * 17, b = cz + q * 17
        for (let h = f + 3; h > y - 8 && (h > y - 2 || bare.includes(get(a, h, b))); h--) fill(a - 1, h, b - 1, a + 1, h, b + 1, Q)
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (hypot(i, j) < 3.5) for (let d = -1; d <= 1; d++) put(a + i, f + 7 + j, b + d, d ? hypot(i, j) > 2.6 ? G : i === j || abs(i) + abs(j) === 1 && i + j > 0 ? ID.blue : W : ID.red)
        put(a, f + 11, b, ID.glowstone)
      }
      put(cx + 12, f + 1, cz + 4, ID.chest + 1); put(cx - 12, f + 1, cz + 4, ID.chest)
    }

    // the village: white houses with blue roofs around a well, a hall with a bell, fields
    {
      const { x: cx, z: cz } = town; fill(cx - 20, y + 1, cz - 20, cx + 20, y + 14, cz + 20, (a, _, b) => hypot(a - cx, b - cz) < 20 ? ID.air : undefined)
      hamlet(cx, cz, y, { base: ID.stonebricks, wall: Q, post: ID.log, roof: ID.lapisblock }, [[-12, -8, 1, 3, 2, 1], [0, -13, 1, 4, 3], [12, -8, 1, 3, 2], [-12, 8, -1, 4, 2], [12, 8, -1, 3, 2, 1], [0, 13, -1, 3, 2]], ID.glowstone)
      const a = cx + 20, b = cz + 2   // the bell
      fill(a - 2, y, b - 2, a + 2, y, b + 2, ID.stonebricks); for (const [i, k] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) fill(a + i, y + 1, b + k, a + i, y + 8, b + k, Q)
      for (let n = 0; n < 4; n++) fill(a - 3 + n, y + 9 + n, b - 3 + n, a + 3 - n, y + 9 + n, b + 3 - n, n < 3 ? ID.lapisblock : G); fill(a, y + 8, b, a, y + 8, b, ID.fence)
      for (let j = 0; j < 3; j++) fill(a - 1, y + 5 + j, b - 1, a + 1, y + 5 + j, b + 1, (i, _, k) => j === 2 && abs(i - a) + abs(k - b) > 1 || j < 2 && i === a && k === b ? undefined : G); put(a, y + 5, b, ID.lantern)
      field(cx - 7, cz + 21, y, 4, 3, [ID.wheat0, ID.carrots0]); field(cx + 7, cz + 21, y, 4, 3, [ID.potatoes0, ID.beets0])
    }

    // the great tree: one climbs up inside it to a room between the branches
    {
      const { x: a, z: b } = tree
      for (const [i, h, k, r] of [[0, 19, 0, 7], [-6, 16, 2, 5], [5, 15, -5, 5], [4, 16, 5, 5], [-3, 15, -6, 4.5]]) for (let u = -8; u <= 8; u++) for (let v = -5; v <= 5; v++) for (let w = -8; w <= 8; w++) if (hypot(u, v * 1.7, w) + hash(a + i + u, h + v, b + k + w) * 1.4 < r && y + h + v < y + 24) put(a + i + u, y + h + v, b + k + w, hash(a + i + u, h + v + 200, b + k + w) < 0.05 ? ID.glowstone : hash(a + i + u, h + v + 300, b + k + w) < 0.3 ? ID.cherry : ID.leaves)
      for (let h = -3; h < 16; h++) { const r = h < 1 ? 4.2 : h < 3 ? 3.3 : 2.5; fill(a - 5, y + h, b - 5, a + 5, y + h, b + 5, (i, _, k) => hypot(i - a, k - b) < r ? ID.log : undefined) }
      fill(a, y + 1, b, a, y + 16, b, ID.air); fill(a, y + 1, b + 1, a, y + 2, b + 5, ID.air); fill(a - 3, y + 15, b - 3, a + 3, y + 15, b + 3, ID.planks); fill(a - 3, y + 16, b - 3, a + 3, y + 18, b + 3, (i, _, k) => abs(i - a) === 3 || abs(k - b) === 3 ? undefined : ID.air)
      fill(a, y + 1, b - 1, a, y + 15, b - 1, ID.log); fill(a, y + 1, b, a, y + 15, b, ID.ladder + 2); put(a + 2, y + 16, b, ID.chest + 1); put(a - 2, y + 16, b, ID.lantern); put(a - 2, y + 16, b + 2, ID.bookshelf); put(a - 2, y + 16, b - 2, ID.bookshelf)
    }

    // the lake, and where it falls over the edge into a cloud
    fill(lake.x - 11, y - 3, lake.z - 11, lake.x + 11, y, lake.z + 11, (a, h, b) => { const far = near(lake, a, b) + (hash(floor(a / 3), 108, floor(b / 3)) - 0.5) * 2; return far < 9 - (y - h) * 1.5 ? ID.water : far < 10.5 && h === y ? ID.sand : undefined })
    { let a = lake.x + 6; for (; a < x + R + 9 && get(a, y - 2, lake.z) !== ID.air && get(a, y - 2, lake.z) !== W; a++) { fill(a, y - 1, lake.z - 2, a, y - 1, lake.z + 2, ID.stone); fill(a, y, lake.z - 2, a, y, lake.z + 2, ID.water); fill(a, y + 1, lake.z - 3, a, y + 3, lake.z + 3, ID.air); for (const s of [-3, 3]) put(a, y, lake.z + s, ID.sand) }
      fill(a, y - 13, lake.z - 2, a, y, lake.z + 2, ID.falls); cloud(a + 1, y - 15, lake.z, 6) }
    put(lake.x - 3, y + 1, lake.z - 11, ID.lantern); for (let n = 0; n < 5; n++) put(lake.x - 11 + n, y + 1, lake.z + 1, ID.planks)

    // the ruin of an older temple, half in the ground, and what is locked in there
    {
      const { x: a, z: b } = ruin; fill(a - 7, y, b - 5, a + 7, y, b + 5, (i, _, k) => hash(i, 109, k) < 0.75 ? ID.stonebricks : ID.mossycobblestone)
      for (const i of [-6, -2, 2, 6]) for (const k of [-4, 4]) { const h = 2 + floor(hash(a + i, 110, b + k) * 6); fill(a + i, y + 1, b + k, a + i, y + h, b + k, Q); if (h > 5) put(a + i, y + h + 1, b + k, G) }
      room(a - 5, y - 6, b - 4, a + 5, y - 1, b + 4, mossy); fill(a - 1, y, b, a, y, b, ID.air); fill(a, y - 5, b, a, y, b, ID.air); fill(a, y - 5, b - 1, a, y - 1, b - 1, ID.stonebricks); fill(a, y - 5, b, a, y, b, ID.ladder + 2); fill(a - 1, y - 1, b, a - 1, y, b, ID.air)
      nest(a + 3, y - 5, b + 2, 'shellback'); put(a - 4, y - 5, b - 3, ID.chest); put(a - 4, y - 5, b + 3, ID.chest); put(a + 4, y - 5, b - 3, ID.lantern)
    }

    // roads: from the wind to the village, the court, the lake, the ruin and the tree
    const road = (...stops) => { for (let n = 1; n < stops.length; n++) { const [a, b] = stops[n - 1], [c, d] = stops[n], long = hypot(c - a, d - b); for (let s = 0; s <= long; s += 0.5) { const u = a + (c - a) * s / long + sin(s / 5) * 1.2, v = b + (d - b) * s / long; for (const i of [-1, 0, 1]) for (const k of [-1, 0, 1]) { const e = floor(u) + i, f = floor(v) + k, h = ground(e, f); if (get(e, h, f) === ID.grass) put(e, h, f, abs(i) + abs(k) < 2 ? Q : ID.gravel) } if (s % 12 === 6) { const e = floor(u) + 2, f = floor(v) + 2, h = ground(e, f); if (get(e, h, f) === ID.grass && get(e, h + 1, f) === ID.air) { put(e, h + 1, f, ID.fence); put(e, h + 2, f, ID.lantern) } } } } }
    road([lift.x + 4, lift.z + 2], [x - 22, z - 20], [court.x - 20, court.z + 2]); road([x - 22, z - 20], [town.x + 1, town.z - 19]); road([tree.x, tree.z + 5], [x - 20, z - 6]); road([town.x + 5, town.z - 3], [x + 6, z + 4], [lake.x - 11, lake.z]); road([x + 6, z + 4], [court.x, court.z + 20]); road([x + 6, z + 4], [ruin.x, ruin.z - 6])

    // woods, flowers and grass
    for (let a = x - R; a <= x + R; a++) for (let b = z - R; b <= z + R; b++) {
      const h = ground(a, b); if (get(a, h, b) !== ID.grass || get(a, h + 1, b) !== ID.air) continue
      const v = hash(a, 107, b), free = min(near(court, a, b) - 25, near(town, a, b) - 23, near(lake, a, b) - 13, near(tree, a, b) - 11, near(ruin, a, b) - 11, near(lift, a, b) - 9)
      if (free > 0 && v < 0.02 && near({ x, z }, a, b) < R - 5) {
        const tall = 4 + floor(hash(a, 111, b) * 3), leaf = hash(floor(a / 14), 112, floor(b / 14)) < 0.5 ? ID.cherry : ID.leaves
        for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) for (let j = -2; j <= 2; j++) if (hypot(i, j * 1.2, k) + hash(a + i, h + j, b + k) * 0.8 < 2.9 && get(a + i, h + tall + j, b + k) === ID.air) put(a + i, h + tall + j, b + k, hash(a + i, j + 113, b + k) < 0.04 ? ID.glowstone : leaf)
        for (let j = 1; j <= tall; j++) put(a, h + j, b, ID.log)
      } else if (v > 0.8) put(a, h + 1, b, v > 0.975 ? ID.dandelion : v > 0.95 ? ID.poppy : ID.weed)
    }

    // where the wind sets one down, and the rock in the sea where it begins
    fill(lift.x - 5, y, lift.z - 5, lift.x + 9, y, lift.z + 9, (a, _, b) => { const far = near(lift, a, b); return far > 2.4 && (far < 5.5 || a > lift.x && b > lift.z && abs(a - lift.x - b + lift.z) < 3 && get(a, y, b) !== ID.grass) ? far > 4.4 && far < 5.5 ? G : Q : undefined })
    cloud(lift.x + 5, y - 3, lift.z + 5, 6); fill(lift.x - 3, 14, lift.z - 3, lift.x + 3, y + 8, lift.z + 3, (a, h, b) => near(lift, a, b) < 2.4 && h > SEA + 1 ? ID.air : undefined)
    fill(lift.x - 8, 12, lift.z - 8, lift.x + 8, SEA + 1, lift.z + 8, (a, h, b) => { const far = near(lift, a, b) + hash(a, 114, b); return far < 5.5 + (SEA + 1 - h) * 0.5 ? h === SEA + 1 ? far < 2.6 ? G : far < 3.6 ? Q : ID.grass : ID.stone : undefined })
    for (const [i, k] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) { fill(lift.x + i, SEA + 2, lift.z + k, lift.x + i, SEA + 4, lift.z + k, Q); put(lift.x + i, SEA + 5, lift.z + k, ID.glowstone); put(lift.x + i, y + 1, lift.z + k, ID.lantern) }

    // small isles around it, and bridges of cloud to them: a garden, a tower, a cage
    const isle = (a, h, b, r) => { for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) { const far = hypot(i, k) + hash(floor((a + i) / 2), 115, floor((b + k) / 2)) * 1.5; if (far < r) for (let d = 0; d <= (r - far) * 0.8 + 1; d++) put(a + i, h - d, b + k, d ? d < 3 ? ID.dirt : ID.stone : ID.grass) } for (let n = 0; n < 9; n++) cloud(a + cos(n * 0.7) * r, h - 3 - n % 2, b + sin(n * 0.7) * r, 3 + hash(n, a, b) * 1.6); const long = hypot(x - a, z - b); for (let s = r; s < long - R + 8; s += 1.5) { const u = a + (x - a) * s / long, v = b + (z - b) * s / long; if (get(floor(u), y, floor(v)) !== ID.grass) cloud(u, round(h - 1 + (y - 1 - h) * min(1, s / (long - R))), v, 2.3) } }
    { const [a, h, b] = [x + 66, y + 3, z - 30]; isle(a, h, b, 9); fill(a - 3, h, b - 3, a + 3, h + 12, b + 3, (i, j, k) => { const far = hypot(i - a, k - b); return far > 3.5 ? undefined : far > 2.4 ? j === h + 12 && (i + k & 1) ? ID.air : j === h + 6 ? ID.lapisblock : Q : j === h || j === h + 10 ? Q : ID.air }); fill(a, h + 1, b + 3, a, h + 2, b + 3, ID.air); fill(a, h + 1, b - 2, a, h + 10, b - 2, ID.ladder + 2); put(a + 1, h + 11, b + 1, ID.chest); put(a - 1, h + 11, b + 1, ID.glowstone) }
    { const [a, h, b] = [x + 50, y + 1, z + 50]; isle(a, h, b, 8); fill(a - 2, h, b - 2, a + 2, h, b + 2, (i, _, k) => hypot(i - a, k - b) < 2.5 ? ID.water : undefined); fill(a - 2, h - 1, b - 2, a + 2, h - 1, b + 2, ID.stone); put(a + 5, h + 1, b, ID.chest); for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) if (get(a + i, h, b + k) === ID.grass && hash(a + i, 116, b + k) < 0.5 && get(a + i, h + 1, b + k) === ID.air) put(a + i, h + 1, b + k, [ID.poppy, ID.dandelion, ID.lilac][floor(hash(a + i, 117, b + k) * 3)]) }
    { const [a, h, b] = [x - 14, y + 2, z + 70]; isle(a, h, b, 8); for (const [i, k] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) fill(a + i, h + 1, b + k, a + i, h + 5, b + k, ID.stonebricks); fill(a - 3, h + 6, b - 3, a + 3, h + 6, b + 3, (i, _, k) => hash(i, 118, k) < 0.8 ? Q : undefined); nest(a, h + 1, b, 'shellback'); put(a + 2, h + 1, b, ID.chest); put(a - 2, h + 1, b, ID.chest + 1) }
    for (let n = 0; n < 16; n++) { const w = n * 2.4 + 0.5, far = R + 14 + hash(n, 119, 1) * 16, a = x + cos(w) * far, b = z + sin(w) * far; if (hypot(a - lift.x, b - lift.z) > 14) cloud(a, y - 9 + floor(hash(n, 120, 1) * 14), b, 4 + hash(n, 121, 1) * 4) }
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
    if (corner(x, z) || y <= SEA || y > SEA + 4 || TREASURES.some(([a, , b]) => hypot(a - x, b - z) < 60) || ![[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([j, k]) => abs(top(x + j, z + k) - y) < 2 && get(x + j, top(x + j, z + k), z + k) === ID.sand)) continue
    put(x, y - 3, z, ID.chest); TREASURES.push([x, y - 3, z])
    for (const [j, k] of [[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) put(x + j, top(x + j, z + k), z + k, ID.gravel)
  }

  // ---- landings along the coast: planks into the sea, with a light one sees from afar
  for (const [a, b, ...way] of [[300, 142, -1, 0.1], [300, 60, -1, 0.2], [308, 270, -0.8, -0.8], [178, 297, 0, -1], [60, 300, 0, -1], [120, 300, 0.1, -1], [266, 446, 0.2, -1], [340, 200, -1, 0], [100, 440, -1, 0], [440, 440, 1, 0], [440, 254, 0, 1], [440, 60, 1, 0.1], [160, 470, 0, 1]]) {
    const l = hypot(...way), i = way[0] / l, k = way[1] / l, at = d => [round(a + i * d), round(b + k * d)]; let d = 0
    while (d < 120 && [0, 5, 9].some(n => top(...at(d + n)) >= SEA - 1)) d++
    if (d === 120) continue
    for (let n = -3; n < 9; n += 0.5) { const [x, z] = at(d + n); for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { put(x + p, SEA + 1, z + q, ID.planks); fill(x + p, SEA + 2, z + q, x + p, SEA + 4, z + q, ID.air) } }
    const [x, z] = at(d + 8.5); root(x, SEA, z, ID.log); for (let h = 2; h < 5; h++) put(x, SEA + h, z, ID.fence); put(x, SEA + 5, z, ID.lantern)
    const [u, w] = at(d + 1); root(u, SEA, w, ID.log)
  }
}

/** The ground out there. x, z, y, h: the height of the column, kind: see isleOf; rough, hash: see island.js. */
export function groundOf({ x, y, z, h, kind, steep, bare, rough, hash, ID }) {
  const beach = h <= SEA + 1, deep = h - y
  if (bare && !beach && kind !== 'sea') {   // rock, with grass wherever some earth holds on
    if (deep < 1 && rough(x, z, 10) > (h > 52 ? 0.4 : 0.3)) return ID.grass
    return deep > 14 && y < 30 ? ID.stone : ID.cliffstone
  }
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
