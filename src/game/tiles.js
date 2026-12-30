// The pictures of the block world: 16 x 16 pixels, one layer each. paint.js draws them in the worker; they are here before the land is.
import { DataArrayTexture, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { BLOCKS, TILE, TILES } from '../world/land.js'
import { ITEMS } from '../world/items.js'
import { ART, COUNT, N } from './art.js'

export { ART }
const data = new Uint8Array(N * N * 4 * COUNT), made = []
const byte = (tile, x, y) => ((N - 1 - y) * N + x + ART[tile] * N * N) * 4   // y runs down from the top
/** They have come. */
export const fillTiles = all => { data.set(all); for (const t of made) t.needsUpdate = true }

/** A few dots of colour from a thing, for crumbs. */
export function crumb(art) {
  for (;;) { const c = ART[art] * N * N * 4 + Math.floor(Math.random() * N * N) * 4; if (data[c + 3]) return [data[c] / 255, data[c + 1] / 255, data[c + 2] / 255] }
}

export function tileTexture(anisotropy) {
  const t = new DataArrayTexture(data, N, N, COUNT); made.push(t)
  Object.assign(t, { colorSpace: SRGBColorSpace, magFilter: NearestFilter, minFilter: LinearMipmapLinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: true, anisotropy, needsUpdate: true })
  return t
}

/** A random colour of a block, 0..1, as on screen. For chips and dust. */
export function chip(id) {
  const [top, side = top] = BLOCKS[id].tiles
  for (;;) { const c = byte(side, Math.floor(Math.random() * N), Math.floor(Math.random() * N)); if (data[c + 3]) return [data[c] / 255, data[c + 1] / 255, data[c + 2] / 255] }
}

/** One picture, as a canvas. */
export const picture = (layer, shade = 0) => {
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }), f = c.getContext('2d', { willReadFrequently: true }), image = f.createImageData(N, N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const from = ((N - 1 - y) * N + x + layer * N * N) * 4, to = (y * N + x) * 4; for (let i = 0; i < 3; i++) image.data[to + i] = data[from + i] * (1 - shade); image.data[to + 3] = data[from + 3] }
  f.putImageData(image, 0, 0)
  return c
}
/** One picture as a value for a style, to cover a surface with. */
export const cover = (name, shade) => `url(${picture(ART[name], shade).toDataURL()})`
const icons = {}
/** Draws boxes seen from a corner. */
function drawBoxes(g, id) {
  const X = [1.75, 0.875], Z = [-1.75, 0.875], at = (x, y, z) => [32 + 1.75 * (x - z), 4 + 0.875 * (x + z) + 1.9 * (16 - y)]
  const side = (tile, shade, u, v, [x, y], a, b, w, h) => { g.setTransform(...u, ...v, x, y); g.drawImage(picture(tile, shade), a, b, w, h, 0, 0, w, h) }
  for (const [a, b, c, d, e, f, own] of [...BLOCKS[id].show || BLOCKS[id].boxes].sort((p, q) => p[1] - q[1] || p[0] + p[2] - q[0] - q[2])) {
    const t = own ? Array(6).fill(TILE[own]) : TILES[id]
    side(t[2], 0, X, Z, at(a, e, c), a, c, d - a, f - c); side(t[4], 0.2, X, [0, 1.9], at(a, e, f), a, 16 - e, d - a, e - b); side(t[0], 0.42, [1.75, -0.875], [0, 1.9], at(d, e, f), 16 - f, 16 - e, f - c, e - b)
  }
}
/** The address of a little picture of a thing, for a slot. Blocks are seen from a corner. */
export function icon(id) {
  if (icons[id]) return icons[id]
  const it = ITEMS[id]
  if (it?.art || !it) return icons[id] = picture(ART[it?.art ?? id]).toDataURL()
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = canvas.getContext('2d', { willReadFrequently: true })   // kept off the graphics card: reading it back from there stops the game
  const t = TILES[it.block]
  g.imageSmoothingEnabled = false
  if (BLOCKS[it.block].boxes) drawBoxes(g, it.block)
  else for (const [tile, shade, ...m] of [[t[2], 0, 1.75, 0.875, -1.75, 0.875, 32, 4], [t[0], 0.2, 1.75, 0.875, 0, 1.9, 4, 18], [t[4], 0.42, 1.75, -0.875, 0, 1.9, 32, 32]]) {
    g.setTransform(...m)
    g.drawImage(picture(tile, shade), 0, 0)
  }
  return icons[id] = canvas.toDataURL()
}
