import { randomBytes } from 'node:crypto'
import { deflateRawSync } from 'node:zlib'
import { ROAM, W, above, around, offing } from '../src/world/land.js'

// The door behind /admin: only a player whose role is admin opens it. Everything the page can do. It talks to the machine that runs the world.

/** owns(word): whether this is the word of a browser an admin logged in with. enter(wish, nonce, ip): { word } or { error }; with a nonce by Google, else by password. client: the id of the site at Google.
    leave(word): that word is worth nothing from now on. world: { store(), realm(), present, kick(key, why), wake() }. origins: the pages that may ask. Returns (req, res, ip). */
export function createAdmin({ client, owns, enter, leave, origins, wake, store, realm, present, kick }) {
  const own = p => [...present].find(([, v]) => v.p === p)?.[0]
  async function look() {
    const marked = await store().marked(), r = realm()
    return {
      here: r.players.map(p => ({ key: own(p), name: p.name, account: !!present.get(own(p))?.account, op: p.op, owner: !!present.get(own(p))?.owner, creative: p.life.god, spectator: p.watching, hp: p.life.dead ? 0 : p.life.hp, level: p.life.level, at: p.gone ? null : p.me.pos.toArray().map(Math.round), trip: p.gone && p.trip ? [p.trip[0], p.trip[1][0], p.trip[1][2]] : null, minutes: Math.round((Date.now() - present.get(own(p))?.came) / 60e3) })),
      roles: marked.map(d => ({ key: d._id, name: d.name, op: !!d.op, banned: !!d.banned, admin: d.role === 'admin' })),
      world: { time: r.game.sky.time, days: r.game.sky.days, raining: r.game.sky.raining, creatures: r.game.mobs.list.length, broken: r.repair.broken.size, wild: r.repair.wild.size, golem: r.repair.next, lonely: r.repair.lonely, working: !!r.repair.golem, crew: r.repair.crew.map(g => [Math.round(g.pos.x), Math.round(g.pos.z)]) }, rules: r.rules, wiki: await store().wiki(),
    }
  }
  let rim   // the sea around the world, which nobody changes
  const nonces = new Map()   // each is good for one login with Google: until when
  const isKey = k => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k)
  /** The sea and the islets around the world: painted once, a few rows at a time, so that nobody who plays has to wait for it. */
  async function paintSea(blocks) { const steps = around(offing(() => blocks)); for (;;) { const { done, value } = steps.next(); if (done) return value; await new Promise(setImmediate) } }
  const DO = {
    look,
    async leave({ word }) { await leave(word); return {} },
    /** The world from above as it is now, with the sea around it as far as one can swim, three bytes a block. */
    async map() {
      const { blocks } = realm().game.world.land, N = W + 2 * ROAM, dots = Buffer.alloc(N * N * 3), sea = await (rim ??= paintSea(blocks))
      for (let i = 0; i < N * N; i++) { if (i % (N * 4) === 0) await new Promise(setImmediate); const x = i % N - ROAM, z = Math.floor(i / N) - ROAM; if (sea[i * 4 + 3]) dots.set(sea.subarray(i * 4, i * 4 + 3), i * 3); else above(blocks, x, z).forEach((v, k) => { dots[i * 3 + k] = Math.min(255, v) }) }
      return { size: N, map: deflateRawSync(dots).toString('base64') }
    },
    /** Who came, the latest first; before: the time of the last one the page has. The only way an address leaves the server. */
    async visits({ before }) {
      const most = 30, list = await store().visits(Number.isFinite(before) ? new Date(before) : null, most + 1)
      return { more: list.length > most, visits: list.slice(0, most).map(({ _id, player, ...d }) => ({ id: _id, ...d, came: +d.came, seen: +d.seen, left: d.left && +d.left })) }
    },
    /** What people wrote to Aayush, the latest first. */
    async letters() { return { letters: (await store().letters()).map(({ _id, came, ...d }) => ({ id: _id, came: +came, ...d })) } },
    async drop({ id }) { if (typeof id !== 'string') throw new Error('odd'); await store().dropLetter(id); return DO.letters() },
    async find({ text }) { return { found: typeof text === 'string' && text.trim() ? await store().find(text.trim().slice(0, 16)) : [] } },
    async role({ key, op, banned }) {
      if (!isKey(key) || typeof op !== 'boolean' || typeof banned !== 'boolean' || (await store().player(key))?.role === 'admin') throw new Error('odd')
      const p = present.get(key)?.p
      await store().mark(key, { op: op && !banned, banned, ...!banned && { farm: [] }, ...p && { name: p.name } })
      if (banned) kick(key, 4014); else if (p && p.op !== op) { realm().role(p, op); p.tell('line', op ? 'You are an operator now. /help lists what you can do' : 'You are no operator any more', 1) }
      return look()
    },
    async kick({ key }) { if (isKey(key) && !present.get(key)?.owner) kick(key, 4013); return look() },
    async run({ text }) { return { lines: realm().run(null, text), ...await look() } },
    async renew() { realm().renew(); return look() },
    async tune({ rules }) { if (!rules || typeof rules !== 'object' || !realm().tune(rules)) throw new Error('odd'); await store().setRules({ ...realm().rules }); return look() },
    async mend() { realm().repair.hurry(); return look() },
    async rebuild() { realm().repair.rebuild(); return look() },
    async ore() { realm().grow(); return look() },
    async sounds({ wiki }) { if (typeof wiki !== 'boolean') throw new Error('odd'); await store().setWiki(wiki); return look() },
  }
  return async function admin(req, res, ip) {
    const from = req.headers.origin, may = origins.length ? origins.includes(from) : !from || from.replace(/^https?:\/\//, '') === req.headers.host
    const say = (code, body) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin', ...(may && from ? { 'access-control-allow-origin': from } : {}) }).end(JSON.stringify(body))
    try {
      if (!may) return say(403, { error: 'Not from this page.' })
      if (req.method !== 'POST') return say(405, { error: 'POST only.' })
      let text = ''
      for await (const part of req) if ((text += part).length > 4096) return say(413, { error: 'Too long.' })
      let wish; try { wish = JSON.parse(text) } catch {}
      if (!wish || typeof wish !== 'object') return say(400, { error: 'Odd request.' })
      try { await wake() } catch { return say(503, { error: 'The other machine runs the world.', elsewhere: true }) }
      if (wish.do === 'door') { const nonce = randomBytes(16).toString('base64url'); if (nonces.size > 500) nonces.delete(nonces.keys().next().value); nonces.set(nonce, Date.now() + 600e3); return say(200, { google: client, nonce }) }
      if (wish.do === 'google') { const till = nonces.get(wish.nonce); nonces.delete(wish.nonce); if (!(till > Date.now())) return say(401, { error: 'That took too long. Load the page again.' }) }
      if (wish.do === 'enter' || wish.do === 'google') { const is = await enter(wish, wish.do === 'google' && wish.nonce, ip); return say(is.error ? 401 : 200, is) }
      if (!await owns(wish.word)) return say(401, { error: 'Log in as an admin.' })
      if (!Object.hasOwn(DO, wish.do)) return say(400, { error: 'Odd request.' })
      say(200, await DO[wish.do](wish))
    } catch (e) { console.error('[admin]', e.message); if (!res.headersSent) say(500, { error: 'That did not work. Nothing may have changed.' }) }
  }
}
