// node test/repair.mjs: copper golems mend the island on foot: they never jump from place to place, reach only what is near, climb on scaffolding and take it away again.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { SIGN } from '../src/world/spot.js'

const { ID } = L
function island() {
  let now = 0
  const news = [], realm = createRealm({ clock: () => 1e12 + now, rules: { golem: 10, monsters: 0 } }), p = realm.join(null, n => news.push(...n), 'Muskan'), { world, mobs } = realm.game; p.life.god = true
  // step: how far anybody comes at once; who stands where a block is set is lifted out of it, by two at most
  const seen = { most: 0, step: 0, reach: 0, poles: 0, slow: 0, placed: 0 }, was = new Map(), set = world.set
  world.set = cells => { const crew = realm.repair.crew; if (crew.length && !hands) for (const [x, y, z, id] of cells) if (id !== ID.scaffold && realm.repair.broken.has(L.at(x, y, z))) { seen.placed++; seen.reach = Math.max(seen.reach, Math.min(...crew.map(g => Math.hypot(x + 0.5 - g.pos.x, y + 0.5 - g.pos.y - 0.7, z + 0.5 - g.pos.z)))) } set(cells) }
  let hands = false
  const run = (s, until) => { for (let i = 0; i < s * 20; i++) {
    now += 50; p.life.hp = 20; const t = performance.now(); realm.update(0.05); seen.slow = Math.max(seen.slow, performance.now() - t); if (i % 2) realm.post()
    const crew = mobs.list.filter(m => m.name === 'copper'); seen.most = Math.max(seen.most, crew.length); seen.poles = Math.max(seen.poles, realm.repair.poles.size)
    for (const g of crew) { const o = was.get(g); if (o) seen.step = Math.max(seen.step, Math.hypot(g.pos.x - o.x, g.pos.z - o.z), Math.abs(g.pos.y - o.y) - 0.6); was.set(g, g.pos.clone()) }
    if (until?.()) return i / 20
  } return s }
  return { tick() { now += 50; realm.update(0.05) }, realm, p, news, world, mobs, run, seen, dig(cells) { hands = true; realm.game.ground.dig(cells, null, false, p); hands = false }, stand(...to) { p.me.pos.set(...to) }, crew: () => mobs.list.filter(m => m.name === 'copper'), left: () => { let n = 0; for (const id of world.land.blocks) n += id === ID.scaffold; return n } }
}
{   // the wall of the map, all of it: it is higher than they reach
  const w = island(), wall = []; for (let x = SIGN.x; x < SIGN.x + SIGN.w; x++) for (let y = Math.floor(SIGN.y) - 1; y < SIGN.y + SIGN.h; y++) { const id = w.world.get(x, y, SIGN.z - 1); if (id) wall.push([x, y, SIGN.z - 1, id]) }
  w.stand(SIGN.x + 6, 30, SIGN.z + 14); w.run(1); w.dig(wall.map(c => c.slice(0, 3))); w.run(1); assert(!w.world.sign.visible); assert(w.news.some(m => m[0] === 'unhang'))
  const whole = () => wall.every(([x, y, z, id]) => w.world.get(x, y, z) === id), long = w.run(240, whole); assert(whole(), `${wall.filter(([x, y, z, id]) => w.world.get(x, y, z) !== id).length} of ${wall.length} missing`)
  w.run(1); assert(w.world.sign.visible, 'the map hangs again'); assert.equal(w.news.filter(m => /hang/.test(m[0])).at(-1)[0], 'hang')
  w.run(60, () => !w.crew().length); assert.equal(w.left(), 0, 'no scaffolding stays'); assert.equal(w.crew().length, 0, 'they go')
  console.log(`wall of ${wall.length}: ${long.toFixed(0)} s`, w.seen); assert(w.seen.most > 1, 'more than one for much'); assert(w.seen.poles > 0, 'on scaffolding'); assert(w.seen.step < 1.5, `on foot: ${w.seen.step}`); assert(w.seen.reach < 5, `within reach: ${w.seen.reach}`)
  // the last hole filled by hand, with other wood
  const [x, y, z] = wall.at(-1); w.dig([[x, y, z]]); w.run(1); assert(!w.world.sign.visible); w.world.set([[x, y, z, ID.planks]]); w.run(1); assert(w.world.sign.visible, 'whoever mended it')
  // scaffolding is not kept
  w.dig(wall.map(c => c.slice(0, 3))); w.run(60, () => w.realm.repair.poles.size > 0); assert(w.left() > 0); const again = createRealm({ clock: () => 1e12 + 90e3, memory: w.realm.keep() }); assert(!again.game.world.land.blocks.includes(ID.scaffold)); assert(!again.game.world.sign.visible, 'nor does the map hang in the air after a restart')
}
{   // what somebody puts on a station goes again, all but a chest with something in it; a house elsewhere stays, and so does all of it after a restart
  const { stationOf } = await import('../src/world/stations.js'), w = island(), s = stationOf(1), top = (x, z) => { let y = L.H - 2; while (L.BLOCKS[w.world.get(x, y, z)].soft || L.BLOCKS[w.world.get(x, y, z)].plant) y--; return y + 1 }
  const x = Math.floor(s.x) + 4, z = Math.floor(s.z) + 4, y = top(x, z), junk = [[x, y, z, ID.glass], [x, y + 1, z, ID.glass], [x, y + 2, z, ID.planks], [x + 1, top(x + 1, z), z, ID.sign], [x, top(x, z + 2), z + 2, ID.lava]], chest = [x - 2, top(x - 2, z), z], was = junk.map(c => w.world.get(...c.slice(0, 3)))
  let far = null; for (let i = 60; i < 200 && !far; i += 3) for (let k = 60; k < 200 && !far; k += 3) { const h = top(i, k); if (Array.from({ length: 13 }, (_, n) => stationOf(n)).filter(Boolean).every(o => Math.hypot(o.x - i, o.z - k) > 24) && Math.hypot(SIGN.x + 6 - i, SIGN.z - k) > 24 && w.world.get(i, h - 1, k) === ID.grass) far = [i, h, k] }
  w.stand(s.x, 45, s.z); w.run(1); w.world.set([...junk, [...chest, ID.chest], [...far, ID.brick]]); w.realm.game.ground.chests.set(L.at(...chest), [{ id: 'dirt', n: 1 }]); assert(w.realm.repair.broken.has(L.at(x, y, z))); assert(!w.realm.repair.broken.has(L.at(...far)))
  const { tidy, ...old } = w.realm.keep(), again = createRealm({ clock: () => 2e12, memory: { ...old, broken: [] } }); assert(tidy && again.repair.broken.has(L.at(x, y, z)), 'what stood there before this was so goes too')
  const clean = () => junk.every((c, i) => w.world.get(...c.slice(0, 3)) === was[i]); w.run(150, clean); assert(clean(), junk.map(c => w.world.get(...c.slice(0, 3))).join()); assert.equal(w.world.get(...chest), ID.chest); assert.equal(w.world.get(...far), ID.brick); assert(w.seen.step < 1.5, 'on foot')
}
{   // nor does anybody build on a road or right beside it; some steps away and deep under it they may
  const w = island(), top = (x, z) => { let y = L.H - 2; while (L.BLOCKS[w.world.get(x, y, z)].soft || L.BLOCKS[w.world.get(x, y, z)].plant) y--; return y + 1 }, { ROADS, follow } = await import('../src/world/island.js'), way = []; follow(ROADS[0], 1, (x, z, _, i, k) => way.push([x, z, i, k]))
  const [px, pz, i, k] = way[Math.floor(way.length / 2)], beside = n => { const x = Math.floor(px + i * n), z = Math.floor(pz + k * n); return [x, top(x, z), z] }, road = [0, 2].flatMap(n => { const [x, y, z] = beside(n); return [[x, y, z, ID.lamp], [x, y + 1, z, ID.glass]] }), away = beside(8), deep = [Math.floor(px), 12, Math.floor(pz)]
  w.stand(px, 45, pz); w.run(1); w.world.set([...road, [...away, ID.brick], [...deep, ID.brick]]); assert.equal(w.realm.repair.broken.size, road.length)
  const again = createRealm({ clock: () => 2e12, memory: { ...w.realm.keep(), tidy: 1, broken: [] } }); assert.equal(again.repair.broken.size, road.length, 'what stood there before this was so goes too')
  const clean = () => road.every(c => w.world.get(...c.slice(0, 3)) !== c[3]); w.run(120, clean); assert(clean()); assert.equal(w.world.get(...away), ID.brick); assert.equal(w.world.get(...deep), ID.brick)
}
{   // a hole far from everybody: nobody comes, and the admin page can say where it is
  const w = island(); w.stand(128, 40, 200); w.run(1); assert.equal(w.realm.repair.lonely, null); let y = L.H - 2; while (w.world.get(60, y, 120) !== ID.grass && y) y--; w.dig([[60, y, 120]]); w.run(15); assert.deepEqual(w.realm.repair.lonely, [60, y, 120]); assert.equal(w.crew().length, 0)
  w.stand(70, y + 6, 120); w.run(1); assert.equal(w.realm.repair.lonely, null)
}
{   // two places at once
  const w = island(), top = (x, z) => { let y = L.H - 2; while (!w.world.get(x, y, z) || L.BLOCKS[w.world.get(x, y, z)].soft || L.BLOCKS[w.world.get(x, y, z)].plant) y--; return y }, holes = [[118, 200], [118, 160]].map(([x, z]) => [x, top(x, z), z]), had = holes.map(c => w.world.get(...c))
  w.stand(128, 40, 180); w.run(1); w.dig(holes); const all = () => holes.every((c, i) => w.world.get(...c) === had[i]), long = w.run(120, all); assert(all()); assert.equal(w.seen.most, 2, 'one for each place'); console.log(`two holes: ${long.toFixed(0)} s`, w.seen); assert(w.seen.step < 1.5 && w.seen.reach < 5)
}
{   // they do not stand about while there is something broken in sight, only because it is fresh
  const w = island(); w.realm.rules.golem = 600; const top = (x, z) => { let y = L.H - 2; while (L.BLOCKS[w.world.get(x, y, z)].soft || L.BLOCKS[w.world.get(x, y, z)].plant) y--; return y }, hole = (x, z) => { const y = top(x, z); w.dig([[x, y, z], [x + 1, top(x + 1, z), z], [x, y - 1, z]]) }
  w.stand(100, 40, 165); w.run(1); hole(100, 150); w.realm.repair.hurry(); hole(118, 178); hole(92, 178); w.run(2); assert(w.crew().length); w.run(90, () => !w.realm.repair.broken.size); assert.equal(w.realm.repair.broken.size, 0, 'the other holes too')
}
{   // one who has walled himself in does not keep the last hole open
  const w = island(), [x, y, z] = [124, 18, 200], niche = [[x, y, z], [x, y + 1, z]]
  w.stand(x, 36, z + 12); w.run(1); w.dig([[SIGN.x, Math.floor(SIGN.y), SIGN.z - 1]]); w.run(30, () => w.crew().length); const [g] = w.crew(); assert(g)
  w.dig(niche); assert(w.realm.repair.broken.size >= 2); g.pos.set(x + 0.5, y, z + 0.5); g.way = null; w.realm.repair.hurry(); w.run(8); assert(!w.crew().includes(g), 'he goes, and it is closed after him')
}
{   // what is broken before their eyes is mended at once; whoever does it again after three warnings is killed, and not whoever stands by
  const w = island(), y = Math.floor(SIGN.y), row = Array.from({ length: SIGN.w }, (_, i) => [SIGN.x + i, y, SIGN.z - 1]), had = row.map(c => w.world.get(...c)), all = () => row.every((c, i) => w.world.get(...c) === had[i])
  w.p.life.god = false; w.p.fresh = false; w.stand(SIGN.x + 6, y, SIGN.z + 5); w.run(4); w.dig(row); w.run(30, () => w.crew().length); assert(!w.crew().some(g => g.foe), 'what was broken before they came is only mended')
  w.run(30, () => w.world.get(...row[0]) === had[0] || all()); const again = row.find((c, i) => w.world.get(...c) === had[i]); w.dig([again]); assert(!w.crew().some(g => g.foe), 'warnings first'); assert(w.crew().some(g => /Hands off/.test(g.says)))
  w.run(40, all); assert(all(), 'mended at once'); assert(w.crew().length)
  for (const n of [2, 3]) { w.dig([row[2 + n]]); w.dig([row[7]]); assert(!w.crew().some(g => g.foe), 'still a warning'); w.run(3); assert(w.news.some(m => m[0] === 'say' && m[1].includes(`Warning ${n} of 3`)), `warning ${n}`); assert(w.crew().length) }
  const warned = () => w.news.filter(m => m[0] === 'say' && /Warning/.test(m[1])).length, told = warned(), last = L.at(...row[7]), far = [row[7][0], 0, row[7][2] + 13]; while (w.world.get(...far) !== ID.grass && far[1] < 60) far[1]++
  assert.equal(w.world.get(...far), ID.grass); assert(w.crew().every(g => { const p = g.last ?? last; return Math.hypot(p % L.W - far[0], Math.floor(p / L.W) % L.W - far[2]) > 8 })); w.dig([far]); w.run(3); assert.equal(warned(), told); assert(!w.crew().some(g => g.foe), 'somewhere else they do not mind')
  w.realm.game.ground.dig([row[5]], null, false, null, 'a creeper'); w.run(3); assert.equal(warned(), told); assert(!w.crew().some(g => g.foe), 'nobody is blamed for a creeper'); w.run(40, () => all() && w.world.get(...far) === ID.grass); w.dig([row[4]]); w.run(8, all)
  if (!w.crew().some(g => g.foe)) { const t = w.crew()[0].pos; w.stand(t.x, t.y, t.z + 6); w.dig([row[3]]) }
  assert(w.crew().some(g => g.foe === w.p) || w.p.life.dead, 'now they come')
  let i = 0; for (; i < 400 && !w.p.life.dead; i++) w.tick(); assert(w.p.life.dead, 'he is killed'); assert.match(w.p.life.dead, /copper golem/); console.log(`killed after ${i / 20} s`)
  w.run(60, () => !w.crew().length); assert(all(), 'and then they go on'); assert.equal(w.left(), 0); assert(!w.crew().some(g => g.foe))
}
for (const [how, pace, up] of [['on foot', 7.6, 0], ['on wings', 30, 12]]) {   // running away does not help, nor does flying: they have wings for that
  const w = island(), y = Math.floor(SIGN.y), row = Array.from({ length: SIGN.w }, (_, i) => [SIGN.x + i, y, SIGN.z - 1]); w.p.life.god = false; w.p.fresh = false; w.stand(SIGN.x + 6, y, SIGN.z + 5); w.run(4); w.dig(row); w.run(30, () => w.crew().length)
  const [g] = w.crew(), { pos } = w.p.me; Object.assign(g, { foe: w.p, angry: true, rage: 60, way: null, to: null }); let i = 0, flew = false, turn = 0; const top = (x, z) => { let h = L.H - 2; while (h > 1 && L.BLOCKS[w.world.get(Math.floor(x), h, Math.floor(z))].soft) h--; return h + 1 }
  for (; i < 1000 && !w.p.life.dead; i++) { turn += pace / 20 / 45; const x = 128 + Math.sin(turn) * 45, z = 150 + Math.cos(turn) * 45; pos.set(x, top(x, z) + up, z); w.p.head.set(x, pos.y + 1.6, z); w.p.safe = 0; w.tick(); flew ||= g.glide }
  assert(flew, 'on wings'); assert(w.p.life.dead, `${how}: caught`); assert.match(w.p.life.dead, /copper golem/); console.log(`${how}: caught after ${i / 20} s`); w.run(20); assert(!w.mobs.list.some(m => m.name === 'copper' && (m.foe || m.glide)), 'and down again')
}
console.log('repair ok'); process.exit(0)
