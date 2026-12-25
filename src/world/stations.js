// The stations: the only places between which one can fly, on the island and in the drawn world. And the flight itself, the same for the world that decides it and for the page that shows it.
import { BLOCKS, H, W, firmAt } from './land.js'
import { PORTAL, SEA } from './spot.js'
import { SECRETS } from './tale.js'

const { cos, floor, hypot, max, min, PI, sin } = Math
/** How near one has to stand to a station of the island, and to one of the drawn world. */
export const REACH = 12, STEP = 6.5
/** The gate counts as well: after the twelve chapters. Their places are known once the island is built. */
export const GATE = SECRETS.length
export const stationOf = i => i === GATE ? { area: 'My projects', x: PORTAL.x + 2, y: SEA + 5, z: PORTAL.z + 9 } : SECRETS[i]
/** The stations of the drawn world: the middle of the square, then the gates of its eight streets, in the order of CHAPTERS in plan.js. */
export const STOPS = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [23 * sin(k * PI / 4), -23 * cos(k * PI / 4)])]

const nearest = (list, reach) => { let best = -1, far = reach; list.forEach((d, i) => { if (d < far) { far = d; best = i } }); return best }
/** At which station of the island somebody stands, or -1. reach: Infinity asks for the nearest. */
export const stationAt = ({ x, y, z }, reach = REACH) => nearest(Array.from({ length: GATE + 1 }, (_, i) => { const s = stationOf(i); return reach === REACH && Math.abs(s.y - y) > 8 ? Infinity : hypot(s.x - x, s.z - z) }), reach)
export const stopAt = (x, z, reach = STEP) => nearest(STOPS.map(([a, b]) => hypot(a - x, b - z)), reach)

const solid = (get, x, y, z) => firmAt(get, x, y, z).length && !/leaves|blossom/i.test(BLOCKS[get(x, y, z)].name)
/** Whether nothing but air, or leaves, is over somebody. */
export function skyOver(get, { x, y, z }) {
  for (let j = floor(y + 1.9); j < H; j++) for (const [i, k] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) if (solid(get, floor(x + i), j, floor(z + k))) return false
  return true
}
/** How high one has to go to fly over everything between two points of the island. */
export function over(get, [ax, ay, az], [bx, by, bz]) {
  let top = max(ay, by) + 14
  for (let n = Math.ceil(hypot(bx - ax, bz - az)), i = 0; i <= n; i++) for (const side of [-1, 1]) {
    const x = floor(ax + (bx - ax) * i / n + side * 0.4), z = floor(az + (bz - az) * i / n + side * 0.4); let y = H - 1
    while (y > top - 4 && !solid(get, max(0, min(W - 1, x)), y, max(0, min(W - 1, z)))) y--
    top = max(top, y + 4)
  }
  return top
}

const LIFT = 0.75, DIVE = 0.7, soft = t => t * t * (3 - 2 * t), part = (t, a, b) => max(0, min(1, (t - a) / (b - a)))
/** The flight: straight up, across at great speed, and down. from, to: [x, y, z]; top: how high. long: how many seconds it takes; at(t): where one is then, as [x, y, z], and slope: which way the head points, 1 up and -1 down. */
export function course(from, to, top) {
  const far = hypot(to[0] - from[0], to[2] - from[2]), long = LIFT + DIVE + max(0.5, min(2.4, far / 75)), leave = LIFT * 0.6, come = long - DIVE * 0.55
  return {
    long, yaw: far > 0.1 ? Math.atan2(from[0] - to[0], from[2] - to[2]) : 0,
    at(t) { const k = soft(part(t, leave, come)), up = 1 - (1 - part(t, 0, LIFT)) ** 3, down = part(t, long - DIVE, long) ** 2; return [from[0] + (to[0] - from[0]) * k, t < long / 2 ? from[1] + (top - from[1]) * up : top + (to[1] - top) * down, from[2] + (to[2] - from[2]) * k] },
    slope: t => 1 - soft(part(t, LIFT * 0.45, LIFT * 1.15)) - soft(part(t, long - DIVE * 1.1, long - DIVE * 0.6)) + 2 * soft(part(t, long - 0.3, long - 0.06)),   // and at the last moment feet first
  }
}
