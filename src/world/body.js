// How anything with a body moves among the blocks: us, animals, monsters, things on the ground.
import { BLOCKS, HEAT, LEVEL, boxesAt, brim, firmAt, walk } from './land.js'

const cells = (p, half, y0, y1, visit) => {
  for (let x = Math.floor(p.x - half); x <= Math.floor(p.x + half); x++) for (let z = Math.floor(p.z - half); z <= Math.floor(p.z + half); z++) for (let y = Math.floor(y0); y <= Math.floor(y1); y++) if (visit(x, y, z)) return true
  return false
}
const over = (p, half, x, z, b) => p.x + half > x + b[0] && p.x - half < x + b[3] && p.z + half > z + b[2] && p.z - half < z + b[5]
export const blocked = (world, p, half, tall) => cells(p, half, p.y - 0.5, p.y + tall, (x, y, z) => firmAt(world.get, x, y, z).some(b => p.y < y + b[4] && p.y + tall > y + b[1] && over(p, half, x, z, b)))   // from half a cell lower: a fence is that much higher than it looks
/** The highest top of a block under p that is not above `limit`. */
const topOf = (world, p, half, limit) => {
  let top = -Infinity
  cells(p, half, limit - 1.5, limit, (x, y, z) => { for (const b of firmAt(world.get, x, y, z)) if (y + b[4] <= limit && over(p, half, x, z, b)) top = Math.max(top, y + b[4]) })
  return top
}

/** Moves b = { pos, v, half, tall, ground } for dt seconds. step: what it climbs without a jump; edge: it will not walk off one. Sets b.ground, b.wall and b.hit, the speed it landed with. */
export function move(world, b, dt, step = 0.6, edge = false) {
  const { pos, v, half, tall } = b, stood = b.ground
  b.wall = b.ground = false
  b.hit = 0
  for (const a of ['x', 'z', 'y']) {
    if (!v[a]) continue
    const was = pos[a]
    pos[a] += v[a] * dt
    if (!blocked(world, pos, half, tall)) {
      if (edge && stood && a !== 'y') { const y = pos.y; pos.y -= 0.55; const air = !blocked(world, pos, half, tall); pos.y = y; if (air) { pos[a] = was; v[a] = 0 } }
      continue
    }
    if (a === 'y') {
      if (v.y < 0) { const top = topOf(world, { ...pos, x: pos.x, z: pos.z }, half, was + 1e-3); pos.y = top > pos.y - 0.01 ? top + 1e-4 : was; b.ground = true; b.hit = -v.y } else pos.y = was
      v.y = 0
      continue
    }
    if (stood && step) {
      const y = pos.y, up = topOf(world, pos, half, y + step)
      if (up > y) { pos.y = up + 1e-4; if (!blocked(world, pos, half, tall)) continue; pos.y = y }
    }
    pos[a] = was
    v[a] = 0
    b.wall = true
  }
}

/** One moment on wings, as in Minecraft: falling turns into speed ahead, looking up turns speed into height. aim: where we look, push: a rocket burns. */
export function glide(v, aim, dt, push) {
  const k = dt * 20, flat = Math.hypot(aim.x, aim.z), x = flat && aim.x / flat, z = flat && aim.z / flat, ahead = Math.hypot(v.x, v.z)
  v.y += (1.2 * flat * flat - 1.6) * k
  if (v.y < 0) { const d = -0.1 * v.y * flat * flat * k; v.x += x * d; v.z += z * d; v.y += d }
  if (aim.y > 0) { const d = ahead * aim.y * 0.04 * k; v.x -= x * d; v.z -= z * d; v.y += d * 3.2 }
  v.x += (x * ahead - v.x) * 0.1 * k; v.z += (z * ahead - v.z) * 0.1 * k
  v.x *= 0.99 ** k; v.z *= 0.99 ** k; v.y *= 0.98 ** k
  if (push) for (const a of ['x', 'y', 'z']) v[a] += (aim[a] * 2 + (aim[a] * 30 - v[a]) * 0.5) * k
}

export const cellOf = (world, p, up = 0) => world.get(Math.floor(p.x), Math.floor(p.y + up), Math.floor(p.z))
/** Whether a point is in lava. */
export const burns = (world, p, up = 0) => HEAT[cellOf(world, p, up)] >= 0
/** Whether a point is under water, not just in a cell that has some. */
export function wet(world, p, up = 0) {
  const id = cellOf(world, p, up), y = p.y + up
  return LEVEL[id] >= 0 && (y - Math.floor(y) < brim(id) || LEVEL[cellOf(world, p, up + 1)] >= 0)
}
/** The way the water runs at p, as { x, z } of length 1, or 0 where it stands still. */
export function stream(world, p) {
  const x = Math.floor(p.x), y = Math.floor(p.y + 0.05), z = Math.floor(p.z), id = world.get(x, y, z), to = { x: 0, z: 0 }
  if (LEVEL[id] < 0) return to
  for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = world.get(x + i, y, z + k), under = world.get(x + i, y - 1, z + k)
    const fall = LEVEL[n] >= 0 ? brim(id) - brim(n) : BLOCKS[n].soft && LEVEL[under] >= 0 ? 1 : 0   // over an edge
    to.x += i * fall; to.z += k * fall
  }
  const l = Math.hypot(to.x, to.z)
  if (l) { to.x /= l; to.z /= l }
  return to
}
/** Whether nothing solid stands between two points. */
export function sees(world, a, b) {
  const d = [b.x - a.x, b.y - a.y, b.z - a.z], far = Math.hypot(...d) || 1
  return !walk([a.x, a.y, a.z], d.map(v => v / far), far, (x, y, z) => { const k = BLOCKS[world.get(x, y, z)]; return !k.soft && !k.see })
}
/** Where a ray meets a box: [distance, the side it comes in by], or null. */
function ray(o, d, lo, hi) {
  let near = 0, far = Infinity, face = null
  for (const [i, a] of ['x', 'y', 'z'].entries()) {
    const u = (lo[i] - o[a]) / d[a], w = (hi[i] - o[a]) / d[a]
    if (Number.isNaN(u) || Number.isNaN(w)) continue
    if (Math.min(u, w) > near) { near = Math.min(u, w); face = [0, 0, 0]; face[i] = -Math.sign(d[a]) }
    far = Math.min(far, Math.max(u, w))
  }
  return near <= far ? [near, face] : null
}
/** Where a ray meets a box standing at p, as a distance, or Infinity. */
export const rayBox = (o, d, p, half, tall) => ray(o, d, [p.x - half, p.y, p.z - half], [p.x + half, p.y + tall, p.z + half])?.[0] ?? Infinity
/** Where a ray meets what we see of the block at x, y, z: [distance, side], or null if it passes by. */
export function rayBlock(world, o, d, x, y, z) {
  let best = null
  for (const b of boxesAt(world.get, x, y, z)) { const hit = ray(o, d, [x + b[0] / 16, y + b[1] / 16, z + b[2] / 16], [x + b[3] / 16, y + b[4] / 16, z + b[5] / 16]); if (hit && (!best || hit[0] < best[0])) best = hit }
  return best
}
