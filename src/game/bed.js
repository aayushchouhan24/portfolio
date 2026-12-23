// A sound that goes on, such as rain, as one long piece without a seam: its takes one over the other, all equally loud, and the end runs into the beginning.
const { floor, min, sqrt, sin, PI } = Math
/** takes: [samples, gain], count: how many pieces in a row. Returns the samples. */
export function bed(takes, count = takes.length > 1 ? takes.length * 3 : 2) {
  const force = takes.map(([d, gain]) => gain * sqrt(d.reduce((sum, v) => sum + v * v, 0) / d.length)), mean = force.reduce((a, b) => a + b) / force.length
  // in every round another order, so that one does not hear them come round
  const row = Array.from({ length: count }, (_, k) => (takes.length > 2 ? k + floor(k / takes.length) : k) % takes.length)
  const over = row.map((n, k) => floor(min(takes[n][0].length, takes[row[(k + 1) % count]][0].length) / 2))   // how long a piece and the next sound together
  const out = new Float32Array(row.reduce((sum, n, k) => sum + takes[n][0].length - over[k], 0))
  let at = 0
  row.forEach((n, k) => {
    const [d, gain] = takes[n], long = d.length, up = over[(k + count - 1) % count], down = over[k], g = force[n] ? gain * mean / force[n] : 0
    for (let i = 0; i < long; i++) out[(at + i) % out.length] += d[i] * g * (i < up ? sin(PI / 2 * i / up) : 1) * (i >= long - down ? sin(PI / 2 * (long - i) / down) : 1)
    at += long - down
  })
  return out
}
