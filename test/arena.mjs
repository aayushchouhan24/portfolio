// node test/arena.mjs: a fight with a lord is closed. Nobody in it gets out, nobody else gets in, and it opens when it is over, also when they are cut off or go for good.
import assert from 'node:assert/strict'
import { HIDEOUT } from '../src/world/hideout.js'
import { LAIRS } from '../src/world/isles.js'
import { BLOCKS } from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { PEOPLE_BEATEN } from '../src/world/tale.js'

let now = 1e12, realm, all
const start = () => { realm = createRealm({ clock: () => now }); all = [] }, soft = (x, y, z) => BLOCKS[realm.game.world.get(Math.floor(x), y, Math.floor(z))].soft, ground = (x, z, y = 62) => { while (y > 2 && soft(x, y - 1, z)) y--; return y }
const come = (name, x, y, z, known = null) => { const told = [], p = realm.join(known, () => {}, name, null, false, name.padEnd(64, 'k')); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; const { tell } = p; p.tell = (...a) => { told.push(a); tell(...a) }; const o = { p, told, get at() { return p.me.pos.toArray() }, put(x, y, z) { p.me.pos.set(x, y, z); p.head.set(x, y + 1.6, z); p.high = p.base = y; p.air = p.pin = 0; p.firm = true }, says: t => told.some(e => e[0] === 'say' && t.test(e[1])) }; all.push(o); o.put(x, y, z); return o }
const run = (secs, dead) => { for (let n = 0; n < secs * 20; n++) { for (const { p } of all) { p.pin = 0; if (!dead) { p.life.hp = 20; p.life.dead = null } } now += 50; realm.update(0.05) } }

{ // Shukaku, under the open sky
  start(); const lair = LAIRS.find(l => l.name === 'shukaku'), [x, , z] = lair.at, y = ground(x, z), near = (o, d) => o.put(x + d, ground(x + d, z), z)
  const a = come('Ada', x + 5, ground(x + 5, z), z), b = come('Bob', x + 80, ground(x + 80, z), z), c = come('Cy', x + 80, ground(x + 80, z), z); for (const o of [a, b, c]) o.p.missions.gaara = 1
  const m = realm.game.mobs.add('shukaku', x + 0.5, y + 0.1, z + 0.5, { lair, seat: [x + 0.5, y, z + 0.5], angry: true, next: 99 }); m.numb = 0; run(1.5); assert(m.fight > 0 && m.side.has(a.p)); const [ring] = realm.game.mobs.rings(); assert(ring && ring.r > 20); assert(a.told.some(t => t[0] === 'ring' && t[8] === 1), 'she sees the wall')
  const inside = o => Math.hypot(o.at[0] - ring.x, o.at[2] - ring.z) < ring.r
  a.put(x + ring.r + 4, ground(x + ring.r + 4, z), z); run(0.1); assert(inside(a) && a.says(/No way out/), 'on foot'); a.put(x + 150, 50, z); run(0.1); assert(inside(a), 'nor by a pearl or any other leap'); { const up = ring.y + ring.h; a.put(x + 3, up - 1, z); run(0.1); assert.equal(a.at[1], up - 1, 'under the vault one flies as one likes'); a.put(x + 3, up + 5, z); run(0.1); assert.equal(a.at[1], up - 1, 'and is only stopped there, not thrown to the ground') } near(a, 5); run(0.1)
  a.p.calm = 99; realm.hear(a.p, ['visit', 0]); realm.hear(a.p, ['gate', 1]); assert(!a.p.soar && !a.p.gone, 'nor from station to station, nor home through the gate')
  near(b, ring.r + 4); run(0.2); near(b, ring.r - 4); run(0.1); assert(!inside(b) && b.says(/Ada is fighting/), 'a stranger stays out'); for (const o of [a, c]) { run(0.6); realm.hear(o.p, ['group', 'two']) } near(c, ring.r + 4); run(0.2); near(c, 8); run(0.2); assert(inside(c), 'her party comes in'); run(1)
  { // a stranger watches from inside: nobody sees him, nothing touches him, and afterwards he stands where he stood
    near(b, ring.r + 5); run(1.2); const was = b.at; realm.hear(b.p, ['watch']); assert(b.p.watching && inside(b), 'he is in there'); const kept = realm.profile(b.p); assert.deepEqual(kept.pos, was); assert(!kept.life.god && !kept.life.watching, 'and saved as who he is'); run(1); b.put(x, y + 10, z); run(0.2); assert.equal(b.at[1], y + 10, 'he flies about'); b.put(x + ring.r + 9, y + 10, z); run(0.1); assert(inside(b), 'in there'); realm.hear(b.p, ['gate', 1]); assert(!b.p.gone); assert(m.fight > 0 && !m.side.has(b.p))
    realm.hear(b.p, ['watch']); assert(!b.p.watching && !b.p.life.god); assert.deepEqual(b.at, was, 'he has seen enough'); run(1.2); realm.hear(b.p, ['watch']); assert(b.p.watching)
    b.p.slots[0] = { id: 'diamond', n: 3 }; b.p.life.kill('gave up'); assert(!b.p.watching && !b.p.life.god && !b.p.show); assert(realm.game.drops.items.filter(o => o.stack.id === 'diamond').every(o => Math.hypot(o.pos.x - ring.x, o.pos.z - ring.z) > ring.r), 'who dies while watching leaves their things outside'); b.p.life.dead = null; b.p.life.hp = 20; b.put(...was); run(2.2); realm.hear(b.p, ['watch']); assert(b.p.watching) }
  a.p.life.dead = 'x'; for (let n = 0; n < 4; n++) { now += 50; realm.update(0.05) } a.p.life.dead = null; a.p.life.hp = 20; a.put(x + 120, 40, z); run(0.2); assert(!inside(a), 'who died wakes up elsewhere'); near(a, 6); run(0.2); near(a, ring.r + 4); run(0.1); assert(inside(a), 'back in it, it is closed again')
  m.hp = 0.5; m.sore = 0; realm.game.mobs.hurt(m, 99, null, 0, a.p); run(0.3); assert(!realm.game.mobs.rings().length); assert(!b.p.watching && !b.p.life.god && !inside(b), 'over: the one who watched is outside again'); near(a, ring.r + 6); run(0.2); assert(!inside(a), 'won: the way is free'); assert.deepEqual(a.told.findLast(t => t[0] === 'ring'), ['ring'])
}
{ // the last fight has a story: it goes on for whoever comes back, and ends when nobody does
  start(); const { hall } = HIDEOUT, begin = o => { for (const n of PEOPLE_BEATEN) o.p.stats[`slew_${n}`] = 1; o.p.missions.oro = 1 }, stay = (o, secs) => { for (let n = 0; n < secs * 20; n++) { o.put(hall.x - 6, hall.y, hall.z); run(0.05) } }
  let a = come('Ada', hall.x - 4, hall.y, hall.z); begin(a); stay(a, 16); const { finale } = realm.game.mobs, first = finale.run; assert.equal(first.part, 1); a.put(hall.x - 60, 8, hall.z - 20); run(0.1); assert(Math.hypot(a.at[0] - hall.x, a.at[2] - hall.z) < 40, 'not back into the maze')
  const b = come('Bob', 100, 40, 100), kept = realm.profile(a.p); realm.leave(a.p); all.splice(all.indexOf(a), 1); run(3); a = come('Ada', hall.x - 4, hall.y, hall.z, kept); stay(a, 1); assert(finale.run === first && first.players.includes(a.p) && first.players.length === 1, 'cut off for three seconds: still in it')
  for (let n = 0; n < 900 && first.part === 1; n++) { const { boss } = first; Object.assign(boss, { sore: 0, hid: false, glide: false }); a.put(boss.pos.x + 3, boss.pos.y, boss.pos.z); realm.game.mobs.hurt(boss, 40, null, 0, a.p); run(0.05) } { const seen = []; for (let n = 0; n < 120; n++) { run(0.1); seen.push(a.at[1]) } assert(seen.some(y => y > 9 && y < 22), 'she runs up the stairs after him'); assert(a.at[1] > 24 && Math.hypot(a.at[0] - hall.x, a.at[2] - hall.z) > 6.5, `and stands outside: ${a.at}`); assert(!first.holds && !first.boss.guarded, 'where it goes on at once') } stay(a, 12); assert(first.holds, 'he waits outside for who is down there')
  realm.leave(a.p); all.splice(all.indexOf(a), 1); run(14); assert(!finale.run, 'she is gone for good, and so is he'); begin(b); b.put(hall.x - 4, hall.y, hall.z); stay(b, 16); assert(finale.run && finale.run !== first && finale.run.players.includes(b.p), 'the next one finds him in his hall')
  // who stays below for ever does not keep him from the others
  const next = finale.run; for (let n = 0; n < 900 && next.part === 1; n++) { const { boss } = next; Object.assign(boss, { sore: 0, hid: false, glide: false }); b.put(boss.pos.x + 3, boss.pos.y, boss.pos.z); realm.game.mobs.hurt(boss, 40, null, 0, b.p); run(0.05) } run(12); stay(b, 100); assert(finale.run === next && next.holds, 'he waits a while'); stay(b, 90); assert(finale.run !== next, 'but not for ever'); assert(b.told.some(t => /one more minute/.test(t[1])), 'and says so before')
}
console.log('arena ok')
process.exit(0)
