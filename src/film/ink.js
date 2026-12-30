/** Gets a canvas ready for the words. Returns what puts one there: [word, font, size of the type, x, y]. flip: upside down. */
export function ink(g, size, flip) {
  g.fillRect(0, 0, size, size); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'
  // always the same size, drawn larger or smaller: a browser takes long over each font it has not had yet
  return ([word, font, px, x, y]) => { g.font = font.replace('"', '100px "') + ', sans-serif'; g.setTransform(px / 100, 0, 0, (flip ? -px : px) / 100, x, flip ? size - y : y); g.fillText(word, 0, 0) }
}
