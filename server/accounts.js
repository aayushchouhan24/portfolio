// Who somebody is, on every device: an ID and a password, or their Google account. Only prints are kept, never a password, an email or a session word.
import { createHash, createPublicKey, randomBytes, scrypt, timingSafeEqual, verify } from 'node:crypto'

const COST = { N: 16384, r: 8, p: 5, maxmem: 64 << 20 }, CERTS = 'https://www.googleapis.com/oauth2/v3/certs'
const WRONG = 'That ID and password do not match', LATER = 'Too many tries. Wait a few minutes', RESERVED = /^(admin|server|gatekeeper|guest)/i
/** The names of the owner. Others may well be called Aayush too: AayushSharma or Aayush_07 is free. */
export const MINE = /^(techno[ _]?)?aayush[ _]?(chouhan.*)?$/i
const digest = s => createHash('sha256').update(String(s)).digest()
let busy = Promise.resolve()
/** One at a time: each needs 16 MB and a good part of a second, by design. */
const print = (pass, salt) => busy = busy.catch(() => {}).then(() => new Promise((done, no) => scrypt(pass.normalize('NFKC'), salt, 32, COST, (e, key) => e ? no(e) : done(key))))

/** What is kept of a password: { salt, print }. */
export async function seal(pass) { const salt = randomBytes(16); return { salt: salt.toString('base64'), print: (await print(pass, salt)).toString('base64') } }
/** What is kept of a Google address. */
export const printOf = email => digest(email.trim().toLowerCase()).toString('hex')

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
    return ['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) && c.aud === audience && c.nonce === nonce && c.exp > now && c.iat < now + 60 && typeof c.sub === 'string' ? { sub: c.sub, name: c.given_name || c.name, ...(c.email_verified === true && c.email ? { email: String(c.email).toLowerCase() } : {}) } : null
  } catch { return null }
}

/** An account is a part of the player it belongs to: { id, salt, print } and { google, the number of a Google account; mail, the print of an address given by hand, see tools/admin.mjs }.
    store: { holder({ id }, { google } or { mail }) -> that player, addAccount(key, account) -> false if the player has one or the ID is taken, linkGoogle(key, google) -> false if either has one }. */
export function createAccounts(store) {
  const byAddress = limit(20, 600e3), byId = limit(10, 600e3), made = limit(5, 3600e3)
  /** Who a token of Google stands for: { sub, known: the player it opens, if there is one, name } or { error }. */
  const ask = async (token, audience, nonce, ip) => {
    if (!byAddress(ip)) return { error: LATER }
    const who = audience && typeof token === 'string' && token.length < 3500 ? await google(token, audience, nonce) : null
    return who ? { sub: who.sub, name: who.name, known: who.email && await store.holder({ mail: printOf(who.email) }) || await store.holder({ google: who.sub }) } : { error: 'Google did not confirm that. Try again' }
  }
  return {
    /** Returns { player, name? } or { error }. guest: the key of the player who asks. With kind 'new' that one gets the account, and name is what they are called now. */
    async enter(kind, id, pass, ip, guest) {
      if (typeof id !== 'string' || typeof pass !== 'string') return { error: WRONG }
      id = id.trim()
      const low = id.replace(/ /g, '').toLowerCase()   // Techno Aayush and technoaayush are one
      if (!/^[a-z0-9_]{3,16}$/.test(low) || id.length > 16) return { error: 'An ID has 3 to 16 letters, numbers or _' }
      if (kind === 'new' && pass.length < 8 || pass.length > 128) return { error: 'A password has at least 8 characters' }
      if (!byAddress(ip) || kind === 'in' && !byId(low)) return { error: LATER }
      if (kind === 'new') {
        if (MINE.test(id)) return { error: 'That ID belongs to the owner of this site. If that is you, press Log In' }
        if (RESERVED.test(id)) return { error: 'That ID is not free. Choose another' }
        if (await store.holder({ id: low })) return { error: 'That ID is taken. If it is yours, press Log In' }
        if (!made(ip)) return { error: LATER }
        return await store.addAccount(guest, { id: low, ...await seal(pass) }) ? { player: guest, name: id } : { error: 'That ID is taken. If it is yours, press Log In' }
      }
      const known = await store.holder({ id: low }), { salt, print: kept } = known?.account ?? {}, is = await print(pass, Buffer.from(salt || 'nobody', 'base64'))   // as slow for an ID nobody has
      return kept && timingSafeEqual(is, Buffer.from(kept, 'base64')) ? { player: known._id } : { error: WRONG }
    },
    /** The same with Google. Without a guest no account is made. */
    async google(token, audience, nonce, ip, guest) {
      const { error, sub, known, name } = await ask(token, audience, nonce, ip)
      if (error) return { error }
      if (known) return { player: known._id }
      if (!guest) return { error: 'This Google account does not run the site' }
      return await store.addAccount(guest, { google: sub }) ? { player: guest, name } : { error: 'That did not work. Try again' }
    },
    /** Connects a Google account to the player who is logged in: from then on either of them opens it. Returns { error } or {}. */
    async link(player, token, audience, nonce, ip) {
      const { error, sub, known } = await ask(token, audience, nonce, ip)
      if (error) return { error }
      if (known && known._id !== player) return { error: 'That Google account has its own things here already. To play with them, log out and continue with Google' }
      return await store.linkGoogle(player, sub) ? {} : { error: 'This account has its Google already' }
    },
  }
}
