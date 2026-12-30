// node test/guests.mjs: who leaves something behind in the database, whose address counts, and that the last one out turns off the light.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { attach, openStore } from '../server/index.js'

console.log = () => {}
const store = await openStore(''), saved = [], { savePlayer, saveWorld } = store; let worlds = 0; store.savePlayer = (k, d) => { saved.push(k); return savePlayer(k, d) }; store.saveWorld = d => { worlds++; return saveWorld(d) }
const http = createServer(), world = await attach(http, { store }); await new Promise(r => http.listen(0, '127.0.0.1', r)); const host = `127.0.0.1:${http.address().port}`, rest = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 400; i++) { if (f()) return true; await rest(20) } assert.fail(`never: ${f}`) }
const come = async (headers, word = null, land = false) => { const ws = new WebSocket(`ws://${host}/realm`, { origin: `http://${host}`, headers }), news = []; ws.on('message', d => news.push(...JSON.parse(d))); const code = await new Promise(r => { ws.on('open', () => r(0)); ws.on('unexpected-response', (q, s) => r(s.statusCode)); ws.on('error', () => {}) }); if (code) return { code }; ws.send(JSON.stringify(['hi', word, '', 0, null, 1, 'x'.repeat(36)])); await until(() => news.some(n => n[0] === 'hello')); if (land) ws.send(JSON.stringify(['menu', 0])); return { ws, news, word: news.find(n => n[0] === 'key')[1] } }
const leave = async o => { const n = world.here; o.ws.close(); await until(() => world.here === n - 1); await rest(50) }
// somebody who only looks in leaves nothing; who sets foot in the world does, and finds it again
const a = await come({ 'cf-connecting-ip': '1.1.1.1' }); await leave(a); assert.equal(saved.length, 0, 'nothing to keep'); assert.equal(worlds, 1, 'the last one out: the world is written down')
const b = await come({ 'cf-connecting-ip': '1.1.1.1' }, null, true); await rest(150); await leave(b); assert.equal(saved.length, 1); const d = await store.player(saved[0]); assert(d.browser && d.slots, 'with the word of their browser'); const c = await come({ 'cf-connecting-ip': '1.1.1.1' }, b.word); assert.equal(c.word, b.word, 'they are known'); await leave(c); assert.equal(saved.length, 2, 'and stay known, landed or not')
// fifteen from one address, for friends share one at school or on their phones, whatever else they say about it
const all = []; for (let i = 0; i < 15; i++) all.push(await come({ 'cf-connecting-ip': '2.2.2.2', 'x-forwarded-for': `9.9.9.${i}` })); assert.equal((await come({ 'cf-connecting-ip': '2.2.2.2', 'x-forwarded-for': '9.9.9.99' })).code, 503, 'a made-up address does not help'); for (const o of all) o.ws.close(); await until(() => world.here === 0)
// guests who never come back are forgotten, nobody else is
await store.addAccount('mine', { id: 'mine' }); await store.savePlayer('mine', { name: 'Mine' }); await store.mark('bad', { banned: true }); await store.savePlayer('bad', { name: 'Bad' }); await rest(5); await store.forgetGuests(new Date()); assert.equal(await store.player(saved[0]), null); assert(await store.player('mine') && await store.player('bad'))
// a save that is asked for while another one is on its way is not forgotten, and whoever closes waits for both
{ let began = 0, ended = 0; store.saveWorld = async () => { began++; await rest(200); ended++ }; const one = await come({ 'cf-connecting-ip': '3.3.3.3' }, null, true); await rest(100); world.save(); await rest(50); assert.equal(began, 1); await world.save(); assert.equal(began, 2); assert.equal(ended, 2, 'both are written when it says so'); one.ws.close(); await until(() => world.here === 0); await world.save(); assert.equal(began, ended) }
await world.close(); process.stdout.write('guests ok\n'); process.exit(0)
