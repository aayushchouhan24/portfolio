// node test/repair.mjs: copper golems mend the island on foot: they never jump from place to place, reach only what is near, climb on scaffolding and take it away again.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { SIGN } from '../src/world/spot.js'

const { ID } = L
function island() {
  let now = 0
  const news = [], realm = createRealm({ clock: () => 1e12 + now, rules: { golem: 10, monsters: 0 } }), p = realm.join(null, n => news.push(...n), 'Muskan'), { world, mobs } = realm.game; p.life.god = true
  const seen = { most: 0, step: 0, reach: 0, poles: 0, slow: 0, placed: 0 }, was = new Map(), set = world.set
  world.set = cells => { const crew = realm.repair.crew; if (crew.length && !hands) for (const [x, y, z, id] of cells) if (id && id !== ID.scaffold && L.LEVEL[id] < 0) { seen.placed++; seen.reach = Math.max(seen.reach, Math.min(...crew.map(g => Math.hypot(x + 0.5 - g.pos.x, y + 0.5 - g.pos.y - 0.7, z + 0.5 - g.pos.z)))) } set(cells) }
  let hands = false
  const run = (s, until) => { for (let i = 0; i < s * 20; i++) {
    now += 50; p.life.hp = 20; const t = performance.now(); realm.update(0.05); seen.slow = Math.max(seen.slow, performance.now() - t); if (i % 2) realm.post()
    const crew = mobs.list.filter(m => m.name === 'copper'); seen.most = Math.max(seen.most, crew.length); seen.poles = Math.max(seen.poles, realm.repair.poles.size)
    for (const g of crew) { const o = was.get(g); if (o) seen.step = Math.max(seen.step, g.pos.distanceTo(o)); was.set(g, g.pos.clone()) }
    if (until?.()) return i / 20
  } return s }
  return { realm, p, news, world, mobs, run, seen, dig(cells) { hands = true; realm.game.ground.dig(cells, null, false, p); hands = false }, stand(...to) { p.me.pos.set(...to) }, crew: () => mobs.list.filter(m => m.name === 'copper'), left: () => { let n = 0; for (const id of world.land.blocks) n += id === ID.scaffold; return n } }
}
{   // the wall of the map, all of it: it is higher than they reach
  const w = island(), wall = []; for (let x = SIGN.x; x < SIGN.x + SIGN.w; x++) for (let y = Math.floor(SIGN.y) - 1; y < SIGN.y + SIGN.h; y++) { const id = w.world.get(x, y, SIGN.z - 1); if (id) wall.push([x, y, SIGN.z - 1, id]) }
  w.stand(SIGN.x + 6, 30, SIGN.z + 14); w.run(1); w.dig(wall.map(c => c.slice(0, 3))); w.run(1); assert(!w.world.sign.visible); assert(w.news.some(m => m[0] === 'unhang'))
  const whole = () => wall.every(([x, y, z, id]) => w.world.get(x, y, z) === id), long = w.run(240, whole); assert(whole(), `${wall.filter(([x, y, z, id]) => w.world.get(x, y, z) !== id).length} of ${wall.length} missing`)
  w.run(1); assert(w.world.sign.visible, 'the map hangs again'); assert.equal(w.news.filter(m => /hang/.test(m[0])).at(-1)[0], 'hang')
  w.run(60, () => !w.crew().length); assert.equal(w.left(), 0, 'no scaffolding stays'); assert.equal(w.crew().length, 0, 'they go')
  console.log(`wall of ${wall.length}: ${long.toFixed(0)} s`, w.seen); assert(w.seen.most > 1, 'more than one for much'); assert(w.seen.poles > 0, 'on scaffolding'); assert(w.seen.step < 1.3, `on foot: ${w.seen.step}`); assert(w.seen.reach < 5, `within reach: ${w.seen.reach}`)
  // the last hole filled by hand, with other wood
  const [x, y, z] = wall.at(-1); w.dig([[x, y, z]]); w.run(1); assert(!w.world.sign.visible); w.world.set([[x, y, z, ID.planks]]); w.run(1); assert(w.world.sign.visible, 'whoever mended it')
  // scaffolding is not kept
  w.dig(wall.map(c => c.slice(0, 3))); w.run(60, () => w.realm.repair.poles.size > 0); assert(w.left() > 0); const again = createRealm({ clock: () => 1e12 + 90e3, memory: w.realm.keep() }); assert(!again.game.world.land.blocks.includes(ID.scaffold)); assert(!again.game.world.sign.visible, 'nor does the map hang in the air after a restart')
}
{   // two places at once
  const w = island(), top = (x, z) => { let y = L.H - 2; while (!w.world.get(x, y, z) || L.BLOCKS[w.world.get(x, y, z)].soft || L.BLOCKS[w.world.get(x, y, z)].plant) y--; return y }, holes = [[118, 200], [118, 160]].map(([x, z]) => [x, top(x, z), z]), had = holes.map(c => w.world.get(...c))
  w.stand(128, 40, 180); w.run(1); w.dig(holes); const all = () => holes.every((c, i) => w.world.get(...c) === had[i]), long = w.run(120, all); assert(all()); assert.equal(w.seen.most, 2, 'one for each place'); console.log(`two holes: ${long.toFixed(0)} s`, w.seen); assert(w.seen.step < 1.3 && w.seen.reach < 5)
}
{   // one who has walled himself in does not keep the last hole open
  const w = island(), [x, y, z] = [124, 18, 200], niche = [[x, y, z], [x, y + 1, z]]
  w.stand(x, 36, z + 12); w.run(1); w.dig([[SIGN.x, Math.floor(SIGN.y), SIGN.z - 1]]); w.run(30, () => w.crew().length); const [g] = w.crew(); assert(g)
  w.dig(niche); assert(w.realm.repair.broken.size >= 2); g.pos.set(x + 0.5, y, z + 0.5); g.way = null; w.realm.repair.hurry(); w.run(8); assert(!w.crew().includes(g), 'he goes, and it is closed after him')
}
console.log('repair ok'); process.exit(0)
