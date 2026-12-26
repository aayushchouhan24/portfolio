// node test/isles.mjs: the other islands. What people built stays, a world kept before there were any is taken over, chests fill again, people and monsters come, and one can fish, brew and enchant.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { ITEMS } from '../src/world/items.js'
import { HAMLETS, MONUMENTS, NESTS, THRONE, TREASURES } from '../src/world/isles.js'
import { ISLES, MAIN, isleOf, mainland } from '../src/world/island.js'
import { SEA } from '../src/world/spot.js'

let now = 1e12
const { ID } = L, make = memory => createRealm({ clock: () => now, memory }), realm = make(), { world, mobs, ground } = realm.game
const come = r => { const p = r.join(null, () => {}, 'Ada'); r.hear(p, ['ok', p.pin]); r.hear(p, ['menu', 0]); p.safe = 0; p.fresh = false; return p }
const p = come(realm), run = s => { for (let n = 0; n < s * 20; n++) { now += 50; realm.update(0.05) } }, stand = (x, y, z) => { p.me.pos.set(x, y, z); p.head.set(x, y + 1.62, z); p.high = p.base = y; p.air = 0 }

// the lands: outside the corner of the first one, and high enough to live on
for (const [id, i] of Object.entries(ISLES)) for (const p of [i, ...i.flat]) { assert(!['sea', 'main'].includes(isleOf(p.x, p.z)), id); let y = 60; while (!world.get(p.x, y, p.z)) y--; assert(y > SEA, `${id} is above the water`) }
for (const kind of ['ember', 'dunes', 'frost', 'jungle', 'shroom']) assert.equal(isleOf(ISLES[kind].x, ISLES[kind].z), kind)
{ let land = 0, all = 0; for (let z = 0; z < L.W; z += 4) for (let x = 0; x < L.W; x += 4) if (!mainland(x, z)) { all++; if (isleOf(x, z) !== 'sea') land++ } assert(land / all > 0.55, 'a continent, not islands') }
for (const [x, y, z] of NESTS) { assert(!mainland(x, z)); assert.equal(world.get(x, y, z), ID.spawner, `a nest at ${x} ${y} ${z}`) }

// a world kept when there was only the first island
{
  const old = (x, y, z) => x + z * MAIN + y * MAIN * MAIN, c = old(100, 40, 101), chest = Array(27).fill(null); chest[3] = { id: 'diamond', n: 5 }
  const r = make({ epoch: '1234.4', cells: Uint32Array.from([c * 256 + ID.brick, old(101, 40, 101) * 256 + ID.chest]), chests: [[old(101, 40, 101), chest]], ovens: [], signs: [[c, 'hello']], broken: [], time: 0.3, days: 4 })
  assert.equal(r.game.world.get(100, 40, 101), ID.brick); assert.equal(r.game.world.get(101, 40, 101), ID.chest); assert.equal(r.game.ground.chests.get(L.at(101, 40, 101))[3].n, 5); assert.equal(r.game.ground.signs.get(L.at(100, 40, 101)), 'hello')
}
// a world kept when there were round islands: every build stands in its place, on ground, with nothing grown into it, and its chest is full
{
  const { before } = await import('../src/world/before.js'), { island } = await import('../src/world/island.js'), { tall } = island(), chest = Array(27).fill(null); chest[0] = { id: 'diamond', n: 7 }
  const spots = [[150, 372], [446, 300], [404, 446], [300, 122], [196, 300], [330, 484]], cells = [], y0 = (x, z) => Math.floor(before(x, z)) + 1
  for (const [x, z] of spots) for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) if (i % 4 === 0 || k % 4 === 0 || j === 3) cells.push([x + i, y0(x, z) + j, z + k, ID.planks])
  for (const [x, z] of spots) cells.push([x + 2, y0(x, z), z + 2, ID.chest]); cells.push([150, 58, 380, 0], [128, 40, 190, ID.brick])
  const r = make({ epoch: 'isles.1', cells: Uint32Array.from(cells, ([x, y, z, id]) => L.at(x, y, z) * 256 + id), chests: spots.map(([x, z]) => [L.at(x + 2, y0(x, z), z + 2), chest]), ovens: [], signs: [], broken: [], boats: [[330.5, 24.4, 200.5, 0]], time: 0.3, days: 4 }), { world: w, ground: g } = r.game
  for (const [x, y, z, id] of cells) if (id) assert.equal(w.get(x, y, z), id, `${x} ${y} ${z}`)
  let moved = 0; for (const [x, z] of spots) { const y = y0(x, z); moved = Math.max(moved, Math.abs(tall[x + z * L.W] + 1 - y)); assert.equal(g.chests.get(L.at(x + 2, y, z + 2))[0].n, 7); for (let j = 1; j < 3; j++) assert.equal(w.get(x + 2, y + j, z + 2), 0, 'room inside'); assert(w.get(x + 2, y - 1, z + 2), 'ground below'); assert(!w.get(x + 2, y + 5, z + 2), 'sky above') }
  assert(moved > 1, 'the ground there is another now'); const twice = make(r.keep()); for (const [x, y, z, id] of cells) if (id) assert.equal(twice.game.world.get(x, y, z), id)
  console.log(`carried over: ${cells.length} cells became ${r.keep().cells.length}`)
}
// a chest that was always there gives each player something once, and the next one something new days later; what people put down stays theirs
{
  let c = 0; while (!/^Chest/.test(L.BLOCKS[world.land.blocks[c]].name) || mainland(c % L.W, Math.floor(c / L.W) % L.W)) c++
  const spot = { x: c % L.W, y: Math.floor(c / L.W / L.W), z: Math.floor(c / L.W) % L.W, id: ID.chest }, eve = come(realm), count = who => ground.opens(spot, who)[1].filter(Boolean).length
  for (let k = 0; k < 9 && !count(p); k++) { ground.chests.clear(); p.looted.clear() } assert(count(p)); const slots = ground.chests.get(c); slots.fill(null); slots[0] = { id: 'dirt', n: 9 }
  now += 9 * 864e5; assert.equal(count(p), 1, 'not twice for the same player'); for (let k = 0; k < 9 && count(eve) < 2; k++) { eve.looted.clear(); now += 5 * 864e5 } assert(count(eve) > 1, 'something for somebody new'); assert.deepEqual(slots[0], { id: 'dirt', n: 9 })
  slots.fill(null); assert.equal(count(eve), 0); assert(JSON.parse(JSON.stringify(realm.profile(p))).looted.includes(c)); realm.leave(eve)
  world.set([[300, 50, 300, ID.chest]]); ground.chests.set(L.at(300, 50, 300), Array(27).fill(null)); p.looted.clear(); now += 9 * 864e5; assert(!ground.opens({ x: 300, y: 50, z: 300, id: ID.chest }, p)[1].some(Boolean), 'what people put down is theirs')
}
// no golem mends the other islands. What was built there comes back days later, when nobody is near, and not where somebody has built
{
  const [h, k] = HAMLETS, a = [h.x - 2, h.y, h.z - 2], b = [k.x - 2, k.y, k.z - 2], { wild } = realm.repair, c = at => L.at(...at), was = world.get(...a), whole = L.built[c(a)] && L.built[c(b)]; assert(whole, 'part of the village')
  wild.clear(); stand(128.5, 40, 190.5); world.set([[128, 39, 190, ID.stone]]); realm.repair.broken.clear(); ground.dig([a, b], null, false, p); assert.equal(realm.repair.broken.size, 0); assert.equal(wild.size, 2); world.set([[b[0] + 1, b[1] + 1, b[2], ID.brick]])
  run(3); assert.equal(world.get(...a), 0, 'not yet'); now += 3 * 864e5; stand(a[0] + 9, 70, a[2]); run(2); assert.equal(world.get(...a), 0, 'not while somebody is near')
  const again = make(realm.keep()); assert.equal(again.repair.wild.size, 1, 'known after a restart'); stand(128.5, 40, 190.5); run(3); assert.equal(world.get(...a), was, 'it stands again'); assert.equal(world.get(...b), 0, 'somebody lives here now'); assert.equal(wild.size, 0)
}
// people live in the hamlets
for (const h of HAMLETS) { world.set([[h.x + 6, h.y + 20, h.z + 6, ID.glass]]); p.life.god = true; for (let n = 0; n < 40; n++) { stand(h.x + 6.5, h.y + 21, h.z + 6.5); run(1) } const who = mobs.list.filter(m => m.by === h).map(m => m.job).sort(); assert.deepEqual(who, [...h.who].sort()) }
// animals come to the meadows by themselves
{ const { x, z } = ISLES.meadow; let y = 62; while (!world.get(x, y, z)) y--; for (let n = 0; n < 30; n++) { realm.game.sky.time = 0.25; stand(x + 0.5, y + 1.2, z + 0.5); run(1) } assert(mobs.list.some(m => m.kind.tame && Math.hypot(m.pos.x - x, m.pos.z - z) < 64), 'animals') }
// monsters where they belong
{
  p.life.god = false; const [x, y, z, name] = NESTS.find(n => n[3] === 'blaze'); for (let n = 0; n < 4; n++) { p.life.hp = 20; stand(x + 3.5, y, z + 0.5); run(0.6) } assert(mobs.list.some(m => m.name === name), 'fire comes out of its cage')
  for (let n = 0; n < 4; n++) { p.life.hp = 20; stand(THRONE[0] + 0.5, THRONE[1] - 2, THRONE[2] + 7.5); run(0.4) } const lord = mobs.list.filter(m => m.name === 'emberlord'); assert.equal(lord.length, 1); mobs.hurt(lord[0], 999, null, 0, p); assert(lord[0].dying)
  for (const m of MONUMENTS) { for (let n = 0; n < 4; n++) { p.life.hp = 20; p.life.air = 10; stand(m.x - 3.5, m.y + 1, m.z + 6.5); run(0.4) } assert(mobs.list.some(o => o.name === 'guardian' && Math.hypot(o.pos.x - m.x, o.pos.z - m.z) < 25), 'the monument is guarded') }
  assert(TREASURES.length > 5); for (const [x, y, z] of TREASURES) { assert.equal(world.get(x, y, z), ID.chest); assert(world.get(x, y + 1, z)); assert.equal(world.get(x, y + 3, z), ID.gravel, 'the cross above it') }
}
// kelp stands in water, and leaves water
{ let c = 0; while (world.land.blocks[c] !== ID.kelp || world.land.blocks[c + L.W * L.W] === ID.kelp) c++; const at = [c % L.W, Math.floor(c / L.W / L.W), Math.floor(c / L.W) % L.W]; ground.dig([at], null, false, p); assert.equal(world.get(...at), ID.water); run(2); assert.equal(world.get(at[0], at[1] - 1, at[2]) !== ID.air, true) }
// enchanting costs levels and lapis, and stays on the thing through a restart
{
  mobs.list.length = 0; const y = 50, table = () => { p.aim.set(0, -0.35, 1).normalize(); run(0.1); stand(300.5, y, 60.5); realm.hear(p, ['use', [300, y, 62, 5], 1, 0]) }; world.set([[300, y - 1, 60, ID.stone], [300, y, 62, ID.enchanter]]); stand(300.5, y, 60.5)
  p.slots.fill(null); p.slots[0] = { id: 'diamond_sword', n: 1 }; p.slots[1] = { id: 'lapis', n: 4 }; p.slot = 0; p.life.level = 1; p.seed = 7
  const put = () => p.bag.box.slots[0]; table(); assert.equal(p.bag.kind, 'enchant'); assert.equal(put().id, 'diamond_sword', 'what they hold lies on it'); assert.equal(p.slots[0], null); assert(realm.profile(p).slots.some(s => s?.id === 'diamond_sword'), 'and is kept if the server stops now')
  const charm = i => realm.hear(p, ['move', ['charm', i]]); charm(2); assert(!put().up, 'the third asks for more'); p.life.level = 30; charm(0); assert(put().up, 'enchanted'); assert.equal(p.life.level, 29); assert.equal(p.slots[1].n, 3)
  charm(9); charm('x'); assert.equal(p.life.level, 29); const { up } = put(); realm.hear(p, ['shut']); assert.deepEqual(p.slots.find(s => s?.id === 'diamond_sword').up, up, 'it comes back into the bag')
  assert.deepEqual(JSON.parse(JSON.stringify(realm.profile(p))).slots.find(s => s?.id === 'diamond_sword').up, up)
}
// shelves count two steps from the table, up to fifteen, and not behind something
{
  const news = [], q = realm.join(null, n => news.push(...n), 'Eve'), shelf = []; realm.hear(q, ['ok', q.pin]); realm.hear(q, ['menu', 0]); q.safe = 0; q.life.god = true
  for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) for (const j of [0, 1]) { if (Math.max(Math.abs(i), Math.abs(k)) === 2) shelf.push([400 + i, 58 + j, 400 + k, ID.bookshelf]); else if (i || k) shelf.push([400 + i, 58 + j, 400 + k, 0]) }
  const seen = more => { world.set([[400, 58, 400, ID.enchanter], [400, 57, 401, ID.stone], ...shelf, ...more]); q.me.pos.set(400.5, 58, 401.5); q.head.set(400.5, 59.62, 401.5); q.aim.set(0, -0.75, -0.66).normalize(); q.high = q.base = 58; q.slots[q.slot] = { id: 'diamond_sword', n: 1 }; news.length = 0; realm.hear(q, ['use', [400, 58, 400, 4], 1, 0]); realm.post(); const n = /"shelves":(\d+)/.exec(JSON.stringify(news)); realm.hear(q, ['shut']); q.slots.fill(null); run(0.2); return n && +n[1] }
  assert.equal(seen([]), 15); assert.equal(seen(shelf.filter(c => c[3]).slice(4).map(c => [...c.slice(0, 3), 0])), 4); realm.leave(q)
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
