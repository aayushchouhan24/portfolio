// node test/duel.mjs: the rules of a fight between two, and what a cheat cannot do.
import assert from 'node:assert/strict'
import { CROUCH, FIRST, FLY, GUARD, LEAP, LOW, MOVES, ROUND, STAND, createDuels } from '../src/world/duel.js'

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
const cost = (kind, gap, does, y) => { run(2); const was = hp()[1]; stand(gap, does, y); duels.strike(a, kind); run(MOVES[kind].wind + 0.1); return was - hp()[1] }

duels.dare(a, c); assert(!heard.length, 'too far away to ask'); duels.dare(a, a); assert(!heard.length)
duels.dare(a, b); assert.deepEqual(heard, [[2, 'ask', 1, 'P1']]); duels.dare(a, b); assert.equal(heard.length, 1, 'does not pester'); assert(!a.duel)
duels.dare(b, a); assert(a.duel && a.duel === b.duel); assert.deepEqual(last('go').slice(0, 4), [2, 'go', 1, 1]); assert(Math.hypot(a.duel.x, a.duel.z) >= 16 - 1e-9)
duels.dare(c, a); assert(!c.dare, 'busy')
stand(1.4); duels.strike(a, 0); run(0.3); assert.deepEqual(hp(), [100, 100], 'not before the word'); run(FIRST)
assert.equal(a.duel.part, 'fight')
assert.equal(cost(0, 1.4, STAND), 6); assert.equal(cost(0, 3, STAND), 0, 'out of reach'); assert.equal(cost(0, 1.4, CROUCH), 0, 'goes over them'); assert.equal(cost(0, 1.4, GUARD), 0); assert.equal(last('hit')[4], 1)
assert.equal(cost(1, 1.4, GUARD), 0); assert.equal(cost(1, 1.4, LOW), 13, 'a kick finds who crouches'); assert.equal(cost(2, 1.4, GUARD), 8, 'a sweep goes under the guard'); assert.equal(cost(2, 1.4, LOW), 0); assert.equal(cost(2, 1.4, LEAP, 0.8), 0, 'jumped over')
// not faster than the blow allows, no blow that does not exist, and nobody else joins in
run(2); { const was = hp()[1]; stand(1.4); for (let i = 0; i < 30; i++) duels.strike(a, 0); duels.strike(a, 9); duels.strike(a, 'at'); duels.strike(c, 0); run(0.3); assert.equal(was - hp()[1], 6) }
// who is hit first does not hit back; who guards while they strike does not guard
run(2); { stand(1.4); const was = hp(); duels.strike(b, 1); duels.strike(a, 0); run(0.5); assert.deepEqual(hp(), [was[0], was[1] - 6]) }
// thrown up: half the harm in the air, then nothing until they stand
run(2); { stand(1.4); const was = hp()[1]; duels.strike(a, 3); run(0.25); assert.equal(was - hp()[1], 11); run(0.6); duels.strike(a, 0); run(0.05); stand(1.4); run(0.35); assert(was - hp()[1] <= 14) }
// nobody jumps across the ring
{ stand(8); run(1); const was = a.trip; duels.moved(a, was); a.trip = [1000, b.trip[1].slice(), STAND]; t += 0.05; duels.moved(a, was); assert(Math.hypot(a.trip[1][0] - was[1][0], a.trip[1][2] - was[1][2]) < 0.8) }
// a guard wears down: the third kick in a row breaks it, who loses it stands open, and it comes back by itself
a.duel.till = t + ROUND; run(6); { const was = hp()[1], kick = () => { stand(1.4, GUARD); duels.strike(a, 1); run(0.7) }; kick(); kick(); assert.equal(last('hit')[4], 1); assert.deepEqual(last('hit').at(-1), [100, 32]); kick(); assert.equal(last('hit')[4], 2); assert.equal(hp()[1], was); duels.strike(a, 0); run(0.2); assert.equal(was - hp()[1], 6, 'open'); run(6); kick(); assert.equal(last('hit')[4], 1); assert.equal(last('hit').at(-1)[1], 66) }
// a punch that lands goes on into another blow at once, but not into the next punch, and only when it lands
run(2); { stand(1.4); const was = hp()[1]; duels.strike(a, 0); run(0.15); duels.strike(a, 0); run(0.15); assert.equal(was - hp()[1], 6); run(2); duels.strike(a, 0); run(0.15); duels.strike(a, 3); run(0.15); assert.equal(was - hp()[1], 23) }
// the next blow of a chain may come a moment before our own clock has landed the first
run(2); { stand(1.4); const was = hp()[1]; duels.strike(a, 0); t += 0.09; duels.strike(a, 3); run(0.15); assert.equal(was - hp()[1], 17) }
run(3); { stand(3); const was = hp()[1]; duels.strike(a, 0); run(0.15); stand(1.4); duels.strike(a, 1); run(0.2); assert.equal(hp()[1], was) }
// a flying kick needs a jump, finds who crouches, and is guarded standing
a.duel.till = t + ROUND; run(2); { const fly = (y, does) => { run(2); stand(1.4, does); a.trip[1][1] = y; const was = hp()[1]; duels.strike(a, FLY); run(0.2); return was - hp()[1] }; a.duel.f[1].hp = 100; assert.equal(fly(0, STAND), 0); assert.equal(fly(0.6, STAND), 9); assert.equal(fly(0.6, LOW), 9); assert.equal(fly(0.6, GUARD), 0) }
// two rounds and it is won
const beat = () => { while (a.duel?.part === 'fight') cost(1, 1.4, STAND) }
beat(); assert.deepEqual(last('over').slice(2), [0, [1, 0], 'ko']); run(2.9); assert.equal(a.duel.part, 'ready'); assert.deepEqual(hp(), [100, 100]); run(2); beat(); run(3)
assert(!a.duel && !b.duel); assert.equal(last('end')[2], 0); assert.deepEqual(news, ['P1 won against P2'])
// who walks away has lost; a round that runs out goes to nobody when both are whole
const again = () => { t += 20; a.trip = [1000, [0, 0, 20, 0], 0]; b.trip = [1000, [2, 0, 20, 0], 0]; duels.dare(a, b); duels.dare(b, a); assert(a.duel); stand(1.4) }
again(); run(FIRST + ROUND + 0.2); assert.deepEqual(last('over').slice(2), [-1, [0, 0], 'time']); a.trip = null; run(0.1); assert.equal(last('end')[2], 1); assert(!b.duel)
again(); players.splice(players.indexOf(b), 1); run(0.1); assert.equal(last('end')[2], 0); assert(!a.duel && !duels.all.length)
console.log('duel: all good')
