// node test/arrival.mjs: the film finds the way to wherever somebody stands, and never flies through a wall on it.
import assert from 'node:assert/strict'
import { H, ID, at, firmAt, generate, inside } from '../src/world/land.js'
import { course, open, wayIn } from '../src/world/arrival.js'
import { SPAWN } from '../src/world/spot.js'

const blocks = generate(), get = (x, y, z) => inside(x, y, z) ? blocks[at(x, y, z)] : y < H ? ID.bedrock : ID.air, set = (x, y, z, id) => { blocks[at(x, y, z)] = id }
const eye = [SPAWN[0], SPAWN[1] + 1.62, SPAWN[2]], through = way => { let n = 0; for (let i = 1; i < way.length; i++) for (let k = 0; k <= 200; k++) { const p = way[i - 1].map((v, c) => Math.floor(v + (way[i][c] - v) * k / 200)); if (firmAt(get, ...p).length) n++ } return n }
assert.deepEqual(wayIn(get, eye), [eye], 'under the open sky it comes right down')
// a house with a door hole, and one without
const [x, y, z] = SPAWN.map(Math.floor), house = () => { for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) for (let j = 0; j <= 4; j++) set(x + i, y + j, z + k, Math.abs(i) === 3 || Math.abs(k) === 3 || j === 4 ? ID.stone : ID.air) }
house(); assert.equal(wayIn(get, eye), null, 'walled in')
set(x + 3, y, z + 1, ID.air); set(x + 3, y + 1, z + 1, ID.air)
{ const way = wayIn(get, eye); assert(way.length > 1); assert.deepEqual(way.at(-1), eye, 'it ends in our head'); assert(open(get, ...way[0])); assert.equal(through(way), 0, 'not through a wall'); assert(way.some(p => Math.floor(p[0]) >= x + 3), 'by the door') }
// it comes from the side where nothing stands
{ const path = yaw => Array.from({ length: 20 }, (_, i) => [eye[0] + Math.sin(yaw) * (4 + i), eye[1], eye[2] + Math.cos(yaw) * (4 + i)]), hits = yaw => path(yaw).filter(p => firmAt(get, ...p.map(Math.floor)).length).length
  for (let i = -8; i <= 8; i++) for (let j = 0; j < 6; j++) set(x + i, y + j, z + 7, ID.stone)
  assert(hits(0) > 0); const yaw = course(get, 0, path); assert(hits(yaw) < hits(0)); assert(Math.abs(yaw) <= Math.PI) }
console.log('arrival ok')
