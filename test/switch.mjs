// Two machines, one world: the spare one steps in when the main one goes, and gives it back. Needs REDIS_URL.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { attach, openStore } from '../server/index.js'
import { createLease } from '../server/lease.js'

if (existsSync('.env')) process.loadEnvFile('.env')
const url = process.env.REDIS_URL
if (!url) { console.log('switch skipped: no REDIS_URL'); process.exit() }
const store = await openStore(''), key = `portfolio:test:${process.pid}:${Date.now()}`, wait = ms => new Promise(r => setTimeout(r, ms))
let hold = 4000
const start = async (spare, id, born) => { const http = createServer(), sockets = new Set(), lease = await createLease(url, { spare, key, hold, id, born }), world = await attach(http, { uri: '', store, lease, origins: ['http://test'] }); await new Promise(r => http.listen(0, r)); http.on('connection', s => sockets.add(s)); return { http, sockets, lease, world, port: http.address().port } }
/** Comes in. Gives { word, name, sent, code } once greeted or turned away. */
const come = ({ port }, word = null) => new Promise(done => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/realm`, { origin: 'http://test' }), is = { ws, word, all: [], code: 0 }
  ws.on('open', () => ws.send(JSON.stringify(['hi', word, 'Muskan', 0])))
  ws.on('message', d => { for (const e of JSON.parse(d)) { is.all.push(e); if (e[0] === 'key') is.word = e[1]; if (e[0] === 'back') ws.send(JSON.stringify(['ok', e[4]])); if (e[0] === 'hello') { is.hello = e[1]; done(is) } } })
  ws.on('close', code => { is.code = code; done(is) }); ws.on('error', () => {})
})
const creative = is => is.all.findLast(e => e[0] === 'you' && e[1].life)?.[1].life[7]
const until = async (f, ms = 12000) => { const t = Date.now(); while (!f()) { assert(Date.now() - t < ms, `waited too long: ${f}`); await wait(50) } return Date.now() - t }

let main = await start(false); const spare = await start(true)
await until(() => main.world.runs)
let a = await come(main); assert(a.hello, 'the main machine lets us in')
a.ws.close(); await wait(200); await store.mark(createHash('sha256').update(a.word).digest('hex'), { op: true }); a = await come(main, a.word); a.ws.send(JSON.stringify(['cmd', '/gamemode creative', 1]))   // an operator, in creative mode
assert.equal((await come(spare)).code, 4012, 'the spare one does not, while the main one runs')
a.ws.send(JSON.stringify(['name', 'Harsh'])); await wait(300)
await main.world.save()

// the main one dies without a word: no farewell, no release
main.http.close(); main.http.closeAllConnections(); a.ws.terminate(); clearIntervals(main)
let b, t = Date.now(); do { b = await come(spare, a.word); if (!b.hello) await wait(300) } while (!b.hello && Date.now() - t < 15000)
assert(b.hello, 'the spare one steps in'); assert.equal(b.word, a.word, 'and knows us'); await until(() => creative(b)); console.log(`spare took over after ${((Date.now() - t) / 1000).toFixed(1)} s`)

// it comes back: the spare one writes everything down, sends us off, and refuses from then on
main = await start(false); console.log(`main had it back after ${(await until(() => main.world.runs) / 1000).toFixed(1)} s`)
await until(() => b.code); assert.equal(b.code, 1012); assert(!spare.world.runs)
assert.equal((await come(spare, a.word)).code, 4012)
const c = await come(main, a.word); assert(c.hello); assert.equal(c.word, a.word); assert.equal(c.hello.name, b.hello.name, 'still the same person'); await until(() => creative(c))

// ---- the page's side: src/game/net.js with these two machines as its homes
const { readFileSync } = await import('node:fs'), store_ = new Map(), heard = [], states = []
Object.assign(globalThis, { location: { protocol: 'http:', host: 'test' }, localStorage: { setItem: (k, v) => store_.set(k, v), getItem: k => store_.get(k) ?? null }, WebSocket: class extends WebSocket { constructor(u) { super(u, { origin: 'http://test' }); this.on('error', () => {}) } }, Worker: class { postMessage() {} terminate() {} } })
const line = async homes => (await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../src/game/net.js', import.meta.url), 'utf8').replaceAll('import.meta.env.VITE_REALM', JSON.stringify(homes)).replaceAll('import.meta.url', '"file:///x/"')))).createLink({ hear: e => { if (e[0] === 'hello') heard.push(e[1].name) }, state: s => states.push(s), landed: () => true, spot: () => null })
const at = m => `ws://127.0.0.1:${m.port}/realm`, link = await line(`${at(main)},${at(spare)}`)
await until(() => heard.length); assert.equal(link.where, 'shared'); assert.equal(main.world.here, 2)
main.http.close(); clearIntervals(main); main.http.closeAllConnections()
for (const ws of main.sockets) ws.destroy()
await until(() => heard.length === 2, 25000); assert(spare.world.runs && spare.world.here === 1); console.log('the page followed to the spare machine:', states.join(' > '))
assert(!states.includes('alone'), 'without ever playing alone')

// ---- two main machines, as when the world moves house: the second waits, and gets it when its first visitor comes or the first one stops
hold = 8000   // both are in one process here and each makes a world for almost three seconds: with less the right runs out meanwhile
const old = await start(false, 'old', 1); await until(() => old.world.runs)
let next = await start(false, 'new', 2); await wait(hold * 1.5)
assert(old.world.runs && !next.world.runs, 'only one of two main machines runs the world')
let d = await come(old); assert(d.hello)
// as when the site is renewed: visitors are sent to the new machine while the old one still goes on
t = Date.now(); const f = await come(next); assert(f.hello, 'the first visitor calls the world over'); assert(f.all.some(e => e[0] === 'wait'), 'and hears that it is on its way')
console.log(`the visitor was in after ${((Date.now() - t) / 1000).toFixed(1)} s`)
await until(() => d.code); assert.equal(d.code, 1012, 'who was on the old one is sent after it'); assert(next.world.runs && !old.world.runs)
await wait(hold * 1.5); assert(next.world.runs && !old.world.runs, 'the old one does not call it back')
f.ws.close(); await next.world.close(); next.lease.close(); await until(() => old.world.runs)
d = await come(old, d.word); assert(d.hello); next = await start(false, 'newer', 3); await wait(hold)
await old.world.close(); old.lease.close()
assert.equal((await come(spare)).code, 4012, 'the spare one does not step in between')
console.log(`the new main machine had it after ${(await until(() => next.world.runs) / 1000).toFixed(1)} s`)
const e = await come(next, d.word); assert(e.hello); assert.equal(e.hello.name, d.hello.name)

for (const m of [spare, next]) { await m.world.close(); await m.lease.give() }
console.log('switch ok'); process.exit()

/** As if the power went: it never writes or renews again. */
function clearIntervals(m) { m.lease.take = () => new Promise(() => {}); m.lease.close(); m.world.save = async () => {} }
