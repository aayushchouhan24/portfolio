// The white world from above, for a map of it. It draws without three.js, so that the admin page stays light. Where things stand is in white.js and crew.js.
const WIDE = 128, INK = '#17171c', RED = '#c8102e'   // from edge to edge: one can walk 60 from the chair

/** Where x and z are on the map: 0 to 1 from the west, 0 to 1 from the north. */
export const spotInWhite = (x, z) => [x / WIDE + 0.5, z / WIDE + 0.5]
/** Paints it onto a square canvas, size pixels wide. */
export function drawWhite(g, size) {
  const k = size / WIDE, ring = (r, color, wide) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d9dbe6'; g.fillRect(0, 0, size, size)
  g.setTransform(k, 0, 0, k, size / 2, size / 2)
  g.fillStyle = '#fbfbfd'; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fill()
  g.save(); g.clip(); g.strokeStyle = '#e3e5ee'; g.lineWidth = 0.3; g.beginPath()
  for (let i = -60; i <= 60; i += 6) { g.moveTo(i, -60); g.lineTo(i, 60); g.moveTo(-60, i); g.lineTo(60, i) }
  g.stroke(); g.restore(); ring(60, '#a9adc2', 0.6)
  g.strokeStyle = '#8d90a8'; g.lineWidth = 0.4; g.beginPath()   // the cracks where everybody lands
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + i % 2 * 0.2, r = 3.4 + i % 3; g.moveTo(0, 13); g.lineTo(Math.cos(a) * r, 13 + Math.sin(a) * r) }
  g.stroke()
  // what stands there is drawn larger than it is, or a phone would not show it
  g.fillStyle = INK; g.font = '900 5px Impact, "Arial Black", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('AAYUSH', 4.4, 5.4)
  g.strokeStyle = RED; g.lineWidth = 1.1; g.strokeRect(-17, -0.8, 3.4, 6.6)   // the goal, and its ball
  g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.arc(-6, 6.4, 1.5, 0, 7); g.fill(); g.stroke()
  g.lineWidth = 0.9; g.fillRect(-3, -3.4, 6, 6); g.strokeRect(-3, -3.4, 6, 6)   // the chair, and the book that is the way on
  g.fillStyle = RED; g.fillRect(-2.1, -0.2, 4.2, 2.2)
}
