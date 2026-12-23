// Who somebody is, on every device: an ID and a password, or their Google account. Only prints are kept, never a password, an email or a session word.
import { createHash, createPublicKey, randomBytes, scrypt, timingSafeEqual, verify } from 'node:crypto'

const COST = { N: 16384, r: 8, p: 5, maxmem: 64 << 20 }, CERTS = 'https://www.googleapis.com/oauth2/v3/certs'
const WRONG = 'That ID and password do not match', LATER = 'Too many tries. Wait a few minutes', RESERVED = /^(admin|server|gatekeeper|guest)/i
/** The names of the owner. Others may well be called Aayush too: AayushSharma or Aayush_07 is free. */
export const MINE = /^aayush[ _]?(chouhan.*)?$/i
/** The ID of the one this site belongs to. Its password is ADMIN_PASSWORD, and it opens /admin. */
export const OWNER = 'aayush'
const digest = s => createHash('sha256').update(String(s)).digest()
let busy = Promise.resolve()
/** One at a time: each needs 16 MB and a good part of a second, by design. */
const print = (pass, salt) => busy = busy.catch(() => {}).then(() => new Promise((done, no) => scrypt(pass.normalize('NFKC'), salt, 32, COST, (e, key) => e ? no(e) : done(key))))

/** Counts tries: `most` in `span` ms for each name. */
export function limit(most, span) {
  const seen = new Map()
  const count = who => {
    const now = Date.now()
    if (seen.size > 5000) for (const [k, s] of seen) if (now > s.until) seen.delete(k)
    let s = seen.get(who)
    if (!s || now > s.until) seen.set(who, s = { n: 0, until: now + span })
    return ++s.n <= most
  }
  /** Whether the next one is too many. */
  count.full = who => { const s = seen.get(who); return !!s && Date.now() <= s.until && s.n >= most }
  return count
}

let keys = [], fetched = 0
/** The person behind a token Google signed for us, or null. nonce: the word we gave the page, so an old token is worth nothing. */
export async function google(token, audience, nonce, load = async () => (await (await fetch(CERTS, { signal: AbortSignal.timeout(6000) })).json()).keys) {
  try {
    const [head, body, sign] = token.split('.'), read = s => JSON.parse(Buffer.from(s, 'base64url')), { alg, kid } = read(head)
    if (alg !== 'RS256') return null
    if (!keys.some(k => k.kid === kid) && Date.now() - fetched > 30e3) { fetched = Date.now(); keys = await load() }
    const jwk = keys.find(k => k.kid === kid)
    if (!jwk || !verify('RSA-SHA256', Buffer.from(`${head}.${body}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(sign, 'base64url'))) return null
    const c = read(body), now = Date.now() / 1000
    return ['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) && c.aud === audience && c.nonce === nonce && c.exp > now && c.iat < now + 60 && typeof c.sub === 'string' ? { sub: c.sub, name: c.given_name || c.name } : null
  } catch { return null }
}

/** store: { account(id), addAccount(doc) -> false if it is taken }. password: the owner's. */
export function createAccounts(store, password) {
  const wrong = limit(10, 600e3), all = limit(200, 600e3)   // of the owner's: from one address, and from everywhere, for an address can be made up
  const byAddress = limit(20, 600e3), byId = limit(10, 600e3), made = limit(5, 3600e3)
  return {
    /** Returns { id, player, name?, fresh? } or { error }. player: the key everything of theirs is kept under. fresh: the account is new. */
    async enter(kind, id, pass, ip) {
      if (typeof id !== 'string' || typeof pass !== 'string') return { error: WRONG }
      id = id.trim()
      if (!/^[A-Za-z0-9_]{3,16}$/.test(id)) return { error: 'An ID has 3 to 16 letters, numbers or _' }
      if (id.toLowerCase() !== OWNER && pass.length < 8 || pass.length > 128) return { error: 'A password has at least 8 characters' }
      const low = id.toLowerCase()
      if (low === OWNER && kind === 'in') {
        if (wrong.full(ip) || all.full('')) return { error: LATER }
        if (!password || !timingSafeEqual(digest(pass), digest(password))) { wrong(ip); all(''); return { error: WRONG } }
        const player = randomBytes(32).toString('hex')
        return await store.addAccount({ _id: OWNER, player }) ? { id: OWNER, player, name: 'Aayush', fresh: true } : { id: OWNER, player: (await store.account(OWNER)).player }
      }
      if (!byAddress(ip) || kind === 'in' && !byId(low)) return { error: LATER }
      if (kind === 'new') {
        if (MINE.test(id)) return { error: 'That ID belongs to the owner of this site. If that is you, write aayush and your admin password, then press Log In' }
        if (RESERVED.test(id)) return { error: 'That ID is not free. Choose another' }
        if (await store.account(low)) return { error: 'That ID is taken. If it is yours, press Log In' }
        if (!made(ip)) return { error: LATER }
        const salt = randomBytes(16), player = randomBytes(32).toString('hex')
        if (!await store.addAccount({ _id: low, name: id, salt: salt.toString('base64'), print: (await print(pass, salt)).toString('base64'), player })) return { error: 'That ID is taken. If it is yours, press Log In' }
        return { id: low, player, name: id, fresh: true }
      }
      const known = await store.account(low), is = await print(pass, Buffer.from(known?.salt || 'nobody', 'base64'))   // as slow for an ID nobody has
      return known && timingSafeEqual(is, Buffer.from(known.print, 'base64')) ? { id: low, player: known.player } : { error: WRONG }
    },
    async google(token, audience, nonce, ip) {
      if (!byAddress(ip)) return { error: LATER }
      const who = audience && typeof token === 'string' && token.length < 3500 ? await google(token, audience, nonce) : null
      if (!who) return { error: 'Google did not confirm that. Try again' }
      const id = `google:${who.sub}`, known = await store.account(id)
      if (known) return { id, player: known.player }
      const player = randomBytes(32).toString('hex')
      if (await store.addAccount({ _id: id, player })) return { id, player, name: who.name, fresh: true }
      return { id, player: (await store.account(id)).player }
    },
  }
}
