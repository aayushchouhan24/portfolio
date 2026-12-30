// node test/hideout.mjs: the way down is hidden, the maze can be walked to the hall, nothing leaks in, and the last blow opens a way out.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { HIDEOUT, plan } from '../src/world/hideout.js'

const { reached, way } = plan(); assert.equal(reached, 121, 'every cell can be reached'); assert(way.length > 18, `the way is long enough: ${way.length}`)
const blocks = L.generate(), get = (x, y, z) => blocks[L.at(x, y, z)], set = cells => { for (const [x, y, z, id] of cells) blocks[L.at(x, y, z)] = id }, soft = id => !id || L.BLOCKS[id].soft || L.BLOCKS[id].plant
const mark = L.markOf(blocks), seal = HIDEOUT.seal.length; assert.equal(L.markOf(L.generate()), mark, 'the same land every time'); assert.equal(HIDEOUT.seal.length, seal)
const stands = (x, y, z) => !soft(get(x, y - 1, z)) && soft(get(x, y, z)) && soft(get(x, y + 1, z)), key = (x, y, z) => `${x},${y},${z}`
/** Everywhere one can walk to from there. */
const walk = from => { const seen = new Set([key(...from)]), line = [from]; for (const [x, y, z] of line) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const u of [1, 0, -1, -2, -3]) { const to = [x + a, y + u, z + b]; if (to[0] > 160 && to[0] < 302 && to[2] > 412 && to[2] < 492 && stands(...to) && (u < 1 || soft(get(x, y + 2, z)))) { if (!seen.has(key(...to))) { seen.add(key(...to)); line.push(to) } break } } return seen }
const { door, hall, boss, side, breach } = HIDEOUT, start = [...door]
assert(HIDEOUT.seal.length > 20, 'there is ground to hide it'); assert(!soft(get(door[0] + 2, door[1] - 1, door[2])), 'from above one sees nothing')
let on = walk([187, 16, 442]); assert(!on.has(key(...door)), 'closed'); assert(on.has(key(hall.x, hall.y, hall.z)), 'from the landing to the hall'); assert(on.has(key(...boss)), 'he stands on something'); assert(on.has(key(side.x, side.y, side.z)), 'and into the other room')
for (const [x, y, z] of [...on].map(k => k.split(',').map(Number))) { let h = y + 1; while (h < L.H && soft(get(x, h, z))) h++; assert(h < 30, `no roof over ${x} ${y} ${z}`) }
for (const k of on) { const [x, y, z] = k.split(',').map(Number); for (let u = 0; u < 3; u++) assert(!(L.LEVEL[get(x, y + u, z)] >= 0), `water at ${k}`) }
assert(on.size < 6000, `it opens into something else: ${on.size}`)
let free = 0, all = 0; for (let q = -14; q <= 14; q++) for (let p = -14; p <= 14; p++) if (Math.hypot(p, q) < 14) { all++; if (stands(hall.x + p, hall.y, hall.z + q)) free++ } assert.equal(free, all, 'nothing stands in the middle of the hall')
// sent for: the ground opens
set(HIDEOUT.gate); on = walk([door[0] - 5, door[1], door[2]]); assert(on.has(key(hall.x, hall.y, hall.z)), 'from the grass to the hall'); set(HIDEOUT.seal); assert.equal(L.markOf(blocks), mark, 'and is as it was')
// it is over: out into the light
const up = walk([hall.x - 9, hall.y, hall.z]).size; set(breach); on = walk([hall.x - 9, hall.y, hall.z]); const top = [...on].map(k => k.split(',').map(Number)).filter(([x, y, z]) => { if (Math.hypot(x - hall.x, z - hall.z) > 12) return false; for (let h = y + 2; h < 60; h++) if (!soft(get(x, h, z))) return false; return y > 24 }); assert(top.length > 5, `out of the hall: ${top.length}, before ${up}`)
console.log('hideout ok')
