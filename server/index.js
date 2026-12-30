// The shared world on the line. `node server/index.js` runs it alone, on Render; vite.config.js hangs it onto the dev server.
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { Binary, MongoClient } from 'mongodb'
import { WebSocketServer } from 'ws'
import { createRealm, prepare } from '../src/world/realm.js'
import { SPAWN } from '../src/world/spot.js'
import { createAccounts, limit, MINE } from './accounts.js'
import { createFarm } from './farm.js'
import { GREAT } from '../src/world/gifts.js'
import { createAdmin } from './admin.js'
import { createLease } from './lease.js'
import { createVisits } from './visits.js'

/** Ends a line. The reason goes ahead as news: Render hands on neither the code nor, for 20 seconds, the end itself. */
function part(ws, code, why) { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify([['bye', code]])); ws.close(code, why) }
const MOST = 40, EACH = 15, TALK = 90, VOICE = 50, COMING = 12e3, GUESTS = 60   // GUESTS: new ones from one address whose things we keep, a day; players at once, from one address, and messages a second from one of them; pieces of their voice, 25 a second when all is well; ms the first visitor waits until another machine has handed the world over
const digest = s => createHash('sha256').update(s).digest('hex'), log = (...a) => console.log('[realm]', ...a)
const clean = s => String(s ?? '').replace(/[^A-Za-z0-9_ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim()
/** Why nobody may be called that, or ''. */
const barred = n => n.length < 2 ? 'A name has 2 to 16 letters from A to Z, numbers or _' : MINE.test(n) ? 'That name belongs to the owner of this site' : /^(admin|server|gatekeeper)/i.test(n) ? 'That name is not free. Choose another' : ''
/** A name people may read: no tricks with odd letters, and nobody is Aayush but Aayush. */
export const nameOf = s => { const n = clean(s); return barred(n) ? `Guest${1000 + Math.floor(Math.random() * 9000)}` : n }
const named = d => d.name ? { ...d, low: d.name.toLowerCase() } : d   // low: to look names up by, see taken
const low = name => name.replace(/ /g, '').toLowerCase()   // as an ID is kept, see accounts.js

/** Keeps players and the world in Mongo, or in memory where there is no database. */
export async function openStore(uri) {
  if (!uri) {
    const all = new Map(), sessions = new Map(), visits = new Map(), letters = new Map(), put = (k, d) => all.set(k, { ...all.get(k), ...d, _id: k }), holder = async q => { const [[part, is]] = Object.entries(q); return [...all.values()].find(d => d.account?.[part] === is) || null }; let wiki = true, rules = {}
    log('no MONGODB_URI: nothing is kept')
    return {
      player: async k => all.get(k) || null, savePlayer: async (k, d) => { put(k, { ...d, seen: new Date() }) }, mark: async (k, d) => { put(k, d) }, marked: async () => [...all.values()].filter(d => d.role || d.op || d.banned), holder,
      addAccount: async (k, account) => !all.get(k)?.account && !(account.id && await holder({ id: account.id })) && !!put(k, { account }), linkGoogle: async (k, google) => !all.get(k).account.google && !await holder({ google }) && !!put(k, { account: { ...all.get(k).account, google } }),
      find: async t => [...all.values()].filter(d => d.name?.toLowerCase().includes(t.toLowerCase())).slice(0, 20).map(d => ({ key: d._id, name: d.name })), wiki: async () => wiki, setWiki: async on => { wiki = on }, rules: async () => rules, setRules: async d => { rules = d },
      session: async k => sessions.get(k) || null, addSession: async d => { sessions.set(d._id, d) }, endSession: async k => { sessions.delete(k) }, world: async () => null, saveWorld: async () => {},
      taken: async (name, but) => [...all.values()].some(d => d.account && d._id !== but && (d.account.id === low(name) || d.name?.toLowerCase() === name.toLowerCase())),
      addLetter: async d => { letters.set(d._id, d) }, letters: async () => [...letters.values()].reverse(), dropLetter: async id => { letters.delete(id) },
      saveVisit: async d => { visits.set(d._id, d) }, openVisits: async () => [...visits.values()].filter(d => !d.left),
      visitsOf: async player => [...visits.values()].filter(d => d.player === player),
      visits: async (before, most) => [...visits.values()].filter(d => !before || d.came < before).sort((a, b) => b.came - a.came).slice(0, most), forgetVisitors: async before => { for (const d of visits.values()) if (d.came < before) for (const k of ['ip', 'device', 'language']) delete d[k] },
      forgetGuests: async before => { for (const [k, d] of all) if (!d.account && !d.role && !d.op && !d.banned && d.seen < before) all.delete(k) },
    }
  }
  const db = (await new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect()).db(process.env.DB || 'portfolio'), players = db.collection('players'), worlds = db.collection('world'), sessions = db.collection('sessions'), settings = db.collection('settings'), visits = db.collection('visits'), letters = db.collection('letters')
  await visits.createIndex({ came: -1 })
  await visits.createIndex({ player: 1 })
  await sessions.createIndex({ seen: 1 }, { expireAfterSeconds: 90 * 86400 })
  for (const part of ['id', 'google', 'mail']) await players.createIndex({ [`account.${part}`]: 1 }, { unique: true, sparse: true })
  await players.createIndex({ low: 1 })
  await players.updateMany({ low: { $exists: false }, name: { $type: 'string' } }, [{ $set: { low: { $toLower: '$name' } } }])   // kept before there was such a field
  const once = change => change.then(r => r.matchedCount + r.upsertedCount > 0, e => { if (e.code === 11000) return false; throw e })
  return {
    /** All there is about somebody is one document: what they carry, and { account, role: 'admin' opens /admin, op, banned }. A guest has no account. */
    player: _id => players.findOne({ _id }),
    savePlayer: (_id, d) => players.updateOne({ _id }, { $set: { ...named(d), seen: new Date() } }, { upsert: true }),
    /** An operator, or somebody who may not come in: { op, banned }. */
    mark: (_id, d) => players.updateOne({ _id }, { $set: named(d) }, { upsert: true }),
    marked: () => players.find({ $or: [{ role: 'admin' }, { op: true }, { banned: true }] }, { projection: { name: 1, role: 1, op: 1, banned: 1 } }).sort({ name: 1 }).limit(500).toArray(),
    holder: q => { const [[part, is]] = Object.entries(q); return players.findOne({ [`account.${part}`]: is }) },
    addAccount: (_id, account) => once(players.updateOne({ _id, account: { $exists: false } }, { $set: { account: { ...account, made: new Date() } } }, { upsert: true })),
    linkGoogle: (_id, google) => once(players.updateOne({ _id, account: { $exists: true }, 'account.google': { $exists: false } }, { $set: { 'account.google': google } })),
    /** Whether an account other than `but` goes by that name. */
    taken: async (name, but) => !!await players.findOne({ _id: { $ne: but }, account: { $exists: true }, $or: [{ 'account.id': low(name) }, { low: name.toLowerCase() }] }, { projection: { _id: 1 } }),
    /** What visitors wrote to Aayush. shortcut: the page shows the latest 200, give it pages when there are more. */
    addLetter: d => letters.insertOne(d),
    letters: () => letters.find().sort({ came: -1 }).limit(200).toArray(),
    dropLetter: _id => letters.deleteOne({ _id }),
    /** See visits.js. */
    saveVisit: d => visits.replaceOne({ _id: d._id }, d, { upsert: true }),
    openVisits: () => visits.find({ left: null }).toArray(),
    visitsOf: player => visits.find({ player }).sort({ came: -1 }).limit(100).toArray(),
    visits: (before, most) => visits.find(before ? { came: { $lt: before } } : {}).sort({ came: -1 }).limit(most).toArray(),
    forgetVisitors: before => visits.updateMany({ came: { $lt: before }, ip: { $exists: true } }, { $unset: { ip: 1, device: 1, language: 1 } }),
    /** Guests who have not been here for long. Nobody with an account, and nobody we sent out. */
    forgetGuests: before => players.deleteMany({ seen: { $lt: before }, account: { $exists: false }, role: { $exists: false }, op: { $ne: true }, banned: { $ne: true } }),
    /** Whoever was ever here and is called something like it, the latest first. */
    find: async text => (await players.find({ name: { $regex: text.replace(/[^\w ]/g, ''), $options: 'i' } }, { projection: { name: 1, seen: 1 } }).sort({ seen: -1 }).limit(20).toArray()).map(d => ({ key: d._id, name: d.name, seen: d.seen })),
    wiki: async () => (await settings.findOne({ _id: 'sounds' }))?.wiki ?? true,
    setWiki: wiki => settings.updateOne({ _id: 'sounds' }, { $set: { wiki } }, { upsert: true }),
    /** What the admin page has set, see realm.js. */
    rules: async () => (await settings.findOne({ _id: 'rules' }))?.is,
    setRules: is => settings.updateOne({ _id: 'rules' }, { $set: { is } }, { upsert: true }),
    session: _id => sessions.findOneAndUpdate({ _id }, { $set: { seen: new Date() } }),
    addSession: d => sessions.insertOne({ ...d, seen: new Date() }),
    endSession: _id => sessions.deleteOne({ _id }),
    /** 'island' is the world as it was when it had one island and was made anew twice a day: read once, never written again, so an older machine cannot spoil this one. */
    async world() { const d = await worlds.findOne({ _id: 'world' }) || await worlds.findOne({ _id: 'island' }); return d && { ...d, cells: new Uint32Array(d.cells.buffer.buffer.slice(d.cells.buffer.byteOffset, d.cells.buffer.byteOffset + d.cells.length())) } },
    saveWorld: d => worlds.replaceOne({ _id: 'world' }, { ...d, cells: new Binary(Buffer.from(d.cells.buffer, d.cells.byteOffset, d.cells.byteLength)) }, { upsert: true }),
  }
}

/** Hangs the world onto an http server, at /realm. origins: which pages may come in; nothing: only pages of the same host. */
export async function attach(http, { uri = process.env.MONGODB_URI, client = process.env.GOOGLE_CLIENT_ID || '', store: given = null, lease = null, grace, origins = (process.env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean) } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8192, perMessageDeflate: { threshold: 512, zlibDeflateOptions: { level: 3 } } }), from = new Map(), present = new Map(), leaving = new Map(), posted = new Map()   // posted: address -> when they wrote to Aayush today; present: key -> { p, ws }; leaving: key -> what is theirs, until it is written down
  let store = null, realm = null, accounts = null, visits = null
  const keyOf = p => [...present].find(([, v]) => v.p === p)?.[0]
  const newcomers = limit(GUESTS, 864e5)
  /** What is written down about somebody who is here, or null: a guest who has never set foot in the world leaves nothing behind, or a program could fill the database. */
  const kept = is => is.keep || (is.keep = is.p.came && newcomers(is.ws.from.ip)) ? { ...realm.profile(is.p), ...is.browser && { browser: is.browser } } : null
  /** Takes somebody out of the world, at once, and writes down what is theirs. name: what they are called from now on. over: they are not coming back in a moment. */
  function release(key, name, over) {
    const is = present.get(key), own = kept(is), last = own && { ...own, ...name && { name } }
    realm.leave(is.p); present.delete(key); visits.gone(key, over)
    if (!present.size) save()   // the last one out: from now on nobody saves the world
    if (!last) return Promise.resolve()
    leaving.set(key, last)
    return store.savePlayer(key, last).finally(() => { if (leaving.get(key) === last) leaving.delete(key) })
  }
  const lost = e => console.error('[realm] not kept:', e.message)
  /** Sends somebody out. code: 4013 they may come back, 4014 they may not. */
  function kick(key, code) { const is = present.get(key); if (is) { release(key, '', true).catch(lost); part(is.ws, code, 'sent out') } }
  const staff = { kick: p => { if (!present.get(keyOf(p)).owner) kick(keyOf(p), 4013) }, ban(p) { const key = keyOf(p); if (present.get(key).owner) return; store.mark(key, { op: false, banned: true }).catch(lost); kick(key, 4014) } }
  /** The world wakes up with the first visitor. */
  let waking = null
  const wake = () => waking ??= (async () => {
    for (const until = Date.now() + COMING; !await ours(true);) { if (lease.spare || Date.now() > until) throw new Error('the other machine has the world'); await new Promise(r => setTimeout(r, 400)) }
    store ??= given || await openStore(uri)
    accounts = createAccounts(store)
    visits = createVisits({ store, grace, tell: text => { for (const { p } of present.values()) p.tell('line', text, 1) } })
    await visits.wake()
    const farm = createFarm({ store, here: key => present.get(key)?.p, async ban(key) { await store.mark(key, { op: false, banned: true }); kick(key, 4014) } })
    const on = { came(p) { const key = keyOf(p), is = present.get(key); if (is) visits.came(key, p.name, is.account, is.ws.from) }, died: p => visits.died(keyOf(p)), given(from, p, much) { if (much >= GREAT) save(); return farm(from, p, much) } }   // a power has a new owner: written down at once for both, or a crash would leave each of them one
    realm = createRealm({ on, staff, memory: await store.world(), rules: await store.rules() })
    globalThis.gc?.()   // building the island leaves 50 MB behind, and a free machine has 512
    log('awake')
  })().catch(e => { waking = null; throw e })
  /** Whether we may run the world. The main machine does so even when Redis is away; the spare one never without its word. */
  let mine = !lease
  const ours = async call => { if (!lease || mine) return true; const is = await lease.take(call); return mine = is === 'ours' || is === 'unknown' && !lease.spare }
  /** We stop running the world: everybody goes to where it is now. keep: we still have the right to write it down. */
  async function yieldIt(keep) {
    if (keep) await save()
    visits?.stop(); present.clear(); realm = null; waking = null; mine = false
    for (const ws of wss.clients) part(ws, 1012, 'moved')
    if (keep) await lease.give()
    log(keep ? 'handed over' : 'taken over by the other machine')
  }
  let empty = 0, asking = false
  const watch = lease && setInterval(async () => {
    if (asking || lease.spare && !mine) return
    asking = true
    try {
      if (!mine) { if (await ours()) log('the world is ours') ; return }
      const is = await lease.take()
      empty = present.size ? 0 : empty + 1
      if (is === 'theirs') await yieldIt(false); else if (is === 'wanted' || lease.spare && empty > 6) await yieldIt(true)
    } finally { asking = false }
  }, lease.hold / 4)

  /** Where they are. Render stands behind Cloudflare, which writes the first of these itself; the second one anybody can make up, so it only counts where there is no Cloudflare. */
  const addressOf = req => String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim()
  /** The word a browser keeps after logging in. */
  async function begin(player) {
    const word = randomBytes(32).toString('base64url')
    await store.addSession({ _id: digest(word), player })
    return word
  }
  const sessionOf = word => store.session(digest(word)), runs = async player => !!player && (await store.player(player))?.role === 'admin'
  const owns = async word => typeof word === 'string' && /^[\w-]{43}$/.test(word) && await runs((await sessionOf(word))?.player)
  const door = createAdmin({ owns, leave: word => store.endSession(digest(word)), client, async enter({ id, password: pass, token }, nonce, ip) { const is = nonce ? await accounts.google(token, client, nonce, ip) : await accounts.enter('in', id, pass, ip); return is.error ? is : await runs(is.player) ? { word: await begin(is.player) } : { error: 'This account does not run the site' } }, origins, wake: () => wake(), store: () => store, realm: () => realm, present, kick })
  http.on('upgrade', (req, socket, head) => {
    socket.on('error', () => {})   // whoever hangs up hard must not take the server down with them
    if (!/^\/realm(\?|$)/.test(req.url)) return
    const no = code => { socket.write(`HTTP/1.1 ${code}\r\nConnection: close\r\n\r\n`); socket.destroy() }
    let host; try { host = new URL(req.headers.origin).host } catch { return no('403 Forbidden') }
    if (origins.length ? !origins.includes(req.headers.origin) : host !== req.headers.host) return no('403 Forbidden')
    const ip = addressOf(req)
    if (wss.clients.size >= MOST || (from.get(ip) || 0) >= EACH) return no('503 Service Unavailable')
    wss.handleUpgrade(req, socket, head, ws => {
      from.set(ip, (from.get(ip) || 0) + 1)
      ws.once('close', () => { const n = from.get(ip) - 1; if (n) from.set(ip, n); else from.delete(ip) })
      ws.from = { ip, device: String(req.headers['user-agent'] || '').slice(0, 300), language: String(req.headers['accept-language'] || '').slice(0, 60) }
      serve(ws, ip)
    })
  })

  function serve(ws, ip) {
    const nonce = randomBytes(16).toString('base64url')
    let entering = false, session = null   // the print of their word, once logged in
    /** Logs in, makes an account or logs out. After it the page comes in anew, as who it is then. */
    async function account([, kind, a, b]) {
      if (kind === 'end') { if (typeof a === 'string' && /^[\w-]{43}$/.test(a)) try { await store.endSession(digest(a)); p.tell('ended', a) } catch {} return }   // they logged out while we were away: whoever has the word may end it
      if (entering) return
      entering = true
      try {
        const again = word => { ws.send(JSON.stringify([['key', word]])); part(ws, 4011, 'as somebody else') }
        if (kind === 'out') { if (session) { await store.endSession(session); if (present.get(key)?.p === p) await release(key, '', true); again('') } return }   // their page still knows which guest they were
        if (session && kind === 'link') { const { error } = await accounts.link(key, a, client, nonce, ip); return error ? p.tell('account', error) : p.tell('linked') }
        if (session || !['in', 'new', 'google'].includes(kind)) return
        const is = kind === 'google' ? await accounts.google(a, client, nonce, ip, key) : await accounts.enter(kind, a, b, ip, key)
        if (ws.readyState !== ws.OPEN || present.get(key)?.p !== p) return
        if (is.error) return p.tell('account', is.error)
        if (is.player === key) present.get(key).keep = true   // an account of their own: theirs from now on, wherever they stand
        await release(key, is.name && nameOf(is.name), is.player !== key)   // with a new account it is the same player as before, only that it can be opened from everywhere now
        again(await begin(is.player))
      } catch (e) { console.error('[realm]', e.message); if (present.get(key)?.p === p) p.tell('account', 'That did not work. Try again'); else part(ws, 4003, 'not now') } finally { entering = false }
    }
    /** They choose what they are called. The page hears the name, or why not. */
    async function rename(text) {
      if (present.get(key)?.owner) return
      const n = clean(text), taken = async () => [...present].some(([k, o]) => k !== key && o.p.name.toLowerCase() === n.toLowerCase()) ? 'Somebody here has that name right now. Choose another' : await store.taken(n, key) ? 'That name belongs to an account. If it is yours, log in under Account' : ''
      const why = p.once('name', 0.5) ? barred(n) || await taken().catch(() => 'That did not work. Try again') : 'Not so fast'
      if (!realm || present.get(key)?.p !== p) return
      if (why) return p.tell('unnamed', why)
      p.name = n; p.tell('named', n); visits.named(key, n)
    }
    /** A message to Aayush: kept for the admin page. The page hears '' or why not. */
    async function letter([, text, contact]) {
      const tidy = (s, most) => typeof s === 'string' ? s.replace(/[^\P{C}\n]/gu, '').trim().slice(0, most) : '', is = { text: tidy(text, 1000), contact: tidy(contact, 100) }, now = Date.now()
      if (!is.text) return p.tell('letter', 'There is nothing in it yet')
      for (const [who, times] of posted) { const left = times.filter(t => now - t < 864e5); if (left.length) posted.set(who, left); else posted.delete(who) }
      const mine = posted.get(ip) || [], all = [...posted.values()].reduce((n, l) => n + l.length, 0)
      if (now - (mine.at(-1) || 0) < 20e3) return p.tell('letter', 'Not so fast. Wait a moment')
      if (mine.length >= 5 || all >= 200) return p.tell('letter', 'That is enough for today. Please send a mail')
      posted.set(ip, [...mine, now])
      try { await store.addLetter({ _id: randomUUID(), name: p.name, ...is, came: new Date() }); p.tell('letter', '') } catch (e) { console.error('[realm] letter not kept:', e.message); posted.set(ip, mine); p.tell('letter', 'That did not work. Try again') }
    }
    let p = null, key = null, tokens = TALK, breath = VOICE, at = Date.now(), greeted = false
    ws.alive = true
    ws.on('pong', () => { ws.alive = true })
    ws.on('error', () => {})
    const late = setTimeout(() => { if (!greeted) part(ws, 4001, 'no greeting') }, 10000)
    ws.on('message', async (data, binary) => {
      const now = Date.now()
      tokens = Math.min(TALK, tokens + (now - at) / 1000 * TALK); breath = Math.min(VOICE, breath + (now - at) / 1000 * VOICE); at = now
      if (!binary && data.subarray(0, 7).toString() === '["said"') { if (--breath < 0) return; tokens++ }   // a voice that comes too fast loses pieces: after a stall much of it comes at once, and nobody is sent out for that
      if (--tokens < 0) return part(ws, 4008, 'too much')
      if (binary) return part(ws, 4002, 'odd')
      let wish; try { wish = JSON.parse(data) } catch { return part(ws, 4002, 'odd') }
      if (p) { if (!realm) return; if (Array.isArray(wish) && wish[0] === 'ping') return ws.send('[["pong"]]'); try { if (Array.isArray(wish) && wish[0] === 'account') account(wish); else if (Array.isArray(wish) && wish[0] === 'name') rename(wish[1]); else if (Array.isArray(wish) && wish[0] === 'letter') letter(wish); else realm.hear(p, wish) } catch (e) { console.error('[realm]', e); part(ws, 4002, 'odd') } return }
      if (greeted || !Array.isArray(wish) || wish[0] !== 'hi') return part(ws, 4002, 'odd')
      greeted = true
      if (!realm && !lease?.spare) ws.send('[["wait"]]')   // the world is on its way: the page shall not give up
      try { await wake() } catch (e) { log('not now:', e.message); return part(ws, 4012, 'not here') }
      try {
        // who they are: a long random word only their browser knows. We keep only its print, so a stolen database opens no bag
        const given = typeof wish[1] === 'string' && /^[\w-]{43}$/.test(wish[1]) ? wish[1] : null
        const on = given && await sessionOf(given)   // logged in: the word stands for the account
        let known = given && await store.player(on ? on.player : digest(given))
        const stale = !on && known?.account   // a guest who has an account by now: only logging in opens it
        if (stale) known = null
        const late = given && !stale && leaving.get(on ? on.player : digest(given))   // back before it was written down: what was read is older
        if (late) known = { ...known, ...late }
        const word = on || known || !stale && present.has(given && digest(given)) ? given : randomBytes(32).toString('base64url')
        key = on ? on.player : digest(word)
        const stored = !!known, { role, op, banned, account = {} } = known || {}, owner = !!on && role === 'admin', linked = !!(account.google || account.mail)
        if (banned && !owner) return part(ws, 4014, 'banned')
        if (on) session = on._id
        if (!on && await store.taken(nameOf(wish[2] || known?.name), key)) wish[2] = '?'   // a guest under the name of an account: they are asked for another one
        if (!realm) return part(ws, 4012, 'not here')
        visits.back(key)
        const old = present.get(key), second = old?.ws.readyState === ws.OPEN && (!Number.isInteger(wish[4]) || wish[4] === 4009 || wish[4] === 4011)   // not when only their line broke and we have not noticed yet
        if (old) { kept(old); known = realm.profile(old.p); realm.leave(old.p); present.delete(key); part(old.ws, 4009, 'elsewhere') }   // the same person in a second window: the first one closes
        if (ws.readyState !== ws.OPEN) { if (old?.keep) await store.savePlayer(key, realm.profile(old.p)); return }
        ws.send(JSON.stringify([['key', word, { as: on ? account.id || 'google' : '', google: client, nonce, linked }]]))
        p = realm.join(known, news => { if (ws.readyState === ws.OPEN && !(news[0][0] === 'said' && ws.bufferedAmount > 2e4)) { if (ws.bufferedAmount > 4e6) part(ws, 4010, 'too slow'); else ws.send(JSON.stringify(news)) } }, owner ? known.name : nameOf(on ? known?.name : wish[2] || known?.name), wish[3] === 1 && !known?.pos ? SPAWN : null, !!op || owner, key, owner)
        if (wish[5] === 1 && known?.trip) realm.resume(p, known.trip)
        if (second) p.tell('line', 'You were still playing on another device. It has been disconnected', 1)
        const browser = typeof wish[6] === 'string' && /^[\w-]{36}$/.test(wish[6]) ? digest(wish[6]) : ''   // tells second accounts in one browser, see farm.js
        present.set(key, { p, ws, account: !!on, owner, browser, keep: !!on || stored || !!old?.keep, came: Date.now() })
        log(`${p.name} came${Number.isInteger(wish[4]) ? ` back, the line was cut: ${wish[4]}` : ''}, ${realm.players.length} here`)
      } catch (e) { console.error('[realm]', e.message); part(ws, 4003, 'not now') }
    })
    ws.on('close', () => {
      clearTimeout(late)
      if (!p || present.get(key)?.p !== p) return
      release(key).catch(lost)
      log(`${p.name} left, ${realm.players.length} here`)
    })
  }

  let last = performance.now(), n = 0, saving = null, again = false
  const beat = setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000
    last = now
    if (!realm) return
    for (const [key, { p }] of present) visits.spend(key, p, dt)
    try { realm.update(dt); if (++n % 2) realm.post() } catch (e) { console.error('[realm]', e) }
  }, 50)
  /** Everything that must outlive us. Asked again while it is busy, it goes once more, for much may have changed since it began; whoever waits for it waits for that as well. */
  function save() {
    again = true
    return saving ??= (async () => {
      while (again && realm) { again = false; try { await store.saveWorld(realm.keep()); await Promise.all([...present].map(([key, is]) => { const d = kept(is); return d && store.savePlayer(key, d) })); await visits.save() } catch (e) { console.error('[realm] not kept:', e.message) } }
    })().finally(() => { saving = null })
  }
  const saver = setInterval(() => { if (present.size) save() }, 45000), pulse = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue } ws.alive = false; ws.ping() } }, 30000)
  return { save, wake, admin: (req, res) => door(req, res, addressOf(req)), get here() { return realm?.players.length ?? 0 }, get runs() { return mine }, async close() { clearInterval(beat); clearInterval(saver); clearInterval(pulse); clearInterval(watch); await save(); visits?.stop(); for (const ws of wss.clients) part(ws, 1012, 'back soon'); if (lease && mine) await lease.give() } }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let world
  const http = createServer((req, res) => { if (req.url === '/realm/admin' && world) return world.admin(req, res); res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }).end(JSON.stringify({ here: world?.here ?? 0, runs: world?.runs ?? false, memory: Math.round(process.memoryUsage().rss / 1e6), version: process.env.VERSION || process.env.RENDER_GIT_COMMIT?.slice(0, 7) })) })
  // SPARE=1: we only step in while the main machine is away
  const url = process.env.REDIS_URL, spare = process.env.SPARE === '1'
  if (spare && !url) throw new Error('A spare machine needs REDIS_URL')
  prepare()   // before anybody can come: it takes seconds, and the first visitor would wait for it
  world = await attach(http, { lease: url ? await createLease(url, { spare }) : null })
  http.listen(process.env.PORT || 5230, process.env.HOST, () => log(`listens on ${http.address().port}`))
  // Render puts a free machine to sleep after 15 minutes without a request; the spare one may sleep
  const own = process.env.RENDER_EXTERNAL_URL
  if (own && !spare) setInterval(() => fetch(own).then(r => r.text()).catch(() => {}), 10 * 60e3)
  for (const s of ['SIGTERM', 'SIGINT']) process.once(s, async () => { await world.close(); process.exit(0) })
}
