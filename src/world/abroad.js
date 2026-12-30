// What lies beyond the border, as faces: the bed of the sea as it goes on from ours, and the islets (offing() in land.js). land.worker.js makes it while it has nothing else to do.
import { BEYOND, BLOCKS, H, LEVEL, ROAM, SIDES, TILES, W, at } from './land.js'
import { SEA } from './spot.js'

/** Block by block like the land, in pieces of 64. A row of the same blocks at the same height is one face. Yields after each row, with a piece whenever one is done: { at, n, uv, index, low, top: the corners of the box it fills }, or nothing. */
export function* abroad(blocks, { high, real, woods }) {
  const parts = new Map(), bright = y => y > SEA ? 1 : Math.max(0, 15 - 2 * (SEA + 1 - y)) / 15, ours = (x, z) => x >= 0 && z >= 0 && x < W && z < W
  /** A face: its first corner, its two edges, the way it looks, its picture. */
  const face = (x, y, z, [ux, uy, uz], [vx, vy, vz], side, tile, sky) => {
    const key = (x >> 6) + ',' + (z >> 6), p = parts.get(key) || { at: [], n: [], uv: [], index: [] }; parts.set(key, p); const n = SIDES[side].n, c = p.at.length / 3, wall = !n[1]
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = [x + ux * i + vx * j, y + uy * i + vy * j, z + uz * i + vz * j]; p.at.push(...q); p.n.push(...n); p.uv.push(...(wall ? [n[0] ? q[2] : q[0], q[1]] : [q[0], q[2]]), tile, sky) }
    p.index.push(c, c + 1, c + 2, c, c + 2, c + 3)
  }
  function* done() { for (const p of parts.values()) { const low = [1e9, 1e9, 1e9], top = [-1e9, -1e9, -1e9]; p.at.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); top[i % 3] = Math.max(top[i % 3], v) }); yield { low, top, at: Float32Array.from(p.at), n: Float32Array.from(p.n), uv: Float32Array.from(p.uv), index: Uint32Array.from(p.index) } } parts.clear() }
  const from = -BEYOND, to = W + BEYOND, E = SIDES.findIndex(s => s.n[0] > 0), O = SIDES.findIndex(s => s.n[0] < 0), S = SIDES.findIndex(s => s.n[2] > 0), N = SIDES.findIndex(s => s.n[2] < 0), UP = SIDES.findIndex(s => s.n[1] > 0)
  const what = (x, y, z) => ours(x, z) ? blocks[at(x, y, z)] : real(x, y, z)
  for (let z = from; z < to; z++) { yield; if (!(z & 63)) yield* done(); for (let x = from; x < to; x++) {
    if (ours(x, z)) { if (x > 0 && z > 0 && x < W - 1 && z < W - 1) { x = W - 2; continue } }
    else {
      const h = high(x, z), id = real(x, h, z); let n = 1; while (x + n < to && x + n & 63 && !ours(x + n, z) && high(x + n, z) === h && real(x + n, h, z) === id) n++
      if (!(x > from && x & 63 && !ours(x - 1, z) && high(x - 1, z) === h && real(x - 1, h, z) === id)) face(x, h + 1, z, [0, 0, 1], [n, 0, 0], UP, TILES[id][UP], bright(h + 1))
    }
    const h = high(x, z)   // the walls one sees from above this column: those of its neighbours that stand higher
    for (const [i, k, side] of [[1, 0, O], [-1, 0, E], [0, 1, N], [0, -1, S]]) {
      const a = x + i, b = z + k; if (a < from || b < from || a >= to || b >= to || ours(x, z) && ours(a, b)) continue
      for (let y = h + 1, top = high(a, b); y <= top;) { const id = what(a, y, b), t = TILES[id][side]; let n = 1; while (y + n <= top && y + n <= SEA && TILES[what(a, y + n, b)][side] === t) n++; face(i > 0 ? a : x, y, k > 0 ? b : z, i ? [0, 0, 1] : [1, 0, 0], [0, n, 0], side, t, bright(y + n - 1)); y += n }
    }
  } }
  let count = 0
  for (const [key, id] of woods()) { if (!(++count % 300)) yield; const [x, y, z] = key.split(',').map(Number); SIDES.forEach(({ n }, side) => { const o = real(x + n[0], y + n[1], z + n[2]); if (o && (o === id || !BLOCKS[o].see && !BLOCKS[o].soft)) return; const p = [x + (n[0] > 0), y + (n[1] > 0), z + (n[2] > 0)]; face(...p, n[0] ? [0, 0, 1] : [1, 0, 0], n[1] ? [0, 0, 1] : [0, 1, 0], side, TILES[id][side], n[1] < 0 ? 0.6 : 1) }) }
  yield* done()
}
/** How thick each place is on the big map: water thin, land thick, a byte a column from -ROAM on. In steps of a few rows: next() until done. */
// shortcut: land that players build into the sea stays thin until the page loads again, ask those columns anew if anybody minds
export function* thin(blocks, { high }) {
  const N = W + 2 * ROAM, all = new Uint8Array(N * N)
  for (let z = 0, o = 0; z < N; z++) { if (!(z & 3)) yield; for (let x = 0; x < N; x++, o++) {
    const a = x - ROAM, b = z - ROAM; if (a < 0 || b < 0 || a >= W || b >= W) { all[o] = high(a, b) < SEA ? 30 : 205; continue }
    let y = H - 1; while (y > 0 && !blocks[at(a, y, b)]) y--
    all[o] = LEVEL[blocks[at(a, y, b)]] >= 0 ? 30 : 205
  } }
  return all
}
