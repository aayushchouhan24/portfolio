// How everybody looks. A name always gives the same person: skin, hair, clothes, something on the head, something on the back.
// The parts are boxes in sixteenths of a block, [size, middle, bone, colour], facing +z with the left hand at +x. bodies.js and journey/hero.js build from them, ink.js puts the head's on a stick fighter.
const SKIN = ['#f3d2b8', '#e6b896', '#d9a37c', '#c99470', '#b07a55', '#8f5d3e', '#6f452e', '#4f3224'], HAIR = ['#1d1716', '#2e211b', '#4b3021', '#7a4a28', '#a8743c', '#d9b45f', '#efe3c0', '#b4482a', '#8d8f98', '#e46aa6', '#4f8fe6', '#5fc08a', '#8d5fd8'], EYE = ['#3a2417', '#6b4423', '#2f6f4a', '#2f62a8', '#55606c']
const PANTS = ['#26262e', '#33415e', '#4a5a7c', '#5b4a3a', '#7d7461', '#3e4d38', '#5d2f38', '#c9c3b4'], SHOE = ['#eceae6', '#d8413c', '#2f6fd0', '#f0b429', '#1f1f24', '#e58ab8', '#38a59a', '#7a4a28'], DARK = '#17171c', GOLD = '#f0b429'

// Aayush, as he drew himself: a head full of dark curls, violet glasses, a beard, a black jacket with grey stripes over a white shirt, grey cargo trousers, white soles
const JET = '#1b1a1f', RIB = '#2a282f', STRIPE = '#bdb7bd', LINEN = '#ece6e4', CURL = ['#211c1d', '#2b2425', '#191516', '#372f2f'], STUBBLE = ['#2a2020', '#3a2a25', '#241b1b', '#4d362b'], TAN = '#f0ab7c', CARGO = ['#8b8389', '#7d757b', '#9a9298', '#5f585f'], VIOLET = '#33205e', LENS = '#a274f0'
const rough = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
const SIGN = ['..#...#.#..', '.#....#..#.', '#....#....#', '.#..#....#.', '..#.#...#..']
/** The sign </> in dots so large, around x, y. way: -1 for a back, or it reads the wrong way round. */
const signed = (dot, x, y, way = 1) => SIGN.flatMap((row, j) => [...row].flatMap((d, i) => d === '#' ? [[x + (i - 5) * dot * way, y + (2 - j) * dot]] : []))
const sides = f => [1, -1].flatMap(s => f(s, s > 0 ? 'L' : 'R'))
// a sleeve and the hand under it: size, how far below the shoulder, colour
const SLEEVE = [[[4.7, 6.6, 4.8], 3.2, JET], [[4.9, 4.4, 4.9], 8.2, '#201f25'], [[5.05, 1.2, 5.05], 3.4, STRIPE], [[5.1, 1.1, 5.1], 7.9, STRIPE], [[5, 1.3, 5], 10, RIB]]
/** The one who made all this. His accounts wear it, and so does he on the island and behind the gate. */
export const AAYUSH = {
  key: 'aayush', skin: TAN, hair: CURL[0], eye: LENS, beard: true, glasses: VIOLET, top: JET, sleeve: JET, pants: CARGO[0], shoe: '#1c1b20', mark: '#9a5cf0', hem: RIB, rough: true,
  // his wings: the sheets, their edges, and the sign between them: size, middle, colour
  wings: { sheet: '#141217', edge: '#bdb7bd', set: 'Night', sign: signed(0.62, 0, -7, -1).map(at => [[0.6, 0.6, 1.4], at, '#ffffff']) },
  // on 16 x 16 dots: x, y, width, height, colour. The rest of his face stands out from it
  face: [[6, 12, 4, 1, '#b56f58'], [1, 10, 2, 1, '#e59c6e'], [13, 10, 2, 1, '#e59c6e'], [1, 6, 14, 1, '#dd9468']],
  parts: [
    // the hair: a cap, the back, the sides, and curls all over, wider than the head
    [[8.9, 2.6, 8.9], [0, 32.2, 0], 'head', CURL[0]], [[9.1, 6.6, 2.1], [0, 28.9, -3.9], 'head', CURL[0]], ...sides(s => [[[1.4, 4.2, 5], [s * 4.5, 30.7, -2], 'head', CURL[0]], [[1.2, 2.4, 3.2], [s * 4.45, 31.7, 2.3], 'head', CURL[0]]]),
    ...Array.from({ length: 36 }, (_, n) => { const i = n % 6, k = Math.floor(n / 6), far = Math.hypot(i - 2.5, k - 2.5); return [[2, 1.6 + rough(n, 1) * 0.8, 2], [(i - 2.5) * 1.7 + (rough(n, 2) - 0.5) * 0.4, 33.75 - far * 0.12 + (rough(n, 3) - 0.5) * 0.5, (k - 2.5) * 1.7 + (rough(n, 4) - 0.5) * 0.4], 'head', CURL[Math.floor(rough(n, 5) * 4)]] }),
    ...[3.5, 3, 2.5, 2.9, 2.2, 2.8, 3.1, 3.6].map((l, i) => [[1.35, l, 1 + rough(i, 7) * 0.5], [(i - 3.5) * 1.2, 32.8 - l / 2, 4.6], 'head', CURL[Math.floor(rough(i, 8) * 4)]]),
    ...Array.from({ length: 7 }, (_, i) => [[1.6, 1.2 + rough(i, 16) * 0.5, 1], [(i - 3) * 1.38, 32.7, 5.05 + rough(i, 17) * 0.25], 'head', CURL[Math.floor(rough(i, 18) * 4)]]),
    ...Array.from({ length: 24 }, (_, n) => [[1.75, 1.8, 1], [(n % 6 - 2.5) * 1.68, 32 - Math.floor(n / 6) * 1.65 + (rough(n, 9) - 0.5) * 0.5, -4.8 - rough(n, 10) * 0.25], 'head', CURL[Math.floor(rough(n, 11) * 4)]]),
    ...sides(s => Array.from({ length: 13 }, (_, n) => [[1, 1.7, 1.75], [s * (4.72 + rough(n, 12) * 0.25), 32.5 - Math.floor(n / 5) * 1.5 + rough(n, 13) * 0.4, -3.6 + n % 5 * (n < 5 ? 1.75 : 1.5)], 'head', CURL[Math.floor(rough(n, 14 + s) * 4)]])),
    // ears, nose, and glasses as thin as wire
    ...sides(s => [[[0.9, 1.9, 1.5], [s * 4.3, 27.6, 0.4], 'head', '#e59c6e'],
      ...[1, -1].map(u => [[2.6, 0.2, 0.3], [s * 2.05, 28.05 + u * 0.93, 4.75], 'head', VIOLET]), ...[1, -1].map(u => [[0.2, 2, 0.3], [s * (2.05 + u * 1.22), 28.05, 4.75], 'head', VIOLET]),
      [[2.25, 1.68, 0.12], [s * 2.05, 28.05, 4.7], 'head', LENS], [[0.9, 1.3, 0.2], [s * 1.6, 28, 4.72], 'head', '#3a1a70'], [[0.75, 0.6, 0.24], [s * 2.7, 28.5, 4.72], 'head', '#e9dcff'], [[0.2, 0.22, 4.6], [s * 4.12, 28.9, 2.5], 'head', VIOLET], [[0.8, 0.22, 0.3], [s * 3.8, 28.9, 4.75], 'head', VIOLET]]),
    [[1.4, 0.2, 0.3], [0, 28.7, 4.75], 'head', VIOLET], [[1.2, 1.1, 0.8], [0, 27.2, 4.3], 'head', '#e39c6c'],
    // the beard, dot by dot: dark about the mouth, thin on the cheeks
    ...[[24.5, [0, 1, 2, 3, 4, 5, 6, 7]], [25.5, [0, 2, 5, 7]], [26.4, [2, 3, 4, 5]]].flatMap(([y, at], j) => at.map(i => [[0.99, j === 2 ? 0.8 : 0.99, 0.5], [i - 3.5, y, 4.08], 'head', STUBBLE[(i === 0 || i === 7) && j ? 3 : Math.floor(rough(i, 30 + j) * 3)]])),
    [[1.2, 0.35, 0.44], [0, 25.15, 4.1], 'head', STUBBLE[1]],
    ...sides(s => [[24.5, 5], [25.5, 4], [26.5, 2]].flatMap(([y, n], j) => Array.from({ length: n }, (_, i) => [[0.4, 0.99, 0.99], [s * 4.02, y, 3.5 - i], 'head', STUBBLE[i + j > 3 ? 3 : Math.floor(rough(i + 9 * j, 33 + s) * 4)]]))),
    // the jacket, open over the shirt; its hood lies on the back
    [[8.9, 11.2, 4.8], [0, 18.3, 0], 'spine', JET], [[2.7, 10.2, 0.4], [0, 17.5, 2.34], 'spine', LINEN], [[3.1, 1.3, 0.4], [0, 23.1, 2.36], 'spine', '#dd9468'],
    ...sides(s => [[[0.7, 11, 0.8], [s * 1.7, 18, 2.42], 'spine', RIB], [[1.5, 2.1, 5.8], [s * 4, 24.3, -0.2], 'spine', RIB], [[1.2, 1.5, 1], [s * 2.6, 23.5, 2.4], 'spine', '#232127'], [[3.2, 1.4, 0.7], [s * 2.9, 12.8, 2.4], 'spine', RIB]]), [[9.2, 1.4, 4.7], [0, 12.8, -0.35], 'spine', RIB],
    [[9, 2.2, 2], [0, 24, -3.6], 'spine', RIB], [[7.2, 2.7, 1.8], [0, 22.2, -3.2], 'spine', '#232127'], [[5, 1.2, 1.3], [0, 20.8, -2.9], 'spine', RIB],
    ...[[-4, 20.9], [-3.2, 20.45], [-2.45, 20]].map(([x, y], i) => [[0.85, 1.1, 0.3], [x, y, 2.4 + i * 0.03], 'spine', STRIPE]),
    ...signed(0.23, 3.15, 20.2).map(([x, y]) => [[0.2, 0.2, 0.3], [x, y, 2.41], 'spine', '#ffffff']), ...signed(0.56, 0, 17, -1).map(([x, y]) => [[0.52, 0.52, 0.3], [x, y, -2.42], 'spine', '#ffffff']),
    ...sides((s, S) => { const arm = `arm${S}`, leg = `leg${S}`, x = s * 6.1, k = s * 2.05; return [
      ...SLEEVE.map(([size, d, c]) => [size, [x, 24 - d, 0], arm, c]),
      [[4.35, 5.5, 4.4], [k, 9.5, 0], leg, CARGO[0]], [[4.6, 4, 4.7], [k, 5.2, 0], leg, CARGO[0]], [[4.85, 1.2, 4.95], [k, 3.3, 0], leg, CARGO[2]],
      [[0.9, 3, 2.9], [k + s * 2.3, 7.9, 0], leg, CARGO[1]], [[1.1, 0.8, 3.2], [k + s * 2.3, 9.2, 0], leg, CARGO[2]], [[1.15, 0.35, 2.4], [k + s * 2.3, 8.1, 0], leg, CARGO[3]], [[0.4, 1.1, 1.2], [k + s * 2.33, 5, 0.8], leg, CARGO[3]],
      [[4.9, 0.5, 6.7], [k, 0.25, 0.85], leg, '#1c1b20'], [[4.8, 1.3, 6.5], [k, 1.1, 0.85], leg, LINEN], [[4.5, 1.1, 3.6], [k, 2.1, 1.9], leg, '#f6f1ef'], [[2.4, 1.2, 1.6], [k, 2.9, 2.1], leg, '#1c1b20'], [[4.65, 1.4, 2], [k, 2.2, -1.5], leg, '#1c1b20'], [[0.3, 0.8, 2.2], [k + s * 2.4, 1.6, 0.4], leg, '#1c1b20'],
    ] }),
  ],
}
/** Him with his hands in his pockets, as he stands about. bent: parts that lean, with their angles. */
export const LAZY = { ...AAYUSH, parts: AAYUSH.parts.filter(p => !/^arm/.test(p[2])), bent: sides((s, S) => {
  const from = ([x, y, z], [rx, rz], d) => [x + d * Math.sin(rz), y - d * Math.cos(rz) * Math.cos(rx), z - d * Math.cos(rz) * Math.sin(rx)], upper = [0.17, s * 0.13], fore = [-0.38, s * -0.32], shoulder = [s * 5.9, 24, 0], elbow = from(shoulder, upper, 6)
  const on = (at, lean, list) => list.map(([size, d, c]) => [size, from(at, lean, d), `arm${S}`, c, [lean[0], 0, lean[1]]])
  return [...on(shoulder, upper, [[[4.6, 7, 4.7], 3.2, JET], [[4.95, 1.2, 5], 3.2, STRIPE]]), ...on(elbow, fore, [[[4.7, 5, 4.6], 1.6, '#201f25'], [[4.95, 1.1, 4.85], 1.8, STRIPE], [[4.5, 1.3, 4.5], 4.3, RIB], [[3.3, 2.6, 3.3], 5.6, TAN]])]
}) }
/** What Techno Aayush wears: black over lime with a 10, and a watch on the left wrist. */
const NIGHT = '#0a2423', GLOW = '#1cff1c', BROWN = '#6b3219', PEACH = '#f0a07a', LASH = '#6a2c1a'
const TEN = {
  key: 'ten', skin: '#f5bd86', hair: BROWN, eye: '#5fae00', beard: false, top: '#a9f500', sleeve: '#f5bd86', pants: '#5c4a16', shoe: '#1c1c20', mark: GLOW, hem: '#5c4a16',
  // his wings: the sheets, their edges, and the sign of the watch between them: size, middle, colour
  wings: { sheet: '#161c1b', edge: '#2bff1a', sign: [
    [[5.6, 3.8, 1.2], [0, -7], '#d9ded8'], [[3.8, 5.6, 1.22], [0, -7], '#d9ded8'], [[4.7, 3.3, 1.4], [0, -7], '#0a0f0d'], [[3.3, 4.7, 1.42], [0, -7], '#0a0f0d'],
    ...[-1, 1].flatMap(k => [[[3.3, 0.8, 1.6], [0, -7 + k * 1.9], '#2bff1a'], [[2.1, 0.8, 1.62], [0, -7 + k * 1.1], '#2bff1a']]), [[0.9, 1.5, 1.64], [0, -7], '#2bff1a'],
  ] },
  // his face, on 16 x 16 dots: x, y, width, height, colour
  face: [
    [1, 10, 14, 1, '#f3b083'], [2, 11, 12, 1, '#f1a87c'], [1, 13, 14, 1, '#f4b588'], [1, 5, 5, 1, LASH], [10, 5, 5, 1, LASH], [2, 7, 4, 1, LASH], [10, 7, 4, 1, LASH],
    ...[2, 10].flatMap(x => [[x, 8, 4, 3, '#ffffff'], [x + 1, 8, 1, 2, '#3f6a00'], [x + 2, 9, 1, 1, '#3f6a00'], [x + 1, 10, 2, 1, '#96dd00']]),
    [7, 11, 2, 1, '#fbcf9c'], [7, 12, 2, 1, PEACH], [3, 13, 1, 1, PEACH], [4, 13, 1, 1, '#ffffff'], [4, 14, 1, 1, PEACH], [5, 14, 5, 1, '#ffffff'], [10, 14, 1, 1, PEACH],
  ],
  parts: [
    // the hair: the cap, the back, the sides, and the locks over the forehead
    ...[[[8.7, 2, 8.7], [0, 32.2, 0]], [[8.8, 6, 1.4], [0, 28.8, -4.2]], [[1, 4.6, 5], [4.4, 29.8, -1.7]], [[1, 4.6, 5], [-4.4, 29.8, -1.7]], [[6.4, 0.8, 6.4], [-0.3, 33.4, -0.2]], [[8.9, 1.9, 0.8], [0, 31.6, 4.4]],
      [[1.2, 1.9, 0.8], [-3.9, 30.8, 4.4]], [[0.5, 1.4, 0.8], [-2.85, 30.2, 4.4]], [[1.7, 1.2, 0.8], [-1.05, 30.2, 4.4]], [[0.5, 1.8, 0.8], [0.05, 29.9, 4.4]], [[0.8, 1.2, 0.8], [0.8, 30.2, 4.4]], [[1.2, 1, 0.8], [2, 30.4, 4.4]], [[0.6, 1.5, 0.8], [3.1, 30.2, 4.4]], [[0.8, 1.2, 0.8], [3.95, 30.5, 4.4]]].map(([s, at]) => [s, at, 'head', BROWN]),
    // the shirt: black in steps, the neck, the number, and the trousers under it
    ...[[[8.6, 2.1, 4.6], [0, 23.05, 0]], [[1.3, 1, 4.6], [-3.65, 21.5, 0]], [[1, 0.5, 4.6], [-2.5, 21.75, 0]], [[4.3, 2, 4.6], [2.15, 21, 0]], [[3, 0.5, 4.6], [2, 19.75, 0]]].map(([s, at]) => [s, at, 'spine', NIGHT]),
    [[4, 0.5, 0.2], [0, 23.75, 2.3], 'spine', '#d58a5c'], [[2, 0.5, 0.2], [0, 23.25, 2.3], 'spine', '#d58a5c'], [[8.5, 1.5, 4.5], [0, 12.65, 0], 'spine', '#5c4a16'],
    ...[[[0.5, 2, 0.2], [1.25, 21.5, 2.36]], [[0.5, 2, 0.2], [2.25, 21.5, 2.36]], [[0.5, 2, 0.2], [3.25, 21.5, 2.36]], [[0.5, 0.5, 0.2], [2.75, 22.25, 2.36]], [[0.5, 0.5, 0.2], [2.75, 20.75, 2.36]]].map(([s, at]) => [s, at, 'spine', '#ffffff']),
    [[4.5, 6, 4.7], [6, 21.2, 0], 'armL', NIGHT], [[4.5, 6, 4.7], [-6, 21.2, 0], 'armR', NIGHT],
    // the watch: a dark strap, white stripes, grey between them, the dial
    [[4.7, 3.8, 4.7], [6, 14.8, 0], 'armL', '#2b2c28'], [[4.85, 2.6, 4.85], [6, 14.8, 0], 'armL', '#f4f4f1'], [[4.95, 1.2, 4.95], [6, 14.8, 0], 'armL', '#6d696d'], [[1.5, 3.4, 0.4], [6, 14.8, 2.5], 'armL', '#dcdcda'],
    [[2.6, 2.6, 0.5], [6, 14.8, 2.75], 'armL', '#33332f'], [[2, 2, 0.2], [6, 14.8, 3], 'armL', '#04100c'], [[1, 1, 0.2], [6.5, 15.3, 3.08], 'armL', GLOW], [[1, 1, 0.2], [5.5, 14.3, 3.08], 'armL', GLOW],
  ],
}
/** Two faces of one joint in one plane flicker, for neither is nearer: the later box, which is what is worn over the other, gives that face a hair more. What lies hidden in a third box stays as it is. */
export const settled = parts => {
  const LEVEL = 0.04, OUT = 0.07, joints = new Map(), by = (o, s, a) => o.mid[a] + s * o.size[a] / 2
  for (const p of parts) { if (p.ring || p.book !== undefined) continue; const free = !p.role && !p.chain, k = JSON.stringify([p.role, free || p.pivot, p.chain, p.leg, p.lean3]), o = { p, size: [...p.size], mid: p.off.map((v, i) => v + (free ? p.pivot[i] : 0)), look: JSON.stringify([p.tiles, p.tint, p.glow]) }; joints.set(k, [...joints.get(k) || [], o]) }
  for (const all of joints.values()) all.forEach((o, n) => {
    if (o.p.lean3) return
    for (let i = 0; i < 6; i++) { const a = i >> 1, s = i % 2 ? 1 : -1, sides = [(a + 1) % 3, (a + 2) % 3]
      for (let t = 0; t < 30 && all.some((q, j) => { if (j >= n || q.look === o.look || Math.abs(by(o, s, a) - by(q, s, a)) >= LEVEL) return false; const lo = sides.map(e => Math.max(by(o, -1, e), by(q, -1, e))), hi = sides.map(e => Math.min(by(o, 1, e), by(q, 1, e))); return hi.every((v, e) => v - lo[e] > 0.05) && !all.some(c => c !== o && c !== q && by(c, s, a) * s > by(o, s, a) * s + LEVEL && by(c, -s, a) * s < by(o, s, a) * s && sides.every((e, x) => by(c, -1, e) <= lo[x] && by(c, 1, e) >= hi[x])) }); t++) { o.size[a] += OUT; o.mid[a] += s * OUT / 2 } }
    if (o.size.some((v, i) => v !== o.p.size[i])) Object.assign(o.p, { off: o.mid.map((v, i) => v - (!o.p.role && !o.p.chain ? o.p.pivot[i] : 0)), size: o.size })
  })
  return parts
}
const paint = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0') }; return `#${f(0)}${f(8)}${f(4)}` }
/** A colour made lighter or darker. */
export const tone = (c, k) => `#${[1, 3, 5].map(i => Math.round(Math.min(255, parseInt(c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`
const both = (size, [x, y, z], bone, c) => [[size, [x, y, z], `${bone}L`, c], [size, [-x, y, z], `${bone}R`, c]], twice = (size, [x, y, z], bone, c) => [[size, [x, y, z], bone, c], [size, [-x, y, z], bone, c]], on = (bone, c, ...list) => list.map(([size, at]) => [size, at, bone, c])

const HAIRS = [
  c => on('head', c, [[8.6, 2, 8.6], [0, 32.2, 0]], [[8.6, 5, 1.2], [0, 29, -4]], [[8.6, 1.5, 0.8], [0, 31, 4.2]]),
  c => [...on('head', c, [[8.6, 1.8, 8.6], [0, 32.1, 0]], [[8.6, 4.4, 1.2], [0, 29.2, -4]], [[2, 3, 2], [0, 34, 0]], [[2, 2.2, 1], [0, 30.8, 4.3]]), ...twice([2, 2.6, 2], [2.8, 33.8, 2.4], 'head', c), ...twice([2, 2.6, 2], [2.8, 33.8, -2.4], 'head', c), ...twice([1.8, 1.4, 1], [2.7, 31.2, 4.3], 'head', c)],
  c => [...on('head', c, [[8.7, 2, 8.7], [0, 32.2, 0]], [[8.9, 11, 1.4], [0, 26.4, -4.4]], [[8.6, 1.4, 0.8], [0, 31.2, 4.2]]), ...twice([1, 9, 5.4], [4.5, 27.4, -1.6], 'head', c)],
  c => [...on('head', c, [[8.7, 2, 8.7], [0, 32.2, 0]], [[8.9, 6.4, 1.4], [0, 28.6, -4.4]], [[8.6, 2.2, 0.9], [0, 30.8, 4.2]]), ...twice([1, 6.2, 7.6], [4.5, 28.6, -0.6], 'head', c)],
  c => on('head', c, [[8.6, 2, 8.6], [0, 32.2, 0]], [[8.6, 5, 1.2], [0, 29.2, -4]], [[4, 3.4, 4], [0, 34.6, -1.6]]),
  c => on('head', c, [[8.6, 2, 8.6], [0, 32.2, 0]], [[8.6, 4, 1.2], [0, 29.6, -4]], [[2.4, 2.4, 1.6], [0, 31, -5.2]], [[2, 7.6, 1.8], [0, 27, -6]], [[5, 1.8, 0.8], [1.6, 31, 4.2]]),
  c => on('head', c, [[8.3, 0.6, 8.3], [0, 32, 0]], [[1.9, 3.6, 9], [0, 33.8, -0.3]], [[1.9, 5, 1.4], [0, 29.6, -4.5]]),
  c => [...on('head', c, [[9.8, 4, 9.6], [0, 32.4, -0.4]], [[7.4, 1.4, 7.4], [0, 35, -0.4]], [[9.8, 4.6, 3], [0, 28.6, -3.6]]), ...twice([1.6, 3, 6], [4.8, 29.6, -0.8], 'head', c)],
  c => on('head', c, [[8.6, 2.2, 8.6], [0, 32.3, 0]], [[8.6, 5, 1.2], [0, 29, -4]], [[5.4, 3, 1], [-1.6, 30.6, 4.3]], [[1, 4.4, 3], [-4.5, 29.6, 2.4]]),
]
const HATS = [
  null, null, null,
  c => on('head', c, [[9, 2.8, 9], [0, 32.8, 0]], [[7.6, 0.7, 4.2], [0, 31.7, 6]]),
  (c, d) => [...on('head', c, [[9, 3.4, 9], [0, 33, 0]]), ...on('head', d, [[9.5, 1.6, 9.5], [0, 31, 0]], [[2.4, 2.2, 2.4], [0, 35.6, 0]])],
  c => on('head', c, [[9, 1.6, 9], [0, 30.5, 0]], [[1.2, 4, 0.7], [1.2, 28.4, -5]], [[1.2, 3, 0.7], [-0.6, 28.8, -5]]),
  (c, d) => [...on('head', d, [[10.6, 1, 1.8], [0, 34, 0]]), ...twice([0.9, 5, 1.6], [5.1, 31.8, 0], 'head', d), ...twice([1.6, 3.8, 3.8], [5.1, 28.4, 0], 'head', c)],
  () => [...on('head', GOLD, [[9.2, 1.5, 9.2], [0, 32.6, 0]]), ...twice([1.6, 2.2, 1], [3.6, 34, 4], 'head', GOLD), ...on('head', GOLD, [[1.6, 2.8, 1], [0, 34.2, 4]]), ...twice([1, 2.2, 1.6], [4.1, 34, -2.6], 'head', GOLD)],
  (c, d) => [...on('head', '#d9b45f', [[14, 0.8, 14], [0, 31.7, 0]], [[8.8, 2.6, 8.8], [0, 33.3, 0]]), ...on('head', d, [[9.1, 0.9, 9.1], [0, 32.4, 0]])],
  c => [...twice([2.6, 2.8, 1.4], [2.7, 34.2, 0.6], 'head', c), ...twice([1.3, 1.5, 0.3], [2.7, 33.9, 1.4], 'head', '#f2a7b8')],
]
const COVERS = new Set([3, 4, 7, 8])   // under these, high hair is pressed flat
const SPECS = [
  null, null, null,
  () => [...on('head', DARK, [[8.7, 0.6, 0.4], [0, 29.4, 4.5]]), ...twice([3.2, 1.9, 0.5], [2, 28.4, 4.5], 'head', DARK), ...twice([0.3, 0.4, 4.8], [4.3, 29.4, 2.2], 'head', DARK)],
  (c, d) => [...twice([3.4, 0.35, 0.4], [2.1, 29.7, 4.5], 'head', d), ...twice([3.4, 0.35, 0.4], [2.1, 26.9, 4.5], 'head', d), ...twice([0.35, 2.8, 0.4], [3.75, 28.3, 4.5], 'head', d), ...twice([0.35, 2.8, 0.4], [0.5, 28.3, 4.5], 'head', d), ...twice([0.3, 0.35, 4.8], [4.3, 29, 2.2], 'head', d)],
  c => on('head', DARK, [[9, 0.8, 9], [0, 28.4, 0]]).concat(on('head', c, [[7.4, 2.2, 0.7], [0, 28.4, 4.5]])),
]
const TOPS = [
  { long: true, parts: (c, d) => [...on('spine', tone(c, 0.9), [[7.4, 2.6, 2.6], [0, 22.9, -3]], [[5.4, 3, 0.7], [0, 15, 2.1]]), ...twice([0.4, 3.2, 0.6], [1.2, 21.4, 2.2], 'spine', '#f4f2ff')] },
  { parts: (c, d) => on('spine', d, [[3.6, 3.6, 0.7], [0, 19.4, 2.1]]) },
  { long: true, parts: (c, d) => on('spine', d, [[8.7, 1.6, 4.7], [0, 21, 0]], [[8.7, 1.6, 4.7], [0, 17.6, 0]], [[8.7, 1.6, 4.7], [0, 14.2, 0]]) },
  { long: true, parts: (c, d) => [...on('spine', d, [[2.8, 7.6, 0.7], [0, 20, 2.1]], [[2.8, 3.8, 0.7], [0, 14.2, 2.1]]), ...on('spine', tone(c, 0.8), [[8.8, 1.4, 5], [0, 23.6, 0]])] },
  { parts: (c, d, p) => [...on('spine', p, [[5.6, 4.8, 0.8], [0, 18.6, 2.1]], [[8.8, 4.4, 4.8], [0, 14, 0]]), ...twice([1.2, 4, 0.7], [2.4, 22, 2.1], 'spine', p), ...twice([1.2, 7.6, 0.7], [2.4, 20, -2.1], 'spine', p)] },
  { long: true, sleeve: true, parts: (c, d) => [...on('spine', d, [[2.6, 3, 0.7], [1.8, 20.4, 2.1]]), ...on('spine', '#f4f2ee', [[8.7, 1.2, 4.7], [0, 12.8, 0]], [[8.7, 1, 4.7], [0, 23.4, 0]])] },
]
const BACKS = [
  null, null, null,
  (c, d) => on('spine', d, [[6.4, 7.6, 3], [0, 18.8, -3.8]]).concat(on('spine', tone(d, 0.8), [[4.6, 3, 1], [0, 17, -5.6]]), twice([1.1, 7.6, 0.6], [2.8, 19.6, 2.1], 'spine', tone(d, 0.8))),
  (c, d) => on('spine', d, [[8, 7.6, 0.6], [0, 19.8, -2.8]], [[8.8, 6.4, 0.6], [0, 12.9, -3.1]]),
  (c, d) => on('spine', DARK, [[1.3, 7.8, 1], [2, 16.4, -2.8]], [[1, 3.4, 1], [2, 22.8, -2.8]]).concat(on('spine', GOLD, [[2.4, 0.7, 1.8], [2, 20.8, -2.8]])),
]

const known = new Map()
/** The look of a name. Always the same object for the same name. */
/** Whether the sand of their gourd is iron: 1 or 0. */
export const irons = name => +(lookOf(name) === AAYUSH)
export function lookOf(name) {
  const who = String(name || ''); if (/^(techno[ _]?)?aayush([ _]?chouhan)?$/i.test(who)) return /^techno/i.test(who) ? TEN : AAYUSH   // the server gives these names to nobody else
  if (known.has(who)) return known.get(who)
  let seed = 2166136261; for (let i = 0; i < who.length; i++) seed = Math.imul(seed ^ who.charCodeAt(i), 16777619)
  const dice = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, any = list => list[Math.floor(dice() * list.length)]
  dice(); dice()
  const h = dice() * 360, h2 = (h + 90 + dice() * 180) % 360, top = paint(h, 0.35 + dice() * 0.45, 0.42 + dice() * 0.26), other = paint(h2, 0.6 + dice() * 0.3, 0.5 + dice() * 0.12), pants = any(PANTS), skin = any(SKIN), hair = any(HAIR), cut = Math.floor(dice() * HAIRS.length), hat = Math.floor(dice() * HATS.length), kind = any(TOPS), short = !kind.long, bare = short && dice() < 0.5
  const locks = HAIRS[cut](hair).filter(([size, at]) => !COVERS.has(hat) || at[1] + size[1] / 2 < 33.4), look = {
    key: who, skin, hair, eye: any(EYE), beard: dice() < 0.25, top, sleeve: short ? skin : kind.sleeve ? other : top, pants, shoe: any(SHOE), mark: paint(h2, 0.85, 0.48), bare,
    parts: [...locks, ...HATS[hat]?.(other, top) || [], ...any(SPECS)?.(other, any([DARK, GOLD, '#dfe5ee'])) || [], ...kind.parts(top, other, pants), ...any(BACKS)?.(top, other) || [], ...short ? both([4.5, 4.8, 4.7], [6, 21.2, 0], 'arm', top) : [], ...bare ? both([4.4, 6, 4.7], [2.1, 9.1, 0], 'leg', pants) : []],
  }
  if (known.size > 400) known.clear()
  known.set(who, look); return look
}
