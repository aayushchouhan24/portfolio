// Builds public/intro.bin: the slimmed body shape plus every font, cut down to the letters we draw. One file, one request.
// Run `npm run pack` after changing words, sentences, fonts or tools/me.glb.
import { readFileSync, writeFileSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { fontLetters } from '../src/film/words.js'
import { cleanEar, cleanFace } from './face.mjs'
import { PARTS, split } from './parts.mjs'
import { READ } from '../src/film/story.js'

// triangles per part: the face and hands get the most, big calm cloth the least
const BUDGET = { skin: 13000, hair: 4500, hoodie: 5000, jacket: 9000, trousers: 4000, shoes: 2500 }
const parts = [], head = {}
let size = 0
const put = data => { const at = size; parts.push(data); size += data.length; return [at, data.length] }

// ---- shape: positions only; normals are recomputed in the browser
await MeshoptDecoder.ready; await MeshoptSimplifier.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const node = (await io.read('tools/me.glb')).getRoot().listNodes().find(n => n.getMesh())
const prim = node.getMesh().listPrimitives()[0], raw = prim.getAttribute('POSITION'), p = [], SCALE = 1.9395
let P = new Float32Array(raw.getCount() * 3)
for (let i = 0; i < raw.getCount(); i++) { raw.getElement(i, p); P.set([-p[2] * SCALE, p[1] * SCALE, p[0] * SCALE], i * 3) }   // the scan looks along x; we want it to look at us
let [fine] = MeshoptSimplifier.simplify(new Uint32Array(prim.getIndices().getArray()), P, 3, 900000 * 3, 0.002)
let label = split(P, fine)
const SKIN = PARTS.indexOf('skin'), HAIR = PARTS.indexOf('hair'), GONE = PARTS.indexOf('gone')
for (const mend of [cleanFace, (...a) => cleanEar(...a, -1), (...a) => cleanEar(...a, 1)]) {
  const patch = mend(P, fine, t => label[t] === SKIN || label[t] === HAIR), old = P.length / 3
  label = Uint8Array.from([...label.map((k, t) => (k === SKIN || k === HAIR) && patch.replaces(t) ? GONE : k), ...patch.index.filter((_, i) => i % 3 === 0).map(() => SKIN)])
  P = Float32Array.from([P, patch.position].flatMap(a => [...a]))
  fine = Uint32Array.from([...fine, ...patch.index.map(i => i + old)])
}
const Q = [], index = [], counts = []
PARTS.forEach((name, k) => {
  if (!BUDGET[name]) return   // left out of the shape
  const mine = fine.filter((_, i) => label[i / 3 | 0] === k)
  const [slim, error] = MeshoptSimplifier.simplify(mine, P, 3, BUDGET[name] * 3, 0.02, ['Prune'])
  const [order, count] = MeshoptEncoder.reorderMesh(slim, true, true), base = Q.length / 3
  order.forEach((to, from) => { if (to !== 0xffffffff) for (let c = 0; c < 3; c++) Q[(base + to) * 3 + c] = Math.round((P[from * 3 + c] + 1) * 32767) })
  for (const i of slim) index.push(base + i)
  counts.push([name, count])
  console.log(`${name}: ${slim.length / 3} triangles, error ${error.toFixed(5)}`)
})
const count = Q.length / 3
if (count > 65535) throw new Error('too many vertices for 16-bit indices')
// differences between neighbours are small numbers, and small numbers compress well
const out = new Uint8Array(count * 6 + index.length * 2)
const word = (at, stride, v) => { v = ((v << 1) ^ (v >> 31)) & 0xffff; out[at] = v & 255; out[at + stride] = v >> 8 }
for (let c = 0; c < 3; c++) for (let i = 0; i < count; i++) word(c * count * 2 + i, count, ((Q[i * 3 + c] - (i ? Q[i * 3 - 3 + c] : 0)) << 16) >> 16)
let top = 0
for (let i = 0; i < index.length; i++) { const v = top - index[i]; if (!v) top++; out[count * 6 + i] = v & 255; out[count * 6 + index.length + i] = v >> 8 }
const id = f => `${f.style === 'italic' ? 'italic ' : ''}${f.weight} "${f.family}"`, used = new Set(fontLetters('').map(([font]) => font))
if (process.argv.includes('--shape')) {   // only the body changed: keep the fonts already packed
  const old = readFileSync('public/intro.bin'), start = 4 + old.readUInt32LE(0), was = JSON.parse(old.subarray(4, start))
  head.fonts = was.fonts.filter(f => used.has(id(f))).map(f => ({ ...f, at: put(old.subarray(start + f.at[0], start + f.at[0] + f.at[1])) }))
} else head.fonts = await fonts()
// Last in the file: the browser reads it as it arrives, and the first font is the one the gate is waiting for.
head.shape = { at: put(deflateRawSync(out, { level: 9 })), vertices: count, indices: index.length, parts: counts }
console.log(`shape: ${index.length / 3} triangles, ${count} vertices, ${head.shape.at[1]} bytes`)

// ---- fonts
async function fonts() {
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
  const list = await Promise.all(fontLetters(READ.flatMap(g => g.lines.flat()).map(w => w[0]).join('')).map(async ([font, text]) => {
    const [, italic, weight, family] = font.match(/(italic )?(\d+) "(.+)"/)
    const base = `https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}`
    let css
    // single-weight families reject an axis, so fall back to the plain request
    for (const axis of [family === 'Playfair' ? `:opsz,wght@5..1200,${weight}` : italic ? `:ital,wght@1,${weight}` : `:wght@${weight}`, '']) {
      const r = await fetch(`${base}${axis}&text=${encodeURIComponent(text)}`, { headers: { 'User-Agent': UA } })
      if (r.ok) { css = await r.text(); break }
    }
    const urls = [...(css || '').matchAll(/url\((.+?)\)/g)].map(u => u[1])
    if (urls.length !== 1) throw new Error(`${font}: expected one font file, got ${urls.length}`)
    const data = new Uint8Array(await (await fetch(urls[0])).arrayBuffer())
    if (String.fromCharCode(...data.slice(0, 4)) !== 'wOF2') throw new Error(`${font}: not a woff2`)
    console.log(`${font}: ${data.length}`)
    return { family, weight, style: italic ? 'italic' : 'normal', data }
  }))
  return list.map(({ data, ...f }) => ({ ...f, at: put(data) }))
}

const json = Buffer.from(JSON.stringify(head)), length = Buffer.alloc(4)
length.writeUInt32LE(json.length)
writeFileSync('public/intro.bin', Buffer.concat([length, json, ...parts]))
console.log(`public/intro.bin: ${4 + json.length + size} bytes`)
