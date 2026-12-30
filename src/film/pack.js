/**
 * Reads intro.bin (made by tools/pack.mjs) while it downloads, registering each font as it lands.
 * gate: the first screen's font is in; shape: everything is, resolves to the body shape, still packed.
 * fonts: all of them are, which is well before the shape: [family, weight, style, bytes] of each.
 * onProgress: called with 0..1 as the bytes come in.
 */
export function loadPack(onProgress) {
  let bytes = new Uint8Array(0), waits = [], size
  const have = size => new Promise((ok, fail) => { bytes.length >= size ? ok() : waits.push({ size, ok, fail }) })
  const pump = async () => {
    const r = await fetch('/intro.bin')
    if (!r.ok) throw new Error(`intro.bin: ${r.status}`)
    for (const reader = r.body.getReader(); ;) {
      const { done, value } = await reader.read()
      if (done) throw new Error('intro.bin ended early')   // only reaches those still waiting
      const more = new Uint8Array(bytes.length + value.length)
      more.set(bytes); more.set(value, bytes.length)
      bytes = more
      if (size) onProgress(bytes.length / size)
      waits = waits.filter(w => bytes.length < w.size || w.ok())
    }
  }
  const head = (async () => {
    await have(4)
    const start = 4 + new DataView(bytes.buffer).getUint32(0, true)
    await have(start)
    const json = JSON.parse(new TextDecoder().decode(bytes.subarray(4, start)))
    size = start + json.shape.at[0] + json.shape.at[1]   // the shape is last
    return { start, ...json }
  })()
  const part = async ([at, size]) => { const { start } = await head; await have(start + at + size); return bytes.slice(start + at, start + at + size).buffer }
  const fonts = head.then(h => h.fonts.map(async f => {
    const data = await part(f.at), face = new FontFace(f.family, data, { weight: f.weight, style: f.style })
    await face.load().then(() => document.fonts.add(face)).catch(e => console.warn(f.family, e))   // a broken font falls back
    return [f.family, f.weight, f.style, data]
  }))
  const shape = (async () => {
    const { shape } = await head
    const [data] = await Promise.all([part(shape.at), ...await fonts])
    return { ...shape, data }
  })()
  const gate = fonts.then(list => list[0])
  gate.catch(() => {})   // the same failure reaches whoever awaits shape
  pump().catch(e => { waits.forEach(w => w.fail(e)); waits = [] })
  const all = fonts.then(list => Promise.all(list)); all.catch(() => {})
  return { gate, shape, fonts: all }
}

/** Undoes the packing: { position: Float32Array, index: Uint16Array, parts: [[name, vertices], ...] in vertex order }. */
export async function unpackShape({ data, vertices, indices, parts }) {
  const b = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
  const position = new Float32Array(vertices * 3), index = new Uint16Array(indices)
  for (let c = 0; c < 3; c++) for (let i = 0, v = 0; i < vertices; i++) {
    const at = c * vertices * 2 + i, z = b[at] | b[at + vertices] << 8
    v = (v + ((z >>> 1) ^ -(z & 1))) & 0xffff
    position[i * 3 + c] = v / 32767 - 1
  }
  for (let i = 0, top = 0, at = vertices * 6; i < indices; i++) { const v = b[at + i] | b[at + indices + i] << 8; index[i] = top - v; if (!v) top++ }
  return { position, index, parts }
}
