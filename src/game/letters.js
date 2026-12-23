// The letters of the block world: our own, on a grid of eight pixels, made into a font right here. Nothing to load.
// Each: the letter, how wide it is, then one digit of base 32 for every row from the top, its highest bit on the left. The eighth row hangs below the line.
const LETTERS = `A5ehvhhhh B5uhuhhhu C5ehggghe D5uhhhhhu E5vgsgggv F5vgsgggg G5fgjhhhe H5hhvhhhh I37222227 J511111he K5hisihhh L5ggggggv M5hrlhhhh N5hpljhhh O5ehhhhhe P5uhugggg Q5ehhhhid R5uhuhhhh S5fge11he T5v444444 U5hhhhhhe V5hhhhaa4 W5hhhhlrh X5ha4ahhh Y5ha44444 Z5v1248gv a500e1fhf b5ggmphhu c500ehghe d511djhhf e500ehvgf f434f4444 g500fhhf1u h5ggmphhh i11011111 j510111hhe k4889aca9 l22222221 m500qllhh n500uhhhh o500ehhhe p500mphugg q500djhf11 r500mpggg s500fge1u t32722221 u500hhhhf v500hhha4 w500hhllf x500ha4ah y500hhhf1u z500v248v 05ehjlphe 154c4444v 25eh168hv 35eh161he 45359hv11 55vgu11he 6568guhhe 75vh12444 85ehhehhe 95ehhf12c .10000011 ,100000111 :10110011 ;101100111 !11111101 ?5eh12404 '11100000 "35500000 -5000v000 +5044v440 /5122488g (33444443 )36111116 %5hi2489h &54a4dmid #5aavavaa *35250000 =500v00v0 _50000000v <41248421 >48421248`
const PX = 128

/** The font file, as bytes. */
export function pixelFont() {
  const glyphs = [[[], 4], [[], 4]], codes = [[32, 1]]   // [boxes, width]
  for (const l of LETTERS.split(' ')) {
    const wide = +l[1], boxes = []
    ;[...l.slice(2)].forEach((c, y) => { const row = parseInt(c, 32); for (let x = 0; x < wide; x++) if (row >> (wide - 1 - x) & 1) { let n = 1; while (x + n < wide && row >> (wide - 1 - x - n) & 1) n++; boxes.push([x * PX, (6 - y) * PX, (x + n) * PX, (7 - y) * PX]); x += n } })
    codes.push([l.codePointAt(0), glyphs.push([boxes, wide + 1]) - 1])
  }
  codes.sort((a, b) => a[0] - b[0])
  // everything is big-endian: B, H and I for one, two and four bytes
  const pack = (...parts) => { const out = []; for (let i = 0; i < parts.length; i += 2) for (const v of [parts[i + 1]].flat()) for (let k = { B: 0, H: 8, I: 24 }[parts[i]]; k >= 0; k -= 8) out.push(v >> k & 255); return out }
  const glyf = [], loca = [0]
  for (const [boxes] of glyphs) {
    if (boxes.length) {
      const xs = boxes.flatMap(b => [b[0], b[0], b[2], b[2]]), ys = boxes.flatMap(b => [b[1], b[3], b[3], b[1]]), steps = a => a.map((v, i) => v - (i ? a[i - 1] : 0))
      glyf.push(...pack('H', [boxes.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], 'H', boxes.map((_, i) => i * 4 + 3), 'H', 0, 'B', xs.map(() => 1), 'H', steps(xs), 'H', steps(ys)))
      while (glyf.length % 4) glyf.push(0)
    }
    loca.push(glyf.length)
  }
  const n = codes.length + 1, segs = 2 ** Math.floor(Math.log2(n)), wide = glyphs.map(g => g[1] * PX), left = glyphs.map(([b]) => b.length ? Math.min(...b.map(v => v[0])) : 0), most = Math.max(...glyphs.map(g => g[0].length))
  const table = pack('H', [4, 16 + n * 8, 0, n * 2, segs * 2, Math.log2(segs), (n - segs) * 2], 'H', [...codes.map(c => c[0]), 65535], 'H', 0, 'H', [...codes.map(c => c[0]), 65535], 'H', [...codes.map(c => c[1] - c[0]), 1], 'H', Array(n).fill(0))
  const name = [...'Pixel'].flatMap(c => [0, c.charCodeAt(0)])
  const tables = {
    'OS/2': pack('H', [4, 700, 400, 5, 0, 512, 512, 0, 128, 512, 512, 0, 384, 64, 256, 0], 'B', Array(10).fill(0), 'I', [1, 0, 0, 0], 'B', [32, 32, 32, 32], 'H', [64, 33, 126, 1024, -256, 0, 1024, 256], 'I', [1, 0], 'H', [640, 896, 0, 32, 1]),
    cmap: pack('H', [0, 1, 3, 1], 'I', 12, 'B', table), glyf,
    head: pack('I', [0x10000, 0x10000, 0, 0x5F0F3CF5], 'H', [3, 1024], 'I', [0, 0, 0, 0], 'H', [0, -128, 768, 896, 0, 8, 2, 1, 0]),
    hhea: pack('I', 0x10000, 'H', [1024, -256, 0, 768, 0, 0, 768, 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length]),
    hmtx: pack('H', wide.flatMap((w, i) => [w, left[i]])), loca: pack('I', loca),
    maxp: pack('I', 0x10000, 'H', [glyphs.length, most * 4, most, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]),
    name: pack('H', [0, 4, 54], 'H', [1, 2, 4, 6].flatMap(id => [3, 1, 1033, id, name.length, 0]), 'B', name), post: pack('I', [0x30000, 0], 'H', [-128, 128], 'I', [0, 0, 0, 0, 0]),
  }
  const tags = Object.keys(tables), sum = b => { let s = 0; for (let i = 0; i < b.length; i += 4) s = s + ((b[i] << 24 | (b[i + 1] || 0) << 16 | (b[i + 2] || 0) << 8 | (b[i + 3] || 0)) >>> 0) >>> 0; return s }
  const head = pack('I', 0x10000, 'H', [tags.length, 128, 3, tags.length * 16 - 128]), data = []
  for (const tag of tags) {
    const b = tables[tag]
    head.push(...[...tag].map(c => c.charCodeAt(0)), ...pack('I', [sum(b), 12 + tags.length * 16 + data.length, b.length]))
    for (const v of b) data.push(v)
    while (data.length % 4) data.push(0)
  }
  return Uint8Array.from([...head, ...data])
}
