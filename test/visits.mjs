// node test/visits.mjs: who comes, goes and dies is told in the chat, and written down for the admin alone. Over the real line, with nothing but memory behind it.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import WebSocket from 'ws'
import { seal } from '../server/accounts.js'
import { attach, openStore } from '../server/index.js'

const store = await openStore(''), GRACE = 700
await store.savePlayer('a'.repeat(64), { name: 'Aayush', role: 'admin', account: { id: 'aayush', ...await seal('right one') } })
await store.savePlayer('b'.repeat(64), { name: 'Ada', account: { id: 'ada', ...await seal('right one') } })
const start = async () => { const http = createServer((q, s) => world.admin(q, s)), world = await attach(http, { uri: '', store, origins: [], grace: GRACE }); await new Promise(r => http.listen(0, '127.0.0.1', r)); return { http, world, host: `127.0.0.1:${http.address().port}` } }
let at = await start()
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 250; i++) { const v = await f(); if (v) return v; await wait(20) } assert.fail(`nothing came: ${f}`) }
/** Somebody comes in; land: straight to the island, without a film. */
async function come(name, { word = null, land = true, ip = '10.0.0.7' } = {}) {
  const ws = new WebSocket(`ws://${at.host}/realm`, { origin: `http://${at.host}`, headers: { 'x-forwarded-for': ip, 'user-agent': 'Test <b>1</b>', 'accept-language': 'hi-IN' } }), is = { ws, news: [], code: 0, say: (...w) => ws.send(JSON.stringify(w)), lines: () => is.news.filter(n => n[0] === 'line').map(n => n[1]), last: what => is.news.findLast(n => n[0] === what)?.[1] }
  ws.on('message', d => is.news.push(...JSON.parse(d))); ws.on('close', c => { is.code = c })
  await new Promise(r => ws.on('open', r)); is.say('hi', word, name, 1)
  const back = await until(() => is.news.find(n => n[0] === 'back')); is.say('slot', 0, 1); is.say('menu', 2); is.say('ok', back[4]);   // as a page does in the film
  is.word = is.last('key'); is.name = is.last('hello').name
  if (land) is.say('menu', 0)
  return is
}
const post = async body => { const r = await fetch(`http://${at.host}/realm/admin`, { method: 'POST', body: JSON.stringify(body) }); return { code: r.status, ...await r.json() } }
const count = (who, text) => who.lines().filter(l => l === text).length

// told once they are really here, not in the film and not while they choose a name
const bo = await come('Bo'), cy = await come('', { land: false }); await until(() => count(bo, 'Bo joined the world'))
assert.match(cy.name, /^Guest\d{4}$/); await wait(200); assert(!bo.lines().some(l => l.includes(cy.name)), 'still in the film')
for (const [name, why] of [['A', /2 to 16/], ['<>', /2 to 16/], ['Aayush', /owner/], ['admin 1', /not free/], ['bo', /right now/], ['ADA', /account/]]) { cy.news.length = 0; cy.say('name', name); assert.match(await until(() => cy.last('unnamed')), why, name); await wait(550) }
cy.say('name', '  <b>Cy</b>  '); assert.equal(await until(() => cy.last('named')), 'bCyb'); await wait(550); cy.say('name', 'Cy'); await until(() => cy.last('named') === 'Cy')
assert(!bo.lines().some(l => /Cy/.test(l)), 'they may think about it as long as they like')
cy.say('menu', 0); await until(() => count(bo, 'Cy joined the world')); await until(() => count(cy, 'Cy joined the world') === 1)
assert.match((await come('Ada', { land: false })).name, /^Guest/, 'no guest comes in under the name of an account')

// death
cy.say('cmd', '/kill', 1); await until(() => count(bo, 'Cy gave up')); cy.say('again')

// from one world to the next nobody joins or leaves
cy.say('gate', 1); await until(() => cy.news.some(n => n[0] === 'gate')); cy.say('menu', 2); cy.say('trip', 1, 0, 1, 0, 2, 0, 0); await wait(1300); cy.say('trip', 2, 0, 5, 0, 6, 0, 0); await wait(1300)
assert.equal(bo.lines().filter(l => /^Cy (joined|left)/.test(l)).length, 1)

// a short break is none; a long one is
cy.ws.terminate(); await wait(200); const cy2 = await come('Cy', { word: cy.word }); assert.equal(cy2.name, 'Cy'); await wait(GRACE + 300); assert.equal(bo.lines().filter(l => /^Cy (joined|left)/.test(l)).length, 1)
cy2.ws.close(); await wait(GRACE / 2); assert.equal(count(bo, 'Cy left the world'), 0); await until(() => count(bo, 'Cy left the world'))

// what is kept: for the admin alone
assert.equal((await post({ do: 'visits', word: bo.word })).code, 401); const word = (await post({ do: 'enter', id: 'aayush', password: 'right one' })).word
let d = await post({ do: 'visits', word }); assert.deepEqual(d.visits.map(v => v.name), ['Cy', 'Bo'], 'who never landed is not in it'); assert.equal(d.more, false)
{
  const [c, b] = d.visits; assert.equal(c.ip, '10.0.0.7'); assert.equal(c.language, 'hi-IN'); assert.equal(c.deaths, 1); assert(c.left >= c.came && !b.left); assert(c.worlds.white > 0.8 && c.worlds.drawn > 0.8 && c.worlds.island > 0, JSON.stringify(c.worlds)); assert(!('player' in c))
  assert(![bo, cy, cy2].some(p => JSON.stringify(p.news).includes('10.0.0.7')), 'no address goes to a player')
}
assert.deepEqual((await post({ do: 'visits', word, before: d.visits[0].came })).visits.map(v => v.name), ['Bo'])

// sent out: they have left at once
const di = await come('Di'); await until(() => count(bo, 'Di joined the world')); await post({ do: 'run', word, text: '/kick Di' }); await wait(150); assert.equal(count(bo, 'Di left the world'), 1)

// the server starts anew: who comes back is still on the same visit, who does not has left
const eli = await come('Eli'); await until(() => count(bo, 'Eli joined the world')); await at.world.close(); at.http.close(); at.http.closeAllConnections(); at = await start()
const bo2 = await come('Bo', { word: bo.word }); await until(() => count(bo2, 'Eli left the world')); assert.equal(count(bo2, 'Bo joined the world'), 0); assert.equal(eli.code, 1012)
d = await post({ do: 'visits', word }); assert.equal(d.visits.filter(v => v.name === 'Bo').length, 1); assert(d.visits.find(v => v.name === 'Eli').left)

// after a while the address goes and the visit stays
await store.forgetVisitors(new Date(Date.now() + 1000)); d = await post({ do: 'visits', word }); const old = d.visits.find(v => v.name === 'Cy'); assert(old && !('ip' in old) && !('device' in old))
await at.world.close(); console.log('visits ok'); process.exit(0)
