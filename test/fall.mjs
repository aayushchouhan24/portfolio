// The ways out of the sky and into the gate: nothing in the way, no jumps, and the camera ends exactly in our head.
import assert from 'node:assert/strict'
import { crown, sideOf, tossed, under } from '../src/world/fall.js'
import { landing } from '../src/world/landing.js'
import { createRealm } from '../src/world/realm.js'
import { PORTAL } from '../src/world/spot.js'
import { GATE, plunge, plungeOf, stationOf } from '../src/world/stations.js'

const { get } = createRealm({ clock: () => 1e12 }).game.world, gone = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
assert.deepEqual([sideOf(0.1, 1), sideOf(-0.4, 1), sideOf(0.4, -1), sideOf(-0.4, 0), sideOf(-3, 1), sideOf(0, 0)], [1, 1, -1, -1, -1, 1], 'a slow frame across the gate does not turn us round')
let free = 0
for (let i = 0; i <= GATE; i++) {
  const { area } = stationOf(i), s = landing(get, stationOf(i)), how = plungeOf(get, s.at); assert(how, `${area}: a way into the gate`)
  if (i < GATE && tossed(get, s.at, s.yaw) && under(get, s.at, s.yaw)) free++
  const way = plunge(s.at, ...how), end = way.at(way.long); let was = way.at(0); assert(gone(was, s.at) < 0.01, `${area}: it begins where we stand`)
  for (let t = 1 / 60; t < way.long; t += 1 / 60) { const at = way.at(t); assert(gone(at, was) < 2, `${area}: no jump at ${t.toFixed(2)} s`); was = at }
  assert(Math.abs(end[0] - PORTAL.x - PORTAL.w / 2) < 0.1 && Math.abs(end[2] - PORTAL.z - 0.5) < 0.2 && end[1] > PORTAL.y && end[1] < PORTAL.y + PORTAL.h - 2, `${area}: it ends in the gate`)
}
assert(free >= 9, `only ${free} stations one can fall down to`)
assert.deepEqual(crown(0, 1.2), [1, 1.2, true]); assert.deepEqual(crown(1, 1.2).map(Number), [0, 0, 0])
for (let k = 0; k <= 1; k += 0.01) { const [left, high, seen] = crown(k, 1.2); if (seen) assert(high > 0.4 || left > 0.3, 'the camera goes through our head') }
console.log('fall ok', free, 'of 12 stations')
process.exit()
