const HZ = 120, W = 6.5   // W: how hard the drone chases its line. Lower drifts wider, higher is stiffer.

/**
 * Flies a small drone along `path` and records it. The path only says where to be and when; the flight comes from the
 * physics: the drone has mass and momentum, leans into turns by its real sideways acceleration, and looks where it is going.
 * path(t) -> [x, y, z, aimX, aimY, aimZ, fov, tilt], aim being a direction. Returns t -> [x, y, z, dirX, dirY, dirZ, fov, roll].
 */
export function fly(path, duration) {
  const steps = Math.ceil(duration * HZ) + 1, dt = 1 / HZ
  let log = new Float32Array(steps * 8)
  const start = path(0)
  const p = start.slice(0, 3), v = [0, 0, 0], a = [0, 0, 0], look = start.slice(3, 6), lv = [0, 0, 0]
  let lean = 0, lr = 0, fast = 0, facing, turn = [0, 0, 0]
  const smooth = (x, lo, hi) => { x = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return x * x * (3 - 2 * x) }
  for (let i = 0; i < steps; i++) {
    // a chaser trails a moving mark by 2 / W seconds, so chase the point that far ahead
    const goal = path(i * dt + 2 / W)
    for (let c = 0; c < 3; c++) {
      a[c] = W * W * (goal[c] - p[c]) - 2 * W * v[c]
      v[c] += a[c] * dt
      p[c] += v[c] * dt
      lv[c] += (W * W * (goal[c + 3] - look[c]) - 2 * W * lv[c]) * dt
      look[c] += lv[c] * dt
    }
    const speed = Math.hypot(...v)
    let d = look, len = Math.hypot(...d)
    d = d.map(x => x / len)
    // at speed the nose swings toward the direction of travel
    const ahead = speed > 1e-4 ? Math.max(0, 0.35 + (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / speed) : 0
    const nose = 0.35 * smooth(speed, 0.3, 1.8) * Math.min(1, ahead)
    d = d.map((x, c) => x + nose * v[c] / (speed || 1))
    len = Math.hypot(...d)
    d = d.map(x => x / len)
    // the body has inertia too: it cannot snap round
    facing ??= [...d]
    for (let c = 0; c < 3; c++) { turn[c] += (81 * (d[c] - facing[c]) - 18 * turn[c]) * dt; facing[c] += turn[c] * dt }
    len = Math.hypot(...facing)
    d = facing.map(x => x / len)
    // coordinated turn: right = dir x up
    const flat = Math.hypot(d[0], d[2]) || 1, side = (a[0] * -d[2] + a[2] * d[0]) / flat
    const bank = -Math.atan(side / 5) * 0.8
    lr += (30 * (bank - lean) - 11 * lr) * dt
    lean += lr * dt
    fast += (smooth(speed, 0.3, 3.5) - fast) * 3.5 * dt
    log.set([...p, ...d, goal[6] + 16 * fast, goal[7] + lean], i * 8)
  }
  // the gimbal: three short running averages take out whatever shake is left, without lag
  const R = Math.round(0.09 * HZ)
  for (let n = 0; n < 3; n++) {
    const out = new Float32Array(log.length)
    for (let c = 0; c < 8; c++) {
      const at = i => log[Math.min(steps - 1, Math.max(0, i)) * 8 + c]
      let sum = 0
      for (let i = -R; i <= R; i++) sum += at(i)
      for (let i = 0; i < steps; i++) { out[i * 8 + c] = sum / (2 * R + 1); sum += at(i + R + 1) - at(i - R) }
    }
    log = out
  }
  return t => {
    const x = Math.min(steps - 1.001, Math.max(0, t * HZ)), i = x | 0, k = x - i
    return Array.from({ length: 8 }, (_, c) => log[i * 8 + c] * (1 - k) + log[i * 8 + 8 + c] * k)
  }
}

const known = new WeakMap()   // what sample() has worked out for a list of keys, which nobody changes after
/** A smooth curve through unevenly timed keys that carries its speed through every one of them. */
export function sample(t, keys) {
  let { flats, bends } = known.get(keys) || {}; if (!flats) known.set(keys, { flats, bends } = { flats: keys.map(k => [...k[1], ...k[2], k[3], k[4]]), bends: [] })
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++
  const T = j => keys[j][0], dt = T(i + 1) - T(i), u = Math.min(1, Math.max(0, (t - T(i)) / dt))
  const rate = (j, c) => (flats[j + 1][c] - flats[j][c]) / (T(j + 1) - T(j))
  // The speed at a key points along the average of both sides, but is never faster than the slower side allows: it glides
  // into a close-up instead of swinging past it. Each group of numbers (place, look, zoom, tilt) is limited as a whole.
  const parts = [[0, 1, 2], [3, 4, 5], [6], [7]]
  const slopes = j => {
    const out = new Array(8).fill(0)
    if (j === 0 || j === keys.length - 1) return out
    const l = T(j) - T(j - 1), r = T(j + 1) - T(j)
    for (const part of parts) {
      const before = part.map(c => rate(j - 1, c)), after = part.map(c => rate(j, c)), mean = before.map((x, n) => (x * r + after[n] * l) / (l + r))
      const limit = 1.5 * Math.min(Math.hypot(...before), Math.hypot(...after)) / (Math.hypot(...mean) || 1)
      part.forEach((c, n) => { out[c] = mean[n] * Math.min(1, limit) })
    }
    return out
  }
  const sa = bends[i] ??= slopes(i), sb = bends[i + 1] ??= slopes(i + 1)
  const a = flats[i], b = flats[i + 1], u2 = u * u, u3 = u2 * u
  return a.map((x, c) => x * (2 * u3 - 3 * u2 + 1) + b[c] * (3 * u2 - 2 * u3) + sa[c] * dt * (u3 - 2 * u2 + u) + sb[c] * dt * (u3 - u2))
}
