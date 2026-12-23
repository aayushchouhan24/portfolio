// The shared world on the line. `node server/index.js` runs it alone (AWS, and Render as the spare); vite.config.js hangs it onto the dev server.
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { Binary, MongoClient } from 'mongodb'
import { WebSocketServer } from 'ws'
import { createRealm } from '../src/world/realm.js'
import { SPAWN } from '../src/world/spot.js'
import { createAccounts, MINE } from './accounts.js'
import { createAdmin } from './admin.js'
import { createLease } from './lease.js'

/** Ends a line. The reason goes ahead as news: Render hands on neither the code nor, for 20 seconds, the end itself. */
function part(ws, code, why) { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify([['bye', code]])); ws.close(code, why) }
const MOST = 40, EACH = 6, TALK = 90   // players at once, from one address, and messages a second from one of them
const digest = s => createHash('sha256').update(s).digest('hex'), log = (...a) => console.log('[realm]', ...a)
/** A name people may read: no tricks with odd letters, and nobody is Aayush but Aayush. */
export const nameOf = s => { const n = String(s ?? '').replace(/[^A-Za-z0-9_ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); return n.length < 2 || MINE.test(n) || /^(admin|server|gatekeeper)/i.test(n) ? `Guest${1000 + Math.floor(Math.random() * 9000)}` : n }

/** Keeps players and the world in Mongo, or in memory where there is no database. */
export async function openStore(uri) {
  if (!uri) { const all = new Map(), accounts = new Map(), sessions = new Map(), roles = new Map(); let wiki = true, rules = {}; log('no MONGODB_URI: nothing is kept'); return { role: async k => roles.get(k), roles: async () => [...roles.values()], setRole: async (k, d) => { if (d.admin || d.op || d.banned) roles.set(k, { _id: k, ...d }); else roles.delete(k) }, find: async t => [...all].filter(([, d]) => d.name?.toLowerCase().includes(t.toLowerCase())).slice(0, 20).map(([key, d]) => ({ key, name: d.name })), wiki: async () => wiki, setWiki: async on => { wiki = on }, rules: async () => rules, setRules: async d => { rules = d }, holder: async google => [...accounts.values()].find(d => d.google === google), linked: async player => [...accounts.values()].find(d => d.player === player && (d.google || d._id.startsWith('google:'))), account: async id => accounts.get(id) || null, addAccount: async d => !accounts.has(d._id) && !!accounts.set(d._id, d), session: async k => sessions.get(k) || null, addSession: async d => { sessions.set(d._id, d) }, endSession: async k => { sessions.delete(k) }, forget: async k => { all.delete(k) }, player: async k => all.get(k) || null, savePlayer: async (k, d) => { all.set(k, d) }, world: async () => null, saveWorld: async () => {} } }
  const db = (await new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect()).db(process.env.DB || 'portfolio'), players = db.collection('players'), worlds = db.collection('world'), accounts = db.collection('accounts'), sessions = db.collection('sessions'), roles = db.collection('roles'), settings = db.collection('settings')
  await sessions.createIndex({ seen: 1 }, { expireAfterSeconds: 90 * 86400 })
  return {
    /** Who may do more than others, and who may not come in: { admin, op, banned, name }. An admin opens /admin; tools/admin.mjs makes one. */
    role: _id => roles.findOne({ _id }),
    roles: () => roles.find().sort({ name: 1 }).limit(500).toArray(),
    setRole: (_id, d) => d.admin || d.op || d.banned ? roles.replaceOne({ _id }, d, { upsert: true }) : roles.deleteOne({ _id }),
    /** Whoever was ever here and is called something like it, the latest first. */
    find: async text => (await players.find({ name: { $regex: text.replace(/[^\w ]/g, ''), $options: 'i' } }, { projection: { name: 1, seen: 1 } }).sort({ seen: -1 }).limit(20).toArray()).map(d => ({ key: d._id, name: d.name, seen: d.seen })),
    wiki: async () => (await settings.findOne({ _id: 'sounds' }))?.wiki ?? true,
    setWiki: wiki => settings.updateOne({ _id: 'sounds' }, { $set: { wiki } }, { upsert: true }),
    /** What the admin page has set, see realm.js. */
    rules: async () => (await settings.findOne({ _id: 'rules' }))?.is,
    setRules: is => settings.updateOne({ _id: 'rules' }, { $set: { is } }, { upsert: true }),
    /** The account a Google address was given by hand: google is the print of that address. */
    holder: google => accounts.findOne({ google }),
    linked: player => accounts.findOne({ player, $or: [{ _id: /^google:/ }, { google: { $exists: true } }] }),
    account: _id => accounts.findOne({ _id }),
    addAccount: d => accounts.insertOne({ ...d, made: new Date() }).then(() => true, e => { if (e.code === 11000) return false; throw e }),
    session: _id => sessions.findOneAndUpdate({ _id }, { $set: { seen: new Date() } }),
    addSession: d => sessions.insertOne({ ...d, seen: new Date() }),
    endSession: _id => sessions.deleteOne({ _id }),
    forget: _id => players.deleteOne({ _id }),
    player: k => players.findOne({ _id: k }),
    savePlayer: (k, d) => players.replaceOne({ _id: k }, { ...d, seen: new Date() }, { upsert: true }),
    async world() { const d = await worlds.findOne({ _id: 'island' }); return d && { ...d, cells: new Uint32Array(d.cells.buffer.buffer.slice(d.cells.buffer.byteOffset, d.cells.buffer.byteOffset + d.cells.length())) } },
    saveWorld: d => worlds.replaceOne({ _id: 'island' }, { ...d, cells: new Binary(Buffer.from(d.cells.buffer, d.cells.byteOffset, d.cells.byteLength)) }, { upsert: true }),
  }
}

/** Hangs the world onto an http server, at /realm. origins: which pages may come in; nothing: only pages of the same host. */
export async function attach(http, { uri = process.env.MONGODB_URI, client = process.env.GOOGLE_CLIENT_ID || '', store: given = null, lease = null, origins = (process.env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean) } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8192, perMessageDeflate: { threshold: 512, zlibDeflateOptions: { level: 3 } } }), from = new Map(), present = new Map()   // present: key -> { p, ws }
  let store = null, realm = null, accounts = null
  const keyOf = p => [...present].find(([, v]) => v.p === p)?.[0]
  /** Sends somebody out. Their things are written down as the line closes. code: 4013 they may come back, 4014 they may not. */
  function kick(key, code) {
    const is = present.get(key)
    if (!is) return
    const kept = realm.profile(is.p)
    realm.leave(is.p); present.delete(key)   // at once: a page that does not listen would stay for a while
    part(is.ws, code, 'sent out')
    store.savePlayer(key, kept).catch(e => console.error('[realm] not kept:', e.message))
  }
  const staff = { kick: p => { if (!present.get(keyOf(p)).owner) kick(keyOf(p), 4013) }, ban(p) { const key = keyOf(p); if (present.get(key).owner) return; store.setRole(key, { op: false, banned: true, name: p.name }).catch(e => console.error('[realm] ban not kept:', e.message)); kick(key, 4014) } }
  /** The world wakes up with the first visitor. */
  let waking = null
  const wake = () => waking ??= (async () => {
    if (!await ours()) throw new Error('the other machine has the world')
    store ??= given || await openStore(uri)
    accounts = createAccounts(store)
    realm = createRealm({ staff, memory: await store.world(), rules: await store.rules() })
    log('awake')
  })().catch(e => { waking = null; throw e })
  /** Whether we may run the world. The main machine does so even when Redis is away; the spare one never without its word. */
  let mine = !lease
  const ours = async () => { if (!lease || mine) return true; const is = await lease.take(); return mine = is === 'ours' || is === 'unknown' && !lease.spare }
  /** We stop running the world: everybody goes to where it is now. keep: we still have the right to write it down. */
  async function yieldIt(keep) {
    if (keep) { while (saving) await new Promise(r => setTimeout(r, 20)); await save() }
    present.clear(); realm = null; waking = null; mine = false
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

  const addressOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim()
  /** The word a browser keeps after logging in. */
  async function begin(is) {
    const word = randomBytes(32).toString('base64url')
    await store.addSession({ _id: digest(word), account: is.id, player: is.player })
    return word
  }
  const sessionOf = word => store.session(digest(word)), runs = async player => (await store.role(player))?.admin === true
  const owns = async word => typeof word === 'string' && /^[\w-]{43}$/.test(word) && await runs((await sessionOf(word))?.player)
  const door = createAdmin({ owns, leave: word => store.endSession(digest(word)), client, async enter({ id, password: pass, token }, nonce, ip) { const is = nonce ? await accounts.google(token, client, nonce, ip, true) : await accounts.enter('in', id, pass, ip); return is.error ? is : await runs(is.player) ? { word: await begin(is) } : { error: 'This account does not run the site' } }, origins, wake: () => wake(), store: () => store, realm: () => realm, present, kick })
  http.on('upgrade', (req, socket, head) => {
    if (!/^\/realm(\?|$)/.test(req.url)) return
    const no = code => { socket.write(`HTTP/1.1 ${code}\r\nConnection: close\r\n\r\n`); socket.destroy() }
    let host; try { host = new URL(req.headers.origin).host } catch { return no('403 Forbidden') }
    if (origins.length ? !origins.includes(req.headers.origin) : host !== req.headers.host) return no('403 Forbidden')
    const ip = addressOf(req)
    if (wss.clients.size >= MOST || (from.get(ip) || 0) >= EACH) return no('503 Service Unavailable')
    wss.handleUpgrade(req, socket, head, ws => {
      from.set(ip, (from.get(ip) || 0) + 1)
      ws.once('close', () => { const n = from.get(ip) - 1; if (n) from.set(ip, n); else from.delete(ip) })
      serve(ws, ip)
    })
  })

  function serve(ws, ip) {
    const nonce = randomBytes(16).toString('base64url')
    let entering = false, session = null
    /** Logs in, makes an account or logs out. After it the page comes in anew, as who it is then. */
    async function account([, kind, a, b]) {
      if (entering) return
      entering = true
      try {
        const again = async word => { p.tell('key', word); realm.post(); part(ws, 4011, 'as somebody else') }
        if (kind === 'out') { if (session) { await store.endSession(session.word); await again('') } return }
        if (session && kind === 'link') { const { error } = await accounts.link(session.account, key, a, client, nonce, ip); return error ? p.tell('account', error) : p.tell('linked') }
        if (session || !['in', 'new', 'google'].includes(kind)) return
        const is = kind === 'google' ? await accounts.google(a, client, nonce, ip) : await accounts.enter(kind, a, b, ip)
        if (ws.readyState !== ws.OPEN || present.get(key)?.p !== p) return
        if (is.error) return p.tell('account', is.error)
        if (is.fresh) {   // what they carried so far is theirs from now on
          const all = { ...realm.profile(p), name: nameOf(is.name) }
          realm.leave(p); present.delete(key)
          await store.savePlayer(is.player, all); await store.forget(key)
          const role = await store.role(key); if (role) { await store.setRole(is.player, { op: role.op, banned: role.banned, name: all.name }); await store.setRole(key, {}) }
        }
        const word = await begin(is)
        ws.send(JSON.stringify([['key', word]])); part(ws, 4011, 'as somebody else')
      } catch (e) { console.error('[realm]', e.message); if (present.get(key)?.p === p) p.tell('account', 'That did not work. Try again'); else part(ws, 4003, 'not now') } finally { entering = false }
    }
    let p = null, key = null, tokens = TALK, at = Date.now(), greeted = false
    ws.alive = true
    ws.on('pong', () => { ws.alive = true })
    ws.on('error', () => {})
    const late = setTimeout(() => { if (!greeted) part(ws, 4001, 'no greeting') }, 10000)
    ws.on('message', async (data, binary) => {
      const now = Date.now()
      tokens = Math.min(TALK, tokens + (now - at) / 1000 * TALK); at = now
      if (--tokens < 0) return part(ws, 4008, 'too much')
      if (binary) return part(ws, 4002, 'odd')
      let wish; try { wish = JSON.parse(data) } catch { return part(ws, 4002, 'odd') }
      if (p) { if (!realm) return; if (Array.isArray(wish) && wish[0] === 'ping') return ws.send('[["pong"]]'); try { if (Array.isArray(wish) && wish[0] === 'account') account(wish); else if (Array.isArray(wish) && wish[0] === 'name') { if (!present.get(key)?.owner && p.once('name', 2)) { p.name = nameOf(wish[1]); p.tell('named', p.name) } } else realm.hear(p, wish) } catch (e) { console.error('[realm]', e); part(ws, 4002, 'odd') } return }
      if (greeted || !Array.isArray(wish) || wish[0] !== 'hi') return part(ws, 4002, 'odd')
      greeted = true
      try { await wake() } catch (e) { log('not now:', e.message); return part(ws, 4012, 'not here') }
      try {
        // who they are: a long random word only their browser knows. We keep only its print, so a stolen database opens no bag
        const given = typeof wish[1] === 'string' && /^[\w-]{43}$/.test(wish[1]) ? wish[1] : null
        const on = given && await sessionOf(given)   // logged in: the word stands for the account
        let known = given && await store.player(on ? on.player : digest(given))
        const word = on || known || present.has(given && digest(given)) ? given : randomBytes(32).toString('base64url')
        key = on ? on.player : digest(word)
        const role = await store.role(key), owner = !!on && role?.admin === true, linked = !!on && !!await store.linked(key)
        if (role?.banned && !owner) return part(ws, 4014, 'banned')
        if (on) session = { word: on._id, account: on.account }
        const old = present.get(key)
        if (old) { known = realm.profile(old.p); realm.leave(old.p); present.delete(key); part(old.ws, 4009, 'elsewhere') }   // the same person in a second window: the first one closes
        if (ws.readyState !== ws.OPEN) { if (known) await store.savePlayer(key, known); return }
        ws.send(JSON.stringify([['key', word, { as: on ? on.account.replace(/:.*/, '') : '', google: client, nonce, linked }]]))
        p = realm.join(known, news => { if (ws.readyState === ws.OPEN) { if (ws.bufferedAmount > 4e6) part(ws, 4010, 'too slow'); else ws.send(JSON.stringify(news)) } }, owner ? role.name : nameOf(on ? known?.name : wish[2] || known?.name), wish[3] === 1 && !known?.pos ? SPAWN : null)
        present.set(key, { p, ws, account: !!on, owner, came: Date.now() })
        if (role?.op || owner) realm.role(p, true)
        log(`${p.name} came${Number.isInteger(wish[4]) ? ` back, the line was cut: ${wish[4]}` : ''}, ${realm.players.length} here`)
      } catch (e) { console.error('[realm]', e.message); part(ws, 4003, 'not now') }
    })
    ws.on('close', () => {
      clearTimeout(late)
      if (!p || present.get(key)?.p !== p) return
      const kept = realm.profile(p)
      realm.leave(p); present.delete(key)
      store.savePlayer(key, kept).catch(e => console.error('[realm] not kept:', e.message))
      log(`${p.name} left, ${realm.players.length} here`)
    })
  }

  let last = performance.now(), n = 0, saving = false
  const beat = setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000
    last = now
    if (!realm) return
    try { realm.update(dt); if (++n % 2) realm.post() } catch (e) { console.error('[realm]', e) }
  }, 50)
  /** Everything that must outlive us. */
  async function save() {
    if (!realm || saving) return
    saving = true
    try { await store.saveWorld(realm.keep()); await Promise.all([...present].map(([key, { p }]) => store.savePlayer(key, realm.profile(p)))) } catch (e) { console.error('[realm] not kept:', e.message) } finally { saving = false }
  }
  const saver = setInterval(() => { if (present.size) save() }, 45000), pulse = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue } ws.alive = false; ws.ping() } }, 30000)
  return { save, wake, admin: (req, res) => door(req, res, addressOf(req)), get here() { return realm?.players.length ?? 0 }, get runs() { return mine }, async close() { clearInterval(beat); clearInterval(saver); clearInterval(pulse); clearInterval(watch); await save(); for (const ws of wss.clients) part(ws, 1012, 'back soon'); if (lease?.spare && mine) await lease.give() } }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let world
  const http = createServer((req, res) => { if (req.url === '/realm/admin' && world) return world.admin(req, res); res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }).end(JSON.stringify({ here: world?.here ?? 0, runs: world?.runs ?? false, version: process.env.VERSION || process.env.RENDER_GIT_COMMIT?.slice(0, 7) })) })
  // SPARE=1: we only step in while the main machine is away
  const url = process.env.REDIS_URL, spare = process.env.SPARE === '1'
  if (spare && !url) throw new Error('A spare machine needs REDIS_URL')
  world = await attach(http, { lease: url ? await createLease(url, { spare }) : null })
  http.listen(process.env.PORT || 5230, process.env.HOST, () => log(`listens on ${http.address().port}`))
  // Render puts a free machine to sleep after 15 minutes without a request; the spare one may sleep
  const own = process.env.RENDER_EXTERNAL_URL
  if (own && !spare) setInterval(() => fetch(own).then(r => r.text()).catch(() => {}), 10 * 60e3)
  for (const s of ['SIGTERM', 'SIGINT']) process.once(s, async () => { await world.close(); process.exit(0) })
}
