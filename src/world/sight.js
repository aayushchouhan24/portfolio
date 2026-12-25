// The caves are most of the faces of this world, and from the open hardly one of them can be seen. This tells which: a look goes in a straight line, so on each axis it only ever goes one way.
// From every cell with daylight we go on into the dark, for each of the eight pairs of ways by itself. A cell that is never reached like that cannot be seen from the light, nor does the sun find it.
import { WIDE as W } from './island.js'
import { H, SEEN } from './land.js'   // land.js uses us too: only inside functions

const A = W * W, STEPS = [1, -1, A, -A, W, -W]
/** For each side (in the order of SIDES) the ways that lead there, a bit each. */
const WAYS = [0, 1, 2, 3, 4, 5].map(s => { let bits = 0; for (let k = 0; k < 8; k++) if ((k >> (s >> 1) & 1) === (s & 1)) bits |= 1 << k; return bits })
const rim = (x, z) => !x || !z || x === W - 1 || z === W - 1   // looks and light come in from outside there
function follow({ blocks, reach }, queue, found) {
  while (queue.length) {
    const c = queue.pop(), x = c % W, z = Math.floor(c / W) % W, y = Math.floor(c / A), bits = reach[c]
    for (let s = 0; s < 6; s++) {
      if (s === 0 ? x === W - 1 : s === 1 ? !x : s === 2 ? y === H - 1 : s === 3 ? !y : s === 4 ? z === W - 1 : !z) continue
      const n = c + STEPS[s], more = bits & WAYS[s] & ~reach[n]
      if (!more || !SEEN[blocks[n]]) continue
      if (!reach[n]) found?.(n)
      reach[n] |= more; queue.push(n)
    }
  }
}
/** Works out land.reach afresh between two columns: 0 for a cell that cannot be seen from the light. It only ever grows: what was dug open and filled again counts as seen. cells: what was changed. found(cell): called for each that was hidden until now. */
export function sight(land, x0 = 0, z0 = 0, x1 = W - 1, z1 = W - 1, cells = [], found) {
  const { blocks, sky } = land, reach = land.reach ??= new Uint8Array(blocks.length), queue = [], { max } = Math
  let lit = 0
  for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0, c = x0 + z * W + y * A; x <= x1; x++, c++) {
    if (reach[c] === 255 || !SEEN[blocks[c]] || !sky[c] && !rim(x, z)) continue
    if (!reach[c]) found?.(c)
    reach[c] = 255; lit = max(lit, y)
  }
  for (let y = 0; y <= Math.min(H - 1, lit); y++) for (let z = z0; z <= z1; z++) for (let x = x0, c = x0 + z * W + y * A; x <= x1; x++, c++) {
    if (reach[c] !== 255) continue
    const dark = n => reach[n] !== 255 && SEEN[blocks[n]]
    if (x && dark(c - 1) || x < W - 1 && dark(c + 1) || z && dark(c - W) || z < W - 1 && dark(c + W) || y && dark(c - A) || y < H - 1 && dark(c + A)) queue.push(c)
  }
  for (const [x, y, z] of cells) {   // a hole between two dark places
    const c = x + z * W + y * A
    if (!SEEN[blocks[c]] || reach[c] === 255) continue
    const was = reach[c]
    if (x) reach[c] |= reach[c - 1] & WAYS[0]
    if (x < W - 1) reach[c] |= reach[c + 1] & WAYS[1]
    if (y) reach[c] |= reach[c - A] & WAYS[2]
    if (y < H - 1) reach[c] |= reach[c + A] & WAYS[3]
    if (z) reach[c] |= reach[c - W] & WAYS[4]
    if (z < W - 1) reach[c] |= reach[c + W] & WAYS[5]
    if (reach[c] !== was) { if (!was) found?.(c); queue.push(c) }
  }
  follow(land, queue, found)
}
