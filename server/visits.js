// Who came into our worlds, when, for how long and from where. The chat hears the names; everything else is read only behind /admin and stays out of the log.
import { randomUUID } from 'node:crypto'

const GRACE = 15e3, FRESH = 120e3   // ms a broken line has to come back before they have left; how long ago a machine before us may have written a visit that goes on here
const GUEST = 180 * 864e5   // ms until a guest who does not come back is forgotten, with all they had
export const FORGET = 90 * 864e5   // ms until the address and the device of a visit are deleted. The visit itself stays
/** Which world somebody is in, or null between two of them and before they have landed. */
const worldOf = p => !p.came ? null : p.gone ? p.trip && (p.trip[0] < 2000 ? 'white' : 'drawn') : p.menu === 2 ? null : 'island'

/** tell(text): a line for everybody. A visit lasts from the first step in any world until the line has been gone for `grace` ms: neither a world of ours to the next nor a short break ends it. */
export function createVisits({ store, tell, grace = GRACE }) {
  const all = new Map()   // key of the player -> { doc, timer: runs while their line is gone }
  let ended = false, swept = 0
  const lost = e => console.error('[realm] visit not kept:', e.message), keep = doc => store.saveVisit({ ...doc, worlds: { ...doc.worlds } }).catch(lost)
  function end(key) {
    const v = all.get(key)
    if (!v || ended) return
    clearTimeout(v.timer); all.delete(key)
    v.doc.left = v.doc.seen; keep(v.doc)
    tell(`${v.doc.name} left the world`)
  }
  const wait = key => { const v = all.get(key); clearTimeout(v.timer); v.timer = setTimeout(() => end(key), grace) }
  const sweep = () => { swept = Date.now(); return Promise.all([store.forgetVisitors(new Date(swept - FORGET)), store.forgetGuests(new Date(swept - GUEST))]).catch(lost) }
  return {
    /** What the machine before us left open: who comes back at once is still on the same visit. */
    async wake() {
      await sweep()
      for (const doc of await store.openVisits()) if (Date.now() - doc.seen < FRESH && !all.has(doc.player)) { all.set(doc.player, { doc }); wait(doc.player) } else await keep({ ...doc, left: doc.seen })
    },
    /** Their line is there again. */
    back(key) { clearTimeout(all.get(key)?.timer) },
    /** They stand in one of the worlds. from: { ip, device, language }. */
    came(key, name, account, from) {
      const now = new Date(), v = all.get(key), was = v?.doc.name
      if (v) Object.assign(v.doc, { name, account, seen: now, ...from }); else all.set(key, { doc: { _id: randomUUID(), player: key, name, account, ...from, came: now, seen: now, left: null, worlds: { island: 0, white: 0, drawn: 0 }, deaths: 0, at: null } })
      keep(all.get(key).doc)
      if (!v || was !== name) tell(`${name}${v ? ` (formerly known as ${was})` : ''} joined the world`)
    },
    named(key, name) { const v = all.get(key); if (!v || v.doc.name === name) return; tell(`${v.doc.name} is now called ${name}`); v.doc.name = name; keep(v.doc) },
    died(key) { const v = all.get(key); if (v) v.doc.deaths++ },
    /** dt seconds have passed for somebody who is here. */
    spend(key, p, dt) {
      const v = all.get(key), world = worldOf(p)
      if (!v || !p.came) return
      v.doc.seen = new Date()
      if (world) { v.doc.worlds[world] += dt; v.doc.at = [world, ...(world === 'island' ? p.me.pos.toArray() : p.trip[1].slice(0, 3)).map(Math.round)] }
    },
    /** Their line is gone. now: it will not come back, they were sent out or are somebody else from now on. */
    gone(key, now) { if (all.has(key) && !ended) if (now) end(key); else wait(key) },
    async save() { if (Date.now() - swept > 864e5) sweep(); await Promise.all([...all.values()].map(v => keep(v.doc))) },
    /** We run the world no longer. The visits stay open for the machine after us. */
    stop() { ended = true; for (const v of all.values()) clearTimeout(v.timer); all.clear() },
  }
}
