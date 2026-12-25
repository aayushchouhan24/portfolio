// How water and lava run: down where they can, else a few cells sideways towards the nearest drop, and away again when the source is gone. No picture, so node can test it.
import { AIR, BLOCKS, HEAT, ID, LEVEL, at, inside } from './land.js'

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]], NEXT = [[0, -1, 0], [0, 1, 0], ...AROUND.map(([a, b]) => [a, 0, b])], MOST = 400   // MOST: cells looked at in one beat
const takes = id => !id || BLOCKS[id].plant && BLOCKS[id].soft && !BLOCKS[id].wet   // it runs in and takes away what stands there

/** One of the two. levels: LEVEL or HEAT, step: how much lower it is one cell on, beat: seconds, look: how far it sees a drop, renews: two sources make a third.
 * get(x, y, z) and set(cells) are the world's; washed(x, y, z, id, lava): a plant or torch went; hiss(x, y, z): water met lava. */
function createFluid(levels, { step, beat, look, renews }, { get, set, washed, hiss }) {
  const by = [], other = levels === LEVEL ? HEAT : LEVEL
  levels.forEach((l, id) => { if (l >= 0) by[l] ??= id })
  const holds = id => takes(id) || levels[id] >= 0
  let due = new Map(), out = new Map(), clock = 0
  const read = (x, y, z) => out.get(at(x, y, z))?.[3] ?? get(x, y, z)
  const put = (x, y, z, id) => { const was = read(x, y, z); if (was && takes(was)) washed(x, y, z, was, levels === HEAT); out.set(at(x, y, z), [x, y, z, id]) }

  /** What a cell would hold, going by those around it. */
  function wants(x, y, z) {
    let best = 8, sources = 0
    for (const [i, k] of AROUND) { const l = levels[read(x + i, y, z + k)]; if (l < 0) continue; if (!l) sources++; best = Math.min(best, (l & 7) + step) }
    const below = read(x, y - 1, z)
    if (renews && sources > 1 && (!levels[below] || !holds(below))) return by[0]
    return levels[read(x, y + 1, z)] >= 0 ? by[8] : best < 8 ? by[best] : AIR
  }
  /** Steps to the nearest drop, 9 if there is none near. */
  function drop(x, y, z, n, i, k) {
    if (holds(read(x, y - 1, z))) return n
    if (n >= look) return 9
    return Math.min(9, ...AROUND.map(([a, b]) => a === -i && b === -k || !open(x + a, y, z + b) ? 9 : drop(x + a, y, z + b, n + 1, a, b)))
  }
  const open = (x, y, z) => inside(x, y, z) && holds(read(x, y, z)) && levels[read(x, y, z)] !== 0

  function run(x, y, z) {
    let id = read(x, y, z)
    if (levels[id] < 0) return
    if (levels[id]) { const to = wants(x, y, z); if (to !== id) put(x, y, z, id = to); if (!id) return }
    // where the two meet: a source of lava turns to obsidian, running lava to cobblestone, and water it falls on to stone
    for (const [i, j, k] of NEXT) {
      const c = [x + i, y + j, z + k], there = read(...c)
      if (other[there] < 0) continue
      const lava = levels === HEAT ? id : there, spot = levels === HEAT && j >= 0 ? [x, y, z] : c
      put(...spot, levels === HEAT && j < 0 ? ID.stone : HEAT[lava] ? ID.cobblestone : ID.obsidian)
      hiss(...spot)
      if (spot !== c) return
    }
    const below = read(x, y - 1, z)
    if (y && (takes(below) || levels[below] > 0 && levels[below] < 8)) return put(x, y - 1, z, wants(x, y - 1, z))   // a source goes sideways after that
    const next = (levels[id] & 7) + step
    if (next > 7 || levels[id] && levels[below] >= 0) return
    const ways = AROUND.filter(([i, k]) => open(x + i, y, z + k)).map(([i, k]) => [i, k, drop(x + i, y, z + k, 0, i, k)]), near = Math.min(...ways.map(w => w[2]))
    for (const [i, k, far] of ways) {
      const there = read(x + i, y, z + k)
      if (far === near && (takes(there) || levels[there] < 8 && levels[there] > next)) put(x + i, y, z + k, wants(x + i, y, z + k))
    }
  }

  return {
    /** Something changed: what runs in and next to these cells looks again. */
    wake(cells) {
      for (const [x, y, z] of cells) for (const [i, j, k] of [[0, 0, 0], ...NEXT]) {
        const c = [x + i, y + j, z + k]
        if (inside(...c) && levels[get(...c)] >= 0) due.set(at(...c), c)
      }
    },
    update(dt) {
      if (!due.size) { clock = 0; return }
      if ((clock += dt) < beat) return
      clock = 0
      const now = [...due].slice(0, MOST), near = new Map()
      for (const [k] of now) due.delete(k)
      for (const [, c] of now) run(...c)
      for (const c of out.values()) if (c[3] !== get(c[0], c[1], c[2])) { const k = (c[0] >> 4) + (c[2] >> 4) * 100; near.set(k, [...near.get(k) || [], c]) }   // a change has to be close together
      out = new Map()
      for (const cells of near.values()) set(cells)
    },
  }
}
export const createWater = io => createFluid(LEVEL, { step: 1, beat: 0.25, look: 4, renews: true }, io)
export const createLava = io => createFluid(HEAT, { step: 2, beat: 1, look: 2, renews: false }, io)
