// node test/summon.mjs: whoever an operator calls up is there and stays, in creative mode as well: a lord without a home once took the whole world down with him.
import assert from 'node:assert/strict'
import { SUMMON } from '../src/world/commands.js'
import { createRealm } from '../src/world/realm.js'

let now = 1e12, said = ''; const realm = createRealm({ clock: () => now }), { mobs, sky } = realm.game, p = realm.join(null, () => {}, 'Ada', null, true, 'a'.repeat(64)), { tell } = p
realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.tell = (...a) => { if (a[0] === 'line') said += a[1]; tell(...a) }
for (const god of [true, false]) for (const k of SUMMON) {
  const run = secs => { for (let n = 0; n < secs * 20; n++) { now += 50; p.life.god = god; p.life.hp = 20; p.life.dead = null; realm.update(0.05) } }
  mobs.list.length = 0; sky.time = 0.75; now += 9000; run(0.1); said = ''; realm.hear(p, ['cmd', `/summon ${k}`]); const m = mobs.list.find(m => m.name === k)
  assert.match(said, / is here/, k); assert(m, `${k} is there`); const far = m.pos.distanceTo(p.me.pos); assert(far > 1.5 && far < 30, `${k} stands before us, not around our head: ${far}`)
  run(2); if (god) assert(mobs.list.includes(m) && m.pos.y > 0 && !m.hid, `${k} stays`)
  if (m.kind.ally) assert.equal(m.escort, p, `${k} goes with us`)
  else if (!god && m.kind.lord) { for (let n = 0; n < 300 && mobs.list.includes(m) && !m.dying; n++) { m.sore = 0; m.hid = false; mobs.hurt(m, m.kind.hp / 20, null, 0, p); run(0.05) } run(1); assert(!mobs.list.includes(m) || m.dying, `${k} can be beaten`) }
}
console.log('summon ok:', SUMMON.length)
process.exit()
