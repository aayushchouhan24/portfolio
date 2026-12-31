import * as THREE from 'three'
import { existsSync, readFileSync } from 'node:fs'
// node test/finale.mjs: the last chapter from the grass over the hideout to Kirin, in the order it was told.
import assert from 'node:assert/strict'
import { createRealm } from '../src/world/realm.js'
import { HIDEOUT } from '../src/world/hideout.js'
import { SAID } from '../src/world/finale.js'
import { PEOPLE_BEATEN, TELLERS, talkOf } from '../src/world/tale.js'
import { createScene } from '../src/game/scenes.js'
import { marked, match, winged } from '../src/world/items.js'

let now = 1e12; const realm = createRealm({ clock: () => now }), { mobs, world } = realm.game, told = [], { door, hall, gate, seal, breach } = HIDEOUT
const come = name => { const p = realm.join(null, () => {}, name); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; const { tell } = p; p.tell = (...a) => { told.push(a); tell(...a) }; return p }
const p = come('Ada'), at = { x: 0, y: 0, z: 0 }, put = (x, y, z) => Object.assign(at, { x, y, z })
const run = secs => { for (let n = 0; n < secs * 20; n++) { p.me.pos.set(at.x, at.y, at.z); p.head.set(at.x, at.y + 1.6, at.z); p.high = p.base = at.y; p.air = p.pin = 0; p.me.ground = true; Object.assign(p.life, { hp: 20, dead: null, fire: 0 }); p.safe = 0; now += 50; realm.update(0.05) } }
const him = name => mobs.list.find(m => m.name === name && !m.dying && m.pos.y > -5), heard = (who, what) => told.some(t => t[0] === 'sfx' && t[1] === `v.last${who}.${what}`), is = cells => cells.every(([x, y, z, id]) => world.get(x, y, z) === id)
/** Blows of ours until he has no more than that part of his health, or can go no lower. */
const hit = (name, to) => { for (let n = 0; n < 40 && mobs.finale.run.boss.guarded; n++) run(0.5); const { part } = mobs.finale.run; for (let n = 0; n < 900; n++) { const m = him(name); if (!m || m.hp <= to * m.kind.hp + 0.5) return m; Object.assign(m, { sore: 0, hid: m.guarded ? m.hid : false, glide: false }); put(m.pos.x + 3, m.pos.y, m.pos.z); p.me.pos.set(at.x, at.y, at.z); const { hp } = m; mobs.hurt(m, 12, null, 0, p); if (mobs.finale.run?.part !== part) return him(name) || m; run(0.1); if (m.guarded || him(name) !== m) return him(name) } return him(name) }

// the call: only when every one of them has fallen, and not before
let seq = 0; const wish = (...w) => realm.hear(p, [...w, ++seq]), tell = id => TELLERS.find(t => t.id === id), by = id => { const t = tell(id); put(t.at[0] + 2, t.y, t.at[1] + 1) }, now_ = () => ({ missions: p.missions, has: id => p.slots.some(s => s?.id === id), beaten: n => p.stats[`slew_${n}`] > 0 }), says = id => talkOf(tell(id), now_())
for (const n of PEOPLE_BEATEN.slice(1)) p.stats[`slew_${n}`] = 1; put(100, 40, 100); run(12); assert(!him('anbu'), 'one is still missing'); by('leafhokage'); run(1); assert.equal(says('leafhokage').ask.mission, 'gaara'); wish('mission', 'oro', true); assert.equal(p.missions.oro, 0, 'nobody goes before the time')
p.stats[`slew_${PEOPLE_BEATEN[0]}`] = 1; put(100, 40, 100); run(9); assert(!him('anbu'), 'not into the air'); put(128.5, 29, 210.5); run(4); assert(him('anbu'), 'an ANBU comes'); assert(told.some(t => t[1] === 'v.lastanbu.call') && told.some(t => t[0] === 'seek' && t[1] === 'oro')); run(40); assert(him('anbu'), 'and stays')
put(140.5, 29, 212.5); run(8); const near = () => him('anbu')?.pos.distanceTo(p.me.pos) < 8; assert(near(), 'he walks with us'); by('leafhokage'); run(4); assert(near(), 'as far as the Hokage'); assert.equal(mobs.list.filter(m => m.name === 'anbu' && m.pos.y > -5).length, 1, 'only one of him')
assert.equal(says('leafhokage').ask.mission, 'oro'); wish('mission', 'oro', false); run(1); assert(!him('anbu'), 'a no sends him away'); p.sentFor = false; run(12); assert(!him('anbu'), 'for good')
delete p.stats.no_oro; run(5); assert(him('anbu')); wish('mission', 'oro', true); run(1); assert.equal(p.missions.oro, 1); assert(!him('anbu'), 'and so does a yes'); wish('mission', 'oro', false); run(1); assert.equal(p.missions.oro, 0); assert(!him('anbu'))
// nobody was sent: no way down, and nobody there
put(door[0] - 6, 31, door[2]); run(2); assert(is(seal), 'only grass'); put(hall.x - 12, hall.y, hall.z); run(3); assert(!him('orochimaru') && !him('kabuto') && !him('sasuke'), 'and nobody inside')
// sent: it opens before us, and closes behind us when we are far
p.missions.oro = 1; realm.game.release(p); put(door[0] - 6, 31, door[2]); run(4); assert(is(gate), 'the ground opens'); for (const n of ['naruto', 'sakura', 'sai']) assert(mobs.list.some(m => m.name === n && m.escort === p), `${n} is with us`)
put(100, 40, 100); run(2); assert(is(seal), 'and closes'); put(door[0] - 6, 31, door[2]); run(2); assert(is(gate))
// the hall
put(hall.x - 19, hall.y, hall.z); run(2); for (const n of ['orochimaru', 'kabuto', 'sasuke']) assert(him(n), `${n} waits`)
put(hall.x - 4, hall.y, hall.z); run(3); assert.equal(mobs.finale.run.part, 1); assert.deepEqual(him('sasuke').hunts, ['orochimaru']); for (const n of ['naruto', 'sakura', 'sai']) { assert.deepEqual(him(n).hunts, ['kabuto'], `${n} takes on Kabuto`); assert(!him(n).escort) }
run(26); for (const [w, l] of [['orochimaru', 'met'], ['naruto', 'met'], ['sasuke', 'met'], ['kabuto', 'met'], ['sakura', 'met'], ['sai', 'met'], ['sasuke', 'joins']]) assert(heard(w, l), `${w} ${l}`)
assert(him('kabuto').hp >= 1, 'Kabuto holds out')
// 80 %: the roof
let m = hit('orochimaru', 0.7); assert(m.guarded); assert.equal(mobs.finale.run.part, 2); run(2.8); assert(heard('orochimaru', 'roof')); assert(is(breach), 'the way up is open')
{ const step = breach.filter(([, , , id]) => id), whole_ = () => step.every(([x, y, z, id]) => world.get(x, y, z) === id); assert(step.length > 100); realm.game.blast(step.map(c => c.slice(0, 3)), 'a test'); realm.game.scar(step.map(c => c.slice(0, 3)), 'a test', true); assert(whole_(), 'no blast breaks the way up')
  const [x, y, z] = step.find(c => c[1] === 6), { god } = p.life; put(x + 0.5, y + 1, z + 0.5); p.life.god = true; run(0.2); wish('dig', x, y, z); p.life.god = god; assert(whole_() && told.some(t => t[0] === 'say' && /way up/.test(t[1])), 'and nobody digs it away') }   // later it fills up again, once everybody is outside
m = him('orochimaru'); assert(m.pos.y < 11, 'he is still below'); run(2.4); assert(m.pos.y > 9 && m.pos.y < 24, `he runs up the stairs: ${m.pos.y}`); run(5); assert(m.pos.y > 24, `he is outside: ${m.pos.y}`); assert(him('sasuke').pos.y > 22, 'and so is Sasuke')
{ put(hall.x - 8, hall.y, hall.z); const was = p.struck; let blows = 0; p.struck = () => { blows++; return false }; const { hp } = m; for (let n = 0; n < 20; n++) { run(1); assert(him('orochimaru') === m && m.pos.y > 24 && !m.act, 'he waits, and does not come down') } m.sore = 0; mobs.hurt(m, 50, null, 0, p); assert.equal(m.hp, hp, 'nor can he be hurt from below'); assert.equal(blows, 0, 'nobody is struck in the hall')
  put(hall.x + 6.5, mobs.finale.run.up.y, hall.z + 0.5); run(1); assert(!m.guarded, 'we are up: it goes on'); run(8); assert(m.act || blows, 'and he fights'); p.struck = was; put(hall.x - 8, hall.y, hall.z); run(3); assert(m.guarded && m.pos.y > 20, 'who jumps down again is not followed'); put(hall.x + 6.5, mobs.finale.run.up.y, hall.z + 0.5); run(1); assert(!m.guarded) }
 assert(him('naruto').pos.y < 20, 'the others fight on below')
// 10 %: two Hokage, he is whole again
m = hit('orochimaru', 0.05); assert.equal(mobs.finale.run.part, 3); assert(m.hp > m.kind.hp * 0.95, `whole again: ${m.hp / m.kind.hp}`); run(4); assert(him('hashirama') && him('tobirama')); assert(him('naruto').pos.y > 22, 'Naruto comes to help'); assert(him('sakura').pos.y < 20 && him('sai').pos.y < 20)
put(hall.x + 9.5, realm.game.mobs.finale.run.up.y, hall.z + 0.5); run(1.2); assert(world.get(hall.x, 24, hall.z), 'the shaft is closed behind us')
m = hit('orochimaru', 0.3); assert(m.hp >= m.kind.hp * 0.5 - 1, `not below half while they stand: ${m.hp / m.kind.hp}`)
hit('hashirama', -1); assert(m.hp >= m.kind.hp * 0.5 - 1); hit('tobirama', -1); run(1.5); assert.equal(mobs.finale.run.part, 4); assert(heard('hashirama', 'falls') || heard('tobirama', 'falls'))
// 10 % again: into Sasuke
hit('orochimaru', 0.05); assert.equal(mobs.finale.run.part, 5); run(1); assert(him('orosnake'), 'a snake'); run(5.5); assert(!him('orochimaru') && !him('sasuke')); let s = him('sasukecursed'); assert(s, 'his body, not his mind'); assert(heard('orochimaru', 'takes') && heard('orochimaru', 'taken')); assert(!s.sleeps && p.stats.slew_orochimaru === undefined)
hit('sasukecursed', 0.74); run(5); assert(!him('kabuto'), 'Kabuto is beaten'); assert(him('sai').sleeps, 'Sai is down, but alive'); assert(!him('sakura').sleeps)
hit('sasukecursed', 0.54); run(13); assert(heard('sakura', 'heals') && heard('sakura', 'falls')); assert(him('sakura').sleeps, 'Sakura is knocked out'); assert(heard('naruto', 'shouts')); s = him('sasukecursed'); assert(s.hp <= s.kind.hp * 0.3 + 1, `Naruto takes him to 30 %: ${s.hp / s.kind.hp}`)
hit('sasukecursed', 0.1); assert.equal(mobs.finale.run.part, 6); run(4); assert(him('orosnake') && him('sasuke') && !him('sasukecursed')); run(6.5); assert(!him('orosnake'), 'Kirin'); for (const [w, l] of [['sasuke', 'free'], ['orochimaru', 'dies'], ['sasuke', 'kirin']]) assert(heard(w, l), `${w} ${l}`)
assert.equal(p.stats.slew_orochimaru, 1); assert.equal(p.missions.oro, 2); run(16); assert(heard('naruto', 'done')); for (const n of ['naruto', 'sakura', 'sai', 'sasuke', 'kabuto']) assert(!him(n), `${n} went home`)
// and it is gone
put(100, 40, 100); run(3); assert(is(seal), 'no entrance any more'); assert(breach.some(([x, y, z, id]) => world.get(x, y, z) !== id), 'the hill is whole again'); put(hall.x - 12, hall.y, hall.z); run(3); assert(!him('orochimaru'))
// what he leaves: the mark, and a scroll that goes from hand to hand
const has = id => p.slots.some(s => s?.id === id); assert(has('cursemark') && has('snakescroll')); by('leafjiraiya'); run(1); assert(!says('leafjiraiya').hands); wish('hand', 'leafjiraiya'); assert(has('snakescroll'), 'he has no use for it'); by('leafhokage'); run(1); assert(says('leafhokage').hands); wish('hand', 'leafhokage'); assert(!has('snakescroll') && has('tsunadeletter')); assert(!says('leafhokage').hands)
by('leafjiraiya'); run(1); assert(says('leafjiraiya').hands); wish('hand', 'leafjiraiya'); assert(!has('tsunadeletter') && has('clonescroll'), "his pupil's moves")
// the mark: in any of those slots it makes one stronger, and once a day it keeps one alive
const mark = p.slots.findIndex(s => s?.id === 'cursemark'); assert(!marked(p.slots), 'in the bag it sleeps'); for (const i of [36, 37, 38, 39, 40, 41, 42]) { const was = p.slots[i]; p.slots[i] = p.slots[mark]; p.slots[mark] = null; assert(marked(p.slots), `slot ${i}`); run(1.2); assert(p.life.has('strength') && p.life.has('resistance') && p.life.has('speed'), `stronger with it in ${i}`); assert(p.life.armor() >= 0); p.slots[mark] = p.slots[i]; p.slots[i] = was }
p.slots[39] = p.slots[mark]; p.slots[mark] = null; put(100, 40, 100); run(1); p.life.hp = 1; p.life.hurt(50, 'was slain by a test', null); assert(!p.life.dead && p.life.hp === 20, 'it keeps us alive'); p.safe = 0; run(3.5); p.life.hp = 1; p.life.hurt(50, 'was slain by a test', null); assert(p.life.dead, 'but only once a day'); p.life.revive(); assert(p.slots[39]?.id === 'cursemark' || has('cursemark'), 'and it stays with us')
assert(!match(['cursemark', null, null, 'storm_chestplate', null, null, null, null, null], 3), 'not that easily'); assert.equal(match(['netheriteblock', 'cursemark', 'netheriteblock', 'diamondblock', 'storm_chestplate', 'diamondblock', 'blazerod', 'enderpearl', 'blazerod'], 3)?.id, 'storm_curseplate', 'it can be worked into the breastplate'); p.slots[39] = null; p.slots[37] = { id: 'storm_curseplate', n: 1 }; assert(marked(p.slots) && winged(p.slots))
// what a fight costs makes it spread: everything it gives grows, and no other effect is shown for it
{ const { life } = p, still = secs => { for (let n = 0; n < secs * 20; n++) { now += 50; const { hp } = life; realm.update(0.05); life.hp = Math.min(life.hp, hp); life.sat = 0; life.food = 10 } }
  p.slots[37] = p.slots[41] = null; p.slots[39] = { id: 'cursemark', n: 1 }; put(100, 40, 100); life.revive(); run(3); assert.equal(life.curse, 1, 'the first stage is always there')
  life.hp = 4; assert.equal(life.curse, 1, 'no fight, no more of it'); life.hp = 20; for (const cause of ['fell', 'drowned', 'swam in lava', 'burned', 'was blown up by a test']) { still(1); life.hp = 20; life.hurt(15, cause); assert(life.hp < 20 && life.curse === 1, `${cause} does not wake it`) }
  life.hp = 20; still(1); life.hurt(9 / (1 - 0.2 * life.has('resistance')), 'was slain by a zombie', null, true); assert.equal(life.curse, 2, `${life.hp}`); assert(life.has('strength') === 2 && life.has('speed') === 2 && !life.effects.has('strength'))
  still(1); life.hurt(6 / (1 - 0.2 * life.has('resistance')), 'was slain by a zombie', null, true); assert.equal(life.curse, 3); assert.equal(life.has('strength'), 3); still(10); assert.equal(life.curse, 3, 'the fight may go on'); still(3); assert(life.hp < 7); assert.equal(life.curse, 1, 'it wears off when the fight is over')
  life.hp = 20; still(1); life.hurt(9 / 0.8, 'was slain by a zombie', null, true); assert.equal(life.curse, 2); life.hp = 20; still(0.2); life.hurt(1, 'fell'); life.hp = 5; assert.equal(life.curse, 1, 'healed is healed: a fall after it does not count')
  life.effect('strength', 9, 4); assert.equal(life.has('strength'), 5, 'a stronger potion still counts'); life.effects.clear(); p.slots[39] = null; assert(!life.curse && !life.has('strength'), 'and it goes with the mark'); life.revive(); p.safe = 0 }
// his pupil's moves: only in the left hand
{ const i = p.slots.findIndex(s => s?.id === 'clonescroll'), foe = (dx, hp = 400) => { const m = mobs.add('zombie', at.x + dx, at.y, at.z, { summoned: true }); m.hp = hp; m.numb = 99; return m }, look = () => { p.aim.set(1, 0, 0); p.yaw = -Math.PI / 2 }
  realm.game.sky.time = 0.75; put(128.5, 29, 210.5); run(1); assert(!(p.slots[42]?.id === 'clonescroll'), 'it is no power slot thing'); p.slots[40] = p.slots[i]; p.slots[i] = null; const go = two => { look(); wish('other', two ? 2 : 1, 0) }, mine = () => mobs.shadows(p)
  let z = foe(2.2); go(false); run(0.5); assert(z.hp === 400 && told.some(t => t[0] === 'spin' && t[3]), 'it grows in our hand'); run(1.3); assert(z.hp < 400, 'a Rasengan'); assert(told.some(t => t[0] === 'lunge' && t[1] === z.uid), 'and we shot at it'); z.pos.y = -9; run(9)
  const from = told.length; go(true); run(0.3); assert(!mine().length, 'the sign of the hands first'); run(0.4); assert.equal(mine().length, 4, 'four clones'); assert.equal(told.slice(from).filter(t => t[0] === 'fx' && t[1] === 'poof').length, 4, 'each out of its own smoke'); const c = mine()[0], there = c.pos.clone(), was = p.me.pos.clone(); p.aim.copy(there).setY(there.y + 1).sub(p.head).normalize(); const before = mine().map(m => m.pos.clone()); wish('other', 2, 0); assert(before.some(q => q.distanceTo(p.me.pos) < 0.8), 'we are where one of them was'); assert(mine().some(m => m.pos.distanceTo(was) < 0.8), 'and it is where we were'); assert.equal(mine().length, 4)
  put(p.me.pos.x, p.me.pos.y, p.me.pos.z); run(6); z = foe(2.5, 4000); const { hp } = z; go(false); run(4); assert(hp - z.hp > 30, `the barrage: ${hp - z.hp}`); assert.equal(mine().length, 0, 'and they are smoke'); z.pos.y = -9
  run(27); go(true); run(0.8); assert.equal(mine().length, 4); run(21); assert.equal(mine().length, 0, 'or after 20 s') }
// the films: each was shown, and every moment of them has a picture
const shown = told.filter(t => t[0] === 'scene'); assert.deepEqual(shown.map(t => t[1]), ['meet', 'roof', 'calls', 'takes', 'rage', 'kirin']); for (const [, name, ...a] of shown) {
  assert(a.every(Number.isFinite), `${name}: ${a}`); const film = createScene(name, a, { who: n => ({ name: n, pos: new THREE.Vector3(280, 26, 462 + n.length), yaw: 1, tall: 1.8 }), room: (o, d, far) => far }); let far = 0, was = null, cuts = 0
  while (film.run(1 / 30)) { assert([film.eye.x, film.eye.y, film.eye.z, film.turn.x, film.turn.w, film.lens, film.dark, film.flash, film.storm].every(Number.isFinite), `${name} at ${film.t}`); assert(film.lens > 25 && film.lens < 85); if (was && was.distanceTo(film.eye) > 1.2) cuts++; was = film.eye.clone(); far = Math.max(far, film.eye.distanceTo(film.at)) } assert(cuts <= 7, `${name} jumps: ${cuts}`); assert(far < 45, `${name} is far off: ${far}`)
}
// everything that is said has its recording
const TAPED = JSON.parse(readFileSync(new URL('../src/game/voices.json', import.meta.url))), taped = (who, key) => assert(TAPED[`last${who}`]?.[key] && existsSync(new URL(`../public/voices/last${who}.mp3`, import.meta.url)), `no voice: ${who} ${key}`)
for (const [who, lines] of Object.entries(SAID)) for (const key in lines) taped(who, key); for (const [who, keys] of [['anbu', ['call']], ['tsunade', ['hideout', 'go', 'scroll', 'letter']], ['jiraiya', ['letter', 'scroll']], ...['shukaku', 'blueoni', 'redoni', 'ogress', 'shuten'].map(n => [n, ['refuse']])]) for (const key of keys) taped(who, key)
for (const who in SAID) for (const what in SAID[who]) assert(heard(who, what), `never said: ${who} ${what}`)
console.log('finale ok')
