// The scan has its own glasses melted into the face. Cutting them out leaves scraps and holes, so the front of the face is
// rebuilt as one closed sheet: a height map in the head's frame, cleaned, filled from the other half of the face, smoothed.
import { EYES } from '../src/film/eye.js'
import { fromHead, isHand, toHead } from '../src/film/head.js'

const R = 66, LOW = -108, HIGH = 52, W = 2 * R + 1, H = HIGH - LOW + 1   // millimetres, one cell each
const at = (r, u) => (u - LOW) * W + r + R
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }

/** Is (r, u) within d of a line of points? */
const near = (r, u, d, ...line) => line.some(([x, y], i) => { const [a, b] = line[i + 1] || [x, y], l = (a - x) ** 2 + (b - y) ** 2, k = l && Math.min(1, Math.max(0, ((r - x) * (a - x) + (u - y) * (b - y)) / l)); return Math.hypot(r - x - k * (a - x), u - y - k * (b - y)) < d })

/** P: points, I: triangles, use(t): does this triangle count as face or hair? Returns { position, index, replaces(t) }. */
export function cleanFace(P, I, use) {
  const Q = new Float32Array(P.length)
  for (let i = 0; i < P.length; i += 3) Q.set(toHead(P[i], P[i + 1], P[i + 2]).map(x => x * 1000), i)
  const raw = new Float32Array(W * H).fill(NaN)
  for (let t = 0; t < I.length; t += 3) {
    if (!use(t / 3)) continue
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]
    const area = (Q[b] - Q[a]) * (Q[c + 1] - Q[a + 1]) - (Q[c] - Q[a]) * (Q[b + 1] - Q[a + 1])
    if (area <= 1e-9) continue   // looks away
    if (isHand(Q[a], Q[a + 1], Q[a + 2])) continue
    for (let u = Math.max(LOW, Math.ceil(Math.min(Q[a + 1], Q[b + 1], Q[c + 1]))); u <= Math.min(HIGH, Math.max(Q[a + 1], Q[b + 1], Q[c + 1])); u++)
      for (let r = Math.max(-R, Math.ceil(Math.min(Q[a], Q[b], Q[c]))); r <= Math.min(R, Math.max(Q[a], Q[b], Q[c])); r++) {
        const x = ((r - Q[a]) * (Q[c + 1] - Q[a + 1]) - (Q[c] - Q[a]) * (u - Q[a + 1])) / area, y = ((Q[b] - Q[a]) * (u - Q[a + 1]) - (r - Q[a]) * (Q[b + 1] - Q[a + 1])) / area
        if (x < 0 || y < 0 || x + y > 1) continue
        const f = Q[a + 2] * (1 - x - y) + Q[b + 2] * x + Q[c + 2] * y, i = at(r, u)
        if (!(raw[i] >= f)) raw[i] = f
      }
  }

  // ---- damaged spots, seen on the height map: the wire along the nose, a torn nostril on each side, a lock in front of one eye
  const bad = (r, u) => near(r, u, 5, [6, -8], [11, -22], [17, -36], [21, -47]) || near(r, u, 6, [9, -54], [15, -54]) || near(r, u, 4.5, [-15, -44], [-9, -36]) || (r > 40 && u > -36 && u < 36)
  const face = raw.slice(), open = []
  for (let u = LOW; u <= HIGH; u++) for (let r = -R; r <= R; r++) if (bad(r, u) || Number.isNaN(raw[at(r, u)])) { face[at(r, u)] = NaN; open.push([r, u]) }
  // Fill with the other half of the face, shifted so that it meets the edges; where both are missing, with a soap film.
  const other = (r, u) => { const f = face[at(-r, u)]; return Number.isNaN(f) ? null : f }
  const lift = new Float32Array(W * H), film = new Float32Array(W * H), gap = new Uint8Array(W * H)
  for (const [r, u] of open) gap[at(r, u)] = 1
  let mean = 0, n = 0
  for (let i = 0; i < face.length; i++) if (!gap[i]) { mean += face[i]; n++ }
  for (let u = LOW; u <= HIGH; u++) for (let r = -R; r <= R; r++) { const i = at(r, u), m = other(r, u); film[i] = gap[i] ? mean / n : face[i]; lift[i] = gap[i] || m === null ? 0 : face[i] - m }
  const around = (g, r, u) => { let s = 0, c = 0; for (const [x, y] of [[r - 1, u], [r + 1, u], [r, u - 1], [r, u + 1]]) if (Math.abs(x) <= R && y >= LOW && y <= HIGH) { s += g[at(x, y)]; c++ } return s / c }
  for (let k = 0; k < 1500; k++) for (const [r, u] of open) { const i = at(r, u); film[i] += 1.8 * (around(film, r, u) - film[i]); lift[i] += 1.8 * (around(lift, r, u) - lift[i]) }
  for (const [r, u] of open) { const m = other(r, u); face[at(r, u)] = m === null ? film[at(r, u)] : m + lift[at(r, u)] }

  // ---- soften: lightly everywhere, more on the repairs, most where the solid fringe steps off the forehead
  const blur = (from, size) => {
    const out = new Float32Array(W * H), k = Math.ceil(size * 2.5)
    for (let u = LOW; u <= HIGH; u++) for (let r = -R; r <= R; r++) {
      let s = 0, c = 0
      for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) if (Math.abs(r + x) <= R && u + y >= LOW && u + y <= HIGH) { const w = Math.exp(-(x * x + y * y) / (2 * size * size)); s += w * from[at(r + x, u + y)]; c += w }
      out[at(r, u)] = s / c
    }
    return out
  }
  const fine = blur(face, 0.8), soft = blur(face, 2.2), broad = blur(face, 6), patched = blur(Float32Array.from(gap), 2)
  const eyes = EYES.map(({ at: p, n: q }) => [toHead(...p).map(x => x * 1000), toHead(...p.clone().add(q)).map((x, i) => x - toHead(...p)[i])])
  for (let u = LOW; u <= HIGH; u++) for (let r = -R; r <= R; r++) {
    const i = at(r, u), a = smooth(0.1, 0.8, patched[i]), b = smooth(8, 20, u)
    let f = fine[i] * (1 - a) + soft[i] * a
    f = f * (1 - b) + broad[i] * b
    for (const [e, q] of eyes) {   // a level seat for each eye
      const k = 1 - smooth(1, 1.9, Math.hypot((r - e[0]) / 12.5, (u - e[1]) / 5.6)), seat = e[2] - 0.6 - (q[0] * (r - e[0]) + q[1] * (u - e[1])) / q[2]
      f = f * (1 - k) + seat * k
    }
    face[i] = f
  }

  // ---- back to triangles; what it covers of the scan goes away
  const inside = (r, u) => Math.abs(r) < R && u > LOW && u < HIGH && face[at(r, u)] > -26 && Math.hypot(r / 64, Math.min(0, u + 40) / 66) < 1
  const position = [], index = [], id = new Map()
  const vertex = (r, u) => { const k = at(r, u); if (!id.has(k)) { id.set(k, position.length / 3); position.push(...fromHead([r / 1000, u / 1000, face[k] / 1000])) } return id.get(k) }
  for (let u = LOW; u < HIGH; u++) for (let r = -R; r < R; r++) if (inside(r, u) && inside(r + 1, u) && inside(r, u + 1) && inside(r + 1, u + 1)) {
    const [a, b, c, d] = [vertex(r, u), vertex(r + 1, u), vertex(r + 1, u + 1), vertex(r, u + 1)]
    index.push(a, b, c, a, c, d)
  }
  const replaces = t => {
    const [r, u, f] = [0, 1, 2].map(k => (Q[I[t * 3] * 3 + k] + Q[I[t * 3 + 1] * 3 + k] + Q[I[t * 3 + 2] * 3 + k]) / 3), x = Math.round(r), y = Math.round(u)
    if (Math.abs(x) > R || y < LOW || y > HIGH || isHand(r, u, f)) return false
    return f > face[at(x, y)] - 25 && (inside(x, y) && inside(x - 5, y) && inside(x + 5, y) && inside(x, y - 5) && inside(x, y + 5) || f > face[at(x, y)] + 2.5 && u < 30 && f > -26)
  }
  return { position, index, replaces }
}

// The scan wears earrings. Seen from the side, [forward, up] in millimetres: what they spoiled, and the outline of each lobe.
const EARS = {
  '-1': { spoiled: (f, u) => near(f, u, 8, [-105, -38], [-104, -46]) || near(f, u, 5, [-115, -43], [-100, -45]) || near(f, u, 7.5, [-102, -50], [-100, -70]), lobe: (f, u) => ((f + 107.5) / 12) ** 2 + ((u + 33) / 14) ** 2 < 1 },
  1: { spoiled: (f, u) => near(f, u, 5, [-117, -36], [-114, -48]) || near(f, u, 7.5, [-113, -47], [-104, -48]) || near(f, u, 8, [-105, -54], [-99, -74]), lobe: (f, u) => ((f + 109) / 13.5) ** 2 + ((u + 40) / 15.5) ** 2 < 1 },
}
/** A closed piece of lobe and neck in place of the earring on one side (-1 or 1). Returns the same as cleanFace. */
export function cleanEar(P, I, use, side) {
  const F0 = -140, U0 = -95, W = 71, H = 86, { spoiled, lobe } = EARS[side], at = (f, u) => (u - U0) * W + f - F0
  const Q = new Float32Array(P.length)
  for (let i = 0; i < P.length; i += 3) { const [r, u, f] = toHead(P[i], P[i + 1], P[i + 2]); Q.set([f * 1000, u * 1000, r * 1000 * side], i) }
  let far = new Float32Array(W * H).fill(NaN)
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]
    if (!use(t / 3) || Q[a + 2] < 45 || Q[a + 2] > 95) continue
    const area = (Q[b] - Q[a]) * (Q[c + 1] - Q[a + 1]) - (Q[c] - Q[a]) * (Q[b + 1] - Q[a + 1])
    if (area * side >= 0) continue   // looks inward
    for (let u = Math.max(U0, Math.ceil(Math.min(Q[a + 1], Q[b + 1], Q[c + 1]))); u <= Math.min(U0 + H - 1, Math.max(Q[a + 1], Q[b + 1], Q[c + 1])); u++)
      for (let f = Math.max(F0, Math.ceil(Math.min(Q[a], Q[b], Q[c]))); f <= Math.min(F0 + W - 1, Math.max(Q[a], Q[b], Q[c])); f++) {
        const x = ((f - Q[a]) * (Q[c + 1] - Q[a + 1]) - (Q[c] - Q[a]) * (u - Q[a + 1])) / area, y = ((Q[b] - Q[a]) * (u - Q[a + 1]) - (f - Q[a]) * (Q[b + 1] - Q[a + 1])) / area
        if (x < 0 || y < 0 || x + y > 1) continue
        const r = Q[a + 2] * (1 - x - y) + Q[b + 2] * x + Q[c + 2] * y
        if (!(far[at(f, u)] >= r)) far[at(f, u)] = r
      }
  }
  // a soap film over the spoiled cells, the lobe's own and the neck's apart, so the lobe keeps its edge
  const holes = []
  for (let u = U0; u < U0 + H; u++) for (let f = F0; f < F0 + W; f++) if (spoiled(f, u) || Number.isNaN(far[at(f, u)])) { far[at(f, u)] = lobe(f, u) ? 80 : 68; holes.push([f, u, lobe(f, u)]) }
  for (let k = 0; k < 900; k++) for (const [f, u, mine] of holes) {
    let s = 0, c = 0
    for (const [x, y] of [[f - 1, u], [f + 1, u], [f, u - 1], [f, u + 1]]) if (x >= F0 && x < F0 + W && y >= U0 && y < U0 + H && lobe(x, y) === mine) { s += far[at(x, y)]; c++ }
    if (c) far[at(f, u)] += 1.7 * (s / c - far[at(f, u)])
  }
  const inside = (f, u, d) => f - d > F0 && f + d < F0 + W - 1 && u - d > U0 && u + d < U0 + H - 1 && [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([x, y]) => spoiled(f + x, u + y))
  const soft = far.slice()
  for (const [f, u] of holes) if (inside(f, u, 4)) { let s = 0, c = 0; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const w = Math.exp(-(x * x + y * y) / 6); s += w * far[at(f + x, u + y)]; c += w } soft[at(f, u)] = s / c }
  const position = [], index = [], id = new Map()
  const vertex = (f, u) => { const k = at(f, u); if (!id.has(k)) { id.set(k, position.length / 3); position.push(...fromHead([side * soft[k] / 1000, u / 1000, f / 1000])) } return id.get(k) }
  for (let u = U0; u < U0 + H - 1; u++) for (let f = F0; f < F0 + W - 1; f++) if ([[f, u], [f + 1, u], [f, u + 1], [f + 1, u + 1]].every(q => inside(...q, 6))) {
    const q = [vertex(f, u), vertex(f, u + 1), vertex(f + 1, u + 1), vertex(f + 1, u)]
    if (side < 0) q.reverse()
    index.push(q[0], q[1], q[2], q[0], q[2], q[3])
  }
  const replaces = t => {
    const [f, u, r] = [0, 1, 2].map(k => (Q[I[t * 3] * 3 + k] + Q[I[t * 3 + 1] * 3 + k] + Q[I[t * 3 + 2] * 3 + k]) / 3), x = Math.round(f), y = Math.round(u)
    return r > 50 && r < 100 && x >= F0 && x < F0 + W && y >= U0 && y < U0 + H && spoiled(x, y)
  }
  return { position, index, replaces }
}
