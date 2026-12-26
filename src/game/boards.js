// What is written on the signs people put up, on both sides of the board.
import * as THREE from 'three'
import { BLOCKS, W } from '../world/land.js'

const FAR = 28, MOST = 24, LINES = 4   // how far one can read, how many signs at once
const DEEP = 0.0665, MIDDLE = 0.6875   // the board of land.js: half of its thickness and a hair, and its middle
const { floor, hypot, max, min } = Math
/** Words in at most four lines, each as short as that allows. */
export function lines(text) {
  const words = text.split(/\s+/).filter(Boolean)
  for (let wide = max(8, Math.ceil(text.length / LINES)); ; wide++) {
    const out = ['']
    for (let w of words) {
      if (out.at(-1) && out.at(-1).length + 1 + w.length > wide) out.push('')
      while (w.length > wide) { out[out.length - 1] = w.slice(0, wide); w = w.slice(wide); out.push('') }   // a word without end
      out[out.length - 1] += (out.at(-1) ? ' ' : '') + w
    }
    if (out.length <= LINES) return out
  }
}
function picture(text) {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), g = c.getContext('2d'), rows = lines(text)
  let size = min(48, floor(112 / rows.length)); g.font = `${size}px Pixel, sans-serif`
  const wide = max(...rows.map(r => g.measureText(r).width)); if (wide > 240) { size = floor(size * 240 / wide); g.font = `${size}px Pixel, sans-serif` }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a0f06'
  rows.forEach((r, i) => g.fillText(r, 128, 64 + (i - (rows.length - 1) / 2) * size * 1.1))
  const map = new THREE.CanvasTexture(c); map.magFilter = THREE.NearestFilter; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  return map
}
export function createBoards(world) {
  const shown = new Map(), sheet = new THREE.PlaneGeometry(0.84, 0.42)
  const drop = (k, s) => { world.group.remove(s.root); s.map.dispose(); s.ink.dispose(); shown.delete(k) }
  /** signs: cell -> text, eye: where we look from. */
  return function boards(signs, eye) {
    const near = []
    for (const [k, text] of signs) {
      const x = k % W, z = floor(k / W) % W, y = floor(k / W / W), far = hypot(x + 0.5 - eye.x, y + 0.5 - eye.y, z + 0.5 - eye.z), name = far < FAR && text && BLOCKS[world.get(x, y, z)].name
      if (name && /^SignX?$/.test(name)) near.push([far, k, text, x, y, z, name === 'SignX'])
    }
    const now = new Map(near.sort((a, b) => a[0] - b[0]).slice(0, MOST).map(n => [n[1], n]))
    for (const [k, s] of shown) if (now.get(k)?.[2] !== s.text || now.get(k)[6] !== s.across) drop(k, s)
    for (const [k, [, , text, x, y, z, across]] of now) if (!shown.has(k)) {
      const map = picture(text), ink = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.3 }), root = new THREE.Group()
      for (const side of [1, -1]) { const m = new THREE.Mesh(sheet, ink); m.position.z = side * DEEP; if (side < 0) m.rotation.y = Math.PI; root.add(m) }
      root.position.set(x + 0.5, y + MIDDLE, z + 0.5); if (across) root.rotation.y = Math.PI / 2
      world.group.add(root); shown.set(k, { root, map, ink, text, across })
    }
  }
}
