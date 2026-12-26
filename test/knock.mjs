// node test/knock.mjs: a blow between two pages that are 104 ms away from the world (52 there, 52 back). What each of them sees, and when.
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { move } from '../src/world/body.js'
import { flight, knock, thrown } from '../src/world/knock.js'
import { createRealm } from '../src/world/realm.js'
import * as L from '../src/world/land.js'

const none = () => ({ measureText: () => ({ width: 9 }), fillRect() {}, fillText() {}, drawImage() {} })
globalThis.document = { createElement: () => ({ getContext: none, style: {} }) }
globalThis.Image = class {}
const { createCrowd } = await import('../src/game/crowd.js')

const WAY = 52, FRAME = 1000 / 60, STEP = 1 / 120
let now = 60 * 3600e3 + 1000, line = []
performance.now = () => now
const realm = createRealm({ clock: () => now }), later = f => line.push([now + WAY, f]), world = realm.game.world
realm.game.mobs.list.length = 0; realm.game.mobs.add = () => ({ pos: { x: 0, y: 0, z: 0 } })
/** A page: it moves its own player, tells the world, and shows the others. */
function page(name, x, z, yaw) {
  const me = { pos: new THREE.Vector3(x, 50, z), v: new THREE.Vector3(), half: 0.3, tall: 1.8, ground: true }, log = []
  const crowd = createCrowd({ world: { ...world, group: new THREE.Group() }, mobs: { list: [] }, drops: { items: [], orbs: [], arrows: [] }, eye: me.pos })
  const o = { me, log, crowd, walk: [0, 0], told: 0, run: 0, flew: -9999, hurt: 0, back: 0, red: 0 }
  const HEAR = { hurt(v) { o.hurt = now; thrown(me.v, v); o.flew = now }, struck: (id, v) => crowd.struck(id, v), miss: id => { o.missed = now; crowd.miss(id) }, spot: (...a) => crowd.spot(...a), now: (r, g) => crowd.now(r, g), back: () => { o.back++ } }
  const p = realm.join(null, news => { const text = JSON.stringify(news); later(() => { for (const [what, ...a] of JSON.parse(text)) HEAR[what]?.(...a) }) }, name)
  o.p = p; realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.safe = 0; p.me.pos.copy(me.pos); p.high = p.base = 50; p.life.hp = 20
  o.say = (...w) => { const text = JSON.stringify(w); later(() => realm.hear(p, JSON.parse(text))) }
  o.go = () => { o.told = now; o.say('go', me.pos.x, me.pos.y, me.pos.z, yaw, 0, 0, o.run) }
  o.frame = dt => {
    for (let s = 0; s < dt - 1e-6; s += STEP) {
      const k = 1 - Math.exp(-(me.ground ? 14 : 3.5) * STEP), was = me.ground
      me.v.x += (o.walk[0] - me.v.x) * k; me.v.z += (o.walk[1] - me.v.z) * k; me.v.y -= 29 * STEP
      if (me.v.y > 0) me.ground = false
      move(world, me, STEP, me.ground ? 0.6 : 0)
      if (!was && me.ground) o.go()
    }
    if (now - o.told >= (now - o.flew < 600 ? 30 : 80)) o.go()
    crowd.update(dt); const e = crowd.people[0]; if (e) log.push([now, e.pos.x, e.pos.y])
  }
  return o
}
let beats = 0, next = now
const run = s => { for (const end = now + s * 1000; now < end;) { now += FRAME; const due = line.filter(l => l[0] <= now).sort((a, b) => a[0] - b[0]); line = line.filter(l => l[0] > now); for (const [, f] of due) f(); while (next <= now) { next += 50; realm.update(0.05); if (++beats % 2) realm.post() } a.frame(FRAME / 1000); b.frame(FRAME / 1000) } }
for (let x = 120; x < 160; x++) for (let z = 196; z < 216; z++) { world.set([[x, 49, z, L.ID.stone]]); for (let y = 50; y < 56; y++) world.set([[x, y, z, 0]]) }
const a = page('Ada', 140.5, 206.5, -Math.PI / 2), b = page('Bo', 143, 206.5, Math.PI / 2)
run(1.5)
const backs = b.back
const seen = o => o.crowd.people[0]
/** Ada strikes. Returns when she first sees Bo fly, how long until Bo flies on his own page, and the largest jump of a frame. */
function blow(hard) {
  const from = now, x = seen(a).pos.x, own = b.me.pos.x; a.log.length = 0; b.hurt = 0; a.missed = 0
  const e = seen(a); if (a.crowd.open(e, a.me.pos)) a.crowd.struck(e.uid, knock(a.me.pos, e.pos, hard))
  a.say('hit', b.p.id, 'p', 1); run(1.6)
  const moved = a.log.find(l => l[1] > x + 0.15), jumps = a.log.slice(1).map((l, i) => Math.abs(l[1] - a.log[i][1]))
  return { seen: moved ? moved[0] - from : Infinity, felt: b.hurt ? b.hurt - from : Infinity, far: b.me.pos.x - own, jump: Math.max(...jumps), off: Math.abs(e.pos.x - b.me.pos.x), back: Math.max(...a.log.map((l, i) => Math.max(...a.log.slice(0, i + 1).map(k => k[1])) - l[1])) }
}
const reset = (walk = 0) => { b.walk = [0, 0]; run(0.5); b.me.pos.set(143, 50, 206.5); b.me.v.set(0, 0, 0); b.p.me.pos.copy(b.me.pos); b.p.life.hp = 20; b.go(); run(1.2); b.walk = [walk, 0] }
const SAY = (what, r) => console.log(what.padEnd(26), `thrower sees it after ${Math.round(r.seen)} ms, struck feels it after ${Math.round(r.felt)} ms, ${r.far.toFixed(1)} blocks, shown ${r.off.toFixed(2)} off at the end`)
{
  const r = blow(false); SAY('standing', r)
  assert(r.seen < 70, 'seen at once'); assert(r.felt < 135, 'felt as soon as the line allows'); assert(r.far > 1.3 && r.far < 2.5); assert(r.off < 0.05); assert(r.jump < 0.2, `no jump: ${r.jump}`); assert(r.back < 0.15, `no way back: ${r.back}`)
}
{ reset(); a.run = 1; a.go(); run(0.3); const r = blow(true); a.run = 0; SAY('out of a run', r); assert(r.seen < 70); assert(r.far > 2, 'farther than a blow from standing'); assert(r.jump < 0.25 && r.back < 0.15) }
{ reset(-3); const r = blow(false); SAY('storming in', r); assert(r.seen < 90) }
{ reset(); b.p.life.god = true; run(0.3); const r = blow(false); assert.equal(r.seen, Infinity, 'who cannot be hurt does not fly'); assert(a.missed); b.p.life.god = false; run(0.3) }
{   // the page believes it, the world does not: they come back, softly
  reset(); const e = seen(a), x = e.pos.x; a.log.length = 0; a.crowd.struck(e.uid, knock(a.me.pos, e.pos)); a.say('hit', 'nobody', 'p', 1); run(0.05); run(1.6); assert(Math.abs(e.pos.x - x) < 0.02, 'back where they are'); assert(Math.max(...a.log.slice(1).map((l, i) => Math.abs(l[1] - a.log[i][1]))) < 0.4)
}
{   // a wall holds them up
  reset(); for (let y = 50; y < 53; y++) world.set([[144, y, 206, L.ID.stone]]); a.log.length = 0; blow(true); assert(Math.max(...a.log.map(l => l[1])) < 143.75, 'not into the wall')
}
assert.equal(b.back, backs, 'the world never took a throw back')
console.log('knock ok')
