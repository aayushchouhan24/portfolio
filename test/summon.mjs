// node test/summon.mjs: whoever an operator calls up is there and stays, in creative mode as well: a lord without a home once took the whole world down with him.
import assert from 'node:assert/strict'
import { SUMMON } from '../src/world/commands.js'
import { createRealm } from '../src/world/realm.js'

let now = 1e12, said = '', realm, mobs, sky, p
/** A new world after everybody who may have left a crater. */
const fresh = () => { realm = createRealm({ clock: () => now }); ({ mobs, sky } = realm.game); p = realm.join(null, () => {}, 'Ada', null, true, 'a'.repeat(64)); const { tell } = p; realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.tell = (...a) => { if (a[0] === 'line') said += a[1]; tell(...a) } }
const run = (secs, god, till = () => false) => { for (let n = 0; n < secs * 20; n++) { now += 50; p.life.god = god; p.life.hp = 20; p.life.dead = null; p.safe = 0; realm.update(0.05); if (till()) return true } return false }
const call = (k, god) => { mobs.list.length = 0; sky.time = 0.75; run(0.4, god); said = ''; realm.hear(p, ['cmd', `/summon ${k}`]); const m = mobs.list.find(m => m.name === k && m.conjured); assert.match(said, / is here/, k); assert(m, `${k} is there`); return m }
let dirty; const only = process.argv[2]?.split(',')
for (const k of SUMMON) if (!only || only.includes(k)) {
  if (dirty !== false) fresh(); let m = call(k, true); dirty = !!(m.kind.lord || k === 'creeper' || m.kind.ally); const far = m.pos.distanceTo(p.me.pos); assert(far > 1.5 && far < 30, `${k} stands before us, not around our head: ${far}`); run(2, true); assert(mobs.list.includes(m) && m.pos.y > 0, `${k} stays`)
  m = call(k, false); const { kind } = m
  if (kind.ally) {   // friends go for monsters, and for a lord who was called up as well
    assert.equal(m.escort, p, `${k} goes with us`)
    for (const foe of ['zombie', 'emberlord']) { const o = mobs.summon(foe, p.me.pos.x + 5, p.me.pos.y, p.me.pos.z, p), { hp } = o; assert(run(25, true, () => o.hp < hp - 4), `${k} strikes ${foe}: ${hp - o.hp}`); mobs.list.splice(mobs.list.indexOf(o), 1) }
  } else if (kind.sees && !kind.swims) assert(run(45, false, () => p.life.hp < 20 || m.dying || !mobs.list.includes(m)) && p.life.hp < 20, `${k} goes for the players`)
  const it = mobs.list.find(o => o === m || o.name === kind.becomes) || call(k, false); for (let n = 0; n < 400 && mobs.list.includes(it) && !it.dying; n++) { it.sore = 0; mobs.hurt(it, 25 + it.kind.hp / 20, null, 0, p); run(0.05, false) } assert(!mobs.list.includes(it) || it.dying, `${k} can be killed`)
}
console.log('summon ok:', SUMMON.length)
process.exit()
