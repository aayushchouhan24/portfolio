// node test/roam.mjs: lords who are not in a fight walk about or fly over their land, mind nobody who comes by, and fight only who challenges them. Only those of a mission come for whoever was sent.
import assert from 'node:assert/strict'
import { LAIRS } from '../src/world/isles.js'
import { LORDS } from '../src/world/lords.js'
import { createRealm } from '../src/world/realm.js'
import { NEEDS } from '../src/world/tale.js'

const ring = l => l.ring || LORDS[l.name].sees + 7, floats = l => l.floats && l.name !== 'thundergod'
for (const a of LAIRS) for (const b of LAIRS) if (a !== b && !floats(a) && !floats(b)) assert(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) >= ring(a) + ring(b), `${a.name} and ${b.name} are too close`)
for (const lair of LAIRS) {
  let now = 1e12; const realm = createRealm({ clock: () => now }), { mobs } = realm.game, first = lair.first || lair.name, beast = LORDS[lair.name].beast, him = name => mobs.list.find(m => (name ? m.name === name : [first, lair.name].includes(m.name)) && m.lair === lair && !m.dying)
  const p = realm.join(null, () => {}, 'Ada', null, false, 'a'.repeat(64)), told = [], { tell } = p; realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; p.tell = (...e) => { told.push(e); tell(...e) }; const { after } = LORDS[lair.name]; if (after) p.stats[`slew_${after}`] = 1
  const at = [lair.at[0] + 3.5, lair.at[1] + 1, lair.at[2] + 0.5], run = (secs, alive = true) => { for (let n = 0; n < secs * 20; n++) { p.me.pos.set(...at); p.head.set(at[0], at[1] + 1.6, at[2]); p.high = p.base = at[1]; p.air = p.pin = 0; p.firm = true; if (alive) { p.life.hp = 20; p.life.dead = null } now += 50; realm.update(0.05) } }
  // by day and by night, right through the middle of it: nothing but a walk
  run(3); let m = him(); assert(m, `${first} is there`); const blows = [], { hurt } = p.life, seen = [], high = []; p.life.hurt = (n, why, ...a) => { if (why.includes(LORDS[first].called)) blows.push(why); return hurt(n, why, ...a) }; let far = 0, back = 0
  for (let n = 0; n < 40 || n < 160 && far < 1; n++) { const [x, z] = [m.pos.x, m.pos.z]; run(1); back = Math.max(back, Math.hypot(m.pos.x - x, m.pos.z - z)); seen.push([m.pos.x, m.pos.z]); high.push(m.pos.y); far = Math.max(far, Math.hypot(m.pos.x - m.seat[0], m.pos.z - m.seat[2])); assert(m.sleeps && !m.angry && !m.act && !m.side?.size, `${first} minds nobody`) } assert.deepEqual(blows, [])   // those who serve there may strike, he does not
  const walked = seen.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - seen[i][0], z - seen[i][1]), 0); assert(walked > (beast ? 100 : 4), `${first} goes about: ${walked.toFixed(1)}`); assert(far < (beast ? 45 : 20), `${first} stays in his land: ${far.toFixed(1)}`)
  assert(back < 13, `${first} is never all at once somewhere else: ${back.toFixed(1)}`); if (beast) assert(m.glide && Math.min(...high.slice(12)) > m.seat[1] + 4, `${first} stays in the air: ${Math.min(...high.slice(12)) - m.seat[1]}`); else assert(Math.min(...high) > m.seat[1] - 7, `${first} falls off nothing`)
  mobs.hurt(m, 50, null, 0, p); assert.equal(m.hp, m.kind.hp, 'and cannot be hurt'); assert(!mobs.rings().length)
  // the fight
  const quest = NEEDS[lair.name]; if (quest) { assert(!mobs.past(p), `${first}: nobody challenges him who was not sent`); p.missions[quest] = 1; run(1.5); assert(!him().sleeps && him().side.has(p), `${first} comes for who was sent`) } else { assert.equal(mobs.past(p), m); realm.hear(p, ['rematch']); assert(!m.sleeps && m.side.has(p), `${first} is challenged`) }
  run(3); assert(him().fight > 0); assert.equal(mobs.rings().length, 1)
  // she dies, wakes up elsewhere, and comes back for her things: he leaves her alone
  p.life.dead = 'x'; run(1, false); const home = [...at]; at[0] += 200; p.life.dead = null; run(15); at[0] = home[0]; told.length = blows.length = 0; run(12); m = him(); assert(m && m.sleeps && !m.side?.size && m.name === first, `${first} is calm again`); assert.deepEqual(blows, []); assert(!told.some(t => t[0] === 'ring' && t.length > 1), 'and the way is free')
  assert(!mobs.past(p), 'one fight a day'); realm.game.sky.days++; if (!quest) assert(mobs.past(p), 'tomorrow again')
}
console.log('roam ok')
process.exit(0)
