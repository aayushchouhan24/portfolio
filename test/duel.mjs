// node test/duel.mjs: the rules of a fight between two, and what a cheat cannot do.
import assert from 'node:assert/strict'
import { BOOT, CROSS, CROUCH, ELBOW, FIRST, FLY, GUARD, HEAVY, HOLD, LEAP, LOW, LYING, MOVES, RISE, ROUND, ROUND_KICK, STAND, SWEEP, THROW, UPPER, blowOf, createDuels } from '../src/world/duel.js'

let t = 100
const players = [], heard = [], news = []
const come = (id, x, z = 20) => { const p = { id, name: `P${id}`, gone: true, trip: [1000, [x, 0, z, 0], 0], duel: null, dare: null }; players.push(p); return p }
const duels = createDuels({ players, now: () => t, send: (p, what, ...m) => heard.push([p.id, ...m]), news: text => news.push(text) })
const run = s => { for (let n = Math.round(s * 20); n--;) { t += 0.05; duels.update() } }, last = kind => heard.findLast(m => m[1] === kind)
const a = come(1, 0), b = come(2, 2), c = come(3, 30)
/** Puts them so far apart, and says what they do. */
const stand = (gap, does = STAND, y = 0) => { const d = a.duel; [a, b].forEach((p, i) => { const s = (i ? 1 : -1) * gap / 2; p.trip = [1000, [d.x + d.dx * s, i ? y : 0, d.z + d.dz * s, 0], i ? does : STAND] }) }
const hp = () => a.duel.f.map(f => f.hp)
/** One blow of a against b, from fresh. Returns what it cost. */
const cost = (kind, gap, does, y) => { run(2); a.duel.f[1].hp = 100; const was = 100; stand(gap, does, y); duels.strike(a, kind); run(MOVES[kind].wind + 0.1); return was - hp()[1] }

duels.dare(a, c); assert(!heard.length, 'too far away to ask'); duels.dare(a, a); assert(!heard.length)
duels.dare(a, b); assert.deepEqual(heard, [[2, 'ask', 1, 'P1']]); duels.dare(a, b); assert.equal(heard.length, 1, 'does not pester'); assert(!a.duel)
duels.dare(b, a); assert(a.duel && a.duel === b.duel); assert.deepEqual(last('go').slice(0, 4), [2, 'go', 1, 1]); assert(Math.hypot(a.duel.x, a.duel.z) >= 16 - 1e-9)
duels.dare(c, a); assert(!c.dare, 'busy')
stand(1.4); duels.strike(a, 0); run(0.3); assert.deepEqual(hp(), [100, 100], 'not before the word'); run(FIRST)
assert.equal(a.duel.part, 'fight')
assert.equal(cost(0, 1.4, STAND), 6); assert.equal(cost(0, 3, STAND), 0, 'out of reach'); assert.equal(cost(0, 1.4, CROUCH), 0, 'goes over them'); assert.equal(cost(0, 1.4, GUARD), 0); assert.equal(last('hit')[4], 1)
assert.equal(cost(1, 1.4, GUARD), 0); assert.equal(cost(1, 1.4, LOW), 12, 'a kick finds who crouches'); assert.equal(cost(2, 1.4, GUARD), 10, 'a sweep goes under the guard'); assert.equal(cost(2, 1.4, LOW), 0); assert.equal(cost(2, 1.4, LEAP, 0.8), 0, 'jumped over')
// not faster than the blow allows, no blow that does not exist, and nobody else joins in
run(2); { const was = hp()[1]; stand(1.4); for (let i = 0; i < 30; i++) duels.strike(a, 0); duels.strike(a, 9); duels.strike(a, 'at'); duels.strike(c, 0); run(0.3); assert.equal(was - hp()[1], 6) }
// who is hit first does not hit back; who guards while they strike does not guard
run(2); { stand(1.4); const was = hp(); duels.strike(b, 1); duels.strike(a, 0); run(0.5); assert.deepEqual(hp(), [was[0], was[1] - 8]) }
// thrown up: half the harm in the air, then nothing until they stand
run(2); { stand(1.4); const was = hp()[1]; duels.strike(a, 3); run(0.35); assert.equal(was - hp()[1], 12); run(0.6); duels.strike(a, 0); run(0.05); stand(1.4); run(0.35); assert(was - hp()[1] <= 16) }
// nobody jumps across the ring
{ stand(8); run(1); const was = a.trip; duels.moved(a, was); a.trip = [1000, b.trip[1].slice(), STAND]; t += 0.05; duels.moved(a, was); assert(Math.hypot(a.trip[1][0] - was[1][0], a.trip[1][2] - was[1][2]) < 0.8) }
// a guard wears down: the fourth kick in a row breaks it, who loses it stands open, and it comes back by itself
const more = () => { a.duel.till = t + ROUND; a.duel.f.forEach(f => { f.hp = 100 }) }
more(); run(6); { const was = hp()[1], kick = () => { stand(1.4, GUARD); duels.strike(a, 1); run(0.7) }; kick(); kick(); kick(); assert.equal(last('hit')[4], 1); assert.deepEqual(last('hit')[7], [100, 22]); kick(); assert.equal(last('hit')[4], 2); assert.equal(hp()[1], was); duels.strike(a, 0); run(0.2); assert.equal(was - hp()[1], 6, 'open'); run(6); kick(); assert.equal(last('hit')[4], 1); assert.equal(last('hit')[7][1], 74) }
// jab, cross, and then the elbow or the round kick; also into a guard, but not out of the air, and not in another order
const after = (...kinds) => { more(); run(2); stand(1.4); const was = hp()[1]; for (const k of kinds) { duels.strike(a, k); run(MOVES[k].wind + 0.05) } return was - hp()[1] }
assert.equal(after(0, CROSS, ELBOW), 22); assert.equal(after(0, CROSS, ROUND_KICK), 26); assert.equal(after(CROSS), 0); assert.equal(after(0, ROUND_KICK), 6); assert.equal(after(0, 0), 6); assert.equal(after(0, UPPER), 18)
more(); run(3); { const was = hp()[1]; stand(1.4); duels.strike(a, 0); run(0.15); stand(1.4, GUARD); a.duel.f[1].stun = 0; duels.strike(a, CROSS); run(0.2); assert.equal(was - hp()[1], 6, 'guarded'); duels.strike(a, ELBOW); run(0.2); assert.equal(last('hit')[6], ELBOW, 'goes on into a guard') }
// the next blow of a chain may come a moment before our own clock has landed the first
more(); run(3); { stand(1.4); const was = hp()[1]; duels.strike(a, 0); t += 0.09; duels.strike(a, UPPER); run(0.25); assert.equal(was - hp()[1], 18) }
more(); run(3); { stand(3); const was = hp()[1]; duels.strike(a, 0); run(0.15); stand(1.4); duels.strike(a, 1); run(0.2); assert.equal(hp()[1], was) }
// caught while they strike: it costs a quarter more
more(); run(2); { stand(1.4); duels.strike(b, BOOT); run(0.05); duels.strike(a, 1); run(0.35); assert.equal(hp()[1], 85); assert.equal(last('hit').at(-1), 1) }
// a sweep and an uppercut that were guarded leave one open
more(); run(3); { stand(1.4, LOW); duels.strike(a, SWEEP); run(0.4); assert(a.duel.f[0].stun > t + 0.1) }
// a throw goes through a guard, but not to who crouches, jumps or is far; it can be torn loose from
{ const grab = (does, y = 0, gap = 1.2) => { more(); run(3); stand(gap, does, y); a.duel.hold = null; duels.strike(a, THROW); run(0.25); return !!a.duel.hold }
  assert(!grab(CROUCH)); assert(!grab(LEAP, 0.8)); assert(!grab(STAND, 0, 2)); assert(grab(GUARD)); assert.equal(last('grab')[2], 0); assert.equal(hp()[1], 100); duels.strike(b, 0); duels.strike(a, THROW); assert(a.duel.hold, 'only by a throw of their own'); run(HOLD); assert.equal(hp()[1], 84); assert.equal(last('hit')[5], 2); assert(a.duel.f[1].down > t)
  assert(grab(STAND)); duels.strike(b, THROW); assert(!a.duel.hold); assert.equal(last('loose')[1], 'loose'); run(1); assert.equal(hp()[1], 100)
  more(); run(3); stand(1.2); duels.strike(a, THROW); duels.strike(b, THROW); run(0.3); assert(!a.duel.hold, 'both at once') }
// a step to the side saves one from what goes straight ahead, not from what goes round, and not all the time
{ const dodge = (kind, wait) => { more(); run(3); stand(1.4); duels.strike(a, kind); run(wait); duels.step(b); run(0.5); return 100 - hp()[1] }
  assert.equal(dodge(BOOT, 0.25), 0); assert.equal(dodge(1, 0.1), 0); assert.equal(dodge(SWEEP, 0.15), 10); assert.equal(dodge(BOOT, 0), 16, 'too early')
  more(); run(3); stand(1.4); const n = heard.length; duels.step(b); run(0.4); duels.step(b); assert.equal(heard.slice(n).filter(m => m[1] === 'aside').length, 1) }
// on the floor: only a low blow finds them, once; and a kick from the floor gets them up
more(); run(3); { stand(1.4); duels.strike(a, BOOT); run(0.5); const was = hp()[1]; run(HEAVY - 0.05); stand(1.4); duels.strike(a, 1); run(0.3); assert.equal(hp()[1], was); assert(a.duel.f[1].down > t); more(); run(3); stand(1.4); duels.strike(a, BOOT); run(0.96); stand(1.4); a.duel.f[0].free = 0; duels.strike(a, SWEEP); run(0.4); assert.equal(hp()[1], 79); assert.equal(last('hit')[5], 3) }
more(); run(3); { stand(1.4); duels.strike(b, RISE); run(0.3); assert.equal(hp()[0], 100, 'only from the floor'); duels.strike(a, BOOT); run(0.45); duels.strike(b, RISE); run(HEAVY + 0.15); stand(1.4); duels.strike(b, RISE); run(0.35); assert.equal(hp()[0], 92) }
// the buttons
assert.deepEqual([blowOf('hit', {}), blowOf('hit', { ahead: true }), blowOf('hit', { last: 0 }), blowOf('hit', { last: CROSS }), blowOf('kick', { last: CROSS }), blowOf('kick', { low: true }), blowOf('hit', { floor: true })], [0, ELBOW, CROSS, ELBOW, ROUND_KICK, SWEEP, -1])
// a flying kick needs a jump, finds who crouches, and is guarded standing
a.duel.till = t + ROUND; run(2); { const fly = (y, does) => { run(2); stand(1.4, does); a.trip[1][1] = y; const was = hp()[1]; duels.strike(a, FLY); run(0.2); return was - hp()[1] }; a.duel.f[1].hp = 100; assert.equal(fly(0, STAND), 0); assert.equal(fly(0.6, STAND), 9); assert.equal(fly(0.6, LOW), 9); assert.equal(fly(0.6, GUARD), 0) }
// two rounds and it is won
const beat = () => { run(2); while (a.duel?.part === 'fight') { stand(1.4); duels.strike(a, 1); run(0.7) } }
more(); beat(); assert.deepEqual(last('over').slice(2), [0, [1, 0], 'ko']); run(2.9); assert.equal(a.duel.part, 'ready'); assert.deepEqual(hp(), [100, 100]); run(2); beat(); run(3)
assert(!a.duel && !b.duel); assert.equal(last('end')[2], 0); assert.deepEqual(news, ['P1 won against P2'])
// who walks away has lost; a round that runs out goes to nobody when both are whole
const again = () => { t += 20; a.trip = [1000, [0, 0, 20, 0], 0]; b.trip = [1000, [2, 0, 20, 0], 0]; duels.dare(a, b); duels.dare(b, a); assert(a.duel); stand(1.4) }
again(); run(FIRST + ROUND + 0.2); assert.deepEqual(last('over').slice(2), [-1, [0, 0], 'time']); a.trip = null; run(0.1); assert.equal(last('end')[2], 1); assert(!b.duel)
again(); players.splice(players.indexOf(b), 1); run(0.1); assert.equal(last('end')[2], 0); assert(!a.duel && !duels.all.length)
// somebody to practise with: fights by the same rules until it is won, and tells who it is
{ const { createPartner, PARTNER } = await import('../src/journey/partner.js'); let ring, end = null, n = 0, row; const p = createPartner({ me: { name: 'P', place: 1000, at: [0, 0, 20, 0] }, level: 3, hear(what, ...m) { if (what === 'go') ring = m[3]; if (what === 'end') end = m[0]; if (what === 'move') n++ } })
  for (let i = 0; i < 60 * 200 && end === null; i++) row = p.update(1 / 60, [ring[0] - ring[2] * 1.2, 0, ring[1] - ring[3] * 1.2, 0, STAND])
  assert.equal(row[0], PARTNER); assert.equal(end, 1, 'who only stands there loses'); assert(n > 10) }
console.log('duel: all good')
