// Who hands what to whom: thrown on the ground or laid into a chest. Only what is worth much counts, and only that it happened; whether somebody farms with second accounts is for the server to judge, see server/farm.js.
import { ITEMS } from './items.js'

const WORTH = { diamond: 1, emerald: 0.5, netherite: 6, diamondblock: 9, emeraldblock: 4.5, netheriteblock: 54, stormwings: 40, storm_chestplate: 148, cursemark: 40, storm_curseplate: 300, elytra: 30, goldenapple: 1 }
export const GREAT = 40   // from here on it is a power, or as good as one
/** What a stack is worth in diamonds, with all that lies in it. */
export const worth = s => !s ? 0 : (ITEMS[s.id].power ? GREAT : WORTH[s.id] ?? (/^diamond_/.test(s.id) ? 3 : /^netherite_/.test(s.id) ? 9 : 0)) * s.n + (s.in ? sum(s.in) : 0)
const sum = list => list.reduce((n, s) => n + worth(s), 0)

/** given(from: key of who gave it, p: who has it now, much: worth in diamonds). */
export function createGifts({ players, given }) {
  const laid = new WeakMap()   // chest -> who put how much in. shortcut: forgotten when the server restarts, keep it with the chest if farmers wait for that
  return {
    /** Looks at the chests they open. */
    follow(p) {
      const { open, close } = p.bag; let box = null, was = 0
      p.bag.open = (kind, b) => { open(kind, b); if (kind === 'chest' || kind === 'shell') { box = b; was = sum(b) } }
      p.bag.close = () => {
        const b = box; box = null
        if (b && p.key && !players.some(q => q !== p && q.bag?.box === b)) {   // two at one chest: nobody can tell who took what
          const by = laid.get(b) || new Map(); let more = sum(b) - was
          if (more > 0) by.set(p.key, (by.get(p.key) || 0) + more)
          for (const own of [true, false]) for (const [key, has] of by) if (more < 0 && (key === p.key) === own) { const k = Math.min(has, -more); more += k; if (has > k) by.set(key, has - k); else by.delete(key); if (!own) given(key, p, k) }
          if (by.size) laid.set(b, by); else laid.delete(b)
        } else if (b) laid.delete(b)
        close()
      }
    },
    /** They picked up what somebody threw down. */
    found(from, p, s) { const much = worth(s); if (much && p.key && from !== p.key) given(from, p, much) },
  }
}
