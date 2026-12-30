// Draws the sheet with all words beside the page. In: { size, faces: [family, weight, style, bytes], draws: see buildAtlas() in words.js }. Out: the picture, upside down as the card wants it.
import { ink } from './ink.js'
onmessage = async ({ data: { size, faces, draws } }) => {
  await Promise.all(faces.map(async ([family, weight, style, bytes]) => { const f = new FontFace(family, bytes, { weight, style }); await f.load().catch(() => {}); self.fonts.add(f) }))
  const canvas = new OffscreenCanvas(size, size), g = canvas.getContext('2d', { alpha: false })
  const draw = ink(g, size, true); for (const d of draws) draw(d)
  const picture = canvas.transferToImageBitmap(); postMessage(picture, [picture])
}
