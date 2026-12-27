// What hangs at the gate of the Hidden Leaf Village: a banner with its name, and a map of the village on a board.
import { pixelFont } from './letters.js'
import { HOME, spotOf } from '../world/leafvillage.js'
import { DOME, GATE, HALL, LOTS } from '../world/village.js'

const FONT = 'Pixel, monospace', CREAM = '#f6ecd2', RED = '#a8281e', INK = '#38230f'
const sheet = (width, height) => { const canvas = Object.assign(document.createElement('canvas'), { width, height }); return [canvas, canvas.getContext('2d')] }
const leaf = (g, x, y, r, turn) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = CREAM; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r); g.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r); g.fill(); g.strokeStyle = RED; g.lineWidth = r / 9; g.beginPath(); g.moveTo(0, -r * 0.6); g.lineTo(0, r); for (const s of [-1, 1]) for (const h of [-0.1, 0.25]) { g.moveTo(0, r * (h + 0.2)); g.lineTo(s * r * 0.28, r * h) } g.stroke(); g.restore() }

/** The game brings its letters only after the start screen, and this may be drawn before. */
export const gateFont = async () => { if (![...document.fonts].some(f => f.family === 'Pixel')) document.fonts.add(await new FontFace('Pixel', pixelFont()).load()) }
/** The banner, eight wide and two high: red cloth with a pale rim. */
export function drawBanner() {
  const [canvas, g] = sheet(1024, 256)
  g.fillStyle = RED; g.fillRect(0, 0, 1024, 256); for (let x = 0; x < 1024; x += 16) for (let y = 0; y < 256; y += 16) { g.fillStyle = `rgba(0,0,0,${((x * 7 + y * 13) / 16 % 5) * 0.018})`; g.fillRect(x, y, 16, 16) }
  g.strokeStyle = CREAM; g.lineWidth = 10; g.strokeRect(18, 18, 988, 220); leaf(g, 100, 128, 70, 0.35); leaf(g, 924, 128, 70, -0.35)
  g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `72px ${FONT}`; g.fillText('Hidden Leaf Village', 512, 132, 690)
  return canvas
}
/** The village from above, with the names of its places. above: the island, a pixel a block. */
export function drawVillage(above) {
  const [canvas, g] = sheet(1024, 1024), x0 = HOME.x - 70, z0 = HOME.z - 74, size = 148, K = 928 / size
  g.fillStyle = '#c9b484'; g.fillRect(0, 0, 1024, 1024); g.imageSmoothingEnabled = false; g.drawImage(above, x0, z0, size, size, 48, 48, 928, 928); g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(48, 48, 928, 928)
  const lot = name => { const [, i, k] = LOTS.find(l => l[0] === name); return [i, k] }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  for (const [name, [i, k], color] of [['Ramen', lot('noodles')], ['Tea house', lot('tea')], ['Clinic', lot('clinic')], ['Forge', lot('smithy')], ['Main hall', [HALL.i, HALL.k]], ['Training dome', [DOME.i, DOME.k]], ['Academy', [47, 28]], ['You are here', [0, GATE.k - 6], '#ffe45a']]) {
    const [a, b] = spotOf(i, k), x = 48 + (a - x0) * K, y = 48 + (b - z0) * K; g.font = `46px ${FONT}`; const half = g.measureText(name).width / 2, at = Math.min(960 - half, Math.max(64 + half, x))
    g.strokeStyle = '#000'; g.lineWidth = 12; g.strokeText(name, at, y); g.fillStyle = color || '#fff'; g.fillText(name, at, y)
  }
  return canvas
}
