// node test/sides.mjs [names]: an operator says on whose side a creature is: a boss as a friend strikes monsters and never us, a friend as a foe strikes us. Both can be killed.
import assert from 'node:assert/strict'
import { SUMMON } from '../src/world/commands.js'
import { sided } from '../src/world/mobs.js'
import { createRealm } from '../src/world/realm.js'

for (const k of SUMMON) { const a = sided(k, 1), b = sided(k, 2); assert(a.ally && !a.sees && a.deals && a.power, `${k} as a friend`); assert(b.sees && !b.ally && !b.safe && b.hit !== 0, `${k} as a foe`); assert.equal(sided(k, 1), a, 'made once') }
const names = process.argv[2]?.split(',') || ['emberlord', 'azure', 'orochimaru', 'zombie', 'skeleton', 'creeper', 'enderman', 'pirate', 'kabuto', 'naruto', 'swordsman', 'sakura', 'golem', 'anbu', 'cow', 'polarbear']
let now = 1e12
for (const k of names) for (const side of ['friend', 'foe']) {
  let said = '', hurt = false; const realm = createRealm({ clock: () => now }), { mobs, sky } = realm.game, p = realm.join(null, () => {}, 'Ada', null, true, 'a'.repeat(64)), { tell } = p; realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.tell = (...a) => { if (a[0] === 'line') said += a[1]; tell(...a) }
  const run = (secs, god, till = () => false) => { for (let n = 0; n < secs * 20; n++) { now += 50; p.life.god = god; p.life.hp = 20; p.life.dead = null; p.safe = 0; realm.update(0.05); if (p.life.hp < 20) hurt = true; if (till()) return true } return false }
  mobs.list.length = 0; sky.time = 0.75; run(0.4, true); realm.hear(p, ['cmd', `/summon ${k} ${side}`]); const m = mobs.list.find(m => m.name === k && m.conjured); assert(m, `${k}: ${said}`); assert.match(said, side === 'friend' ? /as your friend/ : /as a foe| is here/, k)
  if (side === 'friend') {
    for (const foe of ['zombie', 'emberlord']) { const o = mobs.summon(foe, p.me.pos.x + 5, p.me.pos.y, p.me.pos.z, p), { hp } = o; assert(run(30, true, () => o.hp < hp || o.dying), `${k} strikes ${foe}: ${hp - o.hp}`); mobs.list.splice(mobs.list.indexOf(o), 1) }
    m.sore = 0; mobs.hurt(m, 1, null, 0, p); hurt = false; run(6, false); assert(!hurt, `${k} never strikes us, whatever we do`)
  } else assert(run(45, false, () => hurt), `${k} goes for us`)
  for (let n = 0; n < 400 && mobs.list.includes(m) && !m.dying; n++) { m.sore = 0; m.hid = false; mobs.hurt(m, 25 + m.kind.hp / 20, null, 0, p); run(0.05, true) } assert(!mobs.list.includes(m) || m.dying, `${k} can be killed`)
}
console.log('sides ok:', names.length)
process.exit()
