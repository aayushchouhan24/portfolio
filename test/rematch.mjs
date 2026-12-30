// node test/rematch.mjs: who has beaten a lord may ask for another fight, for no more than a common enemy gives, and a party finds him stronger.
import assert from 'node:assert/strict'
import { createRealm } from '../src/world/realm.js'
import { LAIRS } from '../src/world/isles.js'
import { ITEMS } from '../src/world/items.js'
import { LORDS } from '../src/world/lords.js'

for (const lair of LAIRS.filter(l => ['emberlord', 'shukaku', 'frostdragon', 'blueoni'].includes(l.name))) {
  let now = 1e12; const realm = createRealm({ clock: () => now }), { mobs } = realm.game, first = lair.first || lair.name, told = []
  const come = name => { const p = realm.join(null, () => {}, name); Object.assign(p.missions, { gaara: 2, kaido: 2 }); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; const { tell } = p; p.tell = (...a) => { told.push(a); tell(...a) }; for (const n in LORDS) p.stats[`slew_${n}`] = 1; return p }
  const all = ['Ada', 'Bo', 'Cy'].map(come), [p, bo, cy] = all, at = [lair.at[0] + 0.5, lair.at[1], lair.at[2] + 0.5]; let far = false
  const him = name => mobs.list.find(m => m.name === name && !m.dying)
  const run = secs => { for (let n = 0; n < secs * 20; n++) { const m = him(first) || him(lair.name), s = m?.seat || at; for (const o of all) { const x = s[0] + 4 + (far ? 150 : 0); o.me.pos.set(x, s[1], s[2]); o.head.set(x, s[1] + 1.6, s[2]); o.high = o.base = s[1]; o.air = 0; o.pin = 0; Object.assign(o.life, { hp: 20, dead: null, fire: 0 }); o.safe = 0 } now += 50; realm.update(0.05) } }
  for (const [o, g] of [[p, 'Red'], [bo, 'Red']]) { run(0.6); realm.hear(o, ['group', g]) }
  run(3); let m = him(first); assert(m?.sleeps, `${first} sleeps before those who have beaten him`); assert.equal(mobs.past(p), m); assert(!mobs.hurt(m, 5, null, 0, p))
  delete cy.stats[`slew_${lair.name}`]; assert.equal(mobs.past(cy), m, 'who has not beaten him yet may challenge him as well'); cy.stats[`day_${lair.name}`] = realm.game.sky.days + 1; assert(!mobs.past(cy), 'once a day'); delete cy.stats[`day_${lair.name}`]; cy.stats[`slew_${lair.name}`] = 1

  const day = `day_${lair.name}`, morning = () => { realm.game.sky.days++ }
  realm.hear(p, ['rematch']); assert(!m.sleeps, 'awake'); assert(m.side.has(p) && m.side.has(bo), 'the whole party'); assert(!m.side.has(cy), 'and nobody else'); assert(p.stats[day] && bo.stats[day] && !cy.stats[day]); assert(!mobs.past(p))
  { m.sore = 0; m.hid = false; const { hp } = m; delete cy.stats[`slew_${lair.name}`]; assert(!mobs.hurt(m, 5, null, 0, cy) && m.hp === hp, 'somebody else cannot join in, new to him or not'); assert(/Ada is fighting/.test(JSON.stringify(told.at(-1)))); cy.stats[`slew_${lair.name}`] = 1; assert(mobs.hurt(m, 5, null, 0, bo), 'the party can'); m.hp = hp; m.act = null }
  run(3); assert(m.fight > 0, `${first} fights again`); assert.equal(m.party, 2); assert(m.hp > m.kind.hp * 1.9, 'twice the health'); assert.match(m.says, new RegExp(` / ${(m.kind.shows || m.kind.hp) * 2} `)); assert(told.some(t => /party of 2/.test(JSON.stringify(t))), JSON.stringify(told.slice(-3)).slice(0, 300))
  // half as hard again
  { const { hurt } = p.life, got = []; p.life.hurt = n => (got.push(n), false); const one = { ...m, party: 1 }; for (const by of [one, m, { ...m, party: 3 }]) { p.dodged = -99; p.busy = null; p.struck(8, 'x', m.pos, 0, by) } p.life.hurt = hurt; const [a, b, c] = got; assert(b > a && c > b); if (realm.game.hard() > 1) assert.deepEqual([b / a, c / a], [1.5, 2]) }
  // a third one: what he has lost stays lost
  m.hp *= 0.5; const part = m.hp / (m.kind.hp * 2); run(0.6); realm.hear(cy, ['group', 'Red']); run(1.5); assert.equal(m.party, 3); assert(Math.abs(m.hp / (m.kind.hp * 3) - part) < 0.12, 'the same share')
  if (lair.first) { m.hid = false; m.sore = 0; mobs.hurt(m, 1e6, null, 0, p); m = him(lair.name); assert.equal(m.party, 3); assert.equal(m.hp, m.kind.hp * 3, 'his second half as well') }

  // his fall
  for (const o of all) o.slots.fill(null); const { gain } = p.life; let xp = 0; p.life.gain = n => { xp += n; gain?.call(p.life, n) }
  m.hid = false; m.sore = 0; m.act = null; mobs.hurt(m, 1e6, null, 0, p); assert(m.dying); assert.equal(xp, 8, 'no more xp than for a pirate'); assert(p.slots.every(s => !s || ['goldnugget', 'shell', 'iron'].includes(s.id) || ITEMS[s.id.replace(/^true/, '')].once), JSON.stringify(p.slots.filter(Boolean))); assert.equal(p.stats[`slew_${lair.name}`], 1)
  run(66); m = him(first); assert(m?.sleeps, `${first} is back and sleeps`); assert(!mobs.past(p), 'once a day'); realm.hear(p, ['rematch']); assert(m.sleeps); morning(); assert.equal(mobs.past(p), m, 'and again the next morning')

  // alone, and away in the middle of it: he sleeps, as strong as ever, until one asks again
  for (const o of all) { run(0.6); realm.hear(o, ['group', '']) } realm.hear(p, ['rematch']); run(2); assert.equal(m.party || 1, 1); assert(m.hp <= m.kind.hp); assert(!m.side.has(bo))
  // out of the arena, as who died and woke up at home (held: where the wall would put them back to): a few seconds to come back, nothing from out there hurts him, and then it is lost
  m.hp = m.kind.hp / 2; far = true; p.held = null; run(7); assert(m.side && m.hp <= m.kind.hp / 2, 'he waits'); m.sore = 0; m.hid = false; assert(!mobs.hurt(m, 5, null, 0, p), 'not from outside'); assert(told.some(t => /Come back/.test(JSON.stringify(t)))); far = false; run(1); assert(m.side?.has(p) && m.hp <= m.kind.hp / 2 && m.alone === 0, 'on it goes')
  far = true; p.held = null; run(13); assert(!m.side && m.hp > m.kind.hp / 2, 'lost'); m.sore = 0; m.hid = false; far = false; run(0.1); assert(!mobs.hurt(m, 5, null, 0, p), 'not twice a day'); morning()
  mobs.list.splice(mobs.list.indexOf(m), 1); far = true; run(2); far = false; run(3); assert(him(first)?.sleeps, 'asleep again')
  // the first time everything is as it was
  delete p.stats[`slew_${lair.name}`]; run(3); realm.hear(p, ['rematch']); run(2); m = him(first); assert(!m.sleeps && m.fight > 0); if (lair.first) { m.hid = false; m.sore = 0; mobs.hurt(m, 1e6, null, 0, p); m = him(lair.name) } xp = 0; m.hid = false; m.sore = 0; m.act = null; mobs.hurt(m, 1e6, null, 0, p); assert.equal(xp, LORDS[lair.name].xp); assert(p.slots.some(s => s?.id === 'goldenapple'))
  console.log(lair.name, 'ok')
}
console.log('rematch ok'); process.exit()
