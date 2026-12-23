// Splits the scan into what it is made of. Each part grows outward from hand-placed points over the surface; turning into
// a crease is expensive, so parts meet where cloth meets skin or cloth meets cloth.
import { toHead } from '../src/film/head.js'

export const PARTS = ['skin', 'hair', 'hoodie', 'jacket', 'trousers', 'shoes', 'gone']   // gone: earrings and the scan's broken glasses
const GONE = PARTS.indexOf('gone')
const CREASE = 0.12   // how much surface distance one radian of inward fold is worth

// [part, seen from, then the two coordinates across that view]: x,y for front/back, z,y for left/right, x,z for below
const SEEDS = [
  // where neighbours touch closely
  ['jacket', 'front', [[-0.061, 0.413], [-0.051, 0.361], [-0.0446, 0.328], [-0.0644, 0.318], [-0.081, 0.3045], [-0.0268, 0.311], [-0.0245, 0.297], [-0.025, 0.242], [-0.061, 0.179], [-0.0545, 0.169], [-0.0677, 0.192],
    [-0.0136, 0.3], [-0.0136, 0.25], [-0.02, 0.22], [0.0577, 0.1957], [0.061, 0.163],
    [0.1058, 0.6262], [0.0953, 0.607], [0.1198, 0.628], [0.1356, 0.642], [0.1443, 0.6367], [0.1128, 0.6157], [0.1513, 0.654]]],
  ['hoodie', 'front', [[0.081, 0.654]]],
  ['gone', 'left', [[0.0106, 0.7372], [0.005, 0.757]]],
  ['gone', 'right', [[0.056, 0.745], [0.056, 0.712]]],
  ['jacket', 'left', [[-0.019, 0.664], [0.002, 0.66], [0.024, 0.654]]],
  ['hoodie', 'above', [[0, -0.095], [0.04, -0.09], [-0.04, -0.09], [0.095, -0.03], [-0.095, -0.03]]],
  ['hair', 'right', [[0.04, 0.85], [0.03, 0.839], [0.012, 0.833], [-0.03, 0.84]]],
  ['hair', 'left', [[0.073, 0.84], [0.08, 0.83], [0.027, 0.845]]],
  ['skin', 'front', [[-0.0092, 0.728], [-0.0042, 0.732], [-0.0064, 0.7598], [0.0046, 0.7576], [0.0145, 0.7576], [0.0123, 0.741], [0.0233, 0.7455], [0.0387, 0.762], [0.0277, 0.7576]]],
  ['skin', 'right', [[0.045, 0.7], [0.057, 0.696]]],
  ['skin', 'front', [[-0.002, 0.7655], [0, 0.728], [-0.037, 0.728], [0.042, 0.728], [-0.002, 0.705], [0.0025, 0.691], [-0.002, 0.671], [0.064, 0.715], [-0.0255, 0.774], [-0.045, 0.75],
    [0.068, 0.758], [0.095, 0.75], [0.121, 0.715], [0.086, 0.693], [0.09, 0.675], [0.055, 0.748], [0.13, 0.674],
    [-0.11, 0.271], [-0.0545, 0.2825], [-0.0545, 0.2548], [-0.0637, 0.2308], [-0.073, 0.2086], [-0.1375, 0.249]]],
  ['skin', 'left', [[0.0103, 0.787], [0.0417, 0.7757], [0.047, 0.7414], [-0.027, 0.7757], [-0.0326, 0.8157], [0.0646, 0.8157], [0.036, 0.827]]],
  ['skin', 'right', [[0.0606, 0.764], [0.029, 0.7757], [-0.005, 0.787], [0.092, 0.747], [0.0234, 0.827], [-0.022, 0.793], [0.187, 0.722]]],
  ['skin', 'back', [[0, 0.798]]],
  ['hair', 'front', [[0, 0.816], [-0.033, 0.7985], [0.033, 0.807], [0.068, 0.8336], [0.02, 0.847], [0, 0.9], [0.095, 0.838]]],
  ['hair', 'left', [[-0.01, 0.8786], [0.076, 0.867], [0.03, 0.9], [-0.03, 0.87]]],
  ['hair', 'right', [[0.08, 0.873], [0.023, 0.873], [-0.022, 0.867], [0.03, 0.9]]],
  ['hair', 'back', [[0, 0.9], [0.05, 0.875], [-0.05, 0.875], [0, 0.865]]],
  ['hoodie', 'front', [[0.019, 0.498], [0.019, 0.388], [0.019, 0.258], [0.01, 0.166], [0.01, 0.083], [-0.008, 0.609], [-0.073, 0.683]]],
  ['hoodie', 'left', [[-0.0885, 0.735], [-0.164, 0.646], [0.0126, 0.697]]],
  ['hoodie', 'right', [[-0.091, 0.735], [-0.167, 0.646], [0.01, 0.697]]],
  ['hoodie', 'back', [[0, 0.722], [0.086, 0.697], [-0.091, 0.697], [0, 0.621]]],
  ['jacket', 'front', [[-0.156, 0.48], [-0.193, 0.018], [-0.1, 0.11], [-0.045, 0.517], [-0.021, 0.388], [0.084, 0.498], [0.066, 0.35], [0.071, 0.24], [0.176, 0.166], [0.139, -0.018], [0.213, 0.388], [-0.267, 0.443],
    [-0.184, 0.249], [-0.137, 0.628], [-0.073, 0.609], [-0.045, 0.166], [0.158, 0.5815]]],
  ['jacket', 'left', [[-0.139, 0.343], [0.038, 0.09], [-0.063, 0.47], [-0.0126, 0.571], [0.088, 0.343], [0.076, 0.596], [0.2275, 0.596]]],
  ['jacket', 'right', [[-0.091, 0.47], [0.01, 0.217], [-0.091, 0.015], [0.111, 0.09], [0.162, 0.47], [-0.066, 0.596]]],
  ['jacket', 'back', [[0, 0.52], [0, 0.217], [0.187, 0.343], [-0.192, 0.343], [0, -0.036], [0.187, -0.02], [-0.167, -0.02]]],
  ['trousers', 'front', [[0.01, 0.018], [0.01, -0.05], [-0.07, -0.3], [0.1, -0.3], [-0.07, -0.6], [0.1, -0.6], [-0.006, -0.653], [0.038, -0.785], [-0.0325, -0.8066], [0.073, -0.688]]],
  ['trousers', 'left', [[0, -0.3], [-0.0026, -0.688], [-0.064, -0.82], [0.041, -0.8066]]],
  ['trousers', 'right', [[0, -0.3], [0, -0.5], [0.048, -0.8]]],
  ['trousers', 'back', [[-0.07, -0.3], [0.1, -0.3], [-0.05, -0.6], [0.1, -0.55]]],
  ['shoes', 'front', [[-0.006, -0.881], [-0.006, -0.92], [0.12, -0.84]]],
  ['shoes', 'left', [[0.059, -0.881], [-0.064, -0.89]]],
  ['shoes', 'right', [[0.0044, -0.89], [0.066, -0.89]]],
  ['gone', 'left', [[0.0074, 0.747], [0.009, 0.737], [0.005, 0.76], [0.1046, 0.7689], [0.1217, 0.7614]]],
  ['gone', 'right', [[0.055, 0.733], [0.055, 0.7186], [0.0537, 0.707]]],
  ['gone', 'front', [[-0.0626, 0.761], [-0.0283, 0.761], [-0.0143, 0.745], [-0.0143, 0.728], [-0.0283, 0.708], [-0.0459, 0.706], [-0.0569, 0.728], [-0.0644, 0.746], [-0.004, 0.7514],
    [0.0156, 0.75], [0.0288, 0.7545], [0.0552, 0.7325], [0.047, 0.717], [0.0398, 0.704], [0.0244, 0.706]]],
]
const VIEWS = { front: [0, 1, 2, 1], back: [0, 1, 2, -1], left: [2, 1, 0, -1], right: [2, 1, 0, 1], below: [0, 2, 1, -1], above: [0, 2, 1, 1] }   // across, up, depth axis, which way is nearer

/** First surface seen from `view` at (a, b): { t: triangle, d: depth coordinate } */
export function look(P, I, view, a, b, keep) {
  const [u, v, w, s] = VIEWS[view]
  let t = -1, d = -Infinity
  for (let i = 0; i < I.length; i += 3) {
    const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3
    const ax = P[A + u] - a, ay = P[A + v] - b, bx = P[B + u] - a, by = P[B + v] - b, cx = P[C + u] - a, cy = P[C + v] - b
    const x = bx * cy - by * cx, y = cx * ay - cy * ax, z = ax * by - ay * bx
    if ((x < 0 || y < 0 || z < 0) && (x > 0 || y > 0 || z > 0)) continue
    const at = (P[A + w] * x + P[B + w] * y + P[C + w] * z) / (x + y + z)
    if (at * s > d && (!keep || keep(at))) { d = at * s; t = i / 3 }
  }
  return t < 0 ? null : { t, d: d * s }
}

/** Marks the triangles that belong to something wire-thin near the face: glasses and earrings, not lips or fingers. */
function thin(mid, nrm) {
  const T = mid.length / 3, out = new Uint8Array(T), cells = new Map(), C = 0.004
  const key = (x, y, z) => (x + 500) * 1e6 + (y + 500) * 1e3 + z + 500, cell = t => [0, 1, 2].map(k => Math.floor(mid[t * 3 + k] / C))
  const ring = t => mid[t * 3 + 2] < 0.07 && mid[t * 3 + 1] < (mid[t * 3] < 0 ? 0.76 : 0.75)
  const near = []
  for (let t = 0; t < T; t++) if (mid[t * 3 + 1] > 0.69 && mid[t * 3 + 1] < 0.79 && Math.abs(mid[t * 3]) < 0.1 && (mid[t * 3 + 2] > 0.09 || ring(t))) {
    near.push(t)
    const k = key(...cell(t)), c = cells.get(k)
    c ? c.push(t) : cells.set(k, [t])
  }
  for (const t of near) {   // is there a surface facing the other way right behind this one?
    const [x, y, z] = cell(t), a = t * 3, most = ring(t) ? 0.008 : 0.0042, slack = ring(t) ? 1.2e-5 : 1.5e-6, r = Math.ceil(most / C)
    search: for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) for (const o of cells.get(key(x + i, y + j, z + k)) || []) {
      const b = o * 3, d = [mid[b] - mid[a], mid[b + 1] - mid[a + 1], mid[b + 2] - mid[a + 2]]
      const deep = -(d[0] * nrm[a] + d[1] * nrm[a + 1] + d[2] * nrm[a + 2])
      if (deep > 0.0003 && deep < most && d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - deep * deep < slack && nrm[a] * nrm[b] + nrm[a + 1] * nrm[b + 1] + nrm[a + 2] * nrm[b + 2] < -0.4) { out[t] = 1; break search }
    }
  }
  return out
}

/** Part number of every triangle. */
export function split(P, I) {
  const T = I.length / 3, mid = new Float32Array(T * 3), nrm = new Float32Array(T * 3)
  const weld = new Map(), id = new Uint32Array(P.length / 3)
  for (let i = 0; i < id.length; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`; if (!weld.has(k)) weld.set(k, i); id[i] = weld.get(k) }
  const edge = new Map(), next = new Int32Array(T * 3).fill(-1)
  for (let t = 0; t < T; t++) {
    const [a, b, c] = [0, 1, 2].map(k => I[t * 3 + k] * 3)
    for (let k = 0; k < 3; k++) mid[t * 3 + k] = (P[a + k] + P[b + k] + P[c + k]) / 3
    const e = [0, 1, 2].map(k => P[b + k] - P[a + k]), f = [0, 1, 2].map(k => P[c + k] - P[a + k])
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1
    for (let k = 0; k < 3; k++) nrm[t * 3 + k] = n[k] / l
    for (let k = 0; k < 3; k++) {
      const x = id[I[t * 3 + k]], y = id[I[t * 3 + (k + 1) % 3]], key = Math.min(x, y) * 1e7 + Math.max(x, y), o = edge.get(key)
      if (o === undefined) edge.set(key, t * 3 + k)
      else { next[o] = t; next[t * 3 + k] = o / 3 | 0 }
    }
  }
  const wire = thin(mid, nrm)
  const cost = new Float64Array(T).fill(Infinity), part = new Uint8Array(T).fill(255), heap = []
  const push = (c, t) => { let i = heap.length; heap.push([c, t]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
  const pop = () => {
    const top = heap[0], last = heap.pop()
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } }
    return top
  }
  for (const [name, view, list] of SEEDS) for (const [a, b] of list) {
    let hit = look(P, I, view, a, b, view === 'above' ? y => y < 0.79 : null)
    // thin wires are easy to miss: take whatever stands out most within 2 mm
    if (name === 'gone') for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const h = look(P, I, view, a + i * 0.001, b + j * 0.001); if (h && (!hit || h.d * VIEWS[view][3] > hit.d * VIEWS[view][3])) hit = h }
    if (!hit) { console.warn(`seed misses the model: ${name} ${view} ${a},${b}`); continue }
    cost[hit.t] = 0; part[hit.t] = PARTS.indexOf(name); push(0, hit.t)
  }
  while (heap.length) {
    const [c, t] = pop()
    if (c > cost[t]) continue
    for (let k = 0; k < 3; k++) {
      const o = next[t * 3 + k]
      if (o < 0) continue
      const d = [0, 1, 2].map(j => mid[o * 3 + j] - mid[t * 3 + j]), l = Math.hypot(...d) || 1e-9
      const dot = nrm[t * 3] * nrm[o * 3] + nrm[t * 3 + 1] * nrm[o * 3 + 1] + nrm[t * 3 + 2] * nrm[o * 3 + 2]
      const inward = (d[0] * nrm[t * 3] + d[1] * nrm[t * 3 + 1] + d[2] * nrm[t * 3 + 2]) / l > 0
      const total = c + l + (inward ? CREASE * Math.max(0, Math.acos(Math.min(1, Math.max(-1, dot))) - 0.02) : 0)
      if (part[t] === GONE && !wire[o]) continue
      if (total < cost[o]) { cost[o] = total; part[o] = part[t]; push(total, o) }
    }
  }
  for (let t = 0; t < T; t++) {   // what hangs below the ear lobes
    const [r, u, f] = toHead(mid[t * 3], mid[t * 3 + 1], mid[t * 3 + 2])
    if (f > -0.118 && f < -0.088 && (r > 0 ? r > 0.0775 && r < 0.095 && u < -0.045 && u > -0.09 : r < -0.081 && r > -0.1 && u < -0.042 && u > -0.075)) part[t] = GONE
  }
  return part
}
