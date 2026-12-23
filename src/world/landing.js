// Where we come down when the ship brings us back: on open ground beside one of the places that tell the story, looking at it.
import { H, HEAT, LEVEL, W, firmAt } from './land.js'

const { floor, hypot, abs } = Math
/** s: { x, y, z } of the place. Returns { at: [x, y, z], yaw }, or null when nothing there is under the open sky. */
export function landing(get, s) {
  const free = (x, y, z) => y >= H || !firmAt(get, floor(x), floor(y), floor(z)).length
  let best = null
  for (let i = -10; i <= 10; i++) for (let k = -10; k <= 10; k++) {
    const x = s.x + i, z = s.z + k, far = hypot(i, k)
    if (far < 3.5 || far > 10 || x < 4 || z < 4 || x > W - 5 || z > W - 5) continue
    let y = H - 1
    while (y > 1 && free(x, y - 1, z)) y--
    const feet = get(x, y, z)
    if (abs(y - s.y) > 3 || LEVEL[feet] >= 0 || HEAT[feet] >= 0) continue
    const box = firmAt(get, x, y - 1, z)
    if (!box.some(b => b[4] === 1)) continue   // no fence, no half step
    let bad = abs(far - 6) * 0.6 + abs(y - s.y)
    for (let d = 1; d <= 14; d++) for (let up = 2; up < 6; up++) if (!free(x + 0.5 + i / far * d, y + up, z + 0.5 + k / far * d)) bad++   // the camera flies in behind us
    for (let d = 1; d < far - 1; d++) if (!free(x + 0.5 - i / far * d, y + 1.6, z + 0.5 - k / far * d)) bad += 4   // and we want to see the place
    if (!best || bad < best.bad) best = { at: [x + 0.5, y, z + 0.5], yaw: Math.atan2(i, k), bad }
  }
  return best
}
