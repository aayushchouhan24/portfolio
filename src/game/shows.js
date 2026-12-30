// What a fruit makes of its owner, built of blocks like everything else: arms that grow, a mole under the ground, ten thousand kilos, a lion, a spinosaur, wax. The glow around it comes from magic.js.
import * as THREE from 'three'

const { PI, sin, cos, min, max, abs, atan2, hypot, random } = Math
const on = (t, a, b) => max(0, min(1, (t - a) / (b - a))), soft = k => k * k * (3 - 2 * k), pop = k => k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, fall = k => k * k * k
const hue = c => new THREE.Color(c).toArray()
const SKIN = hue('#f3cdb2'), NAIL = hue('#ffe9dc'), CUFF = hue('#7a3f9a'), FUR = hue('#5a4032'), PINK = hue('#e59a92'), CLAW = hue('#f4ead0'), DARK = hue('#1a1412'), TAWNY = hue('#d99a4a'), PALE = hue('#f1d9a8'), MANE = [hue('#8a3d14'), hue('#b4551a')], RED = hue('#8a1f22'), TOOTH = hue('#fffaf0')
const HIDE = hue('#5f7a48'), BELLY = hue('#c8c08a'), SAIL = [hue('#c8452a'), hue('#e0782e')], WAX = [hue('#fbf6e6'), hue('#f1e9d0'), hue('#fffdf4')], WICK = hue('#3a2c20'), GOLD = hue('#ffcf4a'), IRON = hue('#8f97a3'), STEEL = hue('#5d6570')
const DIGIT = { 1: ['010', '110', '010', '010', '111'], 0: ['111', '101', '101', '101', '111'] }

const PALE_ = hue('#f4f0f8'), VIOLET = hue('#a884d0'), MURREX = hue('#7a4aa8'), BOARD = [hue('#4a3222'), hue('#5a3e2a'), hue('#3e291b')], PARCH = hue('#efe6d0'), CINNABAR = hue('#a8281e'), BLOT = [hue('#15131c'), hue('#2c2a38')], PITCH = hue('#0a0608')
/** The way of a snake through the air or over the ground, from a to b. high: how far up it rises in the middle. k: 0 to 1, and beyond. */
export const slither = (a, b, high) => { const d = hypot(b[0] - a[0], b[2] - a[2]) || 1, s = [(b[2] - a[2]) / d, -(b[0] - a[0]) / d]; return k => { const q = max(0, min(1, k)), w = sin(k * d * 0.95) * 0.75 * sin(q * PI) ** 0.6; return [a[0] + (b[0] - a[0]) * k + s[0] * w, a[1] + (b[1] - a[1]) * q + sin(q * PI) * high, a[2] + (b[2] - a[2]) * k + s[1] * w] } }

/** How it flees: away in a rush, slower at the end. */
export const flees = k => 1 - (1 - k) ** 1.8

export function createShows({ bodies, light, play, few }) {
  const list = [], pool = Array.from({ length: 400 }, () => new THREE.Matrix4()), top = new THREE.Matrix4(), M = new THREE.Matrix4(), bright = [0, 0, 0]
  let used = 0, look = [1, 1, 1]
  /** A joint: everything after it turns with it. */
  const joint = (m, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => bodies.place(pool[used++ % pool.length], m, x, y, z, rx, ry, rz, s)
  const box = (m, x, y, z, w, h, d, c, art = 'blank', rx = 0, ry = 0, rz = 0) => { if (w < 0.004 || h < 0.004) return; for (let i = 0; i < 3; i++) bright[i] = c[i] * look[i]; bodies.cube(bodies.place(M, m, x, y, z, rx, ry, rz, w, h, d), art, bright) }
  const glow = (m, x, y, z, w, h, d, c, k = 2) => { if (w > 0.004 && h > 0.004) bodies.cube(bodies.place(M, m, x, y, z, 0, 0, 0, w, h, d), 'blank', [c[0] * k, c[1] * k, c[2] * k]) }
  const block = (m, id, x, y, z, s, ry = 0, rx = 0) => { if (s > 0.01) bodies.thing(bodies.place(M, m, x, y, z, rx, ry, 0, s), id, look) }
  const root = (x, y, z, turn = 0, s = 1) => joint(top.identity(), x, y, z, 0, turn, 0, s)

  /** An arm out of the ground that bends towards +z. out: how far it has grown, curl: how far the fingers are closed. */
  function arm(m, out, bend, curl, sleeve = false) {
    if (out < 0.02) return
    const l = 0.42 * out; for (let i = 0; i < 3; i++) { m = joint(m, 0, i ? l : 0, 0, bend / 3); box(m, 0, l / 2, 0, 0.27 - i * 0.02, l + 0.03, 0.25 - i * 0.02, sleeve && !i ? CUFF : SKIN) }
    m = joint(m, 0, l, 0, bend * 0.12, 0, 0, max(0.05, out)); box(m, 0, 0.17, 0, 0.38, 0.34, 0.15, SKIN)
    for (let i = 0; i < 4; i++) { const f = joint(m, -0.143 + i * 0.095, 0.33, 0, curl * 0.9, 0, (1.5 - i) * 0.09 * (1 - curl * 0.5)), long = [0.17, 0.21, 0.22, 0.18][3 - i]; box(f, 0, long / 2, 0, 0.082, long, 0.11, SKIN); const g = joint(f, 0, long, 0, curl * 1.15); box(g, 0, 0.075, 0, 0.076, 0.16, 0.1, SKIN); box(g, 0, 0.12, -0.052, 0.05, 0.06, 0.012, NAIL) }
    const t = joint(m, 0.19, 0.08, 0.02, curl * 0.5, 0, -0.75 + curl * 0.3); box(t, 0, 0.11, 0, 0.09, 0.22, 0.11, SKIN)
  }
  /** A digging paw: broad, pink inside, four long claws. */
  function paw(m, out, bend) {
    if (out < 0.02) return
    m = joint(m, 0, 0, 0, bend * 0.5); box(m, 0, 0.35 * out, 0, 0.5, 0.7 * out, 0.42, FUR, 'blank'); m = joint(m, 0, 0.7 * out, 0, bend * 0.5, 0, 0, out); box(m, 0, 0.28, -0.03, 0.8, 0.56, 0.2, FUR, 'blank'); box(m, 0, 0.26, 0.1, 0.62, 0.42, 0.1, PINK)
    for (let i = 0; i < 4; i++) { const f = joint(m, -0.3 + i * 0.2, 0.54, 0, 0.3, 0, (1.5 - i) * 0.12); box(f, 0, 0.09, 0, 0.16, 0.18, 0.18, PINK); const c = joint(f, 0, 0.17, 0, 0.35); box(c, 0, 0.17, 0, 0.1, 0.34, 0.11, CLAW); box(c, 0, 0.4, 0.03, 0.06, 0.16, 0.07, CLAW, 'blank', 0.3) }
  }
  /** The head of a mole, in sixteenths of its own. */
  function digger(h) { box(h, 0, 2, 0, 13, 15, 11, FUR, 'blank'); box(h, 0, 3.4, 7.4, 6.6, 5, 6, FUR, 'blank'); box(h, 0, 4, 11, 4, 3.2, 2.4, PINK); for (const s of [1, -1]) { box(h, s * 3.8, 6.6, 5.7, 1.6, 0.7, 0.4, DARK); box(h, s * 0.9, 0.5, 9.6, 1.4, 2.2, 0.8, TOOTH); for (const i of [-1, 0, 1]) box(h, s * 5.4, 3 + i, 9, 5, 0.25, 0.25, PALE, 'blank', 0, 0, s * i * 0.2) } }
  function lion(m, jaw, t) {   // in sixteenths, his nose towards +z
    for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI + r * 0.22, wave = 1 + sin(t * 14 + i * 1.7) * 0.05, h = joint(m, cos(a) * 5.4, sin(a) * 5.4 + 0.4, -1.5 - r * 2.6, 0, 0, a - PI / 2); box(h, 0, (3.6 + r * 1.8) * wave, 0, 4 + r * 0.6, (7 + r * 3) * wave, 3, MANE[(i + r) % 2], 'plume', -0.25 - r * 0.2) }
    box(m, 0, 0.6, 0, 11, 10, 9, TAWNY, 'blank'); box(m, 0, 4.9, 4.3, 9, 1.6, 1.4, MANE[0]); box(m, 0, -0.6, 6.5, 6.6, 4.4, 5.4, PALE, 'blank'); box(m, 0, 1.4, 9, 3.6, 1.8, 1.4, DARK); box(m, 0, -2.9, 6.4, 5.8, 0.6, 5, RED)
    for (const s of [1, -1]) { glow(m, s * 3.4, 2.7, 4.7, 2.2, 1.7, 0.6, GOLD, 2.4); box(m, s * 3.1, 2.7, 5.02, 0.7, 1.7, 0.3, DARK); box(m, s * 3.4, 4.1, 5, 3, 0.9, 0.9, DARK, 'blank', 0, 0, s * 0.35); box(m, s * 5.4, 6.4, 0, 3.2, 3.2, 1.6, TAWNY, 'blank'); box(m, s * 5.4, 6.2, 0.9, 1.7, 1.7, 0.3, PINK); box(m, s * 2.5, -4.2, 8.4, 1.1, 2.8, 1.1, TOOTH); box(m, s * 0.8, -3.4, 8.8, 0.9, 1.1, 0.7, TOOTH) }
    const j = joint(m, 0, -2.6, 2.6, jaw * 0.85); box(j, 0, -1.6, 3.4, 5.6, 2.2, 6.6, PALE, 'blank'); box(j, 0, -0.4, 3.4, 4.4, 0.4, 5.6, PINK); for (const s of [1, -1]) { box(j, s * 2.1, 0.7, 6, 1, 2.2, 1, TOOTH); box(j, s * 0.7, 0.2, 6.2, 0.8, 1, 0.7, TOOTH) }
  }
  /** The long jaws of it; from inside this is all we see of our own head. */
  function snout(h, jaw) {
    box(h, 0, 0.2, 11, 4.8, 3.6, 11, HIDE, 'scale'); box(h, 0, 2.2, 15.4, 3, 0.8, 1.4, DARK)
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) box(h, s * 2.1, -2.2 - (i % 2) * 0.3, 7 + i * 1.7, 0.7, 2 + (i % 2) * 0.6, 0.8, TOOTH) }
    const j = joint(h, 0, -1.8, 2, jaw * 0.6); box(j, 0, -1.2, 7, 4.2, 2.2, 14, HIDE, 'scale'); box(j, 0, 0, 7, 3, 0.4, 12, RED); for (const s of [1, -1]) for (let i = 0; i < 5; i++) box(j, s * 1.7, 0.7, 5.6 + i * 1.8, 0.6, 1.7, 0.7, TOOTH)
  }
  /** jaw: how far open, up: how far the neck is up, wag: the tail, step and stride: how it walks. */
  function spinosaur(m, { jaw, up, wag, step = 0, stride = 0, whip = 0 }) {
    box(m, 0, 19, 0, 10, 11, 20, HIDE, 'scale'); box(m, 0, 14, 0, 8, 3, 18, BELLY, 'hide')
    for (let i = 0; i < 11; i++) { const h = 5 + 11 * sin((i + 0.7) / 11.4 * PI), z = -11 + i * 2.2; box(m, 0, 24 + h / 2, z, 1.2, h, 2.3, SAIL[i % 2], 'hide'); box(m, 0, 24 + h, z, 1.6, 1.2, 1, BELLY) }
    let n = joint(m, 0, 21, 9, -0.35 - up * 0.45); box(n, 0, 1, 4, 7, 8, 9, HIDE, 'scale'); n = joint(n, 0, 1.6, 8, 0.1 - up * 0.1); box(n, 0, 0.6, 2.5, 6, 6.6, 6, HIDE, 'scale')
    const h = joint(n, 0, 2, 5, 0.38 + up * 0.3); box(h, 0, 0.8, 3, 7, 6, 7, HIDE, 'scale'); box(h, 0, 4.6, 3, 1.2, 3, 5, SAIL[0], 'hide'); for (const s of [1, -1]) { glow(h, s * 3.6, 2, 4.6, 0.4, 1.7, 2, GOLD, 2.6); box(h, s * 3.7, 3.4, 4.6, 0.8, 1, 3, HIDE) }
    snout(h, jaw)
    for (const s of [1, -1]) { const k = max(0, sin(step + (s > 0 ? 0 : PI))) * stride, l = joint(m, s * 5.6, 18, -3, -cos(step + (s > 0 ? 0 : PI)) * 0.55 * stride); box(l, 0, -3, 0, 5, 11, 7, HIDE, 'scale'); const f = joint(l, 0, -8, -1, k * 1.3); box(f, 0, -4, 0, 3.6, 9, 4, HIDE, 'scale'); box(f, 0, -8.8, 2.4, 5.4, 2.4, 8, HIDE, 'scale'); for (const i of [-1, 0, 1]) box(f, i * 1.8, -9, 7, 1.1, 1.6, 2.2, CLAW); const a = joint(m, s * 5, 15, 8, -0.7 + sin(wag * 2) * 0.2); box(a, 0, -2.6, 0, 2.4, 6, 2.6, HIDE, 'scale'); box(a, 0, -6, 0.8, 2, 2, 2.6, CLAW) }
    let q = joint(m, 0, 19, -9, -0.36 - whip * 0.05, 0, 0, 1 + whip * 0.5); for (let i = 0; i < 7; i++) { const w = 8.4 - i * 1.1; box(q, 0, 0, -3, w, w, 7.4, HIDE, 'scale'); if (i < 5) box(q, 0, w / 2 + 1.2, -3, 1, 3.4 - i * 0.4, 4, SAIL[i % 2], 'hide'); q = joint(q, 0, 0, -6.4, 0.055, sin(wag - i * 0.7) * 0.24 * (1 - whip) - whip * 0.13) }
  }
  const candle = (m, x, z, h, w, t, i) => { if (h < 0.03) return; for (let k = 0; k < 3; k++) box(m, x, h * (k + 0.5) / 3, z, w * (1.22 - k * 0.11), h / 3 + 0.02, w * (1.22 - k * 0.11), WAX[(k + i) % 3]); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + i, l = 0.25 + (k * 7 + i * 3) % 5 * 0.09; box(m, x + cos(a) * w * 0.52, h - l * 0.5 * min(1, h), z + sin(a) * w * 0.52, w * 0.24, l * min(1, h), w * 0.24, WAX[(k + i + 1) % 3]) } box(m, x, h + 0.08, z, 0.07, 0.18, 0.07, WICK); const f = 1 + sin(t * 17 + i * 2) * 0.12; glow(m, x, h + 0.32 * f, z, w * 0.34, 0.36 * f, w * 0.34, [1, 0.5, 0.12], 2.4); glow(m, x, h + 0.27, z, w * 0.2, 0.22, w * 0.2, [1, 0.9, 0.5], 2.4) }

  // each: how long it lasts, what happens at which moment, and how it looks t seconds in
  const SHOWS = {
    /** A great white snake from one place to another. into: it creeps out of one mouth and into the other, so only what lies between is seen. */
    serpent: (x, y, z, X, Y, Z, secs, high, into) => {
      const way = slither([x, y, z], [X, Y, Z], high), d = hypot(X - x, Y - y, Z - z) || 1, n = into ? 30 : 32, step = 0.23 / d, fat = into ? 0.46 : 0.72, end = into ? secs : secs + 0.15
      return { long: end, at: [], draw(t) {
        const h = into ? t / secs * (1 + n * step) : flees(on(t, 0, secs)), root_ = k => way(k)
        for (let i = n; i >= 0; i--) {
          const k = h - i * step; if (k < 0 && into || k > 1 && into || k < -n * step) continue
          const p = root_(k), q = root_(k + step * 0.8), l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1, turn = atan2(q[0] - p[0], q[2] - p[2]), tip = -Math.asin(max(-1, min(1, (q[1] - p[1]) / l))), w = fat * (i < 3 ? 0.8 + i * 0.07 : 1 - 0.82 * ((i - 3) / n) ** 1.6), m = joint(root(p[0], p[1], p[2], turn), 0, 0, 0, tip)
          if (i) { box(m, 0, 0, 0, w, w * 0.86, 0.3, PALE_); box(m, 0, -w * 0.42, 0, w * 0.7, w * 0.1, 0.31, PARCH); if (i % 3 === 1) { box(m, 0, w * 0.44, 0, w * 0.62, w * 0.05, 0.24, VIOLET); for (const s of [1, -1]) box(m, s * w * 0.5, w * 0.1, 0, w * 0.03, w * 0.4, 0.16, VIOLET) } } else {   // the head: a broad skull, a jaw that gapes, eyes that glow
            const s = fat * 1.25, jaw = 0.35 + 0.25 * sin(t * 9), c = joint(m, 0, 0, 0.1, 0, sin(t * 5) * 0.12); box(c, 0, s * 0.16, s * 0.55, s * 1.12, s * 0.52, s * 1.3, PALE_); box(c, 0, s * 0.1, s * 1.32, s * 0.72, s * 0.36, s * 0.5, PALE_); box(c, 0, s * 0.44, s * 0.3, s * 0.5, s * 0.08, s * 0.9, VIOLET)
            for (const e of [1, -1]) { glow(c, e * s * 0.53, s * 0.24, s * 0.86, s * 0.1, s * 0.2, s * 0.3, GOLD, 3); box(c, e * s * 0.585, s * 0.24, s * 0.86, s * 0.03, s * 0.2, s * 0.07, DARK); box(c, e * s * 0.5, s * 0.4, s * 0.86, s * 0.18, s * 0.08, s * 0.5, MURREX); box(c, e * s * 0.26, -s * 0.16, s * 1.42, s * 0.09, s * 0.34, s * 0.09, TOOTH) }
            const j = joint(c, 0, -s * 0.06, s * 0.1, jaw); box(j, 0, -s * 0.1, s * 0.65, s * 0.86, s * 0.18, s * 1.25, PALE_); box(j, 0, s * 0.01, s * 0.65, s * 0.6, s * 0.05, s * 1.1, PINK); const lick = 0.5 + 0.5 * sin(t * 16); for (const e of [1, -1]) box(joint(j, 0, s * 0.05, s * 1.1, 0, e * 0.14), 0, 0, s * 0.35 * lick, s * 0.06, s * 0.05, s * 0.8 * lick, RED)
          }
        }
      } }
    },
    /** A coffin comes up out of the ground and opens towards `turn` (0: +z), stands, and sinks again. */
    coffin: (x, y, z, turn) => ({ long: 11, at: [[0, () => play('edo', x, y, z)], [1.72, () => play('lid', x + sin(turn) * 1.6, y, z + cos(turn) * 1.6)]], draw(t) {
      const out = soft(on(t, 0.05, 1.15)), sink = soft(on(t, 9.6, 10.9)), open = fall(on(t, 1.32, 1.72)), rattle = sin(t * 60) * 0.02 * (1 - on(t, 1, 1.4)) * on(t, 0, 0.2), m = joint(root(x + rattle, y - 3 + 3 * out - 3.1 * sink, z, turn), 0, 0, 0, 0, 0, rattle * 1.4)
      box(m, 0, 1.35, -0.5, 1.5, 2.7, 0.12, BOARD[2]); box(m, 0, 1.35, -0.42, 1.3, 2.5, 0.05, PITCH); for (const s of [1, -1]) { box(m, s * 0.72, 1.35, -0.05, 0.12, 2.7, 0.9, BOARD[0]); box(m, 0, s > 0 ? 2.68 : 0.05, -0.05, 1.56, 0.12, 0.96, BOARD[1]) }
      const l = joint(m, 0, 0.02, 0.46, open * PI / 2 * 0.985); for (let i = 0; i < 4; i++) box(l, -0.56 + i * 0.375, 1.36, 0, 0.365, 2.72, 0.11, BOARD[i % 3]); for (const h of [0.5, 2.2]) box(l, 0, h, 0.07, 1.5, 0.14, 0.05, BOARD[2])
      box(l, 0, 1.42, 0.075, 0.5, 1.15, 0.03, PARCH); for (const [a, b, w, h] of [[0, 1.75, 0.3, 0.07], [0, 1.52, 0.07, 0.4], [-0.09, 1.3, 0.07, 0.3], [0.1, 1.28, 0.07, 0.34], [0, 1.05, 0.26, 0.06]]) box(l, a, b, 0.095, w, h, 0.02, CINNABAR)
    } }),
    /** The ground above flies out, from the depth y up to top. */
    blowout: (x, y, z, top) => {
      const bits = Array.from({ length: few ? 40 : 110 }, (_, i) => { const a = i * 2.4, r = 1 + 4.5 * random(), up = top - y; return { x: x + cos(a) * r, y: y + up * (0.25 + 0.75 * random()), z: z + sin(a) * r, vx: cos(a) * (2 + random() * 7), vz: sin(a) * (2 + random() * 7), vy: 12 + random() * 17, late: random() * 0.22, s: 0.45 + random() * 0.75, spin: random() * 9 - 4.5, id: ['dirt', 'cobblestone', 'stone'][i % 3] } })
      return { long: 3.4, at: [], draw(t) { const m = root(0, 0, 0); for (const b of bits) { const q = t - b.late; if (q < 0) continue; const h = b.y + b.vy * q - 12 * q * q; if (h < y - 1) continue; block(m, b.id, b.x + b.vx * q, h, b.z + b.vz * q, b.s * (1 - on(t, 2.8, 3.4)), b.spin * q, b.spin * 0.7 * q) } } }
    },
    /** The flower fruit: arms bloom all around, and two as tall as a house come down on whoever stands at X, Y, Z. */
    arms: (x, y, z, r, X, Y, Z) => {
      const n = few ? 8 : 16, ring = Array.from({ length: n }, (_, i) => { const k = (0.5 + 0.5 * ((i * 0.618) % 1)) * r * 0.85, a = i * 2.4; return [x + cos(a) * k, z + sin(a) * k, a, k, random()] }), way = atan2(X - x, Z - z) + PI / 2
      return { long: 2.2, at: [[0, () => play('petals', x, y, z, r)], [0.3, () => play('petals', X, Y, Z, 4)], [0.98, () => play('stomp', X, Y, Z, 4.4)], [1.02, () => play('petals', X, Y, Z, 5)], [1.85, () => play('petals', X, Y + 1, Z, 5)]], draw(t) {
        for (const [a, b, turn, k, q] of ring) { const out = pop(on(t, k * 0.03, k * 0.03 + 0.28)) * (1 - on(t, 1.5 + q * 0.4, 1.75 + q * 0.4)); arm(root(a, y - 0.05, b, -turn + PI / 2 + sin(t * 3 + q * 9) * 0.5, 1.25 + q * 0.5), out, 0.5 + sin(t * 5 + q * 7) * 0.35, 0.5 + sin(t * 8 + q * 5) * 0.5) }
        const out = pop(on(t, 0.22, 0.6)) * (1 - on(t, 1.8, 2.05)), hit = fall(on(t, 0.72, 0.98)), back = sin(on(t, 0.5, 0.74) * PI) * 0.35, rest = sin(on(t, 0.98, 1.2) * PI) * 0.12
        for (const s of [1, -1]) arm(root(X + sin(way) * s * 4.1, Y - 0.1, Z + cos(way) * s * 4.1, way + (s > 0 ? PI : 0), 4), out, 0.15 - back + hit * 1.95 - rest, 0.15 + hit * 0.35, true)
      } }
    },
    /** Arms that grow around one foe and hold it. */
    grip: (x, y, z, half, tall, secs = 4) => ({ long: secs, at: [[0, () => play('petals', x, y, z, 1.2)]], draw(t) { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6, out = pop(on(t, i * 0.05, 0.3 + i * 0.05)) * (1 - on(t, secs - 0.3, secs)), hold = soft(on(t, 0.25, 0.5)); arm(root(x + sin(a) * (half + 0.45), y - 0.05, z + cos(a) * (half + 0.45), a + PI, max(0.8, tall * (0.42 + i % 2 * 0.16))), out, 0.1 + hold * (1.5 + sin(t * 9 + i) * 0.06), hold * 1.1, i % 2) } } }),
    /** The mole fruit: down at x, y, z, a ridge runs through the ground, and up at X, Y, Z comes the mole that we are, see body(). */
    burrow: (x, y, z, X, Y, Z) => {
      const d = hypot(X - x, Z - z) || 1, way = atan2(X - x, Z - z), n = Math.ceil(d / 0.55), hill = Array.from({ length: n * 2 }, (_, i) => { const k = Math.floor(i / 2) / n; return [x + (X - x) * k + cos(way) * (i % 2 ? 0.42 : -0.42) * (0.6 + random() * 0.8), z + (Z - z) * k - sin(way) * (i % 2 ? 0.42 : -0.42) * (0.6 + random() * 0.8), y + (Y - y) * k, k, random()] }), steps = [0.1, 0.3, 0.5, 0.7, 0.9]
      return { long: 2.3, by: { kind: 'mole', x: X, z: Z, late: 0.82 }, at: [[0.02, () => play('diggings', x, y, z, 1.6)], [0.16, () => play('diggings', x, y, z, 1.4)], ...steps.map(k => [0.3 + k * 0.5, () => play('diggings', x + (X - x) * k, y + (Y - y) * k, z + (Z - z) * k, 1)]), [0.84, () => play('stomp', X, Y, Z, 4.2)], [0.86, () => play('diggings', X, Y, Z, 3)], [1.95, () => play('diggings', X, Y, Z, 1.6)]], draw(t) {
        const m = root(0, 0, 0); for (const [a, b, h, k, q] of hill) { const s = 0.3 + k * 0.5, up = pop(on(t, s, s + 0.14)) * (1 - 0.45 * soft(on(t, s + 0.15, s + 0.5))) * (1 - on(t, 1.8, 2.25)); if (up > 0.01) block(m, q > 0.35 ? 'dirt' : 'cobblestone', a, h - 0.42 + up * 0.55, b, 0.62 + q * 0.3, q * 6, q - 0.5) }
      } }
    },
    /** The kilo fruit: ten thousand of them, out of the height h. */
    kilo: (X, Y, Z, h) => ({ long: 1.95, at: [[0.9, () => { play('stomp', X, Y, Z, 6.5); play('slam', X, Y, Z, 6, 3) }], [1.75, () => play('diggings', X, Y, Z, 2.4)]], draw(t) {
      const come = pop(on(t, 0.42, 0.64)) * (1 - soft(on(t, 1.65, 1.92))); if (come < 0.02) return; const m = root(X, Y + h * (1 - fall(on(t, 0.72, 0.9))) - 0.45 * on(t, 0.88, 0.9), Z, 0.35, come)
      for (const [w, y0, H] of [[3.6, 0, 1.1], [3.2, 1.1, 0.8], [2.7, 1.9, 0.5]]) box(m, 0, y0 + H / 2, 0, w, H, w, IRON); box(m, 0, 0.12, 0, 3.8, 0.24, 3.8, STEEL); for (const s of [1, -1]) box(m, s * 0.7, 2.75, 0, 0.34, 0.8, 0.42, STEEL); box(m, 0, 3.2, 0, 1.75, 0.36, 0.44, STEEL)
      for (let side = 0; side < 4; side++) { const f = joint(m, 0, 0.62, 0, 0, side * PI / 2); [...'10000'].forEach((c, i) => DIGIT[c].forEach((row, j) => [...row].forEach((v, k) => { if (+v) glow(f, (i - 2) * 0.62 + (k - 1) * 0.15, (2 - j) * 0.15, 1.82, 0.15, 0.15, 0.06, GOLD, 1.3) }))) }
    } }),
    /** Somebody becomes an animal, or themselves again. */
    change: (x, y, z, big) => ({ long: 0.5, at: [[0, () => { play('beast', x, y, z, big ? 3 : 1); play('diggings', x, y, z, big ? 3.4 : 1.8) }]], draw() {} }),
    /** The end of a charge: jaws close, or a foot comes down. */
    pounce: (x, y, z, dx, dz, big) => ({ long: 0.6, at: [[0, () => { play('stomp', x + dx * 1.5, y, z + dz * 1.5, big ? 6 : 3.6); play('bite', x + dx * 2.4, y + 1.4, z + dz * 2.4); play('roar', x + dx * 2, y + (big ? 2.6 : 1.8), z + dz * 2, dx, dz); if (big) play('sweep', x, y, z, 5.5) }]], draw() {} }),
    /** The wax fruit: it pours out of the hand and runs over the place; candles stand around it. */
    waxpour: (x, y, z, X, Y, Z, r) => {
      const n = few ? 18 : 40, ring = 5; return { long: 4.4, at: [[0.36, () => play('waxwork', X, Y, Z, r)]], draw(t) {
        const m = root(0, 0, 0); for (let i = 0; i < n; i++) { const k = on(t, i / n * 0.3, i / n * 0.3 + 0.32); if (k <= 0 || k >= 1) continue; const s = (0.16 + 0.34 * sin(k * PI) + (i % 3) * 0.07) * min(1, 0.25 + k * 1.6), w = sin(i * 2.1) * 0.35 * k; box(m, x + (X - x) * k + w, y + (Y - y) * k + sin(k * PI) * 1.7 + cos(i * 1.7) * 0.2, z + (Z - z) * k + cos(i * 2.9) * 0.35 * k, s, s, s * 1.5, WAX[i % 3], 'blank', i, i * 2) }
        const pool = pop(on(t, 0.34, 0.6)) * (1 - soft(on(t, 3.9, 4.35))); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = Math.sqrt(i / 9) * r * 0.8 * pool, s = (1.9 - i * 0.07) * pool; box(m, X + cos(a) * k, Y + 0.05 + i % 3 * 0.012, Z + sin(a) * k, s, 0.12, s, WAX[i % 3], 'blank', 0, a) }
        for (let i = 0; i < ring; i++) { const a = i / ring * 2 * PI + 0.4, up = pop(on(t, 0.5 + i * 0.06, 0.85 + i * 0.06)), melt = soft(on(t, 3.4, 4.3)); candle(root(X, Y, Z), cos(a) * r, sin(a) * r, (1.5 + (i * 3 % 5) * 0.32) * up * (1 - melt), 0.62 * (1 + melt * 0.7), t, i) }
      } }
    },
    /** One foe that stands in wax up to its chest, a candle on it, until the wax breaks. */
    waxed: (x, y, z, half, tall, secs) => {
      const n = Math.ceil(tall * 0.72 / 0.26), rows = Array.from({ length: n }, (_, i) => [0.3 * (1 - i / n) + random() * 0.14, random() * 0.5, random()]); return { long: secs + 0.5, at: [[secs - 0.02, () => play('waxbreak', x, y + tall * 0.4, z, half + 0.4)]], draw(t) {
        const m = root(x, y, z), end = on(t, secs, secs + 0.5); rows.forEach(([w, turn, q], i) => { const s = pop(on(t, i * 0.045, i * 0.045 + 0.16)) * (1 - end); if (s < 0.02) return; const l = (half * 2 + 0.22 + w) * s; box(m, (q - 0.5) * end * 3, (i + 0.5) * 0.26 * (1 - end * end), (turn - 0.25) * end * 5, l, 0.29, l, WAX[i % 3], 'blank', end * q * 3, turn * 0.3 + end * 2) })
        for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.3, l = (0.25 + (i * 5 % 4) * 0.13) * on(t, 0.3, 0.9) * (1 - end); box(m, cos(a) * (half + 0.2), n * 0.26 - l / 2, sin(a) * (half + 0.2), 0.16, l, 0.16, WAX[(i + 1) % 3]) }
        for (const s of [1, -1]) candle(joint(m, 0, n * 0.26, 0, 0, 0.5), s * (half + 0.05), 0, 0.42 * pop(on(t, 0.45, 0.7)) * (1 - end), 0.2, t, s + 2)
      } }
    },
  }
  // ---- what the true fruits can do besides
  const FIRE = [hue('#fff2a0'), hue('#ffb02e'), hue('#ff6a1a'), hue('#c22a0c')], ICE = [hue('#dff6ff'), hue('#a9e2fb'), hue('#7cc6ee')], THORN = [hue('#7a2f44'), hue('#a3475c'), hue('#d98a92')]
  Object.assign(SHOWS, {
    firetower: (x, y, z) => ({ long: 1.9, at: [[0, () => play('stomp', x, y, z, 2.6)], [0.3, () => play('blast', x, y + 0.6, z, 3, 1)], [0.95, () => play('blast', x, y + 2.5, z, 3.4, 1)]], draw(t) {
      const up = pop(on(t, 0.2, 0.5)) * (1 - soft(on(t, 1.5, 1.9))), n = few ? 40 : 90, m = root(x, y, z); if (up > 0.02) for (let i = 0; i < n; i++) { const q = (i * 0.618 + t * 1.5) % 1, a = i * 2.4 + t * 8 + q * 5, w = (1.9 - q * 0.9 + sin(q * 9 - t * 12) * 0.25) * up, s = (0.95 - q * 0.65) * up; const f = joint(m, cos(a) * w, q * 10 * up, sin(a) * w, a, a * 1.3); glow(f, 0, 0, 0, s, s, s, FIRE[min(3, Math.floor(q * 3 + i % 2))], 1.5) }
    } }),
    /** Three lions of ink that jump off the paper and run ahead, and come apart in blots. */
    inklions: (x, y, z, dx, dz, far) => { const way = atan2(dx, dz), side = [dz, -dx]; return { long: 1.35, at: [[0, () => play('burst', x + dx, y + 1, z + dz, 8, 1.2)], ...[0.35, 0.65, 0.95].map(s => [s, () => play('burst', x + dx * far * (s - 0.1), y + 0.6, z + dz * far * (s - 0.1), 8, 0.9)])], draw(t) {
      box(joint(root(x + dx * 0.9, y + 0.9, z + dz * 0.9, way), 0, 0, 0, -0.35), 0, 0, 0, 1.1 * pop(on(t, 0, 0.12)) * (1 - on(t, 0.7, 0.9)), 0.05, 0.6, PARCH)   // the scroll they come from
      for (let n = 0; n < 3; n++) {
        const s = t - n * 0.07, out = pop(on(s, 0.02, 0.2)) * (1 - on(s, 0.95, 1.12)), k = 1 + on(s, 0.05, 1) * (far - 1), wide = (n - 1) * 1.9 * soft(on(s, 0, 0.3)), run = s * 19; if (out < 0.02) continue
        const m = joint(root(x + dx * k + side[0] * wide, y + 0.95 + abs(sin(run * 0.5)) * 0.3, z + dz * k + side[1] * wide, way), 0, 0, 0, sin(run * 0.5 + 0.6) * 0.16, 0, 0, out * 1.15)
        box(m, 0, 0, -0.1, 0.62, 0.66, 1.5, BLOT[0]); box(m, 0, 0.02, 0.62, 0.8, 0.86, 0.7, BLOT[1]); for (const q of [1, -1]) { box(m, q * 0.33, 0.1, -0.2, 0.03, 0.12, 1.1, PARCH); box(m, q * 0.42, 0.12, 0.62, 0.03, 0.4, 0.1, PARCH) }
        const h = joint(m, 0, 0.32, 1.15, 0.1 + sin(run * 0.5) * 0.1); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; box(joint(h, cos(a) * 0.4, sin(a) * 0.4, -0.2, 0, 0, a - PI / 2), 0, 0.16, 0, 0.3, 0.5, 0.3, BLOT[i % 2], 'plume', -0.4) }
        box(h, 0, 0, 0, 0.62, 0.56, 0.5, BLOT[1]); box(h, 0, -0.1, 0.34, 0.36, 0.28, 0.32, BLOT[0]); box(joint(h, 0, -0.24, 0.16, 0.5), 0, -0.04, 0.14, 0.32, 0.1, 0.34, BLOT[0]); for (const q of [1, -1]) { box(h, q * 0.17, 0.08, 0.26, 0.14, 0.09, 0.03, PARCH); box(h, q * 0.1, -0.26, 0.46, 0.05, 0.12, 0.05, PARCH) }
        for (const [a, b, ph] of [[1, 0.6, 0], [-1, 0.6, 0.5], [1, -0.65, PI], [-1, -0.65, PI + 0.5]]) { const l = joint(m, a * 0.24, -0.2, b, sin(run + ph) * 0.95); box(l, 0, -0.3, 0, 0.2, 0.62, 0.24, BLOT[0]); box(l, 0, -0.62, 0.06, 0.24, 0.12, 0.34, BLOT[1]) }
        let q = joint(m, 0, 0.2, -0.85, -0.5); for (let i = 0; i < 4; i++) { box(q, 0, 0, -0.16, 0.1, 0.1, 0.36, BLOT[1]); q = joint(q, 0, 0, -0.32, sin(run * 0.5 - i) * 0.3) } box(q, 0, 0, -0.08, 0.24, 0.24, 0.28, BLOT[0], 'plume')
      }
    } } },
    /** A bird of ink, large enough to ride on, that shoots ahead and bursts over whom it finds. */
    inkbird: (x, y, z, dx, dz, far) => { const way = atan2(dx, dz); return { long: 1.1, at: [[0, () => play('burst', x + dx, y + 1, z + dz, 8, 1.4)], [0.4, () => play('burst', x + dx * far * 0.5, y + 1.2, z + dz * far * 0.5, 8, 1.4)], [0.78, () => { play('burst', x + dx * far, y + 1, z + dz * far, 8, 3); play('slam', x + dx * far, y, z + dz * far, 4, 8) }]], draw(t) {
      const out = pop(on(t, 0, 0.18)) * (1 - on(t, 0.78, 0.88)), k = 1.5 + on(t, 0.1, 0.78) * (far - 1.5); if (out < 0.02) return; const m = joint(root(x + dx * k, y + 1.5 + sin(t * 9) * 0.2, z + dz * k, way), 0, 0, 0, 0, 0, 0, out * 1.4), flap = sin(t * 20)
      box(m, 0, 0, 0, 0.7, 0.66, 1.8, BLOT[0]); box(m, 0, -0.2, 0.2, 0.5, 0.4, 1.3, PARCH); const h = joint(m, 0, 0.3, 1.15, 0.1); box(h, 0, 0, 0, 0.5, 0.5, 0.62, BLOT[1]); box(h, 0, -0.06, 0.5, 0.18, 0.2, 0.5, PARCH); box(h, 0, -0.18, 0.72, 0.12, 0.16, 0.12, BLOT[0]); for (const s of [1, -1]) box(h, s * 0.26, 0.08, 0.1, 0.03, 0.12, 0.14, PARCH); for (let i = 0; i < 3; i++) box(h, 0, 0.3 + i * 0.06, -0.12 - i * 0.2, 0.1, 0.36, 0.16, BLOT[0], 'plume', -0.7)
      for (const s of [1, -1]) { const a = joint(m, s * 0.3, 0.2, 0.2, 0, 0, s * (0.15 + flap * 0.55)); for (let i = 0; i < 5; i++) { box(a, s * 0.95, 0, 0.36 - i * 0.34, 1.9, 0.1, 0.36, BLOT[i % 2]); box(a, s * 0.95, 0.06, 0.2 - i * 0.34, 1.7, 0.02, 0.05, PARCH) } const b = joint(a, s * 1.9, 0, 0, 0, 0, s * flap * 0.5); for (let i = 0; i < 5; i++) box(b, s * (0.85 - i * 0.12), 0, 0.3 - i * 0.34, 1.7 - i * 0.24, 0.08, 0.3, BLOT[(i + 1) % 2]) }
      for (const s of [-1, 0, 1]) box(joint(m, s * 0.16, 0.05, -0.9, 0.1, -s * 0.25), 0, 0, -0.45, 0.26, 0.08, 1, BLOT[abs(s)], 'plume')
    } } },
    icebird: (x, y, z, dx, dz, far) => { const way = atan2(dx, dz); return { long: 1.1, at: [[0, () => play('freeze', x + dx, y, z + dz, 1.6)], [0.4, () => play('freeze', x + dx * far * 0.5, y, z + dz * far * 0.5, 2.4)], [0.76, () => play('icefield', x + dx * far, y, z + dz * far, 3.5)]], draw(t) {
      const out = pop(on(t, 0, 0.18)) * (1 - on(t, 0.76, 0.86)), k = 1.5 + on(t, 0.1, 0.78) * (far - 1.5); if (out < 0.02) return; const m = joint(root(x + dx * k, y + 1.3 + sin(t * 9) * 0.15, z + dz * k, way), 0, 0, 0, 0, 0, 0, out * 1.25), flap = sin(t * 24)
      box(m, 0, 0, 0, 0.8, 0.75, 1.9, ICE[1]); box(m, 0, 0.1, 0.2, 0.6, 0.8, 1.3, ICE[0]); const n = joint(m, 0, 0.25, 0.9, -0.5); box(n, 0, 0, 0.4, 0.45, 0.45, 0.9, ICE[1]); const h = joint(n, 0, 0.05, 0.95, 0.5); box(h, 0, 0, 0, 0.55, 0.55, 0.6, ICE[0]); box(h, 0, -0.06, 0.55, 0.22, 0.22, 0.6, ICE[2]); for (const s of [1, -1]) glow(h, s * 0.28, 0.1, 0.1, 0.06, 0.14, 0.14, ICE[2], 2.4); for (let i = 0; i < 3; i++) box(h, 0, 0.4 + i * 0.08, -0.1 - i * 0.22, 0.1, 0.4, 0.16, ICE[2], 'blank', -0.6)
      for (const s of [1, -1]) { const a = joint(m, s * 0.35, 0.25, 0.2, 0, 0, s * (0.15 + flap * 0.55)); for (let i = 0; i < 4; i++) box(a, s * 0.9, 0, 0.3 - i * 0.36, 1.8, 0.12, 0.38, ICE[i % 3]); const b = joint(a, s * 1.8, 0, 0, 0, 0, s * flap * 0.5); for (let i = 0; i < 4; i++) box(b, s * (0.75 - i * 0.08), 0, 0.2 - i * 0.36, 1.5 - i * 0.16, 0.09, 0.34, ICE[(i + 1) % 3]) }
      for (const s of [-1, 0, 1]) box(joint(m, s * 0.2, 0.1, -0.9, -0.15, s * 0.3), 0, 0, -0.9, 0.24, 0.08, 1.9, ICE[s + 1])
    } } },
    lionroar: (x, y, z, dx, dz) => ({ long: 1.3, at: [[0, () => play('change', x, y, z, 0)], ...[0.34, 0.46, 0.58, 0.7, 0.82].map((s, i) => [s, () => { play('roar', x + dx * (2 + i * 2), y + 1.7, z + dz * (2 + i * 2), dx, dz); play('diggings', x + dx * (3 + i * 2), y, z + dz * (3 + i * 2), 1.6) }]), [0.4, () => play('stomp', x + dx * 3, y, z + dz * 3, 4)]], draw() {} }),
    tailsweep: (x, y, z) => ({ long: 1.15, by: { kind: 'spino', does: 'tail', x, z }, at: [[0.02, () => play('diggings', x, y, z, 1.6)], [0.42, () => { play('sweep', x, y, z, 7); play('stomp', x, y, z, 5) }]], draw() {} }),   // it turns on the spot, with its own tail: see body()
    bladering: (x, y, z) => ({ long: 2.5, at: [[0, () => play('sweep', x, y, z, 4)], [0.8, () => play('sweep', x, y, z, 4.4)], [1.45, () => play('sweep', x, y, z, 4.4)], [2.1, () => play('sweep', x, y, z, 4.8)]], draw(t) {
      const out = pop(on(t, 0, 0.3)) * (1 - soft(on(t, 2.25, 2.5))); if (out < 0.02) return; for (const [n, r, h, v] of [[8, 3.5, 1, 6.5], [5, 2.3, 1.9, -8]]) for (let i = 0; i < n; i++) { const m = joint(root(x, y + h + sin(t * 5 + i * 1.6) * 0.18, z, t * v + i / n * 2 * PI), 0, 0, r * out, 0, v > 0 ? PI / 2 - 0.25 : 0.25 - PI / 2, 0, out); box(m, 0, 0, 0.7, 0.09, 0.34, 1.9, IRON); box(m, 0, -0.13, 0.75, 0.05, 0.1, 1.8, TOOTH); box(m, 0, 0, 1.76, 0.07, 0.2, 0.3, TOOTH); box(m, 0, 0, -0.3, 0.2, 0.62, 0.14, GOLD); box(m, 0, 0, -0.62, 0.12, 0.13, 0.55, DARK) }
    } }),
    thornrow: (x, y, z, dx, dz, far) => { const n = few ? 16 : 34, all = Array.from({ length: n }, (_, i) => { const k = (i + 1) / n, s = (i % 3 - 1) * (0.5 + random() * 0.7); return [x + dx * k * far + dz * s, z + dz * k * far - dx * s, k, 1.1 + random() * 1.5, (random() - 0.5) * 0.5, random() * 6] }); return { long: 2.4, at: [0.15, 0.4, 0.65, 0.9].map(k => [k * 0.53, () => play('diggings', x + dx * far * k, y, z + dz * far * k, 1.6)]), draw(t) {
      for (const [a, b, k, h, tilt, turn] of all) { const up = pop(on(t, k * 0.53, k * 0.53 + 0.13)) * (1 - soft(on(t, 1.6 + k * 0.4, 2 + k * 0.4))); if (up < 0.02) continue; const m = joint(root(a, y - 0.1, b, turn), 0, 0, 0, tilt, 0, tilt * 0.7); for (let i = 0; i < 5; i++) box(m, 0, (i + 0.5) / 5 * h * up, 0, 0.62 * (1 - i * 0.19), h * up / 5 + 0.03, 0.62 * (1 - i * 0.19), THORN[i > 3 ? 2 : i % 2]) }
    } } },
    waxfist: (x, y, z, dx, dz) => ({ long: 1.35, at: [[0.4, () => { play('waxwork', x + dx * 7.5, y + 0.6, z + dz * 7.5, 3.4); play('stomp', x + dx * 7.5, y, z + dz * 7.5, 3.4) }], [1.05, () => play('waxbreak', x + dx * 5, y + 1, z + dz * 5, 2.4)]], draw(t) {
      const far = 1 + soft(on(t, 0.04, 0.2)) * -0.7 + fall(on(t, 0.2, 0.4)) * 6.2, end = 1 - soft(on(t, 1, 1.3)), s = pop(on(t, 0, 0.2)) * end; if (s < 0.02) return; const m = joint(root(x, y, z, atan2(dx, dz)), -0.9, 1.05, 0.6, -0.02)
      for (let i = 0; i < 6; i++) box(m, 0, sin(i * 2) * 0.04, far * (i + 0.5) / 6, (0.8 + i * 0.09) * s, (0.8 + i * 0.09) * s, far / 6 + 0.04, WAX[i % 3]); const f = joint(m, 0, 0, far, 0, 0, 0, s); box(f, 0, 0, 0.7, 1.9, 1.7, 1.4, WAX[0]); for (let i = 0; i < 4; i++) { box(f, -0.72 + i * 0.48, 0.3, 1.5, 0.44, 0.9, 0.5, WAX[1 + i % 2]); box(f, -0.72 + i * 0.48, -0.35, 1.42, 0.42, 0.5, 0.5, WAX[0]) } box(f, 0.55, -0.45, 1.75, 1.1, 0.42, 0.4, WAX[2]); for (let i = 0; i < 6; i++) box(m, sin(i * 5) * 0.3, -0.55 - 0.2 * on(t, 0.4, 1), far * (i + 0.5) / 6, 0.14 * s, 0.5 * s, 0.14 * s, WAX[i % 3])
    } }),
    feather: (x, y, z) => ({ long: 1.8, at: [[0, () => play('whirl', x, y, z, 7, 1.4)], [0.3, () => play('whirl', x, y + 1, z, 7, 1)]], draw(t) {
      const n = few ? 14 : 30; for (let i = 0; i < n; i++) { const k = on(t, i / n * 0.6, 1 + i / n * 0.8); if (k <= 0 || k >= 1) continue; const a = i * 2.4 + t * 3, w = 1 + (i % 5) * 0.35, m = joint(root(x + cos(a) * w, y + 0.1 + k * (2.4 + i % 4), z + sin(a) * w, a), 0, 0, 0, sin(t * 6 + i) * 0.7, 0, cos(t * 5 + i) * 0.6, sin(k * PI) * 0.9); box(m, 0, 0, 0, 0.17, 0.03, 0.55, TOOTH); box(m, 0, 0.01, -0.08, 0.03, 0.04, 0.75, GOLD) }
    } }),
    moleclaws: (x, y, z, dx, dz) => { const way = atan2(dx, dz); return { long: 1.15, by: { kind: 'mole', does: 'claws', x, z }, at: [[0, () => play('diggings', x + dx * 2, y, z + dz * 2, 2)], [0.34, () => { for (const s of [1, -1]) play('slash', x + dx * 3, y + 1.3, z + dz * 3, way + PI + s * 0.4, 4, 3); play('diggings', x + dx * 4.5, y, z + dz * 4.5, 3); play('stomp', x + dx * 4.5, y, z + dz * 4.5, 4) }]], draw() {} } },
    slap: (x, y, z, dx, dz) => { const way = atan2(dx, dz); return { long: 1.15, at: [[0, () => play('petals', x + dx, y, z + dz, 3)], [0.5, () => { play('petals', x + dx * 5, y + 0.6, z + dz * 5, 5); play('sweep', x + dx * 4, y, z + dz * 4, 4) }]], draw(t) {
      const out = pop(on(t, 0, 0.24)) * (1 - soft(on(t, 0.88, 1.12))), k = soft(on(t, 0.28, 0.66)); arm(joint(joint(root(x, y + 0.7, z, way), 0, 0, 0, 0, -1.8 + k * 3.5), 0, 0, 2.6, 1.42, PI / 2, 0, 3.8), out, 0.05, 0.12)
    } } },
  })
  // ---- what the three on Onigashima leave
  // King is night blue with lilac wings, a spiked mask and studs, his back on fire; Queen is orange, half of him machine, a braid of yellow beads on his head
  const NIGHT = [hue('#2b2547'), hue('#3a3262'), hue('#1c1830')], LILAC = [hue('#a698cf'), hue('#8d7fbd'), hue('#b9add9')], STUD = hue('#c9c6d6'), FLEECE = hue('#efeaf4'), AZURE = [0.25, 0.75, 1], ORANGE = [hue('#e58a1c'), hue('#d67a14')], CREASE = hue('#7a3c0c'), AMBER = hue('#f2b04a'), BEAD = hue('#f6d83c'), INK = hue('#15131a')
  const SCALE = [hue('#3f7ac8'), hue('#4684d2')], RIDGE = hue('#26222e'), BONE = hue('#f0e6cc'), CLOUD = [hue('#5a5470'), hue('#6e6888'), hue('#484260')], SOUL = [hue('#ffd4ea'), hue('#fff2b8')]
  const BURN = i => FIRE[i % 4], flames = (m, n, w, t, s) => { for (let i = 0; i < n; i++) { const q = (i * 0.618 + t * 2.4) % 1; glow(m, sin(i * 5.1) * w, sin(i * 3.7 + t * 9) * 0.12 + q * 0.3, -q * s, (1 - q) * 0.42, (1 - q) * 0.42, (1 - q) * 0.6, BURN(Math.floor(q * 4)), 1.5) } }
  /** Two eyes and a grin, so that a sun and a cloud are somebody. */
  const grin = (m, w, z, c, t) => { for (const s of [1, -1]) { box(m, s * w * 0.42, w * 0.22, z, w * 0.3, w * 0.36, 0.06, TOOTH); box(m, s * w * 0.38, w * 0.18, z + 0.03, w * 0.12, w * 0.2, 0.06, DARK); box(m, s * w * 0.42, w * 0.46, z + 0.03, w * 0.42, w * 0.1, 0.08, c, 'blank', 0, 0, s * 0.35) } const open = 0.3 + 0.25 * abs(sin(t * 11)); box(m, 0, -w * 0.32, z, w * 0.9, w * open, 0.06, DARK); for (let i = -1; i < 2; i++) box(m, i * w * 0.26, -w * 0.32 + w * open * 0.36, z + 0.03, w * 0.18, w * 0.14, 0.05, TOOTH) }
  /** The neck of the brachiosaur from its shoulders to its head, along +y, then forward: steel shows where it is pushed out. Returns where its mouth is. */
  function neck(m, out, lean, bend, jaw, n = 8) {
    m = joint(m, 0, 0, 0, lean); box(m, 0, -0.2, 0, 2.1, 1.5, 2, ORANGE[0], 'hide')
    for (let i = 0; i < n; i++) {
      const w = 1.6 - i * 0.09, metal = i === 3; box(m, 0, 0.5, 0, metal ? w * 0.72 : w, 1.06, metal ? w * 0.72 : w, metal ? STEEL : ORANGE[i % 2], metal ? 'blank' : 'hide')
      if (metal) { for (const h of [0.16, 0.5, 0.84]) box(m, 0, h, 0, w * 0.84, 0.16, w * 0.84, STUD); for (const h of [-0.02, 1.02]) box(m, 0, h, 0, w * 1.06, 0.14, w * 1.06, INK) }
      else { box(m, 0, 0.5, w * 0.42, w * 0.7, 1.04, w * 0.3, AMBER, 'hide'); for (const s of [1, -1]) { box(m, s * w * 0.42, 0.3, 0, w * 0.2, 0.07, w * 0.9, CREASE); box(m, s * w * 0.42, 0.74, -w * 0.1, w * 0.2, 0.07, w * 0.6, CREASE) } }
      if (i > 1) { box(m, 0, 0.28, -w * 0.5 - 0.16, 0.4, 0.42, 0.4, BEAD); box(m, 0, 0.62, -w * 0.5 - 0.14, 0.18, 0.2, 0.18, STEEL) }   // his braid
      m = joint(m, 0, out, 0, bend / n)
    }
    m = joint(m, 0, 0.1, 0, 0.35 - bend * 0.2); box(m, 0, 0.35, 0.05, 1.4, 1.15, 1.35, ORANGE[0], 'hide'); box(m, 0, 0.42, 1, 1.05, 0.5, 0.9, ORANGE[1], 'hide'); box(m, 0, 0.36, 1.75, 1.45, 0.42, 0.95, ORANGE[0], 'hide')   // the bill of a duck
    box(m, 0, 1.02, -0.5, 0.5, 0.5, 0.5, BEAD); for (const s of [1, -1]) {
      box(m, 0, 0.95, 0.35, 0.16, 0.06, 1.1, INK, 'blank', 0, s * 0.75); box(m, s * 0.72, 0.52, 0.42, 0.06, 0.24, 0.4, TOOTH); box(m, s * 0.76, 0.5, 0.52, 0.05, 0.14, 0.14, INK); box(m, s * 0.7, 0.72, 0.45, 0.16, 0.13, 0.66, INK, 'blank', 0.35); box(m, s * 0.24, 0.6, 2.05, 0.14, 0.06, 0.14, INK)
      for (let i = 0; i < 6; i++) box(m, s * (i < 2 ? 0.5 : 0.66), 0.1, 0.75 + i * 0.27, 0.12, 0.24, 0.16, TOOTH); const b = joint(m, s * 0.66, 0.2, 1.9, 0, 0, s * 0.5); box(b, s * 0.35, 0, 0, 0.7, 0.14, 0.14, BEAD); box(b, s * 0.72, 0.2, 0, 0.14, 0.5, 0.14, BEAD)   // teeth, and his moustache
    }
    for (const i of [-1, 0, 1]) box(m, i * 0.36, 0.1, 2.16, 0.2, 0.24, 0.12, TOOTH)
    const j = joint(m, 0, 0, 0.35, jaw * 0.7); box(j, 0, -0.14, 0.85, 1.15, 0.28, 1.7, AMBER, 'hide'); box(j, 0, 0.02, 0.85, 0.85, 0.05, 1.5, RED); for (const s of [1, -1]) for (let i = 0; i < 5; i++) box(j, s * 0.5, 0.08, 0.5 + i * 0.27, 0.1, 0.2, 0.14, TOOTH); return m
  }
  Object.assign(SHOWS, {
    // The beasts of the three and of the mole: we are them, see body() below. Here is only what their blows do to the place. by: whose blow it is
    pteradive: (x, y, z, dx, dz) => ({ long: 1.1, by: { kind: 'ptera', does: 'dive', x, z }, at: [0.22, 0.42, 0.62, 0.84].map((s, i) => [s, () => { play('blast', x + dx * 12.5 * s, y + 0.5, z + dz * 12.5 * s, 2.3, 1); if (i === 3) play('sweep', x + dx * 11, y, z + dz * 11, 5) }]), draw() {} }),
    firewings: (x, y, z) => ({ long: 1.5, by: { kind: 'ptera', does: 'beat', x, z }, at: [[0, () => play('sweep', x, y, z, 4)], [0.45, () => { play('slam', x, y, z, 7, 1); play('sweep', x, y, z, 7) }], ...[0, 1, 2, 3, 4, 5].map(i => [0.45 + (i % 3) * 0.06, () => play('blast', x + cos(i * PI / 3) * 5, y + 0.6, z + sin(i * PI / 3) * 5, 2.2, 1)])], draw() {} }),
    neckslam: (x, y, z, dx, dz) => { const X = x + dx * 7, Z = z + dz * 7; return { long: 1.5, by: { kind: 'brachio', does: 'slam', x, z }, at: [[0.62, () => { play('stomp', X, y, Z, 6.5); play('slam', X, y, Z, 5, 3) }], [0.68, () => play('diggings', X + dx, y, Z + dz, 3.4)]], draw() {} } },
    dinobeam: (x, y, z, X, Y, Z) => { const way = atan2(X - x, Z - z), by = { kind: 'brachio', does: 'beam', x, z, mouth: [x + sin(way) * 3, y + 5, z + cos(way) * 3] }; return { long: 1.55, by, at: [[0.32, () => play('beam', ...by.mouth, X, Y, Z, 1, 0.8)], [0.7, () => play('blast', X, Y, Z, 2.8, 1)]], draw() {} } },
    dragonfire: (x, y, z) => ({ long: 1.2, by: { kind: 'dragon', does: 'breath', x, z }, at: [], draw() {} }),
    dragonrise: (x, y, z) => ({ long: 2.2, by: { kind: 'dragon', does: 'rise', x, z }, at: [[0.05, () => play('diggings', x, y, z, 3.2)], [1, () => { play('slam', x, y, z, 8, 10); play('sweep', x, y, z, 8) }]], draw() {} }),
    /** Prometheus the sun and Zeus the cloud: they rise beside us, the one falls, the other strikes. */
    homies: (x, y, z, X, Y, Z, dx, dz) => { const way = atan2(dx, dz); return { long: 2.05, at: [[0.75, () => { play('blast', X, Y + 0.8, Z, 4, 1); play('stomp', X, Y, Z, 4) }], ...[1.4, 1.52, 1.64].map((s, i) => [s, () => play('strike', X + (i - 1) * 1.3, Y, Z + (i % 2) * 1.2, 4, 2.4)])], draw(t) {
      const born = pop(on(t, 0, 0.24)), fly = fall(on(t, 0.36, 0.75)), sun = born * (1 - on(t, 0.74, 0.8)); if (sun > 0.02) {
        const a = x + dz * 2 + dx * 0.6, b = z - dx * 2 + dz * 0.6, m = joint(root(a + (X - a) * fly, y + 3.2 + sin(fly * PI) * 3 + (Y + 0.8 - y - 3.2) * fly, b + (Z - b) * fly, way + PI * (1 - soft(on(t, 0.3, 0.42)))), 0, 0, 0, 0, 0, fly * 5, sun * (1 + fly * 0.5))
        glow(m, 0, 0, 0, 1.5, 1.5, 1.3, FIRE[1], 1.25); glow(m, 0, 0, 0, 1.15, 1.8, 1, FIRE[1], 1.25); glow(m, 0, 0, 0, 1.8, 1.15, 1, FIRE[1], 1.25); grin(m, 0.95, 0.68, FIRE[3], t); for (let i = 0; i < 12; i++) { const h = joint(m, 0, 0, -0.1, 0, 0, i / 12 * 2 * PI + t * 1.5), l = 0.55 + 0.25 * sin(t * 15 + i * 2); glow(h, 0, 0.95 + l / 2, 0, 0.34, l, 0.4, FIRE[2], 1.35); glow(h, 0, 1 + l, 0, 0.18, l * 0.7, 0.24, FIRE[3], 1.4) }
      }
      const cloud = born * (1 - soft(on(t, 1.75, 2.02))), go = soft(on(t, 0.6, 1.2)); if (cloud < 0.02) return
      const a = x - dz * 2 + dx * 0.6, b = z + dx * 2 + dz * 0.6, m = joint(root(a + (X - a) * go, y + 3.2 + (Y + 6 - y - 3.2) * go + sin(t * 4) * 0.1, b + (Z - b) * go, way + PI), 0, 0, 0, go * 0.35, 0, 0, cloud * (1 + go * 0.8)), zap = t > 1.38 && t < 1.7 && t * 20 % 2 < 1
      for (const [i, [u, v, w, s]] of [[0, 0, 0, 1.7], [-1.05, -0.12, -0.05, 1.2], [1.05, -0.1, -0.05, 1.25], [-0.5, 0.6, -0.1, 1.15], [0.55, 0.65, -0.15, 1.05], [0, -0.2, -0.7, 1.4]].entries()) (zap ? glow : box)(m, u, v, w, s, s * 0.85, s * 0.9, zap ? SOUL[1] : CLOUD[i % 3], zap ? 1.4 : 'blank'); grin(m, 1, 0.8, CLOUD[2], t)
    } } },
    /** Their souls leave them and come to us. spots: where each stands. */
    souls: (x, y, z, ...spots) => ({ long: 1.35, at: [[0, () => play('whirl', x, y, z, 9, 1.2)], ...spots.length ? [[0.3, () => { for (let i = 0; i < spots.length; i += 3) play('burst', spots[i], spots[i + 1], spots[i + 2], 9, 1) }], [1.1, () => play('burst', x, y + 1, z, 9, 2)]] : []], draw(t) {
      for (let i = 0; i < spots.length; i += 3) {
        const [a, b, c] = spots.slice(i), k = soft(on(t, 0.45 + i * 0.01, 1.05 + i * 0.01)), s = pop(on(t, 0.22, 0.42)) * (1 - on(t, 1.05 + i * 0.01, 1.2 + i * 0.01)); if (s < 0.02) continue
        const m = joint(root(a + (x - a) * k + sin(t * 9 + i) * 0.25 * (1 - k), b + 1.2 * on(t, 0.22, 0.45) + (y + 1.1 - b - 1.2) * k + sin(k * PI) * 1.2, c + (z - c) * k, atan2(x - a, z - c)), 0, 0, 0, 0.3 * k, 0, sin(t * 12 + i) * 0.15, s * (1 - k * 0.45)), C = SOUL[i / 3 % 2]
        glow(m, 0, 0.2, 0, 0.7, 0.66, 0.6, C, 1.15); for (let j = 0; j < 4; j++) glow(m, sin(t * 10 - j) * 0.08, -0.05 - j * 0.12, -0.24 - j * 0.24, 0.56 - j * 0.12, 0.46 - j * 0.1, 0.3, C, 1.15 - j * 0.12); for (const q of [1, -1]) { box(m, q * 0.16, 0.28, 0.31, 0.13, 0.2, 0.04, DARK); glow(m, q * 0.44, 0.05 + sin(t * 14 + q) * 0.08, 0.12, 0.2, 0.16, 0.2, C, 1.1) } box(m, 0, 0.03, 0.31, 0.16, 0.16 + abs(sin(t * 13)) * 0.1, 0.04, DARK)
      }
    } }),
  })
  // ---- the beasts we become, in blocks, their nose towards +z
  /** open: how far the wings are up, sweep: how far they are drawn back, burn: how much his back burns, jaw: how far the beak is open. */
  function pteranodon(m, { open, sweep = 0, burn, jaw, t }) {
    box(m, 0, 0.02, 0.25, 1, 0.95, 1.3, NIGHT[1], 'hide'); box(m, 0, -0.02, -0.65, 0.78, 0.76, 0.8, NIGHT[0], 'hide'); box(m, 0, 0, -0.3, 0.98, 0.9, 0.18, NIGHT[2]); box(m, 0, -0.42, -0.3, 0.26, 0.16, 0.2, STUD); for (const s of [1, -1]) for (let i = 0; i < 4; i++) box(m, s * 0.18, -0.47, 0.05 + i * 0.26, 0.09, 0.06, 0.09, GOLD)   // his coat, buttoned
    box(m, 0, 0.12, 0.98, 1.14, 0.95, 0.36, FLEECE, 'plume'); box(m, 0, 0.62, 0.7, 0.8, 0.3, 0.7, INK, 'plume')
    const n = joint(m, 0, 0.2, 1.05, -0.35); box(n, 0, 0, 0.25, 0.56, 0.56, 0.8, NIGHT[0], 'hide'); const e = joint(n, 0, 0.1, 0.65, 0.42)
    box(e, 0, 0.05, 0.15, 0.86, 0.72, 0.85, NIGHT[1], 'hide'); box(e, 0, 0.44, 0.1, 0.94, 0.14, 0.95, NIGHT[2]); for (let i = 0; i < 3; i++) box(e, 0, 0.52, -0.2 + i * 0.3, 0.12, 0.12, 0.12, STUD)
    box(e, 0, 0.02, 0.85, 0.5, 0.4, 0.8, NIGHT[0], 'hide'); box(e, 0, -0.02, 1.55, 0.34, 0.3, 0.8, NIGHT[1], 'hide'); box(e, 0, -0.1, 2.1, 0.2, 0.3, 0.45, NIGHT[2]); box(e, 0, 0.2, 1.2, 0.12, 0.1, 1.5, STUD)   // the beak, and the rail on it
    const c = joint(e, 0, 0.45, -0.15, 0.5); box(c, 0, 0.3, -0.35, 0.3, 0.5, 0.9, NIGHT[1], 'hide'); box(c, 0, 0.4, -1.05, 0.22, 0.36, 0.8, NIGHT[0], 'hide'); box(c, 0, 0.5, -1.65, 0.13, 0.22, 0.6, NIGHT[2]); for (let i = 0; i < 3; i++) box(c, 0, 0.64 + i * 0.03, -0.2 - i * 0.5, 0.1, 0.3, 0.14, STUD, 'blank', -0.4)
    for (const s of [1, -1]) {
      box(e, s * 0.4, 0.13, 0.44, 0.12, 0.38, 0.38, TOOTH); glow(e, s * 0.45, 0.13, 0.47, 0.07, 0.26, 0.26, AZURE, 1.5); box(e, s * 0.49, 0.13, 0.5, 0.04, 0.1, 0.1, INK); box(joint(e, s * 0.4, -0.1, 0.1, 0, s * 0.45), s * 0.6, 0, 0, 1.2, 0.13, 0.13, STUD); box(joint(e, s * 0.36, 0.45, 0, -0.35, 0, -s * 0.35), 0, 0.28, 0, 0.13, 0.6, 0.13, INK)
      for (let i = 0; i < 5; i++) box(e, s * (0.25 - i * 0.02), -0.19, 0.6 + i * 0.24, 0.06, 0.13, 0.12, TOOTH)
    }
    const j = joint(e, 0, -0.16, 0.3, 0.06 + jaw * 0.55); box(j, 0, -0.08, 0.75, 0.38, 0.16, 1.5, NIGHT[0], 'hide'); box(j, 0, 0.02, 0.72, 0.24, 0.05, 1.3, PINK)
    for (const s of [1, -1]) {
      const a = joint(m, s * 0.45, 0.3, 0.6, 0, s * (0.1 + sweep * 0.6), s * (0.1 + open)); box(a, s * 0.2, 0.1, 0, 0.6, 0.5, 0.6, NIGHT[1], 'hide'); for (const q of [-0.15, 0.15]) box(a, s * 0.25, 0.45, q, 0.12, 0.42, 0.12, INK)
      box(a, s * 1.1, 0.04, 0.12, 1.9, 0.26, 0.28, NIGHT[0], 'hide'); for (let i = 0; i < 4; i++) box(a, s * 1.05, 0, -0.18 - i * 0.44, 1.95, 0.06, 0.46, LILAC[i % 3], 'hide'); for (let i = 0; i < 3; i++) box(a, s * (0.6 + i * 0.6), 0.2, 0.12, 0.1, 0.1, 0.1, STUD)
      const b = joint(a, s * 2.05, 0, 0.1, 0, s * (0.3 + sweep * 0.45), s * open * 0.55); box(b, s * 0.05, 0.06, 0.12, 0.42, 0.34, 0.42, NIGHT[1], 'hide'); for (const i of [-1, 0, 1]) { box(b, s * (0.05 + i * 0.16), -0.02, 0.42, 0.1, 0.13, 0.42, CLAW); box(b, s * (0.05 + i * 0.16), -0.14, 0.62, 0.09, 0.22, 0.1, CLAW) }
      box(b, s * 1.4, 0.03, 0.04, 2.7, 0.17, 0.18, NIGHT[0], 'hide'); for (let i = 0; i < 5; i++) box(b, s * (1.28 - i * 0.24), 0, -0.2 - i * 0.36, 2.5 - i * 0.48, 0.05, 0.38, LILAC[(i + 1) % 3], 'hide'); box(b, s * 0.75, 0.02, -0.75, 0.08, 0.09, 1.7, NIGHT[1], 'hide', 0, -s * 0.3)
      if (burn) { flames(joint(a, s * 1, 0, -0.9), few ? 3 : 6, 0.8, t, 1 + burn * 1.6); flames(joint(b, s * 1.2, 0, -0.7), few ? 4 : 9, 0.8, t, 1 + burn * 1.8) }
      const l = joint(m, s * 0.28, -0.2, -0.95, 0.3); box(l, 0, 0, -0.4, 0.34, 0.34, 0.8, NIGHT[0], 'hide'); for (const q of [-0.3, -0.55]) box(l, 0, 0, q, 0.4, 0.4, 0.1, STUD); for (const i of [-1, 0, 1]) box(l, i * 0.12, -0.08, -0.98, 0.08, 0.1, 0.4, CLAW)
    }
    flames(joint(m, 0, 0.55, -0.2, 0.6), few ? 6 : 14, 0.4, t, 1.6 + burn * 2)
  }
  /** Returns its mouth. out: how far its neck is pushed out, 1 as it grew. */
  function brachiosaur(m, { lean, bend, jaw, wag, step, stride, out = 1 }) {
    box(m, 0, 2.9, 0.2, 2.6, 2.2, 3.2, ORANGE[0], 'hide'); box(m, 0, 3.35, 1.2, 2.3, 2, 1.8, ORANGE[1], 'hide'); box(m, 0, 1.85, 0.3, 2.1, 0.5, 3, AMBER, 'hide'); for (const s of [1, -1]) for (let i = 0; i < 4; i++) box(m, s * 1.29, 3.6 - i * 0.42, 1.1 - i * 0.25, 0.08, 0.09, 1.1, CREASE, 'blank', 0.35)
    box(m, 0, 2.85, -1.2, 2.75, 2.3, 1.5, INK, 'weave'); for (const i of [-1, 0, 1]) box(m, i * 0.85, 2.9, -1.2, 0.3, 2.34, 1.54, TOOTH, 'weave'); box(m, 0, 3, -0.42, 2.8, 2.36, 0.24, STEEL); box(m, 1.42, 2.7, -0.42, 0.1, 0.5, 0.5, GOLD); box(m, 0, 3.1, 0.75, 2.68, 2.36, 0.2, INK, 'blank', 0.25)   // his trousers, a belt and a strap
    for (const s of [1, -1]) for (const f of [1, -1]) {
      const l = joint(m, s * 1, 2.2, f * 1.25, sin(step + (s * f > 0 ? 0 : PI)) * 0.4 * stride), arm = f > 0 && s > 0, c = arm ? STEEL : f < 0 ? INK : ORANGE[0]
      box(l, 0, -0.6, 0, 1, 1.6, 1.1, c, arm ? 'blank' : f < 0 ? 'weave' : 'hide'); box(l, 0, -1.6, 0, 0.86, 0.7, 0.95, arm ? STUD : ORANGE[1], arm ? 'blank' : 'hide'); box(l, 0, -2, 0.08, 1.05, 0.4, 1.2, arm ? STEEL : ORANGE[0], arm ? 'blank' : 'hide'); if (arm) for (const h of [-0.2, -0.75, -1.3]) box(l, 0, h, 0, 1.1, 0.16, 1.2, STUD); for (const i of [-1, 0, 1]) box(l, i * 0.32, -2.08, 0.72, 0.24, 0.24, 0.16, arm ? STUD : TOOTH)
    }
    let q = joint(m, 0, 2.9, -1.8, -0.22); for (let i = 0; i < 8; i++) { const w = 1.5 - i * 0.17; box(q, 0, 0, -0.45, w, w, 1.02, ORANGE[i % 2], 'hide'); box(q, 0, w * 0.48, -0.45, w * 0.8, 0.07, 0.12, CREASE); q = joint(q, 0, 0, -0.9, 0.05, sin(wag - i * 0.6) * 0.15) }
    return neck(joint(m, 0, 3.6, 1.7), out, lean, bend, jaw)
  }
  /** The azure dragon of Kaido along a way of its own: at(u) is where it is, u blocks behind its nose. nod, jaw: its head. */
  function serpent(at, { size, face, nod, jaw, t }) {
    const LONG = 16, by = few ? 1 : 0.7
    for (let u = 0.2; u < LONG; u += by) {
      const a = at(u), b = at(u + by), d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], far = hypot(...d), k = u / LONG, w = size * (0.86 + 0.3 * min(1, k * 4)) * (k > 0.5 ? 1 - (k - 0.5) * 1.65 : 1), i = Math.round(u / by)
      const m = joint(root(b[0], b[1], b[2], atan2(d[0], d[2])), 0, 0, 0, -Math.asin(max(-1, min(1, d[1] / (far || 1))))); box(m, 0, 0, far / 2, w, w * 0.92, far + 0.22, SCALE[i % 2], 'scale'); box(m, 0, -w * 0.45, far / 2, w * 0.64, w * 0.16, far + 0.16, BONE, 'hide'); box(m, 0, w * 0.6, far / 2, w * 0.16, w * 0.46, far * 0.6, RIDGE, 'plume', -0.4)
      if (i === Math.round(3.2 / by) || i === Math.round(8 / by)) for (const s of [1, -1]) { const l = joint(m, s * w * 0.5, -w * 0.3, 0, 0.5 + sin(t * 3 + s) * 0.15, 0, s * 0.5, size); box(l, 0, -0.35, 0, 0.42, 0.9, 0.46, SCALE[0], 'scale'); box(l, 0, -0.85, 0.14, 0.5, 0.24, 0.6, SCALE[1], 'scale'); for (const q of [-1, 0, 1]) box(l, q * 0.17, -0.92, 0.52, 0.11, 0.16, 0.3, BONE); flames(joint(l, 0, -0.8, 0), 4, 0.25, t, 0.8) }
      if (u + by >= LONG) for (const q of [-0.5, 0, 0.5]) box(joint(m, 0, 0, 0, q, 0, 0, size), 0, 0, -0.5, 0.16, 0.34, 1.2, RIDGE, 'plume')
    }
    const p = at(0), h = joint(root(p[0], p[1], p[2], face), 0, 0, 0, nod, 0, 0, size * 1.15)
    box(h, 0, 0.12, 0.2, 1.06, 0.86, 1, SCALE[0], 'scale'); box(h, 0, 0.05, 1.05, 0.84, 0.5, 1.1, SCALE[1], 'scale'); box(h, 0, 0.25, 1.52, 0.68, 0.24, 0.32, SCALE[0], 'scale'); box(h, 0, 0.5, 0.5, 1.14, 0.2, 0.42, SCALE[0], 'scale'); box(h, 0, 0.35, -0.35, 1.3, 1.1, 0.6, RIDGE, 'plume'); box(h, 0, 0.55, -0.8, 1, 1, 0.6, RIDGE, 'plume', -0.4)
    for (const s of [1, -1]) {
      box(h, s * 0.52, 0.28, 0.5, 0.1, 0.22, 0.36, INK); glow(h, s * 0.55, 0.28, 0.54, 0.08, 0.13, 0.2, GOLD, 2.6); box(h, s * 0.2, 0.36, 1.68, 0.14, 0.1, 0.08, INK); box(h, s * 0.66, -0.1, -0.3, 0.3, 0.8, 0.6, RIDGE, 'plume', -0.3, 0, s * 0.35); for (let i = 0; i < 4; i++) box(h, s * 0.36, -0.26 - (i > 2 ? 0.06 : 0), 0.75 + i * 0.25, 0.11, i > 2 ? 0.36 : 0.22, 0.12, TOOTH)
      const a = joint(h, s * 0.3, 0.6, 0, -0.6, 0, -s * 0.35); box(a, 0, 0.36, 0, 0.18, 0.8, 0.18, BONE, 'hide'); box(a, 0, 0.95, -0.18, 0.15, 0.7, 0.15, BONE, 'hide', -0.4); box(a, s * 0.2, 0.75, 0.12, 0.12, 0.5, 0.12, BONE, 'hide', 0.3, 0, -s * 0.7)
      let q = joint(h, s * 0.4, 0.05, 1.5, 0, s * 0.9); for (let i = 0; i < 6; i++) { box(q, 0, 0, 0.18, 0.08, 0.08, 0.42, BEAD); q = joint(q, 0, 0, 0.36, 0.22 + sin(t * 4 - i) * 0.14, s * 0.3) }   // whiskers that trail
    }
    const j = joint(h, 0, -0.18, 0.2, 0.08 + jaw * 0.7); box(j, 0, -0.14, 0.7, 0.74, 0.24, 1.2, SCALE[0], 'scale'); box(j, 0, 0, 0.7, 0.56, 0.06, 1.05, RED); box(j, 0, -0.45, 0.75, 0.4, 0.5, 0.3, RIDGE, 'plume', 0.3); for (const s of [1, -1]) for (let i = 0; i < 4; i++) box(j, s * 0.3, 0.08, 0.5 + i * 0.24, 0.1, 0.2, 0.11, TOOTH)
  }
  /** hit: how far the paws have come down, great: how much they have grown for it. */
  function mole(m, { hit, great, step, stride }) {
    box(m, 0, 0.85, 0, 1.05, 1.2, 0.85, FUR, 'blank'); box(m, 0, 0.75, 0.4, 0.7, 0.8, 0.12, PALE, 'blank'); digger(joint(m, 0, 1.5, 0.15, hit * 0.35, 0, 0, 0.066)); box(joint(m, 0, 0.45, -0.4, 0.5), 0, 0, -0.2, 0.12, 0.12, 0.5, PINK)
    for (const s of [1, -1]) { const f = joint(m, s * 0.32, 0.25, 0, sin(step + (s > 0 ? 0 : PI)) * 0.6 * stride); box(f, 0, -0.08, 0, 0.36, 0.34, 0.4, FUR, 'blank'); box(f, 0, -0.18, 0.28, 0.38, 0.14, 0.4, PINK); paw(joint(m, s * 0.55, 0.95, 0.2, 0.75 - great * 0.9 + sin(step + (s > 0 ? PI : 0)) * 0.25 * stride, -s * hit * 0.7, -s * (0.35 - hit * 0.9), 0.62 + great * 1.5), 1, 0.35 - great * 1.1 + hit * 2.4) }
  }
  /** The blow that whoever stands there strikes just now. It goes along with them. */
  const blowOf = (kind, at) => { const s = list.findLast(s => s.by?.kind === kind && hypot(at.x - s.by.x, at.z - s.by.z) < 3); if (s) { s.by.x = at.x; s.by.z = at.z } return s }
  const BODIES = {
    ptera(at, o, grown, jaw) {
      const s = blowOf('ptera', at), t = s ? s.t : 0, dive = s?.by.does === 'dive' ? sin(on(t, 0, 1.05) * PI) : 0, beat = s?.by.does === 'beat', up = beat ? soft(on(t, 0, 0.28)) * (1 - on(t, 0.28, 0.46)) : 0, down = beat ? fall(on(t, 0.28, 0.46)) * (1 - soft(on(t, 0.7, 1.4))) : 0, flap = sin(o.age * (6 + o.stride * 5))
      const high = soft(on(t, 0, 0.2)) * (1 - soft(on(t, 0.25, 0.75))), m = joint(root(at.x, at.y, at.z, o.yaw + PI), 0, 1.5 + flap * -0.12 + up * 1.6 + (dive ? high * 1.5 : 0), 0, o.stride * 0.1 + (dive ? high * 0.55 : 0) - up * 0.55, 0, sin(o.age * 2) * 0.05, 1.2 * grown)   // up, and head first down on them
      pteranodon(m, { open: beat && t < 1.4 ? up * 1.1 - down * 0.7 : 0.12 + flap * (0.42 - dive * 0.36), sweep: dive, burn: max(dive, up, down), jaw: max(jaw, dive * 0.4), t: o.age })
    },
    brachio(at, o, grown, jaw) {
      const s = blowOf('brachio', at), t = s ? s.t : 0, slam = s?.by.does === 'slam', beam = s?.by.does === 'beam', back = soft(on(t, 0.08, 0.36)), hit = slam ? fall(on(t, 0.36, 0.62)) * (1 - soft(on(t, 0.95, 1.45))) : 0, k = beam ? soft(on(t, 0, 0.3)) * (1 - soft(on(t, 1.15, 1.5))) : 0, kick = beam ? sin(on(t, 0.4, 0.75) * PI) : 0
      const m = joint(root(at.x, at.y, at.z, o.yaw + PI), 0, abs(sin(o.walk * 0.31)) * 0.08 * o.stride, -0.7 - kick * 0.25, slam ? -0.1 * back * (1 - hit) : 0, 0, 0, 0.72 * grown)
      const h = brachiosaur(m, { lean: 0.14 + sin(o.age * 1.3) * 0.03 - (slam ? 0.4 * back * (1 - hit) : 0) + hit * 1.42 + k * 0.2 - kick * 0.12, bend: 0.5 - hit * 0.1 + k * 0.75, out: 0.98 + hit * 0.25, jaw: max(jaw, slam ? 1 - hit : 0, k), wag: o.age * 1.6, step: o.walk * 0.31, stride: o.stride })
      if (beam) { const g = soft(on(t, 0.1, 0.35)) * (1 - on(t, 0.95, 1.1)); glow(h, 0, 0.1, 1.6, g * 0.8, g * 0.8, g * 0.8, [1, 0.8, 0.3], 2.6); const e = joint(h, 0, 0.1, 1.8).elements; s.by.mouth = [e[12], e[13], e[14]] }
    },
    dragon(at, o, grown, jaw) {   // Kaido himself, only smaller. It comes out of the ground around us, winds up once and looks down on them; for its breath it swims over the ground
      const s = blowOf('dragon', at), t = s ? s.t : 0, rises = s?.by.does === 'rise', breath = s && !rises ? soft(on(t, 0, 0.15)) * (1 - soft(on(t, 0.9, 1.2))) : 0, fx = -sin(o.yaw), fz = -cos(o.yaw), put = (side, up, ahead) => [at.x + fx * ahead - fz * side, at.y + up, at.z + fz * ahead + fx * side]
      if (!rises) return serpent(u => put(sin(u * 0.55 - o.age * 2.6) * 1.2 * min(1, u / 4), 1.75 + 1.7 * sin(min(u, 11) * 0.285) ** 2 + sin(o.age * 2.2 - u * 0.4) * 0.12, 0.5 - u * 0.66), { size: grown, face: o.yaw + PI, nod: -o.pitch * 0.8 - (1 - breath) * jaw * 0.3, jaw: max(jaw, breath), t: o.age })
      const R = 3, WAY = 21, go = (WAY + 4.6) * soft(on(t, 0, 1)) + sin(t * 3) * 0.15, way = q => { if (q > WAY) { const k = q - WAY; return put(-R + k * 0.6, 5.4 + sin(k * 0.6) * 0.5, k * 0.85) } const a = -PI / 2 - (WAY - q) / R; return put(sin(a) * R, -1.4 + 6.8 * soft(on(q, 0, WAY)) + min(0, q) * 0.5, cos(a) * R) }
      const a = way(go), b = way(go - 0.6), level = soft(on(t, 0.75, 1)), face = atan2(a[0] - b[0], a[2] - b[2]), roar = soft(on(t, 0.8, 1)) * (1 - soft(on(t, 1.6, 1.9)))
      serpent(u => way(go - u), { size: 1.12 * grown, face: face + atan2(sin(o.yaw + PI - face), cos(o.yaw + PI - face)) * level, nod: -atan2(a[1] - b[1], 0.6) * (1 - level) + level * (0.35 + sin(t * 26) * 0.03 * roar), jaw: max(0.15, roar), t: o.age })
    },
    mole(at, o, grown, jaw, blow) {
      const s = blowOf('mole', at), t = s ? s.t - (s.by.late || 0) : 0, great = s ? pop(on(t, 0, 0.18)) * (1 - soft(on(t, 0.85, 1.12))) : 0, hit = s ? fall(on(t, 0.18, 0.36)) * (1 - soft(on(t, 0.85, 1.12))) : blow * 0.6
      mole(joint(root(at.x, at.y, at.z, o.yaw + PI), 0, 0, 0, o.stride * 0.12, 0, sin(o.walk * 0.62) * 0.06 * o.stride, 1.3 * grown), { hit, great, step: o.walk * 0.62, stride: o.stride })
    },
  }
  return {
    /** Somebody who is an animal now. at: their feet. o: { yaw, pitch, walk, stride, swing, age, born, ends, rush }, times in seconds of `age`. */
    body(kind, at, l, o) {
      look = l; const grown = (0.35 + 0.65 * pop(on(o.age - o.born, 0, 0.35))) * (1 - 0.7 * soft(on(o.age, o.ends - 0.2, o.ends))), blow = o.swing ? sin((1 - o.swing) * PI) : 0, roar = soft(on(o.age - o.born, 0.1, 0.3)) * (1 - soft(on(o.age - o.born, 0.9, 1.1))), jaw = max(blow, roar), rush = !o.still && o.age - o.born > 0.25 && o.age - o.born < 0.95 ? 1 : 0
      if (kind === 'spino') { const s = blowOf('spino', at), t = s ? s.t : 0, whip = s ? soft(on(t, 0.08, 0.3)) * (1 - soft(on(t, 0.8, 1.1))) : 0; return spinosaur(joint(root(at.x, at.y, at.z, o.yaw + PI + (s ? soft(on(t, 0.1, 1)) * 2 * PI : 0)), 0, 0, 0, rush * 0.1 - roar * (1 - rush) * 0.1, blow * 0.25, 0, 0.118 * grown), { jaw, up: 0.35 + roar * 0.5 - rush * 0.6 - blow * 0.3, wag: o.age * 3 + o.walk * 0.5, step: s ? t * 16 : o.walk * 0.62, stride: s ? whip : o.stride, whip }) }
      if (BODIES[kind]) return BODIES[kind](at, o, max(0.05, grown), jaw, blow)
      const size = 1.28 * max(0.5, grown), low = rush * 0.55; bodies.figure('lionman', at, look, { yaw: o.yaw, walk: o.walk, stride: o.stride, swing: o.swing, age: o.age, size, both: true, mix: rush ? { rush: 1 } : undefined })
      const b = root(at.x, at.y, at.z, o.yaw + PI, size / 16), h = joint(b, 0, 27 - low * 6, 1 + low * 9, 0, 0); lion(joint(h, 0, 1, 1, -o.pitch * 0.6 - roar * 0.25, o.turn || 0, 0, 0.98), jaw, o.age)
      let q = joint(b, 0, 12 - low * 2, -2.5, 0.5); for (let i = 0; i < 6; i++) { box(q, 0, 0, -2, 1.6, 1.6, 4.4, TAWNY); q = joint(q, 0, 0, -4, -0.2, sin(o.age * 4 - i * 0.6) * 0.22) } box(q, 0, 0, -1, 3.4, 3.4, 3.6, MANE[0], 'plume')
    },
    /** Starts one of them; other names are not for us. */
    play(name, ...a) { const s = SHOWS[name]?.(...a); if (s) list.push({ ...s, t: 0, next: 0, look: [a[0], a[1] + 1, a[2]] }); if (list.length > 24) list.shift() },
    /** Once a frame, while the bodies are drawn. */
    draw(dt) {
      for (let i = list.length - 1; i >= 0; i--) { const s = list[i]; s.t += dt; while (s.next < s.at.length && s.t >= s.at[s.next][0]) s.at[s.next++][1](); if (s.t >= s.long) { list.splice(i, 1); continue } const l = light(...s.look.map(Math.floor)); look = l.map(v => max(0.22, v)); s.draw(s.t) }
    },
  }
}

/** The beasts one can be, and how they are filmed while they strike: how far off the camera stands, how high above the feet it looks and how far ahead of them, how far it has gone round and, down, how steeply it looks at them; big: great ones. */
export const BEASTS = { lion: { far: 6, up: 1.7, ahead: 2, side: 1.1 }, spino: { far: 8.5, up: 2.2, ahead: 1.5, side: 1.15, big: 1 }, ptera: { far: 11.5, up: 1.9, ahead: 1.8, side: 0.95, down: 0.42 }, brachio: { far: 12, up: 3.2, ahead: 3.4, side: 1.2, big: 1 }, dragon: { far: 13.5, up: 3.4, ahead: 1.4, side: 1.1, big: 1 }, mole: { far: 6, up: 1.4, ahead: 1.8, side: 1.05 } }
/** The way our own body goes while a power carries it. k(t): how far along, up(t): how high above the way, back: how far the camera steps back, long: seconds. */
export const CARRY = {   // side: how far the camera goes round
  bolt: { long: 0.85, back: 4.6, side: 0.35, k: t => soft(on(t, 0.26, 0.42)), up: t => sin(on(t, 0, 0.26) * PI) * 0.35, flash: t => t < 0.12 ? 0 : t < 0.46 ? 0.9 : 0.9 * (1 - on(t, 0.46, 0.7)), hide: t => t > 0.27 && t < 0.41 },
  leaf: { long: 0.65, back: 3.6, side: 0.3, k: t => soft(on(t, 0.18, 0.4)), up: t => sin(on(t, 0.05, 0.5) * PI) * 0.8, flash: t => sin(on(t, 0.1, 0.5) * PI) * 0.7, hide: t => t > 0.2 && t < 0.38 },
  mole: { long: 2.05, back: 8, side: 0.75, k: t => on(t, 0.3, 0.8), up: t => t < 0.8 ? -2.3 * soft(on(t, 0.04, 0.3)) : -2.3 * (1 - on(t, 0.8, 0.88)) + sin(on(t, 0.84, 1.25) * PI) * 1.7, eye: 1 },
  palm: { long: 1.15, back: 3.9, side: 0.75, k: () => 1, up: t => 0, eye: -0.15 },
  kilo: { long: 1.85, back: 11, side: 0.6, k: t => soft(on(t, 0, 0.6)), up: (t, h) => t < 0.72 ? soft(on(t, 0, 0.55)) * h + 3.3 * on(t, 0.42, 0.64) : t < 1.5 ? h * (1 - fall(on(t, 0.72, 0.9))) + 2.9 : 2.9 * (1 - fall(on(t, 1.5, 1.72))), eye: -1.4 },
}
export const along = { on, soft }
