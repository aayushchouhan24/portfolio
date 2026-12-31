// node test/cast.mjs: friends who go along to Orochimaru as Naruto, Sakura and Sai: who may, what they can do, and that nothing of their own is lost.
import assert from 'node:assert/strict'
import { HIDEOUT } from '../src/world/hideout.js'
import { ITEMS, POWER, partOf } from '../src/world/items.js'
import { createRealm } from '../src/world/realm.js'
import { PEOPLE_BEATEN, TELLERS } from '../src/world/tale.js'

let now = 1e12; const realm = createRealm({ clock: () => now }), { mobs } = realm.game, { hall, side } = HIDEOUT, all = []
const come = name => { const p = realm.join(null, () => {}, name), told = [], { tell } = p; realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; p.tell = (...a) => { told.push(a); tell(...a) }; let seq = 0; const o = { p, told, at: [100, 40, 100], wish: (...w) => realm.hear(p, [...w, ++seq]), get part() { return partOf(p.slots) } }; all.push(o); return o }
const run = (secs, safe = true) => { for (let n = 0; n < secs * 20; n++) { for (const { p, at: [x, y, z] } of all) { p.me.pos.set(x, y, z); p.head.set(x, y + 1.6, z); p.high = p.base = y; p.air = p.pin = 0; p.me.ground = true; if (safe) Object.assign(p.life, { hp: 20, dead: null, fire: 0 }) } now += 50; realm.update(0.05) } }
const him = name => mobs.list.find(m => m.name === name && !m.dying && m.pos.y > -5), office = o => { const t = TELLERS.find(t => t.id === 'leafhokage'); o.at = [t.at[0] + 2, t.y, t.at[1] + 1] }
const ada = come('Ada'), bob = come('Bob'), cy = come('Cy'); for (const n of PEOPLE_BEATEN) ada.p.stats[`slew_${n}`] = 1; for (const o of all) office(o); run(1)
bob.p.slots[POWER] = { id: 'thunderfruit', n: 1 }; const may = o => realm.game.parts(o.p)
// who may: only in the party of somebody who goes after him
bob.wish('part', 'naruto'); assert.equal(bob.part, '', 'nobody goes there'); ada.wish('mission', 'oro', true); assert.equal(ada.p.missions.oro, 1); run(1); bob.wish('part', 'naruto'); assert.equal(bob.part, '', 'no party'); assert.equal(may(bob), null)
for (const o of [ada, bob, cy]) { run(1); o.wish('group', 'leaf') } assert.equal(ada.p.group, 'leaf'); assert.equal(may(bob).by, 'Ada'); assert.equal(may(ada), null, 'she goes as herself'); run(2); assert(him('naruto')?.escort === ada.p && him('sai'), 'without friends they walk with her')
bob.at = [100, 40, 100]; run(0.2); bob.wish('part', 'naruto'); assert.equal(bob.part, '', 'only at Tsunade'); office(bob); run(0.2); bob.wish('part', 'hokage'); assert.equal(bob.part, '')
bob.wish('part', 'naruto'); assert.equal(bob.part, 'naruto'); assert.equal(may(cy).taken.naruto, 'Bob'); cy.wish('part', 'naruto'); assert.equal(cy.part, '', 'nobody is there twice'); cy.wish('part', 'sakura'); assert.equal(cy.part, 'sakura'); run(2.5); assert(!him('naruto') && !him('sakura') && him('sai'), 'those they play do not walk with her as well')
// his own power is safe, and the other one cannot be kept
assert.equal(realm.profile(bob.p).slots[POWER].id, 'thunderfruit', 'saved is what is his'); assert.equal(realm.profile(cy.p).slots[POWER], null); bob.wish('bag'); for (const w of [['click', `s${POWER}`, 0], ['click', `s${POWER}`, 2], ['key', `s${POWER}`, 0], ['toss', `s${POWER}`, true]]) bob.wish('move', w); assert.equal(bob.part, 'naruto'); assert(!bob.p.bag.carried && !bob.p.slots.slice(0, 40).some(s => ITEMS[s?.id]?.part)); bob.wish('shut')
bob.p.life.god = true; bob.wish('bag'); bob.wish('move', ['any', 'partsai', true]); assert(!bob.p.slots.some(s => s?.id === 'partsai'), 'not even in creative mode'); bob.wish('shut'); bob.p.life.god = false
bob.p.slots[0] = { id: 'dragonfruit', n: 1 }; bob.p.slot = 0; bob.wish('use', 0, true); run(0.3); assert.equal(bob.part, 'naruto', 'no fruit takes its place')
// back again, and once more
bob.wish('part', ''); assert.equal(bob.part, ''); assert.equal(bob.p.slots[POWER].id, 'thunderfruit'); run(2.5); assert(him('naruto'), 'he walks with her again'); bob.wish('part', 'naruto'); run(1)
// what Sakura can do: her party is healed, others are not
{ cy.p.life.hp = bob.p.life.hp = 6; cy.wish('power', 2); assert(cy.p.life.hp < 14, 'her hands make their signs first'); run(0.6); assert(cy.p.life.hp >= 14 && bob.p.life.hp >= 14, 'four hearts') }
// his clones look like Naruto
bob.wish('power', 2); run(0.7); { const c = mobs.shadows(bob.p); assert.equal(c.length, 4); assert(c.every(m => m.skin === 'naruto')) }
// the fight: the two are not there twice, except in a film, and he and Kabuto are stronger
ada.at = [hall.x - 4, hall.y, hall.z]; bob.at = [hall.x - 6, hall.y, hall.z + 2]; cy.at = [hall.x - 6, hall.y, hall.z - 2]; run(4); const r = mobs.finale.run; assert(r?.part === 1, 'it begins'); assert.equal(r.players.length, 3)
assert(him('naruto') && him('sakura') && him('sai'), 'in the film somebody stands in for them'); run(9.5); assert(!him('naruto') && !him('sakura') && him('sai'), 'after it they are gone'); run(10); assert(all.some(o => o.told.some(t => t[1] === 'v.lastsakura.met')), 'her words are heard all the same')
const k = him('kabuto'); assert.equal(k.party, 3); run(1); assert.equal(r.boss.party, 3); assert(r.boss.hp > r.boss.kind.hp * 2); assert.equal(may(bob), null, 'too late to choose')
// Kabuto goes after them, and they can beat him
bob.at = [side.x, side.y, side.z + 2]; run(1); for (let n = 0; n < 200 && him('kabuto'); n++) { k.sore = 0; mobs.hurt(k, 60, null, 0, bob.p); run(0.05) } assert(!him('kabuto'), 'Kabuto has fallen'); assert(all.some(o => o.told.some(t => t[1] === 'v.lastkabuto.falls')))
// the story goes on without them, to its end
const hit = to => { for (let n = 0; n < 60 && r.boss.guarded; n++) run(0.5); const { part } = r; for (let n = 0; n < 1500 && r.part === part; n++) { const m = r.boss; if (m.hp <= to * m.kind.hp * m.party + 0.5) return; Object.assign(m, { sore: 0, hid: false, glide: false }); ada.at = [m.pos.x + 3, m.pos.y, m.pos.z]; run(0.05); mobs.hurt(m, 40, null, 0, ada.p); run(0.05) } }
hit(0.7); assert.equal(r.part, 2); run(11); for (const o of all) o.at = [hall.x + 8, r.up.y, hall.z + all.indexOf(o)]; run(2); hit(0.05); assert.equal(r.part, 3); run(13); for (const n of ['hashirama', 'tobirama']) { const m = him(n); m.sore = 0; mobs.hurt(m, 99999, null, 0, bob.p) } run(2); hit(0.05); assert.equal(r.part, 5); run(11)
hit(0.74); run(3); hit(0.54); run(1); assert(him('naruto') && him('sakura'), 'again they are stood in for'); run(15); assert(r.hit, 'Naruto has struck'); assert(!him('naruto') && !him('sakura')); hit(0.1); assert.equal(r.part, 6); run(12)
assert.equal(ada.p.stats.slew_orochimaru, 1); assert.equal(ada.p.missions.oro, 2); assert(!bob.p.stats.slew_orochimaru && !bob.p.slots.some(s => s?.id === 'cursemark'), 'his own story is still before him'); assert(bob.told.some(t => /helped to bring Sasuke/.test(t[1])))
run(18); assert(!mobs.finale.run); assert.equal(bob.part, ''); assert.equal(bob.p.slots[POWER].id, 'thunderfruit', 'he has his own power again'); assert.equal(cy.part, ''); assert.equal(cy.p.slots[POWER], null)
// who leaves the party is nobody but themselves
ada.p.missions.oro = 1; office(ada); office(cy); run(1); cy.wish('part', 'sai'); assert.equal(cy.part, 'sai'); run(1); cy.wish('group', ''); run(2); assert.equal(cy.part, '')
console.log('cast ok')
process.exit(0)
