// node test/admin.mjs: the door behind /admin over the real line, with nothing but memory behind it.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { inflateRawSync } from 'node:zlib'
import WebSocket from 'ws'
import { seal } from '../server/accounts.js'
import { attach, openStore } from '../server/index.js'

const store = await openStore(''), player = 'a'.repeat(64)
await store.savePlayer(player, { name: 'Aayush', role: 'admin', account: { id: 'aayush', ...await seal('right one') } })
const http = createServer((q, s) => world.admin(q, s)), world = await attach(http, { uri: '', store, origins: [] })
await new Promise(r => http.listen(0, '127.0.0.1', r))
const host = `127.0.0.1:${http.address().port}`, wait = ms => new Promise(r => setTimeout(r, ms))
const post = async (body, headers = {}) => { const r = await fetch(`http://${host}/realm/admin`, { method: 'POST', headers, body: JSON.stringify(body) }); return { code: r.status, ...await r.json() } }
let mine = ''
const ask = (what, more, word = mine, headers) => post({ word, do: what, ...more }, headers), enter = (id, password) => post({ do: 'enter', id, password })
async function come(name, word = null) {
  const ws = new WebSocket(`ws://${host}/realm`, { origin: `http://${host}` }), is = { ws, news: [], code: 0, lines: () => is.news.filter(n => n[0] === 'line').map(n => n[1]) }
  ws.on('message', d => is.news.push(...JSON.parse(d))); ws.on('close', c => { is.code = c })
  await new Promise(r => ws.on('open', r)); ws.send(JSON.stringify(['hi', word, name, 0]))
  for (let i = 0; i < 300 && !is.code && !is.news.some(n => n[0] === 'back'); i++) await wait(20)
  is.word = is.news.find(n => n[0] === 'key')?.[1]
  return is
}
const a = await come('Ada'); let b = await come('Bo')

// only the owner's account opens it, and only the owner has that ID
assert.equal((await ask('look')).code, 401); assert.equal((await enter('aayush', 'wrong one')).code, 401); assert.equal((await ask('look', {}, a.word)).code, 401, 'a guest does not get in')
{
  const c = await come('Cy'); c.ws.send(JSON.stringify(['account', 'new', 'aayush', 'long enough'])); await wait(600); assert.equal(c.code, 0, 'taken')
  c.ws.send(JSON.stringify(['account', 'new', 'cyrus', 'long enough'])); for (let i = 0; i < 200 && !c.code; i++) await wait(20)
  assert.equal(c.code, 4011); assert.equal((await ask('look', {}, c.news.findLast(n => n[0] === 'key')[1])).code, 401); assert.equal((await enter('cyrus', 'long enough')).code, 401, 'any other account does not get in')
}
mine = (await enter('Aayush', 'right one')).word; assert.match(mine, /^[\w-]{43}$/)
assert.equal((await ask('look', {}, 'x'.repeat(43))).code, 401); assert.equal((await ask('look', {}, mine, { origin: 'https://evil.example' })).code, 403); assert.equal((await ask('constructor')).code, 400)
let d = await ask('look'); assert.equal(d.code, 200); assert.deepEqual(d.here.map(p => p.name).sort(), ['Ada', 'Bo']); assert(!JSON.stringify(d).includes(a.word), 'no session word leaves the server')
const key = n => d.here.find(p => p.name === n).key, ada = key('Ada'), bo = key('Bo')

{   // where everybody is, behind the gate as well
  const of = async (...wish) => { b.ws.send(JSON.stringify(wish)); await wait(150); const { at, trip } = (await ask('look')).here.find(p => p.name === 'Bo'); return { at, trip } }
  let is = await of('menu', 0); assert.equal(is.at.length, 3); assert.equal(is.trip, null)
  assert.deepEqual(await of('gate', 1), { at: null, trip: null }, 'between the worlds')
  assert.deepEqual(await of('trip', 1, 0, 4, 0, -6.5, 0, 0), { at: null, trip: [1000, 4, -6.5] }); assert.deepEqual(await of('trip', 2, 7, 1.5, 0, 3, 0.5, 0), { at: null, trip: [2007, 1.5, 3] })
  is = await of('back'); assert.equal(is.at.length, 3); assert.equal(is.trip, null); assert.equal((await ask('look', {}, a.word)).here, undefined, 'only an admin hears of it')
}

// an operator, now and when they come back
d = await ask('role', { key: ada, op: true, banned: false }); assert(d.here.find(p => p.key === ada).op); assert.deepEqual(d.roles.map(r => [r.name, r.admin]).sort(), [['Aayush', true], ['Ada', false]])
a.ws.send(JSON.stringify(['cmd', '/time set noon', 1])); await wait(300); assert(a.lines().some(l => /time is noon/.test(l)))
b.ws.send(JSON.stringify(['cmd', '/time set noon', 1])); await wait(300); assert(b.lines().some(l => /Only operators/.test(l)))
a.ws.close(); await wait(150); const a2 = await come('Ada', a.word); assert(a2.news.findLast(n => n[0] === 'commands')[1].some(c => c[0] === 'ban'), 'still an operator')
{   // the game mode outlives a cut line and a second window, but not the role: b plays as the admin page says
  const mode = async n => (await ask('look')).here.find(p => p.name === n)?.creative, role = op => ask('role', { key: bo, op, banned: false })
  await role(true); b.ws.send(JSON.stringify(['cmd', '/gamemode creative', 1])); await wait(300); assert(await mode('Bo'))
  b.ws.terminate(); await wait(150); let c = await come('Bo', b.word); assert(await mode('Bo'), 'after a cut line')
  const d = await come('Bo', b.word); await wait(100); assert.equal(c.code, 4009); assert(await mode('Bo'), 'in a second window')
  d.ws.close(); await wait(150); await role(false); c = await come('Bo', b.word); assert.equal(await mode('Bo'), false, 'lost the role while away')
  c.ws.close(); await wait(150); b = await come('Bo', b.word)
}
assert.equal((await ask('role', { key: 'x', op: true, banned: false })).code, 500); assert.equal((await ask('role', { key: ada, op: 'yes', banned: false })).code, 500)

{   // a message to Aayush: kept, cleaned, not too many, and read by an admin alone
  const say = async (...w) => { b.news.length = 0; b.ws.send(JSON.stringify(['letter', ...w])); await wait(150); return b.news.find(n => n[0] === 'letter')?.[1] }
  assert.match(await say('  '), /nothing/); assert.match(await say({ $gt: 1 }), /nothing/); assert.equal(await say(' Hi\u0000 <b>you</b>\nthere', 'bo@example.com'), ''); assert.match(await say('again'), /Not so fast/)
  assert.equal((await ask('letters', {}, b.word)).code, 401); const { letters: [l, ...more] } = await ask('letters'); assert.deepEqual([l.name, l.text, l.contact, more.length], ['Bo', 'Hi <b>you</b>\nthere', 'bo@example.com', 0])
  assert.equal((await ask('drop', { id: { $ne: '' } })).code, 500); assert.equal((await ask('drop', { id: l.id })).letters.length, 0)
}

// out, back in, out for good, and let in again
a2.ws.send(JSON.stringify(['cmd', '/kick Bo', 2])); await wait(300); assert.equal(b.code, 4013)
const b2 = await come('Bo', b.word); assert.equal(b2.word, b.word); d = await ask('role', { key: bo, op: false, banned: true }); await wait(100); assert.equal(b2.code, 4014); assert(!d.here.some(p => p.key === bo))
assert.equal((await come('Bo', b.word)).code, 4014); assert.equal((await ask('find', { text: 'b' })).found[0].name, 'Bo')
await ask('role', { key: bo, op: false, banned: false }); const b3 = await come('Bo', b.word); assert.equal(b3.code, 0)
b3.ws.send(JSON.stringify(['cmd', '/kill', 3])); await wait(300); assert(b3.news.some(n => n[0] === 'die'))

d = await ask('map'); assert.equal(d.code, 200); assert.equal(inflateRawSync(Buffer.from(d.map, 'base64')).length, d.size ** 2 * 3)
{ const dots = inflateRawSync(Buffer.from(d.map, 'base64')), row = z => dots.subarray((z * d.size) * 3, (z * d.size + 96) * 3), land = z => dots.subarray((z * d.size + 512) * 3, (z * d.size + 608) * 3); assert([200, 300, 400].some(z => !row(z).equals(land(z - 1)) && !row(z).equals(land(z))), 'outside is the sea, not the other side of the land') }
assert.match((await ask('run', { text: '/list' })).lines[0], /2 here/); assert.equal((await ask('sounds', { wiki: false })).wiki, false); assert.equal((await ask('renew')).code, 200)
d = await ask('tune', { rules: { golem: 30, monsters: 0 } }); assert.deepEqual(d.rules, { golem: 30, ore: 60, monsters: 0, crowd: 10, heal: 3, loot: 3, blasts: 1, fire: 1, fights: 1, keep: 0 })
for (const rules of [{ golem: 0 }, { golem: '30' }, { golem: 1e9 }, { constructor: 1 }, null]) assert.equal((await ask('tune', { rules })).code, 500)
d = await ask('mend'); assert.equal(d.rules.golem, 30); assert(Array.isArray(d.world.crew), 'where the golems are'); assert.equal((await ask('ore')).code, 200); assert.equal((await ask('tune', { rules: { monsters: 3 } }, a.word)).code, 401)
{   // in the game the owner is Aayush and an operator, whatever others do
  const o = await come('Nobody', mine); d = await ask('look'); const me = d.here.find(p => p.owner); assert.equal(me.name, 'Aayush'); assert(me.op)
  assert.equal((await ask('role', { key: me.key, op: false, banned: true })).code, 500); await ask('run', { text: '/ban Aayush' }); await ask('run', { text: '/kick Aayush' }); await wait(200); assert.equal(o.code, 0)
  o.ws.send(JSON.stringify(['name', 'Bo'])); await wait(200); assert((await ask('look')).here.some(p => p.name === 'Aayush')); o.ws.close()
}
{   // with Google: each nonce is good for one try
  const { nonce } = await post({ do: 'door' }), go = n => post({ do: 'google', token: 'a.b.c', nonce: n }); assert.match(nonce, /^[\w-]{22}$/)
  assert.match((await go('made up')).error, /too long/); assert.equal((await go()).code, 401); assert.match((await go(nonce)).error, /did not confirm/); assert.match((await go(nonce)).error, /too long/)
}
for (let i = 0; i < 10; i++) await enter('aayush', `guess ${i}`)
assert.match((await enter('aayush', 'right one')).error, /Too many/, 'nobody guesses for long'); assert.equal((await ask('look')).code, 200, 'whoever is in stays in')
assert.equal((await ask('role', { key: player, op: false, banned: true })).code, 500, 'no admin is banned from the page')
await store.mark(player, { role: '' }); assert.equal((await ask('look')).code, 401, 'without the role the door is shut at once'); await store.mark(player, { role: 'admin' })
assert.equal((await ask('leave')).code, 200); assert.equal((await ask('look')).code, 401, 'logged out')
await world.close(); console.log('admin ok'); process.exit(0)
