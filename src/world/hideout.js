// Orochimaru's hideout: a way down that nobody sees until they are sent, a maze under the sea between the Elf Forest and the Mushroom Isle, and at its end the hall where he waits. Called by generate() in land.js, after the caves.
import { hash } from './island.js'

const { abs, atan2, floor, hypot, max, min, PI, round, sqrt } = Math
const N = 11, STEP = 6, X0 = 190, Z0 = 423, F = 8, HIGH = 4   // the maze: cells a side, blocks from one to the next (three wide, three of wall), its corner, where feet stand, how high the ways are
const FROM = [0, 1], TO = [10, 6], ROOMS = [[2, 0, 'cells'], [6, 0, 'books'], [9, 1, 'tanks'], [1, 4, 'beds'], [4, 3, 'snakes'], [7, 4, 'shrine'], [0, 8, 'store'], [4, 7, 'table'], [8, 9, 'graves']]   // each takes two by two cells
/** door: where the ground opens, hall: the great one, boss: where he waits and which way he looks, side: the room where the other one is, gate: what stands there and is open while somebody is sent [x, y, z, id], seal: the same places as they are when nobody is, breach: what the last blow tears open, up to the light, the same way. The last three are filled once the land is made. */
export const HIDEOUT = { door: [173, 30, 442], hall: { x: 275, y: 5, z: 462, r: 20 }, boss: [284, 5, 462], look: PI / 2, side: { x: 275, y: 5, z: 436 }, maze: { x: X0, z: Z0, wide: (N - 1) * STEP + 3, y: F }, gate: [], seal: [], breach: [] }
/** Whether a place is in it, the way down and the walls too: nothing of the wild comes there, and nobody digs. */
export const inHideout = (x, y, z) => y < 27 && (x > 171 && x < 191 && z > 426 && z < 446 && y > 5 || y < F + HIGH + 2 && x > X0 - 3 && x < X0 + HIDEOUT.maze.wide + 5 && z > Z0 - 3 && z < Z0 + HIDEOUT.maze.wide + 2 || y < 22 && hypot(x - 275, z - 462) < 23 || y < 12 && abs(x - 275) < 7 && z > 429 && z < 446)

/** Which cells are joined: open[i + j * N] holds bits, 1 to the east, 2 to the south. The same every time. way: the cells from the beginning to the end. */
export function plan() {
  const open = new Uint8Array(N * N), seen = new Set(), at = (i, j) => i + j * N, join = (i, j, a, b) => { if (a !== i) open[at(min(i, a), j)] |= 1; else open[at(i, min(j, b))] |= 2 }, stack = [FROM]
  seen.add(at(...FROM))
  for (const [i, j] of ROOMS) { join(i, j, i + 1, j); join(i, j + 1, i + 1, j + 1); join(i, j, i, j + 1); join(i + 1, j, i + 1, j + 1) }
  const joined = (i, j, a, b) => a !== i ? open[at(min(i, a), j)] & 1 : open[at(i, min(j, b))] & 2, beside = (i, j) => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N)
  for (let n = 0; stack.length; n++) {
    const [i, j] = stack.at(-1); for (const [a, b] of beside(i, j)) if (joined(i, j, a, b) && !seen.has(at(a, b))) { seen.add(at(a, b)); stack.push([a, b]) }
    const on = beside(...stack.at(-1)).filter(([a, b]) => !seen.has(at(a, b))); if (!on.length) { stack.pop(); continue }
    const [c, d] = stack.at(-1), [a, b] = on[floor(hash(n, 61, c * 31 + d) * on.length)]; join(c, d, a, b); seen.add(at(a, b)); stack.push([a, b])
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (const [a, b] of [[i + 1, j], [i, j + 1]]) if (a < N && b < N && hash(i, 67, j * 7 + a - i) < 0.09) join(i, j, a, b)   // a few rings: not every wrong turn is a dead end
  const came = new Map([[at(...FROM), null]]), line = [FROM]; for (const [i, j] of line) for (const [a, b] of beside(i, j)) if (joined(i, j, a, b) && !came.has(at(a, b))) { came.set(at(a, b), [i, j]); line.push([a, b]) }
  const way = []; for (let c = TO; c; c = came.get(at(...c))) way.unshift(c)
  return { open, joined, way, reached: came.size }
}

export function hideout({ get, put, top, ID }) {
  const { gate, seal, breach, hall, side } = HIDEOUT; gate.length = seal.length = breach.length = 0
  const air = new Set(), key = (x, y, z) => x + z * 512 + y * 262144, carve = (x, y, z) => { if (get(x, y, z) !== ID.bedrock) air.add(key(x, y, z)) }, room = (x0, y0, z0, x1, y1, z1) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) carve(x, y, z) }
  const { open, way } = plan(), X = i => X0 + i * STEP, Z = j => Z0 + j * STEP, right = new Set(way.map(([i, j]) => i + j * N))
  // the way down: east under the grass, a landing, north, and in
  for (let k = 0; k <= 14; k++) room(173 + k, 30 - k, 441, 173 + k, 33 - k, 443)
  room(186, 16, 441, 188, 20, 443); for (let m = 1; m <= 8; m++) room(186, 16 - m, 441 - m, 188, 20 - m, 441 - m); room(186, F, Z(1), 189, F + 3, 433)
  // the maze
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X(i), z = Z(j); room(x, F, z, x + 2, F + HIGH - 1, z + 2); if (open[i + j * N] & 1) room(x + 3, F, z, x + 5, F + HIGH - 1, z + 2); if (open[i + j * N] & 2) room(x, F, z + 3, x + 2, F + HIGH - 1, z + 5) }
  for (const [i, j] of ROOMS) room(X(i), F, Z(j), X(i) + 8, F + HIGH, Z(j) + 8)
  // three steps down into the hall, a dome, and the room beside it
  for (let n = 0; n < 7; n++) { const y = max(5, F - max(0, n - 2)); room(X(TO[0]) + 3 + n, y, Z(TO[1]), X(TO[0]) + 3 + n, y + 4, Z(TO[1]) + 2) }
  for (let q = -20; q <= 20; q++) for (let p = -20; p <= 20; p++) { const d = hypot(p, q); if (d <= 20) room(275 + p, 5, 462 + q, 275 + p, min(19, 9 + round(10 * sqrt(1 - (d / 20.5) ** 2)), top(275 + p, 462 + q) - 5), 462 + q) }
  room(side.x - 5, 5, side.z - 5, side.x + 5, 9, side.z + 5); room(side.x - 2, 5, side.z + 6, side.x + 2, 8, 445)
  // every way has a skin of its own, so that no sand falls in and no water comes through; what lies over the first steps stays as it grew and is only written down
  const skin = (x, y, z) => { const r = hash(x, y + 300, z); return y === F - 1 && r < 0.3 ? ID.darkplanks : r < 0.42 ? ID.stonebricks : r < 0.62 ? ID.cobbleddeepslate : r < 0.7 ? ID.mossycobblestone : r < 0.74 ? ID.purple : ID.deepslate }
  for (const c of air) { const y = floor(c / 262144), z = floor(c / 512) % 512, x = c % 512; for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const h = y + b; if (!air.has(key(x + a, h, z + d)) && h < 26 && h > 0) put(x + a, h, z + d, skin(x + a, h, z + d)) } }
  for (const c of air) { const y = floor(c / 262144), z = floor(c / 512) % 512, x = c % 512; if (y > 25) gate.push([x, y, z, ID.air]); else put(x, y, z, ID.air) }
  // the entrance: a wide frame of dark stone over the first steps, a snake on either side with its head raised, fires, and a path of slabs before it
  { const [gx, gy, gz] = HIDEOUT.door, has = new Set(gate.map(([x, y, z]) => key(x, y, z))), at = (x, y, z, id) => { if (has.has(key(x, y, z))) return; has.add(key(x, y, z)); gate.push([x, y, z, id]) }
    for (let x = gx - 3; x <= gx + 7; x++) for (let z = gz - 5; z <= gz + 5; z++) for (let y = gy; y < gy + 9; y++) {   // whatever grows there makes room
      const s = abs(z - gz), k = x - gx, wall = s > 1 && s < 4 && k >= 0 && k < 7 && y < gy + 5, lintel = s < 5 && k >= 0 && k < 7 && y >= gy + 4 && y < gy + 6 - (s === 4 ? 1 : 0), crest = k === 0 && y >= gy + 6 && s < 4 - (y - gy - 6)
      const body = s === 5 && k < 0 && y < gy + 5 && (y < gy + 2 || k === -1), head = s === 5 && y >= gy + 4 && y < gy + 6 && k < 0
      at(x, y, z, head ? y === gy + 5 && k === -3 ? ID.yellow : ID.lilac : body ? ID.lilac : crest ? y === gy + 7 && s === 0 ? ID.yellow : ID.purple : wall || lintel ? hash(x, y, z) < 0.25 ? ID.purple : hash(x, y, z) < 0.6 ? ID.cobbleddeepslate : ID.deepslate : k === -2 && s === 3 && y === gy ? ID.netherrack : k === -2 && s === 3 && y === gy + 1 ? ID.fire : ID.air)
    }
    for (let k = -3; k < 0; k++) for (let p = -2; p <= 2; p++) at(gx + k, gy - 1, gz + p, (k + p) % 2 ? ID.deepslate : ID.stonebricks)
  }
  // light: a lantern in every cell of the right way, now and then one elsewhere; who looks at the floor finds the scales of a snake that lead to him
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X(i) + 1, z = Z(j) + 1, on = right.has(i + j * N); if (on || hash(i, 71, j) < 0.45) put(x, F + HIGH - 1, z, ID.lantern); if (on) put(x, F - 1, z, ID.purple); else if (hash(i, 72, j) < 0.25) put(x + 1, F, z + 1, ID.cobweb) }
  for (const [x, y, z] of [[180, 26, 442], [187, 20, 442], [187, 13, 438], [187, 11, 431]]) if (!get(x, y, z)) put(x, y, z, ID.lantern)
  for (const [i, j, what] of ROOMS) furnish(what, X(i), F, Z(j), put, ID)
  // the hall: a floor with a coiled snake, pillars, fires, and the head of a snake behind him
  for (let q = -20; q <= 20; q++) for (let p = -20; p <= 20; p++) { const d = hypot(p, q); if (d > 20) continue; const coil = abs(d - 3 - ((atan2(q, p) + PI) / (2 * PI) + floor(d / 5)) * 5 % 15) < 0.9; put(275 + p, 4, 462 + q, coil && d < 17 ? ID.purple : d > 17 ? ID.darkplanks : (p + q) % 2 ? ID.deepslate : ID.stonebricks) }
  for (let n = 0; n < 12; n++) { const a = (n + 0.5) * PI / 6, x = 275 + round(Math.cos(a) * 17), z = 462 + round(Math.sin(a) * 17); for (let y = 5; y < 13; y++) if (!get(x, y, z)) put(x, y, z, y === 9 ? ID.purple : ID.deepslate); const bx = 275 + round(Math.cos(a) * 15), bz = 462 + round(Math.sin(a) * 15); put(bx, 9, bz, ID.glowstone) }
  for (let y = 5; y < 14; y++) for (let q = -4; q <= 4; q++) for (let p = 0; p < 4; p++) { const d = hypot(q, (y - 9) * 0.95); if (d > 4.6 - p * 0.2) continue; const jaw = y > 5 && y < 9 && abs(q) < 3 && p < 3; put(295 - p, y, 462 + q, jaw ? ID.air : y === 11 && abs(q) === 2 && p === 3 ? ID.yellow : y === 9 && abs(q) === 2 && p === 3 ? ID.quartzblock : ID.lilac) }
  for (const [p, q] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) put(side.x + p, 5, side.z + q, ID.bookshelf); for (const p of [-3, 0, 3]) { put(side.x + p, 5, side.z - 5, ID.enchanter); put(side.x + p, 9, side.z, ID.lantern) }
  // what the last blow tears open: a shaft up to the light, and the rubble in it lies like a winding stair
  const high = top(hall.x, hall.z) + 1
  for (let y = 5; y <= high + 1; y++) for (let q = -6; q <= 6; q++) for (let p = -6; p <= 6; p++) {
    const d = hypot(p, q); if (d > 6.2) continue
    const turn = (atan2(q, p) + PI) / (2 * PI) * (high - 4), on = floor(turn) + 5, step = d > 2.6 && y <= on && y > on - 3 && y < high + 1, was = get(hall.x + p, y, hall.z + q), id = step ? hash(p, y, q) < 0.5 ? ID.cobblestone : ID.stone : ID.air
    if (was !== id && was !== ID.bedrock) breach.push([hall.x + p, y, hall.z + q, id])
  }
}

function furnish(what, x, y, z, put, ID) {
  const all = f => { for (let k = 0; k < 9; k++) for (let i = 0; i < 9; i++) f(i, k) }, at = (i, h, k, id) => put(x + i, y + h, z + k, id)
  at(4, 4, 4, ID.lantern)
  if (what === 'cells') all((i, k) => { if (k === 3 || k === 5) { if (i % 3 !== 1) for (let h = 0; h < 3; h++) at(i, h, k, ID.post) } else if ((i === 2 || i === 5) && (k < 3 || k > 5)) for (let h = 0; h < 5; h++) at(i, h, k, ID.stonebricks); else if (i % 3 === 0 && (k === 0 || k === 8)) at(i, 0, k, ID.hay) })
  if (what === 'books') all((i, k) => { if ((k === 1 || k === 7) && i !== 4) for (let h = 0; h < 3; h++) at(i, h, k, ID.bookshelf); if (k === 4 && (i === 3 || i === 5)) at(i, 0, k, ID.table) })
  if (what === 'tanks') for (const [i, k] of [[1, 1], [4, 1], [7, 1], [1, 7], [4, 7], [7, 7]]) for (let h = 0; h < 4; h++) at(i, h, k, h === 0 || h === 3 ? ID.ironblock : h === 1 ? ID.lime : ID.glass)
  if (what === 'beds') for (const k of [1, 4, 7]) for (const i of [0, 8]) at(i, 0, k, ID.wool)
  if (what === 'snakes') all((i, k) => { const d = hypot(i - 4, k - 4); if (d > 2.4 && d < 3.5 && !(i === 4 || k === 4)) at(i, 0, k, ID.stonebricks); if (d < 1.2) at(i, -1, k, ID.lime) })
  if (what === 'shrine') { for (let h = 0; h < 4; h++) at(4, h, 7, h === 3 ? ID.yellow : ID.lilac); for (const i of [2, 6]) { at(i, 0, 7, ID.purple); at(i, 1, 7, ID.lantern) } }
  if (what === 'store') { for (const [i, k] of [[1, 1], [2, 1], [7, 7], [7, 6]]) at(i, 0, k, ID.log); at(7, 0, 1, ID.chest); at(1, 0, 7, ID.chest) }
  if (what === 'table') { for (let i = 2; i < 7; i++) { at(i, 0, 4, ID.darkplanks); at(i, 0, 2, ID.slab); at(i, 0, 6, ID.slab) } at(8, 0, 8, ID.chest) }
  if (what === 'graves') for (const i of [1, 4, 7]) for (const k of [1, 7]) { at(i, 0, k, ID.stonebricks); at(i, 1, k, ID.stoneslab) }
}
/** The ground as it is while nobody was sent. Called when all that grows is there. */
export function closeUp(get) { const { gate, seal } = HIDEOUT; seal.length = 0; for (let i = gate.length; i--;) { const [x, y, z, id] = gate[i], is = get(x, y, z); if (is === id) gate.splice(i, 1); else seal.push([x, y, z, is]) } }
