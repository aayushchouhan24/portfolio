// How the film finds its way to where somebody really is: under the open sky it comes down right there, into a house or a cave it flies in the way a bird would.
import { H, HEAT, W, firmAt } from './land.js'

const { floor, hypot, PI } = Math, MOST = 40000   // cells we look at before we give up
const SIDES = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]
const within = (x, z) => x >= 0 && z >= 0 && x < W && z < W
const free = (get, x, y, z) => y >= H || !within(x, z) || !firmAt(get, x, y, z).length && !(HEAT[get(x, y, z)] >= 0)
/** Whether nothing firm is above a cell. */
export const open = (get, x, y, z) => { for (let up = floor(y); up < H; up++) if (!free(get, floor(x), up, floor(z))) return false; return true }
/** Whether a small camera fits through on the straight line from a to b. */
function clear(get, a, b, wide = 0.2) {
  const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.2)
  for (let i = 0; i <= n; i++) { const p = a.map((v, c) => v + (b[c] - v) * (n && i / n)); for (const x of [-wide, wide]) for (const y of [-wide, wide]) for (const z of [-wide, wide]) if (!free(get, floor(p[0] + x), floor(p[1] + y), floor(p[2] + z))) return false }
  return true
}
/** The points a camera passes from under the open sky to a head at `eye`; only the head itself where nothing is above it; null where there is no way in. */
export function wayIn(get, eye) {
  const start = eye.map(floor)
  if (open(get, ...start)) return [eye]
  const from = new Map([[start.join(), null]]), queue = [start]
  for (let i = 0; i < queue.length && i < MOST; i++) {
    const c = queue[i]
    if (i && c[1] < H && open(get, ...c)) {
      const cells = []; for (let k = c.join(); k; k = from.get(k)) cells.push(k.split(',').map(v => +v + 0.5))
      cells[cells.length - 1] = eye
      const way = [cells[0]]   // straight on, wherever one can see that far
      for (let a = 0; a < cells.length - 1;) { let b = Math.min(cells.length - 1, a + 40); while (b > a + 1 && !clear(get, cells[a], cells[b])) b--; way.push(cells[a = b]) }
      return way
    }
    for (const [x, y, z] of SIDES) { const n = [c[0] + x, c[1] + y, c[2] + z], k = n.join(); if (!from.has(k) && n[1] >= 0 && within(n[0], n[2]) && free(get, ...n)) { from.set(k, c.join()); queue.push(n) } }
  }
  return null
}
/** From which side the film comes. want: the way we look there; path(turned): the points it passes then, in blocks. The nearest to that way on which nothing stands in between. */
export function course(get, want, path) {
  let best = want, bad = Infinity
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
    const yaw = want + k * PI / 8, hits = path(yaw).filter(([x, y, z]) => !free(get, floor(x), floor(y), floor(z))).length
    if (hits * 100 + Math.abs(k) < bad) { bad = hits * 100 + Math.abs(k); best = yaw }
    if (bad <= Math.abs(k)) break
  }
  return best
}
