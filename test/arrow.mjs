// node test/arrow.mjs: a skeleton shoots. Its arrow flies where it was aimed, whatever the other creatures do, and the page shows all of its way.
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createRealm } from '../src/world/realm.js'

const none = () => ({ measureText: () => ({ width: 9 }), fillRect() {}, fillText() {}, drawImage() {} })
globalThis.document = { createElement: () => ({ getContext: none, style: {} }) }
globalThis.Image = class {}
const { createCrowd } = await import('../src/game/crowd.js')

let seed = +process.argv[2] || 7; Math.random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }   // the same luck every time
let now = 5 * 432e5 + 1000
performance.now = () => now
const realm = createRealm({ clock: () => now }), { game } = realm, { world, mobs, drops } = game, cells = []
for (let x = 120; x < 160; x++) for (let z = 200; z < 216; z++) { cells.push([x, 49, z, 1]); for (let y = 50; y < 56; y++) cells.push([x, y, z, 0]) }
world.set(cells); mobs.list.length = 0; game.sky.time = 0.7
const me = { pos: new THREE.Vector3(130.5, 50, 208.5), half: 0.3, tall: 1.8 }, shown = { items: [], orbs: [], arrows: [] }
const crowd = createCrowd({ me, world: { ...world, group: new THREE.Group() }, mobs: { list: [] }, drops: shown, eye: me.pos })
const p = realm.join(null, news => { for (const [what, ...a] of JSON.parse(JSON.stringify(news))) if (what === 'now') crowd.now(...a) }, 'Ada')
realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0])
const stand = () => { p.safe = 0; p.fresh = false; p.me.pos.copy(me.pos); p.head.copy(me.pos).setY(51.62); p.high = p.base = 50; p.air = 0; p.life.hp = 20 }
stand()
const { arrow } = drops, shots = []; drops.arrow = (...a) => { arrow(...a); shots.push(drops.arrows.at(-1)) }
let hits = 0; const { struck } = p; p.struck = (...a) => { const yes = struck(...a); if (yes && a[1] === 'a skeleton') hits++; return yes }
const archer = mobs.add('skeleton', 139.5, 50, 208.5) || mobs.list.at(-1); for (let i = 0; i < 6; i++) mobs.add(i % 2 ? 'zombie' : 'enderman', 150.5 + i, 50, 202.5)   // others who think at the same time
const ways = new Map(); let beat = 0
for (let f = 0; f < 60 * 20; f++) {
  now += 1000 / 60; crowd.update(1 / 60); stand()
  if ((beat += 1 / 60) >= 0.05) { beat = 0; for (const m of mobs.list) if (m !== archer) m.pos.x = Math.max(m.pos.x, 150); archer.pos.set(139.5, 50, 208.5); archer.angry = true; const was = shots.map(a => a.v.clone()); realm.update(0.05); shots.forEach((a, i) => { if (was[i] && !a.dead && !a.stuck) assert(a.v.distanceTo(was[i]) < 1, 'nothing but its weight changes its way') }); if (f % 2) realm.post() }
  for (const a of shown.arrows) if (!a.over) (ways.has(a.uid) ? ways.get(a.uid) : ways.set(a.uid, []).get(a.uid)).push(a.pos.clone())
}
const flown = [...ways.values()].filter(w => w.length > 3), near = Math.min(...flown.map(w => Math.min(...w.map(q => Math.hypot(q.x - me.pos.x, q.z - me.pos.z)))))
const step = Math.max(...flown.flatMap(w => w.slice(1).map((q, i) => q.distanceTo(w[i]))))
console.log(`${shots.length} shots, ${hits} hits, seen as near as ${near.toFixed(2)} blocks, largest step of a frame ${step.toFixed(2)}`)
assert(shots.length >= 6); assert(hits > 0, 'some hit who stands still: a skeleton does not aim well'); assert(near < 1.2, 'one sees it come all the way'); assert(step < 1, 'and fly, not jump')
{   // what lies in a fire burns, what lies beside it does not, and the map never
  drops.clear(); mobs.list.length = 0; const { ID } = await import('../src/world/land.js'), lay = (id, x) => { drops.item({ id, n: 1 }, new THREE.Vector3(x + 0.5, 50.1, 212.5), new THREE.Vector3(), 99); drops.items.at(-1).v.set(0, 0, 0) }
  lay('diamond', 150); lay('dirt', 153); lay('map', 156); for (let i = 0; i < 20; i++) { world.set([[150, 50, 212, ID.fire], [156, 50, 212, ID.fire]]); now += 50; realm.update(0.05) }
  assert.deepEqual(drops.items.filter(o => !o.dead).map(o => o.stack.id).sort(), ['dirt', 'map'])
}
{   // a player's own, into a wall: it sticks where the world has it
  world.set([50, 51, 52].map(y => [126, y, 208, 1])); mobs.list.length = 0; drops.clear(); for (let i = 0; i < 8; i++) { now += 50; realm.update(0.05); realm.post() }
  arrow(p.head.clone(), new THREE.Vector3(-30, 1, 0), 5, p); for (let f = 0; f < 40; f++) { now += 25; crowd.update(0.025); if (f % 2) realm.update(0.05); if (f % 4 === 3) realm.post() }
  assert.equal(shown.arrows.length, 1); assert(drops.arrows[0].stuck && shown.arrows[0].still); assert(shown.arrows[0].pos.distanceTo(drops.arrows[0].pos) < 0.05)
}
console.log('arrow ok')
