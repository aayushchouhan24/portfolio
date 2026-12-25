// How one comes back to the island from the worlds behind the gate: thrown out of a whirl or down from the ship, past every wall, and at the end into one's own head.
import { H, W, firmAt } from './land.js'

const { cos, floor, hypot, max, min, sin, PI } = Math
const smooth = (x, a, b) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const bent = (p, q) => [0, 1, 2].map(i => (1 - q) ** 3 * p[0][i] + 3 * (1 - q) ** 2 * q * p[1][i] + 3 * (1 - q) * q * q * p[2][i] + q ** 3 * p[3][i])
/** Moves a point the way we will look (on) and up. */
const move = (p, yaw, on, up, side = 0) => [p[0] - sin(yaw) * on + cos(yaw) * side, p[1] + up, p[2] - cos(yaw) * on - sin(yaw) * side]
/** From how far behind the place and from how high above it we are thrown: rather flat, steeper where something stands in the way. */
export const STEEP = [[12, 10], [9, 14], [6, 17], [3, 20]]
/** The arc: { way: where the whirl throws us, points: four of a curve, from the whirl to the ground }. */
export function toss(at, yaw, [back, high] = STEEP[0]) {
  const l = hypot(1, 0.48 * high / back), on = 1 / l, down = -0.48 * high / back / l, from = move(at, yaw, -back, high), end = move(at, yaw, 0, 0.9)
  return { way: move([0, 0, 0], yaw, on, down), points: [from, move(from, yaw, 5 * on, 5 * down + 1.5), move(end, yaw, -1.5, 5), end] }
}
const hits = (get, [x, y, z], wide, low, high) => {
  for (const i of [-wide, wide]) for (const k of [-wide, wide]) for (let j = low; j <= high; j += 0.8) { const a = floor(x + i), b = floor(y + j), c = floor(z + k); if (b < H && a >= 0 && c >= 0 && a < W && c < W && firmAt(get, a, b, c).length) return true }
  return false
}
const clear = f => { for (let q = 0; q <= 1; q += 0.02) if (f(q)) return false; return true }
/** The flattest arc on which neither we nor the camera behind us go through anything, or null. The camera is where thrown() in journey.js has it. */
export const tossed = (get, at, yaw) => STEEP.map(s => toss(at, yaw, s)).find(({ points }) => clear(q => { const us = bent(points, q), near = smooth(q, 0.35, 1); return q < 0.95 && hits(get, us, 0.6, -0.8, 0.8) || hits(get, move(us, yaw, 4.9 * near - 8, 2.5 - 0.1 * near), 0.3, 0, 0) })) || null
/** Whether the way down from the ship is clear: drop() in journey.js. */
export const under = (get, at, yaw) => clear(q => { const high = 23 * (1 - q ** 1.9) + 9 * q * (1 - q) ** 2, us = move(at, yaw, -9 * (1 - q) ** 1.3, high), near = 1 - smooth(high, 4, 18); return q < 0.95 && hits(get, us, 0.5, 0.1, 1.8) || hits(get, move(us, yaw, 10.9 * near - 14, 3.6 - 0.3 * near, 6.5 * sin(PI * min(1, q * 1.25))), 0.3, 0, 0) })
/** From behind us into our own head, over the crown and down to the eyes, so that the camera never goes through us. One single even move. k: the share of the time, 0 to 1, high: how far over our eyes it begins. Returns [how much of the way back is left, how far over the eyes, whether we still see ourselves]. */
export function crown(k, high) { const left = 1 - smooth(k, 0, 0.82), down = smooth(k, 0.5, 1); return [left, (high + (0.95 - high) * smooth(k, 0, 0.5)) * (1 - down), left > 0.12] }
/** On which side of the gate we are, 1 or -1. z: how far from its plane, came: the side of the frame before, 0: not in the opening then. In a slow frame we may be past the plane already: we still came from where we were, or we would see everything turned round. */
export const sideOf = (z, came) => came && Math.abs(z) < 1.5 ? came : Math.sign(z) || 1
