/** What clouds are made of: a cube of round heaps that repeats on every side, SIZE wide. Red: large ones on larger ones, green: small ones for the rims. */
export const SIZE = 40
export function billows() {
  const N = SIZE, data = new Uint8Array(N ** 3 * 2), rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
  const cells = n => {   // how near the closest of the points is, one in each of n x n x n cells
    const at = Float32Array.from({ length: n ** 3 * 3 }, (_, i) => rnd(i + n * 977)), out = new Float32Array(N ** 3)
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) {
      const p = x * n / N, q = y * n / N, r = z * n / N, a = Math.floor(p), b = Math.floor(q), c = Math.floor(r); let best = 9
      for (let k = c - 1; k < c + 2; k++) for (let j = b - 1; j < b + 2; j++) for (let i = a - 1; i < a + 2; i++) { const e = ((i + n) % n + ((j + n) % n) * n + ((k + n) % n) * n * n) * 3, u = i + at[e] - p, v = j + at[e + 1] - q, w = k + at[e + 2] - r, d = u * u + v * v + w * w; if (d < best) best = d }
      out[o] = 1 - Math.min(1, Math.sqrt(best))
    }
    return out
  }
  const [a, b, c] = [3, 6, 12].map(cells)
  for (let i = 0; i < N ** 3; i++) { data[i * 2] = 255 * Math.min(1, a[i] * 0.72 + b[i] * 0.42); data[i * 2 + 1] = 255 * Math.min(1, b[i] * 0.6 + c[i] * 0.55) }
  return data
}
