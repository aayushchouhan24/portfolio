// The stations: the only places between which one can fly, on the island and in the drawn world. And the flight itself, the same for the world that decides it and for the page that shows it.
import { BLOCKS, H, W, firmAt } from './land.js'
import { PORTAL, SEA } from './spot.js'
import { SECRETS } from './tale.js'

const { abs, atan2, cos, floor, hypot, max, min, PI, sin, sign } = Math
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

const DUCK = 0.28, LIFT = 0.95, SINK = 1.15, REST = 0.22   // seconds: we go down on our knees, leap, come down, and catch the landing with our knees
const soft = t => t * t * (3 - 2 * t), part = (t, a, b) => max(0, min(1, (t - a) / (b - a)))
/**
 * The flight: a leap, an arc to the other side, and a landing that is slowed down before the feet touch. from, to: [x, y, z]; top: how high.
 * bend: 0 is straight up, across and down; towards 1 and -1 it is a rounder arc, which also swings out to one side or the other: see bendOf.
 * long: how many seconds it takes; at(t): where one is then, as [x, y, z]; heading(t) and facing(t, yaw): the way we fly, and the way we face; slope(t): which way the head points, 1 up and -1 down; bank(t): how far we lean into the curve, in radians; low(t): whether we are on our knees.
 */
export function course(from, to, top, bend = 0) {
  const dx = to[0] - from[0], dz = to[2] - from[2], far = hypot(dx, dz), round = abs(bend), long = DUCK + LIFT + max(0.3, min(2, far / 85)) + SINK + REST, down = long - REST
  const leave = DUCK + LIFT * (0.75 - 0.45 * round), come = down - SINK * (0.65 - 0.45 * round), across = t => soft(part(t, leave, come))
  const at = t => {
    const k = across(t), up = 1 - (1 - part(t, DUCK, DUCK + LIFT) ** 2) ** 3, sunk = 1 - (1 - part(t, down - SINK, down) ** 2) ** 2, arc = k === 1 ? 0 : sin(k * PI), out = arc * bend * 0.1
    return [from[0] + dx * k - dz * out, from[1] + (top - from[1]) * up + (to[1] - top) * sunk + arc * round * min(8, far * 0.06), from[2] + dz * k + dx * out]
  }
  const heading = t => { const s = cos(across(t) * PI) * PI * bend * 0.1; return far > 0.1 ? atan2(dz * s - dx, -dz - dx * s) : 0 }
  return {
    long, down, at, heading, up: DUCK, yaw: far > 0.1 ? atan2(-dx, -dz) : 0,
    /** Where our chest points: the way we fly, and while we come down more and more to yaw, where we shall look. */
    facing(t, yaw) { const h = heading(t), turn = yaw - h; return h + atan2(sin(turn), cos(turn)) * soft(part(t, down - SINK, down - 0.1)) },
    slope(t) { const [x, y, z] = at(t - 0.02), [a, b, c] = at(t + 0.02), way = atan2(b - y + 0.01, hypot(a - x, c - z)) / PI * 2; return way + (1 - way) * soft(part(t, down - SINK * 0.6, down - 0.08)) },   // and in the end feet first
    bank: t => sin(across(t) * PI) * sign(bend) * round * 0.55,
    low: t => t < DUCK || t > down,
  }
}
/** The roundest arc between two points that has room for us. */
export function bendOf(get, from, to, top) {
  const hits = (x, y, z) => y < H && x >= 0 && z >= 0 && x < W && z < W && solid(get, floor(x), floor(y), floor(z))
  return [1, -1, 0.7, -0.7, 0.4, -0.4].find(bend => {
    const way = course(from, to, top, bend)
    for (let t = way.up; t < way.down; t += 0.03) {
      const [x, y, z] = way.at(t)
      if (hypot(x - from[0], z - from[2]) < 1 || hypot(x - to[0], z - to[2]) < 1) continue   // straight up and down there: open sky, that was asked before
      for (const i of [-0.6, 0.6]) for (const j of [-0.5, 0.5, 1.5]) for (const k of [-0.6, 0.6]) if (hits(x + i, y + j, z + k)) return false
    }
    return true
  }) ?? 0
}

const DOOR = [PORTAL.x + PORTAL.w / 2, PORTAL.y + PORTAL.h / 2 - 0.6, PORTAL.z + 0.5]
/** The flight that does not land: a leap, a curve, and straight through the gate, from whichever side we come. reach: how early it turns towards the opening. The same as course() gives, and into: it ends in the gate. */
export function plunge(from, top, reach) {
  const dx = DOOR[0] - from[0], dz = DOOR[2] - from[2], far = hypot(dx, dz), side = dz > 0 ? -1 : 1, long = DUCK + LIFT * 0.35 + max(1.3, min(3.4, (far + 1.3 * (top - DOOR[1])) / 55)), end = DOOR[2] + side * 0.1
  const px = [from[0], from[0] + dx / 3, DOOR[0], DOOR[0]], pz = [from[2], from[2] + dz / 3, DOOR[2] + side * max(6, min(40, far * reach)), end]
  const on = t => { const k = part(t, DUCK + LIFT * 0.35, long); return k * k * (2.65 - 1.65 * k) }   // it is still fast at the end
  const line = (p, k) => (1 - k) ** 3 * p[0] + 3 * (1 - k) ** 2 * k * p[1] + 3 * (1 - k) * k * k * p[2] + k ** 3 * p[3], rise = (p, k) => (1 - k) ** 2 * (p[1] - p[0]) + 2 * (1 - k) * k * (p[2] - p[1]) + k * k * (p[3] - p[2])
  const at = t => { const k = on(t), up = 1 - (1 - part(t, DUCK, DUCK + LIFT) ** 2) ** 3; return [line(px, k), from[1] + (top - from[1]) * up + (DOOR[1] - top) * soft(part(k, 0.45, 0.93)), line(pz, k)] }
  const heading = t => { const k = min(0.999, on(t)); return atan2(-rise(px, k), -rise(pz, k)) }
  const last = at(long - 0.05), rush = hypot(last[0] - DOOR[0], last[1] - DOOR[1], last[2] - end) / 0.05
  return {
    into: true, rush, long,   // rush: how fast we go in
    down: Infinity, up: DUCK, at, heading, facing: heading, yaw: heading(0),
    slope(t) { const [x, y, z] = at(t - 0.02), [a, b, c] = at(t + 0.02); return atan2(b - y + (t < long / 2 ? 0.01 : 0), hypot(a - x, c - z)) / PI * 2 },
    bank(t) { const turn = heading(t + 0.06) - heading(t - 0.06); return max(-0.7, min(0.7, atan2(sin(turn), cos(turn)) * 4)) },
    low: t => t < DUCK,
  }
}
/** How to fly into the gate from here without touching anything: [top, reach], or null. */
export function plungeOf(get, from) {
  const near = hypot(DOOR[0] - from[0], DOOR[2] - from[2]) < 25, low = near ? max(from[1], DOOR[1]) + 3 : over(get, from, DOOR)
  for (const more of [0, 5, 12]) for (const reach of [0.5, 0.35, 0.7]) {
    const way = plunge(from, low + more, reach); let free = true
    for (let t = way.up; t < way.long && free; t += 0.02) { const [x, y, z] = way.at(t); if (hypot(x - from[0], z - from[2]) >= 1) free = ![-0.5, 0.5].some(i => [-0.2, 0.6, 1.2].some(j => [-0.5, 0.5].some(k => { const a = floor(x + i), b = floor(y + j), c = floor(z + k); return b < H && a >= 0 && c >= 0 && a < W && c < W && solid(get, a, b, c) }))) }
    if (free) return [low + more, reach]
  }
  return null
}
