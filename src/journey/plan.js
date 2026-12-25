// How the drawn world is laid out, and the picture of it from above, north up. manga.js builds from it; maps draw it without three.js, so that the admin page stays light.
import projects from './projects.json'

export const CHAPTERS = [['best', 'The best of', '最強'], ['3d', '3D and shaders', '立体'], ['apps', 'Apps and sites', '創造'], ['ai', 'Artificial minds', '知能'], ['lib', 'Libraries', '技'], ['hw', 'Hardware', '機械'], ['prod', 'Live products', '本番'], ['sec', 'Security', '侵入']]
/** BEST: how many are in the first street. R: how far the square goes, WALL: from the middle of a street to its walls, FIRST: from the middle of the square to the first picture, ROW: from one to the next. */
export const BEST = 12, R = 19.4, WALL = 6, FIRST = 28, ROW = 7.8
/** The projects of a street, by the id of its chapter. */
export const streetOf = id => id === 'best' ? projects.slice(0, BEST) : projects.filter(p => p.cat === id)
/** How far a street with so many projects goes from the middle. */
export const longOf = count => FIRST + (Math.ceil(count / 2) - 1) * ROW + 10

const { sin, cos, PI, min, max, floor } = Math, INK = '#0b0b0f', RED = '#e4122f'
const turned = (k, x, z) => { const a = -k * PI / 4; return [x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)] }   // from street k, which leads to -z, to the world
const streets = CHAPTERS.map(([id, name], k) => { const list = streetOf(id); return { k, name, list, long: longOf(list.length) } })
const rooms = streets.flatMap(({ k, list }) => list.map((p, i) => ({ title: p.title, at: turned(k, (i % 2 ? 1 : -1) * WALL, -(FIRST + floor(i / 2) * ROW)) })))   // in the order of the walls in manga.js
const ends = streets.flatMap(({ k, long }) => [-WALL - 1, WALL + 1].map(x => turned(k, x, -long))), side = i => ends.map(e => e[i]), low = [0, 1].map(i => min(...side(i))), high = [0, 1].map(i => max(...side(i)))
const WIDE = max(high[0] - low[0], high[1] - low[1]) + 10, MID = [0, 1].map(i => (low[i] + high[i]) / 2)

/** Where somebody is on the map: 0 to 1 from the west, 0 to 1 from the north. room: 0 outside, else the number of the project they are in: then they are at its picture. */
export const spotInTown = (room, x, z) => (room ? rooms[room - 1]?.at || [0, 0] : [x, z]).map((v, i) => (v - MID[i]) / WIDE + 0.5)
export const titleOf = room => rooms[room - 1]?.title || 'a project'
/** Paints it onto a square canvas, size pixels wide. */
export function drawTown(g, size) {
  const k = size / WIDE
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c9c9cc'; g.fillRect(0, 0, size, size)
  g.setTransform(k, 0, 0, k, size / 2 - MID[0] * k, size / 2 - MID[1] * k)
  g.fillStyle = '#b4b4b9'; for (let x = floor(MID[0] - WIDE / 2); x < MID[0] + WIDE / 2; x += 3) for (let z = floor(MID[1] - WIDE / 2); z < MID[1] + WIDE / 2; z += 3) { g.beginPath(); g.arc(x, z, 0.6, 0, 7); g.fill() }   // the dots of a printed page
  const each = draw => { for (const s of streets) { g.save(); g.rotate(s.k * PI / 4); draw(s); g.restore() } }
  g.fillStyle = INK; each(({ long }) => g.fillRect(-WALL - 1, -long - 1, WALL * 2 + 2, long)); g.beginPath(); g.arc(0, 0, R + 1, 0, 7); g.fill()
  g.fillStyle = '#fff'; each(({ long }) => g.fillRect(-WALL, -long, WALL * 2, long)); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill()
  each(({ list }) => list.forEach((_, i) => { g.fillStyle = RED; g.fillRect(i % 2 ? WALL - 0.7 : -WALL - 0.7, -(FIRST + floor(i / 2) * ROW) - 3, 1.4, 6) }))   // the pictures one walks into
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK
  each(({ k, name, long }) => { g.translate(0, -(R + long) / 2 - 1); g.rotate(k < 4 ? -PI / 2 : PI / 2); g.font = '900 7.5px Impact, "Arial Narrow Bold", "Roboto Condensed", "Arial Black", sans-serif'; g.fillText(name.toUpperCase(), 0, 0.4, long - R - 4) })
  g.font = '900 9px Impact, "Arial Narrow Bold", "Roboto Condensed", "Arial Black", sans-serif'; g.fillText('AAYUSH', 0, 0.5, 30)
}
