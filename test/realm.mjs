// node test/realm.mjs: the shared world without a page. Two honest players, and one who cheats.
import assert from 'node:assert/strict'
import { blocked, glide } from '../src/world/body.js'
import { curse } from '../src/world/repair.js'
import * as L from '../src/world/land.js'
import { ITEMS } from '../src/world/items.js'
import { SEA, SPAWN, PORTAL } from '../src/world/spot.js'
import { SECRETS } from '../src/world/tale.js'
import { landing } from '../src/world/landing.js'
import { GATE, STOPS, course, bendOf, over, skyOver, stationAt, stationOf } from '../src/world/stations.js'
import { createRealm } from '../src/world/realm.js'
import { FEATS } from '../src/world/feats.js'
import { OPERATOR, quoted } from '../src/world/commands.js'
import { suggest } from '../src/game/chat.js'

let now = 5 * 432e5 + 1000
const { ID } = L, make = memory => createRealm({ clock: () => now, memory }), realm = make(), inbox = p => p.mail
const come = (known, name = 'Test') => { const mail = [], p = realm.join(known, news => mail.push(...news), name); p.mail = mail; realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.safe = 0; if (!known) for (const f of FEATS) p.feats.add(f.id); return p }   // rewards would get in the way: they have a test of their own
const run = s => { for (let n = 0; n < s * 20; n++) { now += 50; realm.update(0.05); if (n % 2) realm.post() } }
const last = (p, what) => p.mail.findLast(m => m[0] === what), set = (...c) => realm.game.world.set([c]), get = (...c) => realm.game.world.get(...c)
const a = come(null, 'Ada'), b = come(null, 'Bo')
const { add } = realm.game.mobs; realm.game.mobs.list.length = 0; realm.game.mobs.add = () => ({ pos: { x: 0, y: 0, z: 0 } })   // quiet; a golem may still ask for one
run(1)
assert.equal(a.slots[8].id, 'guide'); assert.equal(a.slots[7].id, 'enderchest')
assert(last(a, 'hello')[1].cells.length > 1000, 'ore that can be seen is told'); assert(b.told.has(`p${a.id}`))
// each knows who else is here, and where
{ run(1.2); const folk = last(a, 'you') && a.mail.findLast(m => m[0] === 'you' && m[1].folk)[1].folk; assert.deepEqual(folk, [[b.id, 'Bo', 0, Math.round(b.me.pos.x), Math.round(b.me.pos.z)]]); realm.hear(b, ['menu', 2]); run(1.2); assert.deepEqual(a.mail.findLast(m => m[0] === 'you' && m[1].folk)[1].folk, [[b.id, 'Bo', 2]]); realm.hear(b, ['menu', 0]); run(1.2) }
// ore nobody can see is never told
{
  const told = new Set(); const { cells } = last(a, 'hello')[1]; for (let i = 0, c = 0; i < cells.length; i += 2) told.add(c += cells[i])
  let hidden = 0
  for (let y = 2; y < 40; y++) for (let z = 1; z < 255; z++) for (let x = 1; x < 255; x++) if (L.ORES.has(get(x, y, z))) { const seen = L.SIDES.some(({ n }) => L.BLOCKS[get(x + n[0], y + n[1], z + n[2])].see); assert.equal(told.has(L.at(x, y, z)), seen); if (!seen) hidden++ }
  assert(hidden > 5000)
}
// legs: walking is fine, flying, hanging and walking through walls are not
const step = (p, dx, dy, dz, ms = 100, flags = 0) => { now += ms; const { x, y, z } = p.me.pos; realm.hear(p, ['go', x + dx, y + dy, z + dz, 0, 0, 0, flags]); const ok = !p.pin; if (p.pin) realm.hear(p, ['ok', p.pin]); return ok }
a.me.pos.set(128.5, L.H - 1, 206.5); let y = 40; while (!realm.game.world.get(128, y - 1, 206)) y--; a.me.pos.y = y; a.base = y
for (let i = 0; i < 10; i++) assert(step(a, 0.4, 0, 0), `honest step ${i}`)
assert(!step(a, 12, 0, 0), 'too far'); let fast = 0; for (let i = 0; i < 20; i++) fast += step(a, 0, 0, 1.5); assert(fast < 12, `too fast ${fast}`)
a.me.pos.set(128.5, y, 206.5); run(1); assert(!step(a, 0, 3, 0), 'too high')
a.base = y; a.air = 0; assert(step(a, 0, 1.2, 0), 'a jump'); for (let i = 0; i < 12; i++) step(a, 0, 0, 0); assert(a.me.pos.y < y + 0.2, 'nobody hangs in the air')
a.me.pos.set(128.5, y, 206.5); a.high = y; a.air = 0; run(1); set(129, y, 206, ID.stone); set(129, y + 1, 206, ID.stone); assert(!step(a, 0.6, 0, 0), 'into a wall'); assert(!step(a, 1.6, 0, 0, 400), 'through a wall')
realm.hear(a, ['go', NaN, 0, 0, 0, 0, 0, 0]); realm.hear(a, ['go', '1', {}, null]); assert(Number.isFinite(a.me.pos.x))
// a page that stutters (4 frames a second, a tenth lived in each) may jump; one that hops on tells us of every landing; a late bunch of steps is fine
{
  const hop = ms => { let up = 0, v = 9, ok = true; while (up >= 0) { const was = up; for (let i = 0; i < 12; i++) { v -= 29 / 120; up += v / 120 } ok = step(a, 0, Math.max(0, up) - was, 0, ms) && ok } return ok }
  a.me.pos.set(128.5, y, 206.5); a.base = a.high = y; a.air = 0; run(1); for (let i = 0; i < 5; i++) assert(hop(250), 'a jump in a stutter'); for (let i = 0; i < 5; i++) assert(hop(100), 'hop on')
  now += 1400; for (let i = 0; i < 14; i++) assert(step(a, 0, 0, i < 7 ? 0.5 : -0.5, 0), 'a late bunch')
  // the trip that we missed because they were in the air: the ship still lets them down where their page says
  const at = landing(get, SECRETS[5]).at; a.gone = false; a.calm = 99; a.air = 0.5; realm.hear(a, ['back', ...at]); assert.deepEqual(a.me.pos.toArray(), at); realm.hear(a, ['ok', a.pin])
  a.air = 0.5; realm.hear(a, ['gate', 1]); assert(a.gone, 'gone, though in the air'); realm.hear(a, ['back']); assert(!a.gone); realm.hear(a, ['ok', a.pin])
  a.calm = 99; a.me.pos.set(128.5, y, 206.5); a.base = a.high = y; a.air = 0; assert(step(a, 0, 0, 0))
}
// digging takes its time, and only what is near
const dig = (p, c, wait) => { realm.hear(p, ['mine', ...c]); run(wait); realm.hear(p, ['dig', ...c, 1]); return get(...c) === ID.air }
a.aim.set(1, 0, 0); a.firm = true
assert(!dig(a, [129, y, 206], 0.5), 'too quick'); assert(!dig(a, [100, 0 + 9, 206], 5), 'too far')
assert(dig(a, [129, y + 1, 206], 7.6), 'by hand, in 7.5 seconds')
realm.hear(a, ['dig', 129, y, 206, 1]); assert.equal(get(129, y, 206), ID.stone, 'never begun')
// building needs the thing, and nobody in the way
a.slots[0] = { id: 'dirt', n: 2 }; a.slot = 0; run(0.2)
realm.hear(a, ['use', [129, y, 206, 2], true, false, 2]); assert.equal(get(129, y + 1, 206), ID.dirt); assert.equal(a.slots[0].n, 1)
a.slots[0] = null; run(0.2); realm.hear(a, ['use', [129, y + 1, 206, 2], true, false, 3]); assert.equal(get(129, y + 2, 206), ID.air, 'from nothing')
// moving things about never makes more of them
{
  const sum = p => [...p.slots, ...p.ender, p.bag.carried, ...p.bag.grid, ...realm.game.drops.items.filter(o => !o.dead).map(o => o.stack)].reduce((n, s) => n + (s ? s.n : 0), 0)
  b.slots[0] = { id: 'dirt', n: 64 }; b.slots[1] = { id: 'dirt', n: 10 }; realm.hear(b, ['bag', 1])
  const before = sum(b), cells = [...Array(43).keys()].map(i => `s${i}`).concat('g0', 'g1', 'g3', 'g9', 'b0', 'out', 'x', '', null, 's-1', 's1e1', '__proto__')
  for (let i = 0; i < 4000; i++) { const c = cells[Math.floor(Math.random() * cells.length)]; realm.hear(b, ['move', [['click', c, i % 3], ['key', c, i % 11], ['click', c, 0], ['out', 0], ['lay', i % 300, 1], ['any', 'diamond', 1], ['deal', i % 9, 1], ['nothing']][i % 8], i]) }
  realm.hear(b, ['shut', 1]); assert.equal(sum(b), before); assert(!b.slots.some(s => s?.id === 'diamond'))
}
// the ender chest: each sees their own
{
  const [x, z] = [132, 206]; let h = 40; while (!get(x, h - 1, z)) h--
  set(x, h, z, ID.enderchest)
  for (const p of [a, b]) { p.me.pos.set(x - 1.5, h, z + 0.5); p.head.set(x - 1.5, h + 1.62, z + 0.5); run(0.2); realm.hear(p, ['use', [x, h, z, 1], true, false, 4]); assert.equal(p.bag.kind, 'ender', p.name) }
  a.slots[3] = { id: 'diamond', n: 5 }; realm.hear(a, ['move', ['click', 's3', 2], 5]); assert(a.ender.some(s => s?.id === 'diamond')); assert(!b.ender.some(s => s?.id === 'diamond'))
  realm.hear(a, ['shut', 6]); realm.hear(b, ['shut', 6])
  a.slot = 0; a.slots[0] = null; a.firm = true; assert(dig(a, [x, h, z], 4.2), 'taken back by hand'); run(1)
}
// players can fight: near, in sight, not in the first seconds, and a shield helps
{
  let h = 40; while (!get(140, h - 1, 206)) h--
  const stand = (p, x, dx) => { p.me.pos.set(x, h, 206.5); p.head.set(x, h + 1.62, 206.5); p.aim.set(dx, 0, 0); p.life.hp = 20 }, blow = () => { run(1); stand(a, 140.5, 1); const was = b.life.hp; realm.hear(a, ['hit', b.id, 'p', 1]); return was - b.life.hp }
  for (const y of [h, h + 1]) for (const x of [140, 141, 142, 143, 144, 145, 146, 147, 148]) set(x, y, 206, ID.air)
  a.slot = b.slot = 1; a.slots[1] = b.slots[1] = null; b.slots[36] = b.slots[37] = b.slots[38] = b.slots[39] = null
  stand(b, 142.5, -1); b.safe = realm.game.time + 3; assert.equal(blow(), 0, 'spared at first'); run(3)
  stand(b, 142.5, -1); assert(blow() > 0, 'a blow'); run(1); b.calm = 99; realm.hear(b, ['menu', 1]); stand(b, 142.5, -1); assert(blow() > 0, 'a menu is no shelter'); realm.hear(b, ['menu', 2]); b.calm = 99; stand(b, 142.5, -1); assert.equal(blow(), 0, 'in the film nobody can be hit'); realm.hear(b, ['menu', 0]); b.safe = 0; stand(b, 148.5, -1); assert.equal(blow(), 0, 'too far'); stand(b, 142.5, -1); set(141, h, 206, ID.stone); set(141, h + 1, 206, ID.stone); assert.equal(blow(), 0, 'through a wall'); set(141, h, 206, ID.air); set(141, h + 1, 206, ID.air)
  realm.hear(a, ['hit', a.id, 'p', 1]); assert.equal(a.life.hp, 20, 'nobody hits themself')
  b.life.hp = 1; run(1); stand(a, 140.5, 1); stand(b, 142.5, -1); b.life.hp = 1; realm.hear(a, ['hit', b.id, 'p', 1]); run(0.1); assert(b.life.dead); assert(a.mail.some(m => m[0] === 'line' && m[1] === 'Bo was slain by Ada')); assert(b.mail.some(m => m[0] === 'line' && m[1] === 'Bo was slain by Ada'), 'everybody reads it'); realm.hear(b, ['again']); realm.hear(b, ['ok', b.pin]); assert(b.safe > realm.game.time)
  a.slots[1] = null
}
// whoever found every station has half-worn wings and a stack of rockets: they carry far, but not up by themselves, they wear, and only with them on may one fly
{
  const { SECRETS } = await import('../src/world/tale.js'), c = come('Wing'), go = (x, y, z, pose) => { now += 50; realm.hear(c, ['go', x, y, z, -Math.PI / 2, 0, pose, 0, 0]) }, high = 100
  for (const s of SECRETS.slice(1)) c.remember(s.x, s.y, s.z); run(6); const has = id => c.slots.find(s => s?.id === id); assert(has('diamond_chestplate') && !has('elytra'), 'not before the last one'); c.remember(SECRETS[0].x, SECRETS[0].y, SECRETS[0].z); run(6)   // one reward a second
  assert.equal(has('elytra').wear, 216); assert.equal(has('firework').n, 64); assert(!has('rocket')); run(0.1)
  const wings = c.slots.findIndex(s => s?.id === 'elytra'), full = c.slots.findIndex(s => s?.id === 'firework'); c.slots[37] = c.slots[wings]; if (wings !== 37) c.slots[wings] = null; const pack = c.slots[full]; c.slots[full] = null; c.slots[5] = pack
  realm.hear(c, ['ok', c.pin]); c.me.pos.set(20, high, 20); c.high = c.base = high; c.air = 0; c.life.hp = 20
  const v = { x: 0, y: 0, z: 0 }, at = { x: 20, y: high, z: 20 }, aim = { x: 1, y: 0, z: 0 }, pins = c.pins
  c.slot = 5; for (let i = 0; i < 100; i++) { glide(v, aim, 0.05, i > 20 && i < 44); if (i === 21) { realm.hear(c, ['use', null, 1, 0, 1]); assert.equal(c.slots[5].n, 63, 'one is used up') } at.x += v.x * 0.05; at.y += v.y * 0.05; go(at.x, at.y, 20, 4) }
  assert(c.slots[37].wear > 216, 'flying wears them'); assert.equal(c.pins, pins, 'the world lets them fly'); assert(c.me.pos.x > 80 && c.me.pos.y < high && c.me.pos.y > 75, `${c.me.pos.x} ${c.me.pos.y}`); assert(c.high - c.me.pos.y < 0.01, 'and no hard landing')
  const up = { x: 10, y: 0, z: 0 }; let y = 0; for (let i = 0; i < 400; i++) { glide(up, { x: 0.8, y: 0.6, z: 0 }, 0.05, false); y += up.y * 0.05 } assert(y < 0, 'nobody climbs without a rocket')
  c.slots[37] = null; const was = c.me.pos.x; go(was + 1, at.y, 20, 4); assert.equal(c.me.pos.x, was, 'no wings, no flight'); realm.leave(c)
}
// who tells a story turns to whoever is near, and stays
{
  const c = come('Near'), t = add('teller', 150.5, 50, 150.5, { tale: 'x', home: [150.5, 50, 150.5] }); set(150, 49, 150, ID.stone)
  for (const [i, k] of [[10, 0], [0, 10], [-7, -7]]) { for (let n = 0; n < 40; n++) { c.me.pos.set(150.5 + i, 50, 150.5 + k); c.head.set(150.5 + i, 51.6, 150.5 + k); run(0.1) } assert(-Math.sin(t.yaw) * i - Math.cos(t.yaw) * k > 9.5, `turned away: ${t.yaw}`); assert(Math.abs(t.look[0]) < 0.2) }
  assert(t.pos.distanceTo({ x: 150.5, y: 50, z: 150.5 }) < 0.3); set(150, 49, 150, ID.air); realm.game.mobs.list.splice(realm.game.mobs.list.indexOf(t), 1); realm.leave(c)
}
// a boat floats, carries one, lets them out and is kept; a pearl takes its thrower along; an enderman minds only who stares
{
  const { mobs, drops } = realm.game; mobs.add = add
  const water = [...Array(200 * 200).keys()].map(i => [20 + i % 200, 20 + Math.floor(i / 200)]).find(([x, z]) => [-3, 0, 3].every(i => [-3, 0, 3].every(k => get(x + i, SEA, z + k) === ID.water && get(x + i, SEA - 2, z + k) === ID.water))), [x, z] = water
  const put = (p, x, y, z, dx, dy, dz) => { p.me.pos.set(x, y, z); p.head.set(x, y + 1.62, z); p.aim.set(dx, dy, dz).normalize(); p.life.hp = 20 }
  put(a, x + 0.5, SEA + 2, z + 0.5, 0.3, -1, 0); a.slot = 0; a.slots[0] = { id: 'boat', n: 1 }; run(1)
  put(a, x + 0.5, SEA + 2, z + 0.5, 0.3, -1, 0); realm.hear(a, ['use', null, 1, 0, 1]); assert(!a.slots[0], 'the boat is used up')
  const boat = mobs.list.find(m => m.kind.boat); assert(boat, 'a boat'); run(3); assert(boat.pos.y > SEA + 0.4 && boat.pos.y < SEA + 1, `it floats: ${boat.pos.y}`)
  put(a, x + 1.5, SEA + 1, z + 0.5, -1, -1, 0); realm.hear(a, ['touch', boat.uid, 2]); assert.equal(a.boat, boat); realm.hear(a, ['ok', a.pin])
  realm.hear(b, ['touch', boat.uid, 2]); assert.equal(boat.rider, a, 'one seat')
  const { x: from, y } = a.me.pos; for (let i = 1; i <= 10; i++) { run(0.1); realm.hear(a, ['go', boat.pos.x + 0.1, y, boat.pos.z, 0, 0, 3, 0, 1]) }
  assert(Math.abs(a.me.pos.x - from - 1) < 0.01 && boat.pos.x === a.me.pos.x && boat.yaw === 1, `they go together: ${a.me.pos.x - from}`)
  assert.equal(realm.keep().boats.length, 1); realm.hear(a, ['alight', 3]); assert(!a.boat && !boat.rider); realm.hear(a, ['ok', a.pin])
  for (let i = 0; i < 4; i++) mobs.hurt(boat, 1, null, 0, a); run(0.1); assert(!mobs.list.includes(boat)); assert(drops.items.some(o => o.stack.id === 'boat'), 'it can be taken along')
  let h = 40; while (!get(140, h - 1, 206)) h--
  for (let i = 134; i < 156; i++) for (const y of [h, h + 1, h + 2, h + 3]) set(i, y, 206, ID.air)
  put(a, 136.5, h, 206.5, 1, 0.1, 0); a.life.sore = 0; a.slots[41] = null; a.slots[0] = { id: 'enderpearl', n: 2 }; run(1); put(a, 136.5, h, 206.5, 1, 0.1, 0); realm.hear(a, ['use', null, 1, 0, 4]); run(3)
  assert.equal(a.slots[0].n, 1); assert(a.me.pos.distanceTo({ x: 136.5, y: h, z: 206.5 }) > 6, 'the pearl took them along'); assert(a.life.hp < 20, 'and it hurt'); realm.hear(a, ['ok', a.pin])
  const e = mobs.add('enderman', 145.5, h, 206.5), look = on => { e.pos.set(145.5, h, 206.5); e.v.set(0, 0, 0); e.angry = false; put(a, 139.5, h, 206.5, 6, on ? 1.03 : -2, 0); a.calm = 0 }, sky = realm.game.sky; sky.rain = 0
  put(b, 20, 60, 20, 0, 0, 1)
  look(false); run(0.6); assert(!e.angry, 'it lets us be'); for (let i = 0; i < 12; i++) { const was = e.angry; if (!was) look(true); run(0.05); if (e.angry) break } assert(e.angry, 'not when we stare')
  mobs.list.splice(mobs.list.indexOf(e), 1); mobs.add = () => ({ pos: { x: 0, y: 0, z: 0 } }); a.slots[0] = null; a.life.hp = 20; run(1)
}
// the buildings give fakes; what a player builds of the real thing stays real, also after a restart; a chest that is broken does not come back full
{
  const now = 1e12, own = createRealm({ clock: () => now }), { world, ground } = own.game, p = own.join(null, () => {}, 'Muskan'), pick = { id: 'diamond_pickaxe', n: 1 }, find = id => { const c = world.land.blocks.indexOf(id); return [c % L.W, Math.floor(c / L.W / L.W), Math.floor(c / L.W) % L.W] }, got = c => { own.game.drops.clear(); ground.dig([c], pick, false, p); return own.game.drops.items.map(d => d.stack.id) }
  for (const name of ['diamondblock', 'goldblock', 'ironblock', 'copperblock', 'rawironblock']) { assert(!world.land.blocks.includes(ID[name]), name); assert.deepEqual(got(find(ID[`fake${name}`])), [`fake${name}`]) }
  const mine = [20, 60, 20]; world.set([[...mine, ID.diamondblock]]); const later = createRealm({ clock: () => now, memory: own.keep() }); assert.equal(later.game.world.get(...mine), ID.diamondblock); assert.deepEqual(got(mine), ['diamondblock'])
  const chest = find(world.land.blocks.find(id => /^Chest/.test(L.BLOCKS[id].name))), look = { x: chest[0], y: chest[1], z: chest[2], id: world.get(...chest) }, full = () => ground.opens(look, p)[1].filter(Boolean).length
  for (let i = 0; i < 50 && !full(); i++) { ground.chests.clear(); p.looted.clear() } assert(full()); ground.dig([chest], null, false, p); world.set([[...chest, look.id]]); assert.equal(full(), 0)
}
// everything can be broken; ten minutes later a copper golem comes, puts it back and swears at whoever did it
{
  let now = 0
  const own = createRealm({ clock: () => 1e12 + now }), { world, mobs } = own.game, p = own.join(null, () => {}, 'Muskan'), cell = (x, y, z) => world.get(x, y, z), go = s => { for (let i = 0; i < s * 20; i++) { now += 50; p.life.hp = 20; own.update(0.05) } }
  assert(p); const golem = () => mobs.list.find(m => m.name === 'copper')
  const { x, y, z } = PORTAL, wall = []   // the frame of the gate and what is built around it
  for (let i = -1; i < 3; i++) for (let k = 2; k < 5; k++) for (let j = -2; j < 3; j++) { const id = cell(x + i, y + j, z + k); if (id && L.built[L.at(x + i, y + j, z + k)]) wall.push([x + i, y + j, z + k, id]) }
  assert(wall.length > 10 && wall.some(c => L.built[L.at(...c)]))
  p.me.pos.set(x + 0.5, y + 6, z + 14.5); own.game.ground.dig(wall.map(c => c.slice(0, 3)), null, false, p)
  assert(wall.filter(c => cell(...c) !== c[3]).length > 10, 'by hand')
  let ground = L.H - 1; while (!L.BLOCKS[cell(40, ground, 128)].name.match(/Grass|Dirt|Sand|Stone/) || cell(40, ground, 128) === ID.tallgrassa) ground--
  const far = [40, ground, 128], was = cell(...far); own.game.ground.dig([far.slice()], null, false, null, 'a creeper'); assert.notEqual(cell(...far), was)   // not by a blast: stone withstands one now and then
  p.life.god = true; go(5); assert(!golem(), 'not at once'); const kept = own.keep(); assert(kept.broken.length > 10)
  now += 595e3; let said = '', worked = 0; for (let i = 0; i < 90 && wall.some(c => cell(...c) !== c[3]); i++) { go(1); p.me.pos.set(x + 0.5, y + 2, z + 9.5); if (golem()) { worked++; said ||= own.repair.crew.map(g => g.says).find(Boolean) } }
  assert.deepEqual(wall.filter(c => cell(...c) !== c[3]), [], 'all is back'); assert(worked > 2, 'the golem did it'); assert.match(said || '', /Muskan/)
  go(40); assert(!golem(), 'and off he goes'); assert.notEqual(cell(...far), was, 'nobody was there, so no golem either')
  p.me.pos.set(far[0] + 0.5, far[1] + 3, far[2] + 8.5); worked = 0; for (let i = 0; i < 60 && cell(...far) !== was; i++) { go(1); worked += !!golem() }
  assert.equal(cell(...far), was); assert(worked, 'only a golem puts it back'); go(40); assert.equal(own.keep().broken.length, 0)
  {   // the wait can be set, and he can be sent at once
    const quick = createRealm({ clock: () => 1e12 + now, rules: { golem: 30, ore: 'x' } }), q = quick.join(null, () => {}, 'Ada'), run = s => { for (let i = 0; i < s * 20; i++) { now += 50; q.life.hp = 20; quick.update(0.05) } }, hole = () => quick.game.ground.dig([far.slice()], null, false, q)
    assert.equal(quick.rules.ore, 60); q.life.god = true; const at = () => q.me.pos.set(far[0] + 0.5, far[1] + 3, far[2] + 8.5); at(); hole(); run(25); assert.equal(quick.repair.broken.size, 1); at(); run(30); assert.equal(quick.repair.broken.size, 0, 'after 30 seconds, and the walk'); run(30)
    assert(quick.tune({ golem: 3600 })); hole(); run(40); assert.equal(quick.repair.broken.size, 1); quick.repair.hurry(); at(); run(25); assert.equal(quick.repair.broken.size, 0, 'he sets out at once')
  }
  // what a server that was off has missed is put back too, by golems, as soon as somebody is there
  const late = createRealm({ clock: () => 1e12 + now, memory: kept }); const l = late.join(null, () => {}, 'x'); l.life.god = true; for (let i = 0; i < 1800; i++) { l.life.hp = 20; if (i % 20 === 0) l.me.pos.set(x + 0.5, y + 2, z + 9.5); late.update(0.05) }
  assert.deepEqual(wall.filter(c => late.game.world.get(...c) !== c[3]), [])
  assert.match(curse('a creeper'), /creeper/); assert.match(curse(''), /vandal/)
}
// one who sleeps is enough: the night is over for everybody
{
  const quiet = make(), who = ['Ada', 'Bo'].map(name => { const mail = [], p = quiet.join(null, news => mail.push(...news), name); p.mail = mail; quiet.hear(p, ['ok', p.pin]); return p }), { sky } = quiet.game
  const go = s => { for (let n = 0; n < s * 20; n++) { now += 50; quiet.update(0.05); quiet.post() } }
  quiet.game.mobs.list.length = 0; quiet.game.mobs.add = () => ({ pos: { x: 0, y: 0, z: 0 } }); go(0.2); sky.time = 0.7; const days = sky.days; who[0].asleep = 0.001; go(2); assert(sky.time > 0.6, 'still night'); go(5)
  assert(sky.time < 0.1 && sky.days === days + 1, `morning, ${sky.time}`); assert(!who[0].asleep, 'and up'); assert(who[1].mail.some(m => m[0] === 'say' && m[1] === 'Ada slept until morning'))
}

// commands: a little for everybody, the rest for operators
{
  const ask = (p, text) => { p.mail.length = 0; run(0.4); realm.hear(p, ['cmd', text, 1]); run(0.2); return p.mail.filter(m => m[0] === 'line').map(m => m[1]).join('|') }, names = p => last(p, 'commands')[1].map(c => c[0])
  assert.deepEqual(names(a), ['help', 'kill', 'list']); assert.match(ask(a, '/list'), /Ada, Bo|Bo, Ada/); assert.match(ask(a, '/help'), /\/kill/)
  for (const no of ['/gamemode creative', '/give Ada diamond 64', '/tp 128 60 128', '/ban Bo', '/time set night']) assert.match(ask(a, no), /Only operators/)
  for (const no of ['/constructor', '/__proto__', '/', '']) assert.match(ask(a, no), /There is no/)
  ask(a, '/kill Bo'); assert(a.life.dead && !b.life.dead, 'only oneself'); assert.equal(ask(a, '/list'), '', 'the dead are silent'); realm.hear(a, ['again']); realm.hear(a, ['ok', a.pin]); assert(!a.life.dead)
  realm.hear(a, ['cheat']); assert(!a.life.god, 'the old code is gone')
  realm.role(a, true); assert(names({ mail: a.news }).includes('ban'))
  assert.match(ask(a, '/gamemode creative'), /creative/); assert(a.life.god); ask(a, '/gamemode survival Ada'); assert(!a.life.god)
  const count = () => a.slots.reduce((n, s) => n + (s?.id === 'diamond' ? s.n : 0), 0), had = count(); assert.match(ask(a, '/give ada minecraft:Diamond 70'), /70/); assert.equal(count() - had, 70)
  assert.match(ask(a, '/summon Zomby'), /There is no creature Zomby. Did you mean zombie/); assert(ask(a, '/summon').length < 60, 'no endless lists in the chat'); assert.match(ask(a, '/summon Pig'), /^A pig is here/); assert.match(ask(a, '/locate nowhere'), /^There is no place nowhere/)
  for (const no of ['/give Ada nothing', '/give Ada diamond 1e9', '/give Ada diamond -1', '/tp 9999 60 1', '/tp a b c', '/tp NaN 1 1', '/summon teller', '/time set noonish']) { const was = JSON.stringify(a.slots), at = a.me.pos.clone(); assert(ask(a, no)); assert.equal(JSON.stringify(a.slots), was, no); assert(a.me.pos.distanceTo(at) < 0.01, no) }
  ask(a, '/tp -60 40 128'); assert.deepEqual(a.me.pos.toArray(), [-59.5, 40, 128.5], 'the sea past the border can be reached'); realm.hear(a, ['ok', a.pin])
  ask(a, '/tp 128 60 128'); assert.deepEqual(a.me.pos.toArray(), [128.5, 60, 128.5]); realm.hear(a, ['ok', a.pin]); ask(a, '/tp Bo Ada'); assert.deepEqual(b.me.pos.toArray(), a.me.pos.toArray()); realm.hear(b, ['ok', b.pin])
  const { sky } = realm.game; ask(a, '/time set noon'); assert(Math.abs(sky.time - 0.25) < 0.01); sky.raining = false; ask(a, '/weather rain'); assert(sky.raining); ask(a, '/weather clear'); assert(!sky.raining)
  assert.match(ask(a, '/ban Ada'), /yourself/); assert.match(ask(a, '/kick Bo'), /alone/); b.name = 'Ada'; assert.match(ask(a, '/kill Ada'), /2 players/); b.name = 'Bo'
  assert.deepEqual(realm.run(null, '/kill Bo'), ['Bo died']); realm.hear(b, ['again']); realm.hear(b, ['ok', b.pin])
  ask(a, '/gamemode creative'); realm.role(a, false); assert(!a.life.god, 'no operator, no creative mode'); ask(a, '/clear'); assert(count() > 0)
}
// who comes back plays as they left: an operator only while they are one, anybody else as an operator put them
{
  const again = (p, op) => { const kept = JSON.parse(JSON.stringify(realm.profile(p))); realm.leave(p); return realm.join(kept, () => {}, 'Cy', null, op) }
  let c = again(come(null, 'Cy'), true); assert(c.op && !c.life.god, 'survival to begin with'); realm.run(c, '/gamemode creative'); c = again(c, true); assert(c.life.god, 'still creative')
  c = again(c, false); assert(!c.op && !c.life.god, 'no operator any more, no creative mode'); c = again(c, true); assert(!c.life.god, 'nor later')
  realm.run(c, '/gamemode creative'); realm.run(c, '/gamemode survival'); c = again(c, true); assert(!c.life.god, 'survival stays too')
  c = again(c, false); realm.run(null, '/gamemode creative Cy'); c = again(c, false); assert(c.life.god && !c.op, 'put there by an operator'); realm.run(null, '/gamemode survival Cy'); c = again(c, false); assert(!c.life.god); realm.leave(c)
  for (const god of ['yes', 1, {}, 'op']) { c = realm.join({ life: { god } }, () => {}, 'Cy'); assert(!c.life.god); realm.leave(c) }
}
// a memory is found once, and counts
{ const s = SECRETS[0]; a.me.pos.set(s.x + 1.5, s.y, s.z + 0.5); a.head.set(s.x + 1.5, s.y + 1.62, s.z + 0.5); run(0.2); const side = 0; realm.hear(a, ['use', [s.x, s.y, s.z, side], true, false, 7]); run(0.1); assert(last(a, 'memory')?.[2], 'found'); assert(a.found.has(s.id)) }
// from station to station one flies, from nowhere else and to nowhere else, and not out of a fight
{
  const spots = Array.from({ length: GATE + 1 }, (_, i) => landing(get, stationOf(i)).at), stand = i => { a.me.pos.set(...spots[i]); a.head.copy(a.me.pos).y += 1.62; a.base = a.high = a.me.pos.y; a.air = 0; a.firm = true; a.calm = 99; a.pose = 'stand'; run(0.4) }, wish = i => { a.mail.length = 0; realm.hear(a, ['visit', i]) }, said = () => (run(0.1), last(a, 'say'))?.[1] || ''
  for (const [i, at] of spots.entries()) { assert.equal(stationAt({ x: at[0], y: at[1], z: at[2] }), i, `one lands at station ${i}`); assert(skyOver(get, { x: at[0], y: at[1], z: at[2] }), `open sky at ${i}`) }
  for (const no of [[60, 60], [NaN, 5], [], 99, -1, 1.5, 'x', null, undefined]) { stand(3); wish(no); assert(!a.soar, `nowhere: ${no}`); assert.deepEqual(a.me.pos.toArray(), spots[3]) }
  stand(3); a.me.pos.set(134.5, 40, 170.5); run(0.4); wish(5); assert(!a.soar, 'not from just anywhere'); assert.match(said(), /from one station/); run(0.4); wish(GATE); assert(a.soar, 'but to the gate from anywhere'); run(5); assert.deepEqual(a.me.pos.toArray(), spots[GATE]); realm.hear(a, ['ok', a.pin])
  stand(3); wish(3); assert(!a.soar, 'not to where one is')
  stand(3); a.calm = 0; wish(5); assert(!a.soar, 'not out of a fight'); assert.match(said(), /hurt/)
  stand(3); a.air = 0.5; wish(5); assert(!a.soar, 'not in mid-air')
  stand(3); { const [x, y, z] = spots[3].map(Math.floor); set(x, y + 4, z, ID.stone); wish(5); assert(!a.soar, 'not through a roof'); assert.match(said(), /roof/); set(x, y + 4, z, ID.air) }
  // it takes its time, everybody sees it, nothing hurts, and the page has no say in it
  stand(3); b.me.pos.set(...spots[3]); b.me.pos.x += 3; run(0.4); wish(5); assert(a.soar, 'off'); assert.deepEqual(last(a, 'soar')[2], spots[5]); assert.deepEqual(a.me.pos.toArray(), spots[3], 'not at once')
  run(0.1); assert.equal(a.pose, 'sneak', 'on the knees before the leap'); run(1.1); assert(a.me.pos.y > spots[3][1] + 10, 'high up'); assert(a.spared); assert(!a.life.hurt(5, 'fell')); const hp = a.life.hp; assert(!a.struck(9, 'Bo', b.me.pos, 1, null, b)); assert.equal(a.life.hp, hp)
  a.slots[a.slot] = { id: 'bow', n: 1, up: 2 }; a.slots[36] = { id: 'iron_helmet', n: 1, up: 1 }; a.slots[37] = { id: 'iron_chestplate', n: 1 }; run(0.1)
  const row = b.mail.findLast(m => m[0] === 'now' && m[1].some(r => r[0] === 'p' && r[1] === a.id))[1].find(r => r[1] === a.id && r[0] === 'p'); assert.equal(row[9] >> 6 & 63, 0b101, 'the others see what is enchanted'); a.slots[a.slot] = a.slots[36] = a.slots[37] = null; assert(row[4] > spots[3][1] + 5 && row[8] === 4, 'the others see it')
  { const was = a.me.pos.clone(); realm.hear(a, ['go', 1, 40, 1, 0, 0, 0, 0]); realm.hear(a, ['gate', 1]); realm.hear(a, ['visit', 7]); assert.deepEqual(a.me.pos.toArray(), was.toArray()); assert(!a.gone); assert.deepEqual(a.soar.to, spots[5]); assert.deepEqual(realm.profile(a).pos, spots[5], 'a line that breaks: they are where they were going') }
  run(5); assert(!a.soar); assert.deepEqual(a.me.pos.toArray(), spots[5]); assert(a.spared, 'and a moment to look around'); assert.equal(last(a, 'back')[4], a.pin); realm.hear(a, ['ok', a.pin]); assert(step(a, 0, 0, 0)); a.safe = 0
  // over everything on the way, from each to each: softly off, softly down
  const bends = []
  for (const [i, from] of spots.entries()) for (const [k, to] of spots.entries()) if (i !== k) { const top = over(get, from, to), bend = bendOf(get, from, to, top); bends.push(bend); for (const way of [course(from, to, top), course(from, to, top, bend)]) { assert(way.long < 5); let was = from; for (let t = 0.04; t <= way.long; t += 0.04) { const at = way.at(t), fast = Math.hypot(...at.map((v, n) => v - was[n])) / 0.04; if (t < way.up + 0.05 || t > way.down - 0.05) assert(fast < 16, `${i} to ${k}: a jerk at ${t.toFixed(2)}: ${fast.toFixed(1)}`); was = at } assert.deepEqual(way.at(0), from); way.at(way.long).forEach((v, n) => assert(Math.abs(v - to[n]) < 1e-6)); for (let t = 0; t < way.long; t += 0.04) { const [x, y, z] = way.at(t); assert(!blocked(realm.game.world, { x, y: y + 0.1, z }, 0.2, 0.5) || /leaves|blossom/i.test(L.BLOCKS[get(Math.floor(x), Math.floor(y + 0.1), Math.floor(z))].name) || Math.hypot(x - from[0], z - from[2]) < 1 || Math.hypot(x - to[0], z - to[2]) < 1, `${i} to ${k}: through a wall at ${[x, y, z].map(v => v.toFixed(1))}`) } } }
  console.log(`arcs: ${bends.filter(b => b).length} of ${bends.length}`)
  // the streets of the drawn world: the same, but there the page moves
  stand(3); realm.hear(a, ['gate', 1]); const at = (x, y, z) => { now += 100; realm.hear(a, ['trip', 2, 0, x, y, z, 0, 0]); return a.trip[1][0] === Math.round(x * 100) / 100 && a.trip[1][2] === Math.round(z * 100) / 100 }, hop = i => { a.mail.length = 0; run(0.4); realm.hear(a, ['soar', i]); return last(a, 'soar')?.[1] === i }
  assert(at(9, 0, 9), 'whoever comes in is where they say'); assert(!hop(2), 'between the stations'); run(1); assert(at(0, 0, 4)); assert(!at(...[STOPS[2][0], 0, STOPS[2][1] - 90]), 'nobody leaps'); assert(!hop(0)); assert(!hop(9)); assert(!hop('x')); a.bruised = realm.game.time; assert(!hop(2), 'just hit'); a.bruised = -9
  assert(hop(2)); assert(at(STOPS[2][0] / 2, 16, STOPS[2][1] / 2), 'on the way'); assert(!at(-60, 5, 60), 'and nowhere else'); assert.deepEqual(realm.profile(a).trip, [2000, [STOPS[2][0], 0, STOPS[2][1], 0]]); assert(at(STOPS[2][0], 0, STOPS[2][1])); assert(!a.soar); assert(hop(5)); run(9); assert(!a.soar, 'a page that went silent'); realm.hear(a, ['back']); realm.hear(a, ['ok', a.pin]); stand(3)
}
// everybody has the map, and once the things to begin with
{ const c = come(null, 'Cy'), n = l => l.filter(Boolean).length; assert.equal(c.slots[6].id, 'map'); assert.deepEqual(c.slots.filter(Boolean).map(s => s.id), ['wooden_sword', 'wooden_pickaxe', 'wooden_axe', 'wooden_shovel', 'bread', 'map', 'enderchest', 'guide'], 'all one begins with'); assert.equal(n(c.ender), 0); c.ender.fill(null); const kept = realm.profile(c); realm.leave(c); const d = come(kept, 'Cy'); assert.equal(n(d.ender), 0, 'only once'); assert.equal(d.slots.filter(s => s?.id === 'map').length, 1); realm.leave(d) }
// the chat: everybody reads it, without tricks, and not too much of it
{ const say = t => { b.mail.length = 0; realm.hear(a, ['chat', t]); run(0.2); return b.mail.filter(m => m[0] === 'line').map(m => m[1]).join('|') }; run(1.1); assert.equal(say('hi \u202e\u0007नमस्ते दोस्त 👋'), '<Ada> hi नमस्ते दोस्त 👋'); assert.equal(say('again'), '', 'not so fast'); for (const no of ['', '  ', 5, null, {}, ['x']]) { run(1.1); assert.equal(say(no), '') } assert(say('x'.repeat(900)).length < 210) }
// the gate lets in only who stands in it
{
  realm.hear(a, ['gate']); assert(!a.gone); a.me.pos.set(PORTAL.x + 2.5, PORTAL.y + 1, PORTAL.z + 0.5); realm.hear(a, ['gate']); assert(a.gone, 'through the gate'); run(0.2)
  assert(!b.told.has(`p${a.id}`)); realm.hear(a, ['back']); assert(!a.gone); realm.hear(a, ['ok', a.pin]); assert(!L.BLOCKS[get(...a.me.pos.toArray().map(Math.floor))].name.startsWith('Portal'))
}
// on the way back from there nobody sees or hurts them until they stand; and nobody can walk about unseen
{
  const there = () => { b.me.pos.copy(a.me.pos); run(0.3); return b.told.has(`p${a.id}`) }, old = b.me.pos.clone()
  a.me.pos.set(PORTAL.x + 2.5, PORTAL.y + 1, PORTAL.z + 0.5); realm.hear(a, ['gate']); run(0.2); realm.hear(a, ['menu', 2]); realm.hear(a, ['back']); realm.hear(a, ['ok', a.pin]); run(0.3)
  assert(!a.gone && !there() && !a.awake, 'not there before they land'); realm.hear(a, ['menu', 0]); run(0.3); assert(there())
  realm.hear(a, ['menu', 2]); run(0.2); assert(!there()); realm.hear(a, ['slot', a.slot ? 0 : 1, 1]); run(0.2); assert(!there(), 'the slot says nothing'); realm.hear(a, ['wave', 1]); run(0.2); assert(there(), 'who does something is seen'); b.me.pos.copy(old)
}
// nothing hurts anybody who has no controls yet, nor in the five seconds after; where they stood and looked is kept
{
  const mail = [], old = realm.profile(a), c = realm.join({ ...old, pos: [140.5, a.me.pos.y, 206.5], look: [1.2, -0.3] }, news => mail.push(...news), 'Late'), at = c.me.pos.clone(), hurt = () => { const was = c.life.hp; c.struck(4, 'a zombie', at.clone().setX(at.x + 1)); c.life.hurt(4, 'fell'); const by = was - c.life.hp; c.life.hp = 20; run(0.6); return by }
  realm.post(); const hello = mail.find(m => m[0] === 'hello')[1], back = mail.find(m => m[0] === 'back'); assert.deepEqual(hello.look, [1.2, -0.3]); assert.deepEqual(back.slice(1, 4), at.toArray()); assert.deepEqual(realm.profile(c).look, [1.2, -0.3])
  // what a page says as soon as it is let in, with the film still running
  for (const w of [['menu', 2], ['slot', 3], ['ok', c.pin]]) realm.hear(c, w); assert(!c.awake && c.spared); run(30); assert.equal(hurt(), 0, 'the loader is late'); assert(!c.awake && !c.life.dead)
  realm.hear(c, ['menu', 1]); run(9); assert.equal(hurt(), 0, 'the mouse is not caught yet'); realm.hear(c, ['menu', 0]); assert(c.awake); run(3.5); assert.equal(hurt(), 0, 'five seconds'); run(1.5); assert(hurt() > 0, 'then like everybody')
  realm.hear(c, ['menu', 0]); assert(!c.spared, 'saying so again helps nobody'); realm.hear(c, ['menu', 1]); run(0.1); realm.hear(c, ['menu', 0]); assert(!c.spared, 'nor does a menu')
  // nobody walks about unhurt: the first step counts as having the controls
  realm.hear(c, ['menu', 2]); assert(c.spared); now += 100; realm.hear(c, ['go', at.x + 0.2, at.y, at.z, 0, 0, 0, 0]); assert(c.menu === 0 && !c.fresh); run(5.2); assert(!c.spared)
  // their page is in the white world, and we missed that they went
  c.calm = 99; realm.hear(c, ['trip', 1, 0, 1, 2, 3, 0, 0]); assert(!c.gone, 'not while they walk here'); realm.hear(c, ['menu', 2]); realm.hear(c, ['trip', 1, 0, 1, 2, 3, 0, 0]); assert(c.gone && c.trip); realm.leave(c)
}
// the ship lets them down beside a place of the story, on firm open ground, and nowhere else
{
  const through = () => { a.me.pos.set(PORTAL.x + 2.5, PORTAL.y + 1, PORTAL.z + 0.5); realm.hear(a, ['gate']); assert(a.gone) }
  for (const s of SECRETS) { through(); const { at } = landing(get, s); realm.hear(a, ['back', ...at]); assert.deepEqual(a.me.pos.toArray(), at, s.id); realm.hear(a, ['ok', a.pin]) }
  for (const no of [[200, 60, 200], [NaN, 1, 1], ['1', {}, 0], [SECRETS[0].x, SECRETS[0].y + 4, SECRETS[0].z + 5]]) { through(); realm.hear(a, ['back', ...no]); assert(!a.gone); assert.deepEqual(a.me.pos.toArray(), a.gate); realm.hear(a, ['ok', a.pin]) }
}
// it is they who jump from the ship: everybody sees them fall, nothing hurts them, and they stand where it let them down, even if their page is gone halfway
{
  const at = landing(get, SECRETS[2]).at, [x, y, z] = at, old = b.me.pos.clone(), seen = () => { run(0.2); return b.told.has(`p${a.id}`) }
  const up = () => { a.me.pos.set(PORTAL.x + 2.5, PORTAL.y + 1, PORTAL.z + 0.5); realm.hear(a, ['menu', 0]); realm.hear(a, ['gate']); realm.hear(a, ['menu', 2]); run(0.2); realm.hear(a, ['back', ...at]); realm.hear(a, ['ok', a.pin]); b.me.pos.set(x + 3, y, z) }
  up(); assert(!seen(), 'not before they are over the rim')
  for (const no of [[x + 410, y + 20, z, 0], [x, y - 5, z, 0], [x, y + 190, z, 0], [NaN, y, z, 0], [x, y + 9, z]]) { realm.hear(a, ['fall', ...no]); assert.deepEqual(a.me.pos.toArray(), at) }
  for (const h of [24, 16, 8, 2]) { realm.hear(a, ['fall', x + h / 4, y + h, z, 1]); assert(seen()); assert.deepEqual(a.me.pos.toArray(), [x + h / 4, y + h, z]); const was = a.life.hp; a.life.hurt(9, 'fell'); assert(a.life.hp === was && a.spared && !a.awake); assert.deepEqual(realm.profile(a).pos, at, 'kept: where they will stand') }
  // the ship is there for everybody on the island, however far, and gone when it has flown off
  const ship = () => last(b, 'ship')?.slice(1), hull = [x + 290, y + 90, z, 0, 0.6, 0, 0.8]; b.me.pos.set(20, 60, 20); realm.hear(a, ['fall', x + 285, y + 93, z, 1, ...hull]); run(0.2); assert.deepEqual(ship(), [a.id, hull]); assert(b.told.has(`p${a.id}`), 'and who rides it'); assert(!last(a, 'ship'), 'their own page has its own')
  for (const no of [[...hull.slice(0, 6), 'x'], hull.slice(1), [9999, 0, 0, 0, 0, 0, 1]]) { realm.hear(a, ['fall', x, y + 20, z, 1, ...hull]); run(0.2); realm.hear(a, ['fall', x, y + 20, z, 1, ...no]); run(0.2); assert.deepEqual(ship(), [a.id, 0]) }
  realm.hear(a, ['fall', x, y + 20, z, 1, ...hull]); run(0.2); assert.deepEqual(ship(), [a.id, hull]); b.me.pos.set(x + 3, y, z)
  realm.hear(a, ['menu', 0]); run(0.2); assert.deepEqual(ship(), [a.id, 0]); assert.deepEqual(a.me.pos.toArray(), at); assert(seen() && a.spared); run(5.2); assert(!a.spared && a.life.hp === 20, 'no fall, no harm')
  realm.hear(a, ['fall', x, y + 20, z, 0]); assert.deepEqual(a.me.pos.toArray(), at, 'nobody flies without a ship')
  up(); realm.hear(a, ['fall', x, y + 20, z, 0]); run(15); realm.hear(a, ['fall', x, y + 10, z, 0]); run(15); assert.equal(a.me.pos.y, y + 10, 'a slow machine'); run(6); assert.deepEqual(a.me.pos.toArray(), at, 'nobody hangs in the air'); realm.hear(a, ['menu', 0]); b.me.pos.copy(old)
}
// on foot out of the gate: anywhere firm right before it, not farther
{
  const go = to => { a.me.pos.set(PORTAL.x + 2.5, PORTAL.y + 1, PORTAL.z + 0.5); realm.hear(a, ['gate']); realm.hear(a, ['menu', 2]); realm.hear(a, ['back', ...to]); realm.hear(a, ['ok', a.pin]); const at = a.me.pos.toArray(); realm.hear(a, ['menu', 0]); return at }
  const out = [PORTAL.x + 3.5, PORTAL.y + 1, PORTAL.z + 4]; assert.deepEqual(go(out), out); const far = [PORTAL.x + 3.5, PORTAL.y + 1, PORTAL.z + 14]; assert.notDeepEqual(go(far), far)
}
// whoever leaves us in another world is still there when they come again: one body, and never on the island at the same time
{
  a.me.pos.set(PORTAL.x + 2.5, PORTAL.y + 1, PORTAL.z + 0.5); realm.hear(a, ['gate']); assert.equal(realm.profile(a).trip, null, 'on the way: beside the gate'); realm.hear(a, ['trip', 2, 3, 4, 0, 6, 0.5, 2]); const kept = JSON.parse(JSON.stringify(realm.profile(a))); assert.deepEqual(kept.trip, [2003, [4, 0, 6, 0.5]]); assert.deepEqual(kept.pos, a.gate)
  const c = come(kept, 'Again'); assert(!c.gone, 'a page that cannot go there: beside the gate'); realm.leave(c)
  const mail = [], d = realm.join(kept, news => mail.push(...news), 'Again'); realm.resume(d, kept.trip); realm.post(); assert(d.gone && !d.awake); assert.deepEqual(mail.find(m => m[0] === 'resume')[1], kept.trip); b.me.pos.set(...kept.pos); run(0.3); assert(!b.told.has(`p${d.id}`))
  // the film brings them there as well: nobody can strike them before they have the controls, nor right after
  { const e = come(null, 'Near'); realm.hear(e, ['menu', 0]); e.gone = true; realm.hear(e, ['trip', 2, 3, 4, 0, 5, 0, 0]); const blow = () => { const n = mail.length; realm.hear(e, ['blow', d.id]); realm.post(); return mail.slice(n).some(m => m[0] === 'blow') }
    run(1); assert(!blow(), 'still in the film'); realm.hear(d, ['trip', 2, 3, 4, 0, 6, 0.5, 0]); run(4); assert(!blow(), 'just arrived'); run(1.5); assert(blow(), 'one of us again'); realm.leave(e) }
  assert.deepEqual(realm.profile(d).trip, kept.trip, 'kept again, though their page said nothing'); realm.hear(d, ['back']); assert(!d.gone && !realm.profile(d).trip); assert.deepEqual(d.me.pos.toArray(), kept.pos); realm.leave(d)
  for (const no of [[0, [0, 0, 0, 0]], [3000, [0, 0, 0, 0]], [1000, [0, 0, 0]], [1000, [0, NaN, 0, 0]], 'x', {}]) { const e = realm.join(kept, () => {}, 'No'); realm.resume(e, no); assert(!e.gone); realm.leave(e) }
  realm.hear(a, ['back']); realm.hear(a, ['ok', a.pin]); assert.equal(realm.profile(a).trip, null)
}
// behind the gate they see who is in the same place, and only there
{
  for (const p of [a, b]) { p.me.pos.set(PORTAL.x + 2.5, PORTAL.y + 1, PORTAL.z + 0.5); realm.hear(p, ['gate']); assert(p.gone) }
  const mates = p => last(p, 'mates'), since = a.mail.length; realm.hear(a, ['trip', 1, 0, 1, 2, 3, 0.5, 0]); realm.hear(b, ['trip', 1, 0, 4, 0, 6, 0, 2]); run(0.2)
  assert.deepEqual(mates(a), ['mates', 1000, [[b.id, 'Bo', 4, 0, 6, 0, 2]], []]); assert.deepEqual(mates(b)[2][0].slice(0, 5), [a.id, 'Ada', 1, 2, 3])
  // a fight behind the gate: only near, only in the same place, and the fifth blow is the hard one
  { const blows = [], tell = b.tell; b.tell = (...e) => { if (e[0] === 'blow') blows.push(e[2]); tell(...e) }
    for (let i = 0; i < 5; i++) { run(0.3); realm.hear(a, ['blow', b.id]) } assert.deepEqual(blows, [false, false, false, false, true]); realm.hear(a, ['blow', b.id]); assert.equal(blows.length, 5, 'not that fast')
    run(0.3); realm.hear(a, ['trip', 1, 0, 40, 2, 3, 0.5, 0]); realm.hear(a, ['blow', b.id]); realm.hear(a, ['blow', a.id]); assert.equal(blows.length, 5, 'not from afar'); realm.hear(a, ['trip', 1, 0, 1, 2, 3, 0.5, 0]); b.tell = tell; run(0.2) }
  // two who agree fight; the rules are in test/duel.mjs. Other blows do not count meanwhile, and who gives up has lost
  { realm.hear(a, ['dare', b.id]); assert.deepEqual(last(b, 'duel'), ['duel', 'ask', a.id, 'Ada']); realm.hear(b, ['dare', a.id]); assert(a.duel && a.duel === b.duel); run(3); assert.equal(a.duel.part, 'fight')
    for (const [p, s] of [[a, -0.7], [b, 0.7]]) { const d = a.duel, was = p.trip; realm.hear(p, ['trip', 1, 0, d.x + d.dx * s, 0, d.z + d.dz * s, 0, 20]); assert(Math.hypot(p.trip[1][0] - was[1][0], p.trip[1][2] - was[1][2]) < 2.9, 'no leaps'); const q = p.duel.who.indexOf(p) ? 0.7 : -0.7; p.trip = [1000, [d.x + d.dx * q, 0, d.z + d.dz * q, 0], 20] }
    realm.hear(b, ['strike', 0]); run(0.3); assert.equal(a.duel.f[a.duel.who.indexOf(a)].hp, 95); assert.equal(last(a, 'duel')[1], 'hit'); const n = a.mail.length; realm.hear(b, ['blow', a.id]); run(0.2); assert(!a.mail.slice(n).some(m => m[0] === 'blow'))
    for (const no of [[], ['x'], [null], [{}], [-1], ['constructor']]) { realm.hear(b, ['strike', ...no]); realm.hear(b, ['dare', ...no]) }
    realm.hear(a, ['yield']); assert(!a.duel && !b.duel); assert.equal(last(b, 'duel')[1], 'end'); realm.hear(a, ['trip', 1, 0, 1, 2, 3, 0.5, 0]); realm.hear(b, ['trip', 1, 0, 4, 0, 6, 0, 2]); run(0.2) }
  realm.hear(b, ['trip', 2, 3, 4, 0, 6, 0, 2]); run(0.2); assert.deepEqual(mates(a), ['mates', 1000, [], [b.id]], 'gone to another room')
  // the map of the drawn world shows who is in its other rooms, and nobody else
  const town = p => last(p, 'town')?.[1]; assert(!a.mail.slice(since).some(m => m[0] === 'town'), 'the white world has no such map'); run(1.1); assert.deepEqual(town(b), [])
  realm.hear(a, ['trip', 2, 0, 1.2, 2, -40.4, 0.5, 0]); run(1.1); assert.deepEqual(town(b), [[a.id, 'Ada', 0, 1, -40]]); assert.deepEqual(town(a), [[b.id, 'Bo', 3, 4, 6]])
  realm.hear(b, ['trip', 2, 0, 4, 0, 6, 0, 2]); run(1.1); assert.deepEqual(town(a), [], 'in the same place we see them as they are'); assert.equal(mates(a)[2][0][0], b.id)
  for (const no of [[9, 0, 1, 1, 1, 0, 0], [1, 0, NaN, 0, 0, 0, 0], [1, -1, 0, 0, 0, 0, 0], [1, 0, 1e9, 0, 0, 0, 0], [1]]) { const was = b.trip; realm.hear(b, ['trip', ...no]); assert.equal(b.trip, was) }
  for (const p of [a, b]) { realm.hear(p, ['back']); assert(!p.trip); realm.hear(p, ['ok', p.pin]) } realm.hear(a, ['trip', 1, 0, 1, 2, 3, 0, 0]); assert(!a.trip, 'not from the island')
}
// a spectator: only by command of an operator, through walls, unseen, without hands, and not left inside of a wall
{
  const g = come(null, 'Gus'), o = come(null, 'Olga'), spot = [300.5, 45, 300.5], sees = () => { o.mail.length = 0; o.told?.clear?.(); run(0.3); return o.mail.some(m => m[0] === 'now' && m[1].some(r => r[0] === 'p' && r[1] === g.id)) }
  for (let x = 297; x < 308; x++) for (let z = 298; z < 304; z++) for (let y = 44; y < 50; y++) set(x, y, z, y === 44 || x === 303 ? ID.stone : 0)
  const put = (p, at) => { p.me.pos.set(...at); p.head.set(at[0], at[1] + 1.62, at[2]); p.high = p.base = at[1]; p.air = 0; p.calm = 99 }; put(g, spot); put(o, [299.5, 45, 299.5]); assert(sees())
  const step = x => { run(0.2); realm.hear(g, ['go', x, 45, 300.5, 0, 0, 0, 0]) }; step(300.6)
  realm.run(g, '/gamemode spectator'); realm.hear(g, ['ghost', 1]); assert(!g.watching && !g.life.god, 'not for everybody'); assert(sees())
  realm.run(null, '/gamemode spectator Gus'); assert(g.watching && g.life.god); assert(!sees(), 'nobody sees them')
  for (let x = 301; x < 303.6; x += 0.5) step(x); assert.equal(g.me.pos.x, 303.5, 'into the wall'); set(306, 45, 300, ID.dirt); realm.hear(g, ['dig', 306, 45, 300, 3]); g.life.hurt(5, 'x'); run(0.2); assert.equal(get(306, 45, 300), ID.dirt, 'no hands'); assert.equal(g.life.hp, 20)
  realm.run(null, '/gamemode survival Gus'); assert(!g.watching && !g.life.god); assert.deepEqual([g.me.pos.x, g.me.pos.y], [303.5, 50], 'on top of the wall'); realm.hear(g, ['ok', g.pin]); assert(sees())
  const again = (p, op) => { const kept = JSON.parse(JSON.stringify(realm.profile(p))); realm.leave(p); return realm.join(kept, () => {}, p.name, null, op) }
  let c = again(g, true); realm.run(c, '/gamemode spectator'); c = again(c, true); assert(c.watching, 'as they left'); realm.role(c, false); assert(!c.watching && !c.life.god, 'no operator, no spectator')
  realm.role(c, true); realm.run(c, '/gamemode spectator'); c = again(c, false); assert(!c.watching && !c.life.god); realm.leave(c); realm.leave(o)
}
// a party: from anywhere, also from behind the gate, and nobody else
{
  const said = p => last(p, 'near')?.[1] || [], c = come(null, 'Cy'), d = come(null, 'Di'), join = (p, name) => { run(0.6); realm.hear(p, ['group', name]); run(0.6) }, got = p => p.mail.filter(m => m[0] === 'said')
  a.me.pos.set(128, 40, 200); b.me.pos.set(20, 40, 20); c.me.pos.set(130, 40, 200); for (const p of [a, b, c, d]) { p.mail.length = 0; realm.hear(p, ['voice', 1, +(p !== a && p !== b)]) } d.me.pos.set(300, 40, 300)
  join(a, ' Red  Team '); assert.equal(a.group, 'Red Team'); join(b, 'red team'); assert.equal(b.group, 'Red Team', 'the same one'); assert.deepEqual(said(a), [[b.id, 'Bo', 1, 1]]); assert.deepEqual(said(b), [[a.id, 'Ada', 0, 1]]); assert.deepEqual(said(c), [], 'who stands near is not in it, for they turned that off'); const near = on => { for (const p of [a, b]) realm.hear(p, ['voice', 1, on]); run(0.6) }; near(1); assert.deepEqual(said(a).map(r => [r[1], r[3]]), [['Bo', 1], ['Cy', undefined]], 'else they talk with who is near as well'); assert.deepEqual(said(c).map(r => r[1]), ['Ada']); near(0); assert.deepEqual(said(c), [])
  assert.deepEqual(last(d, 'groups'), ['groups', [['Red Team', ['Ada', 'Bo'], 0]], '']); assert.equal(last(b, 'groups')[2], 'Red Team'); assert.match(last(a, 'line')[1], /Bo joined/)
  realm.hear(a, ['said', [b.id, c.id], 'abc']); assert.equal(got(b).length, 1); assert.equal(got(c).length, 0); realm.hear(a, ['rtc', b.id, 'x']); run(0.1); assert(last(b, 'rtc'))
  realm.hear(b, ['gate', 1]); realm.hear(b, ['trip', 1, 0, 1, 2, 3, 0, 0]); run(1.2); assert.equal(said(a).length, 1, 'behind the gate too'); realm.hear(b, ['back']); realm.hear(b, ['ok', b.pin])
  for (const odd of ['x', '<b>hi</b>', 'y'.repeat(17), 5, {}, null]) { run(0.6); realm.hear(d, ['group', odd]); assert.equal(d.group, '', String(odd)) }
  const more = Array.from({ length: 6 }, (_, i) => come(null, 'M' + i)); for (const p of more) join(p, 'Red Team'); assert.equal([a, b, ...more].filter(p => p.group).length, 8); join(d, 'Red Team'); assert.equal(d.group, '', 'full'); for (const p of more) realm.leave(p)
  { const no = p => last(p, 'nogroup')?.[1], key = (p, ...w) => { run(0.6); realm.hear(p, ['group', ...w]); run(0.6) }
    key(c, 'Secret', 'mango'); assert.equal(c.group, 'Secret'); assert.deepEqual(last(d, 'groups')[1].at(-1), ['Secret', ['Cy'], 1], 'one sees that it is locked'); assert(!JSON.stringify(d.mail).includes('mango'), 'and not the password')
    key(d, 'Secret'); assert.equal(d.group, ''); assert.match(no(d), /needs/); key(d, 'secret', 'kiwi'); assert.equal(d.group, ''); assert.match(no(d), /Wrong/); key(d, 'secret', 'mango'); assert.equal(d.group, 'Secret')
    key(c, ''); key(d, ''); key(d, 'Secret'); assert.equal(d.group, 'Secret', 'an empty group forgets its password'); key(d, ''); assert(!JSON.stringify(realm.profile(c)).includes('mango')) }
  join(b, ''); assert.deepEqual(said(a), [], 'gone from it'); assert.match(last(a, 'line')[1], /Bo left/); join(a, ''); assert.deepEqual(said(a).map(r => r[1]), ['Cy'], 'and who is near is heard again'); assert.deepEqual(last(d, 'groups')[1], []); for (const p of [a, b]) realm.hear(p, ['voice', 0]); realm.leave(c); realm.leave(d)
}
// what the chat offers while a command is typed, and names with a space in them
{
  const all = Object.entries(OPERATOR).map(([n, [args]]) => [n, args]), who = ['Techno Aayush', 'Bo', 'Techno Bo', 'aada'], is = text => suggest(text, all, who).filter(h => h.put).map(h => h.put)
  assert.deepEqual(is('/ki'), ['/kill', '/kick']); assert.deepEqual(is('/kill '), ['/kill "Techno Aayush"', '/kill Bo', '/kill "Techno Bo"', '/kill aada'])
  for (const t of ['tech', 'Techno ', '"Techno ', '"tech', '\u201cTech']) assert.deepEqual(is(`/kill ${t}`), ['/kill "Techno Aayush"', '/kill "Techno Bo"'], t)
  assert.deepEqual(is('/kill techno a'), ['/kill "Techno Aayush"']); assert.deepEqual(is('/kill aa'), ['/kill aada', '/kill "Techno Aayush"'], 'also from the middle'); assert.deepEqual(is('/kill Bo '), [])
  assert.deepEqual(is('/give Techno Aayush iron_pic'), ['/give "Techno Aayush" iron_pickaxe']); assert.deepEqual(is('/tp Bo te'), ['/tp Bo "Techno Aayush"', '/tp Bo "Techno Bo"']); assert.deepEqual(is('/gamemode creative b'), ['/gamemode creative Bo', '/gamemode creative "Techno Bo"']); assert.deepEqual(is('/time set ni'), ['/time set night', '/time set midnight']); assert.deepEqual(is('hello'), [])
  assert.equal(suggest('/kill ', all, Array.from({ length: 20 }, (_, i) => `P${i}`)).length, 21, 'also when many are here')
  assert.equal(quoted('/tp techno aayush Bo', who), '/tp "techno aayush" Bo'); assert.equal(quoted('/tp "Techno Aayush" Bo', who), '/tp "Techno Aayush" Bo'); assert.equal(quoted('/say \u201chi\u201d', who), '/say "hi"')
}
// achievements: paid once, also after coming back, and only for what was done
{
  const c = come(null, 'Cy'), n = id => c.slots.reduce((n, s) => n + (s?.id === id ? s.n : 0), 0); c.safe = Infinity; c.feats.clear(); run(1.2); assert.equal(c.feats.size, 0); assert.equal(n('torch'), 0)
  c.stats.mined = 99; run(1.2); assert.equal(c.feats.size, 0); c.stats.mined = 100; run(1.2); assert.deepEqual([...c.feats], ['dig']); assert.equal(n('torch'), 32); assert.equal(last(c, 'feat')[1], 'dig'); run(3); assert.equal(n('torch'), 32, 'once')
  for (const s of SECRETS.slice(0, 3)) c.found.add(s.id); run(2.4); assert(c.feats.has('met') && c.feats.has('friend')); assert.deepEqual(c.slots.find(s => s?.id === 'iron_pickaxe').up, { efficiency: 1, unbreaking: 1 })
  const kept = JSON.parse(JSON.stringify(realm.profile(c))); realm.leave(c); const d = come(kept, 'Cy'); realm.hear(d, ['menu', 0]); d.safe = Infinity; run(2.4); assert.equal(d.feats.size, 3); assert.equal(d.slots.reduce((n, s) => n + (s?.id === 'torch' ? s.n : 0), 0), 32, 'not again'); assert.equal(last(d, 'hello')[1].feats.length, 3); realm.leave(d)
  for (const f of FEATS) { assert(ITEMS[f.item], f.item); for (const [id, n] of f.gift) assert(n <= ITEMS[id]?.max, id) } assert.equal(FEATS.filter(f => f.story).at(-1).of, SECRETS.length)
}
// they talk only to whoever is near, in the same world, and does not mind; who only listens hears them too
{
  const said = p => last(p, 'near')?.[1], c = come(null, 'Cy'); a.me.pos.set(128, 40, 200); b.me.pos.set(140, 40, 200); c.me.pos.set(20, 40, 20); a.mail.length = b.mail.length = 0
  realm.hear(a, ['voice', 1]); realm.hear(c, ['voice', 1]); run(1.2); assert(!said(a), 'nobody else talks here'); realm.hear(a, ['rtc', b.id, 'x']); run(0.2); assert(!last(b, 'rtc'))
  realm.hear(b, ['voice', 1]); run(1.2); assert.deepEqual(said(a), [[b.id, 'Bo', 1]]); assert.deepEqual(said(b), [[a.id, 'Ada', 0]], 'one of the two calls')
  realm.hear(a, ['rtc', b.id, 'x']); realm.hear(a, ['rtc', c.id, 'x']); realm.hear(a, ['rtc', b.id, 'y'.repeat(9000)]); realm.hear(a, ['rtc', b.id, { x: 1 }]); run(0.2); assert.deepEqual(b.mail.filter(m => m[0] === 'rtc'), [['rtc', a.id, 'x']]); assert(!last(c, 'rtc'))
  {   // a voice through the world: at once, and only to those near who are meant
    const got = p => p.mail.filter(m => m[0] === 'said'), say = (p, ...w) => realm.hear(p, ['said', ...w])
    say(a, [b.id, b.id, c.id, 999], 'abc'); assert.deepEqual(got(b), [['said', a.id, 'abc']]); assert.deepEqual(got(c), [])
    for (const odd of [[b.id, 'x'], [[b.id], 'y'.repeat(701)], [[b.id], 5], [Array(8).fill(b.id), 'x'], []]) say(a, ...odd); assert.equal(got(b).length, 1)
    realm.hear(a, ['voice', 2]); say(a, [b.id], 'x'); assert.equal(got(b).length, 1, 'who only listens says nothing'); realm.hear(a, ['voice', 1])
  }
  b.me.pos.set(200, 40, 200); run(1.2); assert.deepEqual(said(a), [], 'too far'); b.me.pos.set(140, 40, 200); run(1.2); assert.equal(said(a).length, 1); realm.hear(b, ['voice', 2]); run(1.2); assert.equal(said(a).length, 1, 'who only listens hears them'); realm.hear(a, ['voice', 2]); run(1.2); assert.deepEqual(said(a), [], 'nobody talks'); realm.hear(a, ['voice', 1]); run(1.2); assert.equal(said(a).length, 1); realm.hear(b, ['voice', 0]); run(1.2); assert.deepEqual(said(a), []); realm.leave(c); realm.hear(a, ['voice', 0])
}
// fresh ore every hour; what people build stays for good, until the admin page makes the first island new; what they carry stays even then
{
  a.slots[5] = { id: 'gold', n: 7 }; a.ender[1] = { id: 'emerald', n: 3 }; set(100, 40, 100, ID.brick)
  const before = [...L.ORES].length && [...Array(40).keys()].map(i => get(60 + i, 12, 80)).join()
  now += 3600e3; run(0.1); let differs = 0; for (let x = 20; x < 140; x++) for (let z = 20; z < 140; z++) differs += L.ORES.has(get(x, 12, z)); assert(differs > 50, 'there is ore'); assert.equal(get(100, 40, 100), ID.brick, 'the hour leaves buildings alone')
  const kept = realm.keep(), again = createRealm({ clock: () => now, memory: kept }); assert.equal(again.game.world.get(100, 40, 100), ID.brick, 'a restart forgets nothing')
  set(300, 40, 300, ID.brick); now += 864e5; run(0.1); assert.equal(get(100, 40, 100), ID.brick, 'nothing is made anew by itself'); realm.renew(); assert.equal(get(100, 40, 100), ID.air); assert.equal(get(300, 40, 300), ID.brick, 'the other islands never are'); assert.equal(a.slots[5].n, 7); assert.equal(a.ender[1].n, 3)
  const known = JSON.parse(JSON.stringify(realm.profile(a))); realm.leave(a); const c = come(known, 'Ada'); assert.equal(c.slots[5].n, 7); assert.equal(c.ender.find(s => s?.id === 'diamond').n, 5); assert(c.found.has('start'))
}
// it is fast enough for a small free machine
{ realm.game.mobs.add = undefined; const fresh = make(), all = Array.from({ length: 20 }, () => fresh.join(null, () => {}, 'x')); for (const p of all) fresh.hear(p, ['ok', p.pin]); const t = performance.now(); for (let i = 0; i < 200; i++) { now += 50; fresh.update(0.05); if (i % 2) fresh.post() } const ms = (performance.now() - t) / 200; console.log(`20 players: ${ms.toFixed(1)} ms of every 50, ${fresh.game.mobs.list.length} creatures`); assert(ms < 25) }
for (const it of ['guide', 'enderchest']) assert(ITEMS[it])
{   // an admin can hide what they wear from everybody; nobody else can
  const news = [], boss = realm.join(null, n => news.push(...n), 'Hider', null, false, null, true), other = realm.join(null, () => {}, 'Plain', null)
  for (const p of [boss, other]) { p.slots[36] = { id: 'diamond_helmet', n: 1 }; realm.hear(p, ['bare', true, 1]) }
  assert.equal(boss.bare, true); assert.equal(other.bare, false, 'only an admin'); assert(realm.profile(boss).bare, 'and it is kept')
}
console.log('realm ok', SPAWN.length)
