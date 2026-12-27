// node test/sight.mjs: what we do not draw really cannot be seen, before and after digging.
import assert from 'node:assert/strict'
import { ANY, CHUNK, H, ID, ORDER, SEEN, SIDES, STRIDE, W, at, edit, generate, inside, mesh, relight, walk } from '../src/world/land.js'
import { sight } from '../src/world/sight.js'

const blocks = generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }, SIDE = W / CHUNK
relight(land)
const old = [[1, 6], [3, 6], [5, 2]].map(([x, z]) => mesh(land, x, z).solid)
sight(land)
const rows = b => Array.from({ length: b.length / STRIDE }, (_, i) => b.slice(i * STRIDE, i * STRIDE + STRIDE).join()).sort()
;[[1, 6], [3, 6], [5, 2]].forEach(([x, z], i) => assert.deepEqual(rows(mesh(land, x, z).solid), rows(old[i]), 'the same faces, only in another order'))

{   // farmland is lower than a full block: the upper rim of what stands beside it is seen, and must be drawn
  let rims = 0
  const faces = new Map(), has = (x, y, z, side) => {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), key = cx + cz * 100
    if (!faces.has(key)) { const { solid } = mesh(land, cx, cz), all = new Set(); for (let f = 0; f < solid.length; f += STRIDE) all.add(at(cx * CHUNK + (solid[f] & 15) + 16 * (solid[f + 2] >> 7), (solid[f + 1] & 63) + 2 * (solid[f + 2] & 32), cz * CHUNK + (solid[f + 2] & 31)) * 8 + (solid[f + 3] & 7)); faces.set(key, all) }
    return faces.get(key).has(at(x, y, z) * 8 + side)
  }
  for (let c = 0; c < blocks.length; c++) if (blocks[c] === ID.farmland) {
    const x = c % W, z = Math.floor(c / W) % W, y = Math.floor(c / W / W)
    for (const side of [0, 1, 4, 5]) { const [i, , k] = SIDES[side].n, id = blocks[at(x - i, y, z - k)]; if (SEEN[id] || id === ID.farmland) continue; rims++; assert(has(x - i, y, z - k, side), `the rim beside the farmland at ${x} ${y} ${z} is open`) }
  }
  assert(rims > 40, `${rims} rims`)
}

/** The faces that are left out for whoever stands in daylight, and those turned away from `eye`, as cell and side. */
const parts = new Map(), chunk = key => { if (!parts.has(key)) parts.set(key, mesh(land, key % 100, Math.floor(key / 100))); return parts.get(key) }
function drawn(eye) {
  const out = new Set()
  for (let cz = 0; cz < SIDE; cz++) for (let cx = 0; cx < SIDE; cx++) {
    const { solid, parts: p } = chunk(cx + cz * 100)
    for (let k = 0, f = 0; k < ORDER.length; k++) for (let n = 0; n < p[k * 4]; n++, f += STRIDE) {
      const side = ORDER[k], edge = p[k * 4 + 3], away = k !== ANY && (side & 1 ? eye[side >> 1] >= edge : eye[side >> 1] <= edge)
      if (k < ORDER.length - 1 && !away) out.add(at(cx * CHUNK + (solid[f] & 15) + 16 * (solid[f + 2] >> 7), (solid[f + 1] & 63) + 2 * (solid[f + 2] & 32), cz * CHUNK + (solid[f + 2] & 31)) * 8 + (solid[f + 3] & 7))
    }
  }
  return out
}
let looks = 0
/** Looks around from many places in the light: the first full block on each line must be drawn, on that side. */
function check(places, each) {
  for (const eye of places) {
    const [x, y, z] = eye.map(Math.floor), c = at(x, y, z)
    if (!inside(x, y, z) || !land.sky[c] || !SEEN[blocks[c]]) continue
    const there = drawn(eye)
    for (let i = 0; i < each; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.2832, r = Math.sqrt(1 - u * u)
      walk(eye, [r * Math.cos(a), u, r * Math.sin(a)], 200, (i, j, k, face) => {
        if (!inside(i, j, k)) return true
        const id = blocks[at(i, j, k)]
        if (SEEN[id] || !face) return false
        const s = SIDES.findIndex(({ n }) => n.every((v, q) => v === face[q])), own = there.has(at(i, j, k) * 8 + s)
        assert(own || j === 0, `from ${eye} we see ${i} ${j} ${k} side ${s}, but it is not drawn`); looks++
        return true
      })
    }
  }
}
const mouths = []; for (let c = 0; c < blocks.length; c++) if (SEEN[blocks[c]] && land.sky[c] > 0 && land.sky[c] < 6 && c % 7 === 0) mouths.push([c % W + Math.random(), Math.floor(c / W / W) + Math.random(), Math.floor(c / W) % W + Math.random()])
const some = n => Array.from({ length: n }, () => mouths[Math.floor(Math.random() * mouths.length)])   // half in the dark: from there one looks into the caves
check([[128.5, 30.6, 210.5], [128.5, 62, 128.5], ...some(40)], 1500)

const hidden = [...Array(SIDE * SIDE).keys()].reduce((n, i) => n + chunk(i % SIDE + Math.floor(i / SIDE) * 100).parts[(ORDER.length - 1) * 4], 0)
assert(hidden > 80000, `the caves are left out: ${hidden}`)

// dig shafts down into the dark, and look in; only the chunks that edit() names are made again
const holes = []
for (let n = 0; n < 12; n++) {
  let x, z, y; do { x = 20 + Math.floor(Math.random() * (W - 40)); z = 20 + Math.floor(Math.random() * (W - 40)); y = 30; while (y > 3 && !(SEEN[blocks[at(x, y, z)]] && !land.sky[at(x, y, z)] && !land.reach[at(x, y, z)])) y-- } while (y <= 3)
  const cells = []; for (let j = y; j < H; j++) if (!SEEN[blocks[at(x, j, z)]]) cells.push([x, j, z, ID.air])
  for (const cell of n % 2 ? cells : [cells]) { const { near, far } = edit(land, n % 2 ? [cell] : cell); for (const k of [...near, ...far]) parts.delete(k) }
  holes.push(...Array.from({ length: 4 }, (_, i) => [x + Math.random(), y + 0.3 + i * 2, z + Math.random()]))
}
check(holes, 1500)
console.log(`sight ok: ${looks} looks, ${hidden} faces left out`)
