// Three places, each too large for isles.js: the palace of Alabasta, the castle of the elves in their great tree, and Hachinosu, the skull in the sea. Called by wilds() in isles.js, with its tools.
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
