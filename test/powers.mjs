// node test/powers.mjs: what the info of a power says it does is what it does.
import assert from 'node:assert/strict'
import { BLOCKS } from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { ITEMS } from '../src/world/items.js'

let now = 1e12
const realm = createRealm({ clock: () => now }), { world, mobs } = realm.game, p = realm.join(null, () => {}, 'Ada'); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false
let y = 63; while (y > 2 && BLOCKS[world.get(180, y - 1, 180)].soft) y--
const run = n => { for (let i = 0; i < n; i++) { now += 50; realm.update(0.05) } }
const { tell } = p; p.tell = (...a) => { if (a[0] === 'lunge' && a[1] === m.uid) p.me.pos.z = m.pos.z + 1.4; return tell(...a) }   // a page would shoot at them
const { hurt } = mobs; let m, seen; mobs.hurt = (o, n, push, ...a) => { if (o === m && push) seen.push(n); return hurt(o, n, push, ...a) }   // fire has no push
for (const { id, power, once } of Object.values(ITEMS).filter(it => it.power || it.once)) for (const [n, it] of [power || once, power?.second].entries()) {
  if (!it) continue
  assert(it.hits, `${id} ${n + 1} says what it does`)
  mobs.list.length = 0; now += 60000; p.lastPower = -99; realm.update(0.05)   // rested
  p.me.pos.set(180.5, y, 180.5); p.head.set(180.5, y + 1.62, 180.5); p.high = p.base = y; p.life.hp = 20; p.life.dead = null; p.yaw = 0; p.pose = 'stand'; p.aim.set(0, -0.12, -1).normalize(); p.slots[p.slot] = p.slots[42] = null
  mobs.list.length = 0; m = mobs.add('zombie', 180.5, y, 176.5) || mobs.list.at(-1); m.hp = 900; m.numb = 9; m.pos.set(180.5, y, 176.5); seen = []
  const eaten = power?.eaten; p.slots[eaten ? 42 : p.slot] = { id, n: 1 }
  realm.hear(p, eaten ? ['power', n + 1] : n ? ['other', 2, 1] : ['use', 0, true, false]); run(50)
  const says = [...it.hits.matchAll(/(\d+) \+ (\d+)%/g)].map(([, k, more]) => (+k + m.kind.hp * more / 100) * (id === 'grimoire' ? 5 : 1))   // all five find the only one there is
  assert.equal(seen.length > 0, says.length > 0, `${id} ${n + 1}: "${it.hits}", but it did ${seen}`)
  for (const k of seen) assert(says.some(n => Math.abs(n - k) < 1e-6), `${id} ${n + 1}: "${it.hits}", but it did ${k}`)
  if (it.holds) assert(m.numb > it.holds - 2.6 && m.numb <= it.holds && (n || id === 'handfruit' || id === 'truehandfruit' || it.text.includes(`${it.holds} s`)), `${id} ${n + 1}: holds ${it.holds} s, held ${m.numb} more after 2.5 s`); else assert(!(m.numb > 7) , `${id} ${n + 1} holds`)
  assert.equal(/it burns/.test(it.hits), !!m.lit, `${id} ${n + 1}: "${it.hits}", fire`)
}
// a soul heals by a heart
{ mobs.list.length = 0; now += 60000; p.lastPower = -99; realm.update(0.05); p.me.pos.set(180.5, y, 180.5); p.life.hp = 6; p.life.food = 10; for (const z of [177, 184]) { const o = mobs.add('zombie', 180.5, y, z) || mobs.list.at(-1); o.hp = 900; o.numb = 9 } p.slots[42] = { id: 'soulfruit', n: 1 }; realm.hear(p, ['power', 2]); run(30); assert.equal(p.life.hp, 10, 'two souls, two hearts') }
// and where they are from is where they drop
const { FOES, LORDS } = await import('../src/world/lords.js'), { FEATS } = await import('../src/world/feats.js'), given = id => FEATS.some(f => LORDS[f.id] && f.gift.some(g => g[0] === id) && ITEMS[id].from.startsWith(LORDS[f.id].title)), dropped = id => Object.values(FOES).some(k => { const who = k.called.replace(/^an? /, '').toLowerCase(); if (!ITEMS[id].from.toLowerCase().startsWith(who)) return false; for (let i = 0; i < 2000; i++) if (k.loot({}).some(([o, n]) => n && o === id)) return true })
for (const { id, power, once, part } of Object.values(ITEMS)) if ((power || once) && !part && id !== 'clonescroll') assert(given(id) || dropped(id), `${id} is not from ${ITEMS[id].from}`)
for (const id of ['cursemark', 'clonescroll', 'storm_curseplate']) assert(!ITEMS[id].from, `nobody says where ${id} comes from`)
console.log('ok')
process.exit(0)
