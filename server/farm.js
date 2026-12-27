// Second accounts that only collect things for a first one. Nobody is punished for a gift: it takes four different new accounts of the same person, and four times.
const ENOUGH = 16, YOUNG = 3 * 3600   // what must change hands before we look, in diamonds; seconds of play up to which an account is new
export const STRIKES = 4

const alike = (a, b) => a.ip && a.device && a.ip === b.ip && a.device === b.device && a.language === b.language, until = v => +(v.left || Date.now())
/** Whether two players are one person: the same browser, or the same line and device and never both here at once, as friends in one house would be. */
export function same(a, b, visitsA, visitsB) {
  if (a.browser && a.browser === b.browser) return true
  return visitsA.some(x => visitsB.some(y => alike(x, y))) && !visitsA.some(x => visitsB.some(y => +x.came < until(y) && +y.came < until(x)))
}

/** store: see index.js. here(key): their player if they are in the world. ban(key). */
export function createFarm({ store, here, ban }) {
  const sums = new Map(), busy = new Map(), pair = (a, b) => `${a} ${b}`   // what went from one to the other; what we are writing down for a receiver
  async function judge(from, to) {
    const [a, b] = await Promise.all([store.player(from), store.player(to)]), time = (d, key) => here(key)?.stats.time ?? d?.stats?.time ?? 0, free = d => !d || d.role === 'admin' || d.op
    if (free(a) || free(b) || a.banned || b.banned || b.farm?.includes(from) || time(a, from) > YOUNG || time(b, to) <= time(a, from) || sums.has(pair(to, from))) return
    if (!same(a, b, await store.visitsOf(from), await store.visitsOf(to))) return
    const farm = [...b.farm || [], from], p = here(to)
    await store.mark(to, { farm })
    if (farm.length < STRIKES) return p?.tell('line', `Second accounts may not collect things for you. Warning ${farm.length} of ${STRIKES - 1}, then you are banned`, 1)
    for (const key of [to, ...farm]) { const d = await store.player(key); if (d && !free(d)) await ban(key) }
  }
  /** Somebody has something now that another one laid down for them. */
  return function given(from, p, much) {
    const to = p.key, id = pair(from, to), was = sums.get(id) || 0
    if (sums.size > 5000) sums.clear()
    sums.set(id, was + much)
    if (was >= ENOUGH || was + much < ENOUGH) return
    const next = (busy.get(to) || Promise.resolve()).then(() => judge(from, to)).catch(e => console.error('[realm] gift not judged:', e.message)).finally(() => { if (busy.get(to) === next) busy.delete(to) })   // one after the other: two at once would count as one
    busy.set(to, next)
    return next
  }
}
