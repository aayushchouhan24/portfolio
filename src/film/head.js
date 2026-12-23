// The head's own axes: it leans and looks down, so everything worn on it is placed in this frame.
// r: towards the viewer's right, u: up, f: out of the face, in metres from the middle between the eyes.
const unit = a => { const l = Math.hypot(...a); return a.map(x => x / l) }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const O = [0.0047, 0.765, 0.141], R = unit([0.0617, -0.0066, 0.0216]), U = unit(cross([-0.32, -0.24, 0.917], R)), F = cross(R, U)

export const toHead = (x, y, z) => { const d = [x - O[0], y - O[1], z - O[2]]; return [dot(d, R), dot(d, U), dot(d, F)] }
export const fromHead = ([r, u, f]) => O.map((o, i) => o + r * R[i] + u * U[i] + f * F[i])
export const turn = ([r, u, f]) => O.map((_, i) => r * R[i] + u * U[i] + f * F[i])   // a direction

const { abs, min, max, hypot, sin, cos, PI, atan2, acos, floor } = Math
const mix = (a, b, k) => a + (b - a) * k
/** Straight lines through [x, y] pairs, x ascending. */
const through = (x, ...p) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; return mix(p[i][1], p[i + 1][1], min(1, max(0, (x - p[i][0]) / (p[i + 1][0] - p[i][0])))) }

// ---- what grows where, read off photographs. All in millimetres here.
export const isHand = (r, u, f) => r > 42 && u < 14 && (f > 20 || (r > 96 && f > -90))
const isEar = (r, u, f) => abs(r) > 70 && ((f + 113) / 21) ** 2 + ((u - (r < 0 ? -9 : -17)) / 36) ** 2 < 1
/** 'hair', 'beard', 'lips' or null for a point of the head (head frame, metres); edges are thinned by `random`. */
export function grows([r, u, f], random) {
  r *= 1000; u *= 1000; f *= 1000
  if (u < -150 || isHand(r, u, f) || isEar(r, u, f)) return null
  const blur = (random() - 0.5) * 5
  // hairline: fringe, temple, sideburn, round the ear, nape
  if (u + blur > through(f, [-205, -46], [-165, -40], [-138, -12], [-134, 24], [-96, 24], [-95, -20], [-72, -20], [-68, 14], [-40, 24], [10, 27], [30, 32])) return 'hair'
  if (f < -98) return null
  if ((r / 33) ** 2 + ((u + 74.5) / 13) ** 2 < 1 && f > -20) return 'lips'
  const cheek = through(f, [-98, -10], [-72, -22], [-45, -44], [-18, -56], [0, -54])
  const jaw = through(f, [-98, -78], [-60, -112], [-25, -138], [0, -148])
  if (u + blur * 2.6 > cheek - 3 || u - blur < jaw) return null   // sparse towards the cheek
  if (abs(r + 1) < 19 && u > -56) return null                      // nose
  return 'beard'
}

/** The head as a distance from its middle in every direction: smooth ground for strands to run over. */
export function ground(P, I, from, to) {
  const A = 90, B = 180, H = [0, 0.015, -0.085], far = new Float32Array(A * B)
  for (let t = from; t < to; t += 3) {
    const q = [0, 1, 2].map(k => toHead(P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]))
    for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.34, 0.33, 0.33], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) {
      const p = [0, 1, 2].map(k => q[0][k] * a + q[1][k] * b + q[2][k] * c), mm = p.map(x => x * 1000)
      if (mm[1] < -145 || (mm[1] < -44 && mm[2] < -110) || isHand(...mm) || isEar(...mm)) continue
      const d = p.map((x, k) => x - H[k]), l = hypot(...d)   // the poles point at the ears, where nothing grows
      const i = min(A - 1, floor(acos(d[0] / l) / PI * A)) * B + (floor((atan2(d[1], d[2]) / PI + 1) / 2 * B) + B) % B
      far[i] = max(far[i], l)
    }
  }
  const at = (g, a, b) => g[min(A - 1, max(0, a)) * B + (b + B) % B]
  let map = far
  for (let n = 0; n < 24; n++) {   // fill what the scan left open, then soften
    const last = n > 21, out = map.slice()
    for (let a = 0; a < A; a++) for (let b = 0; b < B; b++) {
      if (map[a * B + b] && !last) continue
      let s = 0, c = 0
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = at(map, a + i, b + j); if (x) { s += x; c++ } }
      if (c) out[a * B + b] = s / c
    }
    map = out
  }
  return (d, lift = 0) => {   // d: unit direction, head frame
    const x = acos(max(-1, min(1, d[0]))) / PI * A - 0.5, y = (atan2(d[1], d[2]) / PI + 1) / 2 * B - 0.5, a = floor(x), b = floor(y)
    const l = mix(mix(at(map, a, b), at(map, a, b + 1), y - b), mix(at(map, a + 1, b), at(map, a + 1, b + 1), y - b), x - a) + lift
    return H.map((h, k) => h + d[k] * l)
  }
}

/**
 * Hair as it falls: locks that start at the crown, sweep forward, down and out, each a bundle of strands meeting at the tip.
 * Then a short beard and the brows. Yields { points (world), size, tone, silver }.
 */
export function* strands(land, random) {
  const CROWN = unit([0.12, 0.8, -0.55]), any = (a, b) => a + (b - a) * random()
  const somewhere = () => { const x = random() * 2 - 1, a = random() * PI * 2, s = Math.sqrt(1 - x * x); return [x, s * sin(a), s * cos(a)] }
  const flat = (v, d) => { const k = dot(v, d); return unit(v.map((x, i) => x - d[i] * k)) }   // along the surface at d
  const swing = (v, d, a) => { const s = cross(d, v); return v.map((x, i) => x * cos(a) + s[i] * sin(a)) }

  for (let n = 0; n < 520;) {
    const root = somewhere(), at = land(root)
    if (grows(at, () => 0.5) !== 'hair') continue
    n++
    const front = at[2] > -0.03, low = at[1] < 0.03
    const length = low ? any(0.02, 0.034) : front ? any(0.055, 0.09) : any(0.045, 0.08)
    const volume = low ? any(0.001, 0.003) : any(0.002, 0.012), flick = random() < 0.3 ? any(0.004, 0.012) : any(-0.002, 0.003)
    const lean = any(-0.55, 0.55), wave = any(0.15, 0.6), phase = random() * 6.28, tone = any(0.35, 1.2), stop = any(0.013, 0.029)
    const side = swing(flat([0, 1, 0.01], root), root, PI / 2 + any(-0.5, 0.5)), wide = any(0.004, 0.0085)
    for (let k = 0; k < 7; k++) {
      const off = (k - 3) / 3 + any(-0.25, 0.25), own = any(-0.12, 0.12), high = any(-0.0012, 0.0012), points = [], long = length * any(0.75, 1.1)
      let d = unit(root.map((x, i) => x + side[i] * off * wide / 0.11))
      const step = 0.004, count = Math.round(long / step)
      for (let i = 0; i <= count; i++) {
        const s = i / count, p = land(d, 0.001 + high + volume * sin(PI * min(1, s * 1.15 + 0.12)) + flick * s ** 3)
        if (p[2] > -0.045 ? p[1] < stop : i > 1 && grows(p, () => 0.5) !== 'hair') break
        points.push(fromHead(p))
        // away from the crown, a little down, with the lock's own lean and wave; strands draw together towards the tip
        const away = flat(d.map((x, j) => x - CROWN[j] + (j === 1 ? -0.35 : 0)), d)
        const v = swing(away, d, lean + own + wave * sin(phase + s * 4) - off * 0.13 * s)
        d = unit(d.map((x, j) => x + v[j] * step / 0.115))
      }
      if (points.length > 3) yield { points, size: any(0.0017, 0.0025), tone: tone * any(0.8, 1.25), silver: random() < 0.05 ? 0.16 : 0 }
    }
  }

  for (let n = 0; n < 3600;) {
    const d0 = somewhere()
    if (d0[2] < -0.3 || d0[1] > 0.2) continue
    const at = land(d0)
    if (grows(at, random) !== 'beard') continue
    n++
    const lip = at[1] > -0.068 && abs(at[0]) < 0.036   // the moustache parts to both sides
    let d = d0
    const points = [], long = any(0.006, 0.012), way = lip ? [Math.sign(at[0] + 0.001) * 1.1, -0.7, 0] : [at[0] * 3, -1, 0.25], lean = any(-0.45, 0.45)
    for (let i = 0; i <= 4; i++) {
      points.push(fromHead(land(d, 0.0006 + 0.0028 * (i / 4) ** 1.5)))
      const v = swing(flat(way, d), d, lean)
      d = unit(d.map((x, j) => x + v[j] * long / 4 / 0.12))
    }
    yield { points, size: any(0.0011, 0.0017), tone: any(0.6, 1.5), silver: 0 }
  }

  for (const s of [-1, 1]) for (let n = 0; n < 170; n++) {   // brows
    const k = random(), r = s * mix(0.013, 0.053, k), u = 0.0165 + 0.004 * sin(PI * min(1, k * 1.15)) - 0.003 * k + any(-0.003, 0.003) * (1 - 0.6 * k), long = any(0.005, 0.009)
    const points = [0, 1, 2, 3].map(i => {   // find the skin straight behind (r, u)
      const x = r + s * i / 3 * long, y = u + i / 3 * long * mix(0.6, -0.35, k)
      let p = [x, y, 0.02]
      for (let j = 0; j < 4; j++) p = [x, y, land(unit([x, y - 0.015, p[2] + 0.085]), 0.0012)[2]]
      return fromHead(p)
    })
    yield { points, size: any(0.0011, 0.0015), tone: any(0.6, 1.2), silver: 0 }
  }
}

// ---- the glasses, from photographs of the real pair: a flat bar on top, squared lenses that narrow downwards, a short straight bridge
const LENS = [[33, 15], [30, 16], [22, 16.2], [8, 16.2], [-6, 15.8], [-14, 14.8], [-18.5, 12], [-20.8, 7], [-21.6, 0], [-20.8, -9], [-18.6, -18], [-15.5, -23], [-10, -25.4], [0, -26.2], [11, -26.2], [20, -25.4], [25.6, -22.4], [28.8, -16], [31.6, -5], [33.6, 6], [34.2, 12.5]]
const pane = (r, u, out = 0) => fromHead([r / 1000, u / 1000, 0.0245 + 0.0001 * u - 2.4e-6 * r * r + out / 1000])
const mm = (...p) => p.map(q => fromHead(q.map(x => x / 1000)))
/** [closed, thickness, points] for every wire of the frame. */
export const FRAME = [
  ...[-1, 1].flatMap(s => [
    [true, 1.25, LENS.map(([o, u]) => pane(s * (33 + o), u))],
    [false, 1.15, [[36, 13], [26, 16.2], [8, 17.6], [-6, 17], [-15, 15.2]].map(([o, u]) => pane(s * (33 + o), u, 0.4))],   // the thicker top bar
    [false, 0.7, mm([s * 11.5, 0, 22], [s * 10, -3, 17], [s * 10.5, -8, 14.5], [s * 12.5, -13, 14])],   // nose pad
  ]),
  [false, 1.3, [[-13.5, 11.5], [-6, 12.6], [0, 12.9], [6, 12.6], [13.5, 11.5]].map(([r, u]) => pane(r, u, 0.6))],
  [false, 1.35, [pane(-65, 13), ...mm([-72, 13.5, 9], [-75, 14, -10], [-79, 16, -45], [-82, 19, -80], [-84, 22, -100], [-86, 21, -115], [-85, 8, -130], [-83, -4, -136])]],
  [false, 1.35, [pane(65, 13), ...mm([72, 13, 9], [76, 12.5, -10], [80, 12.5, -45], [82, 13, -80], [86, 14, -100], [88, 13, -113], [86, 2, -128], [84, -10, -134])]],
]
