// The faces of the lords as small pictures, for the map: their own heads, seen from the front.
import { LORDS } from '../world/lords.js'
import { MODELS } from './bodies.js'

const ACROSS = 20, DOTS = 2   // how many sixteenths of a block one sees, and how many pixels each has
/** The face of a lord, as a new canvas. */
export function face(name) {
  const c = Object.assign(document.createElement('canvas'), { width: ACROSS * DOTS, height: ACROSS * DOTS, ariaHidden: 'true' }), g = c.getContext('2d'), all = MODELS[name], beast = all.some(p => p.role === 'jaw')
  const back = (LORDS[name].hue || [1, 0.5, 0.12]).map(v => Math.round(30 + v * 80)); g.fillStyle = `rgb(${back})`; g.fillRect(0, 0, c.width, c.height)
  const neck = beast && all.find(p => p.role === 'jaw').chain.slice(0, -1), at = p => { const s = [...p.off]; if (beast) for (const [x, y, z] of p.chain.slice(neck.length)) { s[0] += x; s[1] += y; s[2] += z } return s }
  const head = all.filter(p => beast ? p.role === 'jaw' || p.role === 'neck' && p.chain.length === neck.length : p.role === 'head').map(p => ({ p, at: at(p) })).sort((a, b) => a.at[2] + a.p.size[2] / 2 - b.at[2] - b.p.size[2] / 2)
  for (const { p: { size: [w, h, d], tint, glow }, at: [x, y, z] } of head) {
    const light = glow ? 1.2 : 0.75 + Math.min(0.3, Math.max(0, (z + d / 2) * 0.03)), px = v => Math.round(v * DOTS)
    g.fillStyle = `rgb(${(tint || [0.12, 0.1, 0.1]).map(v => Math.min(255, Math.round((v * light) ** (1 / 2.2) * 255)))})`
    g.fillRect(px(ACROSS / 2 + x - w / 2), px(ACROSS / 2 + 5 - y - h / 2), Math.max(1, px(w)), Math.max(1, px(h)))
  }
  return c
}
