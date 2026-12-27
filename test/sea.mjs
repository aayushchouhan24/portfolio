// node test/sea.mjs: past the last blocks the sea goes on for a while. One can swim and sail there, but nothing can be built or taken away.
import assert from 'node:assert/strict'
import { H, ID, ROAM, W } from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'

let now = 1e12
const realm = createRealm({ clock: () => now }), { world } = realm.game, said = []
for (const z of [60, 256, 450]) {
  assert.equal(world.get(-3, 24, z), ID.water); assert.equal(world.get(W + ROAM - 1, 24, z), ID.water); assert.equal(world.get(-3, 25, z), ID.air); assert.equal(world.get(-3, 1, z), ID.sand)
  assert.equal(world.get(-ROAM - 1, 30, z), ID.bedrock); assert.equal(world.get(-ROAM - 1, H, z), ID.air)
}
world.set([[-3, 24, 60, ID.stone], [W + 2, 24, 60, ID.stone]]); assert.equal(world.get(-3, 24, 60), ID.water); assert.equal(world.get(W + 2, 24, 60), ID.water)
const p = realm.join(null, n => said.push(...n), 'Ada'); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false
const at = x => { p.me.pos.set(x, 24.3, 256); p.head.set(x, 25.9, 256) }
at(0.6); for (let x = 0; x > -20; x -= 0.2) { now += 70; realm.hear(p, ['go', x, 24.3, 256, 0, 0, 0, 0]); realm.update(0.05) }
assert(p.me.pos.x < -18, `swims out: ${p.me.pos.x}`)
at(-ROAM - 0.9); now += 1000; realm.hear(p, ['go', -ROAM - 2, 24.3, 256, 0, 0, 0, 0]); assert(p.me.pos.x > -ROAM - 1, 'the border is farther out')
at(-20); p.life.god = true; p.head.set(-20, 16, 256); const sand = [-20, 24, 256]; while (world.get(...sand) !== ID.sand) sand[1]--; p.head.set(-20, sand[1] + 3, 256); p.me.pos.set(-20, sand[1] + 1.4, 256); realm.hear(p, ['mine', ...sand]); now += 5000; realm.hear(p, ['dig', ...sand]); assert.equal(world.get(...sand), ID.sand); assert.equal(realm.game.drops.items.length, 0)
console.log('sea ok'); process.exit()
