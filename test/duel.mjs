// node test/duel.mjs: the rules of a fight between two, and what a cheat cannot do.
import assert from 'node:assert/strict'
import { BACKFIST, BODY, BOOT, CROSS, CROUCH, DUCKED, ELBOW, FIRST, FLY, FLYING, FRONT, FURY, GUARD, HEAVY, HIGH, HOLD, HOPKICK, JAB, KICK, LEAP, LOW, LUNGE, MOVES, NEXT, PALMS, RAGE, RISE, ROUND, ROUND_KICK, SHIN, SHOULDER, STAND, SWEEP, THROW, UPPER, WAIT, WINS, blowOf, createDuels } from '../src/world/duel.js'

let t = 100
const players = [], heard = [], news = []
const come = (id, x, z = 20) => { const p = { id, key: `k${id}`, name: `P${id}`, gone: true, trip: [1000, [x, 0, z, 0], 0], duel: null, dare: null }; players.push(p); return p }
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
const H = kind => MOVES[kind].hurt, more = () => { a.duel.till = t + ROUND; a.duel.f.forEach(f => { f.hp = 100 }) }
assert.equal(MOVES.length, RAGE + 1)
// high blows go over who crouches, middle ones find them, low ones go under a guard and can be jumped over; a soft one any guard stops
assert.equal(cost(JAB, 1.4, STAND), H(JAB)); assert.equal(cost(JAB, 3, STAND), 0, 'out of reach'); assert.equal(cost(JAB, 1.4, CROUCH), 0, 'goes over them'); assert.equal(cost(JAB, 1.4, GUARD), 0); assert.equal(last('hit')[4], 1)
more(); assert.equal(cost(KICK, 1.4, GUARD), 0); assert.equal(cost(KICK, 1.4, LOW), H(KICK), 'a kick finds who crouches'); assert.equal(cost(SWEEP, 1.4, GUARD), H(SWEEP), 'a sweep goes under the guard'); more(); assert.equal(cost(SWEEP, 1.4, LOW), 0); assert.equal(cost(SWEEP, 1.4, LEAP, 0.8), 0, 'jumped over')
more(); assert.equal(cost(DUCKED, 1.4, GUARD), 0); assert.equal(cost(DUCKED, 1.4, LOW), 0); assert.equal(cost(DUCKED, 1.4, CROUCH), H(DUCKED)); assert.equal(cost(SHIN, 1.4, GUARD), H(SHIN)); assert.equal(cost(HIGH, 1.4, LOW), 0)
// not faster than the blow allows, no blow that does not exist, and nobody else joins in
more(); run(2); { const was = hp()[1]; stand(1.4); for (let i = 0; i < 30; i++) duels.strike(a, KICK); duels.strike(a, 99); duels.strike(a, 'at'); duels.strike(c, JAB); run(0.4); assert.equal(was - hp()[1], H(KICK)) }
// who is hit first does not hit back; it costs a fifth more to be caught while one strikes
more(); run(2); { stand(1.4); duels.strike(b, BOOT); duels.strike(a, JAB); run(0.6); assert.deepEqual(hp(), [100, 100 - Math.round(H(JAB) * 1.2)]); assert.equal(last('hit').at(-1), 1) }
// thrown up: every further blow is worth less, five at most, then nothing until they stand
more(); run(2); { stand(1.4); duels.strike(a, UPPER); run(0.35); assert.equal(hp()[1], 100 - H(UPPER)); assert.equal(last('hit')[5], 1); a.duel.f[0].free = 0; duels.strike(a, JAB); run(0.15); assert.equal(hp()[1], 100 - H(UPPER) - Math.round(H(JAB) * 0.7)) }
more(); run(3); { stand(1.4); duels.strike(a, HIGH); run(0.3); assert.equal(last('hit')[5], 0); run(2); stand(1.4); duels.strike(b, BOOT); duels.strike(a, HIGH); run(0.3); assert.equal(last('hit')[5], 1, 'a high kick that catches them striking throws them up') }
// nobody jumps across the ring
{ stand(8); run(1); const was = a.trip; duels.moved(a, was); a.trip = [1000, b.trip[1].slice(), STAND]; t += 0.05; duels.moved(a, was); assert(Math.hypot(a.trip[1][0] - was[1][0], a.trip[1][2] - was[1][2]) < 0.9) }
// a guard holds, however often: but heavy blows leave who struck them open
more(); run(4); for (let i = 0; i < 6; i++) { stand(1.4, GUARD); duels.strike(a, KICK); run(0.7) } assert.equal(hp()[1], 100)
more(); run(3); { stand(1.4, LOW); duels.strike(a, SWEEP); run(0.4); assert(a.duel.f[0].stun > t + 0.1) }
// the strings; also into a guard and into the air, but not in another order
const after = (...kinds) => { more(); run(3); stand(1.4); for (const k of kinds) { duels.strike(a, k); run(MOVES[k].wind) } run(0.1); return 100 - hp()[1] }, sum = (...k) => k.reduce((n, k) => n + H(k), 0)
for (const s of [[JAB, CROSS, ELBOW], [JAB, CROSS, ROUND_KICK], [JAB, JAB, CROSS], [BODY, CROSS], [FRONT, HIGH], [SHIN, HIGH], [BACKFIST, CROSS]]) assert.equal(after(...s), sum(...s), s.join())
assert.equal(after(JAB, ROUND_KICK), H(JAB)); assert.equal(after(KICK, KICK), H(KICK)); assert.equal(after(JAB, JAB, JAB), 2 * H(JAB), 'no endless jabs')
more(); run(3); { stand(1.4, GUARD); for (const k of [JAB, CROSS, ELBOW]) { duels.strike(a, k); run(MOVES[k].wind) } assert.equal(last('hit')[6], ELBOW, 'goes on into a guard'); assert.equal(hp()[1], 100) }
more(); run(3); { stand(4); const n = heard.length; duels.strike(a, JAB); run(0.15); duels.strike(a, CROSS); assert.equal(heard.slice(n).filter(m => m[1] === 'move').length, 2, 'goes on when it hits nothing') }
// two buttons at once: the second a moment late, and what the first one began is dropped
more(); run(3); { stand(1.2); duels.strike(a, JAB); t += 0.05; duels.strike(a, THROW); run(0.1); assert.equal(hp()[1], 100); run(0.2); assert(a.duel.hold); run(HOLD); assert.equal(hp()[1], 100 - H(THROW)) }
more(); run(3); { stand(1.4); duels.strike(a, KICK); t += 0.15; duels.strike(a, THROW); run(0.3); assert(!a.duel.hold, 'too late') }
// a throw goes through a guard, but not to who crouches, jumps or is far; the right fist tears one loose, and there is one try
{ const grab = (does, y = 0, gap = 1.2, kind = THROW) => { more(); run(3); stand(gap, does, y); a.duel.hold = null; duels.strike(a, kind); run(0.25); return !!a.duel.hold }
  assert(!grab(CROUCH)); assert(!grab(LEAP, 0.8)); assert(!grab(STAND, 0, 2)); assert(grab(GUARD)); assert.deepEqual(last('grab').slice(2), [0, THROW]); duels.strike(b, KICK); assert(a.duel.hold); run(HOLD); assert.equal(hp()[1], 100 - H(THROW)); assert.equal(last('hit')[5], 2); assert.equal(last('hit')[6], THROW)
  assert(grab(STAND)); duels.strike(b, JAB); assert(!a.duel.hold); assert.equal(last('loose')[1], 'loose'); run(1); assert.equal(hp()[1], 100)
  assert(grab(STAND, 0, 1.2, SHOULDER)); duels.strike(b, JAB); duels.strike(b, CROSS); assert(a.duel.hold, 'the wrong hand first'); run(HOLD); assert.equal(hp()[1], 100 - H(SHOULDER)); assert(grab(STAND, 0, 1.2, SHOULDER)); duels.strike(b, CROSS); assert(!a.duel.hold)
  more(); run(3); stand(1.2); duels.strike(a, THROW); duels.strike(b, THROW); run(0.3); assert(!a.duel.hold, 'both at once') }
// a step to the side saves one from what goes straight ahead, not from what goes round, and not all the time
{ const dodge = (kind, wait) => { more(); run(3); stand(1.4); duels.strike(a, kind); run(wait); duels.step(b, -1); run(0.5); return 100 - hp()[1] }
  assert.equal(dodge(BOOT, 0.25), 0); assert.equal(last('aside')[3], -1); assert.equal(dodge(KICK, 0.1), 0); assert.equal(dodge(SWEEP, 0.15), H(SWEEP)); assert.equal(dodge(BACKFIST, 0.1), H(BACKFIST)); assert(dodge(LUNGE, 0.1) === 0)
  more(); run(3); stand(1.4); const n = heard.length; duels.step(b); run(0.4); duels.step(b); assert.equal(heard.slice(n).filter(m => m[1] === 'aside').length, 1) }
// on the floor: only a low blow finds them, once; and a kick from the floor gets them up
more(); run(3); { stand(1.4); duels.strike(a, BOOT); run(0.45); const f = a.duel.f, was = hp()[1]; run(HEAVY); stand(1.4); f[0].free = 0; duels.strike(a, SWEEP); run(0.4); assert.equal(was - hp()[1], Math.ceil(H(SWEEP) / 2)); assert.equal(last('hit')[5], 3) }
more(); run(3); { stand(1.4); duels.strike(b, RISE); run(0.3); assert.equal(hp()[0], 100, 'only from the floor'); duels.strike(a, BOOT); run(0.45); run(HEAVY + 0.15); stand(1.4); duels.strike(b, RISE); run(0.35); assert.equal(hp()[0], 100 - H(RISE)) }
// the last strength: only with little left, and once
more(); run(3); { stand(1.4); duels.strike(a, RAGE); run(0.5); assert.equal(hp()[1], 100, 'not yet'); a.duel.f[0].hp = FURY; duels.strike(a, RAGE); run(0.5); assert.equal(hp()[1], 100 - Math.round(H(RAGE) * 1.1)); a.duel.f[1].hp = 100; run(3); stand(1.4); duels.strike(a, RAGE); run(0.5); assert.equal(hp()[1], 100, 'once') }
// the buttons: 1 and 2 the fists, 3 and 4 the feet
for (const [what, how, kind] of [[1, {}, JAB], [2, {}, CROSS], [3, {}, KICK], [4, {}, HIGH], [2, { dir: 'df' }, UPPER], [1, { dir: 'df' }, BODY], [4, { dir: 'df' }, FRONT], [4, { dir: 'uf' }, HOPKICK], [3, { dir: 'u' }, HOPKICK], [4, { dir: 'db' }, SWEEP], [4, { dir: 'd' }, SHIN], [1, { dir: 'd' }, DUCKED], [1, { dir: 'b' }, BACKFIST], [2, { dir: 'b' }, ELBOW], [4, { dir: 'b' }, ROUND_KICK], [4, { dir: 'f' }, BOOT], [2, { dir: 'f', dash: true }, LUNGE], [4, { dir: 'f', dash: true }, FLYING], [2, { rising: true }, UPPER],
  [13, { dir: 'f' }, THROW], [24, {}, SHOULDER], [12, {}, PALMS], [12, { rage: true }, RAGE], [2, { last: JAB }, CROSS], [1, { last: CROSS }, ELBOW], [4, { last: CROSS }, ROUND_KICK], [4, { last: SHIN, dir: 'd' }, HIGH], [2, { last: JAB, dir: 'df' }, UPPER], [1, { floor: true }, -1], [3, { floor: true }, RISE], [4, { air: true }, FLY]]) assert.equal(blowOf(what, how), kind, `${what} ${JSON.stringify(how)}`)
for (const all of Object.values(NEXT)) for (const k of all) assert(MOVES[k])
// a flying kick needs a jump, finds who crouches, and is guarded standing
{ const fly = (y, does) => { more(); run(2); stand(1.4, does); a.trip[1][1] = y; duels.strike(a, FLY); run(0.2); return 100 - hp()[1] }; assert.equal(fly(0, STAND), 0); assert.equal(fly(0.6, STAND), H(FLY)); assert.equal(fly(0.6, LOW), H(FLY)); assert.equal(fly(0.6, GUARD), 0) }
// three rounds and it is won
const beat = () => { run(2); while (a.duel?.part === 'fight') { stand(1.4); duels.strike(a, KICK); run(0.7) } }
more(); for (let n = 1; n <= WINS; n++) { beat(); assert.deepEqual(last('over').slice(2), [0, [n, 0], 'ko']); if (n < WINS) { run(2.9); assert.equal(a.duel.part, 'ready'); assert.deepEqual(hp(), [100, 100]) } } run(3)
assert(!a.duel && !b.duel); assert.equal(last('end')[2], 0); assert.deepEqual(news, ['P1 won against P2'])
// who walks away or gives up has lost; a round that runs out goes to nobody when both are whole
const again = () => { t += 20; for (const p of players) { p.trip = [1000, [p.id === 1 ? 0 : p.id === 3 ? 30 : 2, 0, 20, 0], 0]; p.dare = null } duels.dare(a, b2()); duels.dare(b2(), a); assert(a.duel); stand2(1.4) }, b2 = () => players.find(p => p.key === 'k2'), stand2 = gap => { const d = a.duel; d.who.forEach((p, i) => { const s = (i ? 1 : -1) * gap / 2; p.trip = [1000, [d.x + d.dx * s, 0, d.z + d.dz * s, 0], STAND] }) }
again(); run(FIRST + ROUND + 0.2); assert.deepEqual(last('over').slice(2), [-1, [0, 0], 'time']); a.trip = null; run(0.1); assert.deepEqual(last('end').slice(2), [1, 'left']); assert(!b.duel)
again(); duels.yield(b); assert.deepEqual(last('end').slice(2), [0, 'gave up'])
// a line that breaks: the fight waits, nobody has won, and whoever comes back goes on with what was left. They have another number by then
const told = news.length, drop = p => players.splice(players.indexOf(p), 1), back = id => { const p = come(id, 2); p.key = 'k2'; p.name = 'P2'; p.trip = null; return p }
again(); run(FIRST + 0.5); { const d = a.duel; d.f[0].hp = 60; d.f[1].hp = 35; d.won = [1, 2]; const left = d.till - t; drop(b); run(0.1)
  assert.deepEqual(last('wait').slice(2), [1, WAIT]); assert(a.duel); duels.strike(a, KICK); run(20); assert(a.duel); assert.deepEqual(hp(), [60, 35])
  const n = back(12); assert(!duels.back(n), 'not yet there'); n.trip = [2000, [2, 0, 20, 0], 0]; assert(!duels.back(n), 'elsewhere'); assert(!duels.back(c), 'somebody else'); n.trip = [1000, [2, 0, 20, 0], 0]; assert(duels.back(n)); assert.equal(n.duel, d); assert.deepEqual(heard.findLast(m => m[0] === 1 && m[1] === 'go').slice(2, 4), [0, 12]); assert.deepEqual(heard.findLast(m => m[0] === 12 && m[1] === 'go').slice(2, 4), [1, 1])
  run(0.1); assert.deepEqual(last('round').slice(3), [[1, 2], [60, 35]]); run(2); assert.equal(d.part, 'fight'); assert(Math.abs(d.till - t - left) < 0.6, 'as long as there was left'); stand2(1.4); duels.strike(n, JAB); run(0.3); assert.equal(hp()[0], 60 - H(JAB)) 
  // nobody comes back: it is off, and nobody has won
  drop(n); run(WAIT + 0.3); assert.deepEqual(last('end').slice(2), [-1, 'away']); assert(!a.duel); assert.equal(news.length, told) }
// who does not want to wait may go
{ const n = back(13); again(); run(1); drop(n); run(0.1); duels.yield(a); assert.deepEqual(last('end').slice(2), [-1, 'away']); assert.equal(news.length, told) }
// both are away, one after the other: whoever is first back hears that the other one is missing
{ const n = back(14); again(); run(FIRST + 0.2); const d = a.duel; drop(n); run(1); drop(a); run(1); const m = back(15); m.trip = [1000, [2, 0, 20, 0], 0]; assert(duels.back(m)); assert.equal(last('wait')[0], 15); assert.equal(last('wait')[2], 0); run(1); assert.equal(d.part, 'wait'); const l = come(16, 0); l.key = 'k1'; assert(duels.back(l)); run(0.1); assert.equal(d.part, 'ready')
  // a page that sleeps counts as away, and it goes on when it wakes. An older page, which never says that it is awake, does not
  run(10); assert.equal(d.part, 'fight'); duels.awake(l); duels.awake(m); assert.equal(last('here')[0], 15); for (let i = 0; i < 8; i++) { run(1); duels.awake(l) } assert.equal(d.part, 'wait'); assert.equal(last('wait')[2], 1); duels.awake(m); run(0.1); assert.equal(d.part, 'ready')
  duels.yield(m); duels.awake(m); assert.equal(last('none')[0], 15, 'their page hears that there is no fight') }
assert(!duels.all.length)
// somebody to practise with: fights by the same rules until it is won, and tells who it is
{ const { createPartner, PARTNER } = await import('../src/journey/partner.js'); let ring, end = null, n = 0, row; const p = createPartner({ me: { name: 'P', place: 1000, at: [0, 0, 20, 0] }, level: 3, hear(what, ...m) { if (what === 'go') ring = m[3]; if (what === 'end') end = m[0]; if (what === 'move') n++ } })
  for (let i = 0; i < 60 * 200 && end === null; i++) row = p.update(1 / 60, [ring[0] - ring[2] * 1.2, 0, ring[1] - ring[3] * 1.2, 0, STAND])
  assert.equal(row[0], PARTNER); assert.equal(end, 1, 'who only stands there loses'); assert(n > 10) }
console.log('duel: all good')
// the same through the world itself: the line breaks, and who comes again under the same key is back in the fight
{ const { createRealm } = await import('../src/world/realm.js'), realm = createRealm({}); realm.game.mobs.list.length = 0
  const join = (key, known, x) => { const mail = [], p = realm.join(known, m => mail.push(...m), key, null, false, key); if (known) realm.resume(p, known.trip); realm.hear(p, ['menu', 2]); p.gone = true; realm.hear(p, ['trip', 1, 0, x, 0, 20, 0, 0]); return { p, mail } }, step = s => { for (let n = s * 20; n-- > 0;) { realm.update(0.05); realm.post() } }
  const a = join('Ada', null, 0), b = join('Bob', null, 2); realm.hear(a.p, ['dare', b.p.id]); realm.hear(b.p, ['dare', a.p.id]); assert(a.p.duel); step(3)
  const kept = realm.profile(b.p); realm.leave(b.p); step(1); assert.deepEqual(a.mail.findLast(m => m[0] === 'duel').slice(1, 3), ['wait', 1]); assert(a.p.duel)
  const again = join('Bob', kept, 2); step(0.2); assert.equal(again.p.duel, a.p.duel); assert.equal(a.mail.findLast(m => m[0] === 'duel')[1], 'round'); realm.hear(again.p, ['here']); assert.equal(again.mail.findLast(m => m[0] === 'duel')[1], 'here')
  realm.hear(again.p, ['yield']); realm.hear(again.p, ['here']); assert.equal(again.mail.findLast(m => m[0] === 'duel')[1], 'none') }
console.log('duel: and in the world')
