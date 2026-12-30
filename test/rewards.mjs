// node test/rewards.mjs: what the lords, the far chests and the admin's box give.
import assert from 'node:assert/strict'
import { FEATS } from '../src/world/feats.js'
import { LOOT, lootAt } from '../src/world/ground.js'
import { ONI, SHIP, SKY } from '../src/world/island.js'
import { LAIRS } from '../src/world/isles.js'
import { ITEMS, match, winged } from '../src/world/items.js'
import { ID } from '../src/world/land.js'
import { LORDS } from '../src/world/lords.js'
import { createRealm } from '../src/world/realm.js'

let now = 1e12
const realm = createRealm({ clock: () => now }), run = s => { for (let n = 0; n < s * 20; n++) { now += 50; realm.update(0.05) } }
realm.game.mobs.list.length = 0; realm.game.mobs.add = () => ({ pos: { x: 0, y: 0, z: 0 } })
const come = (name, admin) => { const mail = [], p = realm.join(null, news => mail.push(...news), name, undefined, false, null, admin); p.mail = mail; realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.safe = Infinity; return p }

// every lord has a feat, and a lair, or it would never count; each feat pays what it says, once
{
  const p = come('Ada'), n = id => [...p.slots, ...realm.game.drops.items.filter(o => !o.dead).map(o => o.stack)].reduce((n, s) => n + (s?.id === id ? s.n : 0), 0)
  const pays = (lord, ...ids) => {
    const gifts = FEATS.filter(f => ids.includes(f.id)).flatMap(f => f.gift), all = [...new Set(gifts.map(g => g[0]))], sum = id => gifts.reduce((n, g) => n + (g[0] === id ? g[1] : 0), 0)
    p.slots.fill(null, 0, 36); realm.game.drops.clear(); const had = p.feats.size, was = all.map(n); p.stats[`slew_${lord}`] = 1; run(4)
    assert.equal(p.feats.size, had + ids.length, lord); assert(ids.every(id => p.feats.has(id)), lord); all.forEach((id, i) => assert.equal(n(id) - was[i], sum(id), `${lord}: ${id}`))
    p.stats[`slew_${lord}`] = 1; run(3); all.forEach((id, i) => assert.equal(n(id) - was[i], sum(id), `${lord}: ${id}, once`))
  }
  for (const f of FEATS) if (!LORDS[f.id] && !['dragons', 'oni'].includes(f.id)) p.feats.add(f.id)
  for (const lord of Object.keys(LORDS).filter(n => !LORDS[n].becomes)) { assert(LAIRS.some(l => l.name === lord), lord); assert(FEATS.some(f => f.id === lord), lord) }
  run(2); assert(!p.feats.has('dragons') && !p.feats.has('oni'))
  pays('emberlord', 'emberlord'); pays('shukaku', 'shukaku'); pays('blackbeard', 'blackbeard'); pays('thundergod', 'thundergod')
  pays('firedragon', 'firedragon'); pays('frostdragon', 'frostdragon'); assert(!p.feats.has('dragons')); pays('earthdragon', 'earthdragon', 'dragons')
  assert.deepEqual(FEATS.filter(f => f.gift.some(g => g[0] === 'stormwings')).map(f => f.id), ['dragons'], 'one pair, for all three of them')
  pays('redoni', 'redoni'); pays('blueoni', 'blueoni'); pays('ogress', 'ogress'); assert(!p.feats.has('oni')); pays('shuten', 'shuten', 'oni')
  const kept = JSON.parse(JSON.stringify(realm.profile(p))); realm.leave(p); const mail = [], back = realm.join(kept, news => mail.push(...news), 'Ada'); realm.hear(back, ['ok', back.pin]); realm.hear(back, ['menu', 0]); run(3); realm.post(); assert(!mail.some(m => m[0] === 'feat'), 'not again after coming back'); realm.leave(back)
}
// which chest holds what
{
  for (const [name, list] of Object.entries(LOOT)) for (const [id, least, most, often] of list) { assert(ITEMS[id], `${name}: ${id}`); assert(least <= most && most <= ITEMS[id].max && often <= 1, `${name}: ${id}`) }
  assert.equal(lootAt(ONI.x, 30, ONI.z), 'oni'); for (const y of [12, 17, 29]) assert.equal(lootAt(ONI.x, y, ONI.z), 'room', 'below it stays as it was')
  assert.equal(lootAt(SKY.x, SKY.y + 1, SKY.z), 'sky'); assert.notEqual(lootAt(SKY.x, 24, SKY.z), 'sky')
  assert.equal(lootAt(SHIP.x + 26, 24, SHIP.z - 11), 'galley'); assert.notEqual(lootAt(SHIP.x + 31, 24, SHIP.z), 'galley'); assert.notEqual(lootAt(SHIP.x, 24, SHIP.z - 13), 'galley')
}
// the box in the ender chest of an admin: there, and full again whatever was taken; nobody else has one
{
  const p = come('Bo', true), other = come('Cy'), boxes = p => p.ender.filter(s => s?.id === 'shellbox'), full = s => s.in.filter(Boolean).length
  const [x, z] = [132, 206]; let h = 40; while (!realm.game.world.get(x, h - 1, z)) h--
  realm.game.world.set([[x, h, z, ID.enderchest]])
  const open = p => { realm.hear(p, ['shut', 1]); p.me.pos.set(x - 1.5, h, z + 0.5); p.head.set(x - 1.5, h + 1.62, z + 0.5); run(0.2); realm.hear(p, ['use', [x, h, z, 1], true, false, 4]); assert.equal(p.bag.kind, 'ender') }
  open(p); assert.equal(boxes(p).length, 1); const all = full(boxes(p)[0]); assert.equal(all, 18); for (const o of boxes(p)[0].in) if (o && !['arrow', 'goldenapple', 'cursemark', 'clonescroll'].includes(o.id)) assert(o.up?.unbreaking === 3 && o.up.mending || o.up?.infinity, `${o.id} is enchanted`); assert(boxes(p)[0].in.some(o => o?.id === 'storm_curseplate' && o.up.protection === 4)); open(p); assert.equal(boxes(p).length, 1, 'a full one is enough')
  p.ender[p.ender.indexOf(boxes(p)[0])] = null; open(p); assert.equal(full(boxes(p)[0]), all, 'taken out, there is a new one')
  boxes(p)[0].in[0] = null; open(p); assert(boxes(p).length === 1 && full(boxes(p)[0]) === all, 'one that was used is filled again')
  boxes(p)[0].in = [{ id: 'dirt', n: 5 }]; open(p); assert(boxes(p).length === 2 && boxes(p)[0].in[0].id === 'dirt', 'one with things of their own stays')
  boxes(p)[1].in = Array.from({ length: 27 }, () => ({ id: 'steak', n: 64 })); open(p); assert(boxes(p).length === 2 && full(boxes(p)[1]) === all, 'a full one of the former kind becomes a new one')
  boxes(p)[1].in = ['netherite_sword', 'netherite_pickaxe', 'netherite_axe', 'netherite_shovel', 'netherite_hoe', 'netherite_helmet', 'storm_chestplate', 'netherite_leggings', 'bow'].map(id => ({ id, n: 1 })); open(p); assert(boxes(p).length === 2 && full(boxes(p)[1]) === all && !boxes(p)[1].in.some(o => o?.id === 'storm_chestplate'), 'so does the last one, from before the curse mark')
  boxes(p)[1].in = [{ id: 'diamond', n: 64 }]; open(p); assert(boxes(p).length === 3 && boxes(p)[1].in[0].id === 'diamond', 'diamonds of their own stay')
  // the storm wings lie over the chestplate, not in the bag
  { const c = come('Di'); assert.equal(c.slots.length, 43); assert.equal(c.take({ id: 'stormwings', n: 1 }), 0); assert.equal(c.slots[41]?.id, 'stormwings'); assert(!c.slots.slice(0, 36).some(s => s?.id === 'stormwings')); assert.equal(realm.profile(c).slots[41]?.id, 'stormwings', 'and are kept'); assert.equal(c.take({ id: 'stormwings', n: 1 }), 0); const i = c.slots.findIndex((s, n) => n < 36 && s?.id === 'stormwings'); c.slots[37] = c.slots[i]; c.slots[i] = null; c.slots[41] = null; assert(winged(c.slots), 'they carry from the chest too'); assert.equal(c.life.armor(), 0); assert.equal(ITEMS.stormwings.armor.slot, 1); c.life.hurt(2, 'fell'); assert.equal(c.slots[37]?.id, 'stormwings', 'and never wear out') }
  open(other); assert.equal(boxes(other).length, 0)
}
// a power is given once. Who dies keeps what they wear and their power; great fruits in the bag lie in the ender chest, small ones and the rest on the ground. And one may give one's power away
{
  const p = come('Ed'), q = come('Flo'), at = o => o.me.pos.set(100, 40, 100), boss = { name: 'crocodile' }, has = (o, id) => o.slots.filter(s => s?.id === id).length; at(p); at(q); for (const o of [p, q]) { o.slots.fill(null); o.fresh = false; o.safe = 0 }
  realm.game.bequeath(p, boss); assert.equal(p.slots[42]?.id, 'sandfruit'); realm.game.bequeath(p, boss); assert.equal(has(p, 'sandfruit'), 1); p.slots[42] = null; realm.game.bequeath(p, boss); assert.equal(has(p, 'sandfruit'), 0, 'lost is lost: not again and again')
  const worn = { 36: 'netherite_helmet', 37: 'diamond_chestplate', 38: 'iron_leggings', 39: 'cursemark', 40: 'shield', 41: 'sandgourd', 42: 'sandfruit' }; for (const [i, id] of Object.entries(worn)) p.slots[i] = { id, n: 1 }
  p.slots[0] = { id: 'dragonfruit', n: 1 }; p.slots[1] = { id: 'trueflamefruit', n: 1 }; p.slots[2] = { id: 'flamefruit', n: 3 }; p.slots[3] = { id: 'diamond', n: 7 }; p.slots[4] = { id: 'netherite_boots', n: 1 }; p.ender.fill(null); realm.game.drops.clear(); p.stats.day_mark = realm.game.sky.days + 1; p.life.hp = 1; p.life.kill('was slain by a test'); assert(p.life.dead)
  for (const [i, id] of Object.entries(worn)) assert.equal(p.slots[i]?.id, id, `${id} stays on them`); assert.deepEqual(p.ender.filter(Boolean).map(s => s.id), ['dragonfruit', 'trueflamefruit']); assert.deepEqual(realm.game.drops.items.filter(o => !o.dead).map(o => o.stack.id).sort(), ['diamond', 'flamefruit', 'netherite_boots']); assert(!p.slots.slice(0, 5).some(Boolean))
  realm.hear(p, ['again']); realm.hear(p, ['ok', p.pin]); p.ender.fill({ id: 'dirt', n: 64 }); p.slots[0] = { id: 'dragonfruit', n: 1 }; p.life.kill('was slain by a test'); assert.equal(p.slots[0]?.id, 'dragonfruit', 'no room there: it stays with them'); realm.hear(p, ['again']); realm.hear(p, ['ok', p.pin])
  // the curse mark works in the other hand and beside the powers, and stays there over a night's sleep
  for (const i of [40, 42]) { const t = come('Ina'); t.slots[40] = t.slots[42] = null; t.slots[i] = { id: 'cursemark', n: 1 }; const kept = JSON.parse(JSON.stringify(realm.profile(t))); realm.leave(t); const u = realm.join(kept, () => {}, 'Ina'); assert.equal(u.slots[i]?.id, 'cursemark', `in slot ${i}`); assert(u.life.curse); realm.leave(u) }
  realm.hear(p, ['hand', 'constructor'])   // no name of ours
  // from hand to hand: thrown down and picked up. It has one owner, whatever the first one does then
  p.ender.fill(null); q.ender.fill(null); p.slots.fill(null); q.slots.fill(null); realm.game.drops.clear(); p.slots[42] = { id: 'sandfruit', n: 1 }; const all = id => has(p, id) + has(q, id) + [...p.ender, ...q.ender].filter(s => s?.id === id).length + realm.game.drops.items.filter(o => !o.dead && o.stack.id === id).length, still = (secs, who) => { for (let n = 0; n < secs * 20; n++) { p.me.pos.set(150, 40, 100); q.me.pos.set(150, 40, 130); for (const o of [p, q]) { o.fresh = false; o.pin = 0 } const o = realm.game.drops.items.find(o => !o.dead); if (o && who) who.me.pos.copy(o.pos); now += 50; realm.update(0.05) } }
  still(0.2); realm.hear(p, ['bag']); realm.hear(p, ['move', ['toss', 's42', true]]); realm.hear(p, ['shut']); assert.equal(p.slots[42], null); assert.equal(all('sandfruit'), 1); still(4, q); assert.equal(q.slots[42]?.id, 'sandfruit', 'whoever picks it up is its owner'); assert.equal(all('sandfruit'), 1)
  p.life.dead = null; p.life.kill('was slain by a test'); realm.hear(p, ['again']); realm.hear(p, ['ok', p.pin]); still(2); realm.game.bequeath(p, boss); still(2); assert.equal(has(p, 'sandfruit') + p.ender.filter(s => s?.id === 'sandfruit').length, 0, 'nothing comes back to who gave it away'); assert.equal(all('sandfruit'), 1); assert.equal(q.slots[42]?.id, 'sandfruit')
  // a prize for whose bag is full lies on the ground: somebody else may take it, and there is no second one
  const r = come('Gus'); r.fresh = false; r.slots.fill(null); for (let i = 0; i < 36; i++) r.slots[i] = { id: 'dirt', n: 64 }; r.slots[42] = { id: 'dragonfruit', n: 1 }; for (const f of FEATS) if (f.id !== 'crocodile') r.feats.add(f.id); r.stats.slew_crocodile = 1; realm.game.drops.clear(); for (let n = 0; n < 100; n++) { r.me.pos.set(150, 40, 160); r.pin = 0; r.fresh = false; now += 50; realm.update(0.05) } assert.equal(realm.game.drops.items.filter(o => !o.dead && o.stack.id === 'sandfruit').length + has(r, 'sandfruit'), 1, 'one prize')
}
assert.equal(match([null, 'shell', null, null, 'chest', null, null, 'shell', null], 3)?.id, 'shellbox', 'shell, chest, shell')
console.log('rewards ok'); process.exit(0)
