import * as THREE from 'three'
import { turn } from './head.js'

// Measured on the model: middle of each pupil and the way it looks. inner: which side the nose is on.
const look = (x, y, z) => new THREE.Vector3(x, y, z).normalize()
export const EYES = [
  { at: new THREE.Vector3(-0.0262, 0.768, 0.1295), n: look(-0.4, -0.05, 0.915), inner: 1 },
  { at: new THREE.Vector3(0.0355, 0.762, 0.1525), n: look(-0.3, -0.05, 0.95), inner: -1 },
]
for (const e of EYES) {   // level with the head, not with the floor
  const right = new THREE.Vector3(...turn([1, 0, 0]))
  e.x = right.addScaledVector(e.n, -right.dot(e.n)).normalize()
  e.y = new THREE.Vector3().crossVectors(e.n, e.x)
}
export const EYE_SIZE = 0.77   // everything below is drawn at 1
export const R0 = 0.0018       // the pupil, true size
const WIDE = 0.0148, IRIS = 0.0061, PUPIL = R0 / EYE_SIZE

/** Edges of the lids at x (positive towards the nose): the upper one is highest just inside the middle and rests on the iris. */
const arch = (x, peak) => { const k = x > peak ? (x - peak) / (WIDE - peak) : (peak - x) / (WIDE + peak); return Math.max(0, 1 - k ** 2.2) }
const slant = x => -0.045 * x   // the outer corner sits a little higher
export const upper = x => 0.0051 * arch(x, 0.0018) + slant(x)
export const lower = x => -0.0053 * arch(x, -0.0022) ** 0.9 + slant(x)
export const dome = (x, y) => 0.0019 * Math.max(0, 1 - (x * x + y * y) / 0.000225)

/** One eye in words: fibres running out from the pupil, a dark rim, a white that falls into shadow under the lid, wet corner, light. */
export function eyeGeometry(rects, random, inner) {
  const pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), SEG = 6
  const inside = (x, y) => Math.max(lower(x * inner), Math.min(upper(x * inner), y))
  const shade = (x, y) => {   // lids throw a soft shadow, the ball turns away at its sides
    const q = x * inner
    return THREE.MathUtils.smoothstep(upper(q) - y, -0.0002, 0.0032) * (0.45 + 0.55 * THREE.MathUtils.smoothstep(y - lower(q), 0, 0.0012)) * (1 - 0.6 * (x / WIDE) ** 2)
  }
  const set = (word, place, color, bright) => {
    const base = pos.length / 3
    for (let i = 0; i <= SEG; i++) for (const v of [0, 1]) {
      const [x, y0, z = 0] = place(i / SEG, v), y = inside(x, y0), l = bright * shade(x, y)
      pos.push(x, y, dome(x, y) + z)
      c.set(color)
      col.push(c.r * l, c.g * l, c.b * l)
      uv.push(word.u0 + (word.u1 - word.u0) * i / SEG, v ? word.v1 : word.v0)
    }
    for (let i = 0; i < SEG; i++) { const k = base + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const any = (a, b) => a + (b - a) * random(), pick = (lo = 0, hi = 99) => { for (;;) { const w = rects[Math.floor(random() * rects.length)]; if (w.aspect > lo && w.aspect < hi) return w } }

  // iris: three overlapping crowns of fibres
  for (const [r0, r1, h, count, colors, bright] of [
    [PUPIL + 0.00005, 0.0037, 0.00036, 58, ['#c98b4a', '#a9682f', '#d9a463'], 0.85],
    [0.0032, 0.0052, 0.00044, 84, ['#8a5227', '#a4652f', '#6b3d1c'], 0.8],
    [0.0046, IRIS, 0.00046, 96, ['#5a341a', '#432512', '#6e4322'], 0.7],
  ]) for (let i = 0; i < count; i++) {
    const a = (i + any(-0.3, 0.3)) / count * Math.PI * 2, from = r0 + any(0, 0.00025), to = r1 + any(-0.0004, 0.0001), sway = any(-0.05, 0.05)
    const out = Math.cos(a) >= 0   // read left to right on both sides
    set(pick(2.2, 7), (u, v) => {
      const r = out ? from + (to - from) * u : to - (to - from) * u, t = a + sway * u + (out ? 1 : -1) * (v - 0.5) * h / r
      return [Math.cos(t) * r, Math.sin(t) * r, 0.0001]
    }, colors[i % 3], bright * any(0.55, 1.35))
  }
  const ring = (r, h, color, bright) => { for (let a = any(0, 1), end = a + Math.PI * 2; ;) { const w = pick(0, 6), span = w.aspect * h / r; if (a + span > end) break; set(w, (u, v) => [Math.cos(-a - span * u) * (r + v * h), Math.sin(-a - span * u) * (r + v * h), 0.00015], color, bright); a += span + 0.02 } }
  ring(IRIS - 0.0002, 0.0005, '#2c1a12', 0.9)
  ring(PUPIL + 0.00003, 0.00026, '#7a4a22', 0.8)

  // the white
  const h = 0.00052
  for (let y = -0.0056; y < 0.0056; y += h * 0.98) for (let x = -WIDE; x < WIDE;) {
    const w = pick(), long = w.aspect * h, mid = x + long / 2, q = mid * inner
    if (y > lower(q) - h * 0.4 && y + h < upper(q) + h * 0.5 && Math.min(Math.hypot(x, y + h / 2), Math.hypot(x + long, y + h / 2), Math.hypot(mid, y + h / 2)) > IRIS + 0.0001)
      set(w, (u, v) => [x + long * u, y + v * h], q > WIDE * 0.8 ? '#d98a7c' : Math.abs(q) > WIDE * 0.66 ? '#dcbdb2' : '#d9d5d3', any(0.6, 0.95))
    x += Math.abs(mid) < IRIS + 0.001 && Math.abs(y) < IRIS ? 0.0004 : long + 0.0001
  }

  // light caught on the wet surface: a window, and its faint echo below
  for (let i = 0; i < 3; i++) set(pick(2, 4), (u, v) => [-0.0031 + 0.0016 * u, 0.0012 + (i + v) * 0.0005, 0.0006], '#ffffff', 2.6)
  set(pick(3, 5), (u, v) => [0.0018 + 0.0015 * u, -0.0031 + v * 0.0004 + 0.0006 * u, 0.0006], '#cfe0ff', 0.5)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  return geo
}

/** The dark ball the words sit on, with a hole for a pupil, so nothing behind shines through. */
export function ballGeometry(inner) {
  const edge = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2, x = Math.cos(a) * WIDE * 1.03, q = x * inner; return new THREE.Vector2(x, a < Math.PI ? upper(q) + 0.0004 : lower(q) - 0.0004) })
  const shape = new THREE.Shape(edge)
  shape.holes.push(new THREE.Path().absarc(0, 0, PUPIL, 0, Math.PI * 2))
  return new THREE.ShapeGeometry(shape, 32)
}

/** Lashes and the rims of the lids, in the model's space. Yields { points, size, lash }. */
export function* lids(random) {
  const any = (a, b) => a + (b - a) * random()
  for (const e of EYES) {
    const put = (x, y, z) => e.at.clone().addScaledVector(e.x, x * e.inner * EYE_SIZE).addScaledVector(e.y, y * EYE_SIZE).addScaledVector(e.n, z * EYE_SIZE).toArray()
    for (const [edge, up, offs] of [[upper, 1, [0.0005, 0.0014, 0.0024, 0.0034]], [lower, -1, [0.0005, 0.0014, 0.0023]]]) for (const o of offs) {
      const points = []
      for (let i = 0; i <= 28; i++) { const x = (i / 28 * 2 - 1) * (WIDE + o * 0.35) * 0.995; points.push(put(x, edge(x) + up * o, 0.0016 * (1 - (x / WIDE) ** 2) + (up > 0 ? 0.0012 : 0.0006))) }
      if (e.inner < 0) points.reverse()
      yield { points, size: 0.00078, lash: false, tone: o < 0.001 ? 0.75 : o === 0.0024 ? 0.35 : 1.05 }   // the crease stays dark
    }
    for (const [edge, up, count, long] of [[upper, 1, 46, 0.0062], [lower, -1, 26, 0.003]]) for (let i = 0; i < count; i++) {
      const x = ((i + any(0.2, 0.8)) / count * 1.86 - 0.95) * WIDE, fan = -0.0032 * (0.35 - x / WIDE) * any(0.7, 1.2), l = long * any(0.7, 1.1) * (0.75 - 0.3 * x / WIDE)
      const points = [0, 1, 2, 3].map(k => { const s = k / 3; return put(x + fan * s, edge(x) + up * l * (0.15 * s + 0.6 * s * s), 0.0022 + l * (0.85 * s - 0.35 * s * s)) })
      yield { points, size: 0.00065, lash: true, tone: 0.45 }
    }
  }
}
