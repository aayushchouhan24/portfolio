// node test/sound.mjs: what goes on, such as rain, has no gaps, no steps and no seam.
import assert from 'node:assert/strict'
import { bed } from '../src/game/bed.js'
import { nextLine, reachOf } from '../src/world/lords.js'

const noise = (n, loud) => Float32Array.from({ length: n }, () => (Math.random() * 2 - 1) * loud), force = d => Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length)
for (const takes of [[[noise(20000, 0.2), 1], [noise(21000, 0.05), 1], [noise(19000, 0.4), 1], [noise(20500, 0.1), 1]], [[noise(20000, 0.3), 1]], [[noise(30000, 0.3), 1], [noise(18000, 0.1), 1]]]) {
  const all = bed(takes), twice = Float32Array.from([...all, ...all]), parts = Array.from({ length: Math.floor(twice.length / 2000) }, (_, i) => force(twice.subarray(i * 2000, i * 2000 + 2000)))
  assert(all.every(Number.isFinite)); assert(Math.max(...parts) / Math.min(...parts) < 1.35, 'everywhere equally loud, over the seam too')
}
{   // who speaks is heard close by, and says nothing twice in a row
  assert(reachOf('v.pirate.say') < 15 && reachOf('v.naruto.cry0') < reachOf('v.shukaku.say') && reachOf('v.shukaku.say') < reachOf('boom') && reachOf('step') === 20)
  const said = {}, heard = []; for (let t = 1; t < 280; t += 10) { const i = nextLine('v.pirate.say', 3, said, t); if (i >= 0) { said['v.pirate.say' + i] = t; heard.push(i) } }
  assert.deepEqual(heard.sort(), [0, 1, 2], 'every line once, then silence'); assert(nextLine('v.pirate.say', 3, said, 700) >= 0, 'and later again')
}
console.log('sound ok')
