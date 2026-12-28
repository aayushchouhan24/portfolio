// The faces of the lords as small pictures, for the map: their own heads, seen from the front.
import { LORDS } from '../world/lords.js'
import { MODELS } from './bodies.js'
import { ART, picture } from './tiles.js'

const ACROSS = 20, DOTS = 2   // how many sixteenths of a block one sees, and how many pixels each has
/** The face of a lord, as a new canvas. */
export function face(name, hue = LORDS[name]?.hue || [1, 0.5, 0.12]) {
  const c = Object.assign(document.createElement('canvas'), { width: ACROSS * DOTS, height: ACROSS * DOTS, ariaHidden: 'true' }), g = c.getContext('2d'), all = MODELS[name], beast = all.some(p => p.role === 'jaw')
  const back = hue.map(v => Math.round(30 + v * 80)); g.fillStyle = `rgb(${back})`; g.fillRect(0, 0, c.width, c.height)
  const neck = beast && all.find(p => p.role === 'jaw').chain.slice(0, -1), at = p => { const s = [...p.off]; if (beast) for (const [x, y, z] of p.chain.slice(neck.length)) { s[0] += x; s[1] += y; s[2] += z } return s }
  const head = all.filter(p => beast ? p.role === 'jaw' || p.role === 'neck' && p.chain.length === neck.length : p.role === 'head').map(p => ({ p, at: at(p) })).sort((a, b) => a.at[2] + a.p.size[2] / 2 - b.at[2] - b.p.size[2] / 2)
  for (const { p: { size: [w, h, d], tint, glow }, at: [x, y, z] } of head) {
    if (d < 0.15) continue   // a sheet with the face painted on it
    const light = glow ? 1.2 : 0.75 + Math.min(0.3, Math.max(0, (z + d / 2) * 0.03)), px = v => Math.round(v * DOTS)
    g.fillStyle = `rgb(${(tint || [0.12, 0.1, 0.1]).map(v => Math.min(255, Math.round((v * light) ** (1 / 2.2) * 255)))})`
    g.fillRect(px(ACROSS / 2 + x - w / 2), px(ACROSS / 2 + 5 - y - h / 2), Math.max(1, px(w)), Math.max(1, px(h)))
  }
  return c
}
/** The face of whoever one talks to. */
export const portrait = skin => MODELS[skin].some(p => p.tint) ? face(skin, [1, 0.42, 0.02]) : picture(ART.villagerFace)
/** All of somebody who stands on two feet, seen from the front, on nothing. */
export function whole(name) {
  const D = 12, W = 26, H = 44, c = Object.assign(document.createElement('canvas'), { width: W * D, height: H * D, ariaHidden: 'true' }), g = c.getContext('2d')
  for (const { size: [w, h, d], pivot, off, tint, glow, lean3, z = pivot[2] + off[2] + d / 2 } of [...MODELS[name]].sort((a, b) => a.pivot[2] + a.off[2] + a.size[2] / 2 - b.pivot[2] - b.off[2] - b.size[2] / 2)) {
    const light = glow ? 1.2 : 0.72 + Math.min(0.34, Math.max(0, (z + 4) * 0.04)), shade = k => `rgb(${(tint || [0.12, 0.1, 0.1]).map(v => Math.min(255, Math.round((v * light * k) ** (1 / 2.2) * 255)))})`
    g.save(); g.translate((W / 2 + pivot[0] + off[0]) * D, (H - 1 - pivot[1] - off[1]) * D); g.rotate(-(lean3?.[2] || 0))
    g.fillStyle = shade(1); g.fillRect(-w / 2 * D, -h / 2 * D, w * D, h * D)
    if (w > 2 && h > 2) { g.fillStyle = shade(0.72); g.fillRect(-w / 2 * D, (h / 2 - h * 0.16) * D, w * D, h * 0.16 * D); g.fillRect((w / 2 - 0.7) * D, -h / 2 * D, 0.7 * D, h * D); g.fillStyle = shade(1.25); g.fillRect(-w / 2 * D, -h / 2 * D, w * D, 0.5 * D) }
    g.restore()
  }
  return c
}
