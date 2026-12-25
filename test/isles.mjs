// node test/isles.mjs: the other islands. What people built stays, a world kept before there were any is taken over, chests fill again, people and monsters come, and one can fish, brew and enchant.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { ITEMS } from '../src/world/items.js'
import { HAMLETS, MONUMENT, NESTS, THRONE } from '../src/world/isles.js'
import { ISLES, MAIN, isleOf, mainland } from '../src/world/island.js'
import { SEA } from '../src/world/spot.js'

let now = 1e12
const { ID } = L, make = memory => createRealm({ clock: () => now, memory }), realm = make(), { world, mobs, ground } = realm.game
const come = r => { const p = r.join(null, () => {}, 'Ada'); r.hear(p, ['ok', p.pin]); r.hear(p, ['menu', 0]); p.safe = 0; p.fresh = false; return p }
const p = come(realm), run = s => { for (let n = 0; n < s * 20; n++) { now += 50; realm.update(0.05) } }, stand = (x, y, z) => { p.me.pos.set(x, y, z); p.head.set(x, y + 1.62, z); p.high = p.base = y; p.air = 0 }

// the lands: outside the corner of the first one, and high enough to live on
for (const [id, i] of Object.entries(ISLES)) { assert.equal(isleOf(i.x, i.z), id); let y = 60; while (!world.get(i.x, y, i.z)) y--; assert(y > SEA, `${id} is above the water`) }
for (const [x, y, z] of NESTS) { assert(!mainland(x, z)); assert.equal(world.get(x, y, z), ID.spawner, `a nest at ${x} ${y} ${z}`) }

// a world kept when there was only the first island
{
  const old = (x, y, z) => x + z * MAIN + y * MAIN * MAIN, c = old(100, 40, 101), chest = Array(27).fill(null); chest[3] = { id: 'diamond', n: 5 }
  const r = make({ epoch: '1234.4', cells: Uint32Array.from([c * 256 + ID.brick, old(101, 40, 101) * 256 + ID.chest]), chests: [[old(101, 40, 101), chest]], ovens: [], signs: [[c, 'hello']], broken: [], time: 0.3, days: 4 })
  assert.equal(r.game.world.get(100, 40, 101), ID.brick); assert.equal(r.game.world.get(101, 40, 101), ID.chest); assert.equal(r.game.ground.chests.get(L.at(101, 40, 101))[3].n, 5); assert.equal(r.game.ground.signs.get(L.at(100, 40, 101)), 'hello')
}
// chests that were always there fill again after three to four days, others do not, and nothing is taken out
{
  let c = 0; while (!/^Chest/.test(L.BLOCKS[world.land.blocks[c]].name) || mainland(c % L.W, Math.floor(c / L.W) % L.W)) c++
  const [x, y, z] = [c % L.W, Math.floor(c / L.W / L.W), Math.floor(c / L.W) % L.W], open = g => g.opens({ x, y, z, id: ID.chest })[1], full = () => open(ground).filter(Boolean).length
  open(ground).fill(null); open(ground)[0] = { id: 'dirt', n: 9 }; world.set([[300, 50, 300, ID.chest]]); ground.chests.set(L.at(300, 50, 300), Array(27).fill(null))
  now += 2.9 * 864e5; ground.refill(); assert.equal(full(), 1, 'not yet'); const again = make(realm.keep()); now += 1.2 * 864e5
  for (const g of [ground, again.game.ground]) { let n = 0; for (let k = 0; k < 9 && n < 2; k++) { g.refill(); n = open(g).filter(Boolean).length; now += 4.1 * 864e5 } assert(n > 1, 'there is something in it again'); assert.deepEqual(open(g)[0], { id: 'dirt', n: 9 }) }
  assert(!ground.chests.get(L.at(300, 50, 300)).some(Boolean), 'what people put down is theirs')
}
// nobody mends the other islands
{ const h = HAMLETS[0]; ground.dig([[h.x - 2, h.y + 1, h.z - 2]], null, false, p); assert.equal(realm.repair.broken.size, 0); stand(128.5, 40, 190.5); world.set([[128, 39, 190, ID.stone]]) }
// people live in the hamlets
for (const h of HAMLETS) { world.set([[h.x + 6, h.y + 20, h.z + 6, ID.glass]]); p.life.god = true; for (let n = 0; n < 40; n++) { stand(h.x + 6.5, h.y + 21, h.z + 6.5); run(1) } const who = mobs.list.filter(m => m.by === h).map(m => m.job).sort(); assert.deepEqual(who, [...h.who].sort()) }
// monsters where they belong
{
  p.life.god = false; const [x, y, z, name] = NESTS.find(n => n[3] === 'blaze'); for (let n = 0; n < 4; n++) { p.life.hp = 20; stand(x + 3.5, y, z + 0.5); run(0.6) } assert(mobs.list.some(m => m.name === name), 'fire comes out of its cage')
  for (let n = 0; n < 4; n++) { p.life.hp = 20; stand(THRONE[0] + 0.5, THRONE[1] - 2, THRONE[2] + 7.5); run(0.4) } const lord = mobs.list.filter(m => m.name === 'emberlord'); assert.equal(lord.length, 1); mobs.hurt(lord[0], 999, null, 0, p); assert(lord[0].dying)
  for (let n = 0; n < 4; n++) { p.life.hp = 20; p.life.air = 10; stand(MONUMENT.x - 3.5, MONUMENT.y + 1, MONUMENT.z + 6.5); run(0.4) } assert(mobs.list.some(m => m.name === 'guardian'), 'the monument is guarded')
}
// kelp stands in water, and leaves water
{ let c = 0; while (world.land.blocks[c] !== ID.kelp || world.land.blocks[c + L.W * L.W] === ID.kelp) c++; const at = [c % L.W, Math.floor(c / L.W / L.W), Math.floor(c / L.W) % L.W]; ground.dig([at], null, false, p); assert.equal(world.get(...at), ID.water); run(2); assert.equal(world.get(at[0], at[1] - 1, at[2]) !== ID.air, true) }
// enchanting costs levels and lapis, and stays on the thing through a restart
{
  mobs.list.length = 0; const y = 50, table = () => { p.aim.set(0, -0.35, 1).normalize(); run(0.1); stand(300.5, y, 60.5); realm.hear(p, ['use', [300, y, 62, 5], 1, 0]) }; world.set([[300, y - 1, 60, ID.stone], [300, y, 62, ID.enchanter]]); stand(300.5, y, 60.5)
  p.slots.fill(null); p.slots[0] = { id: 'diamond_sword', n: 1 }; p.slots[1] = { id: 'lapis', n: 4 }; p.slot = 0; p.life.level = 6
  table(); assert.equal(p.slots[0].up, 1); assert.equal(p.life.level, 1); assert.equal(p.slots[1].n, 1); table(); assert.equal(p.slots[0].up, 1, 'not for nothing')
  assert.equal(JSON.parse(JSON.stringify(realm.profile(p))).slots[0].up, 1)
}
// a potion works on a full stomach and leaves the bottle; a line in the water brings something up
{
  const y = 50, use = () => { run(0.1); stand(300.5, y, 60.5); realm.hear(p, ['use', 0, 1, 0]) }
  p.slots.fill(null); p.slots[0] = { id: 'potion_speed', n: 1 }; p.life.food = 20; realm.hear(p, ['start', 0]); for (let n = 0; n < 18; n++) { run(0.1); stand(300.5, y, 60.5) } realm.hear(p, ['stop']); assert.equal(p.slots[0].id, 'bottle'); assert(p.life.has('speed'), 'it works')
  world.set([[300, y - 1, 61, ID.stone], [300, y - 1, 62, ID.stone], [300, y - 1, 63, ID.stone], [300, y, 62, ID.water], [300, y - 2, 62, ID.stone]].concat([[299, y, 62, ID.glass], [301, y, 62, ID.glass], [300, y, 63, ID.glass]]))
  p.slots.fill(null); p.slots[0] = { id: 'fishingrod', n: 1 }; realm.hear(p, ['look', Math.PI, -0.7]); p.aim.set(0, -0.62, 1).normalize(); use(); assert(p.line, 'the line is out')
  for (let n = 0; n < 900 && !(p.line?.bite > 0); n++) { run(0.1); stand(300.5, y, 60.5) } assert(p.line?.bite > 0, 'something bites'); realm.hear(p, ['use', 0, 1, 0]); assert(p.slots.some(s => s && s.id !== 'fishingrod'), 'and is caught'); assert.equal(p.line, null)
}
for (const id of ['netherite_sword', 'golden_helmet', 'potion_speed', 'fishingrod', 'mushroomstew']) assert(ITEMS[id], id)
console.log(`isles ok: ${NESTS.length} nests, ${HAMLETS.length} hamlets`)
