import * as THREE from 'three'
import { breath } from './breath.js'
import { EYES, lids } from './eye.js'
import { FRAME, ground, grows, strands, toHead } from './head.js'

/**
 * Sets text on the model the way a book sets it on a page: the mesh is cut into thin slices, and words run
 * along each cut, bent to follow it. There is no solid body; every surface the viewer sees is a word.
 */

const { smoothstep, lerp } = THREE.MathUtils
const COLORS = Object.fromEntries(Object.entries({
  skin: '#c98f6e', lips: '#ad6a62', hair: '#34333b', silver: '#dfe6f2', lavender: '#8b97ee', blue: '#2a3dff', cyan: '#12d8ff', violet: '#9a2bff', pink: '#ff1f9c', lime: '#7dff1f',
}).map(([k, v]) => [k, new THREE.Color(v)]))

// Row height on the model: face and hands need fine type to stay recognisable.
const FINE = ['skin', 'hair']
const rowHeight = y => lerp(0.0076, 0.0044, smoothstep(y, 0.52, 0.66)) - 0.0022 * (1 - smoothstep(y, -0.84, -0.78))
const fineHeight = y => lerp(0.0027, 0.002, smoothstep(y, 0.5, 0.65)) + 0.0009 * smoothstep(y, 0.79, 0.83)

/** One material, one colour: skin is skin everywhere, cloth never is. */
function paint(part, p, out) {
  if (part === 'skin' || part === 'lips') out.copy(COLORS[part])
  else if (part === 'hair') out.copy(COLORS.hair)
  else if (part === 'hoodie') out.copy(COLORS.lavender)
  else if (part === 'shoes') out.copy(COLORS.lime)
  else if (part === 'trousers') out.copy(COLORS.violet).lerp(COLORS.pink, smoothstep(p.y, -0.8, -0.15))
  else out.copy(COLORS.blue).lerp(COLORS.cyan, smoothstep(p.y + p.x * 0.4, 0, 0.62))
}

/** Cuts the triangles between index `from` and `to` with every plane in `values` (ascending) and yields the outlines: arrays of [x,y,z,nx,ny,nz, ...]. */
function* slices(geometry, axis, values, from, to, keep) {
  const P = geometry.attributes.position.array, N = geometry.attributes.normal.array, I = geometry.index.array, V = P.length / 3
  const rows = values.map(() => [])
  for (let t = from; t < to; t += 3) {
    if (keep && !keep((N[I[t] * 3 + 1] + N[I[t + 1] * 3 + 1] + N[I[t + 2] * 3 + 1]) / 3)) continue
    const a = P[I[t] * 3 + axis], b = P[I[t + 1] * 3 + axis], c = P[I[t + 2] * 3 + axis], lo = Math.min(a, b, c), hi = Math.max(a, b, c)
    let i = 0, j = values.length
    while (i < j) { const m = (i + j) >> 1; values[m] <= lo ? i = m + 1 : j = m }
    for (; i < values.length && values[i] < hi; i++) rows[i].push(t)
  }
  for (let r = 0; r < values.length; r++) {
    const at = values[r], ids = new Map(), pts = [], near = []
    const cut = (a, b) => {
      const da = P[a * 3 + axis] - at, db = P[b * 3 + axis] - at
      if (da > 0 === db > 0) return -1
      const key = a < b ? a * V + b : b * V + a
      let id = ids.get(key)
      if (id === undefined) {
        const k = da / (da - db)
        id = near.length
        ids.set(key, id)
        near.push([])
        for (let i = 0; i < 3; i++) pts.push(lerp(P[a * 3 + i], P[b * 3 + i], k))
        for (let i = 0; i < 3; i++) pts.push(lerp(N[a * 3 + i], N[b * 3 + i], k))
      }
      return id
    }
    for (const t of rows[r]) {
      const e = [cut(I[t], I[t + 1]), cut(I[t + 1], I[t + 2]), cut(I[t + 2], I[t])].filter(i => i >= 0)
      if (e.length === 2 && e[0] !== e[1]) { near[e[0]].push(e[1]); near[e[1]].push(e[0]) }
    }
    const seen = new Uint8Array(near.length), lines = []
    const walk = start => {
      const line = []
      for (let i = start; i !== undefined; i = near[i].find(j => !seen[j])) { seen[i] = 1; for (let c = 0; c < 6; c++) line.push(pts[i * 6 + c]) }
      if (near[start].length === 2) for (let c = 0; c < 6; c++) line.push(line[c])   // closed outline
      lines.push(line)
    }
    for (let i = 0; i < near.length; i++) if (!seen[i] && near[i].length === 1) walk(i)
    for (let i = 0; i < near.length; i++) if (!seen[i] && near[i].length) walk(i)
    yield [r, lines]
  }
}

/** How hollow the surface is at each vertex: folds, lips and collars go dark, ridges go bright. */
function shadeFolds(geometry) {
  const P = geometry.attributes.position.array, N = geometry.attributes.normal.array, I = geometry.index.array, V = P.length / 3
  let bend = new Float32Array(V)
  const share = new Float32Array(V)
  const edges = fn => { for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) fn(I[t + e], I[t + (e + 1) % 3]) }
  edges((a, b) => {
    const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], l = Math.hypot(x, y, z) || 1
    bend[a] += (x * N[a * 3] + y * N[a * 3 + 1] + z * N[a * 3 + 2]) / l
    bend[b] -= (x * N[b * 3] + y * N[b * 3 + 1] + z * N[b * 3 + 2]) / l
    share[a]++; share[b]++
  })
  for (let i = 0; i < V; i++) bend[i] /= share[i] || 1
  for (let n = 0; n < 3; n++) {
    const sum = new Float32Array(V)
    edges((a, b) => { sum[a] += bend[b]; sum[b] += bend[a] })
    bend = sum.map((v, i) => 0.4 * bend[i] + 0.6 * v / (share[i] || 1))
  }
  // looked up by place: 4 mm cells
  const cells = new Map(), key = (x, y, z) => (Math.round(x * 250) + 200) * 1e6 + (Math.round(y * 250) + 300) * 1e3 + Math.round(z * 250) + 200
  for (let i = 0; i < V; i++) { const k = key(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), c = cells.get(k) || [0, 0]; c[0] += bend[i]; c[1]++; cells.set(k, c) }
  return p => { const c = cells.get(key(p.x, p.y, p.z)); return c ? Math.min(1.7, Math.max(0.12, 1.05 - 7 * c[0] / c[1])) : 1 }
}

/**
 * parts: [[name, vertices], ...] in vertex order; words never cross from one part to the next.
 * groups: sentences the camera reads, [{ dir, lat, y, lines: [[{ rect, at }]] }]. They sit in the body's own rows, one line
 * per row, at the spot facing `dir`. Adds `centre`, `right`, `half` (width) and the true `dir`. Returns { geometry }.
 */
export async function typeset(skin, parts, atlas, groups, { random, scale }) {
  const A = { aPos: 3, aNrm: 3, aTan: 3, aBend: 3, aCol: 3, aRect: 4, aSeed: 4, aMeta: 4 }
  const data = Object.fromEntries(Object.keys(A).map(k => [k, []]))
  let count = 0
  const add = (p, n, t, b, c, r, w, h, layer, read, seed) => {
    data.aPos.push(p.x, p.y, p.z); data.aNrm.push(n.x, n.y, n.z); data.aTan.push(t.x, t.y, t.z); data.aBend.push(b.x, b.y, b.z)
    data.aCol.push(c.r, c.g, c.b); data.aRect.push(r.u0, r.v0, r.u1, r.v1); data.aSeed.push(...(seed || [random(), random(), random(), random()]))
    data.aMeta.push(w, h, layer, read)
    count++
  }
  const v = () => new THREE.Vector3()
  const N = v(), T = v(), B = v(), up = v(), M = v(), p0 = v(), p1 = v(), eT = v(), eB = v(), n0 = v(), n1 = v(), col = new THREE.Color()

  for (const g of groups) { g.right = new THREE.Vector3(0, 1, 0).cross(g.dir).normalize(); g.spots = [] }
  const inEye = p => EYES.some(({ at, n, x, y }) => {   // the almond the eyes are set into
    M.subVectors(p, at)
    if (Math.abs(M.dot(n)) > 0.03) return false
    const across = M.dot(x), upward = M.dot(y)
    return Math.abs(upward - 0.0004) < 0.0056 * (1 - (across / 0.0128) ** 2)
  })

  // ---- the body: an outer skin of words, and a deeper, darker one that shows through the gaps
  const folds = shadeFolds(skin)
  let line = null
  const next = layer => {
    if (line?.length) return [line.shift(), 1]
    if (layer === 0 && random() < 0.035) { line = [...atlas.sentences[Math.floor(random() * atlas.sentences.length)]]; return [line.shift(), 1] }
    const list = random() < 0.52 ? atlas.latin : atlas.world
    return [list[Math.floor(random() * list.length)], 0]
  }
  const ranges = []   // each part's own triangles
  let vertex = 0, start = 0
  for (const [name, n] of parts) {
    vertex += n
    let end = start
    while (end < skin.index.count && skin.index.array[end] < vertex) end += 3
    ranges.push([name, start, end])
    start = end
  }
  const short = [...atlas.world].sort((a, b) => a.aspect - b.aspect).slice(0, 24)
  const passes = []   // part, axis (1 = rows by height, 2 = rows across flat tops), layer, size
  for (const range of ranges) for (const axis of [1, 2]) for (const layer of [0, 1]) passes.push([range, axis, layer, layer ? 1.25 : 1])
  const P = skin.attributes.position.array
  for (const [[part, first, last], axis, layer, size] of passes) {
    const fine = FINE.includes(part)
    let low = Infinity, high = -Infinity
    for (let i = first; i < last; i++) { const q = P[skin.index.array[i] * 3 + axis]; low = Math.min(low, q); high = Math.max(high, q) }
    const values = [], heights = []
    for (let y = low; y < high;) {
      const story = axis === 1 && layer === 0 && !fine && groups.some(g => Math.abs(y - g.y) < 0.025)   // even rows where the camera reads
      const h = (fine ? fineHeight(axis === 1 ? y : 0.7) : axis === 1 ? rowHeight(y) : 0.006) * size * scale * (story ? 1.1 : fine ? 0.86 + 0.34 * random() : 0.72 + 0.62 * random() ** 1.6)
      values.push(y + h / 2)
      heights.push(h)
      y += h * (fine ? 0.95 : 0.93)
    }
    const told = new Map()   // row -> the sentence line it holds
    if (axis === 1 && layer === 0) for (const g of groups) if (g.part === part) {
      const top = values.findIndex(y => y > g.y)
      g.lines.forEach((words, i) => told.set(top - i, { g, words }))
    }
    for (const [r, lines] of slices(skin, axis, values, first, last, axis === 2 ? ny => Math.abs(ny) > 0.62 : null)) {
      await breath()
      const tale = told.get(r)
      let best = Infinity, spot = null
      if (tale) for (const pts of lines) for (let i = 0; i < pts.length; i += 6) {
        M.fromArray(pts, i); N.fromArray(pts, i + 3)
        const score = Math.abs(M.dot(tale.g.right) - tale.g.lat) - 0.5 * M.dot(tale.g.dir)
        if (N.dot(tale.g.dir) > 0.6 && score < best) { best = score; spot = { pts, at: M.clone() } }
      }
      for (const pts of lines) {
        const len = pts.length / 6
        if (len < 4) continue
        const read = (i, k, p, q) => {
          const a = i * 6, b = Math.min(i + 1, len - 1) * 6
          p.set(lerp(pts[a], pts[b], k), lerp(pts[a + 1], pts[b + 1], k), lerp(pts[a + 2], pts[b + 2], k))
          q.set(lerp(pts[a + 3], pts[b + 3], k), lerp(pts[a + 4], pts[b + 4], k), lerp(pts[a + 5], pts[b + 5], k)).normalize()
        }
        // run left to right as seen from outside
        let side = 0
        for (let i = 0; i < len - 1; i += 3) {
          read(i, 0, p0, n0); read(i, 1, p1, n1)
          up.set(0, axis === 1 ? 1 : 0, axis === 1 ? 0 : -Math.sign(n0.y))
          side += T.subVectors(p1, p0).dot(N.crossVectors(up, n0))
        }
        const S = new Float32Array(len)
        const ord = side < 0 ? i => len - 1 - i : i => i
        for (let i = 1; i < len; i++) { read(ord(i - 1), 0, p0, n0); read(ord(i), 0, p1, n1); S[i] = S[i - 1] + p0.distanceTo(p1) }
        let hint = 0
        const at = (s, p, q) => {
          while (hint < len - 2 && S[hint + 1] < s) hint++
          while (hint > 0 && S[hint] > s) hint--
          const k = Math.min(1, (s - S[hint]) / (S[hint + 1] - S[hint] || 1))
          side < 0 ? read(len - 2 - hint, 1 - k, p, q) : read(hint, k, p, q)
        }
        const total = S[len - 1]
        const bend = (s, w) => {
          at(s, p0, n0); at(s + w / 2, M, N); at(s + w, p1, n1)
          T.subVectors(p1, p0).divideScalar(w)
          B.addVectors(p0, p1).addScaledVector(M, -2).multiplyScalar(4 / w ** 2)
        }
        let from = Infinity, to = Infinity
        if (spot?.pts === pts) {
          const h = heights[r], gap = h * 0.12, width = tale.words.reduce((sum, w) => sum + w.rect.aspect * h + gap, -gap)
          let near = Infinity
          for (let i = 0; i < len; i++) { read(ord(i), 0, p0, n0); const d = p0.distanceTo(spot.at); if (d < near) { near = d; from = S[i] - width / 2 } }
          from = Math.max(0, Math.min(total - width, from))
          to = from + width
          let s = from
          for (const word of tale.words) {
            const w = word.rect.aspect * h
            bend(s, w)
            tale.g.spots.push({ at: M.clone(), n: N.clone(), w })
            paint(part, M, col)
            add(M, N, T, B, col, word.rect, w, h, 0, word.at)
            s += w + gap
          }
        }
        let s = random() * 0.01
        while (s < total) {
          let [rect, bright] = next(layer), h = heights[r], w = rect.aspect * h
          if (s < to && s + w > from) {   // set around the sentence: a word that fits before it, else jump past it
            line = null
            for (let i = 0; i < 12 && s + w > from; i++) { rect = (i % 2 ? atlas.latin : atlas.world)[Math.floor(random() * 80)]; w = rect.aspect * h }
            if (s + w > from) { s = to + h * 0.1; continue }
          }
          if (s + w > total) {   // end of the row: look for a word that still fits
            line = null
            for (let i = 0; i < (fine ? 40 : 1) && s + w > total && s + h * 1.5 < total; i++) { rect = atlas.world[Math.floor(random() * atlas.world.length)]; w = rect.aspect * h }
            if (s + w > total) break
          }
          bend(s, w)
          const broken = () => p0.distanceTo(p1) < w * 0.72 || n0.dot(n1) < 0.1
          for (let i = 0; fine && i < 3 && broken(); i++) { rect = short[Math.floor(random() * short.length)]; w = rect.aspect * h; line = null; bend(s, w) }   // too sharp a crease for this word
          const mid = M.clone()
          if (broken() || (axis === 1 ? Math.abs(N.y) > 0.8 : Math.abs(N.y) < 0.62)) { s += h * 0.7; continue }
          s += w + h * 0.1
          if (inEye(mid)) continue
          M.copy(mid)
          // on the head, what grows there decides the colour, not where the scan was cut
          const head = fine && M.y > 0.63 && toHead(M.x, M.y, M.z), kind = head && head[2] < 0.06 && Math.abs(head[0]) < 0.1 ? grows(head, random) || 'skin' : part
          paint(kind === 'beard' ? 'hair' : kind, M, col)
          const fold = folds(mid)
          if (kind === 'hair') col.lerp(COLORS.silver, 0.15 * smoothstep(fold, 1.1, 1.6))
          col.multiplyScalar(kind === 'hair' || kind === 'beard' ? 0.4 * fold : kind === 'skin' || kind === 'lips' ? Math.min(1.35, Math.max(0.3, fold ** 1.5)) : fold)   // features need deeper folds than cloth
          const inset = layer * (fine ? 0.0035 : M.y > 0.62 ? 0.006 : 0.011) - h * 0.04 * random()
          M.addScaledVector(N, -inset)
          h *= Math.min(1.35, 1 / Math.sqrt(Math.max(0.3, axis === 1 ? 1 - N.y * N.y : N.y * N.y)))   // slopes stretch the row
          add(M, N, T, B, col, rect, w, h, layer, bright ? -2 : -1)
        }
      }
    }
  }

  // ---- lines of words along a curve: hair, beard, brows, lashes, lids
  const middle = new THREE.Vector3(0.04, 0.8, 0.03)   // of the head
  const thread = (points, h, color, facing, tilt = 0) => {
    const curve = points.map(q => new THREE.Vector3(...q)), S = [0]
    for (let i = 1; i < curve.length; i++) S.push(S[i - 1] + curve[i].distanceTo(curve[i - 1]))
    const total = S[S.length - 1], at = (s, out) => { let i = 0; while (i < S.length - 2 && S[i + 1] < s) i++; return out.lerpVectors(curve[i], curve[i + 1], (s - S[i]) / (S[i + 1] - S[i] || 1)) }
    for (let s = 0; s < total - h * 0.8;) {
      const rect = (random() < 0.5 ? atlas.latin : atlas.world)[Math.floor(random() * 80)], w = Math.min(rect.aspect * h, total - s)
      at(s, p0); at(s + w, p1); at(s + w / 2, M)
      T.subVectors(p1, p0).divideScalar(w)
      B.addVectors(p0, p1).addScaledVector(M, -2).multiplyScalar(4 / w ** 2)
      N.copy(facing || eT.subVectors(M, middle)).addScaledVector(T, -N.dot(T) / T.lengthSq()).normalize()
      N.addScaledVector(eB.crossVectors(N, T), tilt).normalize()
      if (up.crossVectors(N, T).y < 0) T.negate()   // upright
      add(M, N, T, B, color, rect, w, h * (1 - 0.35 * s / total), 0, -1)
      s += w + h * 0.1
    }
  }
  const [, first] = ranges.find(([name]) => name === 'skin'), [, , last] = ranges.find(([name]) => name === 'hair'), land = ground(P, skin.index.array, first, last)
  for (const { points, size, tone, silver } of strands(land, random)) {
    await breath()
    thread(points, size * scale, col.copy(COLORS.hair).lerp(COLORS.silver, silver).multiplyScalar(tone), null, (random() - 0.5) * 0.9)
  }
  for (const { points, size, lash, tone } of lids(random)) {
    const eye = EYES.reduce((a, b) => a.at.distanceTo(M.fromArray(points[0])) < b.at.distanceTo(M) ? a : b)
    thread(points, size, col.copy(lash ? COLORS.hair : COLORS.skin).multiplyScalar(tone), eye.n)
  }

  // ---- the glasses: wires of silver words, five strands round, end to end
  for (const [closed, thick, points] of FRAME) {
    const curve = new THREE.CatmullRomCurve3(points.map(q => new THREE.Vector3(...q)), closed), length = curve.getLength()
    const place = (s, a, out) => {   // a point on the wire's skin; N is left pointing away from the wire
      const u = Math.min(1, Math.max(0, s / length))
      curve.getTangentAt(u, eT)
      eB.set(-0.33, 0, 0.94)
      if (Math.abs(eB.dot(eT)) > 0.8) eB.set(0, 1, 0)
      eB.cross(eT).normalize()
      N.crossVectors(eT, eB).multiplyScalar(Math.cos(a)).addScaledVector(eB, Math.sin(a))
      return curve.getPointAt(u, out).addScaledVector(N, thick / 1000)
    }
    for (let k = 0; k < 5; k++) for (let s = 0; s < length - 0.0005;) {
      const h = thick * 0.0015, a = k / 5 * Math.PI * 2, rect = atlas.latin[Math.floor(random() * atlas.latin.length)]
      const w = Math.min(rect.aspect * h, 0.007, length - s)
      place(s, a, p0); place(s + w, a, p1); place(s + w / 2, a, M)
      T.subVectors(p1, p0).divideScalar(w)
      B.addVectors(p0, p1).addScaledVector(M, -2).multiplyScalar(4 / w ** 2)
      if (up.crossVectors(N, T).y < 0) T.negate()   // upright
      add(M, N, T, B, COLORS.silver, rect, w, h, 0, -1)
      s += w
    }
  }

  for (const g of groups) {
    g.centre = v(); g.dir = v()
    for (const w of g.spots) { g.centre.addScaledVector(w.at, 1 / g.spots.length); g.dir.add(w.n) }
    g.dir.normalize()
    g.right.set(0, 1, 0).cross(g.dir).normalize()
    g.half = Math.max(...g.spots.map(w => Math.abs(M.subVectors(w.at, g.centre).dot(g.right)) + w.w / 2))
  }

  // ---- easter eggs: names take the place of ordinary small words of the same length, somewhere new on every visit, and
  // never where the camera reads or on the face
  const taken = new Set()
  for (const rect of [...atlas.names, ...atlas.names, ...atlas.names]) for (let tries = 0; tries < 20000; tries++) {
    const i = Math.floor(Math.random() * count), [w, h, layer, read] = data.aMeta.slice(i * 4, i * 4 + 4)
    M.fromArray(data.aPos, i * 3)
    if (taken.has(i) || layer || read !== -1 || M.y > 0.55 || Math.abs(w / h / rect.aspect - 1) > 0.06 || groups.some(g => g.centre.distanceTo(M) < 0.16)) continue
    taken.add(i)
    data.aRect.splice(i * 4, 4, rect.u0, rect.v0, rect.u1, rect.v1)
    data.aSeed[i * 4 + 2] = 0.5   // does not sparkle
    break
  }

  // ---- loose words that never land: the air around the body is text too
  for (let i = 0; i < 1500; i++) {
    const list = i % 2 ? atlas.latin : atlas.world
    const rect = list[Math.floor(random() * list.length)], h = 0.013
    col.copy([COLORS.silver, COLORS.cyan, COLORS.blue][i % 3])
    add(M.set(0, (random() - 0.5) * 3, 0), N.set(0, 0, 1), T.set(1, 0, 0), B.set(0, 0, 0), col, rect, h * rect.aspect, h, 0, -3)
  }

  const base = new THREE.PlaneGeometry(1, 1, 4, 1)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.index = base.index
  geometry.setAttribute('position', base.attributes.position)
  geometry.setAttribute('uv', base.attributes.uv)
  for (const k in A) geometry.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(data[k]), A[k]))
  geometry.instanceCount = count

  // Which words lie over each point of the body, so what hides its far side can give way when they are pushed off.
  const cells = new Map(), C = 0.012, cell = (x, y, z) => (Math.floor(x / C) + 200) * 1e6 + (Math.floor(y / C) + 200) * 1e3 + Math.floor(z / C) + 200
  for (let i = 0; i < count; i++) if (data.aMeta[i * 4 + 2] === 0 && data.aMeta[i * 4 + 3] > -2.5) {
    const k = cell(data.aPos[i * 3], data.aPos[i * 3 + 1], data.aPos[i * 3 + 2]), list = cells.get(k)
    list ? list.push(i) : cells.set(k, [i])
  }
  const cover = new Float32Array(P.length)
  const pos = data.aPos
  for (let i = 0; i < P.length; i += 3) {
    if (i % 768 === 0) await breath()
    let a = Infinity, b = Infinity, c = Infinity, wa = 0, wb = -1, wc = -1   // the nearest three
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const list = cells.get(cell(P[i] + x * C, P[i + 1] + y * C, P[i + 2] + z * C))
      if (list) for (let n = 0; n < list.length; n++) {
        const w = list[n], dx = pos[w * 3] - P[i], dy = pos[w * 3 + 1] - P[i + 1], dz = pos[w * 3 + 2] - P[i + 2], d = dx * dx + dy * dy + dz * dz
        if (d < a) { c = b; wc = wb; b = a; wb = wa; a = d; wa = w } else if (d < b) { c = b; wc = wb; b = d; wb = w } else if (d < c) { c = d; wc = w }
      }
    }
    cover[i] = wa
    cover[i + 1] = b < Infinity ? wb : wa
    cover[i + 2] = c < Infinity ? wc : wa
  }
  skin.setAttribute('aCover', new THREE.BufferAttribute(cover, 3))
  return { geometry }
}
