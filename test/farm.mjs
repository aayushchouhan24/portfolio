// node test/farm.mjs: second accounts that collect for a first one are banned at the fourth, and nobody else ever is.
import assert from 'node:assert/strict'
import { openStore } from '../server/index.js'
import { createFarm } from '../server/farm.js'
import { createRealm } from '../src/world/realm.js'

const T = Date.UTC(2026, 11, 1), H = 3600e3
/** main and n others who each hand over `much`. how(i): what is special about the i-th. */
async function run(n, how = () => ({}), top = {}, much = 40) {
  const store = await openStore(''), told = [], banned = [], visit = (player, from, to, ip, device = 'Chrome') => store.saveVisit({ _id: `${player}${from}`, player, came: new Date(T + from * H), left: new Date(T + to * H), ip, device, language: 'en' })
  const given = createFarm({ store, here: key => key === 'main' ? { stats: { time: top.time ?? 90000 }, tell: (...a) => told.push(a[1]) } : null, async ban(key) { banned.push(key); await store.mark(key, { banned: true }) } })
  await store.savePlayer('main', { browser: 'B', ...top }); await visit('main', 0, 2, '1.1.1.1')
  for (let i = 0; i < n; i++) {
    const h = { browser: `b${i}`, time: 1800, ip: '1.1.1.1', from: 3 + i, ...how(i) }, key = h.key || `alt${i}`
    await store.savePlayer(key, { browser: h.browser, stats: { time: h.time }, ...h.role && { role: h.role } }); await visit(key, h.from, h.from + 0.9, h.ip, h.device)
    if (h.back) await given('main', { key }, 2)
    await given(key, { key: 'main', stats: { time: 90000 } }, much)
  }
  return { told, banned, store, given }
}
const three = await run(3); assert.equal(three.banned.length, 0); assert.equal(three.told.length, 3); assert.match(three.told[2], /3 of 3/)
const four = await run(4); assert.deepEqual(four.banned.sort(), ['alt0', 'alt1', 'alt2', 'alt3', 'main']); assert.equal(four.told.length, 3)
assert.equal((await run(4, () => ({ browser: 'B', ip: '9.9.9.9' }))).banned.length, 5, 'the same browser on another line')
for (const [what, how, top, much] of [
  ['friends elsewhere', i => ({ ip: `2.2.2.${i}` })], ['friends in one house, here together', () => ({ from: 1 })], ['another device in the house', () => ({ device: 'Phone' })],
  ['old friends who have played long', () => ({ time: 50000 })], ['friends who trade both ways', () => ({ back: true })], ['one second account, often', () => ({ key: 'alt' })], ['small gifts', undefined, {}, 3], ['the owner', undefined, { role: 'admin' }], ['an operator', undefined, { op: true }],
]) { const r = await run(8, how, top, much); assert.equal(r.banned.length, 0, what); assert.ok(r.told.length <= (what.startsWith('one') ? 1 : 0), what) }

// what the world sees: thrown down, or laid into a chest
const gave = [], realm = createRealm({ on: { given: (from, p, much) => gave.push([from, p.key, much]) } }), join = key => { const p = realm.join(null, () => {}, key, null, false, key); return p }
const a = join('a'), b = join('b'), chest = Array(27).fill(null), wipe = p => p.slots.fill(null); wipe(a); wipe(b)
a.slots[0] = { id: 'diamond', n: 20 }
a.bag.open('chest', chest); a.bag.move(['click', 's0', 2]); a.bag.close(); assert.equal(gave.length, 0)
a.bag.open('chest', chest); a.bag.move(['click', 'b0', 1]); a.bag.close(); assert.equal(gave.length, 0, 'taking back ones own is no gift')
b.bag.open('chest', chest); b.bag.move(['click', 'b0', 2]); b.bag.close(); assert.deepEqual(gave, [['a', 'b', 10]])
// thrown on the ground: only what is thrown on purpose knows who it is from, and only another one's hands count
const { createDrops } = await import('../src/world/drops.js'), { createGifts } = await import('../src/world/gifts.js'), { Vector3 } = await import('three'), got = []
const two = ['a', 'b'].map((key, i) => ({ key, awake: true, life: { dead: false }, me: { pos: new Vector3(5 + i * 20, 10, 5) }, bag: { open() {}, close() {} }, take: () => 0, sfx() {} })), game = { players: two, sfx() {}, world: { get: () => 0, bodies: null } }
game.gifts = createGifts({ players: two, given: (from, p, much) => got.push([from, p.key, much]) })
const drops = createDrops(game), lay = (x, from) => { drops.item({ id: 'diamond', n: 5 }, new Vector3(x, 10.5, 5), new Vector3(), 0, from); drops.items.at(-1).wait = -1; drops.update(0.01) }
lay(25, 'a'); lay(5, 'a'); lay(25, null); assert.deepEqual(got, [['a', 'b', 5]])

// what the other hand and the place for a power take
{ const { bag, slots } = a; wipe(a); const put = (id, to) => { slots[0] = { id, n: 1 }; slots[40] = slots[42] = null; bag.open('bag'); bag.move(['click', 's0', 0]); bag.move(['click', to, 0]); const is = slots[+to.slice(1)]?.id === id; bag.carried = null; bag.close(); return is }
  for (const [id, hand, power] of [['shield', 1, 0], ['grimoire', 1, 1], ['sandgourd', 1, 0], ['sandfruit', 0, 1], ['thunderfruit', 0, 1], ['torch', 1, 0], ['bread', 1, 0], ['stone', 0, 0], ['diamond_sword', 0, 0], ['fishingrod', 0, 0]]) { assert.equal(put(id, 's40'), !!hand, `${id} in the other hand`); assert.equal(put(id, 's42'), !!power, `${id} as a power`); slots[41] = null; assert.equal(put(id, 's41'), id === 'sandgourd', `${id} on the back`); slots[41] = null } }
console.log('farm ok')
process.exit(0)
