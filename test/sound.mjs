// node test/sound.mjs: what goes on, such as rain, has no gaps, no steps and no seam.
import assert from 'node:assert/strict'
import { bed } from '../src/game/bed.js'

const noise = (n, loud) => Float32Array.from({ length: n }, () => (Math.random() * 2 - 1) * loud), force = d => Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length)
for (const takes of [[[noise(20000, 0.2), 1], [noise(21000, 0.05), 1], [noise(19000, 0.4), 1], [noise(20500, 0.1), 1]], [[noise(20000, 0.3), 1]], [[noise(30000, 0.3), 1], [noise(18000, 0.1), 1]]]) {
  const all = bed(takes), twice = Float32Array.from([...all, ...all]), parts = Array.from({ length: Math.floor(twice.length / 2000) }, (_, i) => force(twice.subarray(i * 2000, i * 2000 + 2000)))
  assert(all.every(Number.isFinite)); assert(Math.max(...parts) / Math.min(...parts) < 1.35, 'everywhere equally loud, over the seam too')
}
console.log('sound ok')
