// The map that hangs on the wall: the island, who made it, how to move, where to find me. Links can be clicked on it.
import { SPAWN } from '../world/spot.js'
import { LAND, drawRoad } from './minimap.js'
import { SECRETS } from '../world/tale.js'

const WIDE = 2560, TALL = 1280, INK = '#38230f', RED = '#a3271b'
const SWASH = '"Berkshire Swash"', TEXT = 'italic 800'
const LINKS = [['GitHub', 'https://github.com/aayushchouhan24'], ['LinkedIn', 'https://www.linkedin.com/in/aayushchouhan24/'], ['Instagram', 'https://www.instagram.com/aayushchouhan_24/'], ['X', 'https://x.com/aayushchouhan24']]
const KEYS = [['W A S D', 'walk'], ['Space', 'jump, swim'], ['Ctrl', 'sprint'], ['Left click', 'mine, hit'], ['Right click', 'build, use'], ['Hold right', 'eat, bow'], ['E', 'bag, craft'], ['1 to 9, wheel', 'pick item'], ['Q', 'drop'], ['F', 'swap hands'], ['Shift', 'sneak'], ['Shift (boat)', 'get out'], ['M', 'big map'], ['F5', 'change view'], ['F1', 'hide bars'], ['F6', 'free camera'], ['Esc', 'menu'], ['T', 'chat']]
const FINGERS = [['Left thumb', 'walk'], ['Right thumb', 'look'], ['Mine', 'dig, hit'], ['Use', 'build, open, eat'], ['Three dots', 'bag, craft'], ['Camera', 'change view'], ['Small map', 'big map'], ['Sneak', 'leave boat'], ['II', 'menu, log in']]

const beat = () => new Promise(requestAnimationFrame)   // the film is running: a little in each frame

/** above: the island, a pixel a block. Returns { island, image, links, canvas }, island: [left, top, width, height] of the land on it in 0..1, image upside down as the graphics card likes it, links being [href, left, top, right, bottom] in 0..1 from the top left. */
export async function drawSign(above, touch) {
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDE, height: TALL }), g = canvas.getContext('2d', { willReadFrequently: true })
  const small = (w, h, paint) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), k = c.getContext('2d'), i = k.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, c = paint(x, y); i.data[o] = c[0]; i.data[o + 1] = c[1]; i.data[o + 2] = c[2]; i.data[o + 3] = 255 }; k.putImageData(i, 0, 0); return c }
  g.imageSmoothingEnabled = false
  // paper, darker and torn toward its edge
  const pw = WIDE / 16, ph = TALL / 16
  g.drawImage(small(pw, ph, (x, y) => {
    const edge = Math.min(x, y, pw - 1 - x, ph - 1 - y), k = (edge < 1 ? 0.5 : edge < 2 + Math.random() * 2 ? 0.8 : 1) * (0.965 + Math.random() * 0.05)
    return [232 * k, 212 * k, 166 * k]
  }), 0, 0, WIDE, TALL)

  await beat()
  // ---- the island from above
  const { from, low, size } = LAND, box = [90, 84, 900]
  g.drawImage(above, from, low, size, size, box[0], box[1], box[2], box[2])
  g.save(); g.translate(box[0], box[1]); g.scale(box[2] / size, box[2] / size); g.translate(-from, -low); drawRoad(g, '#f3e6c3', 4, []); drawRoad(g, RED, 1.8, [3, 4]); g.restore()
  g.strokeStyle = INK
  g.lineWidth = 8
  g.strokeRect(box[0], box[1], box[2], box[2])
  await beat()
  const px = box[0] + (SPAWN[0] - from) / size * box[2], pz = box[1] + (SPAWN[2] - low) / size * box[2]
  const write = (text, x, y, font, color = INK, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y); return g.measureText(text).width }
  g.strokeStyle = RED
  g.lineWidth = 11
  g.beginPath(); g.moveTo(px - 19, pz - 19); g.lineTo(px + 19, pz + 19); g.moveTo(px + 19, pz - 19); g.lineTo(px - 19, pz + 19); g.stroke()
  g.strokeStyle = '#f3e6c3'   // a halo, or the coast runs through the letters
  g.lineJoin = 'round'
  g.font = `62px ${SWASH}`
  g.textAlign = 'center'
  g.strokeText('You are here', px, pz + 84)
  write('You are here', px, pz + 84, g.font, RED, 'center')

  await beat()
  // ---- what there is to find
  const body = `"Playfair Display"`, L = 1090;
  [['Dotted path', `${SECRETS.length} places that tell my story`], ['Purple gate', 'in the village: all my projects'], ['Over the sea', 'a whole continent: take a boat'], ['At a station', 'open the map, fly to another']].forEach(([key, what], i) => {
    write(key, 90, 1062 + i * 48, `${TEXT} 42px ${body}`, RED)
    write(what, 420, 1062 + i * 48, `${TEXT} 40px ${body}`)
  })

  await beat()
  // ---- who
  write('Aayush Chouhan', L, 206, `150px ${SWASH}`)
  write('Creative developer, software developer', L, 288, `${TEXT} 52px ${body}`)
  write('and reverse engineer in Bhopal, India', L, 350, `${TEXT} 52px ${body}`);
  [['7+', 'years building'], ['300+', 'projects'], ['11', 'npm packages']].forEach(([n, what], i) => {
    const x = L + [0, 330, 600][i]
    write(n, x, 480, `100px ${SWASH}`, RED)
    write(what, x, 530, `${TEXT} 38px ${body}`)
  });
  ['Core team at', 'Sheryians', 'Coding School'].forEach((s, i) => write(s, L + 960, 424 + i * 54, `${TEXT} 46px ${body}`))
  await beat()
  let x = L
  const links = LINKS.map(([name, href]) => {
    const y = 648, from = x, w = write(name, x, y, `84px ${SWASH}`, RED)
    g.fillRect(x, y + 14, w, 7)
    x += w + 64
    return [href, (from - 16) / WIDE, (y - 76) / TALL, (from + w + 16) / WIDE, (y + 34) / TALL]
  })

  await beat()
  // ---- how to move
  const help = touch ? FINGERS : KEYS, rows = help.length / 3, [step, big] = touch ? [104, 50] : [62, 41]
  write('Controls', L, 776, `72px ${SWASH}`)
  help.forEach(([key, what], i) => {
    const col = Math.floor(i / rows), x = L + [0, 475, 935][col], y = 854 + (i % rows) * step
    write(key, x, y, `${TEXT} ${big}px ${body}`, RED)
    if (touch) write(what, x, y + 46, `${TEXT} 42px ${body}`); else write(what, x + [250, 240, 235][col], y, `${TEXT} 36px ${body}`)
  })
  return { island: [box[0] / WIDE, box[1] / TALL, box[2] / WIDE, box[2] / TALL], image: await createImageBitmap(canvas, { imageOrientation: 'flipY' }), links, canvas }
}
