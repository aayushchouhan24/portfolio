// Heads of people as small pictures of eight by eight dots: for maps and lists.
import { lookOf, tone } from '../world/looks.js'

export function paintHead(g, look, x = 0, y = 0) {
  const dot = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h) }
  dot(look.skin, 0, 0, 8, 8); dot(look.hair, 0, 0, 8, 2); dot(look.hair, 0, 2, 1, 2); dot(look.hair, 7, 2, 1, 2); dot(look.hair, 3, 2)
  dot('#fff', 1, 4); dot(look.eye, 2, 4); dot(look.eye, 5, 4); dot('#fff', 6, 4); dot(tone(look.skin, 0.8), 3, 6, 2)
  if (look.glasses) { for (const a of [0, 5]) dot(look.glasses, a, 4, 3); dot(look.eye, 1, 4); dot(look.eye, 6, 4); dot(look.glasses, 3, 4, 2) }
  if (look.beard) { dot(look.hair, 1, 7, 6); dot(look.hair, 0, 5, 1, 3); dot(look.hair, 7, 5, 1, 3) }
}
/** The head of a name, as a new canvas. */
export const head = name => { const c = Object.assign(document.createElement('canvas'), { width: 8, height: 8, ariaHidden: 'true' }); paintHead(c.getContext('2d'), lookOf(name)); return c }
const kept = new Map()
/** The same, kept for drawing it again and again. */
export const headOf = name => { if (!kept.has(name)) { if (kept.size > 200) kept.clear(); kept.set(name, head(name)) } return kept.get(name) }
