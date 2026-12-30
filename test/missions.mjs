// node test/missions.mjs: the Hokage sends us after Gaara with two of her people, and Luffy asks us along to Onigashima.
import assert from 'node:assert/strict'
import { createRealm } from '../src/world/realm.js'
import { MISSIONS, TELLERS } from '../src/world/tale.js'
import { blocked } from '../src/world/body.js'

let now = 1e12; const realm = createRealm({ clock: () => now }), { mobs, world } = realm.game, told = []
const come = (known, name) => { const p = realm.join(known, () => {}, name); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; const { tell } = p; p.tell = (...a) => { told.push(a); tell(...a) }; return p }
const stand = (p, x, y, z) => { p.me.pos.set(x, y, z); p.head.set(x, y + 1.6, z); p.high = p.base = y; p.air = p.pin = 0; p.me.ground = true; Object.assign(p.life, { hp: 20, dead: null, fire: 0 }); p.safe = 0 }
const run = (secs, ...at) => { for (let n = 0; n < secs * 20; n++) { for (const [p, ...to] of at) stand(p, ...to); now += 50; realm.update(0.05) } }
const by = p => mobs.list.filter(m => m.escort === p).map(m => m.name).sort(), heard = what => told.some(t => t[0] === 'sfx' && t[1] === what)
let seq = 0; const wish = (p, ...w) => realm.hear(p, [...w, ++seq])

for (const id of ['leafhokage', 'shipluffy', 'shipzoro', 'shipsanji']) { const t = TELLERS.find(t => t.id === id); assert(!blocked(world, { x: t.at[0], y: t.y, z: t.at[1] }, 0.3, 1.9), `${t.name} has room`); assert(blocked(world, { x: t.at[0], y: t.y - 0.3, z: t.at[1] }, 0.3, 0.2), `${t.name} stands on something`) }

const p = come(null, 'Ada'), office = TELLERS.find(t => t.id === 'leafhokage'), here = [office.at[0] + 2, office.y, office.at[1] + 1]
run(1, [p, 100, 40, 100]); wish(p, 'mission', 'gaara', true); assert.equal(p.missions.gaara, 0, 'not from far away'); wish(p, 'mission', '__proto__', true)
run(1, [p, ...here]); wish(p, 'mission', 'gaara', false); assert.equal(p.missions.gaara, 0)
wish(p, 'mission', 'gaara', true); assert.equal(p.missions.gaara, 1); run(3, [p, ...here])
assert.deepEqual(by(p), ['kakashi', 'naruto'], 'both come along'); assert(mobs.list.find(m => m.tale === 'leafnaruto').hid && mobs.list.find(m => m.tale === 'leafkakashi').hid, 'and are not at home')
run(14, [p, ...here]); for (const l of ['v.withnaruto.join', 'v.kakashi.join']) assert(heard(l), l)
// who was not sent is sent away: no fight, and the page is told whom to find
{ const s = come(null, 'Di'), oni = [227.5, 46, 246.5], sand = [343.5, 30, 302.5], rest = [p, ...here]; for (const [place, name, id, words] of [[oni, 'blueoni', 'kaido', /not worthy.*Straw Hats/], [sand, 'gaara', 'gaara', /message to Tsunade/]]) {
  told.length = 0; run(6, [s, ...place], rest); const m = mobs.list.find(m => m.name === name); assert(m?.sleeps, `${name} does not wake`); assert(told.some(t => t[0] === 'line' && words.test(t[1])), `${name} says why`); assert(told.some(t => t[0] === 'seek' && t[1] === id)); const { hp } = m; mobs.hurt(m, 50, null, 0, s); assert.equal(m.hp, hp) }
  s.missions.kaido = 1; run(6, [s, ...oni], rest); assert(!mobs.list.find(m => m.name === 'blueoni').sleeps, 'whom Luffy sent he fights'); realm.leave(s); for (const m of mobs.list) if (['blueoni', 'gaara'].includes(m.name)) m.pos.y = -9 }
// they follow, however one travels
const village = [office.at[0] - 40, 29, office.at[1]]; run(8, [p, ...village]); for (const m of mobs.list) if (m.escort === p) assert(m.pos.distanceTo(p.me.pos) < 9, `${m.name} is ${m.pos.distanceTo(p.me.pos)} away`)
// somebody else has their own, and who leaves takes them along
const q = come(null, 'Bo'); run(1, [p, ...village], [q, ...here]); wish(q, 'mission', 'gaara', true); run(3, [p, ...village], [q, ...here]); assert.deepEqual(by(q), ['kakashi', 'naruto']); assert.equal(by(p).length, 2)
wish(q, 'mission', 'gaara', false); run(2, [p, ...village], [q, ...here]); assert.deepEqual(by(q), [], 'given up'); assert.equal(by(p).length, 2)
// to the desert: they fight him with us from the start, but never without us
const lair = [338.5, 30, 302.5]; run(6, [p, lair[0] + 5, lair[1], lair[2]], [q, ...here]); let g = mobs.list.find(m => m.name === 'gaara'); assert(g && !g.sleeps, 'he wakes'); assert(heard('v.withnaruto.there'))
{ const { hp } = g; g.hitAt = -99; run(2, [p, lair[0] + 5, lair[1], lair[2]], [q, ...here]); assert.equal(g.hp, hp, 'nothing happens while we only watch') }
const kill = name => { for (let n = 0; n < 4000; n++) { const m = mobs.list.find(m => m.name === name && !m.dying); if (!m) return; m.hid = false; m.sore = 0; m.numb = 0; mobs.hurt(m, 40, null, 0, p); run(0.05, [p, m.seat[0] + 5, m.seat[1], m.seat[2]], [q, ...here]) } assert.fail(`${name} does not fall`) }
kill('gaara'); run(2, [p, lair[0] + 5, lair[1], lair[2]], [q, ...here]); assert(mobs.list.some(m => m.name === 'shukaku')); assert.equal(p.missions.gaara, 1, 'not over yet'); kill('shukaku')
assert.equal(p.missions.gaara, 2, 'done'); run(14, [p, lair[0] + 5, lair[1], lair[2]], [q, ...here]); for (const l of ['v.withnaruto.done', 'v.kakashi.done']) assert(heard(l), l)
run(12, [p, lair[0] + 5, lair[1], lair[2]], [q, ...here]); assert.deepEqual(by(p), [], 'and they go home'); assert(!mobs.list.find(m => m.tale === 'leafnaruto').hid)
// Luffy
const luffy = TELLERS.find(t => t.id === 'shipluffy'), deck = [luffy.at[0] - 2, luffy.y, luffy.at[1]]; run(1, [q, ...deck], [p, ...here]); wish(q, 'mission', 'kaido', true); assert.equal(q.missions.kaido, 1); assert.deepEqual(by(q), [])
run(4, [q, 227.5, 46, 246.5], [p, ...here]); assert(heard('v.shipluffy.meet'), 'he is there before us'); run(11, [q, 227.5, 46, 246.5], [p, ...here]); assert(!by(q).includes('strawhat'), 'and runs ahead')
q.beat('blueoni'); assert.equal(q.missions.kaido, 1); q.beat('shuten'); assert.equal(q.missions.kaido, 2)
// who has beaten him before is not left standing before a sleeper: he wakes for the mission, once a day
{ const r = come(null, 'Cy'); r.stats.slew_shukaku = 1; mobs.list.filter(m => ['gaara', 'shukaku'].includes(m.name)).forEach(m => { m.pos.y = -9 }); const near = [r, lair[0] + 5, lair[1], lair[2]], off = [[p, ...here], [q, ...here]]
  run(75, [r, lair[0] + 60, lair[1] + 4, lair[2]], ...off); run(4, near, ...off); let s = mobs.list.find(m => m.name === 'gaara'); assert(s?.sleeps, 'without a mission he sleeps on')
  run(1, [r, ...here], ...off); wish(r, 'mission', 'gaara', true); run(5, near, ...off); s = mobs.list.find(m => m.name === 'gaara'); assert(s && !s.sleeps && s.side.has(r), 'with one he wakes'); assert.deepEqual(by(r), ['kakashi', 'naruto'])
  r.beat('shukaku'); assert.equal(r.missions.gaara, 2) }
// it is kept
const kept = realm.leave ? realm.leave(q) : null; const again = come({ ...(kept || {}), missions: { gaara: 1, kaido: 2, nonsense: 7 } }, 'Bo'); assert.deepEqual(again.missions, { gaara: 1, kaido: 2, oro: 0 }); assert(again.called.includes('naruto'))
for (const M of Object.values(MISSIONS)) assert(TELLERS.some(t => t.id === M.by && t.ask))
console.log('missions ok')
