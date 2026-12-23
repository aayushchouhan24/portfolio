// The door behind /admin: one password, few tries, and everything the page can do. It talks to the machine that runs the world.
import { createHash, timingSafeEqual } from 'node:crypto'
import { limit } from './accounts.js'

const digest = s => createHash('sha256').update(String(s)).digest()

/** world: { store(), realm(), present, kick(key, why), wake() }. origins: the pages that may ask. Returns (req, res, ip). */
export function createAdmin({ password, origins, wake, store, realm, present, kick }) {
  const tries = limit(10, 600e3), all = limit(200, 600e3)   // wrong ones: from one address, and from everywhere, for an address can be made up
  const own = p => [...present].find(([, v]) => v.p === p)?.[0]
  async function look() {
    const roles = await store().roles(), r = realm()
    return {
      here: r.players.map(p => ({ key: own(p), name: p.name, account: !!present.get(own(p))?.account, op: p.op, creative: p.life.god, hp: p.life.dead ? 0 : p.life.hp, level: p.life.level, at: p.gone ? null : p.me.pos.toArray().map(Math.round), minutes: Math.round((Date.now() - present.get(own(p))?.came) / 60e3) })),
      roles: roles.map(d => ({ key: d._id, name: d.name, op: !!d.op, banned: !!d.banned })),
      world: { time: r.game.sky.time, days: r.game.sky.days, raining: r.game.sky.raining, reset: r.reset, creatures: r.game.mobs.list.length }, wiki: await store().wiki(),
    }
  }
  const isKey = k => typeof k === 'string' && /^[0-9a-f]{64}$/.test(k)
  const DO = {
    look,
    async find({ text }) { return { found: typeof text === 'string' && text.trim() ? await store().find(text.trim().slice(0, 16)) : [] } },
    async role({ key, op, banned, name }) {
      if (!isKey(key) || typeof op !== 'boolean' || typeof banned !== 'boolean') throw new Error('odd')
      await store().setRole(key, { op: op && !banned, banned, name: String(present.get(key)?.p.name || name || '').slice(0, 16) })
      const p = present.get(key)?.p
      if (banned) kick(key, 4014); else if (p && p.op !== op) { realm().role(p, op); p.tell('line', op ? 'You are an operator now. /help lists what you can do' : 'You are no operator any more', 1) }
      return look()
    },
    async kick({ key }) { if (isKey(key)) kick(key, 4013); return look() },
    async run({ text }) { return { lines: realm().run(null, text), ...await look() } },
    async renew() { realm().renew(); return look() },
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
      if (tries.full(ip) || all.full('')) return say(429, { error: 'Too many wrong passwords. Wait ten minutes.' })
      if (!password || !timingSafeEqual(digest(wish.password), digest(password))) { tries(ip); all(''); return say(401, { error: password ? 'Wrong password.' : 'This machine has no ADMIN_PASSWORD.' }) }
      if (!Object.hasOwn(DO, wish.do)) return say(400, { error: 'Odd request.' })
      try { await wake() } catch { return say(503, { error: 'The other machine runs the world.', elsewhere: true }) }
      say(200, await DO[wish.do](wish))
    } catch (e) { console.error('[admin]', e.message); if (!res.headersSent) say(500, { error: 'That did not work. Nothing may have changed.' }) }
  }
}
