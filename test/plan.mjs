// node test/plan.mjs: the maps of the two worlds behind the gate put people where they are.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
registerHooks({ load: (url, context, next) => url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: `export default ${readFileSync(new URL(url), 'utf8')}` } : next(url, context) })   // as Vite takes them in
const { CHAPTERS, longOf, spotInTown, streetOf, titleOf } = await import('../src/journey/plan.js'), { spotInWhite } = await import('../src/journey/blank.js')
const inside = ([x, y]) => x > 0 && x < 1 && y > 0 && y < 1

assert.deepEqual(spotInWhite(0, 0), [0.5, 0.5]); for (const at of [[60, 0], [-60, 0], [0, 60], [0, -60]]) assert(inside(spotInWhite(...at)))
const mid = spotInTown(0, 0, 0); assert(spotInTown(0, 0, -50)[1] < mid[1], 'north is up'); assert(spotInTown(0, 50, 0)[0] > mid[0])
let n = 0
CHAPTERS.forEach(([id], k) => {
  const list = streetOf(id), a = k * Math.PI / 4, far = longOf(list.length); assert(inside(spotInTown(0, Math.sin(a) * far, -Math.cos(a) * far)), `the end of ${id}`)
  list.forEach((p, i) => { n++; assert.equal(titleOf(n), p.title); const [x, y] = spotInTown(n, 0, 0); assert(inside([x, y])); if (i > 1) { const dx = x - mid[0], dy = y - mid[1], way = Math.atan2(dx, -dy); assert(Math.abs(Math.atan2(Math.sin(way - a), Math.cos(way - a))) < 0.2, 'in its own street') } })
})
assert(inside(spotInTown(999, 0, 0)), 'no such room'); assert.equal(titleOf(999), 'a project')
console.log('plan ok')
