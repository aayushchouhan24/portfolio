// Four places, each too large for isles.js: the palace of Alabasta, the castle of the elves in their great tree, a village between a river and a cliff, and Hachinosu, the skull in the sea. Called by wilds() in isles.js, with its tools.
import { ISLES } from './island.js'
const { abs, atan2, cos, floor, hypot, max, min, round, sign, sin, PI } = Math

/** A roof like an onion: how wide it is at t, from 0 at its foot to 1 at its tip. */
const onion = t => t < 0.45 ? 1 + 0.16 * sin(t / 0.45 * PI) : (1 - (t - 0.45) / 0.55) ** 1.5

export function palace({ put, fill, room, nest, drum, ID }) {
  const { x, z, y } = ISLES.dunes.flat[0], S = ID.sandstone, G = ID.fakegoldblock, O = ID.orange, B = ID.blue, C = ID.cyan, Q = ID.quartzblock, L = ID.glowstone, Y = y + 6
  const dome = (a, b, h0, r, high) => { drum(a, b, h0, h0 + high, h => r * onion((h - h0) / high), (i, h, k, in_) => in_ > 1.5 && r > 4 ? ID.air : h === h0 ? G : r > 4 && abs(round(atan2(k, i) / PI * 6) - atan2(k, i) / PI * 6) < 0.09 ? G : C); fill(a, h0 + high, b, a, h0 + high + 2, b, G) }
  // the terrace it stands on: two steps, a band of blue, arches that are only drawn
  fill(x - 22, y, z - 19, x + 22, y + 3, z + 17, (a, h, b) => max(abs(a - x) - 22, abs(b - z + 1) - 18) === 0 && h === y + 3 ? O : S)
  fill(x - 20, y + 4, z - 17, x + 20, Y, z + 15, (a, h, b) => { const wall = abs(a - x) === 20 || b === z - 17 || b === z + 15; return h === Y ? wall ? O : (a + b) % 6 === 0 && (a - b) % 6 === 0 ? B : S : wall && (a + b) % 4 === 0 ? B : S })
  for (let n = 0; n < 7; n++) fill(x - 5, y, z + 22 - n, x + 5, y + n, z + 22 - n, (a, h) => abs(a - x) === 5 ? h === y + n ? O : S : abs(a - x) < 3 && h === y + n ? Q : S)
  fill(x - 4, Y, z + 15, x + 4, Y, z + 16, S)
  for (const s of [-1, 1]) { fill(x + s * 5, y + 1, z + 21, x + s * 5, y + 4, z + 21, S); put(x + s * 5, y + 5, z + 21, ID.campfire) }
  // the old hall in its foot: in from the west and the east
  for (const s of [-1, 1]) { fill(x + s * 7, y + 1, z - 1, x + s * 22, y + 3, z + 1, ID.air); for (const d of [11, 17]) put(x + s * d, y + 3, z - 2, L); fill(x + s * 22, y + 4, z - 2, x + s * 22, y + 4, z + 2, O) }
  room(x - 7, y, z - 7, x + 7, Y, z + 7, (a, h, b) => { const i = abs(a - x) === 7 ? b - z : a - x; return h === y + 5 ? O : h === y + 3 && i % 3 === 0 ? B : S })
  fill(x - 7, y, z - 7, x + 7, y, z + 7, (a, _, b) => { const i = abs(a - x), k = abs(b - z); return i === k || i + k === 7 ? O : i + k === 0 ? B : S })
  for (const s of [-1, 1]) fill(x + s * 7, y + 1, z - 1, x + s * 7, y + 3, z + 1, ID.air)
  for (const i of [-4, 4]) for (const k of [-4, 0, 4]) { fill(x + i, y + 1, z + k, x + i, y + 5, z + k, (_, h) => h === y + 1 || h === y + 5 ? O : S); put(x + i, y + 3, z + k, L) }
  nest(x + 5, y + 1, z - 6, 'husk')
  // the house of the king: walls with tall windows, a floor of white and gold, a porch with six pillars
  fill(x - 12, Y + 1, z - 14, x + 12, Y + 9, z + 7, (a, h, b) => {
    const i = abs(a - x), side = i === 12, end = b === z - 14 || b === z + 7, n = side ? abs(b - z + 3) : i, u = h - Y
    return side || end ? u === 9 || u === 1 ? O : u === 7 ? (a + b) % 2 ? B : S : n % 4 === 2 && u > 2 && u < 6 ? ID.glass : S : u === 9 ? S : ID.air
  })
  fill(x - 11, Y, z - 13, x + 11, Y, z + 6, (a, _, b) => abs(a - x) < 2 ? ID.red : abs(a - x) === 2 ? G : (a + b) % 2 ? Q : S)
  fill(x - 2, Y + 1, z + 7, x + 2, Y + 5, z + 7, (a, h) => abs(a - x) === 2 && h > Y + 4 ? O : ID.air)
  fill(x - 9, Y + 8, z + 8, x + 9, Y + 9, z + 12, (a, h, b) => h === Y + 9 ? b === z + 12 || abs(a - x) === 9 ? G : S : b === z + 12 ? B : S)
  for (const i of [-8, -5, -3, 3, 5, 8]) { fill(x + i, Y + 1, z + 11, x + i, Y + 7, z + 11, Q); put(x + i, Y + 1, z + 11, O); put(x + i, Y + 7, z + 11, G) }
  for (const s of [-1, 1]) for (const k of [-10, -5, 0, 4]) { fill(x + s * 7, Y + 1, z + k, x + s * 7, Y + 8, z + k, Q); put(x + s * 7, Y + 4, z + k, L); put(x + s * 7, Y + 8, z + k, G) }
  fill(x - 4, Y + 1, z - 13, x + 4, Y + 1, z - 10, Q); fill(x - 1, Y + 1, z - 10, x + 1, Y + 1, z - 10, ID.red)
  fill(x - 1, Y + 2, z - 13, x + 1, Y + 5, z - 13, (a, h) => h === Y + 5 && a !== x ? undefined : a === x && h < Y + 5 ? ID.red : G); put(x, Y + 2, z - 12, ID.red); for (const s of [-1, 1]) { put(x + s, Y + 2, z - 12, G); put(x + s * 3, Y + 2, z - 12, ID.chest2); put(x + s * 4, Y + 2, z - 13, ID.lantern) }
  // over it the great dome, open from below, and round it four small ones and four towers
  drum(x, z - 3, Y + 9, Y + 11, 8.6, (i, h, k, in_) => in_ > 1.5 ? ID.air : h === Y + 10 && (i + k) % 3 === 0 ? ID.glass : S); dome(x, z - 3, Y + 12, 8.4, 13); put(x, Y + 15, z - 3, ID.air)
  for (const [i, k] of [[-10, -12], [10, -12], [-10, 5], [10, 5]]) { drum(x + i, z + k, Y + 10, Y + 11, 2.6, S); dome(x + i, z + k, Y + 12, 2.6, 6) }
  for (const [i, k, high] of [[-18, -15, 20], [18, -15, 20], [-18, 13, 15], [18, 13, 15]]) {
    drum(x + i, z + k, y, Y + high, h => h > Y + high - 2 ? 3.4 : 2.5, (a, h, b, in_) => (h - Y) % 5 === 0 ? O : (h - Y) % 5 === 3 && (abs(a) < 1 || abs(b) < 1) && in_ < 1 && h > Y ? L : S)
    dome(x + i, z + k, Y + high + 1, 2.8, 7)
  }
  for (const s of [-1, 1]) for (const k of [-6, 2]) { fill(x + s * 15, Y + 1, z + k, x + s * 17, Y + 1, z + k + 2, (a, _, b) => a === x + s * 16 && b === z + k + 1 ? ID.water : Q); }   // pools in the courts at its sides
  // up a ladder from the hall
  for (let h = y + 1; h <= Y; h++) { put(x + 3, h, z + 4, S); put(x + 3, h, z + 3, ID.ladder + 2) }
}

export function elfcastle({ get, put, fill, room, nest, drum, hash, ID }) {
  const { x, z, y } = ISLES.jungle.flat[0], Q = ID.quartzblock, W = ID.log, G = ID.fakegoldblock, L = ID.glowstone, C = ID.cyan, brick = (a, h, b) => hash(a, h, b) < 0.35 ? ID.mossycobblestone : ID.stonebricks
  drum(x, z, y - 1, y, 21.4, (i, h, k, in_) => { const d = 21.4 - in_, way = min(abs(i), abs(k)) < 2; return h < y ? brick(i, h, k) : d > 16 && d < 19 && !way ? ID.water : d > 19 || way ? brick(i, h, k) : (floor(d) % 5 === 0) ? Q : ID.grass })
  drum(x, z, y + 1, y + 40, 21.4, ID.air)
  for (let n = 0; n < 24; n++) { const t = n / 24 * 2 * PI, a = round(x + cos(t) * 20), b = round(z + sin(t) * 20); if (min(abs(a - x), abs(b - z)) > 2) { put(a, y + 1, b, n % 3 ? ID.leaves : Q); if (n % 3 === 0) put(a, y + 2, b, ID.lantern) } }
  // the keep: a round house of white stone held by roots, one hall below and one above
  drum(x, z, y, y + 17, h => 8.4 + (h < y + 2 ? 0.7 : h === y + 9 || h === y + 17 ? 0.8 : 0), (i, h, k, in_) => {
    const u = h - y, rib = abs(round(atan2(k, i) / PI * 4) - atan2(k, i) / PI * 4) < 0.13, shell = in_ < 1.5
    return u === 0 ? (floor(hypot(i, k)) % 3 ? Q : ID.cyan) : u === 9 || u === 17 ? shell ? G : ID.planks : !shell ? ID.air : rib ? W : u % 9 > 2 && u % 9 < 7 ? ID.glass : Q
  })
  for (const s of [-1, 1]) for (let d = 6; d < 11; d++) fill(x - 1, y + 1, z + s * d, x + 1, y + 4, z + s * d, (a, h) => h === y + 4 && a !== x ? undefined : ID.air)
  for (const s of [-1, 1]) for (const e of [-1, 1]) { fill(x + e * 2, y + 1, z + s * 9, x + e * 2, y + 4, z + s * 9, Q); put(x + e * 2, y + 5, z + s * 9, ID.lantern) }
  // the great tree: it grows through both halls and spreads over everything
  drum(x, z, y + 1, y + 34, h => 1.6 + 1.3 * max(0, (h - y - 14) / 5 * (h < y + 19) + (h >= y + 19)) * (1 - max(0, h - y - 19) / 30), W)
  for (let n = 0; n < 9; n++) {   // its boughs, each with a crown of its own
    const t = n / 9 * 2 * PI + 0.3, far = 8 + 3 * hash(n, 5, 1), up = y + 24 + floor(hash(n, 6, 1) * 7), r = 5 + 2 * hash(n, 7, 1)
    for (let d = 0; d <= far; d += 0.5) { const a = round(x + cos(t) * d), b = round(z + sin(t) * d), h = round(up + d * 0.5); fill(a, h, b, a, h + 1, b, W) }
    crown(x + cos(t) * far, up + far * 0.5 + 1, z + sin(t) * far, r)
  }
  crown(x, y + 36, z, 9)
  function crown(a, h, b, r) { const n = Math.ceil(r); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) { const d = hypot(i, j * 1.6, k), p = round(a) + i, q = round(h) + j, s = round(b) + k; if (d < r - hash(p, q, s) * 1.3 && get(p, q, s) === ID.air) put(p, q, s, d > r - 2 && hash(p, q + 3, s) < 0.035 ? L : ID.canopy) } }
  // four slender towers, bridges from them to the upper hall
  for (const [i, k, high] of [[1, 1, 22], [-1, 1, 18], [1, -1, 18], [-1, -1, 25]]) {
    const a = x + i * 13, b = z + k * 13
    for (let d = 5; d < 13; d++) for (const o of [0, 1]) { put(x + i * (d + o), y + 9, z + k * d, Q); put(x + i * (d + 1 + o), y + 10, z + k * (d - 1), d % 2 ? ID.fence : ID.air); fill(x + i * (d + o), y + 10, z + k * d, x + i * (d + o), y + 12, z + k * d, ID.air) }
    drum(a, b, y - 1, y + high, h => 2.7 + (h < y + 2 ? 0.8 : h > y + high - 2 ? 0.8 : 0), (p, h, q, in_) => { const u = h - y; return in_ > 1.2 ? u % 9 === 0 && !(p === 0 && q === -1) ? ID.planks : ID.air : u % 9 === 8 || u > high - 1 ? G : (abs(p) < 1 || abs(q) < 1) && u % 9 > 2 && u % 9 < 6 ? ID.glass : Q })
    drum(a, b, y + high + 1, y + high + 13, h => 3.7 * (1 - (h - y - high - 1) / 12.5) ** 0.8, (p, h) => (h - y - high) % 4 === 0 ? ID.lime : C); fill(a, y + high + 13, b, a, y + high + 14, b, G)
    fill(a - i * 3, y + 1, b, a - i * 2, y + 2, b, ID.air); fill(a - i * 3, y + 10, b - k, a - i * 2, y + 11, b - k * 2, ID.air); fill(a - i * 2, y + 10, b - k * 3, a - i, y + 11, b - k * 2, ID.air)
    for (let h = y + 1; h <= y + 18 && h < y + high; h++) { put(a, h, b, ID.log); put(a, h, b - 1, ID.ladder + 3) } put(a, y + 5, b + 1, L); put(a, y + 14, b + 1, L)
  }
  // what is in the halls, and what sleeps under them
  for (const s of [-1, 1]) { put(x + s * 5, y + 1, z + 4, ID.lantern); put(x + s * 5, y + 1, z - 4, ID.lantern); put(x + s * 6, y + 1, z, s > 0 ? ID.chest1 : ID.chest); put(x + s * 6, y + 10, z + 1, ID.bookshelf); put(x + s * 6, y + 10, z - 1, ID.bookshelf); put(x + s * 6, y + 10, z, ID.chest2) }
  put(x, y + 10, z - 6, ID.enchanter); put(x, y + 8, z + 3, L); put(x, y + 8, z - 3, L); put(x, y + 16, z + 3, L); put(x, y + 16, z - 3, L)
  for (let h = y + 1; h <= y + 9; h++) { put(x - 4, h, z + 5, ID.log); put(x - 4, h, z + 4, ID.ladder + 3) }
  room(x - 7, y - 9, z - 7, x + 7, y - 2, z + 7, brick); fill(x - 6, y - 8, z - 6, x + 6, y - 3, z + 6, (a, h, b) => hash(a, h, b + 3) < 0.05 ? ID.cobweb : undefined)
  for (let h = y - 8; h <= y; h++) { put(x + 4, h, z + 5, W); put(x + 4, h, z + 4, ID.ladder + 3) }
  put(x - 6, y - 8, z + 6, ID.chest3); put(x + 6, y - 8, z - 6, ID.chest3); put(x, y - 8, z + 6, L); nest(x, y - 8, z, 'spider')
}

// the faces over the village, from above to below: a digit is how far it stands out of the rock, x a dark line, o an eye
/** Cliffwater: a village on a small river, under the mountain that keeps the sea away from it. The houses are in isles.js. */
export function cliffwater({ get, put, fill, drum, top, hash, ID }) {
  const { x, z, y } = ISLES.meadow.flat[0], clear = (a, b, h) => fill(a, h + 1, b, a, h + 4, b, (i, u, k) => built(get(i, u, k)) ? undefined : ID.air), built = id => ![ID.air, ID.grass, ID.dirt, ID.stone, ID.sand, ID.gravel].includes(id)
  // the river: it falls down the cliff, runs round the houses and out to the south
  const way = [[36, 4], [30, 6], [27, 14], [18, 20], [6, 21], [-3, 25], [-5, 33], [-1, 42]], bed = new Map()
  for (let n = 1; n < way.length; n++) for (let t = 0; t <= 1; t += 0.03) { const [a, b] = way[n - 1], [c, d] = way[n], i = a + (c - a) * t, k = b + (d - b) * t, w = 2 + 0.8 * sin(n * 2 + t * 5); for (let p = -4; p <= 4; p++) for (let q = -4; q <= 4; q++) { const e = hypot(p, q) - w, key = `${round(x + i + p)},${round(z + k + q)}`; if (e < 1.5) bed.set(key, min(bed.get(key) ?? 9, e)) } }
  for (const [key, e] of bed) { const [a, b] = key.split(',').map(Number), g = top(a, b); if (g < y - 3) continue
    if (e < 0) { clear(a, b, y - 1); fill(a, y - 1, b, a, max(g, y), b, (_, h) => h < y ? ID.water : ID.air); fill(a, y - 4, b, a, y - 2, b, (_, h) => h < y - 2 ? ID.stone : hash(a, 51, b) < 0.4 ? ID.gravel : ID.sand) } else if (abs(g - y) < 3) put(a, g, b, hash(a, 52, b) < 0.3 ? ID.gravel : hash(a, 53, b) < 0.5 ? ID.sand : ID.grass) }
  { let a = x + 34; while (a < x + 52 && top(a, z + 4) < y + 10) a++   // the fall, in a cleft of the rock
    const g = top(a, z + 4); for (let i = x + 34; i <= a; i++) for (let k = 2; k <= 6; k++) { const t = top(i, z + k); if (t >= y && i < a) fill(i, y - 1, z + k, i, t + 3, z + k, (_, h) => h < y ? ID.water : ID.air) }
    fill(a, y - 1, z + 3, a, g, z + 5, (_, h) => h < g ? ID.falls : ID.water); fill(a + 1, y - 1, z + 2, a + 1, g, z + 6, ID.stone); fill(a, y, z + 2, a, g, z + 2, ID.mossycobblestone); fill(a, y, z + 6, a, g, z + 6, ID.mossycobblestone) }
  // a bridge, bent like a back
  for (const [a, b] of [[x + 6, z + 21]]) for (let k = -5; k <= 5; k++) { const h = y + (abs(k) < 3 ? 1 : 0); fill(a - 1, h, b + k, a + 1, h, b + k, abs(k) === 5 ? ID.cobblestone : ID.planks); fill(a - 1, h + 1, b + k, a + 1, h + 3, b + k, ID.air); if (abs(k) < 4) for (const s of [-2, 2]) { put(a + s, h, b + k, ID.log); put(a + s, h + 1, b + k, ID.fence) } }
  // lanes of worn gravel that follow no ruler
  for (const lane of [[[0, 4], [3, 14], [6, 27], [10, 40]], [[-4, 0], [-16, 6], [-28, 4], [-42, 8]], [[0, -4], [-2, -14], [2, -19]], [[4, 0], [13, 0], [26, -4]]]) for (let n = 1; n < lane.length; n++) for (let t = 0; t <= 1; t += 0.04) { const [a, b] = lane[n - 1], [c, d] = lane[n]; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const i = round(x + a + (c - a) * t + p), k = round(z + b + (d - b) * t + q), g = top(i, k); if (get(i, g, k) === ID.grass && hash(i, 54, k) < 0.8) put(i, g, k, hash(i, 55, k) < 0.25 ? ID.cobblestone : ID.gravel) } }
  // the long hall: a foot of stone, beams, a steep roof, and at its end a tower with a bell
  { const b = z - 24, w = 8, d = 4
    for (let i = -w; i <= w; i++) for (let k = -d; k <= d; k++) { const g = min(top(x + i, b + k), y); fill(x + i, g, b + k, x + i, y, b + k, ID.cobblestone) }
    fill(x - w, y + 1, b - d, x + w, y + 6, b + d, (a, h, k) => { const i = abs(a - x), e = abs(k - b), u = h - y; return i < w && e < d ? u === 4 && abs(a - x) % 4 === 2 && e === 0 ? ID.glowstone : ID.air : u < 3 && !(e === d && i % 4 === 0) ? ID.cobblestone : i === w && e === d || i % 4 === 0 && e === d ? ID.log : u > 2 && u < 5 && (i + e) % 4 === 2 ? ID.glass : ID.planks })
    fill(x - w + 1, y, b - d + 1, x + w - 1, y, b + d - 1, ID.planks)
    for (let n = 0; n <= d + 1; n++) for (const s of [-1, 1]) fill(x - w - 1, y + 6 + n, b + s * (d + 1 - n), x + w + 1, y + 6 + n, b + s * (d + 1 - n), n % 3 === 2 ? ID.log : ID.brick); fill(x - w, y + 7, b - d, x + w, y + 6 + d, b + d, (a, h, k) => abs(k - b) >= d + 7 - (h - y) ? undefined : abs(a - x) === w ? ID.planks : ID.air)
    fill(x - 1, y + 1, b + d, x + 1, y + 3, b + d, ID.air); for (const s of [-1, 1]) put(x + s * 2, y + 3, b + d + 1, ID.lantern)
    fill(x - 6, y + 1, b, x - 2, y + 1, b, ID.wall); put(x + 5, y + 1, b - 3, ID.chest2); put(x + 3, y + 1, b - 3, ID.chest2); for (const i of [-6, -5, 6]) put(x + i, y + 1, b - 3, ID.bookshelf)
    const t = x + 13; fill(t - 2, y - 2, b - 2, t + 2, y + 15, b + 2, (a, h, k) => { const i = abs(a - t), e = abs(k - b), u = h - y; return i < 2 && e < 2 ? u < 1 ? ID.cobblestone : u === 11 ? ID.planks : ID.air : u > 11 && u < 15 ? i === 2 && e === 2 ? ID.log : ID.air : u < 9 ? hash(a, h, k) < 0.3 ? ID.mossycobblestone : ID.cobblestone : ID.planks })
    for (let n = 0; n < 4; n++) fill(t - 3 + n, y + 16 + n, b - 3 + n, t + 3 - n, y + 16 + n, b + 3 - n, ID.brick); put(t, y + 15, b, ID.fence); put(t, y + 14, b, ID.fakegoldblock); fill(t, y + 1, b + 2, t, y + 2, b + 2, ID.air); for (let h = y + 1; h <= y + 11; h++) put(t + 1, h, b - 1, ID.ladder + 2) }
  // a stall that sells what the river gives
  { const a = x - 6, b = z + 18; fill(a, y, b, a + 4, y + 3, b + 3, (i, h, k) => h === y ? ID.planks : h === y + 3 ? (i - a) % 2 ? ID.wool : ID.brown : (i === a || i === a + 4) && (k === b || k === b + 3) ? ID.fence : k === b && h === y + 1 ? ID.wall : ID.air); put(a + 1, y + 1, b + 3, ID.chest + 1); put(a + 3, y + 1, b + 3, ID.furnace) }
  // lamps by the lanes, trees between the houses and up to the rock, stones that once fell from it
  for (const [i, k] of [[-14, 3], [-26, 6], [13, 2], [2, 12], [9, 27], [-4, -17], [6, -17], [24, -2]]) { const g = top(x + i, z + k); fill(x + i, g + 1, z + k, x + i, g + 3, z + k, ID.fence); put(x + i, g + 4, z + k, ID.lantern) }
  const tree = (a, b, n) => { const g = top(a, b), high = 5 + floor(hash(a, 56, b) * 3), of = n % 3 ? ID.leaves : ID.cherry, r = 2.7 + hash(a, 57, b); if (get(a, g, b) !== ID.grass || get(a, g + 1, b) !== ID.air) return; for (let i = -4; i <= 4; i++) for (let j = -2; j <= 3; j++) for (let k = -4; k <= 4; k++) if (hypot(i, j * 1.3, k) < r - 0.7 * hash(a + i, g + j, b + k) && get(a + i, g + high + j, b + k) === ID.air) put(a + i, g + high + j, b + k, of); fill(a, g + 1, b, a, g + high, b, ID.log) }
  ;[[-27, -8], [-28, 11], [-13, -21], [-22, -23], [22, -20], [28, -12], [30, -2], [13, 28], [-13, 22], [-22, 25], [24, 23], [-32, -3], [30, 20], [-5, -33], [15, -33], [3, -4]].forEach(([i, k], n) => tree(x + i, z + k, n))
  for (let n = 0; n < 12; n++) { const a = round(x + 33 + 6 * hash(n, 58, 1)), b = round(z - 30 + n * 5.4), g = top(a, b), r = 1.2 + 1.6 * hash(n, 59, 1); if (abs(b - z - 4) < 6) continue; for (let i = -3; i <= 3; i++) for (let j = -1; j <= 2; j++) for (let k = -3; k <= 3; k++) if (hypot(i, j, k) < r) put(a + i, g + j, b + k, hash(a + i, j, b + k) < 0.4 ? ID.mossycobblestone : ID.stone) }
}

export function skullisle({ get, put, fill, drum, top, hash, ID }) {
  const { x, z, y } = ISLES.west.flat[0], c = z + 5, B = ID.sandstone, Y = ID.yellow
  // the head, looking north to the first island: a round skull on a narrow face
  const out = (i, h, k) => min(hypot(i / 14, (h - 22) / 13.4, k / 13.5), h < 0 || h > 18 ? 9 : ((abs(i) / (8.6 + h * 0.12)) ** 3 + (abs(k + 1) / 10.5) ** 3) ** (1 / 3)), in_ = (i, h, k) => min(hypot(i / 12, (h - 22) / 11.4, k / 11.5), h < 0 || h > 18 ? 9 : ((abs(i) / 7.4) ** 3 + (abs(k + 1) / 9) ** 3) ** (1 / 3))
  for (let h = -3; h <= 37; h++) for (let i = -15; i <= 15; i++) for (let k = -15; k <= 15; k++) {
    if (out(i, max(0, h), k) > 1) continue
    const eye = hypot((abs(i) - 5.6) / 3.3, (h - 19) / 3.5), nose = abs(i) <= 1 + (h < 13) && h > 10 && h < 15, door = abs(i) < 4 && h > 0 && h < 7 - (abs(i) > 2), scarf = h > 27.5 - i * 0.12 + (k > 0 ? -2 - k * 0.2 : 0), a = x + i, b = c + k, crack = abs(sin(i * 0.9 + h * 0.35) + sin(h * 0.8 - i * 0.3)) < 0.06 && hash(i, 9, h >> 2) < 0.6
    put(a, y + h, b, h <= 0 ? h === 0 && in_(i, 1, k) < 1 ? (i + k) % 5 && i % 4 ? ID.planks : ID.black : ID.cobblestone : in_(i, h, k) < 1 ? ID.air : k < 0 && (eye < 1 || nose || door) ? ID.air : scarf ? (floor(i * 0.5 + h * 0.4 + k * 0.3) % 5 === 0 ? ID.orange : Y) : k < 0 && eye < 1.3 ? ID.brown : crack ? ID.stone : hash(a, h, b) < 0.14 ? ID.quartzblock : B)
  }
  for (const i of [-3, -1, 1, 3]) fill(x + i, y + 5, c - 11, x + i, y + 6, c - 11, ID.quartzblock)   // teeth over the way in
  for (const s of [-1, 1]) drum(x + s * 5.6 | 0, c - 6, y + 14, y + 14, 2.4, ID.glowstone)   // fires behind its eyes
  // the knot at its side, two ends in the wind
  drum(x - 15, c + 3, y + 23, y + 27, h => 2.8 - abs(h - y - 25) * 0.4, Y)
  for (const [up, way] of [[0.75, 1], [-0.7, 1.15]]) for (let d = 0; d < 12; d++) { const a = round(x - 16 - d * way), h = round(y + 25 + up * d + 1.6 * sin(d / 3)), w = d > 9 ? 0 : 1; fill(a - 1, h - w, c + 2, a, h + w, c + 4 + (d % 4 === 0), (_, j) => j === h - w && d > 1 ? ID.orange : Y) }
  // the hall in it: a seat for who calls himself the king of the pirates, and what he took
  fill(x - 1, y + 1, c + 6, x + 1, y + 1, c + 7, ID.black); fill(x - 1, y + 2, c + 7, x + 1, y + 5, c + 7, (a, h) => a === x && h < y + 5 ? ID.purple : ID.black); put(x, y + 2, c + 6, ID.purple)
  for (const s of [-1, 1]) { put(x + s * 3, y + 1, c + 7, ID.chest2); put(x + s * 5, y + 1, c + 5, ID.chest); put(x + s * 4, y + 1, c + 6, ID.fakegoldblock); put(x + s * 6, y + 1, c - 5, ID.campfire); fill(x + s * 7, y + 8, c - 1, x + s * 7, y + 12, c + 1, (a, h, b) => h === y + 10 && b === c ? ID.wool : ID.black) }
  for (const [i, k] of [[-6, 3], [6, 3], [-6, -4], [6, -4], [0, -2]]) { fill(x + i, y + 13, c + k, x + i, y + 34, c + k, (a, h, b) => get(a, h, b) === ID.air ? ID.fence : undefined); put(x + i, y + 12, c + k, ID.glowstone) }   // lamps on long chains
  fill(x, y + 1, c - 12, x, y + 1, c - 12, ID.air)
  // the town at its foot: crooked towers with lit windows, stairs of roofs, rocks around it all
  const WALLS = [B, ID.brick, ID.planks, ID.wall, ID.orange]
  for (let n = 0; n < 26; n++) {
    const t = PI * (0.62 + 1.76 * n / 25) - PI / 2 + PI, far = 14.5 + 4 * hash(n, 11, 2), a = round(x + sin(t) * far), b = round(c - cos(t) * far * -1), w = 1 + (hash(n, 12, 2) < 0.45), g = min(top(a, b), y + 1), high = 4 + floor(hash(n, 13, 2) * 7), of = WALLS[floor(hash(n, 14, 2) * 5)]
    if (g < 23 || abs(a - x) < 5 && b < c) continue
    fill(a - w, g - 2, b - w, a + w, g + high, b + w, (i, h, k) => max(abs(i - a), abs(k - b)) < w && h > g ? ID.air : h === g + high ? (i + k) % 2 ? of : ID.air : (i === a || k === b) && (h - g) % 3 === 2 ? ID.glowstone : of)
    fill(a, g + 1, b - w, a, g + 2, b - w, ID.air); if (n % 6 === 1) put(a, g + 1, b, ID.chest1)
  }
  for (let n = 0; n < 34; n++) { const t = n / 34 * 2 * PI, far = 21 + 5 * hash(n, 15, 2), a = round(x + cos(t) * far), b = round(z + 2 + sin(t) * far), r = 1.4 + 2.2 * hash(n, 16, 2), g = top(a, b); if (b < z - 14 && abs(a - x) < 6) continue; const q = Math.ceil(r); for (let i = -q; i <= q; i++) for (let j = -2; j <= q * 2; j++) for (let k = -q; k <= q; k++) if (hypot(i, j * 0.6, k) < r) put(a + i, g + j, b + k, hash(a + i, g + j, b + k) < 0.3 ? ID.cobblestone : ID.stone) }
  for (let b = c - 13; b > z - 34; b--) { const g = top(x, b); fill(x - 1, max(g, 25), b, x + 1, max(g, 25), b, g > 24 ? ID.gravel : ID.planks); if (g <= 24 && b % 4 === 0) for (const s of [-1, 1]) { fill(x + s * 2, g, b, x + s * 2, 26, b, ID.log); put(x + s * 2, 27, b, ID.lantern) } }   // a way down to its landing
}
