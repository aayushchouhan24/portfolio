// node test/accounts.mjs: accounts over the real line, with nothing but memory behind it.
import assert from 'node:assert/strict'
import { createHash, createSign, generateKeyPairSync } from 'node:crypto'
import { createServer } from 'node:http'
import WebSocket from 'ws'
import { attach, nameOf, openStore } from '../server/index.js'
import { createAccounts, google, printOf, seal } from '../server/accounts.js'

const http = createServer(), kept = await openStore(''), world = await attach(http, { uri: '', store: kept, origins: [], client: 'site' })
await new Promise(r => http.listen(0, '127.0.0.1', r))
const host = `127.0.0.1:${http.address().port}`
const wait = async f => { for (let i = 0; i < 400; i++) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 20)) } assert.fail(`nothing came: ${f}`) }
/** Somebody comes in. word: what their browser kept. */
async function come(word = null, ip = '10.0.0.1') {
  const ws = new WebSocket(`ws://${host}/realm`, { origin: `http://${host}`, headers: { 'x-forwarded-for': ip } }), news = []
  let code = 0
  ws.on('message', d => news.push(...JSON.parse(d))); ws.on('close', c => { code = c })
  await new Promise((r, no) => { ws.on('open', r); ws.on('error', no) })
  ws.send(JSON.stringify(['hi', word, '', 0]))
  const hello = await wait(() => news.find(n => n[0] === 'hello')), key = news.find(n => n[0] === 'key')
  const ask = async (...w) => { news.length = 0; ws.send(JSON.stringify(['account', ...w])); return wait(() => news.find(n => n[0] === 'account' || n[0] === 'linked') || code === 4011 && news.find(n => n[0] === 'key')) }
  return { ws, word: key[1], as: key[2].as, me: key[2], name: hello[1].name, ask }
}
const a = await come()
assert.equal(a.as, ''); assert.match(a.name, /^Guest/)
assert.equal((await a.ask('new', 'x', 'long enough'))[0], 'account'); assert.match((await a.ask('new', 'Ada', 'short'))[1], /8 characters/); for (const id of ['Aayush', 'aayush_', 'AayushChouhan', 'aayush_chouhan24']) assert.match((await a.ask('new', id, 'long enough'))[1], /the owner/)
for (const [name, free] of [['Aayush', 0], ['Aayush Chouhan', 0], ['AayushSharma', 1], ['Aayush_07', 1], ['admin1', 0], ['Techno Aayush', 0], ['TechnoAayush', 0], ['AayushChouhan', 0], ['Techno', 1]]) assert.equal(nameOf(name) === name, !!free, name)
assert.match((await a.ask('in', 'Ada', 'long enough'))[1], /do not match/); assert.match((await a.ask('in', { $ne: 1 }, { $ne: 1 }))[1], /do not match/)
const [what, word] = await a.ask('new', 'Ada', 'long enough'); assert.equal(what, 'key')
const b = await come(word); assert.equal(b.as, 'ada'); assert.equal(b.name, 'Ada')
const old = await come(a.word); assert.notEqual(old.word, a.word, 'the word of the guest opens nothing any more'); assert.equal(old.as, ''); old.ws.send(JSON.stringify(['menu', 0]))   // a guest who is in the world, not only at its door
assert.match((await old.ask('new', 'ADA', 'long enough'))[1], /taken/); assert.match((await old.ask('in', 'ada', 'long enougH'))[1], /do not match/)
const again = await old.ask('in', 'ADA', 'long enough'); assert.equal(again[0], 'key'); assert.notEqual(again[1], word)
const c = await come(again[1]); assert.equal(c.name, 'Ada')
assert.deepEqual((await c.ask('out')).slice(0, 2), ['key', '']); const d = await come(again[1]); assert.equal(d.as, '', 'logged out is logged out')
{   // logged out without a line: whoever has the word may end it later, from any line
  const e = await come(null, '10.0.0.7'), f = await e.ask('in', 'ada', 'long enough'), g = await come(null, '10.0.0.7'), said = []; g.ws.on('message', m => said.push(...JSON.parse(m)))
  assert.equal((await come(f[1], '10.0.0.7')).as, 'ada'); g.ws.send(JSON.stringify(['account', 'end', { $ne: 1 }])); g.ws.send(JSON.stringify(['account', 'end', f[1]]))
  assert.deepEqual(await wait(() => said.find(n => n[0] === 'ended')), ['ended', f[1]]); assert.equal((await come(f[1], '10.0.0.7')).as, '', 'ended is logged out')
}
{   // the guest becomes the account, one and the same player; whoever logs out is the guest of before
  const mine = (await kept.holder({ id: 'ada' })), guests = async () => (await kept.find('Guest')).map(d => d.key).sort()
  assert.equal(mine._id, createHash('sha256').update(a.word).digest('hex'), 'no second player'); assert.equal(mine.name, 'Ada'); assert(mine.slots && mine.account.print, 'things and account in one place')
  const before = await guests(), g = await come(old.word); assert.equal(g.word, old.word); assert.equal(g.name, old.name, 'the same guest'); assert.deepEqual(await guests(), before)
}
for (let i = 0; i < 10; i++) await d.ask('in', 'ada', 'wrong wrong'); assert.match((await d.ask('in', 'ada', 'long enough'))[1], /Too many/)

// a second window: the first one hears why it ends as news, for some hosts swallow the code. And the line says how fast it is
{
  const one = await come(), news = []; one.ws.on('message', m => news.push(...JSON.parse(m))); one.ws.send('["ping"]')
  assert(await wait(() => news.find(n => n[0] === 'pong')), 'a ping is answered'); const two = await come(one.word), told = []; two.ws.on('message', m => told.push(...JSON.parse(m)))
  assert.deepEqual(await wait(() => news.find(n => n[0] === 'bye')), ['bye', 4009])
  const three = new WebSocket(`ws://${host}/realm`, { origin: `http://${host}` }), heard = []; three.on('message', m => heard.push(...JSON.parse(m))); await new Promise(r => three.on('open', r)); three.send(JSON.stringify(['hi', one.word, '', 0]))
  await wait(() => heard.find(n => n[0] === 'line' && /another device/.test(n[1]))); assert(told.some(n => n[0] === 'bye'), 'and the second when a third comes')
  const back = new WebSocket(`ws://${host}/realm`, { origin: `http://${host}` }), again = []; back.on('message', m => again.push(...JSON.parse(m))); await new Promise(r => back.on('open', r)); back.send(JSON.stringify(['hi', one.word, '', 0, 1006]))
  await wait(() => again.find(n => n[0] === 'hello')); await new Promise(r => setTimeout(r, 200)); assert(!again.some(n => n[0] === 'line' && /another device/.test(n[1])), 'who only lost the line is told nothing'); back.close()
}

// a token of Google: only a fresh one, for us, with their signature
{
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), other = generateKeyPairSync('rsa', { modulusLength: 2048 }), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Date.now() / 1000
  const good = { iss: 'https://accounts.google.com', aud: 'site', sub: '42', given_name: 'Ada', nonce: 'n', iat: now, exp: now + 99 }, load = async () => [{ ...publicKey.export({ format: 'jwk' }), kid: 'k' }]
  const token = (claims, key = privateKey, alg = 'RS256') => { const t = `${b64({ alg, kid: 'k' })}.${b64({ ...good, ...claims })}`; return `${t}.${createSign('RSA-SHA256').update(t).sign(key, 'base64url')}` }, ask = t => google(t, 'site', 'n', load)
  assert.deepEqual(await ask(token({})), { sub: '42', name: 'Ada' })
  for (const bad of [token({ aud: 'else' }), token({ nonce: 'old' }), token({ exp: now - 1 }), token({ iss: 'https://evil.example' }), token({}, other.privateKey), token({}, privateKey, 'none'), 'a.b.c', '']) assert.equal(await ask(bad), null)
  // a Google address given by hand opens that account; the same address unconfirmed, or somebody else's, does not
  const store = await openStore(''), own = createAccounts(store), log = (claims, guest = 'g') => own.google(token(claims), 'site', 'n', 'ip', guest), all = async () => (await store.find('')).length
  await store.savePlayer('p', { name: 'Aayush', account: { id: 'aayush', mail: printOf('me@site.test'), ...await seal('secret') } })
  assert.deepEqual(await log({ email: 'Me@site.test', email_verified: true }), { player: 'p' }); assert.deepEqual(await own.enter('in', ' Aa yush', 'secret', 'ip'), { player: 'p' }, 'the same things as with the password')
  assert.deepEqual(await log({}), { player: 'g', name: 'Ada' }); for (const claims of [{}, { email: 'me@site.test' }, { email: 'me@site.test', email_verified: false }, { email: 'you@site.test', email_verified: true }]) assert.deepEqual(await log(claims, 'h'), { player: 'g' })
  const n = await all(); assert.match((await log({ sub: '43' }, null)).error, /does not run/); assert.equal(await all(), n, 'at the admin door no account is made for a stranger')
  assert.match((await own.link('g', token({ email: 'me@site.test', email_verified: true }), 'site', 'n', 'ip')).error, /its own/, 'nor an address given by hand')
  await store.savePlayer('g', { name: 'Ada2' }); assert.equal((await store.player('g')).account.google, '42', 'writing down what they carry leaves the account alone')

  // over the line: an ID gets a Google account, and either of them opens the same things
  const there = '10.0.0.2', e = await come(null, there); const [, eve] = await e.ask('new', 'Eve', 'long enough'); const f = await come(eve, there); assert.equal(f.as, 'eve'); assert.equal(f.me.linked, false)
  assert.match((await f.ask('link', token({ sub: '7', nonce: 'old' })))[1], /did not confirm/)
  assert.equal((await f.ask('link', token({ sub: '7', nonce: f.me.nonce })))[0], 'linked'); assert.match((await f.ask('link', token({ sub: '8', nonce: f.me.nonce })))[1], /already/)
  const h = await come(null, there); assert.match((await h.ask('google', token({ sub: '7', nonce: h.me.nonce })))[1], /^[\w-]{43}$/)
  const g = await come(await (async () => { const x = await come(null, there); return (await x.ask('google', token({ sub: '7', nonce: x.me.nonce })))[1] })(), there); assert.deepEqual([g.as, g.name, g.me.linked], ['eve', 'Eve', true])
  const o = await come(null, there); const [, oda] = await o.ask('new', 'Oda', 'long enough'), q = await come(oda, there); assert.match((await q.ask('link', token({ sub: '7', nonce: q.me.nonce })))[1], /its own things/, 'nobody takes a Google account from another')
}
await world.close(); http.close()
console.log('accounts ok')
process.exit(0)
