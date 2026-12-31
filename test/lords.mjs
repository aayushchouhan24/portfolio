// node test/lords.mjs: every lord wakes in his place, uses all he can do, stays on his floor, gets well alone, and pays whoever was there. Our friends fight along, bandits walk about, and the server has time to spare.
import assert from 'node:assert/strict'
import { BLOCKS } from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { LAIRS, POSTS } from '../src/world/isles.js'
import { FOES, FRIENDS, LORDS, PAIRS, PEOPLE } from '../src/world/lords.js'
import { ITEMS } from '../src/world/items.js'
import { ONI, SKY, onOni, updraft } from '../src/world/island.js'

const only = process.argv[2]?.split(',')   // some of them: several can then be tried at the same time
const wanted = name => !only || only.includes(name)
let now = 1e12
let realm, world, mobs, p
const begin = () => { realm = createRealm({ clock: () => now }); ({ world, mobs } = realm.game); p = realm.join(null, () => {}, 'Ada'); Object.assign(p.missions, { gaara: 2, kaido: 2 }); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; for (const n in LORDS) p.stats[`slew_${n}`] = 1 }
begin()
const stand = (x, y, z) => { p.me.pos.set(x, y, z); p.head.set(x, y + 1.62, z); p.high = p.base = y; p.air = 0; p.life.hp = 20; p.life.dead = null; p.safe = 0; p.life.fire = 0; if (!mobs.list.some(m => m.kind.lord && m.side?.size)) realm.hear(p, ['rematch']) }   // nobody fights her unless she asks for it
const hard = (x, y, z) => { const b = BLOCKS[world.get(x, y, z)]; return b.name !== 'Air' && !b.soft && !b.plant }
const ground = (x, y, z) => { let h = Math.floor(y) + 3; while (h > 2 && !hard(Math.floor(x), h - 1, Math.floor(z))) h--; return h }
const spent = []; let worst = 0
for (const lair of LAIRS) {
  if (!wanted(lair.name)) continue
  begin(); delete p.stats[`slew_${lair.name}`]
  const { name } = lair, kind = LORDS[name], seen = new Set(); let [x, y, z] = lair.at; if (lair.open) { y = 78; while (!hard(x, y - 1, z)) y-- }
  const put = n => { const a = x + 0.5 + Math.sin(n / 60) * 5, b = z + 0.5 + Math.cos(n / 60) * 5; stand(a, ground(a, y, b), b) }
  for (let n = 0; n < 60 && !mobs.list.some(m => m.name === name && !m.sleeps); n++) { put(n); now += 50; realm.update(0.05) }
  if (lair.first) {   // the first one falls and is the other one; only then does our friend come
    const m = mobs.list.find(m => m.name === lair.first), pal = Object.keys(FRIENDS).find(n => FRIENDS[n].with === name); assert(m && !mobs.list.some(m => m.name === name), `${lair.first} stands there first`)
    for (let n = 0; n < 20 * 20; n++) { put(n); now += 50; realm.update(0.05); assert(FRIENDS[pal].early || !mobs.list.some(m => m.name === pal), `${pal} comes later`) }
    m.sore = 0; m.hid = false; mobs.hurt(m, 9999, null, 0, p); for (let n = 0; n < 40; n++) { put(n); now += 50; realm.update(0.05) } assert(!mobs.list.some(m => m.name === lair.first))
    for (let next = LORDS[lair.first].becomes; next && next !== name; next = LORDS[next].becomes) { let o; for (let n = 0; n < 20 * 20 && !(o = mobs.list.find(m => m.name === next && !m.dying)); n++) { put(n); now += 50; realm.update(0.05) } assert(o, `${lair.first} becomes ${next}`); o.sore = 0; o.hid = false; mobs.hurt(o, 9999, null, 0, p); for (let n = 0; n < 200 && !mobs.list.some(m => m.name === name); n++) { put(n); now += 50; realm.update(0.05) } }   // and whoever stands between them
  }
  const m = mobs.list.find(m => m.name === name); assert(m, `${name} wakes`)
  const could = new Set([...kind.far, ...kind.near, ...kind.last, ...kind.air || []]), did = () => [...could].filter(move => seen.has(move === 'combo' ? 'combo1' : move)).length
  let low = 99, high = 0, close = 0; const time = (kind.far.length + kind.near.length + kind.last.length > 7 ? 80 : 40) * 20   // who can do more needs longer to show it
  for (const k of [1, 0.5, 0.2]) for (let n = 0; n < time || k === 0.2 && n < time * 5 && did() < could.size - 2; n++) {   // he chooses by chance: at the end he gets as long as he needs
    put(n); m.hp = kind.hp * k; now += 50; const t = performance.now(); realm.update(0.05); const took = performance.now() - t; spent.push(took); worst = Math.max(worst, took)
    if (m.act) seen.add(m.act.move); if (!m.hid) low = Math.min(low, m.pos.y - y); high = Math.max(high, m.pos.y - y); if (m.pos.distanceTo(p.me.pos) < (kind.size >= 4 ? kind.size + 3 : 5)) close++
    assert(Number.isFinite(m.pos.x + m.pos.y + m.pos.z), `${name} is somewhere`)
  }
  if (lair.floats) assert(low > -9, `${name} stays on his floor: ${low}`)
  assert(high < 30, `${name} stays in reach: ${high}`); assert(close > 200, `${name} comes near enough for a sword: ${close}`); assert.equal(m.stage, 2)
  assert(did() >= could.size - 2, `${name} did ${[...seen]} of ${[...could]}`); assert(!mobs.list.some(o => o.kind.arts && o.angry && !o.dying && o.pos.distanceTo(m.pos) < 24), 'nobody meddles'); if (kind.wings) assert(high > 3, `${name} flies: ${high}`)
  p.life.god = true; for (let n = 0; n < 45 * 20; n++) { put(n); for (const o of mobs.list) if (o.kind.ally) o.wait = 9; now += 50; realm.update(0.05) } assert.equal(m.hp, kind.hp, `${name} gets well`); assert(Math.hypot(m.pos.x - m.seat[0], m.pos.z - m.seat[2]) < (kind.beast ? 45 : 20), `${name} is home: ${m.pos.toArray()} ${m.seat}`); p.life.god = false
  delete p.stats[`day_${name}`]   // another day
  for (let n = 0; n < 4000 && !p.stats[`slew_${name}`]; n++) { put(0); now += 50; realm.update(0.05); const o = mobs.list.find(o => o.lair === lair && o.kind.lord && !o.dying && !o.sleeps && o.fight > 0); if (o && n % 20 === 19) { p.me.pos.copy(o.pos); o.hid = false; o.sore = 0; mobs.hurt(o, 9999, null, 0, p) } }   // through all he can be
  assert.equal(p.stats[`slew_${name}`], 1); for (let n = 0; n < 60; n++) { put(n); now += 50; realm.update(0.05) } assert(!mobs.list.some(m => m.name === name), `${name} stays away`)
  console.log(name.padEnd(12), [...seen].join(' '), `| ${low.toFixed(1)}..${high.toFixed(1)} high, near ${Math.round(close / 24)}%`)
}
// our friends: they come while their own lord is fought, on foot, fight only him, take a good share of what he has but leave us most of it, and go again when it is over
for (const [name, kind] of Object.entries(FRIENDS)) {
  if (!wanted(name)) continue
  begin(); delete p.stats[`slew_${kind.with}`]; const [x, y, z] = LAIRS.find(l => l.name === kind.with).at; let last = null, hits = 0, step = 0, jumps = 0, off = 0, high = 0, hp = 0, came = -1, first = 0, signs = 0, held = 0, most = 0; const moves = new Set(), can = [...Object.keys(kind.moves || {}), ...Object.keys(kind.second?.moves || {})], flies = kind.flies || kind.second?.flies
  for (let n = 0, time = (kind.early ? 125 : 70) * 20; n < time || n < time * 3 && can.some(k => !moves.has(k)); n++) {
    const a = x + 0.5 + Math.sin(n / 60) * 4, b = z + 0.5 + Math.cos(n / 60) * 4; stand(a, ground(a, y, b), b); now += 50; realm.update(0.05)
    if (n === (kind.early ? 900 : 60) || kind.early && n === 600) { const b = mobs.list.find(m => m.kind.lord && !m.dying && (n === 600 ? m.name === kind.early : m.kind.becomes === kind.with));   // the last blow is ours, never theirs
      if (b) { b.sore = 0; mobs.hurt(b, 9999, null, 0, p) } }
    const f = mobs.list.find(m => m.name === name), lord = mobs.list.find(m => m.name === kind.with) || mobs.list.find(m => m.name === kind.early); if (f && came < 0) { came = n; first = f.pos.distanceTo(p.me.pos); assert(lord.fight > 4, 'nobody comes before the fight') } if (!f || !lord) { last = null; continue }
    if (f.cast) { held++; if (held === 1) signs++; most = Math.max(most, held) } else held = 0
    if (lord.hp < hp) hits++; mobs.hurt(lord, 0.001, null, 0, p); hp = lord.hp; if (last) { const d = last.distanceTo(f.pos); if (d > 1.6) jumps++; else step = Math.max(step, d) } last = f.pos.clone(); high = Math.max(high, f.pos.y - ground(f.pos.x, f.pos.y + 0.5, f.pos.z)); if (f.act?.move) moves.add(f.act.move); off = Math.max(off, Math.hypot(f.pos.x - x, f.pos.z - z))
  }
  assert(came > 0, `${name} comes`); assert(first > 5, `${name} does not appear beside us: ${first}`); assert(hits > 5, `${name} fights ${kind.with}: ${hits}`); assert(jumps <= (kind.moves?.shambles ? 60 : 4), `${name} is seldom all at once somewhere else: ${jumps}`); for (const k of can) assert(moves.has(k), `${name} never did ${k}: ${[...moves]}`); if (flies) assert(high > 3, `${name} flies: ${high}`); assert(off < 26, `${name} stays there: ${off}`)
  if (/^(naruto|kakashi|sasuke|sai)$/.test(name)) assert(signs > 2 && most <= 12, `${name} makes the signs of his hands, half a second each: ${signs}, ${most}`)
  { const took = 1 - hp / LORDS[kind.with].hp; assert(took > 0.12 && took < 0.9, `${name} helps, and only helps: ${took}`) }; assert(mobs.list.filter(m => m.kind.ally).every(m => m.kind.with === kind.with), 'nobody else is here')
  p.life.god = true; for (let n = 0; n < 24 * 20; n++) { stand(x + 0.5, y, z + 0.5); now += 50; realm.update(0.05) } p.life.god = false; assert(!mobs.list.some(m => m.name === name), `${name} leaves when it is over`)
  console.log(name.padEnd(12), `came after ${(came / 20).toFixed(0)} s, ${jumps} jumps, ${high.toFixed(1)} high, ${[...moves].join(' ')}, struck ${kind.with} ${hits} times, ${Math.round(LORDS[kind.with].hp - hp)} of ${LORDS[kind.with].hp}`)
}
if (wanted('cook')) {   // behind a wall he does not hop on one spot for ever
  begin(); delete p.stats.slew_blueoni; const [x, y, z] = LAIRS.find(l => l.name === 'blueoni').at; let f, n = 0; for (; n < 400 && !f; n++) { stand(x + 3.5, ground(x + 3, y, z), z + 0.5); now += 50; realm.update(0.05); f = mobs.list.find(m => m.name === 'cook') }
  const [a, b, c] = f.pos.toArray().map(Math.floor), was = f.pos.clone(); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (let h = 0; h < 4; h++) if (i || k) world.set([[a + i, b + h, c + k, 1]]); f.pos.set(a + 0.5, b, c + 0.5); f.v.set(0, 0, 0); let up = 0
  for (n = 0; n < 160 && f.pos.distanceTo(was) < 3; n++) { stand(x + 3.5, ground(x + 3, y, z), z + 0.5); now += 50; realm.update(0.05); up = Math.max(up, f.pos.y - b) } assert(f.pos.distanceTo(was) >= 3, 'he gets out'); assert(n < 150, `after ${n / 20} s`); console.log('cook walled in, out after', n / 20, 's')
}
if (only && !wanted('rest')) process.exit()
// one after the other: who comes too early finds them asleep, and cannot hurt them
begin(); for (const n in LORDS) delete p.stats[`slew_${n}`]
for (const [name, before] of [['redoni', 'blueoni'], ['ogress', 'redoni'], ['kaido', 'ogress']]) {
  const [x, y, z] = LAIRS.find(l => l.name === name || l.first === name).at, there = n => { for (let i = 0; i < n; i++) { stand(x + 3.5, ground(x + 3, y, z), z + 0.5); now += 50; realm.update(0.05) } return mobs.list.find(m => m.name === name) }
  let m = there(80); assert(m?.sleeps, `${name} sleeps`); assert(!mobs.hurt(m, 50, null, 0, p) && m.hp === m.kind.hp, `${name} cannot be hurt asleep`); assert(!m.says && Math.hypot(m.pos.x - x, m.pos.z - z) < 10)
  p.stats[`slew_${before}`] = 1; m = there(60); assert(!m.sleeps && m.angry, `${name} wakes once ${before} has fallen`)
  // a step aside at the right moment: the blow goes past, and he staggers sooner
  realm.hear(p, ['dodge']); const hp = p.life.hp, daze = m.daze; assert(!p.struck(9, 'x', m.pos, 1, m) && p.life.hp === hp && m.daze > daze); m.act = null; m.glide = false; mobs.hurt(m, m.kind.hp * 0.2, null, 0, p); assert.equal(m.act?.move, 'dazed')
}
{ const [{ mob }] = [mobs.along(p.head, p.me.pos.clone().set(0, 0, 0).copy(mobs.list.find(m => m.name === 'kaido').pos).setY(p.head.y - 0.4).sub(p.head).normalize(), 30)]; assert(mob, 'what one aims at is hit') }
for (const [i, k] of [[0, -20], [20, 0], [-20, 0]]) for (let n = 0; n < 600; n++) { const [x, z] = onOni(i, k); stand(x, ground(x, ONI.y + 1, z), z); now += 50; realm.update(0.05) }
assert(mobs.list.some(m => FOES[m.name]), 'pirates and those with a fruit walk about')
// who lives where, how many of them, and that no more than two go for one of us at a time
{
  begin(); const walk = (x, z, y, secs, seen = new Set(), most = { near: 0, may: 0 }) => { for (let n = 0; n < secs * 20; n++) { const a = x + Math.sin(n / 90) * 9, b = z + Math.cos(n / 90) * 9; stand(a, ground(a, y, b), b); p.life.effects?.clear?.(); now += 50; realm.update(0.05); for (const m of mobs.list) if (FOES[m.name]) seen.add(m.name); most.near = Math.max(most.near, mobs.list.filter(m => FOES[m.name] && !m.dying && m.pos.distanceTo(p.me.pos) < 10).length); most.may = Math.max(most.may, mobs.list.filter(m => m.may && m.act).length) } return { seen, most } }
  const [ox, oz] = onOni(0, -8), oni = walk(ox, oz, ONI.y + 1, 90); assert(oni.seen.size > 3, `${[...oni.seen]}`); for (const n of oni.seen) assert(PEOPLE.oni.who.includes(n), `${n} on Onigashima`); assert(oni.most.may <= 2, 'two at a time'); console.log('Onigashima  ', [...oni.seen].join(' '), oni.most)
  mobs.list.length = 0; const west = walk(44, 330, 34, 40); assert.deepEqual([...west.seen], ['pirate']); console.log('Hachinosu   ', west.most)
  mobs.list.length = 0; const sky = walk(SKY.x, SKY.z, SKY.y + 6, 40); for (const n of sky.seen) assert(PEOPLE.sky.who.includes(n), `${n} on Skypiea`); assert(sky.seen.size)
}
// Baroque Works: always two who belong together, in the palace as well, and husks by the village
{
  begin(); const met = new Set()
  for (const post of POSTS) { const [x, y, z, who] = post; mobs.list.length = 0; for (let n = 0; n < 200 && mobs.list.filter(m => m.post === post).length < 2; n++) { stand(x + 14, y || ground(x + 14, 60, z), z); now += 50; realm.update(0.05) }
    const two = mobs.list.filter(m => m.post === post).map(m => m.name); assert.equal(two.length, 2, `${post}: ${two}`); assert(who ? who.every(n => two.includes(n)) : PAIRS.some(p => p.every(n => two.includes(n))), `${two} belong together`); two.forEach(n => met.add(n))
    for (const m of mobs.list.filter(m => m.post === post)) { m.sore = 0; mobs.hurt(m, 999, null, 0, p) } for (let n = 0; n < 200; n++) { stand(x + 14, y || ground(x + 14, 60, z), z); now += 50; realm.update(0.05) } assert(!mobs.list.some(m => m.post === post), 'beaten, they stay away for a while') }
  console.log('Alabasta    ', [...met].join(' '))
}
// everybody of Baroque Works does what they can
for (const name of new Set(PAIRS.flat().concat('allsunday'))) {
  begin(); mobs.list.length = 0; const y = ground(180, 60, 180), m = mobs.add(name, 180.5, y, 175.5), did = new Set(); for (let n = 0; n < 50 * 20 && did.size < new Set(FOES[name].arts).size; n++) { const far = n % 400 < 200 ? 2 : 7; if (!(n % 40)) { m.pos.set(180.5, y, 180.5 - far); m.v.set(0, 0, 0); m.act = null; m.next = 0.1; m.angry = true } stand(180.5, y, 180.5); now += 50; realm.update(0.05); if (m.act) did.add(m.act.move.replace(/\d/, '')) }
  assert(FOES[name].arts.every(a => did.has(a) || a === 'charge' && did.has('rush')), `${name} did ${[...did]}`)
}
// the wave of sand passes below whoever stands on a rock, and the desert breaks, but nothing somebody put there
{
  const l = LAIRS.find(l => l.name === 'shukaku'), [x, , z] = l.at, run = up => { begin(); delete p.stats.slew_shukaku; const y = ground(x, 60, z), m = mobs.add('shukaku', x + 0.5, y, z + 0.5, { lair: l, seat: [x + 0.5, y, z + 0.5], with: new Set([p]), next: 99, act: { move: 'tsunami', left: 0.05 }, cast: true }); let hit = false; const { struck } = p; p.struck = (...a) => (hit = true, struck(...a)); for (let n = 0; n < 50; n++) { m.next = 99; stand(x + 9.5, y + up, z + 0.5); now += 50; realm.update(0.05) } return hit }
  assert(run(0), 'the wave meets us'); assert(!run(4), 'up there it does not')
}
// a dragon flies over its land without anybody near it, and is told to who stands far away
{ begin(); p.stats.slew_frostdragon = 1; const l = LAIRS.find(l => l.name === 'frostdragon'), [x, , z] = l.at; let d = null, low = 999, far = 0; for (let n = 0; n < 60 * 20; n++) { stand(x - 100, ground(x - 100, 60, z), z); now += 50; realm.update(0.05); d = mobs.list.find(m => m.name === 'frostdragon'); if (d && n > 200) { low = Math.min(low, d.pos.y); far = Math.max(far, Math.hypot(d.pos.x - x, d.pos.z - z)) } } assert(d.sleeps && d.glide, 'who has beaten it is left alone, and it flies on'); assert(!(d.fight > 0)) }
// the powers one gets: they hurt monsters, and rest
{ begin(); stand(180.5, ground(180, 60, 180), 180.5); mobs.list.length = 0; for (const id of ['thunderfruit', 'dragonfruit', 'darkfruit', 'sandfruit', 'grimoire', 'sandgourd']) { const y = p.me.pos.y, m = mobs.add('zombie', 180.5, y + 0.1, 176.5, { hp: 20 }); m.pos.y = y; p.aim.set(0, -0.12, -1).normalize(); p.yaw = 0; const how = id === 'sandgourd' ? ['use', 0, true, false] : ['power']; p.slots[p.slot] = p.slots[42] = null; p.slots[how[0] === 'power' ? 42 : p.slot] = { id, n: 1 }; now += 100; realm.update(0.05); realm.update(0.05); p.lastPower = -99; stand(180.5, y, 180.5); p.aim.set(0, -0.12, -1).normalize(); m.pos.set(180.5, y, 176.5); realm.hear(p, how); assert(m.hp < 20, `${id} hurts: ${m.hp}`); m.hp = 20; m.sore = 0; m.dying = 0; now += 100; realm.update(0.05); realm.update(0.05); m.hp = 20; realm.hear(p, how); assert.equal(m.hp, 20, `${id} rests`); mobs.list.length = 0 } }
// the fruits that work once: each is gone after a bite, and hurts who stands ahead; from the other hand as well
{ for (const id of ['flamefruit', 'icefruit', 'sparkfruit', 'smilefruit', 'ancientfruit', 'bladefruit', 'thornfruit', 'waxfruit', 'bombfruit', 'kilofruit', 'molefruit', 'handfruit']) for (const other of [false, true]) { begin(); mobs.list.length = 0; const y = ground(180, 60, 180); stand(180.5, y, 180.5); p.yaw = 0; p.aim.set(0, -0.12, -1).normalize(); p.pose = 'stand'; const m = mobs.add('zombie', 180.5, y, 176.5); m.hp = 900; m.pos.y = y; m.numb = 9; p.slots[p.slot] = p.slots[40] = null; p.slots[other ? 40 : p.slot] = { id, n: 2 }; now += 1500; realm.update(0.05); m.pos.set(180.5, y, 176.5); p.aim.set(0, -0.12, -1).normalize(); realm.hear(p, ['use', 0, true, false]); for (let n = 0; n < 32; n++) { now += 50; realm.update(0.05) } assert(m.hp < 900, `${id} hurts: ${m.hp}`); assert.equal(p.slots[other ? 40 : p.slot].n, 1, `${id} is used up`); assert(!hard(...[p.me.pos.x, p.me.pos.y + 0.5, p.me.pos.z].map(Math.floor)), `${id} leaves room to stand`) } p.slots[p.slot] = p.slots[40] = null; p.pin = 0; now += 3000; realm.update(0.05) }
// the true ones: eaten they stay, both of what they can do hurts who stands ahead, and rests; one in a hundred leaves one
{ for (const id of Object.keys(ITEMS).filter(id => id.startsWith('true'))) for (const two of [0, 1]) { if (two && id === 'truekilofruit') continue; begin(); mobs.list.length = 0; const y = ground(180, 60, 180); stand(180.5, y, 180.5); p.yaw = 0; p.pose = 'stand'; const m = mobs.add('zombie', 180.5, y, 176.5); m.hp = 900; m.numb = 9; p.slots[p.slot] = null; p.slots[42] = { id, n: 1 }; now += 1500; realm.update(0.05); m.pos.set(180.5, y, 176.5); p.aim.set(0, -0.12, -1).normalize(); realm.hear(p, ['power', two + 1]); for (let n = 0; n < 45; n++) { now += 50; realm.update(0.05) } assert(m.hp < 900, `${id} ${two} hurts`); assert.equal(p.slots[42]?.id, id, `${id} stays`); const { hp } = m; m.sore = 0; realm.hear(p, ['power', two + 1]); for (let n = 0; n < 9; n++) { now += 50; realm.update(0.05) } assert(m.hp === hp || m.fire > 0, `${id} ${two} rests`) }
  let one = 0, ever = 0; for (let n = 0; n < 40000; n++) for (const [id, k] of FOES.mr1.loot({})) if (k) { one += id === 'bladefruit'; ever += id === 'truebladefruit' } assert(Math.abs(one / 40000 - 0.6) < 0.02 && ever > 250 && ever < 560, `drops: ${one}, ${ever}`); p.pin = 0; now += 3000; realm.update(0.05) }
// a fruit in the hand is eaten and goes into its slot; the book takes one along; the gourd on the back holds off what hurts, until its sand is spent
{ begin(); const y = ground(180, 60, 180); let n = 0; const was = p.pose_; p.pose_ = h => { n++; return was(h) }; p.slots[42] = { id: 'grimoire', n: 1 }; for (const god of [false, true]) { stand(180.5, y, 180.5); now += 20000; realm.update(0.05); p.life.god = god; n = 0; for (let i = 0; i < 3; i++) { realm.hear(p, ['power', 1]); for (let k = 0; k < 10; k++) { now += 50; realm.update(0.05) } } assert.equal(n, god ? 3 : 1, `creative ${god}: powers used`) } p.life.god = false; p.pose_ = was; p.slots[42] = null }
{ for (const main of [0, 1]) for (const two of [1, 2]) { begin(); const y = ground(180, 60, 180); stand(180.5, y, 180.5); now += 20000; realm.update(0.05); p.slots[p.slot] = p.slots[40] = null; p.slots[main ? p.slot : 40] = { id: 'grimoire', n: 1 }; let how = null; const was = p.pose_; p.pose_ = h => { how = h; return was(h) }; realm.hear(p, ['other', two, main]); p.pose_ = was; assert.equal(how, two === 2 ? 'step' : 'volley', `the book, hand ${main}, power ${two}`) } p.slots[p.slot] = p.slots[40] = null }
{ begin(); const y = ground(180, 60, 180); stand(180.5, y, 180.5); mobs.list.length = 0; p.slots[42] = { id: 'grimoire', n: 1 }; p.slots[p.slot] = { id: 'sandfruit', n: 1 }; now += 100; realm.update(0.05); realm.hear(p, ['use', 0, true, false]); assert.equal(p.slots[42].id, 'sandfruit'); assert.equal(p.slots[p.slot].id, 'grimoire')
  now += 9000; realm.update(0.05); p.pose = 'sneak'; p.aim.set(0, 0.25, -1).normalize(); const was = p.me.pos.clone(), hp = p.life.hp; realm.hear(p, ['use', 0, true, false]); assert(p.me.pos.distanceTo(was) > 3, `the book takes them along: ${p.me.pos.distanceTo(was)}`); assert.equal(p.life.hp, hp, 'without harm')
  p.slots[p.slot] = null; p.slots[41] = { id: 'sandgourd', n: 1 }; p.safe = 0; p.life.hp = 20; p.gourd = null; assert(!p.life.hurt(12, 'x')); assert.equal(p.life.hp, 20, 'the sand held'); const later = () => { now += 600; for (let i = 0; i < 12; i++) realm.update(0.05); mobs.list.length = 0; p.life.hp = 20; p.safe = 0 }; for (let i = 0; i < 2; i++) { later(); p.life.hurt(12, 'x'); assert.equal(p.life.hp, 20) } later(); p.life.hurt(12, 'x'); assert(p.life.hp < 20, 'the sand is spent'); p.slots[41] = null; p.pose = 'stand'; p.pin = 0; p.life.hp = 20 }   // pin: a page says that it has seen the leap
// up to the island in the sky and down again, as a page sends it: the wind carries, and nobody is hurt or sent back
{ const { x, z } = SKY.lift; mobs.list.length = 0; stand(x + 0.5, 27, z + 0.5); for (let n = 0; n < 70; n++) { const y = p.me.pos.y + 1; if (!updraft(x + 0.5, y, z + 0.5)) break; now += 70; realm.hear(p, ['go', x + 0.5, y, z + 0.5, 0, 0, 0, 0]); realm.update(0.05); assert(Math.abs(p.me.pos.y - y) < 0.1, `carried to ${y}: ${p.me.pos.y}`) } assert(p.me.pos.y > SKY.y + 1) }
// what is built high up is there after a restart
{ const at = [SKY.x, SKY.y + 20, SKY.z]; world.set([[...at, 9]]); const again = createRealm({ clock: () => now, memory: JSON.parse(JSON.stringify(realm.keep(), (k, v) => k === 'cells' ? [...v] : v)) }); assert.equal(again.game.world.get(...at), 9); const low = realm.keep().cells; assert([...low].every(v => Math.floor(v / 256) < 2 ** 24)) }
if (!spent.length) process.exit()   // only some were tried
spent.sort((a, b) => a - b); const mean = spent.reduce((a, b) => a + b) / spent.length
console.log(`lords ok. A step of the world takes ${mean.toFixed(2)} ms, 99 of 100 below ${spent[spent.length * 0.99 | 0].toFixed(1)} ms, of 50 ms`); process.exit()
