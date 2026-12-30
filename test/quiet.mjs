// node test/quiet.mjs: no animals and no monsters of the wild on Onigashima, in the Hidden Leaf Village and aboard the ship, day or night. Elsewhere they still come.
import assert from 'node:assert/strict'
import { createRealm } from '../src/world/realm.js'
import { FOES } from '../src/world/lords.js'
import { quiet } from '../src/world/mobs.js'
import { ISLES, ONI, SHIP } from '../src/world/island.js'
import { HOME } from '../src/world/leafvillage.js'

const wild = m => !m.kind.lord && !m.kind.ally && !m.kind.folk && !m.kind.boat && !m.kind.swims && !FOES[m.name] && !m.post && !['golem', 'copper', 'bobber'].includes(m.name), IN = m => quiet(m.pos.x, m.pos.y, m.pos.z)
const places = { onigashima: [ONI.x + 8, ONI.y + 1, ONI.z + 8], leaf: [HOME.x + 26, HOME.y + 1, HOME.z], ship: [SHIP.x, 28, SHIP.z], elsewhere: [ISLES.acre.x, 34, ISLES.acre.z] }
for (const [name, at] of Object.entries(places)) {
  let now = 1e12; const realm = createRealm({ clock: () => now }), { mobs, sky } = realm.game, p = realm.join(null, () => {}, 'Ada'), seen = new Set(); let came = 0
  realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false
  for (const time of [0.75, 0.25]) for (let n = 0; n < 90 * 20; n++) {
    sky.time = time; p.me.pos.set(...at); p.head.set(at[0], at[1] + 1.6, at[2]); p.high = p.base = at[1]; p.air = p.pin = 0; Object.assign(p.life, { hp: 20, dead: null, fire: 0 }); now += 50; realm.update(0.05)
    for (const m of mobs.list) if (wild(m) && !seen.has(m)) { seen.add(m); came++; if (name !== 'elsewhere') assert(!IN(m), `a ${m.name} came to ${name} at ${m.pos.toArray().map(Math.round)}`) }
  }
  if (name === 'elsewhere') { assert(came > 5, `the wild is alive: ${came}`); continue }
  assert(quiet(...at), `${name} is a quiet place`)
  const walks = mobs.add('zombie', at[0], at[1], at[2] + 3), called = mobs.add('zombie', at[0], at[1], at[2] + 4, { summoned: true }); now += 50; realm.update(0.05)
  assert(!mobs.list.includes(walks), 'who walks in is gone'); assert(mobs.list.includes(called), 'whom an admin calls stays')
}
console.log('quiet ok')
