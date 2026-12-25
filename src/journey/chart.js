// The large map of the drawn world as a picture: the town of plan.js in ink, with its streets drawn shorter than they are, or the square would be a dot. And the way from a point of the town to the picture and back.
import { CHAPTERS, FIRST, R, ROW, WALL, longOf, streetOf } from './plan.js'

const SHORT = 0.42, EDGE = 13, { PI, atan2, cos, hypot, max, min, round, sin, floor } = Math
export const RED = '#e4122f', INK = '#0b0b0f'

/** Which street a point lies in, or is nearest to. */
export const nearest = (x, z) => ((round(atan2(x, -z) / (PI / 4)) % 8) + 8) % 8
const turned = (x, z, a) => [x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)]
/** From the town into a street, where it runs along -z, and back. */
export const into = (k, x, z) => turned(x, z, k * PI / 4), outOf = (k, x, z) => turned(x, z, -k * PI / 4)

const walls = [], streets = CHAPTERS.map(([id, name], k) => {   // the walls in the order of the rooms: s is the side, z how far along
  const list = streetOf(id)
  list.forEach((p, i) => walls.push({ p, street: k, s: i % 2 ? 1 : -1, z: -(FIRST + floor(i / 2) * ROW) }))
  return { name, long: longOf(list.length) }
})
export { streets, walls }
const short = far => far < R ? far : R + (far - R) * SHORT, long = far => far < R ? far : R + (far - R) / SHORT
// the square piece of paper that all of it fits on
const ends = streets.map((s, k) => outOf(k, 0, -short(s.long))), low = [0, 1].map(i => min(...ends.map(e => e[i]))), high = [0, 1].map(i => max(...ends.map(e => e[i])))
const SIDE = max(high[0] - low[0], high[1] - low[1]) + 2 * EDGE, WEST = (low[0] + high[0] - SIDE) / 2, NORTH = (low[1] + high[1] - SIDE) / 2
const along = (x, z, f) => { if (hypot(x, z) <= R) return [x, z]; const k = nearest(x, z), [a, b] = into(k, x, z); return outOf(k, a, -f(-b)) }
const share = ([x, z]) => [(x - WEST) / SIDE, (z - NORTH) / SIDE]

/** Where a point of the town is on the picture, from 0 to 1. room: 0 on the streets; else the room they are in, where x and z are its own: then it is the place of its wall. */
export function spotOn(room, x, z) {
  const w = room && walls[room - 1]
  return share(w ? outOf(w.street, w.s * (WALL + 3), -short(-w.z)) : along(x, z, short))
}
/** And the other way: which point of the town lies there on the picture. */
export const pointAt = (u, v) => along(u * SIDE + WEST, v * SIDE + NORTH, long)
/** Where the name of a street belongs on the picture: past its end, or beside it where there is no room to the edge. The point, and how much of the name lies left of it and above. */
export function nameAt(k) {
  const [x, z] = ends[k], up = k < 2 || k > 5
  if (k === 2) return [...share([x, z + WALL + 2.5]), 1, 0]
  if (k === 6) return [...share([WEST + 2, z - WALL - 2.5]), 0, 1]
  return [...share([x, z + (up ? -1 : 1) * (k % 4 ? WALL * 0.7 + 2 : 2.5)]), 0.5, up ? 1 : 0]
}

/** The town in ink, a unit is a metre. far: how long a street is drawn. */
export function paintTown(g, far = v => v) {
  const street = (k, f) => { g.save(); g.rotate(k * PI / 4); f(streets[k]); g.restore() }
  for (const [color, more] of [[INK, 1.1], ['#fff', 0]]) {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, R + more, 0, 7); g.fill()
    streets.forEach((_, k) => street(k, s => g.fillRect(-WALL - more, -far(s.long) - more, 2 * (WALL + more), far(s.long) + more - 12)))
  }
  g.strokeStyle = '#c9c9d0'; g.lineWidth = 0.6; g.beginPath(); g.arc(0, 0, 7.4, 0, 7); g.stroke()
  const wide = (far(FIRST + ROW) - far(FIRST)) * 0.7
  for (const w of walls) street(w.street, () => { g.fillStyle = w.street ? INK : RED; g.fillRect(w.s * (WALL - 0.9) - 0.9, -far(-w.z) - wide / 2, 1.8, wide) })   // the pictures
  streets.forEach((_, k) => street(k, () => { g.fillStyle = k ? INK : RED; g.fillRect(-6.6, -21.2, 13.2, 1.6) }))   // the gates
}
/** The whole town on a square canvas of that size, north (-z) up. */
export function drawChart(g, size) {
  const K = size / SIDE, d = size / 90; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size)
  g.fillStyle = '#d3d3da'; for (let y = 0, i = 0; y < size + d; y += d * 0.87, i++) for (let x = i % 2 ? d / 2 : 0; x < size + d; x += d) { g.beginPath(); g.arc(x, y, d * 0.23, 0, 7); g.fill() }   // the dots of a printed page
  g.setTransform(K, 0, 0, K, -WEST * K, -NORTH * K); paintTown(g, short)
}
